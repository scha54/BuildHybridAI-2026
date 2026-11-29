import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check';
import { getAppEnvironment } from '@/config/env';
import { getFirebaseApp } from '@/services/firebase/app';

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  }
}

let cachedAppCheck: AppCheck | null = null;

export interface AppCheckStatus {
  initialized: boolean;
  mode: 'disabled' | 'debug' | 'recaptcha_enterprise';
  reason?: string;
}

let lastStatus: AppCheckStatus = {
  initialized: false,
  mode: 'disabled',
  reason: 'Not initialized yet',
};

export function initFirebaseAppCheck(): AppCheckStatus {
  if (cachedAppCheck) return lastStatus;

  const app = getFirebaseApp();
  if (!app) {
    lastStatus = {
      initialized: false,
      mode: 'disabled',
      reason: 'Firebase app is not configured in environment variables.',
    };
    return lastStatus;
  }

  const env = getAppEnvironment();

  if (env.isDev && typeof self !== 'undefined') {
    // Load dynamically from gitignored env var, or let SDK auto-generate a dev UUID.
    (self as unknown as Window).FIREBASE_APPCHECK_DEBUG_TOKEN =
      env.appCheckDebugToken ?? true;
  }

  if (!env.recaptchaSiteKey) {
    lastStatus = {
      initialized: false,
      mode: env.isDev ? 'debug' : 'disabled',
      reason:
        'VITE_FIREBASE_RECAPTCHA_SITE_KEY is not set; App Check requires a reCAPTCHA Enterprise site key.',
    };
    return lastStatus;
  }

  try {
    cachedAppCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });

    lastStatus = {
      initialized: true,
      mode: env.isDev ? 'debug' : 'recaptcha_enterprise',
    };
  } catch (error) {
    lastStatus = {
      initialized: false,
      mode: 'disabled',
      reason: error instanceof Error ? error.message : 'App Check initialization failed.',
    };
  }

  return lastStatus;
}

export function getAppCheckStatus(): AppCheckStatus {
  return lastStatus;
}
