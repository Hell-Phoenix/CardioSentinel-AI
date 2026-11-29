import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatNumber(value: number, decimals = 1): string {
  return value.toFixed(decimals);
}

export function computeBmi(heightCm: number, weightKg: number): number {
  if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg) || heightCm <= 0 || weightKg <= 0) {
    return 0;
  }
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function computePulsePressure(systolicBp: number, diastolicBp: number): number {
  if (!Number.isFinite(systolicBp) || !Number.isFinite(diastolicBp)) return 0;
  return Math.max(0, systolicBp - diastolicBp);
}

export function computeMeanArterialPressure(systolicBp: number, diastolicBp: number): number {
  if (!Number.isFinite(systolicBp) || !Number.isFinite(diastolicBp)) return 0;
  return Math.round(diastolicBp + (systolicBp - diastolicBp) / 3);
}

export function computeFraminghamLikeRisk(params: {
  ageYears: number;
  biologicalSex: 'male' | 'female';
  totalCholMgDl: number;
  hdlCholMgDl: number;
  systolicBp: number;
  onBpMeds: boolean;
  isSmoker: boolean;
  hasDiabetes: boolean;
}): number {
  // Deterministic clinical-style score approximation for Stage 2 frontend preview
  // (Clearly labeled as prototype simulation; full certified equations arrive in Stage 3+)
  const ageYears = Number.isFinite(params.ageYears) ? params.ageYears : 50;
  const totalChol = Number.isFinite(params.totalCholMgDl) ? params.totalCholMgDl : 200;
  const hdlChol = Number.isFinite(params.hdlCholMgDl) ? params.hdlCholMgDl : 48;
  const sbp = Number.isFinite(params.systolicBp) ? params.systolicBp : 120;

  const sexOffset = params.biologicalSex === 'male' ? 0.22 : -0.14;
  const ageTerm = (ageYears - 45) * 0.045;
  const cholRatio = Math.max(1.8, totalChol / Math.max(25, hdlChol));
  const lipidTerm = (cholRatio - 3.6) * 0.24;
  const bpTerm = (sbp - 120) * (params.onBpMeds ? 0.022 : 0.017);
  const smokeTerm = params.isSmoker ? 0.56 : 0;
  const dmTerm = params.hasDiabetes ? 0.62 : 0;
  const bpMedTerm = params.onBpMeds ? 0.14 : 0;

  const linear = -2.35 + sexOffset + ageTerm + lipidTerm + bpTerm + smokeTerm + dmTerm + bpMedTerm;
  const probability = 1 / (1 + Math.exp(-linear));
  return Math.min(0.68, Math.max(0.012, Number(probability.toFixed(3))));
}

export function classifyRiskTier(prob: number): 'low' | 'borderline' | 'intermediate' | 'high' {
  if (prob < 0.05) return 'low';
  if (prob < 0.075) return 'borderline';
  if (prob < 0.2) return 'intermediate';
  return 'high';
}
