import type Phaser from 'phaser';
import type { Renderer, Sprite, Spot, Label } from './TableView';
import { afPieceSVG, tttSVG, xqPieceSVG, XQ_CHARS, goStoneSVG, goMarkSVG, goTerrSVG, shipSVG, fireSVG, splashSVG } from './art2';
import { GEOM, fit, type Geom } from './geom';
import type { AfKind } from './types';
import { inCheck, type XState } from './xiangqi';
import { score, type GoState } from './go';
import { N as BN, sunk, type BsState } from './battleship';

const pid = (i: number) => `p${i}`;
const num = (m: RegExpExecArray | null) => (m ? +m[1] : -1);

// ======================= MADEIRA COM PADRÃO AFRICANO =======================
/**
 * Moldura de madeira escura com faixa de triângulos em zigue-zague (ocre/terracota sobre preto),
 * pontinhos claros e losangos nos cantos — padrão original inspirado em tecidos e entalhes africanos.
 */
export function africanFrame(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, band = 34) {
  g.fillStyle(0x000000, 0.25); g.fillRoundedRect(x + 6, y + 16, w, h, 30);
  g.fillStyle(0x4a2810); g.fillRoundedRect(x, y + 10, w, h, 30);
  g.fillStyle(0x6e3d1b); g.fillRoundedRect(x, y, w, h, 30);
  // faixa
  const bx = x + 14, by = y + 14, bw = w - 28, bh = h - 28;
  g.fillStyle(0x24150b); g.fillRoundedRect(bx, by, bw, bh, 20);
  const tri = (len: number, ox: number, oy: number, horiz: boolean, flip: boolean) => {
    const n = Math.max(2, Math.round(len / band)); const st = len / n;
    for (let k = 0; k < n; k++) {
      const a = k * st, col = k % 2 ? 0xc2502e : 0xe3a33b;
      g.fillStyle(col);
      if (horiz) { const yb = flip ? oy : oy + band - 8, yt = flip ? oy + band - 8 : oy; g.fillTriangle(ox + a + 3, yb, ox + a + st - 3, yb, ox + a + st / 2, yt); g.fillStyle(0xf6e3c0); g.fillCircle(ox + a + st, flip ? oy + band - 12 : oy + 4, 2.6); }
      else { const xb = flip ? ox : ox + band - 8, xt = flip ? ox + band - 8 : ox; g.fillTriangle(xb, oy + a + 3, xb, oy + a + st - 3, xt, oy + a + st / 2); g.fillStyle(0xf6e3c0); g.fillCircle(flip ? ox + band - 12 : ox + 4, oy + a + st, 2.6); }
    }
  };
  tri(bw - 2 * band, bx + band, by + 4, true, false);
  tri(bw - 2 * band, bx + band, by + bh - band + 4, true, true);
  tri(bh - 2 * band, bx + 4, by + band, false, false);
  tri(bh - 2 * band, bx + bw - band + 4, by + band, false, true);
  for (const [cx, cy] of [[bx + band / 2, by + band / 2], [bx + bw - band / 2, by + band / 2], [bx + band / 2, by + bh - band / 2], [bx + bw - band / 2, by + bh - band / 2]]) {
    g.fillStyle(0xe3a33b); g.fillPoints([{ x: cx, y: cy - 13 }, { x: cx + 13, y: cy }, { x: cx, y: cy + 13 }, { x: cx - 13, y: cy }] as any, true);
    g.fillStyle(0x24150b); g.fillCircle(cx, cy, 4);
  }
  // painel interno de madeira clara com veios
  const px = bx + band, py = by + band, pw = bw - 2 * band, ph = bh - 2 * band;
  g.fillStyle(0xb9773c); g.fillRoundedRect(px, py, pw, ph, 12);
  g.fillStyle(0xd59a5c); g.fillRoundedRect(px + 4, py + 4, pw - 8, ph - 8, 10);
  g.lineStyle(2, 0xb9773c, 0.45);
  for (let k = 1; k < 14; k++) {
    const yy = py + (ph * k) / 14; g.beginPath(); g.moveTo(px + 10, yy);
    for (let xx = px + 10; xx <= px + pw - 10; xx += 24) g.lineTo(xx, yy + Math.sin((xx + k * 37) / 53) * 4);
    g.strokePath();
  }
  return { px, py, pw, ph };
}

