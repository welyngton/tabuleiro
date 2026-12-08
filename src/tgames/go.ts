import type { Rng, TGame, TMove, TResult } from './types';

/**
 * Go (regras chinesas simplificadas / Tromp-Taylor): pontuação por área (pedras + territórios
 * cercados), komi 7,5 para as brancas, ko simples, suicídio proibido. Dois passes seguidos
 * encerram a partida: capture as pedras mortas antes de passar!
 * Pretas (jogador 0) começam.
 */
export interface GoState { n: number; board: (0 | 1 | null)[]; turn: 0 | 1; ko: number | null; passes: number; caps: [number, number]; komi: number; moves: number; last: number | null; resigned?: number }
const nbCache = new Map<number, number[][]>();
export function neighbors(n: number): number[][] {
  let v = nbCache.get(n);
  if (!v) { v = []; for (let i = 0; i < n * n; i++) { const x = i % n, y = Math.floor(i / n), l: number[] = []; if (x > 0) l.push(i - 1); if (x < n - 1) l.push(i + 1); if (y > 0) l.push(i - n); if (y < n - 1) l.push(i + n); v.push(l); } nbCache.set(n, v); }
  return v;
}
/** grupo e liberdades a partir de uma pedra */
export function groupAt(b: ArrayLike<number | null>, n: number, i: number): { stones: number[]; libs: Set<number> } {
  const nb = neighbors(n), c = b[i], stones: number[] = [], libs = new Set<number>(), seen = new Set<number>([i]), st = [i];
  while (st.length) { const k = st.pop()!; stones.push(k); for (const j of nb[k]) { if (b[j] === null || b[j] === -1) libs.add(j); else if (b[j] === c && !seen.has(j)) { seen.add(j); st.push(j); } } }
  return { stones, libs };
}
/** joga numa cópia; devolve null se ilegal */
export function play(s: GoState, i: number): GoState | null {
  if (s.board[i] !== null || i === s.ko) return null;
  const b = s.board.slice(), p = s.turn, o = (1 - p) as 0 | 1, nb = neighbors(s.n);
  b[i] = p;
  let captured: number[] = [];
  for (const j of nb[i]) if (b[j] === o) { const g = groupAt(b, s.n, j); if (!g.libs.size) { for (const k of g.stones) b[k] = null; captured = captured.concat(g.stones); } }
  if (!groupAt(b, s.n, i).libs.size) return null; // suicídio
  const caps: [number, number] = [s.caps[0], s.caps[1]]; caps[p] += captured.length;
  // ko: capturou exatamente 1 pedra e a pedra jogada ficou sozinha com 1 liberdade
  let ko: number | null = null;
  if (captured.length === 1) { const g = groupAt(b, s.n, i); if (g.stones.length === 1 && g.libs.size === 1) ko = captured[0]; }
  return { ...s, board: b, turn: o, ko, passes: 0, caps, moves: s.moves + 1, last: i };
}
/** pontuação por área: [pretas, brancas(+komi)] e o dono de cada ponto vazio */
export function score(s: GoState): { black: number; white: number; owner: (0 | 1 | null)[] } {
  const owner: (0 | 1 | null)[] = s.board.slice(); const nb = neighbors(s.n); const seen = new Set<number>();
  for (let i = 0; i < s.n * s.n; i++) {
    if (s.board[i] !== null || seen.has(i)) continue;
    const region: number[] = [], st = [i], border = new Set<number>(); seen.add(i);
    while (st.length) { const k = st.pop()!; region.push(k); for (const j of nb[k]) { if (s.board[j] === null) { if (!seen.has(j)) { seen.add(j); st.push(j); } } else border.add(s.board[j]!); } }
    const o = border.size === 1 ? ([...border][0] as 0 | 1) : null;
    for (const k of region) owner[k] = o;
  }
  let black = 0, white = 0;
  for (const o of owner) { if (o === 0) black++; else if (o === 1) white++; }
  return { black, white: white + s.komi, owner };
}
const isEye = (b: (0 | 1 | null)[], n: number, i: number, p: number) => b[i] === null && neighbors(n)[i].every(j => b[j] === p);

