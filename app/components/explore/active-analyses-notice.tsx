import { CardContent } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";

export function ActiveAnalysesNotice({
  tools,
}: {
  tools: ReadonlyArray<{ title: string; status?: { pulse?: boolean } }>;
}) {
  const { attention } = useTranslations();
  const names = tools
    .filter((tool) => tool.status?.pulse)
    .map((tool) => tool.title);
  if (!names.length) return null;
  return (
    <CardContent className="pb-3" aria-live="polite">
      <p className="text-muted-foreground text-sm">
        {attention.analysesInProgress.replace("{tools}", names.join(", "))}
      </p>
    </CardContent>
  );
}
