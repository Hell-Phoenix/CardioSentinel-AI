import { z } from 'zod';

/**
 * Shared physiological reference bounds used across both the Personal Tracker
 * and the Clinical Cardiovascular Assessment form.
 */
export const PHYSIOLOGICAL_BOUNDS = {
  ageYears: { min: 18, max: 100, unit: 'yrs', label: 'Age' },
  systolicBp: { min: 60, max: 260, unit: 'mmHg', label: 'Systolic BP' },
  clinicalSystolicBp: { min: 70, max: 260, unit: 'mmHg', label: 'Systolic BP' },
  diastolicBp: { min: 35, max: 150, unit: 'mmHg', label: 'Diastolic BP' },
  clinicalDiastolicBp: { min: 40, max: 150, unit: 'mmHg', label: 'Diastolic BP' },
  heartRateBpm: { min: 30, max: 220, unit: 'bpm', label: 'Heart rate' },
  clinicalHeartRateBpm: { min: 35, max: 200, unit: 'bpm', label: 'Heart rate' },
  heightCm: { min: 110, max: 230, unit: 'cm', label: 'Height' },
  weightKg: { min: 25, max: 300, unit: 'kg', label: 'Weight' },
  clinicalWeightKg: { min: 30, max: 250, unit: 'kg', label: 'Weight' },
  totalCholMgDl: { min: 80, max: 500, unit: 'mg/dL', label: 'Total Chol' },
  ldlCholMgDl: { min: 30, max: 350, unit: 'mg/dL', label: 'LDL-C' },
  hdlCholMgDl: { min: 15, max: 130, unit: 'mg/dL', label: 'HDL-C' },
  triglyceridesMgDl: { min: 30, max: 1200, unit: 'mg/dL', label: 'Triglycerides' },
  bloodGlucoseMgDl: { min: 35, max: 500, unit: 'mg/dL', label: 'Blood glucose' },
  clinicalGlucoseMgDl: { min: 45, max: 500, unit: 'mg/dL', label: 'Fasting glucose' },
  hba1cPct: { min: 3.5, max: 15.0, unit: '%', label: 'HbA1c' },
  sleepHours: { min: 0.5, max: 18, unit: 'hrs', label: 'Sleep duration' },
  clinicalSleepHours: { min: 3, max: 14, unit: 'hrs/night', label: 'Sleep' },
  activityMinutes: { min: 1, max: 480, unit: 'min', label: 'Activity duration' },
  weeklyActiveMinutes: { min: 0, max: 1200, unit: 'min/wk', label: 'Weekly minutes' },
  cigarettesPerDay: { min: 0, max: 80, unit: 'cig/day', label: 'Cigarettes per day' },
} as const;

export function parseNumericFieldInput(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === '') return Number.NaN;
  return Number(trimmed);
}

export function boundedPhysiologicalNumber(
  spec: { min: number; max: number; unit: string; label: string },
  requiredMessage?: string,
) {
  const rangeMessage = `${spec.label} must be ${spec.min}–${spec.max} ${spec.unit}.`;
  return z
    .number({ error: requiredMessage ?? `Enter numeric ${spec.label.toLowerCase()}.` })
    .refine((v) => Number.isFinite(v), {
      message: requiredMessage ?? `Enter numeric ${spec.label.toLowerCase()}.`,
    })
    .min(spec.min, rangeMessage)
    .max(spec.max, rangeMessage);
}

export const SYSTOLIC_GT_DIASTOLIC_MESSAGE =
  'Systolic BP must strictly exceed Diastolic BP.';

