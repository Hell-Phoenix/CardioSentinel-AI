# CardioSentinel AI — Technical Project Audit, Data Specification & PPT Brief

> **Document Purpose:** Comprehensive developer and project-builder audit of the current **CardioSentinel AI** workspace (`F:\Project\Heart`), separating **what is built and running today** from **what is planned for backend/ML training**, detailing all **parameters, datasets, database requirements**, and providing a **ready-to-use 10-slide PPT outline**.  
> **Classification:** Academic Cardiovascular AI Research Prototype (Non-Diagnostic)

---

## 1. Executive Build Status (Built vs. Planned)

| Stage | Scope | Current Status | Key Deliverables in Workspace |
| :--- | :--- | :--- | :--- |
| **Stage 1** | Research, Clinical Methodology & Architecture | **Completed** | 10 architecture & design documents at repo root ([PROJECT_PLAN.md](file:///F:/Project/Heart/PROJECT_PLAN.md), [SYSTEM_ARCHITECTURE.md](file:///F:/Project/Heart/SYSTEM_ARCHITECTURE.md), [DATASET_RESEARCH.md](file:///F:/Project/Heart/DATASET_RESEARCH.md), [ML_RESEARCH_METHODOLOGY.md](file:///F:/Project/Heart/ML_RESEARCH_METHODOLOGY.md), [DATABASE_DESIGN.md](file:///F:/Project/Heart/DATABASE_DESIGN.md), [API_DESIGN.md](file:///F:/Project/Heart/API_DESIGN.md), [FRONTEND_REQUIREMENTS.md](file:///F:/Project/Heart/FRONTEND_REQUIREMENTS.md), [DESIGN_SYSTEM.md](file:///F:/Project/Heart/DESIGN_SYSTEM.md), [DEVELOPMENT_ROADMAP.md](file:///F:/Project/Heart/DEVELOPMENT_ROADMAP.md), [TECHNICAL_DECISIONS.md](file:///F:/Project/Heart/TECHNICAL_DECISIONS.md)) |
| **Stage 2** | Interactive Frontend Clinical Research SPA | **Completed** | Full React + TypeScript + Vite application inside [frontend/](file:///F:/Project/Heart/frontend/package.json) running client-side simulations, deterministic risk scoring, synthetic ECG generation/DSP, CSV waveform upload, and `localStorage` persistence |
| **Stage 3** | FastAPI Backend, Auth & PostgreSQL/S3 | **Planned (Not Built Yet)** | No `backend/` folder exists yet; REST contracts and schema DDL are specified in [API_DESIGN.md](file:///F:/Project/Heart/API_DESIGN.md) & [DATABASE_DESIGN.md](file:///F:/Project/Heart/DATABASE_DESIGN.md) |
| **Stage 4** | Real ML Training, Calibration & DSP Workers | **Planned (Not Built Yet)** | XGBoost/LightGBM + TreeSHAP (Track A) and PyTorch `xresnet1d101`/`inception1d` + `wfdb`/`NeuroKit2` + 1D Grad-CAM (Track B) are documented and mocked in UI registries, awaiting training |

> [!IMPORTANT]
> **Key Reality Check for Presentations:** Every risk score, SHAP attribution, ECG preset prediction, and benchmark metric currently rendered in the web app is a **Stage 2 client-side simulation/demonstration output** (explicitly labeled as non-diagnostic prototype data in code and UI), built to mirror the exact Stage 3 backend contracts.

---

## 2. How the System Works: Dual-Track Architecture

A foundational rule in [TECHNICAL_DECISIONS.md](file:///F:/Project/Heart/TECHNICAL_DECISIONS.md) (**ADR-001**) is the **strict separation of predictive tasks, datasets, and model pipelines** until they meet in the Patient Profile UI and database layer:

```mermaid
flowchart TB
    subgraph Client["Built Today: Stage 2 Frontend SPA"]
        UI["11 React + TypeScript Pages"]
        Intake["Validated Clinical Intake & Cohorts"]
        RiskSim["Track A Simulator: Framingham-Style Score & What-If SHAP"]
        EcgSim["Track B Studio: WebGL scattergl, DSP Filters, CSV Upload & Grad-CAM"]
        LocalDB["Zustand localStorage Persistence"]
    end

    subgraph Planned["Planned Stage 3/4 Backend & ML Plane"]
        API["FastAPI Gateway + JWT RBAC"]
        TrackA["Track A Pipeline: XGBoost / LightGBM + Isotonic Calibration + TreeSHAP"]
        TrackB["Track B Pipeline: ARQ/Celery + wfdb + NeuroKit2 + PyTorch xresnet1d101 + Grad-CAM"]
        PG["PostgreSQL 16 (Metadata, Assessments, Predictions, Audits)"]
        Obj["S3 / MinIO Object Storage (Raw Waveforms & Saliency Tensors)"]
    end

    UI --> Intake
    UI --> RiskSim
    UI --> EcgSim
    Intake --> LocalDB
    RiskSim --> LocalDB
    UI -. "Planned HTTP/JSON" .-> API
    API --> TrackA
    API --> TrackB
    TrackA --> PG
    TrackB --> PG
    TrackB --> Obj
```

### Why Track A and Track B Are NOT Pooled Into One Model
* **Track A (Tabular Risk Prediction)** estimates long-term prospective CHD/CVD risk or angiographic CAD likelihood from structured demographics, vitals, blood biomarkers, medical history, and lifestyle factors.
* **Track B (ECG Signal Analysis)** detects acute myocardial infarction (`MI`), ST/T changes (`STTC`), conduction defects (`CD`), hypertrophy (`HYP`), and beat-level arrhythmias (`N, S, V, F, Q`) from multi-channel voltage waveforms (`100–500 Hz`).
* **Scientific Reason:** No open dataset pairs 10-year prospective Framingham-style outcomes with raw 12-lead ECGs for the same patients. Merging unrelated patient populations introduces label leakage and invalid clinical semantics.

---

## 3. What Has Been Built (Implemented Frontend Modules)

All routes are defined in [AppRouter.tsx](file:///F:/Project/Heart/frontend/src/routes/AppRouter.tsx) (plus alias redirects `/dashboard` → `/overview` and `/models` → `/ai-intelligence`):

| Route | Page File | Implemented Features |
| :--- | :--- | :--- |
| `/` | [LandingPage.tsx](file:///F:/Project/Heart/frontend/src/pages/LandingPage.tsx) | Public hero with 3 risk presets (`Low Risk Baseline`, `Metabolic Syndrome`, `Acute Coronary Risk`), dual-track comparison, dataset audit cards, and mini Lead-II preview |
| `/overview` | [OverviewPage.tsx](file:///F:/Project/Heart/frontend/src/pages/OverviewPage.tsx) | Cohort KPIs, date-range (`7d`/`30d`/`90d`/`12m`), cohort/modality/risk-tier filters, Recharts population charts, recent screening table, and [QuickAssessmentDialog.tsx](file:///F:/Project/Heart/frontend/src/features/dashboard/QuickAssessmentDialog.tsx) drawer |
| `/patients` | [PatientsPage.tsx](file:///F:/Project/Heart/frontend/src/pages/PatientsPage.tsx) | Searchable, sortable, paginated patient cohort registry (`12` enriched synthetic subjects `CS-PT-1042`–`CS-PT-1053`) with `demo` / `worst` / `empty` fixture modes |
| `/patients/new` | [NewPatientPage.tsx](file:///F:/Project/Heart/frontend/src/pages/NewPatientPage.tsx) | Zod-validated new patient registration generating a unique `CS-PT-XXXX` ID, computing BMI & baseline risk, and persisting to `useClinicalCohortStore` |
| `/patients/:patientId` | [PatientProfilePage.tsx](file:///F:/Project/Heart/frontend/src/pages/PatientProfilePage.tsx) | Longitudinal risk/SBP/cholesterol trajectory charts, ACC/AHA/NCEP/ADA/WHO biomarker classifications, linked ECG previews, and profile editing drawer |
| `/assessments/new` | [NewAssessmentPage.tsx](file:///F:/Project/Heart/frontend/src/pages/NewAssessmentPage.tsx) | 5-section clinical intake wizard (Demographics, Vital Signs, Biomarkers, Medical History, Lifestyle) + Review & Submit, auto-saving drafts and providing 3 clinical presets |
| `/risk-analysis` | [RiskAnalysisPage.tsx](file:///F:/Project/Heart/frontend/src/pages/RiskAnalysisPage.tsx) | 4 prediction endpoint modes (`10yr_chd`, `10yr_ascvd`, `cross_sectional_cvd`, `angiographic_cad`), live What-If counterfactual sliders, SHAP waterfall & beeswarm plots, cohort comparison, calibration plot, data completeness audit, and JSON export |
| `/ecg-studio` | [EcgStudioPage.tsx](file:///F:/Project/Heart/frontend/src/pages/EcgStudioPage.tsx) | WebGL `scattergl` waveform viewer ([LazyPlotlyEcg.tsx](file:///F:/Project/Heart/frontend/src/components/charts/LazyPlotlyEcg.tsx)), 5 synthetic presets (`Normal`, `Anterior STEMI`, `Inferior MI`, `LBBB`, `PVC Holter`), `.csv` multi-lead upload (≤5 MB, ≤12 leads, ≤5,000 rows), DSP filter presets (`raw`, `diagnostic 0.05–150 Hz`, `monitoring 0.5–40 Hz`, `50/60 Hz` notch), interactive calipers, R-peak overlays, playback windowing, and 1D Grad-CAM saliency heatmap |
| `/ai-intelligence` | [AiIntelligencePage.tsx](file:///F:/Project/Heart/frontend/src/pages/AiIntelligencePage.tsx) | Model registry comparing 8 models (`LogReg`, `Random Forest`, `XGBoost`, `LightGBM`, `CatBoost`, `1D CNN xresnet1d101`, `CNN-LSTM`, `ECG Transformer` — labeled `Demonstration` or `Planned`), ROC/PR/Calibration/Confusion Matrix charts, and local experiment tracker |
| `/research` | [ResearchCenterPage.tsx](file:///F:/Project/Heart/frontend/src/pages/ResearchCenterPage.tsx) | Verified dataset explorer, task-to-dataset fitness matrix, clinical score taxonomy (Framingham, PCE, PREVENT, SCORE2, QRISK3), and interactive TRIPOD+AI checklist |
| `/settings` | [SettingsPage.tsx](file:///F:/Project/Heart/frontend/src/pages/SettingsPage.tsx) | Theme switching (`dark`/`light`/`system`), compact tables, units (`conventional`/`si`), default ECG paper speed (`25`/`50 mm/s`), gain (`5`/`10`/`20 mm/mV`), notch (`50`/`60 Hz`), sound effects, and Stage 3 API URL preview |

### Key Frontend Engines & Files Built
* **Risk & Completeness Engine:** [riskAnalysisEngine.ts](file:///F:/Project/Heart/frontend/src/features/risk/riskAnalysisEngine.ts) + [utils.ts](file:///F:/Project/Heart/frontend/src/lib/utils.ts) (`computeFraminghamLikeRisk`, `classifyRiskTier`, `computeBmi`, `computePulsePressure`, `computeMeanArterialPressure`, `evaluateDataCompleteness`, `runDemonstrationRiskAnalysis`).
* **Guideline Threshold Rules:** [clinicalReferences.ts](file:///F:/Project/Heart/frontend/src/config/clinicalReferences.ts) implementing ACC/AHA BP, WHO BMI, AHA Resting HR, NCEP ATP III lipids, and ADA glucose/HbA1c rules.
* **Synthetic ECG & Benchmark Fixtures:** [mockData.ts](file:///F:/Project/Heart/frontend/src/data/mockData.ts) (`generateSyntheticEcgSignals`, `generateSaliencyEnvelope`, `ECG_PRESET_FIXTURES`, `MODEL_BENCHMARKS`, `DATASET_AUDITS`) and [aiResearchData.ts](file:///F:/Project/Heart/frontend/src/data/aiResearchData.ts).
* **Persistence Stores:** [useClinicalCohortStore.ts](file:///F:/Project/Heart/frontend/src/stores/useClinicalCohortStore.ts) (`localStorage` key `cardiosentinel-demo-cohort-v1`) and [useAppStore.ts](file:///F:/Project/Heart/frontend/src/stores/useAppStore.ts) (`localStorage` key `cardiosentinel-settings`).

---

## 4. Technologies Used

### Implemented Today (Verified in [package.json](file:///F:/Project/Heart/frontend/package.json) & [vite.config.ts](file:///F:/Project/Heart/frontend/vite.config.ts))
* **Core Runtime & Build:** React `^19.3.1`, TypeScript `^6.0.3`, Vite `^8.3.8`, `@vitejs/plugin-react` `^6.3.0`, React Router DOM `^7.18.7`.
* **Styling & UI Primitives:** Tailwind CSS `^4.3.5` (`@tailwindcss/vite`), `@radix-ui/*` primitives, `@base-ui/react` `^1.9.0`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` `^1.80.0`, `framer-motion` `^14.14.0`, `cmdk` `^1.1.1` (Command Palette), `vaul` `^1.1.2` (drawers), `sonner` `^2.0.8` (toasts), `@number-flow/react` `^0.6.2`.
* **Visualization & Telemetry Rendering:**
  * **Recharts `^3.11.1`:** Population analytics, SHAP waterfall/beeswarm, ROC/PR, Calibration, and longitudinal trajectories (isolated chunk `vendor-recharts`).
  * **Plotly.js `plotly.js-dist-min` `^4.3.0`:** Imperative lazy-loaded WebGL (`scattergl`) multi-lead ECG traces + `heatmap` Grad-CAM overlays (isolated chunk `vendor-plotly`; `react-plotly.js` intentionally omitted to avoid React 19 issues).
* **State & Schema Validation:** Zustand `^5.1.0` (persisted middleware), Zod `^4.6.7`, TanStack Query `^5.108.4`.

*(Note: Architecture blueprints in [SYSTEM_ARCHITECTURE.md](file:///F:/Project/Heart/SYSTEM_ARCHITECTURE.md) mention `react-hook-form`, `src/services/` adapters, and `src/workers/ecgDsp.worker.ts`; in the current built codebase, forms validate directly with `zod` (`safeParse`), stores hold mock repositories directly, and ECG display filtering runs synchronously via `useMemo` inside `EcgStudioPage.tsx`.)*

### Planned Stage 3/4 Backend & ML Stack ([SYSTEM_ARCHITECTURE.md](file:///F:/Project/Heart/SYSTEM_ARCHITECTURE.md))
* **API & Async Workers:** `FastAPI`, `Uvicorn`, `Pydantic >= 2`, `JWT` RBAC, `Redis` + `ARQ` or `Celery` (async ECG processing).
* **Persistence:** `PostgreSQL 16+`, `SQLAlchemy >= 2`, `Alembic`, `psycopg[binary]` / `asyncpg`, `S3` / `MinIO` object storage, `MLflow` artifact registry.
* **ML & Signal Processing:** `XGBoost`, `LightGBM`, `scikit-learn` (Platt/isotonic calibration), `shap` (TreeSHAP/KernelSHAP), `PyTorch` (`xresnet1d101`, `inception1d`, CNN-BiGRU/LSTM), `wfdb`, `NeuroKit2`, `SciPy`.

---

## 5. Clinical & Signal Parameters (Taken, Measured, Derived & Needed)

### 5.1 Track A — Patient Clinical & Tabular Risk Parameters ([clinical.ts](file:///F:/Project/Heart/frontend/src/types/clinical.ts), [NewAssessmentPage.tsx](file:///F:/Project/Heart/frontend/src/pages/NewAssessmentPage.tsx), [clinicalReferences.ts](file:///F:/Project/Heart/frontend/src/config/clinicalReferences.ts))

| Domain | Parameter Name | Unit / Values | Validation Bounds (Implemented) | Purpose in Prediction & UI |
| :--- | :--- | :--- | :--- | :--- |
| **Demographics & IDs** | `subjectCode`, `syntheticName`, `sourceCohort` | Text / Cohort tag | Min 3–4 chars (`^[A-Za-z0-9-]+$`) | De-identified subject tracking (`CS-PT-*`) |
| | `ageYears` | `yrs` | `18–100` (intake) / `18–110` (reg); `30–79` primary model scope | Primary non-modifiable cardiovascular predictor |
| | `biologicalSex` | `'male' \| 'female'` | Enum | Sex-specific risk slope & reference equations |
| **Vital Signs & Body** | `systolicBp` (SBP) | `mmHg` | `70–260`, **strictly `> diastolicBp`** | Major modifiable risk driver; ACC/AHA staging |
| | `diastolicBp` (DBP) | `mmHg` | `40–150`, **strictly `< systolicBp`** | Pulse pressure, MAP & hypertension staging |
| | `restingHeartRateBpm` | `bpm` | `35–200` | Resting physiology & AHA tachycardia/bradycardia context |
| | `heightCm`, `weightKg` | `cm`, `kg` | Height `110–230`, Weight `30–250` | Computes WHO BMI (`kg/m²`) |
| **Blood Biomarkers** | `totalCholMgDl` | `mg/dL` | `80–500` | Lipid risk & TC/HDL ratio |
| | `ldlCholMgDl` | `mg/dL` | `30–350` | NCEP ATP III atherogenic lipid classification |
| | `hdlCholMgDl` | `mg/dL` | `15–130` | Protective lipoprotein (`<40` major CHD risk; `≥60` protective) |
| | `triglyceridesMgDl` | `mg/dL` | `30–1200` | Fasting lipid panel completeness |
| | `fastingGlucoseMgDl` | `mg/dL` | `45–500` | ADA glycemic staging (`<100`, `100–125`, `≥126`) |
| | `hba1cPct` | `%` | `3.5–15.0` | Long-term glycemic control (`<5.7`, `5.7–6.4`, `≥6.5`) |
| **Medical History & Meds** | `hasDiabetes`, `hasHypertension` | boolean | Required | Comorbidity status & risk weighting |
| | `onBpMeds`, `onStatin` | boolean | Required | Treatment-adjusted risk slope |
| | `smokingHistory`, `cigarettesPerDay` | `'never' \| 'former' \| 'current'`, `0–80` | Required | Active tobacco exposure driver |
| | `familyHistoryPrematureChd` | boolean | Required | Premature CHD family risk factor |
| | `priorCardiovascularHistory` | `'none' \| 'angina_cad' \| 'prior_mi' \| 'prior_stroke_tia'` | Enum | Separates primary prevention from secondary prevention |
| **Lifestyle Factors** | `physicalActivityLevel`, `weeklyActiveMinutes` | Enum, `min/wk` | `0–1200` | Benchmarks against AHA `≥150 min/wk` goal |
| | `dietaryPattern`, `sleepHoursPerNight`, `stressLevel` | Enum, `hrs/night`, `'low' \| 'moderate' \| 'high'` | Sleep `3–14` hrs | Preventive lifestyle counseling context |
| **Additional Features Needed for Stage 3/4 Training** | `egfr_ml_min` (plus optional `UACR`) | `mL/min/1.73m²` | Defined in [DATABASE_DESIGN.md](file:///F:/Project/Heart/DATABASE_DESIGN.md) | Required for true **AHA PREVENT** CKM equations |
| | UCI stress-test markers (`cp`, `exang`, `oldpeak`, `slope`, `ca`, `thal`) | Stored in `stress_test_extras` JSONB | Optional diagnostic workup | Required for full **UCI Angiographic CAD** model fidelity |
| **Derived & Predicted Values** | `bmi`, `pulsePressure`, `MAP`, `TC/HDL ratio`, `riskProbability`, `riskTier`, `referenceFraminghamPct`, `referencePreventPct`, `shapDrivers` | Numeric + Tier (`<5%` low, `5–7.4%` borderline, `7.5–19.9%` intermediate, `≥20%` high) | Computed in real time | Risk stratification, calibration bounds, and SHAP explanations |

### 5.2 Track B — ECG Signal Values & Extracted Cardiac Measurements ([EcgStudioPage.tsx](file:///F:/Project/Heart/frontend/src/pages/EcgStudioPage.tsx), [ML_RESEARCH_METHODOLOGY.md](file:///F:/Project/Heart/ML_RESEARCH_METHODOLOGY.md))
* **Raw Signal Data Needed:**
  * **12-Lead Clinical ECG (PTB-XL target):** Leads `I, II, III, aVR, aVL, aVF, V1–V6` in `mV`, 10 seconds at `500 Hz` (`12 × 5,000 = 60,000` float32 samples) or `100 Hz` (`12 × 1,000`).
  * **2-Channel Holter ECG (MIT-BIH target):** `MLII` + `V1/V2/V4/V5` at `360 Hz`, 11-bit over `10 mV`.
  * **Browser CSV Upload (Implemented):** Numeric `.csv` up to `5 MB`, up to `12` columns, up to `5,000` sample rows, checked for `>5%` malformed cells, `±10 mV` saturation, and `<0.01 mV` flatlines.
* **Signal Filtering Profiles:**
  * `Diagnostic (0.05–150 Hz)` — preserves low-frequency ST-segment shifts for MI detection.
  * `Monitoring (0.5–40 Hz)` — suppresses baseline wander and muscle noise for rhythm tracking.
  * `Powerline Notch` — `50 Hz` (EU/Asia) or `60 Hz` (North America) or `off`.
* **Measured / Extracted Cardiac Intervals & HRV:**
  * `heartRateBpm`, `rPeakIndices`
  * `prMs` (`PR` interval), `qrsMs` (`QRS` duration), `qtMs` (`QT` interval)
  * `qtcBazettMs` ($QT / \sqrt{RR}$), `qtcFridericiaMs` ($QT / RR^{1/3}$)
  * Time-domain HRV: `sdnnMs`, `rmssdMs`
* **Quality Flags & Model Predictions:**
  * Quality audits: `baseline_drift`, `static_noise`, `burst_noise`, `electrodes_problems`
  * 5 PTB-XL Superclass probabilities: `NORM`, `MI` (Myocardial Infarction), `STTC` (ST/T Change), `CD` (Conduction Disturbance), `HYP` (Hypertrophy) + 71 SCP-ECG statements
  * MIT-BIH AAMI EC57 beat counts: `N` (Normal), `S` (Supraventricular ectopic), `V` (Ventricular ectopic), `F` (Fusion), `Q` (Unknown/Paced)
  * Anatomical territory localization (e.g., Anterior `V1–V4`, Inferior `II/III/aVF`) + 1D Grad-CAM temporal saliency weights.

---

## 6. Datasets Audited for Model Training ([DATASET_RESEARCH.md](file:///F:/Project/Heart/DATASET_RESEARCH.md))

> [!WARNING]
> **Critical Scientific Rule:** None of these 5 public datasets may be pooled into a single training matrix. Each maps strictly to its own clinical population, target endpoint, and patient-disjoint split protocol.

| Dataset | Modality & Scale | Primary Target | License / Access | Patient-Disjoint Split Strategy | Key Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PTB-XL (v1.0.3)** | 12-lead ECG (`500/100 Hz`, 10s); **21,799** ECGs / **18,869** patients | Multi-label **71 SCP-ECG** statements / **5 superclasses** (`NORM, MI, STTC, CD, HYP`) | **CC BY 4.0** (PhysioNet) | `strat_fold`: Folds `1–8` train, `9` val, `10` test | 10s snapshot misses paroxysmal arrhythmias; single Schiller hardware vendor; no long-term follow-up |
| **MIT-BIH Arrhythmia** | 2-lead Holter ECG (`360 Hz`, 30m); **48** records / **47** subjects / **~110k** beats | Beat-level **AAMI EC57** (`N, S, V, F, Q`) | **ODbL v1.0** (PhysioNet) | **de Chazal DS1/DS2** (22 vs 22 subjects; 4 paced records `102,104,107,217` excluded) | Only 2 leads (cannot localize 12-lead MI); severe `S`/`F` imbalance; small 47-subject base |
| **Framingham Heart Study (FHS)** | Prospective tabular; Full (restricted), Teaching (**4,434** pts / **11,627** exams), Public CSV (**4,240** rows × 16 cols) | 10-year incident CHD (`TenYearCHD`, ~15.2% positive) | Full: IRB + RMDA/DUA; Teaching: non-publication; Public CSV: educational mirrors | Subject-level longitudinal / baseline split | Historical mid-20th century non-Hispanic white skew; 4,240 CSV lacks HDL-C |
| **Cardiovascular Disease (Kaggle `sulianova`)** | Cross-sectional tabular; **70,000** rows × 11 features | Binary exam `cardio` presence (~50/50) | **Unknown / Unspecified** on Kaggle | Deduplicated stratified CV after outlier filtering | Impossible BP values (`ap_lo > ap_hi`, `<0` or `>1000`), duplicate rows, coarse 3-level cholesterol/glucose |
| **UCI Heart Disease** | Clinical + stress tabular; **920** across 4 sites (**303** Cleveland / **297** complete) | Angiographic CAD presence (`num` `0` vs `1–4`, ≥50% stenosis) | **CC BY 4.0** | Deduplicated site-stratified / external site holdout | Referral spectrum bias; heavy `ca`/`thal`/`slope` missingness outside Cleveland; post-referral features |

---

## 7. Database Architecture & Storage Needs ([DATABASE_DESIGN.md](file:///F:/Project/Heart/DATABASE_DESIGN.md))

* **Current Persistence (Stage 2):** Browser `localStorage` via Zustand (`cardiosentinel-demo-cohort-v1` and `cardiosentinel-settings`).
* **Planned Production Persistence (Stage 3+):**
  * **PostgreSQL 16+** (managed via **SQLAlchemy 2.0** + **Alembic**) for de-identified metadata, clinical intake tables, immutable predictions, model registry, and audit logs.
  * **Object Storage (S3 / MinIO)** for binary waveform payloads (`.npy` / Parquet / WFDB `.hea+.dat`) and Grad-CAM float16 saliency tensors — avoiding PostgreSQL WAL bloat from 60,000-sample arrays.

### Planned 8-Table Schema Summary
1. **`users`** — `id`, `email`, `full_name`, `role` (`researcher`, `clinician_reviewer`, `ml_admin`), `is_active`, `created_at`.
2. **`patients`** — De-identified `subject_code`, `source_cohort`, `birth_year`, `biological_sex`, `ethnicity_group`, `metadata_json`, `deleted_at` (PII isolated outside analytical tables).
3. **`clinical_assessments`** — Point-in-time vitals, labs, `egfr_ml_min`, lifestyle booleans, `stress_test_extras` JSONB, `validation_warnings` JSONB; enforced by DB constraints (`systolic_bp BETWEEN 50 AND 300`, `diastolic_bp BETWEEN 30 AND 200`, `systolic_bp > diastolic_bp`, `age_years BETWEEN 18 AND 120`).
4. **`risk_predictions`** — Immutable inference snapshots linked to `assessment_id` & `model_version_id`: `target_endpoint`, `risk_tier`, `raw_probability`, `calibrated_probability`, `ci_lower`, `ci_upper`, `reference_scores_json`, `shap_values_json`.
5. **`ecg_recordings`** — Waveform metadata & integrity: `source_format`, `dataset_tag`, `lead_count`, `lead_names`, `sampling_rate_hz`, `duration_sec`, `signal_uri`, `signal_sha256` (idempotent deduplication), `quality_flags_json`, `processing_status`.
6. **`ecg_predictions`** — Multi-label inference outputs: `filter_profile`, `notch_hz`, `primary_classification`, `superclass_probs_json`, `subclass_probs_json`, `aami_beat_counts_json`, `fiducial_intervals_json`, `saliency_uri`.
7. **`model_versions`** — Central registry (`track`, `model_name`, `version_tag`, `training_dataset`, `split_protocol`, `artifact_uri`, `calibration_method`, `eval_metrics_json`, `is_active`).
8. **`audit_logs`** — Append-only governance log (`actor_id`, `action`, `resource_type`, `resource_id`, `detail_json`, `ip_address`, `created_at`).

---

## 8. Recommended 10-Slide PPT Outline

| Slide | Title | Key Talking Points & Visuals |
| :--- | :--- | :--- |
| **1** | **CardioSentinel AI: Dual-Track Cardiovascular Intelligence** | Problem statement (preventive long-term risk vs. acute ECG screening), project status (Stage 1+2 built; Stage 3/4 planned), non-diagnostic research scope |
| **2** | **Scientific Design: Why Two Separate Tracks?** | Side-by-side table of Track A (10-yr CHD/CVD) vs. Track B (12-lead ECG MI & Holter arrhythmias); explain dataset non-pooling & label-leakage prevention |
| **3** | **End-to-End System Architecture** | Include Mermaid/architecture diagram: Stage 2 React/TS/WebGL SPA → Stage 3 FastAPI + Redis/ARQ + PostgreSQL + S3/MinIO + PyTorch/XGBoost |
| **4** | **Technology Stack** | Highlight React 19, TS, Tailwind v4, shadcn/ui, Zustand, Zod, Recharts, lazy WebGL Plotly (`scattergl`), plus planned FastAPI/PyTorch/XGBoost/NeuroKit2 stack |
| **5** | **Datasets & Patient-Disjoint Validation** | 5-dataset comparison table (PTB-XL 21.8k, MIT-BIH 48 records, Framingham, Kaggle CVD 70k, UCI 920), licensing guardrails, `strat_fold` & `DS1/DS2` splits |
| **6** | **Track A: Clinical Input Parameters & Guardrails** | 5-section intake diagram (Demographics, Vitals, Lipids/Glycemia, History/Meds, Lifestyle), physiological validation (`SBP > DBP`), and derived scores (BMI, MAP, TC/HDL) |
| **7** | **Track B: ECG Signals, DSP & Cardiac Intervals** | 12-lead `500 Hz` / 2-lead `360 Hz` capture, AHA `0.05–150 Hz` vs `0.5–40 Hz` + `50/60 Hz` notch filtering, PR/QRS/QTc/HRV measurements |
| **8** | **Explainable AI (XAI) & Clinical Governance** | SHAP Waterfall + What-If Counterfactual sliders (Track A), 1D Grad-CAM lead saliency overlay (Track B), Calibration/DCA curves & TRIPOD+AI checklist |
| **9** | **Database & Waveform Storage Blueprint** | 8-table PostgreSQL ERD + S3/MinIO decoupling (`signal_sha256`, immutable prediction history, `stress_test_extras` JSONB) |
| **10** | **Live Frontend Showcase & Delivery Roadmap** | Screenshots of built pages (`/overview`, `/assessments/new`, `/risk-analysis`, `/ecg-studio`, `/ai-intelligence`) + Stage 3–5 roadmap |
