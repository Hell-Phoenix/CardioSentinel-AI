import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  HeartPulse,
  MoreHorizontal,
  Search,
  User,
} from 'lucide-react';
import { EmptyState, RiskTierBadge } from '@/components/common/ClinicalStates';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/overlays';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatPercent } from '@/lib/utils';
import { soundEngine } from '@/lib/soundEngine';
import type { ActivityStatus, AssessmentActivityRecord, RiskTier } from '@/types/clinical';

type SortField = 'subjectCode' | 'assessmentType' | 'dateIso' | 'status';
type SortDir = 'asc' | 'desc';

interface RecentActivityTableProps {
  records: AssessmentActivityRecord[];
  selectedRiskTier: RiskTier | 'all';
  onClearRiskTier: () => void;
  onResetAllFilters: () => void;
}

export function RecentActivityTable({
  records,
  selectedRiskTier,
  onClearRiskTier,
  onResetAllFilters,
}: RecentActivityTableProps) {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ActivityStatus>('all');
  const [sortField, setSortField] = useState<SortField>('dateIso');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [inspectRecord, setInspectRecord] = useState<AssessmentActivityRecord | null>(null);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = records.filter((rec) => {
      const matchesSearch =
        !q ||
        rec.subjectCode.toLowerCase().includes(q) ||
        rec.assessmentType.toLowerCase().includes(q) ||
        rec.sourceCohort.toLowerCase().includes(q) ||
        (rec.ecgFinding?.toLowerCase().includes(q) ?? false);
      const matchesStatus = statusFilter === 'all' || rec.status === statusFilter;
      const matchesTier = selectedRiskTier === 'all' || rec.riskTier === selectedRiskTier;
      return matchesSearch && matchesStatus && matchesTier;
    });

    return [...filtered].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      const valA = a[sortField];
      const valB = b[sortField];
      return String(valA).localeCompare(String(valB)) * mul;
    });
  }, [records, searchQuery, statusFilter, selectedRiskTier, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    soundEngine.playSelect();
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'dateIso' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const resetLocal = () => {
    setSearchQuery('');
    setStatusFilter('all');
    onClearRiskTier();
    onResetAllFilters();
    setPage(1);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm">Recent Assessment Activity</CardTitle>
              <Badge variant="outline" className="font-mono-tabular text-[10px]">
                DEMONSTRATION DATA
              </Badge>
            </div>
            <CardDescription className="mt-0.5">
              Searchable, sortable clinical event stream across synthetic Track A &amp; Track B evaluations.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedRiskTier !== 'all' && (
              <Badge variant={selectedRiskTier} className="cursor-pointer" onClick={onClearRiskTier}>
                Tier: {selectedRiskTier} ×
              </Badge>
            )}
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, type, finding..."
                className="h-8 pl-8 text-xs"
                aria-label="Search recent activity"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as 'all' | ActivityStatus);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-[145px] text-xs" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Flagged Review">Flagged Review</SelectItem>
                <SelectItem value="Drift Warning">Drift Warning</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {pagedRows.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No Matching Assessment Activity"
                description="No demonstration records match the current search, status, date range, or risk tier filters."
                actionLabel="Reset Activity Filters"
                onAction={resetLocal}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] table-auto text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('subjectCode')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                      >
                        Patient ID
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('assessmentType')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                      >
                        Assessment Type
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('dateIso')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                      >
                        Date
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                      >
                        Status
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">Risk / Finding</th>
                    <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagedRows.map((rec) => (
                    <tr key={rec.id} className="transition-colors hover:bg-surface-elevated/45">
                      <td className="max-w-[165px] px-4 py-3 font-mono-tabular font-semibold [overflow-wrap:anywhere]">
                        <Link
                          to={`/patients/${rec.patientId}`}
                          className="text-primary hover:underline"
                        >
                          {rec.subjectCode}
                        </Link>
                        <div className="font-sans text-[10px] font-normal text-muted-foreground">
                          {rec.sourceCohort}
                        </div>
                      </td>
                      <td className="max-w-[180px] px-4 py-3 [overflow-wrap:anywhere]">
                        <div className="flex items-start gap-1.5 font-medium text-foreground">
                          {rec.modality === 'ecg' ? (
                            <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-telemetry-cyan" />
                          ) : (
                            <HeartPulse className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          )}
                          <span className="min-w-0 [overflow-wrap:anywhere]">{rec.assessmentType}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono-tabular text-muted-foreground">
                        {new Date(rec.dateIso).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          className="shrink-0 whitespace-nowrap"
                          variant={
                            rec.status === 'Flagged Review'
                              ? 'high'
                              : rec.status === 'Drift Warning'
                                ? 'borderline'
                                : 'low'
                          }
                        >
                          {rec.status}
                        </Badge>
                      </td>
                      <td className="max-w-[175px] px-4 py-3">
                        {rec.modality === 'ecg' && rec.ecgFinding ? (
                          <Badge
                            className="max-w-full whitespace-normal text-left [overflow-wrap:anywhere]"
                            variant={
                              rec.ecgFinding === 'MI Suspected'
                                ? 'high'
                                : rec.ecgFinding === 'Normal Sinus'
                                  ? 'low'
                                  : 'borderline'
                            }
                          >
                            {rec.ecgFinding}
                          </Badge>
                        ) : rec.riskTier ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <RiskTierBadge tier={rec.riskTier} />
                            {rec.riskProbability !== undefined && (
                              <span className="font-mono-tabular text-[11px] text-muted-foreground">
                                {formatPercent(rec.riskProbability)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Actions for ${rec.subjectCode}`}
                              className="shrink-0"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel className="truncate font-mono-tabular">
                              {rec.subjectCode}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={() => {
                                soundEngine.playSelect();
                                setInspectRecord(rec);
                              }}
                            >
                              <Eye className="h-3.5 w-3.5" /> Inspect Snapshot
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => navigate(`/patients/${rec.patientId}`)}>
                              <User className="h-3.5 w-3.5" /> Open Patient Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => navigate(`/risk-analysis?patient=${rec.patientId}`)}
                            >
                              <HeartPulse className="h-3.5 w-3.5" /> What-If Risk Analysis
                            </DropdownMenuItem>
                            {rec.ecgPresetId && (
                              <DropdownMenuItem
                                onSelect={() => navigate(`/ecg-studio?preset=${rec.ecgPresetId}`)}
                              >
                                <Activity className="h-3.5 w-3.5" /> Open in ECG Studio
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {filteredAndSorted.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row">
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular">
                  Showing {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filteredAndSorted.length)} of{' '}
                  {filteredAndSorted.length} demo records
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Select
                  value={String(pageSize)}
                  onValueChange={(v) => {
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
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                    className="h-7 w-7"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Snapshot Detail Modal */}
      <Dialog open={inspectRecord !== null} onOpenChange={(o) => !o && setInspectRecord(null)}>
        <DialogContent>
          {inspectRecord && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-mono-tabular">
                  {inspectRecord.subjectCode}
                  <Badge variant="outline" className="text-[10px]">
                    DEMO SNAPSHOT
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  {inspectRecord.assessmentType} • {inspectRecord.sourceCohort} •{' '}
                  {new Date(inspectRecord.dateIso).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Clinical Summary (Synthetic Prototype)
                  </p>
                  <p className="mt-1 leading-relaxed text-foreground">{inspectRecord.notes}</p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setInspectRecord(null);
                      navigate(`/patients/${inspectRecord.patientId}`);
                    }}
                  >
                    Open Patient Profile
                  </Button>
                  {inspectRecord.ecgPresetId && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setInspectRecord(null);
                        navigate(`/ecg-studio?preset=${inspectRecord.ecgPresetId}`);
                      }}
                    >
                      Inspect in ECG Studio
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
