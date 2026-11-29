# CardioSentinel AI — Frontend Requirements & Dual-Experience Design System

> **Stack:** React 19 + TypeScript 6 + Vite 8 (`vite.config.ts` manual chunking) + Tailwind CSS v4 + Radix / Base UI / vaul / cmdk / sonner + Framer Motion + Recharts + Plotly.js WebGL (`plotly.js-dist-min`)  
> **Architecture Standard:** Unified **CardioSentinel AI** branding (`Liquid Glass Spatial` Dark + `Frosted Alabaster` Light) delivering two sharply tailored portals plus an explicit RBAC & Role Access Hub.

---

## 1. Visual Identity & Design Token System

### 1.1 Shared Brand Foundation & Portal Differentiation
- **Primary Clinical Experience (*Liquid Telemetry Night* Dark + *Frosted Alabaster* Light):** Precision teal (`#14b8a6` dark / `#0f766e` light), telemetry cyan (`#22d3ee`), `Plus Jakarta Sans` headings, `Inter` body text, and `JetBrains Mono` (`tabular-nums`) for all clinical numerics, probabilities, and ECG milliseconds.
- **Individual Personal Sanctuary Extension (`index.css`):** Warm rose-coral (`--personal-rose: #fb7185` dark / `#e11d48` light), soft translucent aura glow, `.personal-sanctuary-card` containers, plain-English UI framing, and consumer bottom mobile dock (`PersonalShell.tsx`).
- **Tactile Acoustics (`soundEngine.ts`) & GPU Motion (`STANDARDS.md`):** Calm Web Audio feedback on taps, toggles, selections, calipers, and alerts (always user-mutable); reduced-motion aware transforms without `transition: all` or `scale(0)`.

---

## 2. Dual-Experience Navigation & Route Topology (`AppRouter.tsx`)

All 20 frontend routes use `React.lazy` code-splitting with `<Suspense>` fallbacks and `<RoleGuard>` authorization wrappers:

