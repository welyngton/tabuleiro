import { AFRICAN, type AfKind, type TKind } from '../tgames/types';
/**
 * Áudio sintetizado com Web Audio (sem arquivos externos).
 * - O contexto é destravado no primeiro toque/clique, para não haver atraso.
 * - Efeitos não se sobrepõem: um novo efeito encerra o anterior com um fade curto.
 * - Música de fundo própria para cada jogo, num canal separado.
 */
let ctx: AudioContext | null = null;
let sfxBus: GainNode, musicBus: GainNode;
let noise: AudioBuffer;
export const isMuted = () => localStorage.getItem('tab.mute') === '1';
export function setMuted(m: boolean) { localStorage.setItem('tab.mute', m ? '1' : '0'); }
export const isMusicOn = () => localStorage.getItem('tab.music') !== '0';

function ac(): AudioContext {
  if (!ctx) {
    ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ latencyHint: 'interactive' });
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.0; musicBus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
// destrava o áudio no primeiro gesto do usuário
const unlock = () => { ac(); if (pendingMusic) startMusic(pendingMusic); };
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { once: false, passive: true }));

// ---------- efeitos ----------
let current: GainNode | null = null;
function voice(): { c: AudioContext; out: GainNode; t: number } {
  const c = ac();
  const t = c.currentTime;
  if (current) { const g = current; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.015); setTimeout(() => g.disconnect(), 60); }
  const out = c.createGain(); out.gain.value = 1; out.connect(sfxBus);
  current = out;
  return { c, out, t };
}
function burst(c: AudioContext, out: AudioNode, t: number, type: BiquadFilterType, freq: number, q: number, gain: number, dur: number) {
  const src = c.createBufferSource(); src.buffer = noise;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.01);
}
function osc(c: AudioContext, out: AudioNode, t: number, type: OscillatorType, f0: number, f1: number, gain: number, dur: number, attack = 0.003) {
  const o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function play(fn: (c: AudioContext, out: GainNode, t: number) => void, delayMs = 0) {
  if (isMuted()) return;
  const run = () => { try { const v = voice(); fn(v.c, v.out, v.t); } catch { /* sem áudio */ } };
  if (delayMs > 0) setTimeout(run, delayMs); else run();
}
/** "toc" de peça de madeira pousando no tabuleiro */
const tok = (c: AudioContext, out: AudioNode, t: number, pitch = 1, gain = 1) => {
  osc(c, out, t, 'sine', 420 * pitch, 140 * pitch, 0.55 * gain, 0.09);
  osc(c, out, t, 'triangle', 900 * pitch, 500 * pitch, 0.12 * gain, 0.03);
  burst(c, out, t, 'bandpass', 2600 * pitch, 1.2, 0.35 * gain, 0.018);
};
export const sfx = {
  move: (d = 0) => play((c, o, t) => tok(c, o, t), d),
  /** captura: a peça bate na outra (estalo mais seco e grave) e a capturada sai deslizando */
  capture: (d = 0) => play((c, o, t) => {
    osc(c, o, t, 'sine', 300, 90, 0.7, 0.12);
    burst(c, o, t, 'bandpass', 3400, 2.5, 0.6, 0.03);
    burst(c, o, t, 'highpass', 5000, 0.7, 0.25, 0.012);
    burst(c, o, t + 0.05, 'bandpass', 1200, 0.8, 0.08, 0.16);
  }, d),
  check: (d = 0) => play((c, o, t) => { tok(c, o, t); osc(c, o, t + 0.06, 'sine', 880, 880, 0.09, 0.16, 0.01); osc(c, o, t + 0.14, 'sine', 1175, 1175, 0.08, 0.2, 0.01); }, d),
  promote: (d = 0) => play((c, o, t) => { tok(c, o, t); [784, 988, 1319].forEach((f, i) => osc(c, o, t + 0.06 + i * 0.07, 'sine', f, f, 0.1, 0.25, 0.01)); }, d),
  win: () => play((c, o, t) => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { osc(c, o, t + 0.15 + i * 0.13, 'triangle', f, f, 0.16, i === 5 ? 0.8 : 0.24, 0.01); osc(c, o, t + 0.15 + i * 0.13, 'sine', f * 2, f * 2, 0.04, 0.2, 0.01); }); }),
  lose: () => play((c, o, t) => { [392, 349, 311, 262].forEach((f, i) => osc(c, o, t + 0.15 + i * 0.2, 'triangle', f, f, 0.13, 0.4, 0.02)); }),
  draw: () => play((c, o, t) => { [523, 659, 587].forEach((f, i) => osc(c, o, t + 0.15 + i * 0.16, 'triangle', f, f, 0.13, 0.3, 0.01)); }),
  success: () => play((c, o, t) => { [784, 1047].forEach((f, i) => osc(c, o, t + i * 0.1, 'triangle', f, f, 0.14, 0.28, 0.01)); }),
  error: () => play((c, o, t) => { osc(c, o, t, 'triangle', 220, 180, 0.14, 0.22, 0.01); }),
  /** dados chacoalhando e quicando na mesa */
  dice: (d = 0) => play((c, o, t) => {
    for (let i = 0; i < 7; i++) { const tt = t + i * 0.045 + Math.random() * 0.02; burst(c, o, tt, 'bandpass', 2200 + Math.random() * 1800, 3, 0.32 - i * 0.03, 0.025); osc(c, o, tt, 'sine', 700 + Math.random() * 300, 400, 0.08, 0.03); }
    tok(c, o, t + 0.36, 1.4, 0.6); tok(c, o, t + 0.46, 1.6, 0.35);
  }, d),
  /** pedra de dominó: estalo seco de osso/resina */
  tile: (d = 0) => play((c, o, t) => { osc(c, o, t, 'triangle', 1500, 900, 0.22, 0.05); burst(c, o, t, 'bandpass', 4200, 4, 0.5, 0.03); osc(c, o, t, 'sine', 260, 120, 0.35, 0.07); }, d),
  /** pino: "plic" de bolinha de vidro */
  peg: (d = 0) => play((c, o, t) => { osc(c, o, t, 'sine', 1900, 1300, 0.22, 0.07); osc(c, o, t + 0.005, 'sine', 3100, 2700, 0.07, 0.05); burst(c, o, t, 'highpass', 6000, 0.7, 0.12, 0.015); }, d),
  /** peça removida/comida em jogos sem captura direta */
  remove: (d = 0) => play((c, o, t) => { osc(c, o, t, 'triangle', 600, 180, 0.18, 0.22); burst(c, o, t, 'bandpass', 1400, 1, 0.18, 0.12); }, d),
  /** peão andando casa a casa */
  hop: (n: number, d = 0) => play((c, o, t) => { for (let i = 0; i < Math.min(n, 12); i++) tok(c, o, t + i * 0.09, 1.3 + i * 0.03, 0.45); }, d),
  star: () => play((c, o, t) => { tok(c, o, t, 1, 0.7); osc(c, o, t + 0.03, 'sine', 1568, 1568, 0.08, 0.18, 0.005); }),
  /** pedra de Go batendo na madeira (clack seco); com captura, as pedras retiradas tilintam */
  stone: (cap = false, d = 0) => play((c, o, t) => {
    osc(c, o, t, 'sine', 1150, 700, 0.3, 0.04); burst(c, o, t, 'bandpass', 2600, 6, 0.55, 0.02); osc(c, o, t, 'sine', 210, 120, 0.25, 0.09);
    if (cap) for (let i = 0; i < 3; i++) { osc(c, o, t + 0.16 + i * 0.07, 'sine', 2400 - i * 200, 2000, 0.07, 0.05); burst(c, o, t + 0.16 + i * 0.07, 'highpass', 5000, 1, 0.1, 0.02); }
  }, d),
  /** tiro na água */
  splash: (d = 0) => play((c, o, t) => { osc(c, o, t, 'sine', 900, 300, 0.12, 0.12); burst(c, o, t + 0.12, 'lowpass', 900, 0.7, 0.4, 0.35); burst(c, o, t + 0.14, 'bandpass', 3000, 0.8, 0.15, 0.25); }, d),
  /** acerto: explosão grave */
  boom: (big = false, d = 0) => play((c, o, t) => { osc(c, o, t, 'sine', 900, 300, 0.12, 0.12); osc(c, o, t + 0.12, 'sine', 120, 40, 0.6, big ? 0.9 : 0.5); burst(c, o, t + 0.12, 'lowpass', 600, 0.7, 0.7, big ? 0.8 : 0.45); burst(c, o, t + 0.12, 'bandpass', 1800, 1, 0.25, 0.2); }, d),
};
/** toca o som do lance; `delayMs` sincroniza com a animação da peça chegando */
export function moveSound(info: { captures: string[]; promotion?: string }, check: boolean, delayMs = 0) {
  if (info.promotion) sfx.promote(delayMs);
  else if (check) sfx.check(delayMs);
  else if (info.captures.length) sfx.capture(delayMs);
  else sfx.move(delayMs);
}

