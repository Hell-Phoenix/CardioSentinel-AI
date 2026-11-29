import {
  DASHBOARD_TIME_SERIES,
  DATASET_AUDITS,
  ECG_PRESET_FIXTURES,
  INITIAL_ACTIVITY_RECORDS,
  MOCK_PATIENTS,
  generateSyntheticEcgSignals,
} from '@/data/mockData';
import {
  DEFAULT_PERSONAL_PROFILE,
  INITIAL_PERSONAL_ASSESSMENTS,
  INITIAL_PERSONAL_ECGS,
  INITIAL_PERSONAL_REMINDERS,
  INITIAL_TRACKER_ENTRIES,
} from '@/data/personalMockData';
import { computeBmi, computeFraminghamLikeRisk } from '@/lib/utils';

export type DemoVariantId = 'current' | 'unslopped' | 'editorial';
export type DemoScreenId = 'landing' | 'overview' | 'personal';

export const DEMO_VARIANTS: Array<{
  id: DemoVariantId;
  label: string;
}> = [
  { id: 'current', label: 'Current' },
  { id: 'unslopped', label: 'Unslopped' },
  { id: 'editorial', label: 'Editorial Light' },
];

export const DEMO_SCREENS: Array<{
  id: DemoScreenId;
  label: string;
}> = [
  { id: 'landing', label: 'Landing' },
  { id: 'overview', label: 'Clinical Overview' },
  { id: 'personal', label: 'Personal Dashboard' },
];

export interface HeroPhenotype {
  id: 'low' | 'mod' | 'high';
  shortLabel: string;
  label: string;
  age: number;
  sex: 'male' | 'female';
  sbp: number;
  dbp: number;
  chol: number;
  hdl: number;
  smoker: boolean;
  diabetes: boolean;
  ecgId: string;
}

export const HERO_PHENOTYPES: HeroPhenotype[] = [
  {
    id: 'low',
    shortLabel: 'Low risk',
    label: 'Low risk baseline',
    age: 38,
    sex: 'female',
    sbp: 114,
    dbp: 72,
    chol: 174,
    hdl: 62,
    smoker: false,
    diabetes: false,
    ecgId: 'ecg-normal',
  },
  {
    id: 'mod',
    shortLabel: 'Metabolic',
    label: 'Metabolic syndrome',
    age: 54,
    sex: 'male',
    sbp: 138,
    dbp: 86,
    chol: 224,
    hdl: 41,
    smoker: false,
    diabetes: true,
    ecgId: 'ecg-lbbb',
  },
  {
    id: 'high',
    shortLabel: 'Acute',
    label: 'Acute coronary risk',
    age: 64,
    sex: 'male',
    sbp: 162,
    dbp: 94,
    chol: 256,
    hdl: 36,
    smoker: true,
    diabetes: true,
    ecgId: 'ecg-ant-stemi',
  },
];

export function getHeroTelemetry(phenotypeId: HeroPhenotype['id']) {
  const preset = HERO_PHENOTYPES.find((p) => p.id === phenotypeId) ?? HERO_PHENOTYPES[2];
  const risk = computeFraminghamLikeRisk({
    ageYears: preset.age,
    biologicalSex: preset.sex,
    totalCholMgDl: preset.chol,
    hdlCholMgDl: preset.hdl,
    systolicBp: preset.sbp,
    onBpMeds: preset.sbp >= 140,
    isSmoker: preset.smoker,
    hasDiabetes: preset.diabetes,
  });
  const fixture =
    ECG_PRESET_FIXTURES.find((f) => f.id === preset.ecgId) ?? ECG_PRESET_FIXTURES[0];
  const leads = generateSyntheticEcgSignals(fixture, 3.2);
  const v3 = leads.find((l) => l.leadName === 'V3') ?? leads[0];

  return {
    preset,
    riskPct: Number((risk * 100).toFixed(1)),
    riskRatio: risk,
    fixture,
    leadName: v3.leadName,
    samples: v3.samplesMv,
  };
}

export function getClinicalDemoData(rangeKey: '7d' | '30d' | '90d' = '30d') {
  const timeSeries = DASHBOARD_TIME_SERIES.filter((b) => b.rangeKey === rangeKey);
  const totalRisk = timeSeries.reduce((acc, b) => acc + b.riskAssessments, 0);
  const totalEcg = timeSeries.reduce((acc, b) => acc + b.ecgAnalyses, 0);
  const totalElevated = timeSeries.reduce((acc, b) => acc + b.elevatedFlagged, 0);

  const riskDist = [
    { tier: 'Low (<5%)', count: MOCK_PATIENTS.filter((p) => p.riskTier === 'low').length },
    {
      tier: 'Borderline',
      count: MOCK_PATIENTS.filter((p) => p.riskTier === 'borderline').length,
    },
    {
      tier: 'Intermediate',
      count: MOCK_PATIENTS.filter((p) => p.riskTier === 'intermediate').length,
    },
    { tier: 'High (≥20%)', count: MOCK_PATIENTS.filter((p) => p.riskTier === 'high').length },
  ];

  const featuredFixture = ECG_PRESET_FIXTURES[1];
  const featuredLead = generateSyntheticEcgSignals(featuredFixture, 3.0)[7];

  return {
    timeSeries,
    kpi: {
      totalPatients: MOCK_PATIENTS.length,
      totalRisk,
      totalEcg,
      totalElevated,
      elevatedShare: ((totalElevated / Math.max(1, totalRisk + totalEcg)) * 100).toFixed(1),
    },
    riskDist,
    recentRecords: INITIAL_ACTIVITY_RECORDS.slice(0, 6),
    featuredFixture,
    featuredEcgSamples: featuredLead?.samplesMv ?? [],
    datasets: DATASET_AUDITS,
  };
}

export function getPersonalDemoData() {
  const bpEntries = INITIAL_TRACKER_ENTRIES.filter((e) => e.metric === 'blood_pressure')
    .slice(0, 7)
    .reverse()
    .map((e) => ({
      date: new Date(e.recordedAtIso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      systolic: e.systolicBp ?? 120,
      diastolic: e.diastolicBp ?? 78,
    }));

  const latestBp = INITIAL_TRACKER_ENTRIES.find((e) => e.metric === 'blood_pressure');
  const latestHr = INITIAL_TRACKER_ENTRIES.find((e) => e.metric === 'heart_rate');
  const latestWt = INITIAL_TRACKER_ENTRIES.find((e) => e.metric === 'weight');
  const weightKg = latestWt?.weightKg ?? DEFAULT_PERSONAL_PROFILE.weightKg;
  const bmi = computeBmi(DEFAULT_PERSONAL_PROFILE.heightCm, weightKg);

  return {
    profile: DEFAULT_PERSONAL_PROFILE,
    latestBp,
    latestHr,
    weightKg,
    bmi,
    bpTrend: bpEntries,
    latestAssessment: INITIAL_PERSONAL_ASSESSMENTS[0],
    latestEcg: INITIAL_PERSONAL_ECGS[0],
    reminders: INITIAL_PERSONAL_REMINDERS,
  };
}
