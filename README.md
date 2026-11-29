# Doppelgänger

**Privacy-First AI-Powered Personal Decision Simulator** — built for the Firebase Hybrid AI Hackathon 2026.

> *"Your future isn't written. Explore what it could become."*

Doppelgänger transforms consequential personal and career decisions into three structured hypothetical futures (**Safe**, **Balanced**, and **Bold**), explicitly separating **grounded facts** from **unverified assumptions** and **hypothetical outcomes** — powered by **Firebase AI Logic Hybrid Inference**.

## Key Capabilities

- **True Hybrid AI Routing (`firebase/ai`)**:
  - `InferenceMode.PREFER_ON_DEVICE` (Chrome Gemini Nano via `window.LanguageModel`, with `gemini-3.5-flash-lite` fallback) for Decision DNA preference extraction and brief summarization.
  - `InferenceMode.ONLY_IN_CLOUD` (`gemini-3.8-flash` via Remote Config) for deep 19-point Three Futures synthesis, What-If counterfactual branching, and multi-turn Companion chat.
  - **Honest Telemetry**: Records `actualSource` directly from `result.response.inferenceSource` (`on_device` | `in_cloud` | `unknown`), visible globally and on `/diagnostics`.
- **7-Step Decision Wizard & Draft Persistence**: Structured capture of question, current situation, 2–6 options, constraints, financial runway, assumptions, uncertainties, and priority weights.
- **Three Futures + 30d–3y Timeline + Comparison Radar**: Expandable horizons (`30d`, `90d`, `6m`, `1y`, `3y`), qualitative comparison matrix, and interactive priority re-weighting over Recharts Radar visualizations (explicitly labeled as *Heuristic Estimates*).
- **Non-Destructive What-If Simulator & Decision Journal**: Challenge assumptions without mutating baseline futures, track preferred paths, and log reflections/outcomes.
- **Owner-Isolated Firebase Security**: Firebase Auth (Google + Email/Password + Demo Mode), App Check replay protection (`useLimitedUseAppCheckTokens: true`), Remote Config, strict owner-only `firestore.rules`, JSON workspace export, and full data/account deletion.

## Quick Start

```bash
npm install
npm run dev
```

Without `.env.local` credentials, Doppelgänger launches in **Demo Mode** with `localStorage` persistence, a preloaded fictional sample decision, and clearly labeled offline demo templates. See [`docs/SETUP.md`](docs/SETUP.md) for live Firebase configuration.

## Documentation

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — System layers, storage boundary, and security model
- [`HYBRID_AI.md`](HYBRID_AI.md) — Hybrid inference task routing and telemetry honesty
- [`TESTING.md`](TESTING.md) — Executed verification commands and test coverage
- [`DEMO_RUNBOOK.md`](DEMO_RUNBOOK.md) — Pre-demo checklist and 2m30s presentation script
- [`docs/SETUP.md`](docs/SETUP.md) — Local setup and Firebase deployment steps

## License

Licensed under the [Apache License 2.0](LICENSE).
