export interface RuleSection { title: string; items: string[] }
export const RULES: Record<'chess' | 'checkers', { intro: string; sections: RuleSection[] }> = {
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
};
