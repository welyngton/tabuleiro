import type { TGame, TMove, TResult } from './types';
import { levelMove } from './ai';

const pid = (i: number) => `p${i}`;
type Cell = 0 | 1 | 2 | null;
const count = (b: Cell[], p: number) => b.reduce<number>((a, x) => a + (x === p ? 1 : 0), 0);

// ====================================================================================
// BOBAIL (Congo) — 5x5. Na sua vez: primeiro move o Bobail uma casa (em qualquer direção),
// depois desliza uma peça sua em linha reta até ser bloqueada. Vence quem levar o Bobail
// para a sua própria fileira inicial, ou deixar o adversário sem poder mover o Bobail.
// ====================================================================================
export interface BobailState { board: Cell[]; turn: 0 | 1; phase: 'bobail' | 'piece'; moves: number }
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const in5 = (x: number, y: number) => x >= 0 && x < 5 && y >= 0 && y < 5;
function bobailMoves(s: BobailState): TMove[] {
  const out: TMove[] = [];
  if (s.phase === 'bobail') {
    const b = s.board.indexOf(2), x = b % 5, y = Math.floor(b / 5);
    for (const [dx, dy] of D8) { const nx = x + dx, ny = y + dy; if (in5(nx, ny) && s.board[ny * 5 + nx] === null) out.push({ from: pid(b), to: pid(ny * 5 + nx), move: [b, ny * 5 + nx] }); }
    return out;
  }
  s.board.forEach((c, i) => {
    if (c !== s.turn) return;
    const x = i % 5, y = Math.floor(i / 5);
    for (const [dx, dy] of D8) {
      let nx = x, ny = y;
      while (in5(nx + dx, ny + dy) && s.board[(ny + dy) * 5 + nx + dx] === null) { nx += dx; ny += dy; }
      if (nx !== x || ny !== y) out.push({ from: pid(i), to: pid(ny * 5 + nx), move: [i, ny * 5 + nx] });
    }
  });
  return out;
}
export const Bobail: TGame<BobailState> = {
  kind: 'bobail', minPlayers: 2, maxPlayers: 2,
  init: () => { const b: Cell[] = Array(25).fill(null); for (let x = 0; x < 5; x++) { b[x] = 0; b[20 + x] = 1; } b[12] = 2; return { board: b, turn: 0, phase: 'piece', moves: 0 }; },
  current: s => s.turn,
  legalMoves: bobailMoves,
  apply(s0, m) {
    const s: BobailState = { ...s0, board: s0.board.slice() };
    const [a, b] = m.move as number[];
    s.board[b] = s.board[a]; s.board[a] = null; s.moves++;
    if (s.phase === 'bobail') s.phase = 'piece'; else { s.phase = 'bobail'; s.turn = (1 - s.turn) as 0 | 1; }
    return s;
  },
  result(s): TResult | null {
    const y = Math.floor(s.board.indexOf(2) / 5);
    if (y === 0) return { winner: 0, reason: 'Bobail chegou à fileira das vermelhas' };
    if (y === 4) return { winner: 1, reason: 'Bobail chegou à fileira das pretas' };
    if (!bobailMoves(s).length) return { winner: 1 - s.turn, reason: s.phase === 'bobail' ? 'Bobail bloqueado' : 'sem lances' };
    if (s.moves >= 300) return { winner: null, reason: 'limite de lances' };
    return null;
  },
  aiMove(s, level, rng) {
    return levelMove(Bobail, s, level, rng, (t, me) => {
      const b = t.board.indexOf(2), y = Math.floor(b / 5), x = b % 5;
      let free = 0; for (const [dx, dy] of D8) if (in5(x + dx, y + dy) && t.board[(y + dy) * 5 + x + dx] === null) free++;
      const toward = me === 0 ? 4 - y : y; // quanto maior, mais perto da minha fileira
      return toward * 12 + (t.turn === me ? free : -free) * 2;
    }, [2, 2, 4, 5], [0, 10, 2, 0]);
  },
  describe(s, m) { const [a, b] = m.move as number[]; return s.phase === 'bobail' ? `Bobail ${a + 1}→${b + 1}` : `${s.turn ? 'Pretas' : 'Vermelhas'}: ${a + 1}→${b + 1}`; },
  seatNames: () => ['Vermelhas', 'Pretas'],
};

