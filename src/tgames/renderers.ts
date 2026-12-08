import type Phaser from 'phaser';
import type { Renderer, Sprite, Spot, Label, ViewCtx } from './TableView';
import { LUDO_HEX, ludoPawnSVG, dieSVG, dominoSVG, pegSVG, discSVG } from './art';
import { absPos, SAFE_REL, type LudoState } from './ludo';
import type { BgState } from './backgammon';
import { Domino, tileId, type DomState, type Tile } from './domino';
import { POINTS, ADJ, type MorrisState } from './morris';
import type { PegState } from './peg';
import type { TKind } from './types';
import { AF_RENDERERS, xiangqiRenderer, battleRenderer, goRenderer } from './renderers2';

const hex = (s: string) => parseInt(s.slice(1), 16);
const dice = () => Object.fromEntries([1, 2, 3, 4, 5, 6].map(v => [`d${v}`, [dieSVG(v, 96), 96, 96] as [string, number, number]]));
function star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, color: number, alpha = 1) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; pts.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr }); }
  g.fillStyle(color, alpha); g.fillPoints(pts as any, true);
}
/** cartão com "lateral" (estilo 2D com profundidade) */
function slab(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, r: number, top: number, side: number, depth = 8) {
  g.fillStyle(0x000000, 0.22); g.fillRoundedRect(x + 4, y + depth + 4, w, h, r);
  g.fillStyle(side, 1); g.fillRoundedRect(x, y + depth, w, h, r);
  g.fillStyle(top, 1); g.fillRoundedRect(x, y, w, h, r);
}

