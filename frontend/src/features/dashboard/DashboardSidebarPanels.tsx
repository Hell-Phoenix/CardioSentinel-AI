import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, BookOpen, Cpu, Database, Server } from 'lucide-react';
import { LeadMiniSparkline } from '@/components/charts/ClinicalCharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DATASET_AUDITS,
  ECG_PRESET_FIXTURES,
  MODEL_BENCHMARKS,
  RESEARCH_UPDATES,
  generateSyntheticEcgSignals,
} from '@/data/mockData';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';
import type { AssessmentActivityRecord } from '@/types/clinical';

export function DashboardSidebarPanels({
  recentRecords,
}: {
  recentRecords: AssessmentActivityRecord[];
}) {
  const { resolvedTheme } = useTheme();
  const featuredEcg = useMemo(() => {
    const f = ECG_PRESET_FIXTURES[1];
    return {
      fixture: f,
      samples: generateSyntheticEcgSignals(f, 3.0)[7]?.samplesMv ?? [],
    };
  }, []);

  return (
    <div className="space-y-4">
      {/* Consolidated Clinical, Model & Research Intelligence Panel */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Clinical &amp; Model Intelligence</CardTitle>
          <CardDescription>
            Consolidated summaries across Recent Runs, Model Metrics, ECG Telemetry &amp; Research.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="ecg">
            <TabsList className="grid w-full grid-cols-4 h-8">
              <TabsTrigger value="ecg" className="text-[11px] px-1">ECG</TabsTrigger>
              <TabsTrigger value="models" className="text-[11px] px-1">Models</TabsTrigger>
              <TabsTrigger value="recent" className="text-[11px] px-1">Recent</TabsTrigger>
              <TabsTrigger value="research" className="text-[11px] px-1">Research</TabsTrigger>
            </TabsList>

            {/* ECG Monitoring Summary */}
            <TabsContent value="ecg" className="mt-3 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="high">MI Suspected (Demo)</Badge>
                <span className="font-mono-tabular text-[11px] text-muted-foreground">
                  Lead V2 • 500 Hz
                </span>
              </div>
              <div
                className={cn(
                  'rounded-xl border border-border p-3 ecg-paper-grid text-telemetry-cyan',
                  resolvedTheme === 'dark' ? 'bg-[#070b15]' : 'bg-white',
                )}
              >
                <LeadMiniSparkline samples={featuredEcg.samples} height={50} />
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-md border border-border bg-surface-elevated/50 p-2 font-mono-tabular text-[11px]">
                <div>
                  <span className="text-[10px] text-muted-foreground">MI Prob</span>
                  <p className="font-semibold text-risk-high">91.0%</p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">HR</span>
                  <p className="font-semibold">{featuredEcg.fixture.intervals.heartRateBpm} bpm</p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">QTcB</span>
                  <p className="font-semibold">{featuredEcg.fixture.intervals.qtcBazettMs} ms</p>
                </div>
              </div>
              <Button asChild size="sm" className="w-full">
                <Link to={`/ecg-studio?preset=${featuredEcg.fixture.id}`}>
                  <Activity className="h-3.5 w-3.5" />
                  Inspect in ECG Studio
                </Link>
              </Button>
            </TabsContent>

            {/* Model Performance Summary */}
            <TabsContent value="models" className="mt-3 space-y-2.5">
              {MODEL_BENCHMARKS.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-border bg-background p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{m.name}</span>
                    <Cpu className="h-3.5 w-3.5 shrink-0 text-primary" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{m.splitProtocol}</p>
                  <div className="mt-2 grid grid-cols-3 gap-2 font-mono-tabular text-[11px]">
                    <div>
                      <span className="text-[10px] text-muted-foreground">AUROC</span>
                      <p className="font-semibold text-primary">{m.auroc.toFixed(3)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground">ECE</span>
                      <p className="font-semibold">{m.ece.toFixed(3)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground">Brier</span>
                      <p className="font-semibold">{m.brierScore.toFixed(3)}</p>
                    </div>
                  </div>
                </div>
              ))}
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link to="/ai-intelligence">Open Full Validation Center</Link>
              </Button>
            </TabsContent>

            {/* Compact Recent Assessments Feed */}
            <TabsContent value="recent" className="mt-3 space-y-2">
              {recentRecords.slice(0, 4).map((r) => (
                <Link
                  key={r.id}
                  to={`/patients/${r.patientId}`}
                  className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs transition-colors hover:border-border-strong"
                >
                  <div>
                    <p className="font-mono-tabular font-semibold text-foreground">{r.subjectCode}</p>
                    <p className="text-[10px] text-muted-foreground">{r.assessmentType}</p>
                  </div>
                  <Badge variant={r.status === 'Flagged Review' ? 'high' : 'low'} className="text-[10px]">
                    {r.status}
                  </Badge>
                </Link>
              ))}
            </TabsContent>

            {/* Research Updates */}
            <TabsContent value="research" className="mt-3 space-y-2.5">
              {RESEARCH_UPDATES.map((ru) => (
                <div key={ru.id} className="rounded-lg border border-border bg-background p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{ru.title}</span>
                    <Badge variant="outline" className="text-[9px] shrink-0">
                      {ru.dateLabel}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {ru.summary}
                  </p>
                </div>
              ))}
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link to="/research">
                  <BookOpen className="h-3.5 w-3.5" />
                  Open Research Center
                </Link>
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Consolidated Dataset & System Status Card */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Server className="h-4 w-4 text-primary" />
              Dataset &amp; System Status
            </CardTitle>
            <Badge variant="low" className="text-[10px]">
              Stage 2 Ready
            </Badge>
          </div>
          <CardDescription>
            Reference dataset compliance &amp; runtime subsystem telemetry.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Database className="h-3 w-3" /> Public Reference Datasets
            </p>
            {DATASET_AUDITS.map((ds) => (
              <div
                key={ds.id}
                className="flex items-center justify-between gap-2 rounded border border-border bg-background px-2.5 py-1.5"
              >
                <span className="truncate font-medium text-foreground">{ds.name}</span>
                <span className="shrink-0 font-mono-tabular text-[10px] text-primary">
                  {ds.license.split(' ')[0]} {ds.license.includes('IRB') ? 'IRB/DUA' : 'Indexed'}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-border pt-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Platform Subsystems
            </p>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Stage 2 Simulation Engine</span>
              <span className="font-mono-tabular text-risk-low">Online (Local)</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Plotly WebGL ECG Renderer</span>
              <span className="font-mono-tabular text-risk-low">Lazy Chunk Ready</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Stage 3 FastAPI + PyTorch</span>
              <span className="font-mono-tabular text-risk-borderline">Standby (Planned)</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
