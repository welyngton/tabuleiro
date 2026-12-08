/** Lições dos novos jogos: jogo da velha, Xiangqi, batalha naval, Go (trilha completa + avançado) e os 10 jogos africanos. */
import type { TLesson } from './tlessons';
import type { TMove } from '../tgames/types';
import { seeded } from '../tgames/types';
import { goFrom, groupAt, play as goPlay, type GoState } from '../tgames/go';
import { xPos, Xiangqi } from '../tgames/xiangqi';
import { Battleship, randomFleet, type BsState } from '../tgames/battleship';
import { Bobail } from '../tgames/african';
import type { PtState } from '../tgames/small';

// ---------------------------------------------------------------- utilidades
const cnt = (b: (number | null | string)[], p: number) => b.filter(x => x === p).length;
const cells = (rows: string[], map: Record<string, number | null> = { R: 0, B: 1, G: 2 }) => rows.join('').split('').map(ch => (ch in map ? map[ch] : null)) as any[];

// ---------------------------------------------------------------- jogo da velha
const ttt = (b: string): PtState => {
  const board = b.split('').map(c => (c === 'X' ? 0 : c === 'O' ? 1 : null)) as (0 | 1 | null)[];
  return { board, turn: 0, hand: [5 - cnt(board, 0), 5 - cnt(board, 1)], moves: 9 - cnt(board, null as any), quiet: 0 };
};
const tttWin = (b: (number | null)[]) => [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].some(l => l.every(i => b[i] === 0));

// ---------------------------------------------------------------- Go
const gi = (x: number, y: number, n: number) => y * n + x;
const libsAt = (s: GoState, x: number, y: number) => (s.board[gi(x, y, s.n)] === null ? 0 : groupAt(s.board, s.n, gi(x, y, s.n)).libs.size);
const captured = (p: GoState, n: GoState, k = 1) => n.caps[0] - p.caps[0] >= k;
const nbOf = (n: number, i: number) => [i - 1, i + 1, i - n, i + n].filter(j => j >= 0 && j < n * n && (Math.abs((j % n) - (i % n)) + Math.abs(Math.floor(j / n) - Math.floor(i / n)) === 1));
const at = (m: TMove) => (typeof m.at === 'number' ? (m.at as number) : -1);
const E7 = ['.......', '.......', '.......', '.......', '.......', '.......', '.......'];
const E9 = Array(9).fill('.........');
/** as brancas fogem do atari ocupando a última liberdade do grupo que contém (x,y) */
const extend = (x: number, y: number) => (s: GoState): TMove | null => {
  const i = gi(x, y, s.n); if (s.board[i] !== 1) return null;
  const g = groupAt(s.board, s.n, i); if (g.libs.size !== 1) return null;
  const l = [...g.libs][0]; return goPlay(s, l) ? { from: null, to: `p${l}`, at: l } : null;
};
const koStart = () => {
  const rows = ['.XO....', 'XO.O...', '.XO....', '.......', '....X..', '...XO..', '.......'];
  // as brancas acabaram de retomar o ko em B6: as pretas não podem recapturar em C6 agora
  return { ...goFrom(rows), ko: gi(2, 1, 7), last: gi(1, 1, 7) };
};
const ladder = () => goFrom(['.........', '.........', '..XX.....', '.XO......', '.........', '.........', '.........', '.........', '.........']);
const coord = (x: number, y: number, n: number) => 'ABCDEFGHJKLMNOPQRST'[x] + (n - y);

