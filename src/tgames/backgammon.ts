import { clone, die, type Rng, type TGame, type TMove, type TResult } from './types';

/**
 * Gamão (backgammon), regras internacionais sem o cubo de dobra.
 * Pontos 1..24. Brancas (jogador 0) andam do 24 para o 1 e retiram do 1–6.
 * Pretas (jogador 1) andam do 1 para o 24 e retiram do 19–24.
 * board[i] > 0 = pedras brancas, < 0 = pretas. Barra e pedras retiradas por cor.
 * Dados iguais valem 4 movimentos. É obrigatório usar o máximo de dados possível
 * (e, se só um puder ser usado, o maior).
 */
export interface BgState {
  board: number[];          // 0..25, usar 1..24
  bar: [number, number];
  off: [number, number];
  turn: 0 | 1;
  dice: number[];           // dados restantes
  rolled: number[];         // dados rolados no turno (para exibir)
}
type Step = { from: number; to: number; die: number }; // from 25/0 = barra; to 0/25 = retirar
const sign = (p: 0 | 1) => (p === 0 ? 1 : -1);
const own = (s: BgState, i: number, p: 0 | 1) => s.board[i] * sign(p) > 0;
const count = (s: BgState, i: number, p: 0 | 1) => Math.max(0, s.board[i] * sign(p));

function allHome(s: BgState, p: 0 | 1) {
  if (s.bar[p]) return false;
  for (let i = 1; i <= 24; i++) if (own(s, i, p) && (p === 0 ? i > 6 : i < 19)) return false;
  return true;
}
function stepsFor(s: BgState, p: 0 | 1, d: number): Step[] {
  const out: Step[] = [];
  const dir = p === 0 ? -1 : 1;
  const target = (from: number) => from + dir * d;
  const canLand = (i: number) => s.board[i] * sign(p) >= -1;
  if (s.bar[p]) {
    const from = p === 0 ? 25 : 0, to = target(from);
    if (canLand(to)) out.push({ from, to, die: d });
    return out;
  }
  const home = allHome(s, p);
  for (let i = 1; i <= 24; i++) {
    if (!own(s, i, p)) continue;
    const to = target(i);
    if (to >= 1 && to <= 24) { if (canLand(to)) out.push({ from: i, to, die: d }); continue; }
    if (!home) continue;
    const exact = p === 0 ? to === 0 : to === 25;
    if (exact) { out.push({ from: i, to: p === 0 ? 0 : 25, die: d }); continue; }
    // dado maior que o necessário: só a pedra mais distante
    let farther = false;
    if (p === 0) { for (let j = i + 1; j <= 6; j++) if (own(s, j, p)) farther = true; }
    else { for (let j = 19; j < i; j++) if (own(s, j, p)) farther = true; }
    if (!farther) out.push({ from: i, to: p === 0 ? 0 : 25, die: d });
  }
  return out;
}
function doStep(s0: BgState, st: Step): BgState {
  const s = clone(s0); const p = s.turn, sg = sign(p);
  if (st.from === 25 || st.from === 0) { if ((p === 0 && st.from === 25) || (p === 1 && st.from === 0)) s.bar[p]--; else s.board[st.from] -= sg; }
  else s.board[st.from] -= sg;
  if (st.to === 0 && p === 0 || st.to === 25 && p === 1) s.off[p]++;
  else {
    if (s.board[st.to] === -sg) { s.board[st.to] = 0; s.bar[(1 - p) as 0 | 1]++; }
    s.board[st.to] += sg;
  }
  s.dice.splice(s.dice.indexOf(st.die), 1);
  return s;
}
/** todas as sequências máximas de passos (para aplicar a regra de uso máximo) */
function sequences(s: BgState): Step[][] {
  let best: Step[][] = []; let bestLen = 0; let bestDie = 0;
  const rec = (st: BgState, seq: Step[]) => {
    const dice = [...new Set(st.dice)];
    let any = false;
    for (const d of dice) for (const step of stepsFor(st, st.turn, d)) { any = true; rec(doStep(st, step), [...seq, step]); }
    if (!any) {
      const len = seq.length, hi = Math.max(0, ...seq.map(x => x.die));
      if (len > bestLen || (len === bestLen && len === 1 && hi > bestDie)) { best = [seq]; bestLen = len; bestDie = hi; }
      else if (len === bestLen && (len !== 1 || hi === bestDie)) best.push(seq);
    }
  };
  rec(s, []);
  return bestLen ? best : [];
}
const ptId = (i: number, p: 0 | 1) => (i === 25 && p === 0) || (i === 0 && p === 1) ? `bar${p}` : (i === 0 || i === 25) ? `off${p}` : `pt${i}`;

