import { clone, die, type Rng, type TGame, type TMove, type TResult } from './types';

/**
 * Ludo (regras usuais no Brasil):
 * - Tire 6 para colocar um peão no início do caminho. O 6 dá direito a jogar de novo (três 6 seguidos perdem a vez).
 * - Capturar (parar sobre um peão adversário sozinho fora das casas seguras) manda ele de volta à base e dá mais uma jogada.
 * - Casas seguras: as de saída de cada cor e as marcadas com estrela.
 * - Para entrar em casa é preciso o número exato. Vence quem levar os 4 peões para casa primeiro.
 * Posição de cada peão: -1 = base, 0..50 = caminho (relativo à cor), 51..55 = reta final, 56 = casa.
 */
export const LUDO_COLORS = ['Vermelho', 'Verde', 'Amarelo', 'Azul'];
export const SAFE_REL = [0, 8, 13, 21, 26, 34, 39, 47]; // em coordenadas absolutas do caminho
export interface LudoState {
  seats: number[];           // cores em jogo (0..3), na ordem dos turnos
  pawns: number[][];         // [cor][peão] posição relativa
  turn: number;              // índice em seats
  dice: number | null;       // valor rolado aguardando lance
  sixes: number;             // 6 seguidos
  finished: number[];        // cores que terminaram, na ordem
  last?: { color: number; capture?: boolean } | null;
  lastRoll?: number;
}
export const absPos = (color: number, rel: number) => (rel < 0 || rel > 50 ? -1 : (rel + 13 * color) % 52);
const isSafe = (abs: number) => SAFE_REL.includes(abs);

function moves(s: LudoState): TMove[] {
  const color = s.seats[s.turn];
  if (s.dice === null) return [{ from: null, to: 'roll', action: 'roll', label: 'Rolar dado' }];
  const d = s.dice;
  const out: TMove[] = [];
  s.pawns[color].forEach((p, i) => {
    let to = -2;
    if (p === -1 && d === 6) to = 0;
    else if (p >= 0 && p + d <= 56) to = p + d;
    if (to === -2) return;
    const a = absPos(color, to);
    let capture = false;
    if (a >= 0 && !isSafe(a)) for (const c of s.seats) if (c !== color && s.pawns[c].some(q => absPos(c, q) === a)) capture = true;
    out.push({ from: `pw${color}-${i}`, to: `sq${color}-${to}`, pawn: i, target: to, tone: capture ? 'capture' : 'move' });
  });
  if (!out.length) out.push({ from: null, to: 'pass', action: 'pass', label: 'Passar a vez' });
  return out;
}

function nextTurn(s: LudoState) {
  for (let k = 1; k <= s.seats.length; k++) {
    const t = (s.turn + k) % s.seats.length;
    if (!s.finished.includes(s.seats[t])) { s.turn = t; break; }
  }
  s.sixes = 0;
}

export const Ludo: TGame<LudoState> = {
  kind: 'ludo', minPlayers: 2, maxPlayers: 4,
  init(players) {
    const seats = players === 2 ? [0, 2] : players === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    return { seats, pawns: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]), turn: 0, dice: null, sixes: 0, finished: [], last: null };
  },
  current: s => s.turn,
  legalMoves: moves,
  apply(s0, m, rng: Rng) {
    const s = clone(s0);
    const color = s.seats[s.turn];
    if (m.action === 'roll') {
      s.dice = typeof m.value === 'number' ? m.value : die(rng);
      s.lastRoll = s.dice;
      if (s.dice === 6) s.sixes++;
      if (s.sixes >= 3) { s.dice = null; s.last = { color }; nextTurn(s); }
      return s;
    }
    if (m.action === 'pass') { const six = s.dice === 6; s.dice = null; if (!six) nextTurn(s); return s; }
    const i = m.pawn as number, to = m.target as number;
    s.pawns[color][i] = to;
    let capture = false;
    const a = absPos(color, to);
    if (a >= 0 && !isSafe(a)) for (const c of s.seats) if (c !== color) s.pawns[c] = s.pawns[c].map(q => (absPos(c, q) === a ? ((capture = true), -1) : q));
    const six = s.dice === 6;
    s.dice = null;
    s.last = { color, capture };
    if (s.pawns[color].every(p => p === 56) && !s.finished.includes(color)) s.finished.push(color);
    const arrived = to === 56;
    if (this.result(s)) return s;
    if (s.finished.includes(color)) nextTurn(s);
    else if (!(six || capture || arrived)) nextTurn(s);
    return s;
  },
  result(s): TResult | null {
    if (s.finished.length) { const w = s.seats.indexOf(s.finished[0]); return { winner: w, reason: 'todos os peões em casa' }; }
    return null;
  },
  aiMove(s, level, rng) {
    const ms = moves(s);
    if (ms.length === 1 || level <= 0) return ms[Math.floor(rng() * ms.length)];
    const color = s.seats[s.turn];
    let best = ms[0], bv = -Infinity;
    for (const m of ms) {
      const from = s.pawns[color][m.pawn as number], to = m.target as number;
      let v = 0;
      if (m.tone === 'capture') v += 60;
      if (to === 56) v += 50;
      if (from === -1) v += 35;
      if (isSafe(absPos(color, to)) || to > 50) v += 15;
      // perigo: adversário até 6 casas atrás do destino
      const a = absPos(color, to);
      if (a >= 0 && !isSafe(a)) for (const c of s.seats) if (c !== color) for (const q of s.pawns[c]) { const qa = absPos(c, q); if (qa >= 0 && ((a - qa + 52) % 52) <= 6 && ((a - qa + 52) % 52) > 0) v -= 25; }
      if (from >= 0) { const fa = absPos(color, from); if (fa >= 0 && !isSafe(fa)) for (const c of s.seats) if (c !== color) for (const q of s.pawns[c]) { const qa = absPos(c, q); if (qa >= 0 && ((fa - qa + 52) % 52) <= 6 && ((fa - qa + 52) % 52) > 0) v += 12; } }
      v += to * 0.3 + rng() * (level === 1 ? 20 : 2);
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  },
  describe(s, m, next) {
    const c = LUDO_COLORS[s.seats[s.turn]];
    if (m.action === 'roll') { const v = (m.value as number | undefined) ?? next?.lastRoll; return v ? `${c} tirou ${v}` : `${c} rolou`; }
    if (m.action === 'pass') return `${c} passou a vez`;
    const from = s.pawns[s.seats[s.turn]][m.pawn as number], to = m.target as number;
    return `${c}: peão ${(m.pawn as number) + 1} ${from < 0 ? 'saiu da base' : to === 56 ? 'chegou em casa!' : `andou ${to - from}`}${m.tone === 'capture' ? ' e capturou!' : ''}`;
  },
  seatNames: s => s.seats.map(c => LUDO_COLORS[c]),
};
