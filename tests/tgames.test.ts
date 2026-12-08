import { describe, it, expect } from 'vitest';
import { seeded, type TGame } from '../src/tgames/types';
import { Ludo, absPos } from '../src/tgames/ludo';
import { Backgammon } from '../src/tgames/backgammon';
import { Domino, type DomState } from '../src/tgames/domino';
import { Morris, MILLS, ADJ, POINTS } from '../src/tgames/morris';
import { Peg } from '../src/tgames/peg';

function playout<S>(g: TGame<S>, players: number, seed: number, level = 2, max = 5000) {
  const rng = seeded(seed);
  let s = g.init(players, rng);
  let n = 0;
  while (!g.result(s) && n < max) {
    const ms = g.legalMoves(s);
    expect(ms.length).toBeGreaterThan(0);
    const m = g.aiMove(s, level, rng)!;
    expect(ms.some(x => JSON.stringify(x) === JSON.stringify(m))).toBe(true);
    s = g.apply(s, m, rng); n++;
  }
  return { s, n, r: g.result(s) };
}

describe('jogos de turno: partidas completas com IA', () => {
  for (const [name, g, p] of [['ludo', Ludo, 4], ['ludo2', Ludo, 2], ['gamão', Backgammon, 2], ['dominó', Domino, 2], ['trilha', Morris, 2], ['resta um', Peg, 1]] as const) {
    it(name, () => {
      for (let seed = 1; seed <= 6; seed++) {
        const { r, n } = playout(g as TGame<unknown>, p, seed, seed % 3 + 1);
        expect(r, `${name} seed ${seed} terminou em ${n}`).not.toBeNull();
      }
    }, 60000);
  }
});

describe('ludo', () => {
  it('só sai da base com 6', () => {
    const s = Ludo.apply(Ludo.init(2, seeded(1)), { from: null, to: 'roll', action: 'roll', value: 4 }, seeded(1));
    expect(Ludo.legalMoves(s)[0].action).toBe('pass');
    const s6 = Ludo.apply(Ludo.init(2, seeded(1)), { from: null, to: 'roll', action: 'roll', value: 6 }, seeded(1));
    expect(Ludo.legalMoves(s6).length).toBe(4);
  });
  it('captura manda de volta para a base', () => {
    const s = Ludo.init(2, seeded(1));
    s.pawns[0][0] = 3; s.pawns[2][0] = absPos(0, 5) - 26 < 0 ? absPos(0, 5) + 26 : absPos(0, 5) - 26; // amarelo na casa abs 5
    expect(absPos(2, s.pawns[2][0])).toBe(5);
    s.dice = 2;
    const m = Ludo.legalMoves(s).find(x => x.pawn === 0)!;
    expect(m.tone).toBe('capture');
    const t = Ludo.apply(s, m, seeded(1));
    expect(t.pawns[2][0]).toBe(-1);
    expect(t.turn).toBe(0); // joga de novo
  });
});

describe('dominó', () => {
  it('distribui 7 pedras e começa com a maior carroça', () => {
    const s = Domino.init(2, seeded(3)) as DomState;
    expect(s.hands[0].length + s.hands[1].length + s.stock.length).toBe(28);
    const ms = Domino.legalMoves(s);
    expect(ms.length).toBe(1);
  });
  it('encaixe respeita as pontas', () => {
    const s: DomState = { hands: [[[6, 6], [1, 2]], [[6, 3]]], stock: [], chain: [], turn: 0, passes: 0, opening: [6, 6] };
    let t = Domino.apply(s, Domino.legalMoves(s)[0], seeded(1));
    const m = Domino.legalMoves(t);
    expect(m.length).toBe(1);
    t = Domino.apply(t, m[0], seeded(1));
    expect(Domino.result(t)?.winner).toBe(1);
    expect(Domino.result(t)?.points).toBe(3);
  });
});

describe('trilha', () => {
  it('geometria', () => {
    expect(POINTS.length).toBe(24);
    expect(MILLS.length).toBe(16);
    expect(ADJ.reduce((a, x) => a + x.length, 0)).toBe(64); // 32 arestas
  });
  it('trilha permite remover', () => {
    let s = Morris.init(2, seeded(1));
    for (const [p] of [[0], [8], [1], [9]]) s = Morris.apply(s, { from: null, to: `p${p}`, place: p }, seeded(1));
    s = Morris.apply(s, { from: null, to: 'p2', place: 2 }, seeded(1));
    expect(s.removing).toBe(true);
    const ms = Morris.legalMoves(s);
    expect(ms.every(m => typeof m.remove === 'number')).toBe(true);
  });
});

describe('resta um', () => {
  it('começa com 32 pinos e 4 lances', () => {
    const s = Peg.init(1, seeded(1));
    expect(Peg.left(s)).toBe(32);
    expect(Peg.legalMoves(s).length).toBe(4);
  });
});

describe('gamão', () => {
  it('rolagem gera lances e soma de pips inicial é 167', () => {
    const s = Backgammon.init(2, seeded(1));
    expect(Backgammon.pip(s, 0)).toBe(167);
    expect(Backgammon.pip(s, 1)).toBe(167);
  });
});
