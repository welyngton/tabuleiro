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
  if (!nickname() && cu.displayName) await setNickname(cu.displayName.split(' ')[0]);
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
