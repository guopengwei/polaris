import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  useActionData,
} from "react-router";
import { CareError } from "~/lib/v2/care.server";
import { careContext } from "~/lib/v2/context.server";
import { canInspect, inspectHealth } from "~/lib/v2/repair.server";
import { useCopy } from "./language";
import { ViewField } from "./session-view";

export async function loader({ context }: LoaderFunctionArgs) {
  const { actor, db } = context.get(careContext);
  if (!(await canInspect(db, actor))) throw new Response(null, { status: 403 });
  return null;
}

export async function action({ context, request }: ActionFunctionArgs) {
  if (request.method !== "POST") throw new Response(null, { status: 405 });
  const { actor, db } = context.get(careContext);
  try {
    return {
      counts: await inspectHealth(db, actor),
      asOf: new Date().toISOString(),
    };
  } catch (error) {
    throw new Response(null, {
      status: error instanceof CareError ? error.status : 503,
    });
  }
}

export default function Health() {
  const { t } = useCopy();
  const data = useActionData<typeof action>();
  const labels = {
    unacknowledged: t(
      "Awaiting acknowledgment or backup",
      "待确认或需后备人员",
      "بانتظار التأكيد أو البديل",
    ),
    overdue: t(
      "Past the acknowledgment deadline",
      "确认已逾期",
      "تجاوز مهلة التأكيد",
    ),
    backup: t("Needs backup review", "需后备审核", "بحاجة لمراجعة البديل"),
    oldestDueSeconds: t(
      "Oldest pending nurse alert overdue (seconds)",
      "护士待发送提醒最长逾期秒数",
      "تأخر أقدم تنبيه تمريض معلّق بالثواني",
    ),
    unknownSends: t(
      "Unconfirmed alert deliveries",
      "未确认送达",
      "تنبيهات لم يتأكد تسليمها",
    ),
    exhaustedSends: t(
      "Nurse alerts out of retries",
      "护士提醒重试次数已用尽",
      "تنبيهات التمريض التي استنفدت محاولات الإرسال",
    ),
    duplicateReceipts: t(
      "Repeated alert receipts",
      "重复送达回执",
      "إيصالات تنبيه مكررة",
    ),
    dueReminders: t(
      "Visit reminders due",
      "待发送就诊提醒",
      "تذكيرات الزيارة المستحقة",
    ),
    pendingRoomHints: t(
      "Pending case updates",
      "待处理病例更新",
      "تحديثات الحالات المعلقة",
    ),
    unresolvedUploads: t(
      "Uploads open over 10 minutes",
      "超过十分钟的上传",
      "عمليات رفع تجاوزت عشر دقائق",
    ),
    pendingDocuments: t(
      "Records awaiting processing",
      "待处理病历",
      "السجلات المعلقة",
    ),
    failedDocuments: t(
      "Record processing failures",
      "病历处理失败",
      "إخفاقات معالجة السجلات",
    ),
    missingSnapshots: t(
      "Decisions missing a snapshot",
      "缺少快照的决定",
      "قرارات بلا لقطة بيانات",
    ),
    reserved: t("Guides in progress", "生成中的指南", "أدلة قيد الإعداد"),
    expiredGuides: t(
      "Expired guides awaiting settlement",
      "已超时待结算的指南",
      "أدلة انتهت مهلتها وتنتظر التسوية",
    ),
    unsettled: t("Ledger mismatches", "账目不符", "اختلافات سجل الرصيد"),
    pendingTranslations: t(
      "Pending translations",
      "待翻译",
      "الترجمات المعلقة",
    ),
    pendingPdfs: t("Pending PDFs", "待生成的 PDF", "ملفات PDF المعلقة"),
    pendingErasures: t(
      "Pending erasure checks",
      "待验证的删除请求",
      "عمليات حذف بانتظار التحقق",
    ),
  };
  return (
    <section className="landing">
      <a href="/inbox">{t("Inbox", "收件箱", "الوارد")}</a>
      <h1>{t("System health", "系统运行状况", "حالة النظام")}</h1>
      <p>
        {t(
          "Local totals only. Each inspection records your account and the time.",
          "仅显示本地汇总。每次查看都会记录账号及时间。",
          "إجماليات محلية فقط. يُسجّل حسابك والوقت عند كل فحص.",
        )}
      </p>
      <form method="post" action="/admin/health">
        <ViewField />
        <button type="submit">
          {t("Inspect system", "查看运行状况", "فحص النظام")}
        </button>
      </form>
      {data && (
        <>
          <p>
            <time dateTime={data.asOf} dir="ltr">
              {data.asOf}
            </time>
          </p>
          <dl className="health">
            {Object.entries(labels).map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{data.counts[key] ?? t("None", "无", "لا يوجد")}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
