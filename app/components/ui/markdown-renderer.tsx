import {
  Fragment,
  createElement,
  type CSSProperties,
  type ReactNode,
} from "react";
import { marked, type Token, type Tokens, type TokensList } from "marked";

import { getSafeMarkdownUrl } from "~/lib/markdown/url-policy";
import { cn } from "~/lib/utils";
import type {
  MarkdownComponentTag,
  MarkdownComponents,
} from "./markdown-types";

type MarkdownRendererProps = {
  children: string;
  className?: string;
  components?: MarkdownComponents;
};

type InlineMarkdownRendererProps = MarkdownRendererProps;

const defaultClasses: Partial<Record<MarkdownComponentTag, string>> = {
  a: "text-link underline underline-offset-4 hover:text-link/85",
  blockquote:
    "my-4 border-muted-foreground/30 border-l-4 pl-4 text-muted-foreground italic",
  code: "font-mono text-xs",
  h1: "scroll-m-20 text-xl font-semibold tracking-tight",
  h2: "scroll-m-20 border-border border-b pb-2 text-lg font-semibold tracking-tight",
  h3: "scroll-m-20 text-base font-semibold tracking-tight",
  h4: "scroll-m-20 text-sm font-semibold tracking-tight",
  h5: "scroll-m-20 text-sm font-semibold tracking-tight",
  h6: "scroll-m-20 text-sm font-semibold tracking-tight",
  hr: "border-border my-6",
  img: "my-4 max-w-full rounded-xl",
  li: "leading-6",
  ol: "ml-6 list-decimal space-y-1",
  p: "leading-6 [&:not(:first-child)]:mt-3",
  pre: "my-4 overflow-x-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs",
  table: "w-full border border-border",
  tbody: "divide-y divide-border bg-muted/40",
  th: "whitespace-nowrap px-4 py-2 text-left font-semibold",
  thead: "bg-muted/80",
  td: "px-4 py-2",
  tr: "border-border border-b",
  ul: "ml-6 list-disc space-y-1",
};

const headingTags = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

function renderElement(
  tag: MarkdownComponentTag,
  props: Record<string, unknown>,
  components: MarkdownComponents | undefined,
  key: string,
) {
  const override = components?.[tag] as any;
  if (override) {
    return createElement(override, {
      key,
      ...props,
    });
  }

  const className = defaultClasses[tag];
  const nextProps =
    className
      ? {
          ...props,
          className: cn(
            className,
            typeof props.className === "string" ? props.className : undefined,
          ),
        }
      : props;

  return createElement(tag, { key, ...nextProps });
}

function renderInlineTokens(
  tokens: Token[] | undefined,
  components: MarkdownComponents | undefined,
  keyPrefix: string,
  inlineOnly = false,
): ReactNode[] {
  if (!tokens || tokens.length === 0) {
    return [];
  }

  const nodes: ReactNode[] = [];
  for (const [index, token] of tokens.entries()) {
    nodes.push(
      ...renderInlineToken(
        token,
        components,
        `${keyPrefix}-${index}`,
        inlineOnly,
      ),
    );
  }
  return nodes;
}

