import { useEffect, useRef, useState } from 'react';
import type { Config, Data, Layout } from 'plotly.js';
import { getPlotlyEcgTheme } from '@/config/theme';
import { useTheme } from '@/hooks/useTheme';
import type { EcgLeadSeries } from '@/types/clinical';

interface LazyPlotlyEcgProps {
  leads: EcgLeadSeries[];
  samplingRateHz: number;
  gridStyle: 'clinical-slate' | 'classic-pink';
  gainMmPerMv: number;
  showSaliency?: boolean;
  saliencyWeights?: number[];
  showRPeaks?: boolean;
  rPeakIndices?: number[];
  caliperMode?: boolean;
  onCaliperMeasure?: (deltaMs: number, deltaMv: number) => void;
  playbackWindowSec?: [number, number] | null;
  playbackCursorSec?: number | null;
  heightPx?: number;
}

type PlotlyModule = {
  react: (
    el: HTMLElement,
    data: Data[],
    layout: Partial<Layout>,
    config?: Partial<Config>,
  ) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
  Plots?: {
    resize: (el: HTMLElement) => void;
  };
};

export function LazyPlotlyEcg({
  leads,
  samplingRateHz,
  gridStyle,
  gainMmPerMv,
  showSaliency = false,
  saliencyWeights,
  showRPeaks = true,
  rPeakIndices = [],
  caliperMode = false,
  onCaliperMeasure,
  playbackWindowSec = null,
  playbackCursorSec = null,
  heightPx = 420,
}: LazyPlotlyEcgProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const firstPointRef = useRef<{ x: number; y: number } | null>(null);
  const plotlyRef = useRef<PlotlyModule | null>(null);
  const lastSignatureRef = useRef<string>('');
  const [loaded, setLoaded] = useState(false);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    let active = true;
    const containerEl = containerRef.current;
    import('plotly.js-dist-min').then((mod) => {
      if (!active) return;
      const resolved = ((mod as { default?: unknown }).default ?? mod) as unknown as PlotlyModule;
      plotlyRef.current = resolved;
      setLoaded(true);
    });
    return () => {
      active = false;
      if (containerEl && plotlyRef.current) {
        plotlyRef.current.purge(containerEl);
      }
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    const Plotly = plotlyRef.current;
    if (!loaded || !el || !Plotly || leads.length === 0) return;

    const signature = `${leads.map((l) => l.leadName).join('|')}:${leads[0]?.samplesMv.length ?? 0}:${String(showSaliency)}:${heightPx}`;
    if (lastSignatureRef.current && lastSignatureRef.current !== signature) {
      Plotly.purge(el);
    }
    lastSignatureRef.current = signature;

    const theme = getPlotlyEcgTheme(resolvedTheme, gridStyle);
    const scaleFactor = gainMmPerMv / 10;
    const leadSpacing = 2.6;
    const xValues = leads[0].samplesMv.map((_, i) => Number((i / samplingRateHz).toFixed(4)));

    const traces: Data[] = [];

    if (showSaliency && saliencyWeights && saliencyWeights.length > 0) {
      const yBins =
        leads.length === 1
          ? [-leadSpacing * 0.48, leadSpacing * 0.48]
          : leads.map((_, idx) => (leads.length - 1 - idx) * leadSpacing);
      const zMatrix =
        leads.length === 1 ? [saliencyWeights, saliencyWeights] : leads.map(() => saliencyWeights);
      traces.push({
        type: 'heatmap',
        x: xValues,
        y: yBins,
        z: zMatrix,
        colorscale: [
          [0, 'rgba(244, 63, 94, 0.0)'],
          [0.45, 'rgba(245, 158, 11, 0.16)'],
          [1, 'rgba(244, 63, 94, 0.42)'],
        ],
        showscale: false,
        hoverinfo: 'skip',
        zsmooth: 'best',
      });
    }

    leads.forEach((lead, idx) => {
      const offset = (leads.length - 1 - idx) * leadSpacing;
      const yScaled = lead.samplesMv.map((v) => v * scaleFactor + offset);
      traces.push({
        type: 'scattergl',
        mode: 'lines',
        name: lead.leadName,
        x: xValues,
        y: yScaled,
        line: {
          color: theme.traceColor,
          width: 1.4,
        },
        hovertemplate: `Lead ${lead.leadName}<br>t = %{x:.3f} s<br>V = %{customdata:.3f} mV<extra></extra>`,
        customdata: lead.samplesMv,
      });

      if (showRPeaks && idx === 0 && rPeakIndices.length > 0) {
        const validIdx = rPeakIndices.filter((p) => p < lead.samplesMv.length);
        traces.push({
          type: 'scattergl',
          mode: 'markers',
          name: 'R-Peaks',
          x: validIdx.map((p) => xValues[p]),
          y: validIdx.map((p) => lead.samplesMv[p] * scaleFactor + offset + 0.25),
          marker: {
            color: '#14b8a6',
            size: 6,
            symbol: 'triangle-down',
          },
          hoverinfo: 'skip',
        });
      }
    });

    const yMax = Math.max(1.4, (leads.length - 1) * leadSpacing + 1.4);
    const layout: Partial<Layout> = {
      autosize: false,
      height: heightPx,
      paper_bgcolor: theme.paperBg,
      plot_bgcolor: theme.plotBg,
      margin: { l: 48, r: 16, t: 16, b: 36 },
      showlegend: false,
      dragmode: caliperMode ? false : 'pan',
      shapes:
        playbackCursorSec !== null && playbackCursorSec !== undefined
          ? [
              {
                type: 'line',
                x0: playbackCursorSec,
                x1: playbackCursorSec,
                y0: 0,
                y1: 1,
                xref: 'x',
                yref: 'paper',
                line: {
                  color: 'rgba(20, 184, 166, 0.85)',
                  width: 1.5,
                  dash: 'dot',
                },
              },
            ]
          : [],
      xaxis: {
        title: { text: 'Time (seconds)', font: { size: 11, color: theme.textColor } },
        autorange: !playbackWindowSec,
        range: playbackWindowSec ?? undefined,
        dtick: 0.2,
        gridcolor: theme.gridMajor,
        minor: { dtick: 0.04, showgrid: true, gridcolor: theme.gridMinor },
        zeroline: false,
        tickfont: { size: 10, color: theme.textColor },
      },
      yaxis: {
        autorange: false,
        range: [-1.4, yMax],
        tickmode: 'array',
        tickvals: leads.map((_, idx) => (leads.length - 1 - idx) * leadSpacing),
        ticktext: leads.map((l) => l.leadName),
        gridcolor: theme.gridMajor,
        minor: { dtick: 0.5, showgrid: true, gridcolor: theme.gridMinor },
        zeroline: false,
        tickfont: { size: 11, color: theme.textColor },
      },
    };

    const config: Partial<Config> = {
      responsive: true,
      displayModeBar: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
    };

    Plotly.react(el, traces, layout, config);

    const htmlEl = el as unknown as {
      on?: (ev: string, cb: (data: { points?: Array<{ x: number; y: number }> }) => void) => void;
      removeAllListeners?: (ev: string) => void;
    };

    if (htmlEl.removeAllListeners) {
      htmlEl.removeAllListeners('plotly_click');
    }
    if (caliperMode && htmlEl.on && onCaliperMeasure) {
      htmlEl.on('plotly_click', (evData) => {
        const pt = evData.points?.[0];
        if (!pt) return;
        if (!firstPointRef.current) {
          firstPointRef.current = { x: pt.x, y: pt.y };
        } else {
          const deltaMs = Math.abs(pt.x - firstPointRef.current.x) * 1000;
          const deltaMv = Math.abs(pt.y - firstPointRef.current.y);
          firstPointRef.current = null;
          onCaliperMeasure(Number(deltaMs.toFixed(1)), Number(deltaMv.toFixed(3)));
        }
      });
    } else {
      firstPointRef.current = null;
    }
  }, [
    loaded,
    leads,
    samplingRateHz,
    resolvedTheme,
    gridStyle,
    gainMmPerMv,
    showSaliency,
    saliencyWeights,
    showRPeaks,
    rPeakIndices,
    caliperMode,
    onCaliperMeasure,
    playbackWindowSec,
    playbackCursorSec,
    heightPx,
  ]);

  useEffect(() => {
    const el = containerRef.current;
    if (!loaded || !el) return;
    const ro = new ResizeObserver(() => {
      if (plotlyRef.current?.Plots?.resize && el.clientWidth > 0) {
        plotlyRef.current.Plots.resize(el);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [loaded]);

  if (!loaded) {
    return (
      <div
        style={{ height: heightPx }}
        className="flex items-center justify-center rounded-lg border border-border bg-card text-xs text-muted-foreground ecg-paper-grid"
      >
        Initializing WebGL ECG Telemetry Engine...
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive WebGL ECG waveform viewport"
      style={{ height: heightPx, minHeight: heightPx }}
      className="w-full overflow-hidden rounded-lg border border-border"
    />
  );
}
