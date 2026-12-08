import { h, toast } from '../ui/dom';
import type { GameKind } from '../games/types';
import { GAME_NAMES, ALL_KINDS, type AnyKind } from '../game/factory';
import { kindTabs } from './info';
import { pegRanking } from '../game/tonline';
import { isTKind, AFRICAN, type AfKind } from '../tgames/types';
import * as net from '../game/online';
import { auth, currentUser, googleLogin, logout, nickname, online, setNickname } from '../lib/firebase';
import { notConfigured } from './online';
import { go, type Page } from './types';
import { tcLabel } from '../game/timecontrol';

const pct = (a: number, t: number) => (t ? Math.round((a / t) * 100) : 0);
const SIDE_NAMES: Record<AnyKind, [string, string]> = { chess: ['Brancas', 'Pretas'], checkers: ['Brancas', 'Pretas'], backgammon: ['Brancas', 'Pretas'], morris: ['Brancas', 'Pretas'], ludo: ['Vermelho', 'Amarelo'], domino: ['Jogador 1', 'Jogador 2'], peg: ['', ''],
  tictactoe: ['X', 'O'], xiangqi: ['Vermelhas', 'Pretas'], battleship: ['Jogador 1', 'Jogador 2'], go: ['Pretas', 'Brancas'],
  ...Object.fromEntries(AFRICAN.map(k => [k, ['Vermelhas', 'Pretas']])) as Record<AfKind, [string, string]> };
const fmtMs = (ms: number) => (ms ? `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}` : '—');
function pegRankingPage(): Page {
  const table = h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Carregando…'));
  (async () => {
    try {
      const uid = (await currentUser()).uid;
      const rows = await pegRanking();
      table.replaceChildren(rows.length ? h('table', null,
        h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Jogador'), h('th', { class: 'num' }, 'Melhor'), h('th', { class: 'num' }, 'Tempo'), h('th', { class: 'num' }, 'Partidas'), h('th', { class: 'num' }, 'Resolvidos'))),
        h('tbody', null, ...rows.map((r, i) => h('tr', { style: r.uid === uid ? { background: 'rgba(58,167,240,.12)' } : null },
          h('td', null, h('span', { class: 'rank r' + (i + 1) }, String(i + 1))), h('td', { class: 'pname' }, r.name || 'Jogador'),
          h('td', { class: 'num pname' }, r.stats.best === 1 ? (r.stats.center ? '1 pino (centro)' : '1 pino') : `${r.stats.best} pinos`),
          h('td', { class: 'num' }, fmtMs(r.stats.bestMs)), h('td', { class: 'num' }, String(r.stats.games)), h('td', { class: 'num' }, String(r.stats.solved))))))
        : h('div', { class: 'empty' }, 'Nenhum recorde ainda. Termine uma partida de Resta Um para estrear!'));
    } catch (e: any) { table.replaceChildren(h('div', { class: 'empty' }, 'Erro: ' + e.message)); }
  })();
  return { el: h('div', { class: 'page', style: { maxWidth: '900px' } }, kindTabs('peg', '/ranking/'), h('h1', null, 'Recordes · Resta Um'),
    h('p', { class: 'muted' }, 'Menos pinos no final é melhor; terminar no centro desempata, e depois o menor tempo.'), table) };
}
export function rankingPage(kind: AnyKind): Page {
  if (!online) return notConfigured();
  if (kind === 'peg') return pegRankingPage();
  const [sw, sb] = SIDE_NAMES[kind];
  const table = h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Carregando…'));
  const stats = h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Carregando…'));
  (async () => {
    try {
      const uid = (await currentUser()).uid;
      const [rows, g] = await Promise.all([net.ranking(kind), net.globalStats(kind)]);
      table.replaceChildren(rows.length ? h('table', null,
        h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Jogador'), h('th', { class: 'num' }, 'Rating'), h('th', { class: 'num' }, 'Partidas'), h('th', { class: 'num' }, 'V / E / D'), h('th', { class: 'num' }, '% vitórias'))),
        h('tbody', null, ...rows.map((r, i) => h('tr', { style: r.uid === uid ? { background: 'rgba(58,167,240,.12)' } : null },
          h('td', null, h('span', { class: 'rank r' + (i + 1) }, String(i + 1))), h('td', { class: 'pname' }, r.name || 'Jogador'), h('td', { class: 'num pname' }, String(r.stats.rating)),
          h('td', { class: 'num' }, String(r.stats.games)), h('td', { class: 'num' }, `${r.stats.wins} / ${r.stats.draws} / ${r.stats.losses}`), h('td', { class: 'num' }, `${pct(r.stats.wins, r.stats.games)}%`)))))
        : h('div', { class: 'empty' }, 'Ninguém no ranking ainda. Jogue uma partida online para estrear!'));
      if (!g) { stats.replaceChildren(h('div', { class: 'empty' }, 'Sem partidas online registradas ainda.')); return; }
      const total = g.games || 0;
      const reasons = Object.entries((g.reasons || {}) as Record<string, number>).sort((a, b) => b[1] - a[1]);
      stats.replaceChildren(
        h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(4,1fr)' } },
          h('div', { class: 'stat' }, h('b', null, String(total)), h('span', null, 'partidas')),
          h('div', { class: 'stat' }, h('b', null, String(total ? Math.round(g.moves / total) : 0)), h('span', null, 'lances/partida')),
          h('div', { class: 'stat' }, h('b', null, `${pct(g.whiteWins, total)}%`), h('span', null, `vitórias ${sw.toLowerCase()}`)),
          h('div', { class: 'stat' }, h('b', null, `${pct(g.blackWins, total)}%`), h('span', null, `vitórias ${sb.toLowerCase()}`))),
        h('div', { class: 'bar', style: { marginTop: '14px' } },
          h('div', { style: { width: `${pct(g.whiteWins, total)}%`, background: '#eef5f8' }, title: sw }),
          h('div', { style: { width: `${pct(g.draws, total)}%`, background: '#93a9b5' }, title: 'Empates' }),
          h('div', { style: { width: `${pct(g.blackWins, total)}%`, background: '#3c4f5c' }, title: sb })),
        h('p', { class: 'small muted' }, `${sw} ${g.whiteWins} · Empates ${g.draws} · ${sb} ${g.blackWins}`),
        h('h3', null, 'Como as partidas terminam'),
        h('table', null, h('tbody', null, ...reasons.map(([r, n]) => h('tr', null, h('td', null, r), h('td', { class: 'num' }, `${n} (${pct(n, total)}%)`))))));
    } catch (e: any) { table.replaceChildren(h('div', { class: 'empty' }, 'Erro: ' + e.message)); stats.replaceChildren(); }
  })();
  return { el: h('div', { class: 'page', style: { maxWidth: '900px' } },
    kindTabs(kind, '/ranking/'),
    h('h1', null, `Ranking · ${GAME_NAMES[kind]}`), table, h('h2', { style: { marginTop: '28px' } }, 'Estatísticas globais'), stats) };
}

