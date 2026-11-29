import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClinicalChartCard } from '@/components/charts/ClinicalCharts';
import { THEME_PALETTES, type DesignSystemPalette } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import type { ModelRegistryEntry } from '@/data/aiResearchData';

function solidTooltip(palette: DesignSystemPalette) {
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

export function MultiModelComparisonChart({
  models,
  metricGroup,
}: {
  models: ModelRegistryEntry[];
  metricGroup: 'discrimination' | 'classification' | 'calibration';
}) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltip = solidTooltip(palette);

  const data = models.map((m) => ({
    name: m.shortName,
    status: m.maturityStatus,
    rocAuc: Number((m.metrics.rocAuc * 100).toFixed(1)),
    prAuc: Number((m.metrics.prAuc * 100).toFixed(1)),
    precision: Number((m.metrics.precision * 100).toFixed(1)),
    recall: Number((m.metrics.recall * 100).toFixed(1)),
    specificity: Number((m.metrics.specificity * 100).toFixed(1)),
    f1Score: Number((m.metrics.f1Score * 100).toFixed(1)),
    brierScore: m.metrics.brierScore,
    ece: m.metrics.ece,
  }));

  const title =
    metricGroup === 'discrimination'
      ? 'Model Comparison: ROC-AUC & PR-AUC (%)'
      : metricGroup === 'classification'
        ? 'Model Comparison: Precision, Recall, Specificity & F1-Score (%)'
        : 'Model Comparison: Brier Score & Expected Calibration Error (Lower = Better)';

  return (
    <ClinicalChartCard
      title={title}
      description="Interactive cross-model benchmark comparison (Stage 2 Demonstration / Planned Values — not executed live training runs)."
    >
      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 8 }}>
            <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: palette.textPrimary, fontSize: 11 }} />
            <YAxis
              domain={metricGroup === 'calibration' ? [0, 0.2] : [0, 100]}
              unit={metricGroup === 'calibration' ? '' : '%'}
              tick={{ fill: palette.textMuted, fontSize: 11 }}
            />
            <Tooltip cursor={{ fill: palette.surfaceElevated, opacity: 0.45 }} {...tooltip} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />

            {metricGroup === 'discrimination' && (
              <>
                <Bar dataKey="rocAuc" name="ROC-AUC (%)" fill={palette.primary} radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="prAuc" name="PR-AUC (%)" fill={palette.charts[1]} radius={[4, 4, 0, 0]} maxBarSize={24} />
              </>
            )}

            {metricGroup === 'classification' && (
              <>
                <Bar dataKey="precision" name="Precision (%)" fill={palette.charts[4]} radius={[4, 4, 0, 0]} maxBarSize={16} />
                <Bar dataKey="recall" name="Recall (%)" fill={palette.primary} radius={[4, 4, 0, 0]} maxBarSize={16} />
                <Bar dataKey="specificity" name="Specificity (%)" fill={palette.charts[1]} radius={[4, 4, 0, 0]} maxBarSize={16} />
                <Bar dataKey="f1Score" name="F1-Score (%)" fill={palette.charts[2]} radius={[4, 4, 0, 0]} maxBarSize={16} />
              </>
            )}

            {metricGroup === 'calibration' && (
              <>
                <Bar dataKey="brierScore" name="Brier Score" fill={palette.risk.intermediate} radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Bar dataKey="ece" name="Calibration ECE" fill={palette.risk.low} radius={[4, 4, 0, 0]} maxBarSize={26} />
              </>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ClinicalChartCard>
  );
}

