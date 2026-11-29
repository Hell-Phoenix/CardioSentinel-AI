import { useMemo } from 'react';
import NumberFlow from '@number-flow/react';
import { Monitor, Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { useTopbarActions } from '@/components/layout/ClinicalShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider, Switch } from '@/components/ui/controls';
import { Input, Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

export function SettingsPage() {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const compactTables = useAppStore((s) => s.compactTables);
  const setCompactTables = useAppStore((s) => s.setCompactTables);
  const units = useAppStore((s) => s.units);
  const setUnits = useAppStore((s) => s.setUnits);
  const ecgDefaults = useAppStore((s) => s.ecgDefaults);
  const updateEcgDefaults = useAppStore((s) => s.updateEcgDefaults);
  const mockLatencyMs = useAppStore((s) => s.mockLatencyMs);
  const setMockLatencyMs = useAppStore((s) => s.setMockLatencyMs);
  const apiBaseUrlPreview = useAppStore((s) => s.apiBaseUrlPreview);
  const setApiBaseUrlPreview = useAppStore((s) => s.setApiBaseUrlPreview);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const soundVolume = useAppStore((s) => s.soundVolume);
  const setSoundVolume = useAppStore((s) => s.setSoundVolume);
  const resetPreferences = useAppStore((s) => s.resetPreferences);
  const pushToast = useAppStore((s) => s.pushToast);

  const handleReset = () => {
    resetPreferences();
    soundEngine.playSelect();
    pushToast({
      title: 'Preferences Restored',
      description: 'Restored Liquid Telemetry Night theme, default acoustic chimes, and ECG calibration.',
      variant: 'success',
    });
  };

  const actions = useMemo(
    () => (
      <Button variant="outline" size="sm" onClick={handleReset}>
        <RotateCcw className="h-3.5 w-3.5" />
        Reset Defaults
      </Button>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useTopbarActions(actions);

  return (
    <PageTransition className="space-y-5">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Application Settings
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Configure CardioSentinel theme tokens, clinical measurement units, ECG paper calibration, and Stage 3 API readiness.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Theme &amp; Workspace Density</CardTitle>
            <CardDescription>
              Dark (&ldquo;Telemetry Slate&rdquo;) is primary; Light (&ldquo;Clinical Alabaster&rdquo;) stays fully synchronized across charts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'system', label: 'System', icon: Monitor },
              ].map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setTheme(opt.id as 'dark' | 'light' | 'system');
                    }}
                    className={cn(
                      'cs-press flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-3 text-xs font-medium transition-colors',
                      theme === opt.id
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-surface-elevated/45 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
              <div>
                <Label className="text-xs font-medium">Compact Clinical Tables</Label>
                <p className="text-[11px] text-muted-foreground">Reduce vertical padding in cohort registries.</p>
              </div>
              <Switch checked={compactTables} onCheckedChange={setCompactTables} />
            </div>

            <div className="space-y-1.5">
              <Label>Laboratory Measurement Units</Label>
              <Select value={units} onValueChange={(v) => setUnits(v as 'conventional' | 'si')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conventional">US Conventional (mg/dL, cm, kg)</SelectItem>
                  <SelectItem value="si">SI Metric (mmol/L, cm, kg)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">ECG Telemetry Defaults</CardTitle>
            <CardDescription>Default paper calibration and powerline filtering for ECG Studio.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Paper Speed</Label>
                <Select
                  value={String(ecgDefaults.paperSpeedMmPerSec)}
                  onValueChange={(v) => updateEcgDefaults({ paperSpeedMmPerSec: Number(v) as 25 | 50 })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25 mm/s (Standard)</SelectItem>
                    <SelectItem value="50">50 mm/s (Expanded)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Voltage Gain</Label>
                <Select
                  value={String(ecgDefaults.gainMmPerMv)}
                  onValueChange={(v) => updateEcgDefaults({ gainMmPerMv: Number(v) as 5 | 10 | 20 })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 mm/mV</SelectItem>
                    <SelectItem value="10">10 mm/mV (Standard)</SelectItem>
                    <SelectItem value="20">20 mm/mV</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Powerline Notch</Label>
                <Select
                  value={String(ecgDefaults.notchHz)}
                  onValueChange={(v) => updateEcgDefaults({ notchHz: Number(v) as 50 | 60 })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">60 Hz (North America)</SelectItem>
                    <SelectItem value="50">50 Hz (EU / Asia)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Default ECG Grid</Label>
                <Select
                  value={ecgDefaults.gridStyle}
                  onValueChange={(v) =>
                    updateEcgDefaults({ gridStyle: v as 'clinical-slate' | 'classic-pink' })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="clinical-slate">Clinical Telemetry Slate</SelectItem>
                    <SelectItem value="classic-pink">Classic Pink ECG Paper</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <SpatialGlassCard specularTone="cyan" soundOnHover className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-telemetry-cyan" />
                ) : (
                  <VolumeX className="h-4 w-4 text-muted-foreground" />
                )}
                Calming Acoustic Interaction Soundscape
              </CardTitle>
              <CardDescription className="mt-1">
                Zero-dependency Web Audio synthesizer tuned to soft pentatonic harmonic intervals for hover glints, switches, ECG caliper snaps, and clinical alerts.
              </CardDescription>
            </div>
            <Switch
              checked={soundEnabled}
              onCheckedChange={setSoundEnabled}
              aria-label="Enable calming clinical audio"
            />
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <Label>Chime Master Gain</Label>
                <span className="font-mono-tabular font-semibold">
                  <NumberFlow value={Math.round(soundVolume * 100)} suffix="%" />
                </span>
              </div>
              <Slider
                min={0.05}
                max={1}
                step={0.05}
                value={[soundVolume]}
                disabled={!soundEnabled}
                onValueChange={([v]) => {
                  setSoundVolume(v);
                  soundEngine.setConfig(soundEnabled, v);
                }}
              />
              <p className="text-[11px] text-muted-foreground">
                Keeps audio whisper-quiet by default to complement concentrated clinical workflows.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Audition Interaction Chimes</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!soundEnabled}
                  onClick={() => soundEngine.playHoverGlass()}
                >
                  Glass Glint
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!soundEnabled}
                  onClick={() => soundEngine.playSelect()}
                >
                  Selection
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!soundEnabled}
                  onClick={() => soundEngine.playCaliperSnap()}
                >
                  Caliper Snap
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!soundEnabled}
                  onClick={() => soundEngine.playSuccess()}
                >
                  Harmonic Confirm
                </Button>
              </div>
            </div>
          </CardContent>
        </SpatialGlassCard>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Stage 2 Simulation &amp; Stage 3 Backend Adapter</CardTitle>
            <CardDescription>
              Preview FastAPI target endpoint configuration (inactive until Stage 3 backend deployment).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="apiUrl">Planned FastAPI Base URL</Label>
              <Input
                id="apiUrl"
                value={apiBaseUrlPreview}
                onChange={(e) => setApiBaseUrlPreview(e.target.value)}
                className="font-mono-tabular"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Simulated Inference Latency</Label>
                <span className="font-mono-tabular font-semibold">
                  <NumberFlow value={mockLatencyMs} suffix=" ms" />
                </span>
              </div>
              <Slider
                min={0}
                max={800}
                step={20}
                value={[mockLatencyMs]}
                onValueChange={([v]) => setMockLatencyMs(v)}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
