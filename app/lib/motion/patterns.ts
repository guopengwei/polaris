import type { MotionProps, Variants } from "framer-motion";

type TransitionOptions = {
  delay?: number;
  duration?: number;
};

// ============================================================================
// ENTRANCE ANIMATIONS
// ============================================================================

export const fadeInUp = ({
  delay = 0,
  duration = 0.5,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

export const fadeIn = ({
  delay = 0,
  duration = 0.6,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

export const blurFade = ({
  delay = 0,
  duration = 0.7,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, filter: "blur(12px)", y: 30 },
  whileInView: { opacity: 1, filter: "blur(0px)", y: 0 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

export const fadeInDown = ({
  delay = 0,
  duration = 0.5,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, y: -24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

export const fadeInLeft = ({
  delay = 0,
  duration = 0.5,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, x: -24 },
  whileInView: { opacity: 1, x: 0 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

export const fadeInRight = ({
  delay = 0,
  duration = 0.5,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, x: 24 },
  whileInView: { opacity: 1, x: 0 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

export const scaleIn = ({
  delay = 0,
  duration = 0.4,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, scale: 0.8 },
  whileInView: { opacity: 1, scale: 1 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

// ============================================================================
// STAGGER ANIMATIONS
// ============================================================================

/**
 * Mobile-optimized stagger timing constants.
 * Mobile uses faster stagger delays for a snappier feel.
 */
export const MOBILE_STAGGER_CHILDREN = 0.05;
export const DESKTOP_STAGGER_CHILDREN = 0.12;

/**
 * Get appropriate stagger delay based on device type.
 */
export function getStaggerDelay(isMobile: boolean): number {
  return isMobile ? MOBILE_STAGGER_CHILDREN : DESKTOP_STAGGER_CHILDREN;
}

export const staggerContainer = ({
  staggerChildren = DESKTOP_STAGGER_CHILDREN,
  delayChildren = 0,
}: {
  staggerChildren?: number;
  delayChildren?: number;
} = {}): Variants => ({
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren,
      delayChildren,
    },
  },
});

/**
 * Mobile-optimized stagger container with faster animation timing.
 */
export const mobileStaggerContainer = ({
  delayChildren = 0,
}: {
  delayChildren?: number;
} = {}): Variants => ({
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: MOBILE_STAGGER_CHILDREN,
      delayChildren,
    },
  },
});

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0, 0, 0.2, 1] as const,
    },
  },
};

export const staggerItemScale: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  show: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.4,
      ease: [0, 0, 0.2, 1] as const,
    },
  },
};

export const staggerItemBlur: Variants = {
  hidden: { opacity: 0, filter: "blur(8px)", y: 15 },
  show: {
    opacity: 1,
    filter: "blur(0px)",
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0, 0, 0.2, 1] as const,
    },
  },
};

// ============================================================================
// MODAL & DIALOG ANIMATIONS
// ============================================================================

export const modalBackdrop: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1 },
  exit: { opacity: 0 },
};

export const modalSlideUp: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
  exit: {
    opacity: 0,
    y: 20,
    scale: 0.95,
    transition: { duration: 0.2 },
  },
};

export const modalScale: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  show: {
    opacity: 1,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    transition: { duration: 0.2 },
  },
};

export const sheetSlideLeft: Variants = {
  hidden: { x: "100%" },
  show: {
    x: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
  exit: {
    x: "100%",
    transition: { duration: 0.2 },
  },
};

export const sheetSlideRight: Variants = {
  hidden: { x: "-100%" },
  show: {
    x: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
  exit: {
    x: "-100%",
    transition: { duration: 0.2 },
  },
};

// ============================================================================
// HOVER & INTERACTION ANIMATIONS
// ============================================================================

export const hoverLift: MotionProps = {
  whileHover: { y: -6, scale: 1.015 },
  whileTap: { scale: 0.98 },
  transition: { type: "spring", stiffness: 260, damping: 18 },
};

export const hoverScale: MotionProps = {
  whileHover: { scale: 1.05 },
  whileTap: { scale: 0.95 },
  transition: { type: "spring", stiffness: 400, damping: 20 },
};

export const hoverGlow: MotionProps = {
  whileHover: {
    boxShadow: "0 0 20px rgba(139, 92, 246, 0.3)",
    scale: 1.02,
  },
  transition: { duration: 0.3 },
};

export const tapScale: MotionProps = {
  whileTap: { scale: 0.95 },
  transition: { type: "spring", stiffness: 400, damping: 20 },
};

// ============================================================================
// BUTTON ANIMATIONS
// ============================================================================

export const buttonPulse: MotionProps = {
  animate: {
    scale: [1, 1.05, 1],
    boxShadow: [
      "0 0 0 0 rgba(139, 92, 246, 0.4)",
      "0 0 0 8px rgba(139, 92, 246, 0)",
      "0 0 0 0 rgba(139, 92, 246, 0)",
    ],
  },
  transition: {
    duration: 2,
    repeat: Number.POSITIVE_INFINITY,
    ease: [0.42, 0, 0.58, 1] as const,
  },
};

export const buttonLoading: Variants = {
  loading: {
    opacity: 0.6,
    cursor: "not-allowed",
  },
  idle: {
    opacity: 1,
  },
};

// ============================================================================
// CARD ANIMATIONS
// ============================================================================

export const cardHover: MotionProps = {
  whileHover: {
    y: -8,
    boxShadow:
      "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
  },
  transition: { type: "spring", stiffness: 300, damping: 24 },
};

export const cardPress: MotionProps = {
  whileTap: { scale: 0.98 },
  transition: { type: "spring", stiffness: 400, damping: 20 },
};

// ============================================================================
// PAGE TRANSITION ANIMATIONS
// ============================================================================

export const pageSlide: Variants = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 },
};

