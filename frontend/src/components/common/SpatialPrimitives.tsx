import { useCallback, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useClinicalSound } from '@/hooks/useClinicalSound';
import { cn } from '@/lib/utils';

interface SpatialGlassCardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  soundOnHover?: boolean;
  specularTone?: 'teal' | 'cyan' | 'rose' | 'neutral';
  onClick?: () => void;
}

/**
 * Liquid Glass Spatial surface with GPU-only pointer-reactive specular glint.
 *
 * Performance invariant:
 * - Writes `transform` and `opacity` directly to a leaf overlay `glintRef` DOM node
 *   (zero React state updates per move, zero parent CSS variable mutations).
 * - Gated strictly to fine pointers via `e.pointerType === 'mouse'` and disabled
 *   automatically under `prefers-reduced-motion`.
 */
export function SpatialGlassCard({
  children,
  className,
  interactive = true,
  soundOnHover = false,
  specularTone = 'teal',
  onClick,
}: SpatialGlassCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glintRef = useRef<HTMLSpanElement | null>(null);
  const rimRef = useRef<HTMLSpanElement | null>(null);
  const shouldReduce = useReducedMotion();
  const sound = useClinicalSound();

  const toneGradient =
    specularTone === 'cyan'
      ? 'radial-gradient(220px circle at center, rgba(34, 211, 238, 0.16), rgba(56, 189, 248, 0.04) 55%, transparent 75%)'
      : specularTone === 'rose'
        ? 'radial-gradient(220px circle at center, rgba(244, 63, 94, 0.16), rgba(251, 113, 133, 0.04) 55%, transparent 75%)'
        : specularTone === 'neutral'
          ? 'radial-gradient(220px circle at center, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.03) 55%, transparent 75%)'
          : 'radial-gradient(220px circle at center, rgba(20, 184, 166, 0.16), rgba(34, 211, 238, 0.04) 55%, transparent 75%)';

  const handlePointerEnter = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse') return;
      if (soundOnHover) sound.playHoverGlass();
      if (glintRef.current && !shouldReduce) {
        glintRef.current.style.opacity = '1';
      }
      if (rimRef.current && !shouldReduce) {
        rimRef.current.style.opacity = '1';
      }
    },
    [shouldReduce, sound, soundOnHover],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (shouldReduce || e.pointerType !== 'mouse' || !interactive) return;
      const el = cardRef.current;
      const glint = glintRef.current;
      if (!el || !glint) return;

      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - 110;
      const y = e.clientY - rect.top - 110;
      glint.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

      if (rimRef.current) {
        const rx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 16;
        rimRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, 0, 0)`;
      }
    },
    [interactive, shouldReduce],
  );

  const handlePointerLeave = useCallback(() => {
    if (glintRef.current) {
      glintRef.current.style.opacity = '0';
    }
    if (rimRef.current) {
      rimRef.current.style.opacity = '0';
    }
  }, []);

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      className={cn(
        'glass-surface relative overflow-hidden rounded-2xl',
        interactive && 'cs-hover-lift',
        onClick && 'cs-press cursor-pointer',
        className,
      )}
    >
      {/* Leaf specular light-catching orb (no child style recalc) */}
      <span
        ref={glintRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[220px] w-[220px] rounded-full opacity-0 transition-opacity duration-200"
        style={{ background: toneGradient }}
      />
      {/* Leaf specular top-edge shimmer */}
      <span
        ref={rimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px opacity-0 transition-opacity duration-200"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.48) 50%, transparent 100%)',
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
