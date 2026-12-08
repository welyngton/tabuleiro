import { clone, type Rng, type TGame, type TMove, type TResult } from './types';

/**
 * Dominó (duplo-seis, 28 pedras), 2 jogadores, com compra.
 * Cada um recebe 7 pedras; sobram 14 no monte. Começa quem tiver a maior carroça (dupla),
 * jogando-a; sem carroças, a maior pedra.
 * Na sua vez, encaixe uma pedra numa das pontas. Sem pedra que sirva, compre do monte
 * até conseguir; com o monte vazio, passe.
 * Vence quem "bater" (ficar sem pedras). Se o jogo trancar, vence quem tiver menos pontos na mão.
 * O vencedor marca os pontos que sobraram na mão do adversário.
 */
export type Tile = [number, number];
export interface DomState {
  hands: Tile[][];
  stock: Tile[];
  chain: Tile[];      // orientadas: chain[i][1] === chain[i+1][0]
  turn: number;
  passes: number;     // passes seguidos
  opening: Tile | null; // pedra obrigatória do primeiro lance
  lefts?: number;     // quantas pedras foram para a esquerda da primeira
}
export const tileId = (t: Tile) => `t${Math.min(t[0], t[1])}${Math.max(t[0], t[1])}`;
const pips = (h: Tile[]) => h.reduce((a, t) => a + t[0] + t[1], 0);
const ends = (s: DomState): [number, number] | null => (s.chain.length ? [s.chain[0][0], s.chain[s.chain.length - 1][1]] : null);

function shuffle<T>(a: T[], rng: Rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function moves(s: DomState): TMove[] {
  const hand = s.hands[s.turn];
  const e = ends(s);
  const out: TMove[] = [];
  if (!e) {
    for (const t of hand) if (!s.opening || tileId(t) === tileId(s.opening)) out.push({ from: tileId(t), to: 'R', tile: t, side: 'R' });
    return out;
  }
  for (const t of hand) {
    const fitsL = t[0] === e[0] || t[1] === e[0], fitsR = t[0] === e[1] || t[1] === e[1];
    if (fitsL) out.push({ from: tileId(t), to: 'L', tile: t, side: 'L' });
    if (fitsR && !(fitsL && e[0] === e[1])) out.push({ from: tileId(t), to: 'R', tile: t, side: 'R' });
  }
  if (out.length) return out;
  if (s.stock.length) return [{ from: null, to: 'draw', action: 'draw', label: `Comprar (${s.stock.length})` }];
  return [{ from: null, to: 'pass', action: 'pass', label: 'Passar' }];
}

export const Domino: TGame<DomState> & { ends: typeof ends; pips: typeof pips } = {
  kind: 'domino', minPlayers: 2, maxPlayers: 2, ends, pips,
  init(_players, rng) {
    const all: Tile[] = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push([a, b]);
    shuffle(all, rng);
    const hands = [all.slice(0, 7), all.slice(7, 14)];
    const stock = all.slice(14);
    // quem começa: maior carroça, senão maior pedra
    let bestP = 0, best: Tile = hands[0][0], bestScore = -1;
    hands.forEach((h, p) => h.forEach(t => { const sc = (t[0] === t[1] ? 100 : 0) + t[0] + t[1]; if (sc > bestScore) { bestScore = sc; best = t; bestP = p; } }));
    return { hands, stock, chain: [], turn: bestP, passes: 0, opening: best };
  },
  current: s => s.turn,
  legalMoves: moves,
  apply(s0, m, rng) {
    const s = clone(s0);
    if (m.action === 'draw') {
      const i = typeof m.index === 'number' ? m.index : Math.floor(rng() * s.stock.length);
      s.hands[s.turn].push(s.stock.splice(i, 1)[0]);
      return s;
    }
    if (m.action === 'pass') { s.passes++; s.turn = 1 - s.turn; return s; }
    const t = m.tile as Tile, side = m.side as 'L' | 'R';
    s.hands[s.turn] = s.hands[s.turn].filter(x => tileId(x) !== tileId(t));
    const e = ends(s);
    if (!e) s.chain.push([t[0], t[1]]);
    else if (side === 'L') (s.lefts = (s.lefts ?? 0) + 1), s.chain.unshift(t[1] === e[0] ? [t[0], t[1]] : [t[1], t[0]]);
    else s.chain.push(t[0] === e[1] ? [t[0], t[1]] : [t[1], t[0]]);
    s.passes = 0; s.opening = null;
    if (!this.result(s)) s.turn = 1 - s.turn;
    return s;
  },
  result(s): TResult | null {
    for (let p = 0; p < 2; p++) if (!s.hands[p].length) return { winner: p, reason: 'bateu', points: pips(s.hands[1 - p]) };
    if (s.passes >= 2) {
      const a = pips(s.hands[0]), b = pips(s.hands[1]);
      if (a === b) return { winner: null, reason: 'jogo trancado, empate em pontos' };
      const w = a < b ? 0 : 1;
      return { winner: w, reason: 'jogo trancado, menos pontos', points: w === 0 ? b : a };
    }
    return null;
  },
  aiMove(s, level, rng) {
    const ms = moves(s);
    if (ms[0].action || level <= 0) return ms[Math.floor(rng() * ms.length)];
    const hand = s.hands[s.turn];
    const count = (n: number) => hand.filter(t => t[0] === n || t[1] === n).length;
    let best = ms[0], bv = -Infinity;
    for (const m of ms) {
      const t = m.tile as Tile; const e = ends(s);
      let v = t[0] + t[1] + (t[0] === t[1] ? 6 : 0);
      if (e && level >= 2) { // mantém pontas que eu tenho
        const open = m.side === 'L' ? (t[0] === e[0] ? t[1] : t[0]) : (t[0] === e[1] ? t[1] : t[0]);
        v += count(open) * 3;
      }
      v += rng() * (level === 1 ? 6 : 0.5);
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  },
  describe(s, m) {
    const who = s.turn === 0 ? 'Jogador 1' : 'Jogador 2';
    if (m.action === 'draw') return `${who} comprou`;
    if (m.action === 'pass') return `${who} passou`;
    const t = m.tile as Tile; return `${who}: ${t[0]}|${t[1]} ${m.side === 'L' ? '◀' : '▶'}`;
  },
  seatNames: () => ['Jogador 1', 'Jogador 2'],
};
