import type { TKind, TMove } from '../tgames/types';
import { Ludo, absPos, type LudoState } from '../tgames/ludo';
import { Backgammon, type BgState } from '../tgames/backgammon';
import type { DomState, Tile } from '../tgames/domino';
import { Morris, type MorrisState } from '../tgames/morris';
import { Peg, PEG_HOLES, type PegState } from '../tgames/peg';
import { seeded } from '../tgames/types';
import { TLESSONS2 } from './tlessons2';

export interface TStep {
  text: string; setup: () => any; goal: (prev: any, next: any, m: TMove) => boolean; success?: string;
  /** resposta automática do adversário (lições com sequência de lances) */
  reply?: (s: any) => TMove | null;
  /** fala do Tito enquanto o adversário responde */
  hint?: (s: any) => string | null;
  /** se o lance for um erro típico, explica o porquê (texto) */
  wrong?: (prev: any, next: any, m: TMove) => string | false;
}
export interface TLesson { id: string; title: string; summary: string; steps: TStep[]; advanced?: boolean }

const ludo = (mine: number[], yellow: number[], dice: number): LudoState => {
  const s = Ludo.init(2, seeded(1));
  s.pawns[0] = mine; s.pawns[2] = yellow; s.dice = dice; s.lastRoll = dice; return s;
};
const relOf = (c: number, abs: number) => (abs - 13 * c + 52) % 52;
const bg = (w: Record<number, number>, b: Record<number, number>, dice: [number, number], bar: [number, number] = [0, 0], off: [number, number] = [0, 0]): BgState => {
  const board = Array(26).fill(0);
  for (const [k, v] of Object.entries(w)) board[+k] = v;
  for (const [k, v] of Object.entries(b)) board[+k] = -v;
  return { board, bar, off, turn: 0, dice: dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : [...dice], rolled: [...dice] };
};
const dom = (chain: Tile[], mine: Tile[], stock: Tile[] = [], opp: Tile[] = [[0, 0], [1, 1], [2, 3]]): DomState => ({ hands: [mine, opp], stock, chain, turn: 0, passes: 0, opening: null, lefts: 0 });
const mor = (w: number[], b: number[], toPlace: [number, number], removing = false): MorrisState => {
  const board: (0 | 1 | null)[] = Array(24).fill(null);
  w.forEach(i => (board[i] = 0)); b.forEach(i => (board[i] = 1));
  return { board, toPlace, turn: 0, removing, quiet: 0 };
};
const peg = (pts: [number, number][]): PegState => Peg.custom(PEG_HOLES.map(h => [h[0], h[1]] as [number, number]), PEG_HOLES.map(([x, y]) => pts.some(p => p[0] === x && p[1] === y)));
const left = (s: PegState) => s.pegs.filter(Boolean).length;

