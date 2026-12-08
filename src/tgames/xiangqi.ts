import type { TGame, TMove, TResult } from './types';

/**
 * Xiangqi (xadrez chinês). Tabuleiro de 9x10 pontos, rio no meio, palácio 3x3.
 * Vermelhas (jogador 0) embaixo começam. Vence quem der mate ou deixar o rival sem lances.
 * Peças: General (K), Conselheiro (A), Elefante (E), Cavalo (H), Carro (R), Canhão (C), Soldado (P).
 */
export type XPiece = string; // 'rK', 'bH' ...
export interface XState { board: (XPiece | null)[]; turn: 0 | 1; quiet: number; hist: string[]; moves: number }
const COLS = 9, ROWS = 10;
const rc = (i: number) => [Math.floor(i / COLS), i % COLS];
const ix = (r: number, c: number) => r * COLS + c;
const inB = (r: number, c: number) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
const side = (p: number) => (p === 0 ? 'r' : 'b');
const inPalace = (p: number, r: number, c: number) => c >= 3 && c <= 5 && (p === 0 ? r >= 7 : r <= 2);
const ownHalf = (p: number, r: number) => (p === 0 ? r >= 5 : r <= 4);
export const XNAMES: Record<string, string> = { K: 'General', A: 'Conselheiro', E: 'Elefante', H: 'Cavalo', R: 'Carro', C: 'Canhão', P: 'Soldado' };
const VAL: Record<string, number> = { K: 0, A: 20, E: 20, H: 40, R: 90, C: 45, P: 10 };

