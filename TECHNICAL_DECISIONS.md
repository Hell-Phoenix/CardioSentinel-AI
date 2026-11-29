# CardioSentinel AI — Technical Decisions & Risk Register

> **Purpose:** Records binding Architectural Decision Records (ADRs) and identified scientific/engineering risks prior to Stage 2 frontend implementation.

---

## 1. Architecture Decision Records (ADRs)

### ADR-001: Strict Separation of Cardiovascular Risk & ECG Signal Tracks
- **Status:** Accepted
- **Context:** CardioSentinel AI covers both long-term cardiovascular risk prediction (tabular clinical data) and ECG-based cardiac abnormality detection (waveform time-series).
- **Decision:** Keep Track A (Risk) and Track B (ECG) as independent datasets, independent ML models, independent API sub-routers, and distinct analytical workspaces, converging **only** inside the Patient Profile dossier as side-by-side longitudinal records.
- **Rationale:** Public clinical risk datasets (Framingham, Cardiovascular Disease 70k, UCI Heart Disease) lack synchronized 12-lead raw ECG waveforms, while public ECG datasets (PTB-XL, MIT-BIH) lack longitudinal multi-year ASCVD/CHD outcome follow-up. Fabricating cross-dataset merges violates clinical validity and introduces severe confounding.
- **Consequences:** Clearer scientific claims, simpler modular testing, and direct future support for multimodal late-fusion once paired institutional cohorts become available.

### ADR-002: Frontend Stack — React + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui
- **Status:** Accepted
- **Context:** The platform requires rapid UI iteration, strict schema safety for clinical parameters, dark/light theme parity, and modern SaaS polish.
- **Decision:** Standardize on Vite + React + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + shadcn/ui + Framer Motion.
- **Rationale:** Tailwind v4 CSS-first `@theme` tokens map directly onto shadcn/ui and Recharts variables (`--chart-1` .. `--chart-5`), ensuring instant light/dark theme coherence. Strict TypeScript interfaces paired with Zod enforce physiological validation rules (e.g., Systolic BP > Diastolic BP).
- **Consequences:** Requires consistent use of CSS variables across all chart wrappers so dark telemetry mode never exhibits white-box chart artifacts.

### ADR-003: Dual Visualization Strategy — Recharts + Plotly.js (`plotly.js-dist-min`)
- **Status:** Accepted
- **Context:** The platform renders both standard SaaS analytics (KPI sparklines, SHAP waterfall charts, ROC/PR/Calibration curves) and high-density biomedical waveforms (12-lead 500 Hz ECG = 60,000 samples per 10-second capture, plus Grad-CAM saliency overlays).
- **Decision:**
  - Use **Recharts** (via shadcn/ui chart primitives) for tabular analytics, SHAP attributions, ROC/PR curves, Calibration plots, Decision Curve Analysis, and population dashboards.
  - Use **Plotly.js (`plotly.js-dist-min`)** with **WebGL (`scattergl`)** and heatmap traces specifically inside the **ECG Analysis Studio** for high-density waveform zoom/pan scrubbing, interactive caliper measurement, and 1D Grad-CAM saliency overlays, paired with an optional lightweight calibrated SVG/Canvas grid layer for crisp 25 mm/s & 10 mm/mV clinical thumbnails.
- **Rationale:** SVG DOM nodes choke above ~3,000–5,000 polyline points during interactive zoom/pan; WebGL `scattergl` maintains 60 fps responsiveness across 12 simultaneous leads. Meanwhile, Recharts integrates effortlessly with Tailwind v4 theme variables for standard analytical charts.
- **Consequences:** Plotly adds ~1.4 MB gzipped (~3.5–4.8 MB minified) if bundled eagerly, making dynamic lazy loading mandatory (see ADR-004).

