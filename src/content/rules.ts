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
};
