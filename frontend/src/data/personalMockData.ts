import type {
  DoctorShareGrant,
  HealthTrackerEntry,
  PersonalEcgRecording,
  PersonalMilestone,
  PersonalProfile,
  PersonalReminder,
  PersonalRiskAssessmentRecord,
  ShareAuditEvent,
} from '@/types/personal';

export const DEFAULT_PERSONAL_PROFILE: PersonalProfile = {
  displayName: 'Maya Lin',
  handleLabel: 'Demo Member • Personal Sanctuary',
  ageYears: 42,
  biologicalSex: 'female',
  heightCm: 166,
  weightKg: 65.4,
  goalFocus: 'stay_proactive',
  preferredUnits: 'us',
  hasHypertension: false,
  onBpMeds: false,
  hasHighCholesterol: false,
  hasDiabetes: false,
  smokingStatus: 'never',
  familyEarlyHeartHistory: 'none',
  weeklyExerciseMins: 145,
  avgSleepHours: 7.4,
  dietStyle: 'mediterranean',
  totalCholMgDl: 188,
  hdlCholMgDl: 58,
  fastingGlucoseMgDl: 92,
  consentLocalStorage: true,
  consentEducationalInsights: true,
  consentDoctorSharingDefaultOff: true,
  onboardingCompleted: true,
  onboardingStep: 0,
  onboardedAtIso: '2026-11-10T09:00:00Z',
};

function buildPersonalSineEcg(
  hrBpm: number,
  samplingRateHz: number,
  durationSec: number,
  opts?: { noiseAmp?: number; pvcEveryNth?: number; stBias?: number },
): number[] {
  const n = Math.floor(samplingRateHz * durationSec);
  const beatPeriod = 60 / hrBpm;
  const out = new Array<number>(n);
  const gauss = (x: number, mu: number, sigma: number) =>
    Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));

  for (let i = 0; i < n; i++) {
    const t = i / samplingRateHz;
    const beatIdx = Math.floor(t / beatPeriod);
    const localT = t % beatPeriod;
    const c = 0.28;
    const isPvc = Boolean(opts?.pvcEveryNth && beatIdx % opts.pvcEveryNth === opts.pvcEveryNth - 1);
    const qrsW = isPvc ? 0.028 : 0.013;
    const qrsA = isPvc ? -1.1 : 1.05;

    const p = isPvc ? 0 : 0.12 * gauss(localT, c - 0.15, 0.023);
    const q = -0.11 * gauss(localT, c - 0.022, 0.008);
    const r = qrsA * gauss(localT, c, qrsW);
    const s = -0.18 * gauss(localT, c + 0.026, 0.01);
    const st = (opts?.stBias ?? 0) * gauss(localT, c + 0.11, 0.05);
    const tW = (isPvc ? -0.28 : 0.24) * gauss(localT, c + 0.23, 0.04);
    const noise =
      (opts?.noiseAmp ?? 0.014) *
      (Math.sin(2 * Math.PI * 0.45 * t) * 1.4 + Math.sin(2 * Math.PI * 19 * t) * 0.4);
    out[i] = Number((p + q + r + s + st + tW + noise).toFixed(4));
  }
  return out;
}