// ====================================================================================
// SEEGA (Egito) — 5x5, 12 peças cada. Colocação de 2 em 2 (o centro fica vazio).
// Depois, mova uma casa na horizontal ou vertical. Prenda uma peça adversária entre a
// peça que você moveu e outra sua para capturá-la (a casa central é segura).
// ====================================================================================
export interface SeegaState { board: Cell[]; turn: 0 | 1; hand: [number, number]; placed: number; quiet: number; passes: number }
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function seegaMoves(s: SeegaState): TMove[] {
  const p = s.turn;
  if (s.hand[0] + s.hand[1] > 0) return s.board.map((c, i) => (c === null && i !== 12 ? { from: null, to: pid(i), place: i } : null)).filter(Boolean) as TMove[];
  const out: TMove[] = [];
  s.board.forEach((c, i) => {
    if (c !== p) return;
    const x = i % 5, y = Math.floor(i / 5);
    for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (in5(nx, ny) && s.board[ny * 5 + nx] === null) { const j = ny * 5 + nx; out.push({ from: pid(i), to: pid(j), move: [i, j], tone: seegaCaps(s.board, j, p).length ? 'capture' : 'move' }); } }
  });
  if (!out.length) out.push({ from: null, to: 'pass', action: 'pass', label: 'Sem lances: passar' });
  return out;
}
function seegaCaps(b: Cell[], j: number, p: number) {
  const caps: number[] = []; const x = j % 5, y = Math.floor(j / 5);
  for (const [dx, dy] of D4) {
    const ax = x + dx, ay = y + dy, bx = x + 2 * dx, by = y + 2 * dy;
    if (in5(bx, by) && b[ay * 5 + ax] === 1 - p && b[by * 5 + bx] === p && ay * 5 + ax !== 12) caps.push(ay * 5 + ax);
  }
  return caps;
}
export const Seega: TGame<SeegaState> = {
  kind: 'seega', minPlayers: 2, maxPlayers: 2,
  init: () => ({ board: Array(25).fill(null), turn: 0, hand: [12, 12], placed: 0, quiet: 0, passes: 0 }),
  current: s => s.turn,
  legalMoves: seegaMoves,
  apply(s0, m) {
    const s: SeegaState = { ...s0, board: s0.board.slice(), hand: [s0.hand[0], s0.hand[1]] };
    const p = s.turn;
    if (m.action === 'pass') { s.passes++; s.turn = (1 - p) as 0 | 1; return s; }
    s.passes = 0;
    if (typeof m.place === 'number') {
      s.board[m.place] = p; s.hand[p]--; s.placed++;
      if (s.placed === 2) { s.placed = 0; s.turn = (1 - p) as 0 | 1; }
      if (s.hand[0] + s.hand[1] === 0) s.turn = 1; // quem não colocou por último começa a mover
      return s;
    }
    const [a, b] = m.move as number[];
    s.board[a] = null; s.board[b] = p;
    const caps = seegaCaps(s.board, b, p);
    for (const c of caps) s.board[c] = null;
    s.quiet = caps.length ? 0 : s.quiet + 1;
    s.turn = (1 - p) as 0 | 1;
    return s;
  },
  result(s): TResult | null {
    if (s.hand[0] + s.hand[1] > 0) return null;
    for (const p of [0, 1]) if (count(s.board, p) === 0) return { winner: 1 - p, reason: 'capturou todas as peças' };
    if (s.quiet >= 50 || s.passes >= 2) {
      const a = count(s.board, 0), b = count(s.board, 1);
      return a === b ? { winner: null, reason: 'empate em peças' } : { winner: a > b ? 0 : 1, reason: 'mais peças no fim' };
    }
    return null;
  },
  aiMove(s, level, rng) {
    return levelMove(Seega, s, level, rng, (t, me) => (count(t.board, me) - count(t.board, 1 - me)) * 10 + rng(), [1, 1, 2, 3], [0, 6, 1, 0]);
  },
  describe(s, m) {
    const who = s.turn ? 'Pretas' : 'Vermelhas';
    if (m.action) return `${who} passaram`;
    if (typeof m.place === 'number') return `${who} colocam em ${m.place + 1}`;
    const [a, b] = m.move as number[]; return `${who}: ${a + 1}→${b + 1}${m.tone === 'capture' ? ' (captura)' : ''}`;
  },
  seatNames: () => ['Vermelhas', 'Pretas'],
};

