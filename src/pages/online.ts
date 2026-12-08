import { h, toast } from '../ui/dom';
import type { Color, GameKind, MoveInfo } from '../games/types';
import { GAME_NAMES, makeEngine, type AnyKind } from '../game/factory';
import { isTKind } from '../tgames/types';
import { GameScreen, askPromotion, resultText } from '../game/screen';
import { tcLabel } from '../game/timecontrol';
import { tcFromQuery, loadTc } from './setup';
import { go, type Page } from './types';
import { currentUser, nickname, online, serverNow, serverOffset, setNickname } from '../lib/firebase';
import * as net from '../game/online';
import type { GameDoc } from '../game/online';
import { moveSound, startMusic, stopMusic } from '../ui/sound';
import { celebrate } from '../ui/celebrate';
import { showExport, type ExportMeta } from '../game/export';
import * as ach from '../game/achievements';

export function notConfigured(): Page {
  return { el: h('div', { class: 'page' }, h('div', { class: 'card empty' }, 'O modo online ainda não foi configurado neste site. Você pode jogar contra o computador ou com um amigo no mesmo aparelho.')) };
}
export function ensureNick(): Promise<void> {
  if (nickname()) return Promise.resolve();
  return new Promise(res => {
    const inp = h('input', { placeholder: 'Seu apelido', maxlength: 20, autofocus: true });
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal col' }, h('h3', null, 'Como você quer ser chamado?'), inp,
      h('button', { class: 'btn ok', onclick: async () => { if (!inp.value.trim()) return; await setNickname(inp.value); bg.remove(); res(); } }, 'Continuar')));
    document.body.appendChild(bg);
  });
}

export const matchPath = (kind: AnyKind, id: string) => (isTKind(kind) ? `/online/mesa/${id}` : `/online/partida/${id}`);
export function lobbyPage(kind: AnyKind, q: URLSearchParams): Page {
  if (!online) return notConfigured();
  const tk = isTKind(kind);
  const tc = tk ? { base: 0, inc: 0, cap: 0 } : q.has('base') ? tcFromQuery(q) : loadTc(kind as GameKind);
  const color = (q.get('color') as Color | 'random') || 'random';
  const list = h('div', { class: 'col' }, h('div', { class: 'empty' }, 'Carregando…'));
  const room = h('input', { placeholder: 'ex.: sala-do-joao', maxlength: 40 });
  let unsub = () => {};
  let myWaiting: string | null = null;
  const busy = (b: HTMLButtonElement, fn: () => Promise<void>) => async () => { b.disabled = true; try { await fn(); } catch (e: any) { toast(e.message || 'Erro'); } finally { b.disabled = false; } };
  const roomBtn = h('button', { class: 'btn' }, 'Entrar / criar sala');
  roomBtn.onclick = busy(roomBtn, async () => { await ensureNick(); const id = await net.joinByRoom(kind, room.value, tc, color); go(matchPath(kind, id)); });
  const waitBtn = h('button', { class: 'btn ok' }, 'Aguardar oponente');
  waitBtn.onclick = busy(waitBtn, async () => { await ensureNick(); myWaiting = await net.createGame(kind, tc, { public: true, color }); go(matchPath(kind, myWaiting)); });

  (async () => {
    try {
      const u = await currentUser();
      unsub = net.watchWaiting(kind, games => {
        list.replaceChildren(...(games.length ? games.map(g => {
          const host = (g.players as any).host as net.PlayerInfo;
          const mine = g.hostUid === u.uid;
          const b = h('button', { class: 'btn sm ' + (mine ? 'ghost' : 'ok') }, mine ? 'Abrir' : 'Jogar');
          b.onclick = busy(b, async () => { if (!mine) { await ensureNick(); await net.joinGame(g.id); } go(matchPath(kind, g.id)); });
          return h('div', { class: 'card row' }, h('div', null, h('div', { class: 'pname' }, host?.name ?? 'Jogador', ' ', h('span', { class: 'tag' }, String(host?.rating ?? 1200))),
            h('div', { class: 'small muted' }, tk ? 'lugares sorteados' : [tcLabel(g.tc), ' · ', g.hostColor === 'random' ? 'cores sorteadas' : g.hostColor === 'w' ? 'ele joga de brancas' : 'ele joga de pretas'].join(''))), h('div', { class: 'spacer' }), b);
        }) : [h('div', { class: 'empty' }, 'Ninguém aguardando agora. Clique em "Aguardar oponente" para aparecer aqui.')]));
      }, e => list.replaceChildren(h('div', { class: 'empty' }, 'Erro ao carregar: ' + e.message)));
    } catch (e: any) { list.replaceChildren(h('div', { class: 'empty' }, 'Não foi possível conectar: ' + e.message)); }
  })();

  return {
    el: h('div', { class: 'page', style: { maxWidth: '820px' } },
      h('h1', null, `${GAME_NAMES[kind]} online`),
      tk ? h('p', { class: 'muted' }, kind === 'ludo' ? 'Partidas online de Ludo são para 2 jogadores (Vermelho contra Amarelo). Vale ranking!' : 'Partidas online valem ranking e conquistas.') : h('p', { class: 'muted' }, 'Tempo: ', h('b', null, tcLabel(tc)), ' · ', h('a', { href: `#/jogar/${kind}` }, 'alterar')),
      h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))' } },
        h('div', { class: 'card col' }, h('h3', null, 'Sala por nome'), h('p', { class: 'muted small', style: { margin: 0 } }, 'Combine um nome com seu amigo. Quem entrar primeiro cria a sala; o segundo entra direto.'), room, roomBtn),
        h('div', { class: 'card col' }, h('h3', null, 'Lista de espera'), h('p', { class: 'muted small', style: { margin: 0 } }, 'Apareça na lista pública para qualquer pessoa desafiar você, ou escolha alguém abaixo.'), waitBtn)),
      h('h3', { style: { marginTop: '24px' } }, 'Jogadores aguardando'), list),
    destroy: () => unsub(),
  };
}

