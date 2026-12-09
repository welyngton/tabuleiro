import { h } from '../ui/dom';
import { GLOSSARY } from '../content/glossary';
import { RULES } from '../content/rules';
import { HISTORY } from '../content/history';
import type { GameKind } from '../games/types';
import { GAME_NAMES, ALL_KINDS, isKind, type AnyKind } from '../game/factory';
import { isTKind, isAfrican, AFRICAN, type AfKind } from '../tgames/types';
import { kindIconSrc, TDESC } from '../tgames/meta';
import { tLearnList } from './tpages';
import { pieceSVG, svgDataUri, mascotSVG } from '../art/pieces';
import { LESSONS } from '../content/lessons';
import { go, type Page } from './types';
import { online, watchUser, googleLogin, GOOGLE_G, displayFirstName } from '../lib/firebase';
import { ACHIEVEMENTS, unlocked, syncAchievements, medal } from '../game/achievements';
import { toast } from '../ui/dom';
import { startMusic, stopMusic } from '../ui/sound';

export const kindTabs = (cur: AnyKind, base: string, kinds: AnyKind[] = ALL_KINDS) => {
  // os jogos africanos ficam num grupo próprio para a fileira de abas não ficar enorme
  const af = isAfrican(cur);
  const list = kinds.filter(k => isAfrican(k) === af);
  const other = kinds.find(k => isAfrican(k) !== af);
  return h('div', { class: 'tabs' }, ...list.map(k => h('button', { class: 'chip' + (k === cur ? ' on' : ''), onclick: () => go(base + k) }, h('img', { src: kindIconSrc(k), alt: '', class: 'chip-ic' }), GAME_NAMES[k])),
    other ? h('button', { class: 'chip ghost-chip' + (af ? '' : ' af-chip'), onclick: () => go(base + other) }, af ? '← Outros jogos' : 'Jogos africanos →') : null);
};
const img = (t: string, c: 'w' | 'b', size = 96) => h('img', { src: svgDataUri(pieceSVG(t, c, size)), alt: '' });