// ====================================================================================
// DARA (Nigéria/Níger) — 5 linhas x 6 colunas, 12 peças cada. Primeiro todos colocam
// (é proibido formar 3 em linha na colocação). Depois mova uma casa na horizontal ou
// vertical: formar exatamente 3 em linha remove uma peça adversária.
// ====================================================================================
export interface DaraState { board: Cell[]; turn: 0 | 1; hand: [number, number]; removing: boolean; quiet: number }
const DW = 6, DH = 5;
function runLen(b: Cell[], i: number, dx: number, dy: number) {
  const p = b[i]; let n = 1; const x = i % DW, y = Math.floor(i / DW);
  for (const s of [1, -1]) { let k = 1; while (true) { const nx = x + s * k * dx, ny = y + s * k * dy; if (nx < 0 || nx >= DW || ny < 0 || ny >= DH || b[ny * DW + nx] !== p) break; n++; k++; } }
  return n;
}
const makesThree = (b: Cell[], i: number) => runLen(b, i, 1, 0) === 3 || runLen(b, i, 0, 1) === 3;
const overThree = (b: Cell[], i: number) => runLen(b, i, 1, 0) > 3 || runLen(b, i, 0, 1) > 3;
function daraMoves(s: DaraState): TMove[] {
  const p = s.turn;
  if (s.removing) return s.board.map((c, i) => (c === 1 - p ? { from: null, to: pid(i), remove: i, tone: 'remove' as const } : null)).filter(Boolean) as TMove[];
  if (s.hand[0] + s.hand[1] > 0) {
    if (s.hand[p] === 0) return [{ from: null, to: 'pass', action: 'pass', label: 'Passar' }];
    const out: TMove[] = [];
    s.board.forEach((c, i) => { if (c !== null) return; const b = s.board.slice(); b[i] = p; if (runLen(b, i, 1, 0) < 3 && runLen(b, i, 0, 1) < 3) out.push({ from: null, to: pid(i), place: i }); });
    return out.length ? out : [{ from: null, to: 'pass', action: 'pass', label: 'Passar' }];
  }
  const out: TMove[] = [];
  s.board.forEach((c, i) => {
    if (c !== p) return; const x = i % DW, y = Math.floor(i / DW);
    for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (nx < 0 || nx >= DW || ny < 0 || ny >= DH) continue; const j = ny * DW + nx; if (s.board[j] !== null) continue;
      const b = s.board.slice(); b[i] = null; b[j] = p; out.push({ from: pid(i), to: pid(j), move: [i, j], tone: makesThree(b, j) && !overThree(b, j) ? 'capture' : 'move' }); }
  });
  return out;
}
export const Dara: TGame<DaraState> = {
  kind: 'dara', minPlayers: 2, maxPlayers: 2,
  init: () => ({ board: Array(DW * DH).fill(null), turn: 0, hand: [12, 12], removing: false, quiet: 0 }),
  current: s => s.turn,
  legalMoves: daraMoves,
  apply(s0, m) {
    const s: DaraState = { ...s0, board: s0.board.slice(), hand: [s0.hand[0], s0.hand[1]] };
    const p = s.turn;
    if (m.action === 'pass') { s.turn = (1 - p) as 0 | 1; return s; }
    if (typeof m.remove === 'number') { s.board[m.remove] = null; s.removing = false; s.quiet = 0; s.turn = (1 - p) as 0 | 1; return s; }
    if (typeof m.place === 'number') { s.board[m.place] = p; s.hand[p]--; s.turn = (1 - p) as 0 | 1; return s; }
    const [a, b] = m.move as number[]; s.board[a] = null; s.board[b] = p; s.quiet++;
    if (makesThree(s.board, b) && !overThree(s.board, b)) s.removing = true; else s.turn = (1 - p) as 0 | 1;
    return s;
  },
  result(s): TResult | null {
    if (s.hand[0] + s.hand[1] > 0 || s.removing) return null;
    for (const p of [0, 1]) if (count(s.board, p) < 3) return { winner: 1 - p, reason: 'adversário não consegue mais fazer linha' };
    if (!daraMoves(s).length) return { winner: 1 - s.turn, reason: 'adversário sem lances' };
    if (s.quiet >= 60) return { winner: null, reason: '30 lances sem captura' };
    return null;
  },
  aiMove(s, level, rng) {
    return levelMove(Dara, s, level, rng, (t, me) => (count(t.board, me) - count(t.board, 1 - me)) * 20 + (t.removing ? (t.turn === me ? 15 : -15) : 0), [1, 1, 2, 3], [0, 8, 1, 0]);
  },
  describe(s, m) {
    const who = s.turn ? 'Pretas' : 'Vermelhas';
    if (m.action) return `${who} passaram`;
    if (typeof m.remove === 'number') return `${who} removem ${m.remove + 1}`;
    if (typeof m.place === 'number') return `${who} colocam em ${m.place + 1}`;
    const [a, b] = m.move as number[]; return `${who}: ${a + 1}→${b + 1}`;
  },
  seatNames: () => ['Vermelhas', 'Pretas'],
};