const GO: TLesson[] = [
  { id: 'pedras', title: 'Pedras e cruzamentos', summary: 'Onde as pedras ficam e como a partida começa.', steps: [
    { text: 'No Go, as pedras ficam nos cruzamentos das linhas, não dentro dos quadradinhos. Você joga com as pretas, que sempre começam. Coloque uma pedra no centro do tabuleiro.', setup: () => goFrom(E7), goal: (_p, _n, m) => at(m) === gi(3, 3, 7),
      wrong: (_p, _n, m) => at(m) !== gi(3, 3, 7) && 'Quase! O centro é o cruzamento bem no meio, marcado com um ponto.', success: 'Isso! Depois de colocada, a pedra nunca mais se move. Ela só sai do tabuleiro se for capturada.' },
    { text: 'As brancas responderam. Agora coloque uma pedra encostada na sua (em cima, embaixo ou do lado). Pedras vizinhas da mesma cor formam um grupo.', setup: () => { const s = goFrom(['.......', '.......', '.......', '...X...', '.....O.', '.......', '.......']); return s; },
      goal: (_p, _n, m) => nbOf(7, gi(3, 3, 7)).includes(at(m)), wrong: (_p, _n, m) => !nbOf(7, gi(3, 3, 7)).includes(at(m)) && 'Encoste na sua pedra pela linha (diagonal não conta como vizinha).', success: 'Agora as duas pedras formam um grupo e se defendem juntas.' },
  ] },
  { id: 'liberdades', title: 'Liberdades', summary: 'Os pontos vazios vizinhos mantêm as pedras vivas.', steps: [
    { text: 'As liberdades de uma pedra são os cruzamentos vazios ligados a ela pelas linhas. A pedra branca do centro tem 4 liberdades. Tire uma delas jogando encostado nela.', setup: () => goFrom(['.......', '.......', '.......', '...O...', '.......', '.......', '.......']),
      goal: (_p, _n, m) => nbOf(7, gi(3, 3, 7)).includes(at(m)), wrong: (_p, _n, m) => !nbOf(7, gi(3, 3, 7)).includes(at(m)) && 'Para tirar uma liberdade, a pedra precisa encostar na branca (em cima, embaixo ou do lado).', success: 'Agora ela tem 3 liberdades.' },
    { text: 'Essa pedra branca está cercada por três lados: sobrou só uma liberdade. Ocupe a última liberdade e capture!', setup: () => goFrom(['.......', '.......', '...X...', '..XO...', '...X...', '.......', '.......']),
      goal: (p, n) => captured(p, n), success: 'Capturada! Uma pedra sem nenhuma liberdade sai do tabuleiro e vira prisioneira.' },
  ] },
  { id: 'captura', title: 'Capturando na borda', summary: 'Nas bordas e cantos há menos liberdades.', steps: [
    { text: 'No canto uma pedra tem só 2 liberdades, e na borda, 3. A pedra branca do canto já perdeu uma. Capture-a!', setup: () => goFrom(['OX.....', ...E7.slice(1)]), goal: (p, n) => captured(p, n), success: 'Os cantos são perigosos para pedras sozinhas.' },
    { text: 'Grupos também são capturados juntos: as duas pedras brancas da borda dividem uma única liberdade. Capture as duas de uma vez!', setup: () => goFrom(['XOO....', '.XX....', ...E7.slice(2)]), goal: (p, n) => captured(p, n, 2), success: 'Duas de uma vez! O grupo inteiro cai quando perde a última liberdade.' },
  ] },
  { id: 'atari', title: 'Atari', summary: 'Ameaçar capturar e fugir da ameaça.', steps: [
    { text: 'Quando um grupo fica com uma liberdade só, dizemos que está em "atari" (ameaçado de captura). A pedra branca tem 2 liberdades. Dê atari nela!', setup: () => goFrom(['.......', '.......', '...X...', '..XO...', '.......', '.......', '.......']),
      goal: (_p, n) => n.board[gi(3, 3, 7)] === 1 && libsAt(n, 3, 3) === 1, wrong: (_p, n) => libsAt(n, 3, 3) !== 1 && 'Ainda sobraram 2 liberdades. Encoste na pedra branca.', success: 'Atari! Se as brancas não fugirem, você captura no próximo lance.' },
    { text: 'Agora é a SUA pedra que está em atari: só sobrou uma liberdade, embaixo dela. Fuja estendendo a pedra para ganhar liberdades!', setup: () => goFrom(['.......', '.......', '...O...', '..OXO..', '.......', '.......', '.......']),
      goal: (_p, n) => n.board[gi(3, 3, 7)] === 0 && libsAt(n, 3, 3) >= 3, wrong: (_p, n) => libsAt(n, 3, 3) < 3 && 'Sua pedra continua em perigo. Jogue na última liberdade dela para crescer o grupo.', success: 'Salva: o grupo agora tem 3 liberdades.' },
  ] },
  { id: 'grupos', title: 'Conectar e cortar', summary: 'Grupos fortes ficam ligados; grupos separados ficam fracos.', steps: [
    { text: 'Suas duas pedras estão na diagonal: ainda não são um grupo, e as brancas ameaçam separá-las. Conecte as duas!', setup: () => goFrom(['.......', '.......', '..XO...', '...X...', '.......', '.......', '.......']),
      goal: (_p, n) => n.board[gi(2, 2, 7)] === 0 && groupAt(n.board, 7, gi(2, 2, 7)).stones.includes(gi(3, 3, 7)), wrong: (_p, n) => !groupAt(n.board, 7, gi(2, 2, 7)).stones.includes(gi(3, 3, 7)) && 'As pedras ainda estão separadas. Jogue no ponto vazio que encosta nas duas.', success: 'Conectadas! Agora elas dividem todas as liberdades.' },
    { text: 'Agora o contrário: as duas pedras brancas querem se ligar pelo ponto entre elas. Ocupe esse ponto para cortar as brancas e ligar as suas.', setup: () => goFrom(['.......', '.......', '..O....', '.X.X...', '..O....', '.......', '.......']),
      goal: (_p, _n, m) => at(m) === gi(2, 3, 7), wrong: (_p, _n, m) => at(m) !== gi(2, 3, 7) && 'O ponto de corte fica exatamente entre as duas pedras brancas.', success: 'Corte! Grupos separados são mais fáceis de atacar.' },
  ] },
  { id: 'suicidio', title: 'Pontos proibidos', summary: 'Quando não dá para jogar (e quando dá!).', steps: [
    { text: 'É proibido jogar onde sua pedra ficaria sem liberdades (suicídio)… a não ser que a jogada capture algo! No canto, as duas pedras brancas têm só uma liberdade: o próprio canto. Jogue lá e capture as duas.', setup: () => goFrom(['.OX....', 'OX.....', 'X......', ...E7.slice(3)]),
      goal: (p, n) => captured(p, n, 2), success: 'Parecia suicídio, mas como captura, vale! Repare que onde a jogada é proibida não aparece marcador verde.' },
  ] },
  { id: 'ko', title: 'Ko', summary: 'A regra que impede a repetição infinita.', steps: [
    { text: 'Veja a pedra branca cercada no alto: ela tem uma liberdade só. Capture-a!', setup: () => goFrom(['.XO....', 'XO.O...', '.XO....', ...E7.slice(3)]), goal: (p, n) => captured(p, n),
      success: 'Capturou! Mas repare: sua pedra também ficou com uma liberdade só. Se as brancas pudessem retomar na hora, isso se repetiria para sempre. É o ko.' },
    { text: 'As brancas retomaram o ko. Pela regra, você NÃO pode recapturar imediatamente (sem marcador ali). Primeiro faça uma ameaça em outro lugar: dê atari na pedra branca de baixo.', setup: koStart,
      reply: extend(4, 5), hint: () => 'As brancas defenderam a ameaça. Agora o ko pode ser retomado!',
      goal: (p, n, m) => at(m) === gi(2, 1, 7) && captured(p, n),
      wrong: (p, n, m) => at(m) !== gi(2, 1, 7) && p.board[gi(4, 5, 7)] === 1 && groupAt(p.board, 7, gi(4, 5, 7)).libs.size === 2 && libsAt(n, 4, 5) !== 1 && 'Isso não ameaça nada. Dê atari na pedra branca de baixo (deixe-a com uma liberdade).',
      success: 'Retomou o ko! Essas ameaças em outro lugar se chamam "ameaças de ko".' },
  ] },
  { id: 'olhos', title: 'Olhos: vida e morte', summary: 'Com dois olhos, um grupo nunca morre.', steps: [
    { text: 'Um "olho" é um ponto vazio todo cercado pelo seu grupo. As brancas nunca podem jogar dentro de um olho sem morrer… a não ser que seja o último. Com DOIS olhos, o grupo vive para sempre. Seu grupo tem um espaço de 3 pontos no canto: jogue no meio dele para fazer dois olhos.', setup: () => goFrom([...E7.slice(0, 4), 'OOOOO..', 'XXXXO..', '...XO..']),
      goal: (_p, _n, m) => at(m) === gi(1, 6, 7), wrong: (_p, _n, m) => at(m) !== gi(1, 6, 7) && 'Esse lance não divide o espaço em dois. Qual ponto separa os três pontos vazios em dois olhos?', success: 'Dois olhos: grupo vivo para sempre!' },
    { text: 'Agora o inverso: o grupo branco tem o mesmo espaço de 3 pontos. Jogue no ponto vital para que ele nunca consiga fazer dois olhos.', setup: () => goFrom([...E7.slice(0, 4), 'XXXXX..', 'OOOOX..', '...OX..']),
      goal: (_p, _n, m) => at(m) === gi(1, 6, 7), wrong: (_p, _n, m) => at(m) !== gi(1, 6, 7) && 'Esse não é o ponto vital: as brancas ainda podem jogar no meio e fazer dois olhos.', success: 'Ponto vital ocupado: o grupo branco está morto.' },
  ] },
  { id: 'territorio', title: 'Território e contagem', summary: 'Como se decide quem venceu.', steps: [
    { text: 'No fim, conta-se a área: suas pedras + os pontos vazios cercados só por você. A fronteira preta tem um buraco em D4. Feche-a!', setup: () => goFrom(['...XO..', '...XO..', '...XO..', '....O..', '...XO..', '...XO..', '...XO..']),
      goal: (_p, _n, m) => at(m) === gi(3, 3, 7), wrong: (_p, _n, m) => at(m) !== gi(3, 3, 7) && `Procure o buraco na sua parede: ${coord(3, 3, 7)}.`,
      success: 'Fronteira fechada. Contando: pretas têm 28 pontos (7 pedras + 21 vazios). Brancas têm 21 + 7,5 de komi = 28,5. As brancas vencem por meio ponto! O komi compensa a vantagem de quem começa.' },
    { text: 'Antes de passar, capture as pedras mortas dentro do seu território: uma pedra branca sobrevivendo ali estragaria a contagem. Capture-a!', setup: () => goFrom(['...XO..', '...XO..', '.X.XO..', 'XO.XO..', '.X.XO..', '...XO..', '...XO..']),
      goal: (p, n) => captured(p, n), success: 'Território limpo. Quando os dois passam seguidos, a partida acaba e a contagem é feita automaticamente.' },
  ] },
  { id: 'escada', title: 'A escada', summary: 'Persiga uma pedra até a borda.', steps: [
    { text: 'A pedra branca tem 2 liberdades. Dê atari de um jeito que a fuga dela sempre termine em novo atari, em zigue-zague, até a borda. Dica: comece pelo ponto logo abaixo da pedra branca.', setup: ladder,
      reply: extend(2, 3), hint: () => 'As brancas fugiram. Dê atari de novo!',
      goal: (p, n) => captured(p, n), wrong: (_p, n) => n.board[gi(2, 3, 9)] === 1 && libsAt(n, 2, 3) !== 1 && 'Esse lance não é atari, e as brancas escapam com 3 liberdades. Recomece e escolha o outro lado.',
      success: 'Capturou na escada! Antes de começar uma escada, confira se não há pedras brancas no caminho: elas "quebram" a escada.' },
  ] },
  // ---------------- avançado
  { id: 'abertura', title: 'Abertura: cantos primeiro', summary: 'Cantos, depois lados, depois centro.', advanced: true, steps: [
    { text: 'No começo, o canto é o lugar mais fácil de fazer território: duas bordas já ajudam a cercar. Jogue numa das posições clássicas de canto (3ª ou 4ª linha a partir das duas bordas).', setup: () => goFrom(E9),
      goal: (_p, _n, m) => { const i = at(m), x = i % 9, y = Math.floor(i / 9); return [2, 3, 5, 6].includes(x) && [2, 3, 5, 6].includes(y); },
      wrong: (_p, _n, m) => { const i = at(m), x = i % 9, y = Math.floor(i / 9); return ![2, 3, 5, 6].includes(x) || ![2, 3, 5, 6].includes(y) ? (Math.min(x, y, 8 - x, 8 - y) <= 1 ? 'Muito perto da borda: a pedra fica baixa e faz pouco território.' : 'No começo, prefira um canto: 3ª ou 4ª linha a partir das duas bordas.') : false; },
      success: 'Boa! Regra de ouro: cantos, depois lados, depois centro.' },
  ] },
  { id: 'corte', title: 'Cortando a diagonal', summary: 'Encontre o ponto fraco do adversário.', advanced: true, steps: [
    { text: 'Duas pedras na diagonal têm dois pontos de corte. Você já ocupa um deles. Ocupe o outro e as pedras brancas ficam separadas para sempre.', setup: () => goFrom(['.........', '.........', '.........', '...O.....', '...XO....', '.........', '.........', '.........', '.........']),
      goal: (_p, _n, m) => at(m) === gi(4, 3, 9), wrong: (_p, _n, m) => at(m) !== gi(4, 3, 9) && 'O outro ponto de corte é o que encosta nas duas pedras brancas.', success: 'Cortou! Agora são dois grupos brancos fracos para atacar.' },
  ] },
  { id: 'prioridade', title: 'O lance maior', summary: 'Salve o grupo grande antes de pegar migalhas.', advanced: true, steps: [
    { text: 'Duas coisas acontecem ao mesmo tempo: seu grupo de 4 pedras está em atari, e você pode capturar uma pedra branca sozinha lá embaixo. Qual é o lance maior?', setup: () => goFrom(['.........', '..OOOO...', '.OXXXXO..', '..OOO....', '.........', '......X..', '.....XOX.', '.........', '.........']),
      goal: (_p, n) => n.board[gi(2, 2, 9)] === 0 && libsAt(n, 2, 2) >= 2, wrong: (_p, n) => libsAt(n, 2, 2) < 2 && 'Você ganharia 1 pedra, mas perderia 4! Salve o grupo estendendo pela última liberdade.',
      success: 'Exato: salvar 4 pedras vale muito mais que capturar 1. Sempre compare o tamanho dos lances.' },
  ] },
  { id: 'corrida', title: 'Corrida de liberdades', summary: 'Quando dois grupos se cercam, conte as liberdades.', advanced: true, steps: [
    { text: 'Seu grupo e o grupo branco do alto estão presos um no outro: cada um tem 2 liberdades. Quem tirar as liberdades do outro primeiro vence a corrida. Reduza as liberdades das brancas pelo lado de fora (sem tirar as suas!).', setup: () => goFrom(['.XO....', '.XO....', 'OOXX...', ...E7.slice(3)]),
      reply: (s: GoState) => { for (const [x, y] of [[0, 0], [0, 1]]) { const i = gi(x, y, 7); if (s.board[i] === null && goPlay(s, i)) return { from: null, to: `p${i}`, at: i }; } return null; },
      hint: () => 'As brancas tiraram uma liberdade sua. Quem está na frente da corrida?',
      goal: (_p, n) => n.caps[0] >= 2, wrong: (_p, n) => n.board[gi(1, 0, 7)] === 0 && libsAt(n, 1, 0) < 2 && n.board[gi(2, 0, 7)] === 1 ? 'Você tirou uma liberdade sua! Assim as brancas ganham a corrida.' : false,
      success: 'Venceu a corrida por um lance! Contar liberdades antes de agir é o segredo das lutas no Go.' },
  ] },
];

