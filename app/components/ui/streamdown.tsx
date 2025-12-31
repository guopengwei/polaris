import type { ComponentProps, ReactNode } from "react";
import { Suspense, lazy } from "react";

import { useHydrated } from "~/hooks/use-hydrated";
import { looksLikeMarkdown } from "~/lib/markdown/looks-like-markdown";

export type StreamdownProps = ComponentProps<"div"> & {
  children?: string;
};

const StreamdownImpl = lazy(async () => {
  const mod = await import("streamdown");
  return { default: mod.Streamdown };
});

function StreamdownFallback({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${className ?? ""} whitespace-pre-wrap break-words`.trim()}>
      {children}
    </div>
  );
}

export function Streamdown({
  children = "",
  className,
  ...props
}: StreamdownProps) {
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <StreamdownFallback className={className}>
        {children}
      </StreamdownFallback>
    );
  }

  if (!looksLikeMarkdown(children)) {
    return (
      <StreamdownFallback className={className}>
        {children}
      </StreamdownFallback>
    );
  }

  return (
    <Suspense
      fallback={
        <StreamdownFallback className={className}>
          {children}
        </StreamdownFallback>
      }
    >
      <StreamdownImpl className={className} {...props}>
        {children}
      </StreamdownImpl>
    </Suspense>
  );
}
