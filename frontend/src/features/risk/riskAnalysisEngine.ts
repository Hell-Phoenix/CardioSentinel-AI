import { MODEL_BENCHMARKS } from '@/data/mockData';
import { classifyRiskTier, computeFraminghamLikeRisk } from '@/lib/utils';
import type {
  PatientSummary,
  RiskTier,
  ShapContribution,
  TargetEndpoint,
} from '@/types/clinical';

export interface PredictionTaskProfile {
  id: TargetEndpoint;
  shortTitle: string;
  title: string;
  endpointLabel: string;
  horizonLabel: string;
  modelId: string;
  modelFamily: string;
  intendedPopulation: string;
  supportsTenYearRiskCategory: boolean;
  nonApplicableCategoryReason?: string;
  calibrationMetrics: {
    auroc: number;
    auprc: number;
    brier: number;
    ece: number;
    slope: number;
    splitProtocol: string;
  };
  cohortBaseRatePct: number;
  limitationNotes: string[];
}

export const PREDICTION_TASK_PROFILES: Record<TargetEndpoint, PredictionTaskProfile> = {
  '10yr_chd': {
    id: '10yr_chd',
    shortTitle: '10-Yr Incident CHD',
    title: '10-Year Incident Coronary Heart Disease (Framingham-Aligned Sim)',
    endpointLabel: 'Hard CHD (Nonfatal MI or Coronary Heart Disease Death)',
    horizonLabel: '10-Year Prospective Window',
    modelId: 'cs-xgb-fhs-sim-v1.2 (Demo)',
    modelFamily: 'Isotonic-Calibrated GBDT Benchmark Simulation',
    intendedPopulation: 'Primary-prevention adults aged 30–79 without known ASCVD',
    supportsTenYearRiskCategory: true,
    calibrationMetrics: {
      auroc: 0.842,
      auprc: 0.468,
      brier: 0.104,
      ece: 0.024,
      slope: 0.96,
      splitProtocol: 'Subject-Disjoint 5-Fold CV (Simulated)',
    },
    cohortBaseRatePct: 9.8,
    limitationNotes: [
      'Demonstrates Framingham-style risk associations historically assembled in mid-20th century non-Hispanic white cohorts; absolute rates may overestimate modern statin-era incidence.',
      'Does not incorporate imaging calcium scores (CAC), lipoprotein(a), or longitudinal medication adherence.',
    ],
  },
  '10yr_ascvd': {
    id: '10yr_ascvd',
    shortTitle: '10-Yr Composite CVD',
    title: '10-Year Composite CVD / ASCVD (PREVENT-Aligned Sim)',
    endpointLabel: 'Composite CVD (CHD, Stroke/TIA, Heart Failure)',
    horizonLabel: '10-Year Prospective Window',
    modelId: 'cs-lgbm-prevent-sim-v2.0 (Demo)',
    modelFamily: 'Race-Free Cardio-Kidney-Metabolic Simulation',
    intendedPopulation: 'Multi-ethnic primary-prevention adults aged 30–79 without prior CVD',
    supportsTenYearRiskCategory: true,
    calibrationMetrics: {
      auroc: 0.858,
      auprc: 0.492,
      brier: 0.097,
      ece: 0.021,
      slope: 0.98,
      splitProtocol: 'Multi-Site Holdout Reference (Simulated)',
    },
    cohortBaseRatePct: 11.4,
    limitationNotes: [
      'True AHA PREVENT equations incorporate kidney function (eGFR) and optional UACR/HbA1c; this Stage 2 frontend prototype simulates glycemic & BMI shifts without eGFR lab values.',
    ],
  },
  cross_sectional_cvd: {
    id: 'cross_sectional_cvd',
    shortTitle: 'Cross-Sectional Screen',
    title: 'Cross-Sectional CVD Exam Screen (CVD 70k-Aligned Sim)',
    endpointLabel: 'Point-in-Time Cardiovascular Condition Presence Flag',
    horizonLabel: 'Exam Snapshot (No Future Time Horizon)',
    modelId: 'cs-rf-cvd70k-sim-v1.0 (Demo)',
    modelFamily: 'Cross-Sectional Tabular Classifier Simulation',
    intendedPopulation: 'General exam screening snapshot (not a longitudinal cohort)',
    supportsTenYearRiskCategory: false,
    nonApplicableCategoryReason:
      'ACC/AHA 10-year prevention risk tiers (<5%, 5–7.4%, 7.5–19.9%, ≥20%) are NOT defined for cross-sectional screening models with zero prospective follow-up.',
    calibrationMetrics: {
      auroc: 0.794,
      auprc: 0.768,
      brier: 0.178,
      ece: 0.033,
      slope: 0.91,
      splitProtocol: 'Deduplicated Stratified CV (Simulated)',
    },
    cohortBaseRatePct: 50.0,
    limitationNotes: [
      'Cross-sectional training datasets cannot distinguish pre-existing disease etiology from future incident risk.',
      'Upstream ordinal cholesterol/glucose features limit fine titration sensitivity.',
    ],
  },
  angiographic_cad: {
    id: 'angiographic_cad',
    shortTitle: 'Angiographic CAD',
    title: 'Referred Angiographic CAD Likelihood (UCI Cleveland-Aligned Sim)',
    endpointLabel: 'Diagnostic ≥50% Epicardial Coronary Narrowing Likelihood',
    horizonLabel: 'Diagnostic Workup Snapshot (Referred Cohort)',
    modelId: 'cs-logreg-uci-sim-v1.0 (Demo)',
    modelFamily: 'Regularized Diagnostic Score Simulation',
    intendedPopulation: 'Symptomatic patients referred for cardiac catheterization / exercise testing',
    supportsTenYearRiskCategory: false,
    nonApplicableCategoryReason:
      'Referred diagnostic CAD likelihood reflects pre-test prevalence in symptomatic cardiology clinics and cannot be equated with primary-care 10-year risk tiers.',
    calibrationMetrics: {
      auroc: 0.871,
      auprc: 0.854,
      brier: 0.139,
      ece: 0.038,
      slope: 0.89,
      splitProtocol: 'Cross-Site External Holdout (Simulated)',
    },
    cohortBaseRatePct: 45.8,
    limitationNotes: [
      'Strongly influenced by referral spectrum bias; requires exercise ECG stress markers (`oldpeak`, ST slope) for full UCI fidelity.',
    ],
  },
};

