import { h, toast } from '../ui/dom';
import type { Color, GameKind, MoveInfo } from '../games/types';
import { other } from '../games/types';
import { GAME_NAMES, makeEngine } from '../game/factory';
import { GameScreen, askPromotion, resultText } from '../game/screen';
import { afterMove, tcLabel } from '../game/timecontrol';
import { tcFromQuery } from './setup';
import { go, type Page } from './types';
import { track } from '../lib/firebase';
import { moveSound, startMusic, stopMusic } from '../ui/sound';
import { celebrate } from '../ui/celebrate';
import { showExport } from '../game/export';
import * as ach from '../game/achievements';

const LEVELS = ['Iniciante', 'Fácil', 'Médio', 'Difícil'];
export function localMatchPage(kind: GameKind, q: URLSearchParams): Page {
  const mode = q.get('mode') === 'local' ? 'local' : 'ai';
  const level = Number(q.get('level') || 1);
  const me: Color = q.get('color') === 'b' ? 'b' : 'w';
  const tc = tcFromQuery(q);
  const timed = tc.base > 0;
  const e = makeEngine(kind);
  const scr = new GameScreen(kind, mode === 'ai' ? me : 'w', `${GAME_NAMES[kind]} · ${mode === 'ai' ? 'contra o computador' : '2 jogadores'}`);
  const human: Color[] = mode === 'local' ? ['w', 'b'] : [me];
  if (mode === 'ai') scr.setSides(me === 'w' ? { name: 'Você' } : { name: `Computador`, sub: LEVELS[level] }, me === 'b' ? { name: 'Você' } : { name: 'Computador', sub: LEVELS[level] });
  else scr.setSides({ name: 'Brancas' }, { name: 'Pretas' });
  const clocks: Record<Color, number> = { w: tc.base * 60000, b: tc.base * 60000 };
  let turnStart = Date.now();
  let last: MoveInfo | null = null;
  let over = false;
  let thinking = false;

  const remaining = (c: Color) => (c === e.turn() && !over && e.history().length >= 2 ? clocks[c] - (Date.now() - turnStart) : clocks[c]);
  const tick = setInterval(() => {
    if (!timed) return;
    scr.setClocks({ w: remaining('w'), b: remaining('b') }, over ? null : e.turn(), true);
    if (!over && remaining(e.turn()) <= 0) { clocks[e.turn()] = 0; finish(other(e.turn()), 'tempo esgotado'); }
  }, 100);
  scr.setClocks(clocks, null, timed);

  function finish(winner: Color | null, reason: string) {
    over = true;
    result = { winner, reason };
    ach.onGameEnd(e, { mode, level, me: mode === 'ai' ? me : null, winner, reason, capBonus: kind === 'chess' && tc.cap > 0 && tc.base > 0 });
    scr.setBanner(resultText(kind, winner, reason), 'ok');
    const names = { w: 'Brancas', b: 'Pretas' };
    if (mode === 'ai') {
      if (!winner) celebrate('Empate!', `Por ${reason}.`, 'draw', again);
      else if (winner === me) celebrate('Você venceu!', `Vitória por ${reason}.`, 'win', again);
      else celebrate('O computador venceu', `Derrota por ${reason}. Tente de novo!`, 'lose', again);
    } else celebrate(winner ? `${names[winner]} vencem!` : 'Empate!', winner ? `Vitória por ${reason}.` : `Por ${reason}.`, winner ? 'win' : 'draw', again);
    track('game_end', { game: kind, mode, reason, winner: winner ?? 'draw' });
    refresh(false);
  }
  function refresh(anim: boolean) {
    scr.render(e, { last, interactive: over || thinking ? [] : human, anim });
    if (!over) scr.setBanner(`Vez das ${e.turn() === 'w' ? 'Brancas' : 'Pretas'}${e.checkSquare() ? ' · Xeque!' : ''}`, e.checkSquare() ? 'warn' : '');
  }
  function played(info: MoveInfo, mover: Color, anim: boolean) {
    if (timed && e.history().length > 2) clocks[mover] = afterMove(clocks[mover], Date.now() - turnStart, kind === 'chess' ? tc : { ...tc, cap: 0 }, info.captures.length);
    if (timed && info.captures.length && tc.cap && kind === 'chess') toast(`+${tc.cap}s pela captura!`, 1200);
    turnStart = Date.now();
    last = info;
    moveSound(info, !!e.checkSquare(), anim ? 190 : 0);
    ach.onMove(e, info, mode === 'local' || mover === me);
    const st = e.status();
    if (st.over) finish(st.winner, st.reason!);
    else refresh(anim);
    if (!over && mode === 'ai' && e.turn() !== me) aiMove();
  }
  function aiMove() {
    thinking = true; refresh(false);
    setTimeout(() => {
      if (destroyed) return;
      const m = e.bestMove(level);
      thinking = false;
      if (!m) return;
      const mover = e.turn();
      const info = e.move(m.from, m.to, m.promo);
      if (info) played(info, mover, true);
    }, 350);
  }
  scr.board.onMove = async (from, to) => {
    if (over) return;
    const mover = e.turn();
    let promo: string | undefined;
    if (e.isPromotion(from, to)) promo = await askPromotion(mover);
    const info = e.move(from, to, promo);
    if (info) played(info, mover, false); else refresh(false);
  };
  scr.actions.append(
    h('button', { class: 'btn danger sm', onclick: () => { if (!over && confirmBox('Desistir da partida?')) finish(mode === 'ai' ? other(me) : other(e.turn()), 'desistência'); } }, 'Desistir'),
    h('button', { class: 'btn ghost sm', onclick: () => location.reload() }, 'Nova partida'),
    h('button', { class: 'btn ghost sm', onclick: () => showExport(e, exportMeta()) }, 'Exportar lances'),
    h('button', { class: 'btn ghost sm', onclick: () => go(`/jogar/${kind}`) }, 'Configurar'));
  scr.extra.append(h('div', { class: 'small muted' }, `Tempo: ${tcLabel(tc)}`));
  let destroyed = false;
  let result: { winner: Color | null; reason: string } | null = null;
  const again = [{ label: 'Jogar de novo', cls: 'ok', fn: () => location.reload() }, { label: 'Exportar lances', fn: () => showExport(e, exportMeta()) }];
  const exportMeta = () => ({
    white: mode === 'ai' ? (me === 'w' ? 'Você' : `Computador (${LEVELS[level]})`) : 'Brancas',
    black: mode === 'ai' ? (me === 'b' ? 'Você' : `Computador (${LEVELS[level]})`) : 'Pretas',
    result, event: `Partida ${mode === 'ai' ? 'contra o computador' : 'local'}`, timeControl: tcLabel(tc),
  });
  refresh(false);
  track('game_start', { game: kind, mode });
  if (mode === 'ai' && me === 'b') aiMove();
  startMusic(kind);
  return { el: scr.root, destroy: () => { destroyed = true; clearInterval(tick); stopMusic(); scr.destroy(); } };
}
export const confirmBox = (msg: string) => window.confirm(msg);
