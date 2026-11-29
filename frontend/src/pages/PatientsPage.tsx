import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  Activity,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FilePlus2,
  HeartPulse,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  X,
} from 'lucide-react';
import { Drawer } from 'vaul';
import { EmptyState, RiskTierBadge, useDataFixtureMode } from '@/components/common/ClinicalStates';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { WORST_CASE_PATIENTS } from '@/data/breakUiFixtures';
import { soundEngine } from '@/lib/soundEngine';
import { cn, formatPercent } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useClinicalCohortStore } from '@/stores/useClinicalCohortStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';
import type { BiologicalSex, PatientAssessmentStatus, PatientSummary, RiskTier } from '@/types/clinical';
import { ROLE_PERMISSION_MATRIX } from '@/types/roles';

type SortField = 'subjectCode' | 'ageYears' | 'lastAssessedAt' | 'assessmentStatus' | 'riskProbability';
type SortDir = 'asc' | 'desc';

export function PatientsPage() {
  const navigate = useNavigate();
  const [fixtureMode] = useDataFixtureMode();
  const cohortPatients = useClinicalCohortStore((s) => s.patients);
  const cohortActivity = useClinicalCohortStore((s) => s.activityRecords);
  const resetCohort = useClinicalCohortStore((s) => s.resetCohort);

  const compactTables = useAppStore((s) => s.compactTables);
  const setCompactTables = useAppStore((s) => s.setCompactTables);
  const pushToast = useAppStore((s) => s.pushToast);
  const session = useAppStore((s) => s.session);
  const canEditCohort = ROLE_PERMISSION_MATRIX[session.role].canEditPatientCohort;
  const doctorShares = usePersonalHealthStore((s) => s.doctorShares);
  const consentedShares = useMemo(
    () => doctorShares.filter((g) => g.status === 'active'),
    [doctorShares],
  );

  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | RiskTier>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PatientAssessmentStatus>('all');
  const [cohortFilter, setCohortFilter] = useState<string>('all');
  const [sexFilter, setSexFilter] = useState<'all' | BiologicalSex>('all');
  const [sortField, setSortField] = useState<SortField>('lastAssessedAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [inspectPatient, setInspectPatient] = useState<PatientSummary | null>(null);

  const activePatients = useMemo(() => {
    if (fixtureMode === 'empty') return [];
    if (fixtureMode === 'worst') return [...WORST_CASE_PATIENTS, ...cohortPatients];
    return cohortPatients;
  }, [fixtureMode, cohortPatients]);

  const recordCountsByPatient = useMemo(() => {
    const counts = new Map<string, { riskCount: number; ecgCount: number }>();
    for (const pt of activePatients) {
      const riskFromProfile = pt.assessments?.length ?? pt.riskHistory.length;
      const ecgFromActivity = cohortActivity.filter(
        (a) => a.patientId === pt.id && a.modality === 'ecg',
      ).length;
      const ecgCount = Math.max(ecgFromActivity, pt.latestEcgId ? 1 : 0);
      counts.set(pt.id, { riskCount: riskFromProfile, ecgCount });
    }
    return counts;
  }, [activePatients, cohortActivity]);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = activePatients.filter((pt) => {
      const status = pt.assessmentStatus ?? (pt.riskTier === 'high' ? 'Flagged Review' : 'Completed');
      const matchesSearch =
        !q ||
        pt.subjectCode.toLowerCase().includes(q) ||
        pt.displayLabel.toLowerCase().includes(q) ||
        pt.sourceCohort.toLowerCase().includes(q) ||
        pt.latestEcgStatus.toLowerCase().includes(q);
      const matchesTier = tierFilter === 'all' || pt.riskTier === tierFilter;
      const matchesStatus = statusFilter === 'all' || status === statusFilter;
      const matchesCohort = cohortFilter === 'all' || pt.sourceCohort === cohortFilter;
      const matchesSex = sexFilter === 'all' || pt.biologicalSex === sexFilter;
      return matchesSearch && matchesTier && matchesStatus && matchesCohort && matchesSex;
    });

    return [...filtered].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'ageYears' || sortField === 'riskProbability') {
        return (a[sortField] - b[sortField]) * mul;
      }
      if (sortField === 'assessmentStatus') {
        const sA = a.assessmentStatus ?? 'Completed';
        const sB = b.assessmentStatus ?? 'Completed';
        return sA.localeCompare(sB) * mul;
      }
      return String(a[sortField]).localeCompare(String(b[sortField])) * mul;
    });
  }, [activePatients, query, tierFilter, statusFilter, cohortFilter, sexFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedPatients = filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    soundEngine.playSelect();
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'lastAssessedAt' || field === 'riskProbability' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const exportCohortJson = () => {
    const blob = new Blob([JSON.stringify(filteredAndSorted, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cardiosentinel-cohort-export.json';
    a.click();
    URL.revokeObjectURL(url);
    soundEngine.playSuccess();
    pushToast({
      title: 'De-Identified Cohort Exported',
      description: `Downloaded ${filteredAndSorted.length} synthetic patient records as JSON.`,
      variant: 'success',
    });
  };

  const actions = useMemo(
    () => (
      <>
        <Button variant="outline" size="sm" onClick={exportCohortJson}>
          <Download className="h-3.5 w-3.5" />
          Export JSON
        </Button>
        {canEditCohort && (
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/assessments/new')}>
              <FilePlus2 className="h-3.5 w-3.5" />
              New Assessment
            </Button>
            <Button size="sm" onClick={() => navigate('/patients/new')}>
              <UserPlus className="h-3.5 w-3.5" />
              Register Patient
            </Button>
          </>
        )}
      </>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredAndSorted.length, navigate, canEditCohort],
  );
  useTopbarActions(actions);

  const resetFilters = () => {
    soundEngine.playSelect();
    setQuery('');
    setTierFilter('all');
    setStatusFilter('all');
    setCohortFilter('all');
    setSexFilter('all');
    setPage(1);
  };

  const handleResetDemoCohort = () => {
    soundEngine.playSelect();
    resetCohort();
    resetFilters();
    pushToast({
      title: 'Demo Cohort Restored',
      description: 'Restored baseline synthetic patients and initial assessment records.',
      variant: 'success',
    });
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Patient Cohort Registry
            </h1>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              SYNTHETIC DEMONSTRATION DATA
            </Badge>
            {fixtureMode !== 'demo' && (
              <Badge variant="borderline" className="font-mono-tabular text-[10px] uppercase">
                FIXTURE: {fixtureMode}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            De-identified synthetic clinical dossiers linking Track A risk profiles, biomarkers, and ECG captures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetDemoCohort}
            className="h-8 text-xs text-muted-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </Button>
          <Button size="sm" onClick={() => navigate('/patients/new')}>
            <UserPlus className="h-3.5 w-3.5" />
            Add Synthetic Patient
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, synthetic name, cohort, or ECG finding..."
                className="pl-9"
                aria-label="Filter patients"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="glass-pill flex flex-wrap items-center gap-1 rounded-lg p-0.5">
                {(['all', 'high', 'intermediate', 'borderline', 'low'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setTierFilter(tier);
                      setPage(1);
                    }}
                    className={cn(
                      'cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors',
                      tierFilter === tier
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                soundEngine.playSelect();
                setStatusFilter(v as 'all' | PatientAssessmentStatus);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-[168px] text-xs" aria-label="Filter assessment status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Flagged Review">Flagged Review</SelectItem>
                <SelectItem value="Needs Follow-Up">Needs Follow-Up</SelectItem>
                <SelectItem value="Baseline Only">Baseline Only</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={cohortFilter}
              onValueChange={(v) => {
                soundEngine.playSelect();
                setCohortFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-[170px] text-xs" aria-label="Filter cohort">
                <SelectValue placeholder="Cohort" />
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
              value={sexFilter}
              onValueChange={(v) => {
                soundEngine.playSelect();
                setSexFilter(v as 'all' | BiologicalSex);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-[124px] text-xs" aria-label="Filter sex">
                <SelectValue placeholder="Sex" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sexes</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="male">Male</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                soundEngine.playSelect();
                setCompactTables(!compactTables);
              }}
              className="h-8 text-xs"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {compactTables ? 'Standard Rows' : 'Compact Rows'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {filteredAndSorted.length === 0 ? (
        <EmptyState
          title="No Matching Subjects Found"
          description="No synthetic cohort records matched your current risk tier, status, cohort, sex, or search query."
          actionLabel="Reset All Filters"
          onAction={resetFilters}
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('subjectCode')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                    >
                      Patient ID / Synthetic Name
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('ageYears')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                    >
                      Age / Sex
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('lastAssessedAt')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                    >
                      Last Assessment
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('assessmentStatus')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">Clinical Records</th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('riskProbability')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                    >
                      Risk Stratification
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedPatients.map((pt) => {
                  const counts = recordCountsByPatient.get(pt.id) ?? { riskCount: 1, ecgCount: 0 };
                  const assessStatus: PatientAssessmentStatus =
                    pt.assessmentStatus ?? (pt.riskTier === 'high' ? 'Flagged Review' : 'Completed');
                  return (
                    <tr key={pt.id} className="transition-colors hover:bg-surface-elevated/50">
                      <td
                        className={cn(
                          'max-w-[220px] px-4 [overflow-wrap:anywhere]',
                          compactTables ? 'py-2' : 'py-3.5',
                        )}
                      >
                        <Link
                          to={`/patients/${pt.id}`}
                          className="font-mono-tabular font-semibold text-primary hover:underline"
                        >
                          {pt.subjectCode}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-foreground [overflow-wrap:anywhere]">
                          <span>{pt.displayLabel}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground">{pt.sourceCohort}</div>
                      </td>
                      <td
                        className={cn(
                          'whitespace-nowrap px-4 font-mono-tabular',
                          compactTables ? 'py-2' : 'py-3.5',
                        )}
                      >
                        <div>
                          {pt.ageYears} yrs • {pt.biologicalSex === 'male' ? 'Male' : 'Female'}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          BMI {pt.bmi} • {pt.systolicBp}/{pt.diastolicBp}
                        </div>
                      </td>
                      <td
                        className={cn(
                          'whitespace-nowrap px-4 font-mono-tabular text-muted-foreground',
                          compactTables ? 'py-2' : 'py-3.5',
                        )}
                      >
                        {new Date(pt.lastAssessedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className={cn('px-4', compactTables ? 'py-2' : 'py-3.5')}>
                        <Badge
                          className="shrink-0 whitespace-nowrap"
                          variant={
                            assessStatus === 'Flagged Review'
                              ? 'high'
                              : assessStatus === 'Needs Follow-Up'
                                ? 'borderline'
                                : assessStatus === 'Baseline Only'
                                  ? 'outline'
                                  : 'low'
                          }
                        >
                          {assessStatus}
                        </Badge>
                      </td>
                      <td className={cn('max-w-[180px] px-4', compactTables ? 'py-2' : 'py-3.5')}>
                        <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[10px]">
                          <Badge variant="outline" className="px-1.5 py-0">
                            {counts.riskCount} Risk
                          </Badge>
                          <Badge variant="outline" className="px-1.5 py-0">
                            {counts.ecgCount} ECG
                          </Badge>
                        </div>
                        <div className="mt-1 text-[10px] text-muted-foreground [overflow-wrap:anywhere]">
                          {pt.latestEcgStatus}
                        </div>
                      </td>
                      <td className={cn('px-4', compactTables ? 'py-2' : 'py-3.5')}>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular font-semibold">
                            {formatPercent(pt.riskProbability)}
                          </span>
                          <RiskTierBadge tier={pt.riskTier} />
                        </div>
                      </td>
                      <td className={cn('whitespace-nowrap px-4 text-right', compactTables ? 'py-2' : 'py-3.5')}>
                        <div className="inline-flex shrink-0 items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 shrink-0 px-2 text-xs"
                            onClick={() => {
                              soundEngine.playSelect();
                              setInspectPatient(pt);
                            }}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </Button>
                          <Button asChild variant="outline" size="sm" className="h-7 shrink-0 text-xs">
                            <Link to={`/patients/${pt.id}`}>Open Profile</Link>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>

          {/* Pagination Footer */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row">
            <span className="font-mono-tabular">
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredAndSorted.length)} of{' '}
              {filteredAndSorted.length} synthetic patients
            </span>

            <div className="flex items-center gap-2">
              <Select
                value={String(pageSize)}
                onValueChange={(v) => {
                  soundEngine.playSelect();
                  setPageSize(Number(v));
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-7 w-[92px] text-[11px]" aria-label="Rows per page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 / page</SelectItem>
                  <SelectItem value="8">8 / page</SelectItem>
                  <SelectItem value="12">12 / page</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={safePage <= 1}
                  onClick={() => {
                    soundEngine.playTap();
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  aria-label="Previous page"
                  className="h-7 w-7"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <span className="px-2 font-mono-tabular text-[11px] text-foreground">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    soundEngine.playTap();
                    setPage((p) => Math.min(totalPages, p + 1));
                  }}
                  aria-label="Next page"
                  className="h-7 w-7"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Consented Personal Shares Bridge (Zero automatic access to unshared Individual Sanctuary data) */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <div>
                <h2 className="text-xs font-semibold text-foreground">
                  Individual Health Records Shared With Explicit Consent ({consentedShares.length})
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {session.role === 'clinician'
                    ? 'Attending Clinician View: Displays only non-revoked scopes explicitly authorized by Individuals in Doctor Connect. Unshared logs remain isolated.'
                    : 'Privacy Isolation Boundary: Researcher & Administrator roles see consent counts only and cannot inspect individual member sharing contents.'}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/access')}>
              Role Permissions Hub
            </Button>
          </div>
          {session.role !== 'clinician' ? (
            <p className="mt-3 rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
              {consentedShares.length} active Doctor Connect grant(s) on file — Switch demo role to <strong>Clinician</strong> to preview authorized patient share contents.
            </p>
          ) : consentedShares.length === 0 ? (
            <p className="mt-3 rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
              0 active consented shares — private Personal Portal records remain isolated.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {consentedShares.map((grant) => (
                <div
                  key={grant.id}
                  className="rounded-xl border border-border bg-surface-elevated/55 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{grant.clinicianName}</span>
                    <Badge variant="low" className="font-mono-tabular text-[10px]">
                      {grant.accessCode}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {grant.visitPurpose} • Consented Scopes: {grant.includedScopes.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Vaul Quick Dossier Inspect Sheet */}
      <Drawer.Root
        open={inspectPatient !== null}
        onOpenChange={(o) => !o && setInspectPatient(null)}
        repositionInputs={false}
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[4px]" />
          <Drawer.Content className="glass-popover fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl border-b-0 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl outline-none">
            <Drawer.Handle className="mx-auto mb-3.5 h-1.5 w-12 shrink-0 rounded-full bg-border-strong" />
            {inspectPatient && (
              <div className="space-y-4 overflow-y-auto pr-0.5 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Drawer.Title className="break-all font-mono-tabular text-base font-semibold text-foreground">
                        {inspectPatient.subjectCode}
                      </Drawer.Title>
                      <Badge variant="telemetry" className="font-mono-tabular text-[9px]">
                        SYNTHETIC
                      </Badge>
                    </div>
                    <Drawer.Description className="mt-1 text-xs text-muted-foreground">
                      {inspectPatient.displayLabel} • {inspectPatient.sourceCohort} •{' '}
                      {inspectPatient.ageYears}y{' '}
                      {inspectPatient.biologicalSex === 'male' ? 'Male' : 'Female'} • BMI{' '}
                      {inspectPatient.bmi}
                    </Drawer.Description>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectPatient(null)}
                    aria-label="Close inspect sheet"
                    className="glass-pill cs-press inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated/55 p-3">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        10-Yr Risk
                      </span>
                      <p className="mt-0.5 font-mono-tabular text-xl font-bold text-foreground">
                        <NumberFlow
                          value={Number((inspectPatient.riskProbability * 100).toFixed(1))}
                          format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                          suffix="%"
                        />
                      </p>
                    </div>
                    <RiskTierBadge tier={inspectPatient.riskTier} />
                  </div>
                  <div className="rounded-xl border border-border bg-surface-elevated/55 p-3">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Blood Pressure
                    </span>
                    <p className="mt-1 font-mono-tabular text-sm font-semibold text-foreground">
                      {inspectPatient.systolicBp}/{inspectPatient.diastolicBp} mmHg
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-surface-elevated/55 p-3">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Total / HDL Chol
                    </span>
                    <p className="mt-1 font-mono-tabular text-sm font-semibold text-foreground">
                      {inspectPatient.totalCholMgDl} / {inspectPatient.hdlCholMgDl} mg/dL
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-surface-elevated/45 p-3.5">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Cohort Descriptor &amp; Rhythm Status (Synthetic Prototype)
                  </span>
                  <p className="mt-1 leading-relaxed text-foreground [overflow-wrap:anywhere]">
                    {inspectPatient.displayLabel} — Latest ECG:{' '}
                    <strong>{inspectPatient.latestEcgStatus}</strong> ({inspectPatient.referenceFraminghamPct}%
                    Framingham ref / {inspectPatient.referencePreventPct}% PREVENT ref).
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setInspectPatient(null);
                      navigate(`/assessments/new?patient=${inspectPatient.id}`);
                    }}
                  >
                    <FilePlus2 className="h-3.5 w-3.5" />
                    New Assessment
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setInspectPatient(null);
                      navigate(`/risk-analysis?patient=${inspectPatient.id}`);
                    }}
                  >
                    <HeartPulse className="h-3.5 w-3.5" />
                    What-If Risk
                  </Button>
                  {inspectPatient.latestEcgId && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setInspectPatient(null);
                        navigate(`/ecg-studio?preset=${inspectPatient.latestEcgId}`);
                      }}
                    >
                      <Activity className="h-3.5 w-3.5 text-telemetry-cyan" />
                      Open ECG Studio
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => {
                      setInspectPatient(null);
                      navigate(`/patients/${inspectPatient.id}`);
                    }}
                  >
                    Full Dossier
                  </Button>
                </div>
              </div>
            )}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </PageTransition>
  );
}