function renderInlineToken(
  token: Token,
  components: MarkdownComponents | undefined,
  key: string,
  inlineOnly = false,
): ReactNode[] {
  switch (token.type) {
    case "br":
      return [renderElement("br", {}, components, key)];
    case "checkbox":
      return [
        <input
          key={key}
          checked={Boolean(token.checked)}
          className="mr-2 inline-block h-4 w-4 align-text-bottom"
          disabled
          readOnly
          type="checkbox"
        />,
      ];
    case "codespan":
      return [
        renderElement(
          "code",
          {
            children: token.text,
            className: "rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em]",
            inline: true,
          },
          components,
          key,
        ),
      ];
    case "del":
      return [
        renderElement(
          "del",
          {
            children: renderInlineTokens(
              token.tokens,
              components,
              key,
              inlineOnly,
            ),
          },
          components,
          key,
        ),
      ];
    case "em":
      return [
        renderElement(
          "em",
          {
            children: renderInlineTokens(
              token.tokens,
              components,
              key,
              inlineOnly,
            ),
          },
          components,
          key,
        ),
      ];
    case "escape":
      return [token.text];
    case "html":
      return [];
    case "image": {
      if (inlineOnly) return token.text ? [token.text] : [];
      const safeSrc = getSafeMarkdownUrl(token.href, "image");
      if (!safeSrc) {
        const alt = token.text.trim();
        return alt
          ? [
              <span
                key={key}
                role="img"
                aria-label={alt}
                className="text-muted-foreground italic"
                data-markdown-image-blocked
              >
                {alt}
              </span>,
            ]
          : [];
      }

      return [
        renderElement(
          "img",
          {
            alt: token.text,
            src: safeSrc,
            title: token.title ?? undefined,
          },
          components,
          key,
        ),
      ];
    }
    case "link": {
      const children = renderInlineTokens(
        token.tokens,
        components,
        key,
        inlineOnly,
      );
      const safeHref = getSafeMarkdownUrl(token.href, "link");
      if (!safeHref) {
        return [
          <span key={key} data-markdown-link-blocked>
            {children}
          </span>,
        ];
      }

      return [
        renderElement(
          "a",
          {
            children,
            href: safeHref,
            referrerPolicy: "no-referrer",
            rel: "noopener noreferrer",
            target: "_blank",
            title: token.title ?? undefined,
          },
          components,
          key,
        ),
      ];
    }
    case "strong":
      return [
        renderElement(
          "strong",
          {
            children: renderInlineTokens(
              token.tokens,
              components,
              key,
              inlineOnly,
            ),
          },
          components,
          key,
        ),
      ];
    case "text":
      if (token.tokens && token.tokens.length > 0) {
        return [
          <Fragment key={key}>
            {renderInlineTokens(token.tokens, components, key, inlineOnly)}
          </Fragment>,
        ];
      }
      return [token.text];
    default:
      return [];
  }
}

function renderListItemTokens(
  tokens: Token[],
  components: MarkdownComponents | undefined,
  keyPrefix: string,
): ReactNode[] {
  const nodes: ReactNode[] = [];

  for (const [index, token] of tokens.entries()) {
    const key = `${keyPrefix}-${index}`;

    switch (token.type) {
      case "checkbox":
      case "codespan":
      case "del":
      case "em":
      case "escape":
      case "image":
      case "link":
      case "strong":
        nodes.push(...renderInlineToken(token, components, key));
        break;
      case "html":
      case "space":
        break;
      case "list":
        nodes.push(renderList(token as Tokens.List, components, key));
        break;
      case "paragraph":
        nodes.push(
          <Fragment key={key}>
            {renderInlineTokens(token.tokens, components, key)}
          </Fragment>,
        );
        break;
      case "text":
        nodes.push(...renderInlineToken(token, components, key));
        break;
      default:
        nodes.push(...renderBlockToken(token, components, key));
        break;
    }
  }

  return nodes;
}

function renderOrderedList(
  token: Tokens.List,
  components: MarkdownComponents | undefined,
  key: string,
) {
  return renderElement(
    "ol",
    {
      children: token.items.map((item, index) =>
        renderElement(
          "li",
          {
            children: renderListItemTokens(
              item.tokens,
              components,
              `${key}-${index}`,
            ),
          },
          components,
          `${key}-item-${index}`,
        ),
      ),
      start: typeof token.start === "number" ? token.start : undefined,
    },
    components,
    key,
  );
}

function renderUnorderedList(
  token: Tokens.List,
  components: MarkdownComponents | undefined,
  key: string,
) {
  return renderElement(
    "ul",
    {
      children: token.items.map((item, index) =>
        renderElement(
          "li",
          {
            children: renderListItemTokens(
              item.tokens,
              components,
              `${key}-${index}`,
            ),
          },
          components,
          `${key}-item-${index}`,
        ),
      ),
    },
    components,
    key,
  );
}

function renderList(
  token: Tokens.List,
  components: MarkdownComponents | undefined,
  key: string,
) {
  return token.ordered
    ? renderOrderedList(token, components, key)
    : renderUnorderedList(token, components, key);
}

function resolveTextAlign(align: Tokens.TableCell["align"]): CSSProperties {
  return align ? { textAlign: align } : {};
}

