# CardioSentinel AI — Dataset Research & Provenance Audit

> **Core Scientific Rule:** Public cardiovascular datasets measure fundamentally different clinical populations, endpoints, and modalities. **None of these five datasets can be validly pooled together into a single training matrix.** Each dataset maps strictly to its designated research task below.

---

## 1. Cross-Dataset Executive Comparison

| Dataset | Modality | Scale | Primary Target / Task | License / Access | Patient-Disjoint Split Strategy | Appropriate CardioSentinel AI Role |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UCI Heart Disease** | Tabular + Stress Test | 920 total across 4 sites (303 Cleveland; 297 complete) | Angiographic CAD presence (`num` 0 vs 1–4) | **CC BY 4.0** | Deduplicated site-stratified / external site holdout | Track A benchmark for **referred diagnostic CAD classification** (NOT primary prevention) |
| **Cardiovascular Disease (Kaggle `sulianova`)** | Tabular Cross-Sectional | 70,000 records, 11 features + target | Binary `cardio` disease presence at exam | **Unknown / Unspecified** on Kaggle | Deduplicated stratified split after outlier sanitization | Track A high-volume **cross-sectional screening benchmark** (prototyping only) |
| **Framingham Heart Study (FHS)** | Prospective Tabular Cohort | BioLINCC Full: restricted; Teaching: 4,434 pts / 11,627 exams; Kaggle CSV: ~4,240 rows | 10-year incident CHD (`TenYearCHD`) / CVD events | **Full:** IRB + RMDA/DUA; **BioLINCC Teaching:** non-publication; **Kaggle CSV:** educational public mirrors | Subject-level longitudinal or baseline split | Track A **10-year prospective CHD risk** prototyping (Kaggle/Teaching) or publishable epidemiology (Full BioLINCC) |
| **MIT-BIH Arrhythmia** | 2-Channel Holter ECG (`360 Hz`) | 48 half-hour excerpts, 47 subjects, ~110k beats | Beat-level arrhythmia classification (AAMI EC57 `N,S,V,F,Q`) | **ODbL v1.0** (PhysioNet) | **de Chazal DS1 / DS2** (22 vs 22 subjects, paced excluded) | Track B **single/dual-lead beat & rhythm arrhythmia detection** |
| **PTB-XL (v1.0.3)** | 12-Lead Clinical ECG (`500 / 100 Hz`, 10s) | 21,799 records from 18,869 patients (21,837 / 18,885 in 2020 paper) | Multi-label 71 SCP-ECG statements / 5 superclasses (`NORM, MI, STTC, CD, HYP`) | **CC BY 4.0** (PhysioNet) | **`strat_fold` 1–8 train, 9 val, 10 test** (patient-disjoint) | Track B flagship **12-lead MI, ST/T, conduction & hypertrophy** engine |

---

## 2. Detailed Dataset Audits

### 2.1 UCI Heart Disease Dataset

- **Original Source:** UCI Machine Learning Repository (`DOI: 10.24432/C52P4X`), donated in 1988 by **Andras Jánosi** (Hungarian Institute of Cardiology, Budapest), **William Steinbrunn** (University Hospital, Zurich), **Matthias Pfisterer** (University Hospital, Basel), and **Robert Detrano** (V.A. Medical Center, Long Beach & Cleveland Clinic Foundation).
- **Dataset Size:** **920** total instances across four clinical cohorts:
  - Cleveland: **303** instances (**297** complete cases after dropping 6 records missing `ca` or `thal`).
  - Hungarian: **294** instances.
  - Switzerland: **123** instances.
  - VA Long Beach: **200** instances.
  - Note: Popular Kaggle "1,025-row" variants duplicate rows from the combined sets and must be avoided or deduplicated.
