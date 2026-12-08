import type { Rng, TGame, TMove } from './types';

/** minimax com poda alfa-beta genérico; `ev` avalia do ponto de vista de `me` */
export function searchMove<S>(g: TGame<S>, s: S, depth: number, ev: (s: S, me: number) => number, rng: Rng, noise = 0, maxNodes = 60000): TMove | null {
  const ms = g.legalMoves(s);
  if (!ms.length) return null;
  if (ms.length === 1) return ms[0];
  const me = g.current(s);
  let nodes = 0;
  const rec = (t: S, d: number, a: number, b: number): number => {
    nodes++;
    const r = g.result(t);
    if (r) return r.winner === null ? 0 : (r.winner === me ? 100000 + d : -100000 - d);
    if (d <= 0 || nodes > maxNodes) return ev(t, me);
    const maxing = g.current(t) === me;
    let best = maxing ? -Infinity : Infinity;
    const list = g.legalMoves(t);
    if (!list.length) return ev(t, me);
    for (const m of list) {
      const v = rec(g.apply(t, m, rng), d - 1, a, b);
      if (maxing) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
      if (b <= a) break;
    }
    return best;
  };
  // ordem aleatória para variar as partidas
  const order = ms.map(m => ({ m, k: rng() })).sort((x, y) => x.k - y.k).map(x => x.m);
  let best = order[0], bv = -Infinity;
  for (const m of order) {
    const v = rec(g.apply(s, m, rng), depth - 1, -Infinity, Infinity) + (noise ? rng() * noise : 0);
    if (v > bv) { bv = v; best = m; }
  }
  return best;
}
/** nível 0: aleatório; 1..3: profundidades crescentes */
export function levelMove<S>(g: TGame<S>, s: S, level: number, rng: Rng, ev: (s: S, me: number) => number, depths = [1, 2, 3, 4], noise = [0, 30, 6, 0]) {
  const ms = g.legalMoves(s);
  if (!ms.length) return null;
  if (level <= 0) return ms[Math.floor(rng() * ms.length)];
  return searchMove(g, s, depths[level], ev, rng, noise[level]);
}
