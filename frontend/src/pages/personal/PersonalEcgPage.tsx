import { useEffect, useMemo, useState } from 'react';
import NumberFlow from '@number-flow/react';
import {
  Activity,
  BookOpen,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { LazyPlotlyEcg } from '@/components/charts/LazyPlotlyEcg';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { IndividualSafetyMatrixCard } from '@/components/personal/IndividualSafetyMatrixCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';
import type { PersonalEcgSignalQuality } from '@/types/personal';

export function PersonalEcgPage() {
  const { resolvedTheme } = useTheme();
  const pushToast = useAppStore((s) => s.pushToast);
  const recordings = usePersonalHealthStore((s) => s.ecgRecordings);
  const addEcgRecording = usePersonalHealthStore((s) => s.addEcgRecording);

  const [selectedId, setSelectedId] = useState(recordings[0]?.id ?? '');
  const activeRecording =
    recordings.find((r) => r.id === selectedId) ?? recordings[0];

  const [isPlaying, setIsPlaying] = useState(false);
  const [windowActive, setWindowActive] = useState(false);
  const [offsetSec, setOffsetSec] = useState(0);

  const totalSec = useMemo(
    () =>
      activeRecording
        ? Math.max(1, activeRecording.samplesMv.length / activeRecording.samplingRateHz)
        : 6,
    [activeRecording],
  );
  const sweepWidth = Math.min(3.0, totalSec);

  useEffect(() => {
    if (!isPlaying) return;
    const maxOff = Math.max(0.2, totalSec - sweepWidth);
    const id = window.setInterval(() => {
      setOffsetSec((prev) => {
        const next = prev + 0.14;
        return next >= maxOff ? 0 : Number(next.toFixed(2));
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [isPlaying, totalSec, sweepWidth]);

  const handleUploadCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      soundEngine.playAlert();
      pushToast({
        title: 'CSV Format Expected',
        description: 'Please upload a .csv rhythm export (single or multi-column mV samples).',
        variant: 'destructive',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const lines = String(reader.result ?? '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length < 30) {
          throw new Error('File must include at least 30 sample rows to render a personal trace.');
        }
        const values = lines
          .slice(1, 2501)
          .map((line) => Number(line.split(',')[0]?.trim()))
          .filter((n) => Number.isFinite(n));
        if (values.length < 25) {
          throw new Error('First column did not contain valid numeric millivolt samples.');
        }
        const range = Math.max(...values) - Math.min(...values);
        const quality: PersonalEcgSignalQuality =
          range < 0.02 || Math.max(...values.map(Math.abs)) > 8
            ? 'Noisy Baseline'
            : 'Clean Contact';

        const created = addEcgRecording({
          title: `Uploaded Strip (${file.name})`,
          sourceDeviceLabel: 'User CSV Upload (Browser Local)',
          recordedAtIso: new Date().toISOString(),
          durationSec: Number((values.length / 250).toFixed(1)),
          samplingRateHz: 250,
          heartRateBpm: 68,
          signalQuality: quality,
          summaryClassification: 'Custom CSV Strip',
          educationalExplanation:
            quality === 'Clean Contact'
              ? 'Uploaded trace rendered locally. Single-lead CSV uploads show waveform timing only and are not clinically interpreted.'
              : 'Signal showed very low variation or high amplitude spikes; check electrode/sensor contact and units (mV expected).',
          leadName: 'Uploaded Lead',
          samplesMv: values,
        });
        setSelectedId(created.id);
        setIsPlaying(false);
        setWindowActive(false);
        setOffsetSec(0);
        soundEngine.playSuccess();
        pushToast({
          title: 'Personal ECG Strip Added',
          description: `Loaded ${values.length} samples locally from ${file.name}.`,
          variant: 'success',
        });
      } catch (err) {
        soundEngine.playAlert();
        pushToast({
          title: 'Could Not Load ECG File',
          description: err instanceof Error ? err.message : 'Unable to parse CSV samples.',
          variant: 'destructive',
        });
      }
    };
    reader.readAsText(file);
  };

  if (!activeRecording) return null;

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Personal ECG Monitoring
            </h1>
            <Badge variant="telemetry" className="text-[10px]">
              1-LEAD EDUCATIONAL VIEWER
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Review simulated wearable strips, upload personal CSV recordings locally, and learn what rhythm summaries can—and cannot—tell you.
          </p>
        </div>

        <label className="glass-pill cs-press inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-border px-3.5 text-xs font-medium text-foreground hover:border-border-strong">
          <Upload className="h-3.5 w-3.5 text-primary" />
          Upload ECG CSV
          <input type="file" accept=".csv" onChange={handleUploadCsv} className="hidden" />
        </label>
      </div>

      {/* Explicit Heart Attack Distinction Callout (Requirement 4) */}
      <div
        role="note"
        className="glass-surface flex items-start gap-3 rounded-2xl border-risk-borderline/45 bg-risk-borderline/10 p-4 text-xs text-foreground"
      >
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-risk-borderline" />
        <div className="space-y-1">
          <p className="font-semibold">
            Important: Rhythm Screening Is NOT a Heart Attack Test
          </p>
          <p className="leading-relaxed text-muted-foreground">
            Portable 1-lead or resting personal ECG traces primarily check heartbeat rate and rhythm regularity (such as sinus rhythm vs. occasional early beats). They <strong className="text-foreground">cannot detect blocked arteries or rule out a heart attack</strong>. If you ever feel chest pressure, pain spreading to arm/jaw, shortness of breath, cold sweats, or dizziness, seek emergency medical services immediately regardless of what an ECG strip shows.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main Waveform Card */}
        <div className="space-y-4 lg:col-span-8">
          <Card className="personal-sanctuary-card">
            <CardHeader className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Activity className="h-4 w-4 text-telemetry-cyan" />
                  {activeRecording.title}
                </CardTitle>
                <CardDescription>
                  {activeRecording.sourceDeviceLabel} •{' '}
                  {new Date(activeRecording.recordedAtIso).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={isPlaying ? 'default' : 'outline'}
                  size="sm"
                  aria-pressed={isPlaying}
                  className="h-8 text-xs"
                  onClick={() => {
                    const next = !isPlaying;
                    soundEngine.playToggle(next);
                    setIsPlaying(next);
                    setWindowActive(true);
                  }}
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 text-primary" />}
                  {isPlaying ? 'Pause Sweep' : 'Play Trace'}
                </Button>
                {windowActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => {
                      soundEngine.playSelect();
                      setIsPlaying(false);
                      setWindowActive(false);
                      setOffsetSec(0);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Full Strip
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="p-3.5">
              <div
                tabIndex={0}
                role="region"
                aria-label="Personal 1-lead ECG trace viewer. Press Space to play or pause, Left or Right arrows to step, R for full strip."
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.code === 'Space') {
                    e.preventDefault();
                    setIsPlaying((prev) => {
                      const next = !prev;
                      soundEngine.playToggle(next);
                      return next;
                    });
                    setWindowActive(true);
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    soundEngine.playTap();
                    setWindowActive(true);
                    setOffsetSec((prev) =>
                      Math.min(Math.max(0, totalSec - sweepWidth), Number((prev + 0.5).toFixed(2))),
                    );
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    soundEngine.playTap();
                    setWindowActive(true);
                    setOffsetSec((prev) => Math.max(0, Number((prev - 0.5).toFixed(2))));
                  } else if (e.key === 'r' || e.key === 'R') {
                    e.preventDefault();
                    soundEngine.playSelect();
                    setIsPlaying(false);
                    setWindowActive(false);
                    setOffsetSec(0);
                  }
                }}
                className={cn(
                  'overflow-hidden rounded-2xl border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  resolvedTheme === 'dark' ? 'bg-[#070b15]' : 'bg-white',
                )}
              >
                <LazyPlotlyEcg
                  leads={[{ leadName: activeRecording.leadName, samplesMv: activeRecording.samplesMv }]}
                  samplingRateHz={activeRecording.samplingRateHz}
                  gridStyle="classic-pink"
                  gainMmPerMv={10}
                  showRPeaks={false}
                  showSaliency={false}
                  playbackWindowSec={
                    windowActive
                      ? [offsetSec, Math.min(totalSec, offsetSec + sweepWidth)]
                      : null
                  }
                  playbackCursorSec={
                    windowActive
                      ? Math.min(totalSec, offsetSec + sweepWidth - 0.08)
                      : null
                  }
                  heightPx={290}
                />
              </div>

              <p className="mt-2 text-[11px] text-muted-foreground">
                Keyboard controls: <kbd className="rounded border border-border px-1 font-mono-tabular text-[10px]">Space</kbd> play/pause • <kbd className="rounded border border-border px-1 font-mono-tabular text-[10px]">←</kbd>/<kbd className="rounded border border-border px-1 font-mono-tabular text-[10px]">→</kbd> step • <kbd className="rounded border border-border px-1 font-mono-tabular text-[10px]">R</kbd> full strip
              </p>

              {/* Plain-English Interpretation Box */}
              <div className="mt-3 rounded-2xl border border-border bg-surface-elevated/55 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Rhythm Summary: {activeRecording.summaryClassification}
                  </span>
                  <Badge
                    variant={
                      activeRecording.signalQuality === 'Clean Contact'
                        ? 'low'
                        : 'borderline'
                    }
                    className="text-[10px]"
                  >
                    Signal: {activeRecording.signalQuality}
                  </Badge>
                </div>
                <p className="mt-1.5 leading-relaxed text-muted-foreground">
                  {activeRecording.educationalExplanation}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Educational Explainability Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Card className="personal-sanctuary-card">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-semibold">
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  Understanding Each Heartbeat Wave
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
                The small bump (<strong>P-wave</strong>) marks the upper chambers preparing to pump, the tall spike (<strong>R-peak</strong>) marks the main pumping squeeze, and the recovery wave (<strong>T-wave</strong>) resets the heart muscle for the next beat.
              </CardContent>
            </Card>
            <Card className="personal-sanctuary-card">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-semibold">
                  <HeartPulse className="h-3.5 w-3.5 text-[var(--personal-rose)]" />
                  Supported Demo Patterns
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
                Educational patterns cover Regular Sinus Rhythm, Baseline Motion Artifact, and Sample Occasional Extra Beats. Complex chest pain or persistent irregularity warrants a clinical 12-lead ECG.
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right: Metrics + Recording History List */}
        <div className="space-y-4 lg:col-span-4">
          <SpatialGlassCard specularTone="cyan" className="p-4">
            <div className="grid grid-cols-2 gap-3 font-mono-tabular">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Average Rate
                </span>
                <p className="mt-0.5 text-2xl font-semibold text-foreground">
                  <NumberFlow value={activeRecording.heartRateBpm} suffix=" bpm" />
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Signal Quality
                </span>
                <p className="mt-1 text-xs font-semibold text-primary">
                  {activeRecording.signalQuality}
                </p>
              </div>
            </div>
          </SpatialGlassCard>

          <Card className="personal-sanctuary-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Your ECG Recording History</CardTitle>
              <CardDescription>Select any recording to inspect its trace and explanation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {recordings.map((rec) => {
                const selected = rec.id === activeRecording.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setSelectedId(rec.id);
                      setIsPlaying(false);
                      setWindowActive(false);
                      setOffsetSec(0);
                    }}
                    className={cn(
                      'cs-press flex w-full cursor-pointer flex-col gap-1 rounded-2xl border p-3 text-left transition-colors',
                      selected
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-surface-elevated/45 hover:border-border-strong',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-foreground">{rec.title}</span>
                      <span className="shrink-0 font-mono-tabular text-xs font-medium text-primary">
                        {rec.heartRateBpm} bpm
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>{rec.summaryClassification}</span>
                      <span>
                        {new Date(rec.recordedAtIso).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      <IndividualSafetyMatrixCard />
    </PageTransition>
  );
}