// ======================= LUDO =======================
const C = 64, LW = 15 * C;
export const TRACK: [number, number][] = (() => {
  const t: [number, number][] = [];
  for (let x = 1; x <= 5; x++) t.push([x, 6]);
  for (let y = 5; y >= 0; y--) t.push([6, y]);
  t.push([7, 0]);
  for (let y = 0; y <= 5; y++) t.push([8, y]);
  for (let x = 9; x <= 14; x++) t.push([x, 6]);
  t.push([14, 7]);
  for (let x = 14; x >= 9; x--) t.push([x, 8]);
  for (let y = 9; y <= 14; y++) t.push([8, y]);
  t.push([7, 14]);
  for (let y = 14; y >= 9; y--) t.push([6, y]);
  for (let x = 5; x >= 0; x--) t.push([x, 8]);
  t.push([0, 7]); t.push([0, 6]);
  return t.slice(0, 52);
})();
const HOMECOL = (c: number, k: number): [number, number] => [[k, 7], [7, k], [14 - k, 7], [7, 14 - k]][c] as [number, number]; // k = 1..5
const YARD: [number, number][] = [[0, 0], [9, 0], [9, 9], [0, 9]];
const yardSpot = (c: number, i: number): [number, number] => { const [x, y] = YARD[c]; return [(x + 1.75 + (i % 2) * 2.5) * C, (y + 1.75 + Math.floor(i / 2) * 2.5) * C]; };
const CENTER_OF: [number, number][] = [[6.45, 7.5], [7.5, 6.45], [8.55, 7.5], [7.5, 8.55]];
function ludoCell(c: number, rel: number, i = 0): [number, number] {
  if (rel === -1) return yardSpot(c, i);
  if (rel === 56) { const [x, y] = CENTER_OF[c]; const o = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]][i]; return [(x + o[0] * (c % 2 ? 1 : 0.6)) * C, (y + o[1] * (c % 2 ? 0.6 : 1)) * C]; }
  const [x, y] = rel <= 50 ? TRACK[absPos(c, rel)] : HOMECOL(c, rel - 50);
  return [(x + 0.5) * C, (y + 0.5) * C];
}
export const ludoRenderer: Renderer<LudoState> = {
  W: LW, H: LW,
  textures: () => ({ ...Object.fromEntries([0, 1, 2, 3].map(c => [`lp${c}`, [ludoPawnSVG(c, 96), 96, 96]])), ...dice() }),
  drawStatic(g) {
    slab(g, 6, 6, LW - 12, LW - 22, 26, 0xffffff, 0xc5d3dc, 10);
    LUDO_HEX.forEach((p, c) => {
      const [x, y] = YARD[c];
      g.fillStyle(hex(p.top)); g.fillRoundedRect(x * C + 10, y * C + 10, 6 * C - 20, 6 * C - 20, 22);
      g.fillStyle(hex(p.side)); g.fillRoundedRect(x * C + 10, y * C + 6 * C - 26, 6 * C - 20, 16, { tl: 0, tr: 0, bl: 22, br: 22 });
      g.fillStyle(0xffffff); g.fillRoundedRect(x * C + 42, y * C + 42, 6 * C - 84, 6 * C - 84, 18);
      for (let i = 0; i < 4; i++) { const [sx, sy] = yardSpot(c, i); g.fillStyle(hex(p.side)); g.fillCircle(sx, sy + 4, 30); g.fillStyle(hex(p.board)); g.fillCircle(sx, sy, 30); g.fillStyle(0xffffff, 0.35); g.fillCircle(sx - 8, sy - 8, 9); }
    });
    const cell = (x: number, y: number, fill: number) => { g.fillStyle(0xd7e2e9); g.fillRoundedRect(x * C + 2, y * C + 2, C - 4, C - 4, 10); g.fillStyle(fill); g.fillRoundedRect(x * C + 2, y * C + 2, C - 4, C - 7, 10); };
    TRACK.forEach(([x, y], i) => {
      const startOf = [0, 13, 26, 39].indexOf(i);
      cell(x, y, startOf >= 0 ? hex(LUDO_HEX[startOf].top) : 0xffffff);
      if (SAFE_REL.includes(i)) star(g, (x + 0.5) * C, (y + 0.48) * C, 20, startOf >= 0 ? 0xffffff : 0xc5d3dc, startOf >= 0 ? 0.9 : 1);
    });
    for (let c = 0; c < 4; c++) for (let k = 1; k <= 5; k++) { const [x, y] = HOMECOL(c, k); cell(x, y, hex(LUDO_HEX[c].board)); }
    // centro: quatro triângulos
    const cx = 7.5 * C, cy = 7.5 * C, a = 6 * C + 2, b = 9 * C - 2;
    const tri = [[a, a, a, b], [a, a, b, a], [b, a, b, b], [a, b, b, b]];
    tri.forEach(([x1, y1, x2, y2], c) => { g.fillStyle(hex(LUDO_HEX[c].top)); g.fillTriangle(x1, y1, x2, y2, cx, cy); });
    g.fillStyle(0xffffff, 0.9); g.fillCircle(cx, cy, 16);
    star(g, cx, cy, 13, 0xffd23f);
  },
  sprites(s) {
    const out: Sprite[] = [];
    for (const c of s.seats) {
      // peões empilhados na mesma casa ficam lado a lado
      const groups = new Map<number, number[]>();
      s.pawns[c].forEach((p, i) => { if (p >= 0 && p < 56) { const k = p; groups.set(k, [...(groups.get(k) ?? []), i]); } });
      s.pawns[c].forEach((p, i) => {
        let [x, y] = ludoCell(c, p, i);
        let sc = 0.78;
        const grp = p >= 0 && p < 56 ? groups.get(p)! : [i];
        if (grp.length > 1) { const k = grp.indexOf(i); x += (k - (grp.length - 1) / 2) * 16; sc = 0.66; }
        if (p === 56) sc = 0.5;
        out.push({ id: `pw${c}-${i}`, key: `lp${c}`, x, y: y - 7, scale: sc * 1.1, depth: 10 + y / 100 });
      });
    }
    // peões de outras cores no mesmo quadrado absoluto: desloca um pouco
    const byAbs = new Map<string, Sprite[]>();
    for (const sp of out) { const k = `${Math.round(sp.x / C)}-${Math.round(sp.y / C)}`; byAbs.set(k, [...(byAbs.get(k) ?? []), sp]); }
    const color = s.seats[s.turn];
    const [yx, yy] = YARD[color];
    const v = s.dice ?? s.lastRoll;
    if (v) out.push({ id: 'die', key: `d${v}`, x: (yx + 3) * C, y: (yy + 3) * C, scale: 1.05, depth: 40, alpha: s.dice ? 1 : 0.55 });
    return out;
  },
  spot(s, id) {
    let m = /^pw(\d)-(\d)$/.exec(id);
    if (m) { const c = +m[1], i = +m[2]; const [x, y] = ludoCell(c, s.pawns[c][i], i); return { x, y, w: C * 1.05, h: C * 1.05 }; }
    m = /^sq(\d)-(\d+)$/.exec(id);
    if (m) { const [x, y] = ludoCell(+m[1], +m[2], 0); return { x, y, w: C, h: C }; }
    return null;
  },
  path(prev, mv) {
    if (mv.action || typeof mv.pawn !== 'number') return null;
    const c = prev.seats[prev.turn], i = mv.pawn as number, from = prev.pawns[c][i], to = mv.target as number;
    const pts: [number, number][] = [];
    if (from === -1) { pts.push(ludoCell(c, -1, i), ludoCell(c, 0)); }
    else for (let r = from; r <= to; r++) pts.push(ludoCell(c, r, i));
    return { id: `pw${c}-${i}`, pts: pts.map(([x, y]) => [x, y - 7]) };
  },
};

