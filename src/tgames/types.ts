/** Interface comum dos jogos "por turnos" (Ludo, Gamão, Dominó, Trilha, Resta Um). */
export type TKind = 'ludo' | 'backgammon' | 'domino' | 'morris' | 'peg' | 'tictactoe' | 'xiangqi' | 'battleship' | 'go' | AfKind;
export type AfKind = 'bobail' | 'queah' | 'dara' | 'seega' | 'kharbaga' | 'shisima' | 'yematatu' | 'morabaraba' | 'gulugufe' | 'yote';
export const AFRICAN: AfKind[] = ['bobail', 'queah', 'dara', 'seega', 'kharbaga', 'shisima', 'yematatu', 'morabaraba', 'gulugufe', 'yote'];
export const TKINDS: TKind[] = ['ludo', 'backgammon', 'domino', 'morris', 'peg', 'tictactoe', 'xiangqi', 'battleship', 'go', ...AFRICAN];
export const isAfrican = (s: string): s is AfKind => (AFRICAN as string[]).includes(s);
export const isTKind = (s: string): s is TKind => (TKINDS as string[]).includes(s);

/** Um lance genérico: `from` é o que se seleciona (peça/pedra/pino), `to` é o destino. */
export interface TMove {
  from: string | null;
  to: string;
  /** ações especiais viram botões (ex.: rolar dados, comprar, passar) */
  action?: 'roll' | 'draw' | 'pass';
  label?: string;
  /** cor do destaque do destino */
  tone?: 'move' | 'capture' | 'remove';
  [k: string]: unknown;
}
export type Rng = () => number;
export interface TResult { winner: number | null; reason: string; points?: number }
export interface TGame<S> {
  kind: TKind;
  minPlayers: number; maxPlayers: number;
  init(players: number, rng: Rng): S;
  current(s: S): number;
  legalMoves(s: S): TMove[];
  /** aplica um lance já validado; `rng` é usado por rolagens e compras */
  apply(s: S, m: TMove, rng: Rng): S;
  result(s: S): TResult | null;
  aiMove(s: S, level: number, rng: Rng): TMove | null;
  /** texto curto do lance para o histórico */
  describe(s: S, m: TMove, next?: S): string;
  /** quantos jogadores humanos/assentos e nomes de cores */
  seatNames(s: S): string[];
}
export const sameMove = (a: TMove, b: TMove) => JSON.stringify(a) === JSON.stringify(b);
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
/** gerador determinístico (mulberry32) para testes e partidas reproduzíveis */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const die = (rng: Rng) => 1 + Math.floor(rng() * 6);
