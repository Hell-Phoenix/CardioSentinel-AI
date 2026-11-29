import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Calendar, FilePlus2, RotateCcw, Sparkles } from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { useDataFixtureMode } from '@/components/common/ClinicalStates';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { WORST_CASE_ACTIVITY, WORST_CASE_PATIENTS } from '@/data/breakUiFixtures';
import { DASHBOARD_TIME_SERIES, INITIAL_ACTIVITY_RECORDS } from '@/data/mockData';
import { DashboardAnalyticsGrid } from '@/features/dashboard/DashboardAnalyticsGrid';
import { DashboardKpiGrid } from '@/features/dashboard/DashboardKpiGrid';
import { DashboardSidebarPanels } from '@/features/dashboard/DashboardSidebarPanels';
import { QuickAssessmentDialog } from '@/features/dashboard/QuickAssessmentDialog';
import { RecentActivityTable } from '@/features/dashboard/RecentActivityTable';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useClinicalCohortStore } from '@/stores/useClinicalCohortStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';
import { ROLE_PERMISSION_MATRIX } from '@/types/roles';
import type {
  ActivityModality,
  DashboardDateRange,
  PatientSummary,
  RiskTier,
} from '@/types/clinical';

const DATE_RANGE_LABELS: Record<DashboardDateRange, string> = {
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  '90d': 'Last 90 Days',
  '12m': '12 Months',
};

