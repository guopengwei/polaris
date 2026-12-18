import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

type Props = { data: CaseData; save: Save; busy: boolean };
type Post = CaseData["updates"][number];
function Composer({ data, save, busy, parent }: { parent?: Post } & Props) {
  const { t, lang, scope } = useCopy();
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<
    Pick<CaseData["members"][number], "id" | "name" | "scope">[]
  >([]);
  const [reviewed, setReviewed] = useState<string | null>(null);
  const [inFlight, setInFlight] = useState(false);
  const family = data.members.filter((m) => m.circleReader === 1);
  const { grant, patient } = data.access;
  const recipients = parent
    ? parent.readers.map((m) => m.id)
    : grant
      ? [grant]
      : selected.map((m) => m.id);
  const audience = JSON.stringify([
    patient,
    ...(parent?.readers ?? []).map((m) => [m.id, m.name]).sort(),
  ]);
  const changed = parent
    ? reviewed !== null && reviewed !== audience
    : selected.some(
        (old) =>
          !family.some(
            (m) =>
              m.id === old.id && m.name === old.name && m.scope === old.scope,
          ),
      );
  const blocked =
    busy ||
    inFlight ||
    changed ||
    !text.trim() ||
    !recipients.length ||
    recipients.length > 12;
  if (
    !data.access.capabilities["observation.write"] ||
    (!text &&
      !selected.length &&
      (parent ? !recipients.length : !grant && !family.length))
  )
    return null;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (blocked) return;
        setInFlight(true);
        try {
          if (
            await save(
              { kind: "update", parent: parent?.id, text, recipients },
              t(
                "Shared with selected readers",
                "已分享给所选成员",
                "تمت المشاركة مع القراء المحددين",
              ),
            )
          ) {
            setText("");
            setSelected([]);
            setReviewed(null);
          }
        } finally {
          setInFlight(false);
        }
      }}
    >
      <label>
        {parent
          ? t("Reply", "回复", "رد")
          : grant
            ? t("Your observation", "您的观察", "ملاحظتك")
            : t("New update", "新动态", "تحديث جديد")}
        <textarea
          required
          maxLength={2000}
          disabled={inFlight}
          value={text}
          dir="auto"
          onChange={(e) => {
            if (parent)
              setReviewed(e.target.value ? (reviewed ?? audience) : null);
            setText(e.target.value);
          }}
        />
      </label>
      {detectAcuteRisk(text) && (
        <p className="urgent" role="alert">
          {getAcuteRiskResponse(lang)}
        </p>
      )}
      {parent || grant ? (
        <small>
          {t("Visible to", "可见范围", "مرئي لـ")}{" "}
          {[
            patient,
            ...(parent?.readers.map((m) => m.name) ?? [t("you", "您", "أنت")]),
          ].join(" · ")}
        </small>
      ) : (
        <fieldset>
          <legend>
            {t("Share this update with", "分享这条动态给", "مشاركة التحديث مع")}
          </legend>
          {family.map((m) => (
            <label key={m.id}>
              <input
                type="checkbox"
                disabled={inFlight || changed}
                checked={selected.some((old) => old.id === m.id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [
                          ...selected,
                          { id: m.id, name: m.name, scope: m.scope },
                        ]
                      : selected.filter((old) => old.id !== m.id),
                  )
                }
              />
              {m.name} · {scope(m.scope)}
            </label>
          ))}
        </fieldset>
      )}
      {changed && (
        <div>
          <p role="alert">
            {parent && !recipients.length
              ? t(
                  "No other readers remain. Your reply has not been sent.",
                  "已无其他读者，您的回复未发送。",
                  "لم يعد هناك قراء آخرون. لم يُرسل ردك.",
                )
              : t(
                  "The readers changed. Review who can see this before sending.",
                  "读者已更改，请在发送前核对可见范围。",
                  "تغيّر القراء. راجع من يمكنه رؤية هذا قبل الإرسال.",
                )}
          </p>
          {(!parent || recipients.length > 0) && (
            <button
              type="button"
              className="quiet"
              disabled={inFlight}
              onClick={() => (parent ? setReviewed(audience) : setSelected([]))}
            >
              {parent
                ? t(
                    "Use current readers",
                    "使用当前读者名单",
                    "استخدام القراء الحاليين",
                  )
                : t(
                    "Choose readers again",
                    "重新选择读者",
                    "اختيار القراء من جديد",
                  )}
            </button>
          )}
        </div>
      )}
      <button disabled={blocked} type="submit">
        {parent
          ? t("Send reply", "发送回复", "إرسال الرد")
          : t("Share update", "分享动态", "مشاركة التحديث")}
      </button>
    </form>
  );
}

