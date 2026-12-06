import { type Color, type GameEngine, type MoveInfo, type Piece, type Status, other, rc, sq } from '../types';

/**
 * Damas — regra brasileira (8x8, regras internacionais):
 * - Peças andam 1 casa na diagonal para frente; capturam para frente e para trás.
 * - Dama (peça coroada) anda e captura a qualquer distância na diagonal ("dama voadora").
 * - Captura é obrigatória e deve-se capturar o MAIOR número de peças possível (lei da maioria).
 * - Peças capturadas só saem do tabuleiro ao fim do lance e não podem ser saltadas duas vezes.
 * - Peão só é promovido se terminar o lance na última fileira.
 * - Sem lances legais = derrota. 20 lances seguidos só de damas sem captura = empate.
 */
type Cell = Piece | null;
export interface CMove { path: string[]; captures: string[] }
const DIRS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const inside = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function initialCheckers(): Cell[][] {
  const b: Cell[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if ((r + c) % 2 === 1) { // casa escura (a1 é escura)
      if (r < 3) b[r][c] = { type: 'm', color: 'b' };
      if (r > 4) b[r][c] = { type: 'm', color: 'w' };
    }
  }
  return b;
}

export class CheckersEngine implements GameEngine {
  kind = 'checkers' as const;
  b: Cell[][];
  t: Color = 'w';
  hist: string[] = [];
  kingMoves = 0; // lances consecutivos só de damas sem captura
  positions: Record<string, number> = {};
  private cache: CMove[] | null = null;

