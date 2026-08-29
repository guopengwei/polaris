import {
 Suspense,
 lazy,
 type ComponentProps,
} from "react";

import { looksLikeMarkdown } from "~/lib/markdown/looks-like-markdown";
import { cn } from "~/lib/utils";
import type { MarkdownComponents } from "./markdown-types";

export type MarkdownProps = {
 children?: string;
 className?: string;
 components?: MarkdownComponents;
 forceMarkdown?: boolean;
};

const MarkdownRenderer = lazy(() =>
 import("./markdown-renderer").then((module) => ({
 default: module.MarkdownRenderer,
 })),
);

const InlineMarkdownRenderer = lazy(() =>
  import("./markdown-renderer").then((module) => ({
    default: module.InlineMarkdownRenderer,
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

export function InlineMarkdown({
  children = "",
  className,
  components,
}: Omit<MarkdownProps, "forceMarkdown">) {
  return (
    <Suspense
      fallback={
        <span className={cn("whitespace-pre-wrap break-words", className)}>
          {children}
        </span>
      }
    >
      <InlineMarkdownRenderer
        className={className}
        components={components}
        children={children}
      />
    </Suspense>
  );
}
