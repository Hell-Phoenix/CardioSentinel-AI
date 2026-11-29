# CardioSentinel AI

**Dual-Experience Cardiovascular Research & Wellness Prototype**

> **Important Notice (Non-Diagnostic Research Prototype):** CardioSentinel AI is currently a **Stage 2 frontend-only academic prototype**. All risk scores, SHAP attributions, ECG waveform presets, and model benchmarks are deterministic client-side simulations using synthetic demonstration data stored locally in your browser. **Not FDA/CE-cleared, not medical advice, and not intended for clinical diagnosis or emergency monitoring.**

---

## Overview

CardioSentinel AI unifies two strictly isolated user experiences inside one React + TypeScript application:

1. **Personal Health Sanctuary (`/personal/*`)**
   - Guided 5-step consumer onboarding, vitals & lifestyle tracker (Blood Pressure, Resting Heart Rate, Weight/BMI, Blood Glucose, Sleep, Activity) with runtime physiological validation, personal 1-lead ECG upload/inspection, "My Heart" educational reflections, timeline milestones, and explicit, revocable **Doctor Connect** sharing grants.
2. **Clinical & Research Workspace (`/overview`..`/settings`)**
   - Clinical cohort directory, 5-section cardiovascular assessment intake, Track A multi-endpoint risk & SHAP explainability workbench, interactive Track B 12-lead ECG Studio (calipers, diagnostic/monitoring filters, notch filters, R-peak markers, 1D Grad-CAM saliency overlays, CSV upload), AI Model Intelligence benchmarks, Dataset Governance explorer, and application settings.
3. **Simulated 4-Role Access Control (`/access`)**
   - Interactive demo role switching across **Individual**, **Clinician**, **Researcher**, and **Administrator** (`DEMO ONLY`—not production security). Clinicians and researchers never automatically see private personal records unless explicitly shared via Doctor Connect.
4. **Isolated UI Demo (`/prototypes/unslop-demo`)**
   - Side-by-side live visual comparison harness (`Current` vs `Unslopped` Dark Ink vs `Editorial Light` Paper) across Landing, Clinical Overview, and Personal Dashboard (`1`/`2`/`3` keys to switch, `R` to replay).

---

## Scientific & ML Architecture (Track A vs. Track B)

CardioSentinel AI enforces strict separation across predictive tasks and datasets—**datasets are never pooled into a single training matrix**:

| Track | Modality | Target Tasks | Designated Reference Datasets |
| :--- | :--- | :--- | :--- |
| **Track A** | Tabular Clinical & Lab Predictors | 10-yr incident CHD risk, cross-sectional CVD screening, referred angiographic CAD | Framingham Heart Study (FHS), Kaggle CVD 70k (prototyping only), UCI Heart Disease |
| **Track B** | Multi-Channel ECG Waveforms (`100–500 Hz`) | Multi-label 12-lead pathology (`NORM`, `MI`, `STTC`, `CD`, `HYP`) & beat-level arrhythmias (`N, S, V, F, Q`) | PTB-XL (`strat_fold` 1–8 / 9 / 10), MIT-BIH Arrhythmia (`de Chazal DS1/DS2`) |

---

## Tech Stack (Implemented Stage 2 Frontend)

- **Core:** React 19, TypeScript 6, Vite 8
- **UI & Design System:** Tailwind CSS v4, Radix UI / Base UI primitives, Lucide Icons, Framer Motion, Vaul, Sonner, `cmdk`, `@number-flow/react`
- **State, Validation & Routing:** React Router DOM v7, Zustand v5 (`localStorage` persistence), TanStack React Query v5, Zod v4 (shared physiological validation rules)
- **Visualization:** Plotly.js (`scattergl` calibrated ECG trace studio), Recharts v3 (risk, SHAP, calibration, and personal trend charts)
- **Testing & QA:** Vitest + React Testing Library (`jsdom`), Playwright E2E regression tests, ESLint, `tsc`