export function onlineMatchPage(id: string): Page {
  if (!online) return notConfigured();
  const holder = h('div', null, h('div', { class: 'page' }, h('div', { class: 'empty' }, 'Conectando…')));
  let scr: GameScreen | null = null;
  let g: GameDoc | null = null;
  let uid = '';
  let myColor: Color | null = null;
  let e = makeEngine('chess');
  let lastInfo: MoveInfo | null = null;
  let seen = 0;
  let claimed = false;
  let unsub = () => {};
  const tick = setInterval(() => {
    if (!scr || !g || g.status !== 'active' || !g.tc.base) return;
    const t = e.turn();
    const el = g.moves.length >= 2 && g.turnStartedAt ? Math.max(0, serverNow() - g.turnStartedAt.toMillis()) : 0;
    const v = { ...g.clocks, [t]: g.clocks[t] - el };
    scr.setClocks(v, t, true);
    if (v[t] <= -800 && !claimed) { claimed = true; net.claimTimeout(id).catch(() => (claimed = false)); }
  }, 100);

  const meta = (doc: GameDoc): ExportMeta => ({
    white: doc.players.w?.name ?? 'Brancas', black: doc.players.b?.name ?? 'Pretas', result: doc.result,
    event: `Partida online${doc.roomName ? ' · sala ' + doc.roomName : ''}`, timeControl: tcLabel(doc.tc), date: doc.createdAt?.toDate?.(),
  });
  function build(doc: GameDoc) {
    myColor = doc.players.w?.uid === uid ? 'w' : doc.players.b?.uid === uid ? 'b' : null;
    e = makeEngine(doc.game as GameKind); seen = 0;
    scr?.destroy();
    scr = new GameScreen(doc.game as GameKind, myColor ?? 'w', `${GAME_NAMES[doc.game]} online`);
    scr.board.onMove = async (from, to) => {
      if (!g || g.status !== 'active' || e.turn() !== myColor) return;
      let promo: string | undefined;
      if (e.isPromotion(from, to)) promo = await askPromotion(myColor!);
      const probe = makeEngine(doc.game as GameKind); for (const m of g.moves) probe.applyNotation(m);
      const info = probe.move(from, to, promo);
      if (!info) return;
      // otimista
      lastInfo = e.applyNotation(info.notation); seen++;
      if (lastInfo) { moveSound(lastInfo, !!e.checkSquare()); ach.onMove(e, lastInfo, true); }
      scr!.render(e, { last: lastInfo, interactive: [], anim: false });
      try { await net.submitMove(id, info.notation); } catch (err: any) { toast(err.message || 'Falha ao enviar lance'); rebuildEngine(g); }
    };
    holder.replaceChildren(scr.root);
    startMusic(doc.game as GameKind);
  }
  function rebuildEngine(doc: GameDoc) {
    e = makeEngine(doc.game as GameKind); lastInfo = null;
    for (const m of doc.moves) lastInfo = e.applyNotation(m);
    seen = doc.moves.length;
    scr!.render(e, { last: lastInfo, interactive: doc.status === 'active' && myColor ? [myColor] : [] });
  }
  function update(doc: GameDoc) {
    if (isTKind(doc.game)) { go(`/online/mesa/${id}`); return; }
    const needBuild = !scr || (g?.status === 'waiting' && doc.status === 'active');
    const first = !g;
    const justFinished = !!g && g.status !== 'finished' && doc.status === 'finished';
    g = doc;
    if (needBuild) { build(doc); rebuildEngine(doc); }
    const s = scr!;
    const host = (doc.players as any).host as net.PlayerInfo;
    const pi = (c: Color) => { const p = doc.players[c]; return p ? { name: p.name + (p.uid === uid ? ' (você)' : ''), sub: `Rating ${p.rating}` } : { name: 'Aguardando…' }; };
    s.setSides(pi('w'), pi('b'));
    // novos lances
    let anim = false;
    if (doc.moves.length > seen) {
      for (const m of doc.moves.slice(seen)) lastInfo = e.applyNotation(m);
      anim = doc.moves.length - seen === 1; seen = doc.moves.length;
      if (anim && lastInfo && !first) moveSound(lastInfo, !!e.checkSquare(), 190);
    } else if (doc.moves.length < seen) rebuildEngine(doc);
    s.render(e, { last: lastInfo, interactive: doc.status === 'active' && myColor ? [myColor] : [], anim });
    s.setClocks(doc.clocks, null, doc.tc.base > 0);
    s.actions.replaceChildren(); s.extra.replaceChildren();
    if (doc.moves.length) s.extra.append(h('div', null, h('button', { class: 'btn ghost sm', onclick: () => showExport(e, meta(doc)) }, 'Exportar lances')));
    s.extra.append(h('div', { class: 'small muted' }, `Tempo: ${tcLabel(doc.tc)}`), ...(doc.roomName ? [h('div', { class: 'small muted' }, `Sala: ${doc.roomName}`)] : []));
    if (doc.status === 'waiting') {
      const link = `${location.origin}${location.pathname}#/online/partida/${id}`;
      s.setBanner(doc.roomName ? `Aguardando oponente na sala "${doc.roomName}"…` : 'Aguardando um oponente na lista de espera…', 'warn');
      s.actions.append(
        h('button', { class: 'btn sm', onclick: () => { navigator.clipboard?.writeText(link); toast('Link copiado!'); } }, 'Copiar convite'),
        ...(doc.hostUid === uid ? [h('button', { class: 'btn ghost sm', onclick: async () => { await net.cancelGame(id); go(`/online/${doc.game}`); } }, 'Cancelar')] : []));
      if (doc.hostUid !== uid && !myColor && !doc.playerUids.includes(uid)) {
        s.actions.append(h('button', { class: 'btn ok sm', onclick: async () => { try { await ensureNick(); await net.joinGame(id); } catch (err: any) { toast(err.message); } } }, 'Entrar na partida'));
      }
      void host;
    } else if (doc.status === 'active') {
      const t = e.turn();
      s.setBanner(myColor ? (t === myColor ? 'Sua vez!' : 'Vez do oponente…') + (e.checkSquare() ? ' · Xeque!' : '') : `Assistindo · vez das ${t === 'w' ? 'Brancas' : 'Pretas'}`, t === myColor ? 'ok' : '');
      if (myColor) {
        if (doc.drawOffer && doc.drawOffer !== myColor) {
          s.extra.prepend(h('div', { class: 'banner warn col' }, 'Seu oponente ofereceu empate.', h('div', { class: 'row' },
            h('button', { class: 'btn ok sm', onclick: () => net.answerDraw(id, true) }, 'Aceitar'), h('button', { class: 'btn ghost sm', onclick: () => net.answerDraw(id, false) }, 'Recusar'))));
        }
        s.actions.append(
          h('button', { class: 'btn danger sm', onclick: () => { if (confirm('Desistir da partida?')) net.resign(id); } }, 'Desistir'),
          h('button', { class: 'btn ghost sm', disabled: doc.drawOffer === myColor, onclick: () => net.offerDraw(id, myColor!).then(() => toast('Empate oferecido')) }, doc.drawOffer === myColor ? 'Empate oferecido' : 'Oferecer empate'));
      }
    } else if (doc.result) {
      const d = (doc as any).delta?.[uid];
      s.setBanner(resultText(doc.game as GameKind, doc.result.winner, doc.result.reason) + (typeof d === 'number' ? ` Rating ${d >= 0 ? '+' : ''}${d}.` : ''), 'ok');
      s.actions.append(h('button', { class: 'btn ok sm', onclick: () => go(`/online/${doc.game}?base=${doc.tc.base}&inc=${doc.tc.inc}&cap=${doc.tc.cap}`) }, 'Jogar de novo'), h('button', { class: 'btn ghost sm', onclick: () => go('/ranking/' + doc.game) }, 'Ranking'));
      if (myColor && !doc.rated?.[uid]) net.applyRating(doc).catch(err => console.warn(err));
      if (justFinished) {
        ach.onGameEnd(e, { mode: 'online', me: myColor, winner: doc.result.winner, reason: doc.result.reason, capBonus: doc.game === 'chess' && doc.tc.cap > 0 && doc.tc.base > 0 });
        const r = doc.result, again = [{ label: 'Jogar de novo', cls: 'ok', fn: () => go(`/online/${doc.game}?base=${doc.tc.base}&inc=${doc.tc.inc}&cap=${doc.tc.cap}`) }, { label: 'Exportar lances', fn: () => showExport(e, meta(doc)) }];
        const names = { w: doc.players.w?.name ?? 'Brancas', b: doc.players.b?.name ?? 'Pretas' };
        if (!r.winner) celebrate('Empate!', `Por ${r.reason}.`, 'draw', again);
        else if (!myColor) celebrate(`${names[r.winner]} venceu!`, `Vitória por ${r.reason}.`, 'win', again);
        else if (r.winner === myColor) celebrate('Você venceu!', `Vitória por ${r.reason}.`, 'win', again);
        else celebrate(`${names[r.winner]} venceu`, `Derrota por ${r.reason}.`, 'lose', again);
      }
    }
  }
  (async () => {
    try {
      uid = (await currentUser()).uid;
      await serverOffset();
      unsub = net.watchGame(id, doc => {
        if (!doc) { holder.replaceChildren(h('div', { class: 'page' }, h('div', { class: 'empty' }, 'Partida não encontrada ou cancelada. ', h('a', { href: '#/' }, 'Voltar')))); return; }
        update(doc);
      }, err => toast('Erro: ' + err.message));
    } catch (err: any) { holder.replaceChildren(h('div', { class: 'page' }, h('div', { class: 'empty' }, 'Não foi possível conectar: ' + err.message))); }
  })();
  return { el: holder, destroy: () => { unsub(); clearInterval(tick); stopMusic(); scr?.destroy(); } };
}
