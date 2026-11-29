# CardioSentinel AI — System Architecture (Dual-Experience Platform)

> **Architectural Pattern:** Unified Service Architecture powering Two Isolated User Experiences  
> **Stage 2 Status (Implemented in `frontend/`):** React + TypeScript + Vite SPA with Personal Sanctuary Portal (`/personal/*`), Clinical & Research Portal (`/overview`..`/settings`), Simulated RBAC Hub (`/access`), and Shared Client Telemetry Engines  
> **Stage 3+ Target (Planned Only):** FastAPI Gateway, Shared Domain Micro-Services, PostgreSQL 16+ Row-Level Isolation, S3/MinIO Waveform Store, Celery/ARQ ML Workers

---

## 1. Unified Platform & Experience Isolation Topology

CardioSentinel AI strictly separates the **Individual / Personal Health Portal** and the **Clinical / Research Portal** at the navigation, visual, authorization, and data-ownership layers, while sharing domain inference, DSP signal processing, report generation, notification, and consent infrastructure underneath.

```mermaid
flowchart TB
    Landing["Public Landing (/) & Simulated Role Hub (/access)"]

    subgraph IndividualExp["Experience 1: Individual Health Portal (/personal/*)"]
        PShell["PersonalShell (Consumer Topbar + Mobile Bottom Dock + Vaul Sheet)"]
        PViews["Onboarding | Dashboard | My Heart | Personal ECG | 6-Metric Tracker | Journey | Insights | Doctor Connect"]
        PStore["usePersonalHealthStore (Local Browser Sanctuary Storage)"]
        PShell --> PViews --> PStore
    end

    subgraph ClinicalExp["Experience 2: Clinical & Research Portal"]
        CShell["ClinicalShell (Sidebar Rail + Breadcrumbs + Ctrl+K + Topbar)"]
        ClinViews["Overview | Patients | New Assessment | Risk Analysis | 12-Lead ECG Studio"]
        ResViews["RoleGuard [Researcher/Admin]: AI Intelligence | Research Center"]
        CStore["useClinicalCohortStore (Synthetic Research Cohort)"]
        CShell --> ClinViews --> CStore
        CShell --> ResViews
    end

    subgraph SharedCore["Shared Platform Services (Stage 2 Client Engines -> Stage 3 FastAPI Services)"]
        RBAC["Role & Permission Engine (ROLE_PERMISSION_MATRIX & RoleGuard)"]
        ConsentSvc["Consent & Doctor Connect Sharing Service (Explicit, Time-Bound, Revocable)"]
        RiskEng["Track A Risk & Guideline Engine (Framingham / PREVENT Calculators + XAI)"]
        EcgEng["Track B ECG Telemetry Engine (Plotly scattergl + Bandpass/Notch + Grad-CAM)"]
        ReportSvc["Report & Export Service (JSON Clinical/Personal Visit Summaries)"]
        AudioNotif["Notification & Calming Acoustic Service (useAppStore + soundEngine)"]
    end

    Landing --> RBAC
    RBAC -- "role === 'individual'" --> IndividualExp
    RBAC -- "role in ['clinician','researcher','administrator']" --> ClinicalExp
    PViews --> RiskEng
    PViews --> EcgEng
    PViews --> ReportSvc
    PViews --> ConsentSvc
    ClinViews --> RiskEng
    ClinViews --> EcgEng
    ClinViews --> ReportSvc
    ConsentSvc -. "Active Non-Revoked Grants ONLY" .-> ClinViews
```

---

## 2. Planned Shared Services Blueprint (Stage 3+ Transition)

In Stage 3+, client-side repository adapters swap cleanly to stateless REST services organized around nine shared domain modules:

