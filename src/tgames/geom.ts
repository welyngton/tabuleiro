/** Geometria dos tabuleiros de pontos/casas (jogos africanos e jogo da velha), usada pelo desenho e pelos ícones. */
import type { AfKind } from './types';
import { KH_PTS, KH_LINES, GU_PTS, GU_LINES, QU_PTS, QU_LINES } from './african';
import { POINTS, ADJ_DIAG } from './morris';
import { YEMATATU_LINES } from './small';

export interface Geom { pts: [number, number][]; lines: number[][]; style: 'cups' | 'lines'; cols?: number; rows?: number; mark?: number[] }
const grid = (c: number, r: number) => { const p: [number, number][] = []; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) p.push([x, y]); return p; };
const edges = (adj: number[][]) => { const out: number[][] = []; adj.forEach((ns, i) => ns.forEach(j => { if (i < j) out.push([i, j]); })); return out; };
const oct: [number, number][] = [...Array.from({ length: 8 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 4; return [Math.cos(a) * 1.6, Math.sin(a) * 1.6] as [number, number]; }), [0, 0]];
const ym: [number, number][] = [[0, -1.6], [-0.85, 0.05], [0, 0.05], [0.85, 0.05], [-1.7, 1.7], [0, 1.7], [1.7, 1.7]];

export const GEOM: Record<AfKind | 'tictactoe', Geom> = {
  bobail: { pts: grid(5, 5), lines: [], style: 'cups', cols: 5, rows: 5 },
  seega: { pts: grid(5, 5), lines: [], style: 'cups', cols: 5, rows: 5, mark: [12] },
  dara: { pts: grid(6, 5), lines: [], style: 'cups', cols: 6, rows: 5 },
  yote: { pts: grid(6, 5), lines: [], style: 'cups', cols: 6, rows: 5 },
  kharbaga: { pts: KH_PTS, lines: KH_LINES, style: 'lines' },
  gulugufe: { pts: GU_PTS.map(([x, y]) => [x * 0.85, y * 0.85] as [number, number]), lines: GU_LINES, style: 'lines' },
  queah: { pts: QU_PTS.map(([x, y]) => [x - y, x + y] as [number, number]).map(([x, y]) => [x * 0.75, y * 0.75] as [number, number]), lines: QU_LINES, style: 'lines' },
  shisima: { pts: oct, lines: [[0, 1, 2, 3, 4, 5, 6, 7, 0], [0, 8, 4], [1, 8, 5], [2, 8, 6], [3, 8, 7]], style: 'lines' },
  yematatu: { pts: ym, lines: YEMATATU_LINES, style: 'lines' },
  morabaraba: { pts: POINTS, lines: edges(ADJ_DIAG), style: 'lines' },
  tictactoe: { pts: grid(3, 3), lines: [], style: 'cups', cols: 3, rows: 3 },
};

/** caixa (x0, y0, escala) para caber num retângulo w x h */
export function fit(g: Geom, w: number, h: number, pad = 0.5) {
  const xs = g.pts.map(p => p[0]), ys = g.pts.map(p => p[1]);
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
  const k = Math.min(w / (maxX - minX), h / (maxY - minY));
  const ox = (w - (maxX - minX) * k) / 2 - minX * k, oy = (h - (maxY - minY) * k) / 2 - minY * k;
  return { k, at: (i: number) => [ox + g.pts[i][0] * k, oy + g.pts[i][1] * k] as [number, number], minX, maxX, minY, maxY, ox, oy };
}
