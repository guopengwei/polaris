import { useEffect, useRef, useState } from "react";
import { useNavigation } from "react-router";
import { useSpinDelay } from "spin-delay";
import { useOptionalTranslations } from "~/lib/i18n/context";
import { rootFallbackCopy } from "~/lib/i18n/root-fallback-copy";
import { cn } from "~/lib/utils";
import { Spinner } from "./spinner";

interface ProgressBarProps {
  showSpinner?: boolean;
}

function ProgressBar({ showSpinner = false }: ProgressBarProps) {
  const transition = useNavigation();
  const { status } = (useOptionalTranslations() ?? rootFallbackCopy).common;
  const busy = transition.state !== "idle";
  const delayedPending = useSpinDelay(busy, {
    delay: 600,
    minDuration: 400,
  });
  const ref = useRef<HTMLDivElement>(null);
  const [animationComplete, setAnimationComplete] = useState(true);

  useEffect(() => {
    if (!ref.current) return;
    if (delayedPending) setAnimationComplete(false);

    const animationPromises = ref.current
      .getAnimations()
      .map(({ finished }) => finished);

    Promise.allSettled(animationPromises).then(() => {
      if (!delayedPending) setAnimationComplete(true);
    });
  }, [delayedPending]);

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: false positive
    <div
      aria-hidden={delayedPending ? undefined : true}
      aria-valuetext={delayedPending ? status.loading : undefined}
      className="fixed inset-x-0 top-[env(safe-area-inset-top)] left-0 z-app-progress h-[2.5px] animate-pulse motion-reduce:animate-none"
    >
      <div
        ref={ref}
        className={cn(
          "h-full w-0 bg-primary duration-500 ease-in-out",
          transition.state === "idle" &&
            (animationComplete
              ? "transition-none"
              : "w-full opacity-0 transition"),
          delayedPending && transition.state === "submitting" && "w-5/12",
          delayedPending && transition.state === "loading" && "w-8/12",
        )}
      />
      {delayedPending && showSpinner && (
        <div className="absolute top-2 right-2 flex items-center justify-center">
          <Spinner className="size-4 text-primary" />
        </div>
      )}
    </div>
  );
}

export { ProgressBar };
