import { type TGame, type TMove, type TResult } from './types';

/**
 * Trilha (moinho de 9 peças) e Morabaraba (12 peças, com diagonais nos cantos).
 * - Fase 1: cada jogador coloca suas peças, uma por vez, nas casas vazias.
 * - Fase 2: move uma peça para uma casa vizinha vazia, pelas linhas.
 * - Fase 3: com só 3 peças, a peça pode "voar" para qualquer casa vazia.
 * Formar uma trilha (3 em linha) permite remover uma peça adversária que não esteja
 * em trilha (a não ser que todas estejam). Perde quem ficar com 2 peças ou sem lances.
 */
export const POINTS: [number, number][] = [];
const RING = [[0, 0], [3, 0], [6, 0], [6, 3], [6, 6], [3, 6], [0, 6], [0, 3]];
for (let r = 0; r < 3; r++) for (const [x, y] of RING) POINTS.push([r + (x * (3 - r)) / 3, r + (y * (3 - r)) / 3]);
function geometry(diag: boolean) {
  const adj: number[][] = POINTS.map(() => []);
  const mills: number[][] = [];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
    const i = r * 8 + k; adj[i].push(r * 8 + ((k + 1) % 8), r * 8 + ((k + 7) % 8));
    if (k % 2 === 1 || diag) { if (r > 0) adj[i].push(i - 8); if (r < 2) adj[i].push(i + 8); }
    if (k % 2 === 0) mills.push([i, r * 8 + k + 1, r * 8 + ((k + 2) % 8)]);
  }
  for (const k of [1, 3, 5, 7]) mills.push([k, 8 + k, 16 + k]);
  if (diag) for (const k of [0, 2, 4, 6]) mills.push([k, 8 + k, 16 + k]);
  return { adj, mills };
}
const { adj: ADJ_PLAIN, mills: MILLS_PLAIN } = geometry(false);
export const ADJ = ADJ_PLAIN, MILLS = MILLS_PLAIN;
export const { adj: ADJ_DIAG, mills: MILLS_DIAG } = geometry(true);
export interface MorrisState { board: (0 | 1 | null)[]; toPlace: [number, number]; turn: 0 | 1; removing: boolean; quiet: number }
const onBoard = (s: MorrisState, p: number) => s.board.filter(x => x === p).length;
const pid = (i: number) => `p${i}`;
export function makeMorris(kind: 'morris' | 'morabaraba', pieces: number, diag: boolean) {
const ADJ = diag ? ADJ_DIAG : ADJ_PLAIN, MILLS = diag ? MILLS_DIAG : MILLS_PLAIN;
const inMill = (s: MorrisState, i: number) => s.board[i] !== null && MILLS.some(m => m.includes(i) && m.every(j => s.board[j] === s.board[i]));

function moves(s: MorrisState): TMove[] {
  const p = s.turn, o = 1 - p;
  if (s.removing) {
    const opp = s.board.map((x, i) => (x === o ? i : -1)).filter(i => i >= 0);
    const free = opp.filter(i => !inMill(s, i));
    return (free.length ? free : opp).map(i => ({ from: null, to: pid(i), remove: i, tone: 'remove' as const }));
  }
  if (s.toPlace[p] > 0) return s.board.map((x, i) => (x === null ? { from: null, to: pid(i), place: i } : null)).filter(Boolean) as TMove[];
  const fly = onBoard(s, p) === 3;
  const out: TMove[] = [];
  s.board.forEach((x, i) => {
    if (x !== p) return;
    const dests = fly ? s.board.map((y, j) => (y === null ? j : -1)).filter(j => j >= 0) : ADJ[i].filter(j => s.board[j] === null);
    for (const j of dests) out.push({ from: pid(i), to: pid(j), move: [i, j] });
  });
  return out;
}
const formsMill = (s: MorrisState, i: number) => MILLS.some(m => m.includes(i) && m.every(j => s.board[j] === s.board[i]));

const G: TGame<MorrisState> & { inMill: typeof inMill } = {
  kind, minPlayers: 2, maxPlayers: 2, inMill,
  init: () => ({ board: Array(24).fill(null), toPlace: [pieces, pieces], turn: 0, removing: false, quiet: 0 }),
  current: s => s.turn,
  legalMoves: moves,
  apply(s0, m) {
    const s: MorrisState = { board: s0.board.slice(), toPlace: [s0.toPlace[0], s0.toPlace[1]], turn: s0.turn, removing: s0.removing, quiet: s0.quiet }; const p = s.turn;
    if (typeof m.remove === 'number') { s.board[m.remove] = null; s.removing = false; s.quiet = 0; s.turn = (1 - p) as 0 | 1; return s; }
    let at: number;
    if (typeof m.place === 'number') { at = m.place; s.board[at] = p; s.toPlace[p]--; }
    else { const [a, b] = m.move as [number, number]; s.board[a] = null; s.board[b] = p; at = b; s.quiet++; }
    if (formsMill(s, at)) s.removing = true; else s.turn = (1 - p) as 0 | 1;
    return s;
  },
  result(s): TResult | null {
    for (const p of [0, 1] as const) if (s.toPlace[p] === 0 && onBoard(s, p) < 3) return { winner: 1 - p, reason: 'adversário ficou com 2 peças' };
    if (!s.removing && !moves(s).length) return { winner: 1 - s.turn, reason: 'adversário sem lances' };
    if (s.quiet >= 60) return { winner: null, reason: '30 lances sem captura' };
    if (s.toPlace[0] + s.toPlace[1] > 0 && s.board.every(x => x !== null) && !s.removing) return { winner: null, reason: 'tabuleiro cheio' };
    return null;
  },
  aiMove(s, level, rng) {
    const ms = moves(s);
    if (!ms.length) return null;
    if (level <= 0) return ms[Math.floor(rng() * ms.length)];
    const me = s.turn;
    const evalS = (t: MorrisState) => {
      const r = this.result(t); if (r) return r.winner === me ? 10000 : r.winner === null ? 0 : -10000;
      let v = (onBoard(t, me) + t.toPlace[me] - onBoard(t, 1 - me) - t.toPlace[1 - me]) * 100;
      for (const mill of MILLS) { const c = mill.map(j => t.board[j]); const mine = c.filter(x => x === me).length, his = c.filter(x => x === 1 - me).length, empty = c.filter(x => x === null).length;
        if (mine === 2 && empty === 1) v += 12; if (his === 2 && empty === 1) v -= 14; if (mine === 3) v += 8; }
      return v;
    };
    const flying = onBoard(s, 0) === 3 || onBoard(s, 1) === 3;
    const depth = level >= 3 && !flying ? 3 : level >= 2 ? 2 : 1;
    const search = (t: MorrisState, d: number, a: number, b: number): number => {
      const r = this.result(t);
      if (d === 0 || r) return evalS(t);
      const maxing = t.turn === me;
      let best = maxing ? -Infinity : Infinity;
      for (const m of moves(t)) {
        const v = search(this.apply(t, m, rng), t.removing ? d : d - 1, a, b);
        if (maxing) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); b = Math.min(b, v); }
        if (b <= a) break;
      }
      return best;
    };
    let best = ms[0], bv = -Infinity;
    for (const m of ms) { const v = search(this.apply(s, m, rng), depth - (s.removing ? 0 : 1), -Infinity, Infinity) + rng() * (level === 1 ? 30 : 2); if (v > bv) { bv = v; best = m; } }
    return best;
  },
  describe(s, m) {
    const who = (kind === 'morabaraba' ? ['Vermelhas', 'Pretas'] : ['Brancas', 'Pretas'])[s.turn];
    if (typeof m.remove === 'number') return `${who} removem ${m.remove + 1}`;
    if (typeof m.place === 'number') return `${who} colocam em ${m.place + 1}`;
    const [a, b] = m.move as number[]; return `${who}: ${a + 1}→${b + 1}`;
  },
  seatNames: () => (kind === 'morabaraba' ? ['Vermelhas', 'Pretas'] : ['Brancas', 'Pretas']),
};
return G;
}
export const Morris = makeMorris('morris', 9, false);
export const Morabaraba = makeMorris('morabaraba', 12, true);
