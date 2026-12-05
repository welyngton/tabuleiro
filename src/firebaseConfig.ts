import type { FirebaseOptions } from 'firebase/app';
/**
 * Configuração pública do app web do Firebase (projeto xadrez-2b8b6).
 * Esses valores não são secretos: a segurança vem das regras do Firestore.
 */
export const firebaseConfig: FirebaseOptions | null = import.meta.env.VITE_FIREBASE_API_KEY
  ? {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: 'xadrez-2b8b6.firebaseapp.com',
      projectId: 'xadrez-2b8b6',
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'xadrez-2b8b6.firebasestorage.app',
      messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
      measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
    }
  : null;
