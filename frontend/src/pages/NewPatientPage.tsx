import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  Info,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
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
import { classifyWhoBmi, FIELD_REFERENCE_SPECS } from '@/config/clinicalReferences';
import { soundEngine } from '@/lib/soundEngine';
import { computeBmi } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useClinicalCohortStore } from '@/stores/useClinicalCohortStore';
import type { BiologicalSex, PriorCvdHistoryType, SmokingHistoryStatus } from '@/types/clinical';

function createRegistrationSchema(existingCodes: string[]) {
  return z
    .object({
      subjectCode: z
        .string()
        .trim()
        .min(4, 'Identifier must be at least 4 characters (e.g., CS-PT-2001).')
        .max(28, 'Identifier must be 28 characters or fewer.')
        .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers, and hyphens only.'),
      syntheticName: z
        .string()
        .trim()
        .min(2, 'Enter a synthetic display name (at least 2 characters).')
        .max(60, 'Synthetic display name must be 60 characters or fewer.'),
      ageYears: z
        .number({ error: 'Enter a valid numeric age.' })
        .min(18, 'Subject age must be at least 18 years.')
        .max(110, 'Subject age cannot exceed 110 years.'),
      biologicalSex: z.enum(['male', 'female']),
      heightCm: z
        .number({ error: 'Enter numeric height in cm.' })
        .min(FIELD_REFERENCE_SPECS.heightCm.plausibleMin, 'Height must be 110–230 cm.')
        .max(FIELD_REFERENCE_SPECS.heightCm.plausibleMax, 'Height must be 110–230 cm.'),
      weightKg: z
        .number({ error: 'Enter numeric weight in kg.' })
        .min(FIELD_REFERENCE_SPECS.weightKg.plausibleMin, 'Weight must be 30–250 kg.')
        .max(FIELD_REFERENCE_SPECS.weightKg.plausibleMax, 'Weight must be 30–250 kg.'),
      hasHypertension: z.boolean(),
      hasDiabetes: z.boolean(),
      hasDyslipidemia: z.boolean(),
      smokingHistory: z.enum(['never', 'former', 'current']),
      familyHistoryPrematureChd: z.boolean(),
      priorCardiovascularHistory: z.enum(['none', 'angina_cad', 'prior_mi', 'prior_stroke_tia']),
      historyNotes: z.string().max(280, 'History note must be 280 characters or fewer.'),
    })
    .refine((d) => !existingCodes.includes(d.subjectCode.trim().toUpperCase()), {
      message: 'This Patient Identifier is already assigned in the cohort registry.',
      path: ['subjectCode'],
    });
}

function generateNextSubjectCode(existingCodes: string[]): string {
  let num = 1054;
  while (existingCodes.includes(`CS-PT-${num}`)) {
    num += 1;
  }
  return `CS-PT-${num}`;
}

interface FormState {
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
  historyNotes: string;
}