export const TLESSONS: Record<TKind, TLesson[]> = {
  ...(TLESSONS2 as Record<Exclude<TKind, 'ludo' | 'backgammon' | 'domino' | 'morris' | 'peg'>, TLesson[]>),
  ludo: [
    { id: 'sair', title: 'Saindo da base', summary: 'Só o 6 tira um peão da base.', steps: [
      { text: 'Seus peões vermelhos começam na base. Para sair, é preciso tirar 6 no dado. Você tirou 6! Clique num peão para colocá-lo na casa de saída.', setup: () => ludo([-1, -1, -1, -1], [-1, -1, -1, -1], 6), goal: (_p, n) => n.pawns[0].some((x: number) => x >= 0), success: 'Saiu! E tirar 6 ainda dá direito a jogar de novo.' },
      { text: 'Agora você tirou 4. Ande 4 casas com o peão que já está no caminho.', setup: () => ludo([0, -1, -1, -1], [-1, -1, -1, -1], 4), goal: (_p, n) => n.pawns[0][0] === 4 },
    ] },
    { id: 'capturar', title: 'Capturando', summary: 'Pare em cima do adversário e mande ele para a base.', steps: [
      { text: 'Parar na mesma casa de um peão adversário captura ele: o peão volta para a base. Você tirou 4. Capture o peão amarelo!', setup: () => ludo([3, -1, -1, -1], [relOf(2, absPos(0, 7)), -1, -1, -1], 4), goal: (_p, n) => n.pawns[2][0] === -1, success: 'Na base de novo! E quem captura joga mais uma vez.' },
    ] },
    { id: 'seguras', title: 'Casas seguras', summary: 'Nas estrelas ninguém pode ser capturado.', steps: [
      { text: 'As casas com estrela (e as de saída) são seguras. O peão amarelo está logo atrás de você. Com o 4, escolha o lance que leva um peão para a estrela.', setup: () => ludo([4, 10, -1, -1], [relOf(2, absPos(0, 2)), relOf(2, absPos(0, 9)), -1, -1], 4), goal: (_p, n) => n.pawns[0][0] === 8, success: 'Isso! Na estrela o seu peão está protegido.' },
    ] },
    { id: 'chegar', title: 'Chegando em casa', summary: 'A reta final e o número exato.', steps: [
      { text: 'Depois de dar a volta, o peão entra na reta colorida da sua cor. Para chegar ao centro é preciso o número exato. Você tirou 3: leve o peão para casa!', setup: () => ludo([53, 56, 56, 56], [20, -1, -1, -1], 3), goal: (_p, n) => n.pawns[0][0] === 56, success: 'Todos em casa: vitória!' },
    ] },
  ],
  backgammon: [
    { id: 'mover', title: 'Movendo as pedras', summary: 'Cada dado move uma pedra.', steps: [
      { text: 'Você joga com as brancas e anda do 24 em direção ao 1. Cada dado move uma pedra. Saiu 3 e 1: o lance clássico é 8→5 e 6→5, formando uma ponta segura na casa 5. Faça isso!', setup: () => Backgammon.init(2, seeded(1)) && { ...Backgammon.init(2, seeded(1)), dice: [3, 1], rolled: [3, 1] }, goal: (_p, n) => n.board[5] >= 2, success: 'Duas pedras juntas formam uma ponta: o adversário não pode parar ali.' },
    ] },
    { id: 'acertar', title: 'Acertando uma pedra', summary: 'Pedra sozinha vai para a barra.', steps: [
      { text: 'Uma pedra sozinha numa ponta é um "blot". Se você parar em cima dela, ela vai para a barra. Há uma pedra preta sozinha na ponta 5. Acerte-a!', setup: () => bg({ 24: 2, 13: 5, 8: 3, 6: 5 }, { 19: 5, 17: 3, 12: 5, 1: 1, 5: 1 }, [3, 2]), goal: (_p, n) => n.bar[1] > 0, success: 'Na barra! Agora ela precisa reentrar antes de qualquer outro lance.' },
    ] },
    { id: 'entrar', title: 'Voltando da barra', summary: 'Entre pela casa do adversário.', steps: [
      { text: 'Sua pedra está na barra. Ela precisa entrar pela casa do adversário (pontas 24 a 19) antes de qualquer outro lance. O 6 cai na ponta 19, que está bloqueada. Use o 4 para entrar na ponta 21.', setup: () => bg({ 24: 1, 13: 5, 8: 3, 6: 5 }, { 19: 2, 20: 3, 12: 5, 17: 3, 1: 2 }, [4, 6], [1, 0]), goal: (_p, n) => n.bar[0] === 0 },
    ] },
    { id: 'retirar', title: 'Retirando pedras', summary: 'Com todas em casa, tire-as do tabuleiro.', steps: [
      { text: 'Todas as suas pedras estão em casa (pontas 1 a 6), então você já pode retirá-las. Com 6 e 5, retire uma pedra da ponta 6 e outra da 5.', setup: () => bg({ 6: 3, 5: 3, 4: 3, 3: 2, 2: 2, 1: 2 }, { 19: 5, 20: 5, 21: 5 }, [6, 5]), goal: (_p, n) => n.off[0] >= 2, success: 'Quem retirar as 15 primeiro vence!' },
    ] },
  ],
  domino: [
    { id: 'encaixar', title: 'Encaixando', summary: 'O número tem que ser igual ao da ponta.', steps: [
      { text: 'A mesa tem a carroça de seis. Para jogar, encoste uma pedra com o mesmo número numa das pontas. Escolha a pedra que tem 6.', setup: () => dom([[6, 6]], [[6, 2], [1, 3], [4, 5]]), goal: (_p, _n, m) => !!m.tile && (m.tile as number[]).includes(6) },
    ] },
    { id: 'comprar', title: 'Comprando', summary: 'Sem pedra que sirva, compre do monte.', steps: [
      { text: 'Nenhuma das suas pedras tem 6. Quando isso acontece, você compra do monte até conseguir jogar. Clique em "Comprar" e depois jogue.', setup: () => dom([[6, 6]], [[1, 2], [0, 3]], [[4, 4], [6, 1]]), goal: (_p, _n, m) => !!m.tile },
    ] },
    { id: 'carroca', title: 'Carroças', summary: 'Livre-se das pedras pesadas cedo.', steps: [
      { text: 'Pedras com os dois lados iguais são carroças, e ficam atravessadas na mesa. Como valem muitos pontos se sobrarem na sua mão, é bom jogá-las cedo. Jogue a carroça de 5.', setup: () => dom([[5, 3]], [[5, 5], [3, 2], [0, 1]]), goal: (_p, _n, m) => !!m.tile && (m.tile as number[])[0] === 5 && (m.tile as number[])[1] === 5 },
    ] },
    { id: 'bater', title: 'Batendo', summary: 'Fique sem pedras e vença.', steps: [
      { text: 'Você tem uma pedra só. Jogue-a para "bater" e vencer a rodada: você marca os pontos que sobraram na mão do adversário.', setup: () => dom([[2, 4], [4, 4], [4, 6]], [[6, 3]]), goal: (_p, n) => n.hands[0].length === 0, success: 'Bateu! Você marcou os pontos da mão do adversário.' },
    ] },
  ],
  morris: [
    { id: 'colocar', title: 'Colocando e formando trilha', summary: 'Três em linha removem uma peça.', steps: [
      { text: 'Na primeira fase, cada um coloca suas 9 peças nos pontos vazios. Três peças suas em linha formam uma trilha. Coloque a terceira peça para fechar a trilha no topo!', setup: () => mor([0, 1], [8, 9], [7, 7]), goal: (_p, n) => n.removing, success: 'Trilha! Agora você pode remover uma peça do adversário.' },
    ] },
    { id: 'remover', title: 'Removendo peças', summary: 'Peças em trilha estão protegidas.', steps: [
      { text: 'Você formou uma trilha. Remova uma peça preta. Repare: as pretas que estão numa trilha (embaixo) não podem ser removidas.', setup: () => mor([0, 1, 2], [16, 17, 18, 8, 9], [5, 4], true), goal: (_p, _n, m) => typeof m.remove === 'number' },
    ] },
    { id: 'mover', title: 'Movendo', summary: 'Ande para um ponto vizinho.', steps: [
      { text: 'Com todas as peças colocadas, cada lance move uma peça para um ponto vizinho vazio, pelas linhas. Mova a peça certa para formar uma trilha no topo.', setup: () => mor([0, 1, 3, 20, 22], [8, 12, 14, 17, 23], [0, 0]), goal: (_p, n) => n.removing },
    ] },
    { id: 'voar', title: 'Voando', summary: 'Com 3 peças, vale ir para qualquer ponto.', steps: [
      { text: 'Quando sobram só 3 peças, elas podem "voar" para qualquer ponto vazio. Use isso para fechar uma trilha agora!', setup: () => mor([0, 1, 20], [8, 9, 12, 14, 17, 23], [0, 0]), goal: (_p, n) => n.removing, success: 'Voar torna o final de jogo perigoso para os dois lados!' },
    ] },
  ],
  peg: [
    { id: 'saltar', title: 'O primeiro salto', summary: 'Salte sobre um vizinho até a casa vazia.', steps: [
      { text: 'No Resta Um, um pino salta sobre outro vizinho (na horizontal ou vertical) e cai na casa vazia logo depois. O pino saltado sai. Faça o primeiro salto para o centro!', setup: () => Peg.init(1, seeded(1)), goal: (_p, n) => n.moves >= 1 },
    ] },
    { id: 'dois', title: 'Pensando adiante', summary: 'A ordem dos saltos importa.', steps: [
      { text: 'Deixe só um pino. Dica: às vezes é preciso preparar um salto antes de fazê-lo.', setup: () => peg([[3, 2], [1, 3], [3, 3], [4, 3]]), goal: (_p, n) => left(n) === 1, success: 'Resta um!' },
    ] },
    { id: 'cruz', title: 'A cruz', summary: 'Um desafio clássico com 6 pinos.', steps: [
      { text: 'Um clássico: resolva a cruz deixando só um pino, de preferência no centro.', setup: () => peg([[3, 1], [2, 2], [3, 2], [4, 2], [3, 3], [3, 4]]), goal: (_p, n) => left(n) === 1, success: 'Muito bem! Pronto para o tabuleiro completo?' },
    ] },
    { id: 'mais', title: 'O sinal de mais', summary: '9 pinos em cruz.', steps: [
      { text: 'Agora com 9 pinos formando um sinal de mais. Termine com um só.', setup: () => peg([[3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [1, 3], [2, 3], [4, 3], [5, 3]]), goal: (_p, n) => left(n) === 1, success: 'Você já domina o Resta Um. Encare o tabuleiro completo!' },
    ] },
  ],
};
void Morris;
