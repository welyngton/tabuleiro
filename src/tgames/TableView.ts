import Phaser from 'phaser';
import { svgDataUri } from '../art/pieces';
import type { TMove } from './types';
import { dotSVG, ringSVG } from './art';

export interface Sprite { id: string; key: string; x: number; y: number; scale?: number; depth?: number; angle?: number; alpha?: number }
export interface Spot { x: number; y: number; w: number; h: number; mx?: number; my?: number }
export interface Label { id: string; text: string; x: number; y: number; size?: number; color?: string; depth?: number; origin?: number }
/** desenha um jogo de turno: tabuleiro estático + sprites + áreas clicáveis */
export interface Renderer<S> {
  W: number; H: number;
  textures: () => Record<string, [string, number, number]>;
  drawStatic(g: Phaser.GameObjects.Graphics, scene: Phaser.Scene): void;
  sprites(s: S, view: ViewCtx): Sprite[];
  labels?(s: S, view: ViewCtx): Label[];
  spot(s: S, id: string, view: ViewCtx): Spot | null;
  /** caminho para animar um lance (ex.: o peão do Ludo andando casa a casa) */
  path?(prev: S, m: TMove, view: ViewCtx): { id: string; pts: [number, number][] } | null;
  /** não desenhar marcadores em todos os destinos livres (Go, batalha naval) */
  quietTargets?: boolean;
}
export interface ViewCtx { me: number | null; flip: boolean }

class TableScene extends Phaser.Scene {
  view!: TableView<any>;
  constructor() { super('table'); }
  preload() {
    for (const [k, [s, w, hh]] of Object.entries(this.view.r.textures())) this.load.svg(k, svgDataUri(s), { width: w, height: hh });
    this.load.svg('__ring', svgDataUri(ringSVG('#58cc02')), { width: 96, height: 96 });
    this.load.svg('__ringr', svgDataUri(ringSVG('#ff4b4b')), { width: 96, height: 96 });
    this.load.svg('__dot', svgDataUri(dotSVG('#58cc02')), { width: 64, height: 64 });
    this.load.svg('__dotr', svgDataUri(dotSVG('#ff4b4b')), { width: 64, height: 64 });
  }
  create() {
    const g = this.add.graphics().setDepth(-10);
    this.view.r.drawStatic(g, this);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.view.down(p.x, p.y));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) this.view.drag(p.x, p.y); });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.view.up(p.x, p.y));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.view.up(p.x, p.y));
    this.view.ready(this);
  }
}

export class TableView<S> {
  game: Phaser.Game;
  scene: TableScene | null = null;
  r: Renderer<S>;
  state: S | null = null;
  moves: TMove[] = [];
  ctx: ViewCtx = { me: null, flip: false };
  selected: string | null = null;
  onPick: (m: TMove) => void = () => {};
  private objs = new Map<string, Phaser.GameObjects.Image>();
  private texts = new Map<string, Phaser.GameObjects.Text>();
  private marks: Phaser.GameObjects.GameObject[] = [];
  private hl!: Phaser.GameObjects.Graphics;
  last: { from?: string | null; to?: string } | null = null;
  constructor(parent: HTMLElement, r: Renderer<S>) {
    this.r = r;
    const scene = new TableScene(); scene.view = this;
    (window as any).__table = this; // usado nos testes automáticos
    this.game = new Phaser.Game({ type: Phaser.AUTO, parent, width: r.W, height: r.H, transparent: true, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene, banner: false, audio: { noAudio: true } });
  }
  destroy() { this.game.destroy(true); }
  ready(sc: TableScene) { this.scene = sc; this.hl = sc.add.graphics().setDepth(1); if (this.state) this.paint(null, null); }

  /** atualiza o estado; `prev` + `move` permitem animar */
  set(s: S, moves: TMove[], opts: { prev?: S | null; move?: TMove | null } = {}) {
    this.state = s; this.moves = moves; this.selected = null; this.pend = null;
    if (opts.move && !opts.move.action) this.last = opts.move.side ? { to: opts.move.from! } : { from: opts.move.from, to: opts.move.to };
    if (this.scene) this.paint(opts.prev ?? null, opts.move ?? null);
  }
  setCtx(c: Partial<ViewCtx>) { this.ctx = { ...this.ctx, ...c }; if (this.scene && this.state) this.paint(null, null); }

