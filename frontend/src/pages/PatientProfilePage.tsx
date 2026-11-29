import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  Edit3,
  FilePlus2,
  HeartPulse,
  ShieldCheck,
  X,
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
import { Drawer } from 'vaul';
import {
  ClinicalChartCard,
  LeadMiniSparkline,
  ShapWaterfallChart,
  TrajectoryLineChart,
} from '@/components/charts/ClinicalCharts';
import { ErrorState, RiskTierBadge } from '@/components/common/ClinicalStates';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
} from '@/config/clinicalReferences';
import { THEME_PALETTES } from '@/config/theme';
import { ECG_PRESET_FIXTURES, generateSyntheticEcgSignals } from '@/data/mockData';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { cn, computeBmi, formatPercent } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useClinicalCohortStore } from '@/stores/useClinicalCohortStore';
import type { BiologicalSex, PhysicalActivityLevel, PriorCvdHistoryType, SmokingHistoryStatus } from '@/types/clinical';

export function PatientProfilePage() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];

  const patients = useClinicalCohortStore((s) => s.patients);
  const activityRecords = useClinicalCohortStore((s) => s.activityRecords);
  const updatePatient = useClinicalCohortStore((s) => s.updatePatient);
  const setActivePatientId = useAppStore((s) => s.setActivePatientId);
  const pushToast = useAppStore((s) => s.pushToast);

  const patient = patients.find((p) => p.id === patientId);

  useEffect(() => {
    if (patient) setActivePatientId(patient.id);
  }, [patient, setActivePatientId]);

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(() => ({
    displayLabel: patient?.displayLabel.replace(' (Synth)', '') ?? '',
    ageYears: patient?.ageYears ?? 50,
    biologicalSex: (patient?.biologicalSex ?? 'male') as BiologicalSex,
    heightCm: patient?.heightCm ?? 172,
    weightKg: patient?.weightKg ?? 75,
    hasHypertension: patient?.hasHypertension ?? false,
    hasDiabetes: patient?.hasDiabetes ?? false,
    smokingHistory: (patient?.smokingHistory ?? (patient?.isSmoker ? 'current' : 'never')) as SmokingHistoryStatus,
    familyHistoryPrematureChd: patient?.familyHistoryPrematureChd ?? false,
    priorCardiovascularHistory: (patient?.priorCardiovascularHistory ?? 'none') as PriorCvdHistoryType,
    weeklyActiveMinutes: patient?.weeklyActiveMinutes ?? 90,
    physicalActivityLevel: (patient?.physicalActivityLevel ?? 'insufficient') as PhysicalActivityLevel,
  }));

  const openEditDrawer = () => {
    if (!patient) return;
    soundEngine.playSelect();
    setEditForm({
      displayLabel: patient.displayLabel.replace(' (Synth)', ''),
      ageYears: patient.ageYears,
      biologicalSex: patient.biologicalSex,
      heightCm: patient.heightCm ?? 172,
      weightKg: patient.weightKg ?? 75,
      hasHypertension: patient.hasHypertension ?? (patient.systolicBp >= 130 || patient.onBpMeds),
      hasDiabetes: patient.hasDiabetes,
      smokingHistory: patient.smokingHistory ?? (patient.isSmoker ? 'current' : 'never'),
      familyHistoryPrematureChd: patient.familyHistoryPrematureChd ?? false,
      priorCardiovascularHistory: patient.priorCardiovascularHistory ?? 'none',
      weeklyActiveMinutes: patient.weeklyActiveMinutes ?? (patient.physicallyActive ? 180 : 60),
      physicalActivityLevel:
        patient.physicalActivityLevel ?? (patient.physicallyActive ? 'active_aha_goal' : 'insufficient'),
    });
    setEditOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    if (
      editForm.displayLabel.trim().length < 2 ||
      editForm.ageYears < 18 ||
      editForm.ageYears > 110 ||
      editForm.heightCm < 110 ||
      editForm.heightCm > 230 ||
      editForm.weightKg < 30 ||
      editForm.weightKg > 250
    ) {
      soundEngine.playAlert();
      pushToast({
        title: 'Edit Validation Failed',
        description: 'Verify name (>=2 chars), age (18–110), height (110–230 cm), and weight (30–250 kg).',
        variant: 'destructive',
      });
      return;
    }

    updatePatient(patient.id, editForm);
    setEditOpen(false);
    soundEngine.playSuccess();
    pushToast({
      title: `Subject Updated (${patient.subjectCode})`,
      description: 'Updated synthetic demographics & history locally.',
      variant: 'success',
    });
  };

  const linkedEcg = useMemo(() => {
    const preset =
      ECG_PRESET_FIXTURES.find((e) => e.id === patient?.latestEcgId) ?? ECG_PRESET_FIXTURES[0];
    const leads = generateSyntheticEcgSignals(preset, 3.0);
    return { preset, leadSample: leads[1]?.samplesMv ?? leads[0].samplesMv };
  }, [patient?.latestEcgId]);

  const patientEcgHistory = useMemo(() => {
    if (!patient) return [];
    return activityRecords.filter((a) => a.patientId === patient.id && a.modality === 'ecg');
  }, [activityRecords, patient]);

  const actions = useMemo(
    () => (
      <>
        <Button variant="outline" size="sm" onClick={() => navigate('/patients')}>
          <ArrowLeft className="h-3.5 w-3.5" />
          All Subjects
        </Button>
        {patient && (
          <Button variant="outline" size="sm" onClick={openEditDrawer}>
            <Edit3 className="h-3.5 w-3.5" />
            Edit Patient
          </Button>
        )}
        <Button
          size="sm"
          onClick={() => navigate(patient ? `/assessments/new?patient=${patient.id}` : '/assessments/new')}
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          New Assessment
        </Button>
      </>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigate, patient?.id],
  );
  useTopbarActions(actions);

  if (!patient) {
    return (
      <ErrorState
        title="Patient Dossier Not Found"
        message={`No synthetic subject matching identifier "${patientId}" exists in the cohort store.`}
        onRetry={() => navigate('/patients')}
      />
    );
  }

  const bpRef = classifyBloodPressureAccAha(patient.systolicBp, patient.diastolicBp);
  const bmiRef = classifyWhoBmi(patient.bmi);
  const hrRef = classifyRestingHeartRate(patient.restingHeartRateBpm ?? 72);
  const tcRef = classifyTotalCholNcep(patient.totalCholMgDl);
  const ldlRef = classifyLdlNcep(patient.ldlCholMgDl ?? Math.max(60, patient.totalCholMgDl - patient.hdlCholMgDl - 28));
  const hdlRef = classifyHdlNcep(patient.hdlCholMgDl);
  const tgRef = classifyTriglyceridesNcep(patient.triglyceridesMgDl ?? 135);
  const gluRef = classifyFastingGlucoseAda(patient.fastingGlucoseMgDl);
  const a1cRef = classifyHba1cAda(patient.hba1cPct ?? (patient.hasDiabetes ? 7.1 : 5.4));

  const assessments = patient.assessments ?? [];

  return (
    <PageTransition className="space-y-5">
      {/* Header Summary Card */}
      <SpatialGlassCard specularTone="teal" soundOnHover>
        <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono-tabular text-xl font-bold tracking-tight">
                {patient.subjectCode}
              </h1>
              <span className="text-sm font-medium text-foreground">{patient.displayLabel}</span>
              <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
                SYNTHETIC DEMO
              </Badge>
              <Badge variant="outline">{patient.sourceCohort}</Badge>
              <RiskTierBadge tier={patient.riskTier} />
            </div>
            <p className="text-xs text-muted-foreground">
              {patient.ageYears} yrs • {patient.biologicalSex === 'male' ? 'Male' : 'Female'} • BMI{' '}
              <span className="font-mono-tabular text-foreground">{patient.bmi} kg/m²</span> • BP{' '}
              <span className="font-mono-tabular text-foreground">
                {patient.systolicBp}/{patient.diastolicBp} mmHg
              </span>{' '}
              • Last Assessed{' '}
              <span className="font-mono-tabular text-foreground">
                {new Date(patient.lastAssessedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={openEditDrawer}>
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={`/risk-analysis?patient=${patient.id}`}>
                <HeartPulse className="h-3.5 w-3.5 text-primary" />
                What-If Risk
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link to={`/ecg-studio?preset=${linkedEcg.preset.id}`}>
                <Activity className="h-3.5 w-3.5" />
                Open Latest ECG
              </Link>
            </Button>
          </div>
        </CardContent>
      </SpatialGlassCard>

      {/* Top 4 Quick Overview Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card soundOnHover>
          <CardContent className="p-4">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Simulated 10-Yr Risk
            </span>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-foreground">
              <NumberFlow
                value={Number((patient.riskProbability * 100).toFixed(1))}
                format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                suffix="%"
              />
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Framingham ref {patient.referenceFraminghamPct}% • PREVENT ref {patient.referencePreventPct}%
            </p>
          </CardContent>
        </Card>

        <Card soundOnHover>
          <CardContent className="p-4">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Hemodynamics ({bpRef.sourceCitation})
            </span>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-foreground">
              {patient.systolicBp}/{patient.diastolicBp} <span className="text-xs font-normal">mmHg</span>
            </p>
            <p className="mt-0.5 text-[11px] text-primary">{bpRef.category}</p>
          </CardContent>
        </Card>

        <Card soundOnHover>
          <CardContent className="p-4">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Assessment Records
            </span>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-foreground">
              <NumberFlow value={assessments.length} />
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Status: {patient.assessmentStatus ?? 'Completed'}
            </p>
          </CardContent>
        </Card>

        <Card soundOnHover>
          <CardContent className="p-4">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              ECG Telemetry Status
            </span>
            <p className="mt-1 text-base font-semibold text-foreground">{patient.latestEcgStatus}</p>
            <p className="mt-0.5 font-mono-tabular text-[11px] text-muted-foreground">
              {Math.max(patientEcgHistory.length, patient.latestEcgId ? 1 : 0)} ECG session(s) linked
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Multimodal 5-Tab Clinical Workspace */}
      <Tabs defaultValue="overview">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="overview">Overview &amp; Risk Timeline</TabsTrigger>
          <TabsTrigger value="demographics">Demographics &amp; History</TabsTrigger>
          <TabsTrigger value="vitals">Vital Signs &amp; Biomarkers</TabsTrigger>
          <TabsTrigger value="assessments">Assessment History ({assessments.length})</TabsTrigger>
          <TabsTrigger value="ecg">ECG History ({Math.max(patientEcgHistory.length, 1)})</TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW & RISK FACTOR TIMELINE */}
        <TabsContent value="overview" className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ClinicalChartCard
              title="Longitudinal 10-Year Risk Trajectory"
              description="Track A multi-visit cardiovascular risk trend across clinic captures"
            >
              <TrajectoryLineChart data={patient.riskHistory} />
            </ClinicalChartCard>

            <ClinicalChartCard
              title="Risk Factor Timeline (SBP & Total Cholesterol)"
              description="Systolic BP (mmHg) and Total Cholesterol (mg/dL) progression over recorded visits"
            >
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={patient.riskHistory} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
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

          <ClinicalChartCard
            title="Local SHAP Feature Attributions"
            description={`Simulated XGBoost risk drivers (${formatPercent(patient.riskProbability)} predicted vs ${patient.referenceFraminghamPct}% Framingham ref)`}
          >
            <ShapWaterfallChart contributions={patient.shapDrivers} />
          </ClinicalChartCard>
        </TabsContent>

        {/* TAB 2: DEMOGRAPHICS & HISTORY */}
        <TabsContent value="demographics" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card soundOnHover>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm">Subject Demographics (Non-PII)</CardTitle>
                <CardDescription>Synthetic registration profile &amp; anthropometrics.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={openEditDrawer} className="h-7 text-xs">
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </Button>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Subject ID</span>
                <p className="mt-1 font-mono-tabular font-semibold">{patient.subjectCode}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Synthetic Name</span>
                <p className="mt-1 font-semibold">{patient.displayLabel}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Age / Sex</span>
                <p className="mt-1 font-mono-tabular font-semibold">
                  {patient.ageYears} yrs • {patient.biologicalSex === 'male' ? 'Male' : 'Female'}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Height / Weight</span>
                <p className="mt-1 font-mono-tabular font-semibold">
                  {patient.heightCm ?? 172} cm • {patient.weightKg ?? 75} kg
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-border bg-surface-elevated/50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Body Mass Index</span>
                  <span className="font-mono-tabular font-semibold">{patient.bmi} kg/m²</span>
                </div>
                <p className="mt-1 text-[11px] text-primary">
                  {bmiRef.category} ({bmiRef.sourceCitation})
                </p>
              </div>
            </CardContent>
          </Card>

          <Card soundOnHover>
            <CardHeader>
              <CardTitle className="text-sm">Medical History &amp; Lifestyle Factors</CardTitle>
              <CardDescription>Recorded cardiometabolic history and AHA activity benchmark.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {(patient.medicalHistorySummary?.length ?? 0) > 0 ? (
                  patient.medicalHistorySummary?.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))
                ) : (
                  <Badge variant="low">No Major Baseline Risk Comorbidities Flagged</Badge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Smoking History</span>
                  <p className="mt-1 font-semibold capitalize">
                    {patient.smokingHistory ?? (patient.isSmoker ? 'Current' : 'Never')}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Prior CVD History</span>
                  <p className="mt-1 font-semibold capitalize">
                    {(patient.priorCardiovascularHistory ?? 'none').replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Physical Activity</span>
                  <p className="mt-1 font-mono-tabular font-semibold">
                    {patient.weeklyActiveMinutes ?? (patient.physicallyActive ? 180 : 60)} min/wk
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">AHA target: ≥150 min/wk</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Medication Regimen</span>
                  <p className="mt-1 font-semibold">
                    {patient.onBpMeds ? 'Antihypertensive' : 'No BP Meds'} •{' '}
                    {patient.onStatin ? 'Statin' : 'No Statin'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: VITAL SIGNS & BIOMARKERS */}
        <TabsContent value="vitals" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: 'Blood Pressure (SBP / DBP)',
                val: `${patient.systolicBp}/${patient.diastolicBp} mmHg`,
                ref: bpRef,
              },
              {
                label: 'Resting Heart Rate',
                val: `${patient.restingHeartRateBpm ?? 72} bpm`,
                ref: hrRef,
              },
              {
                label: 'Total Cholesterol',
                val: `${patient.totalCholMgDl} mg/dL`,
                ref: tcRef,
              },
              {
                label: 'LDL Cholesterol',
                val: `${patient.ldlCholMgDl ?? Math.max(60, patient.totalCholMgDl - patient.hdlCholMgDl - 28)} mg/dL`,
                ref: ldlRef,
              },
              {
                label: 'HDL Cholesterol',
                val: `${patient.hdlCholMgDl} mg/dL`,
                ref: hdlRef,
              },
              {
                label: 'Triglycerides',
                val: `${patient.triglyceridesMgDl ?? 135} mg/dL`,
                ref: tgRef,
              },
              {
                label: 'Fasting Plasma Glucose',
                val: `${patient.fastingGlucoseMgDl} mg/dL`,
                ref: gluRef,
              },
              {
                label: 'HbA1c',
                val: `${patient.hba1cPct ?? (patient.hasDiabetes ? 7.1 : 5.4)}%`,
                ref: a1cRef,
              },
              {
                label: 'Body Mass Index (BMI)',
                val: `${patient.bmi} kg/m²`,
                ref: bmiRef,
              },
            ].map((item) => (
              <Card key={item.label} soundOnHover>
                <CardContent className="p-4 text-xs">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {item.label}
                  </span>
                  <p className="mt-1 font-mono-tabular text-lg font-bold text-foreground">{item.val}</p>
                  <p
                    className={cn(
                      'mt-1 text-[11px] font-medium',
                      item.ref.tone === 'low' && 'text-risk-low',
                      item.ref.tone === 'borderline' && 'text-risk-borderline',
                      item.ref.tone === 'intermediate' && 'text-risk-intermediate',
                      item.ref.tone === 'high' && 'text-risk-high',
                      item.ref.tone === 'neutral' && 'text-muted-foreground',
                    )}
                  >
                    {item.ref.category}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {item.ref.sourceCitation} • {item.ref.intendedUse}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="glass-surface flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              Reference classifications follow ACC/AHA blood pressure guidelines, NCEP ATP III fasting lipid panels, ADA
              glycemic screening standards, WHO adult BMI, and AHA resting heart rate context for educational prototype interpretation only.
            </span>
          </div>
        </TabsContent>

        {/* TAB 4: ASSESSMENT HISTORY */}
        <TabsContent value="assessments">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  Previous Cardiovascular Assessments
                </CardTitle>
                <CardDescription>
                  Complete chronological history of Track A intakes and computed reference estimates.
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => navigate(`/assessments/new?patient=${patient.id}`)}>
                <FilePlus2 className="h-3.5 w-3.5" />
                Log New Intake
              </Button>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Recorded Date</th>
                    <th className="px-4 py-2.5 font-medium">Assessment Workflow</th>
                    <th className="px-4 py-2.5 font-medium">Vitals / Biomarkers</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">10-Yr Score</th>
                    <th className="px-4 py-2.5 text-right font-medium">Explore</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {assessments.map((entry) => (
                    <tr key={entry.id} className="transition-colors hover:bg-surface-elevated/45">
                      <td className="whitespace-nowrap px-4 py-3 font-mono-tabular text-muted-foreground">
                        {new Date(entry.recordedAtIso).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{entry.assessmentKind}</div>
                        {entry.summaryNotes && (
                          <div className="mt-0.5 text-[11px] text-muted-foreground">{entry.summaryNotes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-[11px] text-muted-foreground">
                        BP {entry.systolicBp}/{entry.diastolicBp} • LDL {entry.ldlCholMgDl} • HbA1c {entry.hba1cPct}%
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={entry.status === 'Flagged Review' ? 'high' : 'low'}>
                          {entry.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular font-semibold">
                            {formatPercent(entry.riskProbability)}
                          </span>
                          <RiskTierBadge tier={entry.riskTier} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                          <Link
                            to={`/risk-analysis?patient=${patient.id}&sbp=${entry.systolicBp}&chol=${entry.totalCholMgDl}&hdl=${entry.hdlCholMgDl}`}
                          >
                            SHAP Analysis
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: ECG ANALYSIS HISTORY */}
        <TabsContent value="ecg" className="space-y-4">
          <Card soundOnHover>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm">{linkedEcg.preset.title}</CardTitle>
                  <CardDescription>{linkedEcg.preset.subtitle}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={patient.latestEcgStatus === 'MI Suspected' ? 'high' : 'low'}>
                    {patient.latestEcgStatus}
                  </Badge>
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/ecg-studio?preset=${linkedEcg.preset.id}`}>
                      <Activity className="h-3.5 w-3.5 text-telemetry-cyan" />
                      Inspect in Studio
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className={cn(
                  'ecg-paper-grid rounded-xl border border-border p-4 text-telemetry-cyan',
                  resolvedTheme === 'dark' ? 'bg-[#070b15]' : 'bg-white',
                )}
              >
                <LeadMiniSparkline samples={linkedEcg.leadSample} height={64} />
              </div>
              <div className="grid grid-cols-2 gap-3 font-mono-tabular text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-2.5">
                  <span className="text-[10px] text-muted-foreground">Heart Rate</span>
                  <p className="mt-0.5 font-semibold">{linkedEcg.preset.intervals.heartRateBpm} bpm</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-2.5">
                  <span className="text-[10px] text-muted-foreground">PR Interval</span>
                  <p className="mt-0.5 font-semibold">{linkedEcg.preset.intervals.prMs ?? '—'} ms</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-2.5">
                  <span className="text-[10px] text-muted-foreground">QRS Duration</span>
                  <p className="mt-0.5 font-semibold">{linkedEcg.preset.intervals.qrsMs} ms</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated/50 p-2.5">
                  <span className="text-[10px] text-muted-foreground">QTc (Bazett)</span>
                  <p className="mt-0.5 font-semibold">{linkedEcg.preset.intervals.qtcBazettMs} ms</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {patientEcgHistory.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Logged ECG Sessions</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                {patientEcgHistory.map((rec) => (
                  <div key={rec.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div>
                      <div className="font-medium text-foreground">{rec.assessmentType}</div>
                      <div className="text-[11px] text-muted-foreground">{rec.notes}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-muted-foreground">
                        {new Date(rec.dateIso).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                      <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                        <Link to={`/ecg-studio?preset=${rec.ecgPresetId ?? linkedEcg.preset.id}`}>
                          Open Studio
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Vaul Edit Synthetic Patient Drawer */}
      <Drawer.Root open={editOpen} onOpenChange={setEditOpen} repositionInputs={false}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[4px]" />
          <Drawer.Content className="glass-popover fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-3xl border-b-0 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl outline-none">
            <Drawer.Handle className="mx-auto mb-3.5 h-1.5 w-12 shrink-0 rounded-full bg-border-strong" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <Drawer.Title className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
                  Edit Synthetic Subject ({patient.subjectCode})
                </Drawer.Title>
                <Drawer.Description className="mt-1 text-xs text-muted-foreground">
                  Update non-PII synthetic demographics, anthropometrics, or baseline medical history.
                </Drawer.Description>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit drawer"
                className="glass-pill cs-press inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4 overflow-y-auto pr-0.5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="ed-name">Synthetic Display Name</Label>
                  <Input
                    id="ed-name"
                    value={editForm.displayLabel}
                    onChange={(e) => setEditForm((p) => ({ ...p, displayLabel: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Biological Sex</Label>
                  <Select
                    value={editForm.biologicalSex}
                    onValueChange={(v) => setEditForm((p) => ({ ...p, biologicalSex: v as BiologicalSex }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ed-age">Age (yrs)</Label>
                  <Input
                    id="ed-age"
                    type="number"
                    value={editForm.ageYears}
                    onChange={(e) => setEditForm((p) => ({ ...p, ageYears: Number(e.target.value) || 18 }))}
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ed-act">Weekly Active Min</Label>
                  <Input
                    id="ed-act"
                    type="number"
                    value={editForm.weeklyActiveMinutes}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, weeklyActiveMinutes: Number(e.target.value) || 0 }))
                    }
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ed-height">Height (cm)</Label>
                  <Input
                    id="ed-height"
                    type="number"
                    value={editForm.heightCm}
                    onChange={(e) => setEditForm((p) => ({ ...p, heightCm: Number(e.target.value) || 160 }))}
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ed-weight">Weight (kg)</Label>
                  <Input
                    id="ed-weight"
                    type="number"
                    step="0.5"
                    value={editForm.weightKg}
                    onChange={(e) => setEditForm((p) => ({ ...p, weightKg: Number(e.target.value) || 60 }))}
                    className="font-mono-tabular"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-elevated/45 p-2.5 flex items-center justify-between">
                <span className="text-muted-foreground">Live Computed BMI</span>
                <span className="font-mono-tabular font-semibold">
                  {computeBmi(editForm.heightCm, editForm.weightKg)} kg/m²
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-border p-2.5">
                  <Label htmlFor="ed-htn">Hypertension</Label>
                  <Switch
                    id="ed-htn"
                    checked={editForm.hasHypertension}
                    onCheckedChange={(v) => setEditForm((p) => ({ ...p, hasHypertension: v }))}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border p-2.5">
                  <Label htmlFor="ed-dm">Diabetes Mellitus</Label>
                  <Switch
                    id="ed-dm"
                    checked={editForm.hasDiabetes}
                    onCheckedChange={(v) => setEditForm((p) => ({ ...p, hasDiabetes: v }))}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </PageTransition>
  );
}
