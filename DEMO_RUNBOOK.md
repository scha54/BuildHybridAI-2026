# Doppelgänger — Hackathon Demo Runbook (2m 30s)

## Pre-Demo Verification Checklist

- [ ] `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass cleanly.
- [ ] If demonstrating live Firebase AI Logic: confirm `.env.local` has valid `VITE_FIREBASE_*` keys, App Check debug token is registered in Firebase Console, and `npx firebase-tools@latest init ailogic` has been run.
- [ ] If demonstrating in Chrome Desktop with Gemini Nano: open `/diagnostics` first and verify `window.LanguageModel.availability()` shows `available` (or click **Prepare On-Device Model**).
- [ ] If running offline / without credentials: Demo Mode automatically activates with clearly labeled fictional sample data and offline demo templates.

## 2m 30s Presentation Script

1. **0:00 – 0:25 | The Problem & Hook (`/`)**
   - Show the landing page: *"Your future isn't written. Explore what it could become."*
   - Explain why generic AI chat gives single-track overconfident advice on life decisions.
2. **0:25 – 0:55 | Hybrid AI Diagnostics & Privacy (`/diagnostics` & `/profile`)**
   - Show `/diagnostics`: live probe of `window.LanguageModel.availability()`, explicit `PREFER_ON_DEVICE` vs `ONLY_IN_CLOUD` routing table, Remote Config model parameters (`gemini-3.8-flash`, `gemini-3.5-flash-lite`), and explicit Cloud Consent control.
   - Show `/profile`: paste notes into the Local-First Preference Extractor (`PREFER_ON_DEVICE`) and highlight honest `actualSource` telemetry.
3. **0:55 – 1:40 | Sample Three Futures & 19-Point Depth (`/demo`)**
   - Open *"Should I leave my stable job to build an AI startup?"* (Maya Lin).
   - Switch between **Safe**, **Balanced**, and **Bold** paths — highlight explicit visual separation of **Grounded Facts**, **Key Assumptions**, and **Hypothetical Upsides/Downsides**.
   - Open **Timeline Explorer** (`30d` → `3y`) and **Compare & Re-Weight** (Recharts Radar + live priority sliders + explicit *Heuristic Estimate* label).
4. **1:40 – 2:15 | Non-Destructive What-If & Companion (`/demo` tabs)**
   - Run a **What-If?** branch (*"What if enterprise sales cycles take 6 months?"*) and show baseline vs. branched heuristic deltas without mutating the original futures.
   - Ask a question in **AI Decision Companion** and show grounded, non-prescriptive advice.
5. **2:15 – 2:30 | User Autonomy & Security (`/settings`)**
   - Show JSON workspace export, owner-only `firestore.rules`, and one-click data/account deletion.