| Shared Service | Stage 2 Client Implementation | Stage 3 Planned Backend Module | Strict Privacy & Isolation Rule |
| :--- | :--- | :--- | :--- |
| **1. User Profiles & Role Sessions** | `useAppStore` (`session`), `ROLE_PERMISSION_MATRIX`, `usePersonalHealthStore.profile` | `app/services/identity_service.py` + JWT Claims (`sub`, `role`) | Individual accounts and clinical staff accounts remain distinct identities (`users` + role metadata) |
| **2. Health Records** | `usePersonalHealthStore.trackerEntries` vs. `useClinicalCohortStore.patients` | `personal_measurements` vs. `patients` / `clinical_assessments` | Zero shared SQL view without explicit active consent grant ID |
| **3. Cardiovascular Risk Assessments** | `riskAnalysisEngine.ts`, `computeFraminghamLikeRisk` | `app/services/risk_service.py` (XGBoost / LightGBM / PREVENT) | Separate endpoints for `/personal/assessments` vs `/assessments` |
| **4. ECG Recordings** | `mockData.ts`, `PersonalEcgPage` CSV parser, `EcgStudioPage` CSV parser | `app/services/ecg_ingestion.py` + S3/MinIO object store | Binary waveforms stored by tenant/owner prefix (`personal/` vs `cohort/`) |
| **5. ECG Analysis & DSP** | `EcgStudioPage` & `PersonalEcgPage` signal processing + `LazyPlotlyEcg` | `app/services/ecg_dsp.py` (`NeuroKit2` + `wfdb`) | `xresnet1d101` 12-lead MI inference gated to Clinical 12-lead capture only |
| **6. Model Inference & Registry** | `aiResearchData.ts` benchmarks & lifecycle statuses | MLflow / `model_versions` registry | Benchmark evaluation & ablation tables restricted to `researcher` / `administrator` |
| **7. Health Reports** | `RiskAnalysisPage` & `PersonalDoctorConnectPage` JSON export builders | `app/services/report_service.py` (PDF + FHIR-ready JSON) | Personal reports bundle only user-selected scopes |
| **8. Notifications & Reminders** | `useAppStore.notifications` (Clinical alerts) vs `usePersonalHealthStore.reminders` | WebSockets / SSE notification bus (`notifications`) | Clinical urgent alerts never mixed into unconsented consumer feeds |
| **9. Consent & Sharing Permissions** | `usePersonalHealthStore.doctorShares` & `shareAudit` -> `PatientsPage` bridge | `doctor_connect_consents` + immutable `consent_audit_events` | Revoking consent immediately terminates clinician read visibility (`HTTP 403`) |

---

## 3. Consent-Governed Clinical Access Flow

```mermaid
sequenceDiagram
    actor Individual as "Maya Lin (Individual Role)"
    participant DC as "Doctor Connect (/personal/connect)"
    participant Consent as "Shared Consent Ledger"
    actor Clinician as "Dr. Sarah Chen (Clinician Role)"
    participant ClinView as "Patients Registry (/patients)"

    Note over Individual,ClinView: Default State: Clinician has ZERO automatic visibility into Personal Sanctuary logs
    Individual->>DC: Choose Dr. Sarah Chen + Scopes (Risk Summary, BP Trends) + 30-Day Limit
    Individual->>Consent: Grant Explicit Permission (Access Code CS-XXXX-ML)
    Consent-->>Individual: Status = ACTIVE; logged to My Health Journey & Audit History
    Clinician->>ClinView: Inspect "Individual Records Shared With Explicit Consent"
    Consent-->>ClinView: Return ONLY active non-revoked scopes for Dr. Sarah Chen
    Individual->>DC: Click "Revoke Access"
    Individual->>Consent: Set Grant status = REVOKED + append audit event
    Clinician->>ClinView: Re-check consented bridge
    Consent-->>ClinView: Empty (0 active shares) — immediate isolation restored
```

---

## 4. Actual Implemented Frontend Workspace Structure (`frontend/src/`)

