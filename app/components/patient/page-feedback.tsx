import { useMemo, useState } from "react";

import { Button } from "~/components/ui/button";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { submitUxFeedback } from "~/lib/ux-analytics/client";
import type {
  UxFeedbackPage,
  UxFeedbackReason,
} from "~/lib/ux-analytics/schema";

type PageFeedbackProps = {
  page: UxFeedbackPage;
  className?: string;
};

export function PageFeedback({ page, className }: PageFeedbackProps) {
  const t = useTranslations().common.pageFeedback;
  const [choice, setChoice] = useState<"yes" | "no" | null>(null);
  const [reason, setReason] = useState<UxFeedbackReason | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);

  const reasons: Array<{ id: UxFeedbackReason; label: string }> = useMemo(
    () => [
      { id: "not_sure_next", label: t.reasons.notSureNext },
      { id: "too_confusing", label: t.reasons.tooConfusing },
      { id: "too_technical", label: t.reasons.tooTechnical },
      { id: "missing_info", label: t.reasons.missingInfo },
      { id: "bug", label: t.reasons.bug },
      { id: "other", label: t.reasons.other },
    ],
    [t.reasons],
  );

  const send = async (payload: {
    helpful: boolean;
    reason?: UxFeedbackReason;
  }) => {
    if (sending || submitted) return;
    setSending(true);
    try {
      await submitUxFeedback({ page, ...payload });
      setSubmitted(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      className={cn(
        "rounded-2xl border border-border/60 bg-muted/10 p-4 text-sm shadow-sm",
        className,
      )}
      aria-label={t.ariaLabel}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-semibold">{t.title}</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {submitted ? t.thanks : t.description}
          </p>
        </div>

        {submitted ? null : (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={choice === "yes" ? "default" : "outline"}
              size="sm"
              disabled={sending}
              onClick={() => {
                setChoice("yes");
                void send({ helpful: true });
              }}
            >
              {t.actions.yes}
            </Button>
            <Button
              type="button"
              variant={choice === "no" ? "default" : "outline"}
              size="sm"
              disabled={sending}
              onClick={() => setChoice("no")}
            >
              {t.actions.no}
            </Button>
          </div>
        )}
      </div>

      {submitted || choice !== "no" ? null : (
        <div className="mt-4 space-y-3">
          <p className="font-medium text-sm">{t.reasonPrompt}</p>
          <div className="flex flex-wrap gap-2">
            {reasons.map((option) => (
              <Button
                key={option.id}
                type="button"
                variant={reason === option.id ? "default" : "outline"}
                size="sm"
                disabled={sending}
                onClick={() => {
                  setReason(option.id);
                  void send({ helpful: false, reason: option.id });
                }}
              >
                {option.label}
              </Button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={sending}
              onClick={() => void send({ helpful: false })}
            >
              {t.actions.skip}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
