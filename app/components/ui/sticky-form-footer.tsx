import type * as React from "react";
import { cn } from "~/lib/utils";

interface StickyFormFooterProps {
  children: React.ReactNode;
  className?: string;
}

export function StickyFormFooter({ children, className }: StickyFormFooterProps) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 -mx-4 mt-auto border-t bg-background/95 p-4 backdrop-blur",
        "md:static md:mx-0 md:mt-6 md:border-none md:bg-transparent md:p-0",
        "pb-[calc(env(safe-area-inset-bottom)+1rem)] md:pb-0",
        "print:hidden",
        className,
      )}
    >
      <div className="mx-auto w-full max-w-md md:max-w-none">
        {children}
      </div>
    </div>
  );
}