- **Available Features:** Raw files contain **76 attributes** (including patient identifiers, ECG/stress timestamps, and detailed coronary vessel scores). Standardized ML benchmarks use **13 predictors + 1 target**:
  - Demographics & Symptoms: `age` (years), `sex`, `cp` (chest pain type: typical angina, atypical angina, non-anginal pain, asymptomatic).
  - Baseline Clinical & Labs: `trestbps` (resting BP, mm Hg), `chol` (serum cholesterol, mg/dL), `fbs` (fasting blood sugar > 120 mg/dL), `restecg` (resting ECG category).
  - Exercise Stress & Invasive Findings: `thalach` (max heart rate achieved), `exang` (exercise-induced angina), `oldpeak` (ST depression induced by exercise vs rest), `slope` (peak exercise ST slope), `ca` (major vessels 0–3 colored by fluoroscopy), `thal` (thalassemia defect status).
- **Labels & Prediction Targets:** `num` (`0` = <50% diameter narrowing in major vessels; `1–4` = ≥50% narrowing severity). Usually binarized (`0` vs `1–4`) for coronary artery disease (CAD) detection.
- **Licensing & Access Conditions:** **Creative Commons Attribution 4.0 International (CC BY 4.0)** via the UCI Machine Learning Repository, permitting academic and commercial research with proper attribution.
- **Limitations:**
  - **Small Sample Size:** Only 303 Cleveland rows (297 complete) limits deep learning or complex interaction stability.
  - **Missingness Outside Cleveland:** `ca`, `thal`, and `slope` have extensive missing values in Hungarian, Switzerland, and Long Beach cohorts.
  - **Referral / Spectrum Bias:** Derived from patients referred for invasive coronary angiography in the 1980s — **not** representative of asymptomatic primary care populations.
  - **Invasive Feature Leakage for Primary Screening:** `ca` (fluoroscopy) and `thal` (nuclear stress scan) are post-referral diagnostic tests, making this unsuitable as a primary-care prevention risk score.
- **Appropriate ML Applications:** Baseline tabular CAD classification benchmarking, domain shift experiments across geographic sites (train Cleveland -> test Hungarian/Switzerland), and clinical feature-ablation studies (comparing non-invasive subset vs full invasive subset).

---

### 2.2 Cardiovascular Disease Dataset (Kaggle `sulianova`)

- **Original Source:** Publicly distributed on Kaggle (`sulianova/cardiovascular-disease-dataset`), derived from de-identified medical examination records. Original institutional data provenance and clinical collection protocol are **not formally published**.
- **Dataset Size:** **70,000** patient examination records with **12 columns** (11 predictors + 1 target).
- **Available Features:**
  - Objective Demographics & Anthropometrics: `age` (recorded in **days**; convert via `age / 365.25`), `height` (cm), `weight` (kg), `gender` (categorical code `1` or `2`).
  - Clinical Examination: `ap_hi` (systolic BP, mm Hg), `ap_lo` (diastolic BP, mm Hg), `cholesterol` (ordinal: `1` Normal, `2` Above Normal, `3` Well Above Normal), `gluc` (ordinal: `1` Normal, `2` Above Normal, `3` Well Above Normal).
  - Self-Reported Lifestyle: `smoke` (0/1), `alco` (0/1), `active` (physical activity 0/1).
- **Labels & Prediction Targets:** `cardio` — binary target (`1` = cardiovascular disease present at time of examination, `0` = absent), roughly balanced (~50/50 split).
- **Licensing & Access Conditions:** Listed on Kaggle with **"Unknown"** / unspecified upstream licensing. Safe for internal academic exploration and UI/pipeline stress testing, **not cleared** for commercial product deployment or clinical regulatory claims without verified provenance.
- **Limitations:**
  - **Severe Physiological Outliers:** Contains impossible values (negative BP, `ap_hi` or `ap_lo` > 1,000 mm Hg, `ap_lo > ap_hi`, extreme heights/weights) requiring strict range filtering before modeling.
  - **Duplicate Rows:** Contains exact duplicate records that inflate test metrics if not deduplicated prior to splitting.
  - **Cross-Sectional Target & Coarse Labs:** Measures disease presence at examination rather than prospective time-to-event incidence; cholesterol and glucose are coarse 3-level ordinals rather than continuous mg/dL labs (preventing direct calculation of continuous Framingham/PREVENT/SCORE2 equations).
  - **Gender Coding Ambiguity:** Raw documentation frequently requires empirical height/weight verification to confirm `1` vs `2` biological sex mapping.
