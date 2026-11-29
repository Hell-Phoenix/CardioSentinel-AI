# CardioSentinel AI — Master Project Plan (Dual-Experience Platform)

> **Document Status:** Dual-Experience Architecture Update (Stage 1 Blueprint + Stage 2 Frontend Milestone)  
> **Classification:** Academic Cardiovascular AI & Consumer Wellness Simulation Prototype (Non-SaMD / Non-Diagnostic)  
> **Current Milestone Scope:** Unified Dual-Experience Frontend (`frontend/`) + Architecture/Governance Documentation (No Stage 3 Backend or ML Training Started)

---

## 1. Executive Summary

**CardioSentinel AI** is a unified, **dual-experience cardiovascular intelligence platform** serving two distinct audiences over a shared, consent-governed service foundation:

1. **Individual / Personal Health Portal (`/personal/*` — *Personal Sanctuary*):** A welcoming, mobile-first consumer wellness experience empowering ordinary individuals (with zero medical training required) to onboard gently, record everyday vitals and lifestyle habits across 6 health dimensions, complete plain-English *My Heart* risk reflections, view single-lead personal ECG rhythm checks, follow their *My Health Journey* timeline, explore educational insights, download visit reports, and share selected records with healthcare professionals via explicit, revocable consent (*Doctor Connect*).
2. **Clinical & Research Portal (`/overview`, `/patients`, `/assessments/new`, `/risk-analysis`, `/ecg-studio`, `/ai-intelligence`, `/research`):** A research-grade cardiovascular analytics and signal workstation engineered for clinicians, biomedical AI engineers, and academic reviewers, uniting:
   - **Track A — Long-Term Cardiovascular Risk Prediction:** Calibrated clinical epidemiology baselines (Framingham, PREVENT, CVD 70k, UCI CAD boundaries), TreeSHAP feature attributions, data completeness checks, and interactive *What-If* simulations.
   - **Track B — ECG Signal Analysis & Abnormality Detection:** WebGL (`scattergl`) 12-lead & 2-lead Holter ECG Studio calibrated to `25 mm/s` and `10 mm/mV`, client-side bandpass/notch preview filters, time/voltage calipers, real-time sweep playback, and 1D Grad-CAM temporal attention overlays.

Both experiences share consistent CardioSentinel AI brand trust, design discipline, safety boundaries, and future Stage 3 backend services while enforcing **strict visual, cognitive, functional, and data isolation** between personal consumer records and clinical research cohorts.

---

## 2. Comparison Between User Experiences

| Dimension | Individual / Personal Health Portal | Clinical & Research Portal |
| :--- | :--- | :--- |
| **Target Roles** | `individual` (Personal Health Member) | `clinician`, `researcher`, `administrator` (permission-scoped) |
| **Primary Question** | *"How are my everyday vitals, habits, and heart wellness trending, and what should I discuss with my doctor?"* | *"What are the calibrated risk scores, ECG morphology findings, SHAP/Grad-CAM explanations, and model validation metrics?"* |
| **Navigation Chrome** | Warm consumer topbar + mobile-first 5-tab thumb dock & bottom Vaul sheet (`PersonalShell.tsx`) | Collapsible left icon/rail clinical sidebar, breadcrumbs, `Ctrl+K` command search, notifications bell (`ClinicalShell.tsx`) |
| **Visual Identity** | Soft rose-coral & calming mint sanctuary accents paired with liquid glass surfaces (`--personal-rose`, `.personal-sanctuary-card`) | High-precision clinical telemetry night / frosted alabaster (`#14b8a6` teal, `#22d3ee` waveform cyan) |
| **Language & Literacy** | Plain English, expandable `"Explain this term"` helpers, neutral non-diagnostic logs, non-prescriptive prompts | Clinical terminology (mmHg MAP, Bazett QTc, AAMI EC57 N/S/V/F/Q, PTB-XL 5 superclasses, Brier/ECE, DCA) |
| **Core Workflows** | 5-step Guided Onboarding, Personal Dashboard, *My Heart*, 1-Lead ECG Monitor, 6-Metric Tracker CRUD, Health Journey, Insights, Doctor Connect Consent Hub | Cohort Registry, Clinical Intake Form, Multi-Endpoint XAI Workbench, 12-Lead WebGL ECG Studio, Model Registry & Evaluation Charts, Dataset Explorer |
| **Data Access Rule** | Owns personal sanctuary logs; clinicians **never** see them without an active non-revoked consent share | Views authorized synthetic research cohorts + **only** individual records explicitly shared via active *Doctor Connect* consent |

---

## 3. Scientific & Medical Safety Boundaries

### 3.1 Strict Modality Separation
Both portals enforce transparent separation across four distinct cardiovascular concepts:

