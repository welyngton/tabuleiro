import { h } from '../ui/dom';
import { GAME_NAMES } from '../game/factory';
import { ENGINES, TDESC, kindIconSrc, LEVELS } from '../tgames/meta';
import { ludoPawnSVG, dieSVG, discSVG } from '../tgames/art';
import { svgDataUri, mascotSVG } from '../art/pieces';
import { TLESSONS } from '../content/tlessons';
import type { TKind, TMove } from '../tgames/types';
import { go, type Page } from './types';
import { online } from '../lib/firebase';
import { TableScreen } from './tmatch';
import { moveSfx } from '../tgames/meta';
import { sfx } from '../ui/sound';
import { onTLessons } from '../game/tachievements';

const img = (src: string) => h('img', { src, alt: '' });
type Mode = 'ai' | 'local' | 'online';

export function tSetupPage(kind: TKind): Page {
  let mode: Mode = (localStorage.getItem('tab.tmode.' + kind) as Mode) || 'ai';
  if (mode === 'online' && !online) mode = 'ai';
  let level = Number(localStorage.getItem('tab.level') || 1);
  let players = Number(localStorage.getItem('tab.ludo.players') || 4);
  let size = Number(localStorage.getItem('tab.go.size') || 9);
  const body = h('div', { class: 'col', style: { gap: '22px' } });
  const opt = (on: boolean, fn: () => void, ...kids: any[]) => h('button', { class: 'opt' + (on ? ' on' : ''), onclick: () => { fn(); paint(); } }, ...kids);
  const section = (n: number, title: string, hint: string | null, ...kids: any[]) => h('section', { class: 'setup-sec' },
    h('div', { class: 'setup-head' }, h('span', { class: 'step' }, String(n)), h('div', null, h('h3', { style: { margin: 0 } }, title), hint ? h('div', { class: 'small muted' }, hint) : null)), ...kids);
  const icons = (m: Mode) => {
    if (kind === 'ludo') return (m === 'ai' ? [0] : m === 'local' ? [0, 1, 2] : [0, 2]).map(c => img(svgDataUri(ludoPawnSVG(c, 96))));
    if (kind === 'backgammon') return m === 'ai' ? [img(svgDataUri(dieSVG(6, 96)))] : [img(svgDataUri(dieSVG(3, 96))), img(svgDataUri(dieSVG(5, 96)))];
    if (kind === 'morris') return m === 'ai' ? [img(svgDataUri(discSVG('b', 96)))] : [img(svgDataUri(discSVG('w', 96))), img(svgDataUri(discSVG('b', 96)))];
    return m === 'ai' ? [img(kindIconSrc(kind))] : [img(kindIconSrc(kind)), img(kindIconSrc(kind, false))];
  };
  const MODES: { id: Mode; title: string; desc: string }[] = [
    { id: 'ai', title: kind === 'ludo' ? 'Contra o computador' : 'Contra o computador', desc: kind === 'ludo' ? 'Você joga com o Vermelho contra 1 a 3 computadores.' : 'Treine no seu ritmo contra a máquina.' },
    { id: 'local', title: kind === 'ludo' ? 'Amigos no mesmo aparelho' : 'Dois jogadores', desc: kind === 'domino' ? 'Revezem no mesmo aparelho (sem espiar a mão do outro!).' : 'Revezem no mesmo aparelho.' },
    { id: 'online', title: 'Online', desc: kind === 'ludo' ? 'Dois jogadores, valendo ranking.' : 'Jogue com qualquer pessoa, valendo ranking e conquistas.' },
  ];
  const sum = h('div', { class: 'setup-sum' });
  function paint() {
    let n = 1;
    body.replaceChildren(...([
      section(n++, 'Como você quer jogar?', null, h('div', { class: 'opt-grid three' }, ...MODES.map(m => opt(mode === m.id, () => { if (m.id !== 'online' || online) mode = m.id; },
        h('div', { class: 'opt-icons' }, ...icons(m.id)), h('div', { class: 'opt-title' }, m.title), h('div', { class: 'opt-desc' }, m.id === 'online' && !online ? 'Indisponível no momento.' : m.desc))))),
      kind === 'ludo' && mode !== 'online' ? section(n++, 'Quantos jogadores?', mode === 'ai' ? 'Os outros lugares ficam com o computador.' : 'Cada um joga na sua vez.',
        h('div', { class: 'opt-grid three' }, ...[2, 3, 4].map(p => opt(players === p, () => (players = p), h('div', { class: 'opt-icons' }, ...(p === 2 ? [0, 2] : p === 3 ? [0, 1, 2] : [0, 1, 2, 3]).map(c => img(svgDataUri(ludoPawnSVG(c, 96))))), h('div', { class: 'opt-title' }, `${p} jogadores`))))) : null,
      kind === 'go' && mode !== 'online' ? section(n++, 'Tamanho do tabuleiro', 'Comece pelo 9x9: partidas curtas e ótimas para aprender.',
        h('div', { class: 'opt-grid three' }, ...[[9, 'Rápido, 15–20 minutos.'], [13, 'Meio-termo, mais espaço para estratégia.'], [19, 'O tabuleiro tradicional. Partidas longas.']].map(([z, d]) => opt(size === z, () => (size = z as number),
          h('div', { class: 'opt-title' }, `${z}x${z}`), h('div', { class: 'opt-desc' }, d as string))))) : null,
      kind === 'go' && mode === 'online' ? h('p', { class: 'muted small' }, 'Partidas online de Go são no tabuleiro 9x9.') : null,
      mode === 'ai' ? section(n++, 'Dificuldade', 'Você pode mudar quando quiser.',
        h('div', { class: 'opt-grid four' }, ...LEVELS.map((l, i) => opt(level === i, () => (level = i), h('div', { class: 'opt-title' }, l), h('div', { class: 'meter' }, ...[0, 1, 2, 3].map(j => h('i', { class: j <= i ? 'on' : '' }))),
          h('div', { class: 'opt-desc' }, ['Joga ao acaso.', 'Aproveita o óbvio, mas erra.', 'Pensa nos riscos.', 'Calcula e pune descuidos.'][i]))))) : null,
      h('div', { class: 'setup-foot' }, sum, h('button', { class: 'btn ok', onclick: start }, mode === 'online' ? 'Ir para o salão online' : 'Começar partida')),
    ].filter(Boolean) as HTMLElement[]));
    sum.textContent = [MODES.find(m => m.id === mode)!.title, kind === 'ludo' && mode !== 'online' ? `${players} jogadores` : '', kind === 'go' && mode !== 'online' ? `${size}x${size}` : '', mode === 'ai' ? LEVELS[level] : ''].filter(Boolean).join('  ·  ');
  }
  function start() {
    localStorage.setItem('tab.tmode.' + kind, mode); localStorage.setItem('tab.level', String(level)); localStorage.setItem('tab.ludo.players', String(players)); localStorage.setItem('tab.go.size', String(size));
    if (mode === 'online') go(`/online/${kind}`); else go(`/partida/${kind}?mode=${mode}&level=${level}&players=${players}${kind === 'go' ? `&size=${size}` : ''}`);
  }
  if (kind === 'peg') {
    return { el: h('div', { class: 'page', style: { maxWidth: '760px' } },
      h('h1', null, 'Resta Um'), h('p', { class: 'muted' }, TDESC.peg),
      h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' } },
        h('div', { class: 'card col' }, h('div', { class: 'opt-icons' }, img(kindIconSrc('peg'))), h('h3', { style: { margin: 0 } }, 'Desafio solo'), h('p', { class: 'muted small', style: { margin: 0 } }, 'Tabuleiro inglês de 33 casas. Você pode desfazer jogadas quantas vezes quiser.'), h('button', { class: 'btn ok', onclick: () => go('/partida/peg') }, 'Começar')),
        h('div', { class: 'card col' }, h('h3', { style: { margin: 0 } }, 'Recordes online'), h('p', { class: 'muted small', style: { margin: 0 } }, online ? 'Seu melhor resultado entra automaticamente no ranking global de recordes.' : 'Indisponível no momento.'), online ? h('button', { class: 'btn', onclick: () => go('/ranking/peg') }, 'Ver recordes') : null),
        h('div', { class: 'card col' }, h('h3', { style: { margin: 0 } }, 'Aprender'), h('p', { class: 'muted small', style: { margin: 0 } }, 'Quebra-cabeças curtos para pegar o jeito.'), h('button', { class: 'btn ghost', onclick: () => go('/aprender/peg') }, 'Lições')))) };
  }
  paint();
  return { el: h('div', { class: 'page', style: { maxWidth: '920px' } }, h('h1', { style: { marginBottom: '4px' } }, `Jogar ${GAME_NAMES[kind]}`), h('p', { class: 'muted', style: { marginTop: 0 } }, TDESC[kind]), body) };
}

