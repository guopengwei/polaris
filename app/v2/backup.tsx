import { useState } from "react";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

export function Backup({
  note,
  covered,
  save,
  busy,
}: {
  note: CaseData["notes"][number];
  covered: CaseData["members"];
  save: Save;
  busy: boolean;
}) {
  const { t } = useCopy();
  const [recipient, setRecipient] = useState("");
  const candidates = covered.filter(
    (m) => m.id !== note.ownerGrant && m.credential,
  );
  const chosen = candidates.find((m) => m.id === recipient);
  const { revision, backupRequest } = note;
  if (revision === null) return null;
  if (backupRequest)
    return (
      <div>
        <p>
          {t(
            "Waiting for backup acceptance from",
            "等待后备人员接受",
            "بانتظار قبول البديل من",
          )}{" "}
          <bdi>{note.backupName}</bdi>
        </p>
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={() =>
            void save(
              {
                kind: "cancelBackup",
                request: backupRequest,
                item: note.id,
                revision,
              },
              t(
                "Backup request withdrawn. Follow-up remains open.",
                "已撤回后备请求，仍需跟进。",
                "تم سحب طلب البديل. لا تزال المتابعة مفتوحة.",
              ),
            )
          }
        >
          {t("Withdraw backup request", "撤回后备请求", "سحب طلب البديل")}
        </button>
      </div>
    );
  if (!candidates.length)
    return (
      <p>
        {t(
          "No other nurse is available in this drill. No backup was contacted.",
          "本次演练暂无其他护士。尚未联系后备人员。",
          "لا يوجد ممرض آخر متاح في التمرين. لم يتم التواصل مع بديل.",
        )}
      </p>
    );
  return (
    <details>
      <summary>
        {t(
          "Request backup for this check-in",
          "为这条记录请求后备人员",
          "طلب بديل لهذا السجل",
        )}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (chosen?.credential)
            void save(
              {
                kind: "requestBackup",
                item: note.id,
                revision,
                grant: chosen.id,
                credential: chosen.credential,
                reviewed: true,
              },
              t(
                "Request sent in the drill. Nobody has accepted it yet.",
                "已在演练中发出请求，尚无人接受。",
                "أُرسل الطلب في التمرين. لم يقبله أحد بعد.",
              ),
            );
        }}
      >
        <label>
          {t("Backup nurse", "后备护士", "التمريض البديل")}
          <select
            required
            disabled={busy}
            value={chosen?.id ?? ""}
            onChange={(e) => setRecipient(e.target.value)}
          >
            <option value="">
              {t("Choose a nurse", "选择护士", "اختر من طاقم التمريض")}
            </option>
            {candidates.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        {chosen && (
          <label key={chosen.credential}>
            <input type="checkbox" required disabled={busy} />
            {t(
              "Share this check-in and its urgency with",
              "将此记录及其紧急程度分享给",
              "مشاركة هذا السجل ودرجة إلحاحه مع",
            )}{" "}
            <bdi>{chosen.name}</bdi>
          </label>
        )}
        <p>
          {t(
            "This drill has no real coverage. For urgent help, call local emergency services. Don’t wait for a reply here.",
            "本次演练无人实际值守。紧急情况请拨打当地急救电话，不要在此等待回复。",
            "لا توجد تغطية حقيقية في هذا التمرين. للمساعدة العاجلة اتصل بالطوارئ المحلية. لا تنتظر الرد هنا.",
          )}
        </p>
        <button disabled={busy || !chosen} type="submit">
          {t("Send backup request", "发出后备请求", "إرسال طلب البديل")}
        </button>
      </form>
    </details>
  );
}
