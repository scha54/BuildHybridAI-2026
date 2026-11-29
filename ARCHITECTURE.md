# Doppelgänger — Architecture Overview

Doppelgänger is a privacy-first personal decision simulator built with React 19, TypeScript, Tailwind CSS v4, and Firebase (Authentication, Cloud Firestore, App Check, Remote Config, Hosting, and Firebase AI Logic Hybrid Inference).

## Layering & Separation of Concerns

```text
src/
├── ai/                  # Centralized prompts & task classification table
├── app/                 # AppShell layout, ThemeProvider, lazy AppRouter
├── components/
│   ├── shared/          # ErrorBoundary, ToastProvider, HybridAIStatusPill
│   └── ui/              # Accessible UI primitives (Button, Card, Dialog, Tabs, etc.)
├── config/              # Zod-validated environment configuration (src/config/env.ts)
├── domain/              # Pure Zod schemas, decision engine, sample dataset (no React/Firebase deps)
├── features/            # Route-level feature modules (auth, onboarding, profile, decisions, scenarios, diagnostics, settings)
├── services/
│   ├── ai/              # FirebaseHybridAIService, browserCapabilities, telemetryStore, demoTemplateGenerator
│   ├── firebase/        # App, Auth, App Check, Remote Config, FirestoreStorageService
│   └── storage/         # WorkspaceStorageService interface + LocalDemoStorageService
└── types/               # Strict domain TypeScript definitions
```

## Storage Boundary

All persistence flows through `WorkspaceStorageService` (`src/services/storage/types.ts`):
- **Authenticated Firebase Mode** (`FirestoreStorageService`): Reads and writes owner-isolated documents under `/users/{uid}/...`, validated client-side with Zod and server-side via `firestore.rules`.
- **Demo / Unconfigured Mode** (`LocalDemoStorageService`): Persists to browser `localStorage` and seeds the clearly labeled fictional sample scenario (`"Should I leave my stable job to build an AI startup?"` — Maya Lin).

## Security & Privacy Architecture

1. **Owner-Only Firestore Rules (`firestore.rules`)**: Every document and subcollection under `/users/{uid}/...` enforces `isOwner(uid)` (`request.auth.uid == uid`), strict allowed-field lists, string/list size caps, immutable `uid`/`createdAt`, and domain validators on both `create` and `update`.
2. **App Check Replay Protection**: Firebase AI Logic initializes `getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true })` paired with `ReCaptchaEnterpriseProvider` in production and `VITE_APP_CHECK_DEBUG_TOKEN` (env-loaded, never hardcoded) in dev.
3. **Explicit Cloud Consent Gate**: `FirebaseHybridAIService` checks `cloudConsentGranted` before any cloud-capable call (`ONLY_IN_CLOUD`, or `PREFER_ON_DEVICE` when Gemini Nano is unavailable).
4. **User Autonomy**: Full JSON workspace export (`serializeWorkspaceExport`) and cascading user data/account deletion (`deleteAllUserData`).
