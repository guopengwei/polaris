import type { ComponentProps } from "react";
import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "~/lib/utils";
import { looksLikeMarkdown } from "~/lib/markdown/looks-like-markdown";

export type MarkdownProps = {
  children?: string;
  className?: string;
  components?: Components;
  forceMarkdown?: boolean;
};

const defaultComponents: Components = {
  a: ({ className, href, ...props }) => {
    const external =
      typeof href === "string" &&
      (href.startsWith("http://") || href.startsWith("https://"));

    return (
      <a
        className={cn(
          "underline underline-offset-4 text-primary hover:text-primary/90",
          className,
        )}
        href={href}
        rel={external ? "noopener noreferrer" : undefined}
        target={external ? "_blank" : undefined}
        {...props}
      />
    );
  },
  h1: ({ className, ...props }) => (
    <h1
      className={cn("scroll-m-20 text-xl font-semibold tracking-tight", className)}
      {...props}
    />
  ),
  h2: ({ className, ...props }) => (
    <h2
      className={cn(
        "scroll-m-20 border-border border-b pb-2 text-lg font-semibold tracking-tight",
        className,
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <h3
      className={cn("scroll-m-20 text-base font-semibold tracking-tight", className)}
      {...props}
    />
  ),
  p: ({ className, ...props }) => (
    <p className={cn("leading-6 [&:not(:first-child)]:mt-3", className)} {...props} />
  ),
  ul: ({ className, ...props }) => (
    <ul className={cn("ml-6 list-disc space-y-1", className)} {...props} />
  ),
  ol: ({ className, ...props }) => (
    <ol
      className={cn("ml-6 list-decimal space-y-1", className)}
      {...props}
    />
  ),
  li: ({ className, ...props }) => (
    <li className={cn("leading-6", className)} {...props} />
  ),
  blockquote: ({ className, ...props }) => (
    <blockquote
      className={cn(
        "my-4 border-muted-foreground/30 border-l-4 pl-4 text-muted-foreground italic",
        className,
      )}
      {...props}
    />
  ),
  hr: ({ className, ...props }) => (
    <hr className={cn("border-border my-6", className)} {...props} />
  ),
  pre: ({ className, ...props }) => (
    <pre
      className={cn(
        "my-4 overflow-x-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs",
        className,
      )}
      {...props}
    />
  ),
  code: ({
    className,
    inline,
    children,
    ...props
  }: ComponentProps<"code"> & { inline?: boolean }) => {
    if (inline) {
      return (
        <code
          className={cn(
            "rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em]",
            className,
          )}
          {...props}
        >
          {children}
        </code>
      );
    }

    return (
      <code className={cn("font-mono text-xs", className)} {...props}>
        {children}
      </code>
    );
  },
  table: ({ className, ...props }) => (
    <div className="my-4 w-full overflow-x-auto">
      <table
        className={cn("w-full border border-border", className)}
        {...props}
      />
    </div>
  ),
  thead: ({ className, ...props }) => (
    <thead className={cn("bg-muted/80", className)} {...props} />
  ),
  tbody: ({ className, ...props }) => (
    <tbody className={cn("divide-y divide-border bg-muted/40", className)} {...props} />
  ),
  tr: ({ className, ...props }) => (
    <tr className={cn("border-border border-b", className)} {...props} />
  ),
  th: ({ className, ...props }) => (
    <th
      className={cn("whitespace-nowrap px-4 py-2 text-left font-semibold", className)}
      {...props}
    />
  ),
  td: ({ className, ...props }) => (
    <td className={cn("px-4 py-2", className)} {...props} />
  ),
};

export function Markdown({
  children = "",
  className,
  components,
  forceMarkdown = false,
}: MarkdownProps) {
  if (!forceMarkdown && !looksLikeMarkdown(children)) {
    return (
      <div className={cn("whitespace-pre-wrap break-words text-sm", className)}>
        {children}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3 break-words text-sm", className)}>
      <ReactMarkdown
        components={{ ...defaultComponents, ...components }}
        remarkPlugins={[remarkGfm]}
        skipHtml
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
