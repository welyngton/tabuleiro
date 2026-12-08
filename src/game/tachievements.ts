import { unlock } from './achievements';
import { AFRICAN, isAfrican, type AfKind, type TKind, type TMove, type TResult } from '../tgames/types';
import { inCheck } from '../tgames/xiangqi';

const PFX: Record<TKind, string> = { ludo: 'l_', backgammon: 'g_', domino: 'o_', morris: 't_', peg: 'r_', tictactoe: 'v_', xiangqi: 'x_', battleship: 'n_', go: 'go_',
  ...Object.fromEntries(AFRICAN.map(k => [k, k + '_'])) as Record<AfKind, string> };
let chain = 0;
let caps = 0;
export function onTMove(kind: TKind, prev: any, next: any, m: TMove, mine: boolean) {
  if (!mine || m.action) return;
  if (kind === 'ludo' && m.tone === 'capture') { unlock('l_capture'); if (++caps >= 3) unlock('l_capture3'); }
  if (kind === 'backgammon' && m.tone === 'capture') unlock('g_hit');
  if (kind === 'domino' && (m.tile as number[])?.[0] === 6 && (m.tile as number[])[1] === 6) unlock('o_double');
  if (kind === 'morris' && next.removing && !prev.removing) unlock('t_mill');
  if (kind === 'morabaraba' && next.removing && !prev.removing) unlock('morabaraba_mill');
  if (kind === 'dara' && next.removing && !prev.removing) unlock('dara_line');
  if (kind === 'xiangqi') { if (inCheck(next.board, next.turn)) unlock('x_check'); const [a, b] = m.move as number[]; if (prev.board[b] && prev.board[a]?.[1] === 'C') unlock('x_cannon'); }
  if (kind === 'go' && next.caps[prev.turn] > prev.caps[prev.turn]) unlock('go_capture');
  if (kind === 'battleship' && next.last?.sunk) unlock('n_sink');
  if ((kind === 'kharbaga' || kind === 'gulugufe') && typeof m.cap === 'number') { chain = prev.chain === null ? 1 : chain + 1; if (kind === 'kharbaga' && chain >= 3) unlock('kharbaga_chain'); if (kind === 'gulugufe' && chain >= 2) unlock('gulugufe_chain'); }
}
export function onTEnd(kind: TKind, s: any, r: TResult, o: { mode: 'ai' | 'local' | 'online'; level?: number; me: number | null; ms?: number }) {
  const p = PFX[kind];
  caps = 0;
  unlock(p + 'first');
  if (isAfrican(kind)) {
    const seen = new Set<string>(JSON.parse(localStorage.getItem('tab.afplayed') || '[]')); seen.add(kind);
    localStorage.setItem('tab.afplayed', JSON.stringify([...seen])); if (seen.size >= AFRICAN.length) unlock('af_explorer');
  }
  if (kind === 'go' && s.n === 19) unlock('go_big');
  if (kind === 'tictactoe' && o.mode === 'ai' && (o.level ?? 0) >= 3 && r.winner !== 1) unlock('v_draw_hard');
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
  if (kind === 'bobail' && r.reason.includes('bloqueado')) unlock('bobail_lock');
  if (kind === 'battleship' && s.ships[o.me].every((sh: number[]) => sh.some(c => !s.shots[1 - o.me!].includes(c)))) unlock('n_flawless');
}
export function onTLessons(kind: TKind, allDone: boolean) { if (allDone) unlock(PFX[kind] + 'lessons'); }
