import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  Database,
  HeartPulse,
  LayoutDashboard,
  Lock,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardioSentinelIcon } from '@/components/brand/CardioSentinelLogo';
import { LeadMiniSparkline } from '@/components/charts/ClinicalCharts';
import {
  HERO_PHENOTYPES,
  getClinicalDemoData,
  getHeroTelemetry,
  getPersonalDemoData,
  type DemoScreenId,
  type HeroPhenotype,
} from '@/prototypes/unslop-demo/demoData';

export function UnsloppedViews({
  screen,
  themeVariant,
}: {
  screen: DemoScreenId;
  themeVariant: 'ink' | 'paper';
}) {
  const [presetId, setPresetId] = useState<HeroPhenotype['id']>('high');
  const [rangeKey, setRangeKey] = useState<'7d' | '30d' | '90d'>('30d');
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [checkedReminders, setCheckedReminders] = useState<Record<string, boolean>>({});

  const hero = useMemo(() => getHeroTelemetry(presetId), [presetId]);
  const clinical = useMemo(() => getClinicalDemoData(rangeKey), [rangeKey]);
  const personal = useMemo(() => getPersonalDemoData(), []);

  const isInk = themeVariant === 'ink';
  const stageClass = isInk ? 'unslop-stage-ink' : 'unslop-stage-paper';
  const chartColors = {
    grid: isInk ? 'rgba(238,240,245,0.08)' : 'rgba(31,27,22,0.09)',
    tick: isInk ? '#7a8296' : '#7b7266',
    primary: isInk ? '#14b8a6' : '#0f766e',
    secondary: isInk ? '#64748b' : '#9ca3af',
    tooltipBg: isInk ? '#11141c' : '#fdfbf7',
    tooltipBorder: isInk ? 'rgba(238,240,245,0.16)' : 'rgba(31,27,22,0.16)',
    tooltipText: isInk ? '#eef0f5' : '#1f1b16',
  };

  if (screen === 'landing') {
    return (
      <div className={`${stageClass} unslop-enter min-h-[calc(100vh-52px)] w-full`}>
        {/* Quiet flat navigation — logo, 4 links, 1 primary action */}
        <header
          className="border-b"
          style={{ borderColor: 'var(--u-hairline)', backgroundColor: 'var(--u-bg)' }}
        >
          <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-6">
            <div className="flex items-center gap-3">
              <CardioSentinelIcon className="h-7 w-7" />
              <span
                className="text-[16px] font-semibold tracking-[-0.01em]"
                style={{ color: 'var(--u-text-1)' }}
              >
                CardioSentinel
              </span>
            </div>

            <nav
              aria-label="Primary landing navigation"
              className="hidden items-center gap-6 text-[14px] font-normal md:flex"
              style={{ color: 'var(--u-text-2)' }}
            >
              <span className="cursor-pointer hover:underline">Personal sanctuary</span>
              <span className="cursor-pointer hover:underline">Clinical overview</span>
              <span className="cursor-pointer hover:underline">ECG studio</span>
              <span className="cursor-pointer hover:underline">Research data</span>
            </nav>

            <div className="flex items-center gap-4">
              <span
                className="hidden cursor-pointer text-[13px] font-medium sm:inline"
                style={{ color: 'var(--u-text-2)' }}
              >
                Role hub
              </span>
              <button
                type="button"
                className="unslop-interactive inline-flex h-9 cursor-pointer items-center gap-2 rounded-[8px] px-4 text-[13px] font-medium"
                style={{
                  backgroundColor: 'var(--u-btn-primary-bg)',
                  color: 'var(--u-btn-primary-fg)',
                }}
              >
                Open workspace
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </header>

        {/* Asymmetric Split Hero (Passes 1, 2, 4, 5, 6, 8) */}
        <section className="mx-auto max-w-[1280px] px-6 py-16 pb-24 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left copy column */}
            <div className="space-y-6 lg:col-span-6">
              <div
                className="inline-flex items-center gap-2 text-[13px]"
                style={{ color: 'var(--u-text-2)' }}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--u-accent)' }}
                />
                <span>Research prototype • Non-diagnostic telemetry simulation</span>
              </div>

              <h1
                className="font-[family-name:var(--font-display)] text-[36px] font-medium leading-[1.06] tracking-[-0.025em] sm:text-[52px]"
                style={{ color: 'var(--u-text-1)' }}
              >
                Cardiovascular risk modeling and 12-lead ECG analysis
              </h1>

              <p
                className="max-w-[34rem] text-[16px] leading-[1.6] sm:text-[18px]"
                style={{ color: 'var(--u-text-2)' }}
              >
                Built to keep personal heart tracking private while giving clinicians and
                researchers calibrated epidemiology scores, SHAP explanations, and calibrated
                waveform inspection.
              </p>

              {/* At most 1 primary + 1 secondary action */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  className="unslop-interactive inline-flex h-11 cursor-pointer items-center gap-2 rounded-[8px] px-5 text-[14px] font-medium"
                  style={{
                    backgroundColor: 'var(--u-btn-primary-bg)',
                    color: 'var(--u-btn-primary-fg)',
                  }}
                >
                  <Stethoscope className="h-4 w-4" strokeWidth={1.5} />
                  Open clinical workspace
                </button>
                <button
                  type="button"
                  className="unslop-interactive inline-flex h-11 cursor-pointer items-center gap-2 rounded-[8px] border px-5 text-[14px] font-medium"
                  style={{
                    backgroundColor: 'var(--u-raised)',
                    borderColor: 'var(--u-hairline-strong)',
                    color: 'var(--u-text-1)',
                  }}
                >
                  <HeartPulse className="h-4 w-4" strokeWidth={1.5} />
                  Personal health portal
                </button>
              </div>

              {/* Three quiet aligned baseline figures */}
              <div
                className="grid grid-cols-3 gap-6 border-t pt-6"
                style={{ borderColor: 'var(--u-hairline)' }}
              >
                <div>
                  <p
                    className="font-mono-tabular text-[22px] font-medium"
                    style={{ color: 'var(--u-text-1)' }}
                  >
                    21,799
                  </p>
                  <p className="mt-1 text-[13px]" style={{ color: 'var(--u-text-3)' }}>
                    PTB-XL 12-lead ECGs
                  </p>
                </div>
                <div>
                  <p
                    className="font-mono-tabular text-[22px] font-medium"
                    style={{ color: 'var(--u-text-1)' }}
                  >
                    0.929
                  </p>
                  <p className="mt-1 text-[13px]" style={{ color: 'var(--u-text-3)' }}>
                    xresnet1d101 reference
                  </p>
                </div>
                <div>
                  <p
                    className="font-mono-tabular text-[22px] font-medium"
                    style={{ color: 'var(--u-text-1)' }}
                  >
                    4 roles
                  </p>
                  <p className="mt-1 text-[13px]" style={{ color: 'var(--u-text-3)' }}>
                    Consent-isolated RBAC
                  </p>
                </div>
              </div>
            </div>

            {/* Right Moment: Interactive ECG & Risk Telemetry Instrument (no blobs/blur) */}
            <div className="lg:col-span-6">
              <div
                className="rounded-[16px] border p-6"
                style={{
                  backgroundColor: 'var(--u-card)',
                  borderColor: 'var(--u-hairline-strong)',
                  boxShadow: 'var(--u-card-shadow)',
                }}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: 'var(--u-accent)' }}
                    />
                    <span
                      className="text-[14px] font-medium"
                      style={{ color: 'var(--u-text-1)' }}
                    >
                      Telemetry monitor preview
                    </span>
                  </div>
                  <span
                    className="font-mono-tabular text-[12px]"
                    style={{ color: 'var(--u-text-3)' }}
                  >
                    25 mm/s • 10 mm/mV
                  </span>
                </div>

                {/* Phenotype switch */}
                <div
                  className="mt-4 grid grid-cols-3 gap-1 rounded-[8px] border p-1"
                  style={{
                    backgroundColor: 'var(--u-raised)',
                    borderColor: 'var(--u-hairline)',
                  }}
                >
                  {HERO_PHENOTYPES.map((p) => {
                    const active = presetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPresetId(p.id)}
                        className="unslop-interactive h-8 cursor-pointer rounded-[6px] text-[13px] font-medium"
                        style={{
                          backgroundColor: active ? 'var(--u-card)' : 'transparent',
                          color: active ? 'var(--u-text-1)' : 'var(--u-text-3)',
                          boxShadow: active ? '0 0 0 1px var(--u-hairline-strong) inset' : 'none',
                        }}
                      >
                        {p.shortLabel}
                      </button>
                    );
                  })}
                </div>

                {/* ECG Waveform Moment */}
                <div
                  className="unslop-ecg-well mt-4 rounded-[12px] border p-4"
                  style={{
                    borderColor: 'var(--u-hairline)',
                    color: 'var(--u-ecg-trace)',
                  }}
                >
                  <div className="mb-3 flex items-center justify-between text-[12px]">
                    <span className="font-medium" style={{ color: 'var(--u-text-1)' }}>
                      {hero.fixture.title} • Lead {hero.leadName}
                    </span>
                    <span
                      className="font-mono-tabular"
                      style={{ color: 'var(--u-accent)' }}
                    >
                      {hero.fixture.intervals.heartRateBpm} bpm
                    </span>
                  </div>
                  <LeadMiniSparkline samples={hero.samples} height={96} />
                </div>

                {/* Aligned Clinical Figure Table Row */}
                <div
                  className="mt-4 grid grid-cols-4 gap-3 rounded-[8px] border p-3"
                  style={{
                    backgroundColor: 'var(--u-raised)',
                    borderColor: 'var(--u-hairline)',
                  }}
                >
                  <div>
                    <p className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                      10-yr score
                    </p>
                    <p
                      className="mt-1 font-mono-tabular text-[15px] font-medium"
                      style={{ color: 'var(--u-text-1)' }}
                    >
                      {hero.riskPct.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                      Blood pressure
                    </p>
                    <p
                      className="mt-1 font-mono-tabular text-[15px] font-medium"
                      style={{ color: 'var(--u-text-1)' }}
                    >
                      {hero.preset.sbp}/{hero.preset.dbp}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                      Cholesterol
                    </p>
                    <p
                      className="mt-1 font-mono-tabular text-[15px] font-medium"
                      style={{ color: 'var(--u-text-1)' }}
                    >
                      {hero.preset.chol} mg/dL
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                      QTcB
                    </p>
                    <p
                      className="mt-1 font-mono-tabular text-[15px] font-medium"
                      style={{ color: 'var(--u-text-1)' }}
                    >
                      {hero.fixture.intervals.qtcBazettMs} ms
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Portal Separation & Dataset Ledger Table (Quiet structured chrome) */}
          <div className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div
              className="rounded-[16px] border p-6"
              style={{
                backgroundColor: 'var(--u-card)',
                borderColor: 'var(--u-hairline)',
                boxShadow: 'var(--u-card-shadow)',
              }}
            >
              <div className="flex items-center gap-2">
                <HeartPulse
                  className="h-4 w-4"
                  strokeWidth={1.5}
                  style={{ color: 'var(--u-text-2)' }}
                />
                <h2 className="text-[16px] font-medium" style={{ color: 'var(--u-text-1)' }}>
                  Personal health sanctuary
                </h2>
              </div>
              <p
                className="mt-2 text-[14px] leading-[1.55]"
                style={{ color: 'var(--u-text-2)' }}
              >
                Everyday tracking for blood pressure, resting heart rate, weight, glucose, sleep,
                and 1-lead strips. Stored locally with revocable Doctor Connect access grants.
              </p>
            </div>

            <div
              className="rounded-[16px] border p-6"
              style={{
                backgroundColor: 'var(--u-card)',
                borderColor: 'var(--u-hairline)',
                boxShadow: 'var(--u-card-shadow)',
              }}
            >
              <div className="flex items-center gap-2">
                <Stethoscope
                  className="h-4 w-4"
                  strokeWidth={1.5}
                  style={{ color: 'var(--u-text-2)' }}
                />
                <h2 className="text-[16px] font-medium" style={{ color: 'var(--u-text-1)' }}>
                  Clinical and research workspace
                </h2>
              </div>
              <p
                className="mt-2 text-[14px] leading-[1.55]"
                style={{ color: 'var(--u-text-2)' }}
              >
                Strict separation between Track A epidemiological risk estimators and Track B
                12-lead ECG analysis, with calibration curves, SHAP waterfalls, and Grad-CAM maps.
              </p>
            </div>
          </div>

          {/* Provenance Ledger (Structured Table instead of 5 Equal Mini-Cards) */}
          <div
            className="mt-8 overflow-hidden rounded-[16px] border"
            style={{
              backgroundColor: 'var(--u-card)',
              borderColor: 'var(--u-hairline)',
              boxShadow: 'var(--u-card-shadow)',
            }}
          >
            <div
              className="flex items-center justify-between border-b px-6 py-4"
              style={{ borderColor: 'var(--u-hairline)' }}
            >
              <div className="flex items-center gap-2">
                <Database
                  className="h-4 w-4"
                  strokeWidth={1.5}
                  style={{ color: 'var(--u-text-3)' }}
                />
                <span className="text-[14px] font-medium" style={{ color: 'var(--u-text-1)' }}>
                  Dataset provenance and task separation
                </span>
              </div>
              <span className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                Zero cross-cohort pooling
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr
                    className="border-b text-[12px]"
                    style={{
                      borderColor: 'var(--u-hairline)',
                      color: 'var(--u-text-3)',
                    }}
                  >
                    <th className="px-6 py-3 font-medium">Dataset</th>
                    <th className="px-6 py-3 font-medium">Scale</th>
                    <th className="px-6 py-3 font-medium">Designated role</th>
                    <th className="px-6 py-3 text-right font-medium">License</th>
                  </tr>
                </thead>
                <tbody>
                  {clinical.datasets.map((ds) => (
                    <tr
                      key={ds.id}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--u-hairline)' }}
                    >
                      <td className="px-6 py-3 font-medium" style={{ color: 'var(--u-text-1)' }}>
                        {ds.name}
                      </td>
                      <td
                        className="px-6 py-3 font-mono-tabular"
                        style={{ color: 'var(--u-text-2)' }}
                      >
                        {ds.scale}
                      </td>
                      <td className="px-6 py-3" style={{ color: 'var(--u-text-2)' }}>
                        {ds.primaryRole}
                      </td>
                      <td
                        className="px-6 py-3 text-right font-mono-tabular"
                        style={{ color: 'var(--u-text-3)' }}
                      >
                        {ds.license}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (screen === 'overview') {
    return (
      <div className={`${stageClass} unslop-enter flex min-h-[calc(100vh-52px)] w-full`}>
        {/* Flat Deepest-Surface Sidebar (256px on 4px grid, no floating blur gap) */}
        <aside
          className="hidden w-64 shrink-0 flex-col justify-between border-r p-4 lg:flex"
          style={{
            backgroundColor: 'var(--u-deepest)',
            borderColor: 'var(--u-hairline)',
          }}
        >
          <div>
            <div className="flex h-12 items-center gap-3 px-2">
              <CardioSentinelIcon className="h-7 w-7" />
              <span
                className="text-[15px] font-semibold tracking-[-0.01em]"
                style={{ color: 'var(--u-text-1)' }}
              >
                CardioSentinel
              </span>
            </div>

            <div className="mt-6">
              <p className="mb-2 px-2 text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                Workspace
              </p>
              <nav aria-label="Unslopped clinical sidebar" className="space-y-1">
                {[
                  { label: 'Overview', icon: LayoutDashboard, active: true },
                  { label: 'Patients', icon: Users, active: false },
                  { label: 'Risk analysis', icon: SlidersHorizontal, active: false },
                  { label: 'ECG studio', icon: Activity, active: false },
                  { label: 'Model validation', icon: ShieldCheck, active: false },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex h-9 cursor-pointer items-center gap-2 rounded-[8px] px-2 text-[14px] font-medium"
                      style={{
                        backgroundColor: item.active ? 'var(--u-raised)' : 'transparent',
                        color: item.active ? 'var(--u-text-1)' : 'var(--u-text-2)',
                        boxShadow: item.active
                          ? '0 0 0 1px var(--u-hairline) inset'
                          : 'none',
                      }}
                    >
                      <span className="flex w-5 items-center justify-center">
                        <Icon
                          className="h-4 w-4"
                          strokeWidth={1.5}
                          style={{
                            color: item.active ? 'var(--u-text-1)' : 'var(--u-text-3)',
                          }}
                        />
                      </span>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </nav>
            </div>
          </div>

          <div
            className="rounded-[8px] border p-3"
            style={{
              backgroundColor: 'var(--u-card)',
              borderColor: 'var(--u-hairline)',
            }}
          >
            <p className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
              Active subject
            </p>
            <div className="mt-1 flex items-center justify-between">
              <span
                className="font-mono-tabular text-[13px] font-medium"
                style={{ color: 'var(--u-text-1)' }}
              >
                CS-PT-1042
              </span>
              <span
                className="font-mono-tabular text-[12px]"
                style={{ color: 'var(--u-accent)' }}
              >
                23.4%
              </span>
            </div>
          </div>
        </aside>

        {/* Fluid Main Viewport (1440px cap, 24px padding) */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 p-6 pb-28">
          {/* Top Context Header (No greeting, no badge pile, sentence case) */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1
                className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em]"
                style={{ color: 'var(--u-text-1)' }}
              >
                Clinical overview
              </h1>
              <div
                className="mt-1 flex items-center gap-2 text-[13px]"
                style={{ color: 'var(--u-text-2)' }}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--u-accent)' }}
                />
                <span>Track A risk and Track B ECG cohort telemetry • Synthetic dataset</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="flex h-9 items-center rounded-[8px] border p-1"
                style={{
                  backgroundColor: 'var(--u-card)',
                  borderColor: 'var(--u-hairline)',
                }}
              >
                {(['7d', '30d', '90d'] as const).map((r) => {
                  const active = rangeKey === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRangeKey(r)}
                      className="unslop-interactive h-7 cursor-pointer rounded-[6px] px-3 font-mono-tabular text-[12px] font-medium"
                      style={{
                        backgroundColor: active ? 'var(--u-raised)' : 'transparent',
                        color: active ? 'var(--u-text-1)' : 'var(--u-text-3)',
                      }}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="unslop-interactive inline-flex h-9 cursor-pointer items-center gap-2 rounded-[8px] px-4 text-[13px] font-medium"
                style={{
                  backgroundColor: 'var(--u-btn-primary-bg)',
                  color: 'var(--u-btn-primary-fg)',
                }}
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                New assessment
              </button>
            </div>
          </div>

          {/* 4 Clean Stat Cards — Label + Tabular Number + Explicit Comparison (No sparklines, no footer badges) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Cohort subjects',
                value: String(clinical.kpi.totalPatients),
                delta: '+2 vs prior period',
                positive: true,
              },
              {
                label: 'Risk assessments',
                value: String(clinical.kpi.totalRisk),
                delta: '+18% vs prior period',
                positive: true,
              },
              {
                label: 'ECG recordings',
                value: String(clinical.kpi.totalEcg),
                delta: '+12% vs prior period',
                positive: true,
              },
              {
                label: 'Elevated risk flags',
                value: String(clinical.kpi.totalElevated),
                delta: `${clinical.kpi.elevatedShare}% of total runs`,
                positive: false,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-[12px] border p-5"
                style={{
                  backgroundColor: 'var(--u-card)',
                  borderColor: 'var(--u-hairline)',
                  boxShadow: 'var(--u-card-shadow)',
                }}
              >
                <p className="text-[13px]" style={{ color: 'var(--u-text-2)' }}>
                  {stat.label}
                </p>
                <p
                  className="mt-3 font-mono-tabular text-[30px] font-medium leading-none"
                  style={{ color: 'var(--u-text-1)' }}
                >
                  {stat.value}
                </p>
                <p
                  className="mt-2 font-mono-tabular text-[12px]"
                  style={{
                    color: stat.positive ? 'var(--u-positive)' : 'var(--u-negative)',
                  }}
                >
                  {stat.delta}
                </p>
              </div>
            ))}
          </div>

          {/* Hierarchy: 2/3 Primary Wide Chart + 1/3 Tier Breakdown List (Pass 6 & 7) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div
              className="rounded-[12px] border p-5 lg:col-span-8"
              style={{
                backgroundColor: 'var(--u-card)',
                borderColor: 'var(--u-hairline)',
                boxShadow: 'var(--u-card-shadow)',
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[15px] font-medium" style={{ color: 'var(--u-text-1)' }}>
                    Evaluation volume
                  </h2>
                  <p className="text-[13px]" style={{ color: 'var(--u-text-3)' }}>
                    Track A risk runs (teal) vs Track B ECG captures (neutral)
                  </p>
                </div>
                <span className="font-mono-tabular text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                  Last {rangeKey}
                </span>
              </div>

              <div className="mt-4 h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={clinical.timeSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke={chartColors.grid} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: chartColors.tick, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: chartColors.tick, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: chartColors.tooltipBg,
                        borderColor: chartColors.tooltipBorder,
                        borderRadius: '8px',
                        color: chartColors.tooltipText,
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="riskAssessments"
                      name="Track A risk"
                      stroke={chartColors.primary}
                      strokeWidth={2}
                      fill={chartColors.primary}
                      fillOpacity={0.14}
                    />
                    <Area
                      type="monotone"
                      dataKey="ecgAnalyses"
                      name="Track B ECG"
                      stroke={chartColors.secondary}
                      strokeWidth={1.5}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 1/3 Narrow Horizontal Ranked Breakdown (Not a competing equal chart) */}
            <div
              className="flex flex-col justify-between rounded-[12px] border p-5 lg:col-span-4"
              style={{
                backgroundColor: 'var(--u-card)',
                borderColor: 'var(--u-hairline)',
                boxShadow: 'var(--u-card-shadow)',
              }}
            >
              <div>
                <h2 className="text-[15px] font-medium" style={{ color: 'var(--u-text-1)' }}>
                  Risk tier distribution
                </h2>
                <p className="text-[13px]" style={{ color: 'var(--u-text-3)' }}>
                  Cohort subjects across primary tiers
                </p>

                <div className="mt-5 space-y-4">
                  {clinical.riskDist.map((row) => {
                    const pct = Math.round(
                      (row.count / Math.max(1, clinical.kpi.totalPatients)) * 100,
                    );
                    const isHigh = row.tier.startsWith('High');
                    return (
                      <div key={row.tier} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span style={{ color: 'var(--u-text-2)' }}>{row.tier}</span>
                          <span
                            className="font-mono-tabular font-medium"
                            style={{ color: 'var(--u-text-1)' }}
                          >
                            {row.count}
                          </span>
                        </div>
                        <div
                          className="h-1.5 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: 'var(--u-raised)' }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: isHigh ? 'var(--u-accent)' : 'var(--u-text-3)',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Calibrated ECG Reference Strip Preview */}
              <div
                className="unslop-ecg-well mt-6 rounded-[8px] border p-3"
                style={{
                  borderColor: 'var(--u-hairline)',
                  color: 'var(--u-ecg-trace)',
                }}
              >
                <div className="mb-2 flex items-center justify-between text-[12px]">
                  <span style={{ color: 'var(--u-text-2)' }}>Lead V2 • Reference strip</span>
                  <span className="font-mono-tabular" style={{ color: 'var(--u-accent)' }}>
                    91.0% MI sim
                  </span>
                </div>
                <LeadMiniSparkline samples={clinical.featuredEcgSamples} height={44} />
              </div>
            </div>
          </div>

          {/* Clean Recent Activity Table (Row states: hover, selected, focus) */}
          <div
            className="overflow-hidden rounded-[12px] border"
            style={{
              backgroundColor: 'var(--u-card)',
              borderColor: 'var(--u-hairline)',
              boxShadow: 'var(--u-card-shadow)',
            }}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: 'var(--u-hairline)' }}
            >
              <h2 className="text-[15px] font-medium" style={{ color: 'var(--u-text-1)' }}>
                Recent evaluations
              </h2>
              <span className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                Select a row to inspect
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr
                    className="border-b text-[12px]"
                    style={{
                      borderColor: 'var(--u-hairline)',
                      color: 'var(--u-text-3)',
                    }}
                  >
                    <th className="px-5 py-3 font-medium">Subject</th>
                    <th className="px-5 py-3 font-medium">Evaluation</th>
                    <th className="px-5 py-3 font-medium">Cohort</th>
                    <th className="px-5 py-3 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {clinical.recentRecords.map((rec) => {
                    const selected = selectedActivityId === rec.id;
                    return (
                      <tr
                        key={rec.id}
                        tabIndex={0}
                        onClick={() => setSelectedActivityId(selected ? null : rec.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedActivityId(selected ? null : rec.id);
                          }
                        }}
                        className="cursor-pointer border-b outline-none last:border-b-0 focus-visible:ring-2"
                        style={{
                          borderColor: 'var(--u-hairline)',
                          backgroundColor: selected ? 'var(--u-raised)' : 'transparent',
                        }}
                      >
                        <td
                          className="px-5 py-3 font-mono-tabular font-medium"
                          style={{ color: 'var(--u-text-1)' }}
                        >
                          {rec.subjectCode}
                        </td>
                        <td className="px-5 py-3" style={{ color: 'var(--u-text-2)' }}>
                          {rec.assessmentType}
                        </td>
                        <td className="px-5 py-3" style={{ color: 'var(--u-text-3)' }}>
                          {rec.sourceCohort}
                        </td>
                        <td className="px-5 py-3 text-right font-mono-tabular">
                          <span
                            style={{
                              color:
                                rec.status === 'Flagged Review'
                                  ? 'var(--u-negative)'
                                  : 'var(--u-text-2)',
                            }}
                          >
                            {rec.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Personal Dashboard (Unslopped Ink / Editorial Paper)
  return (
    <div className={`${stageClass} unslop-enter min-h-[calc(100vh-52px)] w-full`}>
      <header
        className="border-b"
        style={{ borderColor: 'var(--u-hairline)', backgroundColor: 'var(--u-bg)' }}
      >
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3">
            <CardioSentinelIcon className="h-7 w-7" />
            <span
              className="text-[15px] font-semibold tracking-[-0.01em]"
              style={{ color: 'var(--u-text-1)' }}
            >
              CardioSentinel
            </span>
            <span className="text-[13px]" style={{ color: 'var(--u-text-3)' }}>
              Personal
            </span>
          </div>
          <nav
            aria-label="Unslopped personal navigation"
            className="hidden items-center gap-5 text-[14px] md:flex"
            style={{ color: 'var(--u-text-2)' }}
          >
            <span className="font-medium" style={{ color: 'var(--u-text-1)' }}>
              Summary
            </span>
            <span>My Heart</span>
            <span>ECG</span>
            <span>Tracker</span>
            <span>Doctor Connect</span>
          </nav>
          <span className="text-[13px] font-medium" style={{ color: 'var(--u-text-2)' }}>
            {personal.profile.displayName}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] space-y-6 px-6 py-8 pb-28">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1
              className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em]"
              style={{ color: 'var(--u-text-1)' }}
            >
              Personal heart summary
            </h1>
            <p className="mt-1 text-[14px]" style={{ color: 'var(--u-text-2)' }}>
              Everyday measurements stored locally • Shared only through Doctor Connect
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="unslop-interactive inline-flex h-10 cursor-pointer items-center gap-2 rounded-[8px] border px-4 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--u-raised)',
                borderColor: 'var(--u-hairline-strong)',
                color: 'var(--u-text-1)',
              }}
            >
              My Heart check
            </button>
            <button
              type="button"
              className="unslop-interactive inline-flex h-10 cursor-pointer items-center gap-2 rounded-[8px] px-4 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--u-btn-primary-bg)',
                color: 'var(--u-btn-primary-fg)',
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              Log measurement
            </button>
          </div>
        </div>

        {/* 4 Clean Personal Vital Cards (Tabular-nums, consistent comparison line) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Blood pressure',
              value: `${personal.latestBp?.systolicBp ?? 118}/${personal.latestBp?.diastolicBp ?? 76}`,
              unit: 'mmHg',
              note: 'Seated resting reading',
            },
            {
              label: 'Resting heart rate',
              value: String(personal.latestHr?.heartRateBpm ?? 64),
              unit: 'bpm',
              note: '-2 bpm vs 14d average',
            },
            {
              label: 'Weight and BMI',
              value: personal.weightKg.toFixed(1),
              unit: `kg • BMI ${personal.bmi}`,
              note: `Height ${personal.profile.heightCm} cm`,
            },
            {
              label: 'Weekly movement',
              value: '165',
              unit: 'min',
              note: '+15 min vs 150 min goal',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[12px] border p-5"
              style={{
                backgroundColor: 'var(--u-card)',
                borderColor: 'var(--u-hairline)',
                boxShadow: 'var(--u-card-shadow)',
              }}
            >
              <p className="text-[13px]" style={{ color: 'var(--u-text-2)' }}>
                {stat.label}
              </p>
              <div className="mt-3 flex items-baseline gap-2 font-mono-tabular">
                <span
                  className="text-[28px] font-medium leading-none"
                  style={{ color: 'var(--u-text-1)' }}
                >
                  {stat.value}
                </span>
                <span className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                  {stat.unit}
                </span>
              </div>
              <p className="mt-2 text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                {stat.note}
              </p>
            </div>
          ))}
        </div>

        {/* Main Trend Chart + Daily Habits */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div
            className="rounded-[12px] border p-5 lg:col-span-7"
            style={{
              backgroundColor: 'var(--u-card)',
              borderColor: 'var(--u-hairline)',
              boxShadow: 'var(--u-card-shadow)',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-medium" style={{ color: 'var(--u-text-1)' }}>
                  Blood pressure trend
                </h2>
                <p className="text-[13px]" style={{ color: 'var(--u-text-3)' }}>
                  Systolic (teal) and diastolic readings in mmHg
                </p>
              </div>
              <span className="font-mono-tabular text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                Last 7 logs
              </span>
            </div>

            <div className="mt-4 h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={personal.bpTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: chartColors.tick, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[60, 150]}
                    tick={{ fill: chartColors.tick, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '8px',
                      color: chartColors.tooltipText,
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="systolic"
                    name="Systolic (mmHg)"
                    stroke={chartColors.primary}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="diastolic"
                    name="Diastolic (mmHg)"
                    stroke={chartColors.secondary}
                    strokeWidth={1.5}
                    dot={{ r: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div
            className="rounded-[12px] border p-5 lg:col-span-5"
            style={{
              backgroundColor: 'var(--u-card)',
              borderColor: 'var(--u-hairline)',
              boxShadow: 'var(--u-card-shadow)',
            }}
          >
            <h2 className="text-[15px] font-medium" style={{ color: 'var(--u-text-1)' }}>
              Daily habits
            </h2>
            <p className="text-[13px]" style={{ color: 'var(--u-text-3)' }}>
              Check off your personal logbook reminders
            </p>
            <div className="mt-4 space-y-2">
              {personal.reminders.map((rem) => {
                const done = checkedReminders[rem.id] ?? rem.completedToday;
                return (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() =>
                      setCheckedReminders((prev) => ({ ...prev, [rem.id]: !done }))
                    }
                    className="unslop-interactive flex w-full cursor-pointer items-center gap-3 rounded-[8px] border px-3 py-2.5 text-left"
                    style={{
                      backgroundColor: done ? 'var(--u-raised)' : 'transparent',
                      borderColor: 'var(--u-hairline)',
                    }}
                  >
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border"
                      style={{
                        borderColor: done ? 'var(--u-accent)' : 'var(--u-hairline-strong)',
                        backgroundColor: done ? 'var(--u-accent)' : 'transparent',
                        color: 'var(--u-accent-ink)',
                      }}
                    >
                      {done && <Check className="h-3 w-3" strokeWidth={2} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-[13px] font-medium"
                        style={{
                          color: done ? 'var(--u-text-3)' : 'var(--u-text-1)',
                          textDecoration: done ? 'line-through' : 'none',
                        }}
                      >
                        {rem.title}
                      </p>
                    </div>
                    <span className="text-[12px]" style={{ color: 'var(--u-text-3)' }}>
                      {rem.cadenceLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="mt-4 flex items-center justify-between rounded-[8px] border px-3 py-2.5 text-[12px]"
              style={{
                backgroundColor: 'var(--u-raised)',
                borderColor: 'var(--u-hairline)',
                color: 'var(--u-text-2)',
              }}
            >
              <span className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
                Doctor Connect access is local until granted
              </span>
              <span className="font-mono-tabular font-medium" style={{ color: 'var(--u-accent)' }}>
                1 active
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
