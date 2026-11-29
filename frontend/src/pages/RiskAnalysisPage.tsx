import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  Database,
  Download,
  FilePlus2,
  Info,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ClinicalChartCard,
  ShapWaterfallChart,
  TrajectoryLineChart,
} from '@/components/charts/ClinicalCharts';
import {
  GlobalFeatureImportanceChart,
  PatientVsCohortComparisonChart,
  RiskDistributionContextChart,
  ShapSummaryBeeswarmChart,
  TrackACalibrationDiagram,
} from '@/components/charts/RiskAnalyticsCharts';
import { RiskTierBadge } from '@/components/common/ClinicalStates';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider, Switch } from '@/components/ui/controls';
import { Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/overlays';
import { THEME_PALETTES } from '@/config/theme';
import {
  evaluateDataCompleteness,
  PREDICTION_TASK_PROFILES,
  runDemonstrationRiskAnalysis,
} from '@/features/risk/riskAnalysisEngine';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { cn, formatPercent } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useClinicalCohortStore } from '@/stores/useClinicalCohortStore';
import type { TargetEndpoint } from '@/types/clinical';

function ExpandableInterpretationSection({
  title,
  badgeText,
  badgeTone = 'outline',
  items,
  defaultOpen = false,
}: {
  title: string;
  badgeText: string;
  badgeTone?: 'outline' | 'high' | 'borderline' | 'low';
  items: string[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-border bg-surface-elevated/45">
      <button
        type="button"
        onClick={() => {
          soundEngine.playSelect();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-surface-elevated/70"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span>{title}</span>
          <Badge variant={badgeTone} className="font-mono-tabular text-[10px]">
            {badgeText}
          </Badge>
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-out)]',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <div className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <ul className="list-disc space-y-1.5 pl-4">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function RiskAnalysisPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];

  const patients = useClinicalCohortStore((s) => s.patients);
  const mockLatencyMs = useAppStore((s) => s.mockLatencyMs);
  const pushToast = useAppStore((s) => s.pushToast);

  const initialPatientId = searchParams.get('patient') ?? patients[0].id;
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId);
  const basePatient = patients.find((p) => p.id === selectedPatientId) ?? patients[0];

  const [selectedTask, setSelectedTask] = useState<TargetEndpoint>('10yr_chd');
  const [reviewOpen, setReviewOpen] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [analysisTimestamp, setAnalysisTimestamp] = useState<string>(() =>
    new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  );

  // What-If modifiable state initialized from basePatient or URL parameters
  const [sbp, setSbp] = useState<number>(() => {
    const q = Number(searchParams.get('sbp'));
    return Number.isFinite(q) && q > 0 ? q : basePatient.systolicBp;
  });
  const [chol, setChol] = useState<number>(() => {
    const q = Number(searchParams.get('chol'));
    return Number.isFinite(q) && q > 0 ? q : basePatient.totalCholMgDl;
  });
  const [hdl, setHdl] = useState<number>(() => {
    const q = Number(searchParams.get('hdl'));
    return Number.isFinite(q) && q > 0 ? q : basePatient.hdlCholMgDl;
  });
  const [isSmoker, setIsSmoker] = useState<boolean>(() => {
    const q = searchParams.get('smoker');
    return q !== null ? q === 'true' : basePatient.isSmoker;
  });
  const [hasDiabetes, setHasDiabetes] = useState<boolean>(() => {
    const q = searchParams.get('dm');
    return q !== null ? q === 'true' : basePatient.hasDiabetes;
  });
  const [onBpMeds, setOnBpMeds] = useState<boolean>(() => {
    const q = searchParams.get('bpMeds');
    return q !== null ? q === 'true' : basePatient.onBpMeds;
  });

  const triggerDemoCompute = (toastTitle?: string) => {
    setIsSimulating(true);
    window.setTimeout(() => {
      setAnalysisTimestamp(
        new Date().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      );
      setIsSimulating(false);
      soundEngine.playSuccess();
      if (toastTitle) {
        pushToast({
          title: toastTitle,
          description: `Generated synthetic demo explanation for ${basePatient.subjectCode}.`,
          variant: 'success',
        });
      }
    }, Math.min(350, Math.max(120, mockLatencyMs)));
  };

  const switchPatient = (id: string) => {
    soundEngine.playSelect();
    setSelectedPatientId(id);
    const pt = patients.find((p) => p.id === id);
    if (pt) {
      setSbp(pt.systolicBp);
      setChol(pt.totalCholMgDl);
      setHdl(pt.hdlCholMgDl);
      setIsSmoker(pt.isSmoker);
      setHasDiabetes(pt.hasDiabetes);
      setOnBpMeds(pt.onBpMeds);
      triggerDemoCompute();
    }
  };

  const handleSelectTask = (taskId: TargetEndpoint) => {
    soundEngine.playSelect();
    setSelectedTask(taskId);
    triggerDemoCompute();
  };

  const resetWhatIf = () => {
    soundEngine.playSelect();
    switchPatient(basePatient.id);
  };

  const age = Number(searchParams.get('age')) || basePatient.ageYears;
  const sex = (searchParams.get('sex') as 'male' | 'female') || basePatient.biologicalSex;

  const completeness = useMemo(() => evaluateDataCompleteness(basePatient), [basePatient]);

  const analysis = useMemo(
    () =>
      runDemonstrationRiskAnalysis({
        patient: basePatient,
        taskId: selectedTask,
        ageYears: age,
        biologicalSex: sex,
        systolicBp: sbp,
        totalCholMgDl: chol,
        hdlCholMgDl: hdl,
        isSmoker,
        hasDiabetes,
        onBpMeds,
        completeness,
      }),
    [basePatient, selectedTask, age, sex, sbp, chol, hdl, isSmoker, hasDiabetes, onBpMeds, completeness],
  );

  const deltaAbsolute = analysis.scoreProbability - analysis.baselineProbability;
  const taskList = Object.values(PREDICTION_TASK_PROFILES);

  const exportReport = () => {
    const payload = {
      provenance: 'STAGE 2 SYNTHETIC DEMONSTRATION REPORT (NON-DIAGNOSTIC)',
      subjectCode: basePatient.subjectCode,
      syntheticName: basePatient.displayLabel,
      modelIdentifier: analysis.task.modelId,
      predictionEndpoint: analysis.task.endpointLabel,
      predictionHorizon: analysis.task.horizonLabel,
      analysisTimestamp,
      dataCompletenessPct: completeness.completenessPct,
      estimatedScorePct: Number((analysis.scoreProbability * 100).toFixed(1)),
      baselineScorePct: Number((analysis.baselineProbability * 100).toFixed(1)),
      riskCategoryJustified: analysis.tierJustified ? analysis.tier : 'WITHHELD_OUT_OF_SCOPE',
      categoryJustification: analysis.tierJustificationReason,
      inputs: { age, sex, sbp, chol, hdl, isSmoker, hasDiabetes, onBpMeds },
      explanatoryAssociations: analysis.shapContributions,
      clinicalInterpretation: analysis.interpretation,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${basePatient.subjectCode}-${selectedTask}-demo-analysis.json`;
    a.click();
    URL.revokeObjectURL(url);
    soundEngine.playSuccess();
    pushToast({
      title: 'Demonstration Report Exported',
      description: `Downloaded structured XAI & risk report for ${basePatient.subjectCode}.`,
      variant: 'success',
    });
  };

  const actions = useMemo(
    () => (
      <div className="flex flex-nowrap items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => triggerDemoCompute('Demonstration Analysis Refreshed')}
          className="shrink-0 whitespace-nowrap"
        >
          <Play className="h-3.5 w-3.5 text-primary" />
          Re-Run Demo
        </Button>
        <Button variant="outline" size="sm" onClick={exportReport} className="shrink-0 whitespace-nowrap">
          <Download className="h-3.5 w-3.5" />
          Export JSON
        </Button>
        <Button
          size="sm"
          onClick={() => navigate(`/assessments/new?patient=${basePatient.id}`)}
          className="shrink-0 whitespace-nowrap"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          Assess
        </Button>
      </div>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [basePatient.id, selectedTask, analysis.scoreProbability],
  );
  useTopbarActions(actions);

  return (
    <PageTransition className="space-y-6">
      {/* Header & Provenance Banner */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Cardiovascular AI Risk Analysis
            </h1>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              SYNTHETIC DEMONSTRATION STUB
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            End-to-end explainable Track A demonstration workbench pairing cohort context, task calibration, SHAP attributions, and structured clinical interpretation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={basePatient.id} onValueChange={switchPatient}>
            <SelectTrigger className="h-8 w-[240px] text-xs" aria-label="Select synthetic patient">
              <SelectValue />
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
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => triggerDemoCompute('Demonstration Analysis Executed')}
          >
            <Play className="h-3 w-3 text-primary" />
            Run Demo Simulation
          </Button>
        </div>
      </div>

      {(sbp > 180 || basePatient.diastolicBp > 120) && (
        <div
          role="alert"
          className="glass-surface flex items-start gap-2.5 rounded-xl border-risk-high/45 bg-risk-high/10 px-4 py-3 text-xs text-foreground"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
          <span>
            <strong className="font-semibold text-risk-high">
              Simulated Critical Blood Pressure Alert (&gt;180 / &gt;120 mmHg):
            </strong>{' '}
            Current simulated parameters ({sbp}/{basePatient.diastolicBp} mmHg) exceed ACC/AHA Hypertensive Crisis bounds. Statistical risk percentages do not diagnose acute emergency target-organ events; clinical triage would take immediate precedence.
          </span>
        </div>
      )}

      {/* SECTION 1: 6-STEP STRUCTURED ANALYSIS WORKFLOW */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">Structured Risk Analysis Workflow</CardTitle>
              <CardDescription>
                Follow the governed Track A pipeline from synthetic subject verification through calibrated explanation.
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono-tabular text-[10px]">
              Steps 1–6 Complete • {analysis.task.shortTitle}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Workflow Step Strip */}
          <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3 lg:grid-cols-6">
            {[
              { step: '01', title: 'Select Patient', detail: basePatient.subjectCode },
              { step: '02', title: 'Clinical Info', detail: `${age}y ${sex === 'male' ? 'M' : 'F'} • ${basePatient.systolicBp}/${basePatient.diastolicBp}` },
              { step: '03', title: 'Completeness', detail: `${completeness.completenessPct}% (${completeness.verifiedCount}/${completeness.totalFields})` },
              { step: '04', title: 'Prediction Task', detail: analysis.task.shortTitle },
              { step: '05', title: 'Demo Analysis', detail: isSimulating ? 'Running...' : 'Simulated Output Ready' },
              { step: '06', title: 'Explanations', detail: 'XAI & Review Active' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-border bg-surface-elevated/50 px-3 py-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[10px] font-semibold text-primary">
                    STEP {item.step}
                  </span>
                  <CheckCircle2 className="h-3 w-3 text-risk-low" />
                </div>
                <p className="mt-0.5 font-medium text-foreground">{item.title}</p>
                <p className="truncate font-mono-tabular text-[10px] text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Step 2 & 3 Combined: Clinical Information Review + Data Completeness Check */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-border bg-surface-elevated/40 p-3.5 text-xs lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Step 2 — Clinical Record Snapshot ({basePatient.subjectCode})
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/patients/${basePatient.id}`}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    Open Full Profile &rarr;
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setReviewOpen((v) => !v);
                    }}
                    className="cursor-pointer text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {reviewOpen ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              {reviewOpen && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-lg border border-border bg-background/60 p-2">
                    <span className="text-[10px] text-muted-foreground">Demographics</span>
                    <p className="font-mono-tabular font-semibold">
                      {age}y • {sex === 'male' ? 'Male' : 'Female'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-2">
                    <span className="text-[10px] text-muted-foreground">BP / Resting HR</span>
                    <p className="font-mono-tabular font-semibold">
                      {basePatient.systolicBp}/{basePatient.diastolicBp} • {basePatient.restingHeartRateBpm ?? 72}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-2">
                    <span className="text-[10px] text-muted-foreground">Total / HDL Chol</span>
                    <p className="font-mono-tabular font-semibold">
                      {basePatient.totalCholMgDl} / {basePatient.hdlCholMgDl}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-2">
                    <span className="text-[10px] text-muted-foreground">Glucose / HbA1c</span>
                    <p className="font-mono-tabular font-semibold">
                      {basePatient.fastingGlucoseMgDl} • {basePatient.hba1cPct ?? 5.4}%
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-surface-elevated/40 p-3.5 text-xs lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Step 3 — Data Completeness Audit
                </span>
                <span className="font-mono-tabular font-semibold text-primary">
                  {completeness.completenessPct}% Verified
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background/80">
                <div
                  className={cn(
                    'h-full rounded-full transition-[width] duration-250 ease-[var(--ease-out)]',
                    completeness.completenessPct >= 85
                      ? 'bg-risk-low'
                      : completeness.completenessPct >= 70
                        ? 'bg-risk-borderline'
                        : 'bg-risk-high',
                  )}
                  style={{ width: `${completeness.completenessPct}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {completeness.missingOrEstimatedFields.length === 0
                  ? `All ${completeness.totalFields} model predictors directly observed.`
                  : `${completeness.missingOrEstimatedFields.length} domain(s) missing/estimated: ${completeness.missingOrEstimatedFields[0]}.`}
              </p>
            </div>
          </div>

          {/* Step 4: Prediction Task Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Step 4 — Select Target Prediction Task &amp; Horizon</Label>
              <span className="text-[11px] text-muted-foreground">
                Tasks maintain strict endpoint separation (Framingham vs PREVENT vs CVD 70k vs UCI CAD)
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
              {taskList.map((t) => {
                const active = t.id === selectedTask;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTask(t.id)}
                    className={cn(
                      'cs-press flex cursor-pointer flex-col justify-between rounded-xl border p-3 text-left text-xs transition-colors',
                      active
                        ? 'border-primary bg-primary/14 text-foreground'
                        : 'border-border bg-surface-elevated/35 text-muted-foreground hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{t.shortTitle}</span>
                        <Badge variant={active ? 'default' : 'outline'} className="font-mono-tabular text-[9px]">
                          {t.supportsTenYearRiskCategory ? '10-Yr' : 'Point'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                        {t.endpointLabel}
                      </p>
                    </div>
                    <p className="mt-2 font-mono-tabular text-[10px] text-primary">{t.modelId}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION 2: RESULTS OVERVIEW HERO */}
      <SpatialGlassCard specularTone="cyan" soundOnHover>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">{analysis.task.title}</CardTitle>
                <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
                  SYNTHETIC DEMONSTRATION RESULT
                </Badge>
              </div>
              <CardDescription>
                {analysis.task.modelFamily} • Subject {basePatient.subjectCode} ({basePatient.displayLabel})
              </CardDescription>
            </div>

            <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Evaluated: {analysisTimestamp}</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {/* Primary Risk Score Metric */}
            <div className="rounded-2xl border border-border bg-surface-elevated/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Simulated {analysis.task.supportsTenYearRiskCategory ? 'Risk Score' : 'Task Likelihood'}
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="Probability vs model confidence note"
                      className="cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs text-[11px]">
                    Represents calibrated demonstration endpoint probability—NOT model confidence/certainty and NOT acute MI diagnosis.
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="font-mono-tabular text-3xl font-bold text-foreground">
                  <NumberFlow
                    value={Number((analysis.scoreProbability * 100).toFixed(1))}
                    format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                    suffix="%"
                  />
                </span>
                <span
                  className={cn(
                    'font-mono-tabular text-xs font-semibold',
                    deltaAbsolute <= -0.002
                      ? 'text-risk-low'
                      : deltaAbsolute >= 0.002
                        ? 'text-risk-high'
                        : 'text-muted-foreground',
                  )}
                >
                  <NumberFlow
                    value={Number((deltaAbsolute * 100).toFixed(1))}
                    format={{ minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'always' }}
                    suffix="% vs base"
                  />
                </span>
              </div>
              <p className="mt-1.5 font-mono-tabular text-[11px] text-muted-foreground">
                Interval: ±{(analysis.uncertaintyHalfWidth * 100).toFixed(1)}% • Base rate:{' '}
                {analysis.task.cohortBaseRatePct}%
              </p>
            </div>

            {/* Endpoint & Horizon */}
            <div className="rounded-2xl border border-border bg-surface-elevated/60 p-4 space-y-2 text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Prediction Endpoint
                </span>
                <p className="mt-0.5 font-medium text-foreground">{analysis.task.endpointLabel}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Prediction Horizon
                </span>
                <p className="mt-0.5 font-mono-tabular font-semibold text-primary">
                  {analysis.task.horizonLabel}
                </p>
              </div>
            </div>

            {/* Risk Category (Only Where Justified) */}
            <div className="rounded-2xl border border-border bg-surface-elevated/60 p-4 space-y-2 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Guideline Risk Category
              </span>
              {analysis.tierJustified ? (
                <div className="pt-0.5 space-y-1.5">
                  <RiskTierBadge tier={analysis.tier} />
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {analysis.tierJustificationReason}
                  </p>
                </div>
              ) : (
                <div className="pt-0.5 space-y-1.5">
                  <Badge variant="borderline" className="whitespace-normal text-left">
                    Category Withheld (Scope Guardrail)
                  </Badge>
                  <p className="text-[11px] leading-snug text-risk-borderline">
                    {analysis.tierJustificationReason}
                  </p>
                </div>
              )}
            </div>

            {/* Governance Metadata: Completeness & Model Identifier */}
            <div className="rounded-2xl border border-border bg-surface-elevated/60 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Data Completeness
                </span>
                <span className="font-mono-tabular font-semibold text-foreground">
                  {completeness.completenessPct}% ({completeness.verifiedCount}/{completeness.totalFields})
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Model Identifier
                </span>
                <p className="mt-0.5 flex items-center gap-1.5 font-mono-tabular font-semibold text-foreground">
                  <Cpu className="h-3.5 w-3.5 text-telemetry-cyan shrink-0" />
                  {analysis.task.modelId}
                </p>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Calibration ECE: {analysis.task.calibrationMetrics.ece} • AUROC:{' '}
                {analysis.task.calibrationMetrics.auroc} (Sim)
              </p>
            </div>
          </div>

          {/* Probability vs Confidence Guardrail Strip */}
          <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/8 px-4 py-2.5 text-xs text-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <strong>Probability vs. Model Confidence Guardrail:</strong> The score above represents simulated
              endpoint event probability under the selected dataset framing—NOT model certainty/reliability
              (calibration error is shown separately as ECE {analysis.task.calibrationMetrics.ece}), and never an
              acute heart attack probability when viewing cross-sectional or non-prospective tasks.
            </span>
          </div>
        </CardContent>
      </SpatialGlassCard>

      {/* SECTION 3: EXPLAINABLE AI + COUNTERFACTUAL WHAT-IF */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
              Explainable AI (SHAP &amp; Counterfactual Sensitivity)
            </h2>
            <p className="text-xs text-muted-foreground">
              Explanatory statistical associations within the demonstration model—not causal proof or prescription directives.
            </p>
          </div>
          <Badge variant="outline" className="font-mono-tabular text-[10px]">
            ASSOCIATION ≠ CAUSATION
          </Badge>
        </div>

        <Tabs defaultValue="local">
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="local">Patient Contributions &amp; What-If</TabsTrigger>
            <TabsTrigger value="global">Feature Importance &amp; SHAP Summary Plot</TabsTrigger>
            <TabsTrigger value="comparison">Risk Factor Comparison</TabsTrigger>
          </TabsList>

          <TabsContent value="local" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Interactive What-If Sensitivity Controls */}
            <div className="space-y-5 lg:col-span-5">
              <Card soundOnHover>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Sliders className="h-4 w-4 text-primary" />
                      What-If Sensitivity Simulator
                    </CardTitle>
                    <CardDescription>
                      Adjust modifiable risk factors to inspect live simulated risk &amp; attribution shift.
                    </CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" onClick={resetWhatIf} className="h-7 text-xs">
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </Button>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Systolic Blood Pressure</Label>
                      <span className="font-mono-tabular font-semibold">{sbp} mmHg</span>
                    </div>
                    <Slider min={95} max={200} step={1} value={[sbp]} onValueChange={([v]) => setSbp(v)} />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Total Cholesterol</Label>
                      <span className="font-mono-tabular font-semibold">{chol} mg/dL</span>
                    </div>
                    <Slider min={120} max={340} step={2} value={[chol]} onValueChange={([v]) => setChol(v)} />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>HDL Cholesterol</Label>
                      <span className="font-mono-tabular font-semibold">{hdl} mg/dL</span>
                    </div>
                    <Slider min={25} max={95} step={1} value={[hdl]} onValueChange={([v]) => setHdl(v)} />
                  </div>

                  <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
                    <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-2.5 text-xs">
                      <Label htmlFor="wi-smoke" className="cursor-pointer">Smoker</Label>
                      <Switch id="wi-smoke" checked={isSmoker} onCheckedChange={setIsSmoker} />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-2.5 text-xs">
                      <Label htmlFor="wi-dm" className="cursor-pointer">Diabetes</Label>
                      <Switch id="wi-dm" checked={hasDiabetes} onCheckedChange={setHasDiabetes} />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/45 p-2.5 text-xs">
                      <Label htmlFor="wi-meds" className="cursor-pointer">BP Meds</Label>
                      <Switch id="wi-meds" checked={onBpMeds} onCheckedChange={setOnBpMeds} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Patient-Specific SHAP Waterfall + Attribution Breakdown */}
            <div className="space-y-5 lg:col-span-7">
              <ClinicalChartCard
                title="Patient-Specific Feature Contributions (Local SHAP Sim)"
                description="Red bars mark factors associated with elevated score relative to baseline; teal bars mark risk-lowering associations."
              >
                <ShapWaterfallChart contributions={analysis.shapContributions} />
              </ClinicalChartCard>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Positive &amp; Negative Feature Attributions</CardTitle>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                        <th className="py-2 pr-4 font-medium">Clinical Variable</th>
                        <th className="py-2 pr-4 font-medium">Active Input</th>
                        <th className="py-2 pr-4 font-medium">Direction</th>
                        <th className="py-2 text-right font-medium">SHAP Shift</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-mono-tabular">
                      {analysis.shapContributions.map((item) => (
                        <tr key={item.feature}>
                          <td className="py-2.5 pr-4 font-sans font-medium">{item.displayLabel}</td>
                          <td className="py-2.5 pr-4 text-muted-foreground">{item.valueLabel}</td>
                          <td className="py-2.5 pr-4 font-sans">
                            <Badge variant={item.shapDelta >= 0 ? 'high' : 'low'} className="text-[10px]">
                              {item.shapDelta >= 0 ? 'Risk Elevating (+)' : 'Risk Lowering (−)'}
                            </Badge>
                          </td>
                          <td
                            className={`py-2.5 text-right font-semibold ${
                              item.shapDelta >= 0 ? 'text-risk-high' : 'text-primary'
                            }`}
                          >
                            {item.shapDelta >= 0 ? '+' : ''}
                            {(item.shapDelta * 100).toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="global" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <GlobalFeatureImportanceChart data={analysis.globalImportance} />
            <ShapSummaryBeeswarmChart points={analysis.beeswarmSummary} />
          </TabsContent>

          <TabsContent value="comparison">
            <PatientVsCohortComparisonChart data={analysis.featureComparison} />
          </TabsContent>
        </Tabs>
      </div>

      {/* SECTION 4: ANALYTICS SUITE (RISK DISTRIBUTION, CALIBRATION, TRENDS & HISTORY) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
              Population Calibration &amp; Longitudinal Analytics
            </h2>
            <p className="text-xs text-muted-foreground">
              Cohort risk stratification context, reliability diagram, assessment log, and longitudinal predictor trends.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <RiskDistributionContextChart
            patients={patients}
            activeScorePct={Number((analysis.scoreProbability * 100).toFixed(1))}
          />
          <TrackACalibrationDiagram
            bins={analysis.calibrationBins}
            ece={analysis.task.calibrationMetrics.ece}
            brier={analysis.task.calibrationMetrics.brier}
            slope={analysis.task.calibrationMetrics.slope}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ClinicalChartCard
            title={`10-Year Risk Trajectory (${basePatient.subjectCode})`}
            description="Historical multi-visit risk progression across logged clinic captures."
          >
            <TrajectoryLineChart data={basePatient.riskHistory} />
          </ClinicalChartCard>

          <ClinicalChartCard
            title="Longitudinal Risk Factor Trends (SBP & Cholesterol)"
            description="Observed systolic BP and total cholesterol history across recorded visits."
          >
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={basePatient.riskHistory} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="visitDate" tick={{ fill: palette.textMuted, fontSize: 11 }} />
                  <YAxis tick={{ fill: palette.textMuted, fontSize: 11 }} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: palette.cardSolid,
                      borderColor: palette.borderStrong,
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: palette.textPrimary,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="systolicBp"
                    name="Systolic BP (mmHg)"
                    stroke={palette.risk.high}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalChol"
                    name="Total Chol (mg/dL)"
                    stroke={palette.charts[1]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ClinicalChartCard>
        </div>

        {/* Assessment History Compact Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-sm">Patient Assessment History ({basePatient.subjectCode})</CardTitle>
              <CardDescription>Previously logged baseline and multi-section intakes for this subject.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm" className="h-7 text-xs">
              <Link to={`/patients/${basePatient.id}`}>Full Dossier &rarr;</Link>
            </Button>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Workflow</th>
                  <th className="px-4 py-2 font-medium">Vitals / Biomarkers</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Simulated Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(basePatient.assessments ?? []).map((entry) => (
                  <tr key={entry.id} className="hover:bg-surface-elevated/45">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono-tabular text-muted-foreground">
                      {new Date(entry.recordedAtIso).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-foreground">{entry.assessmentKind}</td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[11px] text-muted-foreground">
                      BP {entry.systolicBp}/{entry.diastolicBp} • LDL {entry.ldlCholMgDl} • HbA1c {entry.hba1cPct}%
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={entry.status === 'Flagged Review' ? 'high' : 'low'}>
                        {entry.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono-tabular font-semibold">
                      {formatPercent(entry.riskProbability)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* SECTION 5: CLINICAL INTERPRETATION PANEL */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Database className="h-4 w-4 text-primary" />
                Structured Clinical Interpretation &amp; Limitations
              </CardTitle>
              <CardDescription>
                Expandable explanation sections summarizing associative drivers, missing data, quality notices, review points, and scope limits.
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono-tabular text-[10px]">
              NON-PRESCRIPTIVE RESEARCH VIEW
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <ExpandableInterpretationSection
            title="1. Contributing Factors (Explanatory Associations)"
            badgeText={`${analysis.interpretation.contributingFactors.length} Drivers`}
            badgeTone="outline"
            items={analysis.interpretation.contributingFactors}
            defaultOpen
          />
          <ExpandableInterpretationSection
            title="2. Missing Information & Imputed Defaults"
            badgeText={
              completeness.missingOrEstimatedFields.length > 0
                ? `${completeness.missingOrEstimatedFields.length} Flagged`
                : 'Complete'
            }
            badgeTone={completeness.missingOrEstimatedFields.length > 0 ? 'borderline' : 'low'}
            items={analysis.interpretation.missingInformation}
          />
          <ExpandableInterpretationSection
            title="3. Data Quality & Applicability Warnings"
            badgeText={
              completeness.qualityWarnings.length > 0
                ? `${completeness.qualityWarnings.length} Notices`
                : 'Nominal'
            }
            badgeTone={completeness.qualityWarnings.length > 0 ? 'high' : 'low'}
            items={analysis.interpretation.dataQualityWarnings}
            defaultOpen={completeness.qualityWarnings.length > 0}
          />
          <ExpandableInterpretationSection
            title="4. Suggested Clinical Review Topics (Non-Directive)"
            badgeText={`${analysis.interpretation.suggestedClinicalReview.length} Items`}
            badgeTone="outline"
            items={analysis.interpretation.suggestedClinicalReview}
          />
          <ExpandableInterpretationSection
            title="5. Model & Dataset Limitations"
            badgeText={analysis.task.shortTitle}
            badgeTone="borderline"
            items={analysis.interpretation.modelLimitations}
            defaultOpen
          />

          <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-risk-borderline/35 bg-risk-borderline/8 px-4 py-3 text-xs text-muted-foreground">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-borderline" />
            <span>
              <strong className="text-foreground">Clinical Responsibility Notice:</strong> CardioSentinel AI does
              not issue medication prescriptions, pharmacologic dosing orders, or definitive diagnostic findings. All
              visualizations reflect synthetic demonstration computations requiring independent clinician assessment.
            </span>
          </div>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
