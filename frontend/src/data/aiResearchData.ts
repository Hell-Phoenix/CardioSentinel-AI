/**
 * CardioSentinel AI — Model Registry, Benchmark Simulation Curves & Verified Research Fixtures
 *
 * Truthfulness Guardrail:
 * - Stage 2 operates without backend PyTorch / XGBoost training runs.
 * - All model entries explicitly label their status as `Demonstration` (simulated Stage 2 curves)
 *   or `Planned` (scheduled for Stage 3 backend pipeline), never pretending to be genuinely trained.
 * - Dataset facts derive strictly from DATASET_RESEARCH.md and ML_RESEARCH_METHODOLOGY.md.
 */

export type ModelMaturityStatus = 'Demonstration' | 'Planned';

export interface ModelRegistryEntry {
  id: string;
  name: string;
  shortName: string;
  track: 'Track A — Tabular Risk' | 'Track B — ECG Waveform';
  task: string;
  version: string;
  maturityStatus: ModelMaturityStatus;
  trainingStatus: string;
  evaluationStatus: string;
  datasetAssociation: string;
  splitProtocol: string;
  architectureSummary: string;
  provenanceNote: string;
  metrics: {
    rocAuc: number;
    prAuc: number;
    precision: number;
    recall: number;
    specificity: number;
    f1Score: number;
    brierScore: number;
    ece: number;
  };
  rocCurve: Array<{ fpr: number; tpr: number; chance: number }>;
  prCurve: Array<{ recall: number; precision: number; baseline: number }>;
  calibrationCurve: Array<{ meanPred: number; observedFrac: number; ideal: number }>;
  featureImportance: Array<{ feature: string; weightPct: number }>;
  confusionLabels: string[];
  confusionMatrixPct: number[][];
}

export interface ExperimentRecord {
  id: string;
  experimentName: string;
  modelName: string;
  dataset: string;
  parameters: string;
  rocAuc: number;
  prAuc: number;
  f1Score: number;
  brierScore: number;
  status: 'Demonstration' | 'Planned' | 'Baseline Draft';
  recordedDate: string;
  notes: string;
}

export interface VerifiedDatasetSpec {
  id: string;
  name: string;
  shortName: string;
  source: string;
  verifiedSampleCount: string;
  dataType: string;
  availableFeatures: string[];
  predictionTarget: string;
  licensing: string;
  splitProtocol: string;
  limitations: string[];
  intendedUse: string;
}

