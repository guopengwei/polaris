import type { LanguageCode } from "~/lib/i18n/types";

const copy: Record<LanguageCode, [string, string, string, string]> = {
  en: [
    "View history",
    "Results on the same date differ. The order of collection is unknown.",
    "Positive finding",
    "Flagged in history",
  ],
  zh: [
    "查看历史",
    "同一日期的结果不同，采集先后顺序未知。",
    "阳性结果",
    "历史记录中有警示",
  ],
  "zh-Hant": [
    "查看歷史",
    "同一日期的結果不同，採集先後順序未知。",
    "陽性結果",
    "歷史記錄中有警示",
  ],
  ar: [
    "عرض السجل",
    "تختلف نتائج اليوم نفسه. ترتيب جمع العينات غير معروف.",
    "نتيجة إيجابية",
    "تنبيه في السجل",
  ],
  de: [
    "Verlauf anzeigen",
    "Ergebnisse vom selben Tag weichen ab. Die Reihenfolge der Entnahme ist unbekannt.",
    "Positiver Befund",
    "Auffällig im Verlauf",
  ],
  es: [
    "Ver historial",
    "Los resultados del mismo día difieren. No se conoce el orden de recogida.",
    "Hallazgo positivo",
    "Alerta en el historial",
  ],
  fr: [
    "Voir l’historique",
    "Les résultats du même jour diffèrent. L’ordre des prélèvements est inconnu.",
    "Résultat positif",
    "Alerte dans l’historique",
  ],
  id: [
    "Lihat riwayat",
    "Hasil pada tanggal yang sama berbeda. Urutan pengambilan sampel tidak diketahui.",
    "Hasil positif",
    "Ditandai dalam riwayat",
  ],
  ja: [
    "履歴を見る",
    "同じ日の結果に違いがあります。採取順は不明です。",
    "陽性所見",
    "履歴に警告あり",
  ],
  ko: [
    "기록 보기",
    "같은 날짜의 결과가 다릅니다. 검체 채취 순서는 알 수 없습니다.",
    "양성 소견",
    "기록에 경고 있음",
  ],
  lo: [
    "ເບິ່ງປະຫວັດ",
    "ຜົນກວດໃນມື້ດຽວກັນແຕກຕ່າງກັນ. ບໍ່ຮູ້ລຳດັບການເກັບຕົວຢ່າງ.",
    "ຜົນບວກ",
    "ມີການເຕືອນໃນປະຫວັດ",
  ],
  ms: [
    "Lihat sejarah",
    "Keputusan pada tarikh yang sama berbeza. Urutan pengambilan sampel tidak diketahui.",
    "Dapatan positif",
    "Ditandai dalam sejarah",
  ],
  my: [
    "မှတ်တမ်းကြည့်ရန်",
    "တစ်ရက်တည်းရှိ ရလဒ်များ မတူပါ။ နမူနာယူသည့် အစီအစဉ်ကို မသိရပါ။",
    "အပေါင်းလက္ခဏာရလဒ်",
    "မှတ်တမ်းတွင် သတိပေးချက်ရှိသည်",
  ],
  sw: [
    "Tazama historia",
    "Matokeo ya tarehe moja yanatofautiana. Mpangilio wa ukusanyaji wa sampuli haujulikani.",
    "Matokeo chanya",
    "Tahadhari katika historia",
  ],
  th: [
    "ดูประวัติ",
    "ผลในวันเดียวกันแตกต่างกัน ไม่ทราบลำดับการเก็บตัวอย่าง",
    "ผลบวก",
    "มีการแจ้งเตือนในประวัติ",
  ],
  vi: [
    "Xem lịch sử",
    "Các kết quả cùng ngày khác nhau. Không rõ thứ tự lấy mẫu.",
    "Kết quả dương tính",
    "Có cảnh báo trong lịch sử",
  ],
};

export function getLabHistoryCopy(language: LanguageCode) {
  const [history, discordance, positive, flaggedInHistory] = copy[language];
  return { history, discordance, positive, flaggedInHistory };
}