export function homePage(): Page {
  const cells: string[] = [svgDataUri(pieceSVG('n', 'b', 96)), kindIconSrc('ludo'), svgDataUri(pieceSVG('K', 'b', 96)), kindIconSrc('domino'), kindIconSrc('backgammon'), svgDataUri(pieceSVG('q', 'w', 96)), kindIconSrc('peg'), kindIconSrc('morris')];
  const art = h('div', { class: 'art' }, ...cells.map((src, i) => {
    const light = (Math.floor(i / 4) + i) % 2 === 0;
    return h('div', { style: { background: light ? 'var(--sq-light)' : 'var(--sq-dark)' } }, h('img', { src, alt: '' }));
  }));
  const game = (k: AnyKind, _icon: string, desc: string) => h('div', { class: 'card col' },
    h('div', { class: 'gamecard' }, h('div', { class: 'ic' }, h('img', { src: kindIconSrc(k), alt: '' })), h('div', null, h('h2', { style: { margin: 0 } }, GAME_NAMES[k]), h('div', { class: 'muted small' }, desc))),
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
      h('p', { class: 'muted', style: { fontSize: '18px' } }, 'Xadrez, damas, Go, xadrez chinês, Ludo, gamão, dominó, trilha, jogo da velha, batalha naval, Resta Um e dez jogos tradicionais africanos. Desafie amigos por nome de sala, encontre adversários na lista de espera, suba no ranking global e aprenda do zero com lições interativas.'),
      h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => document.querySelector('.games')?.scrollIntoView({ behavior: 'smooth' }) }, 'Escolher um jogo'), h('button', { class: 'btn warn', onclick: () => go('/aprender/chess') }, 'Aprender a jogar'))), art),
    h('h2', { class: 'sec-title' }, 'Clássicos de estratégia'),
    h('div', { class: 'grid games', style: { gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' } },
      game('chess', 'n', 'Regras oficiais FIDE, relógio configurável com acréscimo por captura.'),
      game('checkers', 'K', 'Regra brasileira: dama voadora, captura obrigatória e lei da maioria.'),
      ...(['go', 'xiangqi'] as const).map(k => game(k, '', TDESC[k]))),
    h('div', { class: 'af-banner click', onclick: () => go('/africanos') },
      h('div', { class: 'af-icons' }, ...(['bobail', 'shisima', 'morabaraba', 'gulugufe'] as const).map(k => h('img', { src: kindIconSrc(k), alt: '' }))),
      h('div', null, h('h2', { style: { margin: 0 } }, 'Jogos africanos'), h('p', { style: { margin: '4px 0 0' } }, 'Bobail, Queah, Dara, Seega, Kharbaga, Shisima, Yematatu, Morabaraba, Gulugufe e Yoté: dez jogos tradicionais de várias partes da África, com lições para cada um.')),
      h('button', { class: 'btn warn' }, 'Explorar')),
    h('h2', { class: 'sec-title' }, 'Para jogar em família'),
    h('div', { class: 'grid games', style: { gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' } },
      ...(['ludo', 'backgammon', 'domino', 'morris', 'tictactoe', 'battleship', 'peg'] as const).map(k => game(k, '', TDESC[k]))),
    h('div', { class: 'grid', style: { marginTop: '16px' } },
      h('div', { class: 'card click', onclick: () => go('/ranking/chess') }, h('h3', null, 'Ranking'), h('div', { class: 'muted small' }, 'Os melhores jogadores e estatísticas globais.')),
      h('div', { class: 'card click', onclick: () => go('/regras/chess') }, h('h3', null, 'Regras'), h('div', { class: 'muted small' }, 'Catálogo completo das regras de cada jogo.')),
      h('div', { class: 'card click', onclick: () => go('/glossario') }, h('h3', null, 'Glossário'), h('div', { class: 'muted small' }, 'Os termos que todo jogador precisa conhecer.')),
      h('div', { class: 'card click', onclick: () => go('/aprender/chess') }, h('h3', null, 'Aprender'), h('div', { class: 'muted small' }, 'Lições interativas com o Tito, o peãozinho.')),
      h('div', { class: 'card click', onclick: () => go('/conquistas') }, h('h3', null, 'Conquistas'), h('div', { class: 'muted small' }, `${ACHIEVEMENTS.length} medalhas para colecionar em ${ALL_KINDS.length} jogos.`)))) };
}

export function achievementsPage(kind: AnyKind): Page {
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
    kindTabs(kind, '/conquistas/'),
    h('h1', null, `Conquistas · ${GAME_NAMES[kind]}`), head, list) };
}

const GKINDS = ALL_KINDS.filter(k => GLOSSARY.some(t => t.games.includes(k)));
export function glossaryPage(): Page {
  let filter: 'all' | AnyKind = 'all';
  let q = '';
  const list = h('dl', { class: 'gloss' });
  const paint = () => {
    const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const items = GLOSSARY.filter(t => (filter === 'all' || t.games.includes(filter)) && (!q || norm(t.term + ' ' + t.def).includes(norm(q)))).sort((a, b) => a.term.localeCompare(b.term, 'pt-BR'));
    list.replaceChildren(...items.flatMap(t => [h('dt', null, t.term, ' ', ...t.games.map(g => h('span', { class: 'tag', style: { marginLeft: '4px' } }, GAME_NAMES[g]))), h('dd', null, t.def)]));
    if (!items.length) list.append(h('div', { class: 'empty' }, 'Nenhum termo encontrado.'));
    tabs.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('on', ['all', ...GKINDS][i] === filter));
  };
  const tabs = h('div', { class: 'chips' }, ...(['all', ...GKINDS] as const).map(k => h('button', { class: 'chip', onclick: () => { filter = k; paint(); } }, k === 'all' ? 'Todos' : GAME_NAMES[k])));
  const search = h('input', { placeholder: 'Buscar termo…', oninput: (e: Event) => { q = (e.target as HTMLInputElement).value; paint(); }, style: { flex: 1, minWidth: '200px' } });
  paint();
  return { el: h('div', { class: 'page', style: { maxWidth: '820px' } }, h('h1', null, 'Glossário'), h('div', { class: 'row' }, search, tabs), h('div', { class: 'card', style: { marginTop: '16px' } }, list)) };
}

