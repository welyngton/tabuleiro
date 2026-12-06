import { h } from '../ui/dom';
import { GLOSSARY } from '../content/glossary';
import { RULES } from '../content/rules';
import type { GameKind } from '../games/types';
import { GAME_NAMES } from '../game/factory';
import { pieceSVG, svgDataUri, mascotSVG } from '../art/pieces';
import { LESSONS } from '../content/lessons';
import { go, type Page } from './types';
import { online, watchUser, googleLogin, GOOGLE_G, displayFirstName } from '../lib/firebase';
import { ACHIEVEMENTS, unlocked, syncAchievements, medal } from '../game/achievements';
import { toast } from '../ui/dom';
import { startMusic, stopMusic } from '../ui/sound';

const img = (t: string, c: 'w' | 'b', size = 96) => h('img', { src: svgDataUri(pieceSVG(t, c, size)), alt: '' });

export function homePage(): Page {
  const art = h('div', { class: 'art' }, ...['r', 'n', 'm', 'K', 'p', 'q', 'k', 'm'].map((t, i) => {
    const light = (Math.floor(i / 4) + i) % 2 === 0;
    return h('div', { style: { background: light ? 'var(--sq-light)' : 'var(--sq-dark)' } }, img(t, i < 4 ? 'b' : 'w'));
  }));
  const game = (k: GameKind, icon: string, desc: string) => h('div', { class: 'card col' },
    h('div', { class: 'gamecard' }, h('div', { class: 'ic' }, img(icon, 'w')), h('div', null, h('h2', { style: { margin: 0 } }, GAME_NAMES[k]), h('div', { class: 'muted small' }, desc))),
    h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => go(`/jogar/${k}`) }, 'Jogar'),
      online ? h('button', { class: 'btn', onclick: () => go(`/online/${k}`) }, 'Online') : null,
      h('button', { class: 'btn ghost', onclick: () => go(`/aprender/${k}`) }, 'Aprender')));
  const cta = h('div');
  let unsub = () => {};
  if (online) unsub = watchUser(u => {
    const got = Object.keys(unlocked()).length;
    if (!u || u.isAnonymous) {
      const btn = h('button', { class: 'btn google', html: GOOGLE_G + '<span>Entrar com Google</span>' });
      btn.onclick = async () => { btn.disabled = true; try { await googleLogin(); await syncAchievements(); toast('Pronto! Seu progresso agora fica salvo na sua conta.'); } catch (e: any) { if (e?.code !== 'auth/popup-closed-by-user') toast('Não foi possível entrar: ' + (e?.message ?? e)); } finally { btn.disabled = false; } };
      cta.replaceChildren(h('div', { class: 'cta' },
        h('div', { style: { flex: 1, minWidth: '260px' } }, h('h2', null, 'Salve seu progresso'), h('p', null, 'Entre com sua conta Google para guardar seu rating, estatísticas e conquistas e continuar de qualquer aparelho.')),
        btn));
    } else {
      cta.replaceChildren(h('div', { class: 'cta' },
        h('div', { style: { flex: 1, minWidth: '260px' } }, h('h2', null, `Olá, ${displayFirstName(u)}!`), h('p', null, `Você já tem ${got} de ${ACHIEVEMENTS.length} conquistas. Seu progresso está salvo na sua conta.`)),
        h('button', { class: 'btn', onclick: () => go('/conquistas') }, 'Ver conquistas')));
    }
  });
  startMusic('home');
  return { destroy: () => { unsub(); stopMusic(); }, el: h('div', { class: 'page' },
    cta,
    h('div', { class: 'hero' }, h('div', null,
      h('h1', null, 'Jogos de tabuleiro para jogar, aprender e competir.'),
      h('p', { class: 'muted', style: { fontSize: '18px' } }, 'Desafie amigos por nome de sala, encontre adversários na lista de espera, suba no ranking global e aprenda do zero com lições interativas.'),
      h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => go('/jogar/chess') }, 'Jogar xadrez'), h('button', { class: 'btn warn', onclick: () => go('/jogar/checkers') }, 'Jogar damas'))), art),
    h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' } },
      game('chess', 'n', 'Regras oficiais FIDE, relógio configurável com acréscimo por captura.'),
      game('checkers', 'K', 'Regra brasileira: dama voadora, captura obrigatória e lei da maioria.'),
      h('div', { class: 'card col', style: { opacity: .7 } }, h('h3', null, 'Mais jogos em breve'), h('p', { class: 'muted', style: { margin: 0 } }, 'A plataforma foi feita para receber novos jogos de tabuleiro.'))),
    h('div', { class: 'grid', style: { marginTop: '16px' } },
      h('div', { class: 'card click', onclick: () => go('/ranking/chess') }, h('h3', null, 'Ranking'), h('div', { class: 'muted small' }, 'Os melhores jogadores e estatísticas globais.')),
      h('div', { class: 'card click', onclick: () => go('/regras/chess') }, h('h3', null, 'Regras'), h('div', { class: 'muted small' }, 'Catálogo completo das regras de cada jogo.')),
      h('div', { class: 'card click', onclick: () => go('/glossario') }, h('h3', null, 'Glossário'), h('div', { class: 'muted small' }, 'Os termos que todo jogador precisa conhecer.')),
      h('div', { class: 'card click', onclick: () => go('/aprender/chess') }, h('h3', null, 'Aprender'), h('div', { class: 'muted small' }, 'Lições interativas com o Tito, o peãozinho.')),
      h('div', { class: 'card click', onclick: () => go('/conquistas') }, h('h3', null, 'Conquistas'), h('div', { class: 'muted small' }, `${ACHIEVEMENTS.length} medalhas para colecionar no xadrez e nas damas.`)))) };
}

