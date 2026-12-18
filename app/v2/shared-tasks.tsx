import { Check, HandHeart } from "lucide-react";
import { useState } from "react";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

export function SharedTasks({
  data,
  save,
  busy,
}: {
  data: CaseData;
  save: Save;
  busy: boolean;
}) {
  const { t } = useCopy();
  const patient = data.access.scope === "patient";
  return (
    <section>
      <h2>
        <HandHeart aria-hidden />
        {t("Shared tasks", "共享任务", "المهام المشتركة")}
      </h2>
      {!data.tasks.length && (
        <p>
          {t("No shared tasks yet.", "暂无共享任务。", "لا توجد مهام مشتركة.")}
        </p>
      )}
      {data.tasks.map((task) => (
        <article key={task.id} id={`work-${task.id}`} tabIndex={-1}>
          {!patient && (
            <p>
              <bdi>{data.access.patient}</bdi>
            </p>
          )}
          <strong dir="auto">{task.text}</strong>
          <p>
            {task.completedBy !== null && task.completedAt !== null ? (
              <>
                <Check aria-hidden /> {task.completedBy} ·{" "}
                {t("Completed", "已完成", "اكتملت")} ·{" "}
                <time dir="ltr">
                  {new Date(1000 * task.completedAt).toISOString()}
                </time>
              </>
            ) : task.assignee ? (
              <>
                <Check aria-hidden />
                {task.assignee} · {t("Accepted", "已接受", "تم القبول")}
              </>
            ) : (
              t("Needs a helper", "待认领", "بحاجة لمساعد")
            )}
          </p>
          <small>
            {t("Visible to", "可见范围", "مرئي لـ")} {data.access.patient}
            {task.audience && ` · ${task.audience}`}
          </small>
          {patient &&
            task.completedBy === null &&
            !task.assignee &&
            !task.canAccept && (
              <p>
                {t(
                  "No current reader can accept this request. Choose a helper with Coordinate access or an active navigator for a new request.",
                  "当前没有读者可以认领此请求。请在新请求中选择具有协调权限的亲友或有效的导航员。",
                  "لا يمكن لأي من القراء الحاليين قبول هذا الطلب. اختر مساعدًا لديه صلاحية التنسيق أو منسّق رعاية معتمدًا لطلب جديد.",
                )}{" "}
                <a href="#ask-for-help">
                  {t("Ask for help", "请求帮助", "طلب مساعدة")}
                </a>
              </p>
            )}
          {task.mine === 1 && data.access.capabilities["task.claim"] && (
            <details>
              <summary>{t("Update task", "更新任务", "تحديث المهمة")}</summary>
              <p>
                {t(
                  "Mark it done or let another helper take it. Everyone listed here can see the change.",
                  "标记为已完成，或交给其他人认领。这里列出的人都能看到更改。",
                  "ضع علامة الاكتمال أو أتح لمساعد آخر قبولها. يرى جميع المذكورين التغيير.",
                )}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  save(
                    {
                      kind: "finishTask",
                      task: task.id,
                      revision: task.revision,
                    },
                    t("Task completed", "任务已完成", "اكتملت المهمة"),
                  )
                }
              >
                {t("Mark as done", "标记完成", "وضع علامة الاكتمال")}
              </button>
              <button
                type="button"
                className="quiet"
                disabled={busy}
                onClick={() =>
                  save(
                    {
                      kind: "returnTask",
                      task: task.id,
                      revision: task.revision,
                    },
                    t("Task returned", "任务已退回", "أُعيدت المهمة"),
                  )
                }
              >
                {t(
                  "Return to shared tasks",
                  "退回待认领任务",
                  "إعادة إلى المهام المشتركة",
                )}
              </button>
            </details>
          )}
          {task.completedBy === null &&
            !task.assignee &&
            data.access.capabilities["task.claim"] && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  save(
                    { kind: "claim", task: task.id, revision: task.revision },
                    t("Task accepted", "已认领", "تم القبول"),
                  )
                }
              >
                {t("Accept task", "认领任务", "قبول المهمة")}
              </button>
            )}
        </article>
      ))}
    </section>
  );
}