export function rulesPage(kind: AnyKind): Page {
  const r = RULES[kind];
  return { el: h('div', { class: 'page rules', style: { maxWidth: '820px' } },
    kindTabs(kind, '/regras/'),
    h('h1', null, `Regras: ${GAME_NAMES[kind]}`), h('p', { class: 'muted' }, r.intro),
    ...r.sections.map(s => h('div', { class: 'card', style: { marginBottom: '12px' } }, h('h3', { style: { marginTop: 0 } }, s.title), h('ul', null, ...s.items.map(i => h('li', null, i))))),
    h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => go('/jogar/' + kind) }, 'Jogar'), h('button', { class: 'btn', onclick: () => go('/aprender/' + kind) }, 'Praticar nas lições'), h('button', { class: 'btn ghost', onclick: () => go('/historia/' + kind) }, 'História'), h('button', { class: 'btn ghost', onclick: () => go('/glossario') }, 'Ver glossário'))) };
}

export function historyPage(kind: AnyKind): Page {
  const hi = HISTORY[kind];
  return { el: h('div', { class: 'page rules', style: { maxWidth: '820px' } },
    kindTabs(kind, '/historia/'),
    h('div', { class: 'hist-head' }, h('img', { src: kindIconSrc(kind), alt: '', class: 'hist-ic' }),
      h('div', null, h('h1', { style: { margin: 0 } }, `História: ${GAME_NAMES[kind]}`),
        h('div', { class: 'row', style: { marginTop: '8px' } }, h('span', { class: 'tag' }, '📍 ' + hi.origin), h('span', { class: 'tag' }, '⏳ ' + hi.era)))),
    h('div', { class: 'card hist', style: { margin: '16px 0 12px' } }, ...hi.text.map(t => h('p', null, t))),
    h('div', { class: 'card', style: { marginBottom: '16px' } }, h('h3', { style: { marginTop: 0 } }, 'Curiosidades'), h('ul', null, ...hi.facts.map(f => h('li', null, f)))),
    h('p', { class: 'muted small' }, 'Datas antigas são aproximadas, e a origem de alguns jogos ainda é discutida pelos historiadores.'),
    h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => go('/jogar/' + kind) }, 'Jogar'), h('button', { class: 'btn', onclick: () => go('/regras/' + kind) }, 'Regras'), h('button', { class: 'btn ghost', onclick: () => go('/aprender/' + kind) }, 'Aprender'))) };
}

export const doneLessons = (k: GameKind): string[] => JSON.parse(localStorage.getItem('tab.lessons.' + k) || '[]');
export function learnPage(kind: AnyKind): Page {
  if (isTKind(kind)) {
    const t = tLearnList(kind);
    return { el: h('div', { class: 'page', style: { maxWidth: '760px' } }, kindTabs(kind, '/aprender/'),
      h('div', { class: 'coach', style: { marginBottom: '18px' } }, h('img', { class: 'face', src: svgDataUri(mascotSVG()), alt: 'Tito' }),
        h('div', { class: 'bubble' }, `Vamos aprender ${GAME_NAMES[kind]} na prática! Você já concluiu ${t.done.length} de ${t.ls.length} lições.`)),
      h('div', { class: 'progress', style: { marginBottom: '18px' } }, h('div', { style: { width: `${(t.done.length / t.ls.length) * 100}%` } })), t.el) };
  }
  if (!isKind(kind)) return homePage();
  const done = doneLessons(kind);
  const ls = LESSONS[kind];
  return { el: h('div', { class: 'page', style: { maxWidth: '760px' } },
    kindTabs(kind, '/aprender/'),
    h('div', { class: 'coach', style: { marginBottom: '18px' } }, h('img', { class: 'face', src: svgDataUri(mascotSVG()), alt: 'Tito' }),
      h('div', { class: 'bubble' }, `Oi, eu sou o Tito! Vamos aprender ${GAME_NAMES[kind].toLowerCase()} passo a passo. Você já concluiu ${done.length} de ${ls.length} lições.`)),
    h('div', { class: 'progress', style: { marginBottom: '18px' } }, h('div', { style: { width: `${(done.length / ls.length) * 100}%` } })),
    (() => {
      const card = (l: typeof ls[number], i: number) => h('div', { class: 'card click lesson' + (done.includes(l.id) ? ' done' : '') + (l.advanced ? ' adv' : ''), onclick: () => go(`/aprender/${kind}/${l.id}`) },
        h('div', { class: 'num' }, done.includes(l.id) ? '✓' : String(i + 1)), h('div', null, h('div', { class: 'pname' }, l.title), h('div', { class: 'muted small' }, l.summary)));
      const basic = ls.filter(l => !l.advanced), adv = ls.filter(l => l.advanced);
      return h('div', { class: 'col' }, ...basic.map((l, i) => card(l, i)),
        ...(adv.length ? [h('h2', { class: 'adv-title' }, 'Aprendizado avançado: estratégias'), h('p', { class: 'muted', style: { marginTop: 0 } }, 'Táticas e planos que os jogadores fortes usam. Faça depois de dominar o básico.'), ...adv.map((l, i) => card(l, basic.length + i))] : []));
    })()) };
}