export interface DataCompletenessReport {
  completenessPct: number;
  verifiedCount: number;
  totalFields: number;
  presentFields: string[];
  missingOrEstimatedFields: string[];
  qualityWarnings: string[];
}

export function evaluateDataCompleteness(patient: PatientSummary): DataCompletenessReport {
  const checks: Array<{ label: string; present: boolean; estimated?: boolean }> = [
    { label: 'Age & Biological Sex', present: Boolean(patient.ageYears && patient.biologicalSex) },
    { label: 'Systolic & Diastolic BP', present: Boolean(patient.systolicBp && patient.diastolicBp) },
    { label: 'Resting Heart Rate', present: typeof patient.restingHeartRateBpm === 'number' },
    {
      label: 'Height & Weight (BMI)',
      present: typeof patient.heightCm === 'number' && typeof patient.weightKg === 'number',
      estimated: patient.heightCm === undefined,
    },
    { label: 'Total Cholesterol & HDL-C', present: Boolean(patient.totalCholMgDl && patient.hdlCholMgDl) },
    { label: 'LDL Cholesterol', present: typeof patient.ldlCholMgDl === 'number' },
    { label: 'Fasting Triglycerides', present: typeof patient.triglyceridesMgDl === 'number' },
    { label: 'Fasting Glucose', present: Boolean(patient.fastingGlucoseMgDl) },
    { label: 'HbA1c %', present: typeof patient.hba1cPct === 'number' },
    { label: 'Smoking & Diabetes History', present: true },
    {
      label: 'Lifestyle / Physical Activity',
      present: typeof patient.weeklyActiveMinutes === 'number',
    },
  ];

  const isBaselineOnly = patient.assessmentStatus === 'Baseline Only';
  const presentFields: string[] = [];
  const missingOrEstimatedFields: string[] = [];

  for (const item of checks) {
    if (
      item.present &&
      !(
        isBaselineOnly &&
        (item.label.includes('Cholesterol') ||
          item.label.includes('Triglycerides') ||
          item.label.includes('HbA1c') ||
          item.label.includes('Glucose') ||
          item.label.includes('Activity'))
      )
    ) {
      presentFields.push(item.label);
    } else {
      missingOrEstimatedFields.push(
        isBaselineOnly ? `${item.label} (defaulted at registration; awaits Step 2/3 intake)` : item.label,
      );
    }
  }

  const completenessPct = Math.round((presentFields.length / checks.length) * 100);
  const qualityWarnings: string[] = [];

  if (isBaselineOnly) {
    qualityWarnings.push(
      'Subject is marked "Baseline Only": lab biomarkers and measured BP have not yet been submitted via the 5-section assessment intake.',
    );
  }
  if (patient.systolicBp >= 180 || patient.diastolicBp >= 120) {
    qualityWarnings.push(
      'Blood pressure exceeds 180/120 mmHg range; confirm reading calibration before interpreting model scores.',
    );
  }
  if (patient.systolicBp - patient.diastolicBp >= 65) {
    qualityWarnings.push(
      `Widened pulse pressure (${patient.systolicBp - patient.diastolicBp} mmHg) detected; arterial stiffness contributes uncertainty in regression baselines.`,
    );
  }
  if (patient.latestEcgStatus === 'MI Suspected') {
    qualityWarnings.push(
      'Patient has a flagged Track B ECG ("MI Suspected"). Acute ischemic waveforms require dedicated ECG/clinical workup outside Track A tabular risk estimators.',
    );
  }

  return {
    completenessPct,
    verifiedCount: presentFields.length,
    totalFields: checks.length,
    presentFields,
    missingOrEstimatedFields,
    qualityWarnings,
  };
}

