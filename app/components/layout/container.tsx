import type * as React from "react";
import { cn } from "~/lib/utils";

type ContainerMaxWidth = "120rem" | "7xl" | "none";
type ContainerPadding = "app" | "default" | "none";
type ContainerAlign = "center" | "start";

export function Container({
  maxWidth = "none",
  padding = "default",
  align = "center",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  maxWidth?: ContainerMaxWidth;
  padding?: ContainerPadding;
  align?: ContainerAlign;
}) {
  return (
    <div
      className={cn(
        "w-full",
        maxWidth === "7xl" && "max-w-7xl",
        maxWidth === "120rem" && "max-w-[120rem]",
        maxWidth !== "none" && align === "center" && "mx-auto",
        padding === "default" && "px-4 sm:px-6 lg:px-8",
        padding === "app" && "px-3 sm:px-6 lg:px-8",
        className,
      )}
      {...props}
    />
  );
}
