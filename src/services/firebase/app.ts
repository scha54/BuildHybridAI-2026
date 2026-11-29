import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { getAppEnvironment } from '@/config/env';

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let emulatorsConnected = false;

export function getFirebaseApp(): FirebaseApp | null {
  if (cachedApp) return cachedApp;
  const env = getAppEnvironment();
  if (!env.firebaseConfig) return null;

  const existing = getApps();
  cachedApp = existing[0] ?? initializeApp(env.firebaseConfig);
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;

  if (!cachedAuth) {
    cachedAuth = getAuth(app);
    const env = getAppEnvironment();
    if (env.useEmulators && !emulatorsConnected) {
      try {
        connectAuthEmulator(cachedAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
      } catch {
        // Emulator already connected during HMR
      }
    }
  }
  return cachedAuth;
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;

  if (!cachedDb) {
    cachedDb = getFirestore(app);
    const env = getAppEnvironment();
    if (env.useEmulators && !emulatorsConnected) {
      try {
        connectFirestoreEmulator(cachedDb, '127.0.0.1', 8080);
        emulatorsConnected = true;
      } catch {
        // Emulator already connected during HMR
      }
    }
  }
  return cachedDb;
}