export interface RiskSimulationResult {
  task: PredictionTaskProfile;
  scoreProbability: number;
  uncertaintyHalfWidth: number;
  tier: RiskTier;
  tierJustified: boolean;
  tierJustificationReason: string;
  baselineProbability: number;
  shapContributions: ShapContribution[];
  globalImportance: Array<{ feature: string; importancePct: number }>;
  beeswarmSummary: Array<{
    feature: string;
    featureIndex: number;
    shapPct: number;
    valueBand: 'High Risk Feature Value' | 'Protective / Low Value';
  }>;
  featureComparison: Array<{
    metric: string;
    patientNormalized: number;
    cohortMeanNormalized: number;
    patientDisplay: string;
    cohortDisplay: string;
  }>;
  calibrationBins: Array<{ meanPred: number; observedFrac: number; ideal: number }>;
  interpretation: {
    contributingFactors: string[];
    missingInformation: string[];
    dataQualityWarnings: string[];
    suggestedClinicalReview: string[];
    modelLimitations: string[];
  };
}

export function runDemonstrationRiskAnalysis(params: {
  patient: PatientSummary;
  taskId: TargetEndpoint;
  ageYears: number;
  biologicalSex: 'male' | 'female';
  systolicBp: number;
  totalCholMgDl: number;
  hdlCholMgDl: number;
  isSmoker: boolean;
  hasDiabetes: boolean;
  onBpMeds: boolean;
  completeness: DataCompletenessReport;
}): RiskSimulationResult {
  const task = PREDICTION_TASK_PROFILES[params.taskId];

  const baseProb = computeFraminghamLikeRisk({
    ageYears: params.patient.ageYears,
    biologicalSex: params.patient.biologicalSex,
    totalCholMgDl: params.patient.totalCholMgDl,
    hdlCholMgDl: params.patient.hdlCholMgDl,
    systolicBp: params.patient.systolicBp,
    onBpMeds: params.patient.onBpMeds,
    isSmoker: params.patient.isSmoker,
    hasDiabetes: params.patient.hasDiabetes,
  });

  const rawChdProb = computeFraminghamLikeRisk({
    ageYears: params.ageYears,
    biologicalSex: params.biologicalSex,
    totalCholMgDl: params.totalCholMgDl,
    hdlCholMgDl: params.hdlCholMgDl,
    systolicBp: params.systolicBp,
    onBpMeds: params.onBpMeds,
    isSmoker: params.isSmoker,
    hasDiabetes: params.hasDiabetes,
  });

  // Modulate task probability deterministically to reflect differing epidemiological definitions
  let scoreProbability = rawChdProb;
  let baselineProbability = baseProb;
  if (params.taskId === '10yr_ascvd') {
    scoreProbability = Math.min(0.74, Number((rawChdProb * 1.12).toFixed(3)));
    baselineProbability = Math.min(0.74, Number((baseProb * 1.12).toFixed(3)));
  } else if (params.taskId === 'cross_sectional_cvd') {
    scoreProbability = Math.min(0.86, Math.max(0.14, Number((0.24 + rawChdProb * 1.55).toFixed(3))));
    baselineProbability = Math.min(0.86, Math.max(0.14, Number((0.24 + baseProb * 1.55).toFixed(3))));
  } else if (params.taskId === 'angiographic_cad') {
    const historyBoost =
      params.patient.priorCardiovascularHistory && params.patient.priorCardiovascularHistory !== 'none'
        ? 0.16
        : 0;
    scoreProbability = Math.min(
      0.89,
      Math.max(0.12, Number((0.18 + rawChdProb * 1.62 + historyBoost).toFixed(3))),
    );
    baselineProbability = Math.min(
      0.89,
      Math.max(0.12, Number((0.18 + baseProb * 1.62 + historyBoost).toFixed(3))),
    );
  }

  const tier = classifyRiskTier(scoreProbability);
  const outOfAgeScope = params.ageYears < 30 || params.ageYears > 79;
  const hasPriorCvd =
    params.patient.priorCardiovascularHistory &&
    params.patient.priorCardiovascularHistory !== 'none';

  let tierJustified = task.supportsTenYearRiskCategory;
  let tierJustificationReason =
    'Justified under 10-year prospective primary-prevention adult thresholds (<5%, 5–7.4%, 7.5–19.9%, ≥20%).';

  if (!task.supportsTenYearRiskCategory) {
    tierJustified = false;
    tierJustificationReason = task.nonApplicableCategoryReason ?? 'Task horizon is non-prospective.';
  } else if (hasPriorCvd) {
    tierJustified = false;
    tierJustificationReason =
      'Primary-prevention 10-year risk tiers do not stratify patients with established prior MI, angina, or stroke (secondary prevention context).';
  } else if (outOfAgeScope) {
    tierJustified = false;
    tierJustificationReason = `Subject age (${params.ageYears} yrs) lies outside the standard 30–79 yr validation band for this task; treat simulated tier strictly as exploratory extrapolation.`;
  } else if (params.completeness.completenessPct < 70) {
    tierJustified = false;
    tierJustificationReason = `Data completeness is ${params.completeness.completenessPct}% with imputed defaults; complete vital signs & lipid panel before applying risk tier cutoffs.`;
  }

  const ratio = params.totalCholMgDl / Math.max(25, params.hdlCholMgDl);
  const shapContributions: ShapContribution[] = [
    {
      feature: 'systolicBp',
      displayLabel: `Systolic BP (${params.systolicBp} mmHg)`,
      valueLabel: `${params.systolicBp} mmHg`,
      shapDelta: Number(((params.systolicBp - 122) * 0.0012).toFixed(4)),
    },
    {
      feature: 'ageYears',
      displayLabel: `Age (${params.ageYears} yrs)`,
      valueLabel: `${params.ageYears} yrs`,
      shapDelta: Number(((params.ageYears - 46) * 0.0019).toFixed(4)),
    },
    {
      feature: 'isSmoker',
      displayLabel: 'Tobacco Exposure',
      valueLabel: params.isSmoker ? 'Active' : 'Non-Smoker',
      shapDelta: params.isSmoker ? 0.031 : -0.013,
    },
    {
      feature: 'hasDiabetes',
      displayLabel: 'Glycemia / Diabetes',
      valueLabel: params.hasDiabetes ? 'Present' : 'Absent',
      shapDelta: params.hasDiabetes ? 0.039 : -0.009,
    },
    {
      feature: 'lipidRatio',
      displayLabel: `TC/HDL Ratio (${ratio.toFixed(1)})`,
      valueLabel: `${params.totalCholMgDl}/${params.hdlCholMgDl}`,
      shapDelta: Number(((ratio - 3.8) * 0.011).toFixed(4)),
    },
    {
      feature: 'onBpMeds',
      displayLabel: 'Antihypertensive Regimen',
      valueLabel: params.onBpMeds ? 'Active' : 'None',
      shapDelta: params.onBpMeds ? -0.007 : 0.003,
    },
  ].sort((a, b) => Math.abs(b.shapDelta) - Math.abs(a.shapDelta));

  const globalImportance = [
    { feature: 'Systolic BP', importancePct: 24.5 },
    { feature: 'Age', importancePct: 21.8 },
    { feature: 'Glycemia / DM', importancePct: 17.4 },
    { feature: 'TC / HDL Ratio', importancePct: 15.2 },
    { feature: 'Smoking History', importancePct: 13.6 },
    { feature: 'BP Therapy / BMI', importancePct: 7.5 },
  ];

  // Deterministic synthetic cohort SHAP beeswarm points
  const featureRows = ['Systolic BP', 'Age', 'Glycemia / DM', 'TC / HDL Ratio', 'Smoking'];
  const beeswarmSummary: RiskSimulationResult['beeswarmSummary'] = [];
  featureRows.forEach((f, rowIdx) => {
    const lowVals = [-2.6, -2.1, -1.8, -1.4, -1.2, -0.7, -0.4];
    const highVals = [0.9, 1.5, 2.2, 2.9, 3.6, 4.3, 5.1];
    const scale = 1 - rowIdx * 0.11;
    lowVals.forEach((v, idx) => {
      beeswarmSummary.push({
        feature: f,
        featureIndex: rowIdx + 1 + ((idx % 3) - 1) * 0.12,
        shapPct: Number((v * scale).toFixed(2)),
        valueBand: 'Protective / Low Value',
      });
    });
    highVals.forEach((v, idx) => {
      beeswarmSummary.push({
        feature: f,
        featureIndex: rowIdx + 1 + ((idx % 3) - 1) * 0.12,
        shapPct: Number((v * scale).toFixed(2)),
        valueBand: 'High Risk Feature Value',
      });
    });
  });

  const featureComparison: RiskSimulationResult['featureComparison'] = [
    {
      metric: 'SBP (mmHg)',
      patientNormalized: Number(((params.systolicBp / 200) * 100).toFixed(1)),
      cohortMeanNormalized: 66.0,
      patientDisplay: `${params.systolicBp} mmHg`,
      cohortDisplay: '132 mmHg',
    },
    {
      metric: 'Total Chol',
      patientNormalized: Number(((params.totalCholMgDl / 320) * 100).toFixed(1)),
      cohortMeanNormalized: 67.5,
      patientDisplay: `${params.totalCholMgDl} mg/dL`,
      cohortDisplay: '216 mg/dL',
    },
    {
      metric: 'HDL-C',
      patientNormalized: Number(((params.hdlCholMgDl / 100) * 100).toFixed(1)),
      cohortMeanNormalized: 49.0,
      patientDisplay: `${params.hdlCholMgDl} mg/dL`,
      cohortDisplay: '49 mg/dL',
    },
    {
      metric: 'Fasting Gluc',
      patientNormalized: Number(((params.patient.fastingGlucoseMgDl / 220) * 100).toFixed(1)),
      cohortMeanNormalized: 47.7,
      patientDisplay: `${params.patient.fastingGlucoseMgDl} mg/dL`,
      cohortDisplay: '105 mg/dL',
    },
    {
      metric: 'BMI (kg/m²)',
      patientNormalized: Number(((params.patient.bmi / 45) * 100).toFixed(1)),
      cohortMeanNormalized: 59.8,
      patientDisplay: `${params.patient.bmi}`,
      cohortDisplay: '26.9',
    },
  ];

  const baseCal = MODEL_BENCHMARKS[0].calibrationBins;
  const calibrationBins = baseCal.map((bin) => ({
    meanPred: Number((bin.meanPred * 100).toFixed(1)),
    observedFrac: Number(
      (
        bin.observedFrac *
        100 *
        (params.taskId === '10yr_ascvd' ? 1.02 : params.taskId === 'cross_sectional_cvd' ? 1.1 : 1)
      ).toFixed(1),
    ),
    ideal: Number((bin.meanPred * 100).toFixed(1)),
  }));

  const posDrivers = shapContributions
    .filter((d) => d.shapDelta > 0.004)
    .slice(0, 3)
    .map(
      (d) =>
        `${d.displayLabel} associated with +${(d.shapDelta * 100).toFixed(1)}% shift relative to cohort baseline.`,
    );
  const negDrivers = shapContributions
    .filter((d) => d.shapDelta < -0.004)
    .slice(0, 2)
    .map(
      (d) =>
        `${d.displayLabel} associated with ${(d.shapDelta * 100).toFixed(1)}% downward shift in demonstration score.`,
    );

  const suggestedClinicalReview: string[] = [
    `Corroborate clinic BP (${params.systolicBp}/${params.patient.diastolicBp} mmHg) using standardized repeat measurements under ACC/AHA resting protocol.`,
  ];
  if (params.completeness.missingOrEstimatedFields.length > 0) {
    suggestedClinicalReview.push(
      'Complete any pending fasting lipid or glycemic lab panels in the 5-section Assessment Intake prior to cohort benchmarking.',
    );
  }
  if (params.patient.latestEcgStatus !== 'Normal Sinus' && params.patient.latestEcgStatus !== 'Pending') {
    suggestedClinicalReview.push(
      `Review concurrent Track B ECG telemetry (${params.patient.latestEcgStatus}) independently in ECG Analysis Studio.`,
    );
  }
  if (params.isSmoker || !params.patient.physicallyActive) {
    suggestedClinicalReview.push(
      'Explore non-prescriptive preventive lifestyle sensitivity scenarios (tobacco cessation / AHA ≥150 min/wk activity alignment) using the What-If simulator.',
    );
  }

  return {
    task,
    scoreProbability,
    uncertaintyHalfWidth: params.completeness.completenessPct < 80 ? 0.042 : 0.028,
    tier,
    tierJustified,
    tierJustificationReason,
    baselineProbability,
    shapContributions,
    globalImportance,
    beeswarmSummary,
    featureComparison,
    calibrationBins,
    interpretation: {
      contributingFactors:
        posDrivers.length + negDrivers.length > 0
          ? [...posDrivers, ...negDrivers]
          : ['All modifiable predictors sit near cohort median baseline with minimal additive divergence.'],
      missingInformation:
        params.completeness.missingOrEstimatedFields.length > 0
          ? params.completeness.missingOrEstimatedFields
          : ['All core demographics, hemodynamics, fasting lipids, glycemia, and activity inputs verified.'],
      dataQualityWarnings:
        params.completeness.qualityWarnings.length > 0
          ? params.completeness.qualityWarnings
          : ['No physiological plausibility or signal conflict warnings triggered on current inputs.'],
      suggestedClinicalReview,
      modelLimitations: [
        ...task.limitationNotes,
        'Stage 2 Frontend Prototype Notice: Outputs use deterministic clinical heuristics and synthetic benchmark distributions—not live backend inference or patient-specific diagnostic recommendations.',
      ],
    },
  };
}
