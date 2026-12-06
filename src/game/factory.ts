import { ChessEngine } from '../games/chess/engine';
import { CheckersEngine } from '../games/checkers/engine';
import type { GameEngine, GameKind } from '../games/types';
export const makeEngine = (k: GameKind, pos?: string): GameEngine => (k === 'chess' ? new ChessEngine(pos) : new CheckersEngine(pos));
export const GAME_NAMES: Record<GameKind, string> = { chess: 'Xadrez', checkers: 'Damas' };
export const COLOR_NAMES: Record<GameKind, { w: string; b: string }> = {
  chess: { w: 'Brancas', b: 'Pretas' }, checkers: { w: 'Brancas', b: 'Pretas' },
};
export const isKind = (s: string): s is GameKind => s === 'chess' || s === 'checkers';
