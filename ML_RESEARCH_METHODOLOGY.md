# CardioSentinel AI — Biomedical & ML Research Methodology

> **Scope:** Defines the clinical epidemiology, biomedical digital signal processing (DSP), deep learning architectures, Explainable AI (XAI), and medical validation framework governing CardioSentinel AI.

---

## 1. Cardiovascular Risk Prediction Methodologies (Track A)

### 1.1 Established Clinical Risk Scores vs. Machine Learning

Clinical cardiology relies on multivariable survival or regression equations calibrated to specific target populations and adjudicated endpoints. CardioSentinel AI uses deterministic clinical calculators as **interpretable reference baselines** alongside tabular ML models:

| Clinical Score | Target Population & Age | Primary Clinical Endpoints | Horizon | Key Predictors & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Framingham Risk Score (FRS)** | US / predominantly European ancestry; adults **30–79** without baseline CVD | *Hard CHD* (MI, coronary death, coronary insufficiency) OR *General CVD* (CHD, stroke, TIA, PAD, HF) | 10-yr (and lifetime variants) | Age, sex, total/HDL cholesterol, SBP, BP meds, smoking, diabetes. Overestimates risk in modern statin-treated or diverse cohorts. |
| **ACC/AHA Pooled Cohort Equations (PCE)** | US adults **40–79** without clinical ASCVD (White & Black race-specific equations) | **Hard ASCVD** (nonfatal MI, CHD death, fatal/nonfatal stroke) | 10-yr | Widely used US standard since 2013; omits heart failure; criticized for contemporary overestimation and race-based coefficients. |
| **AHA PREVENT (2023/2024)** | US adults **30–79** without baseline CVD; **race-free** multi-ethnic design | **Total CVD** (ASCVD + Heart Failure) plus separate ASCVD & HF sub-scores | **10-yr & 30-yr** | Integrates cardiovascular-kidney-metabolic (CKM) risk (`eGFR`, optional `UACR`, `HbA1c`, SDI) and removes race coefficients. |
| **SCORE2 / SCORE2-OP** | Apparently healthy Europeans **40–69** (`SCORE2-OP` **70+**) across 4 regional risk zones | **Fatal and non-fatal CVD** events (coronary + stroke) | 10-yr | Regionally recalibrated (low, moderate, high, very high European risk tiers); not intended for patients with established diabetes/CVD. |
| **QRISK3** | UK primary care adults **25–84** without baseline CVD | Broad CVD (MI, angina, stroke, TIA) | 10-yr | Incorporates Townsend deprivation, ethnicity, CKD, migraine, corticosteroid/antipsychotic meds, rheumatoid arthritis, SLE, severe mental illness. |
| **Reynolds Risk Score** | US healthy adults (women & men cohorts evaluated separately) | Incident MI, stroke, coronary revascularization, or CV death | 10-yr | Adds **high-sensitivity CRP (hs-CRP)** and **parental history of premature MI** (<60 yrs) to traditional lipid/BP predictors. |

**Why ML Must Complement (Not Blindly Replace) Reference Scores:**
- Clinical equations enforce monotonic physiological priors and known absolute incidence hazards, whereas unconstrained ML classifiers trained on imbalanced or biased cross-sectional snapshots can output sharp, poorly calibrated probabilities.
- CardioSentinel AI displays **both** the Reference Guideline Risk Tier and the ML Model Prediction + Confidence Interval + Calibration Reliability context.

---

### 1.2 Heart Attack vs. Cardiovascular Disease Prediction

A critical biomedical modeling error is treating "heart attack", "coronary artery disease", and "cardiovascular disease" as interchangeable targets:

1. **Acute Myocardial Infarction (Heart Attack) Detection (Current State):**
   - *Acute diagnostic task* driven by troponin biomarkers, ischemic symptoms, and **12-lead ECG morphology** (ST-elevation/depression, hyperacute/inverted T-waves, pathological Q-waves). Modeled via **Track B (PTB-XL `MI` superclass & territorial subclasses)**.
2. **Hard CHD / Future Heart Attack Risk (Prospective):**
   - Longitudinal risk of future nonfatal MI or coronary death over 10 years (e.g., Framingham `TenYearCHD`).
3. **Angiographic Coronary Artery Disease (CAD) Presence (Cross-Sectional Diagnostic):**
   - Likelihood of ≥50% epicardial coronary stenosis in symptomatic patients undergoing evaluation (**UCI Heart Disease**).
4. **Composite Cardiovascular Disease (General CVD / ASCVD):**
   - Broad composite spanning coronary events, cerebrovascular stroke/TIA, heart failure, and peripheral arterial disease (e.g., PREVENT Total CVD, QRISK3, or cross-sectional `cardio` screening in the Kaggle 70k set).

**CardioSentinel Design Rule:** Every risk output UI card explicitly labels its **Endpoint Definition** (`10-Year Incident CHD`, `Cross-Sectional CVD Screening`, or `Angiographic CAD Likelihood`) and **Target Horizon**.

---

### 1.3 Tabular ML Pipeline (Track A)

