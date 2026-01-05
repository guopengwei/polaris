import type {
  DataGap,
  MolecularMarker,
  PrehabAction,
  SideEffectProfile,
  TimelinePhase,
  TreatmentPath,
} from "@workers/guideline/types";
import { AlertCircle, CheckCircle2, InfoIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "~/components/ui/badge";
import { Markdown } from "~/components/ui/markdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useTranslations } from "~/lib/i18n/context";

type BadgeVariantName = "default" | "secondary" | "destructive" | "outline";

type BadgeDisplayConfig = {
  variant: BadgeVariantName;
  label: string;
  className?: string;
};

function formatBadgeLabel(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function resolveBadgeConfig(
  value: unknown,
  variants: Record<string, BadgeDisplayConfig>,
  fallbackLabel: string,
  context: string,
): BadgeDisplayConfig {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized && normalized in variants) {
      const known = variants[normalized];
      if (known) {
        return known;
      }
    }

    if (normalized && typeof window !== "undefined") {
      console.warn(
        `[GuidelineBadge] Unknown ${context} value "${value}". Falling back to outline badge.`,
      );
    }

    return {
      variant: "outline",
      label: formatBadgeLabel(value, fallbackLabel),
    };
  }

  if (value != null && typeof window !== "undefined") {
    console.warn(
      `[GuidelineBadge] Expected ${context} to be a string, received:`,
      value,
    );
  }

  return { variant: "outline", label: fallbackLabel };
}

// ============================================================================
// Priority Badge
// ============================================================================

export function PriorityBadge({
  priority,
}: {
  priority: "critical" | "important" | "helpful";
}) {
  const t = useTranslations().dashboard.guidelines.components.utils.priority;
  const variants = {
    critical: {
      variant: "destructive" as const,
      label: t.critical,
    },
    important: {
      variant: "default" as const,
      label: t.important,
    },
    helpful: {
      variant: "secondary" as const,
      label: t.helpful,
    },
  };

  const config = resolveBadgeConfig(priority, variants, t.unknown, "priority");

  return <Badge variant={config.variant}>{config.label}</Badge>;
}

// ============================================================================
// Urgency Badge
// ============================================================================

export function UrgencyBadge({
  urgency,
}: {
  urgency: "immediate" | "high" | "moderate";
}) {
  const t = useTranslations().dashboard.guidelines.components.utils.urgency;
  const variants = {
    immediate: {
      variant: "destructive" as const,
      label: t.immediate,
    },
    high: { variant: "default" as const, label: t.high },
    moderate: {
      variant: "secondary" as const,
      label: t.moderate,
    },
  };

  const config = resolveBadgeConfig(urgency, variants, t.unknown, "urgency");

  return <Badge variant={config.variant}>{config.label}</Badge>;
}

// ============================================================================
// Marker Type Badge
// ============================================================================

export function MarkerTypeBadge({
  markerType,
}: {
  markerType: "prognostic" | "predictive" | "both";
}) {
  const t = useTranslations().dashboard.guidelines.components.utils.markerType;
  const variants = {
    prognostic: {
      variant: "outline" as const,
      label: t.prognostic,
    },
    predictive: {
      variant: "default" as const,
      label: t.predictive,
    },
    both: { variant: "secondary" as const, label: t.both },
  };

  const config = resolveBadgeConfig(
    markerType,
    variants,
    t.unknown,
    "markerType",
  );

  return <Badge variant={config.variant}>{config.label}</Badge>;
}

// ============================================================================
// Biomarker Table
// ============================================================================