// ======================= GAMÃO =======================
const BW = 1120, BH = 800, PW = 66, L0 = 50, BAR0 = L0 + 6 * PW, BAR1 = BAR0 + 84, R1 = BAR1 + 6 * PW, TRAY = R1 + 40, TOP = 44, BOT = BH - 56;
const vis = (i: number, flip: boolean) => (flip ? 25 - i : i);
function pointX(i: number): number {
  if (i <= 6) return R1 - (i - 0.5) * PW;
  if (i <= 12) return BAR0 - (i - 6.5) * PW;
  if (i <= 18) return L0 + (i - 12.5) * PW;
  return BAR1 + (i - 18.5) * PW;
}
const isTop = (i: number) => i >= 13;
const stackY = (top: boolean, k: number, n: number) => { const sp = n > 5 ? Math.min(58, 280 / (n - 1)) : 58; return top ? TOP + 34 + k * sp : BOT - 34 - k * sp; };
export const bgRenderer: Renderer<BgState> = {
  W: BW, H: BH,
  textures: () => ({ bw: [discSVG('w', 96), 96, 96], bb: [discSVG('b', 96), 96, 96], ...dice(),
    sw: [`<svg xmlns="http://www.w3.org/2000/svg" width="70" height="20"><rect x="2" y="4" width="66" height="14" rx="5" fill="#5E7482"/><rect x="2" y="2" width="66" height="12" rx="5" fill="#F7FBFD"/></svg>`, 70, 20],
    sb: [`<svg xmlns="http://www.w3.org/2000/svg" width="70" height="20"><rect x="2" y="4" width="66" height="14" rx="5" fill="#1A242C"/><rect x="2" y="2" width="66" height="12" rx="5" fill="#55697A"/></svg>`, 70, 20] }),
  drawStatic(g) {
    slab(g, 10, 8, BW - 20, BH - 30, 28, 0x8a5a3b, 0x5e3a24, 12);
    g.fillStyle(0x2f8f6e); g.fillRoundedRect(L0 - 10, TOP - 10, 6 * PW + 20, BOT - TOP + 20, 14); g.fillRoundedRect(BAR1 - 10, TOP - 10, 6 * PW + 20, BOT - TOP + 20, 14);
    g.fillStyle(0x6d4429); g.fillRoundedRect(BAR0 + 12, TOP - 10, BAR1 - BAR0 - 24, BOT - TOP + 20, 12);
    g.fillStyle(0x6d4429); g.fillRoundedRect(TRAY, TOP - 10, 70, BOT - TOP + 20, 12);
    g.fillStyle(0x4f2f1c); g.fillRoundedRect(TRAY + 6, TOP - 4, 58, (BOT - TOP) / 2 - 12, 10); g.fillRoundedRect(TRAY + 6, (TOP + BOT) / 2 + 8, 58, (BOT - TOP) / 2 - 12, 10);
    for (let i = 1; i <= 24; i++) {
      const x = pointX(i), top = isTop(i), y0 = top ? TOP : BOT, y1 = top ? TOP + 300 : BOT - 300;
      const col = i % 2 ? 0xf2e2c4 : 0xe0624d;
      g.fillStyle(0x000000, 0.12); g.fillTriangle(x - PW / 2 + 5, y0, x + PW / 2 - 1, y0, x + 2, y1 + (top ? 4 : -4));
      g.fillStyle(col); g.fillTriangle(x - PW / 2 + 3, y0, x + PW / 2 - 3, y0, x, y1);
    }
  },
  sprites(s, v) {
    const out: Sprite[] = [];
    for (let i = 1; i <= 24; i++) {
      const n = Math.abs(s.board[i]); if (!n) continue;
      const key = s.board[i] > 0 ? 'bw' : 'bb';
      const vi = vis(i, v.flip);
      for (let k = 0; k < n; k++) out.push({ id: `c${i}-${k}`, key, x: pointX(vi), y: stackY(isTop(vi), k, n), scale: 0.78, depth: 10 + k });
    }
    const barX = (BAR0 + BAR1) / 2;
    for (const p of [0, 1] as const) {
      const low = (p === 0) !== v.flip;
      for (let k = 0; k < s.bar[p]; k++) out.push({ id: `bar${p}-${k}`, key: p ? 'bb' : 'bw', x: barX, y: low ? BH / 2 + 70 + k * 40 : BH / 2 - 70 - k * 40, scale: 0.78, depth: 20 + k });
      for (let k = 0; k < s.off[p]; k++) out.push({ id: `off${p}-${k}`, key: p ? 'sb' : 'sw', x: TRAY + 35, y: low ? BOT - 14 - k * 14 : TOP + 10 + k * 14, scale: 0.8, depth: 10 + k });
    }
    if (s.rolled.length) {
      const used = s.dice.length ? (s.rolled[0] === s.rolled[1] ? 4 - s.dice.length : 2 - s.dice.length) : 4;
      const dx = (s.turn === 0) !== v.flip ? (BAR1 + R1) / 2 : (L0 + BAR0) / 2;
      const dbl = s.rolled[0] === s.rolled[1];
      s.rolled.forEach((d, k) => {
        const dim = !s.dice.length || (dbl ? used >= (k + 1) * 2 : !s.dice.includes(d));
        out.push({ id: `die${k}`, key: `d${d}`, x: dx - 45 + k * 90, y: BH / 2 - 6, scale: 0.85, depth: 40, angle: k ? 8 : -6, alpha: dim ? 0.4 : 1 });
      });
    }
    return out;
  },
  labels(s, v) {
    let pw = s.bar[0] * 25, pb = s.bar[1] * 25;
    for (let i = 1; i <= 24; i++) { if (s.board[i] > 0) pw += s.board[i] * i; if (s.board[i] < 0) pb += -s.board[i] * (25 - i); }
    const lowW = !v.flip;
    return [
      { id: 'pw', text: `${pw}`, x: (BAR0 + BAR1) / 2, y: lowW ? BOT + 30 : TOP - 26, size: 22, color: '#F7FBFD' },
      { id: 'pb', text: `${pb}`, x: (BAR0 + BAR1) / 2, y: lowW ? TOP - 26 : BOT + 30, size: 22, color: '#b9c8d2' },
    ];
  },
  spot(s, id, v) {
    let m = /^pt(\d+)$/.exec(id);
    if (m) {
      const i = +m[1], vi = vis(i, v.flip), top = isTop(vi), n = Math.abs(s.board[i]);
      return { x: pointX(vi), y: top ? TOP + 160 : BOT - 160, w: PW, h: 330, mx: pointX(vi), my: stackY(top, Math.max(0, Math.min(n, 5)), Math.max(n, 1)) };
    }
    m = /^bar(\d)$/.exec(id);
    if (m) { const low = (+m[1] === 0) !== v.flip; return { x: (BAR0 + BAR1) / 2, y: low ? BH / 2 + 120 : BH / 2 - 120, w: 70, h: 220, my: low ? BH / 2 + 70 : BH / 2 - 70 }; }
    m = /^off(\d)$/.exec(id);
    if (m) { const low = (+m[1] === 0) !== v.flip; return { x: TRAY + 35, y: low ? BOT - 160 : TOP + 160, w: 70, h: 330 }; }
    return null;
  },
};