export function profilePage(): Page {
  if (!online) return notConfigured();
  const body = h('div', { class: 'col' }, h('div', { class: 'empty' }, 'Carregando…'));
  async function paint() {
    const u = await currentUser();
    const prof: any = await net.myProfile();
    const nick = h('input', { value: nickname() || prof.name || '', maxlength: 20 });
    const games = await net.recentGames().catch(() => []);
    body.replaceChildren(
      h('div', { class: 'card col' }, h('h3', null, 'Seu perfil'),
        h('label', null, 'Apelido', nick),
        h('div', { class: 'row' }, h('button', { class: 'btn ok sm', onclick: async () => { await setNickname(nick.value); toast('Apelido salvo!'); } }, 'Salvar'),
          u.isAnonymous ? h('button', { class: 'btn sm', onclick: async () => { try { await googleLogin(); toast('Conta Google conectada!'); paint(); } catch (e: any) { toast(e.message); } } }, 'Entrar com Google')
            : h('button', { class: 'btn ghost sm', onclick: async () => { await logout(); location.reload(); } }, 'Sair')),
        h('div', { class: 'small muted' }, u.isAnonymous ? 'Você está jogando como convidado. Entre com o Google para não perder seu rating ao trocar de aparelho.' : `Conectado como ${auth.currentUser?.email ?? ''}`)),
      h('div', { class: 'grid' }, ...ALL_KINDS.filter(k => k !== 'peg' && (k === 'chess' || k === 'checkers' || prof.stats?.[k])).map(k => {
        const s: net.Stats | undefined = prof.stats?.[k];
        return h('div', { class: 'card' }, h('h3', null, GAME_NAMES[k]), s ? h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(3,1fr)' } },
          h('div', { class: 'stat' }, h('b', null, String(s.rating)), h('span', null, 'rating')),
          h('div', { class: 'stat' }, h('b', null, String(s.games)), h('span', null, 'partidas')),
          h('div', { class: 'stat' }, h('b', null, `${pct(s.wins, s.games)}%`), h('span', null, 'vitórias')),
          h('div', { class: 'stat' }, h('b', null, String(s.wins)), h('span', null, 'vitórias')),
          h('div', { class: 'stat' }, h('b', null, String(s.draws)), h('span', null, 'empates')),
          h('div', { class: 'stat' }, h('b', null, String(s.best)), h('span', null, 'melhor rating'))) : h('div', { class: 'muted' }, 'Nenhuma partida online ainda.'));
      })),
      h('div', { class: 'card' }, h('h3', null, 'Últimas partidas online'), games.length ? h('table', null, h('tbody', null, ...games.map(g => {
        const mine = g.players.w?.uid === u.uid ? 'w' : 'b';
        const opp = g.players[mine === 'w' ? 'b' : 'w'];
        const res = !g.result?.winner ? 'Empate' : g.result.winner === mine ? 'Vitória' : 'Derrota';
        return h('tr', null, h('td', null, GAME_NAMES[g.game]), h('td', null, `vs ${opp?.name ?? '?'}`), h('td', null, h('span', { class: 'tag ' + (res === 'Vitória' ? 'ok' : res === 'Empate' ? '' : 'warn') }, res)), h('td', { class: 'small muted' }, g.result?.reason ?? ''), h('td', { class: 'small muted' }, isTKind(g.game) ? '' : tcLabel(g.tc)));
      }))) : h('div', { class: 'muted' }, 'Nenhuma ainda.')));
  }
  paint().catch(e => body.replaceChildren(h('div', { class: 'empty' }, 'Erro: ' + e.message)));
  return { el: h('div', { class: 'page', style: { maxWidth: '820px' } }, h('h1', null, 'Perfil e estatísticas'), body) };
}
