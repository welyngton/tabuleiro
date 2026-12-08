import type { GameKind } from '../games/types';

export type Goal =
  | { type: 'stars'; stars: string[] }
  | { type: 'capture'; min?: number }
  | { type: 'check' } | { type: 'mate' } | { type: 'castle' } | { type: 'promote' }
  | { type: 'move'; from: string; to: string }
  | { type: 'oneOf'; moves: string[]; hint?: string }
  | { type: 'win' }
  /** sequência: o aluno joga `moves[i]`, o adversário responde `replies[i]` */
  | { type: 'line'; moves: [string, string][]; replies: [string, string][]; end?: 'mate'; hint?: string };
export interface Step { text: string; pos: string; goal: Goal; success?: string }
export interface Lesson { id: string; title: string; summary: string; steps: Step[]; advanced?: boolean }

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
    // ---------------- avançado: estratégias
    { id: 'principios', title: 'Princípios de abertura', summary: 'Centro, desenvolvimento e rei seguro.', advanced: true, steps: [
      { text: 'Primeiro princípio: ocupe o centro. Avance um dos peões centrais duas casas.', pos: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', goal: { type: 'oneOf', moves: ['e2e4', 'd2d4'], hint: 'Os peões centrais são os da coluna d e e.' }, success: 'Peões no centro controlam casas importantes e abrem caminho para bispos e dama.' },
      { text: 'Segundo princípio: desenvolva as peças menores (cavalos e bispos) em direção ao centro. Tire um cavalo!', pos: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2', goal: { type: 'oneOf', moves: ['g1f3', 'b1c3'], hint: 'Cavalo na borda é cavalo sem ação: prefira f3 ou c3.' }, success: 'Cavalo em f3 ataca o centro e já ameaça o peão de e5.' },
      { text: 'Terceiro princípio: proteja o rei rocando cedo. Faça o roque pequeno!', pos: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', goal: { type: 'castle' }, success: 'Rei protegido e torre ativa. Centro, desenvolvimento e roque: a receita de toda boa abertura.' },
    ] },
    { id: 'garfo', title: 'Garfo', summary: 'Uma peça ataca duas ao mesmo tempo.', advanced: true, steps: [
      { text: 'O garfo é um ataque duplo. O cavalo é o rei dos garfos! Encontre a casa onde ele dá xeque e ataca a torre ao mesmo tempo. Depois capture a torre.', pos: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', goal: { type: 'line', moves: [['d5', 'c7'], ['c7', 'a8']], replies: [['e8', 'd7']], hint: 'Procure a casa de onde o cavalo alcança e8 e a8.' }, success: 'Garfo! O rei teve que sair do xeque e a torre caiu.' },
    ] },
    { id: 'cravada', title: 'Cravada', summary: 'Prenda uma peça na frente do rei.', advanced: true, steps: [
      { text: 'Na cravada, uma peça não pode se mexer porque exporia o rei atrás dela. Crave o cavalo preto com o bispo!', pos: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', goal: { type: 'move', from: 'f1', to: 'b5' }, success: 'Cravado! O cavalo não pode sair da diagonal do rei.' },
      { text: 'Peça cravada é alvo fácil: ataque-a com um peão. Ela não pode fugir!', pos: '4k3/8/2n5/1B6/3P4/8/8/4K3 w - - 0 1', goal: { type: 'move', from: 'd4', to: 'd5' }, success: 'O cavalo está perdido: atacar peças cravadas é uma arma clássica.' },
    ] },
    { id: 'espeto', title: 'Espeto', summary: 'Ataque o rei e pegue o que está atrás.', advanced: true, steps: [
      { text: 'O espeto é uma cravada ao contrário: você ataca a peça mais valiosa (o rei), ela sai, e a de trás fica desprotegida. Dê xeque com a torre na fileira do rei e, depois que ele sair, capture a dama.', pos: '8/8/8/8/4k2q/8/8/R5K1 w - - 0 1', goal: { type: 'line', moves: [['a1', 'a4'], ['a4', 'h4']], replies: [['e4', 'd5']], hint: 'Rei e dama estão na mesma fileira (4ª).' }, success: 'Espeto perfeito: o rei fugiu e a dama caiu!' },
    ] },
    { id: 'descoberto', title: 'Ataque descoberto', summary: 'Mova uma peça e revele o ataque de outra.', advanced: true, steps: [
      { text: 'O cavalo está tapando a torre. Se ele sair, a torre dá xeque (xeque descoberto). Mova o cavalo para uma casa de onde ele ataque a dama: as pretas precisam cuidar do rei e perdem a dama!', pos: '4k3/8/8/2q1N3/8/8/8/4RK2 w - - 0 1', goal: { type: 'oneOf', moves: ['e5d3'], hint: 'Procure a casa do cavalo que ataca c5 e fica longe do rei preto.' }, success: 'Xeque descoberto com ataque à dama: um dos golpes mais fortes do xadrez.' },
    ] },
    { id: 'sufocado', title: 'Mate sufocado', summary: 'O rei preso pelas próprias peças.', advanced: true, steps: [
      { text: 'O rei preto está cercado pelas próprias peças. Um cavalo pode dar um xeque que nada consegue impedir. Dê o mate!', pos: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: { type: 'mate' }, success: 'Mate sufocado! O rei foi traído pelos próprios defensores.' },
    ] },
    { id: 'escada', title: 'Mate da escada', summary: 'Duas torres empurram o rei até a borda.', advanced: true, steps: [
      { text: 'Com duas torres, uma corta a fuga do rei e a outra dá o xeque, como degraus de uma escada. Leve uma torre para a 7ª fileira (a7) e depois dê mate na 8ª.', pos: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', goal: { type: 'line', moves: [['a2', 'a7'], ['b1', 'b8']], replies: [['g8', 'f8']], end: 'mate', hint: 'Uma torre na 7ª fileira, a outra dá xeque na 8ª.' }, success: 'Mate da escada! Funciona em qualquer borda do tabuleiro.' },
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
    // ---------------- avançado: estratégias
    { id: 'centro', title: 'Domine o centro', summary: 'Pedras no centro têm mais caminhos.', advanced: true, steps: [
      { text: 'Na abertura, as casas centrais (d4, e5, f4, c5…) dão mais opções às suas pedras e atrapalham o adversário. Avance uma pedra para o centro.', pos: cp({ w: ['a1', 'c1', 'e1', 'g1', 'b2', 'd2', 'f2', 'h2', 'a3', 'c3', 'e3', 'g3'], b: ['b8', 'd8', 'f8', 'h8', 'a7', 'c7', 'e7', 'g7', 'b6', 'd6', 'f6', 'h6'] }), goal: { type: 'oneOf', moves: ['c3d4', 'e3d4', 'e3f4', 'g3f4'], hint: 'Prefira d4 ou f4, no meio do tabuleiro.' }, success: 'Isso! Pedras na borda têm só um caminho; no centro, dois.' },
    ] },
    { id: 'golpe', title: 'O golpe: dar uma para levar duas', summary: 'Sacrifique para forçar uma captura e contra-atacar.', advanced: true, steps: [
      { text: 'Como capturar é obrigatório, você pode FORÇAR o adversário a capturar e preparar um contra-ataque maior. Ofereça uma pedra em d4: as pretas são obrigadas a capturar e, em seguida, você captura duas!', pos: cp({ w: ['c3', 'e3', 'b2', 'a1', 'g1'], b: ['e5', 'c5', 'h8'] }), goal: { type: 'line', moves: [['c3', 'd4'], ['b2', 'b6']], replies: [['e5', 'c3']], hint: 'Comece oferecendo a pedra de c3 em d4.' }, success: 'Golpe! Deu uma e levou duas. Sempre calcule o que vem depois da captura obrigatória.' },
    ] },
    { id: 'bloqueio', title: 'Vitória por bloqueio', summary: 'Sem lances, o adversário perde.', advanced: true, steps: [
      { text: 'Não é preciso capturar tudo: quem fica sem lances perde. Bloqueie a última pedra preta (cuidado para ela não poder capturar!).', pos: cp({ w: ['a3', 'c3'], b: ['a5'] }), goal: { type: 'win' }, success: 'Bloqueada! A pedra preta não pode andar nem capturar: vitória.' },
    ] },
    { id: 'dama-tripla', title: 'A dama em ação', summary: 'Capturas longas com a dama voadora.', advanced: true, steps: [
      { text: 'A dama voadora captura de longe e pode mudar de direção no meio da sequência. Encontre a captura que leva TRÊS pedras (a lei da maioria obriga!).', pos: cp({ W: ['a1'], b: ['c3', 'e5', 'e7', 'h8'] }), goal: { type: 'capture', min: 3 }, success: 'Tripla! Uma dama bem posicionada decide a partida.' },
    ] },

  ],
};
