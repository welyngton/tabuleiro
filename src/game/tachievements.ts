import { unlock } from './achievements';
import type { TKind, TMove, TResult } from '../tgames/types';

const PFX: Record<TKind, string> = { ludo: 'l_', backgammon: 'g_', domino: 'o_', morris: 't_', peg: 'r_' };
let caps = 0;
export function onTMove(kind: TKind, prev: any, next: any, m: TMove, mine: boolean) {
  if (!mine || m.action) return;
  if (kind === 'ludo' && m.tone === 'capture') { unlock('l_capture'); if (++caps >= 3) unlock('l_capture3'); }
  if (kind === 'backgammon' && m.tone === 'capture') unlock('g_hit');
  if (kind === 'domino' && (m.tile as number[])?.[0] === 6 && (m.tile as number[])[1] === 6) unlock('o_double');
  if (kind === 'morris' && next.removing && !prev.removing) unlock('t_mill');
}
export function onTEnd(kind: TKind, s: any, r: TResult, o: { mode: 'ai' | 'local' | 'online'; level?: number; me: number | null; ms?: number }) {
  const p = PFX[kind];
  caps = 0;
  unlock(p + 'first');
  if (kind === 'peg') {
    const left = s.pegs.filter(Boolean).length;
    if (left <= 5) unlock('r_five');
    if (left <= 2) unlock('r_two');
    if (left === 1) { unlock('r_one'); if (r.reason.includes('centro')) unlock('r_center'); if ((o.ms ?? 1e9) < 5 * 60000) unlock('r_fast'); }
    return;
  }
  if (o.me === null || r.winner !== o.me) return;
  if (o.mode === 'online') { unlock(p + 'online_win'); return; }
  if (o.mode !== 'ai') return;
  unlock(p + 'win_ai');
  if ((o.level ?? 0) >= 3 && (kind !== 'ludo' || s.seats.length === 4)) unlock(p + 'win_hard');
  if (kind === 'backgammon' && (r.points ?? 1) >= 2) unlock('g_gammon');
  if (kind === 'domino' && (r.points ?? 0) >= 20) unlock('o_points');
  if (kind === 'morris' && s.board.filter((x: number | null) => x === o.me).length >= 7) unlock('t_flawless');
}
export function onTLessons(kind: TKind, allDone: boolean) { if (allDone) unlock(PFX[kind] + 'lessons'); }
