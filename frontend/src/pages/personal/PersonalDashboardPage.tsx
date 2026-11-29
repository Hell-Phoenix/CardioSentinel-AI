import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  Activity,
  ArrowRight,
  BellPlus,
  CheckCircle2,
  Circle,
  Footprints,
  Heart,
  HeartPulse,
  Moon,
  Plus,
  Scale,
  Sparkles,
  UserCheck,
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
import { LeadMiniSparkline } from '@/components/charts/ClinicalCharts';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { THEME_PALETTES } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { cn, computeBmi } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';
import type { TrackerMetricType } from '@/types/personal';

export function PersonalDashboardPage() {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const pushToast = useAppStore((s) => s.pushToast);

  const profile = usePersonalHealthStore((s) => s.profile);
  const trackerEntries = usePersonalHealthStore((s) => s.trackerEntries);
  const assessments = usePersonalHealthStore((s) => s.assessments);
  const ecgRecordings = usePersonalHealthStore((s) => s.ecgRecordings);
  const reminders = usePersonalHealthStore((s) => s.reminders);
  const addTrackerEntry = usePersonalHealthStore((s) => s.addTrackerEntry);
  const toggleReminder = usePersonalHealthStore((s) => s.toggleReminder);
  const addReminder = usePersonalHealthStore((s) => s.addReminder);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickMetric, setQuickMetric] = useState<TrackerMetricType>('blood_pressure');
  const [bpSbp, setBpSbp] = useState('120');
  const [bpDbp, setBpDbp] = useState('78');
  const [hrVal, setHrVal] = useState('66');
  const [wtVal, setWtVal] = useState(String(profile.weightKg));
  const [gluVal, setGluVal] = useState('92');
  const [slpVal, setSlpVal] = useState('7.5');
  const [actVal, setActVal] = useState('30');
  const [quickNote, setQuickNote] = useState('');

  const [trendMode, setTrendMode] = useState<'bp' | 'hr_sleep'>('bp');
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [mountNowMs] = useState(() => Date.now());

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const latestBp = useMemo(
    () => trackerEntries.find((e) => e.metric === 'blood_pressure'),
    [trackerEntries],
  );
  const latestHr = useMemo(
    () => trackerEntries.find((e) => e.metric === 'heart_rate'),
    [trackerEntries],
  );
  const latestWt = useMemo(
    () => trackerEntries.find((e) => e.metric === 'weight'),
    [trackerEntries],
  );
  const activeWeight = latestWt?.weightKg ?? profile.weightKg;
  const bmi = useMemo(
    () => computeBmi(profile.heightCm, activeWeight),
    [profile.heightCm, activeWeight],
  );

  const weeklyActivityMins = useMemo(() => {
    const cutoff = mountNowMs - 7 * 86400000;
    const logged = trackerEntries
      .filter((e) => e.metric === 'activity' && new Date(e.recordedAtIso).getTime() >= cutoff)
      .reduce((sum, e) => sum + (e.activityMinutes ?? 0), 0);
    return logged > 0 ? logged : profile.weeklyExerciseMins;
  }, [trackerEntries, profile.weeklyExerciseMins, mountNowMs]);

  const avgSleep = useMemo(() => {
    const sleepEntries = trackerEntries.filter((e) => e.metric === 'sleep' && e.sleepHours);
    if (sleepEntries.length === 0) return profile.avgSleepHours;
    const sum = sleepEntries.slice(0, 7).reduce((acc, e) => acc + (e.sleepHours ?? 0), 0);
    return Number((sum / Math.min(7, sleepEntries.length)).toFixed(1));
  }, [trackerEntries, profile.avgSleepHours]);

  const latestAssessment = assessments[0];
  const latestEcg = ecgRecordings[0];

  const bpTrendData = useMemo(() => {
    return trackerEntries
      .filter((e) => e.metric === 'blood_pressure')
      .slice(0, 7)
      .reverse()
      .map((e) => ({
        date: new Date(e.recordedAtIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        systolic: e.systolicBp,
        diastolic: e.diastolicBp,
      }));
  }, [trackerEntries]);

  const hrSleepTrendData = useMemo(() => {
    const combined = trackerEntries
      .filter((e) => e.metric === 'heart_rate' || e.metric === 'sleep')
      .slice(0, 10)
      .reverse();
    return combined.map((e) => ({
      date: new Date(e.recordedAtIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      heartRate: e.heartRateBpm ?? null,
      sleepHrs: e.sleepHours ?? null,
    }));
  }, [trackerEntries]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nowIso = new Date().toISOString();
    if (quickMetric === 'blood_pressure') {
      const s = Number(bpSbp);
      const d = Number(bpDbp);
      if (!Number.isFinite(s) || !Number.isFinite(d) || s <= d || s < 70 || s > 250 || d < 40 || d > 150) {
        soundEngine.playAlert();
        pushToast({
          title: 'Check Blood Pressure Values',
          description: 'Systolic should be higher than diastolic within 70–250 / 40–150 mmHg.',
          variant: 'destructive',
        });
        return;
      }
      addTrackerEntry({ metric: 'blood_pressure', recordedAtIso: nowIso, systolicBp: s, diastolicBp: d, notes: quickNote || 'Logged from Personal Home' });
    } else if (quickMetric === 'heart_rate') {
      const hr = Number(hrVal);
      if (!Number.isFinite(hr) || hr < 35 || hr > 210) {
        soundEngine.playAlert();
        return;
      }
      addTrackerEntry({ metric: 'heart_rate', recordedAtIso: nowIso, heartRateBpm: hr, notes: quickNote || 'Quick check-in' });
    } else if (quickMetric === 'weight') {
      const wt = Number(wtVal);
      if (!Number.isFinite(wt) || wt < 30 || wt > 260) {
        soundEngine.playAlert();
        return;
      }
      addTrackerEntry({ metric: 'weight', recordedAtIso: nowIso, weightKg: wt, notes: quickNote || 'Scale check' });
    } else if (quickMetric === 'blood_glucose') {
      const glu = Number(gluVal);
      if (!Number.isFinite(glu) || glu < 45 || glu > 450) {
        soundEngine.playAlert();
        return;
      }
      addTrackerEntry({ metric: 'blood_glucose', recordedAtIso: nowIso, bloodGlucoseMgDl: glu, glucoseContext: 'fasting', notes: quickNote || 'Home check' });
    } else if (quickMetric === 'sleep') {
      const slp = Number(slpVal);
      if (!Number.isFinite(slp) || slp < 1 || slp > 16) {
        soundEngine.playAlert();
        return;
      }
      addTrackerEntry({ metric: 'sleep', recordedAtIso: nowIso, sleepHours: slp, sleepRestfulness: 'rested', notes: quickNote || 'Sleep log' });
    } else {
      const act = Number(actVal);
      if (!Number.isFinite(act) || act < 5 || act > 360) {
        soundEngine.playAlert();
        return;
      }
      addTrackerEntry({ metric: 'activity', recordedAtIso: nowIso, activityMinutes: act, activityLabel: 'Everyday Movement', notes: quickNote || 'Activity log' });
    }

    soundEngine.playSuccess();
    setQuickNote('');
    setQuickAddOpen(false);
    pushToast({
      title: 'Measurement Saved Locally',
      description: 'Updated your personal trends and health timeline.',
      variant: 'success',
    });
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (newReminderTitle.trim().length < 3) return;
    addReminder(newReminderTitle.trim(), 'Personal Goal', 'habit');
    setNewReminderTitle('');
    soundEngine.playSuccess();
  };

  const activityGoalPct = Math.min(100, Math.round((weeklyActivityMins / 150) * 100));

  return (
    <PageTransition className="space-y-5">
      {/* Personal Welcome Hero */}
      <SpatialGlassCard specularTone="rose" className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="personal-heart-pill text-[10px]">
                <Heart className="h-3 w-3" />
                Personal Heart Overview
              </Badge>
              <span className="text-xs text-muted-foreground">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {greeting}, {profile.displayName.split(' ')[0]}
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Here is a calm summary of your everyday vitals, recent rhythm checks, and preventive goals. All data shown is synthetic demonstration data stored only in this browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => { soundEngine.playSelect(); setQuickAddOpen(true); }}>
              <Plus className="h-4 w-4" />
              Add Measurement
            </Button>
            <Button variant="outline" asChild>
              <Link to="/personal/my-heart">
                <HeartPulse className="h-4 w-4 text-[var(--personal-rose)]" />
                My Heart Check
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/personal/onboarding">
                <UserCheck className="h-3.5 w-3.5" />
                Setup
              </Link>
            </Button>
          </div>
        </div>
      </SpatialGlassCard>

      {/* Primary Vitals Snapshot Grid (4 Cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card interactive soundOnHover className="personal-sanctuary-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Latest Blood Pressure</span>
              <Heart className="h-4 w-4 text-[var(--personal-rose)]" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5 font-mono-tabular">
              <span className="text-2xl font-semibold text-foreground">
                {latestBp ? `${latestBp.systolicBp}/${latestBp.diastolicBp}` : '118/76'}
              </span>
              <span className="text-xs text-muted-foreground">mmHg</span>
            </div>
            <p className="mt-1.5 text-[11px] text-primary">
              Calm seated sample •{' '}
              {latestBp
                ? new Date(latestBp.recordedAtIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : 'Recent'}
            </p>
          </CardContent>
        </Card>

        <Card interactive soundOnHover className="personal-sanctuary-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Resting Heart Rate</span>
              <Activity className="h-4 w-4 text-telemetry-cyan" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5 font-mono-tabular">
              <span className="text-2xl font-semibold text-foreground">
                <NumberFlow value={latestHr?.heartRateBpm ?? 64} />
              </span>
              <span className="text-xs text-muted-foreground">bpm</span>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Within typical calm adult resting range
            </p>
          </CardContent>
        </Card>

        <Card interactive soundOnHover className="personal-sanctuary-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Weight &amp; BMI</span>
              <Scale className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2 font-mono-tabular">
              <span className="text-2xl font-semibold text-foreground">
                <NumberFlow value={activeWeight} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix=" kg" />
              </span>
              <Badge variant="outline" className="text-[10px]">
                BMI {bmi}
              </Badge>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Height {profile.heightCm} cm • Auto-calculated locally
            </p>
          </CardContent>
        </Card>

        <Card interactive soundOnHover className="personal-sanctuary-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Weekly Movement</span>
              <Footprints className="h-4 w-4 text-risk-low" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5 font-mono-tabular">
              <span className="text-2xl font-semibold text-foreground">
                <NumberFlow value={weeklyActivityMins} />
              </span>
              <span className="text-xs text-muted-foreground">/ 150 min</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full bg-risk-low transition-[width] duration-300 ease-[var(--ease-out)]"
                style={{ width: `${activityGoalPct}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Middle Bento Grid: Latest My Heart Check + Recent Personal ECG */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="personal-sanctuary-card lg:col-span-6">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <HeartPulse className="h-4 w-4 text-[var(--personal-rose)]" />
                Latest My Heart Summary
              </CardTitle>
              <Badge variant="outline" className="text-[10px]">
                Educational Demo
              </Badge>
            </div>
            <CardDescription>
              {latestAssessment
                ? `${latestAssessment.modelLabel} • ${latestAssessment.completenessPct}% profile info included`
                : 'Complete a guided check to review factors in plain English.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {latestAssessment && (
              <>
                <div className="flex items-center justify-between rounded-2xl border border-border bg-surface-elevated/60 p-4">
                  <div>
                    <span className="text-[11px] text-muted-foreground">
                      {latestAssessment.horizonLabel} Reference Likelihood (Demo)
                    </span>
                    <p className="mt-0.5 font-mono-tabular text-2xl font-semibold text-foreground">
                      {latestAssessment.supportedEndpoint && latestAssessment.estimatedPct !== null
                        ? `${latestAssessment.estimatedPct.toFixed(1)}%`
                        : 'Withheld (Incomplete / Unsupported)'}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/personal/my-heart">
                      Review Factors <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {latestAssessment.topFactors.slice(0, 3).map((fac) => (
                    <Badge
                      key={fac.label}
                      variant={fac.effect === 'protective' ? 'low' : 'borderline'}
                      className="text-[10px]"
                    >
                      {fac.label}
                    </Badge>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="personal-sanctuary-card lg:col-span-6">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="h-4 w-4 text-telemetry-cyan" />
                Recent ECG Snapshot
              </CardTitle>
              <Badge variant="low" className="text-[10px]">
                {latestEcg?.signalQuality ?? 'Clean Contact'}
              </Badge>
            </div>
            <CardDescription>
              {latestEcg?.title ?? 'Resting 1-Lead Wearable Check'} • {latestEcg?.heartRateBpm ?? 65} bpm
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              className={cn(
                'ecg-paper-grid rounded-2xl border border-border p-3 text-telemetry-cyan',
                resolvedTheme === 'dark' ? 'bg-[#070b15]' : 'bg-white',
              )}
            >
              <LeadMiniSparkline samples={latestEcg?.samplesMv.slice(0, 750) ?? []} height={56} />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                Result: <strong className="text-foreground">{latestEcg?.summaryClassification}</strong>
              </span>
              <Button variant="outline" size="sm" asChild>
                <Link to="/personal/ecg">
                  Open ECG Monitor <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid: Personal Health Trends + Weekly Habits & Reminders */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Trends Chart */}
        <Card className="personal-sanctuary-card lg:col-span-7">
          <CardHeader className="flex flex-col gap-2 pb-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-sm">Your Personal Health Trends</CardTitle>
              <CardDescription>
                Factual visualization of your logged entries over recent check-ins.
              </CardDescription>
            </div>
            <div className="glass-pill inline-flex rounded-xl border border-border p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setTrendMode('bp');
                }}
                className={cn(
                  'cursor-pointer rounded-lg px-2.5 py-1 font-medium transition-colors',
                  trendMode === 'bp' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                )}
              >
                Blood Pressure
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setTrendMode('hr_sleep');
                }}
                className={cn(
                  'cursor-pointer rounded-lg px-2.5 py-1 font-medium transition-colors',
                  trendMode === 'hr_sleep' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                )}
              >
                Pulse &amp; Sleep
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {trendMode === 'bp' ? (
                  <LineChart data={bpTrendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                    <XAxis dataKey="date" tick={{ fill: palette.textMuted, fontSize: 11 }} />
                    <YAxis domain={[60, 160]} tick={{ fill: palette.textMuted, fontSize: 11 }} />
                    <RechartsTooltip
                      contentStyle={{
                        background: palette.cardSolid,
                        color: palette.textPrimary,
                        border: `1px solid ${palette.borderStrong}`,
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="systolic"
                      name="Systolic (mmHg)"
                      stroke="#fb7185"
                      strokeWidth={2.2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="diastolic"
                      name="Diastolic (mmHg)"
                      stroke="#14b8a6"
                      strokeWidth={2.2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                ) : (
                  <LineChart data={hrSleepTrendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                    <XAxis dataKey="date" tick={{ fill: palette.textMuted, fontSize: 11 }} />
                    <YAxis tick={{ fill: palette.textMuted, fontSize: 11 }} />
                    <RechartsTooltip
                      contentStyle={{
                        background: palette.cardSolid,
                        color: palette.textPrimary,
                        border: `1px solid ${palette.borderStrong}`,
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="heartRate"
                      name="Heart Rate (bpm)"
                      stroke="#38bdf8"
                      strokeWidth={2.2}
                      connectNulls
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="sleepHrs"
                      name="Sleep (hrs)"
                      stroke="#10b981"
                      strokeWidth={2.2}
                      connectNulls
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Moon className="h-3.5 w-3.5 text-primary" />
                Avg Recent Sleep: <strong className="text-foreground">{avgSleep} hrs/night</strong>
              </span>
              <Link to="/personal/tracker" className="font-medium text-primary hover:underline">
                Open Full Health Tracker &rarr;
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Personal Reminders & Daily Habits */}
        <Card className="personal-sanctuary-card lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-primary" />
              Personal Gentle Reminders
            </CardTitle>
            <CardDescription>
              Tap to check off daily habits or add your own visit prep reminder.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="space-y-2">
              {reminders.map((rem) => (
                <button
                  key={rem.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playToggle(!rem.completedToday);
                    toggleReminder(rem.id);
                  }}
                  className={cn(
                    'cs-press flex w-full cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors',
                    rem.completedToday
                      ? 'border-risk-low/30 bg-risk-low/8 opacity-80'
                      : 'border-border bg-surface-elevated/45 hover:border-border-strong',
                  )}
                >
                  {rem.completedToday ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-risk-low" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-xs font-medium',
                        rem.completedToday && 'line-through text-muted-foreground',
                      )}
                    >
                      {rem.title}
                    </p>
                    <span className="text-[10px] text-muted-foreground">{rem.cadenceLabel}</span>
                  </div>
                </button>
              ))}
            </div>

            <form onSubmit={handleAddReminder} className="flex items-center gap-2 pt-1">
              <Input
                value={newReminderTitle}
                onChange={(e) => setNewReminderTitle(e.target.value)}
                placeholder="Add a reminder (e.g. Evening walk)..."
                aria-label="New personal reminder"
                className="h-8 text-xs"
              />
              <Button type="submit" variant="outline" size="sm" className="h-8 shrink-0">
                <BellPlus className="h-3.5 w-3.5" />
                Add
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Quick Measurement Entry Modal */}
      <Dialog open={quickAddOpen} onOpenChange={setQuickAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Personal Measurement</DialogTitle>
            <DialogDescription>
              Log a new everyday entry locally. Entries are saved only in this browser and added to your trends &amp; journey.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleQuickSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>What would you like to log?</Label>
              <Select
                value={quickMetric}
                onValueChange={(v) => {
                  soundEngine.playSelect();
                  setQuickMetric(v as TrackerMetricType);
                }}
              >
                <SelectTrigger aria-label="Select measurement metric">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="blood_pressure">Blood Pressure (mmHg)</SelectItem>
                  <SelectItem value="heart_rate">Resting Heart Rate (bpm)</SelectItem>
                  <SelectItem value="weight">Body Weight (kg)</SelectItem>
                  <SelectItem value="blood_glucose">Blood Glucose (mg/dL)</SelectItem>
                  <SelectItem value="sleep">Sleep Duration (hours)</SelectItem>
                  <SelectItem value="activity">Physical Activity (minutes)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {quickMetric === 'blood_pressure' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="qd-sbp">Systolic (Top)</Label>
                  <Input id="qd-sbp" type="number" value={bpSbp} onChange={(e) => setBpSbp(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="qd-dbp">Diastolic (Bottom)</Label>
                  <Input id="qd-dbp" type="number" value={bpDbp} onChange={(e) => setBpDbp(e.target.value)} />
                </div>
              </div>
            )}

            {quickMetric === 'heart_rate' && (
              <div className="space-y-1">
                <Label htmlFor="qd-hr">Heart Rate (bpm)</Label>
                <Input id="qd-hr" type="number" value={hrVal} onChange={(e) => setHrVal(e.target.value)} />
              </div>
            )}

            {quickMetric === 'weight' && (
              <div className="space-y-1">
                <Label htmlFor="qd-wt">Weight (kg)</Label>
                <Input id="qd-wt" type="number" step="0.1" value={wtVal} onChange={(e) => setWtVal(e.target.value)} />
              </div>
            )}

            {quickMetric === 'blood_glucose' && (
              <div className="space-y-1">
                <Label htmlFor="qd-glu">Blood Glucose (mg/dL)</Label>
                <Input id="qd-glu" type="number" value={gluVal} onChange={(e) => setGluVal(e.target.value)} />
              </div>
            )}

            {quickMetric === 'sleep' && (
              <div className="space-y-1">
                <Label htmlFor="qd-slp">Sleep Duration (hours)</Label>
                <Input id="qd-slp" type="number" step="0.5" value={slpVal} onChange={(e) => setSlpVal(e.target.value)} />
              </div>
            )}

            {quickMetric === 'activity' && (
              <div className="space-y-1">
                <Label htmlFor="qd-act">Minutes Active</Label>
                <Input id="qd-act" type="number" value={actVal} onChange={(e) => setActVal(e.target.value)} />
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="qd-note">Optional Context Note</Label>
              <Input
                id="qd-note"
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder="e.g. Seated morning reading after 5 mins rest"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setQuickAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Entry</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
