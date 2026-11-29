import type {
  ActivityTimeBucket,
  AssessmentActivityRecord,
  ClinicalAssessmentEntry,
  DatasetAuditRecord,
  EcgLeadSeries,
  EcgPresetFixture,
  ModelBenchmark,
  PatientAssessmentStatus,
  PatientSummary,
  ResearchUpdateItem,
} from '@/types/clinical';

const SYNTHETIC_DISPLAY_NAMES: Record<string, string> = {
  'pt-1042': 'Arthur Pendelton (Synth)',
  'pt-1043': 'Elena Rostova (Synth)',
  'pt-1044': 'Marcus Thorne (Synth)',
  'pt-1045': 'Clara Lindqvist (Synth)',
  'pt-1046': 'David Chen (Synth)',
  'pt-1047': 'Nadia Al-Mansoor (Synth)',
  'pt-1048': 'Robert Alvarez (Synth)',
  'pt-1049': 'Priya Nair (Synth)',
  'pt-1050': 'Samuel Osei (Synth)',
  'pt-1051': 'Julian Meyer (Synth)',
  'pt-1052': 'Hannah Kim (Synth)',
  'pt-1053': 'Tariq Hasan (Synth)',
};

function buildEnrichedPatients(baseList: PatientSummary[]): PatientSummary[] {
  return baseList.map((pt, index) => {
    const heightCm = pt.biologicalSex === 'male' ? 174 + (index % 5) * 2 : 162 + (index % 4) * 2;
    const weightKg = Number(((pt.bmi * heightCm * heightCm) / 10000).toFixed(1));
    const ldlCholMgDl = Math.max(60, Math.round(pt.totalCholMgDl - pt.hdlCholMgDl - 28));
    const triglyceridesMgDl = pt.hasDiabetes ? 196 : pt.totalCholMgDl >= 220 ? 168 : 112;
    const hba1cPct = pt.hasDiabetes ? 7.2 : pt.fastingGlucoseMgDl >= 100 ? 5.9 : 5.2;
    const restingHeartRateBpm = pt.latestEcgStatus === 'PVC Burden' ? 84 : pt.physicallyActive ? 62 : 76;
    const smokingHistory = pt.isSmoker ? 'current' : index % 3 === 0 ? 'former' : 'never';
    const hasHypertension = pt.systolicBp >= 130 || pt.onBpMeds;
    const familyHistoryPrematureChd = pt.riskTier === 'high' || index % 4 === 0;
    const priorCardiovascularHistory =
      pt.latestEcgStatus === 'MI Suspected'
        ? 'angina_cad'
        : pt.id === 'pt-1050'
          ? 'angina_cad'
          : 'none';
    const physicalActivityLevel = pt.physicallyActive ? 'active_aha_goal' : 'insufficient';
    const weeklyActiveMinutes = pt.physicallyActive ? 185 : 65;
    const dietaryPattern =
      pt.physicallyActive ? 'balanced_mediterranean' : pt.totalCholMgDl >= 230 ? 'high_sodium_processed' : 'standard_mixed';
    const assessmentStatus: PatientAssessmentStatus =
      pt.riskTier === 'high' || pt.latestEcgStatus === 'MI Suspected'
        ? 'Flagged Review'
        : pt.riskTier === 'intermediate'
          ? 'Needs Follow-Up'
          : 'Completed';

    const medicalHistorySummary = [
      hasHypertension ? 'Hypertension' : null,
      pt.hasDiabetes ? 'Type 2 Diabetes' : null,
      pt.totalCholMgDl >= 200 ? 'Dyslipidemia' : null,
      smokingHistory === 'current'
        ? 'Active Smoker'
        : smokingHistory === 'former'
          ? 'Former Smoker'
          : null,
      familyHistoryPrematureChd ? 'Family Premature CHD' : null,
      priorCardiovascularHistory !== 'none' ? 'Known Ischemic History' : null,
    ].filter((x): x is string => Boolean(x));

    const assessments: ClinicalAssessmentEntry[] = [...pt.riskHistory]
      .reverse()
      .map((visit, vIdx) => ({
        id: `${pt.id}-assess-${vIdx + 1}`,
        recordedAtIso: vIdx === 0 ? pt.lastAssessedAt : `${visit.visitDate}-15T10:00:00Z`,
        assessmentKind: vIdx === 0 ? '5-Section Cardiovascular Intake' : 'Initial Baseline',
        status: vIdx === 0 && assessmentStatus === 'Flagged Review' ? 'Flagged Review' : 'Completed',
        systolicBp: visit.systolicBp,
        diastolicBp: Math.max(60, Math.round(visit.systolicBp * 0.6)),
        restingHeartRateBpm,
        heightCm,
        weightKg,
        bmi: pt.bmi,
        totalCholMgDl: visit.totalChol,
        ldlCholMgDl: Math.max(60, Math.round(visit.totalChol - pt.hdlCholMgDl - 28)),
        hdlCholMgDl: pt.hdlCholMgDl,
        triglyceridesMgDl,
        fastingGlucoseMgDl: pt.fastingGlucoseMgDl,
        hba1cPct,
        hasDiabetes: pt.hasDiabetes,
        hasHypertension,
        onBpMeds: pt.onBpMeds,
        onStatin: pt.onBpMeds && pt.totalCholMgDl >= 220,
        smokingHistory,
        cigarettesPerDay: pt.isSmoker ? 15 : 0,
        familyHistoryPrematureChd,
        priorCardiovascularHistory,
        physicalActivityLevel,
        weeklyActiveMinutes,
        dietaryPattern,
        sleepHoursPerNight: pt.physicallyActive ? 7.5 : 6.2,
        stressLevel: pt.riskTier === 'high' ? 'high' : 'moderate',
        riskProbability: Number((visit.riskPct / 100).toFixed(3)),
        riskTier:
          visit.riskPct >= 20
            ? 'high'
            : visit.riskPct >= 7.5
              ? 'intermediate'
              : visit.riskPct >= 5
                ? 'borderline'
                : 'low',
        referenceFraminghamPct: Number((visit.riskPct * 0.96).toFixed(1)),
        referencePreventPct: Number((visit.riskPct * 0.82).toFixed(1)),
        summaryNotes:
          vIdx === 0
            ? 'Latest synthetic baseline intake synchronized with longitudinal cohort record.'
            : 'Historical synthetic baseline visit snapshot.',
      }));

    return {
      ...pt,
      displayLabel: SYNTHETIC_DISPLAY_NAMES[pt.id] ?? pt.displayLabel,
      isSyntheticDemo: true,
      heightCm,
      weightKg,
      restingHeartRateBpm,
      ldlCholMgDl,
      triglyceridesMgDl,
      hba1cPct,
      smokingHistory,
      hasHypertension,
      onStatin: pt.onBpMeds && pt.totalCholMgDl >= 220,
      familyHistoryPrematureChd,
      priorCardiovascularHistory,
      physicalActivityLevel,
      weeklyActiveMinutes,
      dietaryPattern,
      sleepHoursPerNight: pt.physicallyActive ? 7.5 : 6.2,
      stressLevel: pt.riskTier === 'high' ? 'high' : 'moderate',
      medicalHistorySummary,
      assessmentStatus,
      assessments,
    };
  });
}

