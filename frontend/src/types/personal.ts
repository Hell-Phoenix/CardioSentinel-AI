export type PersonalGoalFocus =
  | 'stay_proactive'
  | 'blood_pressure_balance'
  | 'fitness_stamina'
  | 'prepare_doctor_visit';

export type TrackerMetricType =
  | 'blood_pressure'
  | 'heart_rate'
  | 'weight'
  | 'blood_glucose'
  | 'sleep'
  | 'activity';

export type SharePermissionDuration = '7_days' | '30_days' | 'ongoing';

export type ShareStatus = 'active' | 'revoked' | 'expired';

export type PersonalEcgSignalQuality =
  | 'Clean Contact'
  | 'Light Motion Noise'
  | 'Noisy Baseline';

export interface PersonalProfile {
  displayName: string;
  handleLabel: string;
  ageYears: number;
  biologicalSex: 'female' | 'male';
  heightCm: number;
  weightKg: number;
  goalFocus: PersonalGoalFocus;
  preferredUnits: 'us' | 'metric';
  // Health history & existing factors
  hasHypertension: boolean;
  onBpMeds: boolean;
  hasHighCholesterol: boolean;
  hasDiabetes: boolean;
  smokingStatus: 'never' | 'former' | 'current';
  familyEarlyHeartHistory: 'none' | 'yes' | 'unsure';
  // Lifestyle questionnaire
  weeklyExerciseMins: number;
  avgSleepHours: number;
  dietStyle: 'mediterranean' | 'balanced' | 'convenience';
  // Known optional lab snapshot
  totalCholMgDl: number | null;
  hdlCholMgDl: number | null;
  fastingGlucoseMgDl: number | null;
  // Consent & onboarding state
  consentLocalStorage: boolean;
  consentEducationalInsights: boolean;
  consentDoctorSharingDefaultOff: boolean;
  onboardingCompleted: boolean;
  onboardingStep: number;
  onboardedAtIso: string | null;
}

export interface HealthTrackerEntry {
  id: string;
  metric: TrackerMetricType;
  recordedAtIso: string;
  // Specific numeric payload depending on metric
  systolicBp?: number;
  diastolicBp?: number;
  heartRateBpm?: number;
  weightKg?: number;
  bloodGlucoseMgDl?: number;
  glucoseContext?: 'fasting' | 'post_meal' | 'random';
  sleepHours?: number;
  sleepRestfulness?: 'rested' | 'fair' | 'tired';
  activityMinutes?: number;
  activityLabel?: string;
  notes?: string;
  isSynthetic?: boolean;
}

export interface PersonalReminder {
  id: string;
  title: string;
  cadenceLabel: string;
  category: 'measurement' | 'habit' | 'follow_up';
  completedToday: boolean;
}

export interface PersonalEcgRecording {
  id: string;
  title: string;
  sourceDeviceLabel: string;
  recordedAtIso: string;
  durationSec: number;
  samplingRateHz: number;
  heartRateBpm: number;
  signalQuality: PersonalEcgSignalQuality;
  summaryClassification: 'Normal Sinus Rhythm' | 'Sinus + Motion Artifact' | 'Occasional Extra Beats (Demo)' | 'Custom CSV Strip';
  educationalExplanation: string;
  leadName: string;
  samplesMv: number[];
  isSynthetic: boolean;
}

export interface PersonalRiskAssessmentRecord {
  id: string;
  createdAtIso: string;
  modelProfileId: string;
  modelLabel: string;
  supportedEndpoint: boolean;
  estimatedPct: number | null;
  horizonLabel: string;
  inputsSummary: {
    ageYears: number;
    systolicBp: number;
    diastolicBp: number;
    totalCholMgDl: number | null;
    hdlCholMgDl: number | null;
    fastingGlucoseMgDl: number | null;
    weeklyExerciseMins: number;
    smokingStatus: 'never' | 'former' | 'current';
    hasDiabetes: boolean;
    familyEarlyHeartHistory: 'none' | 'yes' | 'unsure';
  };
  completenessPct: number;
  missingFields: string[];
  topFactors: Array<{
    label: string;
    effect: 'protective' | 'elevating' | 'neutral';
    detail: string;
  }>;
  followUpTopics: string[];
}

export interface DoctorShareGrant {
  id: string;
  clinicianName: string;
  clinicLabel: string;
  visitPurpose: string;
  includedScopes: Array<
    'risk_summary' | 'bp_hr_trends' | 'ecg_checks' | 'lifestyle_sleep' | 'health_history'
  >;
  durationType: SharePermissionDuration;
  createdAtIso: string;
  expiresAtIso: string | null;
  status: ShareStatus;
  accessCode: string;
}

export interface ShareAuditEvent {
  id: string;
  grantId: string;
  clinicianName: string;
  action: 'granted' | 'report_prepared' | 'revoked';
  timestampIso: string;
  detail: string;
}

export interface PersonalMilestone {
  id: string;
  title: string;
  description: string;
  achievedAtIso: string;
  badgeLabel: string;
}
