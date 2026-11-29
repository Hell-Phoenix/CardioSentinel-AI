import { describe, expect, it } from 'vitest';
import { MOCK_PATIENTS } from '@/data/mockData';
import {
  evaluateDataCompleteness,
  runDemonstrationRiskAnalysis,
} from '@/features/risk/riskAnalysisEngine';
import type { PatientSummary } from '@/types/clinical';

describe('riskAnalysisEngine', () => {
  const samplePatient = MOCK_PATIENTS[0];

  it('evaluates full data completeness and surfaces quality warnings when applicable', () => {
    const report = evaluateDataCompleteness(samplePatient);
    expect(report.totalFields).toBeGreaterThan(0);
    expect(report.completenessPct).toBeGreaterThanOrEqual(0);
    expect(report.completenessPct).toBeLessThanOrEqual(100);
    expect(report.verifiedCount).toBe(report.presentFields.length);
  });

  it('flags Baseline Only patients and widened pulse pressure / hypertensive crisis warnings', () => {
    const baselinePatient: PatientSummary = {
      ...samplePatient,
      assessmentStatus: 'Baseline Only',
      systolicBp: 192,
      diastolicBp: 122,
      latestEcgStatus: 'MI Suspected',
    };

    const report = evaluateDataCompleteness(baselinePatient);
    expect(report.completenessPct).toBeLessThan(100);
    expect(report.qualityWarnings.some((w) => w.includes('Baseline Only'))).toBe(true);
    expect(report.qualityWarnings.some((w) => w.includes('180/120 mmHg'))).toBe(true);
    expect(report.qualityWarnings.some((w) => w.includes('Widened pulse pressure'))).toBe(true);
    expect(report.qualityWarnings.some((w) => w.includes('MI Suspected'))).toBe(true);
  });

  it('justifies 10-year risk tiers for eligible primary-prevention adults and withholds for prior CVD or cross-sectional tasks', () => {
    const primaryPatient: PatientSummary = {
      ...samplePatient,
      ageYears: 52,
      priorCardiovascularHistory: 'none',
      assessmentStatus: 'Completed',
    };
    const completeness = evaluateDataCompleteness(primaryPatient);

    const prospective = runDemonstrationRiskAnalysis({
      patient: primaryPatient,
      taskId: '10yr_chd',
      ageYears: primaryPatient.ageYears,
      biologicalSex: primaryPatient.biologicalSex,
      systolicBp: primaryPatient.systolicBp,
      totalCholMgDl: primaryPatient.totalCholMgDl,
      hdlCholMgDl: primaryPatient.hdlCholMgDl,
      isSmoker: primaryPatient.isSmoker,
      hasDiabetes: primaryPatient.hasDiabetes,
      onBpMeds: primaryPatient.onBpMeds,
      completeness,
    });

    expect(prospective.tierJustified).toBe(true);
    expect(prospective.scoreProbability).toBeGreaterThan(0);
    expect(prospective.shapContributions.length).toBeGreaterThan(0);

    const secondaryPrevention = runDemonstrationRiskAnalysis({
      patient: { ...primaryPatient, priorCardiovascularHistory: 'prior_mi' },
      taskId: '10yr_chd',
      ageYears: primaryPatient.ageYears,
      biologicalSex: primaryPatient.biologicalSex,
      systolicBp: primaryPatient.systolicBp,
      totalCholMgDl: primaryPatient.totalCholMgDl,
      hdlCholMgDl: primaryPatient.hdlCholMgDl,
      isSmoker: primaryPatient.isSmoker,
      hasDiabetes: primaryPatient.hasDiabetes,
      onBpMeds: primaryPatient.onBpMeds,
      completeness,
    });
    expect(secondaryPrevention.tierJustified).toBe(false);

    const crossSectional = runDemonstrationRiskAnalysis({
      patient: primaryPatient,
      taskId: 'cross_sectional_cvd',
      ageYears: primaryPatient.ageYears,
      biologicalSex: primaryPatient.biologicalSex,
      systolicBp: primaryPatient.systolicBp,
      totalCholMgDl: primaryPatient.totalCholMgDl,
      hdlCholMgDl: primaryPatient.hdlCholMgDl,
      isSmoker: primaryPatient.isSmoker,
      hasDiabetes: primaryPatient.hasDiabetes,
      onBpMeds: primaryPatient.onBpMeds,
      completeness,
    });

    expect(crossSectional.tierJustified).toBe(false);
    expect(crossSectional.task.supportsTenYearRiskCategory).toBe(false);
  });
});
