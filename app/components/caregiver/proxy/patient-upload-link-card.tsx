import { BanIcon, CopyIcon, LinkIcon, RotateCcwIcon } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { useTranslations } from "~/lib/i18n/context";

type LinkDate = Date | string | null;

export type PatientUploadLinkCardLink = {
  id: string;
  patientId: string;
  status: "active" | "revoked";
  url: string | null;
  tokenHint: string;
  agreementAcceptedAt: LinkDate;
  lastUsedAt: LinkDate;
  revokedAt: LinkDate;
  createdAt: Date | string;
};

type UploadLinkActionData = {
  status?: "success" | "error";
  message?: string;
  link?: PatientUploadLinkCardLink;
};

type PatientUploadLinkCardProps = {
  proxyPatientId: string;
  link: PatientUploadLinkCardLink | null;
  onChanged: () => void;
};

export function PatientUploadLinkCard({
  proxyPatientId,
  link,
  onChanged,
}: PatientUploadLinkCardProps) {
  const t = useTranslations().dashboard.caregiver.uploadLinks;
  const fetcher = useFetcher<UploadLinkActionData>();
  const handledDataRef = useRef<UploadLinkActionData | null>(null);
  const isSubmitting = fetcher.state !== "idle";
  const isActive = link?.status === "active";
  const isRevoked = link?.status === "revoked";

  useEffect(() => {
    if (
      fetcher.state !== "idle" ||
      !fetcher.data ||
      handledDataRef.current === fetcher.data
    ) {
      return;
    }

    handledDataRef.current = fetcher.data;
    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message ?? t.toasts.created);
      onChanged();
      return;
    }

    if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? t.toasts.failed);
    }
  }, [fetcher.data, fetcher.state, onChanged, t.toasts]);

  const copyLink = useCallback(
    async (value: string) => {
      try {
        await navigator.clipboard.writeText(value);
        toast.success(t.toasts.copied);
      } catch {
        toast.error(t.toasts.copyFailed);
      }
    },
    [t.toasts],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LinkIcon className="size-5" aria-hidden />
          {t.title}
        </CardTitle>
        <CardDescription>{t.description}</CardDescription>
        <CardAction>
          {isActive ? (
            <Badge>{t.activeBadge}</Badge>
          ) : isRevoked ? (
            <Badge variant="secondary">{t.revokedBadge}</Badge>
          ) : null}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!link ? (
          <p className="text-muted-foreground text-sm">{t.empty}</p>
        ) : (
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-muted-foreground">
              {isActive ? t.activeDescription : t.revokedDescription}
            </p>
            <p className="text-muted-foreground text-xs">
              {link.agreementAcceptedAt
                ? t.agreementAcceptedTemplate.replace(
                    "{date}",
                    formatLinkDate(link.agreementAcceptedAt),
                  )
                : t.neverUsed}
              {" · "}
              {link.lastUsedAt
                ? t.lastUsedTemplate.replace(
                    "{date}",
                    formatLinkDate(link.lastUsedAt),
                  )
                : t.neverUsed}
            </p>
          </div>
        )}

        {isActive && link.url ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input readOnly value={link.url} aria-label={t.copyButton} />
            <Button
              type="button"
              variant="outline"
              onClick={() => copyLink(link.url ?? "")}
            >
              <CopyIcon data-icon="inline-start" aria-hidden />
              {t.copyButton}
            </Button>
          </div>
        ) : null}

        {isActive ? (
          <fetcher.Form
            method="post"
            action="/api/managed-patient-upload-links"
          >
            <input type="hidden" name="intent" value="revoke" />
            <input type="hidden" name="proxyPatientId" value={proxyPatientId} />
            <input type="hidden" name="linkId" value={link.id} />
            <Button type="submit" variant="destructive" disabled={isSubmitting}>
              <BanIcon data-icon="inline-start" aria-hidden />
              {isSubmitting ? t.revoking : t.revokeButton}
            </Button>
          </fetcher.Form>
        ) : (
          <fetcher.Form
            method="post"
            action="/api/managed-patient-upload-links"
          >
            <input type="hidden" name="intent" value="create" />
            <input type="hidden" name="proxyPatientId" value={proxyPatientId} />
            <Button type="submit" disabled={isSubmitting}>
              <RotateCcwIcon data-icon="inline-start" aria-hidden />
              {isSubmitting ? t.creating : t.createButton}
            </Button>
          </fetcher.Form>
        )}
      </CardContent>
    </Card>
  );
}

function formatLinkDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
