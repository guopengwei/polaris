import { ArrowRight } from "lucide-react";
import { useSearchParams } from "react-router";
import { useCopy } from "./language";
export default function Home() {
  const [query] = useSearchParams();
  const { t, live } = useCopy();
  if (live)
    return (
      <section className="landing">
        <h1>
          {t(
            "Sign in to Care Space",
            "登录照护空间",
            "تسجيل الدخول إلى مساحة الرعاية",
          )}
        </h1>
        <p>
          {t(
            "Use your individual account. This workspace is not monitored by a care team. Use sample records while clinical services are being connected.",
            "请使用个人账号。此空间没有医疗团队值守，临床服务接入前请使用示例病历。",
            "استخدم حسابك الفردي. لا يراقب فريق طبي هذه المساحة. استخدم سجلات تجريبية حتى يتم ربط الخدمات السريرية.",
          )}
        </p>
        {query.has("signin") && (
          <p role="alert">
            {t(
              "Sign-in failed. Check your details or try again later.",
              "登录失败，请检查账号或稍后再试。",
              "تعذّر تسجيل الدخول. تحقق من بياناتك أو حاول لاحقًا.",
            )}
          </p>
        )}
        {query.has("session") && (
          <p role="status">
            {t("Your session ended.", "登录已结束。", "انتهت جلستك.")}
          </p>
        )}
        <form method="post" action="/auth/sign-in">
          <label>
            {t(
              "Account ID or email",
              "账号或邮箱",
              "معرّف الحساب أو البريد الإلكتروني",
            )}
            <input
              type="email"
              name="email"
              required
              maxLength={254}
              autoComplete="username"
              dir="ltr"
            />
          </label>
          <label>
            {t("Password", "密码", "كلمة المرور")}
            <input
              type="password"
              name="password"
              required
              maxLength={128}
              autoComplete="current-password"
              dir="ltr"
            />
          </label>
          <button type="submit">
            {t("Sign in", "登录", "تسجيل الدخول")}
            <ArrowRight aria-hidden />
          </button>
        </form>
      </section>
    );
  return (
    <section className="landing">
      <h1>{t("Care Space", "照护空间", "مساحة الرعاية")}</h1>
      <p>
        {t(
          "Choose a demo profile. Use sample information only.",
          "选择演示角色。请仅使用虚构信息。",
          "اختر حسابًا تجريبيًا. استخدم بيانات وهمية فقط.",
        )}
      </p>
      {query.get("session") === "changed" && (
        <p role="alert">
          {t(
            "Your session changed. Choose a profile to continue.",
            "登录状态已更改，请选择演示角色后继续。",
            "تغيرت جلسة الدخول. اختر حسابًا للمتابعة.",
          )}
        </p>
      )}
      <form method="post" action="/auth/fixture">
        {[
          "Mei",
          "Lin",
          "Kai",
          "Nora",
          "Uma",
          "Sam",
          "Ari",
          "Registrar",
          "Reviewer",
          "Inspector",
          "Operator",
        ].map((name) => (
          <button
            type="submit"
            name="actor"
            value={name.toLowerCase()}
            key={name}
          >
            <strong>{name}</strong>
            <span>
              {name === "Mei" || name === "Ari"
                ? t("Patient", "患者", "المريض")
                : name === "Nora"
                  ? t("Nurse drill", "护士演练", "تمرين تمريض")
                  : name === "Uma"
                    ? t("Physician drill", "医生演练", "تمرين طبيب")
                    : name === "Sam"
                      ? t("Navigator drill", "协调员演练", "تمرين منسق")
                      : name === "Registrar"
                        ? t("Authority review", "委托核验", "التحقق من التفويض")
                        : name === "Operator"
                          ? t("Guide recovery", "指南恢复", "استعادة الدليل")
                          : name === "Inspector"
                            ? t("System health", "系统运行状况", "حالة النظام")
                            : name === "Reviewer"
                              ? t("Credentials", "资质审核", "المؤهلات")
                              : t("Helper", "家人", "مساعد")}
            </span>
            <ArrowRight aria-hidden />
          </button>
        ))}
      </form>
    </section>
  );
}