### 2.1 Public & Role Selection Routes (`MarketingLayout.tsx`)
| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/` | `LandingPage` | Prominent Dual-Experience Entry Selector comparing **Personal Health Portal** vs **Clinical & Research Portal**, interactive 3-preset risk/ECG console, Track A/B breakdown, public dataset strip, and direct role links |
| `/access` | `AccessPortalPage` | Simulated 4-role authentication hub (`individual`, `clinician`, `researcher`, `administrator`) with live capability comparison & explicit demonstration-only labeling |

### 2.2 Experience 1 — Individual / Personal Health Portal (`/personal/*`, `PersonalShell.tsx`)
Protected by `<RoleGuard allowedRoles={['individual']}>`:
1. `/personal/onboarding` (`PersonalOnboardingPage`): 5-step plain-English setup covering account profile, demographics/BMI, health history, lifestyle & optional family history, and granular data privacy consent.
2. `/personal` (`PersonalDashboardPage`): Personalized greeting, latest vitals (BP, resting pulse, weight/BMI, weekly movement), latest *My Heart* & *ECG* cards, Recharts trend charts, interactive reminders, and quick measurement modal.
3. `/personal/my-heart` (`PersonalMyHeartPage`): Guided risk reflection with expandable `"Explain this term"` definitions, explicit score withholding on incomplete/unsupported endpoints, protective/watch drivers, limitations, doctor conversation tips, and `IndividualSafetyMatrixCard`.
4. `/personal/ecg` (`PersonalEcgPage`): Simplified wearable 1-lead ECG monitor, CSV upload validation, `LazyPlotlyEcg` sweep playback, contact quality indicator, recording history, and explicit distinction between rhythm screening and heart attack diagnosis.
5. `/personal/tracker` (`PersonalTrackerPage`): Full Add/Edit/Delete logbook across all 6 metrics (BP, pulse, weight, glucose, sleep, activity) with timestamps, Daily/Weekly/Monthly trend charts, and zero automatic disease inference.
6. `/personal/journey` (`PersonalJourneyPage`): Unified chronological timeline combining assessments, measurements, ECG uploads, milestones, and Doctor Connect events with Recharts activity mix & filters.
7. `/personal/insights` (`PersonalInsightsPage`): Factual delta summaries, live profile completeness percentage, educational factor cards, and clinical boundary callouts.
8. `/personal/connect` (`PersonalDoctorConnectPage`): Selective record bundling, visit report preview & JSON export, `7_days` / `30_days` / `ongoing` simulated permission grants, revocation, and sharing audit log.

### 2.3 Experience 2 — Clinical & Research Portal (`ClinicalShell.tsx`)
Protected by `<RoleGuard allowedRoles={['clinician', 'researcher', 'administrator']}>` with dynamic role-filtered sidebar navigation (`visibleSections`) and controlled dropdown role switching:
1. `/overview` (`OverviewPage` — `/dashboard` redirects here): Role-tailored clinical/research/governance greeting (`{session.displayName}`), active consented share counts for clinicians, KPI sparklines, population & ECG class distribution charts, sortable activity table, sidebar intelligence tabs.
2. `/patients` (`PatientsPage`): Multi-facet cohort filters, search, sorting, pagination, Vaul inspect sheet, **Clinician-Only Consented Individual Shares Bridge** (non-revoked Doctor Connect grants hidden cleanly from unconsented/research roles).
3. `/patients/new` (`NewPatientPage` — `clinician | researcher`): Zod-validated de-identified synthetic subject registration.
4. `/patients/:patientId` (`PatientProfilePage`): Longitudinal risk/BP trajectory alongside Track B ECG thumbnails and editable clinical profile drawer.
5. `/assessments/new` (`NewAssessmentPage` — `clinician | researcher`): 5-section clinical intake with reference guideline annotations (`clinicalReferences.ts`), local draft saving, clinical vignette presets, and **Hypertensive Crisis Notice (`>180/120 mmHg`)**.
6. `/risk-analysis` (`RiskAnalysisPage` — `clinician | researcher`): Multi-endpoint Track A workbench (10-yr CHD vs PREVENT vs CVD 70k vs UCI CAD), TreeSHAP beeswarm/waterfall charts, counterfactual What-If sliders, calibration curve, JSON export, and critical BP banner.
7. `/ecg-studio` (`EcgStudioPage`): 12-lead PTB-XL & 2-lead MIT-BIH WebGL waveform studio, `Play Stream` / `Pause Sweep` / `Full 10s` sweep playback, time/voltage calipers, `0.05–150 Hz` / `0.5–40 Hz` / `50|60 Hz` notch filters, hardened `.csv` validation & quality flags, Acute MI simulation emergency notice, and 1D Grad-CAM overlay.
8. `/ai-intelligence` (`AiIntelligencePage` — `RoleGuard`: `['researcher', 'administrator']`): Model lifecycle badges, ROC/PR/Calibration/DCA comparison charts, experiment tracker, confusion matrices.
9. `/research` (`ResearchCenterPage` — `RoleGuard`: `['researcher', 'administrator']`): Dataset Explorer across all 5 public cohorts, risk taxonomy, DSP pipeline notes, TRIPOD+AI checklist.
10. `/settings` (`SettingsPage`): Theme switching, acoustic volume/mute, ECG defaults, units, Stage 3 endpoint preview, and demo storage reset.

---

## 3. Shared Non-Negotiable UI Safeguards

1. **Lazy WebGL Isolation:** `plotly.js-dist-min` loads via dynamic import inside `LazyPlotlyEcg.tsx` (`vendor-plotly`), keeping initial bundle overhead minimal and locking `heightPx` cleanly against trace transitions.
2. **Accessibility Compliance:** Keyboard skip links (`Skip to main content` targeting `#main-content`), aria labels on icon controls, Radix/Base-UI focus traps, and `prefers-reduced-motion` support across all motion primitives.
3. **Explicit Provenance:** Synthetic data badges, Stage 2 simulation disclaimers, incomplete-data warnings, and emergency symptom guidance appear visibly on both portals.
