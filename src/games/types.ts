export type Color = 'w' | 'b';
export type GameKind = 'chess' | 'checkers';
export interface Piece { type: string; color: Color }
export interface MoveInfo {
  from: string; to: string; notation: string;
  captures: string[]; promotion?: string; path?: string[];
}
export interface Status { over: boolean; winner: Color | null; reason?: string }
export interface GameEngine {
  kind: GameKind;
  board(): (Piece | null)[][]; // [row][col], row 0 = rank 8
  turn(): Color;
  targets(from: string): string[];
  movablePieces(): string[];
  isPromotion(from: string, to: string): boolean;
  move(from: string, to: string, promo?: string): MoveInfo | null;
  applyNotation(n: string): MoveInfo | null;
  history(): string[];
  status(): Status;
  checkSquare(): string | null;
  bestMove(level: number): { from: string; to: string; promo?: string } | null;
  load(position: string): void;
  position(): string;
  setTurn(c: Color): void;
}
export const FILES = 'abcdefgh';
export const sq = (col: number, row: number) => FILES[col] + (8 - row);
export const rc = (s: string): [number, number] => [8 - Number(s[1]), FILES.indexOf(s[0])];
export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