// ====================================================================================
// YOTÉ (África Ocidental) — 5x6, 12 peças na mão. Na vez: coloque uma peça, mova uma
// casa (horizontal/vertical) ou capture saltando uma peça vizinha. Quem captura ainda
// remove outra peça adversária à escolha (do tabuleiro ou, se não houver, da mão).
// ====================================================================================
export interface YoteState { board: Cell[]; turn: 0 | 1; hand: [number, number]; removing: boolean; quiet: number }
function yoteMoves(s: YoteState): TMove[] {
  const p = s.turn, o = 1 - p;
  if (s.removing) {
    const on = s.board.map((c, i) => (c === o ? { from: null, to: pid(i), remove: i, tone: 'remove' as const } : null)).filter(Boolean) as TMove[];
    if (on.length) return on;
    return [{ from: null, to: 'hand', action: 'pass', label: 'Remover peça da mão', fromHand: true }];
  }
  const out: TMove[] = [];
  if (s.hand[p] > 0) s.board.forEach((c, i) => { if (c === null) out.push({ from: 'hand' + p, to: pid(i), place: i }); });
  s.board.forEach((c, i) => {
    if (c !== p) return; const x = i % DW, y = Math.floor(i / DW);
    for (const [dx, dy] of D4) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || nx >= DW || ny < 0 || ny >= DH) continue;
      const j = ny * DW + nx;
      if (s.board[j] === null) out.push({ from: pid(i), to: pid(j), move: [i, j] });
      else if (s.board[j] === o) { const jx = nx + dx, jy = ny + dy; if (jx >= 0 && jx < DW && jy >= 0 && jy < DH && s.board[jy * DW + jx] === null) out.push({ from: pid(i), to: pid(jy * DW + jx), move: [i, jy * DW + jx], cap: j, tone: 'capture' }); }
    }
  });
  if (!out.length) out.push({ from: null, to: 'pass', action: 'pass', label: 'Sem lances: passar' });
  return out;
}
const yoteTotal = (s: YoteState, p: number) => count(s.board, p) + s.hand[p];
export const Yote: TGame<YoteState> = {
  kind: 'yote', minPlayers: 2, maxPlayers: 2,
  init: () => ({ board: Array(DW * DH).fill(null), turn: 0, hand: [12, 12], removing: false, quiet: 0 }),
  current: s => s.turn,
  legalMoves: yoteMoves,
  apply(s0, m) {
    const s: YoteState = { ...s0, board: s0.board.slice(), hand: [s0.hand[0], s0.hand[1]] };
    const p = s.turn, o = (1 - p) as 0 | 1;
    if (m.fromHand) { s.hand[o] = Math.max(0, s.hand[o] - 1); s.removing = false; s.turn = o; return s; }
    if (m.action === 'pass') { s.quiet++; s.turn = o; return s; }
    if (typeof m.remove === 'number') { s.board[m.remove] = null; s.removing = false; s.turn = o; return s; }
    if (typeof m.place === 'number') { s.board[m.place] = p; s.hand[p]--; s.quiet++; s.turn = o; return s; }
    const [a, b] = m.move as number[]; s.board[a] = null; s.board[b] = p;
    if (typeof m.cap === 'number') { s.board[m.cap] = null; s.quiet = 0; if (yoteTotal(s, o) > 0) s.removing = true; else s.turn = o; }
    else { s.quiet++; s.turn = o; }
    return s;
  },
  result(s): TResult | null {
    if (s.removing) return null;
    for (const p of [0, 1]) if (yoteTotal(s, p) === 0) return { winner: 1 - p, reason: 'adversário ficou sem peças' };
    if (s.quiet >= 60) { const a = yoteTotal(s, 0), b = yoteTotal(s, 1); return a === b ? { winner: null, reason: 'empate em peças' } : { winner: a > b ? 0 : 1, reason: 'mais peças no fim' }; }
    return null;
  },
  aiMove(s, level, rng) {
    return levelMove(Yote, s, level, rng, (t, me) => (yoteTotal(t, me) - yoteTotal(t, 1 - me)) * 10, [1, 1, 2, 3], [0, 6, 1, 0]);
  },
  describe(s, m) {
    const who = s.turn ? 'Pretas' : 'Vermelhas';
    if (m.fromHand) return `${who} removem uma peça da mão adversária`;
    if (m.action) return `${who} passaram`;
    if (typeof m.remove === 'number') return `${who} removem ${m.remove + 1}`;
    if (typeof m.place === 'number') return `${who} colocam em ${m.place + 1}`;
    const [a, b] = m.move as number[]; return `${who}: ${a + 1}→${b + 1}${m.cap !== undefined ? ' (captura)' : ''}`;
  },
  seatNames: () => ['Vermelhas', 'Pretas'],
};