*(Stage 3/4 FastAPI backend, PostgreSQL + S3/MinIO persistence, and PyTorch/XGBoost ML training pipelines are specified in the architecture docs and not yet implemented.)*

---

## Getting Started

All frontend code lives inside [`frontend/`](./frontend).

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
Open `http://localhost:5173/` in your browser (or `http://localhost:5173/prototypes/unslop-demo` for the isolated design review harness).

### 3. Typecheck, Lint, Test & Build
```bash
# TypeScript check
npm run typecheck

# ESLint check
npm run lint

# Unit & component tests (Vitest + React Testing Library)
npm run test:run

# Production build
npm run build
```

### 4. End-to-End Browser Regression Suite (Playwright)
Install Chromium once before running E2E tests across all 20 routes and 3 viewports (`1440×900`, `1024×768`, `390×844`):
```bash
npx playwright install chromium
npm run test:e2e
```

---

## Project Structure

```text
Heart/
├── frontend/                   # React 19 + TypeScript + Vite Stage 2 SPA
│   ├── src/
│   │   ├── components/         # Auth RoleGuard, shells, UI primitives, Plotly/Recharts charts
│   │   ├── config/             # Theme palettes & AHA/ACC/ADA clinical reference ranges
│   │   ├── data/               # Synthetic cohort & personal demonstration fixtures
│   │   ├── features/           # Dashboard grids & Track A risk/completeness simulator
│   │   ├── lib/                # Shared Zod physiological validation, clinical calculators, sound
│   │   ├── pages/              # Clinical/Research routes + Personal Sanctuary routes (/personal/*)
│   │   ├── prototypes/         # Isolated UI comparison harness (/prototypes/unslop-demo)
│   │   ├── routes/             # React Router v7 routes + route-level error boundaries
│   │   └── stores/             # Isolated Zustand stores (clinical vs personal + app settings)
│   └── e2e/                    # Playwright 20-route multi-viewport regression suite
├── DATASET_RESEARCH.md         # Cross-dataset audit, licensing & split protocols
├── ML_RESEARCH_METHODOLOGY.md  # Clinical endpoints, ECG DSP & XAI methodology
├── SYSTEM_ARCHITECTURE.md      # Unified dual-experience platform architecture
├── API_DESIGN.md               # Planned Stage 3 FastAPI contracts
├── DATABASE_DESIGN.md          # Planned Stage 3 PostgreSQL schema
└── ...                         # Additional spec, roadmap, RBAC, privacy & design docs
```

---

## Documentation Index

- [PROJECT_PLAN.md](./PROJECT_PLAN.md) — Scope, vision, and goals
- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — Dual-experience platform & planned ML integration
- [DATASET_RESEARCH.md](./DATASET_RESEARCH.md) — Audit of Framingham, UCI, CVD 70k, MIT-BIH, and PTB-XL
- [ML_RESEARCH_METHODOLOGY.md](./ML_RESEARCH_METHODOLOGY.md) — Risk scores, ECG signal processing, and XAI guardrails
- [USER_ROLES_AND_PERMISSIONS.md](./USER_ROLES_AND_PERMISSIONS.md) — 4-role RBAC specification
- [INDIVIDUAL_PORTAL_SPECIFICATION.md](./INDIVIDUAL_PORTAL_SPECIFICATION.md) — Personal Health Sanctuary spec
- [DATA_PRIVACY_AND_CONSENT.md](./DATA_PRIVACY_AND_CONSENT.md) — Consent-scoped Doctor Connect sharing model
- [FRONTEND_REQUIREMENTS.md](./FRONTEND_REQUIREMENTS.md) & [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — UI spec and design tokens
- [API_DESIGN.md](./API_DESIGN.md), [DATABASE_DESIGN.md](./DATABASE_DESIGN.md), [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) — Stage 3/4 planning
