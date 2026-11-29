import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  Info,
  RotateCcw,
  Save,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { RiskTierBadge } from '@/components/common/ClinicalStates';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/controls';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/overlays';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  classifyBloodPressureAccAha,
  classifyFastingGlucoseAda,
  classifyHba1cAda,
  classifyHdlNcep,
  classifyLdlNcep,
  classifyRestingHeartRate,
  classifyTotalCholNcep,
  classifyTriglyceridesNcep,
  classifyWhoBmi,
  FIELD_REFERENCE_SPECS,
  type ReferenceRangeClassification,
} from '@/config/clinicalReferences';
import { clinicalAssessmentSchema, parseNumericFieldInput } from '@/lib/clinicalValidation';
import { soundEngine } from '@/lib/soundEngine';
import {
  classifyRiskTier,
  cn,
  computeBmi,
  computeFraminghamLikeRisk,
  computeMeanArterialPressure,
  computePulsePressure,
  formatPercent,
} from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import {
  type FullAssessmentSubmission,
  useClinicalCohortStore,
} from '@/stores/useClinicalCohortStore';
import type {
  BiologicalSex,
  DietaryPatternType,
  PatientSummary,
  PhysicalActivityLevel,
  PriorCvdHistoryType,
  SmokingHistoryStatus,
} from '@/types/clinical';

const STEPS = [
  { id: 0, code: 'A', label: 'Demographics' },
  { id: 1, code: 'B', label: 'Vital Signs' },
  { id: 2, code: 'C', label: 'Biomarkers' },
  { id: 3, code: 'D', label: 'Medical History' },
  { id: 4, code: 'E', label: 'Lifestyle' },
  { id: 5, code: '✓', label: 'Review & Submit' },
] as const;

const fullSchema = clinicalAssessmentSchema;

const STEP_FIELDS: Record<number, Array<keyof FullAssessmentSubmission>> = {
  0: ['subjectCode', 'syntheticName', 'ageYears', 'biologicalSex'],
  1: ['systolicBp', 'diastolicBp', 'restingHeartRateBpm', 'heightCm', 'weightKg'],
  2: [
    'totalCholMgDl',
    'ldlCholMgDl',
    'hdlCholMgDl',
    'triglyceridesMgDl',
    'fastingGlucoseMgDl',
    'hba1cPct',
  ],
  3: [
    'hasDiabetes',
    'hasHypertension',
    'onBpMeds',
    'onStatin',
    'smokingHistory',
    'cigarettesPerDay',
    'familyHistoryPrematureChd',
    'priorCardiovascularHistory',
  ],
  4: [
    'physicalActivityLevel',
    'weeklyActiveMinutes',
    'dietaryPattern',
    'sleepHoursPerNight',
    'stressLevel',
  ],
};

function patientToForm(pt: PatientSummary): FullAssessmentSubmission {
  return {
    patientId: pt.id,
    subjectCode: pt.subjectCode,
    syntheticName: pt.displayLabel,
    ageYears: pt.ageYears,
    biologicalSex: pt.biologicalSex,
    systolicBp: pt.systolicBp,
    diastolicBp: pt.diastolicBp,
    restingHeartRateBpm: pt.restingHeartRateBpm ?? 72,
    heightCm: pt.heightCm ?? 172,
    weightKg: pt.weightKg ?? Number(((pt.bmi * 1.72 * 1.72)).toFixed(1)),
    totalCholMgDl: pt.totalCholMgDl,
    ldlCholMgDl: pt.ldlCholMgDl ?? Math.max(60, pt.totalCholMgDl - pt.hdlCholMgDl - 28),
    hdlCholMgDl: pt.hdlCholMgDl,
    triglyceridesMgDl: pt.triglyceridesMgDl ?? 135,
    fastingGlucoseMgDl: pt.fastingGlucoseMgDl,
    hba1cPct: pt.hba1cPct ?? (pt.hasDiabetes ? 7.1 : 5.4),
    hasDiabetes: pt.hasDiabetes,
    hasHypertension: pt.hasHypertension ?? (pt.systolicBp >= 130 || pt.onBpMeds),
    onBpMeds: pt.onBpMeds,
    onStatin: pt.onStatin ?? false,
    smokingHistory: pt.smokingHistory ?? (pt.isSmoker ? 'current' : 'never'),
    cigarettesPerDay: pt.isSmoker ? 15 : 0,
    familyHistoryPrematureChd: pt.familyHistoryPrematureChd ?? false,
    priorCardiovascularHistory: pt.priorCardiovascularHistory ?? 'none',
    physicalActivityLevel:
      pt.physicalActivityLevel ?? (pt.physicallyActive ? 'active_aha_goal' : 'insufficient'),
    weeklyActiveMinutes: pt.weeklyActiveMinutes ?? (pt.physicallyActive ? 180 : 60),
    dietaryPattern: pt.dietaryPattern ?? 'standard_mixed',
    sleepHoursPerNight: pt.sleepHoursPerNight ?? 7,
    stressLevel: pt.stressLevel ?? 'moderate',
    lifestyleNotes: '',
  };
}