export const Backgammon: TGame<BgState> & { sequences: typeof sequences; pip: (s: BgState, p: 0 | 1) => number } = {
  kind: 'backgammon', minPlayers: 2, maxPlayers: 2,
  sequences,
  pip(s, p) { let t = s.bar[p] * 25; for (let i = 1; i <= 24; i++) t += count(s, i, p) * (p === 0 ? i : 25 - i); return t; },
  init() {
    const b = Array(26).fill(0);
    b[24] = 2; b[13] = 5; b[8] = 3; b[6] = 5;      // brancas
    b[1] = -2; b[12] = -5; b[17] = -3; b[19] = -5; // pretas
    return { board: b, bar: [0, 0], off: [0, 0], turn: 0, dice: [], rolled: [] };
  },
  current: s => s.turn,
  legalMoves(s) {
    if (!s.dice.length) return [{ from: null, to: 'roll', action: 'roll', label: 'Rolar dados' }];
    const seqs = sequences(s);
    if (!seqs.length) return [{ from: null, to: 'pass', action: 'pass', label: 'Sem lances: passar' }];
    const seen = new Set<string>(); const out: TMove[] = [];
    for (const q of seqs) {
      const st = q[0]; const k = `${st.from}-${st.to}-${st.die}`;
      if (seen.has(k)) continue; seen.add(k);
      const hit = st.to >= 1 && st.to <= 24 && s.board[st.to] === -sign(s.turn);
      out.push({ from: ptId(st.from, s.turn), to: ptId(st.to, s.turn), step: st, tone: hit ? 'capture' : 'move' });
    }
    return out;
  },
  apply(s0, m, rng: Rng) {
    if (m.action === 'roll') {
      const s = clone(s0);
      const v = (m.value as number[] | undefined) ?? [die(rng), die(rng)];
      s.rolled = v; s.dice = v[0] === v[1] ? [v[0], v[0], v[0], v[0]] : [v[0], v[1]];
      return s;
    }
    if (m.action === 'pass') { const s = clone(s0); s.dice = []; s.turn = (1 - s.turn) as 0 | 1; return s; }
    let s = doStep(s0, m.step as Step);
    if (!s.dice.length || !sequences(s).length) { s.dice = []; if (!this.result(s)) s.turn = (1 - s.turn) as 0 | 1; }
    return s;
  },
  result(s): TResult | null {
    for (const p of [0, 1] as const) if (s.off[p] === 15) {
      const o = (1 - p) as 0 | 1;
      let points = 1, reason = 'vitória simples';
      if (s.off[o] === 0) {
        points = 2; reason = 'gamão';
        let inHome = s.bar[o] > 0;
        for (let i = 1; i <= 24; i++) if (own(s, i, o) && (o === 0 ? i >= 19 : i <= 6)) inHome = true;
        if (inHome) { points = 3; reason = 'backgammon'; }
      }
      return { winner: p, reason, points };
    }
    return null;
  },
  aiMove(s, level, rng) {
    const ms = this.legalMoves(s);
    if (ms[0].action || level <= 0) return ms[Math.floor(rng() * ms.length)];
    const p = s.turn;
    let best: Step[] | null = null, bv = -Infinity;
    for (const seq of sequences(s)) {
      let t = s; for (const st of seq) t = doStep(t, st);
      const o = (1 - p) as 0 | 1;
      let v = (this.pip(t, o) - this.pip(t, p)) + t.bar[o] * 18 + t.off[p] * 6;
      for (let i = 1; i <= 24; i++) {
        const c = count(t, i, p);
        if (c === 1) { const danger = p === 0 ? 25 - i : i; v -= 4 + (level >= 2 ? Math.min(12, 24 - danger) * 0.6 : 0); }
        if (c >= 2) v += (p === 0 ? (i <= 6 ? 5 : 2) : (i >= 19 ? 5 : 2));
      }
      v += rng() * (level === 1 ? 8 : 1);
      if (v > bv) { bv = v; best = seq; }
    }
    const first = best![0];
    return ms.find(m => { const st = m.step as Step; return st.from === first.from && st.to === first.to && st.die === first.die; }) ?? ms[0];
  },
  describe(s, m, next) {
    const who = s.turn === 0 ? 'Brancas' : 'Pretas';
    if (m.action === 'roll') { const v = (m.value as number[] | undefined) ?? next?.rolled; return v?.length ? `${who} tiraram ${v[0]} e ${v[1]}` : `${who} rolaram`; }
    if (m.action === 'pass') return `${who} sem lances`;
    const st = m.step as Step;
    const f = (i: number) => (i === 0 || i === 25 ? (st.from === i ? 'barra' : 'fora') : String(i));
    return `${who}: ${f(st.from)}/${f(st.to)}${m.tone === 'capture' ? '*' : ''}`;
  },
  seatNames: () => ['Brancas', 'Pretas'],
};
