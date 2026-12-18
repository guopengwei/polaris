import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

type Readers = CaseData["members"];
type Copy = { text: string; recipients: string[] };
const empty = (): Copy => ({ text: "", recipients: [] });
function ready(copy: Copy, readers: Readers) {
  return (
    !!copy.text.trim() &&
    copy.recipients.length > 0 &&
    copy.recipients.length <= 12 &&
    copy.recipients.every((id) => readers.some((m) => m.id === id))
  );
}

function Editor({
  copy,
  change,
  readers,
  label,
}: {
  copy: Copy;
  change: (value: Copy) => void;
  readers: Readers;
  label: string;
}) {
  const { t, scope } = useCopy();
  const unavailable = copy.recipients.some(
    (id) => !readers.some((m) => m.id === id),
  );
  return (
    <fieldset>
      <legend>{label}</legend>
      <label>
        {t("Text to share", "分享的内容", "النص المراد مشاركته")}
        <textarea
          dir="auto"
          required
          maxLength={2000}
          value={copy.text}
          onChange={(e) => change({ ...copy, text: e.target.value })}
        />
      </label>
      <strong>
        {t("Also visible to", "同时分享给", "يظهر أيضًا لمن تختار")}
      </strong>
      {readers.map((m) => (
        <label key={m.id}>
          <input
            type="checkbox"
            checked={copy.recipients.includes(m.id)}
            onChange={(e) =>
              change({
                ...copy,
                recipients: e.target.checked
                  ? [...copy.recipients, m.id]
                  : copy.recipients.filter((id) => id !== m.id),
              })
            }
          />
          <bdi>{m.name}</bdi> · {scope(m.scope)}
        </label>
      ))}
      {unavailable && (
        <div role="alert">
          <p>
            {t(
              "Access changed. Choose the audience again.",
              "权限已更改，请重新选择接收人。",
              "تغيّر الوصول. اختر المستلمين مجددًا.",
            )}
          </p>
          <button
            type="button"
            onClick={() => change({ ...copy, recipients: [] })}
          >
            {t("Clear recipients", "清除接收人", "إزالة المستلمين")}
          </button>
        </div>
      )}
    </fieldset>
  );
}

export function VisitFollowUp({
  visit,
  members,
  save,
  busy,
}: {
  visit: string;
  members: Readers;
  save: Save;
  busy: boolean;
}) {
  const { t, lang, scope } = useCopy();
  const [summary, setSummary] = useState<Copy>(empty);
  const [tasks, setTasks] = useState<{ key: string; copy: Copy }[]>([]);
  const [preview, setPreview] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const family = members.filter((m) => m.circleReader === 1);
  const helpers = members.filter(
    (m) =>
      m.taskReader === 1 && (m.scope === "coordinate" || m.navigator === 1),
  );
  const valid =
    ready(summary, family) && tasks.every((row) => ready(row.copy, helpers));
  const parts = [{ key: visit, copy: summary }, ...tasks];
  const audience = (copy: Copy) =>
    copy.recipients
      .map((id) => members.find((m) => m.id === id))
      .map((m) => (m ? m.name + " · " + scope(m.scope) : ""))
      .join(", ");
  const fingerprint = JSON.stringify([
    visit,
    parts,
    parts.map(({ copy }) => audience(copy)),
  ]);
  const reviewing = valid && preview === fingerprint;
  const risk = parts.some(({ copy }) => detectAcuteRisk(copy.text));
  const summaryLabel = t("Visit summary", "就诊小结", "ملخص الزيارة");
  const taskLabel = t("Task", "任务", "مهمة");
  function edit() {
    setPreview("");
    setConfirmed(false);
  }
  return (
    <details>
      <summary>
        {t("Review a visit update", "核对就诊动态", "مراجعة تحديث الزيارة")}
      </summary>
      <p>
        {t(
          "Write what you want to share. Your private draft, visit details and questions stay separate. No care team is alerted.",
          "请填写希望分享的内容。私人草稿、就诊详情和问题不会自动附上。不会提醒医疗团队。",
          "اكتب ما ترغب في مشاركته. تبقى المسودة الخاصة وتفاصيل الزيارة والأسئلة منفصلة. لن يتم تنبيه فريق الرعاية.",
        )}
      </p>
      {risk && <p role="alert">{getAcuteRiskResponse(lang)}</p>}
      {!family.length && (
        <p>
          {t(
            "Invite someone in Circle to share a summary.",
            "请先在亲友圈邀请小结接收人。",
            "ادعُ شخصًا إلى الدائرة لمشاركة الملخص.",
          )}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || !valid) return;
          if (!reviewing) {
            setConfirmed(false);
            setPreview(fingerprint);
            return;
          }
          if (confirmed)
            void save(
              {
                kind: "shareVisit",
                visit,
                reviewed: true,
                ...summary,
                tasks: tasks.map((row) => row.copy),
              },
              t(
                "Visit update shared",
                "已分享就诊动态",
                "تمت مشاركة تحديث الزيارة",
              ),
            );
        }}
      >
        {reviewing ? (
          <>
            {parts.map(({ key, copy }, index) => (
              <article key={key}>
                <strong>
                  {index === 0 ? summaryLabel : taskLabel + " " + index}
                </strong>
                <p dir="auto">{copy.text.trim()}</p>
                <p>
                  {t("Visible to you and", "您与以下人员可见", "مرئي لك ولـ")}{" "}
                  <bdi>{audience(copy)}</bdi>
                </p>
              </article>
            ))}
            <label>
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              {t(
                "This visit took place. I checked the text and recipients of each item.",
                "本次就诊已完成。我已核对每项内容及接收人。",
                "تمّت الزيارة وراجعت النص والمستلمين لكل بند.",
              )}
            </label>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={edit}
            >
              {t("Edit before sharing", "返回编辑", "تعديل قبل المشاركة")}
            </button>
            <button type="submit" disabled={busy || !confirmed}>
              {t("Share visit update", "分享就诊动态", "مشاركة تحديث الزيارة")}
            </button>
          </>
        ) : (
          <>
            <Editor
              label={summaryLabel}
              readers={family}
              copy={summary}
              change={(value) => {
                edit();
                setSummary(value);
              }}
            />
            {tasks.map((row, index) => (
              <div key={row.key}>
                <Editor
                  label={taskLabel + " " + (index + 1)}
                  readers={helpers}
                  copy={row.copy}
                  change={(copy) => {
                    edit();
                    setTasks(
                      tasks.map((item) =>
                        item.key === row.key ? { ...item, copy } : item,
                      ),
                    );
                  }}
                />
                <button
                  type="button"
                  className="quiet"
                  onClick={() => {
                    edit();
                    setTasks(tasks.filter((item) => item.key !== row.key));
                  }}
                >
                  {t("Remove task", "移除任务", "إزالة المهمة")} {index + 1}
                </button>
              </div>
            ))}
            {helpers.length > 0 && tasks.length < 12 && (
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  edit();
                  setTasks([
                    ...tasks,
                    { key: crypto.randomUUID(), copy: empty() },
                  ]);
                }}
              >
                {t("Add a proposed task", "添加拟议任务", "إضافة مهمة مقترحة")}
              </button>
            )}
            <button type="submit" disabled={busy || !valid}>
              {t(
                "Review text and recipients",
                "核对内容与接收人",
                "مراجعة النص والمستلمين",
              )}
            </button>
          </>
        )}
      </form>
    </details>
  );
}