export function TaskRequest({
  data,
  comfort,
  save,
  busy,
}: {
  data: Pick<CaseData, "members"> & { id: string };
  comfort: boolean;
  save: Save;
  busy: boolean;
}) {
  const { t, scope } = useCopy();
  const root = "/cases/" + data.id;
  const [request, setRequest] = useState("");
  const [selected, setSelected] = useState<CaseData["members"]>([]);
  const readers = data.members.filter((m) => m.taskReader === 1);
  const unavailable = selected.some(
    (old) =>
      !readers.some(
        (m) => m.id === old.id && m.scope === old.scope && m.name === old.name,
      ),
  );
  const example = comfort
    ? t(
        "Can someone take over for an hour?",
        "有人可以替班一小时吗？",
        "هل يستطيع أحد أن يحل محلي لساعة؟",
      )
    : t("A ride on Thursday", "周四接送", "توصيلة يوم الخميس");
  return (
    <section id="ask-for-help" tabIndex={-1}>
      <h2>{t("Ask for help", "请求帮助", "طلب مساعدة")}</h2>
      {!readers.length && !request && !selected.length ? (
        <a href={`${root}/circle`}>
          {t(
            "Invite a helper in Circle",
            "在亲友圈邀请家人",
            "دعوة مساعد في الدائرة",
          )}
        </a>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (unavailable || busy) return;
            if (
              await save(
                {
                  kind: "task",
                  text: request,
                  recipients: selected.map((value) => value.id),
                },
                t("Request shared", "已分享请求", "تمت المشاركة"),
              )
            ) {
              setRequest("");
              setSelected([]);
            }
          }}
        >
          <label>
            {t("What do you need?", "需要什么帮助？", "ماذا تحتاج؟")}
            <textarea
              required
              maxLength={2000}
              disabled={busy}
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder={example}
            />
          </label>
          <fieldset disabled={busy}>
            <legend>{t("Share with", "分享给", "المشاركة مع")}</legend>
            {readers.map((m) => (
              <label key={m.id}>
                <input
                  type="checkbox"
                  checked={selected.some((value) => value.id === m.id)}
                  onChange={(e) =>
                    setSelected(
                      e.target.checked
                        ? [...selected, m]
                        : selected.filter((value) => value.id !== m.id),
                    )
                  }
                />
                {m.name} · {scope(m.scope)}
              </label>
            ))}
          </fieldset>
          {selected.length > 12 && (
            <p role="alert">
              {t(
                "Choose up to 12 people.",
                "最多选择12人。",
                "اختر 12 شخصًا كحد أقصى.",
              )}
            </p>
          )}
          {unavailable ? (
            <p role="alert">
              {t(
                "A reader’s access changed. Clear the selection and choose again. Your request stays here.",
                "读者的权限已更改。请清空选择并重新选择，您填写的请求会保留。",
                "تغيّرت صلاحيات أحد القراء. امسح الاختيار وحدد المستلمين مجددًا. سيبقى نص طلبك هنا.",
              )}{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() => setSelected([])}
              >
                {t("Clear selection", "清空选择", "مسح الاختيار")}
              </button>
            </p>
          ) : (
            selected.length > 0 &&
            !selected.some(
              (m) => m.scope === "coordinate" || m.scope === "navigator",
            ) && (
              <p role="status">
                {t(
                  "These readers can see the request. To let someone accept it, include a coordinator or navigator.",
                  "这些成员可以查看请求。如需有人认领，请选择一名协调者或导航员。",
                  "يمكن لهؤلاء القراء رؤية الطلب. أضف مساعدًا لديه صلاحية التنسيق أو منسّق رعاية ليتمكن أحدهم من قبوله.",
                )}
              </p>
            )
          )}
          <button
            type="submit"
            disabled={
              busy ||
              !request.trim() ||
              !selected.length ||
              unavailable ||
              selected.length > 12
            }
          >
            {t("Share request", "分享请求", "مشاركة الطلب")}
          </button>
        </form>
      )}
    </section>
  );
}
