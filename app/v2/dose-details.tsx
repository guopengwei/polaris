import type { PlanEntry } from "~/lib/v2/commands";
import { useCopy } from "./language";

export function DoseDetails({
  entry,
}: {
  entry: Extract<PlanEntry, { kind: "dose" }>;
}) {
  const { t, lang } = useCopy();
  return (
    <>
      <p>
        <bdi>{entry.text}</bdi> ·{" "}
        <bdi>
          {entry.quantity} {entry.unit}
        </bdi>{" "}
        ·{" "}
        {entry.asNeeded
          ? t("As needed", "按需", "عند الحاجة")
          : t("Scheduled", "定时", "مجدولة")}
      </p>
      <p>
        <time dateTime={entry.at}>
          {new Date(entry.at).toLocaleString(lang, {
            timeZone: entry.zone,
            timeZoneName: "shortOffset",
          })}
        </time>{" "}
        · <bdi>{entry.zone}</bdi>
      </p>
    </>
  );
}