### ADR-004: Custom Imperative Lazy-Loaded Plotly Wrapper (Avoiding `react-plotly.js`)
- **Status:** Accepted
- **Context:** `react-plotly.js` lags behind modern React major releases (React 19 concurrent rendering and peer dependencies) and wraps imperative Plotly lifecycle events inconsistently.
- **Decision:** Omit `react-plotly.js`. Build a small typed React component (`src/components/charts/LazyPlotlyChart.tsx`) using `React.lazy` + dynamic `import('plotly.js-dist-min')`, calling `Plotly.react()` inside a `useEffect` hook with `ResizeObserver` and `Plotly.purge()` on unmount. Include Vite configuration for CommonJS/polyfill safety if needed during bundling.
- **Rationale:** Eliminates React 19 peer dependency conflicts, gives explicit memory cleanup on route switches, and keeps `plotly.js-dist-min` completely out of the initial Landing/Dashboard JS bundle.
- **Consequences:** Developers must define explicit TypeScript props for `data`, `layout`, and `config` using `@types/plotly.js` and sync dark/light layout colors via CSS variable readers.

### ADR-005: Service Adapter Pattern & Off-Thread DSP Web Worker
- **Status:** Accepted
- **Context:** Stage 2 runs frontend-only without a Python backend, yet Stage 3 requires real FastAPI + PyTorch/XGBoost integration without rewriting React views. Additionally, client-side ECG filtering (500 Hz × 12 leads) must not block the UI thread.
- **Decision:**
  - Isolate all data access behind `IRiskService`, `IEcgService`, `IPatientService`, and `IModelService` interfaces resolved through TanStack Query hooks.
  - Implement Stage 2 with deterministic clinical equations (Framingham/PREVENT-style risk scoring), calibrated synthetic cohorts, and realistic waveform fixtures.
  - Offload client-side ECG bandpass/notch simulation and downsampling to a dedicated Web Worker (`ecgDsp.worker.ts`), storing raw high-frequency trace buffers outside reactive React state (`useRef`) where scrubbing occurs.
- **Rationale:** Keeps UI frame rates high and allows Stage 3 migration by swapping a single adapter module.

### ADR-006: Decoupled Waveform Storage (Object Storage vs PostgreSQL Columns)
- **Status:** Accepted (Stage 3+ Architecture)
- **Context:** A single 10-second 12-lead 500 Hz ECG recording is 60,000 floats (~240 KB raw float32), and ambulatory MIT-BIH 30-minute Holter strips at 360 Hz exceed 1.2 million samples.
- **Decision:** Store waveform binary payloads (`.npy` / Parquet / WFDB `.hea+.dat`) and Grad-CAM saliency tensors in Object Storage (S3/MinIO) referenced by immutable URIs in PostgreSQL (`ecg_recordings.signal_uri`), keeping only metadata, quality flags, intervals, and summary predictions in PostgreSQL.
- **Rationale:** Prevents PostgreSQL WAL bloat, keeps relational queries sub-10ms, and enables direct PyTorch/NumPy streaming in worker nodes.

### ADR-007: Strict Patient-Disjoint Evaluation Policy
- **Status:** Accepted
- **Context:** Standard random row-splitting leaks patient identity across train/test sets in both MIT-BIH (multiple beats per patient) and PTB-XL (multiple ECGs per `patient_id`), yielding artificially inflated accuracies (>98%) that fail in external clinics.
- **Decision:** Mandate **patient-disjoint splitting** across all research benchmarks:
  - **MIT-BIH:** de Chazal et al. (2004) DS1/DS2 22-vs-22 patient split (excluding paced records `102, 104, 107, 217`) under ANSI/AAMI EC57 classes (`N, S, V, F, Q`).
  - **PTB-XL:** Built-in `strat_fold` (folds 1–8 train, fold 9 validation, fold 10 test).
  - **Tabular Cohorts:** Deduplicate records before splitting (critical for the 70,000-row Cardiovascular Disease dataset) and group by subject where longitudinal IDs exist.
