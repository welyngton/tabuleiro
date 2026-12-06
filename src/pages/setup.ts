import { h } from '../ui/dom';
import type { GameKind } from '../games/types';
import { GAME_NAMES } from '../game/factory';
import { PRESETS, tcLabel, type TimeControl } from '../game/timecontrol';
import { go, type Page } from './types';
import { online } from '../lib/firebase';
import { pieceSVG, svgDataUri } from '../art/pieces';

export function loadTc(kind: GameKind): TimeControl {
  try { return JSON.parse(localStorage.getItem('tab.tc.' + kind) || '') as TimeControl; } catch { return kind === 'chess' ? { base: 10, inc: 0, cap: 0 } : { base: 0, inc: 0, cap: 0 }; }
}
export const tcQuery = (tc: TimeControl) => `base=${tc.base}&inc=${tc.inc}&cap=${tc.cap}`;
export function tcFromQuery(q: URLSearchParams): TimeControl {
  const n = (k: string) => Math.max(0, Math.min(180, Number(q.get(k)) || 0));
  return { base: n('base'), inc: n('inc'), cap: n('cap') };
}

type Mode = 'ai' | 'local' | 'online';
const MODES: { id: Mode; title: string; desc: string; icons: [string, 'w' | 'b'][] }[] = [
  { id: 'ai', title: 'Contra o computador', desc: 'Treine no seu ritmo contra a máquina. Você escolhe a dificuldade.', icons: [['n', 'b']] },
  { id: 'local', title: 'Dois jogadores', desc: 'Revezem no mesmo aparelho, ideal para jogar com alguém ao seu lado.', icons: [['p', 'w'], ['p', 'b']] },
  { id: 'online', title: 'Online', desc: 'Jogue com pessoas de qualquer lugar, valendo ranking e conquistas.', icons: [['k', 'w'], ['q', 'b']] },
];
const LEVELS = [
  { name: 'Iniciante', desc: 'Joga sem pensar muito. Ótimo para quem está começando.' },
  { name: 'Fácil', desc: 'Aproveita capturas óbvias, mas comete erros.' },
  { name: 'Médio', desc: 'Pensa alguns lances à frente.' },
  { name: 'Difícil', desc: 'Calcula mais fundo e pune descuidos.' },
];
const PRESET_DESC: Record<string, string> = {
  'Sem relógio': 'Pense o quanto quiser.',
  'Bala 1+0': '1 minuto para a partida toda.',
  'Blitz 3+2': '3 minutos, +2 s a cada lance.',
  'Blitz 5+0': '5 minutos para a partida toda.',
  'Rápida 10+0': '10 minutos, ritmo tranquilo.',
  'Rápida 15+10': '15 minutos, +10 s a cada lance.',
  'Caçador 3+0 +5s/captura': '3 minutos, +5 s a cada captura.',
  'Caçador 5+2 +3s/captura': '5 minutos, +2 s por lance e +3 s por captura.',
};

