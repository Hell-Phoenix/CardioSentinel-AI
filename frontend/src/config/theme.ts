export type ResolvedTheme = 'dark' | 'light';
export type ThemePreference = 'dark' | 'light' | 'system';

export interface DesignSystemPalette {
  background: string;
  card: string;
  cardSolid: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textMuted: string;
  primary: string;
  info: string;
  ecgTrace: string;
  ecgGridMajor: string;
  ecgGridMinor: string;
  risk: {
    low: string;
    borderline: string;
    intermediate: string;
    high: string;
  };
  charts: [string, string, string, string, string];
}

export const THEME_PALETTES: Record<ResolvedTheme, DesignSystemPalette> = {
  dark: {
    background: '#050912',
    card: '#0c1323',
    cardSolid: '#0b1120',
    surfaceElevated: '#151f36',
    border: 'rgba(148, 163, 184, 0.16)',
    borderStrong: 'rgba(148, 163, 184, 0.28)',
    textPrimary: '#f8fafc',
    textMuted: '#b0bfd4',
    primary: '#14b8a6',
    info: '#38bdf8',
    ecgTrace: '#22d3ee',
    ecgGridMajor: 'rgba(51, 65, 85, 0.72)',
    ecgGridMinor: 'rgba(30, 41, 59, 0.55)',
    risk: {
      low: '#10b981',
      borderline: '#f59e0b',
      intermediate: '#fb923c',
      high: '#ef4444',
    },
    charts: ['#14b8a6', '#38bdf8', '#f59e0b', '#ef4444', '#818cf8'],
  },
  light: {
    background: '#eef2f7',
    card: '#ffffff',
    cardSolid: '#ffffff',
    surfaceElevated: '#f1f5f9',
    border: 'rgba(15, 23, 42, 0.10)',
    borderStrong: 'rgba(15, 23, 42, 0.20)',
    textPrimary: '#0f172a',
    textMuted: '#334155',
    primary: '#0f766e',
    info: '#2563eb',
    ecgTrace: '#0f172a',
    ecgGridMajor: 'rgba(239, 68, 68, 0.24)',
    ecgGridMinor: 'rgba(239, 68, 68, 0.10)',
    risk: {
      low: '#059669',
      borderline: '#d97706',
      intermediate: '#ea580c',
      high: '#dc2626',
    },
    charts: ['#0f766e', '#2563eb', '#d97706', '#dc2626', '#6366f1'],
  },
};

export const DESIGN_TOKENS_REFERENCE = {
  brandName: 'CardioSentinel AI',
  direction: 'Liquid Glass Spatial',
  typography: {
    display: 'Plus Jakarta Sans',
    sans: 'Inter',
    mono: 'JetBrains Mono',
  },
  spacingScalePx: [4, 8, 12, 16, 20, 24, 32, 40, 48],
  radiiPx: { sm: 8, md: 12, lg: 16, xl: 22 },
  motion: {
    pageTransitionSec: 0.2,
    cardStaggerSec: 0.04,
    ease: [0.23, 1, 0.32, 1] as const,
  },
};

export function getPlotlyEcgTheme(
  resolvedTheme: ResolvedTheme,
  gridStyle: 'clinical-slate' | 'classic-pink' = 'clinical-slate',
) {
  const p = THEME_PALETTES[resolvedTheme];
  const usePinkGrid = gridStyle === 'classic-pink';

  return {
    paperBg: p.cardSolid,
    plotBg: resolvedTheme === 'dark' ? '#070b15' : usePinkGrid ? '#fffafa' : '#ffffff',
    traceColor: usePinkGrid && resolvedTheme === 'light' ? '#111827' : p.ecgTrace,
    gridMajor: usePinkGrid
      ? resolvedTheme === 'dark'
        ? 'rgba(244, 63, 94, 0.25)'
        : 'rgba(239, 68, 68, 0.28)'
      : p.ecgGridMajor,
    gridMinor: usePinkGrid
      ? resolvedTheme === 'dark'
        ? 'rgba(244, 63, 94, 0.10)'
        : 'rgba(239, 68, 68, 0.12)'
      : p.ecgGridMinor,
    textColor: p.textMuted,
    axisLineColor: p.borderStrong,
  };
}