// ======================= JOGOS AFRICANOS + JOGO DA VELHA =======================
const AW = 1000, AH = 860;
type AnyPt = { board: (number | null)[]; hand?: [number, number]; reserve?: [number, number]; toPlace?: [number, number]; turn: number; chain?: number | null };
const handOf = (s: AnyPt): [number, number] => s.hand ?? s.reserve ?? s.toPlace ?? [0, 0];

function pointRenderer(kind: AfKind | 'tictactoe'): Renderer<AnyPt> {
  const G: Geom = GEOM[kind];
  const ttt = kind === 'tictactoe';
  const box = ttt ? { x: 180, y: 70, w: 640, h: 640 } : { x: 230, y: 120, w: 540, h: 540 };
  const F = fit(G, box.w, box.h, G.style === 'cups' ? 0.5 : 0.35);
  const at = (i: number): [number, number] => { const [x, y] = F.at(i); return [box.x + x, box.y + y]; };
  const cell = G.style === 'cups' ? F.k : Math.min(F.k * 0.9, 110);
  const pscale = Math.min(0.92, (cell * 0.8) / 112);
  const trayX = (p: number) => (p ? AW - 76 : 76);
  const hasTray = !ttt;
  const keyOf = (v: number | null) => (ttt ? (v === 0 ? 'tx' : 'to') : v === 2 ? 'afg' : v === 0 ? 'afr' : 'afb');
  return {
    W: AW, H: ttt ? 780 : AH,
    textures: (): Record<string, [string, number, number]> => (ttt ? { tx: [tttSVG('x', 160), 160, 160], to: [tttSVG('o', 160), 160, 160] } : { afr: [afPieceSVG('red', 112), 112, 112], afb: [afPieceSVG('black', 112), 112, 112], afg: [afPieceSVG('gold', 112), 112, 112] }),
    drawStatic(g) {
      if (ttt) {
        g.fillStyle(0x000000, 0.18); g.fillRoundedRect(box.x - 30 + 6, box.y - 30 + 16, box.w + 60, box.h + 60, 40);
        g.fillStyle(0xc9d9e3); g.fillRoundedRect(box.x - 30, box.y - 30 + 12, box.w + 60, box.h + 60, 40);
        g.fillStyle(0xffffff); g.fillRoundedRect(box.x - 30, box.y - 30, box.w + 60, box.h + 60, 40);
        const c = box.w / 3;
        for (let k = 1; k < 3; k++) {
          g.fillStyle(0xd7e2e9); g.fillRoundedRect(box.x + k * c - 8, box.y + 14, 16, box.h - 22, 8); g.fillRoundedRect(box.x + 14, box.y + k * c - 8, box.w - 22, 16, 8);
          g.fillStyle(0xe5edf2); g.fillRoundedRect(box.x + k * c - 8, box.y + 10, 16, box.h - 26, 8); g.fillRoundedRect(box.x + 10, box.y + k * c - 10, box.w - 26, 16, 8);
        }
        return;
      }
      const fw = box.w + 140, fh = box.h + 140;
      const P = africanFrame(g, box.x - 70, box.y - 70, fw, fh);
      void P;
      if (G.style === 'cups') {
        for (let i = 0; i < G.pts.length; i++) {
          const [x, y] = at(i), r = cell * 0.4;
          g.fillStyle(0x8a5226); g.fillCircle(x, y - 2, r + 4);
          g.fillStyle(0x5a3216); g.fillCircle(x, y, r);
          g.fillStyle(0x7a4520); g.fillCircle(x, y + r * 0.2, r * 0.82);
          g.fillStyle(0xf1c48a, 0.5); g.fillEllipse(x, y + r + 2, r * 1.4, 5);
        }
        for (const i of G.mark ?? []) { const [x, y] = at(i); g.lineStyle(5, 0xe3a33b); g.lineBetween(x - cell * 0.28, y - cell * 0.28, x + cell * 0.28, y + cell * 0.28); g.lineBetween(x + cell * 0.28, y - cell * 0.28, x - cell * 0.28, y + cell * 0.28); }
      } else {
        for (const l of G.lines) {
          for (let k = 0; k + 1 < l.length; k++) { const [x1, y1] = at(l[k]), [x2, y2] = at(l[k + 1]); g.lineStyle(14, 0xf0c48c, 0.6); g.lineBetween(x1, y1 + 3, x2, y2 + 3); }
        }
        for (const l of G.lines) for (let k = 0; k + 1 < l.length; k++) { const [x1, y1] = at(l[k]), [x2, y2] = at(l[k + 1]); g.lineStyle(9, 0x4e2a12); g.lineBetween(x1, y1, x2, y2); }
        for (let i = 0; i < G.pts.length; i++) { const [x, y] = at(i); g.fillStyle(0x4e2a12); g.fillCircle(x, y, 15); g.fillStyle(0xe3a33b); g.fillCircle(x, y, 7); }
      }
      if (hasTray) for (const p of [0, 1]) {
        const x = trayX(p);
        g.fillStyle(0x000000, 0.2); g.fillRoundedRect(x - 52, 104, 104, AH - 196, 22);
        g.fillStyle(p ? 0x3b2b24 : 0x97261a, 0.85); g.fillRoundedRect(x - 54, 96, 108, AH - 196, 22);
        g.fillStyle(0x24150b, 0.55); g.fillRoundedRect(x - 44, 106, 88, AH - 216, 16);
      }
    },
    sprites(s) {
      const out: Sprite[] = [];
      s.board.forEach((v, i) => { if (v !== null && v !== undefined) { const [x, y] = at(i); out.push({ id: pid(i), key: keyOf(v), x, y: y - (ttt ? 0 : 6), scale: ttt ? (box.w / 3) * 0.72 / 160 : pscale, depth: 10 + y / 100 }); } });
      if (hasTray) { const hd = handOf(s); for (const p of [0, 1]) for (let k = 0; k < Math.min(hd[p], 12); k++) out.push({ id: `h${p}-${k}`, key: keyOf(p), x: trayX(p), y: 150 + k * 46, scale: 0.6, depth: 5 + k }); }
      return out;
    },
    labels(s) {
      if (!hasTray) return [];
      const hd = handOf(s);
      const cnt = (p: number) => s.board.filter(v => v === p).length;
      const L: Label[] = [];
      for (const p of [0, 1]) {
        L.push({ id: `c${p}`, text: `${cnt(p)}`, x: trayX(p), y: AH - 70, size: 30, color: p ? '#d9cbc4' : '#ffd0c4' });
        if (hd[p] > 0) L.push({ id: `m${p}`, text: `mão ${hd[p]}`, x: trayX(p), y: 70, size: 20 });
      }
      return L;
    },
    spot(_s, id) {
      const i = num(/^p(\d+)$/.exec(id));
      if (i >= 0 && i < G.pts.length) { const [x, y] = at(i); const w = ttt ? box.w / 3 - 10 : Math.max(64, cell * 0.85); return { x, y, w, h: w }; }
      const t = /^(?:hand|res)(\d)$/.exec(id);
      if (t) return { x: trayX(+t[1]), y: 300, w: 108, h: 420, my: 150 };
      return null;
    },
  };
}
export const AF_RENDERERS = Object.fromEntries((['bobail', 'queah', 'dara', 'seega', 'kharbaga', 'shisima', 'yematatu', 'morabaraba', 'gulugufe', 'yote', 'tictactoe'] as const).map(k => [k, pointRenderer(k)])) as Record<AfKind | 'tictactoe', Renderer<any>>;