export function achievementsPage(kind: GameKind): Page {
  const list = h('div', { class: 'ach-grid' });
  const head = h('div');
  const paint = () => {
    const got = unlocked();
    const mine = ACHIEVEMENTS.filter(a => a.game === kind);
    const n = mine.filter(a => got[a.id]).length;
    head.replaceChildren(h('div', { class: 'row', style: { marginBottom: '8px' } }, h('b', null, `${n} de ${mine.length} desbloqueadas`)),
      h('div', { class: 'progress', style: { marginBottom: '18px' } }, h('div', { style: { width: `${(n / mine.length) * 100}%`, background: 'var(--warn)' } })));
    list.replaceChildren(...mine.map(a => h('div', { class: 'card ach' + (got[a.id] ? '' : ' off') }, medal(a, !!got[a.id]),
      h('div', null, h('div', { class: 'pname' }, a.title), h('div', { class: 'small muted' }, a.desc),
        got[a.id] ? h('div', { class: 'small', style: { color: 'var(--warn)', fontWeight: 800, marginTop: '4px' } }, 'Desbloqueada em ' + new Date(got[a.id]).toLocaleDateString('pt-BR')) : null))));
  };
  paint();
  syncAchievements().then(paint);
  return { el: h('div', { class: 'page', style: { maxWidth: '900px' } },
    h('div', { class: 'tabs' }, ...(['chess', 'checkers'] as const).map(k => h('button', { class: 'chip' + (k === kind ? ' on' : ''), onclick: () => go('/conquistas/' + k) }, GAME_NAMES[k]))),
    h('h1', null, `Conquistas · ${GAME_NAMES[kind]}`), head, list) };
}

export function glossaryPage(): Page {
  let filter: 'all' | GameKind = 'all';
  let q = '';
  const list = h('dl', { class: 'gloss' });
  const paint = () => {
    const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const items = GLOSSARY.filter(t => (filter === 'all' || t.games.includes(filter)) && (!q || norm(t.term + ' ' + t.def).includes(norm(q)))).sort((a, b) => a.term.localeCompare(b.term, 'pt-BR'));
    list.replaceChildren(...items.flatMap(t => [h('dt', null, t.term, ' ', ...t.games.map(g => h('span', { class: 'tag', style: { marginLeft: '4px' } }, GAME_NAMES[g]))), h('dd', null, t.def)]));
    if (!items.length) list.append(h('div', { class: 'empty' }, 'Nenhum termo encontrado.'));
    tabs.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('on', ['all', 'chess', 'checkers'][i] === filter));
  };
  const tabs = h('div', { class: 'chips' }, ...(['all', 'chess', 'checkers'] as const).map(k => h('button', { class: 'chip', onclick: () => { filter = k; paint(); } }, k === 'all' ? 'Todos' : GAME_NAMES[k])));
  const search = h('input', { placeholder: 'Buscar termo…', oninput: (e: Event) => { q = (e.target as HTMLInputElement).value; paint(); }, style: { flex: 1, minWidth: '200px' } });
  paint();
  return { el: h('div', { class: 'page', style: { maxWidth: '820px' } }, h('h1', null, 'Glossário'), h('div', { class: 'row' }, search, tabs), h('div', { class: 'card', style: { marginTop: '16px' } }, list)) };
}

export function rulesPage(kind: GameKind): Page {
  const r = RULES[kind];
  return { el: h('div', { class: 'page rules', style: { maxWidth: '820px' } },
    h('div', { class: 'tabs' }, ...(['chess', 'checkers'] as const).map(k => h('button', { class: 'chip' + (k === kind ? ' on' : ''), onclick: () => go('/regras/' + k) }, GAME_NAMES[k]))),
    h('h1', null, `Regras: ${GAME_NAMES[kind]}`), h('p', { class: 'muted' }, r.intro),
    ...r.sections.map(s => h('div', { class: 'card', style: { marginBottom: '12px' } }, h('h3', { style: { marginTop: 0 } }, s.title), h('ul', null, ...s.items.map(i => h('li', null, i))))),
    h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => go('/aprender/' + kind) }, 'Praticar nas lições'), h('button', { class: 'btn ghost', onclick: () => go('/glossario') }, 'Ver glossário'))) };
}

export const doneLessons = (k: GameKind): string[] => JSON.parse(localStorage.getItem('tab.lessons.' + k) || '[]');
export function learnPage(kind: GameKind): Page {
  const done = doneLessons(kind);
  const ls = LESSONS[kind];
  return { el: h('div', { class: 'page', style: { maxWidth: '760px' } },
    h('div', { class: 'tabs' }, ...(['chess', 'checkers'] as const).map(k => h('button', { class: 'chip' + (k === kind ? ' on' : ''), onclick: () => go('/aprender/' + k) }, GAME_NAMES[k]))),
    h('div', { class: 'coach', style: { marginBottom: '18px' } }, h('img', { class: 'face', src: svgDataUri(mascotSVG()), alt: 'Tito' }),
      h('div', { class: 'bubble' }, `Oi, eu sou o Tito! Vamos aprender ${GAME_NAMES[kind].toLowerCase()} passo a passo. Você já concluiu ${done.length} de ${ls.length} lições.`)),
    h('div', { class: 'progress', style: { marginBottom: '18px' } }, h('div', { style: { width: `${(done.length / ls.length) * 100}%` } })),
    h('div', { class: 'col' }, ...ls.map((l, i) => h('div', { class: 'card click lesson' + (done.includes(l.id) ? ' done' : ''), onclick: () => go(`/aprender/${kind}/${l.id}`) },
      h('div', { class: 'num' }, done.includes(l.id) ? '✓' : String(i + 1)), h('div', null, h('div', { class: 'pname' }, l.title), h('div', { class: 'muted small' }, l.summary)))))) };
}