function pseudo(b: (XPiece | null)[], p: number): [number, number][] {
  const me = side(p), out: [number, number][] = [];
  const add = (a: number, r: number, c: number) => { if (!inB(r, c)) return; const t = b[ix(r, c)]; if (!t || t[0] !== me) out.push([a, ix(r, c)]); };
  for (let i = 0; i < 90; i++) {
    const pc = b[i]; if (!pc || pc[0] !== me) continue;
    const [r, c] = rc(i), t = pc[1];
    if (t === 'K') for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (inPalace(p, r + dr, c + dc)) add(i, r + dr, c + dc); }
    else if (t === 'A') for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (inPalace(p, r + dr, c + dc)) add(i, r + dr, c + dc); }
    else if (t === 'E') for (const [dr, dc] of [[2, 2], [2, -2], [-2, 2], [-2, -2]]) { const nr = r + dr, nc = c + dc; if (inB(nr, nc) && ownHalf(p, nr) && !b[ix(r + dr / 2, c + dc / 2)]) add(i, nr, nc); }
    else if (t === 'H') for (const [lr, lc, d1, d2] of [[1, 0, 2, 1], [1, 0, 2, -1], [-1, 0, -2, 1], [-1, 0, -2, -1], [0, 1, 1, 2], [0, 1, -1, 2], [0, -1, 1, -2], [0, -1, -1, -2]]) { if (inB(r + lr, c + lc) && !b[ix(r + lr, c + lc)]) add(i, r + d1, c + d2); }
    else if (t === 'R' || t === 'C') for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nr = r + dr, nc = c + dc, screen = false;
      while (inB(nr, nc)) {
        const q = b[ix(nr, nc)];
        if (t === 'R') { if (!q) out.push([i, ix(nr, nc)]); else { if (q[0] !== me) out.push([i, ix(nr, nc)]); break; } }
        else if (!screen) { if (!q) out.push([i, ix(nr, nc)]); else screen = true; }
        else if (q) { if (q[0] !== me) out.push([i, ix(nr, nc)]); break; }
        nr += dr; nc += dc;
      }
    } else if (t === 'P') {
      const f = p === 0 ? -1 : 1; add(i, r + f, c);
      if (!ownHalf(p, r)) { add(i, r, c + 1); add(i, r, c - 1); }
    }
  }
  return out;
}
/** a casa `sq` está atacada pelo jogador `by`? (inclui generais frente a frente) */
function attacked(b: (XPiece | null)[], sq: number, by: number): boolean {
  const them = side(by), [r, c] = rc(sq);
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let nr = r + dr, nc = c + dc, seen = 0;
    while (inB(nr, nc)) {
      const q = b[ix(nr, nc)];
      if (q) {
        if (seen === 0 && q[0] === them && (q[1] === 'R' || (q[1] === 'K' && dc === 0))) return true;
        if (seen === 1 && q[0] === them && q[1] === 'C') return true;
        seen++; if (seen > 1) break;
      }
      nr += dr; nc += dc;
    }
  }
  // cavalo: a perna fica ao lado do cavalo, na diagonal do alvo
  for (const [hr, hc, lr, lc] of [[2, 1, 1, 1], [2, -1, 1, -1], [-2, 1, -1, 1], [-2, -1, -1, -1], [1, 2, 1, 1], [-1, 2, -1, 1], [1, -2, 1, -1], [-1, -2, -1, -1]]) {
    const ar = r + hr, ac = c + hc; if (!inB(ar, ac)) continue;
    const q = b[ix(ar, ac)]; if (q !== them + 'H') continue;
    if (!b[ix(r + lr, c + lc)]) return true;
  }
  // soldado
  const f = by === 0 ? 1 : -1; // soldados vermelhos atacam para cima (r-1), então vêm de r+1
  if (inB(r + f, c) && b[ix(r + f, c)] === them + 'P') return true;
  for (const dc of [1, -1]) if (inB(r, c + dc) && b[ix(r, c + dc)] === them + 'P' && !ownHalf(by, r)) return true;
  return false;
}
const kingAt = (b: (XPiece | null)[], p: number) => b.indexOf(side(p) + 'K');
export const inCheck = (b: (XPiece | null)[], p: number) => attacked(b, kingAt(b, p), 1 - p);
function legal(b: (XPiece | null)[], p: number): [number, number][] {
  return pseudo(b, p).filter(([a, t]) => { const x = b.slice(); x[t] = x[a]; x[a] = null; return !inCheck(x, p); });
}
const key = (s: XState) => s.board.map(x => x ?? '.').join('') + s.turn;
const START = 'RHEAKAEHR/9/1C5C1/P1P1P1P1P/9/9/P1P1P1P1P/1C5C1/9/RHEAKAEHR';
export function xFromRows(rows: string, redBottom = true): (XPiece | null)[] {
  const b: (XPiece | null)[] = [];
  rows.split('/').forEach((row, r) => { for (const ch of row) { if (/\d/.test(ch)) for (let k = 0; k < +ch; k++) b.push(null); else b.push((r >= 5) === redBottom ? 'r' + ch.toUpperCase() : 'b' + ch.toUpperCase()); } });
  return b;
}
/** posição a partir de uma lista de peças: { 'rK': [ 'e1' ] ... } com colunas a–i e fileiras 1–10 (1 = lado vermelho) */
export function xPos(pcs: Record<string, string[]>, turn: 0 | 1 = 0): XState {
  const b: (XPiece | null)[] = Array(90).fill(null);
  for (const [k, list] of Object.entries(pcs)) for (const sq of list) b[ix(10 - Number(sq.slice(1)), 'abcdefghi'.indexOf(sq[0]))] = k;
  return { board: b, turn, quiet: 0, hist: [], moves: 0 };
}
export const xSq = (i: number) => { const [r, c] = rc(i); return 'abcdefghi'[c] + (10 - r); };

function evaluate(b: (XPiece | null)[], me: number) {
  let v = 0;
  for (let i = 0; i < 90; i++) {
    const q = b[i]; if (!q) continue;
    const [r, c] = rc(i), p = q[0] === 'r' ? 0 : 1;
    let x = VAL[q[1]];
    if (q[1] === 'P' && !ownHalf(p, r)) x += 8 + (c >= 2 && c <= 6 ? 4 : 0) + ((p === 0 ? 9 - r : r) >= 6 ? 0 : 3);
    if (q[1] === 'H' || q[1] === 'C') x += c >= 2 && c <= 6 ? 2 : 0;
    if (q[1] === 'R') x += (p === 0 ? r <= 6 : r >= 3) ? 3 : 0;
    v += p === me ? x : -x;
  }
  return v;
}
function search(b: (XPiece | null)[], p: number, depth: number, a: number, beta: number, budget: { n: number }): number {
  budget.n++;
  const ms = legal(b, p);
  if (!ms.length) return -100000 - depth;
  if (depth === 0 || budget.n > 120000) return evaluate(b, p);
  ms.sort((x, y) => (b[y[1]] ? VAL[b[y[1]]![1]] : 0) - (b[x[1]] ? VAL[b[x[1]]![1]] : 0));
  let best = -Infinity;
  for (const [f, t] of ms) {
    const cap = b[t]; b[t] = b[f]; b[f] = null;
    const v = cap && cap[1] === 'K' ? 100000 : -search(b, 1 - p, depth - 1, -beta, -a, budget);
    b[f] = b[t]; b[t] = cap;
    if (v > best) best = v; if (v > a) a = v; if (a >= beta) break;
  }
  return best;
}