// ---------------------------------------------------------------- Xiangqi
const XQ: TLesson[] = [
  { id: 'palacio', title: 'O general e o palácio', summary: 'O general não sai do palácio.', steps: [
    { text: 'O general (帥) anda um ponto na horizontal ou vertical, sempre dentro do palácio (o quadrado com o X). Um soldado preto invadiu o palácio. Capture-o com o general!', setup: () => xPos({ rK: ['e2'], bK: ['f10'], bP: ['d2'] }), goal: (_p, n) => !n.board.includes('bP'), success: 'Capturado! E lembre: os dois generais nunca podem se encarar na mesma coluna sem nada no meio.' },
  ] },
  { id: 'canhao', title: 'O canhão', summary: 'Anda como o carro, mas captura saltando.', steps: [
    { text: 'O canhão (炮) anda como o carro, mas para capturar ele precisa saltar exatamente UMA peça no caminho (a "plataforma"). Use o soldado como plataforma e capture o cavalo preto!', setup: () => xPos({ rK: ['e1'], bK: ['d10'], rC: ['b3'], rP: ['b6'], bH: ['b9'] }),
      goal: (_p, n) => !n.board.includes('bH'), success: 'Bum! Sem a plataforma no meio, o canhão não conseguiria capturar.' },
  ] },
  { id: 'cavalo', title: 'A perna do cavalo', summary: 'O cavalo pode ser bloqueado.', steps: [
    { text: 'O cavalo (傌) anda um ponto reto e depois um na diagonal. Se o ponto reto estiver ocupado, a "perna" fica presa e ele não passa. Para a direita a perna está presa pelo soldado; capture a peça que o cavalo alcança!', setup: () => xPos({ rK: ['e1'], bK: ['d10'], rH: ['e4'], rP: ['f4'], bR: ['g5'], bC: ['f6'] }),
      goal: (_p, n) => !n.board.includes('bC'), success: 'Isso! Diferente do xadrez, o cavalo chinês pode ser bloqueado.' },
  ] },
  { id: 'soldado', title: 'O soldado atravessa o rio', summary: 'Depois do rio, também anda para os lados.', steps: [
    { text: 'O soldado (兵) só anda para a frente, um ponto. Depois de atravessar o rio, ele ganha o direito de andar para os lados também. Capture o cavalo ao lado!', setup: () => xPos({ rK: ['e1'], bK: ['d10'], rP: ['e6'], bH: ['d6'] }),
      goal: (_p, n) => !n.board.includes('bH'), success: 'Soldado valente! Ele nunca volta para trás.' },
  ] },
  { id: 'mate', title: 'Xeque-mate com dois carros', summary: 'Feche as saídas do general.', steps: [
    { text: 'O carro (俥) anda quantos pontos quiser em linha reta. Um carro já controla a fileira 9. Use o outro para dar xeque-mate no general preto!', setup: () => xPos({ rK: ['e1'], bK: ['d10'], rR: ['a9', 'h1'] }),
      goal: (_p, n) => n.turn === 1 && !legalAny(n), success: 'Xeque-mate! O general não tem para onde ir.' },
  ] },
];
const legalAny = (s: any) => Xiangqi.legalMoves(s).length > 0;

