/** Sons sintetizados com Web Audio (sem arquivos externos). */
let ctx: AudioContext | null = null;
export const isMuted = () => localStorage.getItem('tab.mute') === '1';
export function setMuted(m: boolean) { localStorage.setItem('tab.mute', m ? '1' : '0'); }
function ac() {
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function knock(t: number, freq: number, gain: number, dur = 0.09) {
  const c = ac();
  // ruído curto filtrado = "toc" de madeira
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = c.createBufferSource(); src.buffer = buf;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 2.5;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq / 4, t); o.frequency.exponentialRampToValueAtTime(freq / 8, t + dur);
  const og = c.createGain(); og.gain.setValueAtTime(gain * 0.5, t); og.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(og).connect(c.destination); o.start(t); o.stop(t + dur);
}
function tone(t: number, freq: number, dur: number, gain = 0.18, type: OscillatorType = 'triangle') {
  const c = ac();
  const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
}
function play(fn: (t: number) => void) {
  if (isMuted()) return;
  try { fn(ac().currentTime + 0.01); } catch { /* sem áudio */ }
}
export const sfx = {
  move: () => play(t => knock(t, 1400, 0.9)),
  capture: () => play(t => { knock(t, 1100, 1.1, 0.11); knock(t + 0.07, 1700, 0.7); }),
  check: () => play(t => { knock(t, 1400, 0.9); tone(t + 0.05, 880, 0.18, 0.12, 'square'); }),
  promote: () => play(t => { [660, 880, 1320].forEach((f, i) => tone(t + i * 0.07, f, 0.2, 0.12)); }),
  win: () => play(t => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(t + i * 0.12, f, i === 5 ? 0.7 : 0.22, 0.16)); }),
  lose: () => play(t => { [392, 330, 262].forEach((f, i) => tone(t + i * 0.18, f, 0.35, 0.14)); }),
  draw: () => play(t => { [523, 523, 659].forEach((f, i) => tone(t + i * 0.14, f, 0.25, 0.13)); }),
  success: () => play(t => { [784, 1047].forEach((f, i) => tone(t + i * 0.1, f, 0.25, 0.14)); }),
  error: () => play(t => tone(t, 200, 0.25, 0.12, 'sawtooth')),
  star: () => play(t => tone(t, 1320, 0.15, 0.1, 'sine')),
};
export function moveSound(info: { captures: string[]; promotion?: string }, check: boolean) {
  if (info.promotion) sfx.promote();
  else if (check) sfx.check();
  else if (info.captures.length) sfx.capture();
  else sfx.move();
}
