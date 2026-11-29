import * as React from 'react';
import type { UserProfile } from '@/types/domain';
import type { AuthUserSummary } from '@/services/firebase/auth';
import type { WorkspaceStorageService } from '@/services/storage';

export interface AuthContextValue {
  user: AuthUserSummary | null;
  profile: UserProfile | null;
  loading: boolean;
  isFirebaseConfigured: boolean;
  storage: WorkspaceStorageService;
  enterDemoMode: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (next: UserProfile) => Promise<UserProfile>;
  grantCloudConsent: (granted: boolean) => Promise<void>;
  deleteAccountAndData: () => Promise<void>;
}

export const AuthContext = React.createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
