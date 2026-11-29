export type RiskTier = 'low' | 'borderline' | 'intermediate' | 'high';
export type EcgSuperclass = 'NORM' | 'MI' | 'STTC' | 'CD' | 'HYP';
export type AamiBeatClass = 'N' | 'S' | 'V' | 'F' | 'Q';
export type BiologicalSex = 'male' | 'female';
export type TargetEndpoint = '10yr_chd' | '10yr_ascvd' | 'cross_sectional_cvd' | 'angiographic_cad';
export type SmokingHistoryStatus = 'never' | 'former' | 'current';
export type PriorCvdHistoryType = 'none' | 'angina_cad' | 'prior_mi' | 'prior_stroke_tia';
export type PhysicalActivityLevel = 'sedentary' | 'insufficient' | 'active_aha_goal' | 'high_endurance';
export type DietaryPatternType = 'balanced_mediterranean' | 'standard_mixed' | 'high_sodium_processed';
export type PatientAssessmentStatus =
  | 'Completed'
  | 'Flagged Review'
  | 'Needs Follow-Up'
  | 'Baseline Only';

export interface ClinicalAssessmentEntry {
  id: string;
  recordedAtIso: string;
  assessmentKind: 'Initial Baseline' | '5-Section Cardiovascular Intake' | 'Quick Risk Screening';
  status: 'Completed' | 'Flagged Review';
  // Vitals
  systolicBp: number;
  diastolicBp: number;
  restingHeartRateBpm: number;
  heightCm: number;
  weightKg: number;
  bmi: number;
  // Biomarkers
  totalCholMgDl: number;
  ldlCholMgDl: number;
  hdlCholMgDl: number;
  triglyceridesMgDl: number;
  fastingGlucoseMgDl: number;
  hba1cPct: number;
  // History & Lifestyle snapshot
  hasDiabetes: boolean;
  hasHypertension: boolean;
  onBpMeds: boolean;
  onStatin: boolean;
  smokingHistory: SmokingHistoryStatus;
  cigarettesPerDay?: number;
  familyHistoryPrematureChd: boolean;
  priorCardiovascularHistory: PriorCvdHistoryType;
  physicalActivityLevel: PhysicalActivityLevel;
  weeklyActiveMinutes: number;
  dietaryPattern: DietaryPatternType;
  sleepHoursPerNight: number;
  stressLevel: 'low' | 'moderate' | 'high';
  lifestyleNotes?: string;
  // Computed scores (prototype)
  riskProbability: number;
  riskTier: RiskTier;
  referenceFraminghamPct: number;
  referencePreventPct: number;
  summaryNotes?: string;
}

export interface PatientSummary {
  id: string;
  subjectCode: string;
  displayLabel: string;
  isSyntheticDemo?: boolean;
  sourceCohort: 'Framingham-Sim' | 'PTBXL-Sim' | 'UCI-Sim' | 'CVD70k-Sim' | 'Local-Demo-Intake';
  ageYears: number;
  biologicalSex: BiologicalSex;
  heightCm?: number;
  weightKg?: number;
  bmi: number;
  systolicBp: number;
  diastolicBp: number;
  restingHeartRateBpm?: number;
  totalCholMgDl: number;
  ldlCholMgDl?: number;
  hdlCholMgDl: number;
  triglyceridesMgDl?: number;
  fastingGlucoseMgDl: number;
  hba1cPct?: number;
  isSmoker: boolean;
  smokingHistory?: SmokingHistoryStatus;
  onBpMeds: boolean;
  onStatin?: boolean;
  hasHypertension?: boolean;
  hasDiabetes: boolean;
  familyHistoryPrematureChd?: boolean;
  priorCardiovascularHistory?: PriorCvdHistoryType;
  physicallyActive: boolean;
  physicalActivityLevel?: PhysicalActivityLevel;
  weeklyActiveMinutes?: number;
  dietaryPattern?: DietaryPatternType;
  sleepHoursPerNight?: number;
  stressLevel?: 'low' | 'moderate' | 'high';
  medicalHistorySummary?: string[];
  assessmentStatus?: PatientAssessmentStatus;
  riskProbability: number;
  riskTier: RiskTier;
  referenceFraminghamPct: number;
  referencePreventPct: number;
  latestEcgId?: string;
  latestEcgStatus: 'Normal Sinus' | 'MI Suspected' | 'Conduction Defect' | 'PVC Burden' | 'Pending';
  lastAssessedAt: string;
  riskHistory: Array<{
    visitDate: string;
    riskPct: number;
    systolicBp: number;
    totalChol: number;
  }>;
  shapDrivers: ShapContribution[];
  assessments?: ClinicalAssessmentEntry[];
}

