export interface RuleSection { title: string; items: string[] }
import type { AnyKind } from '../game/factory';
export const RULES: Record<AnyKind, { intro: string; sections: RuleSection[] }> = {
  chess: {
    intro: 'Regras oficiais da FIDE, as mesmas usadas em torneios no mundo todo.',
    sections: [
      { title: 'Objetivo', items: ['Dar xeque-mate no rei adversário: atacá-lo de forma que ele não tenha como escapar.', 'As brancas sempre começam. Os jogadores alternam um lance de cada vez.'] },
      { title: 'Preparação', items: ['O tabuleiro tem 64 casas e a casa do canto inferior direito de cada jogador é clara.', 'Cada lado começa com 8 peões, 2 torres, 2 cavalos, 2 bispos, 1 dama e 1 rei.', 'A dama começa na casa da sua cor (dama branca em d1, dama preta em d8).'] },
      { title: 'Movimento das peças', items: [
        'Rei: uma casa em qualquer direção. Nunca pode ir para uma casa atacada.',
        'Dama: quantas casas quiser em linha reta ou diagonal.',
        'Torre: quantas casas quiser na horizontal ou vertical.',
        'Bispo: quantas casas quiser na diagonal.',
        'Cavalo: em "L" (duas casas numa direção e uma perpendicular). É a única peça que pula outras.',
        'Peão: avança uma casa (ou duas, no primeiro lance) e captura uma casa na diagonal para frente.',
        'Nenhuma peça (exceto o cavalo) pode pular outras. Capturar é ocupar a casa da peça adversária.'] },
      { title: 'Lances especiais', items: [
        'Roque: rei anda duas casas em direção a uma torre e ela passa para o lado oposto do rei. Exige que rei e torre não tenham se movido, casas entre eles vazias, e que o rei não esteja em xeque nem passe ou caia em casa atacada.',
        'En passant: se um peão avança duas casas e fica ao lado de um peão adversário, este pode capturá-lo como se ele tivesse andado uma, apenas no lance imediatamente seguinte.',
        'Promoção: o peão que chega à última fileira vira dama, torre, bispo ou cavalo, à escolha do jogador.'] },
      { title: 'Xeque e xeque-mate', items: ['Xeque: o rei está atacado. É obrigatório sair do xeque (mover o rei, bloquear ou capturar o atacante).', 'Xeque-mate: xeque sem defesa possível. Fim de jogo.', 'É proibido fazer um lance que deixe o próprio rei em xeque.'] },
      { title: 'Empates', items: ['Afogamento: o jogador da vez não tem lances legais e não está em xeque.', 'Material insuficiente: nenhum lado consegue dar mate (ex.: rei contra rei).', 'Repetição tripla da mesma posição.', 'Regra dos 50 lances: 50 lances de cada lado sem captura nem movimento de peão.', 'Acordo entre os jogadores.'] },
      { title: 'Relógio nesta plataforma', items: [
        'Tempo base: minutos que cada jogador tem para a partida inteira.',
        'Acréscimo por lance: segundos somados ao seu relógio após cada lance seu.',
        'Acréscimo por captura: segundos extras somados quando o seu lance captura uma peça (configurável, 0 desliga).',
        'O relógio começa a correr depois do primeiro lance de cada lado. Quem tiver o tempo esgotado perde.'] },
    ],
  },
  checkers: {
    intro: 'Regra brasileira (a mais jogada no Brasil): tabuleiro 8x8 com as regras internacionais da FMJD.',
    sections: [
      { title: 'Objetivo', items: ['Capturar todas as peças do adversário ou deixá-lo sem nenhum lance possível.', 'As brancas começam.'] },
      { title: 'Preparação', items: ['Tabuleiro de 64 casas, com a casa escura no canto inferior esquerdo de cada jogador. Joga-se apenas nas casas escuras.', 'Cada jogador começa com 12 pedras nas três primeiras fileiras.'] },
      { title: 'Movimento', items: ['A pedra anda uma casa na diagonal, sempre para frente.', 'A dama anda quantas casas quiser na diagonal, para frente ou para trás ("dama voadora").'] },
      { title: 'Captura', items: [
        'Captura-se saltando sobre uma peça adversária vizinha na diagonal, caindo na casa vazia logo atrás dela.',
        'A pedra captura para frente e para trás.',
        'A dama captura à distância: salta uma peça adversária na mesma diagonal (com casas vazias entre elas) e pode parar em qualquer casa vazia depois dela.',
        'Captura múltipla: se após um salto for possível capturar de novo, o lance continua.',
        'A captura é obrigatória.',
        'Lei da maioria: havendo várias capturas, é obrigatório escolher a que captura o maior número de peças (pedras e damas valem o mesmo).',
        'As peças capturadas só são retiradas ao fim do lance e não podem ser saltadas duas vezes.'] },
      { title: 'Promoção', items: ['A pedra que termina o lance na última fileira vira dama.', 'Se ela apenas passar pela última fileira durante uma captura múltipla e continuar capturando, não é promovida.'] },
      { title: 'Fim de partida e empates', items: ['Perde quem ficar sem peças ou sem lances.', 'Empate após 20 lances seguidos de damas sem captura nem movimento de pedra.', 'Empate por repetição tripla da mesma posição ou por acordo.'] },
    ],
  },
  ludo: {
    intro: 'Regras mais usadas no Brasil para o Ludo de 2 a 4 jogadores.',
    sections: [
      { title: 'Objetivo', items: ['Levar os seus 4 peões da base até a casa (o centro do tabuleiro) antes dos adversários.'] },
      { title: 'Saída e dado', items: ['Cada jogador rola o dado na sua vez.', 'Para tirar um peão da base é preciso tirar 6. Ele entra na casa de saída da sua cor.', 'Tirar 6 dá direito a jogar de novo. Três 6 seguidos fazem você perder a vez.', 'Se nenhum peão puder andar, a vez passa.'] },
      { title: 'Movimento', items: ['Os peões andam no sentido horário pelo caminho branco, o número exato de casas do dado.', 'Depois de uma volta completa, o peão entra na reta final da sua cor.', 'Para entrar em casa é preciso tirar o número exato.', 'Levar um peão até a casa também dá direito a jogar de novo.'] },
      { title: 'Captura e casas seguras', items: ['Parar na casa de um peão adversário manda ele de volta para a base, e você joga de novo.', 'Casas com estrela e as casas de saída coloridas são seguras: ali ninguém é capturado.'] },
      { title: 'Online', items: ['As partidas online são para 2 jogadores (Vermelho contra Amarelo) e valem ranking.'] },
    ] },
  backgammon: {
    intro: 'Regras internacionais do gamão (backgammon), sem o cubo de dobra.',
    sections: [
      { title: 'Objetivo', items: ['Trazer suas 15 pedras para o seu quadrante final (a "casa") e retirá-las do tabuleiro antes do adversário.'] },
      { title: 'O tabuleiro', items: ['São 24 pontas (triângulos) numeradas de 1 a 24, divididas em quatro quadrantes de 6.', 'As brancas andam do 24 para o 1 e têm a casa nas pontas 1 a 6. As pretas fazem o caminho contrário.', 'Posição inicial: 2 pedras na ponta 24, 5 na 13, 3 na 8 e 5 na 6 (espelhado para as pretas).'] },
      { title: 'Dados e movimento', items: ['Role os dois dados e mova uma pedra pelo valor de cada dado (a mesma pedra pode usar os dois).', 'Dados iguais (dobradinha) valem quatro movimentos.', 'Uma pedra só pode parar numa ponta vazia, com pedras suas, ou com uma única pedra adversária.', 'É obrigatório usar os dois dados se possível; se só der para usar um, use o maior.'] },
      { title: 'Acertar e entrar', items: ['Parar sobre uma pedra adversária sozinha (blot) manda ela para a barra.', 'Quem tem pedra na barra precisa colocá-la de volta, entrando na casa do adversário, antes de mexer qualquer outra.'] },
      { title: 'Retirada e pontuação', items: ['Só se retira pedras quando todas as 15 estão na sua casa.', 'Vitória simples vale 1 ponto. Gamão (o adversário não retirou nenhuma pedra) vale 2. Backgammon (e ainda tem pedra na barra ou na sua casa) vale 3.'] },
    ] },
  domino: {
    intro: 'Dominó duplo-seis para 2 jogadores, com compra no monte.',
    sections: [
      { title: 'Peças', items: ['São 28 pedras, com todas as combinações de 0 a 6. As pedras com os dois lados iguais são as carroças.'] },
      { title: 'Início', items: ['Cada jogador recebe 7 pedras. As outras 14 ficam no monte, viradas para baixo.', 'Começa quem tiver a maior carroça, jogando-a. Se ninguém tiver carroça, a maior pedra.'] },
      { title: 'Jogando', items: ['Na sua vez, encaixe uma pedra numa das duas pontas da mesa, com o número igual encostado.', 'Se nenhuma pedra servir, compre do monte até conseguir jogar.', 'Com o monte vazio e sem pedra que sirva, passe a vez.'] },
      { title: 'Fim', items: ['Vence quem "bater", ficando sem pedras na mão, e marca os pontos que sobraram na mão do adversário.', 'Se o jogo trancar (ninguém consegue jogar), vence quem tiver menos pontos na mão.'] },
    ] },
  morris: {
    intro: 'Trilha (moinho) de 9 peças, um dos jogos de tabuleiro mais antigos do mundo.',
    sections: [
      { title: 'Objetivo', items: ['Deixar o adversário com apenas 2 peças ou sem nenhum movimento possível.'] },
      { title: 'Fase 1: colocar', items: ['Cada jogador tem 9 peças. Na sua vez, coloque uma peça em qualquer ponto vazio.', 'As brancas começam.'] },
      { title: 'Fase 2: mover', items: ['Com todas as peças colocadas, mova uma peça para um ponto vizinho vazio, seguindo as linhas.'] },
      { title: 'Fase 3: voar', items: ['Quem fica com só 3 peças pode "voar": mover uma peça para qualquer ponto vazio.'] },
      { title: 'Trilha', items: ['Formar uma linha de 3 peças suas (uma trilha) permite remover uma peça do adversário.', 'Não se pode remover peça que esteja numa trilha, a não ser que todas estejam.', 'Desfazer e refazer a mesma trilha vale de novo.'] },
      { title: 'Empate', items: ['Se passarem 30 lances de cada lado sem nenhuma remoção, a partida termina empatada.'] },
    ] },
  peg: {
    intro: 'Resta Um no tabuleiro inglês de 33 casas, um quebra-cabeça para jogar sozinho.',
    sections: [
      { title: 'Objetivo', items: ['Remover pinos até sobrar apenas um. O desafio máximo é terminar com ele no centro.'] },
      { title: 'Início', items: ['Todas as casas começam com pinos, menos a do centro.'] },
      { title: 'Movimento', items: ['Um pino salta sobre um pino vizinho, na horizontal ou vertical, e cai numa casa vazia logo depois.', 'O pino saltado é retirado do tabuleiro.', 'Não vale saltar na diagonal nem saltar mais de um pino de uma vez.'] },
      { title: 'Fim e recordes', items: ['O jogo acaba quando não há mais saltos possíveis.', 'Quanto menos pinos restarem, melhor. Online, seu melhor resultado entra no ranking de recordes.'] },
    ] },
  tictactoe: {
    intro: 'O jogo da velha: tabuleiro 3x3, X contra O. Rápido, mas cheio de pequenas armadilhas.',
    sections: [
      { title: 'Objetivo', items: ['Colocar três símbolos seus em linha: na horizontal, na vertical ou na diagonal.'] },
      { title: 'Como jogar', items: ['X começa. Cada jogador, na sua vez, marca uma casa vazia.', 'Não é possível mover nem apagar uma marca já feita.'] },
      { title: 'Fim', items: ['Quem fizer três em linha vence na hora.', 'Se as nove casas forem preenchidas sem ninguém alinhar, deu velha: empate.'] },
    ] },
  xiangqi: {
    intro: 'Xiangqi, o xadrez chinês: tabuleiro de 9x10 pontos, com um rio no meio e um palácio para cada general.',
    sections: [
      { title: 'Objetivo', items: ['Dar xeque-mate no general adversário. Ficar sem lances legais também é derrota (não existe afogamento empatado).'] },
      { title: 'Tabuleiro', items: ['As peças ficam nos cruzamentos das linhas, não dentro das casas.', 'O rio divide o tabuleiro ao meio. Cada palácio é o quadrado 3x3 com as diagonais desenhadas.', 'Vermelhas começam.'] },
      { title: 'Peças', items: [
        'General (帥/將): anda 1 ponto na horizontal ou vertical e não sai do palácio.',
        'Conselheiro (仕/士): anda 1 ponto na diagonal, só dentro do palácio.',
        'Elefante (相/象): anda exatamente 2 pontos na diagonal, não atravessa o rio e é bloqueado se o ponto do meio estiver ocupado.',
        'Cavalo (傌/馬): anda 1 ponto reto e depois 1 na diagonal (como um L). É bloqueado se o ponto reto logo ao lado estiver ocupado ("perna presa").',
        'Carro (俥/車): anda quantos pontos quiser na horizontal ou vertical, como a torre.',
        'Canhão (炮/砲): anda como o carro, mas para capturar precisa saltar exatamente uma peça (de qualquer cor) no caminho.',
        'Soldado (兵/卒): anda 1 ponto para a frente. Depois de atravessar o rio, também pode andar 1 ponto para os lados. Nunca volta.'] },
      { title: 'Regras especiais', items: ['Os dois generais não podem ficar frente a frente na mesma coluna sem nenhuma peça entre eles.', 'Não é permitido deixar o próprio general em xeque.'] },
      { title: 'Empates', items: ['Repetição da mesma posição três vezes, 120 lances sem captura, ou nenhum lado com peças capazes de atacar.'] },
    ] },
  battleship: {
    intro: 'Batalha naval em grade 10x10. Cada jogador esconde uma frota e tenta adivinhar onde está a do adversário.',
    sections: [
      { title: 'Frota', items: ['1 porta-aviões (5 casas), 1 encouraçado (4), 2 cruzadores (3) e 1 submarino (2).', 'Os navios ficam na horizontal ou vertical e não podem encostar um no outro, nem pela diagonal.', 'Sorteie posições até gostar e clique em "Frota pronta!".'] },
      { title: 'Tiros', items: ['Na sua vez, escolha uma casa do mar inimigo (linhas A–J, colunas 1–10).', '"Água" quando erra; "fogo" quando acerta. Quando todas as casas de um navio são atingidas, ele afunda e aparece no mapa.', 'Os jogadores se alternam, um tiro por vez.'] },
      { title: 'Vitória', items: ['Vence quem afundar todos os navios do adversário primeiro.'] },
    ] },
  go: {
    intro: 'Go, jogo milenar do leste asiático: pretas e brancas colocam pedras nos cruzamentos para cercar território.',
    sections: [
      { title: 'Objetivo', items: ['Controlar mais área do que o adversário. Conta-se a área: suas pedras no tabuleiro + pontos vazios cercados só por você.', 'As brancas recebem 7,5 pontos de compensação (komi) por jogarem em segundo; o meio ponto evita empates.'] },
      { title: 'Jogadas', items: ['Pretas começam. Na vez, coloque uma pedra num cruzamento vazio ou passe.', 'Pedras não se movem depois de colocadas.'] },
      { title: 'Liberdades e captura', items: ['Liberdades são os pontos vazios vizinhos (em cima, embaixo e dos lados) de uma pedra ou grupo.', 'Pedras vizinhas da mesma cor formam um grupo e compartilham liberdades.', 'Quando um grupo perde a última liberdade, ele é capturado e sai do tabuleiro.'] },
      { title: 'Proibições', items: ['Suicídio: não pode jogar onde sua pedra ficaria sem liberdades, a menos que a jogada capture algo.', 'Ko: não pode recapturar imediatamente uma única pedra se isso repetir a posição anterior. Jogue em outro lugar primeiro.'] },
      { title: 'Fim', items: ['A partida termina quando os dois passam seguidos. Então conta-se a área (regra por área, estilo chinês).', 'Por isso, antes de passar, capture as pedras mortas que estiverem no seu território.', 'Tamanhos: 9x9 (rápido, ótimo para aprender), 13x13 e 19x19 (o tradicional).'] },
    ] },
  bobail: {
    intro: 'Bobail, da República do Congo: 5 peças para cada lado e uma peça neutra, o Bobail, no centro de um tabuleiro 5x5.',
    sections: [
      { title: 'Objetivo', items: ['Levar o Bobail até a sua própria fileira inicial, ou deixar o adversário sem poder movê-lo na vez dele.'] },
      { title: 'Na sua vez', items: ['Primeiro, mova o Bobail uma casa em qualquer direção (inclusive diagonal) para uma casa vazia.', 'Depois, deslize uma peça sua em linha reta (8 direções) até encontrar a borda ou outra peça — ela sempre anda o máximo possível.', 'Exceção: no primeiro lance da partida, as vermelhas movem só uma peça.'] },
      { title: 'Vitória', items: ['Vermelhas vencem com o Bobail na fileira de cima; pretas, com ele na fileira de baixo.', 'Também vence quem deixar o Bobail cercado quando o adversário precisa movê-lo.'] },
    ] },
  queah: {
    intro: 'Queah, da Libéria: jogo de captura num losango de 13 pontos, com peças de reserva.',
    sections: [
      { title: 'Peças', items: ['Cada jogador tem 10 peças: 4 começam no tabuleiro e 6 ficam na reserva.'] },
      { title: 'Movimento', items: ['Mova uma peça para um ponto vizinho vazio, seguindo as linhas.', 'Se tiver menos de 4 peças no tabuleiro, pode, em vez de mover, colocar uma peça da reserva num ponto vazio (clique na reserva e depois no ponto).'] },
      { title: 'Captura', items: ['Salte uma peça adversária vizinha caindo no ponto vazio logo atrás, em linha reta.', 'Capturar é obrigatório e, se a peça puder continuar saltando, a sequência continua.'] },
      { title: 'Vitória', items: ['Vence quem capturar todas as peças do adversário (tabuleiro e reserva) ou deixá-lo sem lances.'] },
    ] },
  dara: {
    intro: 'Dara, jogado pelos povos Hauçá e Zarma (Nigéria e Níger): tabuleiro de 5x6 casas, 12 peças para cada.',
    sections: [
      { title: 'Colocação', items: ['Os jogadores se alternam colocando as 12 peças nas casas vazias.', 'Nessa fase é proibido formar três peças em linha.'] },
      { title: 'Movimento', items: ['Depois, mova uma peça uma casa na horizontal ou vertical.', 'Formar uma linha de exatamente três peças (nem mais, nem menos) permite remover uma peça adversária.', 'Linhas de quatro ou mais não valem.'] },
      { title: 'Vitória', items: ['Vence quem deixar o adversário com menos de 3 peças (sem poder fazer linha) ou sem lances.', 'Após 30 lances sem remoções, a partida empata.'] },
    ] },
  seega: {
    intro: 'Seega, jogo tradicional do Egito: 5x5 casas, 12 peças para cada, capturas por "sanduíche".',
    sections: [
      { title: 'Colocação', items: ['As peças entram de duas em duas em casas vazias; a casa central fica vazia.', 'Quando todas estão no tabuleiro, as pretas fazem o primeiro movimento.'] },
      { title: 'Movimento e captura', items: ['Mova uma peça uma casa na horizontal ou vertical.', 'Se a peça que você moveu prender uma peça adversária entre ela e outra peça sua (em linha reta), a adversária é capturada. Dá para capturar várias de uma vez.', 'A peça na casa central não pode ser capturada.', 'Sem lances possíveis, o jogador passa a vez.'] },
      { title: 'Fim', items: ['Vence quem capturar todas as peças do outro.', 'Se os dois passarem ou houver 50 lances sem captura, vence quem tiver mais peças.'] },
    ] },
  kharbaga: {
    intro: 'Kharbaga, do Marrocos: parente das damas, jogado num tabuleiro de linhas 5x5 (o mesmo do alquerque).',
    sections: [
      { title: 'Início', items: ['Cada lado tem 12 peças; só o ponto central começa vazio.'] },
      { title: 'Movimento', items: ['Mova uma peça para um ponto vizinho vazio, seguindo as linhas (as diagonais só existem em alguns pontos).', 'Movimentos simples só podem ir para a frente ou para os lados, nunca para trás.'] },
      { title: 'Captura', items: ['Salte uma peça adversária vizinha ao longo de uma linha, caindo no ponto vazio logo atrás. Pode capturar em qualquer direção.', 'Capturar é obrigatório, e a sequência continua enquanto houver saltos.'] },
      { title: 'Vitória', items: ['Capture todas as peças adversárias ou deixe o rival sem lances. Após 30 lances sem captura, vence quem tiver mais peças.'] },
    ] },
  shisima: {
    intro: 'Shisima, do Quênia: um octógono com centro e apenas 3 peças para cada lado. "Shisima" quer dizer "extensão de água".',
    sections: [
      { title: 'Início', items: ['Cada jogador começa com 3 peças em pontos vizinhos do octógono, frente a frente.'] },
      { title: 'Movimento', items: ['Mova uma peça para um ponto vizinho vazio: ao longo do octógono ou para o centro (e do centro para qualquer ponta).'] },
      { title: 'Vitória', items: ['Forme uma linha de três atravessando o centro (ponta – centro – ponta oposta).', 'Quem não puder mover perde. Após 60 lances sem vencedor, é empate.'] },
    ] },
  yematatu: {
    intro: 'Yematatu, da Etiópia: um triângulo com 7 pontos e 3 peças para cada jogador.',
    sections: [
      { title: 'Colocação', items: ['Os jogadores se alternam colocando suas 3 peças nos pontos vazios.'] },
      { title: 'Movimento', items: ['Depois, mova uma peça para um ponto vizinho vazio ao longo das linhas.'] },
      { title: 'Vitória', items: ['Três peças suas numa mesma linha (lados do triângulo, a linha do meio ou a vertical central).', 'Quem não puder mover perde.'] },
    ] },
  morabaraba: {
    intro: 'Morabaraba, da África do Sul: a trilha com 12 peças e diagonais nos cantos.',
    sections: [
      { title: 'Tabuleiro', items: ['Três quadrados concêntricos ligados pelos meios dos lados e pelas diagonais dos cantos.'] },
      { title: 'Fases', items: ['Coloque as 12 peças uma a uma. Depois, mova para pontos vizinhos ao longo das linhas.', 'Quem fica com 3 peças pode "voar": mover para qualquer ponto vazio.'] },
      { title: 'Moinhos', items: ['Três peças em linha formam um moinho (as diagonais também valem) e permitem remover uma peça adversária que não esteja num moinho (se todas estiverem, pode qualquer uma).'] },
      { title: 'Vitória', items: ['Deixe o adversário com 2 peças ou sem lances. Se o tabuleiro encher na colocação, é empate.'] },
    ] },
  gulugufe: {
    intro: 'Gulugufe ("borboleta"), de Moçambique e Malawi: duas asas triangulares unidas por um ponto central.',
    sections: [
      { title: 'Início', items: ['Cada lado ocupa uma asa com 9 peças; o ponto central começa vazio.'] },
      { title: 'Movimento', items: ['Mova uma peça para um ponto vizinho vazio ao longo das linhas, em qualquer direção.'] },
      { title: 'Captura', items: ['Salte uma peça adversária vizinha caindo no ponto vazio logo atrás.', 'A captura é obrigatória e continua em sequência enquanto for possível.'] },
      { title: 'Vitória', items: ['Capture todas as peças do adversário ou deixe-o sem lances. Após 30 lances sem captura, vence quem tiver mais peças.'] },
    ] },
  yote: {
    intro: 'Yoté, da África Ocidental (Senegal e região): rápido e cheio de surpresas, com peças guardadas na mão.',
    sections: [
      { title: 'Na sua vez, escolha uma', items: ['Colocar uma peça da mão em qualquer casa vazia (clique na sua bandeja e depois na casa).', 'Mover uma peça uma casa na horizontal ou vertical.', 'Capturar saltando uma peça adversária vizinha, caindo na casa vazia logo atrás.'] },
      { title: 'Captura dupla', items: ['Toda captura dá direito a remover mais uma peça adversária à sua escolha, do tabuleiro (ou da mão dele, se o tabuleiro estiver vazio).'] },
      { title: 'Vitória', items: ['Vence quem deixar o adversário sem peças. Após 30 lances sem captura, vence quem tiver mais peças (tabuleiro + mão).'] },
    ] },
};
