import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  Eye,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  ShieldAlert,
  Sparkles,
  Upload,
  Waves,
} from 'lucide-react';
import { LazyPlotlyEcg } from '@/components/charts/LazyPlotlyEcg';
import { SignalWarningBanner } from '@/components/common/ClinicalStates';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/controls';
import { Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ECG_PRESET_FIXTURES,
  generateSaliencyEnvelope,
  generateSyntheticEcgSignals,
} from '@/data/mockData';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import type { EcgLeadSeries, EcgSuperclass } from '@/types/clinical';

type FilterMode = 'raw' | 'diagnostic' | 'monitoring';
type LeadLayoutMode = 'all12' | 'precordial' | 'limb' | 'focus_lead';

export function EcgStudioPage() {
  const [searchParams] = useSearchParams();
  const { resolvedTheme } = useTheme();
  const ecgDefaults = useAppStore((s) => s.ecgDefaults);
  const pushToast = useAppStore((s) => s.pushToast);

  const initialPreset = searchParams.get('preset') ?? ECG_PRESET_FIXTURES[1].id;
  const [selectedPresetId, setSelectedPresetId] = useState(initialPreset);
  const [filterMode, setFilterMode] = useState<FilterMode>('diagnostic');
  const [notchHz, setNotchHz] = useState<'off' | '50' | '60'>(String(ecgDefaults.notchHz) as '50' | '60');
  const [layoutMode, setLayoutMode] = useState<LeadLayoutMode>('precordial');
  const [focusLead, setFocusLead] = useState<string>('V2');
  const [gridStyle, setGridStyle] = useState<'clinical-slate' | 'classic-pink'>(ecgDefaults.gridStyle);
  const [gainMmPerMv, setGainMmPerMv] = useState<number>(ecgDefaults.gainMmPerMv);
  const [showRPeaks, setShowRPeaks] = useState(true);
  const [showSaliency, setShowSaliency] = useState(true);
  const [caliperMode, setCaliperMode] = useState(false);
  const [lastCaliper, setLastCaliper] = useState<{ deltaMs: number; deltaMv: number } | null>(null);
  const [customCsvLeads, setCustomCsvLeads] = useState<EcgLeadSeries[] | null>(null);
  const [customCsvMeta, setCustomCsvMeta] = useState<{
    filename: string;
    sampleCount: number;
    qualityWarning: string | null;
  } | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamActive, setStreamActive] = useState(false);
  const [streamOffsetSec, setStreamOffsetSec] = useState(0);

  const activeFixture = useMemo(
    () => ECG_PRESET_FIXTURES.find((f) => f.id === selectedPresetId) ?? ECG_PRESET_FIXTURES[0],
    [selectedPresetId],
  );

  const rawSignals = useMemo(() => {
    if (customCsvLeads) return customCsvLeads;
    return generateSyntheticEcgSignals(activeFixture, activeFixture.durationSec);
  }, [activeFixture, customCsvLeads]);

  const totalDurationSec = useMemo(
    () =>
      Math.max(
        1,
        (rawSignals[0]?.samplesMv.length ??
          activeFixture.durationSec * activeFixture.samplingRateHz) / activeFixture.samplingRateHz,
      ),
    [rawSignals, activeFixture],
  );
  const streamWindowWidthSec = Math.min(4.0, totalDurationSec);

  useEffect(() => {
    if (!isStreaming) return;
    const maxOffset = Math.max(0.2, totalDurationSec - streamWindowWidthSec);
    const timer = window.setInterval(() => {
      setStreamOffsetSec((prev) => {
        const next = prev + 0.16;
        return next >= maxOffset ? 0 : Number(next.toFixed(2));
      });
    }, 160);
    return () => window.clearInterval(timer);
  }, [isStreaming, totalDurationSec, streamWindowWidthSec]);

  const filteredSignals = useMemo(() => {
    return rawSignals.map((lead) => {
      if (filterMode === 'raw' && notchHz === 'off') return lead;
      const arr = lead.samplesMv;
      const out = new Array<number>(arr.length);
      let baseline = arr[0] ?? 0;
      const alpha = filterMode === 'monitoring' ? 0.025 : 0.004;
      for (let i = 0; i < arr.length; i++) {
        baseline = baseline * (1 - alpha) + arr[i] * alpha;
        let val = filterMode === 'raw' ? arr[i] : arr[i] - baseline * 0.85;
        if (filterMode === 'monitoring' && i > 0 && i < arr.length - 1) {
          val = 0.25 * arr[i - 1] + 0.5 * val + 0.25 * arr[i + 1];
        }
        if (notchHz !== 'off') {
          const t = i / activeFixture.samplingRateHz;
          const hz = notchHz === '60' ? 60 : 50;
          val -= 0.011 * Math.sin(2 * Math.PI * hz * t);
        }
        out[i] = Number(val.toFixed(4));
      }
      return { leadName: lead.leadName, samplesMv: out };
    });
  }, [rawSignals, filterMode, notchHz, activeFixture.samplingRateHz]);

  const visibleLeads = useMemo(() => {
    if (layoutMode === 'all12') return filteredSignals;
    if (layoutMode === 'precordial') {
      const subset = filteredSignals.filter((l) => l.leadName.startsWith('V') || l.leadName === 'MLII');
      return subset.length > 0 ? subset : filteredSignals;
    }
    if (layoutMode === 'limb') {
      const subset = filteredSignals.filter((l) => !l.leadName.startsWith('V'));
      return subset.length > 0 ? subset : filteredSignals;
    }
    return filteredSignals.filter((l) => l.leadName === focusLead).slice(0, 1).length > 0
      ? filteredSignals.filter((l) => l.leadName === focusLead)
      : filteredSignals.slice(0, 1);
  }, [filteredSignals, layoutMode, focusLead]);

  const saliencyWeights = useMemo(
    () => generateSaliencyEnvelope(activeFixture, visibleLeads[0]?.samplesMv.length ?? 0),
    [activeFixture, visibleLeads],
  );

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      soundEngine.playAlert();
      pushToast({
        title: 'Invalid File Extension',
        description: `Rejected "${file.name}". Please upload a UTF-8 .csv multi-lead voltage file (mV).`,
        variant: 'destructive',
      });
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      soundEngine.playAlert();
      pushToast({
        title: 'File Size Out of Bounds',
        description: 'CSV uploads must be non-empty and under 5 MB for browser WebGL decoding.',
        variant: 'destructive',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const lines = text
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);
        if (lines.length < 51) {
          throw new Error('CSV must include a header row plus at least 50 numeric sample rows.');
        }

        const headerCols = lines[0].split(',').map((h) => h.trim()).filter(Boolean);
        const dataLines = lines.slice(1, 5001);
        const colCount = Math.min(headerCols.length || dataLines[0].split(',').length, 12);
        if (colCount === 0) {
          throw new Error('No comma-separated voltage columns detected.');
        }

        let invalidCells = 0;
        let minVal = Infinity;
        let maxVal = -Infinity;
        const parsedRows = dataLines.map((line) => {
          const parts = line.split(',');
          return Array.from({ length: colCount }).map((_, idx) => {
            const raw = (parts[idx] ?? '').trim();
            const num = raw === '' ? Number.NaN : Number(raw);
            if (!Number.isFinite(num)) {
              invalidCells += 1;
              return Number.NaN;
            }
            if (num < minVal) minVal = num;
            if (num > maxVal) maxVal = num;
            return num;
          });
        });

        const totalCells = parsedRows.length * colCount;
        if (invalidCells / totalCells > 0.05) {
          throw new Error(
            `Detected ${invalidCells} malformed/non-numeric cells (>5% threshold). Verify numeric mV CSV columns.`,
          );
        }

        let qualityWarning: string | null = null;
        if (Math.max(Math.abs(minVal), Math.abs(maxVal)) > 10) {
          qualityWarning =
            'Signal Quality Warning: Uploaded CSV exceeds ±10 mV physiological bounds (possible saturation or µV unit mismatch).';
        } else if (maxVal - minVal < 0.01) {
          qualityWarning =
            'Signal Quality Warning: Near-flatline amplitude (<0.01 mV peak-to-peak) detected in uploaded CSV trace.';
        }

        const leads: EcgLeadSeries[] = Array.from({ length: colCount }).map((_, idx) => ({
          leadName: headerCols[idx] || `CH${idx + 1}`,
          samplesMv: parsedRows.map((r) => (Number.isFinite(r[idx]) ? r[idx] : 0)),
        }));

        setCustomCsvLeads(leads);
        setCustomCsvMeta({
          filename: file.name,
          sampleCount: parsedRows.length,
          qualityWarning,
        });
        setIsStreaming(false);
        setStreamActive(false);
        setStreamOffsetSec(0);
        soundEngine.playSuccess();
        pushToast({
          title: 'Custom CSV Waveform Loaded',
          description: `Parsed ${leads.length} lead channel(s) × ${parsedRows.length} samples from ${file.name}.`,
          variant: 'success',
        });
      } catch (err) {
        soundEngine.playAlert();
        pushToast({
          title: 'CSV Parsing Error',
          description: err instanceof Error ? err.message : 'Unable to parse ECG file.',
          variant: 'destructive',
        });
      }
    };
    reader.readAsText(file);
  };

  const handleCaliper = useCallback((deltaMs: number, deltaMv: number) => {
    soundEngine.playCaliperSnap();
    setLastCaliper({ deltaMs, deltaMv });
  }, []);

  const handleEcgKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setIsStreaming((prev) => {
          const next = !prev;
          soundEngine.playToggle(next);
          return next;
        });
        setStreamActive(true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        soundEngine.playTap();
        setStreamActive(true);
        setStreamOffsetSec((prev) =>
          Math.min(Math.max(0, totalDurationSec - streamWindowWidthSec), Number((prev + 0.5).toFixed(2))),
        );
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        soundEngine.playTap();
        setStreamActive(true);
        setStreamOffsetSec((prev) => Math.max(0, Number((prev - 0.5).toFixed(2))));
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        soundEngine.playCaliperSnap();
        setCaliperMode((v) => !v);
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        soundEngine.playSelect();
        setGainMmPerMv((g) => (g === 10 ? 20 : g === 20 ? 5 : 10));
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        soundEngine.playSelect();
        setIsStreaming(false);
        setStreamActive(false);
        setStreamOffsetSec(0);
      }
    },
    [totalDurationSec, streamWindowWidthSec],
  );

  const actions = useMemo(
    () => (
      <div className="flex items-center gap-2">
        <Button
          variant={caliperMode ? 'default' : 'outline'}
          size="sm"
          aria-pressed={caliperMode}
          aria-label="Toggle ECG interval calipers (shortcut C)"
          onClick={() => {
            soundEngine.playCaliperSnap();
            setCaliperMode((v) => !v);
          }}
        >
          <Ruler className="h-3.5 w-3.5" />
          {caliperMode ? 'Calipers Active' : 'Calipers'}
        </Button>
        <label className="glass-pill cs-press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-foreground">
          <Upload className="h-3.5 w-3.5 text-primary" />
          Upload CSV
          <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
        </label>
      </div>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [caliperMode],
  );
  useTopbarActions(actions);

  const superclasses: EcgSuperclass[] = ['NORM', 'MI', 'STTC', 'CD', 'HYP'];

  return (
    <PageTransition className="space-y-4">
      {/* Studio Control Header */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              ECG Analysis Studio
            </h1>
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              WebGL scattergl
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {customCsvMeta
              ? `Custom CSV Upload (${customCsvMeta.filename}) • ${customCsvMeta.sampleCount} samples @ ${activeFixture.samplingRateHz} Hz eq.`
              : `${activeFixture.datasetOrigin} • ${activeFixture.samplingRateHz} Hz • Calibrated 25 mm/s (${totalDurationSec.toFixed(1)}s strip)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedPresetId}
            onValueChange={(id) => {
              soundEngine.playSelect();
              setCustomCsvLeads(null);
              setCustomCsvMeta(null);
              setIsStreaming(false);
              setStreamActive(false);
              setStreamOffsetSec(0);
              setSelectedPresetId(id);
            }}
          >
            <SelectTrigger className="w-[260px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ECG_PRESET_FIXTURES.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {customCsvLeads && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                soundEngine.playSelect();
                setCustomCsvLeads(null);
                setCustomCsvMeta(null);
              }}
              className="h-8 text-xs"
            >
              Clear Custom CSV
            </Button>
          )}
        </div>
      </div>

      {/* Signal Quality Warning if baseline drift or CSV anomaly */}
      {!customCsvLeads && activeFixture.signalQuality !== 'Good' && (
        <SignalWarningBanner
          text={`Signal Quality Notice: ${activeFixture.signalQuality} detected on raw trace. Switch filter profile to Diagnostic (0.05–150 Hz) or Monitoring (0.5–40 Hz) to evaluate wander suppression.`}
        />
      )}
      {customCsvLeads && customCsvMeta?.qualityWarning && (
        <SignalWarningBanner text={customCsvMeta.qualityWarning} />
      )}

      {/* Critical Simulation Emergency Notice for MI Fixtures */}
      {!customCsvLeads && activeFixture.primaryFlags.includes('MI') && (
        <div
          role="alert"
          className="glass-surface flex items-start gap-2.5 rounded-xl border-risk-high/45 bg-risk-high/10 px-3.5 py-2.5 text-xs text-foreground"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
          <span>
            <strong className="font-semibold text-risk-high">
              Simulated Critical ECG Finding — {activeFixture.suggestedTerritory}:
            </strong>{' '}
            This fixture models acute ischemic ST-elevation morphology for Stage 2 visualization only. In real clinical practice, suspected STEMI requires immediate 12-lead physician confirmation and emergency protocol activation.
          </span>
        </div>
      )}

      {/* Main 3-Zone Studio Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Center Waveform Canvas */}
        <div className="space-y-3 xl:col-span-8">
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={layoutMode}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setLayoutMode(v as LeadLayoutMode);
                  }}
                >
                  <SelectTrigger className="w-[155px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="precordial">Precordial (V1–V6)</SelectItem>
                    <SelectItem value="limb">Limb Leads</SelectItem>
                    <SelectItem value="all12">Full 12-Lead Stack</SelectItem>
                    <SelectItem value="focus_lead">Single Lead Focus</SelectItem>
                  </SelectContent>
                </Select>

                {layoutMode === 'focus_lead' && (
                  <Select
                    value={focusLead}
                    onValueChange={(v) => {
                      soundEngine.playSelect();
                      setFocusLead(v);
                    }}
                  >
                    <SelectTrigger className="w-[90px] h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {rawSignals.map((l) => (
                        <SelectItem key={l.leadName} value={l.leadName}>
                          {l.leadName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Select
                  value={filterMode}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setFilterMode(v as FilterMode);
                  }}
                >
                  <SelectTrigger className="w-[180px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diagnostic">Diagnostic (0.05–150 Hz)</SelectItem>
                    <SelectItem value="monitoring">Monitoring (0.5–40 Hz)</SelectItem>
                    <SelectItem value="raw">Raw Unfiltered</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={notchHz}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setNotchHz(v as 'off' | '50' | '60');
                  }}
                >
                  <SelectTrigger className="w-[110px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">60 Hz Notch</SelectItem>
                    <SelectItem value="50">50 Hz Notch</SelectItem>
                    <SelectItem value="off">Notch Off</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <Button
                  variant={isStreaming ? 'default' : 'outline'}
                  size="sm"
                  aria-pressed={isStreaming}
                  className="h-8 text-xs"
                  onClick={() => {
                    const next = !isStreaming;
                    soundEngine.playToggle(next);
                    setIsStreaming(next);
                    setStreamActive(true);
                  }}
                >
                  {isStreaming ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause Sweep
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-primary" />
                      Play Stream
                    </>
                  )}
                </Button>

                {streamActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => {
                      soundEngine.playSelect();
                      setIsStreaming(false);
                      setStreamActive(false);
                      setStreamOffsetSec(0);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Full {totalDurationSec.toFixed(0)}s
                  </Button>
                )}

                <span className="font-mono-tabular text-[11px] text-muted-foreground">
                  {streamActive
                    ? `Sweep ${streamOffsetSec.toFixed(1)}–${Math.min(totalDurationSec, streamOffsetSec + streamWindowWidthSec).toFixed(1)}s`
                    : `Full ${totalDurationSec.toFixed(1)}s`}
                </span>

                <div className="flex items-center gap-1.5">
                  <Switch id="rpeaks" checked={showRPeaks} onCheckedChange={setShowRPeaks} />
                  <Label htmlFor="rpeaks" className="cursor-pointer">R-Peaks</Label>
                </div>
                <div className="flex items-center gap-1.5">
                  <Switch id="gradcam" checked={showSaliency} onCheckedChange={setShowSaliency} />
                  <Label htmlFor="gradcam" className="cursor-pointer">1D Grad-CAM</Label>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-3">
              {/* Solid opaque telemetry canvas well framed cleanly inside frosted shell */}
              <div
                tabIndex={0}
                role="region"
                aria-label="Interactive ECG waveform canvas. Press Space to play or pause, Left or Right arrows to step sweep, C to toggle calipers, G to cycle gain, R to reset."
                onKeyDown={handleEcgKeyDown}
                className={cn(
                  'overflow-hidden rounded-xl border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  resolvedTheme === 'dark' ? 'bg-[#070b15]' : 'bg-white',
                )}
              >
                <LazyPlotlyEcg
                  leads={visibleLeads}
                  samplingRateHz={activeFixture.samplingRateHz}
                  gridStyle={gridStyle}
                  gainMmPerMv={gainMmPerMv}
                  showSaliency={showSaliency}
                  saliencyWeights={saliencyWeights}
                  showRPeaks={showRPeaks}
                  rPeakIndices={activeFixture.rPeakIndices}
                  caliperMode={caliperMode}
                  onCaliperMeasure={handleCaliper}
                  playbackWindowSec={
                    streamActive
                      ? [
                          streamOffsetSec,
                          Math.min(totalDurationSec, streamOffsetSec + streamWindowWidthSec),
                        ]
                      : null
                  }
                  playbackCursorSec={
                    streamActive
                      ? Math.min(totalDurationSec, streamOffsetSec + streamWindowWidthSec - 0.08)
                      : null
                  }
                  heightPx={layoutMode === 'all12' ? 620 : 440}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setGridStyle((g) => (g === 'clinical-slate' ? 'classic-pink' : 'clinical-slate'));
                    }}
                    className="cursor-pointer font-medium text-primary hover:underline"
                  >
                    Grid: {gridStyle === 'clinical-slate' ? 'Clinical Slate' : 'Classic Pink ECG Paper'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setGainMmPerMv((g) => (g === 10 ? 20 : g === 20 ? 5 : 10));
                    }}
                    className="cursor-pointer font-mono-tabular font-medium text-foreground hover:text-primary"
                  >
                    Gain: {gainMmPerMv} mm/mV
                  </button>
                </div>

                {caliperMode ? (
                  <span role="status" aria-live="polite" className="font-mono-tabular text-primary">
                    {lastCaliper
                      ? `Measured Δt = ${lastCaliper.deltaMs} ms (${Math.round(60000 / Math.max(100, lastCaliper.deltaMs))} bpm) • ΔV = ${lastCaliper.deltaMv} mV`
                      : 'Click two points on trace to measure interval Δt and ΔV'}
                  </span>
                ) : (
                  <span>Drag to pan • Scroll/box to zoom • Keys: Space play/pause, ←/→ step, C calipers, G gain, R reset</span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Diagnostic & Fiducial Inspector */}
        <div className="space-y-4 xl:col-span-4">
          <Card interactive soundOnHover>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="h-4 w-4 text-primary" />
                  5-Superclass Screening
                </CardTitle>
                <Badge variant="outline" className="font-mono-tabular text-[10px]">
                  STAGE 2 SIM
                </Badge>
              </div>
              <CardDescription>{activeFixture.suggestedTerritory}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {superclasses.map((cls) => {
                const prob = activeFixture.superclassProbs[cls];
                const isHigh = prob >= 0.5 && cls !== 'NORM';
                return (
                  <div key={cls} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-semibold">{cls}</span>
                      <span
                        className={cn(
                          'font-mono-tabular font-semibold',
                          isHigh ? 'text-risk-high' : 'text-foreground',
                        )}
                      >
                        <NumberFlow
                          value={Number((prob * 100).toFixed(1))}
                          format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                          suffix="%"
                        />
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                      <div
                        className={cn(
                          'h-full rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-out)]',
                          cls === 'NORM'
                            ? 'bg-risk-low'
                            : isHigh
                              ? 'bg-risk-high'
                              : 'bg-primary',
                        )}
                        style={{ width: `${Math.round(prob * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {activeFixture.aamiBeatCounts && (
                <div className="mt-3 rounded-xl border border-border bg-surface-elevated/60 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    ANSI/AAMI EC57 Beat Tally
                  </p>
                  <div className="mt-2 grid grid-cols-5 gap-1.5 text-center font-mono-tabular text-xs">
                    {Object.entries(activeFixture.aamiBeatCounts).map(([k, v]) => (
                      <div key={k} className="rounded-lg border border-border bg-surface-elevated/80 py-1.5">
                        <div className="text-[10px] text-muted-foreground">{k}</div>
                        <div className="font-semibold">{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card soundOnHover>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Waves className="h-4 w-4 text-telemetry-cyan" />
                Automated Fiducial Intervals
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5 font-mono-tabular text-xs">
              <div className="rounded-xl border border-border bg-surface-elevated/55 p-2.5">
                <span className="text-[10px] text-muted-foreground">Heart Rate</span>
                <p className="mt-0.5 text-sm font-semibold">
                  <NumberFlow value={activeFixture.intervals.heartRateBpm} suffix=" bpm" />
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface-elevated/55 p-2.5">
                <span className="text-[10px] text-muted-foreground">PR / QRS</span>
                <p className="mt-0.5 text-sm font-semibold">
                  {activeFixture.intervals.prMs ?? '—'} / {activeFixture.intervals.qrsMs} ms
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface-elevated/55 p-2.5">
                <span className="text-[10px] text-muted-foreground">QTc (Bazett)</span>
                <p
                  className={cn(
                    'mt-0.5 text-sm font-semibold',
                    activeFixture.intervals.qtcBazettMs >= 450 && 'text-risk-borderline',
                  )}
                >
                  <NumberFlow value={activeFixture.intervals.qtcBazettMs} suffix=" ms" />
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface-elevated/55 p-2.5">
                <span className="text-[10px] text-muted-foreground">HRV (SDNN / RMSSD)</span>
                <p className="mt-0.5 text-sm font-semibold">
                  {activeFixture.intervals.sdnnMs} / {activeFixture.intervals.rmssdMs}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-2.5 p-3.5 text-[11px] text-muted-foreground">
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                <strong className="text-foreground">Grad-CAM Guidance:</strong> Highlighted ST-T or QRS
                bands visualize model temporal attention in simulated inference and must be corroborated with
                12-lead morphology.
              </span>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}