/** mini tabuleiro em SVG (ícone dos cartões) */
export function boardIconSVG(kind: AfKind | 'tictactoe', size = 96) {
  const G = GEOM[kind];
  const F = fit(G, 64, 64, G.style === 'cups' ? 0.5 : 0.3);
  const p = (i: number) => F.at(i).map(v => (v + 18).toFixed(1));
  const ttt = kind === 'tictactoe';
  let body = ttt
    ? `<rect x="10" y="14" width="80" height="80" rx="18" fill="#c9d9e3"/><rect x="10" y="8" width="80" height="80" rx="18" fill="#fff"/>`
    : `<rect x="8" y="14" width="84" height="80" rx="16" fill="#4a2810"/><rect x="8" y="8" width="84" height="80" rx="16" fill="#6e3d1b"/><rect x="14" y="14" width="72" height="68" rx="10" fill="#d59a5c"/>`
      + Array.from({ length: 6 }, (_, k) => `<path d="M${18 + k * 11} 87 l5.5 -5 l5.5 5 Z" fill="${k % 2 ? '#c2502e' : '#e3a33b'}"/>`).join('');
  if (ttt) body += `<path d="M37 18 V82 M63 18 V82 M16 40 H84 M16 62 H84" stroke="#d7e2e9" stroke-width="5" stroke-linecap="round"/><path d="M19 21 L33 35 M33 21 L19 35" stroke="#1cb0f6" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="51" r="8" fill="none" stroke="#ff9600" stroke-width="6"/><path d="M67 65 L81 79 M81 65 L67 79" stroke="#1cb0f6" stroke-width="6" stroke-linecap="round"/>`;
  else if (G.style === 'lines') body += G.lines.map(l => `<polyline points="${l.map(i => p(i).join(',')).join(' ')}" fill="none" stroke="#4e2a12" stroke-width="2.2"/>`).join('') + G.pts.map((_, i) => `<circle cx="${p(i)[0]}" cy="${p(i)[1]}" r="2.2" fill="#4e2a12"/>`).join('');
  else body += G.pts.map((_, i) => `<circle cx="${p(i)[0]}" cy="${p(i)[1]}" r="${Math.min(5, F.k * 0.36).toFixed(1)}" fill="#7a4520"/>`).join('');
  if (!ttt) {
    const n = G.pts.length, pick = [0, 1, n - 1, n - 2];
    body += pick.map((i, k) => `<circle cx="${p(i)[0]}" cy="${(+p(i)[1] - 1).toFixed(1)}" r="${Math.min(6, F.k * 0.38).toFixed(1)}" fill="${k < 2 ? '#d9452c' : '#3b2b24'}" stroke="#24150b" stroke-width="1.2"/>`).join('');
    if (kind === 'bobail') body += `<circle cx="${p(12)[0]}" cy="${p(12)[1]}" r="5.5" fill="#f4c64e" stroke="#6e4c06" stroke-width="1.2"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${body}</svg>`;
}

// ======================= XIANGQI =======================
const XC = 82, XX = (c: number) => 82 + c * XC, XY = (r: number) => 70 + r * XC;
const xrc = (i: number, flip: boolean) => { let r = Math.floor(i / 9), c = i % 9; if (flip) { r = 9 - r; c = 8 - c; } return [r, c]; };
export const xiangqiRenderer: Renderer<XState> = {
  W: 820, H: 880,
  textures: () => Object.fromEntries(Object.keys(XQ_CHARS).map(k => [`x${k}`, [xqPieceSVG(k, 112), 112, 112] as [string, number, number]])),
  drawStatic(g, scene) {
    g.fillStyle(0x000000, 0.22); g.fillRoundedRect(20, 30, 790, 846, 34);
    g.fillStyle(0xb57a3c); g.fillRoundedRect(12, 22, 796, 846, 34);
    g.fillStyle(0xf2cf8f); g.fillRoundedRect(12, 12, 796, 846, 34);
    g.fillStyle(0xf7dcaa); g.fillRoundedRect(36, 30, 748, 806, 20);
    g.lineStyle(4, 0x7a4a1e);
    g.strokeRect(XX(0) - 10, XY(0) - 10, 8 * XC + 20, 9 * XC + 20);
    g.lineStyle(3, 0x7a4a1e);
    for (let r = 0; r < 10; r++) g.lineBetween(XX(0), XY(r), XX(8), XY(r));
    for (let c = 0; c < 9; c++) {
      if (c === 0 || c === 8) g.lineBetween(XX(c), XY(0), XX(c), XY(9));
      else { g.lineBetween(XX(c), XY(0), XX(c), XY(4)); g.lineBetween(XX(c), XY(5), XX(c), XY(9)); }
    }
    for (const r0 of [0, 7]) { g.lineBetween(XX(3), XY(r0), XX(5), XY(r0 + 2)); g.lineBetween(XX(5), XY(r0), XX(3), XY(r0 + 2)); }
    // marcas das posições iniciais de canhões e soldados
    const tick = (c: number, r: number) => {
      const d = 6, L = 14;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if ((c === 0 && sx < 0) || (c === 8 && sx > 0)) continue;
        const x = XX(c) + sx * d, y = XY(r) + sy * d;
        g.lineBetween(x, y, x + sx * L, y); g.lineBetween(x, y, x, y + sy * L);
      }
    };
    g.lineStyle(2.5, 0x7a4a1e);
    for (const r of [2, 7]) for (const c of [1, 7]) tick(c, r);
    for (const r of [3, 6]) for (const c of [0, 2, 4, 6, 8]) tick(c, r);
    // rio
    g.fillStyle(0x9fd3e6, 0.55); g.fillRect(XX(0) + 2, XY(4) + 3, 8 * XC - 4, XC - 6);
    const font = "'Noto Serif CJK SC','Songti SC','SimSun','WenQuanYi Zen Hei',serif";
    scene.add.text(XX(2), XY(4.5), '楚 河', { fontFamily: font, fontSize: '40px', color: '#3d6f84' }).setOrigin(0.5).setDepth(-5);
    scene.add.text(XX(6), XY(4.5), '漢 界', { fontFamily: font, fontSize: '40px', color: '#3d6f84' }).setOrigin(0.5).setDepth(-5);
    scene.add.text(XX(4), XY(4.5), 'rio', { fontFamily: 'Nunito, sans-serif', fontStyle: '900', fontSize: '20px', color: '#3d6f84' }).setOrigin(0.5).setDepth(-5);
  },
  sprites(s, v) {
    const out: Sprite[] = [];
    s.board.forEach((pc, i) => { if (!pc) return; const [r, c] = xrc(i, v.flip); out.push({ id: pid(i), key: `x${pc}`, x: XX(c), y: XY(r) - 3, scale: 0.68, depth: 10 + r }); });
    return out;
  },
  labels(s, v) {
    const L: Label[] = [];
    for (let c = 0; c < 9; c++) { const col = v.flip ? 8 - c : c; L.push({ id: `f${c}`, text: 'abcdefghi'[col], x: XX(c), y: 850, size: 18, color: '#7a4a1e' }); }
    if (inCheck(s.board, s.turn)) {
      const k = s.board.indexOf(s.turn ? 'bK' : 'rK');
      if (k >= 0) { const [r, c] = xrc(k, v.flip); L.push({ id: 'chk', text: 'XEQUE!', x: XX(c), y: XY(r) + (r > 5 ? -52 : 52), size: 22, color: '#ff4b4b', depth: 70 }); }
    }
    return L;
  },
  spot(_s, id, v) { const i = num(/^p(\d+)$/.exec(id)); if (i < 0) return null; const [r, c] = xrc(i, v.flip); return { x: XX(c), y: XY(r), w: 74, h: 74 }; },
};

