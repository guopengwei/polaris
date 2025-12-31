import type * as React from "react";
import { Children, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { cn } from "~/lib/utils";

type RevealVariant = "fade" | "fade-up" | "scale";

const hiddenClassesByVariant: Record<RevealVariant, string> = {
  fade: "opacity-0 motion-reduce:opacity-100",
  "fade-up":
    "opacity-0 translate-y-6 motion-reduce:opacity-100 motion-reduce:translate-y-0",
  scale:
    "opacity-0 scale-95 motion-reduce:opacity-100 motion-reduce:scale-100",
};

const shownClassesByVariant: Record<RevealVariant, string> = {
  fade: "opacity-100",
  "fade-up": "opacity-100 translate-y-0",
  scale: "opacity-100 scale-100",
};

type RevealProps = React.ComponentProps<"div"> & {
  delay?: number;
  variant?: RevealVariant;
  threshold?: number;
};

export function Reveal({
  delay = 0,
  variant = "fade-up",
  threshold = 0.2,
  className,
  ...props
}: RevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsInView(true);
      return;
    }

    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [prefersReducedMotion, threshold]);

  const revealStyle = useMemo(() => {
    if (!delay) return props.style;
    return {
      ...props.style,
      transitionDelay: `${delay}s`,
    };
  }, [delay, props.style]);

  return (
    <div
      ref={ref}
      className={cn(
        "transition-all duration-700 ease-out will-change-[opacity,transform] motion-reduce:transition-none motion-reduce:will-change-auto",
        isInView ? shownClassesByVariant[variant] : hiddenClassesByVariant[variant],
        className,
      )}
      {...props}
      style={revealStyle}
    />
  );
}

type FadeInProps = Omit<RevealProps, "variant">;

export function FadeIn(props: FadeInProps) {
  return <Reveal variant="fade" {...props} />;
}

type ScaleInProps = Omit<RevealProps, "variant">;

export function ScaleIn(props: ScaleInProps) {
  return <Reveal variant="scale" {...props} />;
}

type ScrollRevealProps = Omit<RevealProps, "variant">;

export function ScrollReveal(props: ScrollRevealProps) {
  return <Reveal variant="fade-up" {...props} />;
}

type StaggerGridProps = React.ComponentProps<"div"> & {
  staggerDelay?: number;
  delayChildren?: number;
};

export function StaggerGrid({
  staggerDelay = 0.1,
  delayChildren = 0,
  children,
  className,
  ...props
}: StaggerGridProps) {
  const prefersReducedMotion = useReducedMotion();
  const items = useMemo(() => Children.toArray(children), [children]);

  return (
    <div className={className} {...props}>
      {prefersReducedMotion
        ? items
        : items.map((child, index) => (
            <ScrollReveal
              key={(child as { key?: React.Key } | null)?.key ?? index}
              delay={delayChildren + index * staggerDelay}
              className="h-full"
            >
              {child}
            </ScrollReveal>
          ))}
    </div>
  );
}