function DiscussionReaders({
  post,
  save,
  busy,
}: {
  post: Post;
  save: Save;
  busy: boolean;
}) {
  const { t } = useCopy();
  if (!post.removable.length) return null;
  return (
    <details>
      <summary>{t("Manage readers", "管理读者", "إدارة القراء")}</summary>
      <p>
        {t(
          "Stopping sharing hides this update and all its replies from that person. Their earlier replies stay visible to the remaining readers. Other updates and tasks keep their own readers.",
          "停止分享后，对方将看不到此动态及其全部回复。其他读者仍能看到对方之前的回复。其他动态和任务的可见范围不变。",
          "يخفي إيقاف المشاركة هذا التحديث وكل الردود عن ذلك الشخص. تبقى ردوده السابقة مرئية للقراء الآخرين. لا يتغيّر قراء التحديثات والمهام الأخرى.",
        )}
      </p>
      {post.removable.map((m) => (
        <div key={m.id}>
          {!m.verified && (
            <p>
              {t(
                "Access paused until verification",
                "通过验证前暂时无法查看",
                "الوصول متوقف حتى التحقق",
              )}
            </p>
          )}
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={() =>
              save(
                {
                  kind: "stopCircle",
                  post: post.id,
                  grant: m.id,
                  confirmed: true,
                },
                t(
                  "Discussion sharing stopped",
                  "已停止分享此讨论",
                  "توقفت مشاركة النقاش",
                ),
              )
            }
          >
            {t("Stop sharing with", "停止分享给", "إيقاف المشاركة مع")}{" "}
            <bdi>{m.name}</bdi>
          </button>
        </div>
      ))}
    </details>
  );
}

export function Circle(props: Props) {
  const { data } = props;
  const { t } = useCopy();
  if (
    data.access.scope === "navigator" ||
    data.access.scope === "physician" ||
    data.access.scope === "nurse"
  )
    return null;
  const threads = new Map<string, Post[]>();
  for (const item of data.updates) {
    if (item.parent) threads.get(item.parent)?.push(item);
    else threads.set(item.id, [item]);
  }
  return (
    <section>
      <h2>{t("Circle updates", "亲友圈动态", "تحديثات الدائرة")}</h2>
      <p>
        {t(
          "No care team is alerted. Private logs stay separate.",
          "不会通知医疗团队。私人记录不会附上。",
          "لا يُنبّه فريق الرعاية. تبقى السجلات الخاصة منفصلة.",
        )}
      </p>
      <Composer {...props} />
      {Array.from(threads, ([id, posts]) => (
        <article key={id} id={`post-${id}`} tabIndex={-1}>
          {posts.map((post) => (
            <div key={post.id}>
              <strong>{post.author}</strong> ·{" "}
              <small>
                {new Date(post.recorded * 1000)
                  .toISOString()
                  .slice(0, 16)
                  .replace("T", " ")}{" "}
                UTC
              </small>
              <p dir="auto">{post.text}</p>
              <small>
                {t("Visible to", "可见范围", "مرئي لـ")}{" "}
                {[data.access.patient, ...post.readers.map((m) => m.name)].join(
                  " · ",
                )}
              </small>
            </div>
          ))}
          {posts[0] && (
            <DiscussionReaders
              post={posts[0]}
              busy={props.busy}
              save={props.save}
            />
          )}
          <Composer {...props} parent={posts[0]} />
        </article>
      )).reverse()}
    </section>
  );
}
