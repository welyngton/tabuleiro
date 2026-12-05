import { h } from '../ui/dom';
import type { GameKind } from '../games/types';
import { GAME_NAMES } from '../game/factory';
import { PRESETS, tcLabel, type TimeControl } from '../game/timecontrol';
import { go, type Page } from './types';
import { online } from '../lib/firebase';

export function loadTc(kind: GameKind): TimeControl {
  try { return JSON.parse(localStorage.getItem('tab.tc.' + kind) || '') as TimeControl; } catch { return kind === 'chess' ? { base: 10, inc: 0, cap: 0 } : { base: 0, inc: 0, cap: 0 }; }
}
export const tcQuery = (tc: TimeControl) => `base=${tc.base}&inc=${tc.inc}&cap=${tc.cap}`;
export function tcFromQuery(q: URLSearchParams): TimeControl {
  const n = (k: string) => Math.max(0, Math.min(180, Number(q.get(k)) || 0));
  return { base: n('base'), inc: n('inc'), cap: n('cap') };
}

export function setupPage(kind: GameKind): Page {
  let tc = loadTc(kind);
  let mode: 'local' | 'ai' | 'online' = (localStorage.getItem('tab.mode') as any) || 'ai';
  let level = Number(localStorage.getItem('tab.level') || 1);
  let color: 'w' | 'b' | 'random' = 'w';
  const body = h('div', { class: 'col' });
  const chip = (on: boolean, label: string, fn: () => void) => h('button', { class: 'chip' + (on ? ' on' : ''), onclick: () => { fn(); paint(); } }, label);
  const num = (label: string, key: keyof TimeControl, max: number, hint: string) =>
    h('label', null, label, h('input', { type: 'number', min: 0, max, value: tc[key], oninput: (e: Event) => { tc = { ...tc, [key]: Math.max(0, Math.min(max, Number((e.target as HTMLInputElement).value) || 0)) }; summary.textContent = tcLabel(tc); } }), h('span', { class: 'small muted', style: { fontWeight: 600 } }, hint));
  const summary = h('span', { class: 'tag warn' });
  function paint() {
    summary.textContent = tcLabel(tc);
    body.replaceChildren(
      h('div', { class: 'card col' }, h('h3', null, 'Modo de jogo'), h('div', { class: 'chips' },
        chip(mode === 'ai', '🤖 Contra o computador', () => (mode = 'ai')),
        chip(mode === 'local', '👥 2 jogadores no mesmo aparelho', () => (mode = 'local')),
        chip(mode === 'online', '🌐 Online', () => (mode = 'online'))),
        mode === 'online' && !online ? h('p', { class: 'muted small' }, 'O jogo online ainda não foi configurado neste site.') : null,
        mode === 'ai' ? h('div', { class: 'col' }, h('b', null, 'Dificuldade'), h('div', { class: 'chips' },
          ...['Iniciante', 'Fácil', 'Médio', 'Difícil'].map((n, i) => chip(level === i, n, () => (level = i))))) : null,
        mode !== 'local' ? h('div', { class: 'col' }, h('b', null, 'Suas peças'), h('div', { class: 'chips' },
          chip(color === 'w', 'Brancas', () => (color = 'w')), chip(color === 'b', 'Pretas', () => (color = 'b')), chip(color === 'random', 'Sorteio', () => (color = 'random')))) : null),
      h('div', { class: 'card col' }, h('div', { class: 'row' }, h('h3', { style: { margin: 0 } }, 'Controle de tempo'), summary),
        h('div', { class: 'chips' }, ...PRESETS.filter(p => kind === 'chess' || !p.tc.cap).map(p => chip(JSON.stringify(p.tc) === JSON.stringify(tc), p.name, () => (tc = { ...p.tc })))),
        h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))' } },
          num('Tempo base (min)', 'base', 180, '0 = sem relógio'),
          num('Acréscimo por lance (s)', 'inc', 60, 'Somado após cada lance'),
          kind === 'chess' ? num('Acréscimo por captura (s)', 'cap', 60, 'Bônus extra ao capturar uma peça') : null)),
      h('button', { class: 'btn ok block', onclick: start }, mode === 'online' ? 'Ir para o salão online' : 'Começar partida'));
  }
  function start() {
    localStorage.setItem('tab.tc.' + kind, JSON.stringify(tc));
    localStorage.setItem('tab.mode', mode); localStorage.setItem('tab.level', String(level));
    const c = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    if (mode === 'online') go(`/online/${kind}?${tcQuery(tc)}&color=${color}`);
    else go(`/partida/${kind}?mode=${mode}&level=${level}&color=${c}&${tcQuery(tc)}`);
  }
  paint();
  return { el: h('div', { class: 'page', style: { maxWidth: '760px' } }, h('h1', null, `Jogar ${GAME_NAMES[kind]}`), body) };
}
