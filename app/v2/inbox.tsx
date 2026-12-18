import { type LoaderFunctionArgs, useLoaderData } from "react-router";
import { useCareRefresh } from "~/hooks/use-care-refresh";
import { inbox } from "~/lib/v2/care.server";
import { careContext } from "~/lib/v2/context.server";
import {
  credentialQueue,
  fixtureDiscipline,
  ownCredential,
} from "~/lib/v2/credentials.server";
import { canRecover } from "~/lib/v2/operator.server";
import { canInspect } from "~/lib/v2/repair.server";
import { authorityInbox } from "~/lib/v2/stewardship.server";
import { teamInbox } from "~/lib/v2/team.server";
import {
  assignedWork,
  pageSize,
  readPage,
  workPage,
} from "~/lib/v2/work.server";
import { CredentialReview, StaffStanding } from "./credential-review";
import { ReceivedInvitations } from "./invitations";
import { useCopy } from "./language";
import { ViewField } from "./session-view";
import { AuthorityReview } from "./stewardship";
import { TeamItem } from "./team";
import { Pages, WorkLink } from "./work";
export async function loader({ context, request }: LoaderFunctionArgs) {
  const { db, actor } = context.get(careContext);
  const query = new URL(request.url).searchParams;
  const discipline = fixtureDiscipline(actor.id);
  const team = readPage(query.get("team"));
  const work = readPage(query.get("work"));
  return {
    ...(await inbox(db, actor)),
    name: actor.name,
    reply: query.get("reply"),
    operator: await canRecover(db, actor),
    inspector: await canInspect(db, actor),
    terms: await authorityInbox(db, actor),
    applicant: discipline ? await ownCredential(db, actor, discipline) : null,
    credentialResult: query.get("credential"),
    requestKey: crypto.randomUUID(),
    work: workPage(await assignedWork(db, actor, (work - 1) * pageSize), work),
    reviewer: await credentialQueue(db, actor),
    team: workPage(
      await teamInbox(db, actor, null, (team - 1) * pageSize),
      team,
    ),
  };
}
export default function Inbox() {
  const data = useLoaderData<typeof loader>();
  const { t, scope } = useCopy();
  const { last, refresh } = useCareRefresh();
  return (
    <section className="landing">
      <h1>
        {data.name} · {t("Inbox", "收件箱", "الوارد")}
      </h1>
      <a href="/settings">{t("Settings", "设置", "الإعدادات")}</a>
      {(data.team.items.length > 0 || data.team.page > 1) && (
        <section id="team" tabIndex={-1}>
          <h2>{t("Clinical follow-ups", "临床跟进", "المتابعات السريرية")}</h2>
          {data.team.items.map((item) => (
            <TeamItem
              inbox
              key={item.id + item.revision}
              item={item}
              refresh={refresh}
            />
          ))}
          <Pages section="team" page={data.team.page} more={data.team.more} />
        </section>
      )}
      {(data.work.items.length > 0 || data.work.page > 1) && (
        <section id="work" tabIndex={-1}>
          <h2>{t("Shared work", "共享任务", "المهام المشتركة")}</h2>
          <p>
            {t(
              "No urgency set. Oldest first.",
              "未设置紧急程度。按共享时间从早到晚排列。",
              "لم تُحدّد الأولوية. الأقدم أولًا.",
            )}
          </p>
          {data.work.items.map((item) => (
            <WorkLink key={item.target} item={item} name={data.name} />
          ))}
          <Pages section="work" page={data.work.page} more={data.work.more} />
        </section>
      )}
      {data.operator && (
        <a href="/admin/recovery">
          {t("Guide recovery", "指南恢复", "استعادة الدليل")}
        </a>
      )}
      {data.inspector && (
        <a href="/admin/health">
          {t("System health", "系统运行状况", "حالة النظام")}
        </a>
      )}
      {data.credentialResult === "stale" && (
        <p role="alert">
          {t(
            "The application changed. Check its current status before trying again.",
            "申请状态已变更，请核对最新状态后重试。",
            "تغير الطلب. راجع حالته الحالية قبل المحاولة مجددًا.",
          )}
        </p>
      )}
      {data.applicant && <StaffStanding applicant={data.applicant} />}
      {data.applicant &&
        (data.applicant.application ? (
          <p>
            {t(
              "Application pending review",
              "申请待审核",
              "الطلب بانتظار المراجعة",
            )}
          </p>
        ) : (
          <form method="post" action="/settings/apply">
            <ViewField />
            <input type="hidden" name="key" value={data.requestKey} />
            <input
              type="hidden"
              name="previous"
              value={data.applicant.previous ?? ""}
            />
            <p>
              {t(
                "Applying alone gives no case access. A reviewer and the patient must approve separately.",
                "仅申请无法获得病例权限。需审核员及患者分别批准。",
                "التقديم لا يمنح وصولاً. يجب أن يوافق المراجع والمريض بشكل منفصل.",
              )}
            </p>
            <button type="submit">
              {data.applicant.activeUntil
                ? t("Apply for renewal", "申请续期", "طلب تجديد")
                : t(
                    "Apply for staff drill",
                    "申请团队演练",
                    "التقدم لتمرين الفريق",
                  )}
            </button>
          </form>
        ))}
      {data.reviewer && (
        <CredentialReview rows={data.reviewer} requestKey={data.requestKey} />
      )}
      {data.terms.map((item) => (
        <AuthorityReview item={item} key={item.id} refresh={refresh} />
      ))}
      {data.cases.length > 0 && <h2>{t("Cases", "病例", "الحالات")}</h2>}
      {data.cases.map((c) => (
        <a key={c.id} href={`/cases/${c.id}`}>
          {c.name} · {scope(c.scope)}
        </a>
      ))}
      {!data.operator &&
        !data.inspector &&
        !data.reviewer &&
        !data.terms.length &&
        !data.invitations.length &&
        !data.cases.length && (
          <p>
            {t(
              "No invitations or cases yet.",
              "暂无邀请或病例。",
              "لا توجد دعوات أو حالات.",
            )}
          </p>
        )}
      <ReceivedInvitations invitations={data.invitations} reply={data.reply} />
      <small>
        {t("Last sync", "上次同步", "آخر تحديث")} {last}
      </small>
      <button type="button" className="quiet" onClick={refresh}>
        {t("Refresh", "刷新", "تحديث")}
      </button>
    </section>
  );
}