export function setupPage(kind: GameKind): Page {
  let tc = loadTc(kind);
  let mode: Mode = (localStorage.getItem('tab.mode') as Mode) || 'ai';
  if (mode === 'online' && !online) mode = 'ai';
  let level = Number(localStorage.getItem('tab.level') || 1);
  let color: 'w' | 'b' | 'random' = (localStorage.getItem('tab.color') as any) || 'w';
  let custom = !PRESETS.some(p => JSON.stringify(p.tc) === JSON.stringify(tc));
  const body = h('div', { class: 'col', style: { gap: '22px' } });
  const icon = (t: string, c: 'w' | 'b') => h('img', { src: svgDataUri(pieceSVG(t, c, 96)), alt: '' });
  const opt = (on: boolean, fn: () => void, ...kids: any[]) => h('button', { class: 'opt' + (on ? ' on' : ''), onclick: () => { fn(); paint(); } }, ...kids);
  const section = (n: number, title: string, hint: string | null, ...kids: any[]) => h('section', { class: 'setup-sec' },
    h('div', { class: 'setup-head' }, h('span', { class: 'step' }, String(n)), h('div', null, h('h3', { style: { margin: 0 } }, title), hint ? h('div', { class: 'small muted' }, hint) : null)), ...kids);
  const num = (label: string, key: keyof TimeControl, max: number, hint: string) =>
    h('label', null, label, h('input', { type: 'number', min: 0, max, value: tc[key], oninput: (e: Event) => { tc = { ...tc, [key]: Math.max(0, Math.min(max, Number((e.target as HTMLInputElement).value) || 0)) }; summary(); } }), h('span', { class: 'small muted', style: { fontWeight: 600 } }, hint));
  const sumEl = h('div', { class: 'setup-sum' });
  function summary() {
    const parts = [MODES.find(m => m.id === mode)!.title];
    if (mode === 'ai') parts.push(LEVELS[level].name);
    if (mode !== 'local') parts.push(color === 'w' ? 'Brancas' : color === 'b' ? 'Pretas' : 'Cores sorteadas');
    parts.push(tcLabel(tc));
    sumEl.textContent = parts.join('  ·  ');
  }
  function paint() {
    let n = 1;
    const presets = PRESETS.filter(p => kind === 'chess' || !p.tc.cap);
    body.replaceChildren(...([
      section(n++, 'Como você quer jogar?', null,
        h('div', { class: 'opt-grid three' }, ...MODES.map(m => opt(mode === m.id, () => { if (m.id !== 'online' || online) mode = m.id; },
          h('div', { class: 'opt-icons' }, ...m.icons.map(([t, c]) => icon(t, c))),
          h('div', { class: 'opt-title' }, m.title), h('div', { class: 'opt-desc' }, m.id === 'online' && !online ? 'Indisponível no momento.' : m.desc))))),
      mode === 'ai' ? section(n++, 'Dificuldade', 'Você pode mudar quando quiser.',
        h('div', { class: 'opt-grid four' }, ...LEVELS.map((l, i) => opt(level === i, () => (level = i), h('div', { class: 'opt-title' }, l.name), h('div', { class: 'meter' }, ...[0, 1, 2, 3].map(j => h('i', { class: j <= i ? 'on' : '' }))), h('div', { class: 'opt-desc' }, l.desc))))) : null,
      mode !== 'local' ? section(n++, 'Suas peças', 'As brancas sempre fazem o primeiro lance.',
        h('div', { class: 'opt-grid three' },
          opt(color === 'w', () => (color = 'w'), h('div', { class: 'opt-icons' }, icon(kind === 'chess' ? 'k' : 'm', 'w')), h('div', { class: 'opt-title' }, 'Brancas'), h('div', { class: 'opt-desc' }, 'Você começa.')),
          opt(color === 'b', () => (color = 'b'), h('div', { class: 'opt-icons' }, icon(kind === 'chess' ? 'k' : 'm', 'b')), h('div', { class: 'opt-title' }, 'Pretas'), h('div', { class: 'opt-desc' }, 'O adversário começa.')),
          opt(color === 'random', () => (color = 'random'), h('div', { class: 'opt-icons' }, icon(kind === 'chess' ? 'k' : 'm', 'w'), icon(kind === 'chess' ? 'k' : 'm', 'b')), h('div', { class: 'opt-title' }, 'Sorteio'), h('div', { class: 'opt-desc' }, 'A cor é sorteada.')))) : null,
      section(n++, 'Ritmo de jogo', kind === 'chess' ? 'Cada jogador tem seu próprio relógio. No modo Caçador, capturar uma peça devolve segundos.' : 'Cada jogador tem seu próprio relógio. Quem ficar sem tempo perde.',
        h('div', { class: 'opt-grid four' }, ...presets.map(p => opt(!custom && JSON.stringify(p.tc) === JSON.stringify(tc), () => { tc = { ...p.tc }; custom = false; },
          h('div', { class: 'opt-title' }, p.name.replace(/\s[\d+].*$/, '')), h('div', { class: 'opt-big' }, p.tc.base ? `${p.tc.base}+${p.tc.inc}` : '∞'), h('div', { class: 'opt-desc' }, PRESET_DESC[p.name] ?? ''))),
          opt(custom, () => (custom = true), h('div', { class: 'opt-title' }, 'Personalizado'), h('div', { class: 'opt-big' }, '···'), h('div', { class: 'opt-desc' }, 'Defina seus próprios tempos.'))),
        custom ? h('div', { class: 'custom-box' },
          h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))' } },
            num('Tempo base (minutos)', 'base', 180, 'Tempo total de cada jogador. 0 = sem relógio.'),
            num('Acréscimo por lance (segundos)', 'inc', 60, 'Somado ao seu relógio depois de cada lance seu.'),
            kind === 'chess' ? num('Acréscimo por captura (segundos)', 'cap', 60, 'Bônus extra quando seu lance captura uma peça.') : null)) : null),
      h('div', { class: 'setup-foot' }, sumEl, h('button', { class: 'btn ok', onclick: start }, mode === 'online' ? 'Ir para o salão online' : 'Começar partida')),
    ].filter(Boolean) as HTMLElement[]));
    summary();
  }
  function start() {
    localStorage.setItem('tab.tc.' + kind, JSON.stringify(tc));
    localStorage.setItem('tab.mode', mode); localStorage.setItem('tab.level', String(level)); localStorage.setItem('tab.color', color);
    const c = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    if (mode === 'online') go(`/online/${kind}?${tcQuery(tc)}&color=${color}`);
    else go(`/partida/${kind}?mode=${mode}&level=${level}&color=${c}&${tcQuery(tc)}`);
  }
  paint();
  return { el: h('div', { class: 'page', style: { maxWidth: '920px' } },
    h('h1', { style: { marginBottom: '4px' } }, `Jogar ${GAME_NAMES[kind]}`),
    h('p', { class: 'muted', style: { marginTop: 0 } }, kind === 'chess' ? 'Escolha como jogar, o adversário e o ritmo da partida.' : 'Regra brasileira: captura obrigatória, lei da maioria e dama voadora.'),
    body) };
}