const DATE_RANGE_DAYS: Record<DashboardDateRange, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '12m': 365,
};

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function OverviewPage() {
  const navigate = useNavigate();
  const [fixtureMode] = useDataFixtureMode();
  const session = useAppStore((s) => s.session);
  const roleSpec = ROLE_PERMISSION_MATRIX[session.role];
  const cohortPatients = useClinicalCohortStore((s) => s.patients);
  const activityRecords = useClinicalCohortStore((s) => s.activityRecords);
  const addQuickActivity = useClinicalCohortStore((s) => s.addQuickActivity);
  const doctorShares = usePersonalHealthStore((s) => s.doctorShares);
  const activeConsentedCount = useMemo(
    () => doctorShares.filter((g) => g.status === 'active').length,
    [doctorShares],
  );

  const [dateRange, setDateRange] = useState<DashboardDateRange>('30d');
  const [cohortFilter, setCohortFilter] = useState<string>('all');
  const [modalityFilter, setModalityFilter] = useState<'all' | ActivityModality>('all');
  const [selectedRiskTier, setSelectedRiskTier] = useState<RiskTier | 'all'>('all');
  const [quickOpen, setQuickOpen] = useState(false);
  const [sessionAnchorMs, setSessionAnchorMs] = useState(() =>
    Math.max(Date.now(), new Date('2026-11-26T23:59:59Z').getTime()),
  );
  const [greeting] = useState(() => getGreeting());
  const [formattedToday] = useState(() =>
    new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
  );

  const actions = useMemo(
    () => (
      <>
        <Button variant="outline" size="sm" onClick={() => navigate('/ecg-studio')}>
          <Activity className="h-3.5 w-3.5 text-telemetry-cyan" />
          ECG Studio
        </Button>
        {roleSpec.canEditPatientCohort && (
          <Button
            size="sm"
            onClick={() => {
              soundEngine.playSelect();
              setQuickOpen(true);
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Quick Assessment
          </Button>
        )}
      </>
    ),
    [navigate, roleSpec.canEditPatientCohort],
  );
  useTopbarActions(actions);

  const activePatientDataset = useMemo(() => {
    if (fixtureMode === 'empty') return [];
    if (fixtureMode === 'worst') return [...WORST_CASE_PATIENTS, ...cohortPatients];
    return cohortPatients;
  }, [fixtureMode, cohortPatients]);

  const activeActivityDataset = useMemo(() => {
    if (fixtureMode === 'empty') return [];
    if (fixtureMode === 'worst') return [...WORST_CASE_ACTIVITY, ...activityRecords];
    return activityRecords;
  }, [fixtureMode, activityRecords]);

  const filteredPatients: PatientSummary[] = useMemo(() => {
    return activePatientDataset.filter((pt) => {
      if (cohortFilter !== 'all' && pt.sourceCohort !== cohortFilter) return false;
      return true;
    });
  }, [activePatientDataset, cohortFilter]);

  const filteredActivity = useMemo(() => {
    const cutoffMs = DATE_RANGE_DAYS[dateRange] * 24 * 60 * 60 * 1000;

    return activeActivityDataset.filter((rec) => {
      const recMs = new Date(rec.dateIso).getTime();
      if (sessionAnchorMs - recMs > cutoffMs) return false;
      if (cohortFilter !== 'all' && rec.sourceCohort !== cohortFilter) return false;
      if (modalityFilter !== 'all' && rec.modality !== modalityFilter) return false;
      return true;
    });
  }, [activeActivityDataset, dateRange, cohortFilter, modalityFilter, sessionAnchorMs]);

  const filteredTimeSeries = useMemo(() => {
    if (fixtureMode === 'empty') return [];
    const base = DASHBOARD_TIME_SERIES.filter((b) => b.rangeKey === dateRange);
    if (cohortFilter === 'all') return base;
    // Scale demonstration series deterministically by cohort slice fraction
    const ratio = filteredPatients.length / Math.max(1, activePatientDataset.length);
    return base.map((b) => ({
      ...b,
      riskAssessments: Math.max(0, Math.round(b.riskAssessments * ratio)),
      ecgAnalyses: Math.max(0, Math.round(b.ecgAnalyses * ratio)),
      elevatedFlagged: Math.max(0, Math.round(b.elevatedFlagged * ratio)),
      normCount: Math.max(0, Math.round(b.normCount * ratio)),
      miCount: Math.max(0, Math.round(b.miCount * ratio)),
      sttcCount: Math.max(0, Math.round(b.sttcCount * ratio)),
      cdCount: Math.max(0, Math.round(b.cdCount * ratio)),
      hypCount: Math.max(0, Math.round(b.hypCount * ratio)),
    }));
  }, [fixtureMode, dateRange, cohortFilter, filteredPatients.length, activePatientDataset.length]);

  const kpiMetrics = useMemo(() => {
    if (fixtureMode === 'empty') {
      return {
        totalPatients: 0,
        riskAssessments: 0,
        ecgAnalyzed: 0,
        elevatedAssessments: 0,
      };
    }
    const uniquePatients = new Set(filteredActivity.map((a) => a.subjectCode)).size;
    const riskTotal = filteredTimeSeries.reduce((acc, b) => acc + b.riskAssessments, 0);
    const ecgTotal = filteredTimeSeries.reduce((acc, b) => acc + b.ecgAnalyses, 0);
    const elevatedTotal = filteredTimeSeries.reduce((acc, b) => acc + b.elevatedFlagged, 0);
    const extraQuickRisk = activityRecords.length - INITIAL_ACTIVITY_RECORDS.length;

    return {
      totalPatients: Math.max(uniquePatients, filteredPatients.length),
      riskAssessments:
        modalityFilter === 'ecg' ? 0 : riskTotal + extraQuickRisk,
      ecgAnalyzed: modalityFilter === 'risk' ? 0 : ecgTotal,
      elevatedAssessments: elevatedTotal,
    };
  }, [
    fixtureMode,
    filteredActivity,
    filteredPatients.length,
    filteredTimeSeries,
    activityRecords.length,
    modalityFilter,
  ]);

  const hasActiveFilters =
    dateRange !== '30d' ||
    cohortFilter !== 'all' ||
    modalityFilter !== 'all' ||
    selectedRiskTier !== 'all';

  const resetAllFilters = () => {
    soundEngine.playSelect();
    setDateRange('30d');
    setCohortFilter('all');
    setModalityFilter('all');
    setSelectedRiskTier('all');
  };

  return (
    <PageTransition className="space-y-5">
      {/* Executive Welcome Header + Filter Controls */}
      <div className="glass-surface flex flex-col gap-3 rounded-2xl p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight sm:text-2xl">
              {greeting}, {session.displayName}
            </h1>
            <Badge variant="outline" className="font-mono-tabular text-[10px]">
              {roleSpec.label}
            </Badge>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              SYNTHETIC DATA
            </Badge>
            {fixtureMode !== 'demo' && (
              <Badge variant="borderline" className="font-mono-tabular text-[10px] uppercase">
                FIXTURE: {fixtureMode}
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono-tabular text-foreground">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              {formattedToday}
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              {session.role === 'clinician'
                ? `Care Review Mode (${activeConsentedCount} active patient-shared summaries)`
                : session.role === 'administrator'
                  ? 'Governance & Compliance Oversight (Read-Only Cohort Telemetry)'
                  : 'Principal Investigator Workspace • Full Track A & Track B Research Analytics'}
            </span>
          </div>
        </div>

        {/* Interactive Dashboard Filter Toolbar + Quick Assessment */}
        <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap xl:shrink-0">
          <div
            role="group"
            aria-label="Date range selector"
            className="glass-pill flex shrink-0 items-center rounded-lg p-0.5"
          >
            {(['7d', '30d', '90d', '12m'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setDateRange(r);
                }}
                className={cn(
                  'cursor-pointer rounded-md px-2.5 py-1 font-mono-tabular text-[11px] font-medium uppercase transition-colors',
                  dateRange === r
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {r}
              </button>
            ))}
          </div>

          <Select
            value={cohortFilter}
            onValueChange={(v) => {
              soundEngine.playSelect();
              setCohortFilter(v);
            }}
          >
            <SelectTrigger className="h-8 w-[134px] text-xs" aria-label="Filter demo cohort">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cohorts</SelectItem>
              <SelectItem value="Local-Demo-Intake">Local Demo Intake</SelectItem>
              <SelectItem value="Framingham-Sim">Framingham-Sim</SelectItem>
              <SelectItem value="PTBXL-Sim">PTBXL-Sim</SelectItem>
              <SelectItem value="CVD70k-Sim">CVD70k-Sim</SelectItem>
              <SelectItem value="UCI-Sim">UCI-Sim</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={modalityFilter}
            onValueChange={(v) => {
              soundEngine.playSelect();
              setModalityFilter(v as 'all' | ActivityModality);
            }}
          >
            <SelectTrigger className="h-8 w-[134px] text-xs" aria-label="Filter modality">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modalities</SelectItem>
              <SelectItem value="risk">Track A: Risk</SelectItem>
              <SelectItem value="ecg">Track B: ECG</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetAllFilters}
              className="h-8 shrink-0 px-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => {
              soundEngine.playSelect();
              setQuickOpen(true);
            }}
            className="h-8 shrink-0"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Quick Assessment
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards with Trends & Tooltips */}
      <DashboardKpiGrid
        totalPatients={kpiMetrics.totalPatients}
        riskAssessmentCount={kpiMetrics.riskAssessments}
        ecgAnalyzedCount={kpiMetrics.ecgAnalyzed}
        elevatedCount={kpiMetrics.elevatedAssessments}
        dateRangeLabel={DATE_RANGE_LABELS[dateRange]}
        trendPoints={filteredTimeSeries}
      />

      {/* 5 Interactive Analytics Visualizations */}
      <DashboardAnalyticsGrid
        patients={filteredPatients}
        timeSeries={filteredTimeSeries}
        selectedRiskTier={selectedRiskTier}
        onSelectRiskTier={setSelectedRiskTier}
        onResetFilters={resetAllFilters}
      />

      {/* Recent Activity Table (8 Cols) + Consolidated Additional Panels (4 Cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <RecentActivityTable
            records={filteredActivity}
            selectedRiskTier={selectedRiskTier}
            onClearRiskTier={() => setSelectedRiskTier('all')}
            onResetAllFilters={resetAllFilters}
          />
        </div>
        <div className="xl:col-span-4">
          <DashboardSidebarPanels recentRecords={filteredActivity} />
        </div>
      </div>

      {/* Interactive Quick Assessment Modal */}
      <QuickAssessmentDialog
        open={quickOpen}
        onOpenChange={setQuickOpen}
        onRecordCreated={(rec) => {
          setSessionAnchorMs(Math.max(Date.now(), new Date('2026-11-26T23:59:59Z').getTime()));
          addQuickActivity(rec);
        }}
      />
    </PageTransition>
  );
}