export const INITIAL_TRACKER_ENTRIES: HealthTrackerEntry[] = [
  {
    id: 'trk-bp-1',
    metric: 'blood_pressure',
    recordedAtIso: '2026-11-26T08:15:00Z',
    systolicBp: 118,
    diastolicBp: 76,
    notes: 'Morning seated check before coffee (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-bp-2',
    metric: 'blood_pressure',
    recordedAtIso: '2026-11-24T08:25:00Z',
    systolicBp: 121,
    diastolicBp: 78,
    notes: 'Resting morning reading (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-bp-3',
    metric: 'blood_pressure',
    recordedAtIso: '2026-11-20T08:10:00Z',
    systolicBp: 124,
    diastolicBp: 80,
    notes: 'Weekday morning reading (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-bp-4',
    metric: 'blood_pressure',
    recordedAtIso: '2026-11-15T08:40:00Z',
    systolicBp: 126,
    diastolicBp: 81,
    notes: 'Mid-month check-in (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-hr-1',
    metric: 'heart_rate',
    recordedAtIso: '2026-11-26T08:16:00Z',
    heartRateBpm: 64,
    notes: 'Seated morning resting pulse (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-hr-2',
    metric: 'heart_rate',
    recordedAtIso: '2026-11-23T08:20:00Z',
    heartRateBpm: 66,
    notes: 'Morning pulse check (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-hr-3',
    metric: 'heart_rate',
    recordedAtIso: '2026-11-18T08:05:00Z',
    heartRateBpm: 68,
    notes: 'Post-rest morning rate (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-wt-1',
    metric: 'weight',
    recordedAtIso: '2026-11-26T07:50:00Z',
    weightKg: 65.4,
    notes: 'Morning scale check (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-wt-2',
    metric: 'weight',
    recordedAtIso: '2026-11-19T07:55:00Z',
    weightKg: 65.8,
    notes: 'Weekly check-in (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-wt-3',
    metric: 'weight',
    recordedAtIso: '2026-11-12T08:00:00Z',
    weightKg: 66.2,
    notes: 'Baseline weight (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-gl-1',
    metric: 'blood_glucose',
    recordedAtIso: '2026-11-25T07:45:00Z',
    bloodGlucoseMgDl: 91,
    glucoseContext: 'fasting',
    notes: 'Fasting morning check (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-gl-2',
    metric: 'blood_glucose',
    recordedAtIso: '2026-11-18T07:50:00Z',
    bloodGlucoseMgDl: 94,
    glucoseContext: 'fasting',
    notes: 'Fasting fingerstick demo (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-sl-1',
    metric: 'sleep',
    recordedAtIso: '2026-11-26T07:10:00Z',
    sleepHours: 7.6,
    sleepRestfulness: 'rested',
    notes: 'Uninterrupted sleep window (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-sl-2',
    metric: 'sleep',
    recordedAtIso: '2026-11-25T07:15:00Z',
    sleepHours: 7.2,
    sleepRestfulness: 'rested',
    notes: 'Good evening wind-down (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-sl-3',
    metric: 'sleep',
    recordedAtIso: '2026-11-24T07:05:00Z',
    sleepHours: 6.8,
    sleepRestfulness: 'fair',
    notes: 'Slightly later bedtime (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-ac-1',
    metric: 'activity',
    recordedAtIso: '2026-11-25T18:30:00Z',
    activityMinutes: 42,
    activityLabel: 'Brisk Neighborhood Walk',
    notes: 'Zone-2 comfortable pace (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-ac-2',
    metric: 'activity',
    recordedAtIso: '2026-11-23T17:45:00Z',
    activityMinutes: 35,
    activityLabel: 'Stationary Cycling',
    notes: 'Moderate aerobic session (synthetic)',
    isSynthetic: true,
  },
  {
    id: 'trk-ac-3',
    metric: 'activity',
    recordedAtIso: '2026-11-21T10:15:00Z',
    activityMinutes: 50,
    activityLabel: 'Trail Walk & Mobility',
    notes: 'Weekend outdoor session (synthetic)',
    isSynthetic: true,
  },
];

export const INITIAL_PERSONAL_REMINDERS: PersonalReminder[] = [
  {
    id: 'rem-1',
    title: 'Morning blood pressure reading (seated 5 mins quietly)',
    cadenceLabel: 'Every morning',
    category: 'measurement',
    completedToday: true,
  },
  {
    id: 'rem-2',
    title: 'Log 30+ minutes of brisk walking or aerobic movement',
    cadenceLabel: 'Weekly goal: 145 / 150 min',
    category: 'habit',
    completedToday: false,
  },
  {
    id: 'rem-3',
    title: 'Evening 30-second resting single-lead ECG check',
    cadenceLabel: '2x per week',
    category: 'measurement',
    completedToday: false,
  },
  {
    id: 'rem-4',
    title: 'Bring lipid summary questions to upcoming primary care checkup',
    cadenceLabel: 'Before next visit',
    category: 'follow_up',
    completedToday: false,
  },
];

