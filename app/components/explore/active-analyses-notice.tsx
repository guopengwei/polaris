import { CardContent } from "~/components/ui/card";

export function ActiveAnalysesNotice({
  tools,
  label,
}: {
  tools: ReadonlyArray<{ title: string; status?: { pulse?: boolean } }>;
  label: string;
}) {
  const names = tools
    .filter((tool) => tool.status?.pulse)
    .map((tool) => tool.title);
  if (!names.length) return null;
  return (
    <CardContent className="pb-3" aria-live="polite">
      <p className="text-muted-foreground text-sm">
        {label.replace("{tools}", names.join(", "))}
      </p>
    </CardContent>
  );
}
