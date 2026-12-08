import {
  addDoc, collection, doc, getDoc, increment, limit, onSnapshot, orderBy, query, runTransaction,
  serverTimestamp, updateDoc, where, getDocs, deleteDoc, Timestamp, type Unsubscribe,
} from 'firebase/firestore';
import { db, currentUser, nickname, serverNow, serverOffset, track } from '../lib/firebase';
import type { Color, GameKind } from '../games/types';
import { makeEngine, type AnyKind } from './factory';
import { isTKind } from '../tgames/types';
import { afterMove, type TimeControl } from './timecontrol';

export interface PlayerInfo { uid: string; name: string; rating: number }
export interface GameDoc {
  id: string; game: AnyKind; seed?: number; status: 'waiting' | 'active' | 'finished';
  roomName: string | null; public: boolean; hostUid: string; hostColor: Color | 'random';
  players: { w: PlayerInfo | null; b: PlayerInfo | null }; playerUids: string[];
  tc: TimeControl; moves: string[]; clocks: { w: number; b: number };
  turnStartedAt: Timestamp | null; result: { winner: Color | null; reason: string } | null;
  drawOffer: Color | null; rated: Record<string, boolean>; createdAt: Timestamp; updatedAt: Timestamp;
}
export interface Stats { rating: number; games: number; wins: number; losses: number; draws: number; best: number }
export const DEFAULT_RATING = 1200;

export const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

async function me(kind: AnyKind): Promise<PlayerInfo> {
  const u = await currentUser();
  const snap = await getDoc(doc(db, 'users', u.uid));
  const rating = snap.data()?.stats?.[kind]?.rating ?? DEFAULT_RATING;
  return { uid: u.uid, name: nickname() || u.displayName || 'Jogador', rating };
}