export function ModelEvaluationSuiteCharts({ model }: { model: ModelRegistryEntry }) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const tooltip = solidTooltip(palette);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ClinicalChartCard
        title="Receiver Operating Characteristic (ROC Curve)"
        description={`ROC-AUC ${model.metrics.rocAuc.toFixed(3)} • True Positive Rate vs False Positive Rate (${model.maturityStatus})`}
      >
        <div className="h-[235px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={model.rocCurve} margin={{ top: 8, right: 14, left: -10, bottom: 18 }}>
              <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
              <XAxis
                dataKey="fpr"
                tick={{ fill: palette.textMuted, fontSize: 10 }}
                label={{ value: 'False Positive Rate (1 - Specificity)', position: 'bottom', offset: 2, fill: palette.textMuted, fontSize: 10 }}
              />
              <YAxis
                tick={{ fill: palette.textMuted, fontSize: 10 }}
                label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', offset: 14, fill: palette.textMuted, fontSize: 10 }}
              />
              <Tooltip {...tooltip} />
              <Legend verticalAlign="top" wrapperStyle={{ fontSize: '10px', paddingBottom: '6px' }} />
              <Line type="monotone" dataKey="tpr" name="Model TPR" stroke={palette.primary} strokeWidth={2.3} dot={{ r: 2.5 }} />
              <Line type="linear" dataKey="chance" name="Chance (AUC=0.5)" stroke={palette.borderStrong} strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ClinicalChartCard>

      <ClinicalChartCard
        title="Precision–Recall Curve"
        description={`PR-AUC ${model.metrics.prAuc.toFixed(3)} • Class-imbalance-aware PPV vs Sensitivity`}
      >
        <div className="h-[235px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={model.prCurve} margin={{ top: 8, right: 14, left: -10, bottom: 18 }}>
              <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
              <XAxis
                dataKey="recall"
                tick={{ fill: palette.textMuted, fontSize: 10 }}
                label={{ value: 'Recall (Sensitivity)', position: 'bottom', offset: 2, fill: palette.textMuted, fontSize: 10 }}
              />
              <YAxis
                domain={[0, 1]}
                tick={{ fill: palette.textMuted, fontSize: 10 }}
                label={{ value: 'Precision (PPV)', angle: -90, position: 'insideLeft', offset: 14, fill: palette.textMuted, fontSize: 10 }}
              />
              <Tooltip {...tooltip} />
              <Legend verticalAlign="top" wrapperStyle={{ fontSize: '10px', paddingBottom: '6px' }} />
              <Line type="monotone" dataKey="precision" name="Model Precision" stroke={palette.charts[1]} strokeWidth={2.3} dot={{ r: 2.5 }} />
              <Line type="linear" dataKey="baseline" name="Positive Prevalence Baseline" stroke={palette.borderStrong} strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ClinicalChartCard>

      <ClinicalChartCard
        title="Calibration Reliability Curve"
        description={`Brier Score ${model.metrics.brierScore.toFixed(3)} • ECE ${model.metrics.ece.toFixed(3)}`}
      >
        <div className="h-[235px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={model.calibrationCurve} margin={{ top: 8, right: 14, left: -10, bottom: 18 }}>
              <CartesianGrid stroke={palette.border} strokeDasharray="3 3" />
              <XAxis
                dataKey="meanPred"
                tick={{ fill: palette.textMuted, fontSize: 10 }}
                label={{ value: 'Mean Predicted Probability', position: 'bottom', offset: 2, fill: palette.textMuted, fontSize: 10 }}
              />
              <YAxis
                tick={{ fill: palette.textMuted, fontSize: 10 }}
                label={{ value: 'Observed Positive Fraction', angle: -90, position: 'insideLeft', offset: 14, fill: palette.textMuted, fontSize: 10 }}
              />
              <Tooltip {...tooltip} />
              <Legend verticalAlign="top" wrapperStyle={{ fontSize: '10px', paddingBottom: '6px' }} />
              <Line type="monotone" dataKey="observedFrac" name="Observed Fraction" stroke={palette.charts[2]} strokeWidth={2.3} dot={{ r: 3 }} />
              <Line type="linear" dataKey="ideal" name="Ideal Diagonal" stroke={palette.borderStrong} strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ClinicalChartCard>

      <ClinicalChartCard
        title="Feature / Temporal Signal Importance (%)"
        description={`Relative attribution weights for ${model.shortName} (${model.track})`}
      >
        <div className="h-[235px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={model.featureImportance} layout="vertical" margin={{ top: 8, right: 16, left: 26, bottom: 8 }}>
              <CartesianGrid stroke={palette.border} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" unit="%" tick={{ fill: palette.textMuted, fontSize: 10 }} />
              <YAxis type="category" dataKey="feature" width={132} tick={{ fill: palette.textPrimary, fontSize: 10 }} />
              <Tooltip cursor={{ fill: palette.surfaceElevated, opacity: 0.45 }} {...tooltip} />
              <Bar dataKey="weightPct" name="Relative Importance (%)" fill={palette.primary} radius={[0, 4, 4, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ClinicalChartCard>
    </div>
  );
}
