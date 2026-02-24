import {
  Suspense,
  lazy,
  type ComponentProps,
} from "react";
import type { Components } from "react-markdown";

import { looksLikeMarkdown } from "~/lib/markdown/looks-like-markdown";
import { cn } from "~/lib/utils";

export type MarkdownProps = {
  children?: string;
  className?: string;
  components?: Components;
  forceMarkdown?: boolean;
};

const MarkdownRenderer = lazy(() =>
  import("./markdown-renderer").then((module) => ({
    default: module.MarkdownRenderer,
  })),
);

function PlainTextFallback({
  children,
  className,
}: Pick<ComponentProps<"div">, "children" | "className">) {
  return (
    <div className={cn("whitespace-pre-wrap break-words text-sm", className)}>
      {children}
    </div>
  );
}

export function Markdown({
  children = "",
  className,
  components,
  forceMarkdown = false,
}: MarkdownProps) {
  const shouldRenderMarkdown = forceMarkdown || looksLikeMarkdown(children);

  if (!shouldRenderMarkdown) {
    return <PlainTextFallback className={className}>{children}</PlainTextFallback>;
  }

  return (
    <Suspense fallback={<PlainTextFallback className={className}>{children}</PlainTextFallback>}>
      <MarkdownRenderer
        className={className}
        components={components}
        children={children}
      />
    </Suspense>
  );
}