  private paint(prev: S | null, move: TMove | null) {
    const sc = this.scene!, s = this.state!;
    const list = this.r.sprites(s, this.ctx);
    const seen = new Set<string>();
    const path = prev && move ? this.r.path?.(prev, move, this.ctx) : null;
    const removed = new Map(this.objs);
    for (const sp of list) removed.delete(sp.id);
    for (const sp of list) {
      seen.add(sp.id);
      let o = this.objs.get(sp.id);
      const fresh = !o;
      if (!o) {
        // reaproveita um sprite que sumiu com a mesma textura (ex.: pedra que andou)
        let best: [string, Phaser.GameObjects.Image] | null = null, bd = Infinity;
        const hint = move?.from ? this.r.spot(prev ?? s, move.from, this.ctx) : null;
        for (const [k, img] of removed) if (img.texture.key === sp.key) {
          const d = hint ? Math.hypot(img.x - hint.x, img.y - hint.y) : Math.hypot(img.x - sp.x, img.y - sp.y);
          if (d < bd) { bd = d; best = [k, img]; }
        }
        if (best && prev) { removed.delete(best[0]); this.objs.delete(best[0]); o = best[1]; }
        else o = sc.add.image(sp.x, sp.y, sp.key);
        this.objs.set(sp.id, o);
      }
      if (o.texture.key !== sp.key) o.setTexture(sp.key);
      o.setDepth(sp.depth ?? 10).setScale(sp.scale ?? 1);
      const moved = Math.abs(o.x - sp.x) > 0.5 || Math.abs(o.y - sp.y) > 0.5 || Math.abs(o.angle - (sp.angle ?? 0)) > 0.5;
      sc.tweens.killTweensOf(o);
      if (path && path.id === sp.id && path.pts.length > 1) {
        o.setDepth(100);
        const pts = path.pts.slice(1);
        const step = (i: number) => {
          if (i >= pts.length) { o!.setDepth(sp.depth ?? 10); return; }
          sc.tweens.add({ targets: o, x: pts[i][0], y: pts[i][1], duration: 90, ease: 'Sine.easeInOut', onComplete: () => step(i + 1) });
          sc.tweens.add({ targets: o, scale: (sp.scale ?? 1) * 1.15, duration: 45, yoyo: true });
        };
        step(0);
        o.setAlpha(sp.alpha ?? 1);
      } else if (moved && prev && !fresh) {
        o.setDepth(100);
        sc.tweens.add({ targets: o, x: sp.x, y: sp.y, angle: sp.angle ?? 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => o!.setDepth(sp.depth ?? 10) });
        o.setAlpha(sp.alpha ?? 1);
      } else if (moved && prev && fresh) {
        o.setDepth(100);
        sc.tweens.add({ targets: o, x: sp.x, y: sp.y, angle: sp.angle ?? 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => o!.setDepth(sp.depth ?? 10) });
      } else {
        o.setPosition(sp.x, sp.y).setAngle(sp.angle ?? 0).setAlpha(sp.alpha ?? 1);
        if (fresh && prev) { o.setScale(0); sc.tweens.add({ targets: o, scale: sp.scale ?? 1, duration: 200, ease: 'Back.easeOut' }); }
      }
    }
    for (const [k, o] of removed) {
      this.objs.delete(k);
      if (prev) sc.tweens.add({ targets: o, scale: 0, alpha: 0, duration: 220, delay: 120, onComplete: () => o.destroy() });
      else o.destroy();
    }
    // textos
    const labels = this.r.labels?.(s, this.ctx) ?? [];
    const tseen = new Set<string>();
    for (const l of labels) {
      tseen.add(l.id);
      let t = this.texts.get(l.id);
      if (!t) { t = sc.add.text(l.x, l.y, '', { fontFamily: 'Nunito, system-ui, sans-serif', fontStyle: '900', fontSize: `${l.size ?? 28}px`, color: l.color ?? '#ffffff', stroke: '#1b2730', strokeThickness: 6 }).setOrigin(l.origin ?? 0.5); this.texts.set(l.id, t); }
      t.setText(l.text).setPosition(l.x, l.y).setDepth(l.depth ?? 50).setColor(l.color ?? '#ffffff');
    }
    for (const [k, t] of this.texts) if (!tseen.has(k)) { t.destroy(); this.texts.delete(k); }
    void seen;
    this.drawMarks();
  }