const RAW_MOCK_PATIENTS: PatientSummary[] = [
  {
    id: 'pt-1042',
    subjectCode: 'CS-PT-1042',
    displayLabel: 'Demo Subject 1042',
    sourceCohort: 'Framingham-Sim',
    ageYears: 58,
    biologicalSex: 'male',
    bmi: 28.4,
    systolicBp: 154,
    diastolicBp: 94,
    totalCholMgDl: 248,
    hdlCholMgDl: 39,
    fastingGlucoseMgDl: 114,
    isSmoker: true,
    onBpMeds: true,
    hasDiabetes: false,
    physicallyActive: false,
    riskProbability: 0.214,
    riskTier: 'high',
    referenceFraminghamPct: 20.6,
    referencePreventPct: 16.4,
    latestEcgId: 'ecg-ant-stemi',
    latestEcgStatus: 'MI Suspected',
    lastAssessedAt: '2026-11-24T09:15:00Z',
    riskHistory: [
      { visitDate: '2023-05', riskPct: 15.2, systolicBp: 142, totalChol: 228 },
      { visitDate: '2024-05', riskPct: 17.8, systolicBp: 148, totalChol: 236 },
      { visitDate: '2025-05', riskPct: 19.4, systolicBp: 151, totalChol: 242 },
      { visitDate: '2026-11', riskPct: 21.4, systolicBp: 154, totalChol: 248 },
    ],
    shapDrivers: [
      { feature: 'systolicBp', displayLabel: 'Systolic Blood Pressure', valueLabel: '154 mmHg', shapDelta: 0.036 },
      { feature: 'isSmoker', displayLabel: 'Active Tobacco Smoking', valueLabel: 'Yes (15/d)', shapDelta: 0.028 },
      { feature: 'ageYears', displayLabel: 'Chronological Age', valueLabel: '58 yrs', shapDelta: 0.021 },
      { feature: 'hdlCholMgDl', displayLabel: 'Low HDL Cholesterol', valueLabel: '39 mg/dL', shapDelta: 0.013 },
      { feature: 'onBpMeds', displayLabel: 'Antihypertensive Regimen', valueLabel: 'Active', shapDelta: -0.009 },
    ],
  },
  {
    id: 'pt-1043',
    subjectCode: 'CS-PT-1043',
    displayLabel: 'Demo Subject 1043',
    sourceCohort: 'PTBXL-Sim',
    ageYears: 66,
    biologicalSex: 'female',
    bmi: 26.7,
    systolicBp: 146,
    diastolicBp: 88,
    totalCholMgDl: 226,
    hdlCholMgDl: 48,
    fastingGlucoseMgDl: 132,
    isSmoker: false,
    onBpMeds: true,
    hasDiabetes: true,
    physicallyActive: false,
    riskProbability: 0.239,
    riskTier: 'high',
    referenceFraminghamPct: 22.1,
    referencePreventPct: 19.3,
    latestEcgId: 'ecg-inf-mi',
    latestEcgStatus: 'MI Suspected',
    lastAssessedAt: '2026-11-23T14:40:00Z',
    riskHistory: [
      { visitDate: '2024-01', riskPct: 19.0, systolicBp: 138, totalChol: 218 },
      { visitDate: '2025-02', riskPct: 21.5, systolicBp: 142, totalChol: 222 },
      { visitDate: '2026-11', riskPct: 23.9, systolicBp: 146, totalChol: 226 },
    ],
    shapDrivers: [
      { feature: 'hasDiabetes', displayLabel: 'Diabetes Mellitus', valueLabel: 'Present', shapDelta: 0.044 },
      { feature: 'ageYears', displayLabel: 'Chronological Age', valueLabel: '66 yrs', shapDelta: 0.031 },
      { feature: 'systolicBp', displayLabel: 'Systolic Blood Pressure', valueLabel: '146 mmHg', shapDelta: 0.024 },
      { feature: 'isSmoker', displayLabel: 'Non-Smoker', valueLabel: 'No', shapDelta: -0.014 },
    ],
  },
  {
    id: 'pt-1044',
    subjectCode: 'CS-PT-1044',
    displayLabel: 'Demo Subject 1044',
    sourceCohort: 'CVD70k-Sim',
    ageYears: 49,
    biologicalSex: 'male',
    bmi: 27.1,
    systolicBp: 132,
    diastolicBp: 84,
    totalCholMgDl: 212,
    hdlCholMgDl: 46,
    fastingGlucoseMgDl: 98,
    isSmoker: false,
    onBpMeds: false,
    hasDiabetes: false,
    physicallyActive: true,
    riskProbability: 0.089,
    riskTier: 'intermediate',
    referenceFraminghamPct: 8.4,
    referencePreventPct: 7.2,
    latestEcgId: 'ecg-lbbb',
    latestEcgStatus: 'Conduction Defect',
    lastAssessedAt: '2026-11-22T11:20:00Z',
    riskHistory: [
      { visitDate: '2024-06', riskPct: 7.4, systolicBp: 128, totalChol: 204 },
      { visitDate: '2025-07', riskPct: 8.1, systolicBp: 130, totalChol: 208 },
      { visitDate: '2026-11', riskPct: 8.9, systolicBp: 132, totalChol: 212 },
    ],
    shapDrivers: [
      { feature: 'ageYears', displayLabel: 'Chronological Age', valueLabel: '49 yrs', shapDelta: 0.012 },
      { feature: 'systolicBp', displayLabel: 'Systolic Blood Pressure', valueLabel: '132 mmHg', shapDelta: 0.009 },
      { feature: 'physicallyActive', displayLabel: 'Regular Physical Activity', valueLabel: 'Active', shapDelta: -0.016 },
      { feature: 'isSmoker', displayLabel: 'Non-Smoker', valueLabel: 'No', shapDelta: -0.014 },
    ],
  },
  {
    id: 'pt-1045',
    subjectCode: 'CS-PT-1045',
    displayLabel: 'Demo Subject 1045',
    sourceCohort: 'Framingham-Sim',
    ageYears: 36,
    biologicalSex: 'female',
    bmi: 21.8,
    systolicBp: 112,
    diastolicBp: 70,
    totalCholMgDl: 172,
    hdlCholMgDl: 64,
    fastingGlucoseMgDl: 86,
    isSmoker: false,
    onBpMeds: false,
    hasDiabetes: false,
    physicallyActive: true,
    riskProbability: 0.019,
    riskTier: 'low',
    referenceFraminghamPct: 1.8,
    referencePreventPct: 1.5,
    latestEcgId: 'ecg-normal',
    latestEcgStatus: 'Normal Sinus',
    lastAssessedAt: '2026-11-21T16:05:00Z',
    riskHistory: [
      { visitDate: '2024-11', riskPct: 1.7, systolicBp: 110, totalChol: 170 },
      { visitDate: '2026-11', riskPct: 1.9, systolicBp: 112, totalChol: 172 },
    ],
    shapDrivers: [
      { feature: 'hdlCholMgDl', displayLabel: 'Protective HDL-C', valueLabel: '64 mg/dL', shapDelta: -0.022 },
      { feature: 'systolicBp', displayLabel: 'Optimal Systolic BP', valueLabel: '112 mmHg', shapDelta: -0.018 },
      { feature: 'ageYears', displayLabel: 'Young Adult Baseline', valueLabel: '36 yrs', shapDelta: -0.031 },
    ],
  },
  {
    id: 'pt-1046',
    subjectCode: 'CS-PT-1046',
    displayLabel: 'Demo Subject 1046',
    sourceCohort: 'UCI-Sim',
    ageYears: 61,
    biologicalSex: 'male',
    bmi: 29.8,
    systolicBp: 140,
    diastolicBp: 86,
    totalCholMgDl: 234,
    hdlCholMgDl: 42,
    fastingGlucoseMgDl: 108,
    isSmoker: false,
    onBpMeds: true,
    hasDiabetes: false,
    physicallyActive: false,
    riskProbability: 0.148,
    riskTier: 'intermediate',
    referenceFraminghamPct: 15.2,
    referencePreventPct: 13.1,
    latestEcgId: 'ecg-pvc-holter',
    latestEcgStatus: 'PVC Burden',
    lastAssessedAt: '2026-11-20T08:50:00Z',
    riskHistory: [
      { visitDate: '2024-04', riskPct: 12.6, systolicBp: 136, totalChol: 224 },
      { visitDate: '2025-06', riskPct: 13.9, systolicBp: 138, totalChol: 230 },
      { visitDate: '2026-11', riskPct: 14.8, systolicBp: 140, totalChol: 234 },
    ],
    shapDrivers: [
      { feature: 'ageYears', displayLabel: 'Chronological Age', valueLabel: '61 yrs', shapDelta: 0.024 },
      { feature: 'systolicBp', displayLabel: 'Systolic Blood Pressure', valueLabel: '140 mmHg', shapDelta: 0.018 },
      { feature: 'bmi', displayLabel: 'Elevated BMI', valueLabel: '29.8 kg/m²', shapDelta: 0.011 },
      { feature: 'isSmoker', displayLabel: 'Non-Smoker', valueLabel: 'No', shapDelta: -0.014 },
    ],
  },
  {
    id: 'pt-1047',
    subjectCode: 'CS-PT-1047',
    displayLabel: 'Demo Subject 1047',
    sourceCohort: 'Framingham-Sim',
    ageYears: 44,
    biologicalSex: 'female',
    bmi: 24.5,
    systolicBp: 126,
    diastolicBp: 80,
    totalCholMgDl: 206,
    hdlCholMgDl: 52,
    fastingGlucoseMgDl: 94,
    isSmoker: false,
    onBpMeds: false,
    hasDiabetes: false,
    physicallyActive: true,
    riskProbability: 0.062,
    riskTier: 'borderline',
    referenceFraminghamPct: 5.9,
    referencePreventPct: 5.1,
    latestEcgId: 'ecg-normal',
    latestEcgStatus: 'Normal Sinus',
    lastAssessedAt: '2026-11-19T13:12:00Z',
    riskHistory: [
      { visitDate: '2025-01', riskPct: 5.6, systolicBp: 124, totalChol: 200 },
      { visitDate: '2026-11', riskPct: 6.2, systolicBp: 126, totalChol: 206 },
    ],
    shapDrivers: [
      { feature: 'totalCholMgDl', displayLabel: 'Total Cholesterol', valueLabel: '206 mg/dL', shapDelta: 0.006 },
      { feature: 'systolicBp', displayLabel: 'Systolic BP', valueLabel: '126 mmHg', shapDelta: 0.004 },
      { feature: 'physicallyActive', displayLabel: 'Physically Active', valueLabel: 'Yes', shapDelta: -0.012 },
    ],
  },
  {
    id: 'pt-1048',
    subjectCode: 'CS-PT-1048',
    displayLabel: 'Demo Subject 1048',
    sourceCohort: 'PTBXL-Sim',
    ageYears: 72,
    biologicalSex: 'male',
    bmi: 31.2,
    systolicBp: 162,
    diastolicBp: 94,
    totalCholMgDl: 254,
    hdlCholMgDl: 36,
    fastingGlucoseMgDl: 146,
    isSmoker: true,
    onBpMeds: true,
    hasDiabetes: true,
    physicallyActive: false,
    riskProbability: 0.348,
    riskTier: 'high',
    referenceFraminghamPct: 33.4,
    referencePreventPct: 28.9,
    latestEcgId: 'ecg-ant-stemi',
    latestEcgStatus: 'MI Suspected',
    lastAssessedAt: '2026-11-25T16:10:00Z',
    riskHistory: [
      { visitDate: '2024-03', riskPct: 29.1, systolicBp: 152, totalChol: 242 },
      { visitDate: '2025-05', riskPct: 31.9, systolicBp: 158, totalChol: 248 },
      { visitDate: '2026-11', riskPct: 34.8, systolicBp: 162, totalChol: 254 },
    ],
    shapDrivers: [
      { feature: 'ageYears', displayLabel: 'Chronological Age', valueLabel: '72 yrs', shapDelta: 0.052 },
      { feature: 'hasDiabetes', displayLabel: 'Diabetes Mellitus', valueLabel: 'Present', shapDelta: 0.044 },
      { feature: 'systolicBp', displayLabel: 'Systolic Blood Pressure', valueLabel: '162 mmHg', shapDelta: 0.041 },
      { feature: 'isSmoker', displayLabel: 'Current Smoker', valueLabel: 'Yes', shapDelta: 0.032 },
    ],
  },
  {
    id: 'pt-1049',
    subjectCode: 'CS-PT-1049',
    displayLabel: 'Demo Subject 1049',
    sourceCohort: 'CVD70k-Sim',
    ageYears: 53,
    biologicalSex: 'female',
    bmi: 30.4,
    systolicBp: 138,
    diastolicBp: 86,
    totalCholMgDl: 222,
    hdlCholMgDl: 44,
    fastingGlucoseMgDl: 112,
    isSmoker: false,
    onBpMeds: false,
    hasDiabetes: false,
    physicallyActive: false,
    riskProbability: 0.094,
    riskTier: 'intermediate',
    referenceFraminghamPct: 8.8,
    referencePreventPct: 7.9,
    latestEcgId: 'ecg-normal',
    latestEcgStatus: 'Normal Sinus',
    lastAssessedAt: '2026-11-15T10:25:00Z',
    riskHistory: [
      { visitDate: '2025-02', riskPct: 8.3, systolicBp: 134, totalChol: 214 },
      { visitDate: '2026-11', riskPct: 9.4, systolicBp: 138, totalChol: 222 },
    ],
    shapDrivers: [
      { feature: 'systolicBp', displayLabel: 'Systolic Blood Pressure', valueLabel: '138 mmHg', shapDelta: 0.017 },
      { feature: 'bmi', displayLabel: 'Elevated BMI', valueLabel: '30.4 kg/m²', shapDelta: 0.014 },
      { feature: 'isSmoker', displayLabel: 'Non-Smoker', valueLabel: 'No', shapDelta: -0.012 },
    ],
  },
  {
    id: 'pt-1050',
    subjectCode: 'CS-PT-1050',
    displayLabel: 'Demo Subject 1050',
    sourceCohort: 'UCI-Sim',
    ageYears: 63,
    biologicalSex: 'male',
    bmi: 26.2,
    systolicBp: 148,
    diastolicBp: 90,
    totalCholMgDl: 240,
    hdlCholMgDl: 40,
    fastingGlucoseMgDl: 105,
    isSmoker: true,
    onBpMeds: true,
    hasDiabetes: false,
    physicallyActive: true,
    riskProbability: 0.228,
    riskTier: 'high',
    referenceFraminghamPct: 21.9,
    referencePreventPct: 18.2,
    latestEcgId: 'ecg-lbbb',
    latestEcgStatus: 'Conduction Defect',
    lastAssessedAt: '2026-11-12T08:40:00Z',
    riskHistory: [
      { visitDate: '2024-09', riskPct: 19.6, systolicBp: 142, totalChol: 230 },
      { visitDate: '2026-11', riskPct: 22.8, systolicBp: 148, totalChol: 240 },
    ],
    shapDrivers: [
      { feature: 'isSmoker', displayLabel: 'Current Smoker', valueLabel: 'Yes', shapDelta: 0.031 },
      { feature: 'systolicBp', displayLabel: 'Systolic BP', valueLabel: '148 mmHg', shapDelta: 0.029 },
      { feature: 'ageYears', displayLabel: 'Age', valueLabel: '63 yrs', shapDelta: 0.025 },
    ],
  },
  {
    id: 'pt-1051',
    subjectCode: 'CS-PT-1051',
    displayLabel: 'Demo Subject 1051',
    sourceCohort: 'Framingham-Sim',
    ageYears: 39,
    biologicalSex: 'male',
    bmi: 23.4,
    systolicBp: 118,
    diastolicBp: 76,
    totalCholMgDl: 184,
    hdlCholMgDl: 56,
    fastingGlucoseMgDl: 90,
    isSmoker: false,
    onBpMeds: false,
    hasDiabetes: false,
    physicallyActive: true,
    riskProbability: 0.031,
    riskTier: 'low',
    referenceFraminghamPct: 3.0,
    referencePreventPct: 2.6,
    latestEcgId: 'ecg-normal',
    latestEcgStatus: 'Normal Sinus',
    lastAssessedAt: '2026-11-04T15:30:00Z',
    riskHistory: [
      { visitDate: '2025-10', riskPct: 2.8, systolicBp: 116, totalChol: 180 },
      { visitDate: '2026-11', riskPct: 3.1, systolicBp: 118, totalChol: 184 },
    ],
    shapDrivers: [
      { feature: 'ageYears', displayLabel: 'Young Adult Baseline', valueLabel: '39 yrs', shapDelta: -0.024 },
      { feature: 'hdlCholMgDl', displayLabel: 'Protective HDL-C', valueLabel: '56 mg/dL', shapDelta: -0.015 },
      { feature: 'systolicBp', displayLabel: 'Normal Systolic BP', valueLabel: '118 mmHg', shapDelta: -0.012 },
    ],
  },
  {
    id: 'pt-1052',
    subjectCode: 'CS-PT-1052',
    displayLabel: 'Demo Subject 1052',
    sourceCohort: 'PTBXL-Sim',
    ageYears: 70,
    biologicalSex: 'female',
    bmi: 25.1,
    systolicBp: 134,
    diastolicBp: 80,
    totalCholMgDl: 214,
    hdlCholMgDl: 54,
    fastingGlucoseMgDl: 102,
    isSmoker: false,
    onBpMeds: true,
    hasDiabetes: false,
    physicallyActive: true,
    riskProbability: 0.124,
    riskTier: 'intermediate',
    referenceFraminghamPct: 12.1,
    referencePreventPct: 11.4,
    latestEcgId: 'ecg-pvc-holter',
    latestEcgStatus: 'PVC Burden',
    lastAssessedAt: '2026-10-18T11:00:00Z',
    riskHistory: [
      { visitDate: '2025-04', riskPct: 11.2, systolicBp: 132, totalChol: 210 },
      { visitDate: '2026-10', riskPct: 12.4, systolicBp: 134, totalChol: 214 },
    ],
    shapDrivers: [
      { feature: 'ageYears', displayLabel: 'Chronological Age', valueLabel: '70 yrs', shapDelta: 0.036 },
      { feature: 'hdlCholMgDl', displayLabel: 'Protective HDL-C', valueLabel: '54 mg/dL', shapDelta: -0.014 },
      { feature: 'isSmoker', displayLabel: 'Non-Smoker', valueLabel: 'No', shapDelta: -0.013 },
    ],
  },
  {
    id: 'pt-1053',
    subjectCode: 'CS-PT-1053',
    displayLabel: 'Demo Subject 1053',
    sourceCohort: 'CVD70k-Sim',
    ageYears: 47,
    biologicalSex: 'male',
    bmi: 25.9,
    systolicBp: 128,
    diastolicBp: 82,
    totalCholMgDl: 204,
    hdlCholMgDl: 49,
    fastingGlucoseMgDl: 96,
    isSmoker: false,
    onBpMeds: false,
    hasDiabetes: false,
    physicallyActive: true,
    riskProbability: 0.068,
    riskTier: 'borderline',
    referenceFraminghamPct: 6.4,
    referencePreventPct: 5.5,
    latestEcgId: 'ecg-normal',
    latestEcgStatus: 'Normal Sinus',
    lastAssessedAt: '2026-09-22T09:10:00Z',
    riskHistory: [
      { visitDate: '2025-09', riskPct: 6.1, systolicBp: 126, totalChol: 198 },
      { visitDate: '2026-09', riskPct: 6.8, systolicBp: 128, totalChol: 204 },
    ],
    shapDrivers: [
      { feature: 'systolicBp', displayLabel: 'Systolic BP', valueLabel: '128 mmHg', shapDelta: 0.006 },
      { feature: 'physicallyActive', displayLabel: 'Physically Active', valueLabel: 'Yes', shapDelta: -0.014 },
    ],
  },
];

