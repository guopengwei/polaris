import { useState } from "react";
import type { assignedSources } from "~/lib/v2/attestation.server";
import type { readRecords } from "~/lib/v2/records.server";
import { useCopy } from "./language";
import type { Save } from "./plan";
import { TreatmentDetails, type TreatmentRow } from "./treatment-history";

type Brief = NonNullable<
  Awaited<ReturnType<typeof assignedSources>>[number]["brief"]
>;
function useLabels() {
  const { t } = useCopy();
  return [
    ["goal", t("My goal", "我的目标", "هدفي")],
    [
      "change",
      t("Since my last visit", "上次就诊以来的变化", "منذ زيارتي الأخيرة"),
    ],
    ["therapy", t("Current treatment", "当前治疗", "العلاج الحالي")],
    [
      "uncertainty",
      t("What is unclear", "尚不明确的事项", "ما لا يزال غير واضح"),
    ],
    ["handoff", t("Open follow-up", "待跟进事项", "المتابعة المعلقة")],
    ["question", t("My question", "我的问题", "سؤالي")],
  ] as const;
}
export function PatientBrief({ brief }: { brief: Brief }) {
  const { t } = useCopy();
  const fields = useLabels();
  return (
    <>
      <h3>{t("From the patient", "患者自述", "من المريض")}</h3>
      <dl>
        {fields.map(
          ([id, label]) =>
            brief[id] && (
              <div key={id}>
                <dt>{label}</dt>
                <dd dir="auto">{brief[id]}</dd>
              </div>
            ),
        )}
      </dl>
    </>
  );
}

