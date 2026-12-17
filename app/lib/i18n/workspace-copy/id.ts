export const idAttention = {
  notStarted: "Belum dimulai",
  analysesInProgress: "Sedang berlangsung: {tools}",
  dateReviewTitle: "Konfirmasi tanggal klinis",
  dateReviewExplanation:
    "Polaris tidak dapat mengaitkan beberapa hasil laboratorium atau peristiwa dengan tanggal yang didukung catatan ini.",
  dateReviewHelp:
    "Konfirmasikan tanggal hanya jika berlaku untuk hasil dan kejadian tanpa tanggal dalam catatan ini. Polaris akan memproses ulang catatan dan mempertahankan tanggal yang didukung. Jika ragu, simpan untuk nanti.",
  dateScope:
    "Saya mengonfirmasi tanggal ini berlaku untuk semua hasil dan kejadian tanpa tanggal dalam catatan ini.",
  recordReviewExplanation:
    "Bandingkan informasi yang diekstrak dengan dokumen asli, lalu perbaiki atau lengkapi fakta klinis sebelum menyimpan.",
  emptyReviewExplanation:
    "Ekstraksi tidak menghasilkan fakta klinis yang dapat digunakan. Tinjau dokumen asli dan isi informasi yang kurang.",
  extractionReviewExplanation:
    "Ekstraksi tidak selesai. Tinjau dokumen asli dan lengkapi informasi secara manual.",
  saveReview: "Simpan catatan yang ditinjau",

  operations:
    "Pengaturan layanan memerlukan penanganan teknis. Catatan Anda tidak perlu dikoreksi untuk masalah ini.",
  title: "Perlu perhatian",
  input: "Masukan Anda diperlukan",
  service: "Masalah layanan",
  resolved: "Selesai",
  condition: "Konfirmasi diagnosis",
  document: "Tinjau catatan",
  automaticGuideline:
    "Polaris memilih pedoman secara otomatis jika ada kecocokan yang jelas. Anda hanya perlu memilih jika kecocokannya belum pasti.",
  guideline: "Pilih pedoman",
  dependency: "Tinjau prasyarat",
  failure: "Analisis gagal",
  historical: "Laporan historis",
  review: "Tinjau",
  retry: "Coba lagi gratis",
  previousDraft: "Draf sebelumnya",
  manualEntry: "Masukkan manual",
  saveLater: "Simpan untuk nanti",
  skip: "Lewati analisis ini",
  reason: "Alasan",
  record: "Dari catatan",
  knowledge: "Pengetahuan pribadi",
  diagnoses: "Diagnosis",
  treatments: "Perawatan",
  medications: "Obat",
  source: "Sumber",
  evidence: "Teks hasil ekstraksi",
  free: "Tidak memerlukan kredit",
  changed:
    "Catatan sumber berubah. Isian Anda tetap disimpan. Tinjau bukti terbaru sebelum menyimpan.",
  confirmCurrent: "Saya meninjau bukti terbaru",
  savedOnly: "Tersimpan",
  saved: "Tersimpan—analisis dilanjutkan",
  pending: "Tersimpan. Menyiapkan analisis Anda.",
  interrupted:
    "Koneksi terputus. Isian Anda tetap tersimpan di formulir. Coba konfirmasi lagi untuk memeriksa apakah sudah disimpan.",
  error: "Tidak dapat menyimpan. Periksa isian atau muat ulang bukti terkini.",
  affected: "Analisis terdampak",
  empty: "Tidak ada yang perlu ditinjau.",
  help: "Jelaskan ini",
  uncertain:
    "Saran AI mungkin tidak pasti. Konfirmasi bukti sendiri sebelum menyimpan.",
  retain: "Simpan sebagai riwayat saja",
  regenerate: "Buat ulang dari catatan terkini",
  required: "Lengkapi isian wajib.",
  confirmSkip: "Konfirmasi pengecualian",
  upload: "Unggah bukti",
  viewOnly: "Anda memiliki akses hanya baca.",
  outcome:
    "Menyimpan menerapkan keputusan Anda dan melanjutkan analisis terdampak yang telah diizinkan.",
  fill: "Bantu saya mengisi",
  excluded: "Dikecualikan",
  date: "Tanggal",
  excludeDocument: "Kecualikan catatan ini",
  name: "Nama",
  value: "Nilai",
  unit: "Satuan",
};

export const idUserNav = {
  homePage: "Halaman Utama",
  accountSettings: "Pengaturan Akun",
  adminPanel: "Panel Admin",
  logout: "Keluar",
  avatarAlt: "Avatar pengguna",
};

export const idAccountErrors = {
  invalidFormData: "Data formulir tidak valid.",
  deletionRequiresReview:
    "Penghapusan akun memerlukan peninjauan dukungan karena ada catatan yang disimpan atau pasien yang dikelola. Akun dan berkas Anda tetap tersimpan.",
  adminAccountCannotDelete: "Akun admin tidak dapat dihapus.",
  accountDeleted: "Akun dihapus.",
  noAvatarToDelete: "Tidak ada avatar untuk dihapus.",
  avatarDeleted: "Avatar dihapus.",
  avatarUpdated: "Avatar diperbarui.",
  invalidIntent: "Aksi tidak valid.",
  unexpectedError: "Terjadi kesalahan yang tidak terduga.",
};
