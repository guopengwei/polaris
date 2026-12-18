import type { PlanEntry } from "~/lib/v2/commands";
import { useCopy } from "./language";
import type { CaseData } from "./plan";

type Treatment = Extract<PlanEntry, { kind: "context" }>;
export type TreatmentRow = CaseData["plan"][number] & { entry: Treatment };

export function treatmentRows(plan: CaseData["plan"]) {
  return plan.filter(
    (row): row is TreatmentRow => row.entry.kind === "context",
  );
}

export function usePhaseNames() {
  const { t } = useCopy();
  return {
    diagnosis: t("Diagnosis", "诊断", "التشخيص"),
    active: t("Active treatment", "积极治疗", "العلاج النشط"),
    surveillance: t("Surveillance", "随访观察", "المتابعة"),
    chronic: t("Chronic disease", "慢性病", "مرض مزمن"),
    recurrent: t("Recurrent disease", "复发", "مرض متكرر"),
  };
}

export function TreatmentDetails({ entry }: { entry: Treatment }) {
  const phases = usePhaseNames();
  const { t } = useCopy();
  return (
    <span>
      <bdi>{entry.date}</bdi> · {phases[entry.phase]} ·{" "}
      <bdi>{entry.intent}</bdi>
      {entry.regimen && (
        <>
          {" "}
          · <bdi>{entry.regimen}</bdi>
        </>
      )}
      {entry.cycle && (
        <>
          {" "}
          · {t("Cycle", "周期", "الدورة")} {entry.cycle}
        </>
      )}
      {entry.palliative && (
        <>
          {" "}
          · {t("With palliative support", "同时接受姑息支持", "مع دعم تلطيفي")}
        </>
      )}
    </span>
  );
}

export function TreatmentHistory({ rows }: { rows: TreatmentRow[] }) {
  const { t } = useCopy();
  return (
    <section>
      <h2>
        {t(
          "Shared treatment history",
          "已共享的治疗历史",
          "سجل العلاج المشارَك",
        )}
      </h2>
      <p>
        {t(
          "These patient reports were selected for source review. Other entries stay private.",
          "这些自述由患者选定用于病历审核。其他记录仍为私密内容。",
          "اختار المريض هذه الإفادات لمراجعة المصدر. تبقى بقية الإدخالات خاصة.",
        )}
      </p>
      {rows.map(({ id, entry, author, recorded }) => (
        <article key={id} id={`entry-${id}`} tabIndex={-1}>
          <strong>
            <TreatmentDetails entry={entry} />
          </strong>
          <p dir="auto">{entry.text}</p>
          <small>
            <bdi>{author}</bdi> · {t("Saved", "保存于", "تم الحفظ")}{" "}
            <bdi>{new Date(recorded * 1000).toISOString()}</bdi>
          </small>
        </article>
      ))}
    </section>
  );
}
