import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { THEME_PALETTES, type DesignSystemPalette } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import type { ModelBenchmark, ShapContribution } from '@/types/clinical';

function getTooltipProps(palette: DesignSystemPalette, fontSize = '12px') {
  return {
    contentStyle: {
      backgroundColor: palette.cardSolid,
      borderColor: palette.borderStrong,
      borderRadius: '10px',
      fontSize,
      color: palette.textPrimary,
      boxShadow: '0 14px 32px -6px rgba(2, 6, 23, 0.38)',
    },
    itemStyle: { color: palette.textPrimary },
    labelStyle: { color: palette.textMuted, fontWeight: 600, marginBottom: '2px' },
  };
}

export function ClinicalChartCard({
  title,
  description,
  headerAction,
  children,
}: {
  title: string;
  description?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card soundOnHover>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-sm">{title}</CardTitle>
          {description && <CardDescription className="mt-0.5">{description}</CardDescription>}
        </div>
        {headerAction}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function RiskDistributionBarChart({
  data,
}: {
  data: Array<{ tier: string; count: number; color: string }>;
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltipProps = getTooltipProps(palette);

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
          <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="tier"
            tick={{ fill: palette.textMuted, fontSize: 11 }}
            axisLine={{ stroke: palette.border }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: palette.textMuted, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: palette.surfaceElevated, opacity: 0.5 }}
            {...tooltipProps}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
            {data.map((entry) => (
              <Cell key={entry.tier} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ShapWaterfallChart({ contributions }: { contributions: ShapContribution[] }) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltipProps = getTooltipProps(palette);

  const chartData = contributions.map((c) => ({
    name: c.displayLabel,
    deltaPct: Number((c.shapDelta * 100).toFixed(2)),
    valueLabel: c.valueLabel,
  }));

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 6, right: 20, left: 20, bottom: 6 }}
        >
          <CartesianGrid stroke={palette.border} strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            unit="%"
            tick={{ fill: palette.textMuted, fontSize: 11 }}
            axisLine={{ stroke: palette.border }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={156}
            tick={{ fill: palette.textPrimary, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine x={0} stroke={palette.borderStrong} strokeWidth={1.5} />
          <Tooltip
            cursor={{ fill: palette.surfaceElevated, opacity: 0.45 }}
            formatter={(val) => {
              const n = typeof val === 'number' ? val : Number(val ?? 0);
              return [`${n > 0 ? '+' : ''}${n}%`, 'Risk Delta'];
            }}
            {...tooltipProps}
          />
          <Bar dataKey="deltaPct" radius={[4, 4, 4, 4]} maxBarSize={20}>
            {chartData.map((entry) => (
              <Cell
                key={entry.name}
                fill={entry.deltaPct >= 0 ? palette.risk.high : palette.primary}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrajectoryLineChart({
  data,
}: {
  data: Array<{ visitDate: string; riskPct: number; systolicBp: number }>;
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltipProps = getTooltipProps(palette);

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
          <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="visitDate"
            tick={{ fill: palette.textMuted, fontSize: 11 }}
            axisLine={{ stroke: palette.border }}
            tickLine={false}
          />
          <YAxis
            unit="%"
            tick={{ fill: palette.textMuted, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip {...tooltipProps} />
          <Area
            type="monotone"
            dataKey="riskPct"
            name="10-Yr Risk (%)"
            stroke={palette.primary}
            strokeWidth={2}
            fill={palette.primary}
            fillOpacity={0.14}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ModelEvaluationCharts({ benchmark }: { benchmark: ModelBenchmark }) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltipProps = getTooltipProps(palette, '11px');

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <ClinicalChartCard
        title="ROC Curve"
        description={`AUROC ${benchmark.auroc.toFixed(3)} • ${benchmark.splitProtocol}`}
      >
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={benchmark.rocCurve} margin={{ top: 6, right: 10, left: -18, bottom: 4 }}>
              <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
              <XAxis dataKey="fpr" tick={{ fill: palette.textMuted, fontSize: 10 }} />
              <YAxis tick={{ fill: palette.textMuted, fontSize: 10 }} />
              <Tooltip {...tooltipProps} />
              <Line
                type="monotone"
                dataKey="tpr"
                name="Model TPR"
                stroke={palette.primary}
                strokeWidth={2.2}
                dot={{ r: 2.5 }}
              />
              <Line
                type="linear"
                dataKey="baseline"
                name="Chance"
                stroke={palette.borderStrong}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ClinicalChartCard>

      <ClinicalChartCard
        title="Calibration Reliability"
        description={`Brier ${benchmark.brierScore.toFixed(3)} • ECE ${benchmark.ece.toFixed(3)}`}
      >
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={benchmark.calibrationBins}
              margin={{ top: 6, right: 10, left: -18, bottom: 4 }}
            >
              <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
              <XAxis dataKey="meanPred" tick={{ fill: palette.textMuted, fontSize: 10 }} />
              <YAxis tick={{ fill: palette.textMuted, fontSize: 10 }} />
              <Tooltip {...tooltipProps} />
              <Line
                type="monotone"
                dataKey="observedFrac"
                name="Observed"
                stroke={palette.charts[1]}
                strokeWidth={2.2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="meanPred"
                name="Ideal"
                stroke={palette.borderStrong}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ClinicalChartCard>

      <ClinicalChartCard
        title="Decision Curve Analysis"
        description="Clinical Net Benefit vs Treat-All / None"
      >
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={benchmark.dcaCurve} margin={{ top: 6, right: 10, left: -18, bottom: 4 }}>
              <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
              <XAxis dataKey="threshold" tick={{ fill: palette.textMuted, fontSize: 10 }} />
              <YAxis tick={{ fill: palette.textMuted, fontSize: 10 }} />
              <Tooltip {...tooltipProps} />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line
                type="monotone"
                dataKey="modelNetBenefit"
                name="Model"
                stroke={palette.primary}
                strokeWidth={2.2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="treatAll"
                name="Treat All"
                stroke={palette.risk.borderline}
                strokeDasharray="3 3"
                dot={false}
              />
              <Line
                type="linear"
                dataKey="treatNone"
                name="Treat None"
                stroke={palette.borderStrong}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ClinicalChartCard>
    </div>
  );
}

export function LeadMiniSparkline({
  samples,
  height = 36,
}: {
  samples: number[];
  height?: number;
}) {
  const step = Math.max(1, Math.floor(samples.length / 180));
  const points = samples.filter((_, i) => i % step === 0);
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(0.1, max - min);
  const width = 180;

  const d = points
    .map((v, idx) => {
      const x = (idx / Math.max(1, points.length - 1)) * width;
      const y = height - 4 - ((v - min) / span) * (height - 8);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-9 w-full overflow-visible"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
