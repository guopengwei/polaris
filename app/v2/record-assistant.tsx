import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import type { readAssistantThreads } from "~/lib/v2/assistant.server";
import { assistantContext } from "~/lib/v2/assistant-context";
import { Question } from "./guideline-question";
import {
  Consent,
  EvidenceLink,
  FixtureNote,
  SourcePicker,
  type Space,
  useInsightAction,
} from "./insight-actions";
import { useCopy } from "./language";
import type { Save } from "./plan";

type Props = Space & {
  data: Awaited<ReturnType<typeof readAssistantThreads>>;
  save: Save;
  busy: boolean;
};
export function RecordAssistant(props: Props) {
  const { data, caseId } = props;
  const { current, history } = data;
  const { t, lang, live } = useCopy();
  const action = useInsightAction(props);
  const [title, setTitle] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const urgent = detectAcuteRisk(message);
  const context =
    current &&
    assistantContext(
      current.sources.map((s) => s.quote),
      current.messages,
      message,
    );
  const root = `/cases/${caseId}/insights?tool=assistant`;
  const path = "assistant/threads";
  const help = getAcuteRiskResponse(lang);
  const name = t("Record Assistant", "病历助手", "مساعد السجلات");
  const fresh = t("New conversation", "新对话", "محادثة جديدة");
  const stale = t("Records updated", "病历已更新", "تم تحديث السجلات");
  const remove = t("Delete conversation", "删除对话", "حذف المحادثة");
  const deleteButton = (id: string) => (
    <button
      type="button"
      className="quiet"
      disabled={action.busy}
      onClick={async () => {
        if (
          window.confirm(`${remove}?`) &&
          (await action.submit(`${path}/${id}/delete`)) &&
          (id === current?.id || id === data.stale)
        )
          location.assign(root);
      }}
    >
      {remove}
    </button>
  );
  return (
    <div className="clinical">
      <section>
        <h2>{name}</h2>
        <p>
          {t(
            "Private, saved conversations. Nobody monitors this assistant. Check AI answers with your care team. Record changes hide old conversations. Deleting a conversation leaves questions saved to Care Plan intact.",
            "对话仅自己可见并保存，无人监控。请与医疗团队核对 AI 答复。病历变更后旧对话会隐藏。删除对话不会删除已保存至照护计划的问题。",
            "المحادثات خاصة ومحفوظة ولا يراقبها أحد. راجع الإجابات مع فريقك. تخفى المحادثات عند تغيّر السجلات. حذفها لا يحذف الأسئلة المحفوظة في خطة الرعاية.",
          )}
        </p>
        <details>
          <summary>{t("Urgent help", "紧急帮助", "مساعدة عاجلة")}</summary>
          <p>{help}</p>
        </details>
        {!live && <FixtureNote />}
        {data.stale && <p>{stale}</p>}
        {current ? (
          <a href={root}>{fresh}</a>
        ) : (
          <>
            <SourcePicker
              caseId={caseId}
              sources={data.sources}
              ids={ids}
              onChange={setIds}
            />
            <label>
              {t("Optional title", "标题（选填）", "عنوان اختياري")}
              <input
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={!ids.length || action.busy}
              onClick={async () => {
                const id = await action.submit(path, {
                  language: lang,
                  snapshot: data.snapshot,
                  decisions: ids,
                  title: title.trim() || undefined,
                });
                if (id) location.assign(`${root}&id=${id}`);
              }}
            >
              {fresh}
            </button>
          </>
        )}
        {action.notice}
      </section>
      {current && (
        <section>
          <h2>
            <bdi>{current.title ?? name}</bdi>
          </h2>
          {current.sources.map((s) => (
            <EvidenceLink key={s.decision} caseId={caseId} source={s} />
          ))}
          {current.messages.map((m) => (
            <article key={m.id}>
              <strong>
                {m.role === "user"
                  ? t("You", "您", "أنت")
                  : m.acute
                    ? t("Urgent help", "紧急帮助", "مساعدة عاجلة")
                    : name}
              </strong>
              <p dir="auto">{m.content}</p>
              {m.citations.map((c) => (
                <EvidenceLink
                  key={c.decision + c.start}
                  caseId={caseId}
                  source={{
                    ...c,
                    date: c.report,
                    automatic: false,
                    dateKind: current.sources.find(
                      (s) => s.decision === c.decision,
                    )?.dateKind,
                  }}
                />
              ))}
              {m.questions.map((q) => (
                <Question
                  key={q}
                  text={q}
                  save={props.save}
                  busy={props.busy}
                />
              ))}
            </article>
          ))}
          <form
            method="post"
            autoComplete="off"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                !message.trim() ||
                (!urgent && (!live || !context || !consent))
              )
                return;
              setConsent(false);
              if (
                await action.submit(`${path}/${current.id}/messages`, {
                  language: lang,
                  revision: current.revision,
                  message,
                  consent: !urgent,
                })
              )
                setMessage("");
            }}
          >
            <label>
              {t("Message", "消息", "رسالة")}
              <textarea
                disabled={action.busy}
                maxLength={1500}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setConsent(false);
                }}
              />
            </label>
            {urgent ? (
              <p role="alert">{help}</p>
            ) : (
              live &&
              message.trim() &&
              (context ? (
                <div>
                  <strong>
                    {t(
                      "Google will receive these excerpts, prior messages and your question",
                      "将发送给 Google 的摘录、历史消息及问题",
                      "ستصل إلى Google هذه المقتطفات والرسائل السابقة وسؤالك",
                    )}
                  </strong>
                  <pre dir="auto">{JSON.stringify(context, null, 2)}</pre>
                  <Consent checked={consent} change={setConsent} />
                </div>
              ) : (
                <p>
                  {t(
                    "Choose fewer or shorter excerpts.",
                    "请选择更少或更短的摘录。",
                    "اختر مقتطفات أقل أو أقصر.",
                  )}
                </p>
              ))
            )}
            {(live || urgent) && (
              <button
                type="submit"
                disabled={
                  action.busy ||
                  !message.trim() ||
                  (!urgent && (!context || !consent))
                }
              >
                {urgent
                  ? t(
                      "Save in this thread without Gemini",
                      "仅保存到此对话，不发送给 Gemini",
                      "حفظ في هذه المحادثة دون Gemini",
                    )
                  : t("Send to Gemini", "发送给 Gemini", "إرسال إلى Gemini")}
              </button>
            )}
          </form>
        </section>
      )}
      <section>
        <h2>
          {t("Saved conversations", "已保存的对话", "المحادثات المحفوظة")}
        </h2>
        {history.map((row) => (
          <div className="insight-bar" key={row.id}>
            <a href={`${root}&id=${row.id}`}>
              <bdi>{row.stale ? stale : (row.title ?? name)}</bdi> ·{" "}
              {new Date(row.updated * 1000).toISOString().slice(0, 10)}
            </a>
            {deleteButton(row.id)}
          </div>
        ))}
        {data.page > 0 && (
          <a href={`${root}&page=${data.page - 1}`}>
            {t("Newer", "较新", "الأحدث")}
          </a>
        )}
        {data.more && (
          <a href={`${root}&page=${data.page + 1}`}>
            {t("Older", "较早", "الأقدم")}
          </a>
        )}
      </section>
    </div>
  );
}