```text
frontend/
├── vite.config.ts                  # Manual chunking (vendor-plotly, vendor-recharts, vendor-motion, vendor-ui, vendor-state, vendor-icons, vendor-react)
├── index.html                      # CSP, fonts (Plus Jakarta Sans, Inter, JetBrains Mono)
└── src/
    ├── main.tsx                    # Root mount + MotionConfig reducedMotion="user"
    ├── App.tsx                     # Root Theme + Toaster (Sonner) + Router
    ├── index.css                   # Liquid Glass Spatial dark/light tokens + .personal-sanctuary-card tokens
    ├── routes/
    │   └── AppRouter.tsx           # Lazy-loaded routes + RoleGuard boundaries across '/', '/access', '/personal/*', and clinical routes
    ├── types/
    │   ├── clinical.ts             # Canonical Track A, Track B, Patient & Model Evaluation contracts
    │   ├── personal.ts             # Consumer Profile, 6-metric Tracker, Personal ECG, Risk Check, Doctor Connect & Milestone contracts
    │   ├── roles.ts                # UserRole ('individual' | 'clinician' | 'researcher' | 'administrator') & ROLE_PERMISSION_MATRIX
    │   └── plotly.d.ts
    ├── stores/
    │   ├── useAppStore.ts          # Theme, sidebar rail, ECG defaults, acoustic settings, notifications, simulated session/RBAC switcher
    │   ├── useClinicalCohortStore.ts # Synthetic clinical cohort, assessments, and dashboard KPI aggregation
    │   └── usePersonalHealthStore.ts # Isolated personal sanctuary state (onboarding, tracker CRUD, reminders, ECGs, risk checks, consent ledger)
    ├── config/
    │   ├── theme.ts                # Theme palettes & getPlotlyEcgTheme()
    │   └── clinicalReferences.ts   # ACC/AHA BP, NCEP ATP III Lipids, ADA Glycemic, WHO BMI calculators & field reference ranges
    ├── data/
    │   ├── mockData.ts             # Clinical synthetic patients, KPI trajectories, 5 ECG waveform fixtures + saliency envelopes
    │   ├── personalMockData.ts     # Consumer demo profile ("Maya Lin"), 18 historical tracker logs, 3 personal ECG strips, plain-English glossary
    │   ├── aiResearchData.ts       # Track A/B model registry, ROC/PR/Calibration/DCA curves, 5 verified public dataset cards
    │   └── breakUiFixtures.ts      # Worst-case stress fixtures for overflow/empty/long-string verification
    ├── features/
    │   ├── dashboard/              # DashboardKpiGrid, DashboardAnalyticsGrid, DashboardSidebarPanels, QuickAssessmentDialog, RecentActivityTable
    │   └── risk/                   # riskAnalysisEngine.ts (endpoint separation, completeness evaluator, XAI driver generator)
    ├── components/
    │   ├── auth/RoleGuard.tsx      # Enforces route-level role separation with clear switch/navigation guidance
    │   ├── brand/CardioSentinelLogo.tsx
    │   ├── layout/
    │   │   ├── MarketingLayout.tsx # Public header/footer with dual-portal navigation + skip link
    │   │   ├── PersonalShell.tsx   # Consumer topbar + mobile bottom dock + Vaul extended menu + Personal Sanctuary backdrop
    │   │   ├── ClinicalShell.tsx   # Collapsible sidebar rail + topbar breadcrumbs/search/alerts/theme/role menu
    │   │   └── CommandPalette.tsx  # Ctrl+K command palette indexing Personal & Clinical routes, patients, and ECG fixtures
    │   ├── charts/                 # ClinicalCharts.tsx, AiEvaluationCharts.tsx, RiskAnalyticsCharts.tsx, LazyPlotlyEcg.tsx
    │   ├── personal/               # IndividualSafetyMatrixCard.tsx (4-modality separation + emergency notice)
    │   ├── common/                 # ClinicalStates.tsx, MotionPrimitives.tsx, SpatialPrimitives.tsx, ErrorBoundary.tsx
    │   └── ui/                     # Accessible Radix/Base-UI + Tailwind primitives
    └── pages/
        ├── LandingPage.tsx         # Dual-experience positioning + interactive risk/ECG console + Role/Portal triggers
        ├── AccessPortalPage.tsx    # Simulated Authentication, 4-Role Selector & Permission Comparison Matrix (/access)
        ├── personal/               # PersonalOnboardingPage, PersonalDashboardPage, PersonalMyHeartPage, PersonalEcgPage, PersonalTrackerPage, PersonalJourneyPage, PersonalInsightsPage, PersonalDoctorConnectPage
        └── [Clinical & Research]   # OverviewPage, PatientsPage, NewPatientPage, PatientProfilePage, NewAssessmentPage, RiskAnalysisPage, EcgStudioPage, AiIntelligencePage, ResearchCenterPage, SettingsPage
```