- **Appropriate ML Applications:** High-volume gradient boosted tree (`XGBoost`, `LightGBM`) benchmarking, feature engineering (BMI, pulse pressure `ap_hi - ap_lo`, mean arterial pressure), calibration stress-testing, and scalable UI/API performance testing.

---

### 2.3 Framingham Heart Study (FHS) Data

Because "Framingham data" refers to **three distinct distributions with sharply different legal and scientific rules**, CardioSentinel AI documents all three explicitly:

#### Tier A — Official NHLBI BioLINCC Full FHS Research Cohorts
- **Original Source:** National Heart, Lung, and Blood Institute (NHLBI) / Boston University via **BioLINCC** (and dbGaP) covering Original, Offspring, Third Generation, and Omni multi-ethnic cohorts.
- **Access & Licensing Conditions:** Strictly controlled access. Requires:
  1. Registered BioLINCC account and formal research proposal.
  2. **Full or expedited Institutional Review Board (IRB) / Ethics Committee approval** from the investigator's institution (**exempt determinations or self-certifications are explicitly NOT accepted** for FHS research datasets).
  3. Executed institutional **Data Use Agreement / Research Materials Distribution Agreement (RMDA)** prohibiting unauthorized redistribution and restricting commercial exploitation.

#### Tier B — NHLBI BioLINCC Longitudinal Teaching Dataset
- **Original Source:** Official instructional subset curated by NHLBI BioLINCC from the Framingham Heart Study.
- **Dataset Size & Features:** **4,434** unique participants examined across up to 3 clinic visits (~1956–1968), yielding **11,627** person-exam observations (some documentation references ~11,634), including clinical measurements, laboratory values, lifestyle questionnaires, and adjudicated longitudinal CVD/mortality events.
- **Licensing & Limitations:** Free upon account creation via BioLINCC for biostatistics instruction, **anonymized via perturbation**, and **explicitly prohibited for formal research publication**.

#### Tier C — Public Framingham Baseline CSV Extract (`n ≈ 4,240`)
- **Original Source:** Widely circulated open-course/Kaggle teaching CSV derived from baseline Framingham clinic observations.
- **Dataset Size:** **4,240** rows × **16 columns** (15 predictors + target).
- **Available Features:** `male` (0/1), `age` (years), `education` (1–4), `currentSmoker` (0/1), `cigsPerDay`, `BPMeds` (0/1), `prevalentStroke` (0/1), `prevalentHyp` (0/1), `diabetes` (0/1), `totChol` (mg/dL), `sysBP` (mm Hg), `diaBP` (mm Hg), `BMI` (kg/m²), `heartRate` (bpm), `glucose` (mg/dL).
- **Labels & Prediction Targets:** `TenYearCHD` — binary **10-year incident Coronary Heart Disease** outcome (class-imbalanced: ~15.2% positive events).
- **Licensing & Access Conditions:** Public educational mirrors (often labeled CC0 / educational use on Kaggle), though derivative commercial deployment should respect original NHLBI provenance boundaries.
- **Limitations:**
  - **Missing Values:** Missing entries exist across `education`, `cigsPerDay`, `BPMeds`, `totChol`, `BMI`, `heartRate`, and `glucose`.
  - **Historical & Demographic Skew:** Cohort assembled in mid-20th century Framingham, Massachusetts (predominantly non-Hispanic white ancestry, pre-statin era), causing baseline hazard overestimation in contemporary multi-ethnic populations.
  - **Missing Key Modern Lipid Markers:** Lacks `HDL-C` and `LDL-C` in the 4,240-row extract (limiting full modern PCE/PREVENT/SCORE2 formula computation without imputation or cohort upgrade).
