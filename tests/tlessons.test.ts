import { describe, it, expect } from 'vitest';
import { TLESSONS } from '../src/content/tlessons';
import { ENGINES } from '../src/tgames/engines';
import { seeded, type TKind } from '../src/tgames/types';

// busca: existe sequência de lances do jogador 0 que cumpre o objetivo?
function solvable(kind: TKind, s0: any, goal: (p: any, n: any, m: any) => boolean, depth: number): boolean {
  const g = ENGINES[kind];
  const rec = (s: any, d: number): boolean => {
    if (d === 0) return false;
    for (const m of g.legalMoves(s)) {
      if (m.action === 'pass' || m.action === 'roll') continue;
      const n = g.apply(s, m, seeded(d));
      if (goal(s, n, m)) return true;
      if (g.current(n) === 0 && !g.result(n) && rec(n, d - 1)) return true;
    }
    return false;
  };
  return rec(s0, depth);
}
describe('lições dos novos jogos', () => {
  for (const kind of Object.keys(TLESSONS) as TKind[]) it(kind, () => {
    for (const l of TLESSONS[kind]) for (const st of l.steps) expect(solvable(kind, st.setup(), st.goal, kind === 'peg' ? 9 : 4), `${kind}/${l.id}`).toBe(true);
  });
});