export const INITIAL_PERSONAL_ECGS: PersonalEcgRecording[] = [
  {
    id: 'pecg-1',
    title: 'Resting Morning Check — Normal Sinus',
    sourceDeviceLabel: 'Simulated 1-Lead Wearable Wrist Strip',
    recordedAtIso: '2026-11-26T08:18:00Z',
    durationSec: 6.0,
    samplingRateHz: 250,
    heartRateBpm: 65,
    signalQuality: 'Clean Contact',
    summaryClassification: 'Normal Sinus Rhythm',
    educationalExplanation:
      'Steady spacing between heartbeats (R-R intervals) with visible P-waves before each heartbeat cycle. This pattern represents typical resting sinus rhythm in a synthetic demonstration trace.',
    leadName: 'Lead I (Wearable)',
    samplesMv: buildPersonalSineEcg(65, 250, 6.0, { noiseAmp: 0.01 }),
    isSynthetic: true,
  },
  {
    id: 'pecg-2',
    title: 'Post-Walk Check — Mild Motion Noise',
    sourceDeviceLabel: 'Simulated Portable Fingerpad Sensor',
    recordedAtIso: '2026-11-24T18:52:00Z',
    durationSec: 6.0,
    samplingRateHz: 250,
    heartRateBpm: 78,
    signalQuality: 'Light Motion Noise',
    summaryClassification: 'Sinus + Motion Artifact',
    educationalExplanation:
      'Heartbeats remain regular at 78 bpm, with gentle low-frequency baseline sway caused by slight finger movement during measurement. Resting hands calmly on a table typically produces a cleaner trace.',
    leadName: 'Lead I (Portable)',
    samplesMv: buildPersonalSineEcg(78, 250, 6.0, { noiseAmp: 0.055 }),
    isSynthetic: true,
  },
  {
    id: 'pecg-3',
    title: 'Extra-Beat Educational Pattern (PVC Sample)',
    sourceDeviceLabel: 'Educational Rhythm Library (Synthetic)',
    recordedAtIso: '2026-11-19T20:10:00Z',
    durationSec: 6.0,
    samplingRateHz: 250,
    heartRateBpm: 72,
    signalQuality: 'Clean Contact',
    summaryClassification: 'Occasional Extra Beats (Demo)',
    educationalExplanation:
      'Demonstrates how a single early beat (premature ventricular beat) looks wider followed by a brief pause. Occasional extra beats are often harmless, though frequent palpitations or dizziness should be discussed with a physician.',
    leadName: 'Lead I (Demo Library)',
    samplesMv: buildPersonalSineEcg(72, 250, 6.0, { noiseAmp: 0.012, pvcEveryNth: 4 }),
    isSynthetic: true,
  },
];

export const INITIAL_PERSONAL_ASSESSMENTS: PersonalRiskAssessmentRecord[] = [
  {
    id: 'prisk-1',
    createdAtIso: '2026-11-26T08:30:00Z',
    modelProfileId: '10yr_chd_personal',
    modelLabel: '10-Year Heart Health Profile (Framingham-Aligned Demo)',
    supportedEndpoint: true,
    estimatedPct: 3.1,
    horizonLabel: '10-Year Outlook',
    inputsSummary: {
      ageYears: 42,
      systolicBp: 118,
      diastolicBp: 76,
      totalCholMgDl: 188,
      hdlCholMgDl: 58,
      fastingGlucoseMgDl: 91,
      weeklyExerciseMins: 145,
      smokingStatus: 'never',
      hasDiabetes: false,
      familyEarlyHeartHistory: 'none',
    },
    completenessPct: 100,
    missingFields: [],
    topFactors: [
      {
        label: 'Smoke-free lifestyle',
        effect: 'protective',
        detail: 'Never smoking keeps vascular risk baseline lower.',
      },
      {
        label: 'Favorable HDL ("good") cholesterol (58 mg/dL)',
        effect: 'protective',
        detail: 'Higher HDL tends to associate with reduced population risk.',
      },
      {
        label: 'Resting Blood Pressure (118/76 mmHg)',
        effect: 'protective',
        detail: 'Within typical calm resting adult reference range.',
      },
    ],
    followUpTopics: [
      'Share your recent morning BP average (120/78 mmHg) at your routine checkup.',
      'Confirm whether fasting lipid monitoring remains on schedule every 4–5 years.',
    ],
  },
];

export const INITIAL_DOCTOR_SHARES: DoctorShareGrant[] = [
  {
    id: 'shr-1',
    clinicianName: 'Dr. Sarah Chen, MD',
    clinicLabel: 'Harborview Primary Care (Demo)',
    visitPurpose: 'Annual Preventive Wellness Checkup',
    includedScopes: ['risk_summary', 'bp_hr_trends', 'lifestyle_sleep'],
    durationType: '30_days',
    createdAtIso: '2026-11-20T14:15:00Z',
    expiresAtIso: '2026-12-20T14:15:00Z',
    status: 'active',
    accessCode: 'CS-7842-ML',
  },
];

