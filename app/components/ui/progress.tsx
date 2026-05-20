import * as React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { cn } from "~/lib/utils";

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    indicatorColor?: string;
  }
>(({ className, value, max = 100, indicatorColor, ...props }, ref) => {
  const resolvedMax =
    typeof max === "number" && Number.isFinite(max) && max > 0 ? max : 100;
  const clampedValue =
    typeof value === "number" && Number.isFinite(value)
      ? Math.min(Math.max(value, 0), resolvedMax)
      : 0;
  const percentage = (clampedValue / resolvedMax) * 100;

  return (
    <ProgressPrimitive.Root
      ref={ref}
      className={cn(
        "relative h-4 w-full overflow-hidden rounded-full bg-secondary",
        className,
      )}
      max={resolvedMax}
      value={value == null ? value : clampedValue}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn(
          "h-full w-full flex-1 bg-primary transition",
          indicatorColor,
        )}
        style={{ transform: `translateX(-${100 - percentage}%)` }}
      />
    </ProgressPrimitive.Root>
  );
});
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
