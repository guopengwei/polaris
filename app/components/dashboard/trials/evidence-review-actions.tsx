import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import type { LanguageCode } from "~/lib/i18n/types";

const labels: Record<LanguageCode, readonly [string, string, string]> = {
  en: ["Confirm", "Reject", "Correct"],
  es: ["Confirmar", "Rechazar", "Corregir"],
  zh: ["确认", "拒绝", "更正"],
  "zh-Hant": ["確認", "拒絕", "更正"],
  fr: ["Confirmer", "Rejeter", "Corriger"],
  de: ["Bestätigen", "Ablehnen", "Korrigieren"],
  ja: ["確認", "却下", "修正"],
  ko: ["확인", "거부", "수정"],
  id: ["Konfirmasi", "Tolak", "Koreksi"],
  ms: ["Sahkan", "Tolak", "Betulkan"],
  th: ["ยืนยัน", "ปฏิเสธ", "แก้ไข"],
  vi: ["Xác nhận", "Từ chối", "Sửa"],
  ar: ["تأكيد", "رفض", "تصحيح"],
  sw: ["Thibitisha", "Kataa", "Sahihisha"],
  lo: ["ຢືນຢັນ", "ປະຕິເສດ", "ແກ້ໄຂ"],
  my: ["အတည်ပြု", "ငြင်းပယ်", "ပြင်ဆင်"],
};
export function EvidenceReviewActions({
  onReview,
}: {
  onReview: (decision: "verify" | "reject" | "correct") => void;
}) {
  const copy = labels[useI18n().language];
  return (
    <div className="mt-2 flex flex-wrap gap-2 print:hidden">
      {(["verify", "reject", "correct"] as const).map((decision, index) => (
        <button
          key={decision}
          type="button"
          onClick={() => onReview(decision)}
          className="min-h-11 rounded border px-3 py-2"
        >
          {copy[index]}
        </button>
      ))}
    </div>
  );
}
export function ReviewAuthorityLabel({ state }: { state: string }) {
  const { language } = useI18n();
  const roles = useTranslations().common.roles;
  const role = state.startsWith("patient-")
    ? roles.patient
    : state.startsWith("caregiver-")
      ? roles.caregiver_support
      : state.startsWith("administrator-")
        ? roles.admin
        : null;
  const copy = useAttentionCopy();
  return (
    <>
      {role} ·{" "}
      {state.endsWith("-rejected") ? labels[language][1] : copy.resolved}
    </>
  );
}
