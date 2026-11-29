import { cn } from '@/lib/utils';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
  showSubtext?: boolean;
}

export function CardioSentinelIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-8 w-8 shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" className="fill-surface-elevated stroke-border-strong" strokeWidth="1.25" />
      <path
        d="M20 6.5L31.5 11.2V19.6C31.5 26.6 26.6 32.3 20 34.2C13.4 32.3 8.5 26.6 8.5 19.6V11.2L20 6.5Z"
        className="fill-card stroke-primary"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 20.5H15.1L17.1 16.2L19.6 25.6L22.5 13.5L24.5 22.1L26.2 20.5H29.5"
        className="stroke-telemetry-cyan"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22.5" cy="13.5" r="1.4" className="fill-primary" />
    </svg>
  );
}

export function CardioSentinelLogo({
  compact = false,
  className,
  showSubtext = true,
}: BrandLogoProps) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2 sm:gap-2.5 select-none', className)}>
      <CardioSentinelIcon className="h-7 w-7 sm:h-8 sm:w-8" />
      {!compact && (
        <div className="flex min-w-0 flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-[family-name:var(--font-display)] text-sm sm:text-[15px] font-bold tracking-tight text-foreground">
              CardioSentinel
            </span>
            <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold tracking-wider text-primary">
              AI
            </span>
          </div>
          {showSubtext && (
            <span className="mt-0.5 hidden text-[10px] font-medium tracking-wider text-muted-foreground uppercase sm:block">
              Cardiovascular Intelligence
            </span>
          )}
        </div>
      )}
    </div>
  );
}
