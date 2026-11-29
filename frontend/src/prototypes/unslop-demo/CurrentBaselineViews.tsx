import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Circle,
  Database,
  Footprints,
  Heart,
  HeartPulse,
  LayoutDashboard,
  Lock,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardioSentinelLogo } from '@/components/brand/CardioSentinelLogo';
import { LeadMiniSparkline } from '@/components/charts/ClinicalCharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { THEME_PALETTES } from '@/config/theme';
import {
  HERO_PHENOTYPES,
  getClinicalDemoData,
  getHeroTelemetry,
  getPersonalDemoData,
  type DemoScreenId,
  type HeroPhenotype,
} from '@/prototypes/unslop-demo/demoData';

export function CurrentBaselineViews({ screen }: { screen: DemoScreenId }) {
  const [presetId, setPresetId] = useState<HeroPhenotype['id']>('high');
  const [rangeKey, setRangeKey] = useState<'7d' | '30d' | '90d'>('30d');
  const [checkedReminders, setCheckedReminders] = useState<Record<string, boolean>>({});

  const hero = useMemo(() => getHeroTelemetry(presetId), [presetId]);
  const clinical = useMemo(() => getClinicalDemoData(rangeKey), [rangeKey]);
  const personal = useMemo(() => getPersonalDemoData(), []);
  const darkPalette = THEME_PALETTES.dark;

  if (screen === 'landing') {
    return (
      <div className="relative min-h-[calc(100vh-52px)] w-full overflow-hidden bg-[#050912] text-[#f8fafc]">
        {/* Radial color blobs from MarketingLayout */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-[520px] w-[520px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(20,184,166,0.22) 0%, rgba(20,184,166,0.04) 50%, transparent 74%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-[22%] h-[540px] w-[540px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(56,189,248,0.04) 48%, transparent 75%)',
          }}
        />

        {/* Floating glass header */}
        <header className="relative z-10 mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <div className="glass-chrome flex h-14 items-center justify-between gap-4 rounded-2xl px-4">
            <CardioSentinelLogo />
            <nav className="hidden items-center gap-4 text-xs font-medium text-[#b0bfd4] lg:flex">
              <span>Personal Portal</span>
              <span>Clinical</span>
              <span>ECG Studio</span>
              <span>AI Models</span>
              <span>Roles &amp; Access</span>
            </nav>
            <Button size="sm">
              Launch Workspace <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </header>

        <section className="relative z-10 mx-auto max-w-7xl px-4 py-10 pb-28 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge variant="telemetry" className="mb-4 font-mono-tabular">
                <Sparkles className="h-3 w-3" />
                Dual-Track Cardiovascular Research Platform
              </Badge>
              <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                Precision Risk Intelligence &amp; 12-Lead ECG Analysis
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#b0bfd4] sm:text-base">
                CardioSentinel AI unites calibrated epidemiological risk modeling with deep
                time-series ECG signal diagnostics—built on strict patient-disjoint evaluation,
                SHAP feature attributions, and 1D Grad-CAM lead explainability.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button size="lg">
                  <HeartPulse className="h-4 w-4" />
                  Personal Health Portal
                </Button>
                <Button variant="outline" size="lg">
                  <Stethoscope className="h-4 w-4 text-cyan-400" />
                  Clinical &amp; Research Portal
                </Button>
                <Button variant="ghost" size="lg">
                  <Lock className="h-4 w-4 text-teal-400" />
                  Demo Role Hub
                </Button>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
                <div>
                  <p className="font-mono-tabular text-xl font-semibold text-white">21,799</p>
                  <p className="text-xs text-[#b0bfd4]">PTB-XL 12-Lead ECGs</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-xl font-semibold text-white">0.929</p>
                  <p className="text-xs text-[#b0bfd4]">xresnet1d101 Macro-AUC Ref</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-xl font-semibold text-white">100%</p>
                  <p className="text-xs text-[#b0bfd4]">Patient-Disjoint Splits</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="glass-surface rounded-2xl border border-white/20 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    Interactive Telemetry Preview
                  </span>
                  <Badge variant="outline" className="font-mono-tabular text-[10px]">
                    STAGE 2 SIM
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#b0bfd4]">
                  Switch clinical phenotypes to preview synchronized risk scoring and synthetic ECG trace behavior.
                </p>

                <div className="glass-pill mt-4 grid grid-cols-3 gap-1.5 rounded-xl p-1">
                  {HERO_PHENOTYPES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPresetId(p.id)}
                      className={
                        presetId === p.id
                          ? 'cursor-pointer rounded-lg bg-[#14b8a6] px-2 py-1.5 text-[11px] font-medium text-[#032624]'
                          : 'cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-medium text-[#b0bfd4]'
                      }
                    >
                      {p.label.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <div className="mt-4 rounded-xl border border-white/10 bg-[#151f36]/70 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#b0bfd4]">Simulated 10-Yr Risk</span>
                    <span className="font-mono-tabular text-lg font-semibold text-white">
                      {hero.riskPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full rounded-full bg-[#ef4444]"
                      style={{ width: `${Math.min(100, hero.riskRatio * 220)}%` }}
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 font-mono-tabular text-[11px] text-[#b0bfd4]">
                    <span>Age: {hero.preset.age}y</span>
                    <span>SBP: {hero.preset.sbp}</span>
                    <span>Chol: {hero.preset.chol}</span>
                  </div>
                </div>

                <div className="ecg-paper-grid mt-4 rounded-xl border border-white/10 bg-[#070b15] p-3.5 text-cyan-400">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-100">{hero.fixture.title}</span>
                    <span className="font-mono-tabular text-cyan-400">
                      {hero.fixture.intervals.heartRateBpm} BPM
                    </span>
                  </div>
                  <LeadMiniSparkline samples={hero.samples} height={48} />
                </div>
              </div>
            </div>
          </div>

          {/* Dataset Strip */}
          <div className="glass-surface mt-12 rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-teal-400" />
              <h2 className="text-sm font-semibold text-white">
                Strict Dataset Task Separation &amp; Licensing Compliance
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {clinical.datasets.map((ds) => (
                <div
                  key={ds.id}
                  className="rounded-xl border border-white/10 bg-[#151f36]/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-white">{ds.name}</span>
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                  </div>
                  <p className="mt-1 font-mono-tabular text-[11px] text-[#b0bfd4]">{ds.scale}</p>
                  <p className="mt-1.5 text-[11px] text-teal-400">{ds.license}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (screen === 'overview') {
    return (
      <div className="relative flex min-h-[calc(100vh-52px)] w-full overflow-hidden bg-[#050912] text-[#f8fafc]">
        {/* Blobs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-28 -top-28 h-[460px] w-[460px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(20,184,166,0.18) 0%, rgba(20,184,166,0.04) 50%, transparent 74%)',
          }}
        />
        {/* Sidebar */}
        <aside className="sticky top-3 my-3 ml-3 hidden h-[calc(100vh-76px)] w-[244px] shrink-0 rounded-2xl glass-surface p-3 lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="flex h-12 items-center px-2">
              <CardioSentinelLogo />
            </div>
            <p className="mt-4 px-2 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#b0bfd4]">
              Clinical Command
            </p>
            <div className="mt-2 space-y-1 text-[13px]">
              <div className="glass-pill flex items-center gap-2.5 rounded-xl border border-teal-400/30 px-2.5 py-2 font-medium text-white">
                <LayoutDashboard className="h-4 w-4 text-teal-400" />
                Overview
              </div>
              <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[#b0bfd4]">
                <Users className="h-4 w-4" />
                Patients
              </div>
              <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[#b0bfd4]">
                <Activity className="h-4 w-4" />
                ECG Studio
              </div>
            </div>
          </div>
          <div className="glass-pill rounded-xl border border-white/15 px-3 py-2 text-xs">
            <p className="text-[10px] uppercase tracking-wider text-[#b0bfd4]">
              Active Cohort Subject
            </p>
            <p className="font-mono-tabular font-semibold text-white">CS-PT-1042</p>
          </div>
        </aside>

        {/* Main */}
        <main className="relative z-10 flex-1 space-y-5 p-4 pb-28 lg:p-6 lg:pb-28">
          <div className="glass-surface flex flex-col gap-3 rounded-2xl p-5 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-white sm:text-2xl">
                  Good evening, Dr. E. Vance
                </h1>
                <Badge variant="outline" className="font-mono-tabular text-[10px]">
                  Researcher
                </Badge>
                <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
                  SYNTHETIC DATA
                </Badge>
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-[#b0bfd4]">
                <Calendar className="h-3.5 w-3.5 text-teal-400" />
                <span>Principal Investigator Workspace • Full Track A &amp; Track B Research Analytics</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="glass-pill flex items-center rounded-lg p-0.5">
                {(['7d', '30d', '90d'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRangeKey(r)}
                    className={
                      rangeKey === r
                        ? 'cursor-pointer rounded-md bg-teal-500 px-2.5 py-1 font-mono-tabular text-[11px] font-medium uppercase text-[#032624]'
                        : 'cursor-pointer rounded-md px-2.5 py-1 font-mono-tabular text-[11px] font-medium uppercase text-[#b0bfd4]'
                    }
                  >
                    {r}
                  </button>
                ))}
              </div>
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                Quick Assessment
              </Button>
            </div>
          </div>

          {/* 4 KPI cards with sparklines & badges */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Total Patients Assessed', val: clinical.kpi.totalPatients, delta: '+14.3%', color: '#14b8a6' },
              { label: 'Cardiovascular Risk Assessments', val: clinical.kpi.totalRisk, delta: '+18.4%', color: '#38bdf8' },
              { label: 'ECG Recordings Analyzed', val: clinical.kpi.totalEcg, delta: '+11.6%', color: '#22d3ee' },
              { label: 'Elevated-Risk Assessments', val: clinical.kpi.totalElevated, delta: `${clinical.kpi.elevatedShare}% share`, color: '#ef4444' },
            ].map((k) => (
              <Card key={k.label} className="glass-surface">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#b0bfd4]">
                      {k.label}
                    </span>
                    <div className="glass-pill flex h-7 w-7 items-center justify-center rounded-lg">
                      <Activity className="h-3.5 w-3.5" style={{ color: k.color }} />
                    </div>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-mono-tabular text-2xl font-bold text-white">{k.val}</span>
                    <span className="font-mono-tabular text-[11px] font-semibold" style={{ color: k.color }}>
                      {k.delta}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2">
                    <span className="text-[10px] text-[#b0bfd4]">Synthetic Metric</span>
                    <Badge variant="outline" className="px-1.5 py-0 font-mono-tabular text-[9px]">
                      DEMO DATA
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="glass-surface lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-sm text-white">Assessment Activity Over Time</CardTitle>
                <CardDescription className="text-[#b0bfd4]">
                  Synthetic Track A risk evaluations vs. Track B ECG recordings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={clinical.timeSeries}>
                      <CartesianGrid stroke={darkPalette.border} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: darkPalette.textMuted, fontSize: 11 }} />
                      <YAxis tick={{ fill: darkPalette.textMuted, fontSize: 11 }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="riskAssessments" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.18} />
                      <Area type="monotone" dataKey="ecgAnalyses" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.14} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="glass-surface lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-sm text-white">Cardiovascular Risk Distribution</CardTitle>
                <CardDescription className="text-[#b0bfd4]">Demo subjects across tiers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={clinical.riskDist}>
                      <CartesianGrid stroke={darkPalette.border} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="tier" tick={{ fill: darkPalette.textMuted, fontSize: 10 }} />
                      <YAxis tick={{ fill: darkPalette.textMuted, fontSize: 11 }} />
                      <Bar dataKey="count" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  // Current Personal Dashboard baseline
  return (
    <div className="relative min-h-[calc(100vh-52px)] w-full overflow-hidden bg-[#050912] text-[#f8fafc]">
      {/* Warm rose & mint radial blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-[480px] w-[480px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(251,113,133,0.16) 0%, rgba(251,113,133,0.03) 50%, transparent 74%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-[18%] h-[500px] w-[500px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(45,212,191,0.16) 0%, rgba(45,212,191,0.03) 50%, transparent 75%)',
        }}
      />

      <header className="relative z-10 mx-auto max-w-[1320px] px-4 pt-3">
        <div className="glass-chrome flex min-h-14 items-center justify-between gap-2 rounded-2xl px-4">
          <div className="flex items-center gap-2">
            <CardioSentinelLogo showSubtext={false} />
            <span className="personal-heart-pill rounded-full px-1.5 py-0.5 text-[10px] font-semibold">
              Personal
            </span>
          </div>
          <nav className="hidden items-center gap-4 text-xs text-[#b0bfd4] lg:flex">
            <span className="rounded-xl bg-teal-400/15 px-3 py-1.5 text-teal-300">Home</span>
            <span>My Heart</span>
            <span>ECG</span>
            <span>Tracker</span>
            <span>Doctor Connect</span>
          </nav>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#b0bfd4]" />
            <Badge variant="outline" className="text-[10px]">
              Maya
            </Badge>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1320px] space-y-5 p-4 pb-28">
        <div className="glass-surface rounded-2xl p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <Badge className="personal-heart-pill text-[10px]">
                <Heart className="h-3 w-3" />
                Personal Heart Overview
              </Badge>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold text-white sm:text-3xl">
                Good evening, {personal.profile.displayName.split(' ')[0]}
              </h1>
              <p className="mt-1 max-w-2xl text-xs text-[#b0bfd4]">
                Here is a calm summary of your everyday vitals, recent rhythm checks, and preventive goals.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button>
                <Plus className="h-4 w-4" />
                Add Measurement
              </Button>
              <Button variant="outline">
                <HeartPulse className="h-4 w-4 text-rose-400" />
                My Heart Check
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Latest Blood Pressure',
              value: `${personal.latestBp?.systolicBp ?? 118}/${personal.latestBp?.diastolicBp ?? 76}`,
              unit: 'mmHg',
              icon: Heart,
              color: 'text-rose-400',
            },
            {
              title: 'Resting Heart Rate',
              value: String(personal.latestHr?.heartRateBpm ?? 64),
              unit: 'bpm',
              icon: Activity,
              color: 'text-cyan-400',
            },
            {
              title: 'Weight & BMI',
              value: `${personal.weightKg.toFixed(1)} kg`,
              unit: `BMI ${personal.bmi}`,
              icon: Scale,
              color: 'text-teal-400',
            },
            {
              title: 'Weekly Movement',
              value: '165',
              unit: '/ 150 min',
              icon: Footprints,
              color: 'text-emerald-400',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="personal-sanctuary-card">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs text-[#b0bfd4]">
                    <span>{item.title}</span>
                    <Icon className={`h-4 w-4 ${item.color}`} />
                  </div>
                  <div className="mt-2.5 flex items-baseline gap-1.5 font-mono-tabular">
                    <span className="text-2xl font-semibold text-white">{item.value}</span>
                    <span className="text-xs text-[#b0bfd4]">{item.unit}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="personal-sanctuary-card lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-sm text-white">Your Personal Health Trends</CardTitle>
              <CardDescription className="text-[#b0bfd4]">
                Blood pressure readings across recent check-ins
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={personal.bpTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkPalette.border} />
                    <XAxis dataKey="date" tick={{ fill: darkPalette.textMuted, fontSize: 11 }} />
                    <YAxis domain={[60, 160]} tick={{ fill: darkPalette.textMuted, fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="systolic" stroke="#fb7185" strokeWidth={2.2} />
                    <Line type="monotone" dataKey="diastolic" stroke="#14b8a6" strokeWidth={2.2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="personal-sanctuary-card lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm text-white">
                <Sparkles className="h-4 w-4 text-teal-400" />
                Personal Gentle Reminders
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {personal.reminders.map((rem) => {
                const done = checkedReminders[rem.id] ?? rem.completedToday;
                return (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() =>
                      setCheckedReminders((prev) => ({ ...prev, [rem.id]: !done }))
                    }
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl border border-white/10 bg-[#151f36]/50 p-3 text-left text-xs text-white"
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#b0bfd4]" />
                    )}
                    <span>{rem.title}</span>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
