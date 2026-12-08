import { h, toast } from '../ui/dom';
import { GAME_NAMES } from '../game/factory';
import { ENGINES, moveSfx } from '../tgames/meta';
import type { TKind, TMove } from '../tgames/types';
import { go, type Page } from './types';
import { currentUser, online, serverOffset } from '../lib/firebase';
import * as net from '../game/online';
import type { GameDoc } from '../game/online';
import { replay, submitTMove, fillRandom } from '../game/tonline';
import { startMusic, stopMusic } from '../ui/sound';
import { celebrate } from '../ui/celebrate';
import * as tach from '../game/tachievements';
import { TableScreen, SEAT_COLORS, resultLine, hintFor } from './tmatch';
import { notConfigured, ensureNick } from './online';

export function tOnlineMatchPage(id: string): Page {
  if (!online) return notConfigured();
  const holder = h('div', null, h('div', { class: 'page' }, h('div', { class: 'empty' }, 'Conectando…')));
  let scr: TableScreen<any> | null = null;
  let g: GameDoc | null = null;
  let uid = '', seat: number | null = null, kind: TKind = 'ludo';
  let s: any = null, seen = 0, sending = false, autoTimer = 0;
  let unsub = () => {};

  function names(doc: GameDoc) {
    const base = ENGINES[kind].seatNames(s);
    return [doc.players.w, doc.players.b].map((p, i) => (p ? `${p.name}${p.uid === uid ? ' (você)' : ''}` : 'Aguardando…') + ` · ${base[i]}`);
  }
  function build(doc: GameDoc) {
    kind = doc.game as TKind;
    seat = doc.players.w?.uid === uid ? 0 : doc.players.b?.uid === uid ? 1 : null;
    scr?.destroy();
    scr = new TableScreen<any>(kind, `${GAME_NAMES[kind]} online`);
    scr.view.setCtx({ me: seat ?? 0, flip: (kind === 'backgammon' || kind === 'xiangqi') && seat === 1 });
    scr.view.onPick = m => send(m);
    holder.replaceChildren(scr.root);
    startMusic(kind);
  }
  async function send(m0: TMove) {
    if (!g || sending || g.status !== 'active') return;
    const e = ENGINES[kind];
    if (e.current(s) !== seat) return;
    const m = fillRandom(s, kind, m0);
    sending = true;
    // otimista: mostra já o resultado
    const prev = s;
    try { s = e.apply(s, m, () => Math.random()); moveSfx(kind, prev, m); tach.onTMove(kind, prev, s, m, true); scr!.view.set(s, [], { prev, move: m }); scr!.setActions([], () => {}); } catch { /* ignora */ }
    try { await submitTMove(id, m); } catch (err: any) { toast(err.message || 'Falha ao enviar lance'); if (g) rebuild(g); }
    finally { sending = false; }
  }
  function rebuild(doc: GameDoc) { const r = replay(doc); s = r.s; seen = doc.moves.length; paint(doc, null, null); }
  function paint(doc: GameDoc, prev: any, move: TMove | null) {
    const e = ENGINES[kind];
    const cur = e.current(s);
    const mine = doc.status === 'active' && seat !== null && cur === seat;
    const moves = mine ? e.legalMoves(s) : [];
    scr!.view.set(s, moves, { prev, move });
    scr!.setActions(moves, m => send(m));
    const ns = names(doc);
    scr!.setSeats(ns.map((n, i) => ({ name: n, sub: `Rating ${(i ? doc.players.b : doc.players.w)?.rating ?? '—'}`, color: SEAT_COLORS[kind](i, s), active: doc.status === 'active' && i === cur })));
    scr!.setHistory(replay(doc).list.map(x => e.describe(x.prev, x.m)));
    clearTimeout(autoTimer);
    if (mine && moves.length === 1 && moves[0].action === 'pass') autoTimer = window.setTimeout(() => send(moves[0]), 1300);
    if (doc.status === 'active') scr!.setBanner(seat === null ? `Assistindo · vez de ${ns[cur]}` : mine ? 'Sua vez!' + hintFor(kind, s, moves) : 'Vez do oponente…', mine ? 'ok' : '');
  }
  function update(doc: GameDoc) {
    const first = !g;
    const needBuild = !scr || (g?.status === 'waiting' && doc.status === 'active');
    const justFinished = !!g && g.status !== 'finished' && doc.status === 'finished';
    g = doc;
    if (needBuild) { build(doc); rebuild(doc); }
    const sc = scr!;
    // novos lances
    if (doc.moves.length > seen) {
      const r = replay(doc);
      const lastPair = r.list[r.list.length - 1];
      const one = doc.moves.length - seen === 1;
      const wasMine = lastPair && ENGINES[kind].current(lastPair.prev) === seat;
      s = r.s; seen = doc.moves.length;
      if (one && !first && !wasMine) moveSfx(kind, lastPair.prev, lastPair.m);
      paint(doc, one && !wasMine ? lastPair.prev : null, one && !wasMine ? lastPair.m : null);
    } else paint(doc, null, null);
    sc.actions.replaceChildren(); sc.extra.replaceChildren();
    if (doc.roomName) sc.extra.append(h('div', { class: 'small muted' }, `Sala: ${doc.roomName}`));
    if (doc.status === 'waiting') {
      const link = `${location.origin}${location.pathname}#/online/mesa/${id}`;
      sc.setBanner(doc.roomName ? `Aguardando oponente na sala "${doc.roomName}"…` : 'Aguardando um oponente na lista de espera…', 'warn');
      sc.actions.append(h('button', { class: 'btn sm', onclick: () => { navigator.clipboard?.writeText(link); toast('Link copiado!'); } }, 'Copiar convite'),
        ...(doc.hostUid === uid ? [h('button', { class: 'btn ghost sm', onclick: async () => { await net.cancelGame(id); go(`/online/${kind}`); } }, 'Cancelar')] : []));
      if (doc.hostUid !== uid && !doc.playerUids.includes(uid)) sc.actions.append(h('button', { class: 'btn ok sm', onclick: async () => { try { await ensureNick(); await net.joinGame(id); } catch (err: any) { toast(err.message); } } }, 'Entrar na partida'));
    } else if (doc.status === 'active') {
      if (seat !== null) sc.actions.append(h('button', { class: 'btn danger sm', onclick: () => { if (confirm('Desistir da partida?')) net.resign(id); } }, 'Desistir'));
    } else if (doc.result) {
      const d = (doc as any).delta?.[uid];
      const winner = doc.result.winner === null ? null : doc.result.winner === 'w' ? 0 : 1;
      const ns = names(doc);
      const r = ENGINES[kind].result(s) ?? { winner, reason: doc.result.reason };
      const line = doc.result.reason === 'desistência' ? `${winner === null ? 'Empate' : ns[winner] + ' venceu'} por desistência.` : resultLine(kind, { ...r, winner }, ns);
      sc.setBanner(line + (typeof d === 'number' ? ` Rating ${d >= 0 ? '+' : ''}${d}.` : ''), 'ok');
      sc.actions.append(h('button', { class: 'btn ok sm', onclick: () => go(`/online/${kind}`) }, 'Jogar de novo'), h('button', { class: 'btn ghost sm', onclick: () => go('/ranking/' + kind) }, 'Ranking'));
      if (seat !== null && !doc.rated?.[uid]) net.applyRating(doc).catch(err => console.warn(err));
      if (justFinished) {
        tach.onTEnd(kind, s, { ...r, winner }, { mode: 'online', me: seat });
        const again = [{ label: 'Jogar de novo', cls: 'ok', fn: () => go(`/online/${kind}`) }];
        if (winner === null) celebrate('Empate!', line, 'draw', again);
        else if (seat === null) celebrate(`${ns[winner]} venceu!`, line, 'win', again);
        else if (winner === seat) celebrate('Você venceu!', line, 'win', again);
        else celebrate('Você perdeu', line, 'lose', again);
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
  return { el: holder, destroy: () => { unsub(); clearTimeout(autoTimer); stopMusic(); scr?.destroy(); } };
}
