import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import type { PlanEntry } from "~/lib/v2/commands";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

type Topic = Extract<PlanEntry, { kind: "pulse" }>["topic"];

export function CaregiverPulse({
  data,
  busy,
  save,
  history = false,
}: {
  data: CaseData & { id: string };
  busy: boolean;
  save: Save;
  history?: boolean;
}) {
  const { t, lang } = useCopy();
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<Topic>();
  if (data.archived || data.access.scope !== "coordinate") return null;
  const title = t("Caregiver Pulse", "照护者心情", "حال مقدم الرعاية");
  const topics = {
    fatigue: t("Fatigue", "疲劳", "الإرهاق"),
    sleep: t("Sleep", "睡眠", "النوم"),
    distress: t("Distress", "心理困扰", "الضيق"),
  };
  const rows = data.plan.flatMap(({ entry, id, recorded }) =>
    entry.kind === "pulse" ? [{ entry, id, recorded }] : [],
  );
  return (
    <section className="journal">
      <h2>
        {title} · {t("Only you", "仅自己", "أنت فقط")}
      </h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim()) return;
          if (
            await save(
              { kind: "pulse", text, topic },
              t("Saved privately", "已私密保存", "تم الحفظ بشكل خاص"),
            )
          ) {
            setText("");
            setTopic(undefined);
          }
        }}
      >
        <label>
          {t("Topic (optional)", "主题（可选）", "الموضوع (اختياري)")}
          <select
            value={topic ?? ""}
            disabled={busy}
            onChange={(e) => setTopic((e.target.value || undefined) as Topic)}
          >
            <option value="">
              {t("General check-in", "日常记录", "تسجيل عام")}
            </option>
            {Object.entries(topics).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          {title}
          <textarea
            required
            maxLength={2000}
            disabled={busy}
            dir="auto"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {detectAcuteRisk(text) && (
          <p role="alert">{getAcuteRiskResponse(lang)}</p>
        )}
        <p className="urgent">
          {t(
            "This is private. For urgent help, call local emergency services. Don’t wait here.",
            "这是私密记录。如需紧急帮助，请立即拨打当地急救电话。",
            "هذا سجل خاص. اتصل بالطوارئ المحلية عند الحاجة العاجلة ولا تنتظر هنا.",
          )}
        </p>
        <button type="submit" disabled={busy || !text.trim()}>
          {t("Save entry", "保存条目", "حفظ الإدخال")}
        </button>
      </form>
      <a href={`/cases/${data.id}/circle#support`}>
        {t(
          "Write a separate support request",
          "另写一条支持请求",
          "اكتب طلب دعم منفصلًا",
        )}
      </a>
      {rows.length > 0 && (
        <>
          <h3>
            {history
              ? t("History", "历史记录", "السجل")
              : t("Latest check-in", "最近记录", "آخر تسجيل")}
          </h3>
          {(history ? rows : rows.slice(0, 1)).map(
            ({ entry, id, recorded }) => (
              <article key={id}>
                {entry.topic && <strong>{topics[entry.topic]}</strong>}
                <p dir="auto">{entry.text}</p>
                <small>
                  {t("Saved", "保存于", "تم الحفظ")}{" "}
                  {new Date(recorded * 1000).toISOString()}
                </small>
              </article>
            ),
          )}
          {!history && (
            <a href={`/cases/${data.id}/plan`}>
              {t("My private history", "我的私密记录", "سجلي الخاص")}
            </a>
          )}
        </>
      )}
    </section>
  );
}