export function NewPatientPage() {
  const navigate = useNavigate();
  const patients = useClinicalCohortStore((s) => s.patients);
  const registerPatient = useClinicalCohortStore((s) => s.registerPatient);
  const setActivePatientId = useAppStore((s) => s.setActivePatientId);
  const pushToast = useAppStore((s) => s.pushToast);

  const existingCodes = useMemo(
    () => patients.map((p) => p.subjectCode.trim().toUpperCase()),
    [patients],
  );

  const [form, setForm] = useState<FormState>(() => ({
    subjectCode: generateNextSubjectCode(existingCodes),
    syntheticName: '',
    ageYears: 52,
    biologicalSex: 'female',
    heightCm: 168,
    weightKg: 71,
    hasHypertension: false,
    hasDiabetes: false,
    hasDyslipidemia: false,
    smokingHistory: 'never',
    familyHistoryPrematureChd: false,
    priorCardiovascularHistory: 'none',
    historyNotes: '',
  }));

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitAction, setSubmitAction] = useState<'profile' | 'assess'>('assess');

  const liveBmi = computeBmi(form.heightCm, form.weightKg);
  const bmiClass = classifyWhoBmi(liveBmi);

  const handleField = <K extends keyof FormState>(key: K, val: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const applyDemoPreset = (preset: 'healthy' | 'cardiometabolic') => {
    soundEngine.playSelect();
    setFieldErrors({});
    if (preset === 'healthy') {
      setForm((prev) => ({
        ...prev,
        syntheticName: 'Maya Lin-Demo',
        ageYears: 39,
        biologicalSex: 'female',
        heightCm: 167,
        weightKg: 60,
        hasHypertension: false,
        hasDiabetes: false,
        hasDyslipidemia: false,
        smokingHistory: 'never',
        familyHistoryPrematureChd: false,
        priorCardiovascularHistory: 'none',
        historyNotes: 'Synthetic wellness cohort volunteer; baseline screening intake.',
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        syntheticName: 'Victor Mercer-Demo',
        ageYears: 61,
        biologicalSex: 'male',
        heightCm: 176,
        weightKg: 94,
        hasHypertension: true,
        hasDiabetes: true,
        hasDyslipidemia: true,
        smokingHistory: 'former',
        familyHistoryPrematureChd: true,
        priorCardiovascularHistory: 'none',
        historyNotes: 'Synthetic cardiometabolic profile on ACEi + statin therapy.',
      }));
    }
  };

  const actions = useMemo(
    () => (
      <div className="flex items-center gap-1.5">
        <Button variant="outline" size="sm" onClick={() => applyDemoPreset('healthy')}>
          Fill Sample: Wellness
        </Button>
        <Button variant="outline" size="sm" onClick={() => applyDemoPreset('cardiometabolic')}>
          Fill Sample: Cardiometabolic
        </Button>
      </div>
    ),
    [],
  );
  useTopbarActions(actions);

  const handleSubmit = (e: React.FormEvent, nextRoute: 'profile' | 'assess') => {
    e.preventDefault();
    const schema = createRegistrationSchema(existingCodes);
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      soundEngine.playAlert();
      const map: Partial<Record<keyof FormState, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormState | undefined;
        if (key && !map[key]) map[key] = issue.message;
      }
      setFieldErrors(map);
      pushToast({
        title: 'Registration Validation Error',
        description: parsed.error.issues[0]?.message ?? 'Please review highlighted fields.',
        variant: 'destructive',
      });
      return;
    }

    const created = registerPatient(parsed.data);
    setActivePatientId(created.id);
    soundEngine.playSuccess();
    pushToast({
      title: `Synthetic Patient Registered (${created.subjectCode})`,
      description: `${created.displayLabel} added to local demonstration registry.`,
      variant: 'success',
    });

    if (nextRoute === 'assess') {
      navigate(`/assessments/new?patient=${created.id}`);
    } else {
      navigate(`/patients/${created.id}`);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Register Synthetic Patient
            </h1>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              SYNTHETIC DEMO • NO PII
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Create a de-identified local demonstration patient dossier and link it directly to Track A assessments.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => navigate('/patients')}>
          Back to Patient Registry
        </Button>
      </div>

      {/* Explicit PII Protection Banner */}
      <div className="glass-surface flex items-start gap-2.5 rounded-xl border-primary/30 bg-primary/8 px-3.5 py-2.5 text-xs text-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          <strong className="font-semibold">Privacy &amp; Synthetic Data Policy:</strong> Use synthetic
          identifiers and demo display names only. Personal contact info, SSN/MRN numbers, addresses, and dates of
          birth are intentionally omitted.
        </span>
      </div>

      {Object.values(fieldErrors).some(Boolean) && (
        <div
          role="alert"
          className="glass-surface flex items-start gap-2.5 rounded-xl border-risk-high/40 bg-risk-high/10 p-3.5 text-xs text-foreground"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
          <div className="space-y-1">
            <p className="font-semibold">Please resolve the highlighted registration fields:</p>
            <ul className="list-disc space-y-0.5 pl-4">
              {Object.entries(fieldErrors)
                .filter(([, msg]) => Boolean(msg))
                .map(([key, msg]) => (
                  <li key={key}>{msg}</li>
                ))}
            </ul>
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => handleSubmit(e, submitAction)}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-8">
          {/* 1. Core Identity & Demographics */}
          <Card soundOnHover>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <UserPlus className="h-4 w-4 text-primary" />
                1. Synthetic Subject Identity &amp; Demographics
              </CardTitle>
              <CardDescription>
                Minimal research demographics stored strictly in local browser storage.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="reg-code">
                    Patient Identifier <span className="text-risk-high">*</span>
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      handleField('subjectCode', generateNextSubjectCode(existingCodes));
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Auto ID
                  </button>
                </div>
                <Input
                  id="reg-code"
                  value={form.subjectCode}
                  onChange={(e) => handleField('subjectCode', e.target.value)}
                  placeholder="CS-PT-1054"
                  className="font-mono-tabular uppercase"
                  aria-invalid={Boolean(fieldErrors.subjectCode)}
                />
                {fieldErrors.subjectCode && (
                  <p className="text-[11px] text-risk-high">{fieldErrors.subjectCode}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="reg-name">
                    Synthetic Display Name <span className="text-risk-high">*</span>
                  </Label>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label="Synthetic name guidance"
                        className="cursor-pointer text-muted-foreground hover:text-foreground"
                      >
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-[11px]">
                      Enter a synthetic alias only (e.g., &ldquo;Maya Lin-Demo&rdquo;). Never enter real patient PII.
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Input
                  id="reg-name"
                  value={form.syntheticName}
                  onChange={(e) => handleField('syntheticName', e.target.value)}
                  placeholder="e.g., Maya Lin-Demo"
                  aria-invalid={Boolean(fieldErrors.syntheticName)}
                />
                {fieldErrors.syntheticName && (
                  <p className="text-[11px] text-risk-high">{fieldErrors.syntheticName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="reg-age">
                    Age <span className="text-risk-high">*</span>
                  </Label>
                  <span className="font-mono-tabular text-[11px] text-muted-foreground">years (18–110)</span>
                </div>
                <Input
                  id="reg-age"
                  type="number"
                  value={Number.isNaN(form.ageYears) ? '' : form.ageYears}
                  onChange={(e) => handleField('ageYears', Number(e.target.value))}
                  className="font-mono-tabular"
                  aria-invalid={Boolean(fieldErrors.ageYears)}
                />
                {fieldErrors.ageYears && (
                  <p className="text-[11px] text-risk-high">{fieldErrors.ageYears}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>
                  Biological Sex <span className="text-risk-high">*</span>
                </Label>
                <Select
                  value={form.biologicalSex}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    handleField('biologicalSex', v as BiologicalSex);
                  }}
                >
                  <SelectTrigger aria-label="Biological Sex">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* 2. Height & Weight */}
          <Card soundOnHover>
            <CardHeader>
              <CardTitle className="text-sm">2. Anthropometrics</CardTitle>
              <CardDescription>
                Height and weight automatically compute adult Body Mass Index (WHO adult screening category).
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="reg-height">
                    Height <span className="text-risk-high">*</span>
                  </Label>
                  <span className="font-mono-tabular text-[11px] text-muted-foreground">cm (110–230)</span>
                </div>
                <Input
                  id="reg-height"
                  type="number"
                  value={Number.isNaN(form.heightCm) ? '' : form.heightCm}
                  onChange={(e) => handleField('heightCm', Number(e.target.value))}
                  className="font-mono-tabular"
                  aria-invalid={Boolean(fieldErrors.heightCm)}
                />
                {fieldErrors.heightCm && (
                  <p className="text-[11px] text-risk-high">{fieldErrors.heightCm}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="reg-weight">
                    Weight <span className="text-risk-high">*</span>
                  </Label>
                  <span className="font-mono-tabular text-[11px] text-muted-foreground">kg (30–250)</span>
                </div>
                <Input
                  id="reg-weight"
                  type="number"
                  step="0.5"
                  value={Number.isNaN(form.weightKg) ? '' : form.weightKg}
                  onChange={(e) => handleField('weightKg', Number(e.target.value))}
                  className="font-mono-tabular"
                  aria-invalid={Boolean(fieldErrors.weightKg)}
                />
                {fieldErrors.weightKg && (
                  <p className="text-[11px] text-risk-high">{fieldErrors.weightKg}</p>
                )}
              </div>

              <div className="flex flex-col justify-end">
                <div className="rounded-xl border border-border bg-surface-elevated/60 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Computed BMI</span>
                    <span className="font-mono-tabular font-semibold text-foreground">{liveBmi} kg/m²</span>
                  </div>
                  <p className="mt-1 text-[10px] text-primary">{bmiClass.category}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 3. Relevant Medical History */}
          <Card soundOnHover>
            <CardHeader>
              <CardTitle className="text-sm">3. Relevant Cardiovascular &amp; Medical History</CardTitle>
              <CardDescription>
                Baseline cardiometabolic conditions and exposure factors (non-identifying).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                  <Label htmlFor="reg-htn" className="cursor-pointer">Hypertension Diagnosis</Label>
                  <Switch
                    id="reg-htn"
                    checked={form.hasHypertension}
                    onCheckedChange={(v) => handleField('hasHypertension', v)}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                  <Label htmlFor="reg-dm" className="cursor-pointer">Diabetes Mellitus</Label>
                  <Switch
                    id="reg-dm"
                    checked={form.hasDiabetes}
                    onCheckedChange={(v) => handleField('hasDiabetes', v)}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                  <Label htmlFor="reg-lip" className="cursor-pointer">Known Dyslipidemia</Label>
                  <Switch
                    id="reg-lip"
                    checked={form.hasDyslipidemia}
                    onCheckedChange={(v) => handleField('hasDyslipidemia', v)}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3 text-xs">
                  <Label htmlFor="reg-fam" className="cursor-pointer">Family History Premature CHD</Label>
                  <Switch
                    id="reg-fam"
                    checked={form.familyHistoryPrematureChd}
                    onCheckedChange={(v) => handleField('familyHistoryPrematureChd', v)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Smoking History</Label>
                  <Select
                    value={form.smokingHistory}
                    onValueChange={(v) => {
                      soundEngine.playSelect();
                      handleField('smokingHistory', v as SmokingHistoryStatus);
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

                <div className="space-y-1.5">
                  <Label>Prior Cardiovascular History</Label>
                  <Select
                    value={form.priorCardiovascularHistory}
                    onValueChange={(v) => {
                      soundEngine.playSelect();
                      handleField('priorCardiovascularHistory', v as PriorCvdHistoryType);
                    }}
                  >
                    <SelectTrigger aria-label="Prior Cardiovascular History">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None Known (Primary Prevention)</SelectItem>
                      <SelectItem value="angina_cad">Stable Angina / Known CAD</SelectItem>
                      <SelectItem value="prior_mi">Prior Myocardial Infarction</SelectItem>
                      <SelectItem value="prior_stroke_tia">Prior Stroke / TIA</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-notes">Relevant Medical History Notes (Non-PII Summary)</Label>
                <Textarea
                  id="reg-notes"
                  value={form.historyNotes}
                  onChange={(e) => handleField('historyNotes', e.target.value)}
                  placeholder="Optional concise summary (e.g., antihypertensive regimen, lipid therapy, research cohort note)..."
                />
                {fieldErrors.historyNotes && (
                  <p className="text-[11px] text-risk-high">{fieldErrors.historyNotes}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Preview & Submission Column */}
        <div className="lg:col-span-4">
          <SpatialGlassCard specularTone="teal" soundOnHover className="sticky top-24">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Registration Summary
                </CardTitle>
                <Badge variant="outline" className="font-mono-tabular text-[10px]">
                  LOCAL DEMO STORE
                </Badge>
              </div>
              <CardDescription>
                Persists synthetic subject locally with initial status &ldquo;Baseline Only&rdquo; until first full intake.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="rounded-xl border border-border bg-surface-elevated/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subject ID</span>
                  <span className="font-mono-tabular font-semibold text-foreground">
                    {form.subjectCode.toUpperCase() || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Synthetic Name</span>
                  <span className="font-medium text-foreground">
                    {form.syntheticName.trim() || 'Not entered yet'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Profile</span>
                  <span className="font-mono-tabular text-foreground">
                    {Number.isFinite(form.ageYears) ? `${form.ageYears}y` : '—'} •{' '}
                    {form.biologicalSex === 'male' ? 'Male' : 'Female'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">BMI (WHO)</span>
                  <span className="font-mono-tabular font-semibold text-primary">
                    <NumberFlow
                      value={liveBmi}
                      format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                      suffix=" kg/m²"
                    />
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  type="submit"
                  className="w-full"
                  onClick={() => setSubmitAction('assess')}
                >
                  Register &amp; Start 5-Step Assessment
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full"
                  onClick={() => setSubmitAction('profile')}
                >
                  Save Patient Profile Only
                </Button>
              </div>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                WHO Adult BMI reference range (&lt;18.5 underweight, 18.5–24.9 normal, 25–29.9 overweight, ≥30
                obesity) is provided strictly for population screening context.
              </p>
            </CardContent>
          </SpatialGlassCard>
        </div>
      </form>
    </PageTransition>
  );
}
