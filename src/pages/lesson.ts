import { h } from '../ui/dom';
import type { GameKind, MoveInfo } from '../games/types';
import { makeEngine } from '../game/factory';
import { BoardView } from '../scene/BoardView';
import { LESSONS, type Step } from '../content/lessons';
import { mascotSVG, svgDataUri } from '../art/pieces';
import { askPromotion } from '../game/screen';
import { doneLessons } from './info';
import { go, type Page } from './types';
import { track } from '../lib/firebase';
import { sfx, moveSound, startMusic, stopMusic } from '../ui/sound';
import { celebrate } from '../ui/celebrate';
import { onLessonsProgress } from '../game/achievements';

export function lessonPage(kind: GameKind, id: string): Page {
  const list = LESSONS[kind];
  const idx = list.findIndex(l => l.id === id);
  const lesson = list[idx];
  if (!lesson) return { el: h('div', { class: 'page' }, h('div', { class: 'empty' }, 'Lição não encontrada.')) };
  let stepI = 0;
  let stars: string[] = [];
  let e = makeEngine(kind);
  let last: MoveInfo | null = null;
  let locked = false;
  let li = 0; // passo dentro de uma sequência (goal 'line')
  const boardEl = h('div', { class: 'board' });
  const view = new BoardView(boardEl);
  const face = h('img', { class: 'face', src: svgDataUri(mascotSVG()), alt: 'Tito' });
  const bubble = h('div', { class: 'bubble' });
  const prog = h('div');
  const buttons = h('div', { class: 'row' });

  const step = (): Step => lesson.steps[stepI];
  function load() {
    const s = step();
    e = makeEngine(kind); e.load(s.pos);
    stars = s.goal.type === 'stars' ? [...s.goal.stars] : [];
    last = null; locked = false; li = 0;
    say(s.text, 'happy');
    buttons.replaceChildren(h('button', { class: 'btn ghost sm', onclick: load }, 'Recomeçar'), h('button', { class: 'btn ghost sm', onclick: () => go('/aprender/' + kind) }, 'Lições'));
    prog.style.width = `${(stepI / lesson.steps.length) * 100}%`;
    paint(false);
  }
  function say(t: string, mood: 'happy' | 'wow' | 'think') { bubble.textContent = t; face.src = svgDataUri(mascotSVG(mood)); }
  function paint(anim: boolean) {
    const canMove = !locked;
    view.setState({
      kind, board: e.board(), orientation: 'w', lastMove: last ? [last.from, last.to] : null, check: e.checkSquare(),
      movable: canMove ? e.movablePieces() : [], targetsFor: s => (canMove ? e.targets(s) : []), stars,
      anim: anim && last ? { from: last.from, to: last.to, captures: last.captures, path: last.path } : null,
    });
  }
  function success() {
    locked = true;
    sfx.success();
    paint(true);
    const s = step();
    const lastStep = stepI === lesson.steps.length - 1;
    prog.style.width = `${((stepI + 1) / lesson.steps.length) * 100}%`;
    say(s.success ?? ['Muito bem!', 'Perfeito!', 'Isso aí!', 'Mandou bem!'][Math.floor(Math.random() * 4)], 'wow');
    if (lastStep) {
      const done = doneLessons(kind); if (!done.includes(lesson.id)) { done.push(lesson.id); localStorage.setItem('tab.lessons.' + kind, JSON.stringify(done)); }
      onLessonsProgress(kind, done);
      track('lesson_complete', { game: kind, lesson: lesson.id });
      setTimeout(() => celebrate('Lição concluída!', `Você aprendeu: ${lesson.title}.`, 'win', list[idx + 1] ? [{ label: 'Próxima lição', cls: 'ok', fn: () => go(`/aprender/${kind}/${list[idx + 1].id}`) }] : [{ label: 'Hora de jogar!', cls: 'ok', fn: () => go(`/jogar/${kind}`) }]), 500);
      const next = list[idx + 1];
      buttons.replaceChildren(next ? h('button', { class: 'btn ok', onclick: () => go(`/aprender/${kind}/${next.id}`) }, `Próxima: ${next.title}`) : h('button', { class: 'btn ok', onclick: () => go(`/jogar/${kind}`) }, 'Hora de jogar!'),
        h('button', { class: 'btn ghost', onclick: () => go('/aprender/' + kind) }, 'Lições'));
    } else buttons.replaceChildren(h('button', { class: 'btn ok', onclick: () => { stepI++; load(); } }, 'Continuar'));
  }
  function fail(msg: string) {
    locked = true; paint(true);
    setTimeout(() => sfx.error(), 150);
    say(msg, 'think');
    setTimeout(() => { if (!destroyed) load(); }, 1600);
  }
  view.onMove = async (from, to) => {
    if (locked) return;
    const s = step();
    const mover = e.turn();
    let promo: string | undefined;
    if (e.isPromotion(from, to)) promo = await askPromotion(mover);
    const info = e.move(from, to, promo);
    if (!info) return;
    last = info;
    const g = s.goal;
    switch (g.type) {
      case 'stars': {
        const visited = info.path ?? [info.from, info.to];
        const before = stars.length;
        stars = stars.filter(x => !visited.includes(x) || x === info.from);
        if (stars.length < before && stars.length) sfx.star(); else if (stars.length) moveSound(info, false);
        if (!stars.length) return success();
        e.setTurn(mover); paint(true); return;
      }
      case 'capture': return info.captures.length >= (g.min ?? 1) ? success() : fail(g.min && g.min > 1 ? `Dá para capturar ${g.min} peças! Tente de novo.` : 'Esse lance não captura. Tente de novo!');
      case 'check': return e.checkSquare() ? success() : fail('Isso não deu xeque. Tente atacar o rei!');
      case 'mate': return e.status().reason === 'xeque-mate' ? success() : fail(e.checkSquare() ? 'É xeque, mas o rei ainda escapa. Tente de novo!' : 'Ainda não é mate. Tente de novo!');
      case 'castle': return info.notation.startsWith('O-O') ? success() : fail('Para rocar, clique no rei e mova-o duas casas para o lado.');
      case 'promote': return info.promotion ? success() : fail('Leve o peão até a última fileira!');
      case 'move': return info.from === g.from && info.to === g.to ? success() : fail('Não foi esse lance. Tente de novo!');
      case 'oneOf': return g.moves.includes(info.from + info.to) ? success() : fail(g.hint ? `Não foi esse lance. ${g.hint}` : 'Não foi esse lance. Tente de novo!');
      case 'win': return e.status().over && e.status().winner === mover ? success() : fail('O adversário ainda tem lances. Tente de novo!');
      case 'line': {
        const [f, t] = g.moves[li];
        if (info.from !== f || info.to !== t) return fail(g.hint ? `Não foi esse lance. ${g.hint}` : 'Não foi esse lance. Tente de novo!');
        if (li === g.moves.length - 1) return g.end === 'mate' && e.status().reason !== 'xeque-mate' ? fail('Ainda não é mate. Tente de novo!') : success();
        const r = g.replies[li]; li++;
        locked = true; moveSound(info, !!e.checkSquare()); paint(true);
        say('Boa! Agora veja a resposta…', 'think');
        setTimeout(() => {
          if (destroyed) return;
          const ri = e.move(r[0], r[1]);
          if (ri) { last = ri; moveSound(ri, !!e.checkSquare()); }
          locked = false; paint(true); say('Sua vez de novo: continue o plano!', 'happy');
        }, 700);
        return;
      }
    }
  };
  let destroyed = false;
  load();
  startMusic(kind);
  return {
    el: h('div', { class: 'page' },
      h('div', { class: 'row', style: { marginBottom: '12px' } }, h('button', { class: 'btn ghost sm', onclick: () => go('/aprender/' + kind) }, '✕'), h('div', { class: 'progress', style: { flex: 1 } }, prog)),
      h('div', { class: 'game' }, h('div', { class: 'boardwrap' }, boardEl),
        h('div', { class: 'side' }, h('h2', null, `${idx + 1}. ${lesson.title}`), h('div', { class: 'coach' }, face, bubble), buttons))),
    destroy: () => { destroyed = true; stopMusic(); view.destroy(); },
  };
}