export function BiomarkerTable({ markers }: { markers: MolecularMarker[] }) {
  const t =
    useTranslations().dashboard.guidelines.components.utils.biomarkerTable;
  if (markers.length === 0) {
    return <p className="text-muted-foreground text-sm">{t.empty}</p>;
  }

  return (
    <div className="space-y-4">
      {markers.map((marker, idx) => (
        <div
          key={`${marker.biomarker}-${marker.result}-${idx}`}
          className="space-y-4 rounded-lg border bg-card/40 p-4"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1">
              <p className="font-semibold text-muted-foreground text-xs uppercase">
                {t.biomarker}
              </p>
              <p className="break-words font-semibold text-lg">
                {marker.biomarker}
              </p>
            </div>
            <MarkerTypeBadge markerType={marker.markerType} />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-md border bg-background p-3">
              <p className="font-semibold text-muted-foreground text-xs uppercase">
                {t.result}
              </p>
              <p className="break-words text-sm">{marker.result}</p>
            </div>
            <div className="rounded-md border bg-background p-3 md:col-span-2">
              <p className="font-semibold text-muted-foreground text-xs uppercase">
                {t.significance}
              </p>
              <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
                {marker.significance}
              </Markdown>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Data Gaps Alert
// ============================================================================

export function DataGapsAlert({ gaps }: { gaps: DataGap[] }) {
  if (gaps.length === 0) return null;

  return (
    <div className="space-y-3">
      {gaps.map((gap, idx) => (
        <div
          key={`${gap.missingTest}-${gap.urgency}-${idx}`}
          className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <p className="break-words font-semibold text-sm">
                {gap.missingTest}
              </p>
              <UrgencyBadge urgency={gap.urgency} />
            </div>
            <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
              {gap.rationale}
            </Markdown>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Treatment Timeline
// ============================================================================

export function TreatmentTimeline({ phases }: { phases: TimelinePhase[] }) {
  const t = useTranslations().dashboard.guidelines.components.utils.timeline;
  if (phases.length === 0) {
    return <p className="text-muted-foreground text-sm">{t.notAvailable}</p>;
  }

  const sorted = [...phases].sort((a, b) => a.sequence - b.sequence);

  return (
    <div className="space-y-4">
      {sorted.map((phase, idx) => (
        <div key={`${phase.phase}-${phase.sequence}`} className="relative pl-8">
          {/* Timeline connector */}
          {idx < sorted.length - 1 && (
            <div className="absolute top-8 bottom-[-16px] left-[11px] w-0.5 bg-border" />
          )}

          {/* Timeline dot */}
          <div className="absolute top-1 left-0 flex size-6 items-center justify-center rounded-full border-2 border-primary bg-background">
            <div className="size-2 rounded-full bg-primary" />
          </div>

          {/* Content */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="break-words font-semibold">{phase.phase}</p>
              <Badge variant="outline">{phase.estimatedDuration}</Badge>
            </div>
            <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
              {phase.description}
            </Markdown>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Treatment Path Card
// ============================================================================

export function TreatmentPathCard({ path }: { path: TreatmentPath }) {
  const { dashboard, common } = useTranslations();
  const t = dashboard.guidelines.components.utils.treatmentPath;
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex items-start justify-between gap-2">
        <h4 className="break-words font-semibold">{path.pathName}</h4>
        <Badge variant="outline">
          {common.sources.nccn} {path.nccnCategory}
        </Badge>
      </div>

      <div className="space-y-2">
        <div>
          <p className="break-words font-medium text-sm">{t.protocol}</p>
          <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 [&_ul]:mt-1 [&_ul]:ml-0 [&_ul]:list-inside [&_ul]:list-disc [&_ul]:space-y-1">
            {path.protocol
              .map((step) => step.trim().replace(/^[•*-]\s+/, ""))
              .filter(Boolean)
              .map((step) => `- ${step}`)
              .join("\n")}
          </Markdown>
        </div>

        <div>
          <p className="break-words font-medium text-sm">{t.mechanism}</p>
          <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
            {path.mechanism}
          </Markdown>
        </div>

        <div>
          <p className="break-words font-medium text-sm">{t.evidence}</p>
          <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
            {path.evidenceLevel}
          </Markdown>
        </div>

        {path.contraindicationWarnings.length > 0 && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3">
            <p className="mb-2 flex items-center gap-2 break-words font-semibold text-destructive text-sm">
              <AlertCircle className="size-4" />
              {t.contraindications}
            </p>
            <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-destructive/90">
              {path.contraindicationWarnings
                .map((warning) => warning.trim().replace(/^[•*-]\s+/, ""))
                .map((warning) => `- ${warning}`)
                .join("\n")}
            </Markdown>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Side Effect Matrix Table
// ============================================================================

export function SideEffectMatrix({
  profiles,
}: {
  profiles: SideEffectProfile[];
}) {
  const t =
    useTranslations().dashboard.guidelines.components.utils.sideEffectMatrix;
  if (profiles.length === 0) {
    return <p className="text-muted-foreground text-sm">{t.empty}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table className="[&_th]:!whitespace-normal [&_td]:!whitespace-normal [&_td]:break-words [&_td]:align-top [&_th]:align-top">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[150px]">{t.drug}</TableHead>
            <TableHead>{t.acute}</TableHead>
            <TableHead>{t.cumulative}</TableHead>
            <TableHead>{t.longTerm}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {profiles.map((profile, idx) => (
            <TableRow key={`${profile.drug}-${idx}`}>
              <TableCell className="font-medium">{profile.drug}</TableCell>
              <TableCell>
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 [&_ul]:ml-0 [&_ul]:list-inside [&_ul]:list-disc [&_ul]:space-y-1">
                  {profile.acute
                    .map((effect) => effect.trim().replace(/^[•*-]\s+/, ""))
                    .filter(Boolean)
                    .map((effect) => `- ${effect}`)
                    .join("\n")}
                </Markdown>
              </TableCell>
              <TableCell>
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 [&_ul]:ml-0 [&_ul]:list-inside [&_ul]:list-disc [&_ul]:space-y-1">
                  {profile.cumulative
                    .map((effect) => effect.trim().replace(/^[•*-]\s+/, ""))
                    .filter(Boolean)
                    .map((effect) => `- ${effect}`)
                    .join("\n")}
                </Markdown>
              </TableCell>
              <TableCell>
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 [&_ul]:ml-0 [&_ul]:list-inside [&_ul]:list-disc [&_ul]:space-y-1">
                  {profile.longTerm
                    .map((effect) => effect.trim().replace(/^[•*-]\s+/, ""))
                    .filter(Boolean)
                    .map((effect) => `- ${effect}`)
                    .join("\n")}
                </Markdown>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ============================================================================
// Prehabilitation Checklist
// ============================================================================

export function PrehabChecklist({ actions }: { actions: PrehabAction[] }) {
  const t = useTranslations().dashboard.guidelines.components.utils.prehab;
  if (actions.length === 0) {
    return <p className="text-muted-foreground text-sm">{t.empty}</p>;
  }

  return (
    <div className="space-y-3">
      {actions.map((action, idx) => (
        <div
          key={`${action.action.slice(0, 30)}-${idx}`}
          className="flex gap-3 rounded-lg border p-4"
        >
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
          <div className="flex-1 space-y-1">
            <p className="break-words font-semibold text-sm">{action.action}</p>
            <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
              {action.rationale}
            </Markdown>
            <p className="break-words text-muted-foreground text-xs">
              <span className="font-medium">{t.timing}</span> {action.timing}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Section Card Wrapper
// ============================================================================

export function SectionCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4 rounded-lg border bg-card p-6">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-semibold text-lg">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// ============================================================================
// Info Callout
// ============================================================================

export function InfoCallout({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
      <InfoIcon className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-400" />
      <div className="flex-1 text-sm">{children}</div>
    </div>
  );
}
