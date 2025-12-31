import { type CSSProperties, type ElementType, memo, useMemo } from "react";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { cn } from "~/lib/utils";

export type TextShimmerProps = {
  children: string;
  as?: ElementType;
  className?: string;
  duration?: number;
  spread?: number;
};

const ShimmerComponent = ({
  children,
  as: Component = "p",
  className,
  duration = 2,
  spread = 2,
}: TextShimmerProps) => {
  const prefersReducedMotion = useReducedMotion();

  const dynamicSpread = useMemo(
    () => (children?.length ?? 0) * spread,
    [children, spread],
  );

  const shimmerClassName = cn(
    "relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent",
    "[--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--color-background),#0000_calc(50%+var(--spread)))] [background-repeat:no-repeat,padding-box]",
    className,
  );

  const shimmerStyle = {
    "--spread": `${dynamicSpread}px`,
    "--shimmer-duration": `${duration}s`,
    backgroundImage:
      "var(--bg), linear-gradient(var(--color-muted-foreground), var(--color-muted-foreground))",
    backgroundPosition: "100% center",
  } as CSSProperties;

  return (
    <Component
      className={cn(
        shimmerClassName,
        !prefersReducedMotion &&
          "animate-text-shimmer motion-reduce:animate-none",
      )}
      style={shimmerStyle}
    >
      {children}
    </Component>
  );
};

export const Shimmer = memo(ShimmerComponent);