  private froms() { return [...new Set(this.moves.filter(m => !m.action && m.from).map(m => m.from!))]; }
  private drawMarks() {
    const sc = this.scene!, s = this.state!;
    for (const m of this.marks) m.destroy();
    this.marks = [];
    this.hl.clear();
    // último lance
    if (this.last) for (const id of [this.last.from, this.last.to]) {
      const sp = id ? this.r.spot(s, id, this.ctx) : null;
      if (sp) { this.hl.fillStyle(0xffd23f, 0.28); this.hl.fillRoundedRect(sp.x - sp.w / 2, sp.y - sp.h / 2, sp.w, sp.h, Math.min(16, sp.w / 3)); }
    }
    const play = this.moves.filter(m => !m.action);
    if (!play.length) return;
    const targets = play.filter(m => (this.selected ? m.from === this.selected : m.from === null));
    if (this.selected) {
      const sp = this.r.spot(s, this.selected, this.ctx);
      if (sp) { this.hl.lineStyle(6, 0x58cc02, 1); this.hl.strokeRoundedRect(sp.x - sp.w / 2, sp.y - sp.h / 2, sp.w, sp.h, Math.min(16, sp.w / 3)); }
    } else {
      for (const f of this.froms()) {
        const sp = this.r.spot(s, f, this.ctx);
        if (!sp) continue;
        const ring = sc.add.image(sp.mx ?? sp.x, sp.my ?? sp.y, '__ring').setDepth(55).setScale(Math.min(sp.w, sp.h) / 80);
        sc.tweens.add({ targets: ring, alpha: 0.35, duration: 650, yoyo: true, repeat: -1 });
        this.marks.push(ring);
      }
    }
    for (const m of targets) {
      if (this.r.quietTargets && m.from === null && m.tone !== 'capture' && m.tone !== 'remove') continue;
      const sp = this.r.spot(s, m.to, this.ctx);
      if (!sp) continue;
      const red = m.tone === 'capture' || m.tone === 'remove';
      const img = sc.add.image(sp.mx ?? sp.x, sp.my ?? sp.y, red ? '__ringr' : '__dot').setDepth(60).setScale(red ? Math.min(sp.w, sp.h) / 80 : Math.min(1, Math.min(sp.w, sp.h) / 60));
      this.marks.push(img);
    }
  }
  private hit(id: string, x: number, y: number) {
    const sp = this.r.spot(this.state!, id, this.ctx);
    return sp && Math.abs(x - sp.x) <= sp.w / 2 && Math.abs(y - sp.y) <= sp.h / 2;
  }
  /** toque/clique completo (também usado pelos testes automáticos) */
  click(x: number, y: number) { this.down(x, y); this.up(x, y); }
  private pend: { f: string; was: string | null; img: Phaser.GameObjects.Image | null; ox: number; oy: number; x0: number; y0: number; on: boolean; tol: number } | null = null;
  /** imagem da peça que está no ponto de origem `f` */
  private pieceAt(f: string) {
    const sp = this.r.spot(this.state!, f, this.ctx); if (!sp) return null;
    const cx = sp.mx ?? sp.x, cy = sp.my ?? sp.y, rad = Math.max(sp.w, sp.h) / 2 + 4;
    let best: Phaser.GameObjects.Image | null = null, bd = Infinity;
    for (const o of this.objs.values()) {
      const d = Math.hypot(o.x - cx, o.y - cy);
      if (d <= rad && (d < bd - 1 || (Math.abs(d - bd) <= 1 && best && o.depth > best.depth))) { bd = d; best = o; }
    }
    return best;
  }
  down(x: number, y: number) {
    this.pend = null;
    if (!this.state) return;
    const play = this.moves.filter(m => !m.action);
    if (!play.length) return;
    const cand = play.filter(m => (this.selected ? m.from === this.selected : m.from === null));
    const tgt = cand.find(m => this.hit(m.to, x, y));
    if (tgt) { this.selected = null; this.onPick(tgt); return; }
    const f = this.froms().find(id => this.hit(id, x, y));
    if (f) {
      const img = this.pieceAt(f);
      const sp = this.r.spot(this.state, f, this.ctx)!;
      this.pend = { f, was: this.selected, img, ox: img?.x ?? 0, oy: img?.y ?? 0, x0: x, y0: y, on: false, tol: Math.max(8, Math.min(sp.w, sp.h) / 4) };
      this.selected = f;
    } else this.selected = null;
    this.drawMarks();
  }
  drag(x: number, y: number) {
    const p = this.pend; if (!p || !p.img || !this.scene) return;
    if (!p.on && Math.hypot(x - p.x0, y - p.y0) < p.tol) return;
    if (!p.on) { p.on = true; this.scene.tweens.killTweensOf(p.img); p.img.setDepth(200); p.img.setScale(p.img.scale * 1.12); }
    p.img.setPosition(p.ox + x - p.x0, p.oy + y - p.y0);
  }
  up(x: number, y: number) {
    const p = this.pend; this.pend = null;
    if (!p || !this.state) return;
    const opts = this.moves.filter(m => !m.action && m.from === p.f);
    if (p.on) {
      const m = opts.find(o => this.hit(o.to, x, y));
      if (p.img) p.img.setScale(p.img.scale / 1.12);
      if (m) { this.selected = null; this.onPick(m); return; }
      // solto fora de um destino: volta para a casa e mantém a seleção
      if (p.img && this.scene) this.scene.tweens.add({ targets: p.img, x: p.ox, y: p.oy, duration: 180, ease: 'Cubic.easeOut', onComplete: () => this.paint(null, null) });
      return;
    }
    // toque simples
    const dests = new Set(opts.map(m => m.to));
    if (dests.size === 1) { this.selected = null; this.onPick(opts[0]); return; }
    if (p.was === p.f) { this.selected = null; this.drawMarks(); }
  }
  /** brilho rápido num ponto (ex.: captura) */
  flash(id: string, color = 0xff4b4b) {
    if (!this.scene || !this.state) return;
    const sp = this.r.spot(this.state, id, this.ctx); if (!sp) return;
    const c = this.scene.add.circle(sp.mx ?? sp.x, sp.my ?? sp.y, Math.min(sp.w, sp.h) / 2, color, 0.5).setDepth(90);
    this.scene.tweens.add({ targets: c, scale: 1.8, alpha: 0, duration: 450, onComplete: () => c.destroy() });
  }
}
