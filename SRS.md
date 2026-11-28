# Software Requirements Specification (SRS)
## Project: **VeilGuard** — Local-First Privacy Shield & Hybrid AI Document Analyzer

- **Version:** 1.0  
- **Date:** November 28, 2026  
- **Repository:** https://github.com/AmarVerma99/VeilGuard  
- **Target Hackathon:** [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/)  
- **Submission Deadline:** December 1, 2026 @ 3:30 AM GMT+5:30  
- **Target Track:** Best Web / Chrome App ($3,000) & Grand Prize ($10,000)  
- **License:** Apache License 2.0 (Open Source)  

---

## 1. Executive Summary

### 1.1 Problem Statement
Knowledge workers, healthcare coordinators, legal teams, HR recruiters, and engineers routinely paste sensitive documents (patient notes, contracts, support tickets, resumes, incident logs) into cloud AI tools to summarize, audit risks, or draft replies. Doing so leaks Personally Identifiable Information (PII), secrets, and confidential clauses to external servers—creating privacy, compliance, and trust risks. Conversely, purely local models lack the deep reasoning and long-context synthesis needed for thorough document analysis.

### 1.2 Solution: VeilGuard
**VeilGuard** is a React + TypeScript + Vite web application powered by **Firebase AI Logic Hybrid Inference** that implements a **Local-First Redact → Cloud-Analyze → Local-Rehydrate** workflow:
1. **On-Device Redaction (`InferenceMode.PREFER_ON_DEVICE`):** Sensitive entities (names, emails, phone numbers, IDs, financial/medical figures, API keys) are detected and masked **locally in Chrome via Gemini Nano** (+ a deterministic regex safety layer) so raw PII never leaves the browser.
2. **Cloud Deep Analysis (`InferenceMode.PREFER_IN_CLOUD`):** Only the **sanitized, redacted text** is sent to cloud Gemini via Firebase AI Logic for risk auditing, compliance checks, structured summaries, and professional rewrites—automatically falling back to on-device execution if the user goes offline, or falling back to cloud if the user's browser lacks Gemini Nano.
3. **Local-Only Re-Hydration:** Placeholder tokens (e.g., `[PERSON_1]`, `[EMAIL_1]`) in the cloud-generated rewrite are restored back to original values strictly in browser memory before copying/exporting.

### 1.3 Why Hybrid Inference Is Essential Here
- **Privacy:** Sensitive raw text stays on the user's device.
- **Zero-Latency & Offline Support:** PII detection and quick summaries run instantaneously on-device even with Wi-Fi disabled.
- **Universal Availability:** Judges or users on browsers without Gemini Nano automatically fall back to cloud inference with clear UI transparency, ensuring 100% uptime.

---

## 2. Scope & Target Users

### 2.1 Target Users
- **Privacy-conscious professionals:** Legal, HR, healthcare, finance, and customer support staff summarizing or rewriting sensitive communications.
- **Developers & Security teams:** Auditing incident reports or logs before sharing externally without leaking API keys/IPs/tokens.
- **Hackathon Judges:** Testing live via a hosted Firebase Hosting URL (with or without Chrome Gemini Nano enabled).

### 2.2 In-Scope (MVP for 60-Hour Build)
- Single-page React + TypeScript + Vite web app deployed on **Firebase Hosting**.
- **Firebase AI Logic** (`firebase/ai`) hybrid inference with explicit engine telemetry (`ON_DEVICE` vs `IN_CLOUD`).
- **Hybrid PII Redaction Engine** (Gemini Nano on-device + deterministic regex guardrail + manual span toggle).
- **Cloud Deep Analysis Modes:** Executive Summary, Risk & Compliance Audit, Action Items, and Safe Rewrite.
- **Local-Only Re-Hydration** of rewritten output.
- **Firebase App Check** (reCAPTCHA Enterprise + debug token support).
- **Firebase Auth** (Google Sign-In + 1-click Guest/Anonymous session for frictionless judge testing).
- **Cloud Firestore** storage of **sanitized** reports and inference metrics only (never raw PII).
- **Firebase Remote Config** for dynamic model selection, fallback thresholds, and feature flags.
- **1-Click Sample Scenarios** + **Inference Mode Override Controls** for instant live demonstration.

### 2.3 Out-of-Scope (Post-Hackathon)
- Native iOS/Android binaries or browser extension packaging (can be added later on top of the same Firebase backend).
- OCR / multi-page PDF binary parsing (MVP accepts pasted text and `.txt` / `.md` / `.csv` / `.json` file uploads).
- Multi-user team workspaces / RBAC.

---

## 3. Functional Requirements

