import { describe, expect, it } from 'vitest';
import { getAppEnvironment } from '@/config/env';

describe('getAppEnvironment', () => {
  it('detects unconfigured Firebase environment gracefully', () => {
    const env = getAppEnvironment({
      DEV: true,
      VITE_FIREBASE_API_KEY: '',
    });

    expect(env.isFirebaseConfigured).toBe(false);
    expect(env.firebaseConfig).toBeNull();
    expect(env.missingFirebaseKeys).toContain('VITE_FIREBASE_API_KEY');
    expect(env.missingFirebaseKeys).toHaveLength(6);
  });

  it('parses complete Firebase config and optional flags', () => {
    const env = getAppEnvironment({
      DEV: false,
      VITE_FIREBASE_API_KEY: 'test-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'demo-proj',
      VITE_FIREBASE_STORAGE_BUCKET: 'demo.appspot.com',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '123456',
      VITE_FIREBASE_APP_ID: '1:123456:web:abc',
      VITE_FIREBASE_RECAPTCHA_SITE_KEY: 'site-key-123',
      VITE_USE_FIREBASE_EMULATORS: 'true',
    });

    expect(env.isFirebaseConfigured).toBe(true);
    expect(env.firebaseConfig?.projectId).toBe('demo-proj');
    expect(env.recaptchaSiteKey).toBe('site-key-123');
    expect(env.useEmulators).toBe(true);
  });
});
