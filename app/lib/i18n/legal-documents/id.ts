import type { LegalDocumentsContent } from "../legal-documents";

export const legalDocuments = {
  terms: {
    title: "Ketentuan Layanan",
    description:
      "Ketentuan ini mengatur akses dan penggunaan Anda terhadap platform Polaris, termasuk aplikasi web, antarmuka seluler, dan layanan bertenaga AI.",
    sections: [
      {
        heading: "Penerimaan Ketentuan",
        content: [
          "Dengan mengakses atau menggunakan Polaris, Anda setuju untuk terikat oleh Ketentuan Layanan ini serta Kebijakan Privasi kami. Polaris adalah produk dari DPATH PTE. LTD., sebuah perusahaan Singapura. Polaris adalah platform koordinasi perawatan kesehatan dan pengelolaan rekam kesehatan yang ditujukan untuk membantu pasien dan pendamping yang berwenang mengatur informasi serta berkolaborasi dengan tenaga klinis dan pendamping. Jika Anda tidak menyetujui ketentuan ini, Anda dilarang keras menggunakan Layanan.",
        ],
      },
      {
        heading: "Kelayakan dan Kepatuhan Hukum Lokal",
        content: [
          "Dengan membuat akun, Anda menyatakan dan menjamin bahwa Anda berusia setidaknya 18 tahun (atau usia dewasa menurut hukum di yurisdiksi Anda). Jika Anda masih di bawah umur, orang tua atau wali yang sah harus membuat dan mengawasi akun tersebut.",
          "Anda hanya boleh menggunakan Polaris di yurisdiksi tempat penggunaannya sah dan sesuai dengan semua hukum serta peraturan lokal yang berlaku, termasuk yang berkaitan dengan privasi informasi kesehatan dan ekspor data.",
        ],
      },
      {
        heading: "Penggunaan Layanan",
        content: [
          "Anda setuju untuk menggunakan Polaris hanya untuk tujuan yang sah dan secara ketat mematuhi ketentuan ini. Jangan unggah atau bagikan informasi kesehatan orang lain tanpa izin eksplisit dari orang tersebut. Anda bertanggung jawab melindungi privasi Protected Health Information (PHI) dan menghormati hak anggota tim perawatan Anda.",
          "Platform ini menggunakan teknologi canggih, termasuk model AI Google yang disediakan oleh Google, untuk memproses dokumen dan memberikan wawasan. Konten yang dihasilkan AI hanya untuk tujuan informasi, dapat tidak lengkap atau tidak akurat, dan harus ditinjau serta diverifikasi oleh Anda dan tenaga kesehatan Anda.",
          "Anda tidak boleh menyalahgunakan Layanan, termasuk dengan mencoba mengakses data yang tidak berhak Anda lihat, mengganggu platform, atau melakukan rekayasa balik atau scraping terhadap perangkat lunak, kecuali diizinkan oleh hukum.",
        ],
      },
      {
        heading: "Akun Pengguna & Keamanan",
        content: [
          "Anda bertanggung jawab menjaga kerahasiaan kredensial akun serta seluruh aktivitas yang terjadi di akun Anda. Kami menerapkan langkah keamanan ketat, termasuk autentikasi berbasis header yang eksplisit dan enkripsi untuk melindungi akun Anda.",
          "Segera beri tahu Dukungan Polaris jika terjadi penggunaan tidak sah atau dugaan pelanggaran keamanan. Kami berhak menangguhkan akun yang menunjukkan aktivitas mencurigakan atau melanggar kebijakan keamanan kami.",
        ],
      },
      {
        heading: "Kolaborasi Tim Pendukung",
        content: [
          "Polaris memungkinkan Anda mengundang keluarga, teman, atau profesional ke “Tim Pendukung” Anda. Anda mengontrol izin setiap anggota, seperti akses ke dokumen, biomarker, atau pesan.",
          "Tindakan Pendukung yang peka terhadap keamanan dan didukung di Support Workspace dicatat untuk audit dan pemantauan keamanan. Cakupan audit harus divalidasi untuk setiap alur kerja. Anda bertanggung jawab untuk mengelola siapa yang memiliki akses ke data kesehatan Anda.",
        ],
      },
      {
        heading: "Pembayaran & Penghargaan",
        content: [
          "Fitur atau layanan premium tertentu dapat ditagihkan melalui pemroses pembayaran kami, Stripe. Biaya, pajak, dan ketentuan penagihan akan ditampilkan saat pembelian. Semua biaya tidak dapat dikembalikan kecuali diwajibkan oleh hukum.",
          "Polaris dapat menawarkan program penghargaan yang mendistribusikan insentif, seperti kartu hadiah Amazon, sebagai bentuk keterlibatan. Penghargaan ini diproses melalui API penyedia eksternal dan tunduk pada syarat & ketentuan masing-masing penerbit.",
        ],
      },
      {
        heading: "Kepemilikan Data & Lisensi",
        content: [
          "Anda tetap mempertahankan kepemilikan penuh atas dokumen medis dan informasi kesehatan pribadi yang Anda unggah ke Polaris. Dengan mengunggah konten, Anda memberi kami lisensi terbatas, non-eksklusif, dan berlaku di seluruh dunia untuk meng-host, memproses, mengenkripsi, dan menampilkan informasi ini semata-mata untuk tujuan menyediakan layanan Polaris kepada Anda dan tim perawatan yang Anda tunjuk.",
        ],
      },
      {
        heading: "Ketersediaan Layanan dan Perubahan",
        content: [
          "Platform kami dibangun di atas arsitektur edge terdistribusi (Cloudflare Workers) yang dirancang untuk ketersediaan tinggi. Namun, kami tidak menjamin operasi yang tanpa gangguan atau bebas kesalahan, dan layanan dapat terhenti sementara untuk pemeliharaan, pembaruan, atau faktor di luar kendali kami.",
          "Kami dapat mengubah, menangguhkan, atau menghentikan bagian dari Layanan, atau memperbarui ketentuan ini, dari waktu ke waktu. Jika perubahan secara material memengaruhi hak Anda, kami akan memberikan pemberitahuan yang wajar sebagaimana diwajibkan oleh hukum.",
        ],
      },
      {
        heading: "Penghentian",
        content: [
          "Kami dapat menangguhkan atau menghentikan akses Anda ke Polaris kapan saja jika terjadi pelanggaran ketentuan ini, penyalahgunaan platform, atau karena persyaratan hukum. Anda dapat menutup akun kapan saja melalui pengaturan akun.",
          "Setelah penghentian, akses Anda akan berakhir. Kami akan menyimpan dan menghapus data sesuai Kebijakan Privasi kami dan hukum yang berlaku.",
        ],
      },
      {
        heading: "Peniadaan Jaminan dan Pembatasan Tanggung Jawab",
        content: [
          'Polaris disediakan sebagaimana adanya ("as is") dan sebagaimana tersedia ("as available"). Sejauh diizinkan oleh hukum yang berlaku, kami meniadakan semua jaminan, baik tersurat maupun tersirat, termasuk jaminan kelayakan jual, kesesuaian untuk tujuan tertentu, dan tidak adanya pelanggaran.',
          "Hingga batas maksimum yang diizinkan oleh hukum yang berlaku, Polaris dan afiliasinya tidak akan bertanggung jawab atas kerugian tidak langsung, insidental, khusus, konsekuensial, atau punitif, atau atas kehilangan data, keuntungan, atau pendapatan. Total tanggung jawab kami atas klaim apa pun yang terkait dengan Layanan tidak akan melebihi jumlah yang telah Anda bayarkan kepada kami dalam 12 bulan sebelum peristiwa yang menimbulkan klaim tersebut, kecuali jika hukum yang berlaku mewajibkan tanggung jawab yang lebih besar.",
        ],
      },
      {
        heading: "Hukum yang Berlaku dan Yurisdiksi",
        content: [
          "Ketentuan Layanan ini dan setiap sengketa yang timbul dari atau sehubungan dengannya diatur oleh dan ditafsirkan sesuai dengan hukum Republik Singapura, tanpa memperhatikan ketentuan pertentangan hukumnya.",
          "Anda setuju bahwa pengadilan Republik Singapura memiliki yurisdiksi eksklusif untuk menyelesaikan setiap sengketa atau klaim yang timbul dari atau sehubungan dengan Ketentuan ini.",
        ],
      },
      {
        heading: "Hubungi Kami",
        content: [
          "Jika ada pertanyaan mengenai Ketentuan Layanan ini, hubungi kami di support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  privacy: {
    title: "Kebijakan Privasi",
    description:
      "Privasi Anda sangat penting. Kebijakan ini menjelaskan bagaimana Polaris mengumpulkan, melindungi, menggunakan, dan membagikan data kesehatan Anda yang sensitif.",
    sections: [
      {
        heading: "Informasi yang Kami Kumpulkan",
        content: [
          "Kami hanya mengumpulkan informasi yang diperlukan untuk menyediakan layanan kami, termasuk:",
          "• Informasi akun: nama, email, dan kredensial autentikasi.",
          "• Data kesehatan: dokumen medis, pembacaan biomarker, peristiwa linimasa, dan gejala yang dilaporkan sendiri.",
          "• Data penggunaan: interaksi dengan platform, kueri asisten AI, dan aktivitas tim pendukung (dicatat untuk audit).",
          "• Data perangkat: informasi teknis seperti jenis browser dan pengenal perangkat untuk kebutuhan keamanan dan analitik.",
        ],
      },
      {
        heading: "Cara Kami Menggunakan Informasi Anda",
        content: [
          "Kami menggunakan data Anda untuk:",
          "• Menyediakan layanan inti: menyimpan dokumen, membuat linimasa kesehatan, dan memfasilitasi pesan tim perawatan.",
          "• Pemrosesan AI Opsional: Jika suatu fitur dan kontrol penerapannya diaktifkan, data dapat dikirim ke pemroses yang diidentifikasi dalam pemberitahuan yang berlaku. Tinjau pemberitahuan fitur sebelum menggunakannya.",
          "• Peningkatan Layanan: Kami menggunakan telemetri operasional yang dirancang untuk mengecualikan konten rekam kesehatan. Rekam kesehatan tidak diizinkan untuk penelitian atau peningkatan model tanpa persetujuan keikutsertaan terpisah (opt-in).",
          "• Operasi Hukum dan Keamanan: Memenuhi kewajiban yang berlaku dan memelihara catatan audit keamanan yang didukung.",
        ],
      },
      {
        heading: "Dasar Hukum dan Persetujuan",
        content: [
          "Kami memproses informasi pribadi Anda untuk menyediakan Layanan, memenuhi kewajiban hukum, dan, bila diperlukan, berdasarkan persetujuan Anda. Data kesehatan diproses hanya dengan persetujuan eksplisit Anda atau sebagaimana diizinkan oleh hukum yang berlaku.",
          "Anda dapat menarik persetujuan kapan saja melalui pengaturan akun atau dengan menghubungi kami, tetapi hal ini dapat membatasi penggunaan fitur tertentu.",
          "Pemrosesan data pribadi kami juga tunduk pada Singapore Personal Data Protection Act 2012 (PDPA), yang menetapkan kewajiban atas pengumpulan, penggunaan, dan pengungkapan data pribadi.",
        ],
      },
      {
        heading: "Berbagi & Pengungkapan Data",
        content: [
          "Kami membatasi berbagi data hanya kepada:",
          "• Tim perawatan Anda: informasi dibagikan hanya dengan anggota Tim Pendukung dan klinisi yang Anda undang serta beri otorisasi.",
          "• Penyedia Layanan: Kami menggunakan pemroses pihak ketiga seperti Cloudflare, Google, dan Stripe untuk tujuan yang diungkapkan. Operator dari setiap penerapan harus memverifikasi kontrak yang berlaku, wilayah, pengaturan retensi, dan perjanjian rekanan bisnis yang diwajibkan sebelum menangani data kesehatan yang diatur.",
          "• Persyaratan hukum: kami dapat mengungkapkan informasi bila diwajibkan oleh hukum atau demi keselamatan pengguna.",
          "• Data Penelitian Opsional: Pengungkapan untuk penelitian memerlukan persetujuan keikutsertaan (opt-in) terpisah khusus kampanye dan proses pelepasan yang disetujui. De-identifikasi mengurangi tetapi tidak menghilangkan risiko privasi.",
          "Kami secara tegas TIDAK menjual informasi kesehatan pribadi Anda maupun membagikannya untuk tujuan pemasaran.",
        ],
      },
      {
        heading: "Retensi dan Penghapusan Data",
        content: [
          "Kami menyimpan data pribadi dan kesehatan Anda selama diperlukan untuk menyediakan Layanan dan memenuhi persyaratan hukum serta regulasi. Periode retensi berbeda tergantung jenis data dan yurisdiksi Anda.",
          "Saat Anda menghapus akun, kami akan menghapus atau menganonimkan data Anda dalam waktu yang wajar, kecuali jika kami harus menyimpannya untuk tujuan hukum, keamanan, atau audit.",
        ],
      },
      {
        heading: "Transfer Internasional",
        content: [
          "Polaris dihosting pada infrastruktur global. Jika Anda menggunakan Layanan dari luar negara tempat server kami berada, data Anda dapat ditransfer dan diproses di negara lain.",
          "Kami menggunakan perlindungan yang sesuai untuk transfer tersebut sebagaimana diwajibkan oleh hukum yang berlaku (misalnya klausul kontrak standar untuk pengguna EEA/UK).",
        ],
      },
      {
        heading: "Keamanan Data",
        content: [
          "Polaris mencakup kontrol keamanan berlapis yang harus divalidasi untuk setiap penerapan:",
          "• Enkripsi: TLS melindungi data dalam transit. AES-GCM tingkat aplikasi saat ini melindungi cache dan rahasia terpilih; data tersimpan lainnya bergantung pada perlindungan infrastruktur yang dikonfigurasi.",
          "• Kontrol akses: kontrol berbasis peran memastikan hanya pengguna berwenang yang dapat mengakses data tertentu.",
          "• Infrastruktur: Platform ini menggunakan infrastruktur edge dan kontrol isolasi logis. Kemampuan infrastruktur saja tidak menetapkan kepatuhan regulasi.",
        ],
      },
      {
        heading: "Privasi Anak",
        content: [
          "Polaris tidak ditujukan untuk anak-anak di bawah 13 tahun (atau batas usia lain menurut hukum setempat) dan kami tidak dengan sengaja mengumpulkan data pribadi mereka tanpa persetujuan orang tua.",
          "Jika Anda yakin seorang anak telah memberikan data kepada kami tanpa persetujuan yang tepat, hubungi kami agar kami dapat mengambil tindakan yang sesuai.",
        ],
      },
      {
        heading: "Hak & Pilihan Anda",
        content: [
          "Anda memiliki hak untuk:",
          "• Mengakses dan mengekspor data kesehatan Anda.",
          "• Memperbarui atau memperbaiki informasi pribadi Anda.",
          "• Mencabut akses anggota Tim Pendukung kapan pun.",
          "• Menghapus akun dan data terkait, sesuai dengan aturan retensi yang diwajibkan hukum.",
          "• Meminta pembatasan atau keberatan atas pemrosesan tertentu serta portabilitas data jika disediakan oleh hukum setempat.",
          "• Mengajukan keluhan kepada otoritas perlindungan data setempat Anda, jika berlaku.",
          "Tergantung pada yurisdiksi Anda, Anda mungkin memiliki hak tambahan berdasarkan undang-undang perlindungan data setempat, seperti hak penghapusan, portabilitas data, pembatasan pemrosesan, atau keberatan terhadap pengambilan keputusan otomatis.",
        ],
      },
      {
        heading: "Perubahan atas Kebijakan Ini",
        content: [
          "Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Kami akan memposting versi terbaru di Polaris dan, jika berlaku, memperbarui tanggal efektifnya. Jika perubahan secara material memengaruhi hak Anda, kami akan memberikan pemberitahuan sebagaimana diwajibkan oleh hukum.",
        ],
      },
      {
        heading: "Hubungi Kami",
        content: [
          "Untuk pertanyaan terkait privasi atau untuk melaksanakan hak data Anda, silakan hubungi Petugas Privasi kami di support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  medical: {
    title: "Penafian Medis",
    description:
      "Batasan penting terkait informasi medis dan wawasan yang dihasilkan AI dari Polaris.",
    sections: [
      {
        heading: "Bukan Nasihat Medis",
        content: [
          "Polaris adalah alat manajemen kesehatan, bukan penyedia layanan medis. Konten, termasuk ringkasan yang dihasilkan AI, kecocokan pedoman NCCN, kecocokan uji klinis, dan ekstraksi linimasa hanya untuk tujuan informasi dan edukasi.",
          "Penggunaan Polaris tidak menciptakan hubungan dokter-pasien. Informasi yang diberikan bukan pengganti nasihat, diagnosis, atau perawatan medis profesional.",
        ],
      },
      {
        heading: "Keterbatasan & Akurasi AI",
        content: [
          'Platform kami menggunakan Kecerdasan Buatan tingkat lanjut (AI) untuk memproses dokumen medis. Meski kami berupaya akurat, model AI bisa saja salah ("halusinasi") atau salah menafsirkan data klinis yang kompleks.',
          "Anda harus memverifikasi semua wawasan yang dihasilkan AI, biomarker yang diekstrak, dan peristiwa linimasa dengan rekam medis asli Anda serta berkonsultasi dengan penyedia layanan kesehatan sebelum membuat keputusan apa pun berdasarkan data ini.",
        ],
      },
      {
        heading: "Pedoman Klinis & Uji Klinis",
        content: [
          "Informasi mengenai pedoman NCCN dan uji klinis berasal dari sumber data yang kompleks. Kecocokan yang ditampilkan hanyalah saran berdasarkan data yang tersedia dan mungkin tidak mencerminkan protokol terbaru atau kondisi klinis lengkap Anda. Selalu diskusikan pilihan ini dengan ahli onkologi yang berkualifikasi.",
        ],
      },
      {
        heading: "Situasi Darurat",
        content: [
          "Polaris tidak dirancang untuk keadaan darurat dan kami tidak memantau platform untuk masalah medis yang mendesak. Jika Anda mengalami keadaan darurat medis, hubungi nomor darurat setempat (misalnya 112 di Indonesia atau 911 di AS) atau segera pergi ke instalasi gawat darurat terdekat.",
        ],
      },
      {
        heading: "Konsultasi dengan Dokter",
        content: [
          "Selalu mintalah saran dari dokter Anda atau penyedia layanan kesehatan berkualifikasi lainnya mengenai pertanyaan apa pun terkait kondisi medis. Jangan pernah mengabaikan nasihat medis profesional atau menunda untuk mencarinya karena sesuatu yang Anda baca di Polaris.",
        ],
      },
    ],
  },
  security: {
    title: "Keamanan",
    description:
      "Bagaimana Polaris melindungi informasi kesehatan sensitif Anda melalui praktik keamanan dan infrastruktur terdepan di industri.",
    sections: [
      {
        heading: "Enkripsi Data",
        content: [
          "Polaris dirancang untuk menggunakan TLS untuk transpor jaringan. AES-GCM tingkat aplikasi melindungi cache dan rahasia terpilih; rekam kesehatan dan data tersimpan lainnya bergantung pada perlindungan penyedia penyimpanan yang dikonfigurasi kecuali suatu penerapan menambahkan enkripsi amplop tingkat aplikasi.",
          "Operator penerapan harus memvalidasi manajemen kunci, enkripsi penyimpanan, kebijakan akses, pencadangan, retensi, dan pengaturan rotasi sebelum menangani data sensitif.",
        ],
      },
      {
        heading: "Autentikasi & Kontrol Akses",
        content: [
          "Polaris menggunakan autentikasi berbasis header eksplisit untuk memverifikasi setiap permintaan. Kami mendukung metode masuk yang aman termasuk email/kata sandi dan Google OAuth.",
          "Kontrol akses berbasis peran memastikan hanya pengguna yang berwenang yang dapat mengakses data tertentu. Anda mengontrol siapa yang dapat melihat atau mengelola informasi kesehatan Anda melalui pengaturan izin yang terperinci.",
        ],
      },
      {
        heading: "Keamanan Infrastruktur",
        content: [
          "Platform kami berjalan di jaringan edge global Cloudflare, menyediakan keamanan tingkat enterprise, perlindungan DDoS, dan ketersediaan tinggi. Data diproses di lingkungan yang aman dan terisolasi.",
          "Kami menerapkan kebijakan keamanan jaringan yang ketat, audit keamanan rutin, dan pemantauan berkelanjutan untuk mendeteksi dan merespons potensi ancaman.",
        ],
      },
      {
        heading: "Pencatatan Audit",
        content: [
          "Polaris mencatat peristiwa audit untuk tindakan klinis dan peka keamanan yang didukung. Cakupan bervariasi menurut alur kerja dan harus divalidasi; kami tidak mengklaim bahwa setiap pembacaan data dicatat saat ini.",
          "Riwayat audit yang tersedia mendukung investigasi dan akuntabilitas, tunduk pada retensi dan kontrol akses yang dikonfigurasi.",
        ],
      },
      {
        heading: "Kepatuhan & Standar",
        content: [
          "Polaris mencakup kontrol yang dapat mendukung penerapan yang teregulasi, tetapi perangkat lunak dan infrastruktur itu sendiri tidak dengan sendirinya menetapkan kepatuhan terhadap HIPAA, GDPR, atau PDPA.",
          "Setiap operator harus menyelesaikan tinjauan hukum, keamanan, kontraktual, dan konfigurasi khusus yurisdiksi sebelum memproses data kesehatan yang diatur.",
          "Hukum privasi yang berlaku dapat mencakup HIPAA, GDPR, dan PDPA Singapura, bergantung pada operator, pengguna, tujuan, dan lokasi.",
        ],
      },
      {
        heading: "Pengembangan Aman",
        content: [
          "Tim pengembangan kami mengikuti praktik pengkodean yang aman, termasuk tinjauan kode rutin, pengujian keamanan otomatis, dan pemindaian kerentanan.",
          "Kami menggunakan perbandingan timing-safe untuk operasi sensitif dan menerapkan perlindungan terhadap kerentanan web umum (OWASP Top 10).",
        ],
      },
      {
        heading: "Respons Insiden",
        content: [
          "Kami memelihara rencana respons insiden untuk menangani setiap peristiwa keamanan dengan cepat. Dalam kemungkinan kecil terjadinya pelanggaran data, kami akan memberi tahu pengguna yang terdampak sesuai dengan hukum yang berlaku.",
          "Jika Anda menemukan kerentanan keamanan, silakan laporkan ke security@polaris.dpath.ai.",
        ],
      },
    ],
  },
} satisfies LegalDocumentsContent;
