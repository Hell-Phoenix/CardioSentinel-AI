import type { ReactNode } from 'react';
import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import {
  AlertTriangle,
  FlaskConical,
  Inbox,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/overlays';
import { cn } from '@/lib/utils';
import type { DataFixtureMode } from '@/stores/useAppStore';
import type { RiskTier } from '@/types/clinical';

export function useDataFixtureMode(): [DataFixtureMode, (mode: DataFixtureMode) => void] {
  const location = useLocation();
  const navigate = useNavigate();
  const q = new URLSearchParams(location.search).get('data');
  const mode: DataFixtureMode = q === 'worst' || q === 'empty' ? q : 'demo';

  const setMode = useCallback(
    (next: DataFixtureMode) => {
      const params = new URLSearchParams(location.search);
      if (next === 'demo') params.delete('data');
      else params.set('data', next);
      const qs = params.toString();
      navigate(`${location.pathname}${qs ? `?${qs}` : ''}`, { replace: true });
    },
    [location.pathname, location.search, navigate],
  );

  return [mode, setMode];
}

export function RiskTierBadge({ tier }: { tier: RiskTier }) {
  const labelMap: Record<RiskTier, string> = {
    low: 'Low Risk (<5%)',
    borderline: 'Borderline (5–7.4%)',
    intermediate: 'Intermediate (7.5–19.9%)',
    high: 'High Risk (≥20%)',
  };
  return (
    <Badge variant={tier} className="shrink-0 whitespace-nowrap font-mono-tabular">
      <span
        className={cn(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          tier === 'low' && 'bg-risk-low',
          tier === 'borderline' && 'bg-risk-borderline',
          tier === 'intermediate' && 'bg-risk-intermediate',
          tier === 'high' && 'bg-risk-high',
        )}
      />
      {labelMap[tier]}
    </Badge>
  );
}

export function ResearchDisclaimerBanner({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useDataFixtureMode();

  return (
    <div
      role="status"
      className={cn(
        'glass-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-xs text-muted-foreground',
        compact && 'py-1.5 text-[11px]',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate vibrancy-label">
          <strong className="font-semibold text-foreground">Research Prototype Mode:</strong>{' '}
          Stage 2 simulated clinical telemetry &amp; deterministic baseline scoring. Not cleared for medical diagnosis.
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {import.meta.env.DEV && (
          <div
            role="group"
            aria-label="Fixture stress mode"
            className="glass-pill inline-flex items-center rounded-lg border border-border p-0.5 text-[10px]"
          >
            {(['demo', 'worst', 'empty'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  'cursor-pointer rounded-md px-2 py-0.5 font-medium capitalize transition-colors',
                  mode === m
                    ? 'bg-card-solid text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {m === 'worst' ? 'Worst case' : m}
              </button>
            ))}
          </div>
        )}
        <Badge variant="outline" className="hidden shrink-0 font-mono-tabular text-[10px] sm:inline-flex">
          NON-SaMD
        </Badge>
      </div>
    </div>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  numericValue?: number;
  suffix?: string;
  sublabel?: string;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  icon?: ReactNode;
  className?: string;
}

export function MetricCard({
  label,
  value,
  numericValue,
  suffix = '',
  sublabel,
  delta,
  deltaTone = 'neutral',
  icon,
  className,
}: MetricCardProps) {
  return (
    <Card soundOnHover className={cn('cs-hover-lift', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="vibrancy-label text-[11px] uppercase leading-snug tracking-wider text-muted-foreground">
            {label}
          </span>
          {icon && (
            <div className="glass-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border text-primary">
              {icon}
            </div>
          )}
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="font-mono-tabular text-2xl font-semibold tracking-tight text-foreground">
            {numericValue !== undefined ? (
              <NumberFlow value={numericValue} suffix={suffix} />
            ) : (
              value
            )}
          </span>
          {delta && (
            <span
              className={cn(
                'shrink-0 font-mono-tabular text-xs font-medium',
                deltaTone === 'positive' && 'text-risk-low',
                deltaTone === 'negative' && 'text-risk-high',
                deltaTone === 'neutral' && 'text-muted-foreground',
              )}
            >
              {delta}
            </span>
          )}
        </div>
        {sublabel && <p className="mt-1.5 text-xs text-muted-foreground">{sublabel}</p>}
      </CardContent>
    </Card>
  );
}

export function LoadingCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Card interactive={false}>
      <CardContent className="space-y-3 p-5">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-8 w-1/2" />
        {Array.from({ length: rows }).map((_, idx) => (
          <Skeleton key={idx} className="h-3.5 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="glass-surface flex flex-col items-center justify-center rounded-2xl border-dashed px-6 py-10 text-center">
      <div className="glass-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h4 className="mt-3.5 font-[family-name:var(--font-display)] text-sm font-semibold text-foreground">
        {title}
      </h4>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Telemetry Processing Error',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="glass-surface flex flex-col items-start justify-between gap-4 rounded-2xl border-risk-high/40 bg-risk-high/10 p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-risk-high" />
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          <p className="mt-1 text-xs text-muted-foreground break-words">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

export function SignalWarningBanner({ text }: { text: string }) {
  return (
    <div className="glass-surface flex items-center gap-2.5 rounded-xl border-risk-borderline/40 bg-risk-borderline/10 px-3.5 py-2 text-xs text-foreground">
      <AlertTriangle className="h-4 w-4 shrink-0 text-risk-borderline" />
      <span>{text}</span>
    </div>
  );
}