// ---------------------------------------------------------------- batalha naval
const enemy = [[0, 1, 2, 3, 4], [29, 39, 49, 59], [71, 72, 73], [77, 78, 79], [44, 45]];
const huntState = (): BsState => ({ ships: [randomFleet(seeded(5)), enemy.map(x => x.slice())], shots: [[44], [99]], ready: [true, true], turn: 0, last: null });
const missShot = (s: BsState): TMove | null => {
  const mine = new Set(s.ships[0].flat()), fired = new Set(s.shots[1]);
  for (let c = 99; c >= 0; c--) if (!mine.has(c) && !fired.has(c)) return { from: null, to: `t${c}`, shot: c };
  return null;
};
const BS: TLesson[] = [
  { id: 'frota', title: 'Montando a frota', summary: 'Sorteie e confirme a posição dos navios.', steps: [
    { text: 'À esquerda fica a sua frota: porta-aviões (5), encouraçado (4), dois cruzadores (3) e submarino (2). Os navios nunca se encostam. Sorteie outra posição se quiser e depois toque em "Frota pronta!".', setup: () => Battleship.init(2, seeded(3)), goal: (_p, _n, m) => m.action === 'pass', success: 'Frota pronta! Agora os tiros vão no mar inimigo, à direita.' },
  ] },
  { id: 'cacar', title: 'Caçando um navio', summary: 'Depois de um acerto, procure ao redor.', steps: [
    { text: 'Você já acertou fogo na casa E5. Os navios ficam em linha reta: atire nas casas vizinhas (em cima, embaixo ou dos lados) até afundá-lo!', setup: huntState, reply: missShot, hint: () => 'O rival atirou e errou. Sua vez de novo!',
      goal: (_p, n) => n.last?.p === 0 && n.last.sunk === 2, success: 'Afundou o submarino! Dica: casas em volta de um navio afundado sempre são água.' },
  ] },
];

