import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_ACTIVITY_RECORDS, MOCK_PATIENTS } from '@/data/mockData';
import { classifyRiskTier, computeBmi, computeFraminghamLikeRisk } from '@/lib/utils';
import type {
  AssessmentActivityRecord,
  BiologicalSex,
  ClinicalAssessmentEntry,
  DietaryPatternType,
  PatientAssessmentStatus,
  PatientSummary,
  PhysicalActivityLevel,
  PriorCvdHistoryType,
  ShapContribution,
  SmokingHistoryStatus,
} from '@/types/clinical';

export interface RegisterPatientInput {
  subjectCode: string;
  syntheticName: string;
  ageYears: number;
  biologicalSex: BiologicalSex;
  heightCm: number;
  weightKg: number;
  hasHypertension: boolean;
  hasDiabetes: boolean;
  hasDyslipidemia: boolean;
  smokingHistory: SmokingHistoryStatus;
  familyHistoryPrematureChd: boolean;
  priorCardiovascularHistory: PriorCvdHistoryType;
  historyNotes?: string;
}

export interface UpdatePatientProfileInput {
  displayLabel: string;
  ageYears: number;
  biologicalSex: BiologicalSex;
  heightCm: number;
  weightKg: number;
  hasHypertension: boolean;
  hasDiabetes: boolean;
  smokingHistory: SmokingHistoryStatus;
  familyHistoryPrematureChd: boolean;
  priorCardiovascularHistory: PriorCvdHistoryType;
  weeklyActiveMinutes: number;
  physicalActivityLevel: PhysicalActivityLevel;
}

export interface FullAssessmentSubmission {
  patientId?: string;
  subjectCode: string;
  syntheticName: string;
  ageYears: number;
  biologicalSex: BiologicalSex;
  systolicBp: number;
  diastolicBp: number;
  restingHeartRateBpm: number;
  heightCm: number;
  weightKg: number;
  totalCholMgDl: number;
  ldlCholMgDl: number;
  hdlCholMgDl: number;
  triglyceridesMgDl: number;
  fastingGlucoseMgDl: number;
  hba1cPct: number;
  hasDiabetes: boolean;
  hasHypertension: boolean;
  onBpMeds: boolean;
  onStatin: boolean;
  smokingHistory: SmokingHistoryStatus;
  cigarettesPerDay: number;
  familyHistoryPrematureChd: boolean;
  priorCardiovascularHistory: PriorCvdHistoryType;
  physicalActivityLevel: PhysicalActivityLevel;
  weeklyActiveMinutes: number;
  dietaryPattern: DietaryPatternType;
  sleepHoursPerNight: number;
  stressLevel: 'low' | 'moderate' | 'high';
  lifestyleNotes?: string;
}

export interface AssessmentDraftState {
  step: number;
  savedAtIso: string;
  form: FullAssessmentSubmission;
}

function buildShapDrivers(params: {
  ageYears: number;
  systolicBp: number;
  hdlCholMgDl: number;
  isSmoker: boolean;
  hasDiabetes: boolean;
  onBpMeds: boolean;
  physicallyActive: boolean;
}): ShapContribution[] {
  const drivers: ShapContribution[] = [
    {
      feature: 'systolicBp',
      displayLabel: 'Systolic Blood Pressure',
      valueLabel: `${params.systolicBp} mmHg`,
      shapDelta: Number(((params.systolicBp - 120) * 0.0011).toFixed(3)),
    },
    {
      feature: 'ageYears',
      displayLabel: 'Chronological Age',
      valueLabel: `${params.ageYears} yrs`,
      shapDelta: Number(((params.ageYears - 45) * 0.0014).toFixed(3)),
    },
    {
      feature: 'hdlCholMgDl',
      displayLabel: 'HDL Cholesterol',
      valueLabel: `${params.hdlCholMgDl} mg/dL`,
      shapDelta: Number(((48 - params.hdlCholMgDl) * 0.001).toFixed(3)),
    },
    {
      feature: 'isSmoker',
      displayLabel: 'Tobacco Exposure',
      valueLabel: params.isSmoker ? 'Current' : 'Non-Smoker',
      shapDelta: params.isSmoker ? 0.031 : -0.013,
    },
    {
      feature: 'hasDiabetes',
      displayLabel: 'Diabetes / Glycemia',
      valueLabel: params.hasDiabetes ? 'Present' : 'Absent',
      shapDelta: params.hasDiabetes ? 0.038 : -0.006,
    },
    {
      feature: 'physicallyActive',
      displayLabel: 'Physical Activity',
      valueLabel: params.physicallyActive ? 'Meets AHA Goal' : 'Sub-Threshold',
      shapDelta: params.physicallyActive ? -0.014 : 0.008,
    },
  ];
  return drivers.sort((a, b) => Math.abs(b.shapDelta) - Math.abs(a.shapDelta)).slice(0, 5);
}

