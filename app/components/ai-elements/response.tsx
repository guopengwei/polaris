import type { ComponentProps, ReactNode } from "react";
import { Markdown } from "~/components/ui/markdown";
import { useHydrated } from "~/hooks/use-hydrated";
import { looksLikeMarkdown } from "~/lib/markdown/looks-like-markdown";
import { cn } from "~/lib/utils";

export type MessageResponseProps = ComponentProps<"div"> & {
  children: string;
  isAnimating?: boolean;
};

/**
 * Renders assistant response content.
 *
 * Notes:
 * - Uses a plain-text fallback during SSR / before hydration to avoid hydration
 * mismatches.
 * - Lazily loads the Markdown renderer only when content looks like markdown.
 */
function MarkdownFallback({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("whitespace-pre-wrap break-words", className)}>
      {children}
    </div>
  );
}

export const MessageResponse = ({
  children,
  isAnimating,
  className,
  ...props
}: MessageResponseProps) => {
  const hydrated = useHydrated();

  if (isAnimating) {
    return (
      <div
        {...props}
        className={cn("animate-pulse motion-reduce:animate-none", className)}
        data-streaming
      >
        <MarkdownFallback>{children}</MarkdownFallback>
      </div>
    );
  }

  if (!hydrated || !looksLikeMarkdown(children)) {
    return (
      <div {...props} className={cn(className)}>
        <MarkdownFallback>{children}</MarkdownFallback>
      </div>
    );
  }

  return (
    <div {...props} className={cn(className)}>
      <Markdown>{children}</Markdown>
    </div>
  );
};

// Export both names for compatibility
export { MessageResponse as Response };