- **Appropriate ML Applications:** Prototyping **10-year prospective CHD risk** prediction, imbalanced survival/binary classification, calibration reliability testing, and TreeSHAP clinical risk factor attribution.

---

### 2.4 MIT-BIH Arrhythmia Database

- **Original Source:** **PhysioNet** (Moody & Mark, 2001; recorded at Beth Israel Hospital Arrhythmia Laboratory, Boston, 1975–1979).
- **Dataset Size:** **48** half-hour two-channel ambulatory Holter ECG excerpts from **47** subjects (recordings 201 and 202 originate from the same male subject).
  - 23 records (`100–124`) sampled randomly from a mixed inpatient/outpatient clinical population.
  - 25 records (`200–234`) intentionally selected to capture less common but clinically significant arrhythmias (junctional, supraventricular, ventricular rhythms, conduction blocks).
  - Total annotated beats: **~110,000** beats independently adjudicated by cardiologists.
- **Signal Specifications & Features:**
  - **Sampling Rate:** **360 Hz** per channel.
  - **Quantization:** **11-bit** resolution over a 10 mV range (WFDB `.hea` header, `.dat` signal, `.atr` beat/rhythm annotations).
  - **Leads:** Two-channel Holter leads (typically Modified Limb Lead II [`MLII`] as channel 1, and `V1`, `V2`, `V4`, or `V5` as channel 2).
- **Labels & Prediction Targets:** Native PhysioNet beat symbols mapped to the **ANSI/AAMI EC57** standard 5-class taxonomy:
  - **`N` (Non-ectopic / Normal):** Normal (`N`), Left/Right Bundle Branch Block (`L`, `R`), atrial/nodal escape (`e`, `j`).
  - **`S` (Supraventricular ectopic):** Atrial premature (`A`), aberrated APB (`a`), nodal premature (`J`), supraventricular premature (`S`).
  - **`V` (Ventricular ectopic):** Premature ventricular contraction (`V`), ventricular escape (`E`).
  - **`F` (Fusion):** Fusion of ventricular and normal beat (`F`).
  - **`Q` (Unknown / Paced):** Paced (`/`) and unclassifiable (`f`, `Q`) beats.
  - **Exclusion Rule:** Per AAMI EC57 and de Chazal et al. (2004), the **4 paced recordings (`102, 104, 107, 217`) are excluded** from standard beat-classification benchmarks, leaving **44 records**.
- **Licensing & Access Conditions:** **Open Data Commons Attribution License v1.0 (ODbL)** via PhysioNet (open academic & research access with attribution and share-alike obligations on adapted databases).
- **Limitations:**
  - **Small Patient Diversity (47 individuals):** Random beat-level splits leak patient morphology into the test set ("intra-patient fallacy"). Must strictly enforce **de Chazal DS1/DS2** 22-vs-22 patient-disjoint split.
  - **Extreme Class Imbalance:** `N` dominates (~89%), while `S` (~2.5%) and `F` (<1%) are scarce.
  - **2-Lead Holter Only:** Cannot detect localized ST-elevation myocardial infarction across 12 spatial territories.
- **Appropriate ML Applications:** Beat-level arrhythmia classification, QRS detection benchmarking (Pan-Tompkins / NeuroKit2), rhythm window modeling, and inter-patient domain generalization research.

---

### 2.5 PTB-XL Electrocardiography Dataset (v1.0.3)

- **Original Source:** **PhysioNet** (Physikalisch-Technische Bundesanstalt, Berlin; Wagner et al., *Scientific Data*, 2020; acquired on Schiller AG ECG machines 1989–1996).
- **Dataset Size:**
  - Version **v1.0.3**: **21,799** clinical 12-lead ECG recordings (**10 seconds** each) from **18,869** unique patients (initial 2020 publication reported 21,837 ECGs from 18,885 patients).
  - Demographics: 52% male, 48% female; age 0–95 years (ages ≥90 set to `300` in metadata for HIPAA privacy).
  - Dual resolutions: **500 Hz** (`records500/`) and downsampled **100 Hz** (`records100/`).