export const MODEL_REGISTRY: ModelRegistryEntry[] = [
  {
    id: 'logistic-regression',
    name: 'Logistic Regression (L2 Calibrated)',
    shortName: 'LogReg',
    track: 'Track A — Tabular Risk',
    task: '10-Yr Incident CHD & CAD Linear Baseline',
    version: 'v1.0-demo',
    maturityStatus: 'Demonstration',
    trainingStatus: 'Demonstration Equation / Coefficient Baseline (Stage 2)',
    evaluationStatus: 'Demonstration Benchmark Values',
    datasetAssociation: 'Framingham Teaching CSV / UCI Cleveland',
    splitProtocol: 'Subject-Disjoint 5-Fold CV',
    architectureSummary: 'Standardized clinical covariates with L2 penalty and monotonic spline checks.',
    provenanceNote: 'Stage 2 interpretable linear reference baseline using synthetic calibration curves.',
    metrics: {
      rocAuc: 0.785,
      prAuc: 0.392,
      precision: 0.44,
      recall: 0.68,
      specificity: 0.76,
      f1Score: 0.534,
      brierScore: 0.121,
      ece: 0.031,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.08, tpr: 0.28, chance: 0.08 },
      { fpr: 0.18, tpr: 0.52, chance: 0.18 },
      { fpr: 0.32, tpr: 0.71, chance: 0.32 },
      { fpr: 0.52, tpr: 0.85, chance: 0.52 },
      { fpr: 0.76, tpr: 0.94, chance: 0.76 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.1, precision: 0.71, baseline: 0.15 },
      { recall: 0.25, precision: 0.58, baseline: 0.15 },
      { recall: 0.45, precision: 0.47, baseline: 0.15 },
      { recall: 0.68, precision: 0.36, baseline: 0.15 },
      { recall: 0.85, precision: 0.24, baseline: 0.15 },
      { recall: 1.0, precision: 0.15, baseline: 0.15 },
    ],
    calibrationCurve: [
      { meanPred: 0.05, observedFrac: 0.044, ideal: 0.05 },
      { meanPred: 0.12, observedFrac: 0.109, ideal: 0.12 },
      { meanPred: 0.22, observedFrac: 0.238, ideal: 0.22 },
      { meanPred: 0.35, observedFrac: 0.329, ideal: 0.35 },
      { meanPred: 0.52, observedFrac: 0.49, ideal: 0.52 },
    ],
    featureImportance: [
      { feature: 'Age (yrs)', weightPct: 28.4 },
      { feature: 'Systolic BP (mmHg)', weightPct: 24.1 },
      { feature: 'Total/HDL Chol', weightPct: 16.5 },
      { feature: 'Active Smoking', weightPct: 15.8 },
      { feature: 'Diabetes Mellitus', weightPct: 15.2 },
    ],
    confusionLabels: ['No CHD', 'Incident CHD'],
    confusionMatrixPct: [
      [76, 24],
      [32, 68],
    ],
  },
  {
    id: 'random-forest',
    name: 'Random Forest Classifier',
    shortName: 'Random Forest',
    track: 'Track A — Tabular Risk',
    task: 'Cross-Sectional CVD Screening',
    version: 'v1.0-planned',
    maturityStatus: 'Planned',
    trainingStatus: 'Planned (Stage 3 Scikit-Learn Pipeline)',
    evaluationStatus: 'Planned Template (Demonstration Values Only)',
    datasetAssociation: 'CVD 70k Screening / UCI Heart Disease',
    splitProtocol: 'Deduplicated Stratified CV',
    architectureSummary: 'Bagged non-linear decision trees paired with post-hoc isotonic probability calibration.',
    provenanceNote: 'Planned benchmark entry using illustrative demonstration values until Stage 3 execution.',
    metrics: {
      rocAuc: 0.812,
      prAuc: 0.431,
      precision: 0.49,
      recall: 0.71,
      specificity: 0.79,
      f1Score: 0.58,
      brierScore: 0.114,
      ece: 0.029,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.07, tpr: 0.31, chance: 0.07 },
      { fpr: 0.16, tpr: 0.54, chance: 0.16 },
      { fpr: 0.28, tpr: 0.73, chance: 0.28 },
      { fpr: 0.48, tpr: 0.88, chance: 0.48 },
      { fpr: 0.74, tpr: 0.96, chance: 0.74 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.1, precision: 0.75, baseline: 0.15 },
      { recall: 0.25, precision: 0.63, baseline: 0.15 },
      { recall: 0.45, precision: 0.51, baseline: 0.15 },
      { recall: 0.71, precision: 0.4, baseline: 0.15 },
      { recall: 0.88, precision: 0.27, baseline: 0.15 },
      { recall: 1.0, precision: 0.15, baseline: 0.15 },
    ],
    calibrationCurve: [
      { meanPred: 0.05, observedFrac: 0.048, ideal: 0.05 },
      { meanPred: 0.14, observedFrac: 0.128, ideal: 0.14 },
      { meanPred: 0.25, observedFrac: 0.266, ideal: 0.25 },
      { meanPred: 0.39, observedFrac: 0.371, ideal: 0.39 },
      { meanPred: 0.55, observedFrac: 0.532, ideal: 0.55 },
    ],
    featureImportance: [
      { feature: 'Systolic BP', weightPct: 26.2 },
      { feature: 'Age (yrs)', weightPct: 23.8 },
      { feature: 'Pulse Pressure', weightPct: 18.4 },
      { feature: 'Cholesterol Band', weightPct: 16.9 },
      { feature: 'BMI / Lifestyle', weightPct: 14.7 },
    ],
    confusionLabels: ['No CVD', 'CVD Screen+'],
    confusionMatrixPct: [
      [79, 21],
      [29, 71],
    ],
  },
  {
    id: 'xgboost',
    name: 'XGBoost Tabular Risk',
    shortName: 'XGBoost',
    track: 'Track A — Tabular Risk',
    task: '10-Year Incident CHD & ASCVD Stratification',
    version: 'v1.2-demo',
    maturityStatus: 'Demonstration',
    trainingStatus: 'Stage 2 Simulated Benchmark Fixture (Backend Planned)',
    evaluationStatus: 'Demonstration Benchmark Values',
    datasetAssociation: 'Framingham Teaching / PREVENT-Aligned Features',
    splitProtocol: 'Subject-Disjoint 5-Fold Stratified CV',
    architectureSummary: 'Regularized gradient boosted trees + isotonic calibration + TreeSHAP explainer.',
    provenanceNote: 'Primary Stage 2 Track A demonstration benchmark aligned to Framingham risk calibration curves.',
    metrics: {
      rocAuc: 0.842,
      prAuc: 0.468,
      precision: 0.54,
      recall: 0.74,
      specificity: 0.82,
      f1Score: 0.624,
      brierScore: 0.104,
      ece: 0.024,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.05, tpr: 0.34, chance: 0.05 },
      { fpr: 0.12, tpr: 0.56, chance: 0.12 },
      { fpr: 0.22, tpr: 0.74, chance: 0.22 },
      { fpr: 0.35, tpr: 0.85, chance: 0.35 },
      { fpr: 0.55, tpr: 0.93, chance: 0.55 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.1, precision: 0.79, baseline: 0.15 },
      { recall: 0.25, precision: 0.67, baseline: 0.15 },
      { recall: 0.48, precision: 0.54, baseline: 0.15 },
      { recall: 0.74, precision: 0.43, baseline: 0.15 },
      { recall: 0.9, precision: 0.29, baseline: 0.15 },
      { recall: 1.0, precision: 0.15, baseline: 0.15 },
    ],
    calibrationCurve: [
      { meanPred: 0.04, observedFrac: 0.038, ideal: 0.04 },
      { meanPred: 0.09, observedFrac: 0.095, ideal: 0.09 },
      { meanPred: 0.15, observedFrac: 0.144, ideal: 0.15 },
      { meanPred: 0.22, observedFrac: 0.231, ideal: 0.22 },
      { meanPred: 0.31, observedFrac: 0.298, ideal: 0.31 },
      { meanPred: 0.44, observedFrac: 0.425, ideal: 0.44 },
    ],
    featureImportance: [
      { feature: 'Systolic BP (mmHg)', weightPct: 24.5 },
      { feature: 'Age (yrs)', weightPct: 21.8 },
      { feature: 'Diabetes / HbA1c', weightPct: 17.4 },
      { feature: 'TC/HDL Ratio', weightPct: 15.2 },
      { feature: 'Smoking Status', weightPct: 13.6 },
      { feature: 'BP Therapy Effect', weightPct: 7.5 },
    ],
    confusionLabels: ['Low/Mod', 'High Risk'],
    confusionMatrixPct: [
      [82, 18],
      [26, 74],
    ],
  },
  {
    id: 'lightgbm',
    name: 'LightGBM Gradient Booster',
    shortName: 'LightGBM',
    track: 'Track A — Tabular Risk',
    task: 'High-Throughput Cross-Sectional & ASCVD Risk',
    version: 'v1.1-demo',
    maturityStatus: 'Demonstration',
    trainingStatus: 'Stage 2 Simulated Fixture (Stage 3 Pipeline Queued)',
    evaluationStatus: 'Demonstration Benchmark Values',
    datasetAssociation: 'CVD 70k Exam Cohort / Multi-Factor Risk',
    splitProtocol: 'Deduplicated 5-Fold Stratified CV',
    architectureSummary: 'Leaf-wise histogram gradient boosting optimized for fast tabular inference & SHAP.',
    provenanceNote: 'Stage 2 demonstration entry showcasing leaf-wise gradient boosting comparison metrics.',
    metrics: {
      rocAuc: 0.836,
      prAuc: 0.459,
      precision: 0.52,
      recall: 0.73,
      specificity: 0.81,
      f1Score: 0.607,
      brierScore: 0.107,
      ece: 0.026,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.06, tpr: 0.33, chance: 0.06 },
      { fpr: 0.13, tpr: 0.55, chance: 0.13 },
      { fpr: 0.24, tpr: 0.73, chance: 0.24 },
      { fpr: 0.38, tpr: 0.85, chance: 0.38 },
      { fpr: 0.58, tpr: 0.93, chance: 0.58 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.1, precision: 0.77, baseline: 0.15 },
      { recall: 0.25, precision: 0.65, baseline: 0.15 },
      { recall: 0.48, precision: 0.52, baseline: 0.15 },
      { recall: 0.73, precision: 0.41, baseline: 0.15 },
      { recall: 0.89, precision: 0.28, baseline: 0.15 },
      { recall: 1.0, precision: 0.15, baseline: 0.15 },
    ],
    calibrationCurve: [
      { meanPred: 0.05, observedFrac: 0.047, ideal: 0.05 },
      { meanPred: 0.12, observedFrac: 0.113, ideal: 0.12 },
      { meanPred: 0.22, observedFrac: 0.232, ideal: 0.22 },
      { meanPred: 0.34, observedFrac: 0.326, ideal: 0.34 },
      { meanPred: 0.48, observedFrac: 0.464, ideal: 0.48 },
    ],
    featureImportance: [
      { feature: 'Systolic BP', weightPct: 25.1 },
      { feature: 'Age (yrs)', weightPct: 22.3 },
      { feature: 'BMI & Weight', weightPct: 16.8 },
      { feature: 'Lipid Band', weightPct: 15.9 },
      { feature: 'Glucose / A1c', weightPct: 12.6 },
      { feature: 'Activity Level', weightPct: 7.3 },
    ],
    confusionLabels: ['No CVD', 'CVD Flag'],
    confusionMatrixPct: [
      [81, 19],
      [27, 73],
    ],
  },
  {
    id: 'catboost',
    name: 'CatBoost Ordered Booster',
    shortName: 'CatBoost',
    track: 'Track A — Tabular Risk',
    task: 'Mixed Categorical & Referred CAD Stratification',
    version: 'v0.9-planned',
    maturityStatus: 'Planned',
    trainingStatus: 'Planned (Stage 3 Training Queue)',
    evaluationStatus: 'Planned Template (Demonstration Values Only)',
    datasetAssociation: 'UCI Heart Disease / Framingham Mixed Factors',
    splitProtocol: 'Cross-Site External Holdout',
    architectureSummary: 'Symmetric oblivious decision trees minimizing prediction shift on ordinal & categorical features.',
    provenanceNote: 'Planned benchmark for categorical chest pain / smoking / therapy features in Stage 3.',
    metrics: {
      rocAuc: 0.829,
      prAuc: 0.451,
      precision: 0.51,
      recall: 0.72,
      specificity: 0.8,
      f1Score: 0.597,
      brierScore: 0.109,
      ece: 0.025,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.06, tpr: 0.32, chance: 0.06 },
      { fpr: 0.14, tpr: 0.54, chance: 0.14 },
      { fpr: 0.25, tpr: 0.72, chance: 0.25 },
      { fpr: 0.41, tpr: 0.84, chance: 0.41 },
      { fpr: 0.62, tpr: 0.93, chance: 0.62 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.1, precision: 0.76, baseline: 0.15 },
      { recall: 0.25, precision: 0.64, baseline: 0.15 },
      { recall: 0.48, precision: 0.51, baseline: 0.15 },
      { recall: 0.72, precision: 0.4, baseline: 0.15 },
      { recall: 0.88, precision: 0.28, baseline: 0.15 },
      { recall: 1.0, precision: 0.15, baseline: 0.15 },
    ],
    calibrationCurve: [
      { meanPred: 0.05, observedFrac: 0.049, ideal: 0.05 },
      { meanPred: 0.13, observedFrac: 0.124, ideal: 0.13 },
      { meanPred: 0.24, observedFrac: 0.251, ideal: 0.24 },
      { meanPred: 0.36, observedFrac: 0.348, ideal: 0.36 },
      { meanPred: 0.49, observedFrac: 0.478, ideal: 0.49 },
    ],
    featureImportance: [
      { feature: 'Chest Pain / Symptoms', weightPct: 24.0 },
      { feature: 'Systolic BP', weightPct: 20.6 },
      { feature: 'ST Depression', weightPct: 18.2 },
      { feature: 'Age (yrs)', weightPct: 15.8 },
      { feature: 'Lipid Profile', weightPct: 12.1 },
      { feature: 'Smoking Status', weightPct: 9.3 },
    ],
    confusionLabels: ['No CAD', 'CAD >=50%'],
    confusionMatrixPct: [
      [80, 20],
      [28, 72],
    ],
  },
  {
    id: '1d-cnn',
    name: '1D CNN (xresnet1d101 Architecture)',
    shortName: '1D CNN',
    track: 'Track B — ECG Waveform',
    task: '12-Lead Multi-Label ECG Pathology Screening',
    version: 'v1.0-demo',
    maturityStatus: 'Demonstration',
    trainingStatus: 'Stage 2 Simulated Fixture (Stage 3 PyTorch Pipeline Planned)',
    evaluationStatus: 'Demonstration Values (Anchored to PTB-XL Literature Ref)',
    datasetAssociation: 'PTB-XL v1.0.3 (21,799 12-Lead ECGs)',
    splitProtocol: 'Patient-Disjoint strat_fold (1–8 Train, 9 Val, 10 Test)',
    architectureSummary: '1D Residual CNN over 12×5000 (500 Hz) traces with temperature-scaled multi-label logits.',
    provenanceNote: 'Published Strodthoff et al. PTB-XL reference macro-AUC is ~0.929; curves shown are Stage 2 demonstration fixtures.',
    metrics: {
      rocAuc: 0.929,
      prAuc: 0.846,
      precision: 0.81,
      recall: 0.85,
      specificity: 0.93,
      f1Score: 0.831,
      brierScore: 0.068,
      ece: 0.019,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.03, tpr: 0.58, chance: 0.03 },
      { fpr: 0.07, tpr: 0.77, chance: 0.07 },
      { fpr: 0.14, tpr: 0.88, chance: 0.14 },
      { fpr: 0.25, tpr: 0.94, chance: 0.25 },
      { fpr: 0.45, tpr: 0.98, chance: 0.45 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.2, precision: 0.95, baseline: 0.25 },
      { recall: 0.45, precision: 0.91, baseline: 0.25 },
      { recall: 0.68, precision: 0.87, baseline: 0.25 },
      { recall: 0.85, precision: 0.79, baseline: 0.25 },
      { recall: 0.94, precision: 0.64, baseline: 0.25 },
      { recall: 1.0, precision: 0.42, baseline: 0.25 },
    ],
    calibrationCurve: [
      { meanPred: 0.06, observedFrac: 0.054, ideal: 0.06 },
      { meanPred: 0.18, observedFrac: 0.172, ideal: 0.18 },
      { meanPred: 0.38, observedFrac: 0.395, ideal: 0.38 },
      { meanPred: 0.62, observedFrac: 0.608, ideal: 0.62 },
      { meanPred: 0.81, observedFrac: 0.824, ideal: 0.81 },
      { meanPred: 0.94, observedFrac: 0.936, ideal: 0.94 },
    ],
    featureImportance: [
      { feature: 'ST-Segment V2–V4', weightPct: 29.4 },
      { feature: 'Inferior Leads II/III/aVF', weightPct: 22.8 },
      { feature: 'QRS Width & Morphology', weightPct: 19.5 },
      { feature: 'T-Wave Inversion Band', weightPct: 16.4 },
      { feature: 'R-Peak / P-Wave Timing', weightPct: 11.9 },
    ],
    confusionLabels: ['NORM', 'MI', 'STTC', 'CD', 'HYP'],
    confusionMatrixPct: [
      [92, 2, 3, 2, 1],
      [4, 86, 6, 3, 1],
      [5, 7, 81, 4, 3],
      [3, 4, 3, 88, 2],
      [6, 3, 8, 4, 79],
    ],
  },
  {
    id: 'cnn-lstm',
    name: 'Hybrid CNN-LSTM Sequence Model',
    shortName: 'CNN-LSTM',
    track: 'Track B — ECG Waveform',
    task: 'Beat & Rhythm Arrhythmia Classification (AAMI EC57)',
    version: 'v0.8-planned',
    maturityStatus: 'Planned',
    trainingStatus: 'Planned (Stage 3 PyTorch Sequence Pipeline)',
    evaluationStatus: 'Planned Template (Demonstration Values Only)',
    datasetAssociation: 'MIT-BIH Arrhythmia (2-Channel Holter 360 Hz)',
    splitProtocol: 'de Chazal Inter-Patient DS1 / DS2 (22 vs 22 Subjects)',
    architectureSummary: '1D morphological convolutions feeding bidirectional LSTM layers over consecutive RR beats.',
    provenanceNote: 'Planned Stage 3 rhythm sequence model honoring strict de Chazal DS1/DS2 subject separation.',
    metrics: {
      rocAuc: 0.904,
      prAuc: 0.788,
      precision: 0.76,
      recall: 0.81,
      specificity: 0.91,
      f1Score: 0.784,
      brierScore: 0.079,
      ece: 0.025,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.04, tpr: 0.51, chance: 0.04 },
      { fpr: 0.09, tpr: 0.72, chance: 0.09 },
      { fpr: 0.18, tpr: 0.84, chance: 0.18 },
      { fpr: 0.31, tpr: 0.92, chance: 0.31 },
      { fpr: 0.52, tpr: 0.97, chance: 0.52 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.2, precision: 0.92, baseline: 0.2 },
      { recall: 0.45, precision: 0.86, baseline: 0.2 },
      { recall: 0.65, precision: 0.8, baseline: 0.2 },
      { recall: 0.81, precision: 0.72, baseline: 0.2 },
      { recall: 0.92, precision: 0.56, baseline: 0.2 },
      { recall: 1.0, precision: 0.35, baseline: 0.2 },
    ],
    calibrationCurve: [
      { meanPred: 0.08, observedFrac: 0.071, ideal: 0.08 },
      { meanPred: 0.22, observedFrac: 0.205, ideal: 0.22 },
      { meanPred: 0.45, observedFrac: 0.468, ideal: 0.45 },
      { meanPred: 0.7, observedFrac: 0.678, ideal: 0.7 },
      { meanPred: 0.88, observedFrac: 0.892, ideal: 0.88 },
    ],
    featureImportance: [
      { feature: 'Pre-RR / Post-RR Ratio', weightPct: 31.2 },
      { feature: 'QRS Width Variability', weightPct: 24.7 },
      { feature: 'Lead MLII Morphology', weightPct: 20.3 },
      { feature: 'P-Wave Absence Window', weightPct: 14.1 },
      { feature: 'Lead V1 Polarity', weightPct: 9.7 },
    ],
    confusionLabels: ['N', 'S', 'V', 'F', 'Q'],
    confusionMatrixPct: [
      [94, 3, 2, 1, 0],
      [9, 77, 8, 4, 2],
      [4, 6, 84, 5, 1],
      [11, 5, 9, 73, 2],
      [8, 6, 5, 3, 78],
    ],
  },
  {
    id: 'ecg-transformer',
    name: 'ECG Transformer (Patch Attention)',
    shortName: 'ECG Transformer',
    track: 'Track B — ECG Waveform',
    task: 'Long-Context Lead-Wise & Cross-Beat Attention',
    version: 'v0.5-planned',
    maturityStatus: 'Planned',
    trainingStatus: 'Planned (Stage 4 Architecture Research)',
    evaluationStatus: 'Planned Template (Demonstration Values Only)',
    datasetAssociation: 'PTB-XL 12-Lead / Multi-Lead Research Cohort',
    splitProtocol: 'Patient-Disjoint strat_fold (1–8 Train, 9 Val, 10 Test)',
    architectureSummary: '1D patch tokenization across 12 simultaneous leads with multi-head self-attention & attention rollouts.',
    provenanceNote: 'Planned transformer benchmark reserved after 1D CNN baselines are trained & calibrated.',
    metrics: {
      rocAuc: 0.918,
      prAuc: 0.824,
      precision: 0.79,
      recall: 0.83,
      specificity: 0.92,
      f1Score: 0.81,
      brierScore: 0.072,
      ece: 0.022,
    },
    rocCurve: [
      { fpr: 0, tpr: 0, chance: 0 },
      { fpr: 0.03, tpr: 0.55, chance: 0.03 },
      { fpr: 0.08, tpr: 0.74, chance: 0.08 },
      { fpr: 0.16, tpr: 0.86, chance: 0.16 },
      { fpr: 0.28, tpr: 0.93, chance: 0.28 },
      { fpr: 0.49, tpr: 0.98, chance: 0.49 },
      { fpr: 1, tpr: 1, chance: 1 },
    ],
    prCurve: [
      { recall: 0.2, precision: 0.94, baseline: 0.25 },
      { recall: 0.45, precision: 0.89, baseline: 0.25 },
      { recall: 0.68, precision: 0.84, baseline: 0.25 },
      { recall: 0.83, precision: 0.76, baseline: 0.25 },
      { recall: 0.93, precision: 0.6, baseline: 0.25 },
      { recall: 1.0, precision: 0.39, baseline: 0.25 },
    ],
    calibrationCurve: [
      { meanPred: 0.06, observedFrac: 0.052, ideal: 0.06 },
      { meanPred: 0.2, observedFrac: 0.191, ideal: 0.2 },
      { meanPred: 0.42, observedFrac: 0.434, ideal: 0.42 },
      { meanPred: 0.66, observedFrac: 0.642, ideal: 0.66 },
      { meanPred: 0.86, observedFrac: 0.871, ideal: 0.86 },
    ],
    featureImportance: [
      { feature: 'Precordial Self-Attn (V1–V4)', weightPct: 28.0 },
      { feature: 'Limb Lead Concordance', weightPct: 23.4 },
      { feature: 'Repolarization Patch Window', weightPct: 20.1 },
      { feature: 'QRS Complex Patch', weightPct: 16.5 },
      { feature: 'Global Beat Interval Context', weightPct: 12.0 },
    ],
    confusionLabels: ['NORM', 'MI', 'STTC', 'CD', 'HYP'],
    confusionMatrixPct: [
      [90, 3, 4, 2, 1],
      [5, 84, 7, 3, 1],
      [6, 7, 79, 5, 3],
      [4, 4, 4, 86, 2],
      [7, 3, 9, 5, 76],
    ],
  },
];