export const clinicalAssessmentSchema = z
  .object({
    patientId: z.string().optional(),
    subjectCode: z.string().trim().min(3, 'Enter a valid synthetic patient identifier.'),
    syntheticName: z.string().trim().min(2, 'Enter a synthetic display name (demo only).'),
    ageYears: boundedPhysiologicalNumber(PHYSIOLOGICAL_BOUNDS.ageYears, 'Enter numeric age.'),
    biologicalSex: z.enum(['male', 'female']),
    systolicBp: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.clinicalSystolicBp,
      'Enter numeric SBP.',
    ),
    diastolicBp: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.clinicalDiastolicBp,
      'Enter numeric DBP.',
    ),
    restingHeartRateBpm: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.clinicalHeartRateBpm,
      'Enter resting heart rate.',
    ),
    heightCm: boundedPhysiologicalNumber(PHYSIOLOGICAL_BOUNDS.heightCm, 'Enter height in cm.'),
    weightKg: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.clinicalWeightKg,
      'Enter weight in kg.',
    ),
    totalCholMgDl: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.totalCholMgDl,
      'Enter Total Cholesterol.',
    ),
    ldlCholMgDl: boundedPhysiologicalNumber(PHYSIOLOGICAL_BOUNDS.ldlCholMgDl, 'Enter LDL-C.'),
    hdlCholMgDl: boundedPhysiologicalNumber(PHYSIOLOGICAL_BOUNDS.hdlCholMgDl, 'Enter HDL-C.'),
    triglyceridesMgDl: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.triglyceridesMgDl,
      'Enter Triglycerides.',
    ),
    fastingGlucoseMgDl: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.clinicalGlucoseMgDl,
      'Enter Fasting Glucose.',
    ),
    hba1cPct: boundedPhysiologicalNumber(PHYSIOLOGICAL_BOUNDS.hba1cPct, 'Enter HbA1c %.'),
    hasDiabetes: z.boolean(),
    hasHypertension: z.boolean(),
    onBpMeds: z.boolean(),
    onStatin: z.boolean(),
    smokingHistory: z.enum(['never', 'former', 'current']),
    cigarettesPerDay: boundedPhysiologicalNumber(PHYSIOLOGICAL_BOUNDS.cigarettesPerDay),
    familyHistoryPrematureChd: z.boolean(),
    priorCardiovascularHistory: z.enum(['none', 'angina_cad', 'prior_mi', 'prior_stroke_tia']),
    physicalActivityLevel: z.enum([
      'sedentary',
      'insufficient',
      'active_aha_goal',
      'high_endurance',
    ]),
    weeklyActiveMinutes: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.weeklyActiveMinutes,
      'Enter weekly minutes.',
    ),
    dietaryPattern: z.enum(['balanced_mediterranean', 'standard_mixed', 'high_sodium_processed']),
    sleepHoursPerNight: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.clinicalSleepHours,
      'Enter sleep hours.',
    ),
    stressLevel: z.enum(['low', 'moderate', 'high']),
    lifestyleNotes: z.string().max(300).optional(),
  })
  .refine((d) => d.systolicBp > d.diastolicBp, {
    message: SYSTOLIC_GT_DIASTOLIC_MESSAGE,
    path: ['systolicBp'],
  });

const trackerBaseFields = {
  recordedAtIso: z.string().min(1, 'Select a valid date and time.'),
  notes: z.string().max(240, 'Notes must be 240 characters or fewer.').optional(),
};

export const personalTrackerBloodPressureSchema = z
  .object({
    ...trackerBaseFields,
    metric: z.literal('blood_pressure'),
    systolicBp: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.systolicBp,
      'Enter systolic blood pressure.',
    ),
    diastolicBp: boundedPhysiologicalNumber(
      PHYSIOLOGICAL_BOUNDS.diastolicBp,
      'Enter diastolic blood pressure.',
    ),
  })
  .refine((d) => d.systolicBp > d.diastolicBp, {
    message: SYSTOLIC_GT_DIASTOLIC_MESSAGE,
    path: ['systolicBp'],
  });

export const personalTrackerHeartRateSchema = z.object({
  ...trackerBaseFields,
  metric: z.literal('heart_rate'),
  heartRateBpm: boundedPhysiologicalNumber(
    PHYSIOLOGICAL_BOUNDS.heartRateBpm,
    'Enter heart rate in bpm.',
  ),
});

export const personalTrackerWeightSchema = z.object({
  ...trackerBaseFields,
  metric: z.literal('weight'),
  weightKg: boundedPhysiologicalNumber(PHYSIOLOGICAL_BOUNDS.weightKg, 'Enter weight in kg.'),
});

export const personalTrackerGlucoseSchema = z.object({
  ...trackerBaseFields,
  metric: z.literal('blood_glucose'),
  bloodGlucoseMgDl: boundedPhysiologicalNumber(
    PHYSIOLOGICAL_BOUNDS.bloodGlucoseMgDl,
    'Enter blood glucose in mg/dL.',
  ),
  glucoseContext: z.enum(['fasting', 'post_meal', 'random']),
});

export const personalTrackerSleepSchema = z.object({
  ...trackerBaseFields,
  metric: z.literal('sleep'),
  sleepHours: boundedPhysiologicalNumber(
    PHYSIOLOGICAL_BOUNDS.sleepHours,
    'Enter sleep duration in hours.',
  ),
});

export const personalTrackerActivitySchema = z.object({
  ...trackerBaseFields,
  metric: z.literal('activity'),
  activityMinutes: boundedPhysiologicalNumber(
    PHYSIOLOGICAL_BOUNDS.activityMinutes,
    'Enter activity duration in minutes.',
  ),
  activityLabel: z.string().trim().min(1, 'Enter an activity name.').max(60, 'Activity label must be 60 characters or fewer.'),
});

export const personalTrackerEntrySchema = z.discriminatedUnion('metric', [
  personalTrackerBloodPressureSchema,
  personalTrackerHeartRateSchema,
  personalTrackerWeightSchema,
  personalTrackerGlucoseSchema,
  personalTrackerSleepSchema,
  personalTrackerActivitySchema,
]);

export type PersonalTrackerValidatedPayload = z.infer<typeof personalTrackerEntrySchema>;

export function extractZodFieldErrors(error: z.ZodError): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}
