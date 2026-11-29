# Doppelgänger — Implementation Plan

**Product:** Doppelgänger — Privacy-First AI-Powered Personal Decision Simulator  
**Target:** Firebase Hybrid AI Hackathon 2026  
**Last Updated:** 2026-11-29  

Status values used throughout this plan:
- `NOT STARTED`
- `IN PROGRESS`
- `BLOCKED`
- `IMPLEMENTED`
- `VERIFIED`

---

## Milestone 0 — Workspace Discovery and Readiness
**Status:** `VERIFIED`

### Tasks
- [x] Inspect repository, directory structure, `package.json`, `package-lock.json`, and `skills-lock.json` (`VERIFIED`)
- [x] Verify Node.js (`v24.14.0`), npm (`11.9.0`), Git status, and `firebase-tools` availability (`VERIFIED`)
- [x] Inspect installed `firebase@13.4.0` (`@firebase/ai`) SDK types (`VERIFIED`)
- [x] Review Firebase skills + current official docs (`VERIFIED`)
- [x] Identify external prerequisites (`VITE_FIREBASE_*`, `init ailogic`, App Check site key, Chrome 139+ Gemini Nano) (`VERIFIED`)

---

## Milestone 1 — Application Foundation
**Status:** `VERIFIED`

### Tasks
- [x] Install React 19, React DOM, Vite, TypeScript, Tailwind CSS v4, Lucide icons, Recharts, Framer Motion, React Router, TanStack Query, Zod, React Hook Form, Vitest, Testing Library, ESLint (`VERIFIED`)
- [x] Configure strict `tsconfig.json`, `tsconfig.app.json`, `vite.config.ts`, `vitest.config.ts`, ESLint, and Tailwind design tokens (`VERIFIED`)
- [x] Create feature-oriented directory structure (`VERIFIED`)
- [x] Build reusable UI primitives (`Button`, `Card`, `Input`, `Textarea`, `Select`, `Badge`, `Dialog`, `Tabs`, `Progress`, `Skeleton`, `Alert`, `ToastProvider`, `ErrorBoundary`) (`VERIFIED`)
- [x] Set up accessible, responsive `AppShell` + lazy-loaded route definitions (`VERIFIED`)
- [x] Verify TypeScript check, lint, production build, and responsive shell smoke test (`VERIFIED`)

---

## Milestone 2 — Firebase Foundation and Security
**Status:** `VERIFIED` (client integration, Demo boundary, `firestore.rules`, `firebase.json`, `remoteconfig.template.json`, and unit tests verified; live deployment/emulator rules execution pending user Firebase project credentials & Java/CLI login)

### Tasks
- [x] Create `.env.example`, `.gitignore`, `.firebaserc.example`, and Zod-validated `src/config/env.ts` (`VERIFIED`)
- [x] Initialize Firebase App, Auth, Firestore, App Check (`VITE_APP_CHECK_DEBUG_TOKEN || true` in dev, reCAPTCHA Enterprise in prod), and Remote Config (`src/services/firebase/`) (`VERIFIED`)
- [x] Implement Auth service & `AuthProvider` supporting Google Sign-In, Email/Password, sign-out, protected routes, and explicit Demo Mode (`VERIFIED`)
- [x] Implement `WorkspaceStorageService` with `FirestoreStorageService` and `LocalDemoStorageService` + full user data/account deletion (`VERIFIED`)
- [x] Author `firestore.rules` (strict owner-only `/users/{uid}/...` access, domain validators on create & update, size limits) and `firestore.indexes.json` (`VERIFIED` statically; emulator test pending Java/Firebase CLI)
- [x] Configure `firebase.json` (Hosting SPA rewrites + security headers + Firestore + Remote Config + Emulators) and `remoteconfig.template.json` (`VERIFIED`)
- [x] Write unit tests for env config and `LocalDemoStorageService` (`VERIFIED`)

---

## Milestone 3 — Domain Model and Decision Engine
**Status:** `VERIFIED`

### Tasks
- [x] Define Zod schemas & TypeScript types in `src/types/domain.ts` and `src/domain/schemas.ts` (`VERIFIED`)
- [x] Implement pure domain services in `src/domain/decisionEngine.ts` (step validation, scenario/milestone normalization, priority re-weighting, comparison matrix, non-destructive what-if merging, JSON workspace export) (`VERIFIED`)
- [x] Create clearly-labeled fictional sample data (`src/domain/sampleDecision.ts`) (`VERIFIED`)
- [x] Write 8 unit tests in `src/domain/decisionEngine.test.ts` (`VERIFIED`)

