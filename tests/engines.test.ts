import { describe, it, expect } from 'vitest';
import { CheckersEngine } from '../src/games/checkers/engine';
import { ChessEngine } from '../src/games/chess/engine';

const empty = () => '.'.repeat(64);
function put(cells: string, s: string, ch: string) {
  const r = 8 - Number(s[1]), c = 'abcdefgh'.indexOf(s[0]);
  const a = cells.split(''); a[r * 8 + c] = ch; return a.join('');
}
describe('damas brasileiras', () => {
  it('posição inicial tem 7 lances para as brancas', () => {
    const e = new CheckersEngine();
    expect(e.legalMoves().length).toBe(7);
  });
  it('captura obrigatória e para trás', () => {
    let p = empty(); p = put(p, 'd4', 'w'); p = put(p, 'c3', 'b'); p = put(p, 'h8', 'B');
    const e = new CheckersEngine(p + ' w');
    expect(e.legalMoves().map(m => e.notationOf(m))).toEqual(['d4xb2']);
  });
  it('lei da maioria', () => {
    let p = empty(); p = put(p, 'a1', 'w'); p = put(p, 'b2', 'b'); p = put(p, 'd4', 'b');
    p = put(p, 'g1', 'w'); p = put(p, 'h2', 'b');
    const e = new CheckersEngine(p + ' w');
    const ms = e.legalMoves().map(m => e.notationOf(m));
    expect(ms).toEqual(['a1xc3xe5']);
  });
  it('dama voadora captura à distância', () => {
    let p = empty(); p = put(p, 'a1', 'W'); p = put(p, 'e5', 'b');
    const e = new CheckersEngine(p + ' w');
    expect(e.targets('a1').sort()).toEqual(['f6', 'g7', 'h8']);
  });
  it('promoção ao terminar na última fileira', () => {
    let p = empty(); p = put(p, 'b6', 'w'); p = put(p, 'h2', 'b');
    const e = new CheckersEngine(p + ' w');
    const m = e.move('b6', 'a7')!; expect(m).toBeTruthy();
    e.setTurn('w');
    expect(e.move('a7', 'b8')!.promotion).toBe('k');
  });
  it('IA encontra lance', () => {
    const e = new CheckersEngine();
    expect(e.bestMove(2)).toBeTruthy();
  });
});
describe('xadrez', () => {
  it('mate do pastor', () => {
    const e = new ChessEngine();
    for (const m of ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']) expect(e.applyNotation(m)).toBeTruthy();
    expect(e.status()).toMatchObject({ over: true, winner: 'w' });
  });
  it('IA encontra mate em 1', () => {
    const e = new ChessEngine('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
    expect(e.bestMove(2)).toMatchObject({ from: 'a1', to: 'a8' });
  });
});