const PRESETS: Record<'healthy' | 'metabolic' | 'highRisk', FullAssessmentSubmission> = {
  healthy: {
    subjectCode: 'CS-PT-VIG-01',
    syntheticName: 'Optimal Reference (Synth)',
    ageYears: 36,
    biologicalSex: 'female',
    systolicBp: 112,
    diastolicBp: 72,
    restingHeartRateBpm: 62,
    heightCm: 168,
    weightKg: 61,
    totalCholMgDl: 170,
    ldlCholMgDl: 88,
    hdlCholMgDl: 64,
    triglyceridesMgDl: 88,
    fastingGlucoseMgDl: 86,
    hba1cPct: 5.1,
    hasDiabetes: false,
    hasHypertension: false,
    onBpMeds: false,
    onStatin: false,
    smokingHistory: 'never',
    cigarettesPerDay: 0,
    familyHistoryPrematureChd: false,
    priorCardiovascularHistory: 'none',
    physicalActivityLevel: 'active_aha_goal',
    weeklyActiveMinutes: 210,
    dietaryPattern: 'balanced_mediterranean',
    sleepHoursPerNight: 7.5,
    stressLevel: 'low',
    lifestyleNotes: 'Meets AHA ≥150 min/week aerobic benchmark.',
  },
  metabolic: {
    subjectCode: 'CS-PT-VIG-02',
    syntheticName: 'Metabolic Syndrome (Synth)',
    ageYears: 54,
    biologicalSex: 'male',
    systolicBp: 142,
    diastolicBp: 88,
    restingHeartRateBpm: 78,
    heightCm: 177,
    weightKg: 94,
    totalCholMgDl: 232,
    ldlCholMgDl: 148,
    hdlCholMgDl: 38,
    triglyceridesMgDl: 230,
    fastingGlucoseMgDl: 138,
    hba1cPct: 7.1,
    hasDiabetes: true,
    hasHypertension: true,
    onBpMeds: true,
    onStatin: true,
    smokingHistory: 'former',
    cigarettesPerDay: 0,
    familyHistoryPrematureChd: true,
    priorCardiovascularHistory: 'none',
    physicalActivityLevel: 'insufficient',
    weeklyActiveMinutes: 55,
    dietaryPattern: 'standard_mixed',
    sleepHoursPerNight: 6.2,
    stressLevel: 'moderate',
    lifestyleNotes: 'Structured nutrition & aerobic titration target.',
  },
  highRisk: {
    subjectCode: 'CS-PT-VIG-03',
    syntheticName: 'High-Risk Refractory (Synth)',
    ageYears: 67,
    biologicalSex: 'male',
    systolicBp: 164,
    diastolicBp: 96,
    restingHeartRateBpm: 88,
    heightCm: 174,
    weightKg: 91,
    totalCholMgDl: 258,
    ldlCholMgDl: 178,
    hdlCholMgDl: 34,
    triglyceridesMgDl: 245,
    fastingGlucoseMgDl: 122,
    hba1cPct: 6.2,
    hasDiabetes: false,
    hasHypertension: true,
    onBpMeds: true,
    onStatin: false,
    smokingHistory: 'current',
    cigarettesPerDay: 18,
    familyHistoryPrematureChd: true,
    priorCardiovascularHistory: 'angina_cad',
    physicalActivityLevel: 'sedentary',
    weeklyActiveMinutes: 20,
    dietaryPattern: 'high_sodium_processed',
    sleepHoursPerNight: 5.5,
    stressLevel: 'high',
    lifestyleNotes: 'High multifactorial risk vignette with active smoking.',
  },
};

function FieldHeader({
  htmlFor,
  label,
  specKey,
  required = true,
}: {
  htmlFor: string;
  label: string;
  specKey: keyof typeof FIELD_REFERENCE_SPECS;
  required?: boolean;
}) {
  const spec = FIELD_REFERENCE_SPECS[specKey];
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        <Label htmlFor={htmlFor}>
          {label} {required && <span className="text-risk-high">*</span>}
        </Label>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`Reference guidance for ${label}`}
              className="cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs space-y-1 text-[11px] leading-relaxed">
            <p className="font-semibold text-foreground">{spec.sourceName}</p>
            <p>{spec.referenceSummary}</p>
            <p className="text-[10px] text-primary">Intended use: {spec.intendedUse}</p>
          </TooltipContent>
        </Tooltip>
      </div>
      <span className="font-mono-tabular text-[10px] text-muted-foreground">
        {spec.unit} ({spec.plausibleMin}–{spec.plausibleMax})
      </span>
    </div>
  );
}

function ReferenceStatusPill({ info }: { info: ReferenceRangeClassification }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[10px]">
      <span
        className={cn(
          'font-medium',
          info.tone === 'low' && 'text-risk-low',
          info.tone === 'borderline' && 'text-risk-borderline',
          info.tone === 'intermediate' && 'text-risk-intermediate',
          info.tone === 'high' && 'text-risk-high',
          info.tone === 'neutral' && 'text-muted-foreground',
        )}
      >
        {info.category}
      </span>
      <span className="text-muted-foreground">{info.sourceCitation}</span>
    </div>
  );
}

