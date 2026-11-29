import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Cpu,
  Database,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  RESEARCH_DOCUMENTATION_SECTIONS,
  VERIFIED_DATASETS,
} from '@/data/aiResearchData';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';

const TRIPOD_ITEMS = [
  { id: 't1', label: 'Separate Track A Risk & Track B ECG tasks without cross-dataset pooling', done: true },
  { id: 't2', label: 'Enforce patient-disjoint splitting (PTB-XL strat_fold, MIT-BIH DS1/DS2)', done: true },
  { id: 't3', label: 'Validate physiological plausibility bounds (SBP > DBP) on clinical intake', done: true },
  { id: 't4', label: 'Report calibration reliability & Decision Curve Analysis alongside AUROC', done: true },
  { id: 't5', label: 'Stage 3/4: Execute certified IRB/DUA workflows before formal BioLINCC publication', done: false },
];

const RISK_SCORES = [
  {
    name: 'Framingham Risk Score',
    population: 'US adults 30–79 (historically non-Hispanic white)',
    endpoints: 'Hard CHD (MI, CHD death) or Broad General CVD',
    horizon: '10-year',
  },
  {
    name: 'ACC/AHA Pooled Cohort Equations',
    population: 'US adults 40–79 (White & Black race-specific)',
    endpoints: 'Hard ASCVD (MI, CHD death, fatal/nonfatal stroke)',
    horizon: '10-year',
  },
  {
    name: 'AHA PREVENT (2023/2024)',
    population: 'US adults 30–79 (race-free, multi-ethnic CKM)',
    endpoints: 'Total CVD (ASCVD + Heart Failure) + sub-scores',
    horizon: '10-year & 30-year',
  },
  {
    name: 'SCORE2 / SCORE2-OP',
    population: 'European adults 40–69 (70+ OP), 4 regional zones',
    endpoints: 'Fatal and non-fatal CVD events',
    horizon: '10-year',
  },
  {
    name: 'QRISK3',
    population: 'UK primary care adults 25–84 (multi-ethnic)',
    endpoints: 'Heart attack, angina, stroke, or TIA',
    horizon: '10-year',
  },
];

const TASK_DATASET_MATRIX = [
  { task: '10-Year Prospective CHD Risk', uci: 'Cross-sectional', cvd70k: 'Cross-sectional', fhs: 'Primary (with caveats)', mitbih: 'Waveform only', ptbxl: 'No event follow-up' },
  { task: 'Cross-Sectional CVD Screening', uci: 'Small & referred', cvd70k: 'Primary prototype', fhs: 'Baseline only', mitbih: 'N/A', ptbxl: 'N/A' },
  { task: 'Angiographic CAD Classification', uci: 'Primary', cvd70k: 'N/A', fhs: 'N/A', mitbih: 'N/A', ptbxl: 'N/A' },
  { task: 'Beat-Level Arrhythmia (N/S/V/F/Q)', uci: 'N/A', cvd70k: 'N/A', fhs: 'N/A', mitbih: 'Primary (DS1/DS2)', ptbxl: '10s rhythm statements' },
  { task: '12-Lead MI & Morphology Screening', uci: 'N/A', cvd70k: 'N/A', fhs: 'N/A', mitbih: '2-lead Holter only', ptbxl: 'Primary (strat_fold)' },
];

