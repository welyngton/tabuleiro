import { h } from '../ui/dom';
import { sfx } from '../ui/sound';
import { pieceSVG, svgDataUri } from '../art/pieces';
import type { Color, GameEngine, GameKind, MoveInfo } from '../games/types';
import { auth, db, online } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { LESSONS } from '../content/lessons';
import type { AnyKind } from './factory';
import { isTKind } from '../tgames/types';
import { kindIconSrc } from '../tgames/meta';

export interface Achievement { id: string; game: AnyKind; title: string; desc: string; icon: string }
export const ACHIEVEMENTS: Achievement[] = [
  // xadrez
  { id: 'c_first', game: 'chess', title: 'Estreia', desc: 'Termine sua primeira partida de xadrez.', icon: 'p' },
  { id: 'c_win_ai', game: 'chess', title: 'Primeira vitória', desc: 'Vença o computador em qualquer nível.', icon: 'k' },
  { id: 'c_win_medium', game: 'chess', title: 'Subindo de nível', desc: 'Vença o computador no nível Médio.', icon: 'b' },
  { id: 'c_win_hard', game: 'chess', title: 'Mestre das máquinas', desc: 'Vença o computador no nível Difícil.', icon: 'q' },
  { id: 'c_castle', game: 'chess', title: 'Rei protegido', desc: 'Faça um roque.', icon: 'r' },
  { id: 'c_enpassant', game: 'chess', title: 'De passagem', desc: 'Capture en passant.', icon: 'p' },
  { id: 'c_promote', game: 'chess', title: 'Coroação', desc: 'Promova um peão.', icon: 'q' },
  { id: 'c_knight_mate', game: 'chess', title: 'Cavaleiro fatal', desc: 'Dê xeque-mate com um cavalo.', icon: 'n' },
  { id: 'c_fast_win', game: 'chess', title: 'Relâmpago', desc: 'Vença em até 25 lances.', icon: 'b' },
  { id: 'c_flag', game: 'chess', title: 'Contra o relógio', desc: 'Vença por tempo esgotado.', icon: 'k' },
  { id: 'c_hunter', game: 'chess', title: 'Caçador', desc: 'Vença uma partida com acréscimo por captura.', icon: 'n' },
  { id: 'c_online_win', game: 'chess', title: 'Vitória online', desc: 'Vença uma partida online.', icon: 'k' },
  { id: 'c_online_5', game: 'chess', title: 'Competidor', desc: 'Vença 5 partidas online.', icon: 'q' },
  { id: 'c_lessons', game: 'chess', title: 'Aluno dedicado', desc: 'Conclua todas as lições de xadrez.', icon: 'p' },
  // damas
  { id: 'd_first', game: 'checkers', title: 'Estreia', desc: 'Termine sua primeira partida de damas.', icon: 'm' },
  { id: 'd_win_ai', game: 'checkers', title: 'Primeira vitória', desc: 'Vença o computador em qualquer nível.', icon: 'm' },
  { id: 'd_win_medium', game: 'checkers', title: 'Subindo de nível', desc: 'Vença o computador no nível Médio.', icon: 'K' },
  { id: 'd_win_hard', game: 'checkers', title: 'Mestre das máquinas', desc: 'Vença o computador no nível Difícil.', icon: 'K' },
  { id: 'd_king', game: 'checkers', title: 'Dama!', desc: 'Promova uma pedra a dama.', icon: 'K' },
  { id: 'd_kings3', game: 'checkers', title: 'Realeza', desc: 'Tenha 3 damas ao mesmo tempo.', icon: 'K' },
  { id: 'd_double', game: 'checkers', title: 'Golpe duplo', desc: 'Capture 2 peças num só lance.', icon: 'm' },
  { id: 'd_triple', game: 'checkers', title: 'Varredura', desc: 'Capture 3 ou mais peças num só lance.', icon: 'K' },
  { id: 'd_flawless', game: 'checkers', title: 'Partida perfeita', desc: 'Vença sem perder nenhuma peça.', icon: 'K' },
  { id: 'd_online_win', game: 'checkers', title: 'Vitória online', desc: 'Vença uma partida online.', icon: 'm' },
  { id: 'd_online_5', game: 'checkers', title: 'Competidor', desc: 'Vença 5 partidas online.', icon: 'K' },
  { id: 'd_lessons', game: 'checkers', title: 'Aluno dedicado', desc: 'Conclua todas as lições de damas.', icon: 'm' },
  // ludo
  { id: 'l_first', game: 'ludo', title: 'Estreia', desc: 'Termine sua primeira partida de Ludo.', icon: '' },
  { id: 'l_win_ai', game: 'ludo', title: 'Primeira vitória', desc: 'Vença o computador no Ludo.', icon: '' },
  { id: 'l_win_hard', game: 'ludo', title: 'Rei da corrida', desc: 'Vença 3 computadores no nível Difícil.', icon: '' },
  { id: 'l_capture', game: 'ludo', title: 'De volta pra base!', desc: 'Capture um peão adversário.', icon: '' },
  { id: 'l_capture3', game: 'ludo', title: 'Implacável', desc: 'Capture 3 peões numa mesma partida.', icon: '' },
  { id: 'l_online_win', game: 'ludo', title: 'Vitória online', desc: 'Vença uma partida de Ludo online.', icon: '' },
  { id: 'l_lessons', game: 'ludo', title: 'Aluno dedicado', desc: 'Conclua todas as lições de Ludo.', icon: '' },
  // gamão
  { id: 'g_first', game: 'backgammon', title: 'Estreia', desc: 'Termine sua primeira partida de gamão.', icon: '' },
  { id: 'g_win_ai', game: 'backgammon', title: 'Primeira vitória', desc: 'Vença o computador no gamão.', icon: '' },
  { id: 'g_win_hard', game: 'backgammon', title: 'Mestre dos dados', desc: 'Vença o computador no nível Difícil.', icon: '' },
  { id: 'g_hit', game: 'backgammon', title: 'Pedra na barra', desc: 'Acerte uma pedra solitária do adversário.', icon: '' },
  { id: 'g_gammon', game: 'backgammon', title: 'Gamão!', desc: 'Vença antes de o adversário retirar qualquer pedra.', icon: '' },
  { id: 'g_online_win', game: 'backgammon', title: 'Vitória online', desc: 'Vença uma partida de gamão online.', icon: '' },
  { id: 'g_lessons', game: 'backgammon', title: 'Aluno dedicado', desc: 'Conclua todas as lições de gamão.', icon: '' },
  // dominó
  { id: 'o_first', game: 'domino', title: 'Estreia', desc: 'Termine sua primeira partida de dominó.', icon: '' },
  { id: 'o_win_ai', game: 'domino', title: 'Bati!', desc: 'Vença o computador no dominó.', icon: '' },
  { id: 'o_win_hard', game: 'domino', title: 'Mesa de bar', desc: 'Vença o computador no nível Difícil.', icon: '' },
  { id: 'o_double', game: 'domino', title: 'Carroção', desc: 'Jogue a carroça de seis.', icon: '' },
  { id: 'o_points', game: 'domino', title: 'Lavada', desc: 'Vença marcando 20 pontos ou mais.', icon: '' },
  { id: 'o_online_win', game: 'domino', title: 'Vitória online', desc: 'Vença uma partida de dominó online.', icon: '' },
  { id: 'o_lessons', game: 'domino', title: 'Aluno dedicado', desc: 'Conclua todas as lições de dominó.', icon: '' },
  // trilha
  { id: 't_first', game: 'morris', title: 'Estreia', desc: 'Termine sua primeira partida de trilha.', icon: '' },
  { id: 't_win_ai', game: 'morris', title: 'Primeira vitória', desc: 'Vença o computador na trilha.', icon: '' },
  { id: 't_win_hard', game: 'morris', title: 'Estrategista', desc: 'Vença o computador no nível Difícil.', icon: '' },
  { id: 't_mill', game: 'morris', title: 'Trilha!', desc: 'Forme sua primeira trilha.', icon: '' },
  { id: 't_flawless', game: 'morris', title: 'Muralha', desc: 'Vença perdendo no máximo 2 peças.', icon: '' },
  { id: 't_online_win', game: 'morris', title: 'Vitória online', desc: 'Vença uma partida de trilha online.', icon: '' },
  { id: 't_lessons', game: 'morris', title: 'Aluno dedicado', desc: 'Conclua todas as lições de trilha.', icon: '' },
  // resta um
  { id: 'r_first', game: 'peg', title: 'Estreia', desc: 'Termine sua primeira partida de Resta Um.', icon: '' },
  { id: 'r_five', game: 'peg', title: 'Quase lá', desc: 'Termine com 5 pinos ou menos.', icon: '' },
  { id: 'r_two', game: 'peg', title: 'Por um triz', desc: 'Termine com 2 pinos ou menos.', icon: '' },
  { id: 'r_one', game: 'peg', title: 'Resta um!', desc: 'Termine com um único pino.', icon: '' },
  { id: 'r_center', game: 'peg', title: 'Na mosca', desc: 'Termine com um único pino no centro.', icon: '' },
  { id: 'r_fast', game: 'peg', title: 'Mente rápida', desc: 'Faça resta um em menos de 5 minutos.', icon: '' },
  { id: 'r_lessons', game: 'peg', title: 'Aluno dedicado', desc: 'Conclua todas as lições de Resta Um.', icon: '' },
  // ---- novos jogos ----
  { id: 'v_draw_hard', game: 'tictactoe', title: 'Muralha', desc: 'Empate (ou vença!) contra o computador no nível Difícil.', icon: '' },
  { id: 'x_check', game: 'xiangqi', title: 'Xeque no palácio', desc: 'Dê um xeque no general adversário.', icon: '' },
  { id: 'x_cannon', game: 'xiangqi', title: 'Bala de canhão', desc: 'Capture uma peça com o canhão.', icon: '' },
  { id: 'n_sink', game: 'battleship', title: 'Afundou!', desc: 'Afunde um navio inimigo.', icon: '' },
  { id: 'n_flawless', game: 'battleship', title: 'Frota intacta', desc: 'Vença sem perder nenhum navio.', icon: '' },
  { id: 'go_capture', game: 'go', title: 'Primeira captura', desc: 'Capture pedras adversárias no Go.', icon: '' },
  { id: 'go_big', game: 'go', title: 'Tabuleiro grande', desc: 'Termine uma partida de Go no 19x19.', icon: '' },
  { id: 'go_advanced', game: 'go', title: 'Estrategista', desc: 'Conclua as lições avançadas de Go.', icon: '' },
  { id: 'bobail_lock', game: 'bobail', title: 'Encurralado', desc: 'Vença deixando o Bobail sem saída.', icon: '' },
  { id: 'kharbaga_chain', game: 'kharbaga', title: 'Salto triplo', desc: 'Capture 3 peças numa única sequência.', icon: '' },
  { id: 'gulugufe_chain', game: 'gulugufe', title: 'Voo da borboleta', desc: 'Capture 2 peças numa única sequência.', icon: '' },
  { id: 'morabaraba_mill', game: 'morabaraba', title: 'Moinho', desc: 'Forme seu primeiro moinho.', icon: '' },
  { id: 'dara_line', game: 'dara', title: 'Três certinho', desc: 'Forme uma linha de exatamente três.', icon: '' },
  { id: 'af_explorer', game: 'bobail', title: 'Volta pela África', desc: 'Termine uma partida de cada um dos 10 jogos africanos.', icon: '' },
];
const NEWK: [AnyKind, string, string][] = [['tictactoe', 'v_', 'Jogo da Velha'], ['xiangqi', 'x_', 'Xadrez Chinês'], ['battleship', 'n_', 'Batalha Naval'], ['go', 'go_', 'Go'],
  ['bobail', 'bobail_', 'Bobail'], ['queah', 'queah_', 'Queah'], ['dara', 'dara_', 'Dara'], ['seega', 'seega_', 'Seega'], ['kharbaga', 'kharbaga_', 'Kharbaga'],
  ['shisima', 'shisima_', 'Shisima'], ['yematatu', 'yematatu_', 'Yematatu'], ['morabaraba', 'morabaraba_', 'Morabaraba'], ['gulugufe', 'gulugufe_', 'Gulugufe'], ['yote', 'yote_', 'Yoté']];