---

## Milestone 4 — Hybrid AI Integration
**Status:** `VERIFIED`

### Tasks
- [x] Create `AIProvider` interface and `FirebaseHybridAIService` (`src/services/ai/hybridAIService.ts`) (`VERIFIED`)
- [x] Implement task classification table (`src/ai/taskConfig.ts`: `PREFER_ON_DEVICE` vs `ONLY_IN_CLOUD`) (`VERIFIED`)
- [x] Integrate `getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true })` and `getGenerativeModel` (`VERIFIED`)
- [x] Implement `window.LanguageModel.availability()` probing and user-gesture `initializeDeviceModel` (`VERIFIED`)
- [x] Implement honest `InferenceMetadata` from `result.response.inferenceSource` and `telemetryStore.ts` (`VERIFIED`)
- [x] Build centralized prompt library (`src/ai/prompts/index.ts`), Zod output schemas, and bounded 1-retry correction (`VERIFIED`)
- [x] Implement explicit cloud-sharing consent gate + clearly labeled offline demo templates (`src/services/ai/demoTemplateGenerator.ts`) (`VERIFIED`)
- [x] Build `DiagnosticsPage` & `HybridAIStatusPill` (`VERIFIED`)
- [x] Write 5 unit tests in `src/services/ai/hybridAIService.test.ts` + Diagnostics UI test (`VERIFIED`)

---

## Milestone 5 & 6 — Core Product Experience, AI Companion, and Settings
**Status:** `VERIFIED`

### Tasks
- [x] Landing page (`LandingPage.tsx`) with sample Three Futures preview & onboarding entry (`VERIFIED`)
- [x] Onboarding cloud-consent prompt, Auth screen (`AuthPage.tsx`), and Dashboard (`DashboardPage.tsx`) (`VERIFIED`)
- [x] Personal Decision DNA editor + local AI preference extractor (`ProfilePage.tsx`) (`VERIFIED`)
- [x] 7-step Decision Creation Wizard + draft persistence + real-stage processing view (`DecisionWizardPage.tsx`) (`VERIFIED`)
- [x] Three Futures showcase with 19-point structured depth & fact/assumption/hypothetical separation (`ThreeFuturesView.tsx`) (`VERIFIED`)
- [x] Interactive Timeline Explorer (`TimelineExplorerView.tsx`) (`VERIFIED`)
- [x] Future Comparison Dashboard with qualitative matrix, Recharts RadarChart (*Heuristic Estimate*), and live priority re-weighting (`ComparisonDashboardView.tsx`) (`VERIFIED`)
- [x] Non-destructive What-If? Simulator (`WhatIfSimulatorView.tsx`) (`VERIFIED`)
- [x] Private Decision Journal (`DecisionJournalView.tsx`) (`VERIFIED`)
- [x] Cloud AI Decision Companion multi-turn `startChat` (`CompanionChatView.tsx`) (`VERIFIED`)
- [x] Settings & Privacy screen with JSON export, consent toggle, theme toggle, and full deletion (`SettingsPage.tsx`) (`VERIFIED`)

---

## Milestone 7, 8 & 9 — Testing, Documentation, and Hackathon Demo Readiness
**Status:** `VERIFIED` (with documented environment boundaries for live Firebase deployment, Java/Emulator rules run, and Playwright browser E2E)

### Tasks
- [x] Run full strict TypeScript check (`tsc -b`), ESLint (`eslint .`), Vitest suite (8 files, 22 tests), and Vite production build (`dist/`) (`VERIFIED`)
- [x] Document exact verification results and boundaries in `TESTING.md` (`VERIFIED`)
- [x] Finalize `README.md`, `LICENSE` (Apache-2.0), `ARCHITECTURE.md`, `HYBRID_AI.md`, `DEMO_RUNBOOK.md`, and `docs/SETUP.md` (`VERIFIED`)
- [ ] Live Firebase deployment (`npx firebase-tools@latest init ailogic` + `deploy`) (`BLOCKED` — awaiting user Firebase project credentials and CLI authentication)
