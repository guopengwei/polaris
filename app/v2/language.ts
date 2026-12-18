import { createContext, useContext } from "react";
export function locale(request: Request): "en" | "zh" | "ar" {
  const value = request.headers
    .get("Cookie")
    ?.match(/(?:^|; )polaris_v2_lang=(zh|ar)\b/)?.[1];
  return value === "zh" || value === "ar" ? value : "en";
}
export const PrivateSite = createContext(false);
export const Language = createContext<ReturnType<typeof locale>>("en");
export function useCopy() {
  const lang = useContext(Language);
  const t = (en: string, zh: string, ar: string) =>
    lang === "zh" ? zh : lang === "ar" ? ar : en;
  return {
    t,
    lang,
    live: useContext(PrivateSite),
    scope: (value: string) =>
      ({
        steward: t("Visit steward", "就诊受托人", "مفوّض الزيارات"),
        navigator: t("Navigator drill", "协调员演练", "تمرين منسق"),
        physician: t("Physician drill", "医生演练", "تمرين طبيب"),
        nurse: t("Nurse drill", "护士演练", "تمرين تمريض"),
        view: t("View", "查看", "عرض"),
        manage: t("Manage", "管理", "إدارة"),
        coordinate: t("Coordinate", "协调", "تنسيق"),
        patient: t("Patient", "患者", "المريض"),
      })[value] ?? value,
  };
}