export const INITIAL_EXPERIMENTS: ExperimentRecord[] = [
  {
    id: 'exp-101',
    experimentName: 'exp_fhs_xgb_isotonic_cv5',
    modelName: 'XGBoost Tabular Risk',
    dataset: 'Framingham Teaching CSV',
    parameters: 'max_depth=4, lr=0.04, n_estimators=220, calibration=isotonic, 5-fold subject-disjoint CV',
    rocAuc: 0.842,
    prAuc: 0.468,
    f1Score: 0.624,
    brierScore: 0.104,
    status: 'Demonstration',
    recordedDate: '2026-11-24',
    notes: 'Stage 2 demonstration record reflecting calibrated TreeSHAP reference profile; awaits Stage 3 training run.',
  },
  {
    id: 'exp-102',
    experimentName: 'exp_ptbxl_xresnet1d101_fold10',
    modelName: '1D CNN (xresnet1d101 Architecture)',
    dataset: 'PTB-XL v1.0.3 (500 Hz)',
    parameters: 'window=10s, diag_band=0.05-150Hz, notch=50Hz, loss=BCEWithLogits, strat_fold=1-8/9/10',
    rocAuc: 0.929,
    prAuc: 0.846,
    f1Score: 0.831,
    brierScore: 0.068,
    status: 'Demonstration',
    recordedDate: '2026-11-23',
    notes: 'Demonstration profile anchored to Strodthoff et al. (2021) macro-AUC benchmark structure (~0.929).',
  },
  {
    id: 'exp-103',
    experimentName: 'exp_fhs_logreg_baseline',
    modelName: 'Logistic Regression (L2 Calibrated)',
    dataset: 'Framingham Teaching CSV',
    parameters: 'penalty=l2, C=0.5, standard_scaler=true, imputation=MICE_train_only',
    rocAuc: 0.785,
    prAuc: 0.392,
    f1Score: 0.534,
    brierScore: 0.121,
    status: 'Baseline Draft',
    recordedDate: '2026-11-20',
    notes: 'Linear benchmark reference for verifying non-linear calibration lift before deployment.',
  },
  {
    id: 'exp-104',
    experimentName: 'exp_mitbih_cnnlstm_ds1_ds2',
    modelName: 'Hybrid CNN-LSTM Sequence Model',
    dataset: 'MIT-BIH Arrhythmia (360 Hz)',
    parameters: 'ds1=22_train, ds2=22_test, paced_excluded=102,104,107,217, classes=N,S,V,F,Q',
    rocAuc: 0.904,
    prAuc: 0.788,
    f1Score: 0.784,
    brierScore: 0.079,
    status: 'Planned',
    recordedDate: '2026-11-26',
    notes: 'Planned Stage 3 experiment specification enforcing inter-patient DS1/DS2 separation (zero beat leakage).',
  },
  {
    id: 'exp-105',
    experimentName: 'exp_cvd70k_lgbm_sanitized',
    modelName: 'LightGBM Gradient Booster',
    dataset: 'Cardiovascular Disease (70k)',
    parameters: 'num_leaves=31, min_child_samples=40, bp_sanity_filter=ap_hi>ap_lo, dedup=true',
    rocAuc: 0.836,
    prAuc: 0.459,
    f1Score: 0.607,
    brierScore: 0.107,
    status: 'Demonstration',
    recordedDate: '2026-11-21',
    notes: 'Demonstration record highlighting outlier filtering (`ap_hi > ap_lo`) prior to stratified splitting.',
  },
];