// ====================================================================================
// Jogos de captura por salto em um grafo de linhas: Kharbaga (Marrocos), Gulugufe
// (Moçambique/Malawi) e Queah (Libéria). Captura obrigatória e em sequência.
// ====================================================================================
export interface JumpState { board: Cell[]; turn: 0 | 1; reserve: [number, number]; chain: number | null; quiet: number }
export interface JumpCfg { kind: 'kharbaga' | 'gulugufe' | 'queah'; pts: [number, number][]; lines: number[][]; start: Cell[]; reserve?: number; forwardOnly?: boolean; maxOnBoard?: number }
export function makeJump(cfg: JumpCfg) {
  const n = cfg.pts.length;
  const steps: [number, number][] = [];   // (a,b) vizinhos
  const jumps: [number, number, number][] = [];
  for (const l of cfg.lines) for (let k = 0; k < l.length; k++) {
    if (k + 1 < l.length) { steps.push([l[k], l[k + 1]]); steps.push([l[k + 1], l[k]]); }
    if (k + 2 < l.length) { jumps.push([l[k], l[k + 1], l[k + 2]]); jumps.push([l[k + 2], l[k + 1], l[k]]); }
  }
  const stepFrom: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [a, b] of steps) if (!stepFrom[a].some(x => x[0] === b)) stepFrom[a].push([b, 0]);
  const jumpFrom: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [a, b, c] of jumps) if (!jumpFrom[a].some(x => x[0] === b && x[1] === c)) jumpFrom[a].push([b, c]);
  const fwd = (p: number, a: number, b: number) => !cfg.forwardOnly || (p === 0 ? cfg.pts[b][1] >= cfg.pts[a][1] : cfg.pts[b][1] <= cfg.pts[a][1]);
  const caps = (s: JumpState, i: number) => jumpFrom[i].filter(([b, c]) => s.board[b] === 1 - s.turn && s.board[c] === null).map(([b, c]) => ({ from: pid(i), to: pid(c), move: [i, c], cap: b, tone: 'capture' as const }));
  function moves(s: JumpState): TMove[] {
    const p = s.turn;
    if (s.chain !== null) return caps(s, s.chain);
    const all: TMove[] = [];
    s.board.forEach((c, i) => { if (c === p) all.push(...caps(s, i)); });
    if (all.length) return all;
    s.board.forEach((c, i) => { if (c === p) for (const [b] of stepFrom[i]) if (s.board[b] === null && fwd(p, i, b)) all.push({ from: pid(i), to: pid(b), move: [i, b] }); });
    if (cfg.reserve && s.reserve[p] > 0 && count(s.board, p) < (cfg.maxOnBoard ?? 4)) s.board.forEach((c, i) => { if (c === null) all.push({ from: 'res' + p, to: pid(i), place: i }); });
    return all;
  }
  const total = (s: JumpState, p: number) => count(s.board, p) + s.reserve[p];
  const G: TGame<JumpState> = {
    kind: cfg.kind, minPlayers: 2, maxPlayers: 2,
    init: () => ({ board: cfg.start.slice(), turn: 0, reserve: [cfg.reserve ?? 0, cfg.reserve ?? 0], chain: null, quiet: 0 }),
    current: s => s.turn,
    legalMoves: moves,
    apply(s0, m) {
      const s: JumpState = { ...s0, board: s0.board.slice(), reserve: [s0.reserve[0], s0.reserve[1]] };
      const p = s.turn;
      if (typeof m.place === 'number') { s.board[m.place] = p; s.reserve[p]--; s.quiet++; s.turn = (1 - p) as 0 | 1; return s; }
      const [a, b] = m.move as number[]; s.board[a] = null; s.board[b] = p;
      if (typeof m.cap === 'number') {
        s.board[m.cap] = null; s.quiet = 0; s.chain = b;
        if (!caps(s, b).length) { s.chain = null; s.turn = (1 - p) as 0 | 1; }
      } else { s.quiet++; s.turn = (1 - p) as 0 | 1; }
      return s;
    },
    result(s): TResult | null {
      if (s.chain !== null) return null;
      for (const p of [0, 1]) if (total(s, p) === 0) return { winner: 1 - p, reason: 'capturou todas as peças' };
      if (!moves(s).length) return { winner: 1 - s.turn, reason: 'adversário sem lances' };
      if (s.quiet >= 60) { const a = total(s, 0), b = total(s, 1); return a === b ? { winner: null, reason: '30 lances sem captura' } : { winner: a > b ? 0 : 1, reason: 'mais peças após 30 lances sem captura' }; }
      return null;
    },
    aiMove(s, level, rng) {
      return levelMove(G, s, level, rng, (t, me) => (total(t, me) - total(t, 1 - me)) * 10, [1, 2, 3, 4], [0, 6, 1, 0]);
    },
    describe(s, m) {
      const who = s.turn ? 'Pretas' : 'Vermelhas';
      if (typeof m.place === 'number') return `${who} entram com uma peça em ${m.place + 1}`;
      const [a, b] = m.move as number[]; return `${who}: ${a + 1}${m.cap !== undefined ? '×' : '→'}${b + 1}`;
    },
    seatNames: () => ['Vermelhas', 'Pretas'],
  };
  return G;
}
/** índice de um ponto (x,y) numa lista */
const at = (pts: [number, number][], x: number, y: number) => pts.findIndex(p => p[0] === x && p[1] === y);
function linesFrom(pts: [number, number][], dirs: [number, number][], ok: (x: number, y: number, dx: number, dy: number) => boolean = () => true) {
  const lines: number[][] = [];
  for (const [dx, dy] of dirs) for (const [x, y] of pts) {
    if (at(pts, x - dx, y - dy) >= 0 && ok(x - dx, y - dy, dx, dy)) continue; // não é início de linha
    const l: number[] = []; let cx = x, cy = y;
    while (at(pts, cx, cy) >= 0 && (l.length === 0 || ok(cx - dx, cy - dy, dx, dy))) { l.push(at(pts, cx, cy)); cx += dx; cy += dy; }
    if (l.length >= 2) lines.push(l);
  }
  return lines;
}

