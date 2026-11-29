import NumberFlow from '@number-flow/react';
import { Activity, HeartPulse, Info, ShieldAlert, Users } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { StaggerContainer, StaggerItem } from '@/components/common/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/overlays';
import { THEME_PALETTES } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

interface KpiItem {
  id: string;
  label: string;
  numericValue: number;
  delta: string;
  deltaTone: 'positive' | 'negative' | 'neutral';
  sublabel: string;
  tooltip: string;
  color: string;
  sparkline: number[];
  icon: typeof Users;
}

interface DashboardKpiGridProps {
  totalPatients: number;
  riskAssessmentCount: number;
  ecgAnalyzedCount: number;
  elevatedCount: number;
  dateRangeLabel: string;
  trendPoints: Array<{
    riskAssessments: number;
    ecgAnalyses: number;
    elevatedFlagged: number;
  }>;
}

export function DashboardKpiGrid({
  totalPatients,
  riskAssessmentCount,
  ecgAnalyzedCount,
  elevatedCount,
  dateRangeLabel,
  trendPoints,
}: DashboardKpiGridProps) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];

  const elevatedShare =
    riskAssessmentCount + ecgAnalyzedCount > 0
      ? ((elevatedCount / (riskAssessmentCount + ecgAnalyzedCount)) * 100).toFixed(1)
      : '0.0';

  const items: KpiItem[] = [
    {
      id: 'patients',
      label: 'Total Patients Assessed',
      numericValue: totalPatients,
      delta: '+14.3%',
      deltaTone: 'positive',
      sublabel: `Synthetic cohort profiles • ${dateRangeLabel}`,
      tooltip:
        'Unique de-identified synthetic demonstration subjects matching active cohort and modality filters.',
      color: palette.primary,
      sparkline:
        trendPoints.length > 0
          ? trendPoints.map((t, i) => Math.max(1, Math.round((t.riskAssessments + t.ecgAnalyses) * 0.4 + i)))
          : [4, 5, 6, 7, 8],
      icon: Users,
    },
    {
      id: 'risk',
      label: 'Cardiovascular Risk Assessments',
      numericValue: riskAssessmentCount,
      delta: '+18.4%',
      deltaTone: 'positive',
      sublabel: 'Track A Framingham / CVD / CAD runs',
      tooltip:
        'Total simulated Track A tabular clinical risk assessments logged inside the selected date window.',
      color: palette.charts[1],
      sparkline:
        trendPoints.length > 0 ? trendPoints.map((t) => t.riskAssessments) : [0, 0, 0],
      icon: HeartPulse,
    },
    {
      id: 'ecg',
      label: 'ECG Recordings Analyzed',
      numericValue: ecgAnalyzedCount,
      delta: '+11.6%',
      deltaTone: 'positive',
      sublabel: 'Track B 12-lead & Holter fixtures',
      tooltip:
        'Simulated 12-lead PTB-XL style and 2-lead MIT-BIH style waveform evaluations in the active window.',
      color: '#22d3ee',
      sparkline:
        trendPoints.length > 0 ? trendPoints.map((t) => t.ecgAnalyses) : [0, 0, 0],
      icon: Activity,
    },
    {
      id: 'elevated',
      label: 'Elevated-Risk Assessments',
      numericValue: elevatedCount,
      delta: `${elevatedShare}% share`,
      deltaTone: elevatedCount > 0 ? 'negative' : 'neutral',
      sublabel: 'High risk (≥20%) or flagged ECG finding',
      tooltip:
        'Synthetic records meeting high/intermediate-high 10-year thresholds or flagged with MI/PVC ECG findings.',
      color: palette.risk.high,
      sparkline:
        trendPoints.length > 0 ? trendPoints.map((t) => t.elevatedFlagged) : [0, 0, 0],
      icon: ShieldAlert,
    },
  ];

  return (
    <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        const chartSeries = item.sparkline.map((v, idx) => ({ idx, v }));
        return (
          <StaggerItem key={item.id}>
            <Card interactive soundOnHover>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-1.5">
                    <span className="text-[11px] font-medium uppercase leading-snug tracking-wider text-muted-foreground">
                      {item.label}
                    </span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label={`About ${item.label}`}
                          className="mt-0.5 shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
                        >
                          <Info className="h-3 w-3" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs text-[11px] leading-relaxed">
                        {item.tooltip}
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="glass-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-primary">
                    <Icon className="h-3.5 w-3.5" style={{ color: item.color }} />
                  </div>
                </div>

                <div className="mt-3 flex items-end justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-tabular text-2xl font-bold tracking-tight text-foreground">
                        <NumberFlow value={item.numericValue} />
                      </span>
                      <span
                        className={cn(
                          'font-mono-tabular text-[11px] font-semibold',
                          item.deltaTone === 'positive' && 'text-risk-low',
                          item.deltaTone === 'negative' && 'text-risk-high',
                          item.deltaTone === 'neutral' && 'text-muted-foreground',
                        )}
                      >
                        {item.delta}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{item.sublabel}</p>
                  </div>

                  {/* Mini Trend Chart */}
                  <div className="h-10 w-20 shrink-0" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartSeries} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                        <Area
                          type="monotone"
                          dataKey="v"
                          stroke={item.color}
                          strokeWidth={1.75}
                          fill={item.color}
                          fillOpacity={0.18}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
                  <span className="text-[10px] text-muted-foreground">Synthetic Metric</span>
                  <Badge variant="outline" className="px-1.5 py-0 font-mono-tabular text-[9px]">
                    DEMO DATA
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </StaggerItem>
        );
      })}
    </StaggerContainer>
  );
}
