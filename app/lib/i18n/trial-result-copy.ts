import type { LanguageCode } from "./types";

// Trial run receipt copy stays together across supported languages.
export const cachedTrialResultsLabel: Record<LanguageCode, string> = {
  zh: "已缓存的搜索结果",
  "zh-Hant": "已快取的搜尋結果",
  vi: "Kết quả tìm kiếm đã lưu trong bộ nhớ đệm",
  th: "ผลการค้นหาจากแคช",
  sw: "Matokeo ya utafutaji yaliyohifadhiwa",
  my: "သိမ်းဆည်းထားသော ရှာဖွေမှုရလဒ်များ",
  ms: "Hasil carian yang dicache",
  lo: "ຜົນການຄົ້ນຫາທີ່ບັນທຶກໄວ້",
  ko: "캐시된 검색 결과",
  ja: "キャッシュされた検索結果",
  id: "Hasil pencarian tersimpan",
  fr: "Résultats de recherche en cache",
  es: "Resultados de búsqueda en caché",
  en: "Cached search results",
  de: "Zwischengespeicherte Suchergebnisse",
  ar: "نتائج بحث مخزنة مؤقتًا",
};
