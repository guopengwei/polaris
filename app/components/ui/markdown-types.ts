import type {
  ComponentPropsWithoutRef,
  ComponentType,
  ReactNode,
} from "react";

export type MarkdownComponentProps = {
  a: ComponentPropsWithoutRef<"a">;
  blockquote: ComponentPropsWithoutRef<"blockquote">;
  br: ComponentPropsWithoutRef<"br">;
  code: ComponentPropsWithoutRef<"code"> & {
    children?: ReactNode;
    inline?: boolean;
  };
  del: ComponentPropsWithoutRef<"del">;
  em: ComponentPropsWithoutRef<"em">;
  h1: ComponentPropsWithoutRef<"h1">;
  h2: ComponentPropsWithoutRef<"h2">;
  h3: ComponentPropsWithoutRef<"h3">;
  h4: ComponentPropsWithoutRef<"h4">;
  h5: ComponentPropsWithoutRef<"h5">;
  h6: ComponentPropsWithoutRef<"h6">;
  hr: ComponentPropsWithoutRef<"hr">;
  img: ComponentPropsWithoutRef<"img">;
  li: ComponentPropsWithoutRef<"li">;
  ol: ComponentPropsWithoutRef<"ol">;
  p: ComponentPropsWithoutRef<"p">;
  pre: ComponentPropsWithoutRef<"pre">;
  strong: ComponentPropsWithoutRef<"strong">;
  table: ComponentPropsWithoutRef<"table">;
  tbody: ComponentPropsWithoutRef<"tbody">;
  td: ComponentPropsWithoutRef<"td">;
  th: ComponentPropsWithoutRef<"th">;
  thead: ComponentPropsWithoutRef<"thead">;
  tr: ComponentPropsWithoutRef<"tr">;
  ul: ComponentPropsWithoutRef<"ul">;
};

export type MarkdownComponentTag = keyof MarkdownComponentProps;

export type MarkdownComponents = Partial<{
  [K in MarkdownComponentTag]: ComponentType<MarkdownComponentProps[K]>;
}>;