/** origem e curiosidades de cada jogo africano */
const AF_INFO: Record<AfKind, { from: string; about: string }> = {
  bobail: { from: 'República do Congo', about: 'Jogado em tabuleiros riscados no chão com sementes ou pedrinhas. A peça neutra, o Bobail, faz cada lance valer pelos dois lados.' },
  queah: { from: 'Libéria', about: 'Jogo de captura num tabuleiro em losango. As peças de reserva entram em campo para reforçar a defesa.' },
  dara: { from: 'Nigéria e Níger', about: 'Também chamado de Dala, é jogado pelos povos Hauçá e Zarma, muitas vezes em buracos cavados na areia, com pedrinhas de um lado e gravetos do outro.' },
  seega: { from: 'Egito', about: 'Popular no Egito há séculos, é jogado em tabuleiros de 5x5, 7x7 ou 9x9 casas. A captura em "sanduíche" é a sua marca.' },
  kharbaga: { from: 'Marrocos', about: 'Parente das damas, usa o tabuleiro de linhas do alquerque, conhecido em todo o norte da África.' },
  shisima: { from: 'Quênia', about: 'Do povo Tiriki. "Shisima" quer dizer extensão de água, e as peças são chamadas de imbalavali, os insetos que deslizam sobre ela.' },
  yematatu: { from: 'Etiópia', about: 'Jogo de alinhamento num triângulo de 7 pontos: rápido de aprender e cheio de armadilhas.' },
  morabaraba: { from: 'África do Sul, Lesoto e Botsuana', about: 'Tradicionalmente jogado por pastores, hoje tem campeonatos. As diagonais e as 12 peças deixam o jogo mais intenso que a trilha.' },
  gulugufe: { from: 'Moçambique e Malawi', about: 'Gulugufe significa "borboleta": o tabuleiro tem duas asas triangulares unidas pelo centro.' },
  yote: { from: 'África Ocidental (Senegal)', about: 'Jogo veloz e cheio de reviravoltas: cada captura leva duas peças, e as peças guardadas na mão são uma reserva preciosa.' },
};
export function africaPage(): Page {
  startMusic('bobail');
  const card = (k: AfKind) => h('div', { class: 'card col af-card' },
    h('div', { class: 'gamecard' }, h('div', { class: 'ic' }, h('img', { src: kindIconSrc(k), alt: '' })),
      h('div', null, h('h2', { style: { margin: 0 } }, GAME_NAMES[k]), h('span', { class: 'af-from' }, AF_INFO[k].from))),
    h('div', { class: 'muted small' }, TDESC[k].replace(/^[^·]*·\s*/, '')),
    h('div', { class: 'small' }, AF_INFO[k].about),
    h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => go(`/jogar/${k}`) }, 'Jogar'),
      h('button', { class: 'btn ghost', onclick: () => go(`/aprender/${k}`) }, 'Aprender'),
      h('button', { class: 'btn ghost', onclick: () => go(`/regras/${k}`) }, 'Regras'),
      h('button', { class: 'btn ghost', onclick: () => go(`/historia/${k}`) }, 'História')));
  return { destroy: () => stopMusic(), el: h('div', { class: 'page' },
    h('div', { class: 'af-hero' }, h('div', { class: 'af-hero-in' },
      h('h1', null, 'Jogos africanos'),
      h('p', null, 'Dez jogos de estratégia de diferentes partes da África, passados de geração em geração em tabuleiros de madeira, riscados no chão ou cavados na areia. Jogue contra o computador, a dois no mesmo aparelho ou online, e aprenda cada um com lições curtas.'))),
    h('div', { class: 'grid games', style: { gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' } }, ...AFRICAN.map(card))) };
}
