import './style.css';
import { h } from './ui/dom';
import { isKind } from './game/factory';
import type { Page } from './pages/types';
import { homePage, glossaryPage, rulesPage, learnPage } from './pages/info';
import { setupPage } from './pages/setup';
import { localMatchPage } from './pages/match';
import { lobbyPage, onlineMatchPage } from './pages/online';
import { lessonPage } from './pages/lesson';
import { rankingPage, profilePage } from './pages/ranking';
import { online, track } from './lib/firebase';

const app = document.getElementById('app')!;
const nav = h('nav', { class: 'nav' });
const links: [string, string][] = [['/', 'Início'], ['/jogar/chess', 'Xadrez'], ['/jogar/checkers', 'Damas'], ['/aprender/chess', 'Aprender'], ['/regras/chess', 'Regras'], ['/glossario', 'Glossário'], ['/ranking/chess', 'Ranking']];
if (online) links.push(['/perfil', 'Perfil']);
nav.append(...links.map(([p, l]) => h('a', { href: '#' + p, 'data-p': p }, l)));
const main = h('main');
app.append(h('header', { class: 'topbar' }, h('a', { class: 'brand', href: '#/' }, h('img', { src: '/favicon.svg', alt: '' }), 'Tabuleiro'), nav), main);

let current: Page | null = null;
function route() {
  const raw = location.hash.slice(1) || '/';
  const [path, qs] = raw.split('?');
  const q = new URLSearchParams(qs || '');
  const p = path.split('/').filter(Boolean);
  current?.destroy?.();
  let page: Page;
  const k = p[1] && isKind(p[1]) ? p[1] : null;
  if (p[0] === 'jogar' && k) page = setupPage(k);
  else if (p[0] === 'partida' && k) page = localMatchPage(k, q);
  else if (p[0] === 'online' && p[1] === 'partida' && p[2]) page = onlineMatchPage(p[2]);
  else if (p[0] === 'online' && k) page = lobbyPage(k, q);
  else if (p[0] === 'aprender' && k && p[2]) page = lessonPage(k, p[2]);
  else if (p[0] === 'aprender' && k) page = learnPage(k);
  else if (p[0] === 'regras' && k) page = rulesPage(k);
  else if (p[0] === 'glossario') page = glossaryPage();
  else if (p[0] === 'ranking' && k) page = rankingPage(k);
  else if (p[0] === 'perfil') page = profilePage();
  else page = homePage();
  current = page;
  main.replaceChildren(page.el);
  window.scrollTo(0, 0);
  const section = '/' + (p[0] ?? '');
  nav.querySelectorAll('a').forEach(a => {
    const dp = a.getAttribute('data-p')!;
    a.classList.toggle('active', dp === '/' ? path === '/' : dp === path || (section !== '/' && dp.startsWith(section) && (!k || dp.endsWith(k) || ['/aprender', '/regras', '/ranking'].includes(section))));
  });
  track('page_view', { page_path: path });
}
window.addEventListener('hashchange', route);
route();
