import type { ReactNode } from 'react';
import { motion, stagger, useReducedMotion } from 'framer-motion';
import { DESIGN_TOKENS_REFERENCE } from '@/config/theme';

export function PageTransition({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();

  return (
    <motion.div
      initial={
        shouldReduce
          ? { opacity: 0 }
          : { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(0.985)', filter: 'blur(4px)' }
      }
      animate={
        shouldReduce
          ? { opacity: 1 }
          : { opacity: 1, transform: 'translate3d(0, 0px, 0) scale(1)', filter: 'blur(0px)' }
      }
      transition={{
        duration: DESIGN_TOKENS_REFERENCE.motion.pageTransitionSec,
        ease: DESIGN_TOKENS_REFERENCE.motion.ease,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: shouldReduce
            ? { duration: 0.16 }
            : { delayChildren: stagger(0.045, { ease: 'easeOut' }) },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: shouldReduce
          ? { opacity: 0 }
          : { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(0.97)' },
        visible: {
          opacity: 1,
          transform: 'translate3d(0, 0px, 0) scale(1)',
          transition: {
            duration: 0.24,
            ease: DESIGN_TOKENS_REFERENCE.motion.ease,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
