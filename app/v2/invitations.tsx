import { useCopy } from "./language";
import { ViewField } from "./session-view";

type Invitation = { id: string; scope: string; expires: number };

function Reference({ invite }: { invite: Invitation }) {
  const { t } = useCopy();
  // A reference helps people compare invitations. Only the verified
  // recipient can respond, using the full opaque ID in the form.
  const expires = new Date(invite.expires * 1000).toISOString();
  return (
    <>
      <div id={`invite-${invite.id}`}>
        {t("Reference", "邀请码", "المرجع")}{" "}
        <bdi dir="ltr">{invite.id.slice(0, 13).toUpperCase()}</bdi>
      </div>
      <small>
        {t("Expires", "到期时间", "تنتهي في")}{" "}
        <time dateTime={expires} dir="ltr">
          {expires.slice(0, 16).replace("T", " ")} UTC
        </time>
      </small>
    </>
  );
}

export function SentInvitations({
  invitations,
  busy,
  withdraw,
}: {
  invitations: (Invitation & { recipient: string })[];
  busy: boolean;
  withdraw: (id: string) => void;
}) {
  const { t, scope } = useCopy();
  const withdrawLabel = t("Withdraw invitation", "撤回邀请", "سحب الدعوة");
  if (!invitations.length) return null;
  return (
    <div>
      <h3>{t("Pending invitations", "待接受的邀请", "الدعوات المعلّقة")}</h3>
      <p>
        {t(
          "Share the reference directly with the person you invited.",
          "请直接将邀请码告知受邀人。",
          "شارك المرجع مباشرة مع الشخص الذي دعوته.",
        )}
      </p>
      {invitations.map((i) => (
        <article key={i.id}>
          <strong>
            <bdi>{i.recipient}</bdi> · {scope(i.scope)}
          </strong>
          <Reference invite={i} />
          <button
            type="button"
            className="quiet"
            aria-describedby={`invite-${i.id}`}
            aria-label={`${withdrawLabel} · ${i.recipient}`}
            disabled={busy}
            onClick={() => withdraw(i.id)}
          >
            {withdrawLabel}
          </button>
        </article>
      ))}
    </div>
  );
}

export function ReceivedInvitations({
  invitations,
  reply,
}: {
  invitations: Invitation[];
  reply: string | null;
}) {
  const { t, scope } = useCopy();
  return (
    <>
      {reply === "unavailable" && (
        <p role="alert">
          {t(
            "This invitation is no longer available. Check your current access below.",
            "此邀请已不可用。请查看下方的当前权限。",
            "لم تعد الدعوة متاحة. تحقق من صلاحياتك الحالية أدناه.",
          )}
        </p>
      )}
      {reply === "unknown" && (
        <p role="alert">
          {t(
            "We couldn’t confirm your reply. Refresh your inbox before trying again.",
            "未能确认您的答复。请刷新收件箱后再试。",
            "تعذّر تأكيد ردك. حدّث الوارد قبل إعادة المحاولة.",
          )}
        </p>
      )}
      {reply === "pending" && (
        <p role="status">
          {t(
            "Access is unavailable. Check your assignment and credentials.",
            "目前无访问权限。请检查分配情况和资质。",
            "الوصول غير متاح. تحقّق من التكليف والاعتماد.",
          )}
        </p>
      )}
      {invitations.length > 0 && (
        <div className="invitations">
          <h2>{t("Invitations", "邀请", "الدعوات")}</h2>
          <p>
            {t(
              "Compare the reference with the person who invited you before accepting.",
              "接受前请与邀请人核对邀请码。",
              "طابق المرجع مع من دعاك قبل القبول.",
            )}
          </p>
          {invitations.map((i) => (
            <form
              method="post"
              action="/api/invitations/reply"
              key={i.id}
              aria-labelledby={`invite-${i.id}`}
            >
              <ViewField />
              <Reference invite={i} />
              {i.scope === "manage" && (
                <small>
                  {t(
                    "You’ll have View access until the patient confirms Manage.",
                    "患者确认管理权限前，您只能查看。",
                    "تقتصر صلاحيتك على العرض حتى يؤكد المريض الإدارة.",
                  )}
                </small>
              )}
              <input type="hidden" name="invitation" value={i.id} />
              <button
                type="submit"
                name="decision"
                value="accept"
                aria-describedby={`invite-${i.id}`}
              >
                {t("Accept", "接受", "قبول")} · {scope(i.scope)}
              </button>
              <button
                className="quiet"
                type="submit"
                name="decision"
                value="declineInvite"
                aria-describedby={`invite-${i.id}`}
              >
                {t("Decline", "拒绝", "رفض")}
              </button>
            </form>
          ))}
        </div>
      )}
    </>
  );
}
