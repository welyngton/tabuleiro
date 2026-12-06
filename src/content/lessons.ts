import type { GameKind } from '../games/types';

export type Goal =
  | { type: 'stars'; stars: string[] }
  | { type: 'capture'; min?: number }
  | { type: 'check' } | { type: 'mate' } | { type: 'castle' } | { type: 'promote' }
  | { type: 'move'; from: string; to: string };
export interface Step { text: string; pos: string; goal: Goal; success?: string }
export interface Lesson { id: string; title: string; summary: string; steps: Step[] }

/** monta posição de damas: chaves w (peão branco), W (dama branca), b, B */
function cp(p: Partial<Record<'w' | 'W' | 'b' | 'B', string[]>>, turn = 'w') {
  const a = Array(64).fill('.');
  for (const [k, list] of Object.entries(p)) for (const s of list ?? []) a[(8 - Number(s[1])) * 8 + 'abcdefgh'.indexOf(s[0])] = k;
  return a.join('') + ' ' + turn;
}

export const LESSONS: Record<GameKind, Lesson[]> = {
  chess: [
    { id: 'rei', title: 'O Rei', summary: 'A peça mais importante: anda uma casa para qualquer lado.', steps: [
      { text: 'O rei anda apenas uma casa por vez, em qualquer direção. Leve o rei até todas as estrelas!', pos: '8/8/8/8/8/8/8/4K3 w - - 0 1', goal: { type: 'stars', stars: ['e2', 'f3', 'f4', 'e5'] } },
    ] },
    { id: 'torre', title: 'A Torre', summary: 'Anda em linha reta, quantas casas quiser.', steps: [
      { text: 'A torre anda em linha reta, na horizontal ou vertical, quantas casas quiser. Pegue as estrelas!', pos: '8/8/8/8/8/8/8/R7 w - - 0 1', goal: { type: 'stars', stars: ['a6', 'f6', 'f2'] } },
      { text: 'Para capturar, a peça ocupa a casa da peça adversária. Capture o peão preto com a torre!', pos: '8/8/8/3p4/8/8/8/3R4 w - - 0 1', goal: { type: 'capture' } },
    ] },
    { id: 'bispo', title: 'O Bispo', summary: 'Anda na diagonal e nunca troca de cor de casa.', steps: [
      { text: 'O bispo anda na diagonal, quantas casas quiser. Repare que ele fica sempre na mesma cor de casa!', pos: '8/8/8/8/8/8/8/2B5 w - - 0 1', goal: { type: 'stars', stars: ['e3', 'g5', 'd8'] } },
    ] },
    { id: 'dama', title: 'A Dama', summary: 'A peça mais poderosa: torre + bispo juntos.', steps: [
      { text: 'A dama combina a torre e o bispo: anda em linha reta e na diagonal. Colete as estrelas!', pos: '8/8/8/8/8/8/8/3Q4 w - - 0 1', goal: { type: 'stars', stars: ['d5', 'h5', 'e8', 'a4'] } },
    ] },
    { id: 'cavalo', title: 'O Cavalo', summary: 'Anda em "L" e pode pular outras peças.', steps: [
      { text: 'O cavalo anda em "L": duas casas numa direção e uma para o lado. É a única peça que pula as outras!', pos: '8/8/8/8/8/8/8/1N6 w - - 0 1', goal: { type: 'stars', stars: ['c3', 'd5', 'f6', 'h7'] } },
      { text: 'Pule por cima dos peões e capture o bispo preto!', pos: '8/8/8/8/8/2b5/1PPP4/1N6 w - - 0 1', goal: { type: 'capture' } },
    ] },
    { id: 'peao', title: 'O Peão', summary: 'Avança reto e captura na diagonal.', steps: [
      { text: 'O peão anda para frente, uma casa. No primeiro lance ele pode andar duas! Leve-o até as estrelas.', pos: '8/8/8/8/8/8/4P3/8 w - - 0 1', goal: { type: 'stars', stars: ['e4', 'e5', 'e6'] } },
      { text: 'O peão captura de um jeito diferente: uma casa na diagonal, para frente. Capture o cavalo!', pos: '8/8/8/3n1p2/4P3/8/8/8 w - - 0 1', goal: { type: 'capture' } },
    ] },
    { id: 'xeque', title: 'Xeque', summary: 'Ataque o rei adversário.', steps: [
      { text: 'Quando o rei é atacado, ele está em "xeque". Dê um xeque no rei preto!', pos: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', goal: { type: 'check' } },
    ] },
    { id: 'mate', title: 'Xeque-mate', summary: 'O objetivo do jogo.', steps: [
      { text: 'Xeque-mate é quando o rei está em xeque e não tem como escapar. Quem dá o mate vence! Dê mate em um lance.', pos: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: { type: 'mate' }, success: 'Mate do corredor! Os próprios peões prenderam o rei.' },
      { text: 'Use a dama com a ajuda do rei para dar mate.', pos: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', goal: { type: 'mate' } },
      { text: 'Mais um: encontre o mate com a dama.', pos: '6k1/8/6K1/8/8/8/8/3Q4 w - - 0 1', goal: { type: 'mate' } },
    ] },
    { id: 'roque', title: 'Roque', summary: 'Proteja o rei e ative a torre num só lance.', steps: [
      { text: 'No roque, o rei anda duas casas em direção à torre e a torre pula para o outro lado dele. Só vale se nenhum dos dois se moveu, não houver peças no meio e o rei não estiver em xeque nem passar por casa atacada. Faça um roque (mova o rei duas casas)!', pos: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', goal: { type: 'castle' } },
    ] },
    { id: 'en-passant', title: 'En passant', summary: 'A captura especial do peão.', steps: [
      { text: 'O peão preto acabou de andar duas casas e parou ao lado do seu. Você pode capturá-lo "en passant" (de passagem), indo para a casa que ele pulou: d6!', pos: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', goal: { type: 'move', from: 'e5', to: 'd6' } },
    ] },
    { id: 'promocao', title: 'Promoção', summary: 'O peão que chega ao fim vira outra peça.', steps: [
      { text: 'Quando o peão chega à última fileira, ele é promovido: vira dama, torre, bispo ou cavalo. Promova o peão!', pos: '4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', goal: { type: 'promote' } },
    ] },
  ],
  checkers: [
    { id: 'movimento', title: 'Movimento', summary: 'As peças andam na diagonal, para frente.', steps: [
      { text: 'Nas damas jogamos só nas casas escuras. A pedra (peão) anda uma casa na diagonal, sempre para frente. Pegue as estrelas!', pos: cp({ w: ['c3'] }), goal: { type: 'stars', stars: ['d4', 'e5', 'f6'] } },
    ] },
    { id: 'captura', title: 'Captura', summary: 'Pule por cima da peça adversária.', steps: [
      { text: 'Para capturar, salte por cima da peça adversária que está ao lado, caindo na casa vazia logo depois. Capture!', pos: cp({ w: ['c3'], b: ['d4'] }), goal: { type: 'capture' } },
      { text: 'Na regra brasileira, a pedra também pode capturar para trás! Capture a peça preta.', pos: cp({ w: ['e5'], b: ['d4'] }), goal: { type: 'capture' } },
    ] },
    { id: 'obrigatoria', title: 'Captura obrigatória', summary: 'Se pode capturar, tem que capturar.', steps: [
      { text: 'Capturar é obrigatório! Repare que só a peça que pode capturar tem lances. Faça a captura.', pos: cp({ w: ['c3', 'g3', 'a1'], b: ['d4'] }), goal: { type: 'capture' } },
    ] },
    { id: 'multipla', title: 'Captura múltipla', summary: 'Continue pulando no mesmo lance.', steps: [
      { text: 'Se depois de capturar ainda der para capturar outra peça, você continua pulando no mesmo lance. Capture as duas!', pos: cp({ w: ['c1'], b: ['d2', 'f4'] }), goal: { type: 'capture', min: 2 } },
    ] },
    { id: 'maioria', title: 'Lei da maioria', summary: 'Capture sempre o maior número de peças.', steps: [
      { text: 'Quando há mais de uma forma de capturar, é obrigatório escolher a que captura MAIS peças. Encontre a captura dupla!', pos: cp({ w: ['c3'], b: ['b4', 'd4', 'f6'] }), goal: { type: 'capture', min: 2 } },
    ] },
    { id: 'promocao', title: 'Promoção a dama', summary: 'Chegue à última fileira para coroar.', steps: [
      { text: 'Quando uma pedra termina o lance na última fileira do outro lado, ela vira DAMA. Leve-a até lá!', pos: cp({ w: ['b6'] }), goal: { type: 'stars', stars: ['c7', 'd8'] } },
    ] },
    { id: 'dama', title: 'A dama voadora', summary: 'A dama anda e captura à distância.', steps: [
      { text: 'A dama anda quantas casas quiser na diagonal, para frente ou para trás. Pegue a estrela num lance só!', pos: cp({ W: ['a1'] }), goal: { type: 'stars', stars: ['h8'] } },
      { text: 'A dama também captura de longe: ela pode saltar uma peça distante e parar em qualquer casa livre depois dela. Capture!', pos: cp({ W: ['a1'], b: ['e5'] }), goal: { type: 'capture' } },
    ] },
    { id: 'vitoria', title: 'Como vencer', summary: 'Deixe o adversário sem lances.', steps: [
      { text: 'Vence quem capturar todas as peças do adversário ou deixá-lo sem nenhum lance possível. Capture a última peça preta!', pos: cp({ w: ['e3', 'g3'], b: ['f4'] }), goal: { type: 'capture' } },
    ] },
  ],
};
