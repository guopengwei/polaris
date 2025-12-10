import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

export const id: TranslationDictionary = {
  languageName: "Bahasa Indonesia",
  common: {
    home: "Beranda",
    actions: {
      signIn: "Masuk",
      signUp: "Daftar",
      getStarted: "Mulai gratis",
      startFreeToday: "Mulai gratis hari ini",
      seeHowItWorks: "Lihat cara kerja",
    },
    languageSwitcher: {
      label: "Bahasa",
      placeholder: "Pilih bahasa",
    },
    passwordField: {
      show: "Tampilkan kata sandi",
      hide: "Sembunyikan kata sandi",
    },
    assistant: {
      breadcrumb: "Asisten",
      heroTitle: "Ruang Kerja Asisten AI",
      heroDescription:
        "Lanjutkan percakapan, gunakan prompt cepat, dan terima respons AI secara langsung yang memahami konteks situasi Anda.",
      sidebar: {
        title: "Percakapan",
        description:
          "Kembali ke percakapan sebelumnya atau mulai percakapan baru.",
        newChatAria: "Mulai chat baru",
        empty:
          "Belum ada percakapan. Mulai chat baru untuk memulai perjalanan Anda bersama AI.",
      },
      header: {
        newConversation: "Percakapan baru",
        updatedAgo: "Diperbarui {distance}",
        readyFirstMessage: "Siap menerima pesan pertama Anda",
        messagesCount: "{count} pesan",
      },
      input: {
        placeholder:
          "Mintalah ringkasan, langkah selanjutnya, atau tindak lanjut kepada asisten…",
      },
      toasts: {
        sendFailed: "Gagal mengirim pesan. Silakan coba lagi.",
        selectConversation: "Pilih percakapan sebelum mengirim pesan.",
        waitStreaming: "Harap tunggu hingga respons saat ini selesai.",
      },
      stats: {
        online: "Online & siap membantu",
        idle: "Tidak aktif",
        prompts: "Prompt",
        responses: "Respons",
        thisWeek: "minggu ini",
        flagged: "Ditandai",
        biomarkers: "biomarker",
        latestDoc: "Dokumen terakhir:",
        untitled: "Tanpa judul",
        nextEvent: "Jadwal berikutnya:",
        onDate: "pada",
      },
      empty: {
        title: "Mulai percakapan Anda",
        description:
          "Ajukan pertanyaan tentang dokumen Anda, persiapkan kunjungan yang akan datang, atau minta ringkasan yang siap dibagikan ke tim pendukung. Asisten AI selalu siap mendampingi Anda di setiap langkah.",
        features: {
          documentAnalysis: "Analisis dokumen",
          visitPreparation: "Persiapan kunjungan",
          healthSummaries: "Ringkasan kesehatan",
          biomarkerInsights: "Insight biomarker",
        },
      },
    },
  },
  landing: {
    hero: {
      badge: "Panduan Melalui Riset & Uji Klinis",
      title: "Navigasi Perjalanan Kesehatan Anda dengan Percaya Diri",
      highlight: "Perjalanan Anda, Keputusan Anda, Dukungan Kami",
      description:
        "Polaris ada di sini untuk mendukung Anda dan orang yang Anda cintai. AI kami yang penuh kasih menawarkan wawasan yang jelas dan dipersonalisasi, memberdayakan Anda untuk membuat keputusan yang terinformasi dan percaya diri tentang kesehatan Anda, di setiap langkah.",
      primaryCta: "Mulailah Perjalanan Anda",
      secondaryCta: "Pelajari Cara Kami Membantu",
      trustBadges: [
        "Selalu gratis untuk memulai",
        "Tidak perlu kartu kredit",
        "Privasi Anda adalah prioritas kami",
      ],
    },
    patients: {
      badge: "Untuk Pasien & Keluarga",
      heading: "Menemukan pilihan pengobatan yang lebih baik, bersama-sama.",
      description:
        "Dengan menggabungkan analisis AI canggih dengan kehangatan jaringan dukungan Anda, Polaris adalah mitra Anda mulai dari memahami diagnosis hingga menjelajahi uji klinis yang membawa harapan baru.",
      cta: "Mulai Perjalanan Pasien Anda",
      features: {
        aiCompanion: {
          title: "Pendamping Kesehatan AI Pribadi Anda",
          description:
            "Pendamping AI Anda ada di sini untuk mendengarkan dan memahami kisah kesehatan lengkap Anda. Ini membantu memperjelas penelitian, menjelaskan hasil tes, mempersiapkan Anda untuk janji temu, dan dengan lembut memandu Anda menuju pilihan pengobatan yang dipersonalisasi dan uji klinis.",
        },
        supportTeam: {
          title: "Lingkaran Dukungan Anda, Selalu Dekat",
          description:
            "Anda tidak pernah sendirian dalam perjalanan ini. Undang keluarga dan teman dengan mudah untuk membantu Anda mengelola janji temu, melacak kemajuan Anda, dan membuat keputusan penting bersama Anda, bersama-sama.",
        },
        documentHub: {
          title: "Hub Dokumen Aman Anda",
          description:
            "Tempat yang aman dan sederhana untuk mengunggah, mengatur, dan berbagi dokumen medis Anda. Dari hasil lab hingga laporan pencitraan, semuanya diatur dan dapat diakses kapan pun Anda membutuhkannya.",
        },
      },
    },
    caregivers: {
      badge: "Untuk Tim Dukungan Anda",
      heading: "Dukung orang yang Anda cintai dengan kejelasan dan keyakinan.",
      description:
        "Baik Anda anggota keluarga, teman, atau pengasuh profesional, Polaris menyediakan alat dan wawasan yang Anda butuhkan untuk menawarkan dukungan terbaik.",
      cta: "Bergabung dengan Tim Dukungan",
      features: {
        monitor: {
          title: "Pandangan Jelas tentang Perjalanan Mereka",
          description:
            "Dasbor tunggal yang dibagikan menunjukkan status setiap pasien yang telah mengundang Anda, sehingga Anda dapat tetap mendapat informasi sekilas tanpa perlu menelepon atau mengirim SMS.",
        },
        coordinate: {
          title: "Koordinasi Perawatan yang Mulus",
          description:
            "Berkomunikasi secara langsung dan aman dengan pasien. Terima pembaruan waktu nyata tentang gejala, obat-obatan, dan janji temu, semuanya di satu tempat.",
        },
        assistant: {
          title: "Asisten AI untuk Tim Anda",
          description:
            "Terima wawasan berbasis data dan analisis tren untuk mempersiapkan kunjungan dokter. Merasa percaya diri mengetahui pertanyaan apa yang harus diajukan dan cara terbaik untuk mendukung mereka.",
        },
      },
    },
    howItWorks: {
      heading: "Memulai itu sederhana",
      description:
        "Tidak perlu penyiapan atau pelatihan yang rumit. Hanya beberapa langkah mudah untuk mulai mengoordinasikan perawatan.",
      steps: {
        create: {
          step: "1",
          title: "Buat Akun Anda",
          description:
            "Mendaftar sebagai pasien atau anggota tim pendukung cepat dan mudah—hanya butuh waktu kurang dari dua menit.",
        },
        connect: {
          step: "2",
          title: "Hubungkan Lingkaran Perawatan Anda",
          description:
            "Pasien dapat mengundang keluarga, teman, atau pengasuh untuk bergabung dengan lingkaran mereka. Anggota tim pendukung cukup menerima undangan untuk terhubung.",
        },
        manage: {
          step: "3",
          title: "Kelola Perjalanan Kesehatan Anda, Bersama",
          description:
            "Mulai mengunggah dokumen, melacak gejala, mengirim pesan dengan aman, dan menerima wawasan bermanfaat yang didukung AI.",
        },
      },
    },
    testimonials: {
      heading: "Kisah nyata harapan dan pemberdayaan",
      description:
        "Dengarkan dari pasien dan keluarga yang telah menemukan jalan baru ke depan dengan Polaris.",
      list: {
        sarah: {
          quote:
            "Polaris menemukan uji klinis yang tidak akan pernah saya temukan sendiri. AI membantu saya memahami bagaimana hal itu dapat membantu situasi spesifik saya, dan keluarga saya ada di sana untuk mendukung keputusan saya. Itu memberi kami begitu banyak harapan.",
          author: "Sarah M.",
          role: "Pasien",
        },
        david: {
          quote:
            "Analisis AI menemukan pendekatan pengobatan baru yang belum dipertimbangkan oleh dokter ibu saya. Kami membawa informasi tersebut ke janji temunya berikutnya, dan itu menghasilkan perubahan positif dalam rencana perawatannya.",
          author: "David L.",
          role: "Putra & Pendukung",
        },
        jennifer: {
          quote:
            "Setiap minggu, Polaris memberikan penelitian terbaru yang relevan dengan kondisi ayah saya. Kami merasa jauh lebih berdaya mengetahui bahwa kami tidak melewatkan pilihan yang berpotensi mengubah hidup. Dasbor membuat seluruh keluarga kami berada di halaman yang sama.",
          author: "Jennifer K.",
          role: "Putri & Koordinator Perawatan",
        },
      },
    },
    cta: {
      heading:
        "Mulailah perjalanan Anda menuju pilihan pengobatan yang lebih baik hari ini.",
      description:
        "Bergabunglah dengan komunitas pasien yang menemukan harapan baru melalui penelitian yang didukung AI dan pencocokan uji klinis, semuanya sambil dikelilingi oleh cinta dan dukungan keluarga dan teman.",
      primaryCta: "Mulai Perjalanan Anda Gratis",
      secondaryCta: "Masuk ke Akun Anda",
      footnote:
        "Gratis untuk memulai • Tidak perlu kartu kredit • Anda yang mengontrol",
    },
    footer: {
      description:
        "Membantu Anda dan orang yang Anda cintai menavigasi jalan menuju kesehatan yang lebih baik dengan AI yang penuh kasih dan dukungan komunitas.",
      product: {
        title: "Produk",
        links: {
          patients: "Untuk Pasien & Keluarga",
          support: "Untuk Tim Dukungan",
          features: "Fitur",
          pricing: "Harga",
        },
      },
      company: {
        title: "Perusahaan",
        links: {
          about: "Tentang Kami",
          privacy: "Kebijakan Privasi",
          terms: "Ketentuan Layanan",
          security: "Keamanan",
        },
      },
      support: {
        title: "Dukungan",
        links: {
          docs: "Dokumentasi",
          help: "Pusat Bantuan",
          contact: "Hubungi Kami",
        },
      },
      legal:
        "© {year} {app}. Hak Cipta Dilindungi. Layanan ini hanya untuk tujuan informasi dan bukan pengganti saran, diagnosis, atau perawatan medis profesional. Selalu minta saran dari dokter Anda atau penyedia layanan kesehatan lain yang memenuhi syarat dengan pertanyaan apa pun yang mungkin Anda miliki mengenai kondisi medis.",
    },
  },
  legal: {
    documents: legalDocuments.id,
  },
  auth: {
    common: {
      emailLabel: "Email",
      passwordLabel: "Kata Sandi",
      nameLabel: "Nama Lengkap",
      newPasswordLabel: "Kata Sandi Baru",
      confirmPasswordLabel: "Konfirmasi Kata Sandi Baru",
      emailPlaceholder: "email.anda@example.com",
      passwordPlaceholder: "Masukkan kata sandi Anda",
      namePlaceholder: "Masukkan nama lengkap Anda",
      forgotPasswordLink: "Lupa kata sandi Anda?",
      backToSignIn: "Kembali ke Halaman Masuk",
      orContinue: "Atau lanjutkan dengan",
      socialLoginWith: "Lanjutkan dengan {provider}",
      sessionExpired:
        "Untuk keamanan Anda, sesi Anda telah berakhir. Silakan masuk lagi untuk melanjutkan.",
    },
    signIn: {
      title: "Selamat Datang Kembali",
      description: "Masuk ke akun Anda untuk melanjutkan perjalanan Anda.",
      button: "Masuk",
      buttonLoading: "Masuk...",
      noAccount: "Belum punya akun?",
      noAccountCta: "Buat sekarang",
    },
    signUp: {
      title: "Buat Akun Anda",
      description:
        "Bergabunglah dengan komunitas kami untuk mendapatkan wawasan dan dukungan kesehatan yang dipersonalisasi. Gratis untuk memulai.",
      roleLegend: "Bagaimana Anda bergabung dengan kami hari ini?",
      roleHelper:
        "Ini membantu kami mempersonalisasi pengalaman Anda. 'Tim Dukungan' termasuk keluarga, teman, dan siapa pun yang membantu perawatan.",
      roles: {
        patient: {
          label: "Saya seorang Pasien atau Anggota Keluarga",
          description:
            "Saya sedang menavigasi perjalanan kesehatan untuk diri saya sendiri atau orang yang saya cintai.",
        },
        caregiver_support: {
          label: "Saya adalah Anggota Tim Dukungan",
          description:
            "Saya membantu seseorang dengan memberikan perawatan dan dukungan.",
        },
      },
      button: "Buat Akun",
      buttonLoading: "Membuat Akun...",
      terms: {
        template:
          "Dengan melanjutkan, Anda menyetujui {terms} dan {privacy} kami.",
        agreement:
          "Saya telah membaca dan menyetujui {terms} dan {privacy}, dan mengakui {medicalDisclaimer}.",
        termsLabel: "Ketentuan Layanan",
        privacyLabel: "Kebijakan Privasi",
        medicalDisclaimerLabel: "Sangkalan Medis",
      },
      hasAccount: "Sudah punya akun?",
      hasAccountCta: "Masuk di sini",
    },
    forgotPassword: {
      title: "Lupa Kata Sandi Anda?",
      description:
        "Tidak masalah. Masukkan alamat email Anda di bawah ini dan kami akan mengirimi Anda tautan untuk meresetnya.",
      placeholder: "Masukkan alamat email Anda",
      button: "Kirim Tautan Reset",
      buttonLoading: "Mengirim...",
    },
    resetPassword: {
      title: "Atur Kata Sandi Baru",
      description:
        "Buat kata sandi baru yang kuat untuk akun Anda. Harus terdiri dari minimal 8 karakter.",
      button: "Reset Kata Sandi",
      buttonLoading: "Mereset...",
    },
    completeProfile: {
      titleTemplate: "Selamat datang, {name}! Mari kita siapkan profil Anda.",
      description:
        "Beberapa detail lagi akan membantu kami menyesuaikan pengalaman Anda dan menghubungkan Anda dengan sumber daya yang tepat.",
      roleLegend: "Apa peran utama Anda?",
      roleHelper:
        "Ini membantu kami memahami bagaimana Anda akan menggunakan Polaris. Anda selalu dapat mengubahnya nanti.",
      button: "Lengkapi Profil",
      buttonLoading: "Menyimpan...",
    },
  },
  notFound: {
    message: "Ups! Kami tidak dapat menemukan halaman itu.",
    detail:
      "Sepertinya halaman yang Anda cari tidak ada atau mungkin telah dipindahkan. Mari kita kembalikan Anda ke jalur yang benar.",
  },
  todos: {
    title: "Tugas",
    addTask: "Tambah Tugas",
    createTaskTitle: "Buat Tugas Baru",
    createTaskDescription:
      "Tambahkan tugas baru dengan detail, prioritas, dan tanggal jatuh tempo.",
    noTasksFound: "Tidak ada tugas yang ditemukan",
    noTasksFoundDetail: "Coba sesuaikan filter Anda atau buat tugas baru.",
    filters: {
      allTasks: "Semua Tugas",
      overdue: "Tenggat",
      dueToday: "Jatuh Tempo Hari Ini",
      thisWeek: "Minggu Ini",
      completed: "Selesai",
      allPriorities: "Semua Prioritas",
      urgent: "Mendesak",
      high: "Tinggi",
      normal: "Normal",
      low: "Rendah",
      allCategories: "Semua Kategori",
      medication: "Obat",
      appointment: "Janji Temu",
      exercise: "Olahraga",
      diet: "Diet",
      labWork: "Pemeriksaan Lab",
      other: "Lainnya",
    },
    form: {
      taskTitle: "Judul Tugas",
      taskTitlePlaceholder: "Masukkan deskripsi tugas",
      priority: "Prioritas",
      selectPriority: "Pilih prioritas",
      category: "Kategori",
      selectCategory: "Pilih kategori",
      dueDate: "Tanggal Jatuh Tempo (Opsional)",
      notes: "Catatan (Opsional)",
      notesPlaceholder: "Tambahkan detail atau instruksi tambahan",
      addTask: "Tambah Tugas",
      addingTask: "Menambahkan...",
    },
    item: {
      overdueBy: "Tenggat oleh",
      due: "Jatuh tempo",
    },
  },
  userNav: {
    homePage: "Halaman Utama",
    accountSettings: "Pengaturan Akun",
    adminPanel: "Panel Admin",
    logout: "Keluar",
    avatarAlt: "Avatar pengguna",
  },
  admin: {
    nav: {
      dashboard: "Dasbor",
      users: "Pengguna",
      patients: "Pasien",
      systemSettings: "Pengaturan Sistem",
      roles: "Peran",
      permissions: "Izin",
      settings: "Pengaturan",
      cache: "Manajemen Cache",
    },
    userMenu: {
      accountSettings: "Pengaturan Akun",
      logout: "Keluar",
      avatarAlt: "Avatar pengguna",
    },
    dashboard: {
      metaTitle: "Dasbor",
      breadcrumb: "Dasbor",
      greetingTemplate: "👋 Hai, {name}",
      description:
        "Pantau operasi marketplace, kampanye, ekspor, dan pembayaran.",
      metrics: {
        totalCampaigns: {
          title: "Total kampanye",
          helper: "Program marketplace yang dipantau",
        },
        activeConsents: {
          title: "Persetujuan aktif",
          helper: "Persetujuan pasien di seluruh kampanye",
        },
        pendingExports: {
          title: "Ekspor tertunda",
          helper: "Pekerjaan dalam antrean atau diproses",
        },
        pendingPayouts: {
          title: "Pembayaran tertunda",
          helper: "Entri yang menunggu diproses",
        },
      },
      campaignManagement: {
        title: "Manajemen kampanye",
        description:
          "Tinjau status, kesehatan persetujuan, dan jalankan pembayaran per kampanye.",
        headers: {
          campaign: "Kampanye",
          reward: "Hadiah",
          consents: "Persetujuan",
          pending: "Tertunda",
          lastExport: "Ekspor terakhir",
          status: "Status",
          actions: "Aksi",
        },
        rewardTypeFallback: "kartu hadiah",
        consentsActive: "aktif",
        consentsRevoked: "dicabut",
        pendingExportsLabel: "Ekspor",
        pendingRewardsLabel: "Hadiah",
        lastExportEmpty: "Belum ada ekspor",
        statusSelectLabel: "Pilih status kampanye",
        queuePayouts: {
          idle: "Antrekan pembayaran",
          pending: "Mengantre…",
        },
      },
      recentConsents: {
        title: "Persetujuan terbaru",
        description: "Tinjau persetujuan pasien dan jalankan ekspor manual.",
        headers: {
          patient: "Pasien",
          campaign: "Kampanye",
          status: "Status",
          updated: "Diperbarui",
          export: "Ekspor",
        },
        statusActive: "Aktif",
        statusRevoked: "Dicabut",
        patientUnknown: "Tidak diketahui",
        emailUnknown: "Tidak ada email",
        exportButtons: {
          idle: "Minta ekspor",
          pending: "Meminta…",
        },
      },
      audit: {
        title: "Aktivitas audit",
        description: "Peristiwa marketplace terbaru",
        realtime: "Real-time",
        empty: "Belum ada entri audit.",
        actorSystem: "Sistem",
        viewFullLog: "Lihat log lengkap",
      },
      exportJobs: {
        title: "Pekerjaan ekspor",
        description: "Ekspor kampanye yang diantrekan atau diproses",
        empty: "Tidak ada pekerjaan ekspor.",
        requestedByTemplate: "Diminta oleh {name}",
        created: "Dibuat",
        completed: "Selesai",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "Batch pembayaran",
        description: "Pengajuan pembayaran terbaru",
        empty: "Belum ada batch pembayaran dibuat.",
        batchLabelTemplate: "Batch {id}",
        itemCountTemplate: "{count} item",
        submitted: "Diajukan",
        notes: "Catatan",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Status kampanye diperbarui",
        statusUpdateFailed: "Gagal memperbarui status",
        payoutQueued: "Batch pembayaran diantrikan",
        payoutQueueFailed: "Gagal mengantrikan pembayaran",
        exportRequested: "Permintaan ekspor dikirim",
        exportRequestFailed: "Gagal meminta ekspor",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "Percakapan Asisten AI (Hanya Baca)",
      bannerDescription:
        "Anda melihat riwayat percakapan asisten pasien. Tim pendukung tidak dapat mengirim pesan atas nama pasien.",
      cardTitle: "Asisten AI",
      cardDescription: "Lihat percakapan pasien dengan asisten AI.",
      empty: "Pasien belum memulai percakapan dengan asisten.",
      sidebarTitle: "Percakapan",
      threadFallbackTitle: "Percakapan tanpa judul",
      startedTemplate: "Dimulai {distance} lalu",
      selectThread: "Pilih percakapan untuk melihat pesan",
      noMessages: "Belum ada pesan di percakapan ini.",
      readOnlyNote:
        "Tampilan hanya baca. Tim pendukung tidak dapat mengirim pesan di thread ini.",
    },
    messages: {
      noThreadTitle: "Thread pesan",
      noThreadDescription:
        "Belum ada thread dengan pasien ini. Thread akan dibuat saat Anda mengirim pesan pertama.",
      conversationTitleTemplate: "Percakapan dengan {name}",
      unreadBadgeTemplate: "{count} belum dibaca",
      emptyState: "Belum ada pesan. Mulai percakapan di bawah.",
      senderLabels: {
        patient: "Pasien",
        you: "Anda",
      },
      statusLabels: {
        read: "Dibaca",
        sent: "Terkirim",
      },
      selectThreadPrompt: "Pilih percakapan untuk melihat pesan",
      quickRepliesLabel: "Balasan cepat:",
      quickRepliesPlaceholder: "Pilih template",
      textareaPlaceholder: "Tulis pesan Anda...",
      send: "Kirim",
      sending: "Mengirim...",
      cannedResponses: {
        followUp: {
          label: "Perlu tindak lanjut",
          content:
            "Hai, sepertinya perlu tindak lanjut. Bisakah Anda memberi lebih banyak detail?",
        },
        documentsReviewed: {
          label: "Dokumen ditinjau",
          content:
            "Saya sudah meninjau dokumen Anda dan semuanya terlihat baik. Beri tahu jika ada pertanyaan.",
        },
        appointmentReminder: {
          label: "Pengingat janji",
          content:
            "Ini pengingat untuk janji Anda berikutnya. Mohon konfirmasi kehadiran.",
        },
        thankYou: {
          label: "Terima kasih",
          content:
            "Terima kasih telah berbagi informasi. Saya akan meninjau dan kembali secepatnya.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "tidak diketahui",
        recently: "baru saja",
      },
      threadStartedTemplate: "Dimulai {distance} lalu",
      noConversationSelected: "Pilih percakapan untuk melihat pesan",
    },
  },
  dashboard: {
    title: "Dasbor",
    uploadDocument: "Unggah dokumen",
    reviewTimeline: "Tinjau linimasa",
    inviteSupportTeam: "Undang anggota tim pendukung",
    getSecondOpinion: "Pendapat Kedua",
    greeting: "Hai, {preferredName}!",
    overview: {
      title: "Dasbor Anda",
      breadcrumb: "Gambaran Umum",
      welcomeBack: "Selamat datang kembali",
      healthSummary: "Berikut adalah ringkasan kesehatan Anda saat ini.",
      pendingReviews: "Tugas mendatang",
      document: "dokumen",
      documents: "dokumen",
      upcomingEvents: "Acara mendatang",
      none: "Tidak ada",
      assistantStatus: "Status analisis pedoman",
      ready: "Siap",
      wakingUp: "Sedang bangun",
      totalDocuments: "Total dokumen",
      timelineEventsTracked: "Peristiwa linimasa yang dilacak",
      biomarkersTracked: "Biomarker yang dilacak",
      selfReportsThisWeek: "Laporan Mandiri Minggu Ini",
      latestDocuments: "Dokumen terbaru",
      latestDocumentsDescription:
        "Dokumen yang baru saja Anda tambahkan dan statusnya.",
      buildYourHealthRecord: "Buat Catatan Kesehatan Anda",
      buildYourHealthRecordDescription:
        "Mulailah dengan mengunggah catatan medis pertama Anda. Polaris akan secara otomatis mengaturnya dan menghasilkan ringkasan serta entri linimasa untuk Anda.",
      uploadDocumentAction: "Unggah dokumen",
      autoExtractTip:
        "Polaris secara otomatis mengekstrak diagnosis, obat-obatan, dan biomarker sehingga muncul di seluruh hub dalam hitungan detik.",
      untitledDocument: "Dokumen tanpa judul",
      uploaded: "Diunggah",
      recentTimelineEvents: "Peristiwa linimasa terkini",
      recentTimelineEventsDescription:
        "Tonggak penting dan aktivitas dari perjalanan kesehatan Anda.",
      timelineStartsHere: "Linimasa Kesehatan Anda Dimulai Di Sini",
      timelineStartsHereDescription:
        "Saat Anda menambahkan dokumen, tonggak penting akan muncul secara otomatis. Anda juga dapat menambahkan acara Anda sendiri, seperti janji temu atau perawatan.",
      openTimeline: "Buka linimasa",
      visitBrief: "Butuh ringkasan kunjungan?",
      visitBriefDescription:
        "Mulai entri linimasa untuk menghasilkan ringkasan yang dapat dicetak untuk janji temu Anda berikutnya.",
      createTimelineEntry: "Buat entri linimasa",
      biomarkerHighlights: "Sorotan biomarker",
      biomarkerHighlightsDescription:
        "Hasil lab terbaru Anda dan wawasan yang didukung AI.",
      trackedBiomarker: "biomarker yang dilacak",
      trackedBiomarkers: "biomarker yang dilacak",
      flaggedValue: "nilai yang ditandai",
      flaggedValues: "nilai yang ditandai",
      trackFirstBiomarker: "Lacak biomarker pertama Anda",
      trackFirstBiomarkerDescription:
        "Catat hasil lab terbaru untuk melacak tren dan mendapatkan peringatan yang didukung AI tentang perubahan penting.",
      logBiomarker: "Catat biomarker",
      baselineLabsTip:
        "Bawa hasil lab dasar dari 90 hari terakhir—Polaris akan langsung menyoroti nilai di luar rentang.",
      observed: "Diamati",
      range: "Rentang",
      selfReportedNotes: "Catatan yang dilaporkan sendiri",
      selfReportedNotesDescription: "Entri gejala dan catatan terbaru Anda.",
      entryLogged: "entri dicatat",
      entriesLogged: "entri dicatat",
      categoryTracked: "kategori dilacak",
      categoriesTracked: "kategori dilacak",
      highSeverityNote: "catatan tingkat keparahan tinggi",
      highSeverityNotes: "catatan tingkat keparahan tinggi",
      captureHowYouFeel: "Catat perasaan Anda",
      captureHowYouFeelDescription:
        "Catatan harian singkat membantu tim perawatan Anda melihat apa yang berhasil. Mulailah dengan gejala, suasana hati, atau efek obat.",
      addSelfReport: "Tambah laporan mandiri",
      sharingPatternTip:
        "Berbagi pola dengan tim pendukung Anda? Tandai catatan Anda agar mereka menerima pembaruan dalam briefing mereka.",
      symptom: "Gejala:",
      unableToLoadDashboard: "Tidak dapat memuat dasbor",
      unableToLoadDashboardDescription:
        "Harap segarkan halaman atau coba lagi dalam beberapa saat.",
      workflowIllustrations: {
        title: "Perjalanan Polaris Anda",
        description:
          "Ubah rekam medis mentah menjadi linimasa terstruktur, dasbor biomarker, dan panduan klinis yang jelas dalam tiga langkah.",
        cta: "Mulai sekarang",
        steps: {
          uploadRecords: {
            title: "Unggah catatan Anda",
            description:
              "Seret pencitraan, catatan, dan laporan lab. Polaris menata setiap halaman dan otomatis mengekstrak biomarker, obat, serta konteks kunjungan.",
            badge: "Dokumen",
          },
          seeTimeline: {
            title: "Lihat linimasa Anda",
            description:
              "Setiap dokumen mengisi linimasa Polaris, menyorot tonggak dan biomarker agar Anda dapat memantau tren tanpa spreadsheet.",
            badge: "Linimasa",
          },
          reviewGuidelines: {
            title: "Tinjau panduan",
            description:
              "Panduan komprehensif bergaya NCCN/ESMO merangkum apa yang relevan bagi Anda, menyorot pemeriksaan yang belum selesai, dan menyiapkan diskusi terinformasi.",
            badge: "Panduan",
          },
        },
        advanced: {
          title: "Alat lanjutan",
          badge: "Fitur Pro",
          description:
            "Copilot untuk riset lebih mendalam dan perencanaan perawatan.",
          tools: {
            secondOpinion: {
              title: "Ringkasan second opinion",
              description:
                "Kemasi catatan Polaris Anda menjadi ringkasan siap klinisi yang menonjolkan biomarker kunci, pertanyaan, dan tindak lanjut yang disarankan.",
              tag: "Tinjauan perawatan",
              highlights: ["Ringkasan kunjungan", "Pertanyaan spesialis"],
            },
            deepSearch: {
              title: "Ruang kerja Deep Search",
              description:
                "Ajukan pertanyaan kompleks di seluruh dokumen, riset terbaru, dan dataset referensi—Polaris mencantumkan sumber untuk setiap jawaban.",
              tag: "Riset",
              highlights: ["Jawaban lintas dokumen", "Insight tersimpan"],
            },
            trialMatching: {
              title: "Pencocokan uji klinis",
              description:
                "Pindai langsung uji kedokteran presisi yang cocok dengan biomarker, diagnosis, lokasi, dan lini terapi Anda.",
              tag: "Pilihan baru",
              highlights: ["Filter kelayakan", "Tindak lanjut sekali klik"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Dasbor Tim Pendukung",
      breadcrumb: "Gambaran Umum",
      welcomeBack: "Selamat datang kembali, {name}!",
      supportingPatient: "Anda mendukung {count} pasien.",
      supportingPatients: "Anda mendukung {count} pasien.",
      description:
        "Ini adalah ruang Anda untuk mengelola undangan, meninjau pembaruan, dan berkomunikasi dengan aman.",
      activePatients: "Pasien aktif",
      secureAccess: "Anda memiliki akses aman",
      pendingInvitations: "Undangan yang tertunda",
      waitingResponse: "Menunggu tanggapan Anda",
      unreadThreads: "Utas yang belum dibaca",
      newMessages: "Pesan baru untuk ditinjau",
      activePatientsCount: "Pasien aktif ({count})",
      secureAccessDescription: "Anda memiliki akses aman ke pasien berikut.",
      readyToSupport: "Siap Mendukung",
      readyToSupportDescription:
        "Setelah pasien menerima undangan Anda untuk bergabung dengan tim perawatan mereka, mereka akan muncul di sini.",
      pendingInvitationsCount: "Undangan yang tertunda ({count})",
      acceptInvitations:
        "Terima undangan ini untuk mulai berkolaborasi dalam perjalanan kesehatan mereka.",
      allCaughtUp: "Semua sudah beres",
      noPendingInvitations:
        "Anda tidak memiliki undangan yang tertunda saat ini.",
      relationship: "Hubungan:",
      unreadMessages: "Pesan yang belum dibaca",
      upToDate: "Terkini",
      joined: "Bergabung",
      invited: "Diundang",
      viewMessages: "Lihat pesan",
      manageAccess: "Kelola akses",
      invitationPending: "Undangan tertunda",
      reviewInvitation: "Tinjau undangan",
      justNow: "baru saja",
    },
    documents: {
      title: "Pusat Dokumen",
      breadcrumb: "Dokumen",
      pageTitle: "Pusat Dokumen Anda",
      pageDescription:
        "Ini adalah ruang pusat Anda untuk semua catatan kesehatan. Lacak statusnya dan lihat wawasan yang didukung AI saat dibuat.",
      upload: {
        dragDrop: "Seret dan jatuhkan dokumen di sini, atau ",
        browse: "pilih berkas",
        acceptsTemplate:
          "Mendukung PDF, JPEG, PNG · hingga {size}MB per berkas",
        features: {
          triage: {
            title: "Triage cerdas",
            description:
              "Dokumen langsung masuk antrean ekstraksi AI setelah diunggah.",
          },
          storage: {
            title: "Penyimpanan aman",
            description:
              "Berkas dienkripsi saat disimpan dan tidak pernah keluar dari wilayah Cloudflare Anda.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} bukan jenis berkas yang didukung.",
          tooLargeTemplate: "{file} melebihi batas {size}MB.",
          successTemplate: "{file} berhasil diunggah.",
          unexpectedResponse: "Respons server tidak terduga.",
          uploadFailed: "Gagal mengunggah berkas. Silakan coba lagi.",
          unreachable: "Tidak dapat menjangkau server.",
        },
      },
      detail: {
        metaTitle: "Dokumen",
        metaTitleDocument: "Dokumen",
        breadcrumb: "Dokumen",
        breadcrumbDocument: "Detail Dokumen",
        backToDocuments: "Kembali ke dokumen",
        document: "Dokumen",
        documentDetail: "Detail Dokumen",
        uploaded: "Diunggah",
        source: "Sumber",
        assistantQuickTake: "Tangkapan cepat asisten",
        notSummarized:
          "Dokumen ini belum diringkas. Coba lagi penyerapan untuk menghasilkan tampilan naratif.",
        tokensProcessed: "{count} token diproses",
        highlightedFindings: "Temuan yang disorot",
        fullText: "Teks lengkap",
        clinicalNotes: "Catatan klinis",
        original: "Asli",
        inlineViewer: "Penampil inline",
        structuredTextNotAvailable:
          "Teks terstruktur belum tersedia untuk dokumen ini. Coba lagi penyerapan setelah OCR selesai.",
        reviewTab: "Tinjauan",
        reviewInstructions:
          "Edit ringkasan Markdown di bawah ini. Perubahan akan menggantikan output Gemini yang ditampilkan pada tab Teks Lengkap.",
        reviewPlaceholder:
          "Tambahkan Markdown yang sudah dirapikan untuk dibaca pasien dan asisten.",
        markAsReviewed: "Tandai sudah ditinjau",
        reviewOptionalLabel: "Langkah opsional",
        notReviewedYet: "Belum ditinjau.",
        reviewStatusNotReviewed: "Belum ditinjau",
        reviewedByCareTeam: "Ditinjau oleh tim perawatan",
        reprocessWithGemini: "Proses ulang dengan Gemini",
        reprocessing: "Sedang memproses ulang…",
        extractionDetails: "Detail ekstraksi",
        extractionModelLabel: "Model",
        extractionLatencyLabel: "Latensi",
        extractionFileSizeLabel: "Ukuran berkas",
        extractionStrategyLabel: "Strategi",
        extractionReviewedLabel: "Status peninjauan",
        manualReviewLabel: "Tinjauan manual",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Gambar Gemini",
        downloadOriginal: "Unduh asli",
        addNotePlaceholder: "Tambahkan catatan atau observasi...",
        contextOptional: "Konteks (opsional)",
        useSelectedText: "Gunakan teks yang dipilih",
        pasteExcerptPlaceholder:
          "Tempel kutipan yang relevan atau biarkan Polaris menangkap sorotan.",
        maxCharacters:
          "Maks 500 karakter. Pilihan disimpan dengan catatan Anda.",
        saving: "Menyimpan...",
        saveNote: "Simpan catatan",
        notesAndHighlights: "Catatan & sorotan",
        noAnnotations:
          "Belum ada anotasi. Tangkap hal-hal penting atau pertanyaan untuk didiskusikan dengan tim perawatan Anda.",
        added: "Ditambahkan",
        documentMetadata: "Metadata dokumen",
        operationalDetails: "Detail operasional dan pelacakan.",
        priority: "prioritas",
        version: "v{version}",
        uploadedLabel: "Diunggah",
        checksum: "Checksum",
        lastUpdate: "Pembaruan terakhir",
        archived: "Diarsipkan",
        downloadOriginalButton: "Unduh asli",
        openInNewTab: "Buka di tab baru",
        documentDetails: "Detail dokumen",
        titleLabel: "Judul",
        titlePlaceholder: "misalnya laporan MRI",
        documentTypeLabel: "Jenis dokumen",
        documentTypePlaceholder: "Hasil lab, pencitraan, rujukan...",
        saveChanges: "Simpan perubahan",
        retryIngestion: "Coba lagi penyerapan",
        jobStatus: {
          completed: "Selesai",
          failed: "Gagal",
          canceled: "Dibatalkan",
          needsManualReview: "Perlu peninjauan manual",
          queued: "Dalam antrian",
          processing: "Memproses...",
          contentIngestion: "Penyerapan konten...",
          geminiExtraction: "Ekstraksi Gemini...",
          structuredExtraction: "Ekstraksi terstruktur...",
          entityPersistence: "Persistensi entitas...",
        },
        requeuing: "Mengantri ulang...",
        retryIngestionDescription:
          "Mengirim ulang dokumen ini ke antrian penyerapan. Gunakan jika macet dalam pemrosesan atau baru saja gagal.",
        returnToStandardPriority: "Kembali ke prioritas standar",
        escalateToHighPriority: "Tingkatkan ke prioritas tinggi",
        standardPriorityDescription:
          "Prioritas standar merutekan dokumen melalui antrian batch biasa.",
        highPriorityDescription:
          "Prioritas tinggi memindahkan dokumen ke antrian yang dipercepat.",
        updating: "Memperbarui...",
        dangerZone: "Zona bahaya",
        dangerZoneDescription:
          "Menghapus akan menghapus dokumen ini dan wawasan terkait.",
        deleteDocument: "Hapus dokumen",
        deleteDocumentTitle: "Hapus dokumen ini?",
        deleteDocumentDescription:
          "Tindakan ini tidak dapat dibatalkan. File asli, anotasi, dan wawasan AI akan dihapus.",
        cancel: "Batal",
        delete: "Hapus",
        deleting: "Menghapus...",
        aiInsight: "Wawasan AI",
        summariesGenerated:
          "Ringkasan yang dihasilkan dari konten dokumen yang diperkaya.",
        notProcessed: "Dokumen ini belum diproses oleh asisten.",
        tokensProcessedLabel: "Token yang diproses: {count}",
        processingHistory: "Riwayat pemrosesan",
        queueAttempts:
          "Upaya antrian, percobaan ulang, dan informasi kesalahan.",
        noJobs: "Belum ada pekerjaan yang tercatat untuk dokumen ini.",
        queued: "Diantri",
        status: "Status",
        attempts: "Upaya",
        completed: "Selesai",
        error: "Kesalahan",
        extractedEntities: "Entitas yang diekstrak",
        structuredValues: "Nilai terstruktur yang ditangkap selama analisis.",
        noEntities: "Tidak ada entitas terstruktur yang diekstrak.",
        type: "Jenis",
        value: "Nilai",
        confidence: "Keyakinan",
        revisionHistory: "Riwayat revisi",
        loggedActions:
          "Tindakan yang dicatat dan peristiwa versi untuk dokumen ini.",
        exportAudit: "Ekspor audit (CSV)",
        noRevisions: "Belum ada peristiwa revisi yang tercatat.",
      },
      list: {
        error: {
          title: "Terjadi masalah saat memuat dokumen Anda.",
          retryLabel: "Coba lagi",
        },
        filters: {
          all: "Semua",
          pending: "Tertunda",
          processing: "Diproses",
          manual_review: "Tinjauan manual",
          ready: "Siap",
          failed: "Gagal",
          archived: "Diarsipkan",
        },
        table: {
          document: "Dokumen",
          status: "Status",
          priority: "Prioritas",
          uploaded: "Waktu unggah",
          queueStatus: "Status antrean",
          summary: "Ringkasan",
          aiStatus: "Status AI",
          queueStatusNoJobs: "Tidak ada tugas tertunda",
          queueStatusWaitingTemplate: "Menunggu analisis sejak {time}",
          queueStatusNotAvailable: "tidak ada",
          summaryAwaiting: "Menunggu ringkasan AI",
          aiInsight: "Insight AI",
          documentUntitled: "Dokumen tanpa judul",
          documentUnknownType: "Jenis tidak dikenal",
          mobileViewDetails: "Lihat detail",
          mobileDownload: "Unduh",
          mobileShowingTemplate: "Menampilkan {count} dokumen",
        },
        empty: {
          message:
            "Tidak ada dokumen yang cocok dengan filter saat ini. Coba pilih status lain.",
        },
        rowActions: {
          ariaLabel: "Buka tindakan dokumen",
          viewDetails: "Lihat detail",
          downloadOriginal: "Unduh berkas asli",
          delete: "Hapus",
          confirmTitle: "Hapus dokumen?",
          confirmDescription:
            "Tindakan ini akan menghapus dokumen dan semua data terkait, termasuk peristiwa garis masa, biomarker, wawasan AI, anotasi, dan ringkasan yang tersimpan. Tindakan ini tidak dapat dibatalkan.",
          confirmCancel: "Batal",
          confirmDelete: "Hapus",
          confirmDeleting: "Menghapus…",
          toastDeleted: "Dokumen telah dihapus.",
        },
      },
    },
    assistant: {
      breadcrumb: "Asisten",
      heroTitle: "Ruang Kerja Asisten AI",
      heroDescription:
        "Lanjutkan percakapan, gunakan prompt cepat, dan terima respons AI secara langsung yang memahami konteks situasi Anda.",
      sidebar: {
        title: "Percakapan",
        description:
          "Kembali ke percakapan sebelumnya atau mulai percakapan baru.",
        newChatAria: "Mulai chat baru",
        empty:
          "Belum ada percakapan. Mulai chat baru untuk memulai perjalanan Anda bersama AI.",
      },
      header: {
        newConversation: "Percakapan baru",
        updatedAgo: "Diperbarui {distance}",
        readyFirstMessage: "Siap menerima pesan pertama Anda",
        messagesCount: "{count} pesan",
      },
      input: {
        placeholder:
          "Mintalah ringkasan, langkah selanjutnya, atau tindak lanjut kepada asisten…",
      },
      toasts: {
        sendFailed: "Gagal mengirim pesan. Silakan coba lagi.",
        selectConversation: "Pilih percakapan sebelum mengirim pesan.",
        waitStreaming: "Harap tunggu hingga respons saat ini selesai.",
      },
      stats: {
        online: "Online & siap membantu",
        idle: "Tidak aktif",
        prompts: "Prompt",
        responses: "Respons",
        thisWeek: "minggu ini",
        flagged: "Ditandai",
        biomarkers: "biomarker",
        latestDoc: "Dokumen terakhir:",
        untitled: "Tanpa judul",
        nextEvent: "Jadwal berikutnya:",
        onDate: "pada",
      },
      empty: {
        title: "Mulai percakapan Anda",
        description:
          "Ajukan pertanyaan tentang dokumen Anda, persiapkan kunjungan yang akan datang, atau minta ringkasan yang siap dibagikan ke tim pendukung. Asisten AI selalu siap mendampingi Anda di setiap langkah.",
        features: {
          documentAnalysis: "Analisis dokumen",
          visitPreparation: "Persiapan kunjungan",
          healthSummaries: "Ringkasan kesehatan",
          biomarkerInsights: "Insight biomarker",
        },
      },
    },
    messages: {
      breadcrumb: "Pesan",
      pageTitle: "Pesan Aman",
      pageDescriptionPatient:
        "Berkomunikasi dengan tim dukungan Anda secara aman.",
      pageDescriptionCaregiver: "Berkomunikasi dengan pasien Anda secara aman.",
      threadsTitle: "Percakapan",
      emptyThreads: {
        title: "Belum ada percakapan",
        descriptionPatient:
          "Mulailah dengan mengundang anggota tim dukungan ke lingkaran perawatan Anda.",
        descriptionCaregiver:
          "Tunggu hingga pasien mengundang Anda ke tim dukungan mereka.",
      },
      selectThread: {
        title: "Pilih percakapan",
        description: "Pilih percakapan dari daftar untuk melihat pesan.",
      },
      threadItem: {
        noMessages: "Belum ada pesan",
      },
      input: {
        label: "Ketik pesan Anda",
        placeholder: "Ketik pesan... (Cmd/Ctrl + Enter untuk mengirim)",
        shortcutHint: "Tekan Cmd/Ctrl + Enter untuk mengirim",
        sendAria: "Kirim pesan",
      },
      toasts: {
        sent: "Pesan terkirim",
        sentLive: "Pesan berhasil dikirim",
        sendFailed: "Gagal mengirim pesan",
      },
    },
    caregivers: {
      breadcrumb: "Tim Dukungan",
      pageTitle: "Tim Dukungan Saya",
      pageDescriptionTemplate:
        "{name}, undang anggota keluarga atau teman untuk mengakses data kesehatan Anda secara aman. Anda mengatur siapa yang dapat melihat apa dan dapat mencabut akses kapan saja.",
      invite: {
        title: "Undang Anggota Tim Dukungan",
        description:
          "Kirim email undangan. Mereka perlu membuat akun atau masuk untuk menerima.",
        form: {
          emailLabel: "Email",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Hubungan (opsional)",
          relationshipPlaceholder: "Ibu, pasangan, teman…",
          sendButton: "Kirim Undangan",
        },
      },
      empty: {
        title: "Belum ada anggota tim dukungan",
        description:
          "Undang seseorang untuk membantu Anda dengan berbagi data kesehatan secara aman.",
      },
      active: {
        title: "Tim dukungan aktif ({count})",
        description:
          "Anggota ini telah menerima dan dapat mengakses data Anda.",
      },
      pending: {
        title: "Undangan tertunda ({count})",
        description: "Menunggu anggota tim dukungan untuk menerima undangan.",
      },
      revoked: {
        title: "Akses dicabut ({count})",
        description: "Anggota ini tidak lagi memiliki akses.",
      },
      card: {
        access: {
          canEditTitle: "Dapat mengedit data",
          canEditDescription:
            "Anggota ini dapat menambah atau mengubah data Anda.",
          viewOnlyTitle: "Hanya dapat melihat",
          viewOnlyDescription:
            "Anggota ini dapat melihat pembaruan tetapi tidak dapat mengedit.",
          editToggleLabel: "Hak pengeditan",
          editToggleAriaEnable: "Aktifkan hak edit untuk {name}",
          editToggleAriaDisable: "Nonaktifkan hak edit untuk {name}",
        },
        meta: {
          invited: "Diundang {time}",
          accepted: "Diterima {time}",
          revoked: "Dicabut {time}",
        },
        revokeButton: "Cabut akses",
        sendingInvitation: "Mengirim undangan...",
        pending: "tertunda",
        status: {
          pending: "Tertunda",
          accepted: "Diterima",
          revoked: "Dicabut",
        },
      },
      toasts: {
        inviteSent: "Undangan telah dikirim",
        accessRevoked: "Akses telah dicabut",
        permissionsUpdated: "Izin tim dukungan diperbarui",
      },
    },
    patients: {
      breadcrumb: "Pasien Saya",
      pageTitle: "Pasien Saya",
      pageDescriptionTemplate:
        "{name}, Anda memiliki akses aman ke data kesehatan pasien yang telah mengundang Anda. Anda dapat meninjau riwayat kesehatan mereka dan berkomunikasi lewat pesan aman.",
      empty: {
        title: "Belum ada pasien",
        description:
          "Tunggu hingga pasien mengundang Anda ke tim dukungan mereka. Setelah Anda menerima, mereka akan muncul di sini.",
      },
      active: {
        title: "Pasien aktif ({count})",
        description:
          "Anda memiliki akses ke data kesehatan dan pesan pasien-pasien ini.",
      },
      pending: {
        title: "Undangan tertunda ({count})",
        description:
          "Pasien-pasien ini telah mengundang Anda tetapi Anda belum menerima.",
      },
      card: {
        relationshipPrefix: "Hubungan: {relationship}",
        status: {
          pending: "Tertunda",
          accepted: "Diterima",
          revoked: "Dicabut",
        },
        meta: { invited: "Diundang {time}", accepted: "Diterima {time}" },
        actions: {
          message: "Kirim pesan",
          acceptInvitation: "Terima undangan",
        },
        pending: "tertunda",
      },
    },
    timeline: {
      breadcrumb: "Linimasa",
      pageTitle: "Linimasa Kesehatan Anda",
      pageDescription:
        "Setiap dokumen yang diproses otomatis menjadi titik penting bertanggal. Anda dapat memfilter, mengekspor, atau menambahkan kejadian Anda sendiri kapan pun membutuhkan detail lebih lanjut.",
      dateRange: {
        all: "Semua waktu",
        last3m: "3 bulan terakhir",
        last6m: "6 bulan terakhir",
        last1y: "1 tahun terakhir",
      },
      dateAgo: {
        today: "Hari ini",
        daysAgoTemplate: "{count} hari lalu",
      },
      moreEventsTemplate: "+{count} kejadian lainnya",
      eventTypes: {
        milestone: "Tonggak",
        document: "Dokumen",
        biomarker: "Biomarker",
        appointment: "Janji temu",
        treatment: "Perawatan",
        alert: "Peringatan",
        medication: "Obat",
        diagnosis: "Diagnosis",
        test: "Tes",
        scan: "Pemindaian",
        consultation: "Konsultasi",
        surgery: "Operasi",
      },
      status: {
        completed: "Selesai",
        pending: "Tertunda",
        cancelled: "Dibatalkan",
        upcoming: "Akan datang",
      },
      severity: {
        low: "Ringan",
        medium: "Sedang",
        high: "Berat",
      },
      filters: {
        label: "Filter kejadian di linimasa",
        placeholder: "Filter berdasarkan jenis kejadian",
        allEvents: "Semua kejadian",
      },
      views: { enhanced: "Tampilan lanjutan", classic: "Tampilan klasik" },
      showingCount: "Menampilkan {filtered} dari {total} kejadian.",
      actions: { print: "Cetak linimasa", exportCsv: "Ekspor CSV" },
      empty:
        "Tidak ada kejadian yang cocok dengan filter ini. Polaris akan terus menambahkan entri baru begitu dokumen baru selesai diproses.",
      group: { unscheduled: "Belum terjadwal" },
      event: { sourceLinked: "Sumber: Dokumen tertaut" },
      csv: {
        headers: {
          date: "Tanggal",
          type: "Jenis",
          title: "Judul",
          description: "Deskripsi",
          documentId: "ID Dokumen",
          status: "Status",
        },
      },
    },
    selfReports: {
      breadcrumb: "Catatan mandiri",
      pageTitle: "Catatan yang diisi sendiri",
      pageDescription:
        "Gejala harian, pembaruan kondisi, dan catatan yang Anda tulis sendiri.",
      filter: {
        label: "Filter catatan mandiri",
        placeholder: "Filter berdasarkan kategori",
        all: "Semua kategori",
      },
      empty:
        "Belum ada catatan mandiri untuk filter ini. Tambahkan catatan baru agar asisten tetap mengikuti perkembangan Anda.",
      list: {
        symptom: "Gejala: {value}",
        severity: "Tingkat keparahan: {value}",
      },
      dialog: {
        trigger: "Tambah catatan",
        title: "Tambah catatan mandiri",
        description:
          "Catat pembaruan singkat agar asisten dan tim perawatan Anda dapat memantau tren di antara kunjungan.",
        form: {
          categoryLabel: "Kategori",
          categoryPlaceholder: "mis. gejala, suasana hati",
          categorySuggestionsLabel: "Kategori yang disarankan",
          categorySuggestions: {
            symptom: "Gejala",
            mood: "Suasana hati",
            medication: "Obat",
            treatment: "Perawatan",
            sleep: "Tidur",
            energy: "Energi",
          },
          recordedLabel: "Dicatat pada",
          symptomLabel: "Gejala (opsional)",
          symptomPlaceholder: "Apa yang berubah?",
          severityLabel: "Tingkat keparahan",
          severityPlaceholder: "Pilih tingkat keparahan",
          notesLabel: "Catatan",
          notesPlaceholder:
            "Ceritakan apa yang Anda rasakan, perubahan yang Anda lihat, atau hal penting lainnya.",
          saveButton: "Simpan catatan",
          saving: "Menyimpan...",
          cancel: "Batal",
        },
      },
      toasts: {
        saved: "Catatan mandiri tersimpan.",
        saveError:
          "Kami tidak dapat menyimpan catatan tersebut. Silakan coba lagi.",
        invalid: "Periksa kolom yang disorot lalu coba lagi.",
      },
    },
    trials: {
      breadcrumb: "Uji klinis",
      pageTitle: "Penemuan Uji Klinis",
      pageDescriptionTemplate:
        "{name}, kecocokan ini menggabungkan rekomendasi Polaris dengan riset mendalam. Telusuri kelayakan, terapkan filter, dan buat ringkasan yang dapat Anda bagikan dengan percaya diri.",
      matching: {
        title: "Mesin pencocokan uji klinis",
        statusLabels: {
          pending: "Menunggu",
          queued: "Dalam antrean",
          processing: "Sedang diproses",
          completed: "Selesai",
          failed: "Gagal",
          idle: "Pencocokan belum dimulai",
        },
        descriptions: {
          recently: "baru-baru ini",
          completed: "Terakhir selesai {time}.",
          failed: "Percobaan terakhir {time} gagal.",
          failedWithError: "Percobaan terakhir {time} gagal: {error}",
          processing:
            "Pencocokan sedang berjalan—mungkin membutuhkan beberapa menit.",
          queued: "Menunggu antrean menjalankan permintaan pencocokan terbaru.",
          idle: "Jalankan pencocokan uji klinis untuk menghasilkan rekomendasi.",
        },
        matches: {
          singular: "{count} uji coba disimpan dari proses terakhir.",
          plural: "{count} uji coba disimpan dari proses terakhir.",
          none: "Belum ada uji coba yang disimpan.",
        },
        updatedLabel: "Diperbarui {time}",
        assessment: {
          label: "Kedalaman penilaian",
          descriptionTemplate:
            "Kami akan meninjau mendalam {limit} uji coba pertama (maksimal {max}). {hint}",
          selectAria: "Pemilih kedalaman penilaian",
          placeholder: "Pilih kedalaman",
          optionTemplate: "Top {count} uji coba",
          hints: {
            fastest: "Putaran tercepat (~15 dtk).",
            balanced: "Kedalaman seimbang (~30-45 dtk).",
            deeper: "Tinjauan lebih mendalam (~1 mnt).",
            thorough: "Tinjauan menyeluruh (~2+ mnt).",
          },
        },
        buttons: {
          running: "Pencocokan sedang berjalan...",
          rerun: "Jalankan ulang pencocokan",
          start: "Mulai pencocokan",
        },
        paymentRequiredToast:
          "Tambahkan kredit untuk menjalankan pencocokan uji klinis atau penilaian.",
      },
      empty: {
        title: "Mencari kecocokan uji klinis Anda",
        description:
          "Saat Polaris menganalisis rekam medis Anda, uji klinis yang berpotensi sesuai dengan profil unik Anda akan muncul di sini.",
        ctaLabel: "Kembali ke dokumen",
      },
      wizard: {
        eligibility: {
          title: "Nilai kelayakan",
          description:
            "Tinjau kecocokan utama Anda dan lihat seberapa baik profil Anda selaras.",
        },
        filters: {
          title: "Filter & buat daftar pendek",
          description:
            "Gunakan filter seperti lokasi dan fase uji untuk mempersempit daftar.",
        },
        share: {
          title: "Bagikan ringkasan",
          description:
            "Buat ringkasan yang siap dibagikan untuk dokter atau tim pendukung Anda.",
        },
      },
      hero: {
        title: "Panduan Penemuan Uji Klinis",
        descriptionTemplate:
          "{name}, kecocokan ini menggabungkan rekomendasi Polaris dengan riset mendalam. Telusuri kelayakan, terapkan filter, dan buat ringkasan yang dapat Anda bagikan dengan percaya diri.",
      },
      eligibility: {
        headerTitle: "Kecocokan utama Anda",
        headerDescriptionTemplate:
          "Polaris menganalisis {total} uji dan menyorot kecocokan kuat ini berdasarkan profil kesehatan Anda.",
        continueToFilters: "Lanjut ke filter",
        labels: {
          location: "Lokasi",
          score: "Skor",
          matchedCriteria: "Kriteria yang cocok",
          noCriteria: "Tidak ada kriteria yang tercantum",
          nextSteps: "Langkah selanjutnya / Info yang kurang",
          nothingOutstanding: "Tidak ada yang tertunda",
          matchedOn: "Dicocokkan {time}",
        },
        infoTitle: "Cara Polaris memberi skor kecocokan Anda",
        infoDescription:
          "Penilaian kami mempertimbangkan biomarker, stadium kondisi, terapi sebelumnya, dan lokasi Anda. Uji dengan skor tinggi biasanya sangat sesuai dan mungkin hanya memerlukan sedikit informasi tambahan untuk mengonfirmasi kelayakan.",
        badge: {
          recommendation: "Rekomendasi Polaris",
          research: "Riset mendalam",
        },
        statusUnknown: "Status tidak diketahui",
      },
      filterBar: {
        country: "Negara",
        decision: "Keputusan",
        phase: "Fase",
        copySelected: "Salin pilihan ({count})",
        showingTemplate: "{count} uji klinis",
      },
      grouping: {
        targeted: "Terapi terarah",
        immunotherapy: "Imunoterapi",
        cell: "Terapi sel",
        other: "Uji klinis lainnya",
      },
      filters: {
        headerTitle: "Filter & buat daftar pendek",
        subtextTemplate:
          "Menampilkan {shown} dari {total} kecocokan. Pilih uji yang ingin Anda sertakan dalam ringkasan yang bisa dibagikan.",
        recruitingFocus: "Fokus pada {count} uji klinis yang sedang merekrut.",
        recruitingDisabled:
          "Menampilkan semua status, termasuk uji yang sudah ditutup.",
        actions: {
          selectAllFiltered: "Pilih semua yang difilter",
          clearSelection: "Hapus pilihan",
          continueToShare: "Lanjut ke ringkasan",
        },
        groups: {
          location: "Lokasi",
          decision: "Keputusan",
          status: "Status",
          all: "Semua",
          recruiting: "Sedang merekrut",
          statusHint:
            "Filter perekrutan menampilkan uji yang masih menerima peserta terlebih dahulu.",
        },
        card: {
          sourceRecommendation: "Rekomendasi",
          sourceResearch: "Riset mendalam",
          statusUnknown: "Status tidak diketahui",
          phasePrefix: "Fase {phase}",
          remote: "Jarak jauh",
          scoreLabel: "Skor {score}",
          lastAssessed: "Terakhir dinilai {time}",
          origin: "Sumber: {origin}",
          includeInSummary: "Sertakan dalam ringkasan",
          selected: "Dipilih",
          addToSummary: "Tambahkan ke ringkasan",
        },
        empty:
          "Tidak ada uji yang cocok dengan filter saat ini. Coba perluas kriteria.",
      },
      share: {
        headerTitle: "Ringkasan yang dapat dibagikan",
        headerDescription:
          "Pilih uji mana yang ingin disorot dan buat ringkasan siap salin untuk tim pendukung atau dokter.",
        actions: {
          back: "Kembali",
          preparing: "Menyiapkan…",
          copySummary: "Salin ringkasan ({count})",
        },
        info: {
          title: "Mengapa membagikan ringkasan ini?",
          description:
            "Ringkasan ini menggabungkan sorotan uji, skor kelayakan, dan detail penting sehingga tim perawatan Anda dapat bertindak dengan cepat. Anda juga dapat memberikan ringkasan ini kepada Asisten Polaris untuk membantu merencanakan langkah berikutnya.",
          openAssistant: "Buka ruang kerja asisten",
        },
        selectedTrials: "Uji yang dipilih",
        adjustFilters:
          "Sesuaikan filter untuk melihat uji yang dapat disertakan dalam ringkasan.",
        summaryPreview: "Pratinjau ringkasan",
        readyBadge: "Siap dibagikan",
        placeholder:
          "Pilih uji dan pilih “Salin ringkasan” untuk membuat ringkasan yang dapat dibagikan.",
        toasts: {
          copied: "Ringkasan disalin ke papan klip.",
          readyTitle: "Ringkasan siap",
          readyDescription: "Salin secara manual dari pratinjau di bawah.",
          selectAtLeastOne: "Pilih setidaknya satu uji untuk disertakan.",
        },
      },
      detailModal: {
        title: "Detail uji",
        viewOnCtGov: "Lihat di ClinicalTrials.gov",
        close: "Tutup",
        sections: {
          overview: "Ringkasan",
          eligibility: "Penilaian kelayakan",
          criteria: "Kriteria yang cocok",
          missingInfo: "Informasi yang kurang",
          whyFit: "Mengapa ini bisa cocok",
          doubleCheck: "Apa yang perlu dicek",
          participation: "Dasar partisipasi",
          nextSteps: "Langkah selanjutnya",
        },
        labels: {
          nctId: "ID NCT",
          title: "Judul",
          status: "Status",
          phase: "Fase",
          location: "Lokasi",
          sponsor: "Sponsor",
          decision: "Keputusan",
          rationale: "Alasan",
          matchLevel: "Tingkat kecocokan",
          score: "Skor",
          matchedOn: "Tanggal kecocokan",
          source: "Sumber",
          origin: "Dicocokkan melalui",
          none: "Tidak ada",
          notSpecified: "Tidak ditentukan",
          matchedCriteria: "Kriteria yang cocok",
          therapyFocus: "Fokus terapi",
          therapyFocusUnknown: "Fokus terapi tidak diidentifikasi",
          needsClarification: "Perlu klarifikasi",
          matchStrength: "Kekuatan kecocokan",
          matchedUnknown: "Waktu kecocokan tidak tersedia",
        },
        summary: {
          title: "Ringkasan",
          description:
            "Fakta penting untuk dibagikan kepada pendamping atau klinisi.",
        },
        buttons: {
          rerun: "Jalankan ulang penilaian",
          assessing: "Menilai...",
        },
        notes: {
          safety:
            "Detail ini bersifat informatif. Konfirmasikan kelayakan dan logistik dengan tim perawatan dan koordinator uji klinis.",
          focus:
            "Kami memprioritaskan uji terapi terarah, imunoterapi, dan terapi sel. Jalankan ulang pencocokan jika ada catatan atau biomarker baru.",
        },
        fallbacks: {
          rationale:
            "Ringkasan kelayakan akan muncul di sini setelah penilaian selesai.",
          noMissing:
            "Tidak ada kekurangan yang ditandai. Tim perawatan Anda dapat mengonfirmasi kelayakan akhir.",
        },
        therapyFocus: {
          targeted: "Fokus terapi terarah",
          immunotherapy: "Fokus imunoterapi",
          cell: "Fokus terapi sel",
        },
      },
    },
    guidelines: {
      breadcrumb: "Guidelines",
      pageTitle: "Guideline Analysis",
      pageDescription:
        "Polaris translates established clinical guidelines (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
      empty: {
        title: "Ready for Your Guideline Analysis",
        description:
          "As you add more health records, Polaris will compare your care plan against established clinical guidelines and show you how it aligns.",
        cta: "Upload documents",
      },
      secondOpinion: {
        title: "ความเห็นที่สองจาก AI",
        form: {
          placeholder: "ตัวเลือก: ระบุคำถามหรือข้อกังวลเฉพาะของคุณ",
          generate: "สร้างความเห็นที่สอง",
          generating: "กำลังสร้างความเห็นที่สอง…",
        },
        toasts: {
          draftedTitle: "สร้างความเห็นที่สองแล้ว",
          draftedDescription: "เราได้เพิ่มสรุปเชิงคลินิกสำหรับแนวทางนี้แล้ว",
          errorTitle: "ไม่สามารถสร้างความเห็นที่สองได้",
          errorDescription: "โปรดลองอีกครั้งในอีกสักครู่",
        },
        display: {
          draftedAtTemplate: "ร่างเมื่อ {time}",
          recently: "เมื่อเร็วๆ นี้",
          clinicianOverview: "ภาพรวมทางคลินิก",
          keyFindings: "ข้อค้นพบสำคัญ",
          concerns: "ข้อกังวล",
          recommendedActions: "การดำเนินการที่แนะนำ",
          questionsForOncologist: "คำถามสำหรับแพทย์มะเร็งวิทยา",
          promptedWithPrefix: "มีคำถาม:",
        },
      },
      header: {
        badgePending: "insight pending",
        updated: "Updated {time}",
        ringAverageLabel: "Average Alignment",
        ringAverageCaption: "Average score for all: {avg}/100",
        aligned: "aligned",
        partial: "partial progress",
        needsAttention: "need attention",
      },
      howItWorks: {
        title: "How This Analysis Works",
        description:
          "We compare your documented therapies, biomarkers, and follow-up plans against the established clinical pathway for your condition. The scorecards highlight what’s on track, what’s partially complete, and which parts of the guideline may require a discussion with your doctor.",
        badges: {
          nccn: "NCCN-referenced",
          sourced: "Document sourced",
          readyToShare: "Ready to Share",
        },
        actions: {
          askAssistant: "Ask the assistant",
          askAssistantToastTitle: "Assistant ready",
          askAssistantToastDesc:
            "Tell the assistant which guideline to deep dive and it will draft talking points.",
          reviewDocuments: "Review source documents",
          restart: "Restart guideline analysis",
          restartPending: "Restarting...",
          restartToastTitle: "Restart requested",
          restartToastDescription:
            "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
          restartToastErrorTitle: "Restart failed",
          restartToastErrorDescription:
            "We couldn't restart the guideline analysis. Try again in a minute or contact support.",
          analyzeToastTitle: "เริ่มการวิเคราะห์แนวทางแล้ว",
          analyzeToastDescription:
            "กำลังสร้างการจัดแนว NCCN ใหม่ โปรดรีเฟรชหน้าในอีกสักครู่",
          analyzeToastErrorTitle: "ไม่สามารถเริ่มการวิเคราะห์ได้",
          analyzeToastErrorDescription: "โปรดลองอีกครั้งหรือติดต่อฝ่ายสนับสนุน",
        },
      },
      card: {
        alignmentLabel: "Guideline Alignment",
        updated: "Updated {time}",
        sections: {
          summary: "Summary",
          recommendations: "Recommendations",
          gaps: "Gaps to address",
          education: "Education",
        },
        statusPending: "status pending",
        alignmentScore: "Alignment Score: {score} / 100",
      },
      selection: {
        step1Title: "Langkah 1: Pilih pedoman",
        step1Description:
          "Pilih pedoman klinis NCCN yang akan digunakan untuk menganalisis rencana perawatan Anda.",
        getSuggestions: "Dapatkan saran AI",
        getSuggestionsLoading: "Mengambil saran AI...",
        dividerLabel: "atau",
        browseAllLabelTemplate: "Lihat semua pedoman ({count})",
        previousAnalysesTitle: "Analisis sebelumnya",
        previousAnalysesAnalyzedTemplate: "Dianalisis {time}",
        selectedGuidelineTitle: "Pedoman yang dipilih",
        changeButtonLabel: "Ubah",
        step2Title: "Langkah 2: Jalankan analisis",
        step2DescriptionTemplate:
          "Analisis rencana perawatan Anda terhadap pedoman NCCN {guideline}.",
        runAnalysis: "▶ Jalankan analisis",
        runAnalysisLoading: "Memulai analisis...",
        dialog: {
          title: "Pedoman yang disarankan AI",
          description: "Berdasarkan dokumen medis dan profil kesehatan Anda",
          analyzing: "Menganalisis data kesehatan Anda...",
          errorHint:
            "Unggah dokumen medis atau tunggu hingga pemrosesan selesai, lalu coba lagi.",
          confidenceLabel: "Keyakinan:",
          select: "Pilih",
          cancel: "Batalkan",
          browseAll: "Lihat semua pedoman",
          emptyLoading: "Membuat saran AI...",
          emptyNoSuggestions:
            "Belum ada saran. Harap unggah dokumen medis terlebih dahulu.",
          paymentRequiredToast:
            "Tambahkan kredit untuk terus menggunakan saran AI.",
          paymentRequiredMessage:
            "Anda membutuhkan kredit untuk mendapatkan saran AI.",
        },
        toasts: {
          guidelineSelectedTemplate: "Dipilih: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "Analisis sedang diproses",
        inProgressDescriptionFallback:
          "Analisis pedoman Anda sedang diproses...",
        reportTitle: "Laporan strategi 360 derajat",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Jalankan ulang analisis",
        tabs: {
          overview: "Ringkasan",
          diagnosis: "Diagnosis",
          treatment: "Pengobatan",
          toxicity: "Keamanan",
          holistic: "Gaya hidup",
          questions: "Pertanyaan",
        },
        legacyBannerTitle: "Format analisis lama terdeteksi",
        legacyBannerDescription:
          'Analisis ini dibuat dengan format lama. Klik "Jalankan ulang analisis" di atas untuk membuat laporan strategi komprehensif 360 derajat dengan bagian terperinci untuk diagnosis, pengobatan, keamanan, dan lainnya.',
        legacyBannerUpgradeButton: "Tingkatkan ke laporan komprehensif",
      },
      progress: {
        title: "Analisis Pedoman",
        stageLabel: "Kemajuan tahap",
        estimatedTime: "Ini biasanya memakan waktu 30-60 detik.",
        takingLonger:
          "Ini memakan waktu lebih lama dari biasanya. Mohon tunggu...",
        canLeave:
          "Masih memproses. Anda dapat meninggalkan halaman ini dengan aman.",
        retryAttemptTemplate: "Percobaan ulang {current} dari {max}",
        stages: {
          queued: {
            title: "Dalam antrean",
            description: "Analisis Anda akan segera dimulai...",
          },
          preparing: {
            title: "Mempersiapkan",
            description: "Memuat konteks pasien dan catatan medis...",
          },
          analyzing: {
            title: "Menganalisis",
            description:
              "Membandingkan rencana perawatan dengan pedoman NCCN...",
          },
          completed: {
            title: "Selesai",
            description: "Laporan strategi 360 derajat Anda sudah siap.",
          },
          failed: {
            title: "Gagal",
            description:
              "Tidak dapat menyelesaikan analisis. Silakan coba lagi.",
          },
        },
        errors: {
          generic:
            "Analisis gagal. Silakan coba lagi atau hubungi dukungan jika masalah terus berlanjut.",
        },
      },
    },
    secondOpinionPage: {
      title: "Pendapat kedua independen",
      description:
        "Minta pendapat kedua yang jujur dan mengikuti pedoman NCCN untuk meninjau kepastian diagnosis, menemukan celah dalam pengobatan, dan merangkum langkah berikut yang paling tepat untuk kasus Anda.",
      emptyTitle: "Belum ada analisis pedoman",
      emptyDescription:
        "Jalankan analisis pedoman terlebih dahulu untuk membuka fitur pendapat kedua.",
      section: {
        latestAnalysisTemplate: "Analisis terbaru {time}",
        inProgressTitle: "Pendapat kedua sedang diproses",
        inProgressDescriptionFallback: "Pendapat kedua Anda sedang diproses...",
        summaryHeading: "Ringkasan pedoman",
        defaultQuestionsHeading: "Pertanyaan klinis bawaan",
        defaultQuestionsIntro:
          "Pendapat kedua menyeluruh kami akan otomatis membahas:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Kepastian diagnosis:",
            description:
              "Apakah ada kekurangan dalam pemeriksaan diagnostik atau tes tambahan yang perlu dipertimbangkan?",
          },
          treatment: {
            title: "Kesesuaian pengobatan:",
            description:
              "Apakah rencana pengobatan saat ini selaras dengan pedoman NCCN terbaru dan bukti klinis?",
          },
          alternatives: {
            title: "Opsi alternatif:",
            description:
              "Apakah ada terapi lain yang direkomendasikan pedoman atau uji klinis yang sebaiknya dieksplorasi?",
          },
          biomarkers: {
            title: "Peluang berbasis biomarker:",
            description:
              "Berdasarkan biomarker yang tersedia, adakah terapi bertarget atau pendekatan pengobatan presisi yang perlu dipertimbangkan?",
          },
          gaps: {
            title: "Kesenjangan kritis:",
            description:
              "Apa langkah berikut yang paling penting atau kesenjangan informasi utama yang perlu ditangani?",
          },
        },
      },
      form: {
        summaryToggleLabel: "Tambahkan pertanyaan fokus khusus (opsional)",
        questionLabel: "Pertanyaan spesifik Anda",
        counterTemplate: "{count} / 500 karakter",
        placeholder:
          "mis. Haruskah kami mempertimbangkan terapi kombinasi mengingat hasil pemindaian terbaru?",
        helper:
          "Pertanyaan ini akan dibahas selain pertanyaan klinis bawaan di atas.",
        submitLabel: "Minta pendapat kedua",
        submitQueuedLabel: "Diantrikan",
        queuedHelper:
          "Kami akan memberi tahu Anda saat laporan siap (biasanya dalam 2–5 menit).",
      },
      list: {
        noOpinionYet: "Belum ada pendapat kedua yang dibuat untuk pedoman ini.",
      },
      toasts: {
        queuedTitle: "Pendapat kedua diminta",
        queuedDescriptionTemplate:
          "{guideline} akan diperbarui dalam beberapa menit.",
        errorTitle: "Tidak dapat mengantrikan pendapat kedua",
        paymentRequired: "Tambahkan kredit untuk meminta pendapat kedua.",
      },
      jobs: {
        title: "Riwayat permintaan pendapat kedua terbaru",
        description: "Riwayat pemrosesan untuk 10 permintaan terakhir",
        columns: {
          guideline: "Pedoman",
          status: "Status",
          attempts: "Percobaan",
          queued: "Dalam antrian",
          completed: "Selesai",
          error: "Galat",
        },
      },
      progress: {
        title: "Analisis Pendapat Kedua",
        stageLabel: "Kemajuan tahap",
        estimatedTime: "Ini biasanya memakan waktu 1–2 menit.",
        takingLonger:
          "Ini memakan waktu lebih lama dari biasanya. Harap tunggu...",
        canLeave:
          "Masih diproses. Anda dapat meninggalkan halaman ini dengan aman.",
        retryAttemptTemplate: "Percobaan ulang {current} dari {max}",
        unknownGuideline: "Analisis pedoman",
        stages: {
          queued: {
            title: "Dalam antrian",
            description: "Analisis pendapat kedua Anda akan dimulai segera...",
          },
          loadingAnalysis: {
            title: "Memuat analisis",
            description: "Memuat analisis pedoman dan konteks pasien...",
          },
          generatingOpinion: {
            title: "Menghasilkan pendapat",
            description:
              "Menganalisis rencana perawatan dan menghasilkan penilaian klinis independen...",
          },
          completed: {
            title: "Selesai",
            description: "Laporan pendapat kedua Anda siap.",
          },
          failed: {
            title: "Gagal",
            description: "Tidak dapat menyelesaikan analisis. Harap coba lagi.",
          },
        },
        errors: {
          generic:
            "Analisis gagal. Harap coba lagi atau hubungi dukungan jika hal ini berlanjut.",
        },
      },
    },
    deepSearch: {
      breadcrumb: "การค้นหาเชิงลึก",
      pageTitle: "งานวิจัยการค้นหาเชิงลึก",
      pageDescription:
        "เรียกใช้เวิร์กโฟลว์ Gemini + Google Search แบบวนซ้ำเพื่อค้นหาทางเลือกการรักษา หลักฐานทางคลินิก และการอ้างอิงที่เหมาะกับโปรไฟล์ของคุณ",
      newSearch: {
        label: "ต้องการให้เราค้นหาเรื่องอะไร?",
        title: "เริ่มการค้นหาใหม่",
        description: "อธิบายคำถามทางคลินิกหรือการตัดสินใจที่คุณกำลังสำรวจ",
        placeholder:
          "ตัวอย่าง: สำรวจการรักษาแบบมุ่งเป้าและกลยุทธ์การผสมผสานสำหรับมะเร็งเต้านม ER+/HER2- ระยะแพร่กระจายหลังจากล้มเหลวต่อ CDK4/6",
        button: "เริ่มการค้นหาเชิงลึก",
        buttonLoading: "กำลังเริ่มการค้นหาเชิงลึก…",
        helper:
          "เราจะรันการค้นหาเชิงลึก Gemini 3 รอบโดยอาศัย Google Search Grounding: เริ่มกว้าง → เจาะลึกเส้นทางที่มีศักยภาพ → ตรวจสอบกับเคสและการทดลองทางคลินิก",
        badges: {
          geminiWithSearch: "Gemini 3.0 + Google Search",
          rounds: "รอบ: 3",
          references: "แหล่งอ้างอิง: การอ้างอิงแบบอินไลน์ + แหล่งข้อมูลคัดสรร",
        },
        toastSuccess:
          "Pencarian mendalam ditambahkan ke antrean. Kami akan memberi tahu Anda saat selesai.",
        toastError:
          "Tidak dapat memulai pencarian mendalam. Silakan coba lagi.",
        paymentRequiredToast:
          "Tambahkan kredit untuk memulai pencarian mendalam.",
      },
      previousSearches: {
        title: "การค้นหาก่อนหน้า",
        description:
          "เลือกบทรายงานเพื่อดูผลลัพธ์ฉบับเต็ม รายละเอียดแต่ละรอบ และแหล่งอ้างอิง",
        empty: "ยังไม่มีการค้นหา เริ่มการค้นหาเชิงลึกครั้งแรกของคุณด้านบน",
      },
      reportViewer: {
        disclaimer:
          "การค้นหาเชิงลึกจะทำงานอัตโนมัติ 3 รอบ ผลลัพธ์ไม่ใช่คำแนะนำทางการแพทย์",
        emptyTitle: "รายงานการค้นหาเชิงลึก",
        emptyDescription: "เลือกการค้นหาก่อนหน้าเพื่อดูผลลัพธ์",
        emptyHelper: "เริ่มการค้นหาเชิงลึกใหม่เพื่อสร้างรายงานวิจัยพร้อมการอ้างอิงแบบอินไลน์",
        headerTitle: "Gemini การค้นหาเชิงลึก",
        status: {
          completed: "เสร็จสิ้น",
          failed: "ล้มเหลว",
          researching: "กำลังค้นหา",
          queued: "อยู่ในคิว",
          round1: "รอบ 1: สำรวจภาพรวม (กว้าง)",
          round2: "รอบ 2: เจาะลึก",
          round3: "รอบ 3: ตรวจสอบความถูกต้อง",
          generating: "กำลังสร้างรายงานสุดท้าย…",
        },
        progressLabel: "ความคืบหน้าของรอบ",
        patientContext: {
          title: "บริบทของผู้ป่วย",
          description: "สแน็ปช็อตและข้อมูลชีวตัวบ่งชี้ที่แชร์กับตัวประมวลผลงานวิจัย",
          contextTitle: "สแน็ปช็อตบริบท",
          contextEmpty: "ยังไม่มีสแน็ปช็อตบริบท",
          biomarkerTitle: "สรุปชีวตัวบ่งชี้",
          biomarkerEmpty: "ไม่มีข้อมูลชีวตัวบ่งชี้",
        },
        rounds: {
          title: "รอบการวิจัย",
          description: "แต่ละรอบสร้างต่อจากรอบก่อนหน้าเพื่อค้นหาหลักฐานที่มีคุณภาพสูงขึ้น",
          awaitingFirst: "รอผลลัพธ์ของรอบแรก…",
          queuedTemplate: "ยังค้างอยู่ {count} รอบ",
          badgeTemplate: "รอบ {n}",
          inProgress: "กำลังดำเนินการ",
          toggleDetails: "สลับรายละเอียดรอบ",
          queryPrefix: "คำค้น:",
          keyFindings: "ข้อค้นพบสำคัญ",
          recommendationsTitle: "ขั้นตอนถัดไปที่แนะนำ",
        },
        mainReport: {
          title: "รายงานหลัก",
          description:
            "ไฟล์ Markdown จะถูกสร้างหลังจากทุกรอบเสร็จสิ้น รวมการอ้างอิงแบบอินไลน์",
          pending: "รายงานสุดท้ายจะแสดงเมื่อทุกรอบเสร็จสิ้น",
        },
        references: {
          title: "แหล่งอ้างอิง",
          description: "การอ้างอิงแบบอินไลน์เชื่อมโยงกับรายชื่อแหล่งที่มาด้านล่าง",
        },
      },
      reportCard: {
        status: {
          queued: "อยู่ในคิว",
          processing: "กำลังประมวลผล",
          completed: "เสร็จสิ้น",
          failed: "ล้มเหลว",
        },
        inProgress: "กำลังดำเนินการ",
        citationsLabel: "การอ้างอิง",
        readyLabel: "รายงานพร้อมแล้ว",
        roundProgressTemplate: "ความคืบหน้ารอบ {done} / {total}",
      },
      citations: {
        empty: "การอ้างอิงจะแสดงที่นี่เมื่ออย่างน้อยหนึ่งรอบเสร็จสิ้น",
        viewSource: "ดูแหล่งที่มา",
        publishedPrefix: "เผยแพร่ ",
        accessedPrefix: "เข้าถึงเมื่อ ",
      },
    },
    marketplace: {
      breadcrumb: "Marketplace data",
      pageTitle: "Marketplace kontribusi data",
      pageDescriptionTemplate:
        "{name}, Polaris membantu Anda berkontribusi pada riset dengan cara yang Anda kendalikan. Tinjau kampanye, atur persetujuan, dan pantau pembayaran di satu tempat.",
      empty: {
        title: "Belum ada kampanye kontribusi yang tersedia",
        description:
          "Kampanye riset yang sesuai akan muncul di sini ketika Polaris memiliki data terstruktur yang cukup untuk mencocokkan profil Anda.",
        cta: "Tinjau dokumen",
      },
      header: { matches: "{count} active matches" },
      safety: {
        title: "Three-step safety",
        bullets: {
          consent: "Consent cockpit controls every share.",
          payout: "Transparent payout statuses.",
          exports: "Full export history & audit trail.",
        },
      },
      protection: {
        title: "How we protect your data",
        description:
          "Every campaign publish the organization, reward, data types requested, and processing timeline. You can revoke consent instantly and we push payout updates to the payments queue once batches reconcile.",
        badges: {
          consentLogged: "Consent logged",
          payoutTracked: "Payout tracked",
          exportAudited: "Export audited",
        },
        assistant: {
          button: "Ask Polaris assistant to review consent text",
          toastTitle: "Need help?",
          toastDescription:
            "The assistant can draft questions for the research coordinator.",
        },
      },
      cohortMatches: {
        title: "Kecocokan kohort",
        description:
          "Setiap malam, sistem otomatis membandingkan filter kohort dengan catatan kesehatan terbaru Anda. Tinjau kecocokan di bawah ini sebelum memberikan persetujuan.",
        empty:
          "Belum ada kohort yang cocok. Unggah catatan baru atau periksa kembali setelah pembaruan berikutnya.",
        table: {
          campaign: "Kampanye",
          reason: "Alasan",
          matchedAt: "Waktu kecocokan",
        },
        unknownCampaign: "Kampanye tidak dikenal",
        reasonFallback: "Memenuhi kriteria kohort",
      },
      campaigns: {
        title: "Campaigns",
        description:
          "Browse eligible programs, then toggle consent whenever you need.",
        organizationFallback: "Independent study",
        badge: { consented: "Consented", review: "Review" },
        rewardLabel: "Reward {amount}",
      },
      consent: {
        title: "Consent cockpit",
        description:
          "Grant, review, or revoke access for the selected campaign. Changes take effect immediately.",
        status: {
          pending: "Pending review",
          active: "Active consent",
          revoked: "Revoked",
        },
        rewardLedger: {
          title: "Riwayat pembayaran",
          empty:
            "Belum ada pembayaran yang tercatat. Setelah batch pembayaran selesai diproses, catatannya akan muncul di sini.",
          table: {
            amount: "Jumlah",
            type: "Jenis",
            status: "Status",
            notes: "Catatan",
          },
        },
        exports: {
          title: "Riwayat ekspor",
          empty:
            "Belum ada ekspor data yang dilakukan. Setelah data dibagikan, Anda akan melihat catatan dengan referensi pembayaran di sini.",
          table: {
            exported: "Waktu ekspor",
            dataTypes: "Jenis data",
            records: "Jumlah rekaman",
            paymentStatus: "Status pembayaran",
          },
        },
        batches: {
          title: "Payment batches",
          caption: "Recent payment batches submitted for marketplace payouts",
          table: {
            batch: "Batch",
            processor: "Processor",
            items: "Items",
            submitted: "Submitted",
            status: "Status",
          },
        },
      },
      tips: {
        title: "Marketplace tips",
        description: "Stay in control with these quick reminders.",
        entries: {
          reviewConsent: {
            title: "Review consent PDFs",
            description:
              "Each campaign links to its legally binding consent text. Polaris stores every version for audit readiness.",
          },
          trackPayouts: {
            title: "Track payouts",
            description:
              "Pending payouts move to submitted once the payments worker enqueues the batch. We notify you in the assistant panel.",
          },
          controlExports: {
            title: "Control exports",
            description:
              "You can download your own export history or revoke sharing at any time. Polaris updates all partners automatically.",
          },
        },
      },
    },
    biomarkers: {
      breadcrumb: "Biomarker",
      pageTitle: "Pemantauan biomarker",
      pageDescription:
        "Pantau hasil laboratorium dari waktu ke waktu, bandingkan dengan rentang referensi, dan dapatkan peringatan berbasis AI ketika ada perubahan penting.",
      header: {
        showingTemplate:
          "Menampilkan {biomarkers} biomarker · {readings} catatan total · {flagged} di luar rentang",
        toggleAll: "Tampilkan semua",
        toggleFlaggedOnly: "Hanya di luar rentang",
      },
      empty:
        "Tidak ada hasil untuk filter ini. Tambahkan hasil lab pertama Anda untuk mulai melacak tren.",
      table: {
        biomarker: "Biomarker",
        trend: "Tren",
        latestValue: "Nilai terbaru",
        referenceRange: "Rentang referensi",
        date: "Tanggal",
        status: "Status",
      },
      card: {
        readingsCount: "{count} catatan",
        trendAria: "Tren biomarker untuk {biomarker}",
        latestValue: "Nilai terbaru",
        referenceRange: "Rentang referensi",
        date: "Tanggal",
        status: "Status",
      },
      status: {
        noRange: "Rentang belum diatur",
        noRangeHelper: "Rentang referensi belum ditentukan",
        above: "Di atas rentang",
        aboveHelper: "Target ≤ {max}",
        below: "Di bawah rentang",
        belowHelper: "Target ≥ {min}",
        within: "Dalam rentang",
        withinHelper: "Sesuai target",
        qualitative: "Kualitatif",
        qualitativeHelper: "Hasil non-numerik",
      },
      dialog: {
        trigger: "Tambah catatan",
        title: "Tambah catatan biomarker",
        description:
          "Catat hasil lab baru untuk menjaga tren tetap mutakhir dan segera melihat perbandingannya dengan rentang referensi.",
        form: {
          biomarkerLabel: "Biomarker",
          biomarkerPlaceholder: "mis. CA‑125",
          valueLabel: "Nilai",
          unitLabel: "Satuan",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Rentang referensi (min)",
          refMaxLabel: "Rentang referensi (maks)",
          optionalPlaceholder: "Opsional",
          observedLabel: "Dicatat pada",
          saveButton: "Simpan catatan",
          saving: "Menyimpan...",
          cancel: "Batal",
        },
      },
      toasts: {
        saved: "Catatan biomarker tersimpan.",
        saveError:
          "Kami tidak dapat menyimpan catatan biomarker tersebut. Silakan coba lagi.",
        invalid: "Periksa kolom yang disorot lalu coba lagi.",
      },
      categories: {
        trendable: {
          title: "Penanda tumor & pemeriksaan laboratorium",
          description:
            "Nilai numerik yang dapat kami pantau dari waktu ke waktu terhadap rentang referensi.",
        },
        molecular: {
          title: "Temuan molekuler & genomik",
          description:
            "Temuan kualitatif seperti mutasi, fusi, atau penanda IHK.",
        },
        other: {
          title: "Biomarker lainnya",
          description: "Catatan yang tidak masuk dalam kategori di atas.",
        },
      },
      historyDialog: {
        titleTemplate: "Riwayat {biomarker}",
        descriptionTemplate: "Menampilkan {count} catatan seiring waktu",
        empty: "Tidak ada data tersedia",
        close: "Tutup",
      },
    },
    settings: {
      menu: {
        account: "Akun",
        appearance: "Tampilan",
        language: "Bahasa",
        connections: "Koneksi",
        notifications: "Notifikasi",
        sessions: "Sesi",
        password: "Kata sandi",
      },
      pages: {
        account: {
          title: "Akun",
          avatar: "Avatar",
          clickToChange: "Klik avatar untuk mengganti foto profil Anda.",
          nameEmail: "Nama & alamat email",
          currentSignIn: "Sesi masuk saat ini",
          signedInAs: "Anda masuk sebagai {email}",
          deleteAccount: "Hapus akun",
          deleteDescription: "Akun Anda akan dihapus secara permanen.",
        },
        appearance: {
          title: "Tampilan",
          description:
            "Sesuaikan tampilan aplikasi. Tema dapat otomatis berganti antara mode siang dan malam.",
        },
        language: {
          title: "Bahasa",
          description:
            "Atur bahasa pilihan Anda untuk konten yang dihasilkan AI dan ringkasan.",
          hint: "Pengaturan ini menentukan bahasa untuk konten yang dihasilkan AI dan ringkasan.",
          save: "Simpan preferensi",
          saving: "Menyimpan...",
        },
        connections: {
          title: "Koneksi",
          description:
            "Hubungkan akun Anda dengan layanan pihak ketiga di bawah ini.",
        },
        notifications: {
          title: "Notifikasi",
          description:
            "Pilih bagaimana Polaris mengingatkan Anda tentang pembaruan perawatan.",
          form: {
            cardTitle: "Preferensi pengingat",
            cardDescription:
              "Atur frekuensi, kanal pengiriman, dan waktu pengingat.",
            enableLabel: "Aktifkan pengingat",
            enableDescription:
              "Pengingat mencakup ringkasan harian dokumen, rangkuman AI, dan kecocokan uji klinis.",
            cadenceLabel: "Frekuensi",
            sendTimeLabel: "Waktu pengingat (UTC)",
            timezoneLabel: "Zona waktu",
            timezoneFootnote:
              "Zona waktu yang dipilih akan disimpan untuk pengiriman berikutnya.",
            channelsLabel: "Kanal pengiriman",
            cadenceOptions: {
              daily: "Harian",
              weekly: "Mingguan",
              monthly: "Bulanan",
            },
            channelNames: { email: "Email", sms: "SMS", push: "Push" },
            save: "Simpan pengaturan",
            saving: "Menyimpan...",
          },
          upcoming: {
            title: "Jadwal mendatang",
            description:
              "Lihat jadwal kirim berikutnya dan riwayat pengiriman terbaru.",
            nextReminder: "Pengingat berikutnya",
            disabled: "Pengingat saat ini dinonaktifkan.",
            recentTitle: "Pengiriman terbaru",
            recentEmpty: "Belum ada pengingat yang tercatat.",
          },
        },
        email: {
          title: "Notifikasi email",
          description: "Kelola preferensi dan langganan notifikasi email Anda.",
          cardTitle: "Pengaturan email",
          cardDescription:
            "Atur bagaimana dan kapan Anda ingin menerima notifikasi melalui email.",
          save: "Simpan pengaturan",
          saving: "Menyimpan...",
          enableLabel: "Aktifkan notifikasi email",
          enableDescription:
            "Terima notifikasi penting dari Polaris melalui email.",
          frequencyLabel: "Frekuensi notifikasi",
          frequencyHelp:
            "Pilih seberapa sering Anda ingin menerima notifikasi.",
          digestTimeLabel: "Waktu ringkasan",
          digestTimeHelp:
            "Pilih waktu yang pas untuk menerima ringkasan harian Anda.",
          categoriesLabel: "Kategori notifikasi",
          categoriesDescription:
            "Pilih jenis notifikasi yang ingin Anda terima.",
          frequencyOptions: {
            instant: "Seketika",
            daily: "Harian",
            weekly: "Mingguan",
            never: "Tidak pernah",
          },
          categories: {
            appointments: {
              name: "Janji temu",
              description:
                "Terima pengingat untuk janji temu yang akan datang.",
            },
            documents: {
              name: "Dokumen",
              description:
                "Dapatkan pemberitahuan ketika dokumen baru diunggah.",
            },
            messages: {
              name: "Pesan",
              description:
                "Peringatan untuk pesan baru dari tim perawatan Anda.",
            },
            biomarkers: {
              name: "Biomarker",
              description: "Notifikasi hasil biomarker dan peringatan terkait.",
            },
            tasks: {
              name: "Tugas & pengingat",
              description: "Pengingat tugas dan tenggat waktu penting.",
            },
            system: {
              name: "Notifikasi sistem",
              description:
                "Pembaruan sistem penting dan notifikasi terkait akun.",
            },
            marketing: {
              name: "Berita & pembaruan",
              description: "Pembaruan produk, tips, dan buletin.",
            },
          },
        },
        password: {
          title: "Kata sandi",
          changeTitle: "Ubah kata sandi",
          changeDescription:
            "Jika Anda sudah memiliki kata sandi, Anda dapat memperbaruinya di sini. Jika lupa, atur ulang melalui tautan di bawah.",
          resetTitle: "Atur ulang kata sandi",
          resetDescription:
            "Jika Anda lupa kata sandi, Anda dapat mengaturnya ulang di sini. Jika Anda mendaftar melalui Github / Google atau layanan lain, Anda juga dapat menetapkan kata sandi baru dari halaman ini.",
          resetCta: "Atur ulang kata sandi ↗",
        },
        sessions: {
          title: "Sesi",
          description:
            "Jika perlu, Anda dapat keluar dari semua sesi di browser lain. Beberapa sesi terbaru ditampilkan di bawah (daftar ini mungkin tidak lengkap). Jika Anda khawatir akun Anda disusupi, sebaiknya ubah kata sandi juga.",
        },
      },
    },
  },
};
