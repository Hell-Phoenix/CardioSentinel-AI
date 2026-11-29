import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Heart,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider, Switch } from '@/components/ui/controls';
import { Input, Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DEFAULT_PERSONAL_PROFILE } from '@/data/personalMockData';
import { soundEngine } from '@/lib/soundEngine';
import { cn, computeBmi } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';
import type { PersonalGoalFocus, PersonalProfile } from '@/types/personal';

const WIZARD_STEPS = [
  { id: 'welcome', label: 'Welcome & Profile' },
  { id: 'basics', label: 'About You' },
  { id: 'history', label: 'Health History' },
  { id: 'lifestyle', label: 'Habits & Family' },
  { id: 'consent', label: 'Consent & Launch' },
];

const GOAL_CARDS: Array<{ id: PersonalGoalFocus; title: string; subtitle: string }> = [
  {
    id: 'stay_proactive',
    title: 'Stay Proactive & Informed',
    subtitle: 'Understand heart wellness trends in simple language.',
  },
  {
    id: 'blood_pressure_balance',
    title: 'Track Blood Pressure Calmly',
    subtitle: 'Build a steady seated morning log before clinic checkups.',
  },
  {
    id: 'fitness_stamina',
    title: 'Build Activity & Sleep Stamina',
    subtitle: 'Follow weekly movement goals and resting pulse trends.',
  },
  {
    id: 'prepare_doctor_visit',
    title: 'Prepare for a Doctor Visit',
    subtitle: 'Organize clear questions and trend notes to share with your physician.',
  },
];

