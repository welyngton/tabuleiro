import { type TGame, type TMove, type TResult, type TKind } from './types';
import { levelMove } from './ai';

/** Estado comum dos jogos de pontos: board[i] = 0 | 1 | null */
export interface PtState { board: (0 | 1 | null)[]; turn: 0 | 1; hand: [number, number]; moves: number; quiet: number; last?: number[] }
const pid = (i: number) => `p${i}`;
const cl = (s: PtState): PtState => ({ board: s.board.slice(), turn: s.turn, hand: [s.hand[0], s.hand[1]], moves: s.moves, quiet: s.quiet });
const lineOf = (b: (0 | 1 | null)[], lines: number[][], p: number) => lines.some(l => l.every(i => b[i] === p));

/**
 * Jogos de alinhar 3 com colocação e depois movimento (jogo da velha clássico, Shisima, Yematatu).
 * - `place`: quantas peças cada um coloca antes de começar a mover (0 = já começam no tabuleiro).
 * - `adj`: vizinhança para mover (null = jogo só de colocação, como o jogo da velha).
 */
export function makeAlign(cfg: { kind: TKind; n: number; lines: number[][]; adj: number[][] | null; place: number; start?: (0 | 1 | null)[]; names?: [string, string]; maxMoves?: number }): TGame<PtState> & { lines: number[][] } {
  const moves = (s: PtState): TMove[] => {
    const p = s.turn;
    if (s.hand[p] > 0) return s.board.map((x, i) => (x === null ? { from: null, to: pid(i), place: i } : null)).filter(Boolean) as TMove[];
    if (!cfg.adj) return [];
    const out: TMove[] = [];
    s.board.forEach((x, i) => { if (x === p) for (const j of cfg.adj![i]) if (s.board[j] === null) out.push({ from: pid(i), to: pid(j), move: [i, j] }); });
    return out;
  };
  const G: TGame<PtState> & { lines: number[][] } = {
    kind: cfg.kind, minPlayers: 2, maxPlayers: 2, lines: cfg.lines,
    init: () => ({ board: cfg.start ? cfg.start.slice() : Array(cfg.n).fill(null), turn: 0, hand: [cfg.place, cfg.place], moves: 0, quiet: 0 }),
    current: s => s.turn,
    legalMoves: moves,
    apply(s0, m) {
      const s = cl(s0); const p = s.turn;
      if (typeof m.place === 'number') { s.board[m.place] = p; s.hand[p]--; s.last = [m.place]; }
      else { const [a, b] = m.move as number[]; s.board[a] = null; s.board[b] = p; s.last = [a, b]; }
      s.moves++; s.turn = (1 - p) as 0 | 1;
      return s;
    },
    result(s): TResult | null {
      for (const p of [0, 1] as const) if (lineOf(s.board, cfg.lines, p)) return { winner: p, reason: 'três em linha' };
      if (!moves(s).length) return cfg.adj ? { winner: 1 - s.turn, reason: 'adversário sem lances' } : { winner: null, reason: 'velha (empate)' };
      if (s.moves >= (cfg.maxMoves ?? 80)) return { winner: null, reason: 'muitos lances sem vencedor' };
      return null;
    },
    aiMove(s, level, rng) {
      return levelMove(G, s, level, rng, (t, me) => {
        let v = 0;
        for (const l of cfg.lines) { const c = l.map(i => t.board[i]); const a = c.filter(x => x === me).length, b = c.filter(x => x === 1 - me).length, e = c.filter(x => x === null).length;
          if (a === 2 && e === 1) v += 10; if (b === 2 && e === 1) v -= 12; if (a && !b) v += a; if (b && !a) v -= b; }
        return v;
      }, cfg.kind === 'tictactoe' ? [1, 2, 4, 9] : [1, 2, 4, 6], [0, 8, 2, 0]);
    },
    describe(s, m) {
      const who = (cfg.names ?? ['Vermelhas', 'Pretas'])[s.turn];
      return typeof m.place === 'number' ? `${who} colocam em ${m.place + 1}` : `${who}: ${(m.move as number[])[0] + 1}→${(m.move as number[])[1] + 1}`;
    },
    seatNames: () => cfg.names ?? ['Vermelhas', 'Pretas'],
  };
  return G;
}

// ---- Jogo da velha ----
export const TicTacToe = makeAlign({ kind: 'tictactoe', n: 9, lines: [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], adj: null, place: 5, names: ['X', 'O'] });

// ---- Shisima (Quênia): octógono com centro. Pontos 0..7 no octógono, 8 = centro ----
const OCT = [0, 1, 2, 3, 4, 5, 6, 7];
export const SHISIMA_ADJ = [...OCT.map(k => [(k + 1) % 8, (k + 7) % 8, 8]), OCT];
export const Shisima = makeAlign({ kind: 'shisima', n: 9, lines: [0, 1, 2, 3].map(k => [k, 8, k + 4]), adj: SHISIMA_ADJ, place: 0,
  start: [1, 1, null, 0, 0, 0, null, 1, null], maxMoves: 60 });

// ---- Yematatu (Etiópia): triângulo com 7 pontos ----
// 0 = topo, 1 = meio esquerdo, 2 = centro, 3 = meio direito, 4 = base esq, 5 = base meio, 6 = base dir
export const YEMATATU_LINES = [[0, 1, 4], [0, 3, 6], [4, 5, 6], [0, 2, 5], [1, 2, 3]];
export const YEMATATU_ADJ: number[][] = Array.from({ length: 7 }, () => []);
for (const l of YEMATATU_LINES) for (let k = 0; k < 2; k++) { YEMATATU_ADJ[l[k]].push(l[k + 1]); YEMATATU_ADJ[l[k + 1]].push(l[k]); }
export const Yematatu = makeAlign({ kind: 'yematatu', n: 7, lines: YEMATATU_LINES, adj: YEMATATU_ADJ, place: 3, maxMoves: 60 });
