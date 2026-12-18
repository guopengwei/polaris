import { Phone } from "lucide-react";
import { useCopy } from "./language";

export function UrgentHelp() {
  const { t } = useCopy();
  return (
    <p className="urgent">
      <Phone aria-hidden />
      {t(
        "For urgent help, call local emergency services. Don’t wait for a reply here.",
        "如需紧急帮助，请拨打当地急救电话，不要在此等待回复。",
        "للمساعدة العاجلة اتصل بالطوارئ المحلية. لا تنتظر الرد هنا.",
      )}
    </p>
  );
}