- **Available Features & Metadata (`ptbxl_database.csv` — 28 columns):**
  - Raw 12-lead voltage-time arrays: Limb leads (`I, II, III, aVR, aVL, aVF`) + Precordial leads (`V1, V2, V3, V4, V5, V6`).
  - Patient & Acquisition Metadata: `ecg_id`, `patient_id`, `age`, `sex`, `height`, `weight`, `nurse`, `site`, `device`, `recording_date` (privacy-shifted).
  - Clinical & Signal Quality Flags: `scp_codes` (confidence weights 0–100), `report`, `heart_axis`, `infarction_stadium1/2`, `validated_by`, `second_opinion`, `validated_by_human`, `static_noise`, `burst_noise`, `baseline_drift`, `electrodes_problems`, `extra_beats`, `pacemaker`.
  - Benchmark Split Column: `strat_fold` (integers `1–10`, **patient-disjoint**; standard split = Folds `1–8` train, Fold `9` val, Fold `10` test with higher cardiologist verification).
- **Labels & Prediction Targets:** **71 SCP-ECG statements** (44 diagnostic, 19 form, 12 rhythm statements; multi-label overlapping), hierarchically grouped into **5 diagnostic superclasses**:

| Superclass | Clinical Meaning | Record Count (Multi-Label) |
| :--- | :--- | :--- |
| `NORM` | Normal ECG | 9,514 |
| `MI` | Myocardial Infarction | 5,469 |
| `STTC` | ST/T Morphological Change | 5,235 |
| `CD` | Conduction Disturbance | 4,898 |
| `HYP` | Hypertrophy | 2,649 |

- **Licensing & Access Conditions:** **Creative Commons Attribution 4.0 International (CC BY 4.0)** via PhysioNet.
- **Limitations:**
  - **10-Second Snapshot Limitation:** Captures only short resting windows — intermittent/paroxysmal arrhythmias occurring outside those 10 seconds are unobserved.
  - **Single-Vendor Hardware Bias:** Recorded exclusively on Schiller AG devices in one historical German clinical network; external validation across GE/Philips/ambulatory hardware is essential before deployment.
  - **Missing Longitudinal Outcomes:** Provides static ECG interpretations, not multi-year post-ECG clinical follow-up for future ASCVD events.
  - **Multi-Label Ambiguity & Confidence Weights:** `scp_codes` carries confidence likelihoods (e.g., `0`, `50`, `100`); benchmarks must define explicit inclusion thresholds (commonly >0 or ≥50).
- **Appropriate ML Applications:** Multi-label 12-lead pathology screening (`xresnet1d101`, `inception1d`), Myocardial Infarction detection and anatomical localization, 1D Grad-CAM / Integrated Gradients lead saliency research, and signal-quality-aware robustness evaluation.

---

## 3. Task-to-Dataset Fitness Matrix

| Research Capability in CardioSentinel AI | UCI Heart Disease | Kaggle CVD 70k | Framingham (FHS) | MIT-BIH | PTB-XL |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 10-Year Prospective CHD Risk | ❌ Cross-sectional | ❌ Cross-sectional | ✅ Primary (with caveats) | ❌ Waveform only | ❌ No event follow-up |
| Cross-Sectional CVD Screening | ⚠️ Small & referred | ✅ Primary prototype | ⚠️ Baseline only | ❌ | ❌ |
| Angiographic CAD Classification | ✅ Primary | ❌ | ❌ | ❌ | ❌ |
| Beat-Level Arrhythmia (`N/S/V/F/Q`) | ❌ | ❌ | ❌ | ✅ Primary (DS1/DS2) | ⚠️ Rhythm statements (10s only) |
| 12-Lead Myocardial Infarction (MI) | ❌ | ❌ | ❌ | ❌ 2-lead Holter | ✅ Primary (`strat_fold`) |
| 12-Lead Grad-CAM Lead Localization | ❌ | ❌ | ❌ | ❌ | ✅ Primary |