// ---------------------------------------------------------------- jogos africanos
const bob = (rows: string[], phase: 'bobail' | 'piece') => ({ board: cells(rows), turn: 0 as const, phase, moves: 10 });
const seega = (rows: string[]) => ({ board: cells(rows), turn: 0 as const, hand: [0, 0] as [number, number], placed: 0, quiet: 0, passes: 0 });
const dara = (rows: string[], hand: [number, number] = [0, 0]) => ({ board: cells(rows), turn: 0 as const, hand, removing: false, quiet: 0 });
const jump = (board: (number | null)[], reserve: [number, number] = [0, 0]) => ({ board, turn: 0 as const, reserve, chain: null, quiet: 0 });
const pt = (board: (number | null)[], hand: [number, number] = [0, 0]): PtState => ({ board: board as any, turn: 0, hand, moves: 6, quiet: 0 });
const mor = (red: number[], black: number[]) => { const b: (0 | 1 | null)[] = Array(24).fill(null); red.forEach(i => (b[i] = 0)); black.forEach(i => (b[i] = 1)); return { board: b, toPlace: [0, 0] as [number, number], turn: 0 as const, removing: false, quiet: 0 }; };
const KH0 = cells(['.....', '.....', 'RB.B.', '.....', '....B']);
const GU0: (number | null)[] = Array(19).fill(null); GU0[14] = 0; GU0[11] = 1; GU0[2] = 1; GU0[16] = 0; GU0[9] = 1; GU0[18] = 0;
const blacks = (b: any[]) => cnt(b, 1);

