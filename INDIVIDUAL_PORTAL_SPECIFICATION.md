# CardioSentinel AI — Individual Health Portal Specification (*Personal Sanctuary*)

> **Target Experience:** Consumer-friendly, mobile-first personal cardiovascular wellness companion (`frontend/src/pages/personal/*`)  
> **Non-SaMD Classification:** Educational wellness simulation running strictly in browser local storage (`usePersonalHealthStore`). Not a medical device, diagnostic service, or real-time emergency monitor.

---

## 1. Visual Identity & Ergonomics

While inheriting **CardioSentinel AI**'s Liquid Glass Spatial typography (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`), dark/light theme synchronization, GPU ambient depth, and calming Web Audio tactile acoustics (`soundEngine`), the Individual Portal maintains its own approachable **Personal Sanctuary** identity:

- **Shell (`PersonalShell.tsx`):** Clean floating top bar with `"Personal"` pill badge, 7 plain-language module tabs on desktop (`Home`, `My Heart`, `ECG`, `Tracker`, `Journey`, `Insights`, `Doctor Connect`), and a **mobile-first thumb dock** (`Home`, `Heart`, `ECG`, `Track`, `More`) paired with a gesture-driven Vaul bottom sheet for secondary navigation (`< 1024px`).
- **Palette Extension (`index.css`):** Warm rose-coral (`--personal-rose: #fb7185` dark / `#e11d48` light) and calming mint (`--personal-mint`) atmospheric highlights replacing clinical slate tables with spacious, soft-cornered summary cards (`.personal-sanctuary-card`).
- **Literacy Standard:** Medical acronyms are translated into everyday language, paired with interactive **`"Explain this term"`** drawers (`PLAIN_ENGLISH_GLOSSARY`).

---

## 2. Complete Route & Module Inventory (8 Consumer Pages)

### 2.1 Personal Onboarding (`/personal/onboarding` — `PersonalOnboardingPage.tsx`)
5-step guided flow capturing consent-first personalization without clinical complexity:
1. **Welcome & Account Profile:** Preferred display name, goal focus (*Stay Proactive*, *Track Blood Pressure Calmly*, *Build Activity & Sleep Stamina*, *Prepare for a Doctor Visit*), US vs. Metric display units.
2. **Basic Demographics:** Age, biological sex reference baseline, height & weight with live computed BMI card.
3. **Health History & Factors:** Plain-English toggles for prior high blood pressure, BP medicine, elevated cholesterol, blood sugar/diabetes history, smoking status, and optional known lipid/glucose lab values.
4. **Lifestyle & Optional Family History:** Interactive weekly exercise slider (`0–360 min/wk` benchmarked to 150 min), nightly sleep slider (`4–10.5 hrs`), eating style selector, and optional early family heart history selector.
5. **Health Data Consent & Dashboard Launch:** Granular switches for local browser storage consent (required), personalized educational insights toggle, and *"Keep Doctor Connect sharing OFF by default"* confirmation before launching `/personal`.

### 2.2 Personal Dashboard (`/personal` — `PersonalDashboardPage.tsx`)
- **Personalized Hero:** Time-aware greeting (`Good morning/afternoon/evening, {name}`), synthetic demonstration notice, quick `+ Add Measurement` modal trigger (supporting all 6 metrics live), shortcut to *My Heart* and Onboarding setup.
- **Vitals Overview Cards:** Latest Blood Pressure (`mmHg` + timestamp), Resting Heart Rate (`bpm`), Body Weight & live BMI, and Weekly Movement Goal Progress bar (`min / 150 min`).
- **Summary Snapshots:** Latest *My Heart* educational assessment card + recent *Personal ECG* snapshot (`LeadMiniSparkline` SVG in opaque eye-friendly canvas well).
- **Personal Trends Chart:** Interactive Recharts line view switching cleanly between *Blood Pressure* (`Systolic/Diastolic`) and *Pulse & Sleep*.
- **Personal Gentle Reminders:** Interactive checkable habit/measurement checklist + inline custom reminder creator.

### 2.3 My Heart — Guided Risk Reflection (`/personal/my-heart` — `PersonalMyHeartPage.tsx`)
- **Inputs & Glossary:** Covers model selection, blood pressure, cholesterol (`"I know my cholesterol labs"` toggle), fasting glucose (`"I know my blood sugar"` toggle), smoking, diabetes, exercise minutes, and family history—with interactive `"Explain this term"` helpers.
- **Endpoint & Data Completeness Gate:**
  - Computes calibrated educational 10-year estimates **only** if the selected model supports that endpoint (`10-Year Heart Health Profile` or `10-Year Broad Vascular Outlook`) and required lipid variables are known.
  - Selecting `"Exercise Stress & Angiographic Check (Unsupported Home Mode)"` or marking Cholesterol unknown **intentionally withholds** any numeric score and displays a transparent explanation rather than inventing synthetic predictions.