for (const [game, p, name] of NEWK) ACHIEVEMENTS.push(
  { id: p + 'first', game, title: 'Estreia', desc: `Termine sua primeira partida de ${name}.`, icon: '' },
  { id: p + 'win_ai', game, title: 'Primeira vitória', desc: `Vença o computador no ${name}.`, icon: '' },
  { id: p + 'win_hard', game, title: 'Mestre das máquinas', desc: `Vença o computador no nível Difícil no ${name}.`, icon: '' },
  { id: p + 'online_win', game, title: 'Vitória online', desc: `Vença uma partida online de ${name}.`, icon: '' },
  { id: p + 'lessons', game, title: 'Aluno dedicado', desc: `Conclua todas as lições de ${name}.`, icon: '' });

const KEY = 'tab.ach';
export const unlocked = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = (m: Record<string, string>) => localStorage.setItem(KEY, JSON.stringify(m));

async function pushRemote(m: Record<string, string>) {
  if (!online || !auth.currentUser) return;
  try { await setDoc(doc(db, 'users', auth.currentUser.uid), { achievements: m }, { merge: true }); } catch { /* offline */ }
}
/** junta conquistas salvas na conta com as deste aparelho */
export async function syncAchievements() {
  if (!online || !auth.currentUser) return;
  try {
    const remote = (await getDoc(doc(db, 'users', auth.currentUser.uid))).data()?.achievements || {};
    const merged = { ...remote, ...unlocked() };
    save(merged);
    if (Object.keys(merged).length !== Object.keys(remote).length) await pushRemote(merged);
  } catch { /* ignora */ }
}