- **Rationale:** Guarantees honest generalization reporting aligned with TRIPOD+AI standards.

### ADR-008: Probability Calibration + Deterministic Clinical Baselines Alongside ML
- **Status:** Accepted
- **Context:** Tree ensembles (XGBoost) and deep neural networks often output poorly calibrated probabilities, especially when trained with class weights or focal loss on imbalanced medical datasets.
- **Decision:** Every ML risk and ECG screening output must report calibrated probabilities (Platt scaling / Isotonic regression / Temperature scaling validated via Brier Score and Expected Calibration Error) alongside standard deterministic clinical risk equations (Framingham / PCE / PREVENT / SCORE2) where input features permit.
- **Rationale:** Clinicians act on absolute risk thresholds (e.g., 7.5% or 10% 10-year ASCVD statin threshold); uncalibrated probabilities distort Decision Curve Analysis and risk stratification.

---

## 2. Technical & Scientific Risk Register

| Risk ID | Category | Risk Description | Severity | Likelihood | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | Frontend Performance | Rendering 12 simultaneous 500 Hz ECG traces (60,000+ points) in SVG causes severe UI lag and browser memory spikes | High | High | Use WebGL `scattergl` in Plotly for interactive studio traces, downsample preview thumbnails via LTTB in Web Worker, keep streaming arrays in `useRef` |
| **RSK-02** | Bundle Size & Build | `plotly.js-dist-min` (~3.5–4.8 MB minified) bloats initial bundle or hits Vite CommonJS/Node polyfill issues | Medium | High | Dynamically `React.lazy` import Plotly chunk only on `/ecg-studio` (and advanced `/models` tabs); configure Vite `optimizeDeps` & polyfills if required |
| **RSK-03** | Scientific Validity | Conflating cross-sectional CAD/CVD datasets (UCI Heart Disease, Kaggle 70k) with prospective 10-year incidence cohorts (Framingham) | High | Medium | Enforce explicit task taxonomy in UI and backend schemas: *10-Year Incident Risk* vs *Cross-Sectional CVD Screening* vs *Angiographic CAD Likelihood* |
| **RSK-04** | Dataset Licensing | NHLBI BioLINCC Framingham Teaching Dataset prohibits formal research publication; Kaggle `sulianova` dataset lacks clear upstream license/provenance | High | High | Document strict licensing boundaries in `DATASET_RESEARCH.md` & `Research` page; use public teaching/Kaggle sets strictly for educational prototyping and require IRB+DUA for formal FHS research |
| **RSK-05** | Data Quality | `sulianova` 70k dataset contains physiologically impossible BP values (`ap_hi < ap_lo`, negative or >1000 mmHg) and duplicate rows; UCI non-Cleveland sets have heavy missingness in `ca`/`thal` | Medium | High | Build deterministic physiological sanity validators in frontend Zod schemas and backend preprocessors; document exact cleaning pipelines |
| **RSK-06** | Model Miscalibration | Class imbalance in MIT-BIH (`S`/`F` classes) and PTB-XL leads to high AUROC but poor AUPRC and poorly calibrated probabilities | High | Medium | Track AUPRC and macro-F1 alongside AUROC; require Brier score + reliability curves + post-hoc calibration before exposing risk tiers |
| **RSK-07** | XAI Misinterpretation | Clinicians or users mistaking SHAP correlations or noisy Grad-CAM highlights for causal clinical mechanisms | Medium | High | Pair XAI charts with explicit interpretive guidance, faithfulness caveats, and deterministic physiological measurements (PR, QRS, QTc, SBP) |
| **RSK-08** | Stage 2 -> Stage 3 Drift | Stage 2 mock shapes diverging from Stage 3 FastAPI Pydantic responses | Medium | Medium | Lock shared TypeScript schemas in `src/types/` directly against `API_DESIGN.md` contract on Day 1 of Stage 2 |
