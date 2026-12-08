import { describe, it, expect } from 'vitest';
import { LESSONS } from '../src/content/lessons';
import { makeEngine } from '../src/game/factory';

describe('lições têm solução', () => {
  for (const kind of ['chess', 'checkers'] as const) for (const l of LESSONS[kind]) l.steps.forEach((s, i) => {
    it(`${kind}/${l.id} passo ${i + 1}`, () => {
      const e = makeEngine(kind); e.load(s.pos);
      const g = s.goal;
      if (g.type === 'stars') { expect(e.movablePieces().length).toBeGreaterThan(0); return; }
      if (g.type === 'line') {
        for (let i = 0; i < g.moves.length; i++) {
          expect(e.move(g.moves[i][0], g.moves[i][1], 'q'), `aluno ${g.moves[i].join('-')}`).toBeTruthy();
          if (i < g.replies.length) expect(e.move(g.replies[i][0], g.replies[i][1], 'q'), `resposta ${g.replies[i].join('-')}`).toBeTruthy();
        }
        if (g.end === 'mate') expect(e.status().reason).toBe('xeque-mate');
        return;
      }
      let ok = false;
      for (const from of e.movablePieces()) for (const to of e.targets(from)) {
        const t = makeEngine(kind); t.load(s.pos);
        const info = t.move(from, to, 'q')!;
        const pass = g.type === 'capture' ? info.captures.length >= (g.min ?? 1)
          : g.type === 'check' ? !!t.checkSquare() : g.type === 'mate' ? t.status().reason === 'xeque-mate'
          : g.type === 'castle' ? info.notation.startsWith('O-O') : g.type === 'promote' ? !!info.promotion
          : g.type === 'oneOf' ? g.moves.includes(info.from + info.to) : g.type === 'win' ? t.status().over && t.status().winner === 'w'
          : g.type === 'move' ? info.from === g.from && info.to === g.to : false;
        ok ||= pass;
      }
      expect(ok).toBe(true);
    });
  });
});