export const MOCK_PATIENTS: PatientSummary[] = buildEnrichedPatients(RAW_MOCK_PATIENTS);

export const INITIAL_ACTIVITY_RECORDS: AssessmentActivityRecord[] = [
  {
    id: 'act-01',
    patientId: 'pt-1048',
    subjectCode: 'CS-PT-1048',
    sourceCohort: 'PTBXL-Sim',
    modality: 'ecg',
    assessmentType: '12-Lead ECG Screen',
    dateIso: '2026-11-25T16:10:00Z',
    status: 'Flagged Review',
    riskTier: 'high',
    riskProbability: 0.348,
    ecgFinding: 'MI Suspected',
    ecgPresetId: 'ecg-ant-stemi',
    notes: 'Synthetic Anterior STEMI ST-elevation simulation across V1–V4.',
  },
  {
    id: 'act-02',
    patientId: 'pt-1042',
    subjectCode: 'CS-PT-1042',
    sourceCohort: 'Framingham-Sim',
    modality: 'risk',
    assessmentType: '10-Yr CHD Risk',
    dateIso: '2026-11-24T09:15:00Z',
    status: 'Flagged Review',
    riskTier: 'high',
    riskProbability: 0.214,
    notes: 'Elevated SBP (154 mmHg) + active tobacco exposure driving high risk tier.',
  },
  {
    id: 'act-03',
    patientId: 'pt-1043',
    subjectCode: 'CS-PT-1043',
    sourceCohort: 'PTBXL-Sim',
    modality: 'ecg',
    assessmentType: '12-Lead ECG Screen',
    dateIso: '2026-11-23T14:40:00Z',
    status: 'Drift Warning',
    riskTier: 'high',
    riskProbability: 0.239,
    ecgFinding: 'MI Suspected',
    ecgPresetId: 'ecg-inf-mi',
    notes: 'Inferior territory pattern (II/III/aVF) with minor baseline wander flag.',
  },
  {
    id: 'act-04',
    patientId: 'pt-1044',
    subjectCode: 'CS-PT-1044',
    sourceCohort: 'CVD70k-Sim',
    modality: 'ecg',
    assessmentType: '12-Lead ECG Screen',
    dateIso: '2026-11-22T11:20:00Z',
    status: 'Completed',
    riskTier: 'intermediate',
    riskProbability: 0.089,
    ecgFinding: 'Conduction Defect',
    ecgPresetId: 'ecg-lbbb',
    notes: 'Prolonged QRS duration (138 ms) synthetic LBBB morphology.',
  },
  {
    id: 'act-05',
    patientId: 'pt-1045',
    subjectCode: 'CS-PT-1045',
    sourceCohort: 'Framingham-Sim',
    modality: 'risk',
    assessmentType: '10-Yr CHD Risk',
    dateIso: '2026-11-21T16:05:00Z',
    status: 'Completed',
    riskTier: 'low',
    riskProbability: 0.019,
    notes: 'Optimal lipid and normotensive baseline profile.',
  },
  {
    id: 'act-06',
    patientId: 'pt-1046',
    subjectCode: 'CS-PT-1046',
    sourceCohort: 'UCI-Sim',
    modality: 'ecg',
    assessmentType: 'Holter Arrhythmia',
    dateIso: '2026-11-20T08:50:00Z',
    status: 'Flagged Review',
    riskTier: 'intermediate',
    riskProbability: 0.148,
    ecgFinding: 'PVC Burden',
    ecgPresetId: 'ecg-pvc-holter',
    notes: '2-channel 360 Hz Holter strip with frequent AAMI Class V ectopic beats.',
  },
  {
    id: 'act-07',
    patientId: 'pt-1047',
    subjectCode: 'CS-PT-1047',
    sourceCohort: 'Framingham-Sim',
    modality: 'risk',
    assessmentType: '10-Yr CHD Risk',
    dateIso: '2026-11-19T13:12:00Z',
    status: 'Completed',
    riskTier: 'borderline',
    riskProbability: 0.062,
    notes: 'Borderline risk threshold; lifestyle modification sensitivity evaluated.',
  },
  {
    id: 'act-08',
    patientId: 'pt-1049',
    subjectCode: 'CS-PT-1049',
    sourceCohort: 'CVD70k-Sim',
    modality: 'risk',
    assessmentType: 'Cross-Sectional CVD',
    dateIso: '2026-11-15T10:25:00Z',
    status: 'Completed',
    riskTier: 'intermediate',
    riskProbability: 0.094,
    notes: 'Cross-sectional screening simulation calibrated to BP/BMI markers.',
  },
  {
    id: 'act-09',
    patientId: 'pt-1050',
    subjectCode: 'CS-PT-1050',
    sourceCohort: 'UCI-Sim',
    modality: 'risk',
    assessmentType: 'Angiographic CAD',
    dateIso: '2026-11-12T08:40:00Z',
    status: 'Flagged Review',
    riskTier: 'high',
    riskProbability: 0.228,
    notes: 'Referred CAD likelihood demo record (non-primary-care population).',
  },
  {
    id: 'act-10',
    patientId: 'pt-1051',
    subjectCode: 'CS-PT-1051',
    sourceCohort: 'Framingham-Sim',
    modality: 'ecg',
    assessmentType: '12-Lead ECG Screen',
    dateIso: '2026-11-04T15:30:00Z',
    status: 'Completed',
    riskTier: 'low',
    riskProbability: 0.031,
    ecgFinding: 'Normal Sinus',
    ecgPresetId: 'ecg-normal',
    notes: 'Normal sinus rhythm, QTc Bazett 421 ms.',
  },
  {
    id: 'act-11',
    patientId: 'pt-1052',
    subjectCode: 'CS-PT-1052',
    sourceCohort: 'PTBXL-Sim',
    modality: 'ecg',
    assessmentType: 'Holter Arrhythmia',
    dateIso: '2026-10-18T11:00:00Z',
    status: 'Completed',
    riskTier: 'intermediate',
    riskProbability: 0.124,
    ecgFinding: 'PVC Burden',
    ecgPresetId: 'ecg-pvc-holter',
    notes: 'Intermittent ventricular ectopy simulation under DS2 schema.',
  },
  {
    id: 'act-12',
    patientId: 'pt-1053',
    subjectCode: 'CS-PT-1053',
    sourceCohort: 'CVD70k-Sim',
    modality: 'risk',
    assessmentType: 'Cross-Sectional CVD',
    dateIso: '2026-09-22T09:10:00Z',
    status: 'Completed',
    riskTier: 'borderline',
    riskProbability: 0.068,
    notes: 'Baseline screening profile within borderline range.',
  },
  {
    id: 'act-13',
    patientId: 'pt-1042',
    subjectCode: 'CS-PT-1042',
    sourceCohort: 'Framingham-Sim',
    modality: 'ecg',
    assessmentType: '12-Lead ECG Screen',
    dateIso: '2026-08-14T10:00:00Z',
    status: 'Flagged Review',
    riskTier: 'high',
    riskProbability: 0.205,
    ecgFinding: 'MI Suspected',
    ecgPresetId: 'ecg-ant-stemi',
    notes: 'Prior resting capture flagged anterior ST-T elevation.',
  },
  {
    id: 'act-14',
    patientId: 'pt-1045',
    subjectCode: 'CS-PT-1045',
    sourceCohort: 'Framingham-Sim',
    modality: 'ecg',
    assessmentType: '12-Lead ECG Screen',
    dateIso: '2026-06-11T14:20:00Z',
    status: 'Completed',
    riskTier: 'low',
    riskProbability: 0.018,
    ecgFinding: 'Normal Sinus',
    ecgPresetId: 'ecg-normal',
    notes: 'Routine research baseline 12-lead ECG.',
  },
];