// ======================= GO =======================
const GW = 900;
const goCache = new Map<number, Renderer<GoState>>();
const COLS = 'ABCDEFGHJKLMNOPQRST';
export function goRenderer(n: number): Renderer<GoState> {
  const hit = goCache.get(n); if (hit) return hit;
  const M = 72, st = (GW - 2 * M) / (n - 1), P = (k: number) => M + k * st;
  const sc = Math.min(st * 0.98, 100) / 96;
  const stars = n === 9 ? [2, 6] : n === 13 ? [3, 9] : n === 19 ? [3, 9, 15] : [];
  const r: Renderer<GoState> = {
    W: GW, H: GW, quietTargets: true,
    textures: () => ({ gb: [goStoneSVG('b', 96), 96, 96], gw: [goStoneSVG('w', 96), 96, 96], glb: [goMarkSVG('#ffffff'), 64, 64], glw: [goMarkSVG('#2b3238'), 64, 64], gtb: [goTerrSVG('#2b3238'), 40, 40], gtw: [goTerrSVG('#ffffff'), 40, 40] }),
    drawStatic(g, scene) {
      g.fillStyle(0x000000, 0.22); g.fillRoundedRect(14, 24, GW - 20, GW - 20, 30);
      g.fillStyle(0xb07a35); g.fillRoundedRect(6, 16, GW - 12, GW - 20, 30);
      g.fillStyle(0xe8b965); g.fillRoundedRect(6, 6, GW - 12, GW - 20, 30);
      g.lineStyle(2, 0xd8a24f, 0.6);
      for (let k = 0; k < 18; k++) { const y = 30 + k * 48; g.beginPath(); g.moveTo(20, y); for (let x = 20; x < GW - 20; x += 30) g.lineTo(x, y + Math.sin((x + k * 41) / 70) * 6); g.strokePath(); }
      g.lineStyle(n >= 19 ? 2 : 3, 0x5b3a1a);
      for (let k = 0; k < n; k++) { g.lineBetween(P(0), P(k), P(n - 1), P(k)); g.lineBetween(P(k), P(0), P(k), P(n - 1)); }
      g.lineStyle(4, 0x5b3a1a); g.strokeRect(P(0), P(0), P(n - 1) - P(0), P(n - 1) - P(0));
      const pts = [...stars.flatMap(a => stars.map(b => [a, b]))];
      if (n !== 19) pts.push([(n - 1) / 2, (n - 1) / 2]);
      for (const [a, b] of pts) { g.fillStyle(0x5b3a1a); g.fillCircle(P(a), P(b), n >= 19 ? 5 : 7); }
      const fs = n >= 19 ? '17px' : '21px';
      for (let k = 0; k < n; k++) {
        const t = { fontFamily: 'Nunito, sans-serif', fontStyle: '900', fontSize: fs, color: '#6e4a22' };
        scene.add.text(P(k), M - 44, COLS[k], t).setOrigin(0.5).setDepth(-5);
        scene.add.text(P(k), GW - M + 40, COLS[k], t).setOrigin(0.5).setDepth(-5);
        scene.add.text(M - 44, P(k), String(n - k), t).setOrigin(0.5).setDepth(-5);
        scene.add.text(GW - M + 44, P(k), String(n - k), t).setOrigin(0.5).setDepth(-5);
      }
    },
    sprites(s) {
      const out: Sprite[] = [];
      s.board.forEach((v, i) => { if (v === null) return; out.push({ id: pid(i), key: v ? 'gw' : 'gb', x: P(i % n), y: P(Math.floor(i / n)), scale: sc, depth: 10 }); });
      if (s.last !== null && s.board[s.last] !== null) out.push({ id: 'last', key: s.board[s.last] ? 'glw' : 'glb', x: P(s.last % n), y: P(Math.floor(s.last / n)) - 2, scale: (st * 0.6) / 64, depth: 30 });
      if (s.passes >= 2 || s.resigned !== undefined) {
        const o = score(s).owner;
        o.forEach((w, i) => { if (w !== null && s.board[i] !== w) out.push({ id: `t${i}`, key: w ? 'gtw' : 'gtb', x: P(i % n), y: P(Math.floor(i / n)), scale: (st * 0.5) / 40, depth: 31 }); });
      }
      return out;
    },
    spot(_s, id) { const i = num(/^p(\d+)$/.exec(id)); if (i < 0) return null; return { x: P(i % n), y: P(Math.floor(i / n)), w: st, h: st }; },
  };
  goCache.set(n, r);
  return r;
}

