import type { ComponentProps } from "react";
import { Streamdown } from "streamdown";

import { cn } from "~/lib/utils";

export type MessageResponseProps = ComponentProps<"div"> & {
  children: string;
  isAnimating?: boolean;
};

/**
 * Renders markdown content using Streamdown
 */
export const MessageResponse = ({
  children,
  isAnimating,
  className,
  ...props
}: MessageResponseProps) => (
  <div
    {...props}
    className={cn(isAnimating && "animate-pulse", className)}
    data-streaming={isAnimating || undefined}
  >
    <Streamdown>{children}</Streamdown>
  </div>
);

// Export both names for compatibility
export { MessageResponse as Response };
