import { AnimatePresence, type HTMLMotionProps, motion } from "framer-motion";
import { forwardRef, type ReactNode } from "react";
import {
  cardHover,
  hoverLift,
  scrollReveal,
  staggerContainer,
  staggerItem,
  tapScale,
} from "./patterns";

// ============================================================================
// MOTION CARD - Animated card wrapper with hover effects
// ============================================================================

interface MotionCardProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  hover?: boolean;
  className?: string;
}

export const MotionCard = forwardRef<HTMLDivElement, MotionCardProps>(
  ({ children, hover = true, className, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        {...(hover ? cardHover : {})}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

MotionCard.displayName = "MotionCard";

// ============================================================================
// MOTION LIST - Stagger children animation
// ============================================================================

interface MotionListProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  staggerDelay?: number;
  delayChildren?: number;
  className?: string;
}

export const MotionList = forwardRef<HTMLDivElement, MotionListProps>(
  (
    { children, staggerDelay = 0.1, delayChildren = 0, className, ...props },
    ref,
  ) => {
    return (
      <motion.div
        ref={ref}
        variants={staggerContainer({
          staggerChildren: staggerDelay,
          delayChildren,
        })}
        initial="hidden"
        animate="show"
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

MotionList.displayName = "MotionList";

// ============================================================================
// MOTION LIST ITEM - Individual item in stagger list
// ============================================================================

interface MotionListItemProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  className?: string;
}

export const MotionListItem = forwardRef<HTMLDivElement, MotionListItemProps>(
  ({ children, className, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        variants={staggerItem}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

MotionListItem.displayName = "MotionListItem";

// ============================================================================
// SCROLL REVEAL - Scroll-triggered animation wrapper
// ============================================================================

interface ScrollRevealProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  amount?: number;
  className?: string;
}

export const ScrollReveal = forwardRef<HTMLDivElement, ScrollRevealProps>(
  (
    { children, delay = 0, duration = 0.6, amount = 0.3, className, ...props },
    ref,
  ) => {
    return (
      <motion.div
        ref={ref}
        {...scrollReveal({ delay, duration, amount })}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

ScrollReveal.displayName = "ScrollReveal";

// ============================================================================
// MOTION BUTTON - Enhanced button with tap and hover animations
// ============================================================================

interface MotionButtonProps extends HTMLMotionProps<"button"> {
  children: ReactNode;
  variant?: "default" | "lift" | "scale";
  className?: string;
}

export const MotionButton = forwardRef<HTMLButtonElement, MotionButtonProps>(
  ({ children, variant = "default", className, ...props }, ref) => {
    const motionProps =
      variant === "lift"
        ? hoverLift
        : variant === "scale"
          ? tapScale
          : { whileTap: { scale: 0.98 } };

    return (
      <motion.button
        ref={ref}
        {...motionProps}
        className={className}
        {...props}
      >
        {children}
      </motion.button>
    );
  },
);

MotionButton.displayName = "MotionButton";

// ============================================================================
// PAGE TRANSITION - Route change animation wrapper
// ============================================================================

interface PageTransitionProps {
  children: ReactNode;
  mode?: "wait" | "sync" | "popLayout";
  className?: string;
}

export function PageTransition({
  children,
  mode = "wait",
  className,
}: PageTransitionProps) {
  return (
    <AnimatePresence mode={mode}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// ============================================================================
// FADE IN - Simple fade in wrapper
// ============================================================================

interface FadeInProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
}

export const FadeIn = forwardRef<HTMLDivElement, FadeInProps>(
  ({ children, delay = 0, duration = 0.5, className, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration, delay }}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

FadeIn.displayName = "FadeIn";

// ============================================================================
// SLIDE IN - Slide animation wrapper
// ============================================================================

type SlideDirection = "left" | "right" | "up" | "down";

interface SlideInProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  direction?: SlideDirection;
  delay?: number;
  duration?: number;
  className?: string;
}

export const SlideIn = forwardRef<HTMLDivElement, SlideInProps>(
  (
    {
      children,
      direction = "up",
      delay = 0,
      duration = 0.5,
      className,
      ...props
    },
    ref,
  ) => {
    const directions = {
      left: { x: -50, y: 0 },
      right: { x: 50, y: 0 },
      up: { x: 0, y: 50 },
      down: { x: 0, y: -50 },
    };

    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, ...directions[direction] }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={{ opacity: 0, ...directions[direction] }}
        transition={{ duration, delay, ease: "easeOut" }}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

SlideIn.displayName = "SlideIn";

// ============================================================================
// SCALE IN - Scale animation wrapper
// ============================================================================

interface ScaleInProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
}

export const ScaleIn = forwardRef<HTMLDivElement, ScaleInProps>(
  ({ children, delay = 0, duration = 0.4, className, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration, delay, ease: "easeOut" }}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

ScaleIn.displayName = "ScaleIn";

// ============================================================================
// STAGGER GRID - Grid with staggered children
// ============================================================================

interface StaggerGridProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  staggerDelay?: number;
  delayChildren?: number;
  className?: string;
}

export const StaggerGrid = forwardRef<HTMLDivElement, StaggerGridProps>(
  (
    { children, staggerDelay = 0.1, delayChildren = 0, className, ...props },
    ref,
  ) => {
    return (
      <motion.div
        ref={ref}
        variants={staggerContainer({
          staggerChildren: staggerDelay,
          delayChildren,
        })}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

StaggerGrid.displayName = "StaggerGrid";
