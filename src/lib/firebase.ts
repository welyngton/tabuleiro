import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, logEvent, isSupported, type Analytics } from 'firebase/analytics';
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInAnonymously, GoogleAuthProvider, linkWithPopup, signInWithPopup, signOut, updateProfile, type Auth, type User } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, doc, getDoc, setDoc, serverTimestamp, type Firestore } from 'firebase/firestore';
import { firebaseConfig } from '../firebaseConfig';

let app: FirebaseApp | null = null;
let analytics: Analytics | null = null;
export let db: Firestore;
export let auth: Auth;
export const online = !!firebaseConfig;

if (firebaseConfig) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
  auth.languageCode = 'pt-BR';
  if (import.meta.env.VITE_USE_EMULATOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  isSupported().then(ok => { if (ok && firebaseConfig?.measurementId) analytics = getAnalytics(app!); }).catch(() => {});
}

export function track(name: string, params?: Record<string, unknown>) {
  try { if (analytics) logEvent(analytics, name, params); } catch { /* ignore */ }
}

let userReady: Promise<User> | null = null;
export function currentUser(): Promise<User> {
  if (!online) return Promise.reject(new Error('Firebase não configurado'));
  if (!userReady) userReady = new Promise((resolve, reject) => {
    const unsub = onAuthStateChanged(auth, async u => {
      if (u) { unsub(); resolve(u); return; }
      try { await signInAnonymously(auth); }
      catch {
        // login anônimo desativado no projeto: pede login com Google
        try { unsub(); resolve(await askLogin()); } catch (e) { userReady = null; reject(e); }
      }
    });
  });
  return userReady;
}
export function nickname(): string { return localStorage.getItem('tab.nick') || ''; }
export async function setNickname(n: string) {
  n = n.trim().slice(0, 20);
  localStorage.setItem('tab.nick', n);
  if (!online) return;
  const u = await currentUser();
  await updateProfile(u, { displayName: n });
  await setDoc(doc(db, 'users', u.uid), { name: n, updatedAt: serverTimestamp() }, { merge: true });
}
export async function googleLogin() {
  const p = new GoogleAuthProvider();
  const u = auth.currentUser;
  try {
    if (u && u.isAnonymous) await linkWithPopup(u, p);
    else await signInWithPopup(auth, p);
  } catch (e: any) {
    if (e?.code === 'auth/credential-already-in-use') { await signInWithPopup(auth, p); userReady = null; }
    else throw e;
  }
  const cu = auth.currentUser!;
  // ao vincular uma conta anônima, o perfil não herda o nome do Google: copia do provedor
  const pName = cu.providerData.find(p => p.displayName)?.displayName;
  if (!cu.displayName && pName) await updateProfile(cu, { displayName: pName });
  if (!nickname() && (cu.displayName || pName)) await setNickname((cu.displayName || pName)!.split(' ')[0]);
  else await setDoc(doc(db, 'users', cu.uid), { name: nickname() || cu.displayName, updatedAt: serverTimestamp() }, { merge: true });
  userReady = Promise.resolve(cu);
  return cu;
}
export async function logout() { await signOut(auth); userReady = null; }

/** diferença estimada entre o relógio do servidor e o local (ms) */
let offset: number | null = null;
export async function serverOffset(): Promise<number> {
  if (offset !== null) return offset;
  const u = await currentUser();
  const ref = doc(db, 'users', u.uid);
  const t0 = Date.now();
  await setDoc(ref, { lastSeen: serverTimestamp() }, { merge: true });
  const snap = await getDoc(ref);
  const t1 = Date.now();
  const server = snap.data()?.lastSeen?.toMillis?.();
  offset = server ? server - (t0 + t1) / 2 : 0;
  return offset;
}
export const serverNow = () => Date.now() + (offset ?? 0);

function askLogin(): Promise<User> {
  return new Promise((resolve, reject) => {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal col"><h3>Entre para jogar online</h3><p class="muted" style="margin:0">Use sua conta Google para entrar no ranking e jogar com outras pessoas.</p><button class="btn ok" data-g>Entrar com Google</button><button class="btn ghost" data-x>Agora não</button></div>`;
    document.body.appendChild(bg);
    bg.querySelector<HTMLButtonElement>('[data-g]')!.onclick = async () => {
      try { const r = await signInWithPopup(auth, new GoogleAuthProvider()); bg.remove(); resolve(r.user); }
      catch (e) { console.warn(e); }
    };
    bg.querySelector<HTMLButtonElement>('[data-x]')!.onclick = () => { bg.remove(); reject(new Error('Login necessário para jogar online')); };
  });
}

/** observa o usuário (null = ainda não entrou) */
export function watchUser(cb: (u: User | null) => void): () => void {
  if (!online) { cb(null); return () => {}; }
  return onAuthStateChanged(auth, cb);
}
export const GOOGLE_G = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

/** primeiro nome para exibir: apelido, nome da conta, nome no provedor ou início do e-mail */
export function displayFirstName(u: User | null): string {
  const n = nickname() || u?.displayName || u?.providerData.find(p => p.displayName)?.displayName || u?.email?.split('@')[0] || '';
  return n.trim().split(/\s+/)[0] || 'jogador';
}