export function ShareSource({
  busy,
  history,
  physician,
  prior,
  decision,
  save,
}: {
  busy: boolean;
  history: TreatmentRow[];
  physician: { id: string; name: string; credential: string };
  prior:
    | Awaited<
        ReturnType<typeof readRecords>
      >["documents"][number]["shares"][number]
    | undefined;
  decision: string;
  save: Save;
}) {
  const { t } = useCopy();
  const fields = useLabels();
  const [include, setInclude] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [empty, setEmpty] = useState(false);
  if (prior && !prior.stopped)
    return (
      <article>
        <strong>
          {t("Shared with", "已共享给", "تمت المشاركة مع")}{" "}
          <bdi>{physician.name}</bdi>
        </strong>
        {prior.brief && (
          <>
            <PatientBrief brief={prior.brief} />
            {history
              .filter((h) => prior.brief?.history?.includes(h.id))
              .map(({ id, entry }) => (
                <p key={id}>
                  <TreatmentDetails entry={entry} /> · <bdi>{entry.text}</bdi>
                </p>
              ))}
          </>
        )}
        <details>
          <summary>
            {t(
              "Stop sharing this source with",
              "停止向以下人员共享此来源",
              "إيقاف مشاركة هذا المصدر مع",
            )}{" "}
            <bdi>{physician.name}</bdi>
          </summary>
          <p>
            {t(
              "This ends access to the original, excerpt and brief. Guide copies citing this source also close. Sharing the source again won’t reopen them. Treatment entries shared through another source stay visible. You keep the record and any reply. Downloaded copies cannot be recalled.",
              "对方将无法再通过此来源查看原件、摘录和自述。引用此来源的指南副本也会停止共享。再次共享此来源不会恢复这些副本。通过其他来源共享的治疗记录仍可见。您会保留病历和回复。已下载的副本无法收回。",
              "سينتهي الوصول إلى الأصل والمقتطف والملخص. ستتوقف أيضًا مشاركة نسخ الدليل التي تستشهد بهذا المصدر. لن تعود هذه النسخ عند إعادة مشاركة المصدر. ستبقى إدخالات العلاج المشارَكة عبر مصدر آخر ظاهرة. ستحتفظ بالسجل وأي رد. لا يمكن استرجاع النسخ التي تم تنزيلها.",
            )}
          </p>
          <button
            disabled={busy}
            type="button"
            onClick={() =>
              save(
                { kind: "stopSource", assignment: prior.id, confirmed: true },
                t("Sharing stopped", "已停止共享", "توقفت المشاركة"),
              )
            }
          >
            {t("Confirm stop sharing", "确认停止共享", "تأكيد إيقاف المشاركة")}
          </button>
        </details>
      </article>
    );
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const body = new FormData(event.currentTarget);
        const brief: Brief = { reviewed: true };
        if (include) {
          for (const [id] of fields) {
            const value = String(body.get(id) ?? "").trim();
            if (value) brief[id] = value;
          }
          if (selected.length) brief.history = selected;
          if (!selected.length && !fields.some(([id]) => brief[id])) {
            setEmpty(true);
            return;
          }
        }
        if (
          await save(
            {
              kind: "shareSource",
              grant: physician.id,
              credential: physician.credential,
              previous: prior?.id ?? null,
              decision,
              brief: include ? brief : undefined,
            },
            t("Source shared", "来源已共享", "تمت مشاركة المصدر"),
          )
        ) {
          setSelected([]);
          setInclude(false);
          setReviewed(false);
        }
      }}
    >
      {prior && (
        <p>
          {t(
            "Sharing stopped. Review the source and choose what to include before sharing again with",
            "已停止共享。重新共享前，请核对来源并选择要发送给以下人员的内容",
            "توقفت المشاركة. راجع المصدر واختر ما تريد تضمينه قبل المشاركة مجددًا مع",
          )}{" "}
          <bdi>{physician.name}</bdi>
        </p>
      )}
      <label>
        <input
          type="checkbox"
          checked={include}
          onChange={(event) => {
            setEmpty(false);
            setReviewed(false);
            setSelected([]);
            setInclude(event.target.checked);
          }}
        />
        {t(
          "Include a patient brief for",
          "一并发送患者自述给",
          "إرفاق ملخص للمريض إلى",
        )}{" "}
        {physician.name}
      </label>
      {include && (
        <fieldset>
          <legend>
            {t(
              "Share only what you enter or select here",
              "仅共享在此填写或选中的内容",
              "شارك فقط ما تكتبه أو تختاره هنا",
            )}
          </legend>
          {fields.map(([id, label]) => (
            <label key={id}>
              {label}
              <input
                dir="auto"
                name={id}
                maxLength={240}
                onChange={() => {
                  setEmpty(false);
                  setReviewed(false);
                }}
              />
            </label>
          ))}
          {history.length > 0 && (
            <fieldset>
              <legend>
                {t(
                  "Treatment history (optional)",
                  "治疗历史（可选）",
                  "سجل العلاج (اختياري)",
                )}
              </legend>
              <p>
                {t(
                  "Choose up to 12 entries. Each includes your note, treatment details, name and save time.",
                  "最多选择12条。每条均包括您的备注、治疗详情、姓名及保存时间。",
                  "اختر حتى 12 إدخالًا. يشمل كل إدخال ملاحظتك وتفاصيل العلاج واسمك ووقت الحفظ.",
                )}
              </p>
              {history.map(({ id, entry, author, recorded }) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(id)}
                    disabled={selected.length >= 12 && !selected.includes(id)}
                    onChange={(event) => {
                      setReviewed(false);
                      setEmpty(false);
                      setSelected(
                        event.target.checked
                          ? [...selected, id]
                          : selected.filter((other) => other !== id),
                      );
                    }}
                  />
                  <bdi>{entry.text}</bdi> <TreatmentDetails entry={entry} />
                  <small>
                    <bdi>{author}</bdi> ·{" "}
                    <bdi>{new Date(recorded * 1000).toISOString()}</bdi>
                  </small>
                </label>
              ))}
            </fieldset>
          )}
          {empty && (
            <p role="alert">
              {t(
                "Enter at least one detail.",
                "请至少填写一项。",
                "أدخل معلومة واحدة على الأقل.",
              )}
            </p>
          )}
          <label>
            <input
              type="checkbox"
              required
              checked={reviewed}
              onChange={(event) => setReviewed(event.target.checked)}
            />
            {t(
              "I reviewed this brief for",
              "我已核对这份自述，发送给",
              "راجعت هذا الملخص لمشاركته مع",
            )}{" "}
            {physician.name}
          </label>
        </fieldset>
      )}
      <button type="submit" disabled={busy}>
        {include
          ? t(
              "Share original, excerpt and brief with",
              "共享原件、摘录与自述给",
              "مشاركة الأصل والمقتطف والملخص مع",
            )
          : t(
              "Share original and excerpt with",
              "与下列人员共享原件与摘录",
              "مشاركة الأصل والمقتطف مع",
            )}{" "}
        {physician.name}
      </button>
    </form>
  );
}