  constructor(pos?: string) {
    this.b = initialCheckers();
    if (pos) this.load(pos);
    this.mark();
  }
  /** posição: "W:a1,c1,Kd4;B:...;t" style simple serialization: 64 chars + turn */
  position(): string {
    let s = '';
    for (const row of this.b) for (const p of row) s += p ? (p.color === 'w' ? (p.type === 'k' ? 'W' : 'w') : (p.type === 'k' ? 'B' : 'b')) : '.';
    return s + ' ' + this.t;
  }
  load(pos: string) {
    const [cells, t] = pos.split(' ');
    this.b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => {
      const ch = cells[r * 8 + c];
      if (ch === '.' || !ch) return null;
      return { type: ch === 'W' || ch === 'B' ? 'k' : 'm', color: (ch.toLowerCase() === 'w' ? 'w' : 'b') as Color };
    }));
    this.t = (t as Color) || 'w';
    this.cache = null; this.hist = []; this.kingMoves = 0; this.positions = {};
  }
  setTurn(c: Color) { this.t = c; this.cache = null; }
  private mark() { const k = this.position(); this.positions[k] = (this.positions[k] || 0) + 1; }
  board() { return this.b.map(r => r.slice()); }
  turn() { return this.t; }

  private capturesFrom(r: number, c: number, p: Piece, captured: string[], path: string[], out: CMove[]) {
    let extended = false;
    for (const [dr, dc] of DIRS) {
      if (p.type === 'm') {
        const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
        if (!inside(r2, c2)) continue;
        const mid = this.b[r1][c1];
        if (mid && mid.color !== p.color && !captured.includes(sq(c1, r1)) && !this.b[r2][c2]) {
          extended = true;
          this.capturesFrom(r2, c2, p, [...captured, sq(c1, r1)], [...path, sq(c2, r2)], out);
        }
      } else {
        let r1 = r + dr, c1 = c + dc;
        while (inside(r1, c1) && !this.b[r1][c1]) { r1 += dr; c1 += dc; }
        if (!inside(r1, c1)) continue;
        const mid = this.b[r1][c1]!;
        if (mid.color === p.color || captured.includes(sq(c1, r1))) continue;
        let r2 = r1 + dr, c2 = c1 + dc;
        while (inside(r2, c2) && !this.b[r2][c2]) {
          extended = true;
          this.capturesFrom(r2, c2, p, [...captured, sq(c1, r1)], [...path, sq(c2, r2)], out);
          r2 += dr; c2 += dc;
        }
      }
    }
    if (!extended && captured.length) out.push({ path, captures: captured });
  }

  legalMoves(): CMove[] {
    if (this.cache) return this.cache;
    const caps: CMove[] = [], quiet: CMove[] = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = this.b[r][c];
      if (!p || p.color !== this.t) continue;
      // tira a peça da origem durante a busca de capturas
      this.b[r][c] = null;
      this.capturesFrom(r, c, p, [], [sq(c, r)], caps);
      this.b[r][c] = p;
      const fwd = p.color === 'w' ? -1 : 1;
      for (const [dr, dc] of DIRS) {
        if (p.type === 'm') {
          if (dr !== fwd) continue;
          const r1 = r + dr, c1 = c + dc;
          if (inside(r1, c1) && !this.b[r1][c1]) quiet.push({ path: [sq(c, r), sq(c1, r1)], captures: [] });
        } else {
          let r1 = r + dr, c1 = c + dc;
          while (inside(r1, c1) && !this.b[r1][c1]) {
            quiet.push({ path: [sq(c, r), sq(c1, r1)], captures: [] });
            r1 += dr; c1 += dc;
          }
        }
      }
    }
    if (caps.length) {
      const max = Math.max(...caps.map(m => m.captures.length));
      this.cache = caps.filter(m => m.captures.length === max);
    } else this.cache = quiet;
    return this.cache;
  }
  movablePieces() { return [...new Set(this.legalMoves().map(m => m.path[0]))]; }
  targets(from: string) {
    return [...new Set(this.legalMoves().filter(m => m.path[0] === from).map(m => m.path[m.path.length - 1]))];
  }
  isPromotion() { return false; }
  notationOf(m: CMove) { return m.path.join(m.captures.length ? 'x' : '-'); }

  private exec(m: CMove): MoveInfo {
    const [fr, fc] = rc(m.path[0]);
    const to = m.path[m.path.length - 1];
    const [tr, tc] = rc(to);
    const p = this.b[fr][fc]!;
    this.b[fr][fc] = null;
    for (const s of m.captures) { const [r, c] = rc(s); this.b[r][c] = null; }
    let promotion: string | undefined;
    const piece = { ...p };
    if (p.type === 'm' && ((p.color === 'w' && tr === 0) || (p.color === 'b' && tr === 7))) { piece.type = 'k'; promotion = 'k'; }
    this.b[tr][tc] = piece;
    if (p.type === 'k' && !m.captures.length) this.kingMoves++; else this.kingMoves = 0;
    if (m.captures.length || p.type === 'm') this.positions = {};
    const notation = this.notationOf(m);
    this.hist.push(notation);
    this.t = other(this.t);
    this.cache = null;
    this.mark();
    return { from: m.path[0], to, notation, captures: m.captures, promotion, path: m.path };
  }
  move(from: string, to: string) {
    const m = this.legalMoves().find(x => x.path[0] === from && x.path[x.path.length - 1] === to);
    return m ? this.exec(m) : null;
  }
  applyNotation(n: string) {
    const m = this.legalMoves().find(x => this.notationOf(x) === n);
    return m ? this.exec(m) : null;
  }
  history() { return this.hist.slice(); }
  status(): Status {
    if (!this.legalMoves().length) return { over: true, winner: other(this.t), reason: 'sem lances' };
    if (this.kingMoves >= 40) return { over: true, winner: null, reason: '20 lances de damas sem captura' };
    if (Object.values(this.positions).some(v => v >= 3)) return { over: true, winner: null, reason: 'repetição tripla' };
    return { over: false, winner: null };
  }
  checkSquare() { return null; }

  // ---- IA ----
  private evaluate(): number {
    let s = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = this.b[r][c]; if (!p) continue;
      let v = p.type === 'k' ? 300 : 100;
      if (p.type === 'm') v += (p.color === 'w' ? 7 - r : r) * 4 + (c > 1 && c < 6 ? 3 : 0);
      s += p.color === 'w' ? v : -v;
    }
    return this.t === 'w' ? s : -s;
  }
  private snapshot() { return { b: this.b.map(r => r.slice()), t: this.t, h: this.hist.length, k: this.kingMoves, p: { ...this.positions } }; }
  private restore(s: ReturnType<CheckersEngine['snapshot']>) {
    this.b = s.b; this.t = s.t; this.hist.length = s.h; this.kingMoves = s.k; this.positions = s.p; this.cache = null;
  }
  private search(depth: number, alpha: number, beta: number): number {
    const ms = this.legalMoves();
    if (!ms.length) return -100000 - depth;
    if (depth === 0) return this.evaluate();
    for (const m of ms) {
      const s = this.snapshot();
      this.exec(m);
      const v = -this.search(depth - 1, -beta, -alpha);
      this.restore(s);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  bestMove(level: number) {
    const ms = [...this.legalMoves()];
    if (!ms.length) return null;
    if (level <= 0) { const m = ms[Math.floor(Math.random() * ms.length)]; return { from: m.path[0], to: m.path[m.path.length - 1] }; }
    const depth = [0, 2, 4, 6][level] ?? 4;
    let best = ms[0], bestV = -Infinity;
    for (const m of ms) {
      const s = this.snapshot();
      this.exec(m);
      let v = -this.search(depth - 1, -Infinity, -(bestV - 10));
      if (Math.abs(v) < 50000) v += Math.random() * 3;
      this.restore(s);
      if (v > bestV) { bestV = v; best = m; }
    }
    return { from: best.path[0], to: best.path[best.path.length - 1] };
  }
}
