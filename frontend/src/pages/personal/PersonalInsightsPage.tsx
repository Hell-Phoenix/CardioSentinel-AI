import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  HeartPulse,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { IndividualSafetyMatrixCard } from '@/components/personal/IndividualSafetyMatrixCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { HEART_RISK_EDUCATION_CARDS } from '@/data/personalMockData';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';

export function PersonalInsightsPage() {
  const profile = usePersonalHealthStore((s) => s.profile);
  const trackerEntries = usePersonalHealthStore((s) => s.trackerEntries);
  const ecgRecordings = usePersonalHealthStore((s) => s.ecgRecordings);

  const indicatorShifts = useMemo(() => {
    const bpList = trackerEntries.filter((e) => e.metric === 'blood_pressure');
    const hrList = trackerEntries.filter((e) => e.metric === 'heart_rate');
    const wtList = trackerEntries.filter((e) => e.metric === 'weight');
    const slpList = trackerEntries.filter((e) => e.metric === 'sleep');

    const latestBp = bpList[0];
    const earliestBp = bpList[bpList.length - 1];
    const sbpDelta =
      latestBp?.systolicBp && earliestBp?.systolicBp
        ? latestBp.systolicBp - earliestBp.systolicBp
        : 0;

    const latestHr = hrList[0];
    const earliestHr = hrList[hrList.length - 1];
    const hrDelta =
      latestHr?.heartRateBpm && earliestHr?.heartRateBpm
        ? latestHr.heartRateBpm - earliestHr.heartRateBpm
        : 0;

    const latestWt = wtList[0];
    const earliestWt = wtList[wtList.length - 1];
    const wtDelta =
      latestWt?.weightKg && earliestWt?.weightKg
        ? Number((latestWt.weightKg - earliestWt.weightKg).toFixed(1))
        : 0;

    const avgSlp =
      slpList.length > 0
        ? Number((slpList.reduce((acc, e) => acc + (e.sleepHours ?? 0), 0) / slpList.length).toFixed(1))
        : profile.avgSleepHours;

    return {
      latestBp,
      sbpDelta,
      latestHr,
      hrDelta,
      latestWt,
      wtDelta,
      avgSlp,
    };
  }, [trackerEntries, profile.avgSleepHours]);

  const completeness = useMemo(() => {
    const checks = [
      { label: 'Demographics & BMI', ok: profile.ageYears > 0 && profile.heightCm > 0 },
      { label: 'Recent Blood Pressure Log', ok: trackerEntries.some((e) => e.metric === 'blood_pressure') },
      { label: 'Cholesterol & HDL Lab Context', ok: profile.totalCholMgDl !== null && profile.hdlCholMgDl !== null },
      { label: 'Fasting Blood Glucose Context', ok: profile.fastingGlucoseMgDl !== null || trackerEntries.some((e) => e.metric === 'blood_glucose') },
      { label: 'Personal ECG Strip on File', ok: ecgRecordings.length > 0 },
    ];
    const pct = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    return { checks, pct };
  }, [profile, trackerEntries, ecgRecordings]);

  return (
    <PageTransition className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Personal Heart Insights
          </h1>
          <Badge className="personal-heart-pill text-[10px]">
            EDUCATIONAL • NON-DIAGNOSTIC
          </Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Plain-English context explaining recorded indicator changes, data completeness, and healthy topics to explore—never automated medical diagnoses or prescriptions.
        </p>
      </div>

      {/* Warning & Educational Boundary Banner */}
      <div
        role="note"
        className="glass-surface flex items-start gap-3 rounded-2xl border-risk-borderline/40 bg-risk-borderline/10 p-4 text-xs"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-risk-borderline" />
        <span className="leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Wellness Education Boundary:</strong> Insights below summarize patterns in your local synthetic demo logs paired with public preventive health concepts. They are not prescriptions, treatment advice, or a medical diagnosis. Contact emergency care right away for severe chest pain, fainting, or trouble breathing.
        </span>
      </div>

      {/* Observed Indicator Changes + Data Completeness */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SpatialGlassCard specularTone="teal" className="p-5 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            Changes in Your Recorded Indicators
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Factual comparison from earliest logged sample to most recent check-in.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface-elevated/55 p-3.5 text-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Blood Pressure Trend</span>
                {indicatorShifts.sbpDelta <= 0 ? (
                  <TrendingDown className="h-3.5 w-3.5 text-risk-low" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5 text-risk-borderline" />
                )}
              </div>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-foreground">
                {indicatorShifts.latestBp
                  ? `${indicatorShifts.latestBp.systolicBp}/${indicatorShifts.latestBp.diastolicBp} mmHg`
                  : '118/76 mmHg'}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Systolic change across logged series:{' '}
                <strong className="text-foreground">
                  {indicatorShifts.sbpDelta > 0 ? `+${indicatorShifts.sbpDelta}` : indicatorShifts.sbpDelta} mmHg
                </strong>
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-elevated/55 p-3.5 text-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Resting Heart Rate</span>
                <HeartPulse className="h-3.5 w-3.5 text-telemetry-cyan" />
              </div>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-foreground">
                {indicatorShifts.latestHr?.heartRateBpm ?? 64} bpm
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Pulse shift since baseline:{' '}
                <strong className="text-foreground">
                  {indicatorShifts.hrDelta > 0 ? `+${indicatorShifts.hrDelta}` : indicatorShifts.hrDelta} bpm
                </strong>
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-elevated/55 p-3.5 text-xs">
              <span className="text-muted-foreground">Weight Delta</span>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-foreground">
                {indicatorShifts.latestWt?.weightKg?.toFixed(1) ?? profile.weightKg.toFixed(1)} kg
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Observed change:{' '}
                <strong className="text-foreground">
                  {indicatorShifts.wtDelta > 0 ? `+${indicatorShifts.wtDelta}` : indicatorShifts.wtDelta} kg
                </strong>
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-elevated/55 p-3.5 text-xs">
              <span className="text-muted-foreground">Sleep Average</span>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-foreground">
                {indicatorShifts.avgSlp} hrs/night
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Consistent 7–9h sleep supports calm daytime recovery.
              </p>
            </div>
          </div>
        </SpatialGlassCard>

        <Card className="personal-sanctuary-card lg:col-span-5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Your Profile Completeness</CardTitle>
              <span className="font-mono-tabular text-sm font-semibold text-primary">
                {completeness.pct}%
              </span>
            </div>
            <CardDescription>
              Richer multi-week data helps preventive discussions without guesswork.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${completeness.pct}%` }}
              />
            </div>

            <div className="space-y-2 pt-1">
              {completeness.checks.map((chk) => (
                <div key={chk.label} className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{chk.label}</span>
                  {chk.ok ? (
                    <Badge variant="low" className="text-[10px]">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Recorded
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px]">
                      Missing
                    </Badge>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" asChild className="flex-1">
                <Link to="/personal/tracker">Log Vitals</Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="flex-1">
                <Link to="/personal/connect">Share with Doctor</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Educational Concept Grid */}
      <Card className="personal-sanctuary-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpen className="h-4 w-4 text-primary" />
            Understanding Cardiovascular Risk Factors
          </CardTitle>
          <CardDescription>
            Evidence-based wellness foundations explained cleanly for everyday conversations.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {HEART_RISK_EDUCATION_CARDS.map((card) => (
            <div
              key={card.id}
              className="rounded-2xl border border-border bg-surface-elevated/45 p-4 text-xs"
            >
              <h3 className="font-semibold text-foreground">{card.title}</h3>
              <p className="mt-1 font-medium text-primary">{card.summary}</p>
              <p className="mt-1.5 leading-relaxed text-muted-foreground">{card.detail}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <IndividualSafetyMatrixCard />
    </PageTransition>
  );
}