const AFRICA: Record<string, TLesson[]> = {
  bobail: [
    { id: 'turno', title: 'Os dois passos da vez', summary: 'Primeiro o Bobail, depois uma peça sua.', steps: [
      { text: 'No Bobail, cada vez tem dois passos: mover o Bobail (a peça dourada) uma casa e depois deslizar uma peça sua. Só no primeiro lance da partida as vermelhas pulam o Bobail. Deslize uma peça: ela anda em linha reta até bater em algo.', setup: () => Bobail.init(2, seeded(1)), goal: (_p, n) => n.phase === 'bobail', success: 'Viu? A peça sempre anda o máximo possível.' },
      { text: 'Você vence levando o Bobail até a SUA fileira (a de cima). Ele está pertinho: mova-o!', setup: () => bob(['.R.R.', '..G..', 'R...R', '.....', 'BBBBB'], 'bobail'), goal: (_p, n) => Bobail.result(n)?.winner === 0, success: 'Vitória! O Bobail chegou em casa.' },
    ] },
    { id: 'bloqueio', title: 'Prendendo o Bobail', summary: 'Deixe o adversário sem poder mover o Bobail.', steps: [
      { text: 'Outra forma de vencer: deixar o Bobail sem nenhuma casa livre quando for a vez do adversário movê-lo. Só falta fechar uma casa ao lado dele. Deslize a peça certa!', setup: () => bob(['.R.R.', 'RR...', 'G...R', 'BB...', '..BBB'], 'piece'), goal: (_p, n) => Bobail.result(n)?.winner === 0, success: 'Bobail cercado: as pretas não podem jogar e perdem.' },
    ] },
  ],
  seega: [
    { id: 'sanduiche', title: 'Captura em sanduíche', summary: 'Prenda a peça entre duas suas.', steps: [
      { text: 'No Seega você captura prendendo uma peça adversária entre a peça que você MOVEU e outra sua, na mesma linha. Mova uma peça para prender a preta do canto!', setup: () => seega(['RB...', '..R..', '.....', '...B.', '....B']), goal: (p, n) => blacks(n.board) < blacks(p.board), success: 'Capturada! Só vale quando é você quem fecha o sanduíche.' },
      { text: 'Um único lance pode capturar mais de uma peça. Ache o lance que prende DUAS de uma vez!', setup: () => seega(['..R..', 'RB.BR', '.....', '.B...', '....B']), goal: (p, n) => blacks(p.board) - blacks(n.board) >= 2, success: 'Dupla! A casa central é a única onde uma peça nunca é capturada.' },
    ] },
  ],
  dara: [
    { id: 'colocacao', title: 'Colocação', summary: 'Na colocação, três em linha é proibido.', steps: [
      { text: 'No Dara, primeiro todos colocam as 12 peças. Nessa fase é proibido formar três em linha: repare que a casa ao lado das suas duas peças não tem marcador. Coloque uma peça em qualquer outra casa.', setup: () => dara(['RR....', '......', '..B...', '......', '...B..'], [10, 10]), goal: (_p, _n, m) => typeof m.place === 'number' },
    ] },
    { id: 'linha', title: 'Três certinho', summary: 'Linha de exatamente três remove uma peça.', steps: [
      { text: 'Depois da colocação, mova uma casa na horizontal ou vertical. Formar uma linha de EXATAMENTE três dá direito a remover uma peça adversária (quatro não vale!). Forme a linha e remova uma preta.', setup: () => dara(['RR.B..', '..R...', 'B.....', '...B..', 'B....B']), goal: (p, n) => blacks(n.board) < blacks(p.board), success: 'Linha de três e uma peça a menos para as pretas!' },
    ] },
  ],
  yote: [
    { id: 'captura', title: 'Captura dupla', summary: 'Salte e ainda remova outra peça.', steps: [
      { text: 'No Yoté você pode colocar uma peça da mão, mover uma casa ou capturar saltando. E cada captura ainda dá direito a remover OUTRA peça adversária! Salte a peça preta e depois escolha mais uma para remover.', setup: () => dara(['......', '..RB..', '......', '...B..', 'B.....'], [3, 3]), goal: (_p, n) => blacks(n.board) + n.hand[1] <= 4 && !n.removing, success: 'Duas peças de uma vez! Por isso guardar peças na mão é uma reserva valiosa.' },
    ] },
  ],
  kharbaga: [
    { id: 'salto', title: 'Captura em sequência', summary: 'Salte, e salte de novo.', steps: [
      { text: 'No Kharbaga, as peças andam para a frente ou para os lados, mas capturam em qualquer direção, saltando. Capturar é obrigatório e a sequência continua enquanto der. Capture as duas peças pretas da fileira!', setup: () => jump(KH0.slice()), goal: (_p, n) => blacks(n.board) <= blacks(KH0) - 2, success: 'Sequência perfeita!' },
    ] },
  ],
  gulugufe: [
    { id: 'borboleta', title: 'Voo da borboleta', summary: 'Capture atravessando o centro.', steps: [
      { text: 'Cada lado começa numa asa da borboleta. Capture saltando sobre uma peça vizinha ao longo das linhas. Atravesse o centro capturando duas peças pretas em sequência!', setup: () => jump(GU0.slice()), goal: (_p, n) => blacks(n.board) <= blacks(GU0) - 2, success: 'Voou de uma asa à outra!' },
    ] },
  ],
  queah: [
    { id: 'reserva', title: 'Peças de reserva', summary: 'Com menos de 4 no tabuleiro, entre com reforços.', steps: [
      { text: 'No Queah cada um tem 4 peças no tabuleiro e 6 na reserva. Quando tiver menos de 4 no tabuleiro, pode colocar uma da reserva. Toque na sua bandeja (à esquerda) e depois num ponto vazio.', setup: () => jump([0, 0, null, 0, null, null, null, null, null, 1, 1, 1, 1], [6, 6]), goal: (_p, _n, m) => typeof m.place === 'number', success: 'Reforço em campo!' },
      { text: 'Para capturar, salte uma peça vizinha caindo no ponto vazio logo atrás. Capture!', setup: () => jump([0, 0, 0, 0, null, null, 1, null, null, 1, null, 1, 1], [6, 6]), goal: (p, n) => blacks(n.board) < blacks(p.board), success: 'Capturada! Lembre: capturar é obrigatório.' },
    ] },
  ],
  shisima: [
    { id: 'centro', title: 'O centro decide', summary: 'Toda linha vencedora passa pelo centro.', steps: [
      { text: 'No Shisima, vence quem alinhar três peças passando pelo centro (ponta – centro – ponta oposta). Você tem duas pontas opostas. Leve uma peça ao centro!', setup: () => pt([0, 1, null, 0, 0, null, 1, 1, null]), goal: (_p, n) => !!winLine(n.board, [0, 1, 2, 3].map(k => [k, 8, k + 4])), success: 'Shisima! Quem controla o centro controla o jogo.' },
    ] },
  ],
  yematatu: [
    { id: 'triangulo', title: 'Colocar e mover', summary: 'Três em linha no triângulo.', steps: [
      { text: 'No Yematatu, cada um coloca 3 peças e depois as move pelas linhas. Vence quem fizer três em linha. Coloque sua última peça completando uma linha!', setup: () => pt([0, 0, 1, 1, null, null, null], [1, 1]), goal: (_p, n) => !!winLine(n.board, [[0, 1, 4], [0, 3, 6], [4, 5, 6], [0, 2, 5], [1, 2, 3]]), success: 'Linha feita!' },
      { text: 'Agora todas as peças estão no tabuleiro. Mova uma peça para um ponto vizinho e complete uma linha.', setup: () => pt([0, 1, 0, 1, 1, null, 0]), goal: (_p, n) => !!winLine(n.board, [[0, 1, 4], [0, 3, 6], [4, 5, 6], [0, 2, 5], [1, 2, 3]]), success: 'Vitória no triângulo!' },
    ] },
  ],
  morabaraba: [
    { id: 'diagonal', title: 'Moinho na diagonal', summary: 'No Morabaraba, as diagonais também formam moinhos.', steps: [
      { text: 'O Morabaraba é a trilha da África do Sul, com 12 peças e diagonais nos cantos. Três em linha formam um "moinho" (também na diagonal!) e removem uma peça adversária. Forme um moinho na diagonal do canto e remova uma peça preta.', setup: () => mor([0, 8, 17, 3], [5, 12, 21, 22]), goal: (p, n) => blacks(n.board) < blacks(p.board), success: 'Moinho! Na trilha comum essa diagonal não valeria.' },
    ] },
  ],
};
const winLine = (b: (number | null)[], lines: number[][]) => lines.find(l => l.every(i => b[i] === 0));

