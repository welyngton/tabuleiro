import Phaser from 'phaser';
import type { Color, Piece } from '../games/types';
import { FILES } from '../games/types';
import { pieceKey, pieceSVG, svgDataUri } from '../art/pieces';

const N = 8, S = 128, W = N * S;
export interface BoardState {
  kind: 'chess' | 'checkers';
  board: (Piece | null)[][];
  orientation: Color;
  lastMove?: [string, string] | null;
  check?: string | null;
  movable: string[];
  targetsFor: (sq: string) => string[];
  stars?: string[];
  hints?: string[];
  anim?: { from: string; to: string; captures: string[]; path?: string[] } | null;
}
export const THEMES: Record<string, { light: number; dark: number; name: string }> = {
  madeira: { light: 0xeccb93, dark: 0xb07a43, name: 'Madeira' },
  ardosia: { light: 0xa9c2cf, dark: 0x6f8fa1, name: 'Ardósia' },
  floresta: { light: 0xbfd0ae, dark: 0x7e9a6e, name: 'Floresta' },
  areia: { light: 0xe8d6b5, dark: 0xb58b62, name: 'Areia' },
  noite: { light: 0x4a6170, dark: 0x2e404b, name: 'Noite' },
};
const STAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 100 100"><ellipse cx="50" cy="88" rx="26" ry="5" fill="#000" opacity=".25"/><path transform="translate(0 6)" d="M50 10 L61 36 L89 38 L67 56 L74 84 L50 69 L26 84 L33 56 L11 38 L39 36 Z" fill="#c98a00" stroke="#c98a00" stroke-width="6" stroke-linejoin="round"/><path d="M50 10 L61 36 L89 38 L67 56 L74 84 L50 69 L26 84 L33 56 L11 38 L39 36 Z" fill="#ffc93c" stroke="#ffc93c" stroke-width="6" stroke-linejoin="round"/><ellipse cx="42" cy="38" rx="5" ry="3" fill="#fff" opacity=".8"/></svg>`;

class BoardScene extends Phaser.Scene {
  view!: BoardView;
  bg!: Phaser.GameObjects.Graphics;
  hl!: Phaser.GameObjects.Graphics;
  dots!: Phaser.GameObjects.Graphics;
  labels: Phaser.GameObjects.Text[] = [];
  pieces = new Map<string, Phaser.GameObjects.Image>();
  stars = new Map<string, Phaser.GameObjects.Image>();
  constructor() { super('board'); }
  preload() {
    for (const c of ['w', 'b'] as const) for (const t of ['p', 'n', 'b', 'r', 'q', 'k', 'm', 'K'])
      this.load.svg(pieceKey(t, c), svgDataUri(pieceSVG(t, c, 160)), { width: 160, height: 160 });
    this.load.svg('star', svgDataUri(STAR_SVG), { width: 128, height: 128 });
  }
  create() {
    this.bg = this.add.graphics();
    this.hl = this.add.graphics();
    this.dots = this.add.graphics().setDepth(5);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.view.pointerDown(p.x, p.y));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.view.pointerMove(p.x, p.y, p.isDown));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.view.pointerUp(p.x, p.y));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.view.pointerUp(p.x, p.y));
    this.view.sceneReady(this);
  }
}

export class BoardView {
  game: Phaser.Game;
  scene: BoardScene | null = null;
  state: BoardState | null = null;
  theme = THEMES[localStorage.getItem('tab.theme') || 'madeira'] || THEMES.madeira;
  selected: string | null = null;
  dragging: { sq: string; img: Phaser.GameObjects.Image; moved: boolean } | null = null;
  onMove: (from: string, to: string) => void = () => {};
  private animating = false;
  constructor(parent: HTMLElement) {
    const scene = new BoardScene();
    scene.view = this;
    this.game = new Phaser.Game({
      type: Phaser.AUTO, parent, width: W, height: W, transparent: true,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene, banner: false, audio: { noAudio: true },
    });
  }
  destroy() { this.game.destroy(true); }
  setTheme(key: string) { this.theme = THEMES[key] || THEMES.madeira; localStorage.setItem('tab.theme', key); this.drawBoard(); this.drawHighlights(); }
  sceneReady(s: BoardScene) { this.scene = s; if (this.state) this.setState(this.state); }

