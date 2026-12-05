import { describe, it, expect } from 'vitest';
import { LESSONS } from '../src/content/lessons';
import { makeEngine } from '../src/game/factory';

describe('lições têm solução', () => {
  for (const kind of ['chess', 'checkers'] as const) for (const l of LESSONS[kind]) l.steps.forEach((s, i) => {
    it(`${kind}/${l.id} passo ${i + 1}`, () => {
      const e = makeEngine(kind); e.load(s.pos);
      const g = s.goal;
      if (g.type === 'stars') { expect(e.movablePieces().length).toBeGreaterThan(0); return; }
      let ok = false;
      for (const from of e.movablePieces()) for (const to of e.targets(from)) {
        const t = makeEngine(kind); t.load(s.pos);
        const info = t.move(from, to, 'q')!;
        const pass = g.type === 'capture' ? info.captures.length >= (g.min ?? 1)
          : g.type === 'check' ? !!t.checkSquare() : g.type === 'mate' ? t.status().reason === 'xeque-mate'
          : g.type === 'castle' ? info.notation.startsWith('O-O') : g.type === 'promote' ? !!info.promotion
          : info.from === g.from && info.to === g.to;
        ok ||= pass;
      }
      expect(ok).toBe(true);
    });
  });
});
