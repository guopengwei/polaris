import { PaperclipIcon, SendIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

const MAX_CHARS = 10_000;

interface MessageComposerProps {
  threadId: string;
  fetcher: ReturnType<typeof useFetcher>;
  onSent?: () => void;
  className?: string;
}

export function MessageComposer({
  threadId,
  fetcher,
  onSent,
  className,
}: MessageComposerProps) {
  const t = useTranslations().dashboard.messages;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const submittedValueRef = useRef<string | null>(null);
  const messageInputId = useId();
  const [value, setValue] = useState("");

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    if (value.length === 0) {
      textarea.style.height = "auto";
    }

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
  }, [value]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;

    const formData = new FormData();
    formData.append("action", "send");
    formData.append("threadId", threadId);
    formData.append("content", value);

    submittedValueRef.current = value;
    fetcher.submit(formData, { method: "post" });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  const isSending = fetcher.state !== "idle";
  const fetcherData = fetcher.data as
    | { status?: "success" | "error" }
    | undefined;

  useEffect(() => {
    if (fetcher.state !== "idle") {
      return;
    }

    if (submittedValueRef.current && fetcherData?.status === "success") {
      setValue("");
      submittedValueRef.current = null;
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.focus();
      }
      onSent?.();
    }
  }, [fetcher.state, fetcherData, onSent]);

  return (
    <div
      className={cn(
        "bg-background px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]",
        className,
      )}
    >
      <form
        onSubmit={handleSubmit}
        className="relative flex items-end gap-2 rounded-xl border bg-muted/30 p-2 shadow-sm transition-all focus-within:border-primary/50 focus-within:bg-background focus-within:ring-1 focus-within:ring-primary/20"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0 text-muted-foreground hover:text-foreground md:h-9 md:w-9"
              disabled={isSending}
            >
              <PaperclipIcon className="size-5" />
              <span className="sr-only">{t.composer.attachFile}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t.composer.attachFileComingSoon}</TooltipContent>
        </Tooltip>

        <label htmlFor={messageInputId} className="sr-only">
          {t.input.label}
        </label>
        <Textarea
          ref={textareaRef}
          id={messageInputId}
          name="content"
          placeholder={t.input.placeholder}
          className="max-h-[150px] min-h-[36px] flex-1 resize-none border-0 bg-transparent p-2 text-sm placeholder:text-muted-foreground focus-visible:ring-0"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_CHARS}
          disabled={isSending}
          rows={1}
        />

        <Button
          type="submit"
          size="icon"
          disabled={!value.trim() || isSending}
          className={cn(
            "h-11 w-11 shrink-0 transition-all md:h-9 md:w-9",
            value.trim() ? "opacity-100" : "opacity-50",
          )}
          aria-label={t.input.sendAria}
        >
          <SendIcon className="size-4" />
        </Button>
      </form>
      <div className="mt-1 flex justify-between px-1 text-[10px] text-muted-foreground">
        <span className="hidden md:flex">{t.input.shortcutHint}</span>
        {value.length > 8000 && (
          <span>
            {value.length} / {MAX_CHARS}
          </span>
        )}
      </div>
    </div>
  );
}