export const Xiangqi: TGame<XState> & { inCheck: typeof inCheck } = {
  kind: 'xiangqi', minPlayers: 2, maxPlayers: 2, inCheck,
  init: () => ({ board: xFromRows(START.toLowerCase().split('/').map((r, i) => (i >= 5 ? r.toUpperCase() : r)).join('/')), turn: 0, quiet: 0, hist: [], moves: 0 }),
  current: s => s.turn,
  legalMoves: s => legal(s.board, s.turn).map(([a, b]) => ({ from: `p${a}`, to: `p${b}`, move: [a, b], tone: s.board[b] ? 'capture' : 'move' })),
  apply(s0, m) {
    const s: XState = { board: s0.board.slice(), turn: s0.turn, quiet: s0.quiet, hist: s0.hist.slice(-60), moves: s0.moves + 1 };
    const [a, b] = m.move as number[];
    const cap = s.board[b];
    s.board[b] = s.board[a]; s.board[a] = null;
    s.quiet = cap ? 0 : s.quiet + 1;
    s.turn = (1 - s.turn) as 0 | 1;
    s.hist.push(key(s));
    return s;
  },
  result(s): TResult | null {
    if (!legal(s.board, s.turn).length) return { winner: 1 - s.turn, reason: inCheck(s.board, s.turn) ? 'xeque-mate' : 'adversário sem lances' };
    if (s.quiet >= 120) return { winner: null, reason: '60 lances sem captura' };
    const k = key(s); if (s.hist.filter(x => x === k).length >= 3) return { winner: null, reason: 'repetição de posição' };
    if (!s.board.some(x => x && /[RHCP]/.test(x[1]))) return { winner: null, reason: 'material insuficiente' };
    return null;
  },
  aiMove(s, level, rng) {
    const ms = legal(s.board, s.turn);
    if (!ms.length) return null;
    const pick = (a: number, b: number) => ({ from: `p${a}`, to: `p${b}`, move: [a, b], tone: (s.board[b] ? 'capture' : 'move') as 'capture' | 'move' });
    if (level <= 0) { const caps = ms.filter(([, t]) => s.board[t]); const l = caps.length && rng() < 0.5 ? caps : ms; const [a, b] = l[Math.floor(rng() * l.length)]; return pick(a, b); }
    const depth = [1, 2, 3, 4][level];
    const b = s.board.slice(); let best = ms[0], bv = -Infinity;
    const budget = { n: 0 };
    const order = ms.map(m => ({ m, k: (b[m[1]] ? VAL[b[m[1]]![1]] * 10 : 0) + rng() })).sort((x, y) => y.k - x.k).map(x => x.m);
    for (const [f, t] of order) {
      const cap = b[t]; b[t] = b[f]; b[f] = null;
      const v = -search(b, 1 - s.turn, depth - 1, -Infinity, -bv, budget) + rng() * (level === 1 ? 15 : 1);
      b[f] = b[t]; b[t] = cap;
      if (v > bv) { bv = v; best = [f, t]; }
    }
    return pick(best[0], best[1]);
  },
  describe(s, m) {
    const [a, b] = m.move as number[]; const pc = s.board[a]!;
    return `${XNAMES[pc[1]]} ${xSq(a)}${s.board[b] ? '×' : '–'}${xSq(b)}`;
  },
  seatNames: () => ['Vermelhas', 'Pretas'],
};
