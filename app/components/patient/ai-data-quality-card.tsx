import {
  AlertTriangleIcon,
  BookOpenIcon,
  ClockIcon,
  FileTextIcon,
  GaugeIcon,
  ShieldCheckIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type AiDataQualityCardProps = {
  updatedAt?: string | null;
  documentCount?: number | null;
  sourceCount?: number | null;
  missingInfoCount?: number | null;
  confidence?: ReactNode;
  hasNewerData?: boolean;
  notes?: string[];
  className?: string;
};

type MetaRowProps = {
  icon: ReactNode;
  label: string;
  value: ReactNode;
};

function MetaRow({ icon, label, value }: MetaRowProps) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs">{label}</p>
        <div className="break-words font-medium text-sm">{value}</div>
      </div>
    </div>
  );
}

export function AiDataQualityCard({
  updatedAt,
  documentCount,
  sourceCount,
  missingInfoCount,
  confidence,
  hasNewerData = false,
  notes,
  className,
}: AiDataQualityCardProps) {
  const t = useTranslations().common.aiDataQuality;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });

  const updatedRelative = updatedAt ? formatRelativeTime(updatedAt) : "";
  const updatedLabel = updatedRelative || t.values.unknown;
  const recordsLabel =
    typeof documentCount === "number"
      ? t.values.recordsTemplate.replace("{count}", String(documentCount))
      : t.values.unknown;
  const sourcesLabel =
    typeof sourceCount === "number"
      ? t.values.sourcesTemplate.replace("{count}", String(sourceCount))
      : null;
  const missingLabel =
    typeof missingInfoCount === "number"
      ? missingInfoCount === 0
        ? t.values.missingNone
        : t.values.missingTemplate.replace("{count}", String(missingInfoCount))
      : null;

  return (
    <div
      className={cn(
        "space-y-3 rounded-2xl border border-border/60 bg-muted/10 p-4 text-sm shadow-sm",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-primary shadow-sm dark:bg-black/30">
          <ShieldCheckIcon className="size-4" aria-hidden />
        </div>
        <div className="min-w-0 space-y-1">
          <h2 className="m-0 font-semibold text-sm">{t.title}</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {t.description}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MetaRow
          icon={<ClockIcon className="size-4" aria-hidden />}
          label={t.fields.updated}
          value={updatedLabel}
        />
        <MetaRow
          icon={<FileTextIcon className="size-4" aria-hidden />}
          label={t.fields.records}
          value={recordsLabel}
        />
        {sourcesLabel ? (
          <MetaRow
            icon={<BookOpenIcon className="size-4" aria-hidden />}
            label={t.fields.sources}
            value={sourcesLabel}
          />
        ) : null}
        {missingLabel ? (
          <MetaRow
            icon={<AlertTriangleIcon className="size-4" aria-hidden />}
            label={t.fields.missing}
            value={missingLabel}
          />
        ) : null}
        {confidence ? (
          <MetaRow
            icon={<GaugeIcon className="size-4" aria-hidden />}
            label={t.fields.confidence}
            value={confidence}
          />
        ) : null}
      </div>

      {hasNewerData ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="space-y-1">
            <p className="font-semibold text-sm">{t.warnings.newerDataTitle}</p>
            <p className="text-sm leading-relaxed">
              {t.warnings.newerDataDescription}
            </p>
          </div>
        </div>
      ) : null}

      {notes && notes.length > 0 ? (
        <ul className="space-y-2 text-muted-foreground text-sm">
          {notes.map((note) => (
            <li key={note} className="flex items-start gap-2">
              <span className="mt-1 font-bold text-primary">•</span>
              <span className="leading-relaxed">{note}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="text-muted-foreground text-xs leading-relaxed">
        {t.caveat}
      </p>
    </div>
  );
}
