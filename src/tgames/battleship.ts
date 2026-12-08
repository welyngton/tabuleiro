import type { Rng, TGame, TMove, TResult } from './types';

/**
 * Batalha naval: grade 10x10, frota de 5 navios (5, 4, 3, 3 e 2 casas), sem encostar um no outro.
 * Cada jogador posiciona a frota (sorteada; pode sortear de novo) e depois os dois atiram
 * alternadamente. Vence quem afundar todos os navios do adversário primeiro.
 */
export const N = 10;
export const FLEET = [5, 4, 3, 3, 2];
export const SHIP_NAMES: Record<number, string> = { 5: 'porta-aviões', 4: 'encouraçado', 3: 'cruzador', 2: 'submarino' };
export interface BsState { ships: number[][][]; shots: number[][]; ready: [boolean, boolean]; turn: 0 | 1; last: { p: number; cell: number; hit: boolean; sunk?: number } | null }
export function randomFleet(rng: Rng): number[][] {
  for (let tries = 0; tries < 500; tries++) {
    const occ = new Set<number>(), ships: number[][] = [];
    let ok = true;
    for (const len of FLEET) {
      let placed = false;
      for (let k = 0; k < 200 && !placed; k++) {
        const hor = rng() < 0.5, x = Math.floor(rng() * (hor ? N - len + 1 : N)), y = Math.floor(rng() * (hor ? N : N - len + 1));
        const cells = Array.from({ length: len }, (_, i) => (hor ? y * N + x + i : (y + i) * N + x));
        const near = (c: number) => { const cx = c % N, cy = Math.floor(c / N); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx >= 0 && nx < N && ny >= 0 && ny < N && occ.has(ny * N + nx)) return true; } return false; };
        if (cells.some(near)) continue;
        cells.forEach(c => occ.add(c)); ships.push(cells); placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
  throw new Error('frota');
}
const hitsOn = (s: BsState, target: number) => new Set(s.shots[1 - target]);
export const sunk = (s: BsState, owner: number, ship: number[]) => { const h = hitsOn(s, owner); return ship.every(c => h.has(c)); };
const allSunk = (s: BsState, owner: number) => s.ships[owner].every(sh => sunk(s, owner, sh));

export const Battleship: TGame<BsState> & { randomFleet: typeof randomFleet } = {
  kind: 'battleship', minPlayers: 2, maxPlayers: 2, randomFleet,
  init: (_n, rng) => ({ ships: [randomFleet(rng), randomFleet(rng)], shots: [[], []], ready: [false, false], turn: 0, last: null }),
  current: s => s.turn,
  legalMoves(s) {
    if (!s.ready[s.turn]) return [{ from: null, to: 'roll', action: 'roll', label: 'Sortear outra posição' }, { from: null, to: 'pass', action: 'pass', label: 'Frota pronta!' }];
    const fired = new Set(s.shots[s.turn]);
    const out: TMove[] = [];
    for (let c = 0; c < N * N; c++) if (!fired.has(c)) out.push({ from: null, to: `t${c}`, shot: c });
    return out;
  },
  apply(s0, m, rng) {
    const s: BsState = { ships: s0.ships.map(x => x.map(y => y.slice())), shots: [s0.shots[0].slice(), s0.shots[1].slice()], ready: [s0.ready[0], s0.ready[1]], turn: s0.turn, last: null };
    const p = s.turn;
    if (m.action === 'roll') { s.ships[p] = (m.value as number[][] | undefined) ?? randomFleet(rng); return s; }
    if (m.action === 'pass') { s.ready[p] = true; s.turn = s.ready[1 - p] ? 0 : ((1 - p) as 0 | 1); return s; }
    const c = m.shot as number;
    s.shots[p].push(c);
    const ship = s.ships[1 - p].find(sh => sh.includes(c));
    s.last = { p, cell: c, hit: !!ship, sunk: ship && sunk(s, 1 - p, ship) ? ship.length : undefined };
    s.turn = (1 - p) as 0 | 1;
    return s;
  },
  result(s): TResult | null {
    if (!s.ready[0] || !s.ready[1]) return null;
    for (const p of [0, 1]) if (allSunk(s, 1 - p)) return { winner: p, reason: 'afundou toda a frota' };
    return null;
  },
  aiMove(s, level, rng) {
    const ms = this.legalMoves(s);
    if (ms[0].action) return ms[1]; // aceita a frota sorteada
    const p = s.turn, fired = new Set(s.shots[p]);
    const enemy = s.ships[1 - p];
    const isHit = (c: number) => fired.has(c) && enemy.some(sh => sh.includes(c));
    const sunkCells = new Set(enemy.filter(sh => sunk(s, 1 - p, sh)).flat());
    const open = (c: number) => !fired.has(c);
    const nb = (c: number) => { const x = c % N, y = Math.floor(c / N); return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N).map(([dx, dy]) => (y + dy) * N + x + dx); };
    const shoot = (c: number) => ({ from: null, to: `t${c}`, shot: c });
    const freeCells = ms.map(m => m.shot as number);
    if (level <= 0) return shoot(freeCells[Math.floor(rng() * freeCells.length)]);
    // alvos: vizinhos de acertos de navios ainda não afundados
    const live = [...fired].filter(c => isHit(c) && !sunkCells.has(c));
    if (live.length) {
      let cands: number[] = [];
      if (level >= 2 && live.length >= 2) {
        // continua na linha dos acertos
        const xs = live.map(c => c % N), ys = live.map(c => Math.floor(c / N));
        if (new Set(ys).size === 1) { const y = ys[0]; cands = [Math.min(...xs) - 1, Math.max(...xs) + 1].filter(x => x >= 0 && x < N).map(x => y * N + x).filter(open); }
        else if (new Set(xs).size === 1) { const x = xs[0]; cands = [Math.min(...ys) - 1, Math.max(...ys) + 1].filter(y => y >= 0 && y < N).map(y => y * N + x).filter(open); }
      }
      if (!cands.length) cands = live.flatMap(nb).filter(open);
      if (cands.length) return shoot(cands[Math.floor(rng() * cands.length)]);
    }
    if (level === 1) return shoot(freeCells[Math.floor(rng() * freeCells.length)]);
    // densidade de probabilidade (nível 3) ou paridade (nível 2)
    const remaining = enemy.filter(sh => !sunk(s, 1 - p, sh)).map(sh => sh.length);
    const minLen = Math.min(...remaining);
    if (level === 2) { const par = freeCells.filter(c => ((c % N) + Math.floor(c / N)) % minLen === 0); const l = par.length ? par : freeCells; return shoot(l[Math.floor(rng() * l.length)]); }
    const score = new Array(N * N).fill(0);
    const blocked = (c: number) => fired.has(c);
    for (const len of remaining) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const hor of [true, false]) {
      if (hor ? x + len > N : y + len > N) continue;
      const cells = Array.from({ length: len }, (_, i) => (hor ? y * N + x + i : (y + i) * N + x));
      if (cells.some(blocked)) continue;
      cells.forEach(c => score[c]++);
    }
    let best = freeCells[0], bv = -1;
    for (const c of freeCells) { const v = score[c] + rng() * 0.5; if (v > bv) { bv = v; best = c; } }
    return shoot(best);
  },
  describe(s, m, next) {
    const who = s.turn ? 'Jogador 2' : 'Jogador 1';
    if (m.action === 'roll') return `${who} reposicionou a frota`;
    if (m.action === 'pass') return `${who} está com a frota pronta`;
    const c = m.shot as number; const sq = 'ABCDEFGHIJ'[Math.floor(c / N)] + ((c % N) + 1);
    const l = next?.last;
    return `${who} atirou em ${sq}: ${l?.sunk ? `afundou um ${SHIP_NAMES[l.sunk]}!` : l?.hit ? 'fogo!' : 'água'}`;
  },
  seatNames: () => ['Jogador 1', 'Jogador 2'],
};