export const DASHBOARD_TIME_SERIES: ActivityTimeBucket[] = [
  // 7d daily buckets
  { label: 'Nov 20', rangeKey: '7d', riskAssessments: 2, ecgAnalyses: 3, elevatedFlagged: 2, normCount: 1, miCount: 1, sttcCount: 1, cdCount: 1, hypCount: 0 },
  { label: 'Nov 21', rangeKey: '7d', riskAssessments: 4, ecgAnalyses: 2, elevatedFlagged: 1, normCount: 2, miCount: 0, sttcCount: 1, cdCount: 0, hypCount: 1 },
  { label: 'Nov 22', rangeKey: '7d', riskAssessments: 3, ecgAnalyses: 4, elevatedFlagged: 1, normCount: 2, miCount: 1, sttcCount: 1, cdCount: 2, hypCount: 0 },
  { label: 'Nov 23', rangeKey: '7d', riskAssessments: 5, ecgAnalyses: 5, elevatedFlagged: 3, normCount: 2, miCount: 2, sttcCount: 2, cdCount: 1, hypCount: 1 },
  { label: 'Nov 24', rangeKey: '7d', riskAssessments: 6, ecgAnalyses: 4, elevatedFlagged: 3, normCount: 1, miCount: 2, sttcCount: 1, cdCount: 1, hypCount: 1 },
  { label: 'Nov 25', rangeKey: '7d', riskAssessments: 5, ecgAnalyses: 6, elevatedFlagged: 3, normCount: 2, miCount: 2, sttcCount: 2, cdCount: 1, hypCount: 1 },
  { label: 'Nov 26', rangeKey: '7d', riskAssessments: 4, ecgAnalyses: 3, elevatedFlagged: 1, normCount: 2, miCount: 1, sttcCount: 0, cdCount: 1, hypCount: 0 },
  // 30d weekly buckets
  { label: 'Wk 1', rangeKey: '30d', riskAssessments: 12, ecgAnalyses: 10, elevatedFlagged: 5, normCount: 5, miCount: 2, sttcCount: 2, cdCount: 2, hypCount: 1 },
  { label: 'Wk 2', rangeKey: '30d', riskAssessments: 16, ecgAnalyses: 14, elevatedFlagged: 6, normCount: 6, miCount: 3, sttcCount: 3, cdCount: 3, hypCount: 2 },
  { label: 'Wk 3', rangeKey: '30d', riskAssessments: 19, ecgAnalyses: 18, elevatedFlagged: 8, normCount: 7, miCount: 4, sttcCount: 4, cdCount: 3, hypCount: 2 },
  { label: 'Wk 4', rangeKey: '30d', riskAssessments: 25, ecgAnalyses: 22, elevatedFlagged: 11, normCount: 9, miCount: 6, sttcCount: 5, cdCount: 4, hypCount: 3 },
  // 90d biweekly buckets
  { label: 'Sep 15', rangeKey: '90d', riskAssessments: 22, ecgAnalyses: 19, elevatedFlagged: 8, normCount: 8, miCount: 4, sttcCount: 4, cdCount: 3, hypCount: 2 },
  { label: 'Oct 01', rangeKey: '90d', riskAssessments: 28, ecgAnalyses: 24, elevatedFlagged: 10, normCount: 10, miCount: 5, sttcCount: 5, cdCount: 4, hypCount: 2 },
  { label: 'Oct 15', rangeKey: '90d', riskAssessments: 31, ecgAnalyses: 29, elevatedFlagged: 12, normCount: 11, miCount: 6, sttcCount: 6, cdCount: 5, hypCount: 3 },
  { label: 'Nov 01', rangeKey: '90d', riskAssessments: 38, ecgAnalyses: 34, elevatedFlagged: 15, normCount: 13, miCount: 8, sttcCount: 7, cdCount: 6, hypCount: 4 },
  { label: 'Nov 20', rangeKey: '90d', riskAssessments: 44, ecgAnalyses: 39, elevatedFlagged: 17, normCount: 15, miCount: 9, sttcCount: 8, cdCount: 7, hypCount: 4 },
  // 12m bimonthly buckets
  { label: 'Jan–Feb', rangeKey: '12m', riskAssessments: 48, ecgAnalyses: 42, elevatedFlagged: 16, normCount: 18, miCount: 9, sttcCount: 8, cdCount: 7, hypCount: 4 },
  { label: 'Mar–Apr', rangeKey: '12m', riskAssessments: 56, ecgAnalyses: 51, elevatedFlagged: 20, normCount: 21, miCount: 11, sttcCount: 10, cdCount: 8, hypCount: 5 },
  { label: 'May–Jun', rangeKey: '12m', riskAssessments: 64, ecgAnalyses: 58, elevatedFlagged: 23, normCount: 24, miCount: 12, sttcCount: 11, cdCount: 9, hypCount: 6 },
  { label: 'Jul–Aug', rangeKey: '12m', riskAssessments: 71, ecgAnalyses: 66, elevatedFlagged: 26, normCount: 26, miCount: 14, sttcCount: 13, cdCount: 10, hypCount: 6 },
  { label: 'Sep–Oct', rangeKey: '12m', riskAssessments: 82, ecgAnalyses: 74, elevatedFlagged: 31, normCount: 29, miCount: 16, sttcCount: 15, cdCount: 12, hypCount: 7 },
  { label: 'Nov', rangeKey: '12m', riskAssessments: 92, ecgAnalyses: 85, elevatedFlagged: 36, normCount: 33, miCount: 19, sttcCount: 17, cdCount: 14, hypCount: 8 },
];

