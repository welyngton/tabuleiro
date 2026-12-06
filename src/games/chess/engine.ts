import { Chess, type Move, type Square } from 'chess.js';
import type { Color, GameEngine, MoveInfo, Piece, Status } from '../types';

const VAL: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
// simple piece-square tables (white perspective, row 0 = rank 8)
const PST: Record<string, number[]> = {
  p: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
};

export class ChessEngine implements GameEngine {
  kind = 'chess' as const;
  c: Chess;
  constructor(fen?: string) { this.c = new Chess(fen); }
  load(fen: string) { this.c = new Chess(fen, { skipValidation: true }); }
  position() { return this.c.fen(); }
  setTurn(t: Color) {
    const parts = this.c.fen().split(' ');
    parts[1] = t; parts[3] = '-';
    this.c = new Chess(parts.join(' '), { skipValidation: true });
  }
  board(): (Piece | null)[][] {
    return this.c.board().map(r => r.map(p => (p ? { type: p.type, color: p.color } : null)));
  }
  turn(): Color { return this.c.turn(); }
  targets(from: string) {
    return [...new Set(this.c.moves({ square: from as Square, verbose: true }).map(m => m.to))];
  }
  movablePieces() { return [...new Set(this.c.moves({ verbose: true }).map(m => m.from))]; }
  isPromotion(from: string, to: string) {
    return this.c.moves({ square: from as Square, verbose: true }).some(m => m.to === to && !!m.promotion);
  }
  private info(m: Move): MoveInfo {
    const captures: string[] = [];
    if (m.captured) captures.push(m.flags.includes('e') ? m.to[0] + m.from[1] : m.to);
    return { from: m.from, to: m.to, notation: m.san, captures, promotion: m.promotion };
  }
  move(from: string, to: string, promo = 'q') {
    try {
      const needs = this.isPromotion(from, to);
      return this.info(this.c.move({ from, to, promotion: needs ? promo : undefined }));
    } catch { return null; }
  }
  applyNotation(n: string) {
    try { return this.info(this.c.move(n)); } catch { return null; }
  }
  history() { return this.c.history(); }
  status(): Status {
    const c = this.c;
    if (c.isCheckmate()) return { over: true, winner: c.turn() === 'w' ? 'b' : 'w', reason: 'xeque-mate' };
    if (c.isStalemate()) return { over: true, winner: null, reason: 'afogamento' };
    if (c.isInsufficientMaterial()) return { over: true, winner: null, reason: 'material insuficiente' };
    if (c.isThreefoldRepetition()) return { over: true, winner: null, reason: 'repetição tripla' };
    if (c.isDrawByFiftyMoves()) return { over: true, winner: null, reason: 'regra dos 50 lances' };
    return { over: false, winner: null };
  }
  checkSquare() {
    if (!this.c.inCheck()) return null;
    const t = this.c.turn();
    for (const row of this.c.board()) for (const p of row) if (p && p.type === 'k' && p.color === t) return p.square;
    return null;
  }
  private evaluate(): number {
    let s = 0;
    const b = this.c.board();
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = b[r][f]; if (!p) continue;
      const idx = p.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
      const v = VAL[p.type] + PST[p.type][idx];
      s += p.color === 'w' ? v : -v;
    }
    return s;
  }
  private search(depth: number, alpha: number, beta: number): number {
    if (this.c.isCheckmate()) return -100000 - depth;
    if (this.c.isDraw()) return 0;
    if (depth === 0) return (this.c.turn() === 'w' ? 1 : -1) * this.evaluate();
    const moves = this.order(this.c.moves({ verbose: true }));
    for (const m of moves) {
      this.c.move(m);
      const v = -this.search(depth - 1, -beta, -alpha);
      this.c.undo();
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  private order(ms: Move[]) {
    return ms.sort((a, b) => (b.captured ? VAL[b.captured] - VAL[b.piece] / 10 : 0) - (a.captured ? VAL[a.captured] - VAL[a.piece] / 10 : 0));
  }
  bestMove(level: number) {
    const moves = this.order(this.c.moves({ verbose: true }));
    if (!moves.length) return null;
    if (level <= 0) {
      const caps = moves.filter(m => m.captured);
      const pool = caps.length && Math.random() < 0.5 ? caps : moves;
      const m = pool[Math.floor(Math.random() * pool.length)];
      return { from: m.from, to: m.to, promo: m.promotion };
    }
    const depth = level; // 1..3
    let best = moves[0], bestV = -Infinity;
    for (const m of moves) {
      this.c.move(m);
      let v = -this.search(depth - 1, -Infinity, -(bestV - 40));
      if (Math.abs(v) < 50000) v += Math.random() * (level === 1 ? 30 : 5);
      this.c.undo();
      if (v > bestV) { bestV = v; best = m; }
    }
    return { from: best.from, to: best.to, promo: best.promotion };
  }
}