export const VERIFIED_DATASETS: VerifiedDatasetSpec[] = [
  {
    id: 'ds-uci',
    name: 'UCI Heart Disease Dataset',
    shortName: 'UCI Heart Disease',
    source: 'UCI Machine Learning Repository (DOI: 10.24432/C52P4X; Jánosi, Steinbrunn, Pfisterer & Detrano, 1988)',
    verifiedSampleCount: '920 total across 4 clinical sites (303 Cleveland; 297 complete without missing ca/thal; 294 Hungarian; 123 Switzerland; 200 VA Long Beach)',
    dataType: 'Tabular Clinical + Exercise Stress Test Attributes',
    availableFeatures: [
      'age (yrs)',
      'sex',
      'cp (chest pain type)',
      'trestbps (resting BP)',
      'chol (serum chol)',
      'fbs (>120 mg/dL)',
      'restecg',
      'thalach (max HR)',
      'exang (exercise angina)',
      'oldpeak (ST depression)',
      'slope',
      'ca (0–3 vessels)',
      'thal',
    ],
    predictionTarget: 'Angiographic CAD diameter narrowing: `num` 0 (<50%) vs 1–4 (>=50%)',
    licensing: 'CC BY 4.0 (UCI ML Repository)',
    splitProtocol: 'Deduplicated site-stratified CV / cross-site external holdout (Cleveland -> external sites)',
    limitations: [
      'Small Cleveland sample (303 rows; 297 complete) limits high-capacity deep models.',
      'Heavy missingness in `ca`, `thal`, and `slope` outside Cleveland.',
      '1980s tertiary angiography referral bias — NOT representative of asymptomatic primary prevention.',
      'Post-referral invasive variables (`ca` fluoroscopy, `thal`) leak diagnostic workup status.',
    ],
    intendedUse: 'Track A benchmark for referred diagnostic CAD classification and cross-site generalization experiments — never primary prevention.',
  },
  {
    id: 'ds-cvd70k',
    name: 'Cardiovascular Disease Dataset (Kaggle sulianova)',
    shortName: 'CVD 70k Dataset',
    source: 'Kaggle Public Mirror (`sulianova/cardiovascular-disease-dataset`); upstream institutional provenance unpublished',
    verifiedSampleCount: '70,000 exam records × 12 columns (11 predictors + binary target; ~50/50 balanced)',
    dataType: 'Cross-Sectional Clinical Examination Tabular Data',
    availableFeatures: [
      'age (in days)',
      'height (cm)',
      'weight (kg)',
      'gender (code 1/2)',
      'ap_hi (systolic BP)',
      'ap_lo (diastolic BP)',
      'cholesterol (ordinal 1/2/3)',
      'gluc (ordinal 1/2/3)',
      'smoke (0/1)',
      'alco (0/1)',
      'active (0/1)',
    ],
    predictionTarget: 'Binary cross-sectional cardiovascular condition flag (`cardio`: 0 vs 1)',
    licensing: 'Unknown / Unspecified Upstream License (Academic prototyping & stress testing only)',
    splitProtocol: 'Exact row deduplication + physiological outlier filtering prior to stratified CV',
    limitations: [
      'Contains severe entry errors (negative BP, BP > 1,000 mmHg, DBP > SBP) requiring strict sanitization.',
      'Contains exact duplicates that inflate test metrics unless deduplicated before splitting.',
      'Coarse 3-level ordinal cholesterol/glucose prevents continuous Framingham/PREVENT formula scoring.',
      'Cross-sectional label measures status at exam, NOT future incident risk horizon.',
    ],
    intendedUse: 'High-volume Track A tabular engineering, calibration stress-testing, and cross-sectional screening prototypes.',
  },
  {
    id: 'ds-framingham',
    name: 'Framingham Heart Study (FHS)',
    shortName: 'Framingham Data',
    source: 'NHLBI / Boston University BioLINCC (Full Controlled Cohorts & Teaching Subset) + public Kaggle baseline extract',
    verifiedSampleCount: 'BioLINCC Teaching: 4,434 participants / 11,627 person-exams; Public CSV extract: 4,240 rows × 16 columns (~15.2% positive TenYearCHD); Full Cohorts: Controlled BioLINCC',
    dataType: 'Prospective Longitudinal Clinical Cohort & Baseline Tabular Extract',
    availableFeatures: [
      'male',
      'age (yrs)',
      'education (1–4)',
      'currentSmoker',
      'cigsPerDay',
      'BPMeds',
      'prevalentStroke',
      'prevalentHyp',
      'diabetes',
      'totChol (mg/dL)',
      'sysBP',
      'diaBP',
      'BMI',
      'heartRate',
      'glucose',
    ],
    predictionTarget: '10-year incident Coronary Heart Disease (`TenYearCHD`) / adjudicated longitudinal CVD events',
    licensing: 'Full BioLINCC: IRB + RMDA/DUA required; BioLINCC Teaching: Educational use only, non-publication; Public CSV: Open course mirrors',
    splitProtocol: 'Strict subject-level longitudinal split (no participant exam leakage across train/test)',
    limitations: [
      'BioLINCC Teaching extract is anonymized via perturbation and explicitly prohibits formal research publication.',
      'Mid-20th century non-Hispanic white ancestry in pre-statin era overestimates baseline risk in diverse modern populations.',
      'Public 4,240-row CSV omits HDL-C and LDL-C, limiting full modern PCE/PREVENT/SCORE2 calculation without cohort upgrade.',
      'Missing values across `education`, `cigsPerDay`, `BPMeds`, `totChol`, `BMI`, `heartRate`, and `glucose`.',
    ],
    intendedUse: 'Track A 10-year prospective CHD prototyping (public CSV / teaching) or formal publishable epidemiology (only under IRB + DUA full BioLINCC access).',
  },
  {
    id: 'ds-mitbih',
    name: 'MIT-BIH Arrhythmia Database',
    shortName: 'MIT-BIH Arrhythmia',
    source: 'PhysioNet (Moody & Mark, 2001; Beth Israel Hospital Arrhythmia Laboratory, 1975–1979)',
    verifiedSampleCount: '48 half-hour 2-channel Holter excerpts from 47 subjects (~110,000 cardiologist-annotated beats; 44 non-paced records in standard EC57 benchmark)',
    dataType: '2-Channel Ambulatory Holter ECG Time-Series (360 Hz, 11-bit WFDB)',
    availableFeatures: [
      'Channel 1 (typically MLII)',
      'Channel 2 (V1 / V2 / V4 / V5)',
      '360 Hz continuous voltage waveform',
      'Beat R-peak timestamps',
      'Pre-RR / Post-RR intervals',
      'Cardiologist rhythm annotations',
    ],
    predictionTarget: 'Beat-level ANSI/AAMI EC57 5-class arrhythmia taxonomy (`N`, `S`, `V`, `F`, `Q`)',
    licensing: 'Open Data Commons Attribution License v1.0 (ODbL v1.0) via PhysioNet',
    splitProtocol: 'de Chazal et al. (2004) DS1 (22 subjects train) vs DS2 (22 subjects test), excluding paced records 102, 104, 107, 217',
    limitations: [
      'Only 47 unique subjects: random beat-level splits cause severe patient leakage ("intra-patient fallacy").',
      'Extreme class imbalance (`N` ~89%, `S` ~2.5%, `F` <1%).',
      'Two Holter leads cannot map full 12-lead spatial STEMI territories.',
    ],
    intendedUse: 'Track B beat-level arrhythmia detection, Pan-Tompkins / NeuroKit2 QRS delineation, and inter-patient generalization.',
  },
  {
    id: 'ds-ptbxl',
    name: 'PTB-XL Electrocardiography Dataset (v1.0.3)',
    shortName: 'PTB-XL v1.0.3',
    source: 'PhysioNet / Physikalisch-Technische Bundesanstalt, Berlin (Wagner et al., Scientific Data, 2020)',
    verifiedSampleCount: '21,799 10-second 12-lead ECG recordings from 18,869 patients (52% male / 48% female; age 0–95)',
    dataType: '12-Lead Simultaneous Clinical Resting ECG Waveforms (500 Hz & 100 Hz) + 28-column Metadata',
    availableFeatures: [
      'Limb leads (I, II, III, aVR, aVL, aVF)',
      'Precordial leads (V1–V6)',
      '500 Hz & 100 Hz dual-rate arrays',
      'age, sex, height, weight',
      'scp_codes confidence likelihoods',
      'heart_axis & infarction_stadium',
      'Quality flags (static_noise, burst_noise, baseline_drift)',
      'strat_fold (1–10)',
    ],
    predictionTarget: 'Multi-label 71 SCP-ECG statements & 5 diagnostic superclasses (`NORM`, `MI`, `STTC`, `CD`, `HYP`)',
    licensing: 'CC BY 4.0 (PhysioNet)',
    splitProtocol: 'Patient-disjoint `strat_fold` (Folds 1–8 Train, Fold 9 Val, Fold 10 cardiologist-verified Test)',
    limitations: [
      '10-second resting window misses intermittent/paroxysmal arrhythmias outside capture.',
      'Acquired exclusively on Schiller AG devices in one German hospital network (single-vendor bias).',
      'No multi-year prospective post-ECG clinical survival follow-up outcomes.',
      'Overlapping multi-label confidence scores require explicit inclusion thresholds.',
    ],
    intendedUse: 'Flagship Track B 12-lead myocardial infarction, ST/T change, conduction disturbance & hypertrophy deep learning + Grad-CAM saliency.',
  },
];