// -------- IA: Monte Carlo com AMAF (tempo limitado) --------
function playout(s0: GoState, rng: Rng, amaf: Float64Array, me: number): number {
  const n = s0.n, N2 = n * n, nb = neighbors(n);
  const b: (0 | 1 | null)[] = s0.board.slice();
  let turn = s0.turn, ko = s0.ko, passes = 0;
  const firstBy = new Int8Array(N2).fill(-1);
  const empties: number[] = []; for (let i = 0; i < N2; i++) if (b[i] === null) empties.push(i);
  const limit = N2 * 2;
  for (let t = 0; t < limit && passes < 2; t++) {
    let moved = false;
    for (let tries = empties.length; tries > 0; tries--) {
      const k = Math.floor(rng() * empties.length), i = empties[k];
      if (b[i] !== null) { empties[k] = empties[empties.length - 1]; empties.pop(); continue; }
      if (i === ko || isEye(b, n, i, turn)) continue;
      // tenta jogar
      b[i] = turn; let caps = 0; let capOne = -1;
      for (const j of nb[i]) if (b[j] === 1 - turn) { const g = groupAt(b, n, j); if (!g.libs.size) { for (const q of g.stones) { b[q] = null; empties.push(q); } caps += g.stones.length; capOne = g.stones[0]; } }
      if (!groupAt(b, n, i).libs.size) { b[i] = null; continue; }
      empties[k] = empties[empties.length - 1]; empties.pop();
      ko = caps === 1 ? capOne : null;
      if (firstBy[i] === -1) firstBy[i] = turn;
      turn = (1 - turn) as 0 | 1; passes = 0; moved = true; break;
    }
    if (!moved) { passes++; turn = (1 - turn) as 0 | 1; ko = null; }
  }
  const sc = score({ ...s0, board: b });
  const win = (me === 0 ? sc.black > sc.white : sc.white > sc.black) ? 1 : 0;
  for (let i = 0; i < N2; i++) if (firstBy[i] === me) { amaf[i * 2] += win; amaf[i * 2 + 1]++; }
  return win;
}
function goAI(s: GoState, level: number, rng: Rng): TMove {
  const n = s.n, me = s.turn, legal: number[] = [];
  for (let i = 0; i < n * n; i++) if (play(s, i) && !isEye(s.board, n, i, me)) legal.push(i);
  const passMove: TMove = { from: null, to: 'pass', action: 'pass', label: 'Passar' };
  // o adversário passou e eu estou ganhando: passo também
  const sc = score(s); const ahead = me === 0 ? sc.black > sc.white : sc.white > sc.black;
  if (!legal.length || (s.passes === 1 && ahead && level > 0)) return passMove;
  if (level <= 0) { const i = legal[Math.floor(rng() * legal.length)]; return { from: null, to: `p${i}`, at: i }; }
  // táticas: capturar grupo em atari; salvar grupo próprio em atari
  const tactical = new Map<number, number>();
  const seen = new Set<number>();
  for (let i = 0; i < n * n; i++) {
    if (s.board[i] === null || seen.has(i)) continue;
    const g = groupAt(s.board, n, i); g.stones.forEach(x => seen.add(x));
    if (g.libs.size === 1) { const l = [...g.libs][0]; tactical.set(l, (tactical.get(l) ?? 0) + (s.board[i] === me ? 0.35 : 0.5) * Math.min(4, g.stones.length)); }
  }
  const budget = [0, 250, 900, 2200][level] * (n <= 9 ? 1 : n <= 13 ? 0.8 : 0.6);
  const amaf = new Float64Array(n * n * 2);
  const t0 = performance.now(); let runs = 0, wins = 0;
  while (performance.now() - t0 < budget && runs < 20000) { wins += playout(s, rng, amaf, me); runs++; }
  void wins;
  let best = legal[0], bv = -Infinity;
  for (const i of legal) {
    const w = amaf[i * 2], c = amaf[i * 2 + 1];
    let v = c ? (w + 1) / (c + 2) : 0.3;
    v += tactical.get(i) ?? 0;
    // evita a primeira linha no começo
    const x = i % n, y = Math.floor(i / n), edge = Math.min(x, y, n - 1 - x, n - 1 - y);
    if (s.moves < n && edge === 0) v -= 0.15;
    v += rng() * (level === 1 ? 0.12 : 0.02);
    if (v > bv) { bv = v; best = i; }
  }
  return { from: null, to: `p${best}`, at: best };
}

export const Go: TGame<GoState> & { score: typeof score; withSize: (n: number) => GoState } = {
  kind: 'go', minPlayers: 2, maxPlayers: 2, score,
  withSize: (n: number) => ({ n, board: Array(n * n).fill(null), turn: 0, ko: null, passes: 0, caps: [0, 0], komi: 7.5, moves: 0, last: null }),
  init(players) { return this.withSize(players > 2 ? players : 9); },
  current: s => s.turn,
  legalMoves(s) {
    const out: TMove[] = [];
    for (let i = 0; i < s.n * s.n; i++) if (s.board[i] === null && play(s, i)) out.push({ from: null, to: `p${i}`, at: i });
    out.push({ from: null, to: 'pass', action: 'pass', label: 'Passar' });
    return out;
  },
  apply(s, m) {
    if ((m as any).resign) return { ...s, resigned: s.turn };
    if (m.action === 'pass') return { ...s, turn: (1 - s.turn) as 0 | 1, passes: s.passes + 1, ko: null, moves: s.moves + 1, last: null };
    return play(s, m.at as number)!;
  },
  result(s): TResult | null {
    if (s.resigned !== undefined) return { winner: 1 - s.resigned, reason: 'desistência' };
    if (s.passes >= 2 || s.moves >= s.n * s.n * 3) {
      const sc = score(s); const d = sc.black - sc.white;
      return { winner: d > 0 ? 0 : 1, reason: `${d > 0 ? 'pretas' : 'brancas'} por ${Math.abs(d)} pontos (${sc.black} a ${sc.white})`, points: Math.abs(d) };
    }
    return null;
  },
  aiMove: (s, level, rng) => goAI(s, level, rng),
  describe(s, m) {
    const who = s.turn ? 'Brancas' : 'Pretas';
    if ((m as any).resign) return `${who} desistiram`;
    if (m.action === 'pass') return `${who} passaram`;
    const i = m.at as number; return `${who}: ${'ABCDEFGHJKLMNOPQRST'[i % s.n]}${s.n - Math.floor(i / s.n)}`;
  },
  seatNames: () => ['Pretas', 'Brancas'],
};
/** monta uma posição de Go a partir de linhas de texto: X = pretas, O = brancas, . = vazio */
export function goFrom(rows: string[], turn: 0 | 1 = 0, komi = 7.5): GoState {
  const n = rows.length; const b: (0 | 1 | null)[] = [];
  for (const r of rows) for (const ch of r.replace(/\s/g, '')) b.push(ch === 'X' ? 0 : ch === 'O' ? 1 : null);
  return { n, board: b, turn, ko: null, passes: 0, caps: [0, 0], komi, moves: 10, last: null };
}