export function ResearchCenterPage() {
  const [selectedDocId, setSelectedDocId] = useState<string>('all');
  const [checkedIds, setCheckedIds] = useState<string[]>(
    TRIPOD_ITEMS.filter((i) => i.done).map((i) => i.id),
  );

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      soundEngine.playToggle(next.includes(id));
      return next;
    });
  };

  const visibleDocs =
    selectedDocId === 'all'
      ? RESEARCH_DOCUMENTATION_SECTIONS
      : RESEARCH_DOCUMENTATION_SECTIONS.filter((s) => s.id === selectedDocId);

  const actions = useMemo(
    () => (
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="font-mono-tabular text-[11px]">
          <BookOpen className="h-3 w-3 text-primary" />
          Verified Sources Synced
        </Badge>
        <Button asChild size="sm" variant="outline">
          <Link to="/ai-intelligence">
            <Cpu className="h-3.5 w-3.5 text-telemetry-cyan" />
            Model Registry
          </Link>
        </Button>
      </div>
    ),
    [],
  );
  useTopbarActions(actions);

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Dataset Explorer &amp; Research Center
            </h1>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              VERIFIED SCIENTIFIC PROVENANCE
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Audited public dataset schemas, licensing boundaries, research documentation across all 8 engineering domains, and TRIPOD+AI governance.
          </p>
        </div>
      </div>

      <Tabs
        defaultValue="datasets"
        onValueChange={() => soundEngine.playSelect()}
      >
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="datasets">
            <Database className="mr-1.5 h-3.5 w-3.5" />
            Dataset Explorer (5)
          </TabsTrigger>
          <TabsTrigger value="documentation">
            <FileText className="mr-1.5 h-3.5 w-3.5" />
            Research Documentation (8)
          </TabsTrigger>
          <TabsTrigger value="scores">Clinical Risk Scores</TabsTrigger>
          <TabsTrigger value="dsp">ECG DSP Standards</TabsTrigger>
          <TabsTrigger value="tripod">TRIPOD+AI Checklist</TabsTrigger>
        </TabsList>

        {/* TAB 1: VERIFIED DATASET EXPLORER */}
        <TabsContent value="datasets" className="space-y-4">
          <div className="glass-surface flex items-start gap-2.5 rounded-xl border-primary/25 bg-primary/8 px-4 py-2.5 text-xs text-foreground">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <strong>Strict Non-Pooling Rule:</strong> None of these five public datasets pair 10-year prospective
              clinical endpoints with 12-lead ECG recordings for the same subjects. Metrics and schemas below reflect verified dataset audits without synthetic cross-dataset pooling.
            </span>
          </div>

          <div className="space-y-4">
            {VERIFIED_DATASETS.map((ds) => (
              <SpatialGlassCard key={ds.id} specularTone="teal" soundOnHover>
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{ds.name}</CardTitle>
                      <CardDescription className="mt-0.5">{ds.source}</CardDescription>
                    </div>
                    <Badge variant="default" className="max-w-xs whitespace-normal text-left">
                      {ds.licensing}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 p-5 text-xs">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className="rounded-xl border border-border bg-surface-elevated/45 p-3">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Verified Sample Count
                      </span>
                      <p className="mt-1 font-mono-tabular font-semibold text-foreground">
                        {ds.verifiedSampleCount}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-surface-elevated/45 p-3">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Data Type &amp; Modality
                      </span>
                      <p className="mt-1 font-medium text-foreground">{ds.dataType}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-surface-elevated/45 p-3">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Prediction Target
                      </span>
                      <p className="mt-1 font-medium text-primary">{ds.predictionTarget}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Available Features &amp; Split Protocol
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {ds.availableFeatures.map((feat) => (
                        <Badge key={feat} variant="outline" className="font-mono-tabular text-[10px]">
                          {feat}
                        </Badge>
                      ))}
                    </div>
                    <p className="pt-1 font-mono-tabular text-[11px] text-muted-foreground">
                      Mandatory Split Strategy: <strong className="text-foreground">{ds.splitProtocol}</strong>
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-border pt-3 lg:grid-cols-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-risk-borderline">
                        Verified Limitations
                      </span>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted-foreground">
                        {ds.limitations.map((lim) => (
                          <li key={lim}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                        Intended Research Use
                      </span>
                      <p className="mt-1.5 leading-relaxed text-foreground">{ds.intendedUse}</p>
                    </div>
                  </div>
                </CardContent>
              </SpatialGlassCard>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Cross-Dataset Task Fitness Matrix</CardTitle>
              <CardDescription>
                Shows verified appropriate research role for each dataset to prevent label leakage and invalid pooling.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Research Task</th>
                    <th className="px-3 py-2.5 font-medium">UCI Heart</th>
                    <th className="px-3 py-2.5 font-medium">CVD 70k</th>
                    <th className="px-3 py-2.5 font-medium">Framingham</th>
                    <th className="px-3 py-2.5 font-medium">MIT-BIH</th>
                    <th className="px-3 py-2.5 font-medium">PTB-XL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {TASK_DATASET_MATRIX.map((row) => (
                    <tr key={row.task} className="hover:bg-surface-elevated/45">
                      <td className="px-4 py-2.5 font-semibold text-foreground">{row.task}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{row.uci}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{row.cvd70k}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{row.fhs}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{row.mitbih}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{row.ptbxl}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: COMPREHENSIVE RESEARCH DOCUMENTATION */}
        <TabsContent value="documentation" className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSelect();
                setSelectedDocId('all');
              }}
              className={cn(
                'glass-pill cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                selectedDocId === 'all'
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              All Sections (8)
            </button>
            {RESEARCH_DOCUMENTATION_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setSelectedDocId(sec.id);
                }}
                className={cn(
                  'glass-pill cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                  selectedDocId === sec.id
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {sec.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleDocs.map((sec) => (
              <Card key={sec.id} soundOnHover className="h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{sec.title}</CardTitle>
                  <CardDescription>{sec.summary}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-muted-foreground">
                  <ul className="list-disc space-y-1.5 pl-4">
                    {sec.details.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 3: CLINICAL RISK SCORES */}
        <TabsContent value="scores">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Risk Score</th>
                    <th className="px-4 py-3 font-medium">Intended Population</th>
                    <th className="px-4 py-3 font-medium">Adjudicated Endpoints</th>
                    <th className="px-4 py-3 font-medium">Horizon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {RISK_SCORES.map((s) => (
                    <tr key={s.name} className="hover:bg-surface-elevated/45">
                      <td className="px-4 py-3 font-semibold text-foreground">{s.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{s.population}</td>
                      <td className="px-4 py-3">{s.endpoints}</td>
                      <td className="px-4 py-3 font-mono-tabular text-primary">{s.horizon}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: ECG DSP STANDARDS */}
        <TabsContent value="dsp" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card soundOnHover>
            <CardHeader>
              <CardTitle className="text-sm">Diagnostic Bandwidth (0.05 – 150 Hz)</CardTitle>
              <CardDescription>AHA standard for ST-segment &amp; ischemic morphology fidelity</CardDescription>
            </CardHeader>
            <CardContent className="text-xs leading-relaxed text-muted-foreground">
              Preserves ultra-low frequency ST-segment elevation/depression critical for Myocardial Infarction
              detection in PTB-XL 12-lead ECGs. Aggressive high-pass filtering (&gt;0.5 Hz) distorts ST segments.
            </CardContent>
          </Card>
          <Card soundOnHover>
            <CardHeader>
              <CardTitle className="text-sm">Monitoring &amp; Pan-Tompkins QRS Pipeline</CardTitle>
              <CardDescription>0.5–40 Hz monitoring • 5–15 Hz QRS detection band</CardDescription>
            </CardHeader>
            <CardContent className="text-xs leading-relaxed text-muted-foreground">
              Suppresses respiratory baseline drift and skeletal muscle EMG noise for reliable R-peak
              localization, RR-interval HRV computation (SDNN, RMSSD), and MIT-BIH AAMI beat segmentation.
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: TRIPOD+AI CHECKLIST */}
        <TabsContent value="tripod">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-4 w-4 text-primary" />
                TRIPOD+AI &amp; Methodological Governance Audit
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {TRIPOD_ITEMS.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-elevated/45 p-3 text-left text-xs transition-colors hover:border-border-strong"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-primary" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className={checked ? 'font-medium text-foreground' : 'text-muted-foreground'}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageTransition>
  );
}
