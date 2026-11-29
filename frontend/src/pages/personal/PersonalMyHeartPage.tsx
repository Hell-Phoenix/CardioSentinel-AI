import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  HeartPulse,
  HelpCircle,
  Info,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { IndividualSafetyMatrixCard } from '@/components/personal/IndividualSafetyMatrixCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/controls';
import { Input, Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PLAIN_ENGLISH_GLOSSARY } from '@/data/personalMockData';
import { soundEngine } from '@/lib/soundEngine';
import { computeFraminghamLikeRisk } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';

const PERSONAL_MODELS = [
  {
    id: '10yr_chd_personal',
    label: '10-Year Heart Health Profile (Framingham-Aligned Demo)',
    horizon: '10-Year Outlook',
    supported: true,
    unsupportedReason: '',
  },
  {
    id: '10yr_prevent_personal',
    label: '10-Year Broad Vascular Outlook (PREVENT-Aligned Demo)',
    horizon: '10-Year Multi-Factor Outlook',
    supported: true,
    unsupportedReason: '',
  },
  {
    id: 'cad_stress_imaging',
    label: 'Exercise Stress & Angiographic Check (Unsupported Home Mode)',
    horizon: 'Diagnostic Clinic Stress Imaging Required',
    supported: false,
    unsupportedReason:
      'Requires clinical exercise ECG stress slopes and hospital fluoroscopy data not available in home assessments. Score is intentionally withheld.',
  },
];

function GlossaryHelper({ glossaryKey }: { glossaryKey: keyof typeof PLAIN_ENGLISH_GLOSSARY }) {
  const [open, setOpen] = useState(false);
  const item = PLAIN_ENGLISH_GLOSSARY[glossaryKey];
  if (!item) return null;

  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => {
          soundEngine.playSelect();
          setOpen((v) => !v);
        }}
        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
      >
        <HelpCircle className="h-3 w-3" />
        {open ? 'Hide explanation' : 'Explain this term'}
      </button>
      {open && (
        <div className="mt-1.5 rounded-xl border border-border bg-surface-elevated/70 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">{item.term}</p>
          <p className="mt-0.5">{item.shortSummary}</p>
          <p className="mt-1 text-primary">{item.everydayContext}</p>
        </div>
      )}
    </div>
  );
}

