import type { TGame, TKind } from './types';
import { Ludo } from './ludo';
import { Backgammon } from './backgammon';
import { Domino } from './domino';
import { Morris } from './morris';
import { Peg } from './peg';
export const ENGINES: Record<TKind, TGame<any>> = { ludo: Ludo, backgammon: Backgammon, domino: Domino, morris: Morris, peg: Peg };