// ======================= DOMINÓ =======================
const DW = 1120, DH = 820, TS = 0.78, TL = 124 * TS, TT = 64 * TS;
type Placed = { x: number; y: number; angle: number };
function chainLayout(s: DomState): { pos: Placed[]; L: Spot; R: Spot } {
  const n = s.chain.length, o = s.lefts ?? 0;
  const pos: Placed[] = new Array(n);
  const minX = 70, maxX = DW - 70, cy = DH / 2 - 10, rowH = 124;
  const dbl = (t: Tile) => t[0] === t[1];
  const len = (t: Tile) => (dbl(t) ? TT : TL);
  // lado direito (a partir da primeira)
  const walk = (dir: 1 | -1) => {
    let x = DW / 2, y = cy, d: number = dir, row = 0;
    const idxs = dir === 1 ? Array.from({ length: n - o }, (_, k) => o + k) : Array.from({ length: o }, (_, k) => o - 1 - k);
    let first = true;
    for (const i of idxs) {
      const t = s.chain[i], l = len(t);
      if (first && dir === 1) { pos[i] = { x, y, angle: dbl(t) ? 0 : -90 }; x += l / 2; first = false; continue; }
      if (first && dir === -1) { const t0 = s.chain[o]; x = DW / 2 - (t0 ? len(t0) / 2 : 0); first = false; }
      let cx = x + d * (l / 2 + 2);
      if (cx + l / 2 > maxX || cx - l / 2 < minX) { row++; y = cy + dir * rowH * row; d = -d; x = d === 1 ? minX - 2 : maxX + 2; cx = x + d * (l / 2 + 2); }
      // ângulo: o número que encosta no vizinho anterior fica do lado dele
      const towardPrevOnLeft = d === 1;
      const ang = dbl(t) ? 0 : (dir === 1 ? (towardPrevOnLeft ? -90 : 90) : (towardPrevOnLeft ? 90 : -90));
      pos[i] = { x: cx, y, angle: ang };
      x = cx + d * (l / 2);
    }
    // próximo encaixe
    let nx = x + d * (TL / 2 + 2);
    let ny = y;
    if (nx + TL / 2 > maxX || nx - TL / 2 < minX) { ny = cy + dir * rowH * (row + 1); nx = d === 1 ? maxX - TL / 2 : minX + TL / 2; }
    return { x: nx, y: ny, w: TL + 10, h: TT + 26 } as Spot;
  };
  if (!n) { const c = { x: DW / 2, y: cy, w: TL + 10, h: TT + 26 }; return { pos, L: c, R: c }; }
  const R = walk(1), L = walk(-1);
  return { pos, L, R };
}
export const dominoRenderer: Renderer<DomState> = {
  W: DW, H: DH,
  textures: () => {
    const t: Record<string, [string, number, number]> = { dback: [dominoSVG(0, 0, true), 64, 124] };
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) { t[`dt${a}${b}`] = [dominoSVG(a, b), 64, 124]; t[`dt${b}${a}`] = [dominoSVG(b, a), 64, 124]; }
    return t;
  },
  drawStatic(g) {
    slab(g, 8, 8, DW - 16, DH - 26, 30, 0x2e7d5b, 0x1d5a40, 12);
    g.fillStyle(0x358f69); g.fillRoundedRect(34, 150, DW - 68, DH - 310, 26);
    g.lineStyle(3, 0x52b088, 0.5); g.strokeRoundedRect(44, 160, DW - 88, DH - 330, 20);
  },
  sprites(s, v) {
    const me = v.me ?? s.turn, opp = 1 - me;
    const out: Sprite[] = [];
    const lay = chainLayout(s);
    s.chain.forEach((t, i) => { const p = lay.pos[i]; out.push({ id: tileId(t), key: `dt${t[0]}${t[1]}`, x: p.x, y: p.y, angle: p.angle, scale: TS, depth: 10 }); });
    const row = (h: Tile[], y: number, face: boolean) => {
      const gap = Math.min(78, 900 / Math.max(1, h.length));
      h.forEach((t, k) => out.push({ id: tileId(t), key: face ? `dt${t[0]}${t[1]}` : 'dback', x: DW / 2 + (k - (h.length - 1) / 2) * gap, y, scale: face ? 1 : 0.7, depth: 20 + k }));
    };
    row(s.hands[opp], 70, false);
    row(s.hands[me], DH - 84, true);
    s.stock.forEach((_, k) => { if (k < 6) out.push({ id: `stock${k}`, key: 'dback', x: DW - 70 - k * 4, y: 66 - k * 3, scale: 0.55, depth: 5 + k, angle: 90 }); });
    return out;
  },
  labels(s, v) {
    const me = v.me ?? s.turn;
    const e = Domino.ends(s);
    return [
      { id: 'stock', text: `Monte: ${s.stock.length}`, x: DW - 90, y: 126, size: 22 },
      { id: 'opp', text: `${s.hands[1 - me].length} pedras`, x: 90, y: 70, size: 22 },
      ...(e ? [{ id: 'ends', text: `Pontas: ${e[0]} e ${e[1]}`, x: 150, y: DH - 196, size: 22, color: '#ffe9a8' } as Label] : []),
    ];
  },
  spot(s, id, v) {
    if (id === 'L' || id === 'R') { const l = chainLayout(s); return l[id]; }
    const me = v.me ?? s.turn;
    const h = s.hands[me]; const k = h.findIndex(t => tileId(t) === id);
    if (k >= 0) { const gap = Math.min(78, 900 / Math.max(1, h.length)); return { x: DW / 2 + (k - (h.length - 1) / 2) * gap, y: DH - 84, w: Math.min(gap, 64), h: 116 }; }
    const ci = s.chain.findIndex(t => tileId(t) === id);
    if (ci >= 0) { const p = chainLayout(s).pos[ci]; const flat = Math.abs(p.angle) === 90; return { x: p.x, y: p.y, w: flat ? TL : TT, h: flat ? TT : TL }; }
    return null;
  },
};

