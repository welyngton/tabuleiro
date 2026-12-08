import { h, toast } from '../ui/dom';
import { GAME_NAMES } from '../game/factory';
import { TableView } from '../tgames/TableView';
import { rendererFor } from '../tgames/renderers';
import { Go } from '../tgames/go';
import { inCheck } from '../tgames/xiangqi';
import { ENGINES, LEVELS, moveSfx } from '../tgames/meta';
import { LUDO_HEX } from '../tgames/art';
import { AFRICAN, type AfKind, type TKind, type TMove, type TResult } from '../tgames/types';
import { go, type Page } from './types';
import { startMusic, stopMusic, sfx } from '../ui/sound';
import { celebrate } from '../ui/celebrate';
import { track, online } from '../lib/firebase';
import * as tach from '../game/tachievements';
import { submitPegRecord } from '../game/tonline';

export interface Seat { name: string; sub?: string; color: string; active?: boolean }
export const SEAT_COLORS: Record<TKind, (seat: number, s: any) => string> = {
  ludo: (i, s) => LUDO_HEX[s.seats[i]].top,
  backgammon: i => (i ? '#3c4f5c' : '#f7fbfd'), morris: i => (i ? '#3c4f5c' : '#f7fbfd'),
  domino: i => (i ? '#ff9f1c' : '#3db8f5'), peg: () => '#ff9f1c',
  tictactoe: i => (i ? '#ff9600' : '#1cb0f6'), xiangqi: i => (i ? '#23313a' : '#c62f22'), battleship: i => (i ? '#ff9f1c' : '#3db8f5'), go: i => (i ? '#f7fbfd' : '#2b3238'),
  ...Object.fromEntries(AFRICAN.map(k => [k, (i: number): string => (i ? '#3b2b24' : '#d9452c')])) as unknown as Record<AfKind, (seat: number, s: any) => string>,
};

/** layout de partida para os jogos de turno */
export class TableScreen<S> {
  root: HTMLElement; view: TableView<S>; banner: HTMLElement; actionBox: HTMLElement; seatsEl: HTMLElement; histEl: HTMLElement; actions: HTMLElement; extra: HTMLElement;
  constructor(kind: TKind, title: string, state?: any) {
    const r = rendererFor(kind, state);
    const boardEl = h('div', { class: 'board', style: { aspectRatio: `${r.W} / ${r.H}` } });
    this.banner = h('div', { class: 'banner' }, 'Boa partida!');
    this.actionBox = h('div', { class: 'col', style: { gap: '8px' } });
    this.seatsEl = h('div', { class: 'col', style: { gap: '6px' } });
    this.histEl = h('ol', { class: 'thist' });
    this.actions = h('div', { class: 'row' });
    this.extra = h('div', { class: 'col' });
    const wide = r.W / r.H;
    this.root = h('div', { class: 'page' },
      h('div', { class: 'row', style: { marginBottom: '10px' } }, h('h2', { style: { margin: 0 } }, title)),
      h('div', { class: 'game' },
        h('div', { class: 'boardwrap', style: { maxWidth: `min(calc((100vh - 170px) * ${wide.toFixed(3)}), ${wide > 1.1 ? 900 : 760}px)` } }, boardEl),
        h('div', { class: 'side' }, this.banner, this.actionBox, h('div', { class: 'card' }, this.seatsEl), h('div', { class: 'card' }, h('h3', null, 'Lances'), this.histEl), this.actions, this.extra)));
    this.view = new TableView<S>(boardEl, r);
  }
  setSeats(list: Seat[]) {
    this.seatsEl.replaceChildren(...list.map(p => h('div', { class: 'seat' + (p.active ? ' on' : '') }, h('span', { class: 'dot', style: { background: p.color } }), h('div', null, h('div', { class: 'pname' }, p.name), p.sub ? h('div', { class: 'small muted' }, p.sub) : null))));
  }
  setHistory(list: string[]) {
    this.histEl.replaceChildren(...list.slice(-60).map((t, i, a) => h('li', { class: i === a.length - 1 ? 'last' : '' }, t)));
    this.histEl.scrollTop = this.histEl.scrollHeight;
  }
  setBanner(text: string, kind: '' | 'ok' | 'warn' = '') { this.banner.textContent = text; this.banner.className = 'banner ' + kind; }
  /** botões grandes para rolar dados, comprar e passar */
  setActions(moves: TMove[], pick: (m: TMove) => void) {
    this.actionBox.replaceChildren(...moves.filter(m => m.action).map(m => h('button', { class: 'btn big ' + (m.action === 'pass' ? 'ghost' : 'ok'), onclick: () => pick(m) }, m.label ?? m.action!)));
  }
  destroy() { this.view.destroy(); }
}

