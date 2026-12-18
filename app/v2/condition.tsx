import { useState } from "react";
import type { readRecords } from "~/lib/v2/records.server";
import { useCopy } from "./language";
import type { Save } from "./plan";

type Records = Awaited<ReturnType<typeof readRecords>>;

export function Condition({
  records,
  save,
  busy,
}: {
  records: Records;
  save: Save;
  busy: boolean;
}) {
  const { t } = useCopy();
  const revision = records.snapshot?.revision ?? 0;
  const current = records.snapshot?.manifest?.condition ?? "unknown";
  const [source, setSource] = useState("");
  const [label, setLabel] = useState("");
  const [reviewed, setReviewed] = useState<number | null>(null);
  const sources = records.documents.filter(
    (d) => d.status === "accepted" && d.decision,
  );
  const selected = sources.find((d) => d.decision === source);
  const clearing = source === "unknown";
  const ready =
    clearing ||
    !!(
      label.trim() &&
      (source === "personal" || selected?.quote?.includes(label.trim()))
    );
  const unknown = t("No current selection", "当前未选择", "لم يتم الاختيار");
  const personal = t("My own knowledge", "据我所知", "معرفتي الشخصية");
  const fromRecord = t("From an excerpt", "来自摘录", "من مقتطف");
  function choose(value: string) {
    setLabel("");
    setReviewed(null);
    setSource(value);
  }
  return (
    <section>
      <h2>
        {t("Condition for my records", "我的病情记录", "الحالة في سجلاتي")}
      </h2>
      <p>
        {t(
          "Only you can see this choice. It records your understanding. It does not establish a diagnosis.",
          "仅您可见。这里记录您对病情的理解，不能用于确诊。",
          "لا يرى هذا الاختيار سواك. يعبّر عن فهمك ولا يثبت تشخيصًا.",
        )}
      </p>
      {current === "unknown" ? (
        <p>{unknown}</p>
      ) : (
        <p>
          <strong dir="auto">{current.label}</strong> ·{" "}
          {current.provenance === "record" ? fromRecord : personal}
        </p>
      )}
      {current === "unknown" &&
        records.conditions[0]?.provenance === "record" && (
          <p>
            {t(
              "The source changed. Review the new excerpt before choosing again.",
              "来源已更改。请核对新摘录后再选择。",
              "تغيّر المصدر. راجع المقتطف الجديد قبل الاختيار مجددًا.",
            )}
          </p>
        )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ready || reviewed !== revision || busy) return;
          const saved = await save(
            {
              kind: "condition",
              revision,
              confirmed: true,
              selection: clearing
                ? { provenance: "unknown" }
                : source === "personal"
                  ? { provenance: "personal", label }
                  : { provenance: "record", source, label },
            },
            t("Selection saved", "选择已保存", "حُفظ الاختيار"),
          );
          if (saved) choose("");
        }}
      >
        <label>
          {t("Basis for my choice", "选择依据", "أساس اختياري")}
          <select
            value={source}
            required
            disabled={busy}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">
              {t("Choose a source", "选择来源", "اختر مصدرًا")}
            </option>
            <option value="personal">{personal}</option>
            {sources.map((d) => (
              <option key={d.id} value={d.decision ?? ""}>
                {fromRecord} · {d.date} · {d.quote?.slice(0, 48)}
              </option>
            ))}
            {current !== "unknown" && (
              <option value="unknown">
                {t("Clear selection", "清除选择", "مسح الاختيار")}
              </option>
            )}
          </select>
        </label>
        {source && (
          <>
            {selected && <p dir="auto">{selected.quote}</p>}
            {!clearing && (
              <label>
                {selected
                  ? t(
                      "Copy the exact condition wording above",
                      "从上方原文中复制病情名称",
                      "انسخ اسم الحالة حرفيًا من النص أعلاه",
                    )
                  : t(
                      "Condition in my own words",
                      "用自己的话描述病情",
                      "الحالة بكلماتي",
                    )}
                <input
                  dir="auto"
                  required
                  maxLength={160}
                  disabled={busy}
                  value={label}
                  onChange={(e) => {
                    setLabel(e.target.value);
                    setReviewed(null);
                  }}
                />
              </label>
            )}
            {selected && label.trim() && !ready && (
              <p role="alert">
                {t(
                  "Use wording from this excerpt.",
                  "请使用该摘录中的原文。",
                  "استخدم نصًا من هذا المقتطف.",
                )}
              </p>
            )}
            {((reviewed !== null && reviewed !== revision) ||
              (!selected && !clearing && source !== "personal")) && (
              <p role="alert">
                {t(
                  "Records changed. Review the source again.",
                  "记录已更改，请重新核对来源。",
                  "تغيّرت السجلات. راجع المصدر مرة أخرى.",
                )}
              </p>
            )}
            <p>
              {t(
                "A change updates your records and may replace an existing guide at no charge. Earlier choices stay in your history.",
                "更改将更新病历，并可能免费替换现有指南。此前的选择保留在历史记录中。",
                "يحدّث التغيير سجلاتك وقد يستبدل دليلًا موجودًا مجانًا. تُحفظ اختياراتك السابقة في السجل.",
              )}
            </p>
            <label>
              <input
                type="checkbox"
                checked={reviewed === revision}
                disabled={!ready || busy}
                onChange={(e) =>
                  setReviewed(e.target.checked ? revision : null)
                }
              />
              {t(
                "I reviewed this choice",
                "我已核对本次选择",
                "راجعت هذا الاختيار",
              )}
            </label>
            <button
              type="submit"
              disabled={busy || !ready || reviewed !== revision}
            >
              {t("Save choice", "保存选择", "حفظ الاختيار")}
            </button>
          </>
        )}
      </form>
      {!!records.conditions.length && (
        <details>
          <summary>
            {t("Selection history", "选择历史", "سجل الاختيارات")}
          </summary>
          {records.conditions.map((item) => (
            <article key={item.id}>
              <time dir="ltr">
                {new Date(item.recorded * 1000).toISOString()}
              </time>
              <p>
                <bdi>{item.label ?? t("Cleared", "已清除", "تم المسح")}</bdi>
                {item.provenance === "personal"
                  ? " · " + personal
                  : item.provenance === "record"
                    ? " · " +
                      fromRecord +
                      " · " +
                      item.date +
                      " · " +
                      t("Revision", "版本", "الإصدار") +
                      " " +
                      item.revision
                    : null}
              </p>
            </article>
          ))}
        </details>
      )}
    </section>
  );
}
