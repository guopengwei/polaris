// Explicit source labels, never selected from the viewer's language or country.
export const REPORT_DATE_LABELS = [
  "fecha del informe",
  "fecha de informe",
  "date du compte rendu",
  "date de compte rendu",
  "date du rapport",
  "berichtsdatum",
  "befunddatum",
  "報告日",
  "報告日時",
  "보고일",
  "보고일자",
  "보고 날짜",
  "tanggal laporan",
  "tanggal hasil",
  "tarikh laporan",
  "tarikh keputusan",
  "วันที่รายงาน",
  "วันรายงาน",
  "ngày báo cáo",
  "ngày trả kết quả",
  "تاريخ التقرير",
  "tarehe ya ripoti",
  "ວັນທີລາຍງານ",
  "အစီရင်ခံသည့်ရက်စွဲ",
  "data do relatório",
  "data del referto",
  "дата отчета",
  "дата отчёта",
  "дата заключения",
  "报告日期",
  "報告日期",
  "报告时间",
  "報告時間",
  "报告日",
];
const ISSUE_DATE_LABELS = [
  "fecha de emisión",
  "freigabedatum",
  "発行日",
  "วันที่ออกรายงาน",
  "تاريخ إصدار التقرير",
  "发出日期",
  "發出日期",
  "签发日期",
  "簽發日期",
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
  "采集日期",
  "採集日期",
  "收集日期",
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
  "检查日期",
  "檢查日期",
  "检查时间",
  "檢查時間",
  "检查日",
  "檢查日",
  "检验日期",
  "檢驗日期",
  "检测日期",
  "檢測日期",
  "就诊日期",
  "就診日期",
];
export const LOCAL_CURRENT_DATE_LABEL_PATTERN = dateLabelPattern([
  ...REPORT_DATE_LABELS,
  ...ISSUE_DATE_LABELS,
  ...COLLECTION_DATE_LABELS,
  ...EXAM_DATE_LABELS,
]);
export const REPORT_DATE_LABEL_PRIORITIES = [
  {
    priority: 0,
    labels: [
      "date reported",
      "reported date",
      "report date",
      "report time",
      "reported time",
      "report timestamp",
      "report datetime",
      "date of report",
      ...REPORT_DATE_LABELS,
    ],
  },
  {
    priority: 1,
    labels: [
      "date issued",
      "issued date",
      "date signed",
      "signed date",
      "date finalized",
      "date finalised",
      "report finalized",
      "report finalised",
      "finalized date",
      "finalised date",
      "finalized",
      "finalised",
      "issued",
      "signed",
      ...ISSUE_DATE_LABELS,
    ],
  },
] as const;
export const COLLECTION_AND_SERVICE_DATE_PRIORITIES = [
  {
    priority: 2,
    labels: [
      "collection date",
      "date collected",
      "collected on",
      ...COLLECTION_DATE_LABELS,
    ],
  },
  {
    priority: 3,
    labels: [
      "service date",
      "procedure date",
      "exam",
      "exam date",
      "examination date",
      "scan date",
      "visit date",
      ...EXAM_DATE_LABELS,
    ],
  },
] as const;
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
const ADMINISTRATIVE_DATE_LABELS = [
  "received date",
  "received time",
  "receipt time",
  "time received",
  "received timestamp",
  "date received",
  "received on",
  "receipt date",
  "registration date",
  "date registered",
  "登记日期",
  "登記日期",
  "登记时间",
  "登記時間",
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
const administrativePattern = dateLabelPattern(ADMINISTRATIVE_DATE_LABELS);

export function hasLocalizedDemographicDateContext(value: string): boolean {
  return birthPattern.test(normalizeDateContext(value));
}
export function hasLocalizedSchedulingDateContext(value: string): boolean {
  return schedulePattern.test(normalizeDateContext(value));
}
export function hasLocalizedAdministrativeDateContext(value: string): boolean {
  return administrativePattern.test(normalizeDateContext(value));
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