export async function createGame(kind: AnyKind, tc: TimeControl, opts: { roomName?: string; public: boolean; color: Color | 'random' }) {
  const p = await me(kind);
  const ms = tc.base * 60000;
  const ref = await addDoc(collection(db, 'games'), {
    game: kind, status: 'waiting', roomName: opts.roomName ? slug(opts.roomName) : null, public: opts.public,
    hostUid: p.uid, hostColor: opts.color, players: { w: null, b: null, host: p }, playerUids: [p.uid],
    tc, moves: [], clocks: { w: ms, b: ms }, turnStartedAt: null, result: null, drawOffer: null, rated: {},
    ...(isTKind(kind) ? { seed: Math.floor(Math.random() * 2 ** 31) } : {}),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  track('online_create', { game: kind, public: opts.public });
  return ref.id;
}

/** entra numa sala pelo nome: se já houver alguém esperando, entra; senão cria e aguarda */
export async function joinByRoom(kind: AnyKind, name: string, tc: TimeControl, color: Color | 'random') {
  const s = slug(name);
  if (!s) throw new Error('Nome de sala inválido');
  const u = await currentUser();
  const roomRef = doc(db, 'rooms', `${kind}_${s}`);
  const existing = await getDoc(roomRef);
  const gid = existing.data()?.gameId as string | undefined;
  if (gid) {
    const g = await getDoc(doc(db, 'games', gid));
    const d = g.data() as GameDoc | undefined;
    if (d && d.status === 'waiting' && d.hostUid !== u.uid) { await joinGame(gid); return gid; }
    if (d && d.status !== 'finished' && d.playerUids.includes(u.uid)) return gid;
  }
  const id = await createGame(kind, tc, { roomName: s, public: false, color });
  await runTransaction(db, async tx => { tx.set(roomRef, { gameId: id, game: kind, updatedAt: serverTimestamp() }); });
  return id;
}

export async function joinGame(id: string) {
  const ref = doc(db, 'games', id);
  const snap0 = await getDoc(ref);
  const kind = (snap0.data() as GameDoc).game;
  const p = await me(kind);
  await serverOffset();
  await runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    const g = snap.data() as GameDoc & { players: any };
    if (!g) throw new Error('Partida não encontrada');
    if (g.playerUids.includes(p.uid)) return;
    if (g.status !== 'waiting') throw new Error('Essa partida já começou');
    const host = g.players.host as PlayerInfo;
    const hc: Color = g.hostColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : g.hostColor;
    const players = hc === 'w' ? { w: host, b: p } : { w: p, b: host };
    tx.update(ref, { players, playerUids: [host.uid, p.uid], status: 'active', turnStartedAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
  track('online_join', { game: kind });
}

export function watchWaiting(kind: AnyKind, cb: (games: GameDoc[]) => void, err: (e: Error) => void): Unsubscribe {
  // consulta de igualdade simples (sem índice composto); filtra e ordena no cliente
  const q = query(collection(db, 'games'), where('status', '==', 'waiting'), limit(200));
  return onSnapshot(q, s => {
    const now = Date.now();
    const ts = (g: GameDoc) => g.createdAt?.toMillis?.() ?? now;
    cb(s.docs.map(d => ({ id: d.id, ...d.data() }) as GameDoc)
      .filter(g => g.game === kind && g.public && now - ts(g) < 30 * 60000)
      .sort((a, b) => ts(b) - ts(a)).slice(0, 30));
  }, err);
}
export function watchGame(id: string, cb: (g: GameDoc | null) => void, err: (e: Error) => void): Unsubscribe {
  return onSnapshot(doc(db, 'games', id), s => cb(s.exists() ? ({ id: s.id, ...s.data() } as GameDoc) : null), err);
}
export async function cancelGame(id: string) { try { await deleteDoc(doc(db, 'games', id)); } catch { /* já começou */ } }

const statsRef = (kind: AnyKind) => doc(db, 'meta', `stats_${kind}`);
export function finishFields(g: GameDoc, winner: Color | null, reason: string, tx: any) {
  tx.set(statsRef(g.game), {
    games: increment(1), moves: increment(g.moves.length),
    whiteWins: increment(winner === 'w' ? 1 : 0), blackWins: increment(winner === 'b' ? 1 : 0), draws: increment(winner ? 0 : 1),
    reasons: { [reason]: increment(1) }, updatedAt: serverTimestamp(),
  }, { merge: true });
  return { status: 'finished', result: { winner, reason }, drawOffer: null, updatedAt: serverTimestamp() };
}
const elapsedOf = (g: GameDoc) => (g.moves.length < 2 || !g.turnStartedAt ? 0 : Math.max(0, serverNow() - g.turnStartedAt.toMillis()));

export async function submitMove(id: string, notation: string) {
  const ref = doc(db, 'games', id);
  const u = await currentUser();
  await runTransaction(db, async tx => {
    const g = { id, ...(await tx.get(ref)).data() } as GameDoc;
    if (g.status !== 'active') throw new Error('A partida não está em andamento');
    const e = makeEngine(g.game as GameKind);
    for (const m of g.moves) e.applyNotation(m);
    const color = e.turn();
    if (g.players[color]?.uid !== u.uid) throw new Error('Não é a sua vez');
    const info = e.applyNotation(notation);
    if (!info) throw new Error('Lance inválido');
    const clocks = { ...g.clocks };
    const timed = g.tc.base > 0;
    if (timed) {
      const el = elapsedOf(g);
      if (clocks[color] - el <= 0) { tx.update(ref, { clocks: { ...clocks, [color]: 0 }, ...finishFields(g, color === 'w' ? 'b' : 'w', 'tempo esgotado', tx) }); return; }
      clocks[color] = afterMove(clocks[color], el, g.game === 'chess' ? g.tc : { ...g.tc, cap: 0 }, info.captures.length);
    }
    const moves = [...g.moves, notation];
    const st = e.status();
    const base = { moves, clocks, turnStartedAt: serverTimestamp(), drawOffer: g.drawOffer && g.drawOffer !== color ? null : g.drawOffer, updatedAt: serverTimestamp() };
    if (st.over) tx.update(ref, { ...base, ...finishFields({ ...g, moves }, st.winner, st.reason || 'fim', tx) });
    else tx.update(ref, base);
  });
}
export async function claimTimeout(id: string) {
  const ref = doc(db, 'games', id);
  await runTransaction(db, async tx => {
    const g = { id, ...(await tx.get(ref)).data() } as GameDoc;
    if (g.status !== 'active' || !g.tc.base) return;
    const color: Color = g.moves.length % 2 === 0 ? 'w' : 'b';
    if (g.clocks[color] - elapsedOf(g) > 0) return;
    tx.update(ref, { clocks: { ...g.clocks, [color]: 0 }, ...finishFields(g, color === 'w' ? 'b' : 'w', 'tempo esgotado', tx) });
  });
}
export async function resign(id: string) {
  const ref = doc(db, 'games', id); const u = await currentUser();
  await runTransaction(db, async tx => {
    const g = { id, ...(await tx.get(ref)).data() } as GameDoc;
    if (g.status !== 'active') return;
    const mine: Color = g.players.w?.uid === u.uid ? 'w' : 'b';
    tx.update(ref, finishFields(g, mine === 'w' ? 'b' : 'w', 'desistência', tx));
  });
}
export async function offerDraw(id: string, color: Color) { await updateDoc(doc(db, 'games', id), { drawOffer: color, updatedAt: serverTimestamp() }); }
export async function answerDraw(id: string, accept: boolean) {
  const ref = doc(db, 'games', id);
  await runTransaction(db, async tx => {
    const g = { id, ...(await tx.get(ref)).data() } as GameDoc;
    if (g.status !== 'active' || !g.drawOffer) return;
    if (accept) tx.update(ref, finishFields(g, null, 'acordo', tx));
    else tx.update(ref, { drawOffer: null, updatedAt: serverTimestamp() });
  });
}

/** aplica o resultado no rating (Elo, K=32) do próprio jogador */
export async function applyRating(g: GameDoc) {
  const u = await currentUser();
  if (g.status !== 'finished' || g.rated?.[u.uid] || !g.result) return;
  const mine: Color | null = g.players.w?.uid === u.uid ? 'w' : g.players.b?.uid === u.uid ? 'b' : null;
  if (!mine) return;
  const opp = g.players[mine === 'w' ? 'b' : 'w']!;
  const gref = doc(db, 'games', g.id), uref = doc(db, 'users', u.uid);
  await runTransaction(db, async tx => {
    const gs = (await tx.get(gref)).data() as GameDoc;
    if (gs.rated?.[u.uid]) return;
    const us = (await tx.get(uref)).data() || {};
    const cur: Stats = { rating: DEFAULT_RATING, games: 0, wins: 0, losses: 0, draws: 0, best: DEFAULT_RATING, ...(us.stats?.[g.game] || {}) };
    const score = g.result!.winner === null ? 0.5 : g.result!.winner === mine ? 1 : 0;
    const exp = 1 / (1 + 10 ** ((opp.rating - cur.rating) / 400));
    const k = cur.games < 20 ? 40 : 24;
    const rating = Math.round(cur.rating + k * (score - exp));
    const next: Stats = { rating, games: cur.games + 1, wins: cur.wins + (score === 1 ? 1 : 0), losses: cur.losses + (score === 0 ? 1 : 0), draws: cur.draws + (score === 0.5 ? 1 : 0), best: Math.max(cur.best, rating) };
    tx.set(uref, { name: nickname() || us.name || 'Jogador', stats: { [g.game]: next }, updatedAt: serverTimestamp() }, { merge: true });
    tx.update(gref, { [`rated.${u.uid}`]: true, [`delta.${u.uid}`]: rating - cur.rating });
  });
  track('online_game_end', { game: g.game, reason: g.result.reason });
}

export async function ranking(kind: AnyKind) {
  const q = query(collection(db, 'users'), orderBy(`stats.${kind}.rating`, 'desc'), limit(50));
  return (await getDocs(q)).docs.map(d => ({ uid: d.id, name: d.data().name as string, stats: d.data().stats[kind] as Stats }));
}
export async function globalStats(kind: AnyKind) { return (await getDoc(statsRef(kind))).data() || null; }
export async function myProfile() {
  const u = await currentUser();
  return (await getDoc(doc(db, 'users', u.uid))).data() || {};
}
export async function recentGames(kind?: AnyKind) {
  const u = await currentUser();
  const q = query(collection(db, 'games'), where('playerUids', 'array-contains', u.uid), limit(300));
  const docs = (await getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() }) as GameDoc)
    .filter(d => d.status === 'finished' && (!kind || d.game === kind))
    .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
  return docs.slice(0, 20);
}