function renderTable(
  token: Tokens.Table,
  components: MarkdownComponents | undefined,
  key: string,
) {
  const headerCells = token.header.map((cell, index) =>
    renderElement(
      "th",
      {
        children: renderInlineTokens(cell.tokens, components, `${key}-th-${index}`),
        style: resolveTextAlign(cell.align),
      },
      components,
      `${key}-th-${index}`,
    ),
  );

  const rows = token.rows.map((row, rowIndex) =>
    renderElement(
      "tr",
      {
        children: row.map((cell, cellIndex) =>
          renderElement(
            "td",
            {
              children: renderInlineTokens(
                cell.tokens,
                components,
                `${key}-td-${rowIndex}-${cellIndex}`,
              ),
              style: resolveTextAlign(cell.align),
            },
            components,
            `${key}-td-${rowIndex}-${cellIndex}`,
          ),
        ),
      },
      components,
      `${key}-tr-${rowIndex}`,
    ),
  );

  return (
    <div key={key} className="my-4 w-full overflow-x-auto">
      {renderElement(
        "table",
        {
          children: [
            renderElement(
              "thead",
              {
                children: renderElement(
                  "tr",
                  { children: headerCells },
                  components,
                  `${key}-header-row`,
                ),
              },
              components,
              `${key}-thead`,
            ),
            renderElement(
              "tbody",
              { children: rows },
              components,
              `${key}-tbody`,
            ),
          ],
        },
        components,
        `${key}-table`,
      )}
    </div>
  );
}

function renderBlockToken(
  token: Token,
  components: MarkdownComponents | undefined,
  key: string,
): ReactNode[] {
  switch (token.type) {
    case "blockquote": {
      const blockquoteToken = token as Tokens.Blockquote;
      return [
        renderElement(
          "blockquote",
          {
            children: renderBlockTokens(
              blockquoteToken.tokens ?? [],
              components,
              key,
            ),
          },
          components,
          key,
        ),
      ];
    }
    case "code": {
      const codeToken = token as Tokens.Code;
      return [
        renderElement(
          "pre",
          {
            children: renderElement(
              "code",
              { children: codeToken.text, inline: false },
              components,
              `${key}-code`,
            ),
          },
          components,
          key,
        ),
      ];
    }
    case "heading": {
      const headingToken = token as Tokens.Heading;
      const headingTag =
        headingTags[
          Math.min(Math.max(headingToken.depth, 1), headingTags.length) - 1
        ] ?? "h6";
      return [
        renderElement(
          headingTag,
          { children: renderInlineTokens(headingToken.tokens, components, key) },
          components,
          key,
        ),
      ];
    }
    case "hr":
      return [renderElement("hr", {}, components, key)];
    case "html":
    case "space":
      return [];
    case "list":
      return [renderList(token as Tokens.List, components, key)];
    case "paragraph": {
      const paragraphToken = token as Tokens.Paragraph;
      return [
        renderElement(
          "p",
          { children: renderInlineTokens(paragraphToken.tokens, components, key) },
          components,
          key,
        ),
      ];
    }
    case "table":
      return [renderTable(token as Tokens.Table, components, key)];
    case "text":
      return [
        renderElement(
          "p",
          { children: renderInlineTokens([token], components, key) },
          components,
          key,
        ),
      ];
    default:
      return [];
  }
}

function renderBlockTokens(
  tokens: Token[],
  components: MarkdownComponents | undefined,
  keyPrefix: string,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  for (const [index, token] of tokens.entries()) {
    nodes.push(...renderBlockToken(token, components, `${keyPrefix}-${index}`));
  }
  return nodes;
}

export function MarkdownRenderer({
  children,
  className,
  components,
}: MarkdownRendererProps) {
  const tokens = marked.lexer(children, { gfm: true }) as TokensList;

  return (
    <div className={cn("space-y-3 break-words text-sm", className)}>
      {renderBlockTokens(tokens, components, "markdown")}
    </div>
  );
}

export function InlineMarkdownRenderer({
  children,
  className,
  components,
}: InlineMarkdownRendererProps) {
  const tokens = marked.Lexer.lexInline(children, { gfm: true });

  return (
    <span className={cn("break-words", className)}>
      {renderInlineTokens(tokens, components, "inline-markdown", true)}
    </span>
  );
}
