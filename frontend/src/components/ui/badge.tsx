import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-primary/30 bg-primary/10 text-primary',
        secondary: 'border-border bg-surface-elevated text-secondary-foreground',
        outline: 'border-border text-muted-foreground bg-transparent',
        low: 'border-risk-low/30 bg-risk-low/12 text-risk-low',
        borderline: 'border-risk-borderline/30 bg-risk-borderline/12 text-risk-borderline',
        intermediate: 'border-risk-intermediate/30 bg-risk-intermediate/12 text-risk-intermediate',
        high: 'border-risk-high/35 bg-risk-high/12 text-risk-high',
        info: 'border-info/30 bg-info/12 text-info',
        telemetry: 'border-telemetry-cyan/30 bg-telemetry-cyan/10 text-telemetry-cyan',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