export function NewAssessmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const patients = useClinicalCohortStore((s) => s.patients);
  const assessmentDraft = useClinicalCohortStore((s) => s.assessmentDraft);
  const saveAssessmentDraft = useClinicalCohortStore((s) => s.saveAssessmentDraft);
  const clearAssessmentDraft = useClinicalCohortStore((s) => s.clearAssessmentDraft);
  const submitAssessment = useClinicalCohortStore((s) => s.submitAssessment);
  const pushToast = useAppStore((s) => s.pushToast);

  const requestedPatientId = searchParams.get('patient');
  const initialPatient =
    (requestedPatientId && patients.find((p) => p.id === requestedPatientId)) || patients[0];

  const [step, setStep] = useState<number>(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [form, setForm] = useState<FullAssessmentSubmission>(() =>
    patientToForm(initialPatient),
  );
  const [errors, setErrors] = useState<Partial<Record<keyof FullAssessmentSubmission, string>>>({});
  const [draftRestoredNotice, setDraftRestoredNotice] = useState(false);

  const bmi = computeBmi(form.heightCm, form.weightKg);
  const bmiInfo = classifyWhoBmi(bmi);
  const bpInfo = classifyBloodPressureAccAha(form.systolicBp, form.diastolicBp);
  const hrInfo = classifyRestingHeartRate(form.restingHeartRateBpm);
  const tcInfo = classifyTotalCholNcep(form.totalCholMgDl);
  const ldlInfo = classifyLdlNcep(form.ldlCholMgDl);
  const hdlInfo = classifyHdlNcep(form.hdlCholMgDl);
  const tgInfo = classifyTriglyceridesNcep(form.triglyceridesMgDl);
  const fpgInfo = classifyFastingGlucoseAda(form.fastingGlucoseMgDl);
  const hba1cInfo = classifyHba1cAda(form.hba1cPct);

  const pulsePressure = computePulsePressure(form.systolicBp, form.diastolicBp);
  const map = computeMeanArterialPressure(form.systolicBp, form.diastolicBp);

  const liveRisk = useMemo(
    () =>
      computeFraminghamLikeRisk({
        ageYears: form.ageYears,
        biologicalSex: form.biologicalSex,
        totalCholMgDl: form.totalCholMgDl,
        hdlCholMgDl: form.hdlCholMgDl,
        systolicBp: form.systolicBp,
        onBpMeds: form.onBpMeds,
        isSmoker: form.smokingHistory === 'current',
        hasDiabetes: form.hasDiabetes,
      }),
    [form],
  );
  const liveTier = classifyRiskTier(liveRisk);

  const updateField = <K extends keyof FullAssessmentSubmission>(
    key: K,
    val: FullAssessmentSubmission[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const updateNum = (key: keyof FullAssessmentSubmission, raw: string) => {
    updateField(key, parseNumericFieldInput(raw) as FullAssessmentSubmission[typeof key]);
  };

  const selectLinkedPatient = (patientId: string) => {
    soundEngine.playSelect();
    const target = patients.find((p) => p.id === patientId);
    if (!target) return;
    setForm(patientToForm(target));
    setErrors({});
    setStep(0);
    setCompletedSteps([]);
  };

  const loadPreset = (key: 'healthy' | 'metabolic' | 'highRisk') => {
    soundEngine.playSelect();
    setForm(PRESETS[key]);
    setErrors({});
  };

  const validateStep = (targetStep: number): boolean => {
    const parsed = fullSchema.safeParse(form);
    if (parsed.success) {
      setErrors({});
      return true;
    }

    const fieldsForStep = STEP_FIELDS[targetStep] ?? [];
    const stepErrMap: Partial<Record<keyof FullAssessmentSubmission, string>> = {};
    let hasStepIssue = false;

    for (const issue of parsed.error.issues) {
      const pathKey = issue.path[0] as keyof FullAssessmentSubmission | undefined;
      if (!pathKey) continue;
      if (targetStep === 5 || fieldsForStep.includes(pathKey)) {
        if (!stepErrMap[pathKey]) stepErrMap[pathKey] = issue.message;
        hasStepIssue = true;
      }
    }

    if (hasStepIssue) {
      soundEngine.playAlert();
      setErrors(stepErrMap);
      const firstMsg = Object.values(stepErrMap).find(Boolean);
      pushToast({
        title: `Section ${STEPS[targetStep].code} Validation Failed`,
        description: firstMsg ?? 'Please fix highlighted bounds.',
        variant: 'destructive',
      });
      return false;
    }

    setErrors({});
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    soundEngine.playSelect();
    setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const goPrev = () => {
    soundEngine.playTap();
    setErrors({});
    setStep((s) => Math.max(0, s - 1));
  };

  const handleSaveDraft = () => {
    saveAssessmentDraft(step, form);
    soundEngine.playSuccess();
    pushToast({
      title: 'Assessment Draft Saved Locally',
      description: `Saved progress at Step ${step + 1} (${STEPS[step].label}) for ${form.subjectCode}.`,
      variant: 'success',
    });
  };

  const handleRestoreDraft = () => {
    if (!assessmentDraft) return;
    soundEngine.playSelect();
    setForm(assessmentDraft.form);
    setStep(assessmentDraft.step);
    setErrors({});
    setDraftRestoredNotice(true);
    pushToast({
      title: 'Saved Draft Restored',
      description: `Resumed draft saved at ${new Date(assessmentDraft.savedAtIso).toLocaleTimeString()}.`,
      variant: 'success',
    });
  };

  const handleFinalSubmit = () => {
    const parsed = fullSchema.safeParse(form);
    if (!parsed.success) {
      soundEngine.playAlert();
      const map: Partial<Record<keyof FullAssessmentSubmission, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FullAssessmentSubmission | undefined;
        if (key && !map[key]) map[key] = issue.message;
      }
      setErrors(map);
      // Jump to earliest failing step
      const failStep = STEPS.findIndex((s) =>
        (STEP_FIELDS[s.id] ?? []).some((f) => Boolean(map[f])),
      );
      if (failStep >= 0) setStep(failStep);
      pushToast({
        title: 'Physiological Validation Failed',
        description: parsed.error.issues[0]?.message,
        variant: 'destructive',
      });
      return;
    }

    const result = submitAssessment(parsed.data);
    soundEngine.playSuccess();
    pushToast({
      title: `Assessment Submitted (${result.patient.subjectCode})`,
      description: `10-Yr Score: ${formatPercent(result.entry.riskProbability)} — saved to patient profile & dashboard stream.`,
      variant: 'success',
    });
    navigate(`/patients/${result.patient.id}`);
  };

  const actions = useMemo(
    () => (
      <div className="flex flex-nowrap items-center gap-1.5">
        <Button variant="outline" size="sm" onClick={handleSaveDraft} className="shrink-0 whitespace-nowrap">
          <Save className="h-3.5 w-3.5" />
          Save Draft
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => loadPreset('healthy')}
          className="shrink-0 whitespace-nowrap"
        >
          Preset: Healthy
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => loadPreset('highRisk')}
          className="shrink-0 whitespace-nowrap"
        >
          Preset: High Risk
        </Button>
      </div>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step, form],
  );
  useTopbarActions(actions);

  const progressPct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <PageTransition className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Cardiovascular Assessment Intake
            </h1>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              SYNTHETIC PROTOTYPE WORKFLOW
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Structured 5-section clinical intake with sourced guideline bounds, live physiological validation, draft saving, and pre-submission review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={form.patientId ?? ''} onValueChange={selectLinkedPatient}>
            <SelectTrigger className="h-8 w-[240px] text-xs" aria-label="Select patient subject">
              <SelectValue placeholder="Link synthetic patient..." />
            </SelectTrigger>
            <SelectContent>
              {patients.map((pt) => (
                <SelectItem key={pt.id} value={pt.id}>
                  {pt.subjectCode} • {pt.displayLabel}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/patients/new')}
            className="h-8 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5" />
            New Patient
          </Button>
        </div>
      </div>

      {/* Restore / Clear Saved Draft Banner */}
      {assessmentDraft && !draftRestoredNotice && (
        <div className="glass-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border-primary/35 bg-primary/10 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4 shrink-0 text-primary" />
            <span>
              <strong>Saved Draft Available:</strong> Step {assessmentDraft.step + 1} (
              {STEPS[assessmentDraft.step]?.label}) for{' '}
              <span className="font-mono-tabular font-semibold">{assessmentDraft.form.subjectCode}</span>{' '}
              saved at {new Date(assessmentDraft.savedAtIso).toLocaleTimeString()}.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={handleRestoreDraft} className="h-7 text-xs">
              Restore Draft
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                clearAssessmentDraft();
                soundEngine.playTap();
              }}
              className="h-7 text-xs"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Multi-Step Progress Stepper */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">
              Step {step + 1} of {STEPS.length}: <strong>{STEPS[step].label}</strong>
            </span>
            <span className="font-mono-tabular text-primary font-semibold">{progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-250 ease-[var(--ease-out)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
            {STEPS.map((s) => {
              const isCurrent = step === s.id;
              const isDone = completedSteps.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id < step || isDone) {
                      soundEngine.playSelect();
                      setStep(s.id);
                    } else if (s.id === step + 1) {
                      goNext();
                    }
                  }}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] font-medium transition-colors',
                    isCurrent
                      ? 'border-primary bg-primary/14 text-foreground'
                      : isDone
                        ? 'border-border-strong bg-surface-elevated/60 text-foreground hover:border-primary/40'
                        : 'border-border bg-surface-elevated/25 text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono-tabular text-[10px] font-semibold',
                      isCurrent
                        ? 'bg-primary text-primary-foreground'
                        : isDone
                          ? 'bg-risk-low text-white'
                          : 'bg-surface-elevated text-muted-foreground',
                    )}
                  >
                    {isDone && !isCurrent ? <Check className="h-3 w-3" /> : s.code}
                  </span>
                  <span className="truncate">{s.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {Object.values(errors).some(Boolean) && (
        <div
          role="alert"
          className="glass-surface flex items-start gap-2.5 rounded-xl border-risk-high/40 bg-risk-high/10 p-3.5 text-xs text-foreground"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
          <div className="space-y-0.5">
            <p className="font-semibold">Validation Check Required</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {Object.entries(errors)
                .filter(([, msg]) => Boolean(msg))
                .map(([k, msg]) => (
                  <li key={k}>{msg}</li>
                ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Main Wizard Step Content */}
        <div className="space-y-5 lg:col-span-8">
          {/* SECTION A: DEMOGRAPHICS */}
          {step === 0 && (
            <Card soundOnHover>
              <CardHeader>
                <CardTitle className="text-sm">Section A — Subject Demographics</CardTitle>
                <CardDescription>
                  De-identified patient identifier, synthetic name, age, and biological sex required by risk baselines.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="a-code">
                    Patient Identifier <span className="text-risk-high">*</span>
                  </Label>
                  <Input
                    id="a-code"
                    value={form.subjectCode}
                    onChange={(e) => updateField('subjectCode', e.target.value)}
                    className="font-mono-tabular uppercase"
                  />
                  {errors.subjectCode && <p className="text-[11px] text-risk-high">{errors.subjectCode}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="a-name">
                    Synthetic Display Name <span className="text-risk-high">*</span>
                  </Label>
                  <Input
                    id="a-name"
                    value={form.syntheticName}
                    onChange={(e) => updateField('syntheticName', e.target.value)}
                  />
                  {errors.syntheticName && <p className="text-[11px] text-risk-high">{errors.syntheticName}</p>}
                </div>

                <div className="space-y-1.5">
                  <FieldHeader htmlFor="a-age" label="Age" specKey="ageYears" />
                  <Input
                    id="a-age"
                    type="number"
                    value={Number.isNaN(form.ageYears) ? '' : form.ageYears}
                    onChange={(e) => updateNum('ageYears', e.target.value)}
                    className="font-mono-tabular"
                  />
                  {errors.ageYears && <p className="text-[11px] text-risk-high">{errors.ageYears}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label>
                    Biological Sex <span className="text-risk-high">*</span>
                  </Label>
                  <Select
                    value={form.biologicalSex}
                    onValueChange={(v) => {
                      soundEngine.playSelect();
                      updateField('biologicalSex', v as BiologicalSex);
                    }}
                  >
                    <SelectTrigger aria-label="Biological Sex">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          )}

          {/* SECTION B: VITAL SIGNS */}
          {step === 1 && (
            <Card soundOnHover>
              <CardHeader>
                <CardTitle className="text-sm">Section B — Vital Signs &amp; Anthropometrics</CardTitle>
                <CardDescription>
                  Blood pressure, resting heart rate, height, weight, and automated BMI calculation (ACC/AHA &amp; WHO adult screening references).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1.5">
                    <FieldHeader htmlFor="b-sbp" label="Systolic BP" specKey="systolicBp" />
                    <Input
                      id="b-sbp"
                      type="number"
                      value={Number.isNaN(form.systolicBp) ? '' : form.systolicBp}
                      onChange={(e) => updateNum('systolicBp', e.target.value)}
                      className="font-mono-tabular"
                    />
                    {errors.systolicBp && <p className="text-[11px] text-risk-high">{errors.systolicBp}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <FieldHeader htmlFor="b-dbp" label="Diastolic BP" specKey="diastolicBp" />
                    <Input
                      id="b-dbp"
                      type="number"
                      value={Number.isNaN(form.diastolicBp) ? '' : form.diastolicBp}
                      onChange={(e) => updateNum('diastolicBp', e.target.value)}
                      className="font-mono-tabular"
                    />
                    {errors.diastolicBp && <p className="text-[11px] text-risk-high">{errors.diastolicBp}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <FieldHeader htmlFor="b-hr" label="Resting Heart Rate" specKey="restingHeartRateBpm" />
                    <Input
                      id="b-hr"
                      type="number"
                      value={Number.isNaN(form.restingHeartRateBpm) ? '' : form.restingHeartRateBpm}
                      onChange={(e) => updateNum('restingHeartRateBpm', e.target.value)}
                      className="font-mono-tabular"
                    />
                    <ReferenceStatusPill info={hrInfo} />
                    {errors.restingHeartRateBpm && (
                      <p className="text-[11px] text-risk-high">{errors.restingHeartRateBpm}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <FieldHeader htmlFor="b-height" label="Height" specKey="heightCm" />
                    <Input
                      id="b-height"
                      type="number"
                      value={Number.isNaN(form.heightCm) ? '' : form.heightCm}
                      onChange={(e) => updateNum('heightCm', e.target.value)}
                      className="font-mono-tabular"
                    />
                    {errors.heightCm && <p className="text-[11px] text-risk-high">{errors.heightCm}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <FieldHeader htmlFor="b-weight" label="Weight" specKey="weightKg" />
                    <Input
                      id="b-weight"
                      type="number"
                      step="0.5"
                      value={Number.isNaN(form.weightKg) ? '' : form.weightKg}
                      onChange={(e) => updateNum('weightKg', e.target.value)}
                      className="font-mono-tabular"
                    />
                    {errors.weightKg && <p className="text-[11px] text-risk-high">{errors.weightKg}</p>}
                  </div>

                  <div className="flex flex-col justify-end">
                    <div className="rounded-xl border border-border bg-surface-elevated/60 p-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">BMI (Auto)</span>
                        <span className="font-mono-tabular font-semibold">{bmi} kg/m²</span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-primary">{bmiInfo.category}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Clinic BP Reading Context ({bpInfo.sourceCitation})
                    </span>
                    <div className="mt-1">
                      <ReferenceStatusPill info={bpInfo} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-mono-tabular">
                    <span>Pulse Pressure: <strong>{pulsePressure} mmHg</strong></span>
                    <span>MAP: <strong>{map} mmHg</strong></span>
                  </div>
                </div>

                {((Number.isFinite(form.systolicBp) && form.systolicBp > 180) ||
                  (Number.isFinite(form.diastolicBp) && form.diastolicBp > 120)) && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-risk-high/45 bg-risk-high/10 px-3.5 py-2.5 text-xs text-foreground"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
                    <span>
                      <strong className="font-semibold text-risk-high">
                        Simulated Hypertensive Crisis Threshold (&gt;180 / &gt;120 mmHg):
                      </strong>{' '}
                      Entered blood pressure ({form.systolicBp}/{form.diastolicBp} mmHg) exceeds ACC/AHA crisis thresholds. In a real clinical workflow, urgent repeat measurement and prompt clinical evaluation would be required. Stage 2 synthetic demo only.
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* SECTION C: BLOOD BIOMARKERS */}
          {step === 2 && (
            <Card soundOnHover>
              <CardHeader>
                <CardTitle className="text-sm">Section C — Fasting Blood Biomarkers</CardTitle>
                <CardDescription>
                  Lipid and glycemic laboratory markers annotated with NCEP ATP III and ADA Standards of Care screening categories.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <FieldHeader htmlFor="c-tc" label="Total Cholesterol" specKey="totalCholMgDl" />
                  <Input
                    id="c-tc"
                    type="number"
                    value={Number.isNaN(form.totalCholMgDl) ? '' : form.totalCholMgDl}
                    onChange={(e) => updateNum('totalCholMgDl', e.target.value)}
                    className="font-mono-tabular"
                  />
                  <ReferenceStatusPill info={tcInfo} />
                  {errors.totalCholMgDl && <p className="text-[11px] text-risk-high">{errors.totalCholMgDl}</p>}
                </div>

                <div className="space-y-1.5">
                  <FieldHeader htmlFor="c-ldl" label="LDL Cholesterol" specKey="ldlCholMgDl" />
                  <Input
                    id="c-ldl"
                    type="number"
                    value={Number.isNaN(form.ldlCholMgDl) ? '' : form.ldlCholMgDl}
                    onChange={(e) => updateNum('ldlCholMgDl', e.target.value)}
                    className="font-mono-tabular"
                  />
                  <ReferenceStatusPill info={ldlInfo} />
                  {errors.ldlCholMgDl && <p className="text-[11px] text-risk-high">{errors.ldlCholMgDl}</p>}
                </div>

                <div className="space-y-1.5">
                  <FieldHeader htmlFor="c-hdl" label="HDL Cholesterol" specKey="hdlCholMgDl" />
                  <Input
                    id="c-hdl"
                    type="number"
                    value={Number.isNaN(form.hdlCholMgDl) ? '' : form.hdlCholMgDl}
                    onChange={(e) => updateNum('hdlCholMgDl', e.target.value)}
                    className="font-mono-tabular"
                  />
                  <ReferenceStatusPill info={hdlInfo} />
                  {errors.hdlCholMgDl && <p className="text-[11px] text-risk-high">{errors.hdlCholMgDl}</p>}
                </div>

                <div className="space-y-1.5">
                  <FieldHeader htmlFor="c-tg" label="Triglycerides" specKey="triglyceridesMgDl" />
                  <Input
                    id="c-tg"
                    type="number"
                    value={Number.isNaN(form.triglyceridesMgDl) ? '' : form.triglyceridesMgDl}
                    onChange={(e) => updateNum('triglyceridesMgDl', e.target.value)}
                    className="font-mono-tabular"
                  />
                  <ReferenceStatusPill info={tgInfo} />
                  {errors.triglyceridesMgDl && <p className="text-[11px] text-risk-high">{errors.triglyceridesMgDl}</p>}
                </div>

                <div className="space-y-1.5">
                  <FieldHeader htmlFor="c-fpg" label="Blood Glucose (Fasting)" specKey="fastingGlucoseMgDl" />
                  <Input
                    id="c-fpg"
                    type="number"
                    value={Number.isNaN(form.fastingGlucoseMgDl) ? '' : form.fastingGlucoseMgDl}
                    onChange={(e) => updateNum('fastingGlucoseMgDl', e.target.value)}
                    className="font-mono-tabular"
                  />
                  <ReferenceStatusPill info={fpgInfo} />
                  {errors.fastingGlucoseMgDl && (
                    <p className="text-[11px] text-risk-high">{errors.fastingGlucoseMgDl}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <FieldHeader htmlFor="c-a1c" label="HbA1c" specKey="hba1cPct" />
                  <Input
                    id="c-a1c"
                    type="number"
                    step="0.1"
                    value={Number.isNaN(form.hba1cPct) ? '' : form.hba1cPct}
                    onChange={(e) => updateNum('hba1cPct', e.target.value)}
                    className="font-mono-tabular"
                  />
                  <ReferenceStatusPill info={hba1cInfo} />
                  {errors.hba1cPct && <p className="text-[11px] text-risk-high">{errors.hba1cPct}</p>}
                </div>
              </CardContent>
            </Card>
          )}

          {/* SECTION D: MEDICAL HISTORY */}
          {step === 3 && (
            <Card soundOnHover>
              <CardHeader>
                <CardTitle className="text-sm">Section D — Clinical &amp; Medical History</CardTitle>
                <CardDescription>
                  Prior diagnoses, pharmacotherapy exposure, smoking status, and premature family cardiovascular history.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                    <Label htmlFor="d-dm" className="cursor-pointer">Diabetes Mellitus</Label>
                    <Switch
                      id="d-dm"
                      checked={form.hasDiabetes}
                      onCheckedChange={(v) => updateField('hasDiabetes', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                    <Label htmlFor="d-htn" className="cursor-pointer">Hypertension History</Label>
                    <Switch
                      id="d-htn"
                      checked={form.hasHypertension}
                      onCheckedChange={(v) => updateField('hasHypertension', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                    <Label htmlFor="d-bpmed" className="cursor-pointer">Antihypertensive Medication</Label>
                    <Switch
                      id="d-bpmed"
                      checked={form.onBpMeds}
                      onCheckedChange={(v) => updateField('onBpMeds', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                    <Label htmlFor="d-statin" className="cursor-pointer">Statin / Lipid Therapy</Label>
                    <Switch
                      id="d-statin"
                      checked={form.onStatin}
                      onCheckedChange={(v) => updateField('onStatin', v)}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="d-fam" className="cursor-pointer">
                      Family History of Premature CHD
                    </Label>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label="Premature family CHD definition"
                          className="cursor-pointer text-muted-foreground hover:text-foreground"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs text-[11px]">
                        Typically defined as premature ASCVD in a first-degree male relative (&lt;55 yrs) or female
                        relative (&lt;65 yrs) in prevention guidelines.
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Switch
                    id="d-fam"
                    checked={form.familyHistoryPrematureChd}
                    onCheckedChange={(v) => updateField('familyHistoryPrematureChd', v)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Smoking History <span className="text-risk-high">*</span></Label>
                    <Select
                      value={form.smokingHistory}
                      onValueChange={(v) => {
                        soundEngine.playSelect();
                        updateField('smokingHistory', v as SmokingHistoryStatus);
                      }}
                    >
                      <SelectTrigger aria-label="Smoking History">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="never">Never Smoked</SelectItem>
                        <SelectItem value="former">Former Smoker</SelectItem>
                        <SelectItem value="current">Current Smoker</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {form.smokingHistory === 'current' ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="d-cigs">Cigarettes / Day</Label>
                      <Input
                        id="d-cigs"
                        type="number"
                        value={form.cigarettesPerDay}
                        onChange={(e) => updateNum('cigarettesPerDay', e.target.value)}
                        className="font-mono-tabular"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label>Previous Cardiovascular History <span className="text-risk-high">*</span></Label>
                      <Select
                        value={form.priorCardiovascularHistory}
                        onValueChange={(v) => {
                          soundEngine.playSelect();
                          updateField('priorCardiovascularHistory', v as PriorCvdHistoryType);
                        }}
                      >
                        <SelectTrigger aria-label="Previous Cardiovascular History">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None Known</SelectItem>
                          <SelectItem value="angina_cad">Stable Angina / Known CAD</SelectItem>
                          <SelectItem value="prior_mi">Prior Myocardial Infarction</SelectItem>
                          <SelectItem value="prior_stroke_tia">Prior Stroke / TIA</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {form.smokingHistory === 'current' && (
                  <div className="space-y-1.5">
                    <Label>Previous Cardiovascular History <span className="text-risk-high">*</span></Label>
                    <Select
                      value={form.priorCardiovascularHistory}
                      onValueChange={(v) => {
                        soundEngine.playSelect();
                        updateField('priorCardiovascularHistory', v as PriorCvdHistoryType);
                      }}
                    >
                      <SelectTrigger aria-label="Previous Cardiovascular History">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None Known</SelectItem>
                        <SelectItem value="angina_cad">Stable Angina / Known CAD</SelectItem>
                        <SelectItem value="prior_mi">Prior Myocardial Infarction</SelectItem>
                        <SelectItem value="prior_stroke_tia">Prior Stroke / TIA</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* SECTION E: LIFESTYLE */}
          {step === 4 && (
            <Card soundOnHover>
              <CardHeader>
                <CardTitle className="text-sm">Section E — Physical Activity &amp; Lifestyle Context</CardTitle>
                <CardDescription>
                  Structured activity benchmarking against AHA ≥150 min/week moderate aerobic activity guidance plus diet and sleep factors.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Physical Activity Tier <span className="text-risk-high">*</span></Label>
                    <Select
                      value={form.physicalActivityLevel}
                      onValueChange={(v) => {
                        soundEngine.playSelect();
                        updateField('physicalActivityLevel', v as PhysicalActivityLevel);
                      }}
                    >
                      <SelectTrigger aria-label="Physical Activity Tier">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sedentary">Sedentary (&lt;30 min/wk)</SelectItem>
                        <SelectItem value="insufficient">Below Target (30–149 min/wk)</SelectItem>
                        <SelectItem value="active_aha_goal">Meets AHA Target (150+ min/wk)</SelectItem>
                        <SelectItem value="high_endurance">High Conditioning (300+ min/wk)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <FieldHeader htmlFor="e-mins" label="Weekly Active Minutes" specKey="weeklyActiveMinutes" />
                    <Input
                      id="e-mins"
                      type="number"
                      value={Number.isNaN(form.weeklyActiveMinutes) ? '' : form.weeklyActiveMinutes}
                      onChange={(e) => updateNum('weeklyActiveMinutes', e.target.value)}
                      className="font-mono-tabular"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      {form.weeklyActiveMinutes >= 150
                        ? 'Meets AHA ≥150 min/wk moderate aerobic guideline'
                        : 'Below AHA ≥150 min/wk moderate aerobic guideline'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Dietary Pattern</Label>
                    <Select
                      value={form.dietaryPattern}
                      onValueChange={(v) => {
                        soundEngine.playSelect();
                        updateField('dietaryPattern', v as DietaryPatternType);
                      }}
                    >
                      <SelectTrigger aria-label="Dietary Pattern">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="balanced_mediterranean">Mediterranean / DASH-Aligned</SelectItem>
                        <SelectItem value="standard_mixed">Standard Mixed Intake</SelectItem>
                        <SelectItem value="high_sodium_processed">High Sodium / Ultra-Processed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="e-sleep">Sleep (hrs/night)</Label>
                      <Input
                        id="e-sleep"
                        type="number"
                        step="0.5"
                        value={Number.isNaN(form.sleepHoursPerNight) ? '' : form.sleepHoursPerNight}
                        onChange={(e) => updateNum('sleepHoursPerNight', e.target.value)}
                        className="font-mono-tabular"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Stress Load</Label>
                      <Select
                        value={form.stressLevel}
                        onValueChange={(v) => {
                          soundEngine.playSelect();
                          updateField('stressLevel', v as 'low' | 'moderate' | 'high');
                        }}
                      >
                        <SelectTrigger aria-label="Stress Load">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="e-notes">Lifestyle &amp; Modifiable Factors Notes (Non-PII)</Label>
                  <Textarea
                    id="e-notes"
                    value={form.lifestyleNotes ?? ''}
                    onChange={(e) => updateField('lifestyleNotes', e.target.value)}
                    placeholder="Optional concise summary of exercise capacity, sodium moderation, smoking cessation readiness..."
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* STEP 6: REVIEW BEFORE SUBMISSION */}
          {step === 5 && (
            <Card soundOnHover>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <ClipboardCheck className="h-4 w-4 text-primary" />
                      Pre-Submission Clinical Intake Review
                    </CardTitle>
                    <CardDescription>
                      Inspect all five synthetic sections prior to computing final cohort risk stratification and logging.
                    </CardDescription>
                  </div>
                  <Badge variant="low" className="font-mono-tabular text-[10px]">
                    <CheckCircle2 className="h-3 w-3" />
                    Validated
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">A. Demographics</span>
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-mono-tabular text-foreground">
                    {form.subjectCode} • {form.syntheticName}
                  </p>
                  <p className="text-muted-foreground">
                    {form.ageYears} yrs • {form.biologicalSex === 'male' ? 'Male' : 'Female'}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">B. Vital Signs</span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-mono-tabular text-foreground">
                    BP {form.systolicBp}/{form.diastolicBp} mmHg • HR {form.restingHeartRateBpm} bpm
                  </p>
                  <p className="text-muted-foreground">
                    {form.heightCm} cm, {form.weightKg} kg (BMI {bmi} kg/m² — {bmiInfo.category})
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">C. Blood Biomarkers</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-mono-tabular text-foreground">
                    TC {form.totalCholMgDl} • LDL {form.ldlCholMgDl} • HDL {form.hdlCholMgDl} • TG {form.triglyceridesMgDl} mg/dL
                  </p>
                  <p className="font-mono-tabular text-muted-foreground">
                    Fasting Glucose {form.fastingGlucoseMgDl} mg/dL • HbA1c {form.hba1cPct}%
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">D. Medical History</span>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-foreground">
                    HTN: {form.hasHypertension ? 'Yes' : 'No'} • DM: {form.hasDiabetes ? 'Yes' : 'No'} • Smoker:{' '}
                    {form.smokingHistory}
                  </p>
                  <p className="text-muted-foreground">
                    Family Premature CHD: {form.familyHistoryPrematureChd ? 'Yes' : 'No'} • Prior CVD:{' '}
                    {form.priorCardiovascularHistory}
                  </p>
                </div>

                <div className="sm:col-span-2 rounded-xl border border-border bg-surface-elevated/50 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">E. Lifestyle Factors</span>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-foreground">
                    Activity: {form.weeklyActiveMinutes} min/wk ({form.physicalActivityLevel.replace(/_/g, ' ')}) •
                    Diet: {form.dietaryPattern.replace(/_/g, ' ')} • Sleep: {form.sleepHoursPerNight}h • Stress:{' '}
                    {form.stressLevel}
                  </p>
                  {form.lifestyleNotes && (
                    <p className="text-muted-foreground">{form.lifestyleNotes}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Bottom Wizard Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={goPrev}
                disabled={step === 0}
              >
                <ArrowLeft className="h-4 w-4" />
                Previous Step
              </Button>
              <Button type="button" variant="ghost" onClick={handleSaveDraft}>
                <Save className="h-4 w-4" />
                Save Draft
              </Button>
            </div>

            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={goNext}>
                Next: {STEPS[step + 1].label}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleFinalSubmit}>
                Submit Assessment &amp; Open Profile
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Right Live Reference Telemetry Preview */}
        <div className="lg:col-span-4">
          <SpatialGlassCard specularTone="teal" soundOnHover className="sticky top-24">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Live Reference Score
                </CardTitle>
                <Badge variant="outline" className="font-mono-tabular text-[10px]">
                  STAGE 2 DEMO SCORE
                </Badge>
              </div>
              <CardDescription>
                Real-time deterministic Framingham-aligned risk approximation prior to cohort save.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-border bg-surface-elevated/60 p-4 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Estimated 10-Yr CHD Risk
                </p>
                <p className="mt-1 font-mono-tabular text-3xl font-bold text-foreground">
                  <NumberFlow
                    value={Number((liveRisk * 100).toFixed(1))}
                    format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                    suffix="%"
                  />
                </p>
                <div className="mt-2.5 flex justify-center">
                  <RiskTierBadge tier={liveTier} />
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">ACC/AHA BP</span>
                  <span className="font-medium text-foreground">{bpInfo.category.split(' (')[0]}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">WHO BMI</span>
                  <span className="font-mono-tabular font-medium text-foreground">
                    {bmi} ({bmiInfo.category.split(' (')[0]})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">ADA HbA1c</span>
                  <span className="font-mono-tabular font-medium text-foreground">
                    {Number.isFinite(form.hba1cPct)
                      ? `${form.hba1cPct}% (${hba1cInfo.category.split(' (')[0]})`
                      : 'Pending entry'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">AHA Activity Goal</span>
                  <span className="font-mono-tabular font-medium text-foreground">
                    {Number.isFinite(form.weeklyActiveMinutes) ? form.weeklyActiveMinutes : 0} min/wk
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Activity className="h-3.5 w-3.5 text-telemetry-cyan" />
                  Pulse Pressure: <strong className="font-mono-tabular text-foreground">{pulsePressure}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <HeartPulse className="h-3.5 w-3.5 text-primary" />
                  MAP: <strong className="font-mono-tabular text-foreground">{map}</strong>
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => {
                  soundEngine.playSelect();
                  setForm(patientToForm(initialPatient));
                  setStep(0);
                  setErrors({});
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Form Values
              </Button>
            </CardContent>
          </SpatialGlassCard>
        </div>
      </div>
    </PageTransition>
  );
}
