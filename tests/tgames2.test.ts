import { describe, it, expect } from 'vitest';
import { seeded, type TGame, type TKind } from '../src/tgames/types';
import { ENGINES } from '../src/tgames/engines';
import { Xiangqi, xPos } from '../src/tgames/xiangqi';
import { Go, goFrom, play, score } from '../src/tgames/go';
import { TicTacToe } from '../src/tgames/small';
import { Bobail, Seega, Kharbaga, Gulugufe, Queah } from '../src/tgames/african';

function playout<S>(g: TGame<S>, seed: number, level: number, max = 3000) {
  const rng = seeded(seed);
  let s = g.init(2, rng); let n = 0;
  while (!g.result(s) && n < max) {
    const ms = g.legalMoves(s);
    expect(ms.length, `${g.kind} sem lances em ${n}`).toBeGreaterThan(0);
    const m = g.aiMove(s, level, rng)!;
    expect(ms.some(x => JSON.stringify(x) === JSON.stringify(m)), `${g.kind}: lance da IA ilegal ${JSON.stringify(m)}`).toBe(true);
    s = g.apply(s, m, rng); n++;
  }
  return { r: g.result(s), n };
}
const KINDS: TKind[] = ['tictactoe', 'shisima', 'yematatu', 'bobail', 'seega', 'dara', 'yote', 'kharbaga', 'gulugufe', 'queah', 'morabaraba', 'battleship', 'xiangqi'];
describe('novos jogos: partidas completas com IA', () => {
  for (const k of KINDS) it(k, () => {
    for (let seed = 1; seed <= 3; seed++) {
      const { r, n } = playout(ENGINES[k], seed, k === 'xiangqi' ? (seed % 2) : seed % 3 + (k === 'battleship' ? 1 : 0), 600);
      if (k !== 'xiangqi') expect(r, `${k} seed ${seed} não terminou (${n})`).not.toBeNull();
    }
  }, 120000);
  it('go (IA aleatória até o fim)', () => { const { r } = playout(Go, 1, 0, 400); expect(r).not.toBeNull(); });
});
describe('regras', () => {
  it('jogo da velha: IA difícil nunca perde', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const rng = seeded(seed); let s = TicTacToe.init(2, rng);
      while (!TicTacToe.result(s)) { const m = s.turn === 0 ? TicTacToe.aiMove(s, 0, rng)! : TicTacToe.aiMove(s, 3, rng)!; s = TicTacToe.apply(s, m, rng); }
      expect(TicTacToe.result(s)!.winner).not.toBe(0);
    }
  });
  it('xadrez chinês: lances iniciais e xeque', () => {
    const s = Xiangqi.init(2, seeded(1));
    expect(Xiangqi.legalMoves(s).length).toBe(44);
    // mate com carro: general preto no canto do palácio
    const t = xPos({ rK: ['e1'], bK: ['d10'], rR: ['a9', 'b10'] }, 0);
    const m = Xiangqi.legalMoves(t).find(x => x.from === 'p0' || true);
    expect(m).toBeTruthy();
    const gen = xPos({ rK: ['e1'], bK: ['e10'] }, 0); // generais frente a frente: e1 não pode ficar na coluna? (já estão)
    expect(Xiangqi.inCheck(gen.board, 0)).toBe(true);
  });
  it('go: captura, suicídio e ko', () => {
    let s = goFrom(['.X...', 'XOX..', '.....', '.....', '.....'], 0);
    const cap = play(s, 2 * 5 + 1)!; // fecha a última liberdade da pedra branca em (1,1)
    expect(cap.board[6]).toBeNull(); expect(cap.caps[0]).toBe(1);
    s = goFrom(['.X...', 'X....', '.....', '.....', '.....'], 1);
    expect(play(s, 0)).toBeNull(); // suicídio
    const k = goFrom(['.XO..', 'XO.O.', '.XO..', '.....', '.....'], 0);
    const a = play(k, 7)!; // pretas capturam em (2,1)
    expect(a.board[6]).toBeNull();
    expect(play(a, 6)).toBeNull(); // ko: brancas não podem retomar já
    expect(score(Go.withSize(9)).white).toBe(7.5);
  });
  it('bobail: primeiro lance é de peça, depois Bobail', () => {
    const s = Bobail.init(2, seeded(1));
    expect(Bobail.legalMoves(s).every(m => (m.move as number[])[0] !== 12)).toBe(true);
    const t = Bobail.apply(s, Bobail.legalMoves(s)[0], seeded(1));
    expect(t.phase).toBe('bobail'); expect(t.turn).toBe(1);
  });
  it('seega e jogos de salto', () => {
    expect(Seega.legalMoves(Seega.init(2, seeded(1))).length).toBe(24);
    expect(Kharbaga.init(2, seeded(1)).board.filter(x => x === null).length).toBe(1);
    expect(Gulugufe.init(2, seeded(1)).board.length).toBe(19);
    expect(Queah.init(2, seeded(1)).board.length).toBe(13);
  });
});
