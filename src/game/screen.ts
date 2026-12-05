import { h, fmtClock, modal } from '../ui/dom';
import { BoardView, THEMES } from '../scene/BoardView';
import type { Color, GameEngine, GameKind, MoveInfo } from '../games/types';
import { pieceSVG, svgDataUri } from '../art/pieces';

export interface SideInfo { name: string; sub?: string }
/** Layout de partida: tabuleiro Phaser + barras de jogadores + lances + ações */
export class GameScreen {
  root: HTMLElement;
  board: BoardView;
  orientation: Color;
  kind: GameKind;
  bars: Record<'top' | 'bottom', { name: HTMLElement; sub: HTMLElement; clock: HTMLElement; avatar: HTMLElement }>;
  movesEl: HTMLElement;
  banner: HTMLElement;
  actions: HTMLElement;
  extra: HTMLElement;
  sides: Record<Color, SideInfo> = { w: { name: 'Brancas' }, b: { name: 'Pretas' } };
  constructor(kind: GameKind, orientation: Color, title: string) {
    this.kind = kind; this.orientation = orientation;
    const mkBar = () => {
      const avatar = h('div', { class: 'avatar' }), name = h('div', { class: 'pname' }), sub = h('div', { class: 'muted small' }), clock = h('div', { class: 'clock' }, '');
      return { el: h('div', { class: 'player' }, avatar, h('div', null, name, sub), clock), name, sub, clock, avatar };
    };
    const top = mkBar(), bottom = mkBar();
    this.bars = { top, bottom };
    const boardEl = h('div', { class: 'board' });
    this.movesEl = h('div', { class: 'moves' });
    this.banner = h('div', { class: 'banner' }, 'Boa partida!');
    this.actions = h('div', { class: 'row' });
    this.extra = h('div', { class: 'col' });
    const themeSel = h('select', { onchange: (e: Event) => this.board.setTheme((e.target as HTMLSelectElement).value) },
      ...Object.entries(THEMES).map(([k, t]) => h('option', { value: k, selected: localStorage.getItem('tab.theme') === k }, t.name)));
    this.root = h('div', { class: 'page' },
      h('div', { class: 'row', style: { marginBottom: '10px' } }, h('h2', { style: { margin: 0 } }, title), h('div', { class: 'spacer' }),
        h('button', { class: 'btn ghost sm', onclick: () => this.flip(), title: 'Virar tabuleiro' }, '⇅ Virar'), themeSel),
      h('div', { class: 'game' },
        h('div', { class: 'boardwrap' }, top.el, boardEl, bottom.el),
        h('div', { class: 'side' }, this.banner, h('div', { class: 'card' }, h('h3', null, 'Lances'), this.movesEl), this.actions, this.extra)));
    this.board = new BoardView(boardEl);
  }
  setSides(w: SideInfo, b: SideInfo) { this.sides = { w, b }; this.paintBars(); }
  private paintBars() {
    const topColor: Color = this.orientation === 'w' ? 'b' : 'w';
    for (const [pos, c] of [['top', topColor], ['bottom', topColor === 'w' ? 'b' : 'w']] as const) {
      const bar = this.bars[pos];
      bar.name.textContent = this.sides[c].name;
      bar.sub.textContent = this.sides[c].sub ?? '';
      bar.avatar.innerHTML = `<img src="${svgDataUri(pieceSVG(this.kind === 'chess' ? 'k' : 'm', c, 64))}" alt="">`;
      bar.clock.dataset.color = c;
    }
  }
  flip() { this.orientation = this.orientation === 'w' ? 'b' : 'w'; this.paintBars(); if (this.board.state) this.board.setState({ ...this.board.state, orientation: this.orientation, anim: null }); }
  clockOf(c: Color) { return this.bars.top.clock.dataset.color === c ? this.bars.top.clock : this.bars.bottom.clock; }
  setClocks(v: Record<Color, number>, running: Color | null, timed: boolean) {
    for (const c of ['w', 'b'] as const) {
      const el = this.clockOf(c);
      el.style.display = timed ? '' : 'none';
      el.textContent = fmtClock(v[c]);
      el.classList.toggle('run', running === c && v[c] >= 20000);
      el.classList.toggle('low', timed && v[c] < 20000 && running === c);
    }
  }
  render(e: GameEngine, opts: { last?: MoveInfo | null; interactive: Color[]; anim?: boolean; stars?: string[]; hints?: string[] }) {
    const turn = e.turn();
    const over = e.status().over;
    const canMove = !over && opts.interactive.includes(turn);
    this.board.setState({
      kind: this.kind, board: e.board(), orientation: this.orientation,
      lastMove: opts.last ? [opts.last.from, opts.last.to] : null,
      check: e.checkSquare(), movable: canMove ? e.movablePieces() : [],
      targetsFor: s => (canMove ? e.targets(s) : []),
      stars: opts.stars, hints: opts.hints,
      anim: opts.anim && opts.last ? { from: opts.last.from, to: opts.last.to, captures: opts.last.captures, path: opts.last.path } : null,
    });
    this.renderMoves(e.history());
  }
  renderMoves(hist: string[]) {
    this.movesEl.innerHTML = '';
    for (let i = 0; i < hist.length; i += 2) {
      this.movesEl.append(h('span', { class: 'n' }, `${i / 2 + 1}.`), h('span', { class: i === hist.length - 1 ? 'last' : '' }, hist[i]), h('span', { class: i + 1 === hist.length - 1 ? 'last' : '' }, hist[i + 1] ?? ''));
    }
    this.movesEl.scrollTop = this.movesEl.scrollHeight;
  }
  setBanner(text: string, kind: '' | 'ok' | 'warn' = '') { this.banner.textContent = text; this.banner.className = 'banner ' + kind; }
  destroy() { this.board.destroy(); }
}

export function askPromotion(color: Color): Promise<string> {
  return new Promise(res => {
    let close = () => {};
    const btn = (t: string) => h('button', { onclick: () => { close(); res(t); }, title: t }, h('img', { src: svgDataUri(pieceSVG(t, color, 96)) }));
    close = modal(h('div', null, h('h3', null, 'Promover peão para:'), h('div', { class: 'promo' }, ...['q', 'r', 'b', 'n'].map(btn))), { dismiss: false });
  });
}
export function resultText(kind: GameKind, winner: Color | null, reason: string) {
  if (!winner) return `Empate (${reason}).`;
  return `${winner === 'w' ? 'Brancas' : 'Pretas'} vencem por ${reason}!`;
}
