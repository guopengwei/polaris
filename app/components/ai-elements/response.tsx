import type { ComponentProps } from "react";
import { Streamdown } from "streamdown";

export type MessageResponseProps = ComponentProps<"div"> & {
  children: string;
};

/**
 * Renders markdown content using Streamdown
 */
export const MessageResponse = ({
  children,
  ...props
}: MessageResponseProps) => {
  return (
    <div {...props}>
      <Streamdown>{children}</Streamdown>
    </div>
  );
};

// Export both names for compatibility
export { MessageResponse as Response };
