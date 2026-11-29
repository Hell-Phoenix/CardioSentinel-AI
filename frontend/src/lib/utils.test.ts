import { describe, expect, it } from 'vitest';
import {
  classifyRiskTier,
  computeBmi,
  computeFraminghamLikeRisk,
  computeMeanArterialPressure,
  computePulsePressure,
  formatNumber,
  formatPercent,
} from '@/lib/utils';

describe('clinical utility calculations', () => {
  it('computes BMI accurately and rejects invalid/non-positive dimensions', () => {
    expect(computeBmi(175, 70)).toBe(22.9);
    expect(computeBmi(180, 81)).toBe(25);
    expect(computeBmi(0, 70)).toBe(0);
    expect(computeBmi(175, -5)).toBe(0);
    expect(computeBmi(Number.NaN, 70)).toBe(0);
  });

  it('computes pulse pressure and mean arterial pressure', () => {
    expect(computePulsePressure(120, 80)).toBe(40);
    expect(computePulsePressure(90, 100)).toBe(0);
    expect(computePulsePressure(Number.NaN, 80)).toBe(0);

    expect(computeMeanArterialPressure(120, 80)).toBe(93);
    expect(computeMeanArterialPressure(Number.NaN, 80)).toBe(0);
  });

  it('formats percentages and numbers', () => {
    expect(formatPercent(0.1234)).toBe('12.3%');
    expect(formatPercent(0.5, 0)).toBe('50%');
    expect(formatNumber(22.86, 1)).toBe('22.9');
  });

  it('computes bounded Framingham-like risk that responds monotonically to risk factors', () => {
    const lowRisk = computeFraminghamLikeRisk({
      ageYears: 34,
      biologicalSex: 'female',
      totalCholMgDl: 170,
      hdlCholMgDl: 65,
      systolicBp: 112,
      onBpMeds: false,
      isSmoker: false,
      hasDiabetes: false,
    });

    const highRisk = computeFraminghamLikeRisk({
      ageYears: 68,
      biologicalSex: 'male',
      totalCholMgDl: 265,
      hdlCholMgDl: 34,
      systolicBp: 164,
      onBpMeds: true,
      isSmoker: true,
      hasDiabetes: true,
    });

    expect(lowRisk).toBeGreaterThanOrEqual(0.012);
    expect(highRisk).toBeLessThanOrEqual(0.68);
    expect(highRisk).toBeGreaterThan(lowRisk);
  });

  it('classifies ACC/AHA-style risk tiers at exact thresholds', () => {
    expect(classifyRiskTier(0.049)).toBe('low');
    expect(classifyRiskTier(0.05)).toBe('borderline');
    expect(classifyRiskTier(0.074)).toBe('borderline');
    expect(classifyRiskTier(0.075)).toBe('intermediate');
    expect(classifyRiskTier(0.199)).toBe('intermediate');
    expect(classifyRiskTier(0.2)).toBe('high');
  });
});
