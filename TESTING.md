# Doppelgänger — Testing & Verification Report

This document records the exact commands executed after the final code edits, observed test results, and verification boundaries.

## Automated Checks Executed (All Passing)

| Check | Command | Result | Scope |
| :--- | :--- | :--- | :--- |
| TypeScript (`tsc -b`) | `npm run typecheck` | **Passed (0 errors)** | `tsconfig.app.json` (`strict: true`, `noUncheckedIndexedAccess: true`) & `tsconfig.node.json` |
| ESLint | `npm run lint` | **Passed (0 errors, 0 warnings)** | Full workspace (`eslint.config.js`) |
| Vitest Suite | `npm test` (`vitest run`) | **Passed (8 files, 22 tests)** | Domain engine, env validation, local storage, Hybrid AI routing/telemetry/retry, App shell, Diagnostics, 7-step Wizard, Simulation Workspace |
| Production Build | `npm run build` (`tsc -b && vite build`) | **Passed (built in 16.78s)** | 2,595 modules bundled into `dist/` |

## Vitest Test Files Breakdown (`22 / 22` passed)

1. `src/domain/decisionEngine.test.ts` (**8 tests**)
   - Validates sample profile and 3-futures Zod schema payloads
   - Rejects malformed AI scenario payloads
   - Validates wizard steps 1–3 and catches missing required inputs
   - Normalizes scenario path order (`safe`, `balanced`, `bold`) and milestone order (`30d`..`3y`)
   - Recomputes weighted heuristic scores dynamically when priorities shift
   - Derives side-by-side qualitative comparison matrix with explicit *Heuristic Estimate* disclaimer
   - Applies non-destructive What-If branches while keeping original scenarios intact
   - Creates default user profile and serializes workspace export JSON
2. `src/services/ai/hybridAIService.test.ts` (**5 tests**)
   - Routes `extractPreferences` with `InferenceMode.PREFER_ON_DEVICE` and records honest `on_device` telemetry (succeeds without cloud consent when on-device is ready)
   - Enforces cloud consent gate for `ONLY_IN_CLOUD` and cloud fallback when on-device is unavailable
   - Marks `fallbackUsed: true` honestly when `PREFER_ON_DEVICE` executes `in_cloud`
   - Performs bounded 1-retry corrective prompt on malformed JSON before succeeding
   - Classifies quota (`429`) errors and executes multi-turn `startChat` for AI Decision Companion
3. `src/services/storage/localDemoStorage.test.ts` (**2 tests**)
   - Seeds sample profile, decision, and 3 scenarios in Demo Mode
   - Persists/deletes journal entries, exports workspace JSON, and deletes all user data
4. `src/config/env.test.ts` (**2 tests**)
   - Gracefully detects missing Firebase env keys without crashing
   - Parses complete Firebase config, App Check site key, and emulator toggle
5. `src/App.test.tsx` (**1 test**) — Landing hero headline & navigation shell
6. `src/features/diagnostics/DiagnosticsPage.test.tsx` (**1 test**) — Browser Prompt API status, Remote Config defaults, and routing table
7. `src/features/decisions/DecisionWizardPage.test.tsx` (**1 test**) — Step validation, 7-step progression, local summary, and Demo Template simulation generation
8. `src/features/scenarios/SimulationWorkspacePage.test.tsx` (**2 tests**) — Sample scenario rendering across Three Futures, Timeline Explorer, Compare & Re-Weight, What-If Simulator, Decision Journal, and AI Companion

## Verification Boundaries / Not Executed Locally

- **Firestore Emulator Security Rules Tests**: Not executed locally because Java (`java`) and global `firebase` CLI are not installed in this environment. `firestore.rules` was authored following `firestore-rules-creation` patterns (owner-only `/users/{uid}/...`, domain validators on both `create` and `update`, immutable `uid`/`createdAt`, strict field allowlists and size caps) and requires `npx firebase-tools@latest deploy --only firestore:rules --dry-run` / emulator validation in an environment with Firebase CLI + Java.
- **Playwright Browser E2E Suite**: Playwright (`playwright`) is not installed in this workspace; critical user journeys were exercised via Vitest + React Testing Library integration tests in `jsdom` instead.
- **Live Firebase AI Logic & Chrome Gemini Nano**: Requires user `.env.local` Firebase project credentials, `npx firebase-tools@latest init ailogic`, App Check registration, and Chrome 139+ desktop with Gemini Nano enabled.