export function PersonalOnboardingPage() {
  const navigate = useNavigate();
  const pushToast = useAppStore((s) => s.pushToast);
  const existingProfile = usePersonalHealthStore((s) => s.profile);
  const completeOnboarding = usePersonalHealthStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<PersonalProfile>(() => ({
    ...existingProfile,
    consentLocalStorage: existingProfile.consentLocalStorage || true,
  }));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bmi = useMemo(
    () => computeBmi(form.heightCm || 166, form.weightKg || 66),
    [form.heightCm, form.weightKg],
  );

  const validateCurrentStep = (): boolean => {
    setErrorMsg(null);
    if (step === 0 && form.displayName.trim().length < 2) {
      setErrorMsg('Please enter a preferred name or nickname (at least 2 characters).');
      soundEngine.playAlert();
      return false;
    }
    if (step === 1) {
      if (!Number.isFinite(form.ageYears) || form.ageYears < 18 || form.ageYears > 105) {
        setErrorMsg('Please enter an adult age between 18 and 105 years for wellness estimates.');
        soundEngine.playAlert();
        return false;
      }
      if (!Number.isFinite(form.heightCm) || form.heightCm < 120 || form.heightCm > 230) {
        setErrorMsg('Please enter height between 120 and 230 cm.');
        soundEngine.playAlert();
        return false;
      }
      if (!Number.isFinite(form.weightKg) || form.weightKg < 35 || form.weightKg > 250) {
        setErrorMsg('Please enter weight between 35 and 250 kg.');
        soundEngine.playAlert();
        return false;
      }
    }
    if (step === 4 && !form.consentLocalStorage) {
      setErrorMsg('Please confirm local-browser storage consent so your demo profile can load cleanly.');
      soundEngine.playAlert();
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    soundEngine.playSelect();
    setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1));
  };

  const handleComplete = () => {
    if (!validateCurrentStep()) return;
    completeOnboarding({
      ...form,
      displayName: form.displayName.trim(),
      handleLabel: 'Demo Member • Personal Sanctuary',
    });
    soundEngine.playSuccess();
    pushToast({
      title: `Welcome to Your Heart Sanctuary, ${form.displayName.trim()}`,
      description: 'Personal dashboard configured locally using synthetic demonstration profiles.',
      variant: 'success',
    });
    navigate('/personal');
  };

  const progressPct = Math.round(((step + 1) / WIZARD_STEPS.length) * 100);

  return (
    <PageTransition className="mx-auto w-full max-w-4xl space-y-5 py-2">
      {/* Step Header & Progress */}
      <SpatialGlassCard specularTone="rose" className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Badge className="personal-heart-pill text-[10px]">
                <Heart className="h-3 w-3" />
                Guided Personal Setup
              </Badge>
              <span className="font-mono-tabular text-xs text-muted-foreground">
                Step {step + 1} of {WIZARD_STEPS.length}
              </span>
            </div>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground">
              {WIZARD_STEPS[step].label}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Plain-English setup to personalize your wellness views. Stored only in your browser for local simulation.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              soundEngine.playSelect();
              setForm(DEFAULT_PERSONAL_PROFILE);
              setErrorMsg(null);
            }}
            className="shrink-0"
          >
            Fill Demo Profile
          </Button>
        </div>

        {/* Visual Step Bar */}
        <div className="mt-5 space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 ease-[var(--ease-out)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-[11px]">
            {WIZARD_STEPS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  if (idx <= step) {
                    soundEngine.playSelect();
                    setStep(idx);
                  }
                }}
                className={cn(
                  'cursor-pointer truncate rounded-lg px-2 py-1 text-left transition-colors',
                  idx === step
                    ? 'bg-primary/15 font-semibold text-primary'
                    : idx < step
                      ? 'text-foreground hover:bg-glass-pill'
                      : 'text-muted-foreground opacity-60',
                )}
              >
                {idx + 1}. {st.label}
              </button>
            ))}
          </div>
        </div>
      </SpatialGlassCard>

      {errorMsg && (
        <div
          role="alert"
          className="glass-surface rounded-2xl border-risk-high/45 bg-risk-high/10 px-4 py-3 text-xs font-medium text-risk-high"
        >
          {errorMsg}
        </div>
      )}

      {/* Step 1: Welcome & Account Profile */}
      {step === 0 && (
        <Card className="personal-sanctuary-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Welcome to CardioSentinel Personal
            </CardTitle>
            <CardDescription>
              A calm space to keep track of everyday heart habits, home measurements, and questions for your doctor—without medical jargon.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onb-name">What should we call you? (First name or nickname)</Label>
                <Input
                  id="onb-name"
                  value={form.displayName}
                  onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                  placeholder="e.g. Maya"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Measurement Style</Label>
                <Select
                  value={form.preferredUnits}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setForm((f) => ({ ...f, preferredUnits: v as 'us' | 'metric' }));
                  }}
                >
                  <SelectTrigger aria-label="Preferred display units">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="us">US Conventional (mmHg, mg/dL, kg/lbs)</SelectItem>
                    <SelectItem value="metric">International SI (mmHg, kg, cm)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>What brings you here today?</Label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {GOAL_CARDS.map((goal) => {
                  const selected = form.goalFocus === goal.id;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        setForm((f) => ({ ...f, goalFocus: goal.id }));
                      }}
                      className={cn(
                        'cs-press cursor-pointer rounded-2xl border p-3.5 text-left transition-colors',
                        selected
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-surface-elevated/45 hover:border-border-strong',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{goal.title}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-primary" />}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                        {goal.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Basic Demographics */}
      {step === 1 && (
        <Card className="personal-sanctuary-card">
          <CardHeader>
            <CardTitle className="text-base">A Few Everyday Basics</CardTitle>
            <CardDescription>
              Used only so educational tools calculate BMI and compare age-matched population patterns responsibly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onb-age">Age (Years)</Label>
                <Input
                  id="onb-age"
                  type="number"
                  value={Number.isNaN(form.ageYears) ? '' : form.ageYears}
                  onChange={(e) => setForm((f) => ({ ...f, ageYears: Number(e.target.value) }))}
                  className="font-mono-tabular"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Biological Sex (for reference baselines)</Label>
                <Select
                  value={form.biologicalSex}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setForm((f) => ({ ...f, biologicalSex: v as 'female' | 'male' }));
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

              <div className="space-y-1.5">
                <Label htmlFor="onb-height">Height (cm)</Label>
                <Input
                  id="onb-height"
                  type="number"
                  value={Number.isNaN(form.heightCm) ? '' : form.heightCm}
                  onChange={(e) => setForm((f) => ({ ...f, heightCm: Number(e.target.value) }))}
                  className="font-mono-tabular"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onb-weight">Weight (kg)</Label>
                <Input
                  id="onb-weight"
                  type="number"
                  step="0.5"
                  value={Number.isNaN(form.weightKg) ? '' : form.weightKg}
                  onChange={(e) => setForm((f) => ({ ...f, weightKg: Number(e.target.value) }))}
                  className="font-mono-tabular"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-surface-elevated/55 p-4 text-xs">
              <div>
                <p className="font-semibold text-foreground">Body Mass Index (BMI) Snapshot</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  One simple height-to-weight indicator among many; muscle mass and fitness are not reflected by BMI alone.
                </p>
              </div>
              <span className="font-mono-tabular text-lg font-semibold text-primary">
                {bmi} kg/m²
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Health History & Risk Factors */}
      {step === 2 && (
        <Card className="personal-sanctuary-card">
          <CardHeader>
            <CardTitle className="text-base">Your Health Background</CardTitle>
            <CardDescription>
              Share any existing cardiovascular context in plain terms. You can update these anytime.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  id: 'onb-htn',
                  key: 'hasHypertension' as const,
                  title: 'Told you have high blood pressure?',
                  hint: 'Helpful for blood pressure trend context.',
                },
                {
                  id: 'onb-meds',
                  key: 'onBpMeds' as const,
                  title: 'Taking blood pressure medicine?',
                  hint: 'Helps personalize reference models properly.',
                },
                {
                  id: 'onb-chol',
                  key: 'hasHighCholesterol' as const,
                  title: 'History of elevated cholesterol?',
                  hint: 'Or taking cholesterol-lowering medication.',
                },
                {
                  id: 'onb-dm',
                  key: 'hasDiabetes' as const,
                  title: 'History of high blood sugar or diabetes?',
                  hint: 'Type 1 or Type 2 metabolic background.',
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/45 p-3.5"
                >
                  <div>
                    <Label htmlFor={item.id} className="cursor-pointer text-xs font-semibold">
                      {item.title}
                    </Label>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{item.hint}</p>
                  </div>
                  <Switch
                    id={item.id}
                    checked={Boolean(form[item.key])}
                    onCheckedChange={(v) => setForm((f) => ({ ...f, [item.key]: v }))}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label>Smoking History</Label>
              <Select
                value={form.smokingStatus}
                onValueChange={(v) => {
                  soundEngine.playSelect();
                  setForm((f) => ({ ...f, smokingStatus: v as 'never' | 'former' | 'current' }));
                }}
              >
                <SelectTrigger aria-label="Smoking History">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="never">Never smoked regularly</SelectItem>
                  <SelectItem value="former">Used to smoke (quit)</SelectItem>
                  <SelectItem value="current">Currently smoke</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface-elevated/45 p-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="onb-tc" className="text-[11px]">Optional: Total Chol (mg/dL)</Label>
                <Input
                  id="onb-tc"
                  type="number"
                  placeholder="Unknown"
                  value={form.totalCholMgDl ?? ''}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      totalCholMgDl: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="font-mono-tabular"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="onb-hdl" className="text-[11px]">Optional: HDL "Good" Chol (mg/dL)</Label>
                <Input
                  id="onb-hdl"
                  type="number"
                  placeholder="Unknown"
                  value={form.hdlCholMgDl ?? ''}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      hdlCholMgDl: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="font-mono-tabular"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="onb-glu" className="text-[11px]">Optional: Fasting Sugar (mg/dL)</Label>
                <Input
                  id="onb-glu"
                  type="number"
                  placeholder="Unknown"
                  value={form.fastingGlucoseMgDl ?? ''}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      fastingGlucoseMgDl: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="font-mono-tabular"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Lifestyle & Optional Family History */}
      {step === 3 && (
        <Card className="personal-sanctuary-card">
          <CardHeader>
            <CardTitle className="text-base">Everyday Habits &amp; Family Context</CardTitle>
            <CardDescription>
              Daily movement, rest, and optional family background help tailor gentle reminders and insights.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2 rounded-2xl border border-border bg-surface-elevated/45 p-4">
              <div className="flex items-center justify-between text-xs">
                <Label>Weekly Moderate Movement (Brisk walk, cycling, active play)</Label>
                <span className="font-mono-tabular font-semibold text-primary">
                  {form.weeklyExerciseMins} min / week
                </span>
              </div>
              <Slider
                aria-label="Weekly moderate exercise minutes"
                min={0}
                max={360}
                step={10}
                value={[form.weeklyExerciseMins]}
                onValueChange={([v]) => setForm((f) => ({ ...f, weeklyExerciseMins: v }))}
              />
              <p className="text-[11px] text-muted-foreground">
                General adult wellness benchmark is around 150 minutes/week of enjoyable moderate movement.
              </p>
            </div>

            <div className="space-y-2 rounded-2xl border border-border bg-surface-elevated/45 p-4">
              <div className="flex items-center justify-between text-xs">
                <Label>Typical Nightly Sleep</Label>
                <span className="font-mono-tabular font-semibold text-primary">
                  {form.avgSleepHours.toFixed(1)} hours
                </span>
              </div>
              <Slider
                aria-label="Average nightly sleep hours"
                min={4}
                max={10.5}
                step={0.5}
                value={[form.avgSleepHours]}
                onValueChange={([v]) => setForm((f) => ({ ...f, avgSleepHours: v }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Everyday Eating Style</Label>
                <Select
                  value={form.dietStyle}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setForm((f) => ({
                      ...f,
                      dietStyle: v as 'mediterranean' | 'balanced' | 'convenience',
                    }));
                  }}
                >
                  <SelectTrigger aria-label="Everyday Eating Style">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mediterranean">Plant-Forward / Mediterranean Style</SelectItem>
                    <SelectItem value="balanced">Balanced Everyday Meals</SelectItem>
                    <SelectItem value="convenience">Busy / Convenience Heavy</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Optional: Immediate Family Early Heart History</Label>
                <Select
                  value={form.familyEarlyHeartHistory}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setForm((f) => ({
                      ...f,
                      familyEarlyHeartHistory: v as 'none' | 'yes' | 'unsure',
                    }));
                  }}
                >
                  <SelectTrigger aria-label="Optional family history">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No known early history (or prefer not to share)</SelectItem>
                    <SelectItem value="yes">Yes — close relative (parent/sibling)</SelectItem>
                    <SelectItem value="unsure">Unsure / Not known</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 5: Privacy Consent & Dashboard Launch */}
      {step === 4 && (
        <Card className="personal-sanctuary-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Your Health Data &amp; Privacy Consent
            </CardTitle>
            <CardDescription>
              You stay in full control. This Stage 2 personal portal runs strictly inside your browser without uploading data to external servers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/50 p-4">
                <div>
                  <Label htmlFor="c-local" className="cursor-pointer text-xs font-semibold">
                    Local Browser Storage Consent (Required)
                  </Label>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Saves your synthetic demo preferences, tracker entries, and reminders locally on this device only.
                  </p>
                </div>
                <Switch
                  id="c-local"
                  checked={form.consentLocalStorage}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, consentLocalStorage: v }))}
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/50 p-4">
                <div>
                  <Label htmlFor="c-edu" className="cursor-pointer text-xs font-semibold">
                    Enable Personalized Educational Insights
                  </Label>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Displays plain-English explanations of how sleep, exercise, lipids, and blood pressure relate to long-term wellness.
                  </p>
                </div>
                <Switch
                  id="c-edu"
                  checked={form.consentEducationalInsights}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, consentEducationalInsights: v }))}
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/50 p-4">
                <div>
                  <Label htmlFor="c-doc" className="cursor-pointer text-xs font-semibold">
                    Keep Doctor Connect Sharing Off by Default
                  </Label>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Nothing is prepared or simulated as shared until you explicitly pick records in Doctor Connect.
                  </p>
                </div>
                <Switch
                  id="c-doc"
                  checked={form.consentDoctorSharingDefaultOff}
                  onCheckedChange={(v) =>
                    setForm((f) => ({ ...f, consentDoctorSharingDefaultOff: v }))
                  }
                />
              </div>
            </div>

            <div className="rounded-2xl border border-primary/30 bg-primary/8 p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Ready to Set Up Your Personal Heart Sanctuary
              </div>
              <p className="mt-1 text-muted-foreground">
                Profile for <strong>{form.displayName}</strong> ({form.ageYears}y, BMI {bmi} kg/m²,{' '}
                {form.weeklyExerciseMins} min/wk movement) will populate your Personal Dashboard immediately.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Footer Wizard Actions */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0}
          onClick={() => {
            soundEngine.playSelect();
            setErrorMsg(null);
            setStep((s) => Math.max(0, s - 1));
          }}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        {step < WIZARD_STEPS.length - 1 ? (
          <Button type="button" onClick={handleNext}>
            Continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" onClick={handleComplete}>
            <UserCheck className="h-4 w-4" />
            Launch My Personal Dashboard
          </Button>
        )}
      </div>
    </PageTransition>
  );
}