  // coordenadas
  private xy(sqr: string): [number, number] {
    const f = FILES.indexOf(sqr[0]), r = Number(sqr[1]) - 1;
    const col = this.state?.orientation === 'b' ? 7 - f : f;
    const row = this.state?.orientation === 'b' ? r : 7 - r;
    return [col * S + S / 2, row * S + S / 2];
  }
  private sqAt(x: number, y: number): string | null {
    const col = Math.floor(x / S), row = Math.floor(y / S);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    const f = this.state?.orientation === 'b' ? 7 - col : col;
    const r = this.state?.orientation === 'b' ? row : 7 - row;
    return FILES[f] + (r + 1);
  }

  setState(st: BoardState) {
    const prevAnim = this.state === st ? null : st.anim;
    this.state = st;
    if (!this.scene) return;
    if (this.selected && !st.movable.includes(this.selected)) this.selected = null;
    this.drawBoard();
    if (prevAnim && this.pieces().get(prevAnim.from)) this.animate(prevAnim);
    else this.syncPieces();
    this.drawHighlights();
  }
  private pieces() { return this.scene!.pieces; }

  private drawBoard() {
    const s = this.scene; if (!s || !this.state) return;
    s.bg.clear();
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      s.bg.fillStyle((r + c) % 2 === 0 ? this.theme.light : this.theme.dark, 1);
      s.bg.fillRect(c * S, r * S, S, S);
    }
    s.labels.forEach(l => l.destroy()); s.labels = [];
    const flip = this.state.orientation === 'b';
    for (let i = 0; i < 8; i++) {
      const fileCh = FILES[flip ? 7 - i : i], rankCh = String(flip ? i + 1 : 8 - i);
      const colorFor = (light: boolean) => '#' + (light ? this.theme.dark : this.theme.light).toString(16).padStart(6, '0');
      s.labels.push(s.add.text(i * S + S - 12, W - 6, fileCh, { fontFamily: 'Nunito', fontStyle: '900', fontSize: '22px', color: colorFor((7 + i) % 2 === 0) }).setOrigin(1, 1).setDepth(1));
      s.labels.push(s.add.text(6, i * S + 4, rankCh, { fontFamily: 'Nunito', fontStyle: '900', fontSize: '22px', color: colorFor(i % 2 === 0) }).setDepth(1));
    }
  }
  private fillSq(g: Phaser.GameObjects.Graphics, sqr: string, color: number, alpha: number) {
    const [x, y] = this.xy(sqr); g.fillStyle(color, alpha); g.fillRect(x - S / 2, y - S / 2, S, S);
  }
  private drawHighlights() {
    const s = this.scene, st = this.state; if (!s || !st) return;
    s.hl.clear(); s.dots.clear();
    if (st.lastMove) for (const q of st.lastMove) this.fillSq(s.hl, q, 0xffd54a, 0.45);
    for (const q of st.hints ?? []) { const [x, y] = this.xy(q); s.hl.lineStyle(8, 0x43c46b, 0.9); s.hl.strokeRoundedRect(x - S / 2 + 6, y - S / 2 + 6, S - 12, S - 12, 14); }
    if (st.check) { const [x, y] = this.xy(st.check); s.hl.fillStyle(0xff4d4d, 0.35); s.hl.fillCircle(x, y, S * 0.55); s.hl.fillStyle(0xff4d4d, 0.35); s.hl.fillCircle(x, y, S * 0.38); }
    if (this.selected) {
      this.fillSq(s.hl, this.selected, 0x3aa7f0, 0.5);
      for (const t of st.targetsFor(this.selected)) {
        const [x, y] = this.xy(t);
        const occupied = this.pieces().has(t);
        if (occupied) { s.dots.lineStyle(10, 0x1a242c, 0.35); s.dots.strokeCircle(x, y, S * 0.44); }
        else { s.dots.fillStyle(0x1a242c, 0.3); s.dots.fillCircle(x, y, S * 0.16); }
      }
    }
  }
  private place(img: Phaser.GameObjects.Image, sqr: string) {
    const [x, y] = this.xy(sqr); img.setPosition(x, y - 4); img.setDepth(10 + y / 1000);
  }
  private syncPieces() {
    const s = this.scene!, st = this.state!;
    const want = new Map<string, string>();
    st.board.forEach((row, r) => row.forEach((p, c) => { if (p) want.set(FILES[c] + (8 - r), pieceKey(p.type === 'k' && st.kind === 'checkers' ? 'K' : p.type, p.color)); }));
    for (const [q, img] of this.pieces()) {
      if (want.get(q) !== img.texture.key) { img.destroy(); this.pieces().delete(q); }
    }
    for (const [q, key] of want) {
      let img = this.pieces().get(q);
      if (!img) { img = s.add.image(0, 0, key).setDisplaySize(S * 0.92, S * 0.92); this.pieces().set(q, img); }
      this.place(img, q);
    }
    // estrelas (modo aprendizado)
    const ws = new Set(st.stars ?? []);
    for (const [q, img] of s.stars) if (!ws.has(q)) {
      s.tweens.add({ targets: img, scale: img.scale * 1.6, alpha: 0, duration: 260, onComplete: () => img.destroy() });
      s.stars.delete(q);
    }
    for (const q of ws) if (!s.stars.has(q)) {
      const [x, y] = this.xy(q);
      const img = s.add.image(x, y, 'star').setDisplaySize(S * 0.7, S * 0.7).setDepth(4);
      s.tweens.add({ targets: img, y: y - 6, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' });
      s.stars.set(q, img);
    }
  }
  private animate(a: NonNullable<BoardState['anim']>) {
    const s = this.scene!;
    const img = this.pieces().get(a.from)!;
    this.pieces().delete(a.from);
    const path = (a.path && a.path.length > 1 ? a.path.slice(1) : [a.to]);
    this.animating = true;
    img.setDepth(50);
    const steps = path.map(q => { const [x, y] = this.xy(q); return { x, y: y - 4 }; });
    const caps = a.captures.map(q => this.pieces().get(q)).filter(Boolean) as Phaser.GameObjects.Image[];
    a.captures.forEach(q => this.pieces().delete(q));
    const victim = this.pieces().get(a.to); if (victim) { caps.push(victim); this.pieces().delete(a.to); }
    let i = 0;
    const next = () => {
      if (i >= steps.length) {
        caps.forEach(c => s.tweens.add({ targets: c, alpha: 0, scale: c.scale * 0.6, duration: 180, onComplete: () => c.destroy() }));
        this.pieces().set(a.to, img);
        this.animating = false;
        s.tweens.add({ targets: img, scaleY: img.scaleY * 0.92, yoyo: true, duration: 70 });
        this.syncPieces(); this.drawHighlights();
        return;
      }
      const st = steps[i++];
      s.tweens.add({ targets: img, x: st.x, y: st.y, duration: path.length > 1 ? 170 : 200, ease: 'Cubic.easeOut', onComplete: next });
    };
    next();
  }

  // entrada
  pointerDown(x: number, y: number) {
    const st = this.state; if (!st || this.animating) return;
    const q = this.sqAt(x, y); if (!q) return;
    if (this.selected && st.targetsFor(this.selected).includes(q)) { const f = this.selected; this.selected = null; this.drawHighlights(); this.onMove(f, q); return; }
    if (st.movable.includes(q)) {
      this.selected = q;
      const img = this.pieces().get(q);
      if (img) this.dragging = { sq: q, img, moved: false };
    } else this.selected = null;
    this.drawHighlights();
  }
  pointerMove(x: number, y: number, down: boolean) {
    if (!this.dragging || !down) return;
    const d = this.dragging;
    const [ox, oy] = this.xy(d.sq);
    if (!d.moved && Math.hypot(x - ox, y - oy) < 14) return;
    d.moved = true; d.img.setPosition(x, y - 20).setDepth(100);
  }
  pointerUp(x: number, y: number) {
    const d = this.dragging; this.dragging = null;
    if (!d || !d.moved || !this.state) return;
    const q = this.sqAt(x, y);
    if (q && q !== d.sq && this.state.targetsFor(d.sq).includes(q)) {
      this.selected = null; this.place(d.img, q); this.pieces().delete(d.sq);
      const victim = this.pieces().get(q); if (victim) victim.destroy();
      this.pieces().set(q, d.img); this.drawHighlights();
      this.onMove(d.sq, q);
    } else { this.place(d.img, d.sq); }
  }
}