export const RESEARCH_UPDATES: ResearchUpdateItem[] = [
  {
    id: 'ru-1',
    title: 'AHA PREVENT Race-Free Risk Alignment',
    category: 'Clinical Scores',
    dateLabel: 'Methodology v1.2',
    summary: 'Track A reference displays pair 10-yr CHD estimates alongside race-free PREVENT Total CVD baselines.',
  },
  {
    id: 'ru-2',
    title: 'PTB-XL Patient-Disjoint strat_fold Protocol',
    category: 'ECG Deep Learning',
    dateLabel: 'Benchmark Audit',
    summary: 'Enforces folds 1–8 train, 9 val, 10 test to mirror Strodthoff et al. xresnet1d101 (~0.929 macro-AUC).',
  },
  {
    id: 'ru-3',
    title: 'BioLINCC FHS Teaching License Guardrail',
    category: 'Dataset Governance',
    dateLabel: 'Compliance Active',
    summary: 'Full Framingham cohort access requires IRB + RMDA/DUA; teaching files restricted from publication.',
  },
];

export const ECG_PRESET_FIXTURES: EcgPresetFixture[] = [
  {
    id: 'ecg-normal',
    title: 'Normal Sinus Rhythm (PTB-XL Ref)',
    subtitle: '12-Lead Clinical 500 Hz • 10.0s Resting Capture',
    datasetOrigin: 'PTB-XL Style (12-Lead)',
    samplingRateHz: 500,
    durationSec: 10,
    leadNames: ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
    primaryFlags: ['NORM'],
    suggestedTerritory: 'No Acute Ischemic Territory',
    signalQuality: 'Good',
    intervals: {
      heartRateBpm: 68,
      prMs: 158,
      qrsMs: 88,
      qtMs: 396,
      qtcBazettMs: 421,
      qtcFridericiaMs: 412,
      sdnnMs: 44.2,
      rmssdMs: 32.8,
    },
    superclassProbs: { NORM: 0.94, MI: 0.02, STTC: 0.03, CD: 0.02, HYP: 0.01 },
    rPeakIndices: [220, 661, 1102, 1544, 1985, 2426, 2867, 3308, 3750, 4191, 4632],
    pattern: 'normal',
  },
  {
    id: 'ecg-ant-stemi',
    title: 'Acute Anterior STEMI Pattern',
    subtitle: '12-Lead Clinical 500 Hz • Anterior Precordial Elevation',
    datasetOrigin: 'PTB-XL Style (12-Lead)',
    samplingRateHz: 500,
    durationSec: 10,
    leadNames: ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
    primaryFlags: ['MI', 'STTC'],
    suggestedTerritory: 'Anterior Territory (V1–V4)',
    signalQuality: 'Good',
    intervals: {
      heartRateBpm: 88,
      prMs: 164,
      qrsMs: 98,
      qtMs: 382,
      qtcBazettMs: 462,
      qtcFridericiaMs: 433,
      sdnnMs: 26.1,
      rmssdMs: 17.4,
    },
    superclassProbs: { NORM: 0.04, MI: 0.91, STTC: 0.68, CD: 0.11, HYP: 0.08 },
    rPeakIndices: [180, 521, 862, 1203, 1544, 1885, 2226, 2567, 2908, 3249, 3590, 3931, 4272, 4613],
    pattern: 'anterior_stemi',
  },
  {
    id: 'ecg-inf-mi',
    title: 'Inferior Myocardial Infarction',
    subtitle: '12-Lead Clinical 500 Hz • II / III / aVF Elevation',
    datasetOrigin: 'PTB-XL Style (12-Lead)',
    samplingRateHz: 500,
    durationSec: 10,
    leadNames: ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
    primaryFlags: ['MI', 'STTC'],
    suggestedTerritory: 'Inferior Territory (II, III, aVF)',
    signalQuality: 'Baseline Drift',
    intervals: {
      heartRateBpm: 76,
      prMs: 176,
      qrsMs: 96,
      qtMs: 394,
      qtcBazettMs: 443,
      qtcFridericiaMs: 426,
      sdnnMs: 31.4,
      rmssdMs: 22.1,
    },
    superclassProbs: { NORM: 0.07, MI: 0.87, STTC: 0.59, CD: 0.14, HYP: 0.06 },
    rPeakIndices: [195, 590, 985, 1380, 1775, 2170, 2565, 2960, 3355, 3750, 4145, 4540],
    pattern: 'inferior_mi',
  },
  {
    id: 'ecg-lbbb',
    title: 'Left Bundle Branch Block (CD)',
    subtitle: '12-Lead Clinical 500 Hz • Prolonged QRS >120 ms',
    datasetOrigin: 'PTB-XL Style (12-Lead)',
    samplingRateHz: 500,
    durationSec: 10,
    leadNames: ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
    primaryFlags: ['CD', 'STTC'],
    suggestedTerritory: 'Intraventricular Conduction Delay',
    signalQuality: 'Good',
    intervals: {
      heartRateBpm: 72,
      prMs: 184,
      qrsMs: 138,
      qtMs: 416,
      qtcBazettMs: 455,
      qtcFridericiaMs: 442,
      sdnnMs: 36.8,
      rmssdMs: 25.0,
    },
    superclassProbs: { NORM: 0.05, MI: 0.18, STTC: 0.44, CD: 0.93, HYP: 0.21 },
    rPeakIndices: [210, 626, 1043, 1460, 1876, 2293, 2710, 3126, 3543, 3960, 4376],
    pattern: 'lbbb',
  },
  {
    id: 'ecg-pvc-holter',
    title: 'Ventricular Ectopy (MIT-BIH DS2 Ref)',
    subtitle: '2-Channel Holter 360 Hz • Frequent PVC Couplets',
    datasetOrigin: 'MIT-BIH Style (2-Lead Holter)',
    samplingRateHz: 360,
    durationSec: 10,
    leadNames: ['MLII', 'V1'],
    primaryFlags: ['CD'],
    suggestedTerritory: 'AAMI Class V Ectopy (Ventricular)',
    signalQuality: 'Good',
    intervals: {
      heartRateBpm: 84,
      prMs: 160,
      qrsMs: 114,
      qtMs: 388,
      qtcBazettMs: 459,
      qtcFridericiaMs: 433,
      sdnnMs: 71.5,
      rmssdMs: 58.2,
    },
    superclassProbs: { NORM: 0.22, MI: 0.09, STTC: 0.19, CD: 0.78, HYP: 0.05 },
    aamiBeatCounts: { N: 10, S: 0, V: 4, F: 0, Q: 0 },
    rPeakIndices: [140, 395, 610, 910, 1170, 1430, 1650, 1955, 2215, 2475, 2700, 3000, 3260, 3510],
    pattern: 'pvc_holter',
  },
];

