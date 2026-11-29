import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ClinicalChartCard } from '@/components/charts/ClinicalCharts';
import { THEME_PALETTES, type DesignSystemPalette } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import type { RiskSimulationResult } from '@/features/risk/riskAnalysisEngine';
import type { PatientSummary } from '@/types/clinical';

function getSolidTooltipProps(palette: DesignSystemPalette) {
  return {
    contentStyle: {
      backgroundColor: palette.cardSolid,
      borderColor: palette.borderStrong,
      borderRadius: '10px',
      fontSize: '12px',
      color: palette.textPrimary,
      boxShadow: '0 14px 32px -6px rgba(2, 6, 23, 0.42)',
    },
    itemStyle: { color: palette.textPrimary },
    labelStyle: { color: palette.textMuted, fontWeight: 600, marginBottom: '2px' },
  };
}

export function GlobalFeatureImportanceChart({
  data,
}: {
  data: RiskSimulationResult['globalImportance'];
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltip = getSolidTooltipProps(palette);

  return (
    <ClinicalChartCard
      title="Global Feature Importance (Model-Level)"
      description="Mean relative predictor weight across the selected Track A demonstration model."
    >
      <div className="h-[245px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 6, right: 18, left: 18, bottom: 4 }}>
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
              dataKey="feature"
              width={118}
              tick={{ fill: palette.textPrimary, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip cursor={{ fill: palette.surfaceElevated, opacity: 0.45 }} {...tooltip} />
            <Bar dataKey="importancePct" name="Relative Weight (%)" fill={palette.info} radius={[0, 4, 4, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ClinicalChartCard>
  );
}

export function ShapSummaryBeeswarmChart({
  points,
}: {
  points: RiskSimulationResult['beeswarmSummary'];
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltip = getSolidTooltipProps(palette);

  const highPoints = points.filter((p) => p.valueBand === 'High Risk Feature Value');
  const lowPoints = points.filter((p) => p.valueBand === 'Protective / Low Value');
  const featureLabels = ['', 'Systolic BP', 'Age', 'Glycemia / DM', 'TC / HDL', 'Smoking'];

  return (
    <ClinicalChartCard
      title="SHAP Cohort Summary Plot (Beeswarm Sim)"
      description="Spread of SHAP risk deltas (%) for protective vs high-risk feature values across cohort fixtures."
    >
      <div className="h-[255px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 16, left: 14, bottom: 4 }}>
            <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="shapPct"
              name="SHAP Impact"
              unit="%"
              domain={[-3.5, 5.5]}
              tick={{ fill: palette.textMuted, fontSize: 11 }}
            />
            <YAxis
              type="number"
              dataKey="featureIndex"
              domain={[0.5, 5.5]}
              ticks={[1, 2, 3, 4, 5]}
              tickFormatter={(v) => featureLabels[Math.round(Number(v))] ?? ''}
              width={96}
              tick={{ fill: palette.textPrimary, fontSize: 11 }}
            />
            <ZAxis range={[48, 48]} />
            <ReferenceLine x={0} stroke={palette.borderStrong} strokeWidth={1.5} />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(value, name) => [`${value}%`, name]}
              {...tooltip}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Scatter name="High Feature Value" data={highPoints} fill={palette.risk.high} />
            <Scatter name="Protective / Low Value" data={lowPoints} fill={palette.primary} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </ClinicalChartCard>
  );
}

export function PatientVsCohortComparisonChart({
  data,
}: {
  data: RiskSimulationResult['featureComparison'];
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltip = getSolidTooltipProps(palette);

  return (
    <ClinicalChartCard
      title="Patient vs. Cohort Baseline Profile"
      description="Normalized predictor levels (% of clinical scale ceiling) comparing active subject against cohort mean."
    >
      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
            <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="metric" tick={{ fill: palette.textMuted, fontSize: 11 }} />
            <YAxis unit="%" tick={{ fill: palette.textMuted, fontSize: 11 }} />
            <Tooltip
              cursor={{ fill: palette.surfaceElevated, opacity: 0.45 }}
              formatter={(val, name, item) => {
                const payload = item?.payload as RiskSimulationResult['featureComparison'][number] | undefined;
                if (!payload) return [`${val}%`, name];
                return name === 'Active Subject'
                  ? [`${payload.patientDisplay} (${val}% scale)`, name]
                  : [`${payload.cohortDisplay} (${val}% scale)`, name];
              }}
              {...tooltip}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="patientNormalized" name="Active Subject" fill={palette.primary} radius={[4, 4, 0, 0]} maxBarSize={24} />
            <Bar dataKey="cohortMeanNormalized" name="Cohort Mean" fill={palette.borderStrong} radius={[4, 4, 0, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ClinicalChartCard>
  );
}

export function RiskDistributionContextChart({
  patients,
  activeScorePct,
}: {
  patients: PatientSummary[];
  activeScorePct: number;
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltip = getSolidTooltipProps(palette);

  const buckets = [
    { label: 'Low <5%', count: patients.filter((p) => p.riskProbability < 0.05).length, color: palette.risk.low, min: 0, max: 5 },
    { label: 'Borderline', count: patients.filter((p) => p.riskProbability >= 0.05 && p.riskProbability < 0.075).length, color: palette.risk.borderline, min: 5, max: 7.5 },
    { label: 'Intermed.', count: patients.filter((p) => p.riskProbability >= 0.075 && p.riskProbability < 0.2).length, color: palette.risk.intermediate, min: 7.5, max: 20 },
    { label: 'High ≥20%', count: patients.filter((p) => p.riskProbability >= 0.2).length, color: palette.risk.high, min: 20, max: 100 },
  ];

  const activeBucketLabel =
    buckets.find((b) => activeScorePct >= b.min && activeScorePct < b.max)?.label ?? buckets[3].label;

  return (
    <ClinicalChartCard
      title="Cohort Risk Distribution & Subject Stratum"
      description={`Active estimate (${activeScorePct.toFixed(1)}%) aligns with "${activeBucketLabel}" across ${patients.length} cohort subjects.`}
    >
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={buckets} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
            <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" interval={0} tick={{ fill: palette.textMuted, fontSize: 10 }} />
            <YAxis allowDecimals={false} tick={{ fill: palette.textMuted, fontSize: 11 }} />
            <Tooltip cursor={{ fill: palette.surfaceElevated, opacity: 0.45 }} {...tooltip} />
            <Bar dataKey="count" name="Subjects" radius={[6, 6, 0, 0]} maxBarSize={42}>
              {buckets.map((entry) => (
                <Cell
                  key={entry.label}
                  fill={entry.color}
                  fillOpacity={entry.label === activeBucketLabel ? 1 : 0.45}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ClinicalChartCard>
  );
}

export function TrackACalibrationDiagram({
  bins,
  ece,
  brier,
  slope,
}: {
  bins: RiskSimulationResult['calibrationBins'];
  ece: number;
  brier: number;
  slope: number;
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltip = getSolidTooltipProps(palette);

  return (
    <ClinicalChartCard
      title="Model Calibration Reliability Diagram (Simulated)"
      description={`Brier ${brier.toFixed(3)} • ECE ${ece.toFixed(3)} • Calibration Slope ${slope.toFixed(2)}`}
    >
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={bins} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
            <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
            <XAxis dataKey="meanPred" unit="%" tick={{ fill: palette.textMuted, fontSize: 11 }} />
            <YAxis unit="%" tick={{ fill: palette.textMuted, fontSize: 11 }} />
            <Tooltip {...tooltip} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Line
              type="monotone"
              dataKey="observedFrac"
              name="Observed Event Rate (%)"
              stroke={palette.charts[1]}
              strokeWidth={2.2}
              dot={{ r: 3.5 }}
            />
            <Line
              type="linear"
              dataKey="ideal"
              name="Perfect Calibration"
              stroke={palette.borderStrong}
              strokeDasharray="4 4"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ClinicalChartCard>
  );
}
