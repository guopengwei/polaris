// Explicit source labels, never selected from the viewer's language or country.
export const REPORT_DATE_LABELS = [
  "fecha del informe",
  "fecha de informe",
  "fecha de emisión",
  "date du compte rendu",
  "date de compte rendu",
  "date du rapport",
  "berichtsdatum",
  "befunddatum",
  "freigabedatum",
  "報告日",
  "報告日時",
  "発行日",
  "보고일",
  "보고일자",
  "보고 날짜",
  "tanggal laporan",
  "tanggal hasil",
  "tarikh laporan",
  "tarikh keputusan",
  "วันที่รายงาน",
  "วันรายงาน",
  "วันที่ออกรายงาน",
  "ngày báo cáo",
  "ngày trả kết quả",
  "تاريخ التقرير",
  "تاريخ إصدار التقرير",
  "tarehe ya ripoti",
  "ວັນທີລາຍງານ",
  "အစီရင်ခံသည့်ရက်စွဲ",
  "data do relatório",
  "data del referto",
  "дата отчета",
  "дата отчёта",
  "дата заключения",
];
export const COLLECTION_DATE_LABELS = [
  "fecha de recogida",
  "fecha de recolección",
  "date de collecte",
  "entnahmedatum",
  "採取日",
  "채취일",
  "tanggal pengambilan",
  "tarikh pengambilan",
  "วันที่เก็บ",
  "ngày lấy mẫu",
  "تاريخ الجمع",
  "tarehe ya ukusanyaji",
  "data de coleta",
];
export const EXAM_DATE_LABELS = [
  "fecha del examen",
  "fecha de estudio",
  "date de l'examen",
  "untersuchungsdatum",
  "検査日",
  "検査日時",
  "검사일",
  "검사일자",
  "tanggal pemeriksaan",
  "tarikh pemeriksaan",
  "วันที่ตรวจ",
  "ngày xét nghiệm",
  "تاريخ الفحص",
  "tarehe ya uchunguzi",
  "ວັນທີກວດ",
  "စစ်ဆေးသည့်ရက်စွဲ",
  "data do exame",
  "data dell'esame",
];
const BIRTH_AND_ID_LABELS = [
  "fecha de nacimiento",
  "date de naissance",
  "geburtsdatum",
  "生年月日",
  "생년월일",
  "tanggal lahir",
  "tarikh lahir",
  "วันเกิด",
  "วันที่เกิด",
  "ngày sinh",
  "تاريخ الميلاد",
  "tarehe ya kuzaliwa",
  "ວັນເກີດ",
  "မွေးနေ့",
  "data de nascimento",
  "data di nascita",
  "дата рождения",
  "住院号",
  "住院號",
  "病历号",
  "病歷號",
  "患者编号",
  "患者編號",
  "número de paciente",
  "numéro de patient",
  "patientennummer",
  "رقم المريض",
];
const PRIOR_LABELS = [
  "informe previo",
  "informes previos",
  "estudio previo",
  "estudios previos",
  "comparación",
  "rapport précédent",
  "rapports précédents",
  "examen précédent",
  "comparaison",
  "vorbefund",
  "vorbefunde",
  "voruntersuchung",
  "前回",
  "過去の報告",
  "이전 보고서",
  "laporan sebelumnya",
  "laporan terdahulu",
  "รายงานก่อนหน้า",
  "báo cáo trước",
  "التقرير السابق",
  "تقارير سابقة",
  "ripoti ya awali",
];
const HISTORY_LABELS = [
  "historia clínica",
  "antécédents",
  "anamnese",
  "既往歴",
  "병력",
  "riwayat penyakit",
  "sejarah perubatan",
  "ประวัติ",
  "tiền sử",
  "التاريخ المرضي",
  "historia ya matibabu",
];
const SCHEDULING_LABELS = [
  "próxima cita",
  "cita programada",
  "prochain rendez-vous",
  "nächster termin",
  "次回予約",
  "次回検査日",
  "다음 예약",
  "jadwal kontrol",
  "temu janji",
  "วันนัด",
  "ngày hẹn",
  "موعد",
  "tarehe ya miadi",
];
const RECEIPT_DATE_LABELS = [
  "received date",
  "received time",
  "receipt time",
  "time received",
  "received timestamp",
  "date received",
  "received on",
  "receipt date",
  "收到日期",
  "接收日期",
  "接收时间",
  "收件日期",
  "收样日期",
  "收樣日期",
  "fecha de recepción",
  "date de réception",
  "eingangsdatum",
  "受付日",
  "受領日",
  "접수일",
  "tanggal diterima",
  "tarikh diterima",
  "วันที่รับ",
  "ngày nhận",
  "تاريخ الاستلام",
  "tarehe ya kupokea",
  "ວັນທີຮັບ",
  "လက်ခံရရှိသည့်ရက်စွဲ",
  "data de recebimento",
  "data di ricezione",
  "дата получения",
];

export function normalizeDateContext(value: string): string {
  // Preserve offsets in the source itself; normalize only a context slice.
  return value
    .normalize("NFC")
    .replace(/[*`]/gu, "")
    .replace(/[：]/gu, ":")
    .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, "")
    .toLowerCase()
    .trim();
}

export function dateLabelPattern(labels: readonly string[]): RegExp {
  const terms = labels
    .map((label) => label.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))
    .join("|");
  return new RegExp(`(?:${terms})\\s*[:：]?\\s*$`, "iu");
}
const birthPattern = dateLabelPattern(BIRTH_AND_ID_LABELS);
const schedulePattern = dateLabelPattern(SCHEDULING_LABELS);
const receiptPattern = dateLabelPattern(RECEIPT_DATE_LABELS);

export function hasLocalizedDemographicDateContext(value: string): boolean {
  return birthPattern.test(normalizeDateContext(value));
}
export function hasLocalizedSchedulingDateContext(value: string): boolean {
  return schedulePattern.test(normalizeDateContext(value));
}
export function hasLocalizedAdministrativeDateContext(value: string): boolean {
  return receiptPattern.test(normalizeDateContext(value));
}
function includesTerm(value: string, labels: readonly string[]): boolean {
  const normalized = normalizeDateContext(value);
  return labels.some((label) => normalized.includes(label));
}
export function hasLocalizedPriorDateContext(value: string): boolean {
  return (
    includesTerm(value, PRIOR_LABELS) || includesTerm(value, HISTORY_LABELS)
  );
}
export function isLocalizedPriorHeading(value: string): boolean {
  const normalized = normalizeDateContext(value)
    .replace(/^#{1,6}\s*/u, "")
    .replace(/:$/u, "")
    .trim();
  return [...PRIOR_LABELS, ...HISTORY_LABELS].includes(normalized);
}
export function isLocalizedHistoryHeading(value: string): boolean {
  return HISTORY_LABELS.includes(
    normalizeDateContext(value).replace(/:$/u, "").trim(),
  );
}
