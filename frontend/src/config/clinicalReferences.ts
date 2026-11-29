/**
 * Sourced Adult Clinical Reference Thresholds & Intended-Use Metadata
 *
 * Every threshold below is derived strictly from published guidelines and carries
 * its explicit clinical society source and intended scope (screening vs diagnosis).
 * Intended strictly for academic research UI contextualization — non-diagnostic.
 */

export interface ReferenceRangeClassification {
  category: string;
  tone: 'low' | 'borderline' | 'intermediate' | 'high' | 'neutral';
  sourceCitation: string;
  intendedUse: string;
}

export interface FieldReferenceSpec {
  unit: string;
  plausibleMin: number;
  plausibleMax: number;
  sourceName: string;
  referenceSummary: string;
  intendedUse: string;
}

export const FIELD_REFERENCE_SPECS: Record<string, FieldReferenceSpec> = {
  ageYears: {
    unit: 'yrs',
    plausibleMin: 18,
    plausibleMax: 100,
    sourceName: 'Framingham / PREVENT Adult Cohort Eligibility',
    referenceSummary: 'Adult primary prevention models typically calibrate on ages 30–79 (full UI intake supports 18–100 yrs).',
    intendedUse: 'Epidemiological modeling eligibility scope.',
  },
  heightCm: {
    unit: 'cm',
    plausibleMin: 110,
    plausibleMax: 230,
    sourceName: 'Adult Anthropometric Plausibility Bounds',
    referenceSummary: 'Used solely to compute BMI (kg/m²).',
    intendedUse: 'Plausibility validation & BMI computation.',
  },
  weightKg: {
    unit: 'kg',
    plausibleMin: 30,
    plausibleMax: 250,
    sourceName: 'Adult Anthropometric Plausibility Bounds',
    referenceSummary: 'Used with height to derive BMI (kg/m²).',
    intendedUse: 'Plausibility validation & BMI computation.',
  },
  systolicBp: {
    unit: 'mmHg',
    plausibleMin: 70,
    plausibleMax: 260,
    sourceName: 'ACC/AHA Adult Blood Pressure Guideline',
    referenceSummary: '<120 Normal (with DBP <80); 120–129 Elevated; 130–139 Stage 1 HTN range; ≥140 Stage 2 HTN range; >180 urgent threshold.',
    intendedUse: 'Adult clinic BP classification (diagnosis requires repeat standardized measurements).',
  },
  diastolicBp: {
    unit: 'mmHg',
    plausibleMin: 40,
    plausibleMax: 150,
    sourceName: 'ACC/AHA Adult Blood Pressure Guideline',
    referenceSummary: '<80 Normal/Elevated; 80–89 Stage 1 HTN range; ≥90 Stage 2 HTN range; >120 urgent threshold. Must be strictly < Systolic BP.',
    intendedUse: 'Adult clinic BP classification (assigned to higher category if SBP & DBP differ).',
  },
  restingHeartRateBpm: {
    unit: 'bpm',
    plausibleMin: 35,
    plausibleMax: 200,
    sourceName: 'AHA Adult Resting Heart Rate Reference',
    referenceSummary: 'Typical resting adult range: 60–100 bpm (well-trained athletes may have resting rates of 40–60 bpm).',
    intendedUse: 'General resting physiology context; interpret alongside medications and conditioning.',
  },
  totalCholMgDl: {
    unit: 'mg/dL',
    plausibleMin: 80,
    plausibleMax: 500,
    sourceName: 'NCEP ATP III Adult Lipid Guidelines',
    referenceSummary: '<200 Desirable; 200–239 Borderline high; ≥240 High.',
    intendedUse: 'Adult lipid screening context alongside individual lipoprotein fractions.',
  },
  ldlCholMgDl: {
    unit: 'mg/dL',
    plausibleMin: 30,
    plausibleMax: 350,
    sourceName: 'NCEP ATP III Adult Lipid Guidelines',
    referenceSummary: '<100 Optimal; 100–129 Near/above optimal; 130–159 Borderline high; 160–189 High; ≥190 Very high.',
    intendedUse: 'Primary lipid screening reference; target thresholds depend on overall ASCVD risk.',
  },
  hdlCholMgDl: {
    unit: 'mg/dL',
    plausibleMin: 15,
    plausibleMax: 130,
    sourceName: 'NCEP ATP III Adult Lipid Guidelines',
    referenceSummary: '<40 Low (major CHD risk factor threshold); ≥60 High (protective negative risk factor).',
    intendedUse: 'Population CHD risk factor classification.',
  },
  triglyceridesMgDl: {
    unit: 'mg/dL',
    plausibleMin: 30,
    plausibleMax: 1200,
    sourceName: 'NCEP ATP III Fasting Triglycerides',
    referenceSummary: '<150 Normal; 150–199 Borderline high; 200–499 High; ≥500 Very high.',
    intendedUse: 'Fasting adult lipid screening (values ≥500 shift clinical attention to acute pancreatitis prevention).',
  },
  fastingGlucoseMgDl: {
    unit: 'mg/dL',
    plausibleMin: 45,
    plausibleMax: 500,
    sourceName: 'ADA Standards of Care in Diabetes',
    referenceSummary: 'Fasting (≥8h) <100 Normal; 100–125 Prediabetes; ≥126 Diabetes range.',
    intendedUse: 'Non-pregnant adult glycemic screening (diagnostic confirmation requires repeat testing).',
  },
  hba1cPct: {
    unit: '%',
    plausibleMin: 3.5,
    plausibleMax: 15.0,
    sourceName: 'ADA Standards of Care in Diabetes',
    referenceSummary: '<5.7% Normal; 5.7%–6.4% Prediabetes; ≥6.5% Diabetes range.',
    intendedUse: 'Adult glycemic screening/monitoring (subject to RBC turnover caveats).',
  },
  weeklyActiveMinutes: {
    unit: 'min/wk',
    plausibleMin: 0,
    plausibleMax: 1200,
    sourceName: 'AHA Physical Activity Recommendation',
    referenceSummary: 'Adults are recommended ≥150 min/week moderate aerobic (or ≥75 min/week vigorous) activity plus ≥2 days/week muscle strengthening.',
    intendedUse: 'Preventive lifestyle benchmarking.',
  },
};