// ---------- música ----------
type Track = { bpm: number; chords: number[][]; bass: number[]; pattern: number[]; wave: OscillatorType; decay: number; pad: number };
const N = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const TRACKS: Record<Exclude<MusicKind, 'home'>, Track> = {
  // xadrez: calma e pensativa, Lá menor (Am – F – C – G)
  chess: { bpm: 76, chords: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]], bass: [45, 41, 36, 43], pattern: [0, 2, 1, 3, 2, 1, 3, 2], wave: 'triangle', decay: 1.4, pad: 0.05 },
  // damas: leve e alegre, Ré maior (D – Bm – G – A), estilo marimba
  checkers: { bpm: 104, chords: [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]], bass: [50, 47, 43, 45], pattern: [0, 1, 2, 3, 2, 1, 2, 3], wave: 'sine', decay: 0.5, pad: 0.03 },
  // ludo: festa de quintal, Dó maior saltitante (C – Am – F – G)
  ludo: { bpm: 126, chords: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], bass: [48, 45, 41, 43], pattern: [0, 2, 1, 3, 0, 2, 3, 1], wave: 'square', decay: 0.22, pad: 0.02 },
  // gamão: ar de bazar, Mi frígio (E – F – G – F)
  backgammon: { bpm: 92, chords: [[64, 68, 71, 76], [65, 69, 72, 77], [67, 71, 74, 79], [65, 69, 72, 77]], bass: [40, 41, 43, 41], pattern: [0, 1, 2, 1, 3, 2, 1, 2], wave: 'triangle', decay: 0.7, pad: 0.04 },
  // dominó: bossa de boteco, Sol maior com sétimas (Gmaj7 – Em7 – Am7 – D7)
  domino: { bpm: 84, chords: [[55, 59, 62, 66], [52, 55, 59, 62], [57, 60, 64, 67], [50, 54, 57, 60]], bass: [43, 40, 45, 38], pattern: [0, 2, 3, 1, 2, 3, 1, 2], wave: 'sine', decay: 0.9, pad: 0.05 },
  // trilha: medieval, Ré dórico (Dm – C – Dm – G)
  morris: { bpm: 88, chords: [[62, 65, 69, 74], [60, 64, 67, 72], [62, 65, 69, 74], [55, 59, 62, 67]], bass: [38, 36, 38, 43], pattern: [0, 1, 2, 3, 2, 3, 1, 0], wave: 'triangle', decay: 1.0, pad: 0.04 },
  // resta um: zen, pentatônica de Lá menor
  peg: { bpm: 66, chords: [[57, 60, 64, 67], [55, 60, 62, 67], [53, 57, 60, 64], [55, 59, 62, 64]], bass: [45, 43, 41, 43], pattern: [0, 3, 1, 2, 3, 1, 2, 0], wave: 'sine', decay: 1.8, pad: 0.05 },
  // jogo da velha: brincadeira de recreio, Fá maior (F – Dm – Bb – C)
  tictactoe: { bpm: 132, chords: [[65, 69, 72, 77], [62, 65, 69, 74], [58, 62, 65, 70], [60, 64, 67, 72]], bass: [41, 38, 46, 36], pattern: [0, 2, 1, 2, 3, 2, 1, 2], wave: 'square', decay: 0.18, pad: 0.02 },
  // xiangqi: pentatônica (modo gong em Ré), como um guzheng dedilhado
  xiangqi: { bpm: 80, chords: [[62, 64, 66, 69], [64, 66, 69, 71], [59, 62, 64, 66], [57, 62, 64, 69]], bass: [38, 40, 35, 33], pattern: [0, 1, 2, 3, 2, 1, 3, 1], wave: 'triangle', decay: 1.1, pad: 0.03 },
  // batalha naval: marcha em Ré menor (Dm – Bb – C – A)
  battleship: { bpm: 112, chords: [[62, 65, 69, 74], [58, 62, 65, 70], [60, 64, 67, 72], [57, 61, 64, 69]], bass: [38, 34, 36, 33], pattern: [0, 0, 2, 1, 0, 0, 3, 2], wave: 'triangle', decay: 0.35, pad: 0.05 },
  // go: contemplativo, escala "in" (Mi – Fá – Lá – Si – Dó), bem espaçado
  go: { bpm: 58, chords: [[64, 65, 69, 71], [65, 69, 71, 72], [57, 64, 65, 69], [59, 64, 65, 71]], bass: [40, 41, 45, 47], pattern: [0, 2, 3, 1, 2, 0, 3, 2], wave: 'sine', decay: 2.2, pad: 0.04 },
  // jogos africanos: marimba alegre, pentatônica maior de Sol (G – C – D – G)
  ...Object.fromEntries(AFRICAN.map(k => [k, { bpm: 116, chords: [[55, 59, 62, 64], [60, 64, 67, 69], [62, 66, 69, 71], [55, 59, 62, 67]], bass: [43, 48, 50, 43], pattern: [0, 2, 1, 3, 2, 0, 3, 1], wave: 'sine' as OscillatorType, decay: 0.32, pad: 0.03 }])) as Record<AfKind, Track>,
};
let musicTimer: number | null = null;
export type MusicKind = 'chess' | 'checkers' | 'home' | TKind;
let pendingMusic: MusicKind | null = null;
let playingKind: string | null = null;
export function startMusic(kind: MusicKind) {
  pendingMusic = kind;
  if (!isMusicOn()) return;
  if (!ctx || ctx.state !== 'running') { if (ctx) ctx.resume(); if (!ctx) return; }
  if (playingKind === kind && musicTimer) return;
  stopMusic(true);
  playingKind = kind;
  const c = ac();
  if (kind === 'home') { startHouse(c); return; }
  const tr = TRACKS[kind];
  const step = 60 / tr.bpm / 2; // colcheias
  let next = c.currentTime + 0.1, i = 0;
  musicBus.gain.cancelScheduledValues(c.currentTime);
  musicBus.gain.setValueAtTime(0, c.currentTime); musicBus.gain.linearRampToValueAtTime(0.11, c.currentTime + 2);
  const note = (t: number, m: number, g: number, dur: number, wave: OscillatorType) => {
    const o = c.createOscillator(); o.type = wave; o.frequency.value = N(m);
    const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + 0.012); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
  };
  const tick = () => {
    while (next < c.currentTime + 0.4) {
      const bar = Math.floor(i / 8) % tr.chords.length, s = i % 8;
      const ch = tr.chords[bar];
      note(next, ch[tr.pattern[s]] + 12, 0.18, tr.decay, tr.wave);
      if (s === 0) { note(next, tr.bass[bar], 0.22, step * 7, 'triangle'); ch.slice(0, 3).forEach(m => note(next, m, tr.pad, step * 8, 'sine')); }
      if (s === 4) note(next, tr.bass[bar] + 7, 0.12, step * 3, 'triangle');
      next += step; i++;
    }
  };
  tick();
  musicTimer = window.setInterval(tick, 100);
}
export function stopMusic(keepPending = false) {
  if (!keepPending) pendingMusic = null;
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (houseBus && ctx) { const hb = houseBus; houseBus = null; const t = ctx.currentTime; hb.gain.setValueAtTime(hb.gain.value, t); hb.gain.linearRampToValueAtTime(0, t + 0.3); setTimeout(() => hb.disconnect(), 600); }
  playingKind = null;
  if (ctx) { const t = ctx.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setValueAtTime(musicBus.gain.value, t); musicBus.gain.linearRampToValueAtTime(0, t + 0.4); }
}
export function setMusic(on: boolean) {
  localStorage.setItem('tab.music', on ? '1' : '0');
  const k = pendingMusic;
  if (!on) { stopMusic(true); pendingMusic = k; } else if (k) startMusic(k);
}

