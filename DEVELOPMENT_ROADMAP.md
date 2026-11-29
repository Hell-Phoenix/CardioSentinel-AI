# CardioSentinel AI — Master Development Roadmap & Dual-Experience Build Sequence

> **Current Position:** Stage 2 Dual-Experience Frontend Foundation Implemented (`frontend/`), Architecture & Consent Governance Expanded  
> **Strict Stage Gate:** No backend FastAPI server, PostgreSQL migrations, or ML model training started inside this milestone (`Stage 3+` follows after Stage 2 integration sign-off).

---

## 1. Revised Multi-Stage Program Roadmap

```mermaid
flowchart LR
    S1["Stage 1: Research & Dual-Experience Blueprint"] --> S2["Stage 2: Dual-Portal Frontend SPA (Clinical + Individual + RBAC Sim)"]
    S2 --> S3["Stage 3: Shared FastAPI Core + Isolated Postgres Schemas + JWT RBAC + Consent Engine"]
    S3 --> S4["Stage 4: Track A (XGBoost/SHAP) + Track B (PyTorch 1D/Grad-CAM) Training Pipelines"]
    S4 --> S5["Stage 5: Clinical/Consumer Integration Tests, TRIPOD+AI Audit & Container Hardening"]
```

| Stage | Scope | Key Deliverables | Exit Gate |
| :--- | :--- | :--- | :--- |
| **Stage 1 (Done)** | Research & Architecture Blueprint | Dual-track dataset audit (`DATASET_RESEARCH.md`), ML rigor (`ML_RESEARCH_METHODOLOGY.md`), dual-portal RBAC, privacy/consent, DB & API specifications | Complete technical review & ADR alignment |
| **Stage 2 (Active Milestone)** | Unified Dual-Experience Frontend SPA | Public Landing (`/`) + Access/Role Hub (`/access`) + **Personal Health Portal (8 consumer routes)** + **Clinical & Research Portal (10 professional routes)** running cleanly on local browser stores & deterministic client calculators | Zero TypeScript errors, zero ESLint errors, clean Vite production chunking, cross-portal role isolation verified |
| **Stage 3 (Next Backend Phase)** | Shared Services Gateway & Persistence | FastAPI `/api/v1` gateway, JWT RBAC middleware, PostgreSQL 16 isolated consumer & clinical schemas with RLS, S3/MinIO waveform storage, real *Doctor Connect* consent enforcement | OpenAPI schema parity, integration tests confirming `403 consent-required` for unshared records |
| **Stage 4 (ML & Signal Pipelines)** | Model Training & Calibration | Track A calibrated gradient boosted models (`stratified CV`, Isotonic/Platt, TreeSHAP); Track B `NeuroKit2`/`wfdb` DSP + `xresnet1d101` (PTB-XL `strat_fold` 10) + inter-patient DS1/DS2 arrhythmia CNN + 1D Grad-CAM | Holdout calibration (`Brier`, `ECE`), macro-AUC & subgroup fairness verification |
| **Stage 5 (Full Verification)** | End-to-End Binding & Audit | Swap browser adapters cleanly to `/api/v1` endpoints, automated Playwright user journeys across all 4 roles, TRIPOD+AI export package, Docker Compose deployment | Full E2E + security + medical disclaimer compliance pass |

---

## 2. Revised Stage 2 Frontend Development Sequence

To build and extend a unified **Dual-Experience Cardiovascular Platform** without creating tangled clinical/consumer components or leaked data boundaries, development follows seven clean architectural phases:

### Phase 2.1 — Shared Design System, Spatial Materials & Acoustics
1. Configure Tailwind v4 tokens (`src/index.css` & `src/config/theme.ts`) supporting Dark (*Liquid Telemetry Night*) and Light (*Frosted Alabaster*) modes cleanly across UI cards, Recharts charts, and WebGL canvases.
2. Extend dedicated consumer sanctuary styling variables (`--personal-rose`, `.personal-sanctuary-card`) cleanly without diluting clinical instrumentation views.
3. Implement accessible primitives (`components/ui/*`), reduced-motion aware Motion primitives, and user-mutable Web Audio tactile feedback (`soundEngine.ts`).