export function classifyBloodPressureAccAha(
  sbp: number,
  dbp: number,
): ReferenceRangeClassification {
  const sourceCitation = 'ACC/AHA Adult BP Guideline';
  const intendedUse = 'Clinic BP classification context (requires repeat measurements to confirm)';

  if (sbp > 180 || dbp > 120) {
    return {
      category: 'Hypertensive Crisis Range (>180/120)',
      tone: 'high',
      sourceCitation,
      intendedUse,
    };
  }
  if (sbp >= 140 || dbp >= 90) {
    return { category: 'Stage 2 Range (≥140 or ≥90)', tone: 'high', sourceCitation, intendedUse };
  }
  if (sbp >= 130 || dbp >= 80) {
    return {
      category: 'Stage 1 Range (130–139 or 80–89)',
      tone: 'intermediate',
      sourceCitation,
      intendedUse,
    };
  }
  if (sbp >= 120 && dbp < 80) {
    return { category: 'Elevated (120–129 / <80)', tone: 'borderline', sourceCitation, intendedUse };
  }
  return { category: 'Normal (<120 / <80)', tone: 'low', sourceCitation, intendedUse };
}

export function classifyWhoBmi(bmi: number): ReferenceRangeClassification {
  const sourceCitation = 'WHO Adult BMI (≥18 yrs)';
  const intendedUse = 'Population anthropometric screening category';
  if (bmi < 18.5) return { category: 'Underweight (<18.5)', tone: 'borderline', sourceCitation, intendedUse };
  if (bmi < 25) return { category: 'Normal Weight (18.5–24.9)', tone: 'low', sourceCitation, intendedUse };
  if (bmi < 30) return { category: 'Overweight (25.0–29.9)', tone: 'borderline', sourceCitation, intendedUse };
  if (bmi < 35) return { category: 'Obesity Class I (30.0–34.9)', tone: 'intermediate', sourceCitation, intendedUse };
  return { category: 'Obesity Class II+ (≥35.0)', tone: 'high', sourceCitation, intendedUse };
}

