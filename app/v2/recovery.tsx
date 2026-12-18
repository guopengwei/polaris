import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  useActionData,
  useLoaderData,
} from "react-router";
import { CareError } from "~/lib/v2/care.server";
import { careContext } from "~/lib/v2/context.server";
import { recoveryQueue, retryForPatient } from "~/lib/v2/operator.server";
import { useCopy } from "./language";
import { ViewField } from "./session-view";

export async function loader({ context }: LoaderFunctionArgs) {
  const { db, actor } = context.get(careContext);
  try {
    return await recoveryQueue(db, actor);
  } catch (error) {
    throw new Response(null, {
      status: error instanceof CareError ? error.status : 503,
    });
  }
}
export async function action({ context, request }: ActionFunctionArgs) {
  if (request.method !== "POST") throw new Response(null, { status: 405 });
  const { db, actor, startRecovery } = context.get(careContext);
  const ticket = (await request.formData()).get("ticket");
  if (typeof ticket !== "string") throw new Response(null, { status: 400 });
  try {
    await retryForPatient(db, actor, ticket, startRecovery);
    return { accepted: true };
  } catch (error) {
    if (error instanceof CareError && error.status === 404)
      return { accepted: false };
    throw new Response(null, {
      status: error instanceof CareError ? error.status : 503,
    });
  }
}
export default function Recovery() {
  const { t, lang } = useCopy();
  const queue = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  return (
    <section className="landing">
      <a href="/inbox">{t("Inbox", "收件箱", "الوارد")}</a>
      <h1>{t("Guide recovery", "指南恢复", "استعادة الدليل")}</h1>
      <p>
        {t(
          "Each request allows one free retry. The guide stays private to the patient.",
          "每项请求仅授权一次免费重试。指南仅患者可见。",
          "يسمح كل طلب بمحاولة مجانية واحدة. يبقى الدليل خاصًا بالمريض.",
        )}
      </p>
      {result &&
        (result.accepted ? (
          <p role="status">
            {t("Retry accepted", "已受理重试", "قُبل طلب إعادة المحاولة")}
          </p>
        ) : (
          <p role="alert">
            {t(
              "This request is no longer available.",
              "此请求已失效。",
              "لم يعد هذا الطلب متاحًا.",
            )}
          </p>
        ))}
      {!queue.length && (
        <p>{t("No active requests", "暂无有效请求", "لا توجد طلبات نشطة")}</p>
      )}
      {queue.map(({ ticket, expires }) => (
        <article key={ticket}>
          <h2>
            {t("Request", "请求", "طلب")} <bdi>{ticket.slice(0, 8)}</bdi>
          </h2>
          <p>
            {t("Expires", "截止", "ينتهي في")}{" "}
            {new Date(expires * 1000).toLocaleString(lang)}
          </p>
          <form method="post" action="/admin/recovery">
            <ViewField />
            <button type="submit" name="ticket" value={ticket}>
              {t("Retry guide", "重试指南", "إعادة محاولة إنشاء الدليل")}
            </button>
          </form>
        </article>
      ))}
      <a href="/admin/recovery">
        {t("Refresh requests", "刷新请求", "تحديث الطلبات")}
      </a>
    </section>
  );
}
