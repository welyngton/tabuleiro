import { clone, type TGame, type TMove, type TResult } from './types';

/**
 * Resta Um (tabuleiro inglês de 33 casas).
 * Salte um pino sobre outro vizinho (na horizontal ou vertical) para uma casa vazia;
 * o pino saltado sai do tabuleiro. O objetivo é terminar com um só pino, de preferência no centro.
 */
export const PEG_HOLES: [number, number][] = [];
for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if ((x >= 2 && x <= 4) || (y >= 2 && y <= 4)) PEG_HOLES.push([x, y]);
export interface PegState { pegs: boolean[]; holes: [number, number][]; moves: number }
const idx = (s: PegState, x: number, y: number) => s.holes.findIndex(h => h[0] === x && h[1] === y);

function moves(s: PegState): TMove[] {
  const out: TMove[] = [];
  s.holes.forEach(([x, y], i) => {
    if (!s.pegs[i]) return;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const m = idx(s, x + dx, y + dy), t = idx(s, x + 2 * dx, y + 2 * dy);
      if (m >= 0 && t >= 0 && s.pegs[m] && !s.pegs[t]) out.push({ from: `h${i}`, to: `h${t}`, jump: [i, m, t] });
    }
  });
  return out;
}
export const Peg: TGame<PegState> & { left: (s: PegState) => number; custom: (holes: [number, number][], pegs: boolean[]) => PegState } = {
  kind: 'peg', minPlayers: 1, maxPlayers: 1,
  left: s => s.pegs.filter(Boolean).length,
  custom: (holes, pegs) => ({ holes, pegs, moves: 0 }),
  init: () => ({ holes: PEG_HOLES.map(h => [h[0], h[1]] as [number, number]), pegs: PEG_HOLES.map(([x, y]) => !(x === 3 && y === 3)), moves: 0 }),
  current: () => 0,
  legalMoves: moves,
  apply(s0, m) { const s = clone(s0); const [a, b, c] = m.jump as number[]; s.pegs[a] = false; s.pegs[b] = false; s.pegs[c] = true; s.moves++; return s; },
  result(s): TResult | null {
    if (moves(s).length) return null;
    const left = s.pegs.filter(Boolean).length;
    const center = idx(s, 3, 3);
    if (left === 1) return { winner: 0, reason: center >= 0 && s.pegs[center] ? 'resta um no centro!' : 'resta um!', points: 1 };
    return { winner: null, reason: `restaram ${left} pinos`, points: left };
  },
  aiMove(s, _l, rng) { const ms = moves(s); return ms.length ? ms[Math.floor(rng() * ms.length)] : null; },
  describe(_s, m) { const [a, , c] = m.jump as number[]; return `${a + 1}→${c + 1}`; },
  seatNames: () => ['Você'],
};
