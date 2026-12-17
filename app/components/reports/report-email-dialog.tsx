import { MailIcon } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";

type ReportEmailDialogLabels = {
  title: string;
  description: string;
  emailLabel: string;
  emailPlaceholder: string;
  cancel: string;
  send: string;
  sending: string;
  success: string;
  errors: {
    invalidEmail: string;
    rateLimited: string;
    reportNotFound: string;
    pdfGenerating: string;
    pdfUnavailable: string;
    queueUnavailable: string;
    generic: string;
  };
};

type ReportEmailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  endpoint: string | null;
  defaultEmail?: string | null;
  sourceRevision?: string;
  revisionChangedMessage?: string;
  labels: ReportEmailDialogLabels;
};

type EmailRouteErrorCode =
  | "invalid_email"
  | "not_found"
  | "pdf_generating"
  | "pdf_unavailable"
  | "report_revision_changed"
  | "notification_queue_unavailable"
  | "invalid_json"
  | "method_not_allowed";

function resolveErrorMessage(input: {
  status: number;
  errorCode?: EmailRouteErrorCode;
  labels: ReportEmailDialogLabels;
}) {
  if (input.status === 429) {
    return input.labels.errors.rateLimited;
  }

  switch (input.errorCode) {
    case "invalid_email":
      return input.labels.errors.invalidEmail;
    case "not_found":
      return input.labels.errors.reportNotFound;
    case "pdf_generating":
      return input.labels.errors.pdfGenerating;
    case "pdf_unavailable":
      return input.labels.errors.pdfUnavailable;
    case "notification_queue_unavailable":
      return input.labels.errors.queueUnavailable;
    default:
      return input.labels.errors.generic;
  }
}

export function ReportEmailDialog({
  open,
  onOpenChange,
  endpoint,
  defaultEmail,
  sourceRevision,
  revisionChangedMessage,
  labels,
}: ReportEmailDialogProps) {
  const [to, setTo] = useState(defaultEmail ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTo(defaultEmail ?? "");
  }, [defaultEmail, open]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedEmail = to.trim();
    if (!trimmedEmail) {
      toast.error(labels.errors.invalidEmail);
      return;
    }

    if (!endpoint) {
      toast.error(labels.errors.reportNotFound);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ to: trimmedEmail, sourceRevision }),
      });

      let payload:
        | {
            ok?: boolean;
            error?: EmailRouteErrorCode;
          }
        | undefined;

      try {
        payload = (await response.json()) as typeof payload;
      } catch {
        payload = undefined;
      }

      if (response.ok && payload?.ok) {
        toast.success(labels.success);
        onOpenChange(false);
        return;
      }

      if (
        payload?.error === "report_revision_changed" &&
        revisionChangedMessage
      ) {
        toast.error(revisionChangedMessage);
        return;
      }
      const message = resolveErrorMessage({
        status: response.status,
        errorCode: payload?.error,
        labels,
      });
      toast.error(message);
    } catch {
      toast.error(labels.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isSubmitting) {
          return;
        }
        onOpenChange(nextOpen);
      }}
    >
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="flex items-center gap-2">
            <MailIcon className="size-4" aria-hidden />
            {labels.title}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {labels.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="report-email-to">{labels.emailLabel}</Label>
            <Input
              id="report-email-to"
              type="email"
              autoComplete="email"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={to}
              onChange={(event) => setTo(event.currentTarget.value)}
              placeholder={labels.emailPlaceholder}
              required
              disabled={isSubmitting}
            />
          </div>

          <ResponsiveDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {labels.cancel}
            </Button>
            <Button type="submit" disabled={isSubmitting || !endpoint}>
              {isSubmitting ? labels.sending : labels.send}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

export type { ReportEmailDialogLabels, ReportEmailDialogProps };
