import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/services/firebase/app';

export interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  isDemo: boolean;
}

export function mapFirebaseUser(user: User): AuthUserSummary {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    isDemo: false,
  };
}

export function subscribeToAuthChanges(
  onUser: (user: AuthUserSummary | null) => void,
): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    onUser(null);
    return () => {};
  }

  return onAuthStateChanged(auth, (firebaseUser) => {
    onUser(firebaseUser ? mapFirebaseUser(firebaseUser) : null);
  });
}

export async function signInWithGoogleAccount(): Promise<AuthUserSummary> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured in this environment.');
  }
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  return mapFirebaseUser(credential.user);
}

export async function signInWithEmailAccount(
  email: string,
  password: string,
): Promise<AuthUserSummary> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured in this environment.');
  }
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return mapFirebaseUser(credential.user);
}

export async function registerWithEmailAccount(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthUserSummary> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured in this environment.');
  }
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }
  return mapFirebaseUser(credential.user);
}

export async function signOutFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function deleteFirebaseAccount(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth || !auth.currentUser) return;
  await deleteUser(auth.currentUser);
}
