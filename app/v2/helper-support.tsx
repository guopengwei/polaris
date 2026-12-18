import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

export function HelperSupport({
  grant,
  data,
  busy,
  save,
}: {
  grant: string;
  data: NonNullable<CaseData["helperSupport"]>;
  busy: boolean;
  save: Save;
}) {
  const { t, lang } = useCopy();
  const [text, setText] = useState("");
  const [offers, setOffers] = useState<string[]>([]);
  const [review, setReview] = useState("");
  const active = data.choice?.enabled === 1;
  const names = data.helpers
    .filter((h) => offers.includes(h.id))
    .map((h) => h.name);
  const stale = offers.length !== names.length;
  const audience = new Intl.ListFormat(lang).format(names);
  const confirmation = JSON.stringify([offers, names, text]);
  const ready =
    !stale && offers.length > 0 && offers.length <= 12 && !!text.trim();
  return (
    <section>
      <h2>
        {t("Support between helpers", "照护者互助", "الدعم بين مقدمي الرعاية")}
      </h2>
      <p>
        {t(
          "When you opt in, other coordinating helpers in this case can see your name and send you requests. Stopping hides requests you received, even if you opt in again.",
          "开启后，本个案中的其他协调照护者可以看到你的名字并向你发送请求。停止接收后，之前收到的请求将被隐藏，即使重新开启也不会恢复。",
          "عند الموافقة يظهر اسمك للمساعدين المنسقين الآخرين في هذه الحالة ويمكنهم إرسال طلبات إليك. إيقاف الاستقبال يخفي الطلبات التي تلقيتها حتى لو وافقت مجددًا.",
        )}
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          save(
            {
              kind: "supportAvailability",
              grant,
              enabled: !active,
              prior: data.choice?.id ?? null,
            },
            active
              ? t("Requests stopped", "已停止接收", "توقف الاستقبال")
              : t(
                  "Ready to receive requests",
                  "已开启接收",
                  "يمكنك الآن تلقي الطلبات",
                ),
          )
        }
      >
        {active
          ? t("Stop receiving requests", "停止接收请求", "إيقاف تلقي الطلبات")
          : t(
              "Receive helper requests",
              "接收互助请求",
              "تلقي طلبات المساعدين",
            )}
      </button>
      {data.helpers.length === 0 && !offers.length && !text ? (
        <p>
          {t(
            "No other helpers have opted in yet.",
            "暂时没有其他照护者开启接收。",
            "لم يوافق مساعدون آخرون بعد.",
          )}
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!ready || review !== confirmation) return;
            if (
              await save(
                { kind: "helperSupport", grant, offers, text, reviewed: true },
                t(
                  "Sent to selected helpers",
                  "已发送给所选照护者",
                  "أُرسل للمساعدين المختارين",
                ),
              )
            ) {
              setText("");
              setOffers([]);
              setReview("");
            }
          }}
        >
          <fieldset disabled={busy}>
            <legend>
              {t(
                "Ask other helpers",
                "向其他照护者求助",
                "اطلب مساعدة الآخرين",
              )}
            </legend>
            <p>
              {t(
                "Only you and the helpers you select can see this request. The patient and care team won’t receive it. Your private check-in stays separate.",
                "仅你和所选照护者可见。患者和医疗团队不会收到此请求。不会附上私密记录。",
                "لا يرى الطلب إلا أنت والمساعدون الذين تختارهم. لن يصل إلى المريض أو فريق الرعاية. يبقى تسجيلك الخاص منفصلًا.",
              )}
            </p>
            {data.helpers.map((h) => (
              <label key={h.id}>
                <input
                  type="checkbox"
                  checked={offers.includes(h.id)}
                  disabled={offers.length >= 12 && !offers.includes(h.id)}
                  onChange={(e) => {
                    setReview("");
                    setOffers(
                      e.target.checked
                        ? [...offers, h.id]
                        : offers.filter((id) => id !== h.id),
                    );
                  }}
                />
                <bdi>{h.name}</bdi>
              </label>
            ))}
            {stale && (
              <div role="alert">
                <p>
                  {t(
                    "Availability changed. Choose the recipients again.",
                    "接收状态已更改。请重新选择接收人。",
                    "تغيّرت حالة التوفر. اختر المستلمين مجددًا.",
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReview("");
                    setOffers([]);
                  }}
                >
                  {t("Clear recipients", "清除接收人", "إزالة المستلمين")}
                </button>
              </div>
            )}
            <label>
              {t("Request for helpers", "互助请求", "طلب للمساعدين")}
              <textarea
                dir="auto"
                maxLength={2000}
                required
                value={text}
                onChange={(e) => {
                  setReview("");
                  setText(e.target.value);
                }}
              />
            </label>
            {detectAcuteRisk(text) && (
              <p role="alert">{getAcuteRiskResponse(lang)}</p>
            )}
            {ready && (
              <label>
                <input
                  type="checkbox"
                  checked={review === confirmation}
                  onChange={(e) =>
                    setReview(e.target.checked ? confirmation : "")
                  }
                />
                {t(
                  "I reviewed this request for",
                  "我已核对请求，接收人为",
                  "راجعت هذا الطلب الموجّه إلى",
                )}{" "}
                <bdi>{audience}</bdi>
              </label>
            )}
            <button type="submit" disabled={!ready || review !== confirmation}>
              {t("Send to helpers", "发送给照护者", "إرسال للمساعدين")}
            </button>
          </fieldset>
        </form>
      )}
      {data.requests.map((row) => (
        <article key={row.id}>
          <strong>
            <bdi>{row.author}</bdi> ·{" "}
            {row.recipients ? (
              <bdi>{new Intl.ListFormat(lang).format(row.recipients)}</bdi>
            ) : (
              t("Shared with you", "分享给你", "مشارك معك")
            )}
          </strong>
          <p dir="auto">{row.text}</p>
          <small>{new Date(row.recorded * 1000).toISOString()}</small>
        </article>
      ))}
    </section>
  );
}