### FR-1: Hybrid Inference Pipeline (`firebase/ai`)
- **FR-1.1:** Initialize Firebase AI Logic with `getAI(app, { backend: new GoogleAIBackend() })`.
- **FR-1.2:** Stage 1 (PII Detection & Redaction) shall instantiate a `GenerativeModel` with `mode: InferenceMode.PREFER_ON_DEVICE` and request structured JSON entity values/categories.
- **FR-1.3:** Stage 2 (Deep Document Analysis) shall run on the **redacted text only**, using `InferenceMode.PREFER_IN_CLOUD` (falling back to on-device when offline if supported), returning structured JSON (summary, risk score, findings, action items, safe rewrite).
- **FR-1.4:** Expose an **Inference Mode Selector** in the UI (`Auto Hybrid (Recommended)`, `Prefer On-Device`, `Only On-Device`, `Only Cloud`) so users and judges can verify both local and cloud execution paths on demand.
- **FR-1.5:** Surface device capability status cleanly and display non-blocking guidance if Gemini Nano is unavailable (automatically routing via cloud fallback).

### FR-2: Dual-Layer PII Redaction & Interactive Diff
- **FR-2.1:** Combine AI-detected entities (Person names, Organizations, Locations, Dates of Birth, Medical terms/IDs) with deterministic regex detectors (Email, Phone, SSN/National ID, Credit Card, IPv4, JWT/API Keys) so obvious secrets are caught deterministically.
- **FR-2.2:** Replace detected items with numbered typed placeholders (`[PERSON_1]`, `[EMAIL_1]`, `[SECRET_1]`) and keep the `placeholder -> originalValue` map **strictly in React in-memory state** (never persisted to Firestore or localStorage).
- **FR-2.3:** Display an interactive **Redacted Preview** where users can click any masked entity to un-redact/re-redact it or add a custom keyword/phrase to mask before cloud analysis.

### FR-3: Privacy Telemetry & Audit Dashboard
- **FR-3.1:** Display a real-time **Privacy & Engine Telemetry Bar** for every run:
  - Stage 1 Engine used (`ON_DEVICE` vs `IN_CLOUD` / `REGEX_ONLY`), latency (ms), and entities masked count.
  - Stage 2 Engine used (`IN_CLOUD` vs `ON_DEVICE`), latency (ms).
  - **Privacy Guarantee Counter:** Shows `Raw PII Bytes Sent to Cloud: 0` when Stage 1 ran locally/regex and only redacted text was transmitted to Stage 2.
- **FR-3.2:** Provide a **Cloud Payload Inspector** modal/drawer in the UI showing the *exact sanitized payload* sent to the cloud model so judges can visually verify zero raw PII left the browser.

### FR-4: Local-Only Re-Hydration & Export
- **FR-4.1:** For the "Safe Rewrite" output, offer a toggle: **Show Redacted** vs **Re-Hydrate Locally**, which substitutes `[PERSON_1]`, etc. back to original values strictly inside browser memory.
- **FR-4.2:** Allow 1-click copy and `.md` / `.txt` download of either the redacted report or the locally re-hydrated rewrite.

### FR-5: One-Click Demo Presets & File Import
- **FR-5.1:** Include 4 realistic built-in sample documents:
  1. *Patient Intake Note (Healthcare)*
  2. *Vendor MSA / NDA Snippet (Legal)*
  3. *Customer Escalation Ticket with API Key & Email (Engineering/Support)*
  4. *Candidate Resume & Salary Expectation (HR)*
- **FR-5.2:** Support drag-and-drop / file picker upload of `.txt`, `.md`, `.json`, and `.csv` files.

### FR-6: Authentication (`firebase/auth`)
- **FR-6.1:** Support **Google Sign-In** for persistent user sessions.
- **FR-6.2:** Support **Continue as Guest (Anonymous Auth)** with 1 click so judges can evaluate authenticated Firestore persistence immediately without creating an account.

### FR-7: Sanitized Audit History (`firebase/firestore`)
- **FR-7.1:** Save completed analyses to Firestore under `/users/{uid}/audits/{auditId}`.
- **FR-7.2:** **Hard Privacy Rule:** Never write raw input text or the PII mapping dictionary to Firestore. Only store:
  - `title` (sanitized)
  - `category`
  - `redactedText`
  - `analysis` (summary, risk level, findings, action items, rewrite with placeholders)
  - `redactionCounts` (counts by category, e.g., `{ PERSON: 2, EMAIL: 1 }`)
  - `telemetry` (`stage1Engine`, `stage1LatencyMs`, `stage2Engine`, `stage2LatencyMs`, `online`)
  - `createdAt` timestamp
- **FR-7.3:** Enable Firestore offline persistence so saved sanitized audits remain viewable offline.