// ======================= BATALHA NAVAL =======================
const BC = 46, BW = 1100, BH = 640, GX = [70, 590], GY = 130;
const bxy = (g: number, c: number) => [GX[g] + (c % BN) * BC + BC / 2, GY + Math.floor(c / BN) * BC + BC / 2] as [number, number];
function shipSprite(id: string, g: number, ship: number[], sunkShip: boolean, alpha = 1): Sprite {
  const [x1, y1] = bxy(g, ship[0]), [x2, y2] = bxy(g, ship[ship.length - 1]);
  const vert = ship.length > 1 && ship[1] - ship[0] === BN;
  return { id, key: `sh${ship.length}${sunkShip ? 'x' : ''}`, x: (x1 + x2) / 2, y: (y1 + y2) / 2, angle: vert ? 90 : 0, depth: 8, alpha };
}
export const battleRenderer: Renderer<BsState> = {
  W: BW, H: BH, quietTargets: true,
  textures: () => {
    const t: Record<string, [string, number, number]> = { fire: [fireSVG(), 64, 64], splash: [splashSVG(), 64, 64] };
    for (const L of [2, 3, 4, 5]) { t[`sh${L}`] = [shipSVG(L, BC), L * BC, BC]; t[`sh${L}x`] = [shipSVG(L, BC, true), L * BC, BC]; }
    return t;
  },
  drawStatic(g, scene) {
    for (const k of [0, 1]) {
      const x = GX[k], y = GY, S = BC * BN;
      g.fillStyle(0x000000, 0.2); g.fillRoundedRect(x - 44, y - 44 + 12, S + 64, S + 64, 26);
      g.fillStyle(k ? 0x0b5f8f : 0x1287c8); g.fillRoundedRect(x - 48, y - 48 + 8, S + 68, S + 68, 26);
      g.fillStyle(k ? 0x1d6f9c : 0x3db8f5); g.fillRoundedRect(x - 48, y - 48, S + 68, S + 68, 26);
      g.fillStyle(k ? 0x2a86b8 : 0x7fd0f7); g.fillRoundedRect(x, y, S, S, 10);
      g.lineStyle(2, 0xffffff, 0.35);
      for (let i = 1; i < BN; i++) { g.lineBetween(x + i * BC, y, x + i * BC, y + S); g.lineBetween(x, y + i * BC, x + S, y + i * BC); }
      for (let i = 0; i < BN; i++) {
        const t = { fontFamily: 'Nunito, sans-serif', fontStyle: '900', fontSize: '18px', color: '#ffffff' };
        scene.add.text(x + i * BC + BC / 2, y - 22, String(i + 1), t).setOrigin(0.5).setDepth(-5);
        scene.add.text(x - 24, y + i * BC + BC / 2, 'ABCDEFGHIJ'[i], t).setOrigin(0.5).setDepth(-5);
      }
    }
  },
  sprites(s, v) {
    const me = v.me ?? s.turn, op = 1 - me;
    const out: Sprite[] = [];
    s.ships[me].forEach((sh, k) => out.push(shipSprite(`my${k}`, 0, sh, sunk(s, me, sh))));
    s.ships[op].forEach((sh, k) => { if (sunk(s, op, sh)) out.push(shipSprite(`op${k}`, 1, sh, true, 0.9)); });
    const occ = (p: number) => new Set(s.ships[p].flat());
    const om = occ(me), oo = occ(op);
    for (const c of s.shots[op]) { const [x, y] = bxy(0, c); out.push({ id: `a${c}`, key: om.has(c) ? 'fire' : 'splash', x, y, scale: 0.62, depth: 20 }); }
    for (const c of s.shots[me]) { const [x, y] = bxy(1, c); out.push({ id: `b${c}`, key: oo.has(c) ? 'fire' : 'splash', x, y, scale: 0.62, depth: 20 }); }
    return out;
  },
  labels(s, v) {
    const me = v.me ?? s.turn, op = 1 - me;
    const left = (p: number) => s.ships[p].filter(sh => !sunk(s, p, sh)).length;
    const L: Label[] = [
      { id: 't0', text: `Sua frota · ${left(me)} navios`, x: GX[0] + 230, y: 40, size: 26 },
      { id: 't1', text: `Mar inimigo · ${left(op)} navios`, x: GX[1] + 230, y: 40, size: 26 },
    ];
    if (!s.ready[me]) L.push({ id: 'wait', text: 'Posicione sua frota', x: GX[1] + 230, y: GY + 230, size: 30, depth: 40 });
    else if (!s.ready[op]) L.push({ id: 'wait', text: 'Aguardando a frota rival…', x: GX[1] + 230, y: GY + 230, size: 26, depth: 40 });
    return L;
  },
  spot(_s, id) {
    const t = num(/^t(\d+)$/.exec(id)); if (t >= 0) { const [x, y] = bxy(1, t); return { x, y, w: BC, h: BC }; }
    return null;
  },
};
