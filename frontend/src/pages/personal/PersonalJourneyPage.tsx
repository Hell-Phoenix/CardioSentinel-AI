import { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Compass,
  FileText,
  HeartPulse,
  NotebookPen,
  Search,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { THEME_PALETTES } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';

type TimelineCategory = 'all' | 'assessment' | 'measurement' | 'ecg' | 'milestone' | 'report';

interface JourneyEventItem {
  id: string;
  category: Exclude<TimelineCategory, 'all'>;
  title: string;
  subtitle: string;
  timestampIso: string;
  tagLabel: string;
}

export function PersonalJourneyPage() {
  const { resolvedTheme } = useTheme();
  const palette = THEME_PALETTES[resolvedTheme];

  const assessments = usePersonalHealthStore((s) => s.assessments);
  const trackerEntries = usePersonalHealthStore((s) => s.trackerEntries);
  const ecgRecordings = usePersonalHealthStore((s) => s.ecgRecordings);
  const milestones = usePersonalHealthStore((s) => s.milestones);
  const doctorShares = usePersonalHealthStore((s) => s.doctorShares);

  const [category, setCategory] = useState<TimelineCategory>('all');
  const [search, setSearch] = useState('');

  const timelineItems = useMemo<JourneyEventItem[]>(() => {
    const out: JourneyEventItem[] = [];

    for (const a of assessments) {
      out.push({
        id: `j-${a.id}`,
        category: 'assessment',
        title: a.modelLabel,
        subtitle:
          a.supportedEndpoint && a.estimatedPct !== null
            ? `Educational estimate: ${a.estimatedPct.toFixed(1)}% (${a.horizonLabel}) • BP ${a.inputsSummary.systolicBp}/${a.inputsSummary.diastolicBp}`
            : `Completeness ${a.completenessPct}% • Numeric score responsively withheld`,
        timestampIso: a.createdAtIso,
        tagLabel: 'My Heart Check',
      });
    }

    for (const e of trackerEntries) {
      const val =
        e.metric === 'blood_pressure'
          ? `Blood Pressure ${e.systolicBp}/${e.diastolicBp} mmHg`
          : e.metric === 'heart_rate'
            ? `Heart Rate ${e.heartRateBpm} bpm`
            : e.metric === 'weight'
              ? `Weight ${e.weightKg} kg`
              : e.metric === 'blood_glucose'
                ? `Blood Glucose ${e.bloodGlucoseMgDl} mg/dL`
                : e.metric === 'sleep'
                  ? `Sleep ${e.sleepHours} hours`
                  : `Activity ${e.activityMinutes} mins (${e.activityLabel ?? 'Movement'})`;
      out.push({
        id: `j-${e.id}`,
        category: 'measurement',
        title: val,
        subtitle: e.notes ?? 'Personal health tracker entry',
        timestampIso: e.recordedAtIso,
        tagLabel: 'Tracker Log',
      });
    }

    for (const ecg of ecgRecordings) {
      out.push({
        id: `j-${ecg.id}`,
        category: 'ecg',
        title: ecg.title,
        subtitle: `${ecg.heartRateBpm} bpm • ${ecg.summaryClassification} • ${ecg.signalQuality}`,
        timestampIso: ecg.recordedAtIso,
        tagLabel: 'Personal ECG',
      });
    }

    for (const m of milestones) {
      out.push({
        id: `j-${m.id}`,
        category: 'milestone',
        title: m.title,
        subtitle: m.description,
        timestampIso: m.achievedAtIso,
        tagLabel: m.badgeLabel,
      });
    }

    for (const s of doctorShares) {
      out.push({
        id: `j-${s.id}`,
        category: 'report',
        title: `Doctor Connect Report (${s.clinicianName})`,
        subtitle: `${s.visitPurpose} • Status: ${s.status.toUpperCase()} (${s.includedScopes.length} record sets)`,
        timestampIso: s.createdAtIso,
        tagLabel: 'Shared Report',
      });
    }

    return out.sort(
      (a, b) => new Date(b.timestampIso).getTime() - new Date(a.timestampIso).getTime(),
    );
  }, [assessments, trackerEntries, ecgRecordings, milestones, doctorShares]);

  const filtered = useMemo(() => {
    return timelineItems.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.tagLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [timelineItems, category, search]);

  const summaryChartData = useMemo(() => {
    const counts = {
      Assessments: timelineItems.filter((i) => i.category === 'assessment').length,
      Logs: timelineItems.filter((i) => i.category === 'measurement').length,
      ECG: timelineItems.filter((i) => i.category === 'ecg').length,
      Milestones: timelineItems.filter((i) => i.category === 'milestone').length,
      Reports: timelineItems.filter((i) => i.category === 'report').length,
    };
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [timelineItems]);

  const iconFor = (cat: JourneyEventItem['category']) => {
    switch (cat) {
      case 'assessment':
        return HeartPulse;
      case 'measurement':
        return NotebookPen;
      case 'ecg':
        return Activity;
      case 'milestone':
        return Award;
      case 'report':
        return FileText;
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            My Health Journey
          </h1>
          <Badge className="personal-heart-pill text-[10px]">
            <Compass className="h-3 w-3" />
            UNIFIED TIMELINE ({timelineItems.length} EVENTS)
          </Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Follow every personal measurement, ECG check, educational risk reflection, milestone, and Doctor Connect report in chronological order.
        </p>
      </div>

      {/* Activity Mix Chart + Search/Filter Toolbar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="personal-sanctuary-card lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Journey Activity Mix</CardTitle>
            <CardDescription>Events recorded across personal wellness tools</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[175px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaryChartData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                  <XAxis dataKey="name" tick={{ fill: palette.textMuted, fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: palette.textMuted, fontSize: 10 }} />
                  <RechartsTooltip
                    contentStyle={{
                      background: palette.cardSolid,
                      color: palette.textPrimary,
                      border: `1px solid ${palette.borderStrong}`,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Events" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="personal-sanctuary-card lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Filter Your Timeline</CardTitle>
            <CardDescription>Search notes or filter by health activity category</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search timeline entries (e.g. blood pressure, walk, Dr. Sarah)..."
                aria-label="Search timeline entries"
                className="pl-8 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Events' },
                  { id: 'assessment', label: 'Assessments' },
                  { id: 'measurement', label: 'Measurements' },
                  { id: 'ecg', label: 'ECG Uploads' },
                  { id: 'milestone', label: 'Milestones' },
                  { id: 'report', label: 'Reports' },
                ] as const
              ).map((tab) => (
                <Button
                  key={tab.id}
                  variant={category === tab.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    soundEngine.playSelect();
                    setCategory(tab.id);
                  }}
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chronological Timeline List */}
      <Card className="personal-sanctuary-card">
        <CardContent className="space-y-3 p-5">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No timeline events match your active search or category filter.
            </p>
          ) : (
            filtered.map((item) => {
              const Icon = iconFor(item.category);
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3.5 rounded-2xl border border-border bg-surface-elevated/45 p-3.5"
                >
                  <div className="glass-pill mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">{item.title}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {item.tagLabel}
                        </Badge>
                        <span className="font-mono-tabular text-[11px] text-muted-foreground">
                          {new Date(item.timestampIso).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
