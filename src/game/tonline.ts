import { doc, getDoc, runTransaction, serverTimestamp, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, currentUser, nickname, track } from '../lib/firebase';
import { finishFields, type GameDoc } from './online';
import { ENGINES } from '../tgames/meta';
import { seeded, type TKind, type TMove } from '../tgames/types';
import { randomFleet } from '../tgames/battleship';

/** reconstrói o estado de uma partida online a partir da semente e dos lances */
export function replay(g: GameDoc) {
  const e = ENGINES[g.game as TKind];
  const rng = seeded(g.seed ?? 1);
  let s = e.init(2, rng);
  const list: { prev: any; m: TMove }[] = [];
  for (const raw of g.moves) { const m = JSON.parse(raw) as TMove; list.push({ prev: s, m }); s = e.apply(s, m, rng); }
  return { s, list, rng };
}
/** confere se o lance é um dos legais (ignorando o valor sorteado de dados/compra) */
export function matchLegal(legal: TMove[], m: TMove) {
  const strip = (x: TMove) => { const { value, index, ...rest } = x as any; void value; void index; return JSON.stringify(rest); };
  return legal.some(l => strip(l) === strip(m));
}
/** completa ações aleatórias antes de enviar, para todos verem o mesmo resultado */
export function fillRandom(s: any, kind: TKind, m: TMove): TMove {
  const d = () => 1 + Math.floor(Math.random() * 6);
  if (m.action === 'roll') return { ...m, value: kind === 'battleship' ? randomFleet(Math.random) : kind === 'backgammon' ? [d(), d()] : d() };
  if (m.action === 'draw') return { ...m, index: Math.floor(Math.random() * s.stock.length) };
  return m;
}
export async function submitTMove(id: string, m: TMove) {
  const ref = doc(db, 'games', id);
  const u = await currentUser();
  await runTransaction(db, async tx => {
    const g = { id, ...(await tx.get(ref)).data() } as GameDoc;
    if (g.status !== 'active') throw new Error('A partida não está em andamento');
    const e = ENGINES[g.game as TKind];
    const { s, rng } = replay(g);
    const seat = e.current(s);
    const who = seat === 0 ? g.players.w : g.players.b;
    if (who?.uid !== u.uid) throw new Error('Não é a sua vez');
    if (!matchLegal(e.legalMoves(s), m)) throw new Error('Lance inválido');
    const next = e.apply(s, m, rng);
    const moves = [...g.moves, JSON.stringify(m)];
    const r = e.result(next);
    const base = { moves, updatedAt: serverTimestamp() };
    if (r) tx.update(ref, { ...base, ...finishFields({ ...g, moves }, r.winner === null ? null : r.winner === 0 ? 'w' : 'b', r.reason, tx) });
    else tx.update(ref, base);
  });
}

/** recorde do Resta Um: guarda o melhor resultado de cada jogador */
export const pegScore = (left: number, center: boolean) => (33 - left) * 10 + (center ? 5 : 0);
export async function submitPegRecord(left: number, center: boolean, moves: number, ms: number): Promise<boolean> {
  const u = await currentUser();
  const ref = doc(db, 'users', u.uid);
  let improved = false;
  await runTransaction(db, async tx => {
    const us = (await tx.get(ref)).data() || {};
    const cur = us.stats?.peg || { games: 0, solved: 0, best: 33, score: 0, bestMs: 0 };
    const sc = pegScore(left, center);
    improved = sc > (cur.score ?? 0);
    const next = { games: (cur.games ?? 0) + 1, solved: (cur.solved ?? 0) + (left === 1 ? 1 : 0), best: Math.min(cur.best ?? 33, left), score: Math.max(cur.score ?? 0, sc),
      bestMs: improved || (sc === cur.score && ms < (cur.bestMs || Infinity)) ? ms : cur.bestMs ?? ms, center: !!(cur.center || (left === 1 && center)) };
    tx.set(ref, { name: nickname() || us.name || 'Jogador', stats: { peg: next }, updatedAt: serverTimestamp() }, { merge: true });
  });
  track('peg_record', { left, moves });
  return improved;
}
export async function pegRanking() {
  const q = query(collection(db, 'users'), orderBy('stats.peg.score', 'desc'), limit(50));
  return (await getDocs(q)).docs.map(d => ({ uid: d.id, name: d.data().name as string, stats: d.data().stats.peg as { games: number; solved: number; best: number; score: number; bestMs: number; center?: boolean } }));
}
export async function myPeg() { const u = await currentUser(); return (await getDoc(doc(db, 'users', u.uid))).data()?.stats?.peg ?? null; }