let queue: Achievement[] = [];
let showing = false;
function showNext() {
  const a = queue.shift();
  if (!a) { showing = false; return; }
  showing = true;
  setTimeout(() => sfx.success(), 100);
  const el = h('div', { class: 'ach-toast' }, medal(a, true, 52), h('div', null, h('div', { class: 'small muted', style: { fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.06em' } }, 'Conquista desbloqueada'), h('div', { class: 'pname' }, a.title), h('div', { class: 'small muted' }, a.desc)));
  document.body.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); showNext(); }, 400); }, 3200);
}
export function unlock(id: string) {
  const m = unlocked();
  if (m[id]) return;
  const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return;
  m[id] = new Date().toISOString(); save(m); pushRemote(m);
  queue.push(a);
  if (!showing) { showing = true; setTimeout(showNext, 900); }
}
export function medal(a: Achievement, on: boolean, size = 64) {
  return h('div', { class: 'medal' + (on ? ' on' : ''), style: { width: size + 'px', height: size + 'px' } },
    h('img', { src: isTKind(a.game) ? kindIconSrc(a.game, on) : svgDataUri(pieceSVG(a.icon, on ? 'w' : 'b', 96)), alt: '', style: isTKind(a.game) && !on ? { filter: 'grayscale(1) brightness(.6)' } : null }));
}