### FR-8: Dynamic Remote Configuration (`firebase/remote-config`)
- **FR-8.1:** Fetch Remote Config parameters at startup with safe defaults:
  - `cloud_model_name`
  - `prefer_on_device_redaction` (boolean)
  - `max_on_device_chars` (number)
  - `default_analysis_focus` (`audit` | `summary` | `rewrite`)
- **FR-8.2:** Surface active Remote Config values in a "System Config" modal/panel for architectural transparency.

### FR-9: App Check (`firebase/app-check`)
- **FR-9.1:** Initialize Firebase App Check before calling `getAI()` or Firestore.
- **FR-9.2:** Support `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` / `self.FIREBASE_APPCHECK_DEBUG_TOKEN` in development and reCAPTCHA Enterprise in production Firebase Hosting.

---

## 4. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Privacy & Security** | Raw PII and the de-anonymization dictionary must never leave browser memory during Stage 1 on-device execution and must never be stored in Firestore, analytics, or console logs in production. |
| **Performance** | Initial web app load < 2.0s on broadband; UI remains responsive with clear loading states during inference. |
| **Resilience** | App functions end-to-end when: (a) browser lacks Gemini Nano (falls back to cloud), or (b) browser is offline (Stage 1 + offline Stage 2 run on-device if Gemini Nano is available; regex shield works even offline without Nano). |
| **Usability / Design** | Modern security-workbench UI (Input & Redaction Diff on left, Analysis & Telemetry on right). Responsive for desktop and tablet viewports. |
| **Code Quality & Open Source** | TypeScript strict mode, modular services, detailed `README.md` with setup instructions, `.env.example`, and root `LICENSE` file (Apache 2.0) detectable by GitHub. |

---

## 5. System Architecture & Tech Stack

### 5.1 Technology Stack
- **Frontend:** React + TypeScript + Vite
- **Styling & UI:** Tailwind CSS + Lucide React icons
- **Firebase SDK (`firebase@latest`):**
  - `firebase/app`
  - `firebase/ai` (`getAI`, `getGenerativeModel`, `GoogleAIBackend`, `InferenceMode`, `Schema`)
  - `firebase/app-check` (`initializeAppCheck`, `ReCaptchaEnterpriseProvider`)
  - `firebase/auth` (`GoogleAuthProvider`, `signInWithPopup`, `signInAnonymously`)
  - `firebase/firestore` (`getFirestore`, persistent local cache)
  - `firebase/remote-config` (`getRemoteConfig`, `fetchAndActivate`)
- **Hosting:** Firebase Hosting (`firebase.json`)

### 5.2 High-Level Data Flow

```text
[User Input / Sample Doc]
        │
        ▼  (In-Browser Memory Only)
┌───────────────────────────────────────────────────────────┐
│ Stage 1: Local Privacy Shield                             │
│  1. Deterministic Regex Pass (Emails, Keys, SSNs, Phones) │
│  2. Firebase AI Logic (InferenceMode.PREFER_ON_DEVICE)    │
│     -> Gemini Nano (Chrome) or Cloud Fallback if missing  │
│  3. Builds in-memory Map<Placeholder, OriginalValue>      │
└───────┬──────────────────────────────────┬────────────────┘
        │ Redacted Text Only               │ PII Map (RAM only,
        ▼                                  │ never persisted)
┌───────────────────────────────────────┐  │
│ Stage 2: Deep Analysis                │  │
│  Firebase AI Logic                    │  │
│  (InferenceMode.PREFER_IN_CLOUD)      │  │
│  -> Cloud Gemini (or On-Device if     │  │
│     offline & Nano available)         │  │
└───────┬───────────────────────────────┘  │
        │ Structured JSON Report           │
        ├──────────────────┐               │
        ▼                  ▼               ▼
[Cloud Firestore]   [Local Re-Hydration Engine]
(Sanitized report    (Substitutes placeholders back
 + telemetry only)    to original values in browser)
```

### 5.3 Repository Structure