```mermaid
flowchart LR
    Raw["Clinical Input Vector"] --> Sanity["Physiological Range Validation (SBP > DBP, bounds)"]
    Sanity --> Clean["Deduplication + MICE/Median Imputation + Missingness Indicators"]
    Clean --> FE["Derived Features (BMI, Pulse Pressure, MAP, Non-HDL, Chol/HDL Ratio)"]
    FE --> Split["Patient/Group-Disjoint Stratified CV"]
    Split --> Models["Models: Logistic Baseline -> ElasticNet -> XGBoost -> LightGBM"]
    Models --> Cal["Post-Hoc Probability Calibration (Platt / Isotonic)"]
    Cal --> Explain["TreeSHAP Local & Global Attributions + What-If Counterfactuals"]
```

---

## 2. ECG Signal Processing Fundamentals (Track B)

### 2.1 Acquisition & Lead Geometry
- **MIT-BIH Ambulatory Holter:** 2 channels at `360 Hz`, 11-bit over 10 mV.
- **PTB-XL Clinical 12-Lead:** Simultaneous 10s recordings at `500 Hz` (or `100 Hz`) capturing limb leads (`I, II, III`), augmented limb leads (`aVR, aVL, aVF`), and precordial chest leads (`V1–V6`).
- **Clinical ECG Paper Standard:** Horizontal time scale **`25 mm/s`** (1 small box = 1 mm = `0.04 s` / `40 ms`; 1 large box = 5 mm = `0.20 s` / `200 ms`) and vertical voltage gain **`10 mm/mV`** (`1 mm = 0.1 mV`).

### 2.2 Filtering & Noise Suppression Standards
Following **American Heart Association (AHA)** recommendations:
1. **Diagnostic Bandwidth (`0.05 – 150 Hz`):** Required when evaluating **ST-segment elevation/depression and subtle T-wave ischemia** (Myocardial Infarction). Aggressive high-pass filters (>0.5 Hz without zero-phase compensation) distort low-frequency ST-segments and create false ST depression/elevation artifacts.
2. **Monitoring Bandwidth (`0.5 – 40 Hz`):** Suppresses heavy respiratory baseline wander (<0.5 Hz) and skeletal muscle EMG noise (>40 Hz) when the goal is robust **heart rate and rhythm/arrhythmia tracking**.
3. **Powerline Notch Filter (`50 Hz` EU/Asia or `60 Hz` North America):** Narrow IIR notch filter removing AC mains hum.
4. **Baseline Wander Removal:** Zero-phase Butterworth high-pass filtering (`scipy.signal.filtfilt`) or morphological/wavelet detrending (`NeuroKit2`).

### 2.3 Fiducial Point Delineation & HRV Extraction
- **QRS / R-Peak Detection:**
  - **Pan-Tompkins (1985):** `5–15 Hz` bandpass -> 5-point derivative -> squaring -> moving-window integration (~150 ms) -> dual adaptive thresholds with searchback for missed beats.
  - **NeuroKit2 (`nk.ecg_process`):** Default `0.5 Hz` Butterworth high-pass + 50/60 Hz powerline removal + gradient/adaptive QRS detection + DWT/wavelet delineation of P-onset/peak/offset, QRS-onset/offset, and T-peak/offset.
- **Clinical Intervals & Derived Features:**
  - Heart Rate (`bpm`) and instantaneous RR interval series (`ms`).
  - **PR Interval** (normal `120–200 ms`), **QRS Duration** (normal `<120 ms`), **QT** and **QTc** via Bazett ($QT / \sqrt{RR}$) and Fridericia ($QT / RR^{1/3}$) corrections.
  - **Time-Domain HRV:** `SDNN`, `RMSSD`, `pNN50`.
  - **Signal Quality Assessment (SQA):** Automated flagging of flatlines, lead saturation, severe baseline drift, or burst noise prior to inference.

---

## 3. Arrhythmia vs. Myocardial Infarction Classification

| Dimension | Arrhythmia Classification (MIT-BIH) | Myocardial Infarction & Structural Screening (PTB-XL) |
| :--- | :--- | :--- |
| **Input Representation** | R-peak-centered heartbeat segments (e.g., `-250 ms` to `+400 ms`) OR sliding rhythm windows (`5–10s`) across 1–2 leads | Full **10-second 12-lead** simultaneous voltage tensor `(12 × 5000)` at 500 Hz or `(12 × 1000)` at 100 Hz |
| **Physiological Cues** | RR interval irregularity, P-wave presence/absence, premature timing, wide/bizarre QRS morphology | **Spatial lead patterns** across territories (Anterior `V1–V4`, Inferior `II/III/aVF`, Lateral `I/aVL/V5–V6`), ST elevation/depression, inverted T-waves, pathological Q-waves |
| **Label Structure** | Multi-class single-label per heartbeat (**AAMI EC57**: `N, S, V, F, Q`) | **Multi-label** classification (`BCEWithLogitsLoss`) across 5 superclasses (`NORM, MI, STTC, CD, HYP`), 24 subclasses, or 71 SCP-ECG codes |
| **Mandatory Split Protocol** | **de Chazal (2004) DS1/DS2** (22 patients train / 22 patients test; exclude 4 paced records `102, 104, 107, 217`) | **PTB-XL `strat_fold`**: Folds `1–8` train, Fold `9` validation, Fold `10` held-out test (`patient_id`-disjoint) |

