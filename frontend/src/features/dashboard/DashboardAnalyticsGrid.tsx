import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClinicalChartCard } from '@/components/charts/ClinicalCharts';
import { EmptyState } from '@/components/common/ClinicalStates';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { THEME_PALETTES } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import type { ActivityTimeBucket, PatientSummary, RiskTier } from '@/types/clinical';

interface DashboardAnalyticsGridProps {
  patients: PatientSummary[];
  timeSeries: ActivityTimeBucket[];
  selectedRiskTier: RiskTier | 'all';
  onSelectRiskTier: (tier: RiskTier | 'all') => void;
  onResetFilters: () => void;
}

export function DashboardAnalyticsGrid({
  patients,
  timeSeries,
  selectedRiskTier,
  onSelectRiskTier,
  onResetFilters,
}: DashboardAnalyticsGridProps) {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];

  const [showRiskSeries, setShowRiskSeries] = useState(true);
  const [showEcgSeries, setShowEcgSeries] = useState(true);

  const tooltipStyle = {
    backgroundColor: palette.cardSolid,
    borderColor: palette.borderStrong,
    borderRadius: '10px',
    fontSize: '12px',
    color: palette.textPrimary,
    boxShadow: '0 14px 32px -6px rgba(2, 6, 23, 0.38)',
  };
  const tooltipItemStyle = { color: palette.textPrimary, fontSize: '12px' };
  const tooltipLabelStyle = { color: palette.textMuted, fontWeight: 600, marginBottom: '2px' };

  // 1. Risk distribution data
  const riskDistData: Array<{ tierKey: RiskTier; tier: string; count: number; color: string }> = [
    { tierKey: 'low', tier: 'Low (<5%)', count: patients.filter((p) => p.riskTier === 'low').length, color: palette.risk.low },
    { tierKey: 'borderline', tier: 'Borderline', count: patients.filter((p) => p.riskTier === 'borderline').length, color: palette.risk.borderline },
    { tierKey: 'intermediate', tier: 'Intermediate', count: patients.filter((p) => p.riskTier === 'intermediate').length, color: palette.risk.intermediate },
    { tierKey: 'high', tier: 'High (≥20%)', count: patients.filter((p) => p.riskTier === 'high').length, color: palette.risk.high },
  ];

  // 4. Risk factor prevalence
  const totalP = Math.max(1, patients.length);
  const riskFactorData = [
    {
      factor: 'Hypertension (≥140)',
      count: patients.filter((p) => p.systolicBp >= 140 || p.onBpMeds).length,
      pct: Math.round((patients.filter((p) => p.systolicBp >= 140 || p.onBpMeds).length / totalP) * 100),
    },
    {
      factor: 'Dyslipidemia (TC≥220)',
      count: patients.filter((p) => p.totalCholMgDl >= 220 || p.hdlCholMgDl < 40).length,
      pct: Math.round((patients.filter((p) => p.totalCholMgDl >= 220 || p.hdlCholMgDl < 40).length / totalP) * 100),
    },
    {
      factor: 'Elevated BMI (≥27)',
      count: patients.filter((p) => p.bmi >= 27).length,
      pct: Math.round((patients.filter((p) => p.bmi >= 27).length / totalP) * 100),
    },
    {
      factor: 'Active Smoking',
      count: patients.filter((p) => p.isSmoker).length,
      pct: Math.round((patients.filter((p) => p.isSmoker).length / totalP) * 100),
    },
    {
      factor: 'Diabetes Mellitus',
      count: patients.filter((p) => p.hasDiabetes).length,
      pct: Math.round((patients.filter((p) => p.hasDiabetes).length / totalP) * 100),
    },
  ];

  // 5. Demographic age & sex distribution
  const ageBrackets = [
    { label: '<45 yrs', min: 0, max: 44 },
    { label: '45–59 yrs', min: 45, max: 59 },
    { label: '60–69 yrs', min: 60, max: 69 },
    { label: '70+ yrs', min: 70, max: 120 },
  ];
  const demographicData = ageBrackets.map((b) => ({
    bracket: b.label,
    male: patients.filter((p) => p.biologicalSex === 'male' && p.ageYears >= b.min && p.ageYears <= b.max).length,
    female: patients.filter((p) => p.biologicalSex === 'female' && p.ageYears >= b.min && p.ageYears <= b.max).length,
  }));

  const hasPatients = patients.length > 0;
  const hasTimeBuckets = timeSeries.length > 0;

  return (
    <div className="space-y-4">
      {/* Row 1: Assessment Activity Over Time + Cardiovascular Risk Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ClinicalChartCard
            title="Assessment Activity Over Time"
            description="Synthetic Track A risk evaluations vs. Track B ECG recordings across selected interval"
            headerAction={
              <div className="flex items-center gap-1.5">
                <Button
                  variant={showRiskSeries ? 'default' : 'outline'}
                  size="sm"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => setShowRiskSeries((v) => !v)}
                >
                  Risk
                </Button>
                <Button
                  variant={showEcgSeries ? 'secondary' : 'outline'}
                  size="sm"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => setShowEcgSeries((v) => !v)}
                >
                  ECG
                </Button>
              </div>
            }
          >
            {!hasTimeBuckets || (!showRiskSeries && !showEcgSeries) ? (
              <EmptyState
                title="No Activity Series Selected"
                description="Enable at least one modality series or reset dashboard date filters."
                actionLabel="Show Both Series"
                onAction={() => {
                  setShowRiskSeries(true);
                  setShowEcgSeries(true);
                }}
              />
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeSeries} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                    <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="label"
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
                      contentStyle={tooltipStyle}
                      itemStyle={tooltipItemStyle}
                      labelStyle={tooltipLabelStyle}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    {showRiskSeries && (
                      <Area
                        type="monotone"
                        dataKey="riskAssessments"
                        name="Risk Assessments (Demo)"
                        stroke={palette.primary}
                        strokeWidth={2}
                        fill={palette.primary}
                        fillOpacity={0.16}
                      />
                    )}
                    {showEcgSeries && (
                      <Area
                        type="monotone"
                        dataKey="ecgAnalyses"
                        name="ECG Analyses (Demo)"
                        stroke={palette.charts[1]}
                        strokeWidth={2}
                        fill={palette.charts[1]}
                        fillOpacity={0.14}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </ClinicalChartCard>
        </div>

        <div className="lg:col-span-5">
          <ClinicalChartCard
            title="Cardiovascular Risk Distribution"
            description="Click any bar to cross-filter the Recent Activity table below"
            headerAction={
              selectedRiskTier !== 'all' ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => onSelectRiskTier('all')}
                >
                  Clear: {selectedRiskTier}
                </Button>
              ) : (
                <Badge variant="outline" className="font-mono-tabular text-[10px]">
                  n={patients.length} Demo
                </Badge>
              )
            }
          >
            {!hasPatients ? (
              <EmptyState
                title="No Cohort Subjects Match Filter"
                description="No synthetic patient profiles remain under the current cohort selection."
                actionLabel="Reset Filters"
                onAction={onResetFilters}
              />
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riskDistData} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                    <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="tier"
                      tick={{ fill: palette.textMuted, fontSize: 10 }}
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
                      cursor={{ fill: palette.surfaceElevated, opacity: 0.45 }}
                      contentStyle={tooltipStyle}
                      itemStyle={tooltipItemStyle}
                      labelStyle={tooltipLabelStyle}
                    />
                    <Bar
                      dataKey="count"
                      name="Demo Subjects"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                      className="cursor-pointer"
                      onClick={(barData) => {
                        const key = (barData as unknown as { tierKey?: RiskTier })?.tierKey;
                        if (!key) return;
                        onSelectRiskTier(selectedRiskTier === key ? 'all' : key);
                      }}
                    >
                      {riskDistData.map((entry) => (
                        <Cell
                          key={entry.tierKey}
                          fill={entry.color}
                          fillOpacity={
                            selectedRiskTier === 'all' || selectedRiskTier === entry.tierKey ? 1 : 0.3
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ClinicalChartCard>
        </div>
      </div>

      {/* Row 2: ECG Analysis Activity + Risk Factor Distribution + Patient Demographics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ClinicalChartCard
          title="ECG Analysis Activity"
          description="PTB-XL superclass flags across synthetic captures"
        >
          {!hasTimeBuckets ? (
            <EmptyState
              title="No ECG Activity"
              description="Adjust filters to view ECG superclass activity."
              actionLabel="Reset"
              onAction={onResetFilters}
            />
          ) : (
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeSeries} margin={{ top: 8, right: 8, left: -20, bottom: 4 }}>
                  <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: palette.textMuted, fontSize: 10 }} tickLine={false} />
                  <YAxis tick={{ fill: palette.textMuted, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                    labelStyle={tooltipLabelStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="normCount" stackId="a" name="NORM" fill={palette.risk.low} />
                  <Bar dataKey="miCount" stackId="a" name="MI" fill={palette.risk.high} />
                  <Bar dataKey="sttcCount" stackId="a" name="STTC" fill={palette.risk.borderline} />
                  <Bar dataKey="cdCount" stackId="a" name="CD" fill={palette.charts[1]} />
                  <Bar dataKey="hypCount" stackId="a" name="HYP" fill={palette.charts[4]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ClinicalChartCard>

        <ClinicalChartCard
          title="Risk Factor Distribution"
          description="Modifiable & clinical driver prevalence in demo cohort"
        >
          {!hasPatients ? (
            <EmptyState
              title="No Cohort Drivers"
              description="Reset filters to inspect cohort risk factors."
              actionLabel="Reset"
              onAction={onResetFilters}
            />
          ) : (
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={riskFactorData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                >
                  <CartesianGrid stroke={palette.border} strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    unit="%"
                    domain={[0, 100]}
                    tick={{ fill: palette.textMuted, fontSize: 10 }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="factor"
                    width={126}
                    tick={{ fill: palette.textPrimary, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                    labelStyle={tooltipLabelStyle}
                    formatter={(val) => [`${val ?? 0}%`, 'Prevalence']}
                  />
                  <Bar dataKey="pct" name="Cohort %" fill={palette.primary} radius={[0, 4, 4, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ClinicalChartCard>

        <ClinicalChartCard
          title="Patient Demographic Distribution"
          description="Age brackets stratified by biological sex (demo data)"
        >
          {!hasPatients ? (
            <EmptyState
              title="No Demographic Data"
              description="Reset filters to inspect demographic distribution."
              actionLabel="Reset"
              onAction={onResetFilters}
            />
          ) : (
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={demographicData} margin={{ top: 8, right: 8, left: -20, bottom: 4 }}>
                  <CartesianGrid stroke={palette.border} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="bracket" tick={{ fill: palette.textMuted, fontSize: 10 }} tickLine={false} />
                  <YAxis
                    tick={{ fill: palette.textMuted, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                    labelStyle={tooltipLabelStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="male" name="Male" fill={palette.charts[1]} radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="female" name="Female" fill={palette.primary} radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ClinicalChartCard>
      </div>
    </div>
  );
}
