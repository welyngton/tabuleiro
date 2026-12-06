import type { FirebaseOptions } from 'firebase/app';
/**
 * Configuração pública do app web do Firebase (projeto xadrez-2b8b6).
 * Esses valores não são secretos: a segurança vem das regras do Firestore.
 * Pode ser sobrescrita por variáveis VITE_FIREBASE_* (ex.: emuladores).
 */
const env = import.meta.env;
export const firebaseConfig: FirebaseOptions | null = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyDU7i7ztPuVhIju5jngXVw3LxE5_A8zrMw',
  authDomain: 'xadrez-2b8b6.firebaseapp.com',
  projectId: 'xadrez-2b8b6',
  storageBucket: 'xadrez-2b8b6.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_SENDER_ID || '1076630762434',
  appId: env.VITE_FIREBASE_APP_ID || '1:1076630762434:web:d3878f318ed9f662dcdc5b',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-67ZXC0HYQV',
};