export const RESEARCH_DOCUMENTATION_SECTIONS = [
  {
    id: 'methodology',
    title: 'Research Methodology',
    summary: 'Strict separation between Track A epidemiological risk and Track B ECG time-series modeling.',
    details: [
      'Public datasets do not link 10-year prospective clinical endpoints with raw 12-lead ECG waveforms for the same subjects; synthetic cross-dataset merging introduces target leakage.',
      'Track A distinguishes 10-year prospective CHD/CVD incidence (Framingham / PREVENT), cross-sectional screening (CVD 70k), and referred angiographic CAD likelihood (UCI) as separate endpoints.',
      'Track A and Track B converge strictly at the Patient Dossier UI layer—never inside a shared feature training vector.',
    ],
  },
  {
    id: 'architectures',
    title: 'Model Architectures',
    summary: 'Interpretable tabular baselines, calibrated GBDTs, and 1D deep waveform encoders.',
    details: [
      'Track A progresses from L2-regularized Logistic Regression baselines through Random Forest, XGBoost, LightGBM, and CatBoost paired with monotonic physiological priors.',
      'Track B utilizes 1D Residual CNNs (`xresnet1d101`) for multi-label 12-lead spatial-temporal pathology detection, hybrid CNN-LSTM models for consecutive beat rhythms (MIT-BIH), and planned Patch-Attention ECG Transformers.',
    ],
  },
  {
    id: 'preprocessing',
    title: 'Data Preprocessing',
    summary: 'Physiological sanitization, duplicate removal, and AHA-compliant ECG filtering.',
    details: [
      'Tabular preprocessing removes exact duplicates, enforces physiological bounds (`Systolic BP > Diastolic BP`, non-negative labs), and fits imputers/scalers strictly inside training folds.',
      'ECG DSP offers AHA Diagnostic Bandwidth (0.05–150 Hz) to preserve ST-segment elevation/depression, Monitoring Bandwidth (0.5–40 Hz) to suppress motion drift, and narrow 50/60 Hz AC notch filters.',
    ],
  },
  {
    id: 'features',
    title: 'Feature Engineering',
    summary: 'Derived hemodynamic indices and ECG fiducial interval extraction.',
    details: [
      'Track A engineered features include WHO-standard BMI (kg/m²), Pulse Pressure (`SBP - DBP`), Mean Arterial Pressure (`DBP + PP/3`), and Total/HDL cholesterol ratio.',
      'Track B extracts Pan-Tompkins / DWT R-peaks, PR/QRS durations, Bazett and Fridericia QTc intervals, and time-domain HRV descriptors (`SDNN`, `RMSSD`).',
    ],
  },
  {
    id: 'validation',
    title: 'Validation Strategy',
    summary: 'Patient-disjoint splits paired with discrimination, calibration, and Decision Curve Analysis.',
    details: [
      'Zero beat-level or repeat-visit leakage: MIT-BIH enforces de Chazal DS1/DS2 subject splits (excluding 4 paced records); PTB-XL enforces `strat_fold` 1–8 train, 9 val, 10 test.',
      'Models are evaluated on ROC-AUC, PR-AUC (AUPRC for imbalanced outcomes), Sensitivity, Specificity, Macro-F1, Brier Score, Expected Calibration Error (ECE), and clinical Net Benefit curves.',
    ],
  },
  {
    id: 'explainability',
    title: 'Explainability (XAI)',
    summary: 'TreeSHAP local/global attributions and 1D Grad-CAM / Integrated Gradients.',
    details: [
      'Track A computes exact TreeSHAP additive contributions and counterfactual sensitivity shifts while flagging explicitly that statistical feature attributions are associations rather than proof of causality.',
      'Track B pairs 1D Grad-CAM temporal overlays with lead-wise Integrated Gradients and plans quantitative deletion/insertion perturbation audits to detect spurious artifact focus.',
    ],
  },
  {
    id: 'limitations',
    title: 'Limitations & Governance',
    summary: 'Cohort bias, hardware shift, licensing guardrails, and non-SaMD boundary.',
    details: [
      'Historical cohorts (Framingham 1950s–70s; UCI Cleveland 1980s) suffer from ethnic homogeneity, pre-statin treatment eras, and referral spectrum bias.',
      'PTB-XL uses single-vendor Schiller AG devices and 10-second windows that miss paroxysmal arrhythmias. BioLINCC Teaching datasets explicitly prohibit formal research publication.',
      'CardioSentinel AI is an academic research prototype—not FDA/MDR cleared—and does not emit clinical diagnoses or medication prescriptions.',
    ],
  },
  {
    id: 'references',
    title: 'Scientific References',
    summary: 'Primary literature and published clinical guideline anchors.',
    details: [
      'Wagner, P. et al. (2020). PTB-XL, a large publicly available electrocardiography dataset. Scientific Data, 7, 154.',
      'Strodthoff, N. et al. (2021). Deep Learning for ECG Analysis: Benchmarks and Insights from PTB-XL. IEEE JBHI, 25(5), 1519–1528.',
      'Moody, G. B., & Mark, R. G. (2001). The impact of the MIT-BIH Arrhythmia Database. IEEE Eng. Med. Biol., 20(3), 45–50.',
      'de Chazal, P. et al. (2004). Automatic classification of heartbeats using ECG morphology and heartbeat interval features (DS1/DS2). IEEE TBME.',
      'ACC/AHA Blood Pressure & Prevention Guidelines; NCEP ATP III Cholesterol Panel Report; ADA Standards of Care in Diabetes; Collins et al. (2024) TRIPOD+AI Statement (BMJ).',
    ],
  },
] as const;
