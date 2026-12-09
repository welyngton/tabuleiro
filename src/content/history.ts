import type { AnyKind } from '../game/factory';

export interface History { origin: string; era: string; text: string[]; facts: string[] }

/** história resumida de cada jogo (datas antigas são aproximadas e algumas origens são discutidas pelos historiadores) */
export const HISTORY: Record<AnyKind, History> = {
  chess: {
    origin: 'Índia → Pérsia → mundo árabe → Europa', era: 'Século VI',
    text: [
      'O xadrez descende do chaturanga, jogado na Índia por volta do século VI. O nome quer dizer "quatro divisões", as quatro partes de um exército da época: infantaria, cavalaria, elefantes e carros de guerra.',
      'Da Índia o jogo foi para a Pérsia, onde virou shatranj, e com a expansão árabe chegou à Península Ibérica e à Itália por volta do ano 1000. Na Europa medieval ele já era o jogo preferido das cortes.',
      'No fim do século XV, provavelmente na Espanha, a dama e o bispo ganharam os movimentos longos de hoje, e o jogo ficou muito mais rápido. As regras atuais são mantidas pela FIDE, fundada em Paris em 1924.',
    ],
    facts: [
      '"Xeque-mate" vem do persa shāh māt, algo como "o rei está indefeso".',
      'Wilhelm Steinitz foi o primeiro campeão mundial oficial, em 1886.',
      'Em 1997 o computador Deep Blue, da IBM, venceu o campeão mundial Garry Kasparov num match.',
    ],
  },
  checkers: {
    origin: 'Mundo árabe → Península Ibérica e França', era: 'Século XII ao XVI',
    text: [
      'O avô das damas é o alquerque, um jogo de captura em linhas jogado no mundo árabe e levado à Península Ibérica. Ele aparece no Libro de los juegos, encomendado pelo rei Afonso X de Castela em 1283.',
      'Em algum momento entre os séculos XII e XVI alguém pôs as peças do alquerque no tabuleiro do xadrez, e nasceram as damas. Na França a captura passou a ser obrigatória, e a dama ganhou o movimento longo, a "dama voadora".',
      'Cada país ficou com sua variante. A regra brasileira usa o tabuleiro 8x8 com as regras das damas internacionais: captura para trás, dama voadora e lei da maioria.',
    ],
    facts: [
      'Um dos primeiros livros sobre damas foi publicado em Valência, na Espanha, em 1547.',
      'As damas internacionais, de 10x10, se popularizaram na Holanda e na França no século XVIII.',
      'Em 2007 pesquisadores do Canadá provaram que as damas inglesas terminam empatadas quando os dois lados jogam perfeitamente.',
    ],
  },
  ludo: {
    origin: 'Índia → Inglaterra', era: 'Pachisi: século XVI ou antes; Ludo: 1896',
    text: [
      'O Ludo é a versão simplificada do Pachisi, o jogo de percurso em forma de cruz considerado o jogo nacional da Índia. No Pachisi, em vez de dados, se jogavam conchas de búzio e contava-se quantas caíam com a abertura para cima.',
      'Conta-se que o imperador mogol Akbar jogava Pachisi em pátios de seus palácios, como em Fatehpur Sikri, usando pessoas como peças.',
      'Os ingleses levaram o jogo para a Europa, e em 1896 a versão com dado cúbico foi patenteada na Inglaterra com o nome Ludo, do latim "eu jogo".',
    ],
    facts: [
      'O jogo tem muitos parentes: Parcheesi nos EUA, Parchís na Espanha e "Não se irrite" (Mensch ärgere dich nicht) na Alemanha.',
      'As casas com estrela, onde não há captura, vêm das casas de descanso do Pachisi.',
    ],
  },
  backgammon: {
    origin: 'Mesopotâmia e Pérsia → Roma → Europa', era: 'Família com cerca de 5.000 anos',
    text: [
      'O gamão pertence à família dos jogos de "tábulas", corridas de peças movidas por dados. Na cidade queimada de Shahr-e Sukhteh, no Irã, foi encontrado um tabuleiro de percurso com dados de cerca de 3.000 a.C.',
      'Os romanos jogavam a Tabula, já bem parecida com o gamão. Na Pérsia o jogo se chama nard, e uma lenda diz que foi inventado por um sábio para responder ao desafio do xadrez vindo da Índia.',
      'O nome inglês backgammon aparece pela primeira vez em 1645. O cubo de dobrar, que torna as apostas e a estratégia mais ricas, surgiu nos clubes de Nova York nos anos 1920.',
    ],
    facts: [
      'Os 24 pontos já foram comparados às horas do dia e as 30 peças aos dias do mês.',
      'No Brasil e em Portugal o jogo ficou conhecido como gamão.',
    ],
  },
  domino: {
    origin: 'China → Itália → mundo todo', era: 'China: século XII; Europa: século XVIII',
    text: [
      'As peças de dominó nasceram dos dados: cada peça mostra o resultado de dois dados. Na China elas já eram usadas pelo menos desde a dinastia Song, por volta do século XII.',
      'O dominó europeu aparece na Itália no século XVIII, em cidades como Veneza e Nápoles, e de lá se espalha pela França e pelo resto da Europa. Diferente do chinês, ele inclui as peças com lado em branco.',
      'Uma explicação para o nome é o "dominó", capuz preto com interior branco usado no carnaval de Veneza, que lembra as peças pretas com pontos brancos.',
    ],
    facts: [
      'O jogo padrão tem 28 peças, do 0-0 ao 6-6, o "duplo seis".',
      'No Brasil o dominó é jogado em praças e botecos, muitas vezes em duplas.',
    ],
  },
  morris: {
    origin: 'Mediterrâneo e Europa', era: 'Pelo menos 2.000 anos',
    text: [
      'A trilha (ou moinho) é um dos jogos mais antigos ainda jogados. Tabuleiros riscados em pedra aparecem no mundo romano e em vários pontos da Europa.',
      'Um tabuleiro de trilha foi gravado numa tábua do navio viking de Gokstad, do século IX, achado na Noruega. Na Idade Média o desenho era riscado até nos bancos de pedra dos claustros de catedrais.',
      'Na Inglaterra o jogo se chamava nine men\'s morris, e Shakespeare o cita na peça Sonho de uma noite de verão.',
    ],
    facts: [
      'Em 1993 um computador mostrou que, com jogo perfeito, a trilha termina empatada.',
      'A Morabaraba, da África do Sul, é uma prima da trilha com 12 peças e diagonais.',
    ],
  },
  peg: {
    origin: 'França', era: 'Final do século XVII',
    text: [
      'O Resta Um é um quebra-cabeça para uma pessoa só. A prova mais antiga dele é uma gravura francesa de 1697 que mostra a princesa de Soubise jogando num tabuleiro.',
      'Existe uma lenda de que ele foi inventado por um prisioneiro da Bastilha, mas não há registros que a confirmem. O filósofo e matemático Leibniz escreveu sobre o jogo em 1710.',
      'Há dois tabuleiros clássicos: o inglês, em cruz com 33 furos, que é o usado aqui, e o francês, com 37.',
    ],
    facts: [
      'No tabuleiro inglês é possível terminar com um só pino exatamente no centro.',
      'Em inglês o jogo se chama peg solitaire, "paciência de pinos".',
    ],
  },
  tictactoe: {
    origin: 'Mundo antigo → Inglaterra', era: 'Antiguidade; nome atual no século XIX',
    text: [
      'Jogos de alinhar três peças são muito antigos. Grades parecidas aparecem riscadas em lugares do Império Romano, e o jogo romano terni lapilli ("três pedrinhas") é muitas vezes citado como antepassado.',
      'A versão com papel e lápis, com X e O, se popularizou na Inglaterra no século XIX, primeiro com o nome noughts and crosses.',
      'Em 1952 o jogo virou um dos primeiros jogos de computador: o OXO, criado na Universidade de Cambridge.',
    ],
    facts: [
      'Com jogo perfeito dos dois lados, a partida sempre termina empatada.',
      'Uma explicação popular para "jogo da velha" é que ele era o passatempo de senhoras que já não enxergavam bem para bordar.',
    ],
  },
  xiangqi: {
    origin: 'China', era: 'Forma atual na dinastia Song (séculos XI e XII)',
    text: [
      'O xiangqi, o xadrez chinês, é parente do xadrez ocidental e, como ele, deve ter ligação com o chaturanga indiano. A forma de hoje, com o rio e o canhão, já estava definida na dinastia Song.',
      'As peças ficam nos cruzamentos das linhas, não nas casas, e são discos com caracteres escritos. O general fica preso ao palácio, e os elefantes não podem atravessar o rio.',
      'É um dos jogos de tabuleiro mais jogados do mundo, visto em praças e calçadas de toda a China e do Vietnã.',
    ],
    facts: [
      'O rio costuma trazer a inscrição "Rio Chu, fronteira Han", lembrança da guerra entre os reinos Chu e Han, de 206 a 202 a.C.',
      'Os dois generais nunca podem ficar frente a frente na mesma coluna sem peças entre eles.',
    ],
  },
  battleship: {
    origin: 'Europa e EUA', era: 'Início do século XX',
    text: [
      'A batalha naval começou como jogo de papel e lápis, desenhado em folhas quadriculadas, provavelmente por volta da Primeira Guerra Mundial.',
      'Nos anos 1930 surgiram as primeiras versões impressas, com blocos de grades prontas. Em 1967 o jogo ganhou a versão de plástico com pinos, que ficou famosa no mundo todo.',
      'Mais tarde o jogo virou um dos primeiros jogos de computador e de videogame portátil.',
    ],
    facts: [
      'O jogo é um ótimo exercício de coordenadas, as mesmas usadas em mapas e planilhas.',
      'Uma boa estratégia é atirar em xadrez: todo navio ocupa pelo menos duas casas vizinhas.',
    ],
  },
  go: {
    origin: 'China → Coreia → Japão', era: 'Mais de 2.500 anos',
    text: [
      'O Go nasceu na China, onde se chama weiqi, "jogo de cercar". Ele já é citado em textos do século IV a.C. e é provavelmente o jogo de tabuleiro mais antigo ainda jogado com as mesmas regras.',
      'Era uma das quatro artes do erudito chinês, ao lado da música, da caligrafia e da pintura. Chegou ao Japão por volta do século VII, e lá ganhou escolas profissionais, como a casa Honinbo, fundada no começo do século XVII.',
      'Em 2016 o programa AlphaGo venceu o campeão Lee Sedol por 4 a 1, um marco da inteligência artificial.',
    ],
    facts: [
      'O tabuleiro de 19x19 tem mais posições possíveis do que átomos no universo observável.',
      'Na Coreia o jogo se chama baduk, e no Japão, igo.',
    ],
  },
  bobail: {
    origin: 'República do Congo', era: 'Tradicional',
    text: [
      'O Bobail é um jogo tradicional do Congo, jogado em grades riscadas no chão ou em tábuas, com sementes, pedrinhas ou tampinhas.',
      'A grande ideia do jogo é a peça neutra, o Bobail, que os dois jogadores movem. Cada lance precisa ajudar o seu lado sem abrir caminho para o adversário.',
    ],
    facts: ['O jogo é pouco documentado em livros, e sua história foi passada sobretudo de pessoa para pessoa.'],
  },
  queah: {
    origin: 'Libéria', era: 'Tradicional',
    text: [
      'O Queah é um jogo de captura da Libéria, na costa oeste da África. O tabuleiro tem a forma de um losango, e cada jogador guarda peças de reserva fora dele.',
      'Sempre que perde uma peça, o jogador pode colocar uma da reserva em campo, o que faz o jogo virar uma disputa de resistência.',
    ],
    facts: ['O Queah foi registrado por estudiosos de jogos tradicionais e hoje aparece em coleções de jogos do mundo todo.'],
  },
  dara: {
    origin: 'Nigéria e Níger', era: 'Tradicional',
    text: [
      'O Dara, ou Dala, é jogado por povos do norte da Nigéria e do Níger, muitas vezes em buracos cavados na areia, com pedrinhas de um lado e gravetos do outro.',
      'É um jogo de alinhar três, mas com uma regra rara: só vale a linha formada movendo uma peça, e linhas de quatro não contam.',
    ],
    facts: ['O Dara costuma ser jogado com torcida em volta, e os bons jogadores ganham fama na aldeia.'],
  },
  seega: {
    origin: 'Egito', era: 'Registrado no século XIX',
    text: [
      'O Seega é jogado no Egito há muito tempo, em buracos cavados no chão ou em tábuas. Foi descrito em detalhe pelo estudioso inglês Edward Lane, num livro de 1836 sobre os costumes egípcios.',
      'O jogo começa com a colocação das peças, duas de cada vez, e a captura é feita prendendo uma peça inimiga entre duas suas, num "sanduíche".',
    ],
    facts: ['Há versões em tabuleiros de 5x5, 7x7 e 9x9; a casa do centro sempre começa vazia.'],
  },
  kharbaga: {
    origin: 'Marrocos e norte da África', era: 'Tradicional',
    text: [
      'A Kharbaga é um jogo de captura do norte da África, parente do alquerque, o mesmo antepassado das damas.',
      'O tabuleiro de linhas com diagonais permite capturas em muitas direções, o que torna o jogo rápido e cheio de combinações.',
    ],
    facts: ['O alquerque, antepassado da Kharbaga, foi levado pelos árabes à Península Ibérica e de lá deu origem às damas.'],
  },
  shisima: {
    origin: 'Quênia (povo Tiriki)', era: 'Tradicional',
    text: [
      'O Shisima é um jogo do povo Tiriki, do Quênia. O tabuleiro é um octógono com um ponto no centro, e o objetivo é alinhar as três peças passando pelo meio.',
      '"Shisima" quer dizer extensão de água, e as peças são chamadas de imbalavali, os insetos que deslizam sobre a água, porque se movem rápido de um ponto a outro.',
    ],
    facts: ['O tabuleiro costuma ser desenhado no chão, e as peças podem ser tampinhas ou pedrinhas.'],
  },
  yematatu: {
    origin: 'Etiópia', era: 'Tradicional',
    text: [
      'O Yematatu é um jogo de alinhar três peças num triângulo de 7 pontos, da mesma família do jogo da velha e da trilha.',
      'Primeiro as peças são colocadas e depois movidas pelas linhas. Com poucos pontos livres, cada lance pode prender o adversário.',
    ],
    facts: ['Jogos de alinhar três existem em quase todas as culturas, com tabuleiros de formas variadas.'],
  },
  morabaraba: {
    origin: 'África do Sul, Lesoto e Botsuana', era: 'Tradicional; hoje também esporte',
    text: [
      'A Morabaraba era jogada por pastores, com o tabuleiro riscado no chão e pedrinhas como peças. É uma prima da trilha, com 12 peças por jogador e diagonais.',
      'Na África do Sul ela é reconhecida como esporte da mente e tem campeonatos organizados.',
    ],
    facts: ['O nome e as regras variam de região para região; aqui usamos a versão mais comum de torneio.'],
  },
  gulugufe: {
    origin: 'Moçambique e Malawi', era: 'Tradicional',
    text: [
      'Gulugufe quer dizer "borboleta". O tabuleiro tem duas asas triangulares ligadas pelo ponto do centro.',
      'É um jogo de captura por salto, parecido com as damas, em que dominar o centro é o segredo.',
    ],
    facts: ['O desenho de borboleta também aparece em outros jogos africanos de captura.'],
  },
  yote: {
    origin: 'África Ocidental (Senegal e vizinhos)', era: 'Tradicional',
    text: [
      'O Yoté é jogado na África Ocidental, muitas vezes em buracos na areia, com pedrinhas de um lado e gravetos do outro. As partidas são rápidas e costumam valer apostas entre amigos.',
      'A grande regra é que cada captura leva duas peças: a capturada e mais uma à escolha. Por isso guardar peças na mão é uma reserva preciosa.',
    ],
    facts: ['Como uma partida pode virar em poucos lances, o Yoté é famoso pelas reviravoltas.'],
  },
};