// Kharbaga: tabuleiro de alquerque 5x5 com diagonais nos pontos pares.
export const KH_PTS: [number, number][] = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) KH_PTS.push([x, y]);
export const KH_LINES = [
  ...linesFrom(KH_PTS, [[1, 0], [0, 1]]),
  ...linesFrom(KH_PTS, [[1, 1], [1, -1]], (x, y) => (x + y) % 2 === 0),
];
const khStart: Cell[] = KH_PTS.map(([x, y]) => (y < 2 || (y === 2 && x > 2) ? 0 : y > 2 || (y === 2 && x < 2) ? 1 : null));
export const Kharbaga = makeJump({ kind: 'kharbaga', pts: KH_PTS, lines: KH_LINES, start: khStart, forwardOnly: true });

// Gulugufe: "borboleta" — duas asas triangulares ligadas pelo ponto central.
export const GU_PTS: [number, number][] = [[0, 0]];
for (const sx of [-1, 1]) for (let k = 1; k <= 3; k++) for (const y of [-k, 0, k]) GU_PTS.push([sx * k, y]);
export const GU_LINES: number[][] = [
  [-3, -2, -1, 0, 1, 2, 3].map(x => at(GU_PTS, x, x)),
  [-3, -2, -1, 0, 1, 2, 3].map(x => at(GU_PTS, x, -x)),
  [-3, -2, -1, 0, 1, 2, 3].map(x => at(GU_PTS, x, 0)),
  ...[-3, -2, -1, 1, 2, 3].map(x => [-Math.abs(x), 0, Math.abs(x)].map(y => at(GU_PTS, x, y))),
];
const guStart: Cell[] = GU_PTS.map(([x]) => (x < 0 ? 1 : x > 0 ? 0 : null));
export const Gulugufe = makeJump({ kind: 'gulugufe', pts: GU_PTS, lines: GU_LINES, start: guStart });

// Queah: losango de 13 pontos (desenhado girado 45°); 4 peças no tabuleiro e 6 de reserva.
export const QU_PTS: [number, number][] = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (Math.abs(x - 2) + Math.abs(y - 2) <= 2) QU_PTS.push([x, y]);
export const QU_LINES = linesFrom(QU_PTS, [[1, 0], [0, 1]]);
const quStart: Cell[] = QU_PTS.map(([, y]) => (y <= 1 ? 0 : y >= 3 ? 1 : null));
export const Queah = makeJump({ kind: 'queah', pts: QU_PTS, lines: QU_LINES, start: quStart, reserve: 6, maxOnBoard: 4 });