export function resultLine(kind: TKind, r: TResult, names: string[]) {
  if (kind === 'peg') return r.points === 1 ? `Resta um${r.reason.includes('centro') ? ' no centro' : ''}!` : `Fim: ${r.reason}.`;
  if (r.winner === null) return `Empate (${r.reason}).`;
  return `${names[r.winner]} venceu: ${r.reason}${r.points && kind !== 'ludo' ? ` (${r.points} ponto${r.points > 1 ? 's' : ''})` : ''}.`;
}

export function tMatchPage(kind: TKind, q: URLSearchParams): Page {
  const g = ENGINES[kind];
  const mode: 'ai' | 'local' = kind === 'peg' ? 'local' : q.get('mode') === 'local' ? 'local' : 'ai';
  const level = Math.max(0, Math.min(3, Number(q.get('level') ?? 1)));
  const players = kind === 'ludo' ? Math.max(2, Math.min(4, Number(q.get('players') || 4))) : g.minPlayers;
  const rng = Math.random;
  const size = [9, 13, 19].includes(Number(q.get('size'))) ? Number(q.get('size')) : 9;
  let s = kind === 'go' ? Go.withSize(size) : g.init(players, rng);
  const nSeats = kind === 'ludo' ? players : kind === 'peg' ? 1 : 2;
  const human = mode === 'local' ? Array.from({ length: nSeats }, (_, i) => i) : [0];
  const base = g.seatNames(s);
  const names = base.map((n, i) => (kind === 'peg' ? 'Você' : mode === 'ai' ? (i === 0 ? `Você (${n})` : `Computador (${n})`) : n));
  const scr = new TableScreen<any>(kind, `${GAME_NAMES[kind]}${kind === 'go' ? ` ${size}x${size}` : ''} · ${kind === 'peg' ? 'desafio solo' : mode === 'ai' ? 'contra o computador' : `${nSeats} jogadores`}`, s);
  scr.view.setCtx({ me: mode === 'ai' ? 0 : null, flip: false });
  const hist: string[] = [];
  const undo: any[] = [];
  let over = false, destroyed = false, timer = 0;
  const start = Date.now();

  function paint(prev: any = null, move: TMove | null = null) {
    const cur = g.current(s);
    const mine = !over && human.includes(cur);
    const moves = mine ? g.legalMoves(s) : [];
    scr.view.set(s, moves, { prev, move });
    scr.setActions(moves, m => play(m));
    scr.setSeats(names.map((n, i) => ({ name: n, sub: mode === 'ai' && i > 0 ? LEVELS[level] : undefined, color: SEAT_COLORS[kind](i, s), active: !over && i === cur })));
    scr.setHistory(hist);
    if (!over) {
      if (kind === 'peg') scr.setBanner(`Pinos restantes: ${s.pegs.filter(Boolean).length}. Clique num pino e depois no destino.`, '');
      else scr.setBanner(mine ? (mode === 'ai' ? 'Sua vez!' : `Vez de ${names[cur]}.`) + hintFor(kind, s, moves) : `${names[cur]} está pensando…`, mine ? 'ok' : '');
    }
  }
  function play(m: TMove) {
    if (over || destroyed) return;
    const prev = s;
    if (kind === 'peg') undo.push(prev);
    s = g.apply(s, m, rng);
    hist.push(g.describe(prev, m, s));
    moveSfx(kind, prev, m);
    tach.onTMove(kind, prev, s, m, mode === 'local' || human.includes(g.current(prev)));
    const r = g.result(s);
    if (r) { over = true; paint(prev, m); finish(r); return; }
    paint(prev, m);
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    const cur = g.current(s);
    const moves = g.legalMoves(s);
    if (!human.includes(cur)) {
      timer = window.setTimeout(() => { if (destroyed || over) return; const m = g.aiMove(s, level, rng); if (m) play(m); }, moves[0]?.action === 'roll' ? 550 : 650);
      return;
    }
    // sem escolha: passa sozinho
    if (moves.length === 1 && moves[0].action === 'pass') {
      toast(kind === 'ludo' ? `Sem lances com ${s.dice}. Passando a vez…` : 'Sem lances possíveis. Passando a vez…', 1400);
      timer = window.setTimeout(() => play(moves[0]), 1300);
    }
  }
  function finish(r: TResult) {
    clearTimeout(timer);
    const line = resultLine(kind, r, names);
    scr.setBanner(line, 'ok');
    scr.setActions([], () => {});
    tach.onTEnd(kind, s, r, { mode, level, me: mode === 'ai' ? 0 : null, ms: Date.now() - start });
    track('game_end', { game: kind, mode, reason: r.reason, winner: r.winner ?? 'draw' });
    const again = [{ label: 'Jogar de novo', cls: 'ok', fn: () => location.reload() }, { label: 'Configurar', fn: () => go(`/jogar/${kind}`) }];
    if (kind === 'peg') {
      const left = s.pegs.filter(Boolean).length;
      if (online) submitPegRecord(left, r.reason.includes('centro'), s.moves, Date.now() - start).then(best => { if (best) toast('Novo recorde pessoal registrado no ranking!'); }).catch(() => {});
      if (left === 1) celebrate('Resta um!', r.reason.includes('centro') ? 'Perfeito: o último pino ficou no centro!' : 'Você deixou só um pino no tabuleiro.', 'win', again);
      else celebrate(`Restaram ${left} pinos`, left <= 3 ? 'Foi por pouco! Tente de novo.' : 'Pense alguns saltos à frente e tente de novo.', 'draw', again);
      return;
    }
    if (r.winner === null) celebrate('Empate!', `Por ${r.reason}.`, 'draw', again);
    else if (mode === 'ai') r.winner === 0 ? celebrate('Você venceu!', `${line}`, 'win', again) : celebrate('O computador venceu', `${line} Tente de novo!`, 'lose', again);
    else celebrate(`${names[r.winner]} venceu!`, line, 'win', again);
  }
  scr.view.onPick = m => play(m);
  scr.actions.append(
    ...(kind === 'peg' ? [h('button', { class: 'btn ghost sm', onclick: () => { if (!undo.length || over) return; s = undo.pop(); hist.pop(); sfx.move(); paint(); } }, 'Desfazer')] : []),
    h('button', { class: 'btn ghost sm', onclick: () => location.reload() }, kind === 'peg' ? 'Recomeçar' : 'Nova partida'),
    ...(kind !== 'peg' ? [h('button', { class: 'btn danger sm', onclick: () => { if (!over && confirm('Desistir da partida?')) { over = true; finish({ winner: mode === 'ai' ? 1 : (g.current(s) + 1) % nSeats, reason: 'desistência' }); paint(); } } }, 'Desistir')] : []),
    h('button', { class: 'btn ghost sm', onclick: () => go(`/regras/${kind}`) }, 'Regras'));
  paint();
  schedule();
  track('game_start', { game: kind, mode });
  startMusic(kind);
  return { el: scr.root, destroy: () => { destroyed = true; clearTimeout(timer); stopMusic(); scr.destroy(); } };
}

