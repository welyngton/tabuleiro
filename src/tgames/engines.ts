import type { TGame, TKind } from './types';
import { Ludo } from './ludo';
import { Backgammon } from './backgammon';
import { Domino } from './domino';
import { Morris, Morabaraba } from './morris';
import { Peg } from './peg';
import { TicTacToe, Shisima, Yematatu } from './small';
import { Bobail, Seega, Dara, Yote, Kharbaga, Gulugufe, Queah } from './african';
import { Xiangqi } from './xiangqi';
import { Battleship } from './battleship';
import { Go } from './go';
export const ENGINES: Record<TKind, TGame<any>> = {
  ludo: Ludo, backgammon: Backgammon, domino: Domino, morris: Morris, peg: Peg,
  tictactoe: TicTacToe, xiangqi: Xiangqi, battleship: Battleship, go: Go,
  bobail: Bobail, queah: Queah, dara: Dara, seega: Seega, kharbaga: Kharbaga, shisima: Shisima, yematatu: Yematatu, morabaraba: Morabaraba, gulugufe: Gulugufe, yote: Yote,
};