- **Results Sections:** Prediction horizon, unvalidated synthetic demo badge, plain-language protective vs. watch contributing factors, Missing Information list, Model Limitations card, Suggested Conversation Topics for a primary care visit, and `"Save to My Health Journey"` action.

### 2.4 Personal ECG Monitoring (`/personal/ecg` — `PersonalEcgPage.tsx`)
- **Upload & Simulated Strips:** Supports local `.csv` single-column voltage upload with range/quality inspection alongside curated synthetic wearable strips (`Resting Morning Check — Normal Sinus`, `Post-Walk Check — Mild Motion Noise`, `Extra-Beat Educational Pattern`).
- **Simplified Trace Viewer:** Interactive `LazyPlotlyEcg` viewport (`290px` height) with `Play Trace` / `Pause Sweep` / `Full Strip` playback controls and zoom/pan.
- **Heart Rate, Quality & Education:** `NumberFlow` BPM readout, Contact Signal Quality badge (`Clean Contact`, `Light Motion Noise`, `Noisy Baseline`), supported educational waveform cards (*Understanding Each Heartbeat Wave*), and an unmistakable callout stating **rhythm screening is NOT a heart attack test**.

### 2.5 Health Tracker (`/personal/tracker` — `PersonalTrackerPage.tsx`)
- **All 6 Tracked Domains:** `Blood Pressure`, `Heart Rate`, `Weight`, `Blood Glucose` (fasting / post-meal / random context), `Sleep Duration`, and `Physical Activity` (minutes + label).
- **Full CRUD & Timeframes:** Add, Edit, and Delete entries with customizable timestamps (`datetime-local`), switchable metric filters, and interactive Recharts visualizations across **`Daily`**, **`Weekly`**, and **`Monthly`** aggregations.
- **Strict Non-Inference Guarantee:** Displays factual measurements and user notes neutrally without automatically diagnosing disease from arbitrary single entries.

### 2.6 My Health Journey (`/personal/journey` — `PersonalJourneyPage.tsx`)
- Chronological unified timeline aggregating *My Heart* assessments, *Health Tracker* entries, *Personal ECG* uploads, *Health Milestones*, and *Doctor Connect* report events, paired with a Recharts *Journey Activity Mix* bar chart, text search, and category filter tabs.

### 2.7 Health Insights (`/personal/insights` — `PersonalInsightsPage.tsx`)
- Computes observed baseline-to-latest deltas across logged BP, Pulse, Weight, and Sleep factually; tracks overall *Profile Completeness %*; surfaces evidence-based risk factor education cards; and reinforces non-prescriptive medical safety limits.

### 2.8 Doctor Connect (`/personal/connect` — `PersonalDoctorConnectPage.tsx`)
- **Consent-First Sharing & Visit Prep:** Enter clinician/practice/visit reason, check specific record categories (`Risk Summary`, `BP & Pulse Trends`, `ECG Checks`, `Sleep & Activity`, `Health History`), pick `7 Days`, `30 Days`, or `Ongoing` duration, preview live assembled report JSON (`Dialog`), download local visit summary JSON, grant simulated access, revoke anytime, and audit every grant/revoke event in history.

---

## 3. Built-In Scientific & Medical Safety Matrix (`IndividualSafetyMatrixCard`)

Embedded directly in *My Heart*, *Personal ECG*, and *Personal Insights*, this safety component explicitly teaches four critical distinctions and emergency rules:
1. **Long-Term Cardiovascular Risk Assessment** ≠ short-term heart attack predictor.
2. **ECG Abnormality Detection** ≠ complete heart diagnostic test (noise/contact affects trace morphology).
3. **Arrhythmia Classification** = beat spacing & extra beat patterns only.
4. **Myocardial Infarction (MI) Classification** = requires clinical 12-lead ST morphology & hospital evaluation; consumer 1-lead strips cannot detect or exclude MI.
5. **Emergency Warning:** Neither a normal ECG strip nor a low risk score rules out a heart attack—seek emergency care immediately for chest pressure, arm/jaw discomfort, shortness of breath, dizziness, or cold sweat.