export function PersonalMyHeartPage() {
  const pushToast = useAppStore((s) => s.pushToast);
  const profile = usePersonalHealthStore((s) => s.profile);
  const trackerEntries = usePersonalHealthStore((s) => s.trackerEntries);
  const savePersonalAssessment = usePersonalHealthStore((s) => s.savePersonalAssessment);

  const latestBp = trackerEntries.find((e) => e.metric === 'blood_pressure');

  const [modelId, setModelId] = useState('10yr_chd_personal');
  const [ageYears, setAgeYears] = useState(profile.ageYears);
  const [biologicalSex, setBiologicalSex] = useState<'female' | 'male'>(profile.biologicalSex);
  const [systolicBp, setSystolicBp] = useState(latestBp?.systolicBp ?? 118);
  const [diastolicBp, setDiastolicBp] = useState(latestBp?.diastolicBp ?? 76);
  const [onBpMeds, setOnBpMeds] = useState(profile.onBpMeds);
  const [hasDiabetes, setHasDiabetes] = useState(profile.hasDiabetes);
  const [smokingStatus, setSmokingStatus] = useState(profile.smokingStatus);
  const [familyHistory, setFamilyHistory] = useState(profile.familyEarlyHeartHistory);
  const [weeklyExerciseMins, setWeeklyExerciseMins] = useState(profile.weeklyExerciseMins);

  const [knowCholesterol, setKnowCholesterol] = useState(profile.totalCholMgDl !== null);
  const [totalChol, setTotalChol] = useState(profile.totalCholMgDl ?? 188);
  const [hdlChol, setHdlChol] = useState(profile.hdlCholMgDl ?? 58);

  const [knowGlucose, setKnowGlucose] = useState(profile.fastingGlucoseMgDl !== null);
  const [fastingGlucose, setFastingGlucose] = useState(profile.fastingGlucoseMgDl ?? 92);

  const activeModel = PERSONAL_MODELS.find((m) => m.id === modelId) ?? PERSONAL_MODELS[0];

  const evaluation = useMemo(() => {
    const missingFields: string[] = [];
    if (!knowCholesterol) missingFields.push('Cholesterol & HDL lab values (required for calibrated lipid weighting)');
    if (!knowGlucose) missingFields.push('Fasting Blood Sugar lab value');
    if (familyHistory === 'unsure') missingFields.push('Optional family history confirmation');

    const totalDomains = 7;
    const presentDomains =
      4 +
      (knowCholesterol ? 1 : 0) +
      (knowGlucose ? 1 : 0) +
      (familyHistory !== 'unsure' ? 1 : 0);
    const completenessPct = Math.round((presentDomains / totalDomains) * 100);

    const outOfAgeBounds = ageYears < 30 || ageYears > 79;
    const canComputeScore = activeModel.supported && knowCholesterol && !outOfAgeBounds;

    let estimatedPct: number | null = null;
    if (canComputeScore) {
      const base = computeFraminghamLikeRisk({
        ageYears,
        biologicalSex,
        totalCholMgDl: totalChol,
        hdlCholMgDl: hdlChol,
        systolicBp,
        onBpMeds,
        isSmoker: smokingStatus === 'current',
        hasDiabetes,
      });
      // Slight gentle educational adjustment for PREVENT scope
      const adjusted =
        modelId === '10yr_prevent_personal'
          ? Math.max(0.01, base * 0.88)
          : base;
      estimatedPct = Number((adjusted * 100).toFixed(1));
    }

    const factors: Array<{ label: string; effect: 'protective' | 'elevating' | 'neutral'; detail: string }> = [];
    if (smokingStatus === 'never') {
      factors.push({ label: 'Smoke-free lifestyle', effect: 'protective', detail: 'Avoids one of the largest preventable cardiovascular stresses.' });
    } else if (smokingStatus === 'current') {
      factors.push({ label: 'Current smoking', effect: 'elevating', detail: 'Major reversible driver; quitting support programs help substantially.' });
    }
    if (systolicBp >= 140) {
      factors.push({ label: `Elevated blood pressure (${systolicBp}/${diastolicBp} mmHg)`, effect: 'elevating', detail: 'Consistent seated readings above 130–140 mmHg raise long-term vessel strain.' });
    } else if (systolicBp <= 122) {
      factors.push({ label: `Calm resting blood pressure (${systolicBp}/${diastolicBp} mmHg)`, effect: 'protective', detail: 'Supports lower arterial wall workload.' });
    }
    if (knowCholesterol && hdlChol >= 55) {
      factors.push({ label: `Healthy HDL ("Good") Cholesterol (${hdlChol} mg/dL)`, effect: 'protective', detail: 'Higher HDL generally associates with protective population baselines.' });
    }
    if (weeklyExerciseMins >= 150) {
      factors.push({ label: `${weeklyExerciseMins} min/week movement goal met`, effect: 'protective', detail: 'Aligned with AHA 150-minute weekly aerobic activity target.' });
    } else {
      factors.push({ label: `Movement below 150 min/wk (${weeklyExerciseMins} min)`, effect: 'neutral', detail: 'Gradually adding daily walking often helps blood pressure & pulse.' });
    }
    if (hasDiabetes) {
      factors.push({ label: 'Blood sugar / diabetes context', effect: 'elevating', detail: 'Careful glucose partnership with your physician is valuable.' });
    }

    const followUps: string[] = [
      'Bring your multi-day resting blood pressure averages so your doctor sees day-to-day trends rather than a single visit spike.',
    ];
    if (!knowCholesterol || !knowGlucose) {
      followUps.push('Ask whether a routine fasting cholesterol and metabolic lab panel makes sense at your next preventive checkup.');
    }
    if (systolicBp >= 135) {
      followUps.push('Confirm proper home cuff size and share morning vs. evening BP readings with your clinician.');
    }
    if (familyHistory === 'yes') {
      followUps.push('Mention early heart history in your close family so preventive screening intervals can be tailored.');
    }

    return {
      completenessPct,
      missingFields,
      canComputeScore,
      outOfAgeBounds,
      estimatedPct,
      factors,
      followUps,
    };
  }, [
    activeModel,
    ageYears,
    biologicalSex,
    systolicBp,
    diastolicBp,
    onBpMeds,
    hasDiabetes,
    smokingStatus,
    familyHistory,
    weeklyExerciseMins,
    knowCholesterol,
    totalChol,
    hdlChol,
    knowGlucose,
    modelId,
  ]);

  const handleSaveToJourney = () => {
    savePersonalAssessment({
      modelProfileId: activeModel.id,
      modelLabel: activeModel.label,
      supportedEndpoint: evaluation.canComputeScore,
      estimatedPct: evaluation.estimatedPct,
      horizonLabel: activeModel.horizon,
      inputsSummary: {
        ageYears,
        systolicBp,
        diastolicBp,
        totalCholMgDl: knowCholesterol ? totalChol : null,
        hdlCholMgDl: knowCholesterol ? hdlChol : null,
        fastingGlucoseMgDl: knowGlucose ? fastingGlucose : null,
        weeklyExerciseMins,
        smokingStatus,
        hasDiabetes,
        familyEarlyHeartHistory: familyHistory,
      },
      completenessPct: evaluation.completenessPct,
      missingFields: evaluation.missingFields,
      topFactors: evaluation.factors,
      followUpTopics: evaluation.followUps,
    });
    soundEngine.playSuccess();
    pushToast({
      title: 'Saved to My Health Journey',
      description: 'You can include this educational summary in Doctor Connect.',
      variant: 'success',
    });
  };

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              My Heart — Guided Risk Reflection
            </h1>
            <Badge className="personal-heart-pill text-[10px]">
              SYNTHETIC EDUCATIONAL DEMO
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Explore how everyday vitals, habits, and lab numbers interact—with transparent explanations and honest model limits.
          </p>
        </div>

        <Button onClick={handleSaveToJourney}>
          <BookmarkCheck className="h-4 w-4" />
          Save to My Health Journey
        </Button>
      </div>

      {/* Urgent non-diagnostic threshold banner if user enters extreme BP */}
      {(systolicBp > 180 || diastolicBp > 120) && (
        <div
          role="alert"
          className="glass-surface flex items-start gap-2.5 rounded-2xl border-risk-high/45 bg-risk-high/10 px-4 py-3 text-xs text-foreground"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
          <span>
            <strong className="font-semibold text-risk-high">
              High Blood Pressure Reading Notice ({systolicBp}/{diastolicBp} mmHg):
            </strong>{' '}
            Readings above 180/120 mmHg fall in urgent evaluation range in clinical guidelines. If these are real measurements—especially with chest pain, headache, or shortness of breath—seek prompt medical attention rather than relying on an educational app.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Plain-English Guided Inputs */}
        <div className="space-y-4 lg:col-span-6">
          <Card className="personal-sanctuary-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">1. Choose an Educational Reference Model</CardTitle>
              <CardDescription>
                Estimates appear only if the selected model supports that health outcome and key numbers are present.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select
                value={modelId}
                onValueChange={(v) => {
                  soundEngine.playSelect();
                  setModelId(v);
                }}
              >
                <SelectTrigger aria-label="Select personal assessment model">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERSONAL_MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card className="personal-sanctuary-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">2. Blood Pressure &amp; Personal Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="mh-age">Age (Years)</Label>
                  <Input
                    id="mh-age"
                    type="number"
                    value={ageYears}
                    onChange={(e) => setAgeYears(Number(e.target.value) || 0)}
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Biological Sex</Label>
                  <Select value={biologicalSex} onValueChange={(v) => setBiologicalSex(v as 'female' | 'male')}>
                    <SelectTrigger aria-label="Biological Sex">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="mh-sbp">Systolic BP (Top Number, mmHg)</Label>
                  <Input
                    id="mh-sbp"
                    type="number"
                    value={systolicBp}
                    onChange={(e) => setSystolicBp(Number(e.target.value) || 0)}
                    className="mt-1 font-mono-tabular"
                  />
                  <GlossaryHelper glossaryKey="systolic_bp" />
                </div>
                <div>
                  <Label htmlFor="mh-dbp">Diastolic BP (Bottom Number, mmHg)</Label>
                  <Input
                    id="mh-dbp"
                    type="number"
                    value={diastolicBp}
                    onChange={(e) => setDiastolicBp(Number(e.target.value) || 0)}
                    className="mt-1 font-mono-tabular"
                  />
                  <GlossaryHelper glossaryKey="diastolic_bp" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3">
                  <Label htmlFor="mh-bpmeds" className="text-xs">Taking BP Medicine?</Label>
                  <Switch id="mh-bpmeds" checked={onBpMeds} onCheckedChange={setOnBpMeds} />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-3">
                  <Label htmlFor="mh-dm" className="text-xs">Diabetes History?</Label>
                  <Switch id="mh-dm" checked={hasDiabetes} onCheckedChange={setHasDiabetes} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="personal-sanctuary-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">3. Labs, Habits &amp; Family History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl border border-border bg-surface-elevated/45 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="mh-know-chol" className="text-xs font-semibold">
                    I know my recent Cholesterol labs
                  </Label>
                  <Switch id="mh-know-chol" checked={knowCholesterol} onCheckedChange={setKnowCholesterol} />
                </div>
                {knowCholesterol && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="mh-tc" className="text-xs">Total Cholesterol (mg/dL)</Label>
                      <Input
                        id="mh-tc"
                        type="number"
                        value={totalChol}
                        onChange={(e) => setTotalChol(Number(e.target.value) || 0)}
                        className="mt-1 font-mono-tabular"
                      />
                      <GlossaryHelper glossaryKey="total_chol" />
                    </div>
                    <div>
                      <Label htmlFor="mh-hdl" className="text-xs">HDL "Good" Chol (mg/dL)</Label>
                      <Input
                        id="mh-hdl"
                        type="number"
                        value={hdlChol}
                        onChange={(e) => setHdlChol(Number(e.target.value) || 0)}
                        className="mt-1 font-mono-tabular"
                      />
                      <GlossaryHelper glossaryKey="hdl_chol" />
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-surface-elevated/45 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="mh-know-glu" className="text-xs font-semibold">
                    I know my Fasting Blood Sugar
                  </Label>
                  <Switch id="mh-know-glu" checked={knowGlucose} onCheckedChange={setKnowGlucose} />
                </div>
                {knowGlucose && (
                  <div>
                    <Label htmlFor="mh-glu" className="text-xs">Fasting Glucose (mg/dL)</Label>
                    <Input
                      id="mh-glu"
                      type="number"
                      value={fastingGlucose}
                      onChange={(e) => setFastingGlucose(Number(e.target.value) || 0)}
                      className="mt-1 font-mono-tabular"
                    />
                    <GlossaryHelper glossaryKey="fasting_glucose" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs">Smoking History</Label>
                  <Select value={smokingStatus} onValueChange={(v) => setSmokingStatus(v as typeof smokingStatus)}>
                    <SelectTrigger aria-label="Smoking History">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="never">Never</SelectItem>
                      <SelectItem value="former">Former</SelectItem>
                      <SelectItem value="current">Current</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Family History</Label>
                  <Select value={familyHistory} onValueChange={(v) => setFamilyHistory(v as typeof familyHistory)}>
                    <SelectTrigger aria-label="Family History">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None Reported</SelectItem>
                      <SelectItem value="yes">Yes (Early)</SelectItem>
                      <SelectItem value="unsure">Unsure</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="mh-ex" className="text-xs">Exercise (min/wk)</Label>
                  <Input
                    id="mh-ex"
                    type="number"
                    value={weeklyExerciseMins}
                    onChange={(e) => setWeeklyExerciseMins(Number(e.target.value) || 0)}
                    className="font-mono-tabular"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Transparent Educational Results Interface */}
        <div className="space-y-4 lg:col-span-6">
          <SpatialGlassCard specularTone={evaluation.canComputeScore ? 'teal' : 'rose'} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-[var(--personal-rose)]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {activeModel.horizon}
                </span>
              </div>
              <Badge variant="outline" className="font-mono-tabular text-[10px]">
                Completeness: {evaluation.completenessPct}%
              </Badge>
            </div>

            {evaluation.canComputeScore && evaluation.estimatedPct !== null ? (
              <div className="mt-4">
                <div className="flex items-baseline gap-2 font-mono-tabular">
                  <span className="text-4xl font-bold tracking-tight text-foreground">
                    <NumberFlow
                      value={evaluation.estimatedPct}
                      format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                      suffix="%"
                    />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Simulated 10-Yr Reference Estimate (Unvalidated Demo)
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Think of this educational statistic as an illustrative group average—out of 100 demo profiles with matching numbers, roughly{' '}
                  <strong className="text-foreground">{Math.max(1, Math.round(evaluation.estimatedPct))}</strong> would experience a cardiovascular event over 10 years in historical reference cohorts.
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-risk-borderline/40 bg-risk-borderline/10 p-4 text-xs">
                <p className="font-semibold text-foreground">
                  Numerical Score Intentionally Withheld
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {!activeModel.supported
                    ? activeModel.unsupportedReason
                    : evaluation.outOfAgeBounds
                      ? 'Reference equations apply only between ages 30 and 79.'
                      : 'Cholesterol & HDL values are marked as unknown. Without required inputs, we withhold generating an estimate rather than guessing.'}
                </p>
              </div>
            )}

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-border bg-surface-elevated/60 p-3 text-[11px] text-muted-foreground">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                <strong className="text-foreground">Not an Actual Clinical Prediction:</strong> This front-end formula illustrates epidemiologic concepts only. It cannot diagnose disease or substitute for physician evaluation.
              </span>
            </div>
          </SpatialGlassCard>

          {/* Important Contributing Factors */}
          <Card className="personal-sanctuary-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Sparkles className="h-4 w-4 text-primary" />
                What Shapes This Profile Most
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {evaluation.factors.map((fac) => (
                <div
                  key={fac.label}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface-elevated/45 p-3"
                >
                  <div>
                    <p className="font-semibold text-foreground">{fac.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{fac.detail}</p>
                  </div>
                  <Badge
                    variant={
                      fac.effect === 'protective'
                        ? 'low'
                        : fac.effect === 'elevating'
                          ? 'borderline'
                          : 'outline'
                    }
                    className="shrink-0 text-[10px]"
                  >
                    {fac.effect === 'protective'
                      ? 'Helpful'
                      : fac.effect === 'elevating'
                        ? 'Watch'
                        : 'Context'}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Missing Information & Model Limitations */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="personal-sanctuary-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Missing Information
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed">
                {evaluation.missingFields.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-risk-low">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    All core educational inputs provided.
                  </p>
                ) : (
                  <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                    {evaluation.missingFields.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="personal-sanctuary-card">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Info className="h-3.5 w-3.5 text-primary" />
                  Model Limitations
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
                Population formulas do not capture individual genetics, imaging calcium scores, stress resilience, or acute symptoms. Unvalidated Stage 2 synthetic demo only.
              </CardContent>
            </Card>
          </div>

          {/* Suggested Professional Follow-Up */}
          <Card className="personal-sanctuary-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Suggested Conversation Topics for Your Doctor</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <ul className="list-disc space-y-1.5 pl-4 text-muted-foreground">
                {evaluation.followUps.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
              <div className="pt-2">
                <Link to="/personal/connect" className="text-xs font-medium text-primary hover:underline">
                  Prepare Visit Summary in Doctor Connect &rarr;
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <IndividualSafetyMatrixCard />
    </PageTransition>
  );
}