// ======================= TRILHA =======================
const MW = 1000, MH = 820, MX = (x: number) => 200 + x * 100, MY = (y: number) => 110 + y * 100;
export const morrisRenderer: Renderer<MorrisState> = {
  W: MW, H: MH,
  textures: () => ({ mw: [discSVG('w', 112), 112, 112], mb: [discSVG('b', 112), 112, 112] }),
  drawStatic(g) {
    slab(g, 140, 50, 720, 720, 34, 0xf3d9a4, 0xc79a55, 14);
    g.lineStyle(10, 0x8a5a2b);
    const seen = new Set<string>();
    ADJ.forEach((ns, i) => ns.forEach(j => { const k = i < j ? `${i}-${j}` : `${j}-${i}`; if (seen.has(k)) return; seen.add(k); g.lineBetween(MX(POINTS[i][0]), MY(POINTS[i][1]), MX(POINTS[j][0]), MY(POINTS[j][1])); }));
    for (const [x, y] of POINTS) { g.fillStyle(0x6b4220); g.fillCircle(MX(x), MY(y), 15); g.fillStyle(0xf8e7c2); g.fillCircle(MX(x), MY(y), 8); }
    g.fillStyle(0x2c3a44, 0.6); g.fillRoundedRect(20, 60, 100, 700, 20); g.fillRoundedRect(880, 60, 100, 700, 20);
  },
  sprites(s) {
    const out: Sprite[] = [];
    s.board.forEach((p, i) => { if (p !== null) out.push({ id: `p${i}`, key: p ? 'mb' : 'mw', x: MX(POINTS[i][0]), y: MY(POINTS[i][1]) - 4, scale: 0.8, depth: 10 + POINTS[i][1] }); });
    for (const p of [0, 1]) for (let k = 0; k < s.toPlace[p]; k++) out.push({ id: `r${p}-${k}`, key: p ? 'mb' : 'mw', x: p ? 930 : 70, y: 110 + k * 75, scale: 0.62, depth: 5 + k });
    return out;
  },
  labels(s) {
    const n = (p: number) => s.board.filter(x => x === p).length;
    return [{ id: 'w', text: `${n(0)}`, x: 70, y: 790, size: 24 }, { id: 'b', text: `${n(1)}`, x: 930, y: 790, size: 24, color: '#b9c8d2' }];
  },
  spot(_s, id) { const m = /^p(\d+)$/.exec(id); if (!m) return null; const [x, y] = POINTS[+m[1]]; return { x: MX(x), y: MY(y), w: 86, h: 86 }; },
};

