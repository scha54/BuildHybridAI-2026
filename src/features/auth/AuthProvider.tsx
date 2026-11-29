import * as React from 'react';
import { getAppEnvironment } from '@/config/env';
import { createDefaultUserProfile } from '@/domain/decisionEngine';
import { SAMPLE_UID } from '@/domain/sampleDecision';
import type { UserProfile } from '@/types/domain';
import { initFirebaseAppCheck } from '@/services/firebase/appCheck';
import { refreshRemoteConfig } from '@/services/firebase/remoteConfig';
import {
  deleteFirebaseAccount,
  registerWithEmailAccount,
  signInWithEmailAccount,
  signInWithGoogleAccount,
  signOutFirebase,
  subscribeToAuthChanges,
  type AuthUserSummary,
} from '@/services/firebase/auth';
import { getWorkspaceStorage } from '@/services/storage';
import { AuthContext } from '@/features/auth/auth-context';

const DEMO_SESSION_KEY = 'doppelganger.demoSession';

function getInitialDemoMode(isFirebaseConfigured: boolean): boolean {
  try {
    const stored = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    if (stored === 'true') return true;
  } catch {
    // Ignore storage access issues
  }
  return !isFirebaseConfigured;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const env = React.useMemo(() => getAppEnvironment(), []);
  const [user, setUser] = React.useState<AuthUserSummary | null>(() =>
    getInitialDemoMode(env.isFirebaseConfigured)
      ? {
          uid: SAMPLE_UID,
          email: null,
          displayName: 'Demo Explorer',
          isDemo: true,
        }
      : null,
  );
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  const isDemo = user?.isDemo ?? !env.isFirebaseConfigured;
  const storage = React.useMemo(() => getWorkspaceStorage(isDemo), [isDemo]);

  React.useEffect(() => {
    if (env.isFirebaseConfigured) {
      initFirebaseAppCheck();
      void refreshRemoteConfig();
    }
  }, [env.isFirebaseConfigured]);

  React.useEffect(() => {
    if (!env.isFirebaseConfigured) {
      const demoUid = SAMPLE_UID;
      setUser({
        uid: demoUid,
        email: null,
        displayName: 'Demo Explorer',
        isDemo: true,
      });
      void getWorkspaceStorage(true)
        .getProfile(demoUid)
        .then((loaded) => {
          setProfile(loaded ?? createDefaultUserProfile(demoUid, 'Demo Explorer'));
        })
        .finally(() => setLoading(false));
      return;
    }

    const unsubscribe = subscribeToAuthChanges((firebaseUser) => {
      if (firebaseUser) {
        try {
          window.sessionStorage.removeItem(DEMO_SESSION_KEY);
        } catch {
          // Ignore
        }
        setUser(firebaseUser);
        void getWorkspaceStorage(false)
          .getProfile(firebaseUser.uid)
          .then(async (existing) => {
            if (existing) {
              setProfile(existing);
            } else {
              const created = createDefaultUserProfile(
                firebaseUser.uid,
                firebaseUser.displayName ?? 'Explorer',
                firebaseUser.email ?? undefined,
              );
              const saved = await getWorkspaceStorage(false).saveProfile(created);
              setProfile(saved);
            }
          })
          .finally(() => setLoading(false));
      } else if (getInitialDemoMode(env.isFirebaseConfigured)) {
        const demoUid = SAMPLE_UID;
        setUser({
          uid: demoUid,
          email: null,
          displayName: 'Demo Explorer',
          isDemo: true,
        });
        void getWorkspaceStorage(true)
          .getProfile(demoUid)
          .then((loaded) => {
            setProfile(loaded ?? createDefaultUserProfile(demoUid, 'Demo Explorer'));
          })
          .finally(() => setLoading(false));
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [env.isFirebaseConfigured]);

  const enterDemoMode = React.useCallback(() => {
    try {
      window.sessionStorage.setItem(DEMO_SESSION_KEY, 'true');
    } catch {
      // Ignore
    }
    const demoUser: AuthUserSummary = {
      uid: SAMPLE_UID,
      email: null,
      displayName: 'Demo Explorer',
      isDemo: true,
    };
    setUser(demoUser);
    void getWorkspaceStorage(true)
      .getProfile(SAMPLE_UID)
      .then((loaded) => {
        setProfile(loaded ?? createDefaultUserProfile(SAMPLE_UID, 'Demo Explorer'));
      });
  }, []);

  const signInWithGoogle = React.useCallback(async () => {
    await signInWithGoogleAccount();
  }, []);

  const signInWithEmail = React.useCallback(async (email: string, password: string) => {
    await signInWithEmailAccount(email, password);
  }, []);

  const registerWithEmail = React.useCallback(
    async (email: string, password: string, displayName: string) => {
      await registerWithEmailAccount(email, password, displayName);
    },
    [],
  );

  const signOut = React.useCallback(async () => {
    try {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY);
    } catch {
      // Ignore
    }
    if (!isDemo) {
      await signOutFirebase();
    }
    setUser(null);
    setProfile(null);
  }, [isDemo]);

  const saveProfile = React.useCallback(
    async (next: UserProfile) => {
      const saved = await storage.saveProfile(next);
      setProfile(saved);
      return saved;
    },
    [storage],
  );

  const grantCloudConsent = React.useCallback(
    async (granted: boolean) => {
      if (!user) return;
      const base =
        profile ??
        createDefaultUserProfile(user.uid, user.displayName ?? 'Explorer', user.email ?? undefined);
      const updated: UserProfile = {
        ...base,
        cloudConsentGranted: granted,
        cloudConsentUpdatedAt: new Date().toISOString(),
        onboardingCompleted: true,
      };
      await saveProfile(updated);
    },
    [profile, saveProfile, user],
  );

  const deleteAccountAndData = React.useCallback(async () => {
    if (!user) return;
    await storage.deleteAllUserData(user.uid);
    if (!user.isDemo) {
      await deleteFirebaseAccount();
    } else {
      try {
        window.sessionStorage.removeItem(DEMO_SESSION_KEY);
      } catch {
        // Ignore
      }
    }
    setUser(null);
    setProfile(null);
  }, [storage, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isFirebaseConfigured: env.isFirebaseConfigured,
        storage,
        enterDemoMode,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        signOut,
        saveProfile,
        grantCloudConsent,
        deleteAccountAndData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