// ---------- gatilhos ----------
const P = (k: GameKind) => (k === 'chess' ? 'c_' : 'd_');
export function onMove(e: GameEngine, info: MoveInfo, mine: boolean) {
  if (!mine) return;
  if (e.kind === 'chess') {
    if (info.notation.startsWith('O-O')) unlock('c_castle');
    if (info.promotion) unlock('c_promote');
    if (info.captures.length && info.captures[0] !== info.to) unlock('c_enpassant');
    if (info.notation.startsWith('N') && info.notation.endsWith('#')) unlock('c_knight_mate');
  } else {
    if (info.promotion) unlock('d_king');
    if (info.captures.length >= 2) unlock('d_double');
    if (info.captures.length >= 3) unlock('d_triple');
    const color = e.turn() === 'w' ? 'b' : 'w'; // quem acabou de jogar
    const kings = e.board().flat().filter(p => p && p.color === color && p.type === 'k').length;
    if (kings >= 3) unlock('d_kings3');
  }
}
export function onGameEnd(e: GameEngine, o: { mode: 'ai' | 'local' | 'online'; level?: number; me: Color | null; winner: Color | null; reason: string; capBonus?: boolean }) {
  const k = e.kind, p = P(k);
  unlock(p + 'first');
  const iWon = !!o.me && o.winner === o.me;
  if (!iWon || !o.winner) return;
  const winner = o.winner;
  if (o.mode === 'ai') {
    unlock(p + 'win_ai');
    if ((o.level ?? 0) >= 2) unlock(p + 'win_medium');
    if ((o.level ?? 0) >= 3) unlock(p + 'win_hard');
  }
  if (o.mode === 'online') {
    unlock(p + 'online_win');
    const key = 'tab.onlinewins.' + k; const n = Number(localStorage.getItem(key) || 0) + 1; localStorage.setItem(key, String(n));
    if (n >= 5) unlock(p + 'online_5');
  }
  if (k === 'chess') {
    if (e.history().length <= 50) unlock('c_fast_win');
    if (o.reason === 'tempo esgotado') unlock('c_flag');
    if (o.capBonus) unlock('c_hunter');
  } else {
    const mine = e.board().flat().filter(x => x && x.color === winner).length;
    if (mine >= 12) unlock('d_flawless');
  }
}
export function onLessonsProgress(k: GameKind, done: string[]) {
  if (LESSONS[k].every(l => done.includes(l.id))) unlock(P(k) + 'lessons');
}