export function classifyRestingHeartRate(bpm: number): ReferenceRangeClassification {
  const sourceCitation = 'AHA Resting HR Reference';
  const intendedUse = 'Resting adult baseline (conditioned athletes may read 40–60 bpm)';
  if (bpm < 60) return { category: '<60 bpm (Bradycardic / Athletic)', tone: 'neutral', sourceCitation, intendedUse };
  if (bpm <= 100) return { category: 'Normal Adult Range (60–100 bpm)', tone: 'low', sourceCitation, intendedUse };
  return { category: 'Tachycardic (>100 bpm)', tone: 'high', sourceCitation, intendedUse };
}

export function classifyTotalCholNcep(val: number): ReferenceRangeClassification {
  const sourceCitation = 'NCEP ATP III';
  const intendedUse = 'Adult lipid screening category';
  if (val < 200) return { category: 'Desirable (<200)', tone: 'low', sourceCitation, intendedUse };
  if (val < 240) return { category: 'Borderline High (200–239)', tone: 'borderline', sourceCitation, intendedUse };
  return { category: 'High (≥240)', tone: 'high', sourceCitation, intendedUse };
}

export function classifyLdlNcep(val: number): ReferenceRangeClassification {
  const sourceCitation = 'NCEP ATP III';
  const intendedUse = 'Adult LDL-C screening category';
  if (val < 100) return { category: 'Optimal (<100)', tone: 'low', sourceCitation, intendedUse };
  if (val < 130) return { category: 'Near Optimal (100–129)', tone: 'low', sourceCitation, intendedUse };
  if (val < 160) return { category: 'Borderline High (130–159)', tone: 'borderline', sourceCitation, intendedUse };
  if (val < 190) return { category: 'High (160–189)', tone: 'intermediate', sourceCitation, intendedUse };
  return { category: 'Very High (≥190)', tone: 'high', sourceCitation, intendedUse };
}

export function classifyHdlNcep(val: number): ReferenceRangeClassification {
  const sourceCitation = 'NCEP ATP III';
  const intendedUse = 'Population HDL-C risk stratification threshold';
  if (val < 40) return { category: 'Low (<40 mg/dL)', tone: 'high', sourceCitation, intendedUse };
  if (val < 60) return { category: 'Acceptable (40–59)', tone: 'neutral', sourceCitation, intendedUse };
  return { category: 'High / Protective (≥60)', tone: 'low', sourceCitation, intendedUse };
}

export function classifyTriglyceridesNcep(val: number): ReferenceRangeClassification {
  const sourceCitation = 'NCEP ATP III';
  const intendedUse = 'Fasting adult triglyceride screening category';
  if (val < 150) return { category: 'Normal (<150)', tone: 'low', sourceCitation, intendedUse };
  if (val < 200) return { category: 'Borderline High (150–199)', tone: 'borderline', sourceCitation, intendedUse };
  if (val < 500) return { category: 'High (200–499)', tone: 'intermediate', sourceCitation, intendedUse };
  return { category: 'Very High (≥500)', tone: 'high', sourceCitation, intendedUse };
}

export function classifyFastingGlucoseAda(val: number): ReferenceRangeClassification {
  const sourceCitation = 'ADA Standards of Care';
  const intendedUse = 'Fasting (≥8h) screening range (requires confirmatory testing)';
  if (val < 100) return { category: 'Normal (<100)', tone: 'low', sourceCitation, intendedUse };
  if (val < 126) return { category: 'Prediabetes Range (100–125)', tone: 'borderline', sourceCitation, intendedUse };
  return { category: 'Diabetes Range (≥126)', tone: 'high', sourceCitation, intendedUse };
}

export function classifyHba1cAda(val: number): ReferenceRangeClassification {
  const sourceCitation = 'ADA Standards of Care';
  const intendedUse = 'Adult glycemic screening range (requires confirmatory testing)';
  if (val < 5.7) return { category: 'Normal (<5.7%)', tone: 'low', sourceCitation, intendedUse };
  if (val < 6.5) return { category: 'Prediabetes Range (5.7–6.4%)', tone: 'borderline', sourceCitation, intendedUse };
  return { category: 'Diabetes Range (≥6.5%)', tone: 'high', sourceCitation, intendedUse };
}