// ---------- tela inicial: house eletrônico em estilo chiptune (composição original) ----------
function startHouse(c: AudioContext) {
  const bpm = 122, s16 = 60 / bpm / 4;
  const bus = c.createGain(); bus.gain.value = 1; bus.connect(musicBus);
  // canal dos acordes com "sidechain" (abaixa a cada bumbo) e filtro varrendo
  const duck = c.createGain(); duck.gain.value = 1;
  const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.Q.value = 6; filt.frequency.value = 900;
  duck.connect(filt).connect(bus);
  musicBus.gain.cancelScheduledValues(c.currentTime);
  musicBus.gain.setValueAtTime(0, c.currentTime); musicBus.gain.linearRampToValueAtTime(0.1, c.currentTime + 1.5);
  // Ré menor – Si♭ – Dó – Lá menor (cada acorde 1 compasso), loop de 8 compassos
  const chords = [[62, 65, 69, 72], [58, 62, 65, 69], [60, 64, 67, 70], [57, 60, 64, 67]];
  const roots = [38, 34, 36, 33];
  const bassPat = [0, -1, -1, 12, -1, -1, 0, -1, 0, -1, 7, -1, 12, -1, 10, -1];
  const stabs = [2, 6, 10, 14, 15];
  const tone = (t: number, m: number, wave: OscillatorType, g: number, dur: number, dest: AudioNode, glideFrom?: number) => {
    const o = c.createOscillator(); o.type = wave;
    if (glideFrom) { o.frequency.setValueAtTime(N(glideFrom), t); o.frequency.exponentialRampToValueAtTime(N(m), t + 0.04); } else o.frequency.value = N(m);
    const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  };
  const kick = (t: number) => {
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = c.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(bus); o.start(t); o.stop(t + 0.3);
    duck.gain.setValueAtTime(0.25, t); duck.gain.linearRampToValueAtTime(1, t + 0.22);
  };
  const hit = (t: number, type: BiquadFilterType, f: number, g: number, dur: number) => {
    const src = c.createBufferSource(); src.buffer = noise;
    const bf = c.createBiquadFilter(); bf.type = type; bf.frequency.value = f;
    const gn = c.createGain(); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bf).connect(gn).connect(bus); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.01);
  };
  let next = c.currentTime + 0.1, i = 0;
  const tick = () => {
    while (next < c.currentTime + 0.3) {
      const st = i % 16, bar = Math.floor(i / 16), ch = bar % 4, section = Math.floor(bar / 8) % 4;
      const t = next;
      // varredura lenta do filtro ao longo de 8 compassos
      if (st === 0) filt.frequency.linearRampToValueAtTime(500 + 2600 * (0.5 - 0.5 * Math.cos(((bar % 8) / 8) * Math.PI * 2)), t + s16 * 16);
      if (st % 4 === 0 && section !== 0) kick(t);
      if (st % 4 === 2) hit(t, 'highpass', 8000, 0.16, 0.05);
      if (st % 2 === 1) hit(t, 'highpass', 10000, 0.05, 0.025);
      if ((st === 4 || st === 12) && section !== 0) hit(t, 'bandpass', 1800, 0.35, 0.14);
      const b = bassPat[st];
      if (b >= 0 && section !== 0) tone(t, roots[ch] + b, 'square', 0.16, s16 * 1.6, bus, st === 3 ? roots[ch] : undefined);
      if (stabs.includes(st)) chords[ch].forEach(m => tone(t, m, 'sawtooth', 0.05, s16 * 1.4, duck));
      // arpejo de 8 bits nas seções 2 e 3
      if (section >= 2) { const arp = [0, 1, 2, 3, 2, 1, 3, 2]; tone(t, chords[ch][arp[st % 8]] + 12, 'square', 0.045, s16 * 0.9, bus); }
      // melodia simples na seção 3
      if (section === 3 && [0, 3, 6, 10, 12].includes(st)) { const mel = [72, 74, 77, 76, 74]; tone(t, mel[[0, 3, 6, 10, 12].indexOf(st)] + (ch === 3 ? -3 : 0), 'triangle', 0.08, s16 * 2.5, bus); }
      next += s16; i++;
    }
  };
  tick();
  musicTimer = window.setInterval(tick, 50);
  houseBus = bus;
}
let houseBus: GainNode | null = null;
