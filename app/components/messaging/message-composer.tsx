import { SendIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

const MAX_CHARS = 10_000;
const WARN_THRESHOLD = 8_000;
const DANGER_THRESHOLD = 9_000;
const CRITICAL_THRESHOLD = 9_800;

interface MessageComposerProps {
  threadId: string;
  fetcher: ReturnType<typeof useFetcher>;
  onSent?: () => void;
}

export function MessageComposer({
  threadId,
  fetcher,
  onSent,
}: MessageComposerProps) {
  const t = useTranslations().dashboard.messages;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageInputId = useId();
  const [charCount, setCharCount] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    fetcher.submit(formData, { method: "post" });
    if (textareaRef.current) {
      textareaRef.current.value = "";
    }
    setCharCount(0);
    onSent?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      const form = e.currentTarget.form;
      if (form) {
        form.requestSubmit();
      }
    }
  };

  const showCharCount = charCount > WARN_THRESHOLD;

  return (
    <div className="p-4">
      <fetcher.Form method="post" onSubmit={handleSubmit}>
        <input type="hidden" name="action" value="send" />
        <input type="hidden" name="threadId" value={threadId} />
        <div className="flex gap-2">
          <label htmlFor={messageInputId} className="sr-only">
            {t.input.label}
          </label>
          <Textarea
            ref={textareaRef}
            id={messageInputId}
            name="content"
            placeholder={t.input.placeholder}
            className="min-h-[80px] resize-none"
            maxLength={MAX_CHARS}
            onKeyDown={handleKeyDown}
            onChange={(e) => setCharCount(e.target.value.length)}
            required
          />
          <Button
            type="submit"
            size="icon"
            loading={fetcher.state !== "idle"}
            className="shrink-0"
            aria-label={t.input.sendAria}
          >
            <SendIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-muted-foreground text-xs">
            {t.input.shortcutHint}
          </p>
          {showCharCount && (
            <p
              className={cn(
                "text-xs",
                charCount >= CRITICAL_THRESHOLD
                  ? "text-destructive"
                  : charCount >= DANGER_THRESHOLD
                    ? "text-orange-500 dark:text-orange-400"
                    : "text-muted-foreground",
              )}
            >
              {t.composer.charCount
                .replace("{current}", String(charCount))
                .replace("{max}", String(MAX_CHARS))}
            </p>
          )}
        </div>
      </fetcher.Form>
    </div>
  );
}
