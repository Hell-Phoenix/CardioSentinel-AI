import * as React from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';

/* ==========================================================================
   Base UI Menu (DropdownMenu API parity + origin-aware Liquid Glass motion)
   ========================================================================== */
const DropdownMenu = BaseMenu.Root;

function DropdownMenuTrigger({
  asChild,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof BaseMenu.Trigger> & { asChild?: boolean }) {
  if (asChild && React.isValidElement(children)) {
    return <BaseMenu.Trigger render={children} {...props} />;
  }
  return <BaseMenu.Trigger {...props}>{children}</BaseMenu.Trigger>;
}

function DropdownMenuLabel({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('px-2.5 py-1.5 text-xs font-semibold text-foreground', className)}
      {...props}
    />
  );
}

function DropdownMenuSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />;
}

interface DropdownMenuContentProps extends React.HTMLAttributes<HTMLDivElement> {
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom' | 'left' | 'right';
  sideOffset?: number;
}

const DropdownMenuContent = React.forwardRef<HTMLDivElement, DropdownMenuContentProps>(
  ({ className, align = 'end', side = 'bottom', sideOffset = 8, children, ...props }, ref) => (
    <BaseMenu.Portal>
      <BaseMenu.Positioner align={align} side={side} sideOffset={sideOffset} className="z-50">
        <BaseMenu.Popup
          ref={ref}
          className={cn(
            'cs-origin-popover glass-popover min-w-[12.5rem] overflow-hidden rounded-xl p-1.5 text-popover-foreground outline-none',
            className,
          )}
          {...props}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  ),
);
DropdownMenuContent.displayName = 'DropdownMenuContent';

interface DropdownMenuItemProps extends Omit<React.ComponentPropsWithoutRef<typeof BaseMenu.Item>, 'onSelect'> {
  onSelect?: () => void;
}

const DropdownMenuItem = React.forwardRef<HTMLDivElement, DropdownMenuItemProps>(
  ({ className, onSelect, onClick, ...props }, ref) => (
    <BaseMenu.Item
      ref={ref}
      onClick={(e) => {
        soundEngine.playSelect();
        onSelect?.();
        onClick?.(e);
      }}
      className={cn(
        'cs-press relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs outline-none transition-colors data-[highlighted]:bg-surface-elevated data-[highlighted]:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
DropdownMenuItem.displayName = 'DropdownMenuItem';

/* ==========================================================================
   Base UI Tooltip (origin-aware + data-instant subsequent hover skip)
   ========================================================================== */
function TooltipProvider({
  delayDuration = 220,
  children,
}: {
  delayDuration?: number;
  children: React.ReactNode;
}) {
  return (
    <BaseTooltip.Provider delay={delayDuration} timeout={400}>
      {children}
    </BaseTooltip.Provider>
  );
}

const Tooltip = BaseTooltip.Root;

function TooltipTrigger({
  asChild,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof BaseTooltip.Trigger> & { asChild?: boolean }) {
  if (asChild && React.isValidElement(children)) {
    return <BaseTooltip.Trigger render={children} {...props} />;
  }
  return <BaseTooltip.Trigger {...props}>{children}</BaseTooltip.Trigger>;
}

interface TooltipContentProps extends React.HTMLAttributes<HTMLDivElement> {
  side?: 'top' | 'bottom' | 'left' | 'right';
  sideOffset?: number;
}

const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(
  ({ className, side = 'top', sideOffset = 8, children, ...props }, ref) => (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner side={side} sideOffset={sideOffset} className="z-50">
        <BaseTooltip.Popup
          ref={ref}
          role="tooltip"
          className={cn(
            'cs-tooltip glass-popover overflow-hidden rounded-lg px-2.5 py-1.5 text-xs text-popover-foreground outline-none',
            className,
          )}
          {...props}
        >
          {children}
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  ),
);
TooltipContent.displayName = 'TooltipContent';

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-surface-elevated', className)}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  Skeleton,
};
