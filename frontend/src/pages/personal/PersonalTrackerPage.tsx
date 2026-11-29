import { useMemo, useState } from 'react';
import {
  Activity,
  Droplet,
  Footprints,
  Heart,
  Info,
  Moon,
  Pencil,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageTransition } from '@/components/common/MotionPrimitives';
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
import { Input, Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { THEME_PALETTES } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import {
  extractZodFieldErrors,
  parseNumericFieldInput,
  personalTrackerEntrySchema,
} from '@/lib/clinicalValidation';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';
import type { HealthTrackerEntry, TrackerMetricType } from '@/types/personal';

const METRIC_META: Record<
  TrackerMetricType,
  { label: string; unit: string; icon: typeof Heart }
> = {
  blood_pressure: { label: 'Blood Pressure', unit: 'mmHg', icon: Heart },
  heart_rate: { label: 'Heart Rate', unit: 'bpm', icon: Activity },
  weight: { label: 'Weight', unit: 'kg', icon: Scale },
  blood_glucose: { label: 'Blood Glucose', unit: 'mg/dL', icon: Droplet },
  sleep: { label: 'Sleep Duration', unit: 'hrs', icon: Moon },
  activity: { label: 'Physical Activity', unit: 'min', icon: Footprints },
};

function toLocalInputDateTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatEntryValue(entry: HealthTrackerEntry): string {
  switch (entry.metric) {
    case 'blood_pressure':
      return `${entry.systolicBp ?? '—'}/${entry.diastolicBp ?? '—'} mmHg`;
    case 'heart_rate':
      return `${entry.heartRateBpm ?? '—'} bpm`;
    case 'weight':
      return `${entry.weightKg?.toFixed(1) ?? '—'} kg`;
    case 'blood_glucose':
      return `${entry.bloodGlucoseMgDl ?? '—'} mg/dL (${entry.glucoseContext ?? 'check'})`;
    case 'sleep':
      return `${entry.sleepHours?.toFixed(1) ?? '—'} hrs`;
    case 'activity':
      return `${entry.activityMinutes ?? '—'} min • ${entry.activityLabel ?? 'Movement'}`;
  }
}

export function PersonalTrackerPage() {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];
  const pushToast = useAppStore((s) => s.pushToast);

  const trackerEntries = usePersonalHealthStore((s) => s.trackerEntries);
  const addTrackerEntry = usePersonalHealthStore((s) => s.addTrackerEntry);
  const updateTrackerEntry = usePersonalHealthStore((s) => s.updateTrackerEntry);
  const deleteTrackerEntry = usePersonalHealthStore((s) => s.deleteTrackerEntry);

  const [selectedMetric, setSelectedMetric] = useState<'all' | TrackerMetricType>('all');
  const [chartMetric, setChartMetric] = useState<TrackerMetricType>('blood_pressure');
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<HealthTrackerEntry | null>(null);
  const [formMetric, setFormMetric] = useState<TrackerMetricType>('blood_pressure');
  const [recordedLocal, setRecordedLocal] = useState(() =>
    toLocalInputDateTime(new Date().toISOString()),
  );
  const [sbp, setSbp] = useState('120');
  const [dbp, setDbp] = useState('78');
  const [hr, setHr] = useState('65');
  const [wt, setWt] = useState('65.4');
  const [glu, setGlu] = useState('92');
  const [gluCtx, setGluCtx] = useState<'fasting' | 'post_meal' | 'random'>('fasting');
  const [slp, setSlp] = useState('7.5');
  const [actMins, setActMins] = useState('35');
  const [actLabel, setActLabel] = useState('Brisk Walk');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const openAddModal = (metricDefault: TrackerMetricType = 'blood_pressure') => {
    setEditingEntry(null);
    setFormMetric(metricDefault);
    setRecordedLocal(toLocalInputDateTime(new Date().toISOString()));
    setSbp('120');
    setDbp('78');
    setHr('65');
    setWt('65.4');
    setGlu('92');
    setSlp('7.5');
    setActMins('35');
    setActLabel('Brisk Walk');
    setNotes('');
    setFormErrors({});
    soundEngine.playSelect();
    setModalOpen(true);
  };

  const openEditModal = (entry: HealthTrackerEntry) => {
    setEditingEntry(entry);
    setFormMetric(entry.metric);
    setRecordedLocal(toLocalInputDateTime(entry.recordedAtIso));
    setSbp(String(entry.systolicBp ?? 120));
    setDbp(String(entry.diastolicBp ?? 78));
    setHr(String(entry.heartRateBpm ?? 65));
    setWt(String(entry.weightKg ?? 65.4));
    setGlu(String(entry.bloodGlucoseMgDl ?? 92));
    setGluCtx(entry.glucoseContext ?? 'fasting');
    setSlp(String(entry.sleepHours ?? 7.5));
    setActMins(String(entry.activityMinutes ?? 30));
    setActLabel(entry.activityLabel ?? 'Walk');
    setNotes(entry.notes ?? '');
    setFormErrors({});
    soundEngine.playSelect();
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDate = new Date(recordedLocal);
    const recordedAtIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();
    const trimmedNotes = notes.trim() || undefined;

    const candidate = (() => {
      switch (formMetric) {
        case 'blood_pressure':
          return {
            metric: 'blood_pressure' as const,
            recordedAtIso,
            notes: trimmedNotes,
            systolicBp: parseNumericFieldInput(sbp),
            diastolicBp: parseNumericFieldInput(dbp),
          };
        case 'heart_rate':
          return {
            metric: 'heart_rate' as const,
            recordedAtIso,
            notes: trimmedNotes,
            heartRateBpm: parseNumericFieldInput(hr),
          };
        case 'weight':
          return {
            metric: 'weight' as const,
            recordedAtIso,
            notes: trimmedNotes,
            weightKg: parseNumericFieldInput(wt),
          };
        case 'blood_glucose':
          return {
            metric: 'blood_glucose' as const,
            recordedAtIso,
            notes: trimmedNotes,
            bloodGlucoseMgDl: parseNumericFieldInput(glu),
            glucoseContext: gluCtx,
          };
        case 'sleep':
          return {
            metric: 'sleep' as const,
            recordedAtIso,
            notes: trimmedNotes,
            sleepHours: parseNumericFieldInput(slp),
          };
        case 'activity':
          return {
            metric: 'activity' as const,
            recordedAtIso,
            notes: trimmedNotes,
            activityMinutes: parseNumericFieldInput(actMins),
            activityLabel: actLabel,
          };
      }
    })();

    const parsed = personalTrackerEntrySchema.safeParse(candidate);
    if (!parsed.success) {
      const errorMap = extractZodFieldErrors(parsed.error);
      setFormErrors(errorMap);
      soundEngine.playAlert();
      pushToast({
        title: `Invalid ${METRIC_META[formMetric].label} Entry`,
        description: parsed.error.issues[0]?.message ?? 'Please check highlighted physiological bounds.',
        variant: 'destructive',
      });
      return;
    }

    setFormErrors({});
    const valid = parsed.data;
    const basePayload: Omit<HealthTrackerEntry, 'id' | 'isSynthetic'> = {
      metric: valid.metric,
      recordedAtIso: valid.recordedAtIso,
      notes: valid.notes,
    };

    switch (valid.metric) {
      case 'blood_pressure':
        basePayload.systolicBp = valid.systolicBp;
        basePayload.diastolicBp = valid.diastolicBp;
        break;
      case 'heart_rate':
        basePayload.heartRateBpm = valid.heartRateBpm;
        break;
      case 'weight':
        basePayload.weightKg = valid.weightKg;
        break;
      case 'blood_glucose':
        basePayload.bloodGlucoseMgDl = valid.bloodGlucoseMgDl;
        basePayload.glucoseContext = valid.glucoseContext;
        break;
      case 'sleep':
        basePayload.sleepHours = valid.sleepHours;
        basePayload.sleepRestfulness = valid.sleepHours >= 7 ? 'rested' : 'fair';
        break;
      case 'activity':
        basePayload.activityMinutes = valid.activityMinutes;
        basePayload.activityLabel = valid.activityLabel;
        break;
    }

    if (editingEntry) {
      updateTrackerEntry(editingEntry.id, basePayload);
      pushToast({ title: 'Measurement Updated', description: 'Logbook entry edited locally.', variant: 'success' });
    } else {
      addTrackerEntry(basePayload);
      pushToast({ title: 'Measurement Recorded', description: 'Added entry to your tracker logbook.', variant: 'success' });
    }
    soundEngine.playSuccess();
    setModalOpen(false);
  };

  const filteredEntries = useMemo(
    () =>
      selectedMetric === 'all'
        ? trackerEntries
        : trackerEntries.filter((e) => e.metric === selectedMetric),
    [trackerEntries, selectedMetric],
  );

  // Build Daily / Weekly / Monthly chart series for selected chartMetric
  const chartSeries = useMemo(() => {
    const items = trackerEntries
      .filter((e) => e.metric === chartMetric)
      .slice()
      .sort((a, b) => new Date(a.recordedAtIso).getTime() - new Date(b.recordedAtIso).getTime());

    const getVal = (e: HealthTrackerEntry): { primary: number; secondary?: number } => {
      switch (e.metric) {
        case 'blood_pressure':
          return { primary: e.systolicBp ?? 0, secondary: e.diastolicBp ?? 0 };
        case 'heart_rate':
          return { primary: e.heartRateBpm ?? 0 };
        case 'weight':
          return { primary: e.weightKg ?? 0 };
        case 'blood_glucose':
          return { primary: e.bloodGlucoseMgDl ?? 0 };
        case 'sleep':
          return { primary: e.sleepHours ?? 0 };
        case 'activity':
          return { primary: e.activityMinutes ?? 0 };
      }
    };

    if (viewMode === 'daily') {
      return items.map((e) => {
        const vals = getVal(e);
        return {
          label: new Date(e.recordedAtIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          primary: vals.primary,
          secondary: vals.secondary,
        };
      });
    }

    // Group into Weekly or Monthly buckets
    const buckets = new Map<string, { sum1: number; sum2: number; count: number }>();
    for (const e of items) {
      const d = new Date(e.recordedAtIso);
      const key =
        viewMode === 'monthly'
          ? d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
          : `Wk of ${new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      const vals = getVal(e);
      const cur = buckets.get(key) ?? { sum1: 0, sum2: 0, count: 0 };
      cur.sum1 += vals.primary;
      cur.sum2 += vals.secondary ?? 0;
      cur.count += 1;
      buckets.set(key, cur);
    }

    return Array.from(buckets.entries()).map(([label, agg]) => ({
      label,
      primary:
        chartMetric === 'activity'
          ? Number(agg.sum1.toFixed(0))
          : Number((agg.sum1 / agg.count).toFixed(1)),
      secondary:
        chartMetric === 'blood_pressure' ? Number((agg.sum2 / agg.count).toFixed(1)) : undefined,
    }));
  }, [trackerEntries, chartMetric, viewMode]);

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Personal Health Tracker
            </h1>
            <Badge className="personal-heart-pill text-[10px]">
              6 WELLNESS METRICS • LOCAL LOGBOOK
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Record, edit, or remove blood pressure, pulse, weight, glucose, sleep, and activity logs with timestamps and multi-horizon trend charts.
          </p>
        </div>

        <Button
          onClick={() =>
            openAddModal(selectedMetric === 'all' ? 'blood_pressure' : selectedMetric)
          }
        >
          <Plus className="h-4 w-4" />
          Log Entry
        </Button>
      </div>

      {/* Explicit non-inference guardrail notice */}
      <div className="glass-surface flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs text-muted-foreground">
        <Info className="h-4 w-4 shrink-0 text-primary" />
        <span>
          Entries display factual recorded measurements over time without automated clinical labeling or abnormal diagnosis inference.
        </span>
      </div>

      {/* Metric Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant={selectedMetric === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => {
            soundEngine.playSelect();
            setSelectedMetric('all');
          }}
        >
          All Metrics ({trackerEntries.length})
        </Button>
        {(Object.keys(METRIC_META) as TrackerMetricType[]).map((key) => {
          const meta = METRIC_META[key];
          const Icon = meta.icon;
          const active = selectedMetric === key;
          return (
            <Button
              key={key}
              variant={active ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                soundEngine.playSelect();
                setSelectedMetric(key);
                setChartMetric(key);
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {meta.label}
            </Button>
          );
        })}
      </div>

      {/* Historical Chart Card with Daily / Weekly / Monthly Switcher */}
      <Card className="personal-sanctuary-card">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm">
              {METRIC_META[chartMetric].label} History ({METRIC_META[chartMetric].unit})
            </CardTitle>
            <CardDescription>
              Switch between individual logged entries, weekly averages/totals, or monthly overview.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={chartMetric}
              onValueChange={(v) => {
                soundEngine.playSelect();
                setChartMetric(v as TrackerMetricType);
              }}
            >
              <SelectTrigger className="h-8 w-[165px] text-xs" aria-label="Chart metric selector">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(METRIC_META) as TrackerMetricType[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {METRIC_META[k].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="glass-pill inline-flex rounded-xl border border-border p-0.5 text-[11px]">
              {(['daily', 'weekly', 'monthly'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setViewMode(m);
                  }}
                  className={cn(
                    'cursor-pointer rounded-lg px-2.5 py-1 capitalize font-medium transition-colors',
                    viewMode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartMetric === 'activity' ? (
                <BarChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                  <XAxis dataKey="label" tick={{ fill: palette.textMuted, fontSize: 11 }} />
                  <YAxis tick={{ fill: palette.textMuted, fontSize: 11 }} />
                  <RechartsTooltip
                    contentStyle={{
                      background: palette.cardSolid,
                      color: palette.textPrimary,
                      border: `1px solid ${palette.borderStrong}`,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="primary" name="Minutes" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                  <XAxis dataKey="label" tick={{ fill: palette.textMuted, fontSize: 11 }} />
                  <YAxis tick={{ fill: palette.textMuted, fontSize: 11 }} />
                  <RechartsTooltip
                    contentStyle={{
                      background: palette.cardSolid,
                      color: palette.textPrimary,
                      border: `1px solid ${palette.borderStrong}`,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="primary"
                    name={chartMetric === 'blood_pressure' ? 'Systolic' : METRIC_META[chartMetric].label}
                    stroke="#fb7185"
                    strokeWidth={2.2}
                    dot={{ r: 3.5 }}
                  />
                  {chartMetric === 'blood_pressure' && (
                    <Line
                      type="monotone"
                      dataKey="secondary"
                      name="Diastolic"
                      stroke="#14b8a6"
                      strokeWidth={2.2}
                      dot={{ r: 3.5 }}
                    />
                  )}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Recorded Entries Table / Cards with Edit & Delete */}
      <Card className="personal-sanctuary-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Timestamped Measurement Log</CardTitle>
          <CardDescription>
            Full edit and removal control over your personal log entries.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {filteredEntries.map((entry) => {
            const meta = METRIC_META[entry.metric];
            const Icon = meta.icon;
            return (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/45 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <div className="glass-pill mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-foreground">{meta.label}</span>
                      <span className="font-mono-tabular text-sm font-semibold text-primary">
                        {formatEntryValue(entry)}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        Logged Entry
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {new Date(entry.recordedAtIso).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                      {entry.notes ? ` • ${entry.notes}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditModal(entry)}
                    aria-label={`Edit ${meta.label} entry`}
                    className="h-8 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      soundEngine.playSelect();
                      deleteTrackerEntry(entry.id);
                      pushToast({
                        title: 'Entry Removed',
                        description: `${meta.label} record deleted locally.`,
                        variant: 'default',
                      });
                    }}
                    aria-label={`Delete ${meta.label} entry`}
                    className="h-8 text-xs text-risk-high hover:text-risk-high"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingEntry ? 'Edit Measurement Entry' : 'Log New Measurement'}</DialogTitle>
            <DialogDescription>
              All timestamps and measurements are stored locally inside this browser.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            {!editingEntry && (
              <div className="space-y-1">
                <Label>Measurement Type</Label>
                <Select
                  value={formMetric}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setFormMetric(v as TrackerMetricType);
                    setFormErrors({});
                  }}
                >
                  <SelectTrigger aria-label="Entry metric type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(METRIC_META) as TrackerMetricType[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        {METRIC_META[k].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="trk-time">Date &amp; Time</Label>
              <Input
                id="trk-time"
                type="datetime-local"
                value={recordedLocal}
                onChange={(e) => setRecordedLocal(e.target.value)}
                className="font-mono-tabular text-xs"
              />
            </div>

            {formMetric === 'blood_pressure' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="trk-sbp">Systolic (mmHg)</Label>
                  <Input
                    id="trk-sbp"
                    type="number"
                    aria-invalid={Boolean(formErrors.systolicBp)}
                    value={sbp}
                    onChange={(e) => {
                      setSbp(e.target.value);
                      clearFieldError('systolicBp');
                    }}
                  />
                  {formErrors.systolicBp && (
                    <p role="alert" className="text-[11px] font-medium text-risk-high">
                      {formErrors.systolicBp}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="trk-dbp">Diastolic (mmHg)</Label>
                  <Input
                    id="trk-dbp"
                    type="number"
                    aria-invalid={Boolean(formErrors.diastolicBp)}
                    value={dbp}
                    onChange={(e) => {
                      setDbp(e.target.value);
                      clearFieldError('diastolicBp');
                      clearFieldError('systolicBp');
                    }}
                  />
                  {formErrors.diastolicBp && (
                    <p role="alert" className="text-[11px] font-medium text-risk-high">
                      {formErrors.diastolicBp}
                    </p>
                  )}
                </div>
              </div>
            )}

            {formMetric === 'heart_rate' && (
              <div className="space-y-1">
                <Label htmlFor="trk-hr">Heart Rate (bpm)</Label>
                <Input
                  id="trk-hr"
                  type="number"
                  aria-invalid={Boolean(formErrors.heartRateBpm)}
                  value={hr}
                  onChange={(e) => {
                    setHr(e.target.value);
                    clearFieldError('heartRateBpm');
                  }}
                />
                {formErrors.heartRateBpm && (
                  <p role="alert" className="text-[11px] font-medium text-risk-high">
                    {formErrors.heartRateBpm}
                  </p>
                )}
              </div>
            )}

            {formMetric === 'weight' && (
              <div className="space-y-1">
                <Label htmlFor="trk-wt">Weight (kg)</Label>
                <Input
                  id="trk-wt"
                  type="number"
                  step="0.1"
                  aria-invalid={Boolean(formErrors.weightKg)}
                  value={wt}
                  onChange={(e) => {
                    setWt(e.target.value);
                    clearFieldError('weightKg');
                  }}
                />
                {formErrors.weightKg && (
                  <p role="alert" className="text-[11px] font-medium text-risk-high">
                    {formErrors.weightKg}
                  </p>
                )}
              </div>
            )}

            {formMetric === 'blood_glucose' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="trk-glu">Glucose (mg/dL)</Label>
                  <Input
                    id="trk-glu"
                    type="number"
                    aria-invalid={Boolean(formErrors.bloodGlucoseMgDl)}
                    value={glu}
                    onChange={(e) => {
                      setGlu(e.target.value);
                      clearFieldError('bloodGlucoseMgDl');
                    }}
                  />
                  {formErrors.bloodGlucoseMgDl && (
                    <p role="alert" className="text-[11px] font-medium text-risk-high">
                      {formErrors.bloodGlucoseMgDl}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label>Timing Context</Label>
                  <Select value={gluCtx} onValueChange={(v) => setGluCtx(v as typeof gluCtx)}>
                    <SelectTrigger aria-label="Glucose timing context">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fasting">Fasting</SelectItem>
                      <SelectItem value="post_meal">After Meal</SelectItem>
                      <SelectItem value="random">Anytime</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {formMetric === 'sleep' && (
              <div className="space-y-1">
                <Label htmlFor="trk-slp">Sleep Duration (hours)</Label>
                <Input
                  id="trk-slp"
                  type="number"
                  step="0.5"
                  aria-invalid={Boolean(formErrors.sleepHours)}
                  value={slp}
                  onChange={(e) => {
                    setSlp(e.target.value);
                    clearFieldError('sleepHours');
                  }}
                />
                {formErrors.sleepHours && (
                  <p role="alert" className="text-[11px] font-medium text-risk-high">
                    {formErrors.sleepHours}
                  </p>
                )}
              </div>
            )}

            {formMetric === 'activity' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="trk-actm">Minutes</Label>
                  <Input
                    id="trk-actm"
                    type="number"
                    aria-invalid={Boolean(formErrors.activityMinutes)}
                    value={actMins}
                    onChange={(e) => {
                      setActMins(e.target.value);
                      clearFieldError('activityMinutes');
                    }}
                  />
                  {formErrors.activityMinutes && (
                    <p role="alert" className="text-[11px] font-medium text-risk-high">
                      {formErrors.activityMinutes}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="trk-actl">Activity</Label>
                  <Input
                    id="trk-actl"
                    aria-invalid={Boolean(formErrors.activityLabel)}
                    value={actLabel}
                    onChange={(e) => {
                      setActLabel(e.target.value);
                      clearFieldError('activityLabel');
                    }}
                  />
                  {formErrors.activityLabel && (
                    <p role="alert" className="text-[11px] font-medium text-risk-high">
                      {formErrors.activityLabel}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="trk-notes">Personal Notes (Optional)</Label>
              <Input
                id="trk-notes"
                aria-invalid={Boolean(formErrors.notes)}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  clearFieldError('notes');
                }}
                placeholder="Context (rested, post-walk, fasting...)"
              />
              {formErrors.notes && (
                <p role="alert" className="text-[11px] font-medium text-risk-high">
                  {formErrors.notes}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingEntry ? 'Save Changes' : 'Add Measurement'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
