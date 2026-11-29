# Doppelgänger — Setup & Deployment Guide

## 1. Prerequisites

- Node.js `v20+` (verified on `v24.14.0`) and npm (`v11.9.0`)
- A Firebase project with:
  - **Authentication** enabled (Google Sign-In and Email/Password)
  - **Cloud Firestore** database provisioned
  - **Firebase AI Logic** provisioned (`npx firebase-tools@latest init ailogic`)
  - **App Check** configured (reCAPTCHA Enterprise site key for web production; debug token for local dev)

## 2. Local Development

```bash
npm install
cp .env.example .env.local
# Fill in VITE_FIREBASE_* values in .env.local (or leave blank to run in Demo Mode)
npm run dev
```

## 3. Firebase Deployment

1. Copy `.firebaserc.example` to `.firebaserc` and insert your Firebase Project ID.
2. Log in and provision AI Logic:
   ```bash
   npx firebase-tools@latest login
   npx firebase-tools@latest init ailogic
   ```
3. Build and deploy Hosting, Firestore Rules, and Remote Config:
   ```bash
   npm run build
   npx firebase-tools@latest deploy --only firestore:rules,remoteconfig,hosting
   ```
