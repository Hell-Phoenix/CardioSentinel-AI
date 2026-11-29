import * as React from 'react';
import { useReducedMotion } from 'framer-motion';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  soundOnHover?: boolean;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      interactive = true,
      soundOnHover = false,
      children,
      onPointerEnter,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    ref,
  ) => {
    const localRef = React.useRef<HTMLDivElement | null>(null);
    const glintRef = React.useRef<HTMLSpanElement | null>(null);
    const rimRef = React.useRef<HTMLSpanElement | null>(null);
    const shouldReduce = useReducedMotion();

    const setMergedRef = React.useCallback(
      (node: HTMLDivElement | null) => {
        localRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const handleEnter = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && interactive) {
        if (soundOnHover) soundEngine.playHoverGlass();
        if (!shouldReduce) {
          if (glintRef.current) glintRef.current.style.opacity = '1';
          if (rimRef.current) rimRef.current.style.opacity = '1';
        }
      }
      onPointerEnter?.(e);
    };

    const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!shouldReduce && e.pointerType === 'mouse' && interactive && localRef.current) {
        const rect = localRef.current.getBoundingClientRect();
        if (glintRef.current) {
          const x = e.clientX - rect.left - 115;
          const y = e.clientY - rect.top - 115;
          glintRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        }
        if (rimRef.current) {
          const rx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 18;
          rimRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, 0, 0)`;
        }
      }
      onPointerMove?.(e);
    };

    const handleLeave = (e: React.PointerEvent<HTMLDivElement>) => {
      if (glintRef.current) glintRef.current.style.opacity = '0';
      if (rimRef.current) rimRef.current.style.opacity = '0';
      onPointerLeave?.(e);
    };

    return (
      <div
        ref={setMergedRef}
        onPointerEnter={handleEnter}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className={cn(
          'glass-surface relative overflow-hidden rounded-2xl text-card-foreground',
          interactive && 'transition-[border-color] duration-200 hover:border-border-strong',
          className,
        )}
        {...props}
      >
        {/* GPU-composited pointer specular glint (zero React re-renders, zero parent CSS vars) */}
        <span
          ref={glintRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-[230px] w-[230px] rounded-full opacity-0 transition-opacity duration-200"
          style={{
            background:
              'radial-gradient(230px circle at center, rgba(20, 184, 166, 0.14), rgba(56, 189, 248, 0.04) 55%, transparent 74%)',
          }}
        />
        <span
          ref={rimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px opacity-0 transition-opacity duration-200"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)',
          }}
        />
        <div className="relative z-10">{children}</div>
      </div>
    );
  },
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col space-y-1 p-5', className)} {...props} />
  ),
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn(
        'font-[family-name:var(--font-display)] text-base font-semibold leading-snug tracking-[-0.015em]',
        className,
      )}
      {...props}
    />
  ),
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-xs leading-relaxed text-muted-foreground', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-5 pt-0', className)} {...props} />
  ),
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center p-5 pt-0', className)} {...props} />
  ),
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