/** dica curta do que fazer agora */
export function hintFor(kind: TKind, s: any, moves: TMove[]) {
  if (!moves.length) return '';
  if (kind === 'battleship') return !s.ready[s.turn] ? ' Sorteie a posição da frota e confirme.' : ' Escolha uma casa do mar inimigo para atirar.';
  if (moves[0].action === 'roll') return ' Role o dado.';
  if (moves[0].action === 'draw') return ' Nenhuma pedra serve: compre do monte.';
  if (kind === 'ludo') return ` Você tirou ${s.dice}: escolha um peão.`;
  if (kind === 'backgammon') return ` Dados: ${s.dice.join(', ')}. Escolha uma pedra.`;
  if (kind === 'domino') return ' Escolha uma pedra da sua mão.';
  if (kind === 'morris' || kind === 'morabaraba') return s.removing ? ' Moinho! Remova uma peça adversária.' : s.toPlace[s.turn] > 0 ? ` Coloque uma peça (${s.toPlace[s.turn]} na mão).` : ' Mova uma peça.';
  if (kind === 'tictactoe') return ' Escolha uma casa vazia.';
  if (kind === 'go') return ` Coloque uma pedra ou passe. Capturas: pretas ${s.caps[0]}, brancas ${s.caps[1]}.`;
  if (kind === 'xiangqi') return inCheck(s.board, s.turn) ? ' Seu general está em xeque!' : ' Clique numa peça e depois no destino.';
  if (kind === 'bobail') return s.phase === 'bobail' ? ' Primeiro mova o Bobail (peça dourada) uma casa.' : ' Agora deslize uma peça sua até onde ela parar.';
  if (s.removing) return ' Remova uma peça adversária.';
  if (s.chain !== undefined && s.chain !== null) return ' Continue capturando com a mesma peça!';
  if (moves.some(m => m.tone === 'capture') && ['kharbaga', 'gulugufe', 'queah'].includes(kind)) return ' Captura obrigatória!';
  const hand = s.hand ?? s.reserve;
  if (hand && hand[s.turn] > 0 && moves.some(m => typeof m.place === 'number')) return kind === 'yote' || kind === 'queah' ? ' Mova, capture ou clique na sua bandeja para colocar uma peça.' : ` Coloque uma peça (${hand[s.turn]} na mão).`;
  return ' Mova uma peça.';
}
