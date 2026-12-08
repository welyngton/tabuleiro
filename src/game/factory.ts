import { ChessEngine } from '../games/chess/engine';
import { CheckersEngine } from '../games/checkers/engine';
import type { GameEngine, GameKind } from '../games/types';
import { isTKind, type TKind } from '../tgames/types';
export const makeEngine = (k: GameKind, pos?: string): GameEngine => (k === 'chess' ? new ChessEngine(pos) : new CheckersEngine(pos));
export type AnyKind = GameKind | TKind;
export const ALL_KINDS: AnyKind[] = ['chess', 'checkers', 'ludo', 'backgammon', 'domino', 'morris', 'peg'];
export const GAME_NAMES: Record<AnyKind, string> = { chess: 'Xadrez', checkers: 'Damas', ludo: 'Ludo', backgammon: 'Gamão', domino: 'Dominó', morris: 'Trilha', peg: 'Resta Um' };
export const COLOR_NAMES: Record<GameKind, { w: string; b: string }> = {
  chess: { w: 'Brancas', b: 'Pretas' }, checkers: { w: 'Brancas', b: 'Pretas' },
};
export const isKind = (s: string): s is GameKind => s === 'chess' || s === 'checkers';
export const isAnyKind = (s: string): s is AnyKind => isKind(s) || isTKind(s);
