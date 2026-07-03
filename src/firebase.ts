import { initializeApp } from 'firebase/app';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  connectAuthEmulator,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const configPresent = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId,
);

export const app = initializeApp(firebaseConfig);

// Firestore's built-in offline persistence: local IndexedDB cache + queued
// offline writes + automatic sync. No custom sync engine needed.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    // Multi-tab manager: the on-device cache keeps working even if more than
    // one tab / PWA window is open (single-tab would disable it in extras and
    // force network reads).
    tabManager: persistentMultipleTabManager(),
  }),
});

export const auth = getAuth(app);

// Local end-to-end verification against the Firebase emulator suite. Enabled
// only when VITE_USE_EMULATOR=true; never touches production.
if (import.meta.env.VITE_USE_EMULATOR === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

// Keep the session on-device so login is one-time per device and works offline.
setPersistence(auth, browserLocalPersistence);