// ======================= RESTA UM =======================
const PWD = 840, PX = (x: number) => 120 + x * 100;
export const pegRenderer: Renderer<PegState> = {
  W: PWD, H: PWD,
  textures: () => ({ peg: [pegSVG(96), 96, 96] }),
  drawStatic(g) {
    g.fillStyle(0x000000, 0.22); g.fillCircle(PWD / 2 + 6, PWD / 2 + 14, 400);
    g.fillStyle(0x7a4a26); g.fillCircle(PWD / 2, PWD / 2 + 10, 400);
    g.fillStyle(0xb7773f); g.fillCircle(PWD / 2, PWD / 2, 400);
    g.fillStyle(0xc98b4f); g.fillCircle(PWD / 2, PWD / 2, 370);
  },
  sprites(s) {
    const out: Sprite[] = [];
    s.holes.forEach(([x, y], i) => out.push({ id: `hole${i}`, key: '__hole', x: PX(x), y: PX(y), depth: 1 }));
    s.holes.forEach(([x, y], i) => { if (s.pegs[i]) out.push({ id: `h${i}`, key: 'peg', x: PX(x), y: PX(y) - 8, scale: 0.85, depth: 10 + y }); });
    return out;
  },
  labels(s) { return [{ id: 'n', text: `Pinos: ${s.pegs.filter(Boolean).length}`, x: PWD / 2, y: 40, size: 28 }]; },
  spot(s, id) { const m = /^h(\d+)$/.exec(id); if (!m) return null; const [x, y] = s.holes[+m[1]]; return { x: PX(x), y: PX(y), w: 92, h: 92 }; },
};
// buraco do Resta Um
(pegRenderer as any).textures = ((base) => () => ({ ...base(), __hole: [`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><circle cx="30" cy="30" r="22" fill="#6b3d1c"/><circle cx="30" cy="33" r="19" fill="#3e220f"/></svg>`, 60, 60] }))(pegRenderer.textures);

export const RENDERERS: Record<TKind, Renderer<any>> = { ludo: ludoRenderer, backgammon: bgRenderer, domino: dominoRenderer, morris: morrisRenderer, peg: pegRenderer,
  ...AF_RENDERERS, xiangqi: xiangqiRenderer, battleship: battleRenderer, go: goRenderer(9) };
/** renderizador conforme o estado (o Go muda de tamanho) */
export const rendererFor = (kind: TKind, s?: any): Renderer<any> => (kind === 'go' && s?.n ? goRenderer(s.n) : RENDERERS[kind]);
export type { ViewCtx };
