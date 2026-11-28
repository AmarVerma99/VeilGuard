# VeilGuard — Local-First Privacy Shield & Hybrid AI Document Analyzer

> Built for **#BuildHybridAI 2026** using **Firebase AI Logic Hybrid Inference**, **App Check**, **Remote Config**, **Authentication**, **Cloud Firestore**, and **Firebase Hosting**.

**Live Demo:** https://veilguard-hybridai-26.web.app

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](./LICENSE)
[![Built with React + TypeScript + Vite](https://img.shields.io/badge/Stack-React%20%2B%20TypeScript%20%2B%20Vite-646cff)](./package.json)
[![Firebase AI Logic](https://img.shields.io/badge/Firebase-AI%20Logic%20Hybrid-orange)](https://firebase.google.com/docs/ai-logic/hybrid)

---

## Overview & Value Proposition

Teams and individuals routinely paste sensitive documents—customer escalation tickets with API keys, medical intake notes, vendor NDAs, and candidate resumes—into cloud AI tools. Doing so exposes Personally Identifiable Information (PII) and credentials to external servers.

**VeilGuard** solves this with a **Local-First Redact → Cloud-Analyze → Local-Rehydrate** pipeline powered by the **Firebase AI Logic Hybrid Inference SDK** (`firebase/ai`):

1. **Stage 1 — On-Device Privacy Shield (`InferenceMode.PREFER_ON_DEVICE`):**
   - Combines a deterministic regex/secret guardrail (API keys, emails, SSNs, credit cards, IPs, phones, medical IDs) with **Gemini Nano** running locally in Chrome via Firebase AI Logic.
   - Replaces sensitive values with typed placeholders (`[PERSON_1]`, `[API_KEY_1]`, `[EMAIL_1]`) while keeping the `placeholder → originalValue` map **strictly in browser RAM**.
   - Automatically falls back to Cloud Gemini when running on a browser without Gemini Nano, while still keeping deterministic regex masking 100% local.
2. **Stage 2 — Cloud Deep Analysis (`InferenceMode.PREFER_IN_CLOUD`):**
   - Sends **only the redacted text** to Cloud Gemini (`gemini-2.5-flash` via Remote Config) for structured JSON risk scoring, compliance findings, recommended action items, and a safe rewrite.
   - Falls back to on-device inference if the user goes offline (when Gemini Nano is available).
3. **Stage 3 — Local-Only Re-Hydration & Sanitized Persistence:**
   - Restores original names and identifiers into the generated rewrite strictly inside browser memory before copy/export.
   - Optionally saves **only sanitized reports and hybrid inference telemetry** (never raw PII) to Cloud Firestore under strict user-owned security rules.

---

## Key Features

- **Real-Time Hybrid Telemetry Bar:** Displays which engine executed Stage 1 (`ON_DEVICE` vs `IN_CLOUD` / `REGEX_ONLY`) and Stage 2 (`IN_CLOUD` vs `ON_DEVICE`), exact execution latency in milliseconds, and a **`Raw PII Sent to Cloud: 0 bytes`** indicator.
- **Cloud Payload Proof Inspector:** Inspect the exact sanitized prompt body transmitted to Firebase AI Logic Stage 2 to verify zero raw PII left the browser.
- **Interactive Redaction Diff:** Click highlighted placeholder pills to toggle masking on/off or add custom project codenames/terms before cloud analysis.
- **4 One-Click Demo Scenarios:** Production Support Outage Ticket (with leaked `sk_demo_` key), Cardiology Patient Intake Note, Vendor NDA Clause, and HR Candidate Debrief.
- **Mode Switcher for Live Verification:** Switch between `Auto Hybrid`, `Prefer On-Device`, `Only On-Device`, and `Only Cloud` to test both local and fallback paths.
- **Full Firebase Ecosystem:**
  - `firebase/ai`: Hybrid inference (`InferenceMode.PREFER_ON_DEVICE`, `InferenceMode.PREFER_IN_CLOUD`, `InferenceSource`, `Schema`).
  - `firebase/app-check`: reCAPTCHA Enterprise + debug token support.
  - `firebase/auth`: Google Sign-In + 1-click Guest (Anonymous) mode for instant judge evaluation.
  - `firebase/firestore`: Offline-enabled persistence of sanitized audits (`/users/{uid}/audits/{auditId}`) protected by `firestore.rules`.
  - `firebase/remote-config`: Remote control of `cloud_model_name`, `prefer_on_device_redaction`, `max_on_device_chars`, and `default_analysis_focus`.

---

## Project Structure

```text
VeilGuard/
├── LICENSE                      # Apache License 2.0
├── README.md                    # Documentation & setup guide
├── SRS.md                       # Software Requirements Specification
├── VeilGuard_Step_By_Step_Execution_Guide.pdf # Complete hackathon execution guide
├── public/
│   ├── favicon.svg              # App icon
│   └── manifest.webmanifest     # PWA manifest
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── firebase.json                # Hosting, Firestore rules, Remote Config template
├── firestore.rules              # Strict per-user ownership & schema validation
├── remote_config.json           # Remote Config parameter definitions
├── .env.example                 # Environment variable template
└── src/
    ├── main.tsx
    ├── App.tsx                  # Workspace orchestration & state
    ├── index.css
    ├── types/
    │   └── privacy.ts           # Domain & telemetry types
    ├── data/
    │   └── sampleDocs.ts        # 4 one-click realistic test documents
    ├── services/
    │   ├── firebase.ts          # App, App Check, AI Logic, Auth, Firestore, Remote Config
    │   ├── ai/
    │   │   ├── hybridClient.ts  # Firebase AI Logic wrapper & Chrome Nano capability probe
    │   │   ├── redactorAgent.ts # Stage 1: PREFER_ON_DEVICE entity extraction
    │   │   └── analyzerAgent.ts # Stage 2: PREFER_IN_CLOUD structured risk & rewrite analysis
    │   ├── privacy/
    │   │   ├── regexGuard.ts    # Deterministic secret/PII detector & catalog builder
    │   │   └── rehydrate.ts     # In-memory placeholder re-hydration & diff segmenter
    │   └── storage/
    │       └── auditRepo.ts     # Firestore CRUD for sanitized audits
    └── components/
        ├── HeaderBar.tsx        # Capability badge, online status, mode selector, auth
        ├── TelemetryBar.tsx     # Stage 1/2 engine badges, latency, 0-PII meter
        ├── InputPanel.tsx       # Document editor, file upload, presets, custom terms
        ├── RedactionDiff.tsx    # Interactive masked preview & Cloud Payload Inspector
        ├── AnalysisPanel.tsx    # Risk score, findings, action items, local re-hydration
        ├── HistoryDrawer.tsx    # Firestore sanitized audit history
        └── SystemConfigModal.tsx# App Check, Remote Config, and Gemini Nano diagnostics
```

---

## Local Setup & Firebase Deployment

### Prerequisites
- **Node.js 18+** (tested on Node 22)
- A Firebase project with **Firebase AI Logic**, **Authentication** (Google + Anonymous), **Cloud Firestore**, **Remote Config**, and **App Check** enabled.
- *(Optional for on-device execution)* Chrome Desktop with Gemini Nano flags enabled:
  - `chrome://flags/#prompt-api-for-gemini-nano` → **Enabled**
  - `chrome://flags/#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**

### 1. Clone & Install

```bash
git clone https://github.com/AmarVerma99/VeilGuard.git
cd VeilGuard
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env.local
```

Fill in `.env.local` with your Firebase Web App credentials from **Firebase Console → Project Settings → Your apps**:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_RECAPTCHA_ENTERPRISE_KEY` (and set `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=true` for localhost testing, then register the console-printed debug token UUID under **App Check → Apps → Manage debug tokens**).

### 3. Provision Firebase Services via CLI

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use <YOUR_FIREBASE_PROJECT_ID>
npx -y firebase-tools@latest init ailogic
npx -y firebase-tools@latest deploy --only firestore:rules,remoteconfig
```

### 4. Run Tests & Start Locally

```bash
npm test
npm run dev
```

### 5. Build & Deploy to Firebase Hosting

```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting
```

---

## License

Licensed under the **Apache License, Version 2.0**. See [LICENSE](./LICENSE) for details.