```text
VeilGuard/
├── LICENSE                      # Apache 2.0
├── README.md                    # Detailed architecture, setup, and hackathon guide
├── SRS.md                       # Software Requirements Specification
├── package.json
├── tsconfig.json
├── vite.config.ts
├── firebase.json                # Hosting, Firestore rules, Remote Config, Auth config
├── firestore.rules              # Strict per-user read/write & schema validation rules
├── remote_config.json           # Remote Config defaults template
├── .env.example                 # Firebase & App Check configuration placeholders
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── types/
    │   └── privacy.ts           # Entity, RedactionResult, AnalysisReport, Telemetry types
    ├── data/
    │   └── sampleDocs.ts        # 4 one-click demo scenarios
    ├── services/
    │   ├── firebase.ts          # App, App Check, Auth, Firestore, Remote Config init
    │   ├── ai/
    │   │   ├── hybridClient.ts  # Firebase AI Logic wrapper + inferenceSource/latency tracking
    │   │   ├── redactorAgent.ts # Stage 1: PREFER_ON_DEVICE structured entity extraction
    │   │   └── analyzerAgent.ts # Stage 2: PREFER_IN_CLOUD structured risk/rewrite analysis
    │   ├── privacy/
    │   │   ├── regexGuard.ts    # Deterministic PII/secret detector & tokenizer
    │   │   └── rehydrate.ts     # In-memory placeholder replacement & span builder
    │   └── storage/
    │       └── auditRepo.ts     # Firestore CRUD for sanitized audits
    └── components/
        ├── HeaderBar.tsx        # Auth status, Nano capability badge, Demo mode toggle
        ├── TelemetryBar.tsx     # On-device vs Cloud indicator, ms latency, 0-PII meter
        ├── InputPanel.tsx       # Textarea, file upload, sample selector, custom terms
        ├── RedactionDiff.tsx    # Highlighted interactive diff & payload inspector modal
        ├── AnalysisPanel.tsx    # Summary, Risk Score, Findings, Local Re-Hydrate Rewrite
        ├── HistoryDrawer.tsx    # Past sanitized audits from Firestore
        └── SystemConfigModal.tsx# Remote Config & App Check diagnostics
```

---

## 6. Firestore Data Model & Security Rules

### 6.1 Collection Path
`/users/{userId}/audits/{auditId}`

- `userId`: string (must match `request.auth.uid`)
- `title`: string (sanitized)
- `category`: `"healthcare" | "legal" | "support" | "hr" | "custom"`
- `redactedText`: string
- `redactionCounts`: map of category -> integer count
- `analysis`: object (`riskLevel`, `riskScore`, `executiveSummary`, `findings`, `actionItems`, `safeRewrite`)
- `telemetry`: object (`stage1Engine`, `stage1LatencyMs`, `stage2Engine`, `stage2LatencyMs`, `online`)
- `createdAt`: server timestamp

### 6.2 Security Rules Requirement
- Require `request.auth != null && request.auth.uid == userId`.
- Enforce schema validation on writes so unauthenticated or cross-user access and arbitrary malformed writes are rejected.

---

## 7. Hackathon Compliance Matrix

| Hackathon Requirement / Criterion | How VeilGuard Satisfies It |
| :--- | :--- |
| **Firebase AI Logic Runtime Call** | `firebase/ai` (`getAI`, `getGenerativeModel`, `InferenceMode`) powers both Stage 1 (`PREFER_ON_DEVICE`) and Stage 2 (`PREFER_IN_CLOUD`). |
| **Firebase App Check** | Enabled via `initializeAppCheck` (reCAPTCHA Enterprise + debug token support). |
| **Other Firebase Products** | **Auth** (Google + Guest), **Firestore** (sanitized audit persistence + offline cache), **Remote Config** (dynamic model/threshold flags), **Hosting** (live demo URL). |
| **Public Repo + OSS License** | https://github.com/AmarVerma99/VeilGuard with `LICENSE` (Apache 2.0) at root + full setup instructions. |
| **Judging: Tech Implementation** | Dual-stage hybrid pipeline + deterministic regex defense-in-depth + live latency/engine telemetry. |
| **Judging: Design** | Focused security-workbench UI with interactive redaction diff, payload inspector, and 1-click presets. |
| **Judging: Potential Impact** | Directly solves enterprise/personal AI data leakage while maintaining cloud-grade analysis quality. |
| **Judging: Quality of Idea** | Non-obvious architectural split: privacy-critical redaction locally, compute-heavy analysis in the cloud, re-hydration locally. |

---

## 8. Demo Video Script Outline (≤ 3 Minutes)

1. **0:00–0:25 — Hook & Problem:** Show what happens when someone pastes a customer ticket with an API key & user PII into a normal cloud AI. Introduce **VeilGuard**.
2. **0:25–1:15 — Stage 1 On-Device Demo (Offline Proof):** Click a sample document → toggle Chrome **Offline** (or show Gemini Nano active) → run **Shield & Redact**. Show `ON_DEVICE` badge, sub-second latency, and interactive diff highlighting masked entities.
3. **1:15–2:05 — Stage 2 Cloud Analysis & Payload Proof:** Restore network → run **Deep Risk Audit & Safe Rewrite**. Open the **Cloud Payload Inspector** to prove `0 raw PII bytes` were sent to the cloud. Toggle **Re-Hydrate Locally** to restore real names/emails only in the browser.
4. **2:05–2:40 — Firebase Stack Walkthrough:** Highlight Firebase AI Logic (`PREFER_ON_DEVICE` / `PREFER_IN_CLOUD`), App Check, Remote Config, Auth, and Firestore sanitized history.
5. **2:40–3:00 — Wrap-up & Live URL.**
