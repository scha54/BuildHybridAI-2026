import { z } from 'zod';

const firebaseConfigSchema = z.object({
  apiKey: z.string().min(1),
  authDomain: z.string().min(1),
  projectId: z.string().min(1),
  storageBucket: z.string().min(1),
  messagingSenderId: z.string().min(1),
  appId: z.string().min(1),
});

export type FirebaseClientConfig = z.infer<typeof firebaseConfigSchema>;

export interface AppEnvironment {
  firebaseConfig: FirebaseClientConfig | null;
  isFirebaseConfigured: boolean;
  missingFirebaseKeys: string[];
  recaptchaSiteKey: string | null;
  appCheckDebugToken: string | null;
  useEmulators: boolean;
  isDev: boolean;
}

const ENV_KEY_MAP: Array<{ envKey: string; configKey: keyof FirebaseClientConfig }> = [
  { envKey: 'VITE_FIREBASE_API_KEY', configKey: 'apiKey' },
  { envKey: 'VITE_FIREBASE_AUTH_DOMAIN', configKey: 'authDomain' },
  { envKey: 'VITE_FIREBASE_PROJECT_ID', configKey: 'projectId' },
  { envKey: 'VITE_FIREBASE_STORAGE_BUCKET', configKey: 'storageBucket' },
  { envKey: 'VITE_FIREBASE_MESSAGING_SENDER_ID', configKey: 'messagingSenderId' },
  { envKey: 'VITE_FIREBASE_APP_ID', configKey: 'appId' },
];

export function getAppEnvironment(
  envSource: Record<string, string | boolean | undefined> = import.meta.env,
): AppEnvironment {
  const raw: Partial<Record<keyof FirebaseClientConfig, string>> = {};
  const missingFirebaseKeys: string[] = [];

  for (const { envKey, configKey } of ENV_KEY_MAP) {
    const value = envSource[envKey];
    if (typeof value === 'string' && value.trim().length > 0) {
      raw[configKey] = value.trim();
    } else {
      missingFirebaseKeys.push(envKey);
    }
  }

  const parsed = firebaseConfigSchema.safeParse(raw);
  const recaptchaRaw = envSource.VITE_FIREBASE_RECAPTCHA_SITE_KEY;
  const debugTokenRaw = envSource.VITE_APP_CHECK_DEBUG_TOKEN;

  return {
    firebaseConfig: parsed.success ? parsed.data : null,
    isFirebaseConfigured: parsed.success,
    missingFirebaseKeys,
    recaptchaSiteKey:
      typeof recaptchaRaw === 'string' && recaptchaRaw.trim().length > 0
        ? recaptchaRaw.trim()
        : null,
    appCheckDebugToken:
      typeof debugTokenRaw === 'string' && debugTokenRaw.trim().length > 0
        ? debugTokenRaw.trim()
        : null,
    useEmulators: envSource.VITE_USE_FIREBASE_EMULATORS === 'true',
    isDev: Boolean(envSource.DEV),
  };
}