export const doneTLessons = (k: TKind): string[] => JSON.parse(localStorage.getItem('tab.lessons.' + k) || '[]');
export function tLearnList(kind: TKind) {
  const done = doneTLessons(kind), ls = TLESSONS[kind];
  const card = (l: typeof ls[number], i: number) => h('div', { class: 'card click lesson' + (done.includes(l.id) ? ' done' : '') + (l.advanced ? ' adv' : ''), onclick: () => go(`/aprender/${kind}/${l.id}`) },
    h('div', { class: 'num' }, done.includes(l.id) ? '✓' : String(i + 1)), h('div', null, h('div', { class: 'pname' }, l.title), h('div', { class: 'muted small' }, l.summary)));
  const basic = ls.filter(l => !l.advanced), adv = ls.filter(l => l.advanced);
  return { done, ls, el: h('div', { class: 'col' }, ...basic.map((l, i) => card(l, i)),
    ...(adv.length ? [h('h2', { class: 'adv-title' }, 'Aprendizado avançado: estratégias'), h('p', { class: 'muted', style: { marginTop: 0 } }, 'Ideias que os jogadores fortes usam. Faça depois de dominar o básico.'), ...adv.map((l, i) => card(l, basic.length + i))] : [])) };
}

export function tLessonPage(kind: TKind, id: string): Page {
  const ls = TLESSONS[kind];
  const idx = Math.max(0, ls.findIndex(l => l.id === id));
  const lesson = ls[idx];
  const g = ENGINES[kind];
  const scr = new TableScreen<any>(kind, `Lição ${idx + 1}: ${lesson.title}`, lesson.steps[0].setup());
  scr.view.setCtx({ me: 0 });
  let stepI = 0, s: any = null, locked = false;
  const face = h('img', { class: 'face', src: svgDataUri(mascotSVG()), alt: 'Pino' });
  const bubble = h('div', { class: 'bubble' });
  const coach = h('div', { class: 'coach' }, face, bubble);
  scr.seatsEl.parentElement!.replaceWith(h('div', { class: 'card' }, coach));
  scr.histEl.parentElement!.remove();
  const say = (t: string, mood: 'happy' | 'wow' | 'think' = 'happy') => { bubble.textContent = t; face.setAttribute('src', svgDataUri(mascotSVG(mood))); };
  function load() {
    const st = lesson.steps[stepI];
    s = st.setup(); locked = false;
    scr.actionBox.replaceChildren();
    say(st.text, 'happy');
    scr.setBanner(`Passo ${stepI + 1} de ${lesson.steps.length}`, '');
    paint(null, null);
  }
  function paint(prev: any, m: TMove | null) {
    const moves = locked ? [] : g.legalMoves(s).filter((x: TMove) => x.action !== 'roll');
    scr.view.set(s, moves, { prev, move: m });
    scr.setActions(moves.filter((x: TMove) => x.action === 'draw'), mv => play(mv));
  }
  function play(m: TMove) {
    if (locked) return;
    const st = lesson.steps[stepI];
    const prev = s;
    s = g.apply(s, m, Math.random);
    moveSfx(kind, prev, m);
    if (st.goal(prev, s, m)) { play2done(prev, m); return; }
    if (st.wrong?.(prev, s, m)) {
      locked = true; paint(prev, m); sfx.error();
      say(st.wrong(prev, s, m) as string, 'think');
      scr.actionBox.replaceChildren(h('button', { class: 'btn warn big', onclick: () => load() }, 'Tentar de novo'));
      return;
    }
    // resposta do adversário (lições com sequência de lances)
    if (st.reply && g.current(s) !== 0 && !g.result(s)) {
      const r = st.reply(s);
      if (r) {
        locked = true; paint(prev, m);
        if (st.hint) say(st.hint(s) ?? st.text, 'think');
        setTimeout(() => { if (destroyed) return; const p2 = s; s = g.apply(s, r, Math.random); moveSfx(kind, p2, r); locked = false; if (st.goal(p2, s, r)) { play2done(p2, r); return; } paint(p2, r); }, 650);
        return;
      }
    }
    const legal = g.legalMoves(s);
    const stuck = g.current(s) !== 0 || !!g.result(s) || legal.every((x: TMove) => x.action && x.action !== 'draw');
    paint(prev, m);
    if (stuck) {
      locked = true; paint(null, null);
      sfx.error();
      say('Quase! Esse lance não cumpre o objetivo. Vamos tentar de novo?', 'think');
      scr.actionBox.replaceChildren(h('button', { class: 'btn warn big', onclick: () => load() }, 'Tentar de novo'));
    }
  }
  function play2done(prev: any, m: TMove) {
    const st = lesson.steps[stepI];
    locked = true; paint(prev, m);
    setTimeout(() => sfx.success(), 350);
    say(st.success ?? 'Muito bem!', 'wow');
    scr.setBanner('Correto!', 'ok');
    const last = stepI === lesson.steps.length - 1;
    scr.actionBox.replaceChildren(h('button', { class: 'btn ok big', onclick: () => { if (!last) { stepI++; load(); } else finish(); } }, last ? 'Concluir lição' : 'Próximo passo'));
  }
  let destroyed = false;
  function finish() {
    const done = doneTLessons(kind);
    if (!done.includes(lesson.id)) { done.push(lesson.id); localStorage.setItem('tab.lessons.' + kind, JSON.stringify(done)); }
    onTLessons(kind, ls.every(l => done.includes(l.id)));
    const next = ls[idx + 1];
    if (next) go(`/aprender/${kind}/${next.id}`); else go(`/aprender/${kind}`);
  }
  scr.view.onPick = m => play(m);
  scr.actions.append(h('button', { class: 'btn ghost sm', onclick: () => load() }, 'Recomeçar passo'), h('button', { class: 'btn ghost sm', onclick: () => go(`/aprender/${kind}`) }, 'Todas as lições'), h('button', { class: 'btn ghost sm', onclick: () => go(`/regras/${kind}`) }, 'Regras'));
  load();
  return { el: scr.root, destroy: () => { destroyed = true; scr.destroy(); } };
}
