import { describe, expect, it } from 'vitest';
import {
  clinicalAssessmentSchema,
  extractZodFieldErrors,
  parseNumericFieldInput,
  personalTrackerEntrySchema,
  PHYSIOLOGICAL_BOUNDS,
  SYSTOLIC_GT_DIASTOLIC_MESSAGE,
} from '@/lib/clinicalValidation';

const validClinicalPayload = {
  subjectCode: 'CS-PT-9001',
  syntheticName: 'Demo Subject',
  ageYears: 52,
  biologicalSex: 'female' as const,
  systolicBp: 124,
  diastolicBp: 78,
  restingHeartRateBpm: 68,
  heightCm: 168,
  weightKg: 64,
  totalCholMgDl: 192,
  ldlCholMgDl: 112,
  hdlCholMgDl: 56,
  triglyceridesMgDl: 120,
  fastingGlucoseMgDl: 92,
  hba1cPct: 5.4,
  hasDiabetes: false,
  hasHypertension: false,
  onBpMeds: false,
  onStatin: false,
  smokingHistory: 'never' as const,
  cigarettesPerDay: 0,
  familyHistoryPrematureChd: false,
  priorCardiovascularHistory: 'none' as const,
  physicalActivityLevel: 'active_aha_goal' as const,
  weeklyActiveMinutes: 180,
  dietaryPattern: 'balanced_mediterranean' as const,
  sleepHoursPerNight: 7.5,
  stressLevel: 'low' as const,
};

describe('clinicalValidation shared Zod schemas', () => {
  it('parses empty inputs as NaN rather than 0', () => {
    expect(Number.isNaN(parseNumericFieldInput(''))).toBe(true);
    expect(Number.isNaN(parseNumericFieldInput('   '))).toBe(true);
    expect(parseNumericFieldInput('120')).toBe(120);
  });

  it('accepts exact physiological boundary values for personal tracker blood pressure', () => {
    const minValid = personalTrackerEntrySchema.safeParse({
      metric: 'blood_pressure',
      recordedAtIso: '2026-11-29T10:00:00.000Z',
      systolicBp: PHYSIOLOGICAL_BOUNDS.systolicBp.min,
      diastolicBp: PHYSIOLOGICAL_BOUNDS.diastolicBp.min,
    });
    expect(minValid.success).toBe(true);

    const maxValid = personalTrackerEntrySchema.safeParse({
      metric: 'blood_pressure',
      recordedAtIso: '2026-11-29T10:00:00.000Z',
      systolicBp: PHYSIOLOGICAL_BOUNDS.systolicBp.max,
      diastolicBp: PHYSIOLOGICAL_BOUNDS.diastolicBp.max,
    });
    expect(maxValid.success).toBe(true);
  });

  it('rejects SBP <= DBP and out-of-range tracker vitals with clear field errors', () => {
    const invertedBp = personalTrackerEntrySchema.safeParse({
      metric: 'blood_pressure',
      recordedAtIso: '2026-11-29T10:00:00.000Z',
      systolicBp: 80,
      diastolicBp: 90,
    });
    expect(invertedBp.success).toBe(false);
    if (!invertedBp.success) {
      const errors = extractZodFieldErrors(invertedBp.error);
      expect(errors.systolicBp).toBe(SYSTOLIC_GT_DIASTOLIC_MESSAGE);
    }

    const equalBp = personalTrackerEntrySchema.safeParse({
      metric: 'blood_pressure',
      recordedAtIso: '2026-11-29T10:00:00.000Z',
      systolicBp: 100,
      diastolicBp: 100,
    });
    expect(equalBp.success).toBe(false);

    const lowHr = personalTrackerEntrySchema.safeParse({
      metric: 'heart_rate',
      recordedAtIso: '2026-11-29T10:00:00.000Z',
      heartRateBpm: 29,
    });
    expect(lowHr.success).toBe(false);

    const highGlucose = personalTrackerEntrySchema.safeParse({
      metric: 'blood_glucose',
      recordedAtIso: '2026-11-29T10:00:00.000Z',
      bloodGlucoseMgDl: 501,
      glucoseContext: 'fasting',
    });
    expect(highGlucose.success).toBe(false);

    const nanWeight = personalTrackerEntrySchema.safeParse({
      metric: 'weight',
      recordedAtIso: '2026-11-29T10:00:00.000Z',
      weightKg: Number.NaN,
    });
    expect(nanWeight.success).toBe(false);
  });

  it('validates clinical assessment bounds and enforces SBP > DBP', () => {
    expect(clinicalAssessmentSchema.safeParse(validClinicalPayload).success).toBe(true);

    const invalidBp = clinicalAssessmentSchema.safeParse({
      ...validClinicalPayload,
      systolicBp: 95,
      diastolicBp: 100,
    });
    expect(invalidBp.success).toBe(false);
    if (!invalidBp.success) {
      expect(extractZodFieldErrors(invalidBp.error).systolicBp).toBe(
        SYSTOLIC_GT_DIASTOLIC_MESSAGE,
      );
    }

    const outOfRangeHba1c = clinicalAssessmentSchema.safeParse({
      ...validClinicalPayload,
      hba1cPct: 16.5,
    });
    expect(outOfRangeHba1c.success).toBe(false);
  });
});
