import { h } from '../ui/dom';
import { svgDataUri, pieceSVG } from '../art/pieces';
import { ludoPawnSVG, dominoSVG, pegSVG, discSVG, dieSVG } from './art';
import type { TKind, TMove } from './types';
export { ENGINES } from './engines';
import { sfx } from '../ui/sound';
import type { AnyKind } from '../game/factory';

export const TDESC: Record<TKind, string> = {
  ludo: 'Corrida de 2 a 4 jogadores: tire 6 para sair, capture adversários e leve os 4 peões para casa.',
  backgammon: 'O clássico jogo de dados e estratégia: corra com suas 15 pedras e retire-as antes do rival.',
  domino: 'Duplo-seis com compra: encaixe as pedras nas pontas e bata primeiro.',
  morris: 'Trilha de 9 peças: forme linhas de três para remover as peças do adversário.',
  peg: 'Quebra-cabeça solo: salte os pinos até restar apenas um, de preferência no centro.',
};
/** imagem que representa cada jogo */
export function kindIconSrc(k: AnyKind, on = true): string {
  switch (k) {
    case 'chess': return svgDataUri(pieceSVG('n', on ? 'w' : 'b', 96));
    case 'checkers': return svgDataUri(pieceSVG('K', on ? 'w' : 'b', 96));
    case 'ludo': return svgDataUri(ludoPawnSVG(on ? 0 : 3, 96));
    case 'backgammon': return svgDataUri(dieSVG(5, 96));
    case 'domino': return svgDataUri(dominoSVG(6, 3));
    case 'morris': return svgDataUri(discSVG(on ? 'w' : 'b', 96));
    case 'peg': return svgDataUri(on ? pegSVG(96) : pegSVG(96, '#7f96a4', '#4f6472'));
  }
}
export const kindIcon = (k: AnyKind, cls = '') => h('img', { src: kindIconSrc(k), alt: '', class: cls });

/** som de cada lance, já sincronizado com a animação */
export function moveSfx(kind: TKind, prev: any, m: TMove) {
  if (m.action === 'roll') return sfx.dice();
  if (m.action === 'pass') return;
  if (m.action === 'draw') return sfx.tile();
  switch (kind) {
    case 'ludo': { const c = prev.seats[prev.turn], from = prev.pawns[c][m.pawn as number], to = m.target as number;
      const n = from < 0 ? 1 : to - from; sfx.hop(n);
      if (m.tone === 'capture') sfx.capture(n * 90 + 60); else if (to === 56) sfx.promote(n * 90 + 60); return; }
    case 'backgammon': return m.tone === 'capture' ? sfx.capture(200) : sfx.move(200);
    case 'domino': return sfx.tile(200);
    case 'morris': return typeof m.remove === 'number' ? sfx.remove() : sfx.move(typeof m.place === 'number' ? 200 : 200);
    case 'peg': return sfx.peg(220);
  }
}
export const LEVELS = ['Iniciante', 'Fácil', 'Médio', 'Difícil'];
