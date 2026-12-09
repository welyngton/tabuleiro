import { ludoIconSVG } from '../art/brand';
import { h } from '../ui/dom';
import { svgDataUri, pieceSVG } from '../art/pieces';
import { ludoPawnSVG, dominoSVG, pegSVG, discSVG, dieSVG } from './art';
import type { TKind, TMove } from './types';
import { xqPieceSVG, battleIconSVG, goStoneSVG } from './art2';
import { boardIconSVG } from './renderers2';
import { play as goPlay } from './go';
const goIconSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 100 100"><rect x="6" y="14" width="88" height="80" rx="16" fill="#b07a35"/><rect x="6" y="6" width="88" height="82" rx="16" fill="#e8b965"/><path d="M24 20V76M50 20V76M76 20V76M20 24H80M20 48H80M20 72H80" stroke="#5b3a1a" stroke-width="3"/>${goStoneSVG('b', 44).replace('<svg ', '<svg x="26" y="24" ')}${goStoneSVG('w', 44).replace('<svg ', '<svg x="50" y="44" ')}</svg>`;
export { ENGINES } from './engines';
import { sfx } from '../ui/sound';
import type { AnyKind } from '../game/factory';

export const TDESC: Record<TKind, string> = {
  ludo: 'Corrida de 2 a 4 jogadores: tire 6 para sair, capture adversários e leve os 4 peões para casa.',
  backgammon: 'O clássico jogo de dados e estratégia: corra com suas 15 pedras e retire-as antes do rival.',
  domino: 'Duplo-seis com compra: encaixe as pedras nas pontas e bata primeiro.',
  morris: 'Trilha de 9 peças: forme linhas de três para remover as peças do adversário.',
  peg: 'Quebra-cabeça solo: salte os pinos até restar apenas um, de preferência no centro.',
  tictactoe: 'O clássico X contra O: faça três em linha antes do adversário.',
  xiangqi: 'O xadrez chinês: generais no palácio, canhões que saltam e um rio no meio do tabuleiro.',
  battleship: 'Esconda sua frota, atire em coordenadas e afunde todos os navios rivais primeiro.',
  go: 'Cerque território com pedras pretas e brancas. Regras simples, estratégia profunda.',
  bobail: 'Congo · Mova o Bobail e depois uma peça sua: leve o Bobail até a sua fileira.',
  queah: 'Libéria · Capture saltando, com 4 peças no tabuleiro e 6 de reserva.',
  dara: 'Nigéria · Coloque 12 peças e forme linhas de exatamente três para capturar.',
  seega: 'Egito · Prenda peças adversárias entre duas suas para capturá-las.',
  kharbaga: 'Marrocos · Damas no tabuleiro de linhas: só para frente, captura obrigatória.',
  shisima: 'Quênia · Três peças cada, no octógono: alinhe três passando pelo centro.',
  yematatu: 'Etiópia · Coloque e mova 3 peças no triângulo até fazer uma linha.',
  morabaraba: 'África do Sul · Trilha de 12 peças com diagonais: forme moinhos e capture.',
  gulugufe: 'Moçambique · A "borboleta": capture saltando em sequência pelas asas.',
  yote: 'África Ocidental · Coloque, mova e salte; cada captura tira mais uma peça rival.',
};
/** imagem que representa cada jogo */
export function kindIconSrc(k: AnyKind, on = true): string {
  switch (k) {
    case 'chess': return svgDataUri(pieceSVG('n', on ? 'w' : 'b', 96));
    case 'checkers': return svgDataUri(pieceSVG('K', on ? 'w' : 'b', 96));
    case 'ludo': return svgDataUri(ludoIconSVG(96));
    case 'backgammon': return svgDataUri(dieSVG(5, 96));
    case 'domino': return svgDataUri(dominoSVG(6, 3));
    case 'morris': return svgDataUri(discSVG(on ? 'w' : 'b', 96));
    case 'peg': return svgDataUri(on ? pegSVG(96) : pegSVG(96, '#7f96a4', '#4f6472'));
    case 'xiangqi': return svgDataUri(xqPieceSVG(on ? 'rK' : 'bK', 96));
    case 'battleship': return svgDataUri(battleIconSVG(96));
    case 'go': return svgDataUri(goIconSVG());
    default: return svgDataUri(boardIconSVG(k, 96));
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
    case 'go': { if (m.action) return; const n = goPlay(prev, m.at as number); return sfx.stone(!!n && n.caps[prev.turn] > prev.caps[prev.turn]); }
    case 'battleship': { const shipHit = prev.ships[1 - prev.turn].find((sh: number[]) => sh.includes(m.shot as number));
      if (!shipHit) return sfx.splash();
      const hits = new Set([...prev.shots[prev.turn], m.shot]); return sfx.boom(shipHit.every((c: number) => hits.has(c))); }
    case 'xiangqi': return m.tone === 'capture' ? sfx.capture(180) : sfx.move(180);
    default: return m.tone === 'capture' || typeof m.cap === 'number' ? sfx.capture(160) : typeof m.remove === 'number' ? sfx.remove() : sfx.move(160);
  }
}
export const LEVELS = ['Iniciante', 'Fácil', 'Médio', 'Difícil'];
