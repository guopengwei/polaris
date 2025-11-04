import { cn } from "~/lib/utils";

interface TypingIndicatorProps {
  name?: string;
  className?: string;
}

export function TypingIndicator({ name, className }: TypingIndicatorProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 text-muted-foreground text-sm",
        className,
      )}
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flex gap-1">
        <span
          className="size-2 animate-bounce rounded-full bg-current"
          style={{ animationDelay: "0ms" }}
        />
        <span
          className="size-2 animate-bounce rounded-full bg-current"
          style={{ animationDelay: "150ms" }}
        />
        <span
          className="size-2 animate-bounce rounded-full bg-current"
          style={{ animationDelay: "300ms" }}
        />
      </div>
      <span>{name ? `${name} is typing...` : "Typing..."}</span>
    </div>
  );
}
