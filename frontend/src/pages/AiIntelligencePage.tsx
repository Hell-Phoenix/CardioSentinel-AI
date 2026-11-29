import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  BarChart3,
  BookOpen,
  Cpu,
  Download,
  FlaskConical,
  Layers,
  Plus,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { Drawer } from 'vaul';
import {
  ModelEvaluationSuiteCharts,
  MultiModelComparisonChart,
} from '@/components/charts/AiEvaluationCharts';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  INITIAL_EXPERIMENTS,
  MODEL_REGISTRY,
  type ExperimentRecord,
  type ModelMaturityStatus,
} from '@/data/aiResearchData';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

export function AiIntelligencePage() {
  const pushToast = useAppStore((s) => s.pushToast);

  const [activeTab, setActiveTab] = useState<'registry' | 'comparison' | 'evaluation' | 'experiments'>('registry');
  const [selectedModelId, setSelectedModelId] = useState<string>('xgboost');
  const [trackFilter, setTrackFilter] = useState<'all' | 'Track A — Tabular Risk' | 'Track B — ECG Waveform'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ModelMaturityStatus>('all');
  const [metricGroup, setMetricGroup] = useState<'discrimination' | 'classification' | 'calibration'>('discrimination');

  // Experiment tracking local demo state
  const [experiments, setExperiments] = useState<ExperimentRecord[]>(INITIAL_EXPERIMENTS);
  const [expSearch, setExpSearch] = useState('');
  const [expDrawerOpen, setExpDrawerOpen] = useState(false);
  const [newExp, setNewExp] = useState({
    experimentName: 'exp_ptbxl_transformer_proto',
    modelName: 'ECG Transformer (Patch Attention)',
    dataset: 'PTB-XL v1.0.3 (500 Hz)',
    parameters: 'patch=50ms, heads=6, depth=4, strat_fold=1..8/9/10',
    rocAuc: '0.918',
    prAuc: '0.824',
    f1Score: '0.810',
    brierScore: '0.072',
    status: 'Planned' as ExperimentRecord['status'],
    notes: 'Demonstration placeholder experiment for architecture ablation comparison.',
  });

  const activeModel =
    MODEL_REGISTRY.find((m) => m.id === selectedModelId) ?? MODEL_REGISTRY[0];

  const filteredRegistry = useMemo(
    () =>
      MODEL_REGISTRY.filter((m) => {
        if (trackFilter !== 'all' && m.track !== trackFilter) return false;
        if (statusFilter !== 'all' && m.maturityStatus !== statusFilter) return false;
        return true;
      }),
    [trackFilter, statusFilter],
  );

  const filteredExperiments = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return experiments.filter(
      (exp) =>
        !q ||
        exp.experimentName.toLowerCase().includes(q) ||
        exp.modelName.toLowerCase().includes(q) ||
        exp.dataset.toLowerCase().includes(q) ||
        exp.status.toLowerCase().includes(q),
    );
  }, [experiments, expSearch]);

  const inspectModelCurves = (id: string) => {
    soundEngine.playSelect();
    setSelectedModelId(id);
    setActiveTab('evaluation');
  };

  const handleLogExperiment = (e: React.FormEvent) => {
    e.preventDefault();
    if (newExp.experimentName.trim().length < 3 || newExp.parameters.trim().length < 3) {
      soundEngine.playAlert();
      pushToast({
        title: 'Invalid Experiment Entry',
        description: 'Provide both an experiment identifier and parameter summary.',
        variant: 'destructive',
      });
      return;
    }

    const entry: ExperimentRecord = {
      id: `exp-${Date.now()}`,
      experimentName: newExp.experimentName.trim(),
      modelName: newExp.modelName,
      dataset: newExp.dataset,
      parameters: newExp.parameters.trim(),
      rocAuc: Math.min(1, Math.max(0.5, Number(newExp.rocAuc) || 0.8)),
      prAuc: Math.min(1, Math.max(0.1, Number(newExp.prAuc) || 0.5)),
      f1Score: Math.min(1, Math.max(0.1, Number(newExp.f1Score) || 0.6)),
      brierScore: Math.min(1, Math.max(0.01, Number(newExp.brierScore) || 0.12)),
      status: newExp.status,
      recordedDate: new Date().toISOString().slice(0, 10),
      notes: newExp.notes.trim() || 'Stage 2 demonstration experiment entry.',
    };

    setExperiments((prev) => [entry, ...prev]);
    setExpDrawerOpen(false);
    setActiveTab('experiments');
    soundEngine.playSuccess();
    pushToast({
      title: `Experiment Logged (${entry.experimentName})`,
      description: `Added ${entry.status} entry to local frontend tracker.`,
      variant: 'success',
    });
  };

  const exportRegistryJson = () => {
    const payload = {
      provenance: 'STAGE 2 MODEL REGISTRY & EVALUATION FIXTURE EXPORT (NOT EXECUTED TRAINING RUNS)',
      models: filteredRegistry.map((m) => ({
        name: m.name,
        version: m.version,
        task: m.task,
        status: m.maturityStatus,
        trainingStatus: m.trainingStatus,
        evaluationStatus: m.evaluationStatus,
        dataset: m.datasetAssociation,
        demonstrationMetrics: m.metrics,
      })),
      experiments,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cardiosentinel-model-registry-demo.json';
    a.click();
    URL.revokeObjectURL(url);
    soundEngine.playSuccess();
    pushToast({
      title: 'Registry & Experiments Exported',
      description: 'Downloaded Stage 2 demonstration model registry and experiment log JSON.',
      variant: 'success',
    });
  };

  const actions = useMemo(
    () => (
      <>
        <Button variant="outline" size="sm" onClick={exportRegistryJson}>
          <Download className="h-3.5 w-3.5" />
          Export JSON
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            soundEngine.playSelect();
            setExpDrawerOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Log Experiment
        </Button>
        <Button asChild size="sm">
          <Link to="/research">
            <BookOpen className="h-3.5 w-3.5" />
            Dataset Explorer
          </Link>
        </Button>
      </>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredRegistry.length, experiments.length],
  );
  useTopbarActions(actions);

  return (
    <PageTransition className="space-y-5">
      {/* Page Title & Truthful Provenance Header */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              AI Model Intelligence Center
            </h1>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              STAGE 2 DEMO / PLANNED BENCHMARKS
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Model registry across Track A tabular &amp; Track B ECG architectures, calibration curves, confusion matrices, and demonstration experiment tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-pill flex flex-wrap items-center gap-1 rounded-xl p-1 text-xs">
            {(['all', 'Track A — Tabular Risk', 'Track B — ECG Waveform'] as const).map((trk) => (
              <button
                key={trk}
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setTrackFilter(trk);
                }}
                className={cn(
                  'cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                  trackFilter === trk
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {trk === 'all' ? 'All Tracks (8)' : trk.split(' — ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Explicit Provenance Guardrail Banner */}
      <div className="glass-surface flex items-start gap-2.5 rounded-xl border-risk-borderline/35 bg-risk-borderline/10 px-4 py-2.5 text-xs text-foreground">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-borderline" />
        <span>
          <strong>Research Integrity Notice:</strong> Zero live backend training runs have executed in Stage 2. Every
          registry item is explicitly marked <strong>Demonstration</strong> or <strong>Planned</strong>; metrics and
          curves are structured demonstration templates and literature anchors until Stage 3 validation artifacts exist.
        </span>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          soundEngine.playSelect();
          setActiveTab(v as typeof activeTab);
        }}
      >
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="registry">
            <Layers className="mr-1.5 h-3.5 w-3.5" />
            Model Registry ({MODEL_REGISTRY.length})
          </TabsTrigger>
          <TabsTrigger value="comparison">
            <BarChart3 className="mr-1.5 h-3.5 w-3.5" />
            Model Comparison
          </TabsTrigger>
          <TabsTrigger value="evaluation">
            <Cpu className="mr-1.5 h-3.5 w-3.5" />
            Evaluation Visualizations
          </TabsTrigger>
          <TabsTrigger value="experiments">
            <FlaskConical className="mr-1.5 h-3.5 w-3.5" />
            Experiment Tracking ({experiments.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: MODEL REGISTRY */}
        <TabsContent value="registry" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(['all', 'Demonstration', 'Planned'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setStatusFilter(st);
                  }}
                  className={cn(
                    'glass-pill cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                    statusFilter === st
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {st === 'all' ? 'All Statuses' : st}
                </button>
              ))}
            </div>
            <span className="font-mono-tabular text-[11px] text-muted-foreground">
              Showing {filteredRegistry.length} of {MODEL_REGISTRY.length} registered architectures
            </span>
          </div>

          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[980px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Model &amp; Version</th>
                    <th className="px-4 py-3 font-medium">Task</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Dataset Association</th>
                    <th className="px-4 py-3 font-medium">Training Status</th>
                    <th className="px-4 py-3 font-medium">Evaluation Status</th>
                    <th className="px-4 py-3 text-right font-medium">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRegistry.map((m) => (
                    <tr key={m.id} className="transition-colors hover:bg-surface-elevated/45">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">{m.name}</div>
                        <div className="mt-0.5 flex items-center gap-2 font-mono-tabular text-[10px] text-muted-foreground">
                          <span className="text-primary">{m.version}</span>
                          <span>•</span>
                          <span>{m.track}</span>
                        </div>
                      </td>
                      <td className="max-w-[200px] px-4 py-3 text-foreground">{m.task}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant={m.maturityStatus === 'Demonstration' ? 'telemetry' : 'borderline'}>
                          {m.maturityStatus}
                        </Badge>
                      </td>
                      <td className="max-w-[210px] px-4 py-3">
                        <div className="font-medium text-foreground">{m.datasetAssociation}</div>
                        <div className="mt-0.5 font-mono-tabular text-[10px] text-muted-foreground">
                          {m.splitProtocol}
                        </div>
                      </td>
                      <td className="max-w-[210px] px-4 py-3 text-[11px] text-muted-foreground">
                        {m.trainingStatus}
                      </td>
                      <td className="max-w-[210px] px-4 py-3 text-[11px] text-muted-foreground">
                        {m.evaluationStatus}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => inspectModelCurves(m.id)}
                        >
                          Inspect Curves
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: MODEL COMPARISON */}
        <TabsContent value="comparison" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="glass-pill inline-flex flex-wrap items-center gap-1 rounded-xl p-1 text-xs">
              {(
                [
                  { id: 'discrimination', label: 'ROC-AUC & PR-AUC' },
                  { id: 'classification', label: 'Precision / Recall / Spec / F1' },
                  { id: 'calibration', label: 'Brier Score & Calibration ECE' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setMetricGroup(g.id);
                  }}
                  className={cn(
                    'cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors',
                    metricGroup === g.id
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <Badge variant="outline" className="font-mono-tabular text-[10px]">
              DEMONSTRATION / PLANNED VALUES ONLY
            </Badge>
          </div>

          <MultiModelComparisonChart models={filteredRegistry} metricGroup={metricGroup} />

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Cross-Model Benchmark Comparison Matrix (Stage 2 Demo / Planned)</CardTitle>
              <CardDescription>
                Tabular benchmarks (Track A) and ECG time-series benchmarks (Track B) are evaluated on separate tasks and datasets.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[900px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Model</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 text-right font-medium">ROC-AUC</th>
                    <th className="px-3 py-2.5 text-right font-medium">PR-AUC</th>
                    <th className="px-3 py-2.5 text-right font-medium">Precision</th>
                    <th className="px-3 py-2.5 text-right font-medium">Recall</th>
                    <th className="px-3 py-2.5 text-right font-medium">Specificity</th>
                    <th className="px-3 py-2.5 text-right font-medium">F1-Score</th>
                    <th className="px-3 py-2.5 text-right font-medium">Brier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono-tabular">
                  {filteredRegistry.map((m) => (
                    <tr key={m.id} className="hover:bg-surface-elevated/45">
                      <td className="px-4 py-2.5 font-sans">
                        <button
                          type="button"
                          onClick={() => inspectModelCurves(m.id)}
                          className="cursor-pointer font-semibold text-primary hover:underline text-left"
                        >
                          {m.name}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 font-sans">
                        <Badge variant={m.maturityStatus === 'Demonstration' ? 'telemetry' : 'borderline'}>
                          {m.maturityStatus}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold">{m.metrics.rocAuc.toFixed(3)}</td>
                      <td className="px-3 py-2.5 text-right">{m.metrics.prAuc.toFixed(3)}</td>
                      <td className="px-3 py-2.5 text-right">{m.metrics.precision.toFixed(2)}</td>
                      <td className="px-3 py-2.5 text-right">{m.metrics.recall.toFixed(2)}</td>
                      <td className="px-3 py-2.5 text-right">{m.metrics.specificity.toFixed(2)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{m.metrics.f1Score.toFixed(3)}</td>
                      <td className="px-3 py-2.5 text-right text-primary">{m.metrics.brierScore.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: EVALUATION VISUALIZATIONS */}
        <TabsContent value="evaluation" className="space-y-5">
          <SpatialGlassCard specularTone="cyan" soundOnHover>
            <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
                    {activeModel.name}
                  </span>
                  <Badge variant={activeModel.maturityStatus === 'Demonstration' ? 'telemetry' : 'borderline'}>
                    {activeModel.maturityStatus}
                  </Badge>
                  <Badge variant="outline" className="font-mono-tabular text-[10px]">
                    {activeModel.version}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {activeModel.architectureSummary} • {activeModel.datasetAssociation}
                </p>
                <p className="text-[11px] text-primary">{activeModel.provenanceNote}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={selectedModelId}
                  onValueChange={(id) => {
                    soundEngine.playSelect();
                    setSelectedModelId(id);
                  }}
                >
                  <SelectTrigger className="h-9 w-[250px] text-xs" aria-label="Select evaluated model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODEL_REGISTRY.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.shortName} ({m.maturityStatus})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </SpatialGlassCard>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {[
              { label: 'ROC-AUC', value: activeModel.metrics.rocAuc, decimals: 3 },
              { label: 'PR-AUC', value: activeModel.metrics.prAuc, decimals: 3 },
              { label: 'Precision', value: activeModel.metrics.precision, decimals: 2 },
              { label: 'Recall', value: activeModel.metrics.recall, decimals: 2 },
              { label: 'Specificity', value: activeModel.metrics.specificity, decimals: 2 },
              { label: 'F1-Score', value: activeModel.metrics.f1Score, decimals: 3 },
              { label: 'Brier Score', value: activeModel.metrics.brierScore, decimals: 3 },
            ].map((item) => (
              <Card key={item.label} soundOnHover>
                <CardContent className="p-3.5 text-xs">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {item.label}
                  </span>
                  <p className="mt-1 font-mono-tabular text-lg font-bold text-foreground">
                    <NumberFlow
                      value={item.value}
                      format={{ minimumFractionDigits: item.decimals, maximumFractionDigits: item.decimals }}
                    />
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <ModelEvaluationSuiteCharts model={activeModel} />

          {/* Confusion Matrix */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Normalized Confusion Matrix (%) — {activeModel.shortName}
              </CardTitle>
              <CardDescription>
                {activeModel.splitProtocol} • {activeModel.evaluationStatus}
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-center font-mono-tabular text-xs">
                <thead>
                  <tr className="border-b border-border text-[11px] text-muted-foreground">
                    <th className="py-2 text-left">True \ Predicted</th>
                    {activeModel.confusionLabels.map((col) => (
                      <th key={col} className="py-2 font-semibold">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activeModel.confusionMatrixPct.map((row, rIdx) => (
                    <tr key={activeModel.confusionLabels[rIdx]}>
                      <td className="py-2.5 text-left font-semibold text-foreground">
                        {activeModel.confusionLabels[rIdx]}
                      </td>
                      {row.map((val, cIdx) => (
                        <td key={cIdx} className="p-1.5">
                          <div
                            className={cn(
                              'rounded py-2 font-semibold',
                              rIdx === cIdx
                                ? 'border border-primary/30 bg-primary/20 text-primary'
                                : val >= 8
                                  ? 'bg-risk-borderline/15 text-risk-borderline'
                                  : 'bg-surface-elevated/50 text-muted-foreground',
                            )}
                          >
                            {val}%
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: EXPERIMENT TRACKING */}
        <TabsContent value="experiments" className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
                placeholder="Search experiments, models, datasets..."
                className="pl-9"
                aria-label="Search experiment runs"
              />
            </div>
            <Button
              size="sm"
              onClick={() => {
                soundEngine.playSelect();
                setExpDrawerOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Log Demo Experiment
            </Button>
          </div>

          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[980px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Experiment Name</th>
                    <th className="px-4 py-3 font-medium">Model &amp; Dataset</th>
                    <th className="px-4 py-3 font-medium">Parameters</th>
                    <th className="px-4 py-3 font-medium">Evaluation Metrics</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredExperiments.map((exp) => (
                    <tr key={exp.id} className="hover:bg-surface-elevated/45">
                      <td className="px-4 py-3 font-mono-tabular font-semibold text-primary">
                        <div>{exp.experimentName}</div>
                        <div className="mt-0.5 text-[10px] font-normal text-muted-foreground">
                          {exp.recordedDate}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{exp.modelName}</div>
                        <div className="text-[11px] text-muted-foreground">{exp.dataset}</div>
                      </td>
                      <td className="max-w-[230px] px-4 py-3 font-mono-tabular text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                        {exp.parameters}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono-tabular text-[11px]">
                        <div>AUC {exp.rocAuc.toFixed(3)} • PR {exp.prAuc.toFixed(3)}</div>
                        <div className="text-muted-foreground">
                          F1 {exp.f1Score.toFixed(3)} • Brier {exp.brierScore.toFixed(3)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge
                          variant={
                            exp.status === 'Demonstration'
                              ? 'telemetry'
                              : exp.status === 'Planned'
                                ? 'borderline'
                                : 'outline'
                          }
                        >
                          {exp.status}
                        </Badge>
                      </td>
                      <td className="max-w-[260px] px-4 py-3 text-[11px] text-muted-foreground">
                        {exp.notes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Vaul Log Demonstration Experiment Drawer */}
      <Drawer.Root open={expDrawerOpen} onOpenChange={setExpDrawerOpen} repositionInputs={false}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[4px]" />
          <Drawer.Content className="glass-popover fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-3xl border-b-0 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl outline-none">
            <Drawer.Handle className="mx-auto mb-3.5 h-1.5 w-12 shrink-0 rounded-full bg-border-strong" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <Drawer.Title className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
                  Log Demonstration Experiment Record
                </Drawer.Title>
                <Drawer.Description className="mt-1 text-xs text-muted-foreground">
                  Add a frontend Stage 2 demonstration or Stage 3 planned experiment run to the comparison tracker.
                </Drawer.Description>
              </div>
              <button
                type="button"
                onClick={() => setExpDrawerOpen(false)}
                aria-label="Close experiment drawer"
                className="glass-pill cs-press inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleLogExperiment} className="mt-4 space-y-3 overflow-y-auto pr-0.5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="exp-name">Experiment Identifier</Label>
                  <Input
                    id="exp-name"
                    value={newExp.experimentName}
                    onChange={(e) => setNewExp((p) => ({ ...p, experimentName: e.target.value }))}
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Status Classification</Label>
                  <Select
                    value={newExp.status}
                    onValueChange={(v) => setNewExp((p) => ({ ...p, status: v as ExperimentRecord['status'] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Planned">Planned (Stage 3)</SelectItem>
                      <SelectItem value="Demonstration">Demonstration Fixture</SelectItem>
                      <SelectItem value="Baseline Draft">Baseline Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Model Architecture</Label>
                  <Select
                    value={newExp.modelName}
                    onValueChange={(v) => setNewExp((p) => ({ ...p, modelName: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODEL_REGISTRY.map((m) => (
                        <SelectItem key={m.id} value={m.name}>
                          {m.shortName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Dataset Association</Label>
                  <Input
                    value={newExp.dataset}
                    onChange={(e) => setNewExp((p) => ({ ...p, dataset: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Hyperparameters / Split Rule</Label>
                <Input
                  value={newExp.parameters}
                  onChange={(e) => setNewExp((p) => ({ ...p, parameters: e.target.value }))}
                  className="font-mono-tabular"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div className="space-y-1">
                  <Label>ROC-AUC</Label>
                  <Input
                    value={newExp.rocAuc}
                    onChange={(e) => setNewExp((p) => ({ ...p, rocAuc: e.target.value }))}
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label>PR-AUC</Label>
                  <Input
                    value={newExp.prAuc}
                    onChange={(e) => setNewExp((p) => ({ ...p, prAuc: e.target.value }))}
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label>F1</Label>
                  <Input
                    value={newExp.f1Score}
                    onChange={(e) => setNewExp((p) => ({ ...p, f1Score: e.target.value }))}
                    className="font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Brier</Label>
                  <Input
                    value={newExp.brierScore}
                    onChange={(e) => setNewExp((p) => ({ ...p, brierScore: e.target.value }))}
                    className="font-mono-tabular"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Experiment Notes</Label>
                <Textarea
                  value={newExp.notes}
                  onChange={(e) => setNewExp((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setExpDrawerOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Save Experiment Entry
                </Button>
              </div>
            </form>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </PageTransition>
  );
}