| Modality | What It Estimates | Supported Scope in CardioSentinel AI | Critical Limitation |
| :--- | :--- | :--- | :--- |
| **1. Long-Term Cardiovascular Risk Assessment** | Population-level multi-year event probability (e.g., 10-year CHD / CVD outlook) | Framingham / PREVENT-aligned Track A equations & *My Heart* demo checks | Statistical association across populations—cannot predict if or when a heart attack will happen to an individual |
| **2. ECG Abnormality Detection** | Electrical waveform shape, conduction width, and ST-T segment deviations | 12-lead Track B ECG Studio fixtures; signal quality screening on 1-lead strips | Motion noise, poor electrode contact, or missing leads produce artifacts; does not diagnose ischemia on 1-lead strips |
| **3. Arrhythmia Classification** | Beat-to-beat timing regularity and ectopic beats (e.g., sinus rhythm vs. PVCs) | MIT-BIH AAMI EC57 fixtures (Track B) & plain-English rhythm patterns (Personal ECG) | Short 6–10s captures miss intermittent / paroxysmal arrhythmias occurring outside the recording window |
| **4. Myocardial Infarction (MI) Classification** | Multi-lead ST-elevation / ischemic territory patterns (`V1–V4`, `II/III/aVF`) | **Supported ONLY in clinical 12-lead ECG Studio simulation (`xresnet1d101` benchmark context)**; withheld on 1-lead personal strips | A normal resting ECG or low multi-year risk score **never rules out a heart attack** |

### 3.2 Track A vs. Track B Model Isolation
No open dataset pairs 10-year prospective cohorts (Framingham/PREVENT) with raw 500 Hz 12-lead waveforms (PTB-XL). Combining them into a single unified classifier creates synthetic label leakage. Track A and Track B therefore remain separate analytical engines converging only at the longitudinal profile level (or consented visit summary).

### 3.3 Emergency Symptom Notice
Individual facing surfaces (`My Heart`, `Personal ECG`, `Insights`) prominently warn that users experiencing chest pressure/pain, radiating arm/neck/jaw pain, sudden shortness of breath, dizziness, or cold sweats must seek emergency medical care immediately rather than consulting any software estimate.

---

## 4. Role Architecture & Scope Boundaries (Stage 1 → Stage 3+)

- **Anticipated User Roles (`src/types/roles.ts`):** `individual`, `clinician`, `researcher`, `administrator`.
- **Stage 2 Milestone (Current):** Simulated role selection and local route enforcement (`AccessPortalPage.tsx`, `RoleGuard.tsx`), consumer & clinical workflows running locally in browser state, and complete architectural blueprints. **No production JWT auth, FastAPI backend, PostgreSQL database, or PyTorch/XGBoost model training is started yet.**
- **Stage 3+ Milestone (Planned):** FastAPI REST gateway (`/api/v1`), PostgreSQL 16 row-level isolation + S3/MinIO waveform storage, JWT RBAC middleware, and explicit consent-token verification service.

---

## 5. Updated Documentation Suite Map

| Document | File | Responsibility |
| :--- | :--- | :--- |
| 1. Master Project Plan | [PROJECT_PLAN.md](file:///f:/Project/Heart/PROJECT_PLAN.md) | Dual-experience vision, comparison table, scientific safety & scope gates |
| 2. System Architecture | [SYSTEM_ARCHITECTURE.md](file:///f:/Project/Heart/SYSTEM_ARCHITECTURE.md) | Shared service layer, dual-portal UI topology, Mermaid sequence & consent flows |
| 3. Frontend Requirements | [FRONTEND_REQUIREMENTS.md](file:///f:/Project/Heart/FRONTEND_REQUIREMENTS.md) | Personal & Clinical UI designs, route specifications, safety banners, responsive matrix |
| 4. User Roles & Permissions | [USER_ROLES_AND_PERMISSIONS.md](file:///f:/Project/Heart/USER_ROLES_AND_PERMISSIONS.md) | 4-role RBAC capability matrix, simulated auth, future JWT + RLS boundary rules |
| 5. Individual Portal Spec | [INDIVIDUAL_PORTAL_SPECIFICATION.md](file:///f:/Project/Heart/INDIVIDUAL_PORTAL_SPECIFICATION.md) | Consumer health modules (Sections 1–8), plain-English framing, non-inference rules |
| 6. Data Privacy & Consent | [DATA_PRIVACY_AND_CONSENT.md](file:///f:/Project/Heart/DATA_PRIVACY_AND_CONSENT.md) | User isolation rules, explicit revocable *Doctor Connect* consent model, emergency boundaries |
| 7. Database Design | [DATABASE_DESIGN.md](file:///f:/Project/Heart/DATABASE_DESIGN.md) | Isolated consumer tables + consent ledger + clinical research schema in PostgreSQL 16+ |
| 8. API Design | [API_DESIGN.md](file:///f:/Project/Heart/API_DESIGN.md) | `/api/v1/personal/*`, `/api/v1/consents/*`, `/api/v1/clinician/*`, Track A/B endpoints |
| 9. Development Roadmap | [DEVELOPMENT_ROADMAP.md](file:///f:/Project/Heart/DEVELOPMENT_ROADMAP.md) | Dual-experience phase plan, revised architecture summary, and ordered frontend sequence |
| 10. Dataset Research | [DATASET_RESEARCH.md](file:///f:/Project/Heart/DATASET_RESEARCH.md) | Audited metadata, splits, licensing & limits across all 5 reference datasets |
| 11. ML Research Methodology | [ML_RESEARCH_METHODOLOGY.md](file:///f:/Project/Heart/ML_RESEARCH_METHODOLOGY.md) | Calibration, SHAP, DSP bandpass specs, Grad-CAM, DCA, and TRIPOD+AI alignment |
| 12. Design System | [DESIGN_SYSTEM.md](file:///f:/Project/Heart/DESIGN_SYSTEM.md) | Core Liquid Glass Spatial design tokens & palette definitions |
| 13. Technical Decisions | [TECHNICAL_DECISIONS.md](file:///f:/Project/Heart/TECHNICAL_DECISIONS.md) | Architecture Decision Records (ADRs) & technical risk register |
