import { describe, it, expect } from 'vitest';
import { TLESSONS, type TStep } from '../src/content/tlessons';
import { ENGINES } from '../src/tgames/engines';
import { seeded, type TKind } from '../src/tgames/types';

// busca: existe sequência de lances do jogador 0 que cumpre o objetivo?
function solvable(kind: TKind, st: TStep, depth: number): boolean {
  const g = ENGINES[kind];
  const rec = (s: any, d: number): boolean => {
    if (d === 0) return false;
    for (const m of g.legalMoves(s)) {
      if ((m.action === 'pass' && kind !== 'battleship') || m.action === 'roll') continue;
      let n = g.apply(s, m, seeded(d));
      if (st.goal(s, n, m)) return true;
      if (st.wrong?.(s, n, m)) continue;
      if (st.reply && g.current(n) !== 0 && !g.result(n)) { const r = st.reply(n); if (!r) continue; const p2 = n; n = g.apply(n, r, seeded(d)); if (st.goal(p2, n, r)) return true; }
      if (g.current(n) === 0 && !g.result(n) && rec(n, d - 1)) return true;
    }
    return false;
  };
  return rec(st.setup(), depth);
}
describe('lições dos novos jogos', () => {
  for (const kind of Object.keys(TLESSONS) as TKind[]) it(kind, () => {
    for (const l of TLESSONS[kind]) for (const st of l.steps) expect(solvable(kind, st, kind === 'peg' ? 9 : l.id === 'escada' ? 14 : 4), `${kind}/${l.id}`).toBe(true);
  });
});
