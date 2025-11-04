import type { MotionProps } from "framer-motion";

type TransitionOptions = {
  delay?: number;
  duration?: number;
};

export const fadeInUp = ({
  delay = 0,
  duration = 0.5,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: "easeOut", delay },
});

export const fadeIn = ({
  delay = 0,
  duration = 0.6,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: "easeOut", delay },
});

export const blurFade = ({
  delay = 0,
  duration = 0.7,
}: TransitionOptions = {}) => ({
  initial: { opacity: 0, filter: "blur(12px)", y: 30 },
  whileInView: { opacity: 1, filter: "blur(0px)", y: 0 },
  viewport: { once: true, amount: 0.6 },
  transition: { duration, ease: "easeOut", delay },
});

export const hoverLift: MotionProps = {
  whileHover: { y: -6, scale: 1.015 },
  whileTap: { scale: 0.98 },
  transition: { type: "spring", stiffness: 260, damping: 18 },
};

export const subtleFloat: MotionProps = {
  animate: { y: [0, -6, 0] },
  transition: {
    duration: 6,
    repeat: Number.POSITIVE_INFINITY,
    ease: "easeInOut",
  },
};