export const pageFade: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export const pageScale: Variants = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1.05 },
};

// ============================================================================
// FORM ANIMATIONS
// ============================================================================

export const shakeError: MotionProps = {
  animate: {
    x: [0, -10, 10, -10, 10, 0],
  },
  transition: {
    duration: 0.5,
    ease: [0.42, 0, 0.58, 1] as const,
  },
};

export const inputFocus: MotionProps = {
  whileFocus: {
    scale: 1.01,
    boxShadow: "0 0 0 2px rgba(139, 92, 246, 0.2)",
  },
  transition: { duration: 0.2 },
};

export const successCheckmark: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  show: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { type: "spring", duration: 0.6, bounce: 0 },
      opacity: { duration: 0.2 },
    },
  },
};

// ============================================================================
// LOADING ANIMATIONS
// ============================================================================

export const skeletonPulse: MotionProps = {
  animate: {
    opacity: [0.5, 1, 0.5],
  },
  transition: {
    duration: 1.5,
    repeat: Number.POSITIVE_INFINITY,
    ease: [0.42, 0, 0.58, 1] as const,
  },
};

export const spinnerRotate: MotionProps = {
  animate: { rotate: 360 },
  transition: {
    duration: 1,
    repeat: Number.POSITIVE_INFINITY,
    ease: [0, 0, 1, 1] as const,
  },
};

export const dotBounce = (delay = 0): MotionProps => ({
  animate: {
    y: [0, -10, 0],
  },
  transition: {
    duration: 0.6,
    repeat: Number.POSITIVE_INFINITY,
    ease: [0.42, 0, 0.58, 1] as const,
    delay,
  },
});

// ============================================================================
// CONTINUOUS ANIMATIONS
// ============================================================================

export const subtleFloat: MotionProps = {
  animate: { y: [0, -6, 0] },
  transition: {
    duration: 6,
    repeat: Number.POSITIVE_INFINITY,
    ease: [0.42, 0, 0.58, 1] as const,
  },
};

export const gentleRotate: MotionProps = {
  animate: { rotate: [0, 360] },
  transition: {
    duration: 20,
    repeat: Number.POSITIVE_INFINITY,
    ease: [0, 0, 1, 1] as const,
  },
};

export const gradientShift: MotionProps = {
  animate: {
    backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
  },
  transition: {
    duration: 5,
    repeat: Number.POSITIVE_INFINITY,
    ease: [0, 0, 1, 1] as const,
  },
};

// ============================================================================
// SCROLL ANIMATIONS
// ============================================================================

export const scrollReveal = ({
  delay = 0,
  duration = 0.6,
  amount = 0.3,
}: TransitionOptions & { amount?: number } = {}) => ({
  initial: { opacity: 0, y: 50 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

export const scrollScale = ({
  delay = 0,
  duration = 0.6,
  amount = 0.3,
}: TransitionOptions & { amount?: number } = {}) => ({
  initial: { opacity: 0, scale: 0.8 },
  whileInView: { opacity: 1, scale: 1 },
  viewport: { once: true, amount },
  transition: { duration, ease: [0, 0, 0.2, 1] as const, delay },
});

// ============================================================================
// UTILITY: Reduce Motion Support
// ============================================================================

export const getMotionProps = (
  motionProps: MotionProps,
  shouldReduceMotion: boolean,
): MotionProps => {
  if (shouldReduceMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.15 },
    };
  }
  return motionProps;
};