export const INITIAL_SHARE_AUDIT: ShareAuditEvent[] = [
  {
    id: 'aud-1',
    grantId: 'shr-1',
    clinicianName: 'Dr. Sarah Chen, MD',
    action: 'granted',
    timestampIso: '2026-11-20T14:15:00Z',
    detail: 'Granted 30-day preview access to Risk Summary, BP/HR Trends, and Lifestyle Summary (Local Demo).',
  },
];

export const INITIAL_MILESTONES: PersonalMilestone[] = [
  {
    id: 'mls-1',
    title: 'Calm Morning BP Habit',
    description: 'Recorded 4 seated morning blood pressure entries this month.',
    achievedAtIso: '2026-11-26T08:20:00Z',
    badgeLabel: 'Tracking Habit',
  },
  {
    id: 'mls-2',
    title: 'Baseline Heart Profile Set',
    description: 'Completed personal onboarding & 10-year educational reflection.',
    achievedAtIso: '2026-11-10T09:10:00Z',
    badgeLabel: 'Onboarding',
  },
];

export const PLAIN_ENGLISH_GLOSSARY: Record<
  string,
  { term: string; shortSummary: string; everydayContext: string }
> = {
  systolic_bp: {
    term: 'Systolic Blood Pressure (Top Number)',
    shortSummary: 'Pressure inside arteries while your heart pumps.',
    everydayContext: 'A calm resting reading under 120 mmHg is generally viewed as typical.',
  },
  diastolic_bp: {
    term: 'Diastolic Blood Pressure (Bottom Number)',
    shortSummary: 'Pressure inside arteries between beats while the heart relaxes.',
    everydayContext: 'Measured alongside systolic pressure during seated quiet rest.',
  },
  hdl_chol: {
    term: 'HDL ("Helpful" / Good) Cholesterol',
    shortSummary: 'Lipoproteins that help carry excess cholesterol back to the liver.',
    everydayContext: 'Higher HDL readings typically correlate with favorable population profiles.',
  },
  total_chol: {
    term: 'Total Blood Cholesterol',
    shortSummary: 'Combined count of LDL, HDL, and part of triglycerides in blood.',
    everydayContext: 'Interpreted together with HDL, blood pressure, and smoking status—never alone.',
  },
  fasting_glucose: {
    term: 'Fasting Blood Sugar (Glucose)',
    shortSummary: 'Blood sugar level after at least 8 hours with no calories.',
    everydayContext: 'Helps reflect metabolic health alongside sleep and physical movement.',
  },
  ecg_rhythm: {
    term: 'Resting Single-Lead ECG Strip',
    shortSummary: 'A 30-second electrical snapshot showing heartbeat timing and regularity.',
    everydayContext:
      'Great for spotting rhythm regularity or extra beats; it is NOT a full hospital 12-lead scan and cannot rule out heart attacks.',
  },
};

export const HEART_RISK_EDUCATION_CARDS = [
  {
    id: 'edu-bp',
    title: 'Blood Pressure Over Time Matters Most',
    summary: 'Single elevated readings happen after coffee, stress, or hurrying.',
    detail:
      'Tracking calm seated readings across multiple mornings gives your clinician much clearer context than a single reading at a busy clinic.',
  },
  {
    id: 'edu-lipids',
    title: 'Cholesterol Balance vs. Single Numbers',
    summary: 'Total cholesterol pairs with HDL and non-HDL balance.',
    detail:
      'Preventive tools evaluate your overall health picture (blood pressure, lipids, smoking, age, activity) rather than reacting to one isolated lab number.',
  },
  {
    id: 'edu-movement',
    title: 'Movement & Sleep Support Vascular Resilience',
    summary: 'Around 150 minutes of weekly moderate activity supports resting pulse and mood.',
    detail:
      'Consistent sleep of 7–9 hours and everyday brisk walking gently lower resting heart rate trends for many adults.',
  },
  {
    id: 'edu-glucose',
    title: 'Metabolic & Blood Sugar Awareness',
    summary: 'Steady fasting glucose pairs closely with long-term arterial health.',
    detail:
      'Routine annual labs help confirm trends accurately; home fingerstick readings provide helpful context between visits.',
  },
];