interface ClinicalCohortState {
  patients: PatientSummary[];
  activityRecords: AssessmentActivityRecord[];
  assessmentDraft: AssessmentDraftState | null;

  registerPatient: (input: RegisterPatientInput) => PatientSummary;
  updatePatient: (patientId: string, patch: UpdatePatientProfileInput) => void;
  submitAssessment: (input: FullAssessmentSubmission) => {
    patient: PatientSummary;
    entry: ClinicalAssessmentEntry;
  };
  addQuickActivity: (record: AssessmentActivityRecord) => void;
  saveAssessmentDraft: (step: number, form: FullAssessmentSubmission) => void;
  clearAssessmentDraft: () => void;
  resetCohort: () => void;
}

export const useClinicalCohortStore = create<ClinicalCohortState>()(
  persist(
    (set, get) => ({
      patients: MOCK_PATIENTS,
      activityRecords: INITIAL_ACTIVITY_RECORDS,
      assessmentDraft: null,

      registerPatient: (input) => {
        const nowIso = new Date().toISOString();
        const bmi = computeBmi(input.heightCm, input.weightKg);
        const baselineSbp = input.hasHypertension ? 138 : 118;
        const baselineDbp = input.hasHypertension ? 86 : 76;
        const baselineTotalChol = input.hasDyslipidemia ? 228 : 186;
        const baselineHdl = 48;
        const baselineGlucose = input.hasDiabetes ? 132 : 92;
        const isSmoker = input.smokingHistory === 'current';

        const riskProb = computeFraminghamLikeRisk({
          ageYears: input.ageYears,
          biologicalSex: input.biologicalSex,
          totalCholMgDl: baselineTotalChol,
          hdlCholMgDl: baselineHdl,
          systolicBp: baselineSbp,
          onBpMeds: input.hasHypertension,
          isSmoker,
          hasDiabetes: input.hasDiabetes,
        });
        const tier = classifyRiskTier(riskProb);
        const monthTag = nowIso.slice(0, 7);
        const summaryTags = [
          input.hasHypertension ? 'Hypertension' : null,
          input.hasDiabetes ? 'Diabetes Mellitus' : null,
          input.hasDyslipidemia ? 'Dyslipidemia' : null,
          input.smokingHistory === 'current'
            ? 'Active Smoker'
            : input.smokingHistory === 'former'
              ? 'Former Smoker'
              : null,
          input.familyHistoryPrematureChd ? 'Family Premature CHD' : null,
          input.priorCardiovascularHistory !== 'none' ? 'Prior CVD History' : null,
        ].filter((x): x is string => Boolean(x));

        const id = `pt-${Date.now()}`;
        const baselineEntry: ClinicalAssessmentEntry = {
          id: `assess-init-${Date.now()}`,
          recordedAtIso: nowIso,
          assessmentKind: 'Initial Baseline',
          status: tier === 'high' ? 'Flagged Review' : 'Completed',
          systolicBp: baselineSbp,
          diastolicBp: baselineDbp,
          restingHeartRateBpm: 72,
          heightCm: input.heightCm,
          weightKg: input.weightKg,
          bmi,
          totalCholMgDl: baselineTotalChol,
          ldlCholMgDl: Math.max(70, baselineTotalChol - baselineHdl - 26),
          hdlCholMgDl: baselineHdl,
          triglyceridesMgDl: input.hasDyslipidemia ? 180 : 120,
          fastingGlucoseMgDl: baselineGlucose,
          hba1cPct: input.hasDiabetes ? 7.1 : 5.3,
          hasDiabetes: input.hasDiabetes,
          hasHypertension: input.hasHypertension,
          onBpMeds: input.hasHypertension,
          onStatin: input.hasDyslipidemia,
          smokingHistory: input.smokingHistory,
          familyHistoryPrematureChd: input.familyHistoryPrematureChd,
          priorCardiovascularHistory: input.priorCardiovascularHistory,
          physicalActivityLevel: 'insufficient',
          weeklyActiveMinutes: 90,
          dietaryPattern: 'standard_mixed',
          sleepHoursPerNight: 7,
          stressLevel: 'moderate',
          riskProbability: riskProb,
          riskTier: tier,
          referenceFraminghamPct: Number((riskProb * 96).toFixed(1)),
          referencePreventPct: Number((riskProb * 83).toFixed(1)),
          summaryNotes: input.historyNotes?.trim() || 'Synthetic patient registered cleanly (no full vitals/lab intake logged yet).',
        };

        const newPatient: PatientSummary = {
          id,
          subjectCode: input.subjectCode.trim().toUpperCase(),
          displayLabel: `${input.syntheticName.trim()} (Synth)`,
          isSyntheticDemo: true,
          sourceCohort: 'Local-Demo-Intake',
          ageYears: input.ageYears,
          biologicalSex: input.biologicalSex,
          heightCm: input.heightCm,
          weightKg: input.weightKg,
          bmi,
          systolicBp: baselineSbp,
          diastolicBp: baselineDbp,
          restingHeartRateBpm: 72,
          totalCholMgDl: baselineTotalChol,
          ldlCholMgDl: baselineEntry.ldlCholMgDl,
          hdlCholMgDl: baselineHdl,
          triglyceridesMgDl: baselineEntry.triglyceridesMgDl,
          fastingGlucoseMgDl: baselineGlucose,
          hba1cPct: baselineEntry.hba1cPct,
          isSmoker,
          smokingHistory: input.smokingHistory,
          onBpMeds: input.hasHypertension,
          hasHypertension: input.hasHypertension,
          onStatin: input.hasDyslipidemia,
          hasDiabetes: input.hasDiabetes,
          familyHistoryPrematureChd: input.familyHistoryPrematureChd,
          priorCardiovascularHistory: input.priorCardiovascularHistory,
          physicallyActive: false,
          physicalActivityLevel: 'insufficient',
          weeklyActiveMinutes: 90,
          dietaryPattern: 'standard_mixed',
          sleepHoursPerNight: 7,
          stressLevel: 'moderate',
          medicalHistorySummary: summaryTags,
          assessmentStatus: 'Baseline Only',
          riskProbability: riskProb,
          riskTier: tier,
          referenceFraminghamPct: baselineEntry.referenceFraminghamPct,
          referencePreventPct: baselineEntry.referencePreventPct,
          latestEcgStatus: 'Pending',
          lastAssessedAt: nowIso,
          riskHistory: [
            {
              visitDate: monthTag,
              riskPct: Number((riskProb * 100).toFixed(1)),
              systolicBp: baselineSbp,
              totalChol: baselineTotalChol,
            },
          ],
          shapDrivers: buildShapDrivers({
            ageYears: input.ageYears,
            systolicBp: baselineSbp,
            hdlCholMgDl: baselineHdl,
            isSmoker,
            hasDiabetes: input.hasDiabetes,
            onBpMeds: input.hasHypertension,
            physicallyActive: false,
          }),
          assessments: [baselineEntry],
        };

        set((state) => ({
          patients: [newPatient, ...state.patients],
        }));
        return newPatient;
      },

      updatePatient: (patientId, patch) => {
        set((state) => ({
          patients: state.patients.map((pt) => {
            if (pt.id !== patientId) return pt;
            const bmi = computeBmi(patch.heightCm, patch.weightKg);
            const isSmoker = patch.smokingHistory === 'current';
            const physicallyActive = patch.weeklyActiveMinutes >= 150;
            const riskProb = computeFraminghamLikeRisk({
              ageYears: patch.ageYears,
              biologicalSex: patch.biologicalSex,
              totalCholMgDl: pt.totalCholMgDl,
              hdlCholMgDl: pt.hdlCholMgDl,
              systolicBp: pt.systolicBp,
              onBpMeds: pt.onBpMeds,
              isSmoker,
              hasDiabetes: patch.hasDiabetes,
            });
            const riskTier = classifyRiskTier(riskProb);
            const medicalHistorySummary = [
              patch.hasHypertension ? 'Hypertension' : null,
              patch.hasDiabetes ? 'Diabetes Mellitus' : null,
              pt.totalCholMgDl >= 200 ? 'Dyslipidemia' : null,
              patch.smokingHistory === 'current'
                ? 'Active Smoker'
                : patch.smokingHistory === 'former'
                  ? 'Former Smoker'
                  : null,
              patch.familyHistoryPrematureChd ? 'Family Premature CHD' : null,
              patch.priorCardiovascularHistory !== 'none' ? 'Prior CVD History' : null,
            ].filter((x): x is string => Boolean(x));

            return {
              ...pt,
              displayLabel: patch.displayLabel.trim().endsWith('(Synth)')
                ? patch.displayLabel.trim()
                : `${patch.displayLabel.trim()} (Synth)`,
              ageYears: patch.ageYears,
              biologicalSex: patch.biologicalSex,
              heightCm: patch.heightCm,
              weightKg: patch.weightKg,
              bmi,
              hasHypertension: patch.hasHypertension,
              hasDiabetes: patch.hasDiabetes,
              smokingHistory: patch.smokingHistory,
              isSmoker,
              familyHistoryPrematureChd: patch.familyHistoryPrematureChd,
              priorCardiovascularHistory: patch.priorCardiovascularHistory,
              weeklyActiveMinutes: patch.weeklyActiveMinutes,
              physicalActivityLevel: patch.physicalActivityLevel,
              physicallyActive,
              medicalHistorySummary,
              riskProbability: riskProb,
              riskTier,
            };
          }),
        }));
      },

      submitAssessment: (input) => {
        const nowIso = new Date().toISOString();
        const bmi = computeBmi(input.heightCm, input.weightKg);
        const isSmoker = input.smokingHistory === 'current';
        const physicallyActive =
          input.physicalActivityLevel === 'active_aha_goal' ||
          input.physicalActivityLevel === 'high_endurance' ||
          input.weeklyActiveMinutes >= 150;

        const riskProb = computeFraminghamLikeRisk({
          ageYears: input.ageYears,
          biologicalSex: input.biologicalSex,
          totalCholMgDl: input.totalCholMgDl,
          hdlCholMgDl: input.hdlCholMgDl,
          systolicBp: input.systolicBp,
          onBpMeds: input.onBpMeds,
          isSmoker,
          hasDiabetes: input.hasDiabetes,
        });
        const tier = classifyRiskTier(riskProb);
        const status: 'Completed' | 'Flagged Review' =
          tier === 'high' ? 'Flagged Review' : 'Completed';
        const assessStatus: PatientAssessmentStatus =
          tier === 'high'
            ? 'Flagged Review'
            : tier === 'intermediate'
              ? 'Needs Follow-Up'
              : 'Completed';

        const entry: ClinicalAssessmentEntry = {
          id: `assess-${Date.now()}`,
          recordedAtIso: nowIso,
          assessmentKind: '5-Section Cardiovascular Intake',
          status,
          systolicBp: input.systolicBp,
          diastolicBp: input.diastolicBp,
          restingHeartRateBpm: input.restingHeartRateBpm,
          heightCm: input.heightCm,
          weightKg: input.weightKg,
          bmi,
          totalCholMgDl: input.totalCholMgDl,
          ldlCholMgDl: input.ldlCholMgDl,
          hdlCholMgDl: input.hdlCholMgDl,
          triglyceridesMgDl: input.triglyceridesMgDl,
          fastingGlucoseMgDl: input.fastingGlucoseMgDl,
          hba1cPct: input.hba1cPct,
          hasDiabetes: input.hasDiabetes,
          hasHypertension: input.hasHypertension,
          onBpMeds: input.onBpMeds,
          onStatin: input.onStatin,
          smokingHistory: input.smokingHistory,
          cigarettesPerDay: input.cigarettesPerDay,
          familyHistoryPrematureChd: input.familyHistoryPrematureChd,
          priorCardiovascularHistory: input.priorCardiovascularHistory,
          physicalActivityLevel: input.physicalActivityLevel,
          weeklyActiveMinutes: input.weeklyActiveMinutes,
          dietaryPattern: input.dietaryPattern,
          sleepHoursPerNight: input.sleepHoursPerNight,
          stressLevel: input.stressLevel,
          lifestyleNotes: input.lifestyleNotes,
          riskProbability: riskProb,
          riskTier: tier,
          referenceFraminghamPct: Number((riskProb * 96).toFixed(1)),
          referencePreventPct: Number((riskProb * 83).toFixed(1)),
          summaryNotes: `BP ${input.systolicBp}/${input.diastolicBp} mmHg • HR ${input.restingHeartRateBpm} bpm • LDL ${input.ldlCholMgDl} mg/dL • HbA1c ${input.hba1cPct}% • Activity ${input.weeklyActiveMinutes} min/wk`,
        };

        const existing = get().patients.find(
          (p) => p.id === input.patientId || p.subjectCode === input.subjectCode.trim().toUpperCase(),
        );
        const monthTag = nowIso.slice(0, 7);
        const summaryTags = [
          input.hasHypertension ? 'Hypertension' : null,
          input.hasDiabetes ? 'Diabetes Mellitus' : null,
          input.totalCholMgDl >= 200 || input.ldlCholMgDl >= 130 ? 'Dyslipidemia' : null,
          input.smokingHistory === 'current'
            ? 'Active Smoker'
            : input.smokingHistory === 'former'
              ? 'Former Smoker'
              : null,
          input.familyHistoryPrematureChd ? 'Family Premature CHD' : null,
          input.priorCardiovascularHistory !== 'none' ? 'Prior CVD History' : null,
        ].filter((x): x is string => Boolean(x));

        const shapDrivers = buildShapDrivers({
          ageYears: input.ageYears,
          systolicBp: input.systolicBp,
          hdlCholMgDl: input.hdlCholMgDl,
          isSmoker,
          hasDiabetes: input.hasDiabetes,
          onBpMeds: input.onBpMeds,
          physicallyActive,
        });

        let updatedPatient: PatientSummary;
        if (existing) {
          updatedPatient = {
            ...existing,
            ageYears: input.ageYears,
            biologicalSex: input.biologicalSex,
            heightCm: input.heightCm,
            weightKg: input.weightKg,
            bmi,
            systolicBp: input.systolicBp,
            diastolicBp: input.diastolicBp,
            restingHeartRateBpm: input.restingHeartRateBpm,
            totalCholMgDl: input.totalCholMgDl,
            ldlCholMgDl: input.ldlCholMgDl,
            hdlCholMgDl: input.hdlCholMgDl,
            triglyceridesMgDl: input.triglyceridesMgDl,
            fastingGlucoseMgDl: input.fastingGlucoseMgDl,
            hba1cPct: input.hba1cPct,
            isSmoker,
            smokingHistory: input.smokingHistory,
            onBpMeds: input.onBpMeds,
            onStatin: input.onStatin,
            hasHypertension: input.hasHypertension,
            hasDiabetes: input.hasDiabetes,
            familyHistoryPrematureChd: input.familyHistoryPrematureChd,
            priorCardiovascularHistory: input.priorCardiovascularHistory,
            physicallyActive,
            physicalActivityLevel: input.physicalActivityLevel,
            weeklyActiveMinutes: input.weeklyActiveMinutes,
            dietaryPattern: input.dietaryPattern,
            sleepHoursPerNight: input.sleepHoursPerNight,
            stressLevel: input.stressLevel,
            medicalHistorySummary: summaryTags,
            assessmentStatus: assessStatus,
            riskProbability: riskProb,
            riskTier: tier,
            referenceFraminghamPct: entry.referenceFraminghamPct,
            referencePreventPct: entry.referencePreventPct,
            lastAssessedAt: nowIso,
            riskHistory: [
              ...existing.riskHistory,
              {
                visitDate: monthTag,
                riskPct: Number((riskProb * 100).toFixed(1)),
                systolicBp: input.systolicBp,
                totalChol: input.totalCholMgDl,
              },
            ],
            shapDrivers,
            assessments: [entry, ...(existing.assessments ?? [])],
          };
        } else {
          updatedPatient = {
            id: `pt-${Date.now()}`,
            subjectCode: input.subjectCode.trim().toUpperCase(),
            displayLabel: `${input.syntheticName.trim() || 'Demo Subject'} (Synth)`,
            isSyntheticDemo: true,
            sourceCohort: 'Local-Demo-Intake',
            ageYears: input.ageYears,
            biologicalSex: input.biologicalSex,
            heightCm: input.heightCm,
            weightKg: input.weightKg,
            bmi,
            systolicBp: input.systolicBp,
            diastolicBp: input.diastolicBp,
            restingHeartRateBpm: input.restingHeartRateBpm,
            totalCholMgDl: input.totalCholMgDl,
            ldlCholMgDl: input.ldlCholMgDl,
            hdlCholMgDl: input.hdlCholMgDl,
            triglyceridesMgDl: input.triglyceridesMgDl,
            fastingGlucoseMgDl: input.fastingGlucoseMgDl,
            hba1cPct: input.hba1cPct,
            isSmoker,
            smokingHistory: input.smokingHistory,
            onBpMeds: input.onBpMeds,
            onStatin: input.onStatin,
            hasHypertension: input.hasHypertension,
            hasDiabetes: input.hasDiabetes,
            familyHistoryPrematureChd: input.familyHistoryPrematureChd,
            priorCardiovascularHistory: input.priorCardiovascularHistory,
            physicallyActive,
            physicalActivityLevel: input.physicalActivityLevel,
            weeklyActiveMinutes: input.weeklyActiveMinutes,
            dietaryPattern: input.dietaryPattern,
            sleepHoursPerNight: input.sleepHoursPerNight,
            stressLevel: input.stressLevel,
            medicalHistorySummary: summaryTags,
            assessmentStatus: assessStatus,
            riskProbability: riskProb,
            riskTier: tier,
            referenceFraminghamPct: entry.referenceFraminghamPct,
            referencePreventPct: entry.referencePreventPct,
            latestEcgStatus: 'Pending',
            lastAssessedAt: nowIso,
            riskHistory: [
              {
                visitDate: monthTag,
                riskPct: Number((riskProb * 100).toFixed(1)),
                systolicBp: input.systolicBp,
                totalChol: input.totalCholMgDl,
              },
            ],
            shapDrivers,
            assessments: [entry],
          };
        }

        const activityRec: AssessmentActivityRecord = {
          id: `act-${Date.now()}`,
          patientId: updatedPatient.id,
          subjectCode: updatedPatient.subjectCode,
          sourceCohort: updatedPatient.sourceCohort,
          modality: 'risk',
          assessmentType: '10-Yr CHD Risk',
          dateIso: nowIso,
          status,
          riskTier: tier,
          riskProbability: riskProb,
          notes: `Completed 5-section intake: BP ${input.systolicBp}/${input.diastolicBp}, LDL ${input.ldlCholMgDl}, HbA1c ${input.hba1cPct}%.`,
        };

        set((state) => ({
          patients: existing
            ? state.patients.map((p) => (p.id === existing.id ? updatedPatient : p))
            : [updatedPatient, ...state.patients],
          activityRecords: [activityRec, ...state.activityRecords],
          assessmentDraft: null,
        }));

        return { patient: updatedPatient, entry };
      },

      addQuickActivity: (record) =>
        set((state) => ({
          activityRecords: [record, ...state.activityRecords],
        })),

      saveAssessmentDraft: (step, form) =>
        set({
          assessmentDraft: {
            step,
            savedAtIso: new Date().toISOString(),
            form,
          },
        }),

      clearAssessmentDraft: () => set({ assessmentDraft: null }),

      resetCohort: () =>
        set({
          patients: MOCK_PATIENTS,
          activityRecords: INITIAL_ACTIVITY_RECORDS,
          assessmentDraft: null,
        }),
    }),
    {
      name: 'cardiosentinel-demo-cohort-v1',
      partialize: (state) => ({
        patients: state.patients,
        activityRecords: state.activityRecords,
        assessmentDraft: state.assessmentDraft,
      }),
    },
  ),
);