### Phase 2.2 — Shared Canonical Contracts, RBAC Types & Calculators
1. Define clinical domain contracts (`src/types/clinical.ts`), consumer personal domain contracts (`src/types/personal.ts`), and 4-role RBAC permission definitions (`src/types/roles.ts`).
2. Enforce physiological validation rules (`zod` + `src/config/clinicalReferences.ts`) covering ACC/AHA blood pressure, NCEP lipids, ADA glycemic thresholds, WHO BMI, and `SBP > DBP`.
3. Implement deterministic baseline calculators (`src/lib/utils.ts`, `src/features/risk/riskAnalysisEngine.ts`) strictly preserving Framingham / PREVENT / CVD 70k / UCI endpoint boundaries.

### Phase 2.3 — Isolated Client State Stores & Consent Bridge
1. `useAppStore` (`cardiosentinel-settings`): persists UI preferences, acoustic settings, notifications, and active **Simulated Role Session** (`switchSimulatedRole` across `individual`, `clinician`, `researcher`, `administrator`).
2. `useClinicalCohortStore` (`cardiosentinel-cohort-v1`): manages synthetic clinical patients, multi-visit risk timelines, and dashboard queues.
3. `usePersonalHealthStore` (`cardiosentinel-personal-v1`): isolates individual onboarding profiles, 6-metric tracker logs, personal ECG strips, reminders, milestones, *My Heart* checks, and revocable *Doctor Connect* consent grants + immutable sharing audit events.

### Phase 2.4 — Role-Scoped Shells, Public Landing & Access Hub
1. Build `MarketingLayout` (`/` & `/access`) and `AccessPortalPage` (`/access`) with simulated 4-role selection and capability comparison matrix.
2. Build `RoleGuard` enforcing route-level boundaries (`individual` -> `/personal/*`; `clinician|researcher|administrator` -> `/overview..`; `researcher|administrator` -> `/ai-intelligence` & `/research`).
3. Build `ClinicalShell` (collapsible sidebar rail, `Ctrl+K` command search, notifications, role dropdown) and `PersonalShell` (warm consumer header, mobile bottom thumb dock, Vaul drawer).

### Phase 2.5 — Clinical & Research Experience Pages
1. Implement `OverviewPage`, `PatientsPage` (including active consented shares bridge), `NewPatientPage`, `PatientProfilePage`, `NewAssessmentPage` (with hypertensive crisis notices), `RiskAnalysisPage` (What-If sliders & SHAP views), `EcgStudioPage` (12-lead WebGL, streaming sweep, calipers, bandpass/notch filters, CSV validation, MI simulation alert, 1D Grad-CAM), `AiIntelligencePage`, `ResearchCenterPage`, and `SettingsPage`.

### Phase 2.6 — Individual / Personal Health Portal Pages & Scientific Safety Matrix
1. Build 5-step `PersonalOnboardingPage` (demographics, health history, habits, local consent toggles).
2. Build `PersonalDashboardPage` (greeting, quick Add Measurement modal, vitals bento, trends chart, gentle reminders).
3. Build `PersonalMyHeartPage` (plain-English `"Explain this term"` helpers, endpoint/lab withholding gate, limitations, visit topics) and `PersonalEcgPage` (wearable CSV monitor + explicit heart attack distinction).
4. Build `PersonalTrackerPage` (6 metrics with Add/Edit/Delete + Daily/Weekly/Monthly charts + non-inference rules), `PersonalJourneyPage` (timeline), `PersonalInsightsPage` (indicator shifts & completeness), and `PersonalDoctorConnectPage` (selective sharing, JSON preview/export, permission revocation).
5. Embed `IndividualSafetyMatrixCard` distinguishing Long-Term Risk, ECG Abnormality Detection, Arrhythmia Classification, and 12-Lead MI Classification alongside emergency warning rules.

### Phase 2.7 — Code Splitting, Static Verification & Stage 3 Readiness
1. Configure route-level `React.lazy` splits in `AppRouter.tsx` and granular Rollup chunks in `vite.config.ts` isolating `vendor-plotly` and `vendor-recharts` from initial boot bundles.
2. Enforce clean `tsc -b --noEmit`, `eslint .`, and `vite build` gates prior to Stage 3 FastAPI + PostgreSQL integration.