const TTT: TLesson[] = [
  { id: 'linha', title: 'Três em linha', summary: 'Ganhe e bloqueie.', steps: [
    { text: 'Você é o X. Vence quem fizer três em linha: na horizontal, vertical ou diagonal. Complete a sua linha!', setup: () => ttt('XX.OO....'), goal: (_p, n) => tttWin(n.board), success: 'Três em linha!' },
    { text: 'Agora o O ameaça completar a linha do meio. Bloqueie!', setup: () => ttt('X..OO...X'), goal: (_p, n) => n.board[5] === 0, wrong: (_p, n) => n.board[5] !== 0 && 'O O ia completar a linha do meio. Sempre olhe as ameaças do adversário antes de atacar.', success: 'Bloqueado! Antes de atacar, sempre confira as ameaças do outro.' },
  ] },
  { id: 'garfo', title: 'O garfo', summary: 'Duas ameaças de uma vez.', steps: [
    { text: 'O O ameaça a diagonal. Bloqueie, e repare que esse mesmo lance cria DUAS ameaças suas. O O só consegue bloquear uma!', setup: () => ttt('X.O.O...X'), goal: (_p, n) => n.board[6] === 0, wrong: (_p, n) => n.board[6] !== 0 && 'O O completaria a diagonal. Bloqueie no canto de baixo.', success: 'Garfo! Duas ameaças ao mesmo tempo: na próxima você vence.' },
  ] },
];

export const TLESSONS2 = { tictactoe: TTT, xiangqi: XQ, battleship: BS, go: GO, ...AFRICA } as Record<string, TLesson[]>;
