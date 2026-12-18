import { type LoaderFunctionArgs, useLoaderData } from "react-router";
import { useHydrated } from "~/hooks/use-hydrated";
import { careContext } from "~/lib/v2/context.server";
import { deliveryEnabled, hasMailbox } from "~/lib/v2/delivery.server";
import { walletActivity } from "~/lib/v2/wallet.server";
import { useCopy } from "./language";
import { ViewField } from "./session-view";

export async function loader({ context, request }: LoaderFunctionArgs) {
  const { actor, db } = context.get(careContext);
  return {
    name: actor.name,
    mailbox: await hasMailbox(db, actor.id),
    enabled: await deliveryEnabled(db, actor),
    ...(await walletActivity(db, actor)),
    large:
      request.headers.get("Cookie")?.includes("polaris_v2_large=1") ?? false,
  };
}
export default function Settings() {
  const { t, live } = useCopy();
  const ready = useHydrated();
  const { name, mailbox, enabled, balance, recent, large } =
    useLoaderData<typeof loader>();
  const labels = {
    payment: t("Simulated credit added", "已添加模拟积分", "أُضيف رصيد تجريبي"),
    refund: t("Purchase refunded", "已退回购买款项", "رُدّ مبلغ الشراء"),
    reserve: t(
      "Credit held for a guide",
      "已为指南预留积分",
      "حُجز رصيد للدليل",
    ),
    published: t(
      "Guide completed using held credit",
      "指南已完成，使用预留积分",
      "اكتمل الدليل باستخدام الرصيد المحجوز",
    ),
    release: t("Held credit returned", "已返还预留积分", "أُعيد الرصيد المحجوز"),
    adjustment: t("Balance adjustment", "余额调整", "تسوية الرصيد"),
  };
  return (
    <>
      <a href="/inbox">{t("Inbox", "收件箱", "الوارد")}</a>
      <h1>
        {name} · {t("Settings", "设置", "الإعدادات")}
      </h1>
      <div className="columns">
        <div>
          <section>
            <h2>{t("Notifications", "通知", "الإشعارات")}</h2>
            <p>
              {live
                ? t(
                    "Choose generic email reminders. A private login ID without a verified mailbox cannot receive email.",
                    "可选择通用邮件提醒。没有已验证邮箱的私人账号无法收件。",
                    "اختر تذكيرات عامة بالبريد. لا يستقبل المعرّف الخاص رسائل دون بريد موثّق.",
                  )
                : t(
                    "Simulate a generic email alert for new nurse assignments and visit reminders you choose. Nothing leaves this computer. You still need to check your inbox.",
                    "为新的护士任务和您选择的就诊提醒模拟通用电子邮件通知。不会外发。仍需查看收件箱。",
                    "محاكاة تنبيه عام بالبريد لمهام التمريض الجديدة وتذكيرات الزيارات التي تختارها. لا يُرسل شيء خارج الجهاز. تحقّق من الوارد.",
                  )}
            </p>
            {(!live || mailbox) && (
              <form method="post" action="/settings/delivery">
                <ViewField />
                <button
                  type="submit"
                  name="enabled"
                  value={enabled ? "no" : "yes"}
                >
                  {live
                    ? enabled
                      ? t(
                          "Turn off email alerts",
                          "关闭邮件通知",
                          "إيقاف التنبيهات",
                        )
                      : t(
                          "Allow email alerts",
                          "允许邮件通知",
                          "السماح بالتنبيهات",
                        )
                    : enabled
                      ? t(
                          "Turn off simulated alerts",
                          "关闭模拟通知",
                          "إيقاف التنبيهات التجريبية",
                        )
                      : t(
                          "Allow simulated alerts",
                          "允许模拟通知",
                          "السماح بالتنبيهات التجريبية",
                        )}
                </button>
              </form>
            )}
          </section>
          <section>
            <h2>{t("Display", "显示", "العرض")}</h2>
            <label>
              <input
                type="checkbox"
                disabled={!ready}
                checked={large}
                onChange={() => {
                  document.cookie =
                    "polaris_v2_large=" +
                    (large ? 0 : 1) +
                    ";Path=/; SameSite=Strict";
                  location.reload();
                }}
              />
              {t("Large text", "大字体", "خط كبير")}
            </label>
          </section>
        </div>
        <div>
          <section id="billing">
            <h2>{t("Billing", "账单", "الفوترة")}</h2>
            <p>
              {live
                ? t("Guide credits", "指南积分", "رصيد الدليل")
                : t("Simulated credits", "模拟积分", "رصيد تجريبي")}{" "}
              · {balance}
            </p>
            <p>
              {live
                ? t(
                    "Included credits only. Checkout is unavailable.",
                    "仅限赠送积分，暂不支持购买。",
                    "الرصيد المضمّن فقط. الدفع غير متاح.",
                  )
                : t(
                    "No real payments. Free retries never use your balance.",
                    "无真实付款，免费重试不扣积分。",
                    "لا توجد مدفوعات حقيقية. لا تستهلك إعادة المحاولة المجانية رصيدك.",
                  )}
            </p>
            <details>
              <summary>{t("Credit history", "积分记录", "سجل الرصيد")}</summary>
              <p>
                {recent.length
                  ? t(
                      "Up to 20 recent changes. Completing a guide uses the held credit without a second deduction.",
                      "最近 20 条变动。指南完成后使用预留积分，不会重复扣除。",
                      "آخر 20 تغييرًا كحد أقصى. يستهلك إكمال الدليل الرصيد المحجوز دون خصم آخر.",
                    )
                  : t(
                      "No credit activity.",
                      "暂无积分变动。",
                      "لا توجد حركات رصيد.",
                    )}
              </p>
              {recent.map((entry) => {
                const date = new Date(entry.recorded * 1000).toISOString();
                return (
                  <article key={entry.position}>
                    <strong>{labels[entry.kind]}</strong>
                    <p>
                      {t("Balance change", "余额变动", "تغيّر الرصيد")} ·{" "}
                      <bdi dir="ltr">
                        {entry.amount > 0 ? "+" : ""}
                        {entry.amount}
                      </bdi>
                    </p>
                    <time dateTime={date} dir="ltr">
                      {date.slice(0, 10)} {date.slice(11, 19)} UTC
                    </time>
                  </article>
                );
              })}
            </details>
          </section>
          <section>
            <h2>{t("Account", "账户", "الحساب")}</h2>
            <details>
              <summary>
                {t("Account deletion", "删除账户", "حذف الحساب")}
              </summary>
              <p>
                {live
                  ? t(
                      "Contact the account issuer about deletion. Archiving does not erase your account.",
                      "如需删除账号请联系管理员。归档不会删除账号。",
                      "تواصل مع مسؤول الحساب لطلب الحذف. الأرشفة لا تحذف حسابك.",
                    )
                  : t(
                      "Deletion is disabled for these shared demo profiles. Archiving or withdrawing an excerpt does not erase a profile.",
                      "这些共用演示账号无法删除。归档或撤回摘录不会删除账号。",
                      "الحذف معطل للحسابات التجريبية المشتركة. الأرشفة أو سحب مقتطف لا يمحو الحساب.",
                    )}
              </p>
            </details>
            <form method="post" action="/auth/exit">
              <ViewField />
              <button type="submit" className="quiet">
                {t("Sign out", "退出登录", "تسجيل الخروج")}
              </button>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