---

## 4. Biomedical Time-Series Machine Learning Architectures

1. **Handcrafted Feature Baselines (Interpretability Benchmark):**
   - Extract NeuroKit2 morphological, ST-level, RR-interval, and wavelet statistics -> feed to XGBoost/LightGBM. Provides strong baseline transparency and low compute footprint.
2. **1D Residual & Multi-Scale CNNs (Primary Waveform Engine):**
   - **`xresnet1d101`** and **`inception1d` (InceptionTime):** In the authoritative PTB-XL benchmark by **Strodthoff et al. (2020/2021)**, 1D ResNet and Inception architectures achieved top diagnostic performance (**macro-AUC ~0.929–0.934** on PTB-XL superclass/diagnostic tasks), outperforming baseline LSTMs and shallow CNNs.
   - Inception modules capture multi-scale temporal structures simultaneously (narrow 40–100 ms QRS complexes alongside wider 300–450 ms ST-T complexes and multi-beat RR rhythms).
3. **Hybrid CNN-BiGRU / Temporal Attention:**
   - Local 1D convolutions extract beat morphology, followed by bidirectional GRU or Transformer self-attention over beat sequences to model rhythm periodicity (essential for paroxysmal atrial fibrillation or variable AV blocks).

---

## 5. Explainable AI (XAI) in Healthcare

CardioSentinel AI mandates dual-paradigm explainability matched to input modality:

- **Tabular Risk Track (SHAP):**
  - **TreeSHAP** computes exact Shapley additive contributions for XGBoost/LightGBM predictions relative to an empirical cohort baseline.
  - Visualized locally as a **Waterfall Chart** per patient (how `age`, `sysBP`, `totChol`, and `smoking` push risk upward or downward from baseline risk) and globally as a **Beeswarm Summary** in Model Intelligence.
- **ECG Waveform Track (1D Grad-CAM & Integrated Gradients):**
  - **1D Grad-CAM** backpropagates target class gradients (e.g., `MI` or `V` ectopic beat) to the final 1D convolutional feature map, projecting temporal importance directly onto the ECG trace.
  - **Integrated Gradients** preserves **lead-by-lead attribution** (revealing whether an Anterior MI prediction focused specifically on ST segments in leads `V2–V4` vs noisy artifacts in `aVR`).
- **XAI Guardrails & Limitations:**
  - Saliency maps can highlight spurious baseline noise or pacemaker spikes instead of true pathology. Therefore, CardioSentinel AI enforces **quantitative faithfulness verification** (perturbation deletion/insertion AUC) during Stage 3+ model validation and explicitly warns clinicians that saliency highlights represent model attention, not definitive diagnostic proof.

---

## 6. Medical AI Evaluation Methodologies & Governance

CardioSentinel AI enforces evaluation rigor aligned with **TRIPOD+AI**, **PROBAST**, and **FDA Good Machine Learning Practice (GMLP)** principles:

1. **Discrimination Metrics (Class-Imbalance Aware):**
   - **AUROC** (macro & per-class) alongside **AUPRC (Area Under Precision-Recall Curve)** — essential because rare classes (`S`, `F` beats in MIT-BIH; `HYP` or specific MI subtypes in PTB-XL) look artificially strong under AUROC alone.
   - **Operating-Point Metrics:** Sensitivity (Recall), Specificity, Positive Predictive Value (PPV), Negative Predictive Value (NPV), and Macro-F1 at clinically justified decision thresholds.
2. **Probability Calibration:**
   - **Reliability Diagrams** (predicted probability deciles vs observed event proportions), **Brier Score**, **Expected Calibration Error (ECE)**, and **Calibration Slope/Intercept**.
   - Post-hoc **Platt Scaling**, **Temperature Scaling** (multi-label logits), or **Isotonic Regression** fitted strictly on validation fold (`Fold 9` / CV inner folds).
3. **Clinical Utility — Decision Curve Analysis (DCA):**
   - Evaluates **Net Benefit** across clinically plausible threshold probabilities $p_t$:
     $$\text{Net Benefit} = \frac{\text{TP}}{N} - \frac{\text{FP}}{N}\left(\frac{p_t}{1 - p_t}\right)$$
   - Proves whether acting on the AI model outperforms *"Treat All"* and *"Treat None"* baseline clinical strategies.
4. **Subgroup Fairness & Robustness Audits:**
   - Stratify metrics across **Biological Sex**, **Age Brackets** (`<45`, `45–64`, `65+`), **Acquisition Site / Device**, and **Signal Quality Tiers** (clean vs `baseline_drift` / `burst_noise` flags in PTB-XL).
5. **Reporting & Bias Compliance:**
   - Complete **TRIPOD+AI** checklist tracking cohort eligibility, missing data imputation leakage prevention, and external validation readiness; audit predictors for outcome leakage via **PROBAST** domains (Participants, Predictors, Outcome, Analysis).