function gaussian(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

/**
 * Synthesizes physiologically structured ECG waveforms for Stage 2 frontend preview.
 * Not real patient recordings; explicitly labeled as synthetic waveform fixtures.
 */
export function generateSyntheticEcgSignals(
  fixture: EcgPresetFixture,
  durationLimitSec?: number,
): EcgLeadSeries[] {
  const totalSec = durationLimitSec ?? fixture.durationSec;
  const nSamples = Math.floor(fixture.samplingRateHz * totalSec);
  const beatPeriodSec = 60 / fixture.intervals.heartRateBpm;

  const leadPolarity: Record<string, { qrs: number; t: number; stShift: number }> = {
    I: { qrs: 0.85, t: 0.22, stShift: 0 },
    II: { qrs: 1.15, t: 0.28, stShift: fixture.pattern === 'inferior_mi' ? 0.26 : 0 },
    III: { qrs: 0.45, t: 0.12, stShift: fixture.pattern === 'inferior_mi' ? 0.31 : 0 },
    aVR: { qrs: -0.95, t: -0.24, stShift: 0 },
    aVL: { qrs: 0.55, t: 0.14, stShift: fixture.pattern === 'inferior_mi' ? -0.14 : 0 },
    aVF: { qrs: 0.85, t: 0.20, stShift: fixture.pattern === 'inferior_mi' ? 0.29 : 0 },
    V1: { qrs: -0.55, t: -0.08, stShift: fixture.pattern === 'anterior_stemi' ? 0.24 : 0 },
    V2: { qrs: 0.25, t: 0.25, stShift: fixture.pattern === 'anterior_stemi' ? 0.38 : 0 },
    V3: { qrs: 0.75, t: 0.32, stShift: fixture.pattern === 'anterior_stemi' ? 0.41 : 0 },
    V4: { qrs: 1.15, t: 0.34, stShift: fixture.pattern === 'anterior_stemi' ? 0.28 : 0 },
    V5: { qrs: 1.05, t: 0.28, stShift: 0 },
    V6: { qrs: 0.88, t: 0.24, stShift: 0 },
    MLII: { qrs: 1.2, t: 0.28, stShift: 0 },
  };

  return fixture.leadNames.map((leadName, leadIdx) => {
    const profile = leadPolarity[leadName] ?? { qrs: 0.9, t: 0.25, stShift: 0 };
    const samplesMv = new Array<number>(nSamples);

    for (let i = 0; i < nSamples; i++) {
      const t = i / fixture.samplingRateHz;
      const beatIndex = Math.floor(t / beatPeriodSec);
      const localT = t % beatPeriodSec;
      const center = 0.28;

      const isPvcBeat =
        fixture.pattern === 'pvc_holter' && beatIndex % 3 === 2;
      const qrsWidth =
        fixture.pattern === 'lbbb' || isPvcBeat ? 0.032 : 0.013;
      const qrsSign = isPvcBeat ? -1.25 : 1;

      const pWave = isPvcBeat ? 0 : 0.13 * Math.sign(profile.qrs || 1) * gaussian(localT, center - 0.16, 0.024);
      const qDip = -0.14 * profile.qrs * gaussian(localT, center - 0.025, 0.008);
      const rPeak = profile.qrs * qrsSign * gaussian(localT, center, qrsWidth);
      const sDip = -0.22 * profile.qrs * gaussian(localT, center + 0.028, 0.011);
      const stElev = profile.stShift * gaussian(localT, center + 0.11, 0.055);
      const tWave =
        (isPvcBeat ? -0.35 : profile.t) * gaussian(localT, center + 0.24, 0.042);

      const drift =
        fixture.signalQuality === 'Baseline Drift'
          ? 0.08 * Math.sin(2 * Math.PI * 0.22 * t + leadIdx * 0.4)
          : 0.012 * Math.sin(2 * Math.PI * 0.18 * t);
      const microNoise =
        0.011 * Math.sin(2 * Math.PI * 60 * t + leadIdx) +
        0.008 * Math.cos(2 * Math.PI * 19.3 * t);

      samplesMv[i] = Number((pWave + qDip + rPeak + sDip + stElev + tWave + drift + microNoise).toFixed(4));
    }

    return { leadName, samplesMv };
  });
}

export function generateSaliencyEnvelope(
  fixture: EcgPresetFixture,
  nSamples: number,
): number[] {
  const beatPeriodSec = 60 / fixture.intervals.heartRateBpm;
  const weights = new Array<number>(nSamples);

  for (let i = 0; i < nSamples; i++) {
    const t = i / fixture.samplingRateHz;
    const localT = t % beatPeriodSec;
    const targetCenter =
      fixture.pattern === 'anterior_stemi' || fixture.pattern === 'inferior_mi'
        ? 0.39
        : 0.28;
    const focus = gaussian(localT, targetCenter, 0.048);
    weights[i] = Number(Math.min(1, Math.max(0.05, focus * 0.95)).toFixed(3));
  }

  return weights;
}

export const MODEL_BENCHMARKS: ModelBenchmark[] = [
  {
    id: 'xgb-risk-v1',
    name: 'XGBoost Tabular Risk (Stage 2 Sim)',
    track: 'Track A: Risk',
    architecture: 'Gradient Boosted Trees + Isotonic Calibration',
    dataset: 'Framingham Teaching + Synthetic Holdout Calibration',
    splitProtocol: 'Subject-Disjoint 5-Fold Stratified CV',
    auroc: 0.842,
    auprc: 0.468,
    brierScore: 0.104,
    ece: 0.024,
    macroF1: 0.742,
    provenanceNote: 'Stage 2 simulated benchmark profile aligned to Framingham baseline risk distributions.',
    rocCurve: [
      { fpr: 0, tpr: 0, baseline: 0 },
      { fpr: 0.05, tpr: 0.34, baseline: 0.05 },
      { fpr: 0.12, tpr: 0.56, baseline: 0.12 },
      { fpr: 0.22, tpr: 0.74, baseline: 0.22 },
      { fpr: 0.35, tpr: 0.85, baseline: 0.35 },
      { fpr: 0.55, tpr: 0.93, baseline: 0.55 },
      { fpr: 0.78, tpr: 0.98, baseline: 0.78 },
      { fpr: 1, tpr: 1, baseline: 1 },
    ],
    calibrationBins: [
      { meanPred: 0.04, observedFrac: 0.038 },
      { meanPred: 0.09, observedFrac: 0.095 },
      { meanPred: 0.15, observedFrac: 0.144 },
      { meanPred: 0.22, observedFrac: 0.231 },
      { meanPred: 0.31, observedFrac: 0.298 },
      { meanPred: 0.44, observedFrac: 0.425 },
    ],
    dcaCurve: [
      { threshold: 0.05, modelNetBenefit: 0.118, treatAll: 0.108, treatNone: 0 },
      { threshold: 0.1, modelNetBenefit: 0.094, treatAll: 0.056, treatNone: 0 },
      { threshold: 0.15, modelNetBenefit: 0.072, treatAll: -0.002, treatNone: 0 },
      { threshold: 0.2, modelNetBenefit: 0.054, treatAll: -0.064, treatNone: 0 },
      { threshold: 0.25, modelNetBenefit: 0.039, treatAll: -0.132, treatNone: 0 },
      { threshold: 0.3, modelNetBenefit: 0.025, treatAll: -0.214, treatNone: 0 },
    ],
  },
  {
    id: 'xresnet1d101-ptbxl',
    name: 'xresnet1d101 (PTB-XL Reference)',
    track: 'Track B: ECG',
    architecture: '1D Residual CNN (5-Superclass Multi-Label)',
    dataset: 'PTB-XL v1.0.3 (21,799 12-lead ECGs)',
    splitProtocol: 'Patient-Disjoint strat_fold (1–8 Train, 9 Val, 10 Test)',
    auroc: 0.929,
    auprc: 0.846,
    brierScore: 0.068,
    ece: 0.019,
    macroF1: 0.831,
    provenanceNote: 'Published reference benchmark range per Strodthoff et al. (2020/2021) ~0.929–0.934 macro-AUC.',
    rocCurve: [
      { fpr: 0, tpr: 0, baseline: 0 },
      { fpr: 0.03, tpr: 0.58, baseline: 0.03 },
      { fpr: 0.07, tpr: 0.77, baseline: 0.07 },
      { fpr: 0.14, tpr: 0.88, baseline: 0.14 },
      { fpr: 0.25, tpr: 0.94, baseline: 0.25 },
      { fpr: 0.45, tpr: 0.98, baseline: 0.45 },
      { fpr: 1, tpr: 1, baseline: 1 },
    ],
    calibrationBins: [
      { meanPred: 0.06, observedFrac: 0.054 },
      { meanPred: 0.18, observedFrac: 0.172 },
      { meanPred: 0.38, observedFrac: 0.395 },
      { meanPred: 0.62, observedFrac: 0.608 },
      { meanPred: 0.81, observedFrac: 0.824 },
      { meanPred: 0.94, observedFrac: 0.936 },
    ],
    dcaCurve: [
      { threshold: 0.05, modelNetBenefit: 0.226, treatAll: 0.201, treatNone: 0 },
      { threshold: 0.1, modelNetBenefit: 0.214, treatAll: 0.156, treatNone: 0 },
      { threshold: 0.2, modelNetBenefit: 0.192, treatAll: 0.052, treatNone: 0 },
      { threshold: 0.3, modelNetBenefit: 0.168, treatAll: -0.074, treatNone: 0 },
      { threshold: 0.4, modelNetBenefit: 0.141, treatAll: -0.228, treatNone: 0 },
      { threshold: 0.5, modelNetBenefit: 0.116, treatAll: -0.410, treatNone: 0 },
    ],
  },
];

export const DATASET_AUDITS: DatasetAuditRecord[] = [
  {
    id: 'ds-ptbxl',
    name: 'PTB-XL (v1.0.3)',
    modality: '12-Lead ECG (500/100 Hz, 10s)',
    scale: '21,799 ECGs • 18,869 Patients',
    target: '71 SCP-ECG / 5 Superclasses (NORM, MI, STTC, CD, HYP)',
    license: 'CC BY 4.0 (PhysioNet)',
    splitRule: 'strat_fold 1–8 Train, 9 Val, 10 Test',
    primaryRole: 'Track B Myocardial Infarction & Structural ECG Classification',
    keyLimitation: '10s snapshot misses paroxysmal arrhythmias; single Schiller device vendor.',
  },
  {
    id: 'ds-mitbih',
    name: 'MIT-BIH Arrhythmia Database',
    modality: '2-Channel Holter ECG (360 Hz, 30 min)',
    scale: '48 Excerpts • 47 Subjects • ~110k Beats',
    target: 'ANSI/AAMI EC57 (N, S, V, F, Q)',
    license: 'ODbL v1.0 (PhysioNet)',
    splitRule: 'de Chazal DS1/DS2 (22 vs 22; paced excluded)',
    primaryRole: 'Track B Beat-Level Arrhythmia Detection',
    keyLimitation: 'Only 2 Holter leads; severe S/F class imbalance; small 47-subject base.',
  },
  {
    id: 'ds-framingham',
    name: 'Framingham Heart Study (FHS)',
    modality: 'Prospective Clinical Tabular Cohort',
    scale: 'BioLINCC Teaching: 4,434 pts (11,627 exams); Public CSV: 4,240 rows',
    target: '10-Year Incident CHD (TenYearCHD)',
    license: 'Full: IRB + DUA; BioLINCC Teaching: Non-publication',
    splitRule: 'Subject-level longitudinal / baseline split',
    primaryRole: 'Track A 10-Year Incident CHD Modeling',
    keyLimitation: 'Mid-20th century non-Hispanic white cohort; 4,240 CSV lacks HDL-C.',
  },
  {
    id: 'ds-cvd70k',
    name: 'Cardiovascular Disease (Kaggle sulianova)',
    modality: 'Cross-Sectional Exam Tabular',
    scale: '70,000 Records • 11 Predictors',
    target: 'Binary CVD Presence (cardio)',
    license: 'Unknown / Unspecified Upstream License',
    splitRule: 'Deduplicated stratified CV after BP outlier filtering',
    primaryRole: 'Track A High-Volume Cross-Sectional Screening Prototype',
    keyLimitation: 'Extreme BP/anthropometric outliers; coarse 3-level ordinal lipids/glucose.',
  },
  {
    id: 'ds-uci',
    name: 'UCI Heart Disease (4-Site)',
    modality: 'Clinical + Exercise Stress Tabular',
    scale: '920 Total (303 Cleveland; 297 Complete)',
    target: 'Angiographic CAD Narrowing (num 0 vs 1–4)',
    license: 'CC BY 4.0',
    splitRule: 'Deduplicated cross-site holdout',
    primaryRole: 'Track A Referred Angiographic CAD Benchmark',
    keyLimitation: 'Referral spectrum bias; ca & thal missing heavily outside Cleveland.',
  },
];
