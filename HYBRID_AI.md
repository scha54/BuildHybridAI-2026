# Hybrid AI Architecture & Honest Telemetry

Doppelgänger uses **Firebase AI Logic (`firebase/ai`)** with explicit per-task `InferenceMode` routing and zero fabricated telemetry.

## Task Classification Table (`src/ai/taskConfig.ts`)

| Task | `InferenceMode` | Model Tier | Purpose |
| :--- | :--- | :--- | :--- |
| `extract_preferences` | `PREFER_ON_DEVICE` | Fast (`gemini-3.5-flash-lite` fallback) | Extract priorities, constraints, risk posture from raw notes |
| `summarize_decision` | `PREFER_ON_DEVICE` | Fast (`gemini-3.5-flash-lite` fallback) | Summarize decision brief and surface implicit assumptions |
| `extract_assumptions` | `PREFER_ON_DEVICE` | Fast (`gemini-3.5-flash-lite` fallback) | Extract unstated constraints/assumptions |
| `generate_three_futures` | `ONLY_IN_CLOUD` | Primary (`gemini-3.8-flash`) | Deep 19-point Safe / Balanced / Bold simulation + 30d..3y milestones |
| `generate_what_if_branch` | `ONLY_IN_CLOUD` | Primary (`gemini-3.8-flash`) | Non-destructive counterfactual assumption stress test |
| `companion_chat` | `ONLY_IN_CLOUD` | Primary (`gemini-3.8-flash`) | Multi-turn `startChat` grounded in active decision & approved DNA |

Cloud model IDs are remotely configurable via **Firebase Remote Config** (`remoteconfig.template.json`).

## On-Device Probing & User-Gesture Download

- Browser support is probed directly via `window.LanguageModel.availability()` in `src/services/ai/browserCapabilities.ts`.
- On the **Hybrid AI Diagnostics** page (`/diagnostics`), users can click **Prepare On-Device Model** (satisfying Chrome's user-gesture requirement) to invoke `GenerativeModel.initializeDeviceModel(onDownloadProgress)`.

## Telemetry Honesty Guarantee

`FirebaseHybridAIService` records `actualSource` strictly from `result.response.inferenceSource`:
- `InferenceSource.ON_DEVICE` → `'on_device'`
- `InferenceSource.IN_CLOUD` → `'in_cloud'` (and sets `fallbackUsed = true` when the task mode was `prefer_on_device`)
- `undefined` → `'unknown'`

Execution location is **never** guessed from response latency. When Firebase credentials are absent or the user runs in Demo Mode, the UI explicitly labels template outputs as `offline-demo-template` (`actualSource: 'unknown'`).
