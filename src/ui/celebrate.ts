import { h } from './dom';
import { sfx } from './sound';
/** Mensagem de destaque no meio da tela no fim da partida */
export function celebrate(...args: Parameters<typeof show>) { setTimeout(() => show(...args), 380); }
function show(title: string, subtitle: string, kind: 'win' | 'lose' | 'draw', actions: { label: string; cls?: string; fn: () => void }[] = []) {
  document.querySelector('.celebrate')?.remove();
  if (kind === 'win') sfx.win(); else if (kind === 'lose') sfx.lose(); else sfx.draw();
  const confetti = kind === 'win' ? Array.from({ length: 60 }, (_, i) => h('i', { style: {
    left: `${Math.random() * 100}%`, background: ['#ffc93c', '#43c46b', '#3aa7f0', '#ff6b6b', '#eef5f8'][i % 5],
    animationDelay: `${Math.random() * 0.6}s`, animationDuration: `${1.8 + Math.random() * 1.4}s`, transform: `rotate(${Math.random() * 360}deg)`,
  } })) : [];
  let el: HTMLElement;
  const close = () => el.remove();
  el = h('div', { class: 'celebrate ' + kind, onclick: (e: Event) => { if (e.target === el) close(); } },
    h('div', { class: 'confetti' }, ...confetti),
    h('div', { class: 'celebrate-card' },
      h('div', { class: 'celebrate-title' }, title),
      h('div', { class: 'celebrate-sub' }, subtitle),
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '18px' } },
        ...actions.map(a => h('button', { class: 'btn ' + (a.cls ?? ''), onclick: () => { close(); a.fn(); } }, a.label)),
        h('button', { class: 'btn ghost', onclick: close }, 'Fechar'))));
  document.body.appendChild(el);
}