export interface ShapContribution {
  feature: string;
  displayLabel: string;
  valueLabel: string;
  shapDelta: number;
}

export interface EcgLeadSeries {
  leadName: string;
  samplesMv: number[];
}

export interface EcgPresetFixture {
  id: string;
  title: string;
  subtitle: string;
  datasetOrigin: 'PTB-XL Style (12-Lead)' | 'MIT-BIH Style (2-Lead Holter)';
  samplingRateHz: number;
  durationSec: number;
  leadNames: string[];
  primaryFlags: EcgSuperclass[];
  suggestedTerritory: string;
  signalQuality: 'Good' | 'Baseline Drift' | 'Burst Noise';
  intervals: {
    heartRateBpm: number;
    prMs: number | null;
    qrsMs: number;
    qtMs: number;
    qtcBazettMs: number;
    qtcFridericiaMs: number;
    sdnnMs: number;
    rmssdMs: number;
  };
  superclassProbs: Record<EcgSuperclass, number>;
  aamiBeatCounts?: Record<AamiBeatClass, number>;
  rPeakIndices: number[];
  pattern: 'normal' | 'anterior_stemi' | 'inferior_mi' | 'lbbb' | 'pvc_holter';
}

export interface ModelBenchmark {
  id: string;
  name: string;
  track: 'Track A: Risk' | 'Track B: ECG';
  architecture: string;
  dataset: string;
  splitProtocol: string;
  auroc: number;
  auprc: number;
  brierScore: number;
  ece: number;
  macroF1: number;
  provenanceNote: string;
  rocCurve: Array<{ fpr: number; tpr: number; baseline: number }>;
  calibrationBins: Array<{ meanPred: number; observedFrac: number }>;
  dcaCurve: Array<{ threshold: number; modelNetBenefit: number; treatAll: number; treatNone: number }>;
}

export interface DatasetAuditRecord {
  id: string;
  name: string;
  modality: string;
  scale: string;
  target: string;
  license: string;
  splitRule: string;
  primaryRole: string;
  keyLimitation: string;
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  timestamp: string;
  read: boolean;
  route?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'default' | 'success' | 'warning' | 'destructive';
}

export type DashboardDateRange = '7d' | '30d' | '90d' | '12m';
export type ActivityModality = 'risk' | 'ecg';
export type ActivityStatus = 'Completed' | 'Flagged Review' | 'Drift Warning';

export interface AssessmentActivityRecord {
  id: string;
  patientId: string;
  subjectCode: string;
  sourceCohort: PatientSummary['sourceCohort'];
  modality: ActivityModality;
  assessmentType:
    | '10-Yr CHD Risk'
    | '12-Lead ECG Screen'
    | 'Holter Arrhythmia'
    | 'Cross-Sectional CVD'
    | 'Angiographic CAD';
  dateIso: string;
  status: ActivityStatus;
  riskTier?: RiskTier;
  riskProbability?: number;
  ecgFinding?: PatientSummary['latestEcgStatus'];
  ecgPresetId?: string;
  notes: string;
}

export interface ActivityTimeBucket {
  label: string;
  rangeKey: DashboardDateRange;
  riskAssessments: number;
  ecgAnalyses: number;
  elevatedFlagged: number;
  normCount: number;
  miCount: number;
  sttcCount: number;
  cdCount: number;
  hypCount: number;
}

export interface ResearchUpdateItem {
  id: string;
  title: string;
  category: 'Clinical Scores' | 'ECG Deep Learning' | 'Dataset Governance';
  dateLabel: string;
  summary: string;
}

