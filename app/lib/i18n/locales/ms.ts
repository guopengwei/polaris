import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

export const ms: TranslationDictionary = {
  languageName: "Bahasa Melayu",
  common: {
    home: "Laman utama",
    actions: {
      signIn: "Log masuk",
      signUp: "Daftar",
      getStarted: "Mulakan percuma",
      startFreeToday: "Mulakan percuma hari ini",
      seeHowItWorks: "Lihat cara ia berfungsi",
    },
    languageSwitcher: {
      label: "Bahasa",
      placeholder: "Pilih bahasa",
    },
    passwordField: {
      show: "Tunjukkan kata laluan",
      hide: "Sembunyikan kata laluan",
    },
  },
  landing: {
    hero: {
      badge: "Panduan Penyelidikan & Ujian Klinikal",
      title: "Tempuhi Perjalanan Kesihatan Anda dengan Yakin",
      highlight: "Perjalanan Anda, Keputusan Anda, Sokongan Kami",
      description:
        "Polaris sedia menyokong anda dan yang tersayang. AI kami menawarkan pandangan jelas dan diperibadikan, memperkasakan anda untuk membuat keputusan termaklum dan yakin mengenai kesihatan anda, di setiap langkah.",
      primaryCta: "Mulakan Perjalanan Anda",
      secondaryCta: "Ketahui Cara Kami Membantu",
      trustBadges: [
        "Mula secara percuma",
        "Tiada kad kredit diperlukan",
        "Privasi anda keutamaan kami",
      ],
    },
    patients: {
      badge: "Untuk Pesakit & Keluarga",
      heading: "Temui pilihan rawatan lebih baik, bersama-sama.",
      description:
        "Menggabungkan analisis AI lanjutan dengan kemesraan rangkaian sokongan anda, Polaris ialah rakan anda dari memahami diagnosis hingga meneroka ujian klinikal yang membawa harapan baharu.",
      cta: "Mulakan Perjalanan Pesakit Anda",
      features: {
        aiCompanion: {
          title: "Rakan Kesihatan AI Peribadi Anda",
          description:
            "Rakan AI anda sedia mendengar dan memahami kisah kesihatan lengkap anda. Ia membantu menjelaskan penyelidikan, menerangkan keputusan ujian, menyediakan anda untuk janji temu, dan membimbing anda dengan lembut ke arah pilihan rawatan diperibadikan dan ujian klinikal.",
        },
        supportTeam: {
          title: "Lingkaran Sokongan Anda, Sentiasa Di Sisi",
          description:
            "Anda tidak keseorangan dalam perjalanan ini. Jemput keluarga dan rakan dengan mudah untuk membantu menguruskan janji temu, menjejaki kemajuan, dan membuat keputusan penting bersama-sama.",
        },
        documentHub: {
          title: "Hab Dokumen Selamat Anda",
          description:
            "Tempat selamat dan mudah untuk memuat naik, menyusun, dan berkongsi dokumen perubatan anda. Daripada keputusan makmal hingga laporan pengimejan, semuanya tersusun dan boleh diakses bila-bila masa diperlukan.",
        },
      },
    },
    caregivers: {
      badge: "Untuk Pasukan Sokongan",
      heading: "Sokong yang tersayang dengan jelas dan yakin.",
      description:
        "Sama ada anda ahli keluarga, rakan, atau penjaga profesional, Polaris menyediakan alat dan pandangan yang diperlukan untuk menawarkan sokongan terbaik.",
      cta: "Sertai Pasukan Sokongan",
      features: {
        monitor: {
          title: "Gambaran Jelas Perjalanan Mereka",
          description:
            "Papan pemuka dikongsi menunjukkan status setiap pesakit yang menjemput anda, agar anda sentiasa dimaklumkan sepintas lalu tanpa perlu menelefon atau menghantar mesej.",
        },
        coordinate: {
          title: "Penyelarasan Penjagaan Lancar",
          description:
            "Berkomunikasi secara terus dan selamat dengan pesakit. Terima kemas kini masa nyata tentang gejala, ubat-ubatan, dan janji temu, semuanya di satu tempat.",
        },
        assistant: {
          title: "Pembantu AI untuk Pasukan Anda",
          description:
            "Terima pandangan berasaskan data dan analisis trend untuk bersedia menghadapi lawatan doktor. Rasa yakin mengetahui soalan yang perlu ditanya dan cara terbaik menyokong mereka.",
        },
      },
    },
    howItWorks: {
      heading: "Mudah untuk Bermula",
      description:
        "Tiada persediaan atau latihan rumit diperlukan. Hanya beberapa langkah mudah untuk mula menyelaraskan penjagaan.",
      steps: {
        create: {
          step: "1",
          title: "Cipta Akaun Anda",
          description:
            "Mendaftar sebagai pesakit atau ahli pasukan sokongan adalah cepat dan mudah—kurang daripada dua minit.",
        },
        connect: {
          step: "2",
          title: "Sambungkan Lingkaran Penjagaan",
          description:
            "Pesakit boleh menjemput keluarga, rakan, atau penjaga untuk menyertai lingkaran mereka. Ahli pasukan sokongan hanya perlu menerima jemputan untuk berhubung.",
        },
        manage: {
          step: "3",
          title: "Urus Perjalanan Kesihatan, Bersama-sama",
          description:
            "Mula memuat naik dokumen, menjejaki gejala, menghantar mesej dengan selamat, dan menerima pandangan berguna dikuasakan AI.",
        },
      },
    },
    testimonials: {
      heading: "Kisah benar harapan dan pemerkasaan",
      description:
        "Dengar daripada pesakit dan keluarga yang telah menemui jalan baru ke hadapan dengan Polaris.",
      list: {
        sarah: {
          quote:
            "Polaris menemui ujian klinikal yang tidak akan saya temui sendiri. AI membantu saya memahami bagaimana ia boleh membantu keadaan khusus saya, dan keluarga saya berada di sana untuk menyokong keputusan saya. Ia membawa kami begitu banyak harapan.",
          author: "Sarah M.",
          role: "Pesakit",
        },
        david: {
          quote:
            "Analisis AI mendedahkan pendekatan rawatan baru yang tidak dipertimbangkan oleh doktor ibu saya. Kami membawa maklumat itu ke janji temunya yang seterusnya, dan ia membawa kepada perubahan positif dalam pelan rawatannya.",
          author: "David L.",
          role: "Anak & Penyokong",
        },
        jennifer: {
          quote:
            "Setiap minggu, Polaris menyediakan penyelidikan terkini yang relevan dengan keadaan ayah saya. Kami berasa lebih berdaya kerana mengetahui kami tidak terlepas pilihan yang berpotensi mengubah hidup. Papan pemuka memastikan seluruh keluarga kami berada di halaman yang sama.",
          author: "Jennifer K.",
          role: "Anak & Penyelaras Penjagaan",
        },
      },
    },
    cta: {
      heading:
        "Mulakan perjalanan anda ke arah pilihan rawatan yang lebih baik hari ini.",
      description:
        "Sertai komuniti pesakit yang mencari harapan baru melalui penyelidikan yang dikuasakan oleh AI dan padanan ujian klinikal, semuanya sambil dikelilingi oleh kasih sayang dan sokongan keluarga dan rakan-rakan.",
      primaryCta: "Mulakan Perjalanan Anda Secara Percuma",
      secondaryCta: "Log Masuk ke Akaun Anda",
      footnote:
        "Percuma untuk bermula • Tiada kad kredit diperlukan • Anda yang mengawal",
    },
    footer: {
      description:
        "Membantu anda dan orang yang anda sayangi menavigasi jalan ke arah kesihatan yang lebih baik dengan AI yang prihatin dan sokongan komuniti.",
      product: {
        title: "Produk",
        links: {
          patients: "Untuk Pesakit & Keluarga",
          support: "Untuk Pasukan Sokongan",
          features: "Ciri-ciri",
          pricing: "Harga",
        },
      },
      company: {
        title: "Syarikat",
        links: {
          about: "Tentang Kami",
          privacy: "Dasar Privasi",
          terms: "Syarat Perkhidmatan",
          security: "Keselamatan",
        },
      },
      support: {
        title: "Sokongan",
        links: {
          docs: "Dokumentasi",
          help: "Pusat Bantuan",
          contact: "Hubungi Kami",
        },
      },
      legal:
        "© {year} {app}. Hak Cipta Terpelihara. Perkhidmatan ini adalah untuk tujuan maklumat sahaja dan bukan pengganti nasihat, diagnosis, atau rawatan perubatan profesional. Sentiasa dapatkan nasihat doktor anda atau penyedia kesihatan lain yang berkelayakan dengan sebarang soalan yang mungkin anda ada mengenai keadaan perubatan.",
    },
  },
  legal: {
    documents: legalDocuments.ms,
  },
  auth: {
    common: {
      emailLabel: "E-mel",
      passwordLabel: "Kata Laluan",
      nameLabel: "Nama Penuh",
      newPasswordLabel: "Kata Laluan Baharu",
      confirmPasswordLabel: "Sahkan Kata Laluan Baharu",
      emailPlaceholder: "anda.email@example.com",
      passwordPlaceholder: "Masukkan kata laluan",
      namePlaceholder: "Masukkan nama penuh",
      forgotPasswordLink: "Lupa kata laluan?",
      backToSignIn: "Kembali ke Log Masuk",
      orContinue: "Atau teruskan dengan",
      socialLoginWith: "Teruskan dengan {provider}",
      sessionExpired:
        "Demi keselamatan, sesi anda telah tamat tempoh. Sila log masuk semula untuk meneruskan.",
    },
    signIn: {
      title: "Selamat Kembali",
      description: "Log masuk ke akaun anda untuk meneruskan perjalanan anda.",
      button: "Log Masuk",
      buttonLoading: "Log Masuk...",
      noAccount: "Tiada akaun?",
      noAccountCta: "Buat satu sekarang",
    },
    signUp: {
      title: "Cipta Akaun",
      description:
        "Sertai komuniti kami untuk mendapatkan pandangan dan sokongan kesihatan yang diperibadikan. Ianya percuma untuk bermula.",
      roleLegend: "Bagaimana anda menyertai kami hari ini?",
      roleHelper:
        "Ini membantu kami memperibadikan pengalaman anda. 'Pasukan Sokongan' termasuk keluarga, rakan, dan sesiapa sahaja yang membantu penjagaan.",
      roles: {
        patient: {
          label: "Saya Pesakit atau Ahli Keluarga",
          description:
            "Saya sedang melalui perjalanan kesihatan untuk diri sendiri atau orang yang disayangi.",
        },
        caregiver_support: {
          label: "Saya Ahli Pasukan Sokongan",
          description:
            "Saya membantu seseorang dengan memberikan penjagaan dan sokongan.",
        },
      },
      button: "Cipta Akaun",
      buttonLoading: "Mencipta Akaun...",
      terms: {
        template:
          "Dengan meneruskan, anda bersetuju dengan {terms} dan {privacy} kami.",
        agreement:
          "Saya telah membaca dan bersetuju dengan {terms} dan {privacy}, dan mengakui {medicalDisclaimer}.",
        termsLabel: "Syarat Perkhidmatan",
        privacyLabel: "Dasar Privasi",
        medicalDisclaimerLabel: "Penafian Perubatan",
      },
      hasAccount: "Sudah mempunyai akaun?",
      hasAccountCta: "Log masuk di sini",
    },
    forgotPassword: {
      title: "Lupa Kata Laluan?",
      description:
        "Tiada masalah. Masukkan alamat e-mel anda di bawah dan kami akan menghantar pautan untuk menetapkannya semula.",
      placeholder: "Masukkan alamat e-mel anda",
      button: "Hantar Pautan Tetapan Semula",
      buttonLoading: "Menghantar...",
    },
    resetPassword: {
      title: "Tetapkan Kata Laluan Baharu",
      description:
        "Cipta kata laluan baharu yang kukuh untuk akaun anda. Ia mestilah sekurang-kurangnya 8 aksara.",
      button: "Tetapkan Semula Kata Laluan",
      buttonLoading: "Menetapkan semula...",
    },
    completeProfile: {
      titleTemplate: "Selamat datang, {name}! Mari sediakan profil anda.",
      description:
        "Beberapa butiran lanjut akan membantu kami menyesuaikan pengalaman anda dan menghubungkan anda dengan sumber yang betul.",
      roleLegend: "Apakah peranan utama anda?",
      roleHelper:
        "Ini membantu kami memahami cara anda akan menggunakan Polaris. Anda sentiasa boleh mengubahnya kemudian.",
      button: "Lengkapkan Profil",
      buttonLoading: "Menyimpan...",
    },
  },
  notFound: {
    message: "Alamak! Kami tidak dapat mencari halaman itu.",
    detail:
      "Nampaknya halaman yang anda cari tidak wujud atau mungkin telah dialihkan. Mari kami bantu anda kembali ke landasan yang betul.",
  },
  todos: {
    title: "Tugasan",
    addTask: "Tambah Tugasan",
    createTaskTitle: "Cipta Tugasan Baharu",
    createTaskDescription:
      "Tambah tugasan baharu dengan butiran, keutamaan dan tarikh akhir.",
    noTasksFound: "Tiada tugasan ditemui",
    noTasksFoundDetail: "Cuba laraskan penapis anda atau cipta tugasan baharu.",
    filters: {
      allTasks: "Semua Tugasan",
      overdue: "Tertunggak",
      dueToday: "Tarikh Akhir Hari Ini",
      thisWeek: "Minggu Ini",
      completed: "Selesai",
      allPriorities: "Semua Keutamaan",
      urgent: "Mendesak",
      high: "Tinggi",
      normal: "Biasa",
      low: "Rendah",
      allCategories: "Semua Kategori",
      medication: "Ubat",
      appointment: "Janji Temu",
      exercise: "Senaman",
      diet: "Diet",
      labWork: "Kerja Makmal",
      other: "Lain-lain",
    },
    form: {
      taskTitle: "Tajuk Tugasan",
      taskTitlePlaceholder: "Masukkan perihalan tugasan",
      priority: "Keutamaan",
      selectPriority: "Pilih keutamaan",
      category: "Kategori",
      selectCategory: "Pilih kategori",
      dueDate: "Tarikh Akhir (Pilihan)",
      notes: "Nota (Pilihan)",
      notesPlaceholder: "Tambah butiran atau arahan tambahan",
      addTask: "Tambah Tugasan",
      addingTask: "Menambah...",
    },
    item: {
      overdueBy: "Tertunggak oleh",
      due: "Tarikh akhir",
    },
  },
  userNav: {
    homePage: "Laman Utama",
    accountSettings: "Tetapan Akaun",
    adminPanel: "Panel Pentadbir",
    logout: "Log keluar",
    avatarAlt: "Avatar pengguna",
  },
  admin: {
    nav: {
      dashboard: "Papan Pemuka",
      users: "Pengguna",
      patients: "Pesakit",
      systemSettings: "Tetapan Sistem",
      roles: "Peranan",
      permissions: "Kebenaran",
      settings: "Tetapan",
      cache: "Pengurusan Cache",
    },
    userMenu: {
      accountSettings: "Tetapan Akaun",
      logout: "Log keluar",
      avatarAlt: "Avatar pengguna",
    },
    dashboard: {
      metaTitle: "Papan Pemuka",
      breadcrumb: "Papan Pemuka",
      greetingTemplate: "👋 Hai, {name}",
      description:
        "Pantau operasi marketplace, kempen, eksport, dan pembayaran.",
      metrics: {
        totalCampaigns: {
          title: "Jumlah kempen",
          helper: "Program marketplace yang dipantau",
        },
        activeConsents: {
          title: "Persetujuan aktif",
          helper: "Kelulusan pesakit merentas kempen",
        },
        pendingExports: {
          title: "Eksport tertunda",
          helper: "Kerja dalam barisan atau sedang diproses",
        },
        pendingPayouts: {
          title: "Bayaran tertunda",
          helper: "Entri menunggu pemprosesan",
        },
      },
      campaignManagement: {
        title: "Pengurusan kempen",
        description:
          "Semak status, kesihatan persetujuan, dan jalankan bayaran mengikut kempen.",
        headers: {
          campaign: "Kempen",
          reward: "Ganjaran",
          consents: "Persetujuan",
          pending: "Tertunda",
          lastExport: "Eksport terakhir",
          status: "Status",
          actions: "Tindakan",
        },
        rewardTypeFallback: "kad hadiah",
        consentsActive: "aktif",
        consentsRevoked: "ditarik balik",
        pendingExportsLabel: "Eksport",
        pendingRewardsLabel: "Ganjaran",
        lastExportEmpty: "Tiada eksport",
        statusSelectLabel: "Pilih status kempen",
        queuePayouts: {
          idle: "Bariskan bayaran",
          pending: "Membariskan…",
        },
      },
      recentConsents: {
        title: "Persetujuan terkini",
        description: "Semak kelulusan pesakit dan jalankan eksport manual.",
        headers: {
          patient: "Pesakit",
          campaign: "Kempen",
          status: "Status",
          updated: "Dikemas kini",
          export: "Eksport",
        },
        statusActive: "Aktif",
        statusRevoked: "Ditarik balik",
        patientUnknown: "Tidak diketahui",
        emailUnknown: "Tiada emel",
        exportButtons: {
          idle: "Minta eksport",
          pending: "Meminta…",
        },
      },
      audit: {
        title: "Aktiviti audit",
        description: "Peristiwa marketplace terkini",
        realtime: "Masa nyata",
        empty: "Belum ada rekod audit.",
        actorSystem: "Sistem",
        viewFullLog: "Lihat log penuh",
      },
      exportJobs: {
        title: "Kerja eksport",
        description: "Eksport kempen dalam barisan atau sedang diproses",
        empty: "Tiada kerja eksport ditemui.",
        requestedByTemplate: "Diminta oleh {name}",
        created: "Dicipta",
        completed: "Selesai",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "Kumpulan bayaran",
        description: "Penyerahan bayaran terkini",
        empty: "Belum ada kumpulan bayaran dibuat.",
        batchLabelTemplate: "Kumpulan {id}",
        itemCountTemplate: "{count} item",
        submitted: "Dihantar",
        notes: "Nota",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Status kempen dikemas kini",
        statusUpdateFailed: "Gagal mengemas kini status",
        payoutQueued: "Kumpulan bayaran dibariskan",
        payoutQueueFailed: "Gagal membariskan bayaran",
        exportRequested: "Permintaan eksport dihantar",
        exportRequestFailed: "Gagal meminta eksport",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "Perbualan Pembantu AI (Baca sahaja)",
      bannerDescription:
        "Anda sedang melihat sejarah perbualan pembantu pesakit. Pasukan sokongan tidak boleh menghantar mesej bagi pihak pesakit.",
      cardTitle: "Pembantu AI",
      cardDescription: "Lihat perbualan pesakit dengan pembantu AI.",
      empty: "Pesakit belum memulakan sebarang perbualan pembantu.",
      sidebarTitle: "Perbualan",
      threadFallbackTitle: "Perbualan tanpa tajuk",
      startedTemplate: "Bermula {distance} lalu",
      selectThread: "Pilih perbualan untuk melihat mesej",
      noMessages: "Tiada mesej dalam perbualan ini.",
      readOnlyNote:
        "Paparan baca sahaja. Pasukan sokongan tidak boleh menghantar mesej dalam thread ini.",
    },
    messages: {
      noThreadTitle: "Thread mesej",
      noThreadDescription:
        "Belum ada thread dengan pesakit ini. Ia akan dibuat apabila anda menghantar mesej pertama.",
      conversationTitleTemplate: "Perbualan dengan {name}",
      unreadBadgeTemplate: "{count} belum dibaca",
      emptyState: "Tiada mesej. Mulakan perbualan di bawah.",
      senderLabels: {
        patient: "Pesakit",
        you: "Anda",
      },
      statusLabels: {
        read: "Dibaca",
        sent: "Dihantar",
      },
      selectThreadPrompt: "Pilih perbualan untuk melihat mesej",
      quickRepliesLabel: "Balasan pantas:",
      quickRepliesPlaceholder: "Pilih templat",
      textareaPlaceholder: "Tulis mesej anda...",
      send: "Hantar",
      sending: "Menghantar...",
      cannedResponses: {
        followUp: {
          label: "Perlu susulan",
          content:
            "Hai, ini memerlukan susulan. Boleh berikan lebih banyak maklumat?",
        },
        documentsReviewed: {
          label: "Dokumen disemak",
          content:
            "Saya sudah semak dokumen anda dan semuanya baik. Beritahu jika ada soalan.",
        },
        appointmentReminder: {
          label: "Peringatan janji temu",
          content:
            "Peringatan untuk janji temu anda yang akan datang. Sila sahkan kehadiran.",
        },
        thankYou: {
          label: "Terima kasih",
          content:
            "Terima kasih berkongsi maklumat ini. Saya akan semak dan maklum semula segera.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "tidak diketahui",
        recently: "baru-baru ini",
      },
      threadStartedTemplate: "Bermula {distance} lalu",
      noConversationSelected: "Pilih perbualan untuk melihat mesej",
    },
  },
  dashboard: {
    title: "Papan Pemuka",
    uploadDocument: "Muat naik dokumen",
    reviewTimeline: "Semak garis masa",
    inviteSupportTeam: "Jemput ahli pasukan sokongan",
    getSecondOpinion: "Pendapat Kedua",
    greeting: "Hai, {preferredName}!",
    sidebar: {
      patientHub: "Hab Pesakit",
      carePlanVersionTemplate: "Pelan penjagaan v{version}",
      items: {
        overview: "Gambaran Keseluruhan",
        supportTeam: "Pasukan Sokongan",
        documents: "Hab Dokumen",
        selfReports: "Laporan Kendiri",
        todos: "Senarai Tugasan",
        timeline: "Garis Masa",
        biomarkers: "Biomarker",
        guidelines: "Garis Panduan",
        deepSearch: "Carian Mendalam",
        trials: "Ujian",
        assistant: "Pembantu",
        marketplace: "Sumbangan R&D",
      },
    },
    sidebarCaregiver: {
      supportHub: "Hab Pasukan Sokongan",
      patientsCountTemplate: "Pesakit ({count})",
      items: {
        overview: "Gambaran Keseluruhan",
        myPatients: "Pesakit Saya",
        todos: "Senarai Tugasan",
        messages: "Mesej",
      },
      roleCard: {
        title: "Peranan Pasukan Sokongan",
        description:
          "Anda mempunyai akses kepada data kesihatan pesakit dan boleh berkomunikasi dengan selamat melalui mesej.",
      },
    },
    overview: {
      title: "Papan Pemuka Anda",
      breadcrumb: "Gambaran Keseluruhan",
      welcomeBack: "Selamat kembali",
      healthSummary: "Berikut adalah ringkasan kesihatan semasa anda.",
      pendingReviews: "Tugasan akan datang",
      document: "dokumen",
      documents: "dokumen",
      upcomingEvents: "Acara akan datang",
      none: "Tiada",
      assistantStatus: "Status analisis garis panduan",
      ready: "Sedia",
      wakingUp: "Sedang bangun",
      totalDocuments: "Jumlah dokumen",
      timelineEventsTracked: "Peristiwa garis masa yang dijejaki",
      biomarkersTracked: "Biomarker yang dijejaki",
      selfReportsThisWeek: "Laporan Kendiri Minggu Ini",
      latestDocuments: "Dokumen terkini",
      latestDocumentsDescription:
        "Dokumen yang baru anda tambahkan dan statusnya.",
      buildYourHealthRecord: "Bina Rekod Kesihatan Anda",
      buildYourHealthRecordDescription:
        "Mulakan dengan memuat naik rekod perubatan pertama anda. Polaris akan menyusunnya secara automatik dan menghasilkan ringkasan serta entri garis masa untuk anda.",
      uploadDocumentAction: "Muat naik dokumen",
      autoExtractTip:
        "Polaris mengekstrak diagnosis, ubat-ubatan, dan biomarker secara automatik supaya ia muncul di seluruh hab dalam beberapa saat.",
      untitledDocument: "Dokumen tanpa tajuk",
      uploaded: "Dimuat naik",
      recentTimelineEvents: "Peristiwa garis masa terkini",
      recentTimelineEventsDescription:
        "Tonggak penting dan aktiviti dari perjalanan kesihatan anda.",
      timelineStartsHere: "Garis Masa Kesihatan Bermula Di Sini",
      timelineStartsHereDescription:
        "Apabila anda menambah dokumen, tonggak penting akan muncul secara automatik. Anda juga boleh menambah acara anda sendiri, seperti janji temu atau rawatan.",
      openTimeline: "Buka garis masa",
      visitBrief: "Perlukan ringkasan lawatan?",
      visitBriefDescription:
        "Mulakan entri garis masa untuk menghasilkan ringkasan yang boleh dicetak untuk janji temu anda yang seterusnya.",
      createTimelineEntry: "Buat entri garis masa",
      biomarkerHighlights: "Sorotan biomarker",
      biomarkerHighlightsDescription:
        "Keputusan makmal terkini anda dan pandangan berkuasa AI.",
      trackedBiomarker: "biomarker yang dijejaki",
      trackedBiomarkers: "biomarker yang dijejaki",
      flaggedValue: "nilai yang ditandakan",
      flaggedValues: "nilai yang ditandakan",
      trackFirstBiomarker: "Jejaki biomarker pertama anda",
      trackFirstBiomarkerDescription:
        "Catat keputusan makmal terkini untuk menjejaki trend dan mendapatkan amaran berkuasa AI mengenai perubahan penting.",
      logBiomarker: "Catat biomarker",
      baselineLabsTip:
        "Bawa keputusan makmal asas dari 90 hari terakhir—Polaris akan menyerlahkan nilai di luar julat serta-merta.",
      observed: "Diperhatikan",
      range: "Julat",
      selfReportedNotes: "Nota yang dilaporkan sendiri",
      selfReportedNotesDescription: "Entri gejala dan nota terkini anda.",
      entryLogged: "entri dicatat",
      entriesLogged: "entri dicatat",
      categoryTracked: "kategori dijejaki",
      categoriesTracked: "kategori dijejaki",
      highSeverityNote: "nota tahap kritikal tinggi",
      highSeverityNotes: "nota tahap kritikal tinggi",
      captureHowYouFeel: "Catat perasaan anda",
      captureHowYouFeelDescription:
        "Nota harian ringkas membantu pasukan penjagaan anda melihat apa yang berkesan. Mulakan dengan gejala, mood, atau kesan ubat.",
      addSelfReport: "Tambah laporan kendiri",
      sharingPatternTip:
        "Berkongsi corak dengan pasukan sokongan anda? Tandai nota anda supaya mereka menerima kemas kini dalam taklimat mereka.",
      symptom: "Gejala:",
      unableToLoadDashboard: "Gagal memuatkan papan pemuka",
      unableToLoadDashboardDescription:
        "Sila muat semula halaman atau cuba lagi sebentar lagi.",
      workflowIllustrations: {
        title: "Perjalanan Polaris Anda",
        description:
          "Tukar rekod perubatan mentah kepada garis masa berstruktur, papan pemuka biomarker dan panduan klinikal yang jelas dalam tiga langkah.",
        cta: "Mula sekarang",
        steps: {
          uploadRecords: {
            title: "Muat naik rekod anda",
            description:
              "Seret imej, nota dan laporan makmal. Polaris menyusun setiap halaman dan mengekstrak biomarker, ubat serta konteks lawatan secara automatik.",
            badge: "Dokumen",
          },
          seeTimeline: {
            title: "Lihat garis masa anda",
            description:
              "Setiap dokumen mengisi garis masa Polaris, menyerlahkan peristiwa penting dan biomarker supaya anda dapat menjejak tren tanpa hamparan.",
            badge: "Garis masa",
          },
          reviewGuidelines: {
            title: "Semak garis panduan",
            description:
              "Panduan menyeluruh bergaya NCCN/ESMO merumuskan apa yang berkaitan untuk anda, menonjolkan kerja tertangguh dan mempersiapkan anda untuk perbincangan bermaklumat.",
            badge: "Garis panduan",
          },
        },
        advanced: {
          title: "Alat lanjutan",
          badge: "Ciri Pro",
          description:
            "Kopilot untuk penyelidikan mendalam dan perancangan penjagaan.",
          tools: {
            secondOpinion: {
              title: "Ringkasan pendapat kedua",
              description:
                "Pakejkan rekod Polaris anda ke dalam ringkasan sedia klinikal yang menyerlahkan biomarker utama, soalan dan susulan yang dicadangkan.",
              tag: "Semakan penjagaan",
              highlights: ["Ringkasan lawatan", "Soalan pakar"],
            },
            deepSearch: {
              title: "Ruang kerja Deep Search",
              description:
                "Ajukan soalan kompleks merentas dokumen, penyelidikan terkini dan set data rujukan—Polaris memetik setiap jawapan yang diberi.",
              tag: "Penyelidikan",
              highlights: ["Jawapan rentas dokumen", "Wawasan tersimpan"],
            },
            trialMatching: {
              title: "Padanan ujian",
              description:
                "Imbas serta-merta ujian perubatan ketepatan yang sepadan dengan biomarker, diagnosis, lokasi dan garis terapi anda.",
              tag: "Pilihan baharu",
              highlights: ["Penapis kelayakan", "Susulan satu klik"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Papan Pemuka Pasukan Sokongan",
      breadcrumb: "Gambaran Keseluruhan",
      welcomeBack: "Selamat kembali, {name}!",
      supportingPatient: "Anda menyokong {count} pesakit.",
      supportingPatients: "Anda menyokong {count} pesakit.",
      description:
        "Ini adalah ruang anda untuk menguruskan jemputan, menyemak kemas kini, dan berkomunikasi dengan selamat.",
      activePatients: "Pesakit aktif",
      secureAccess: "Anda mempunyai akses selamat",
      pendingInvitations: "Jemputan yang belum selesai",
      waitingResponse: "Menunggu jawapan anda",
      unreadThreads: "Utas yang belum dibaca",
      newMessages: "Mesej baru untuk disemak",
      activePatientsCount: "Pesakit aktif ({count})",
      secureAccessDescription:
        "Anda mempunyai akses selamat kepada pesakit berikut.",
      readyToSupport: "Sedia untuk Menyokong",
      readyToSupportDescription:
        "Sebaik sahaja pesakit menerima jemputan anda untuk menyertai pasukan penjagaan mereka, mereka akan muncul di sini.",
      pendingInvitationsCount: "Jemputan yang belum selesai ({count})",
      acceptInvitations:
        "Terima jemputan ini untuk mula bekerjasama dalam perjalanan kesihatan mereka.",
      allCaughtUp: "Semua sudah selesai",
      noPendingInvitations:
        "Anda tiada jemputan yang belum selesai pada masa ini.",
      relationship: "Hubungan:",
      unreadMessages: "Mesej yang belum dibaca",
      upToDate: "Terkini",
      joined: "Menyertai",
      invited: "Dijemput",
      viewMessages: "Lihat mesej",
      manageAccess: "Urus akses",
      invitationPending: "Jemputan belum selesai",
      reviewInvitation: "Semak jemputan",
      justNow: "sebentar tadi",
    },
    documents: {
      title: "Hab Dokumen",
      breadcrumb: "Dokumen",
      pageTitle: "Hab Dokumen Anda",
      pageDescription:
        "Ini adalah ruang pusat anda untuk semua rekod kesihatan. Jejaki statusnya dan lihat pandangan berkuasa AI semasa ia dijana.",
      upload: {
        dragDrop: "Seret dan lepaskan dokumen di sini, atau ",
        browse: "pilih fail",
        acceptsTemplate:
          "Menyokong PDF, JPEG, PNG · sehingga {size}MB setiap fail",
        features: {
          triage: {
            title: "Triage pintar",
            description:
              "Dokumen akan dimasukkan ke dalam baris gilir pengekstrakan AI sebaik sahaja dimuat naik.",
          },
          storage: {
            title: "Penyimpanan selamat",
            description:
              "Fail disulitkan semasa disimpan dan tidak akan meninggalkan wilayah Cloudflare anda.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} bukan jenis fail yang disokong.",
          tooLargeTemplate: "{file} melebihi had {size}MB.",
          successTemplate: "{file} berjaya dimuat naik.",
          unexpectedResponse: "Respons pelayan tidak dijangka.",
          uploadFailed: "Gagal memuat naik fail. Sila cuba lagi.",
          unreachable: "Tidak dapat menghubungi pelayan.",
        },
      },
      detail: {
        metaTitle: "Dokumen",
        metaTitleDocument: "Dokumen",
        breadcrumb: "Dokumen",
        breadcrumbDocument: "Butiran Dokumen",
        backToDocuments: "Kembali ke dokumen",
        document: "Dokumen",
        documentDetail: "Butiran Dokumen",
        uploaded: "Dimuat naik",
        source: "Sumber",
        assistantQuickTake: "Ulasan Pantas Pembantu",
        notSummarized:
          "Dokumen ini belum diringkaskan. Cuba semula pemprosesan untuk menghasilkan paparan naratif.",
        tokensProcessed: "{count} token diproses",
        highlightedFindings: "Penemuan diserlahkan",
        fullText: "Teks penuh",
        clinicalNotes: "Nota klinikal",
        original: "Asal",
        inlineViewer: "Paparan Terus",
        structuredTextNotAvailable:
          "Teks berstruktur belum tersedia untuk dokumen ini. Cuba semula pemprosesan setelah OCR selesai.",
        reviewTab: "Semakan",
        reviewInstructions:
          "Sunting ringkasan Markdown di bawah. Perubahan akan menggantikan output Gemini yang dipaparkan pada tab Teks Penuh.",
        reviewPlaceholder:
          "Tambah Markdown yang telah dikemas kini untuk dibaca pesakit dan pembantu.",
        markAsReviewed: "Tandakan sebagai disemak",
        reviewOptionalLabel: "Langkah pilihan",
        notReviewedYet: "Belum disemak.",
        reviewStatusNotReviewed: "Belum disemak",
        reviewedByCareTeam: "Disemak oleh pasukan penjagaan",
        reprocessWithGemini: "Proses semula dengan Gemini",
        reprocessing: "Sedang memproses semula…",
        extractionDetails: "Butiran pengekstrakan",
        extractionModelLabel: "Model",
        extractionLatencyLabel: "Kelewatan",
        extractionFileSizeLabel: "Saiz fail",
        extractionStrategyLabel: "Strategi",
        extractionReviewedLabel: "Status semakan",
        manualReviewLabel: "Semakan manual",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Imej Gemini",
        downloadOriginal: "Muat turun asal",
        addNotePlaceholder: "Tambah nota atau pemerhatian...",
        contextOptional: "Konteks (pilihan)",
        useSelectedText: "Guna teks terpilih",
        pasteExcerptPlaceholder:
          "Tampal petikan yang relevan atau biarkan Polaris menangkap sorotan.",
        maxCharacters:
          "Maksimum 500 aksara. Pilihan disimpan bersama nota anda.",
        saving: "Menyimpan...",
        saveNote: "Simpan nota",
        notesAndHighlights: "Nota & sorotan",
        noAnnotations:
          "Belum ada anotasi. Catat perkara penting atau soalan untuk dibincangkan dengan pasukan penjagaan anda.",
        added: "Ditambah",
        documentMetadata: "Metadata dokumen",
        operationalDetails: "Butiran operasi dan penjejakan.",
        priority: "keutamaan",
        version: "v{version}",
        uploadedLabel: "Dimuat naik",
        checksum: "Checksum",
        lastUpdate: "Kemas kini terakhir",
        archived: "Diarkibkan",
        downloadOriginalButton: "Muat turun asal",
        openInNewTab: "Buka dalam tab baharu",
        documentDetails: "Butiran dokumen",
        titleLabel: "Tajuk",
        titlePlaceholder: "cth. laporan MRI",
        documentTypeLabel: "Jenis dokumen",
        documentTypePlaceholder: "Keputusan makmal, pengimejan, rujukan...",
        saveChanges: "Simpan perubahan",
        retryIngestion: "Cuba Semula Pemprosesan",
        jobStatus: {
          completed: "Selesai",
          failed: "Gagal",
          canceled: "Dibatalkan",
          needsManualReview: "Perlu semakan manual",
          queued: "Dalam barisan",
          processing: "Memproses...",
          contentIngestion: "Pemprosesan Kandungan...",
          geminiExtraction: "Pengekstrakan Gemini...",
          structuredExtraction: "Pengekstrakan berstruktur...",
          entityPersistence: "Penyimpanan Entiti...",
        },
        requeuing: "Menunggu giliran...",
        retryIngestionDescription:
          "Menghantar semula dokumen ini ke barisan pemprosesan. Gunakan jika ia tersekat dalam pemprosesan atau baru sahaja gagal.",
        returnToStandardPriority: "Kembali ke keutamaan standard",
        escalateToHighPriority: "Naikkan ke keutamaan tinggi",
        standardPriorityDescription:
          "Keutamaan standard menghalakan dokumen melalui barisan kelompok biasa.",
        highPriorityDescription:
          "Keutamaan tinggi memindahkan dokumen ke barisan yang dipercepatkan.",
        updating: "Mengemas kini...",
        dangerZone: "Zon Bahaya",
        dangerZoneDescription:
          "Memadam akan mengalih keluar dokumen ini dan pandangan yang berkaitan.",
        deleteDocument: "Padam dokumen",
        deleteDocumentTitle: "Padamkan dokumen ini?",
        deleteDocumentDescription:
          "Tindakan ini tidak boleh dibuat asal. Fail asal, anotasi, dan pandangan AI akan dialih keluar.",
        cancel: "Batal",
        delete: "Padam",
        deleting: "Memadam...",
        aiInsight: "Pandangan AI",
        summariesGenerated:
          "Ringkasan yang dijana daripada kandungan dokumen yang diperkaya.",
        notProcessed: "Dokumen ini belum diproses oleh pembantu.",
        tokensProcessedLabel: "Token diproses: {count}",
        processingHistory: "Sejarah pemprosesan",
        queueAttempts:
          "Percubaan barisan, percubaan semula, dan maklumat ralat.",
        noJobs: "Belum ada kerja yang direkodkan untuk dokumen ini.",
        queued: "Dalam barisan",
        status: "Status",
        attempts: "Percubaan",
        completed: "Selesai",
        error: "Ralat",
        extractedEntities: "Entiti yang diekstrak",
        structuredValues: "Nilai berstruktur yang ditangkap semasa analisis.",
        noEntities: "Tiada entiti berstruktur yang diekstrak.",
        type: "Jenis",
        value: "Nilai",
        confidence: "Keyakinan",
        revisionHistory: "Sejarah semakan",
        loggedActions:
          "Tindakan yang dicatat dan peristiwa versi untuk dokumen ini.",
        exportAudit: "Eksport audit (CSV)",
        noRevisions: "Belum ada peristiwa semakan yang direkodkan.",
      },
      list: {
        error: {
          title: "Terdapat masalah semasa memuatkan dokumen anda.",
          retryLabel: "Cuba lagi",
        },
        filters: {
          all: "Semua",
          pending: "Tertunda",
          processing: "Sedang diproses",
          manual_review: "Semakan manual",
          ready: "Sedia",
          failed: "Gagal",
          archived: "Diarkibkan",
        },
        table: {
          document: "Dokumen",
          status: "Status",
          priority: "Keutamaan",
          uploaded: "Tarikh muat naik",
          queueStatus: "Status baris gilir",
          summary: "Ringkasan",
          aiStatus: "Status AI",
          queueStatusNoJobs: "Tiada tugasan tertunda",
          queueStatusWaitingTemplate: "Menunggu analisis sejak {time}",
          queueStatusNotAvailable: "tiada",
          summaryAwaiting: "Menunggu ringkasan AI",
          aiInsight: "Insight AI",
          documentUntitled: "Dokumen tanpa tajuk",
          documentUnknownType: "Jenis tidak diketahui",
          mobileViewDetails: "Lihat butiran",
          mobileDownload: "Muat turun",
          mobileShowingTemplate: "Memaparkan {count} dokumen",
        },
        empty: {
          message:
            "Tiada dokumen yang sepadan dengan penapis semasa. Cuba pilih status lain.",
        },
        rowActions: {
          ariaLabel: "Buka tindakan dokumen",
          viewDetails: "Lihat butiran",
          downloadOriginal: "Muat turun fail asal",
          delete: "Padam",
          confirmTitle: "Padam dokumen?",
          confirmDescription:
            "Tindakan ini akan memadam dokumen dan semua data berkaitan, termasuk peristiwa garis masa, biomarker, insight AI, anotasi dan ringkasan yang disimpan. Tindakan ini tidak boleh dibuat asal.",
          confirmCancel: "Batal",
          confirmDelete: "Padam",
          confirmDeleting: "Memadam…",
          toastDeleted: "Dokumen telah dipadam.",
        },
      },
    },
    assistant: {
      breadcrumb: "Pembantu",
      heroTitle: "Ruang Kerja Pembantu AI",
      heroDescription:
        "Teruskan perbualan, guna gesaan pantas, dan strim respons AI masa nyata dengan kesedaran konteks pintar.",
      sidebar: {
        title: "Perbualan",
        description: "Kembali ke utas sebelumnya atau mulakan baharu.",
        newChatAria: "Mula sembang baharu",
        empty:
          "Tiada perbualan lagi. Mulakan sembang baharu untuk memulakan perjalanan berkuasa AI anda.",
      },
      header: {
        newConversation: "Perbualan Baharu",
        updatedAgo: "Dikemas kini {distance}",
        readyFirstMessage: "Sedia untuk mesej pertama anda",
        messagesCount: "{count} mesej",
      },
      input: {
        placeholder:
          "Tanya pembantu untuk ringkasan, langkah seterusnya, atau susulan…",
      },
      toasts: {
        sendFailed: "Gagal menghantar mesej. Sila cuba lagi.",
        selectConversation: "Pilih perbualan sebelum menghantar mesej.",
        waitStreaming: "Sila tunggu respons semasa selesai.",
      },
      stats: {
        online: "Dalam Talian & Sedia",
        idle: "Melahu",
        prompts: "Gesaan",
        responses: "Respons",
        thisWeek: "minggu ini",
        flagged: "Ditandakan",
        biomarkers: "biomarker",
        latestDoc: "Dokumen terkini:",
        untitled: "Tanpa Tajuk",
        nextEvent: "Acara seterusnya:",
        onDate: "pada",
      },
      empty: {
        title: "Mulakan Perbualan Anda",
        description:
          "Tanya tentang dokumen anda, bersedia untuk lawatan akan datang, atau minta ringkasan sedia untuk pasukan sokongan. Pembantu AI anda di sini untuk membantu setiap langkah.",
        features: {
          documentAnalysis: "Analisis Dokumen",
          visitPreparation: "Persediaan Lawatan",
          healthSummaries: "Ringkasan Kesihatan",
          biomarkerInsights: "Pandangan Biomarker",
        },
      },
    },
    messages: {
      breadcrumb: "Mesej",
      pageTitle: "Pesejan Selamat",
      pageDescriptionPatient:
        "Berkomunikasi dengan selamat bersama pasukan sokongan anda.",
      pageDescriptionCaregiver:
        "Berkomunikasi dengan selamat bersama pesakit anda.",
      threadsTitle: "Perbualan",
      emptyThreads: {
        title: "Tiada perbualan lagi",
        descriptionPatient:
          "Mula dengan menjemput ahli pasukan sokongan ke lingkaran penjagaan anda.",
        descriptionCaregiver:
          "Tunggu pesakit menjemput anda ke pasukan sokongan mereka.",
      },
      selectThread: {
        title: "Pilih perbualan",
        description: "Pilih perbualan daripada senarai untuk melihat mesej.",
      },
      threadItem: {
        noMessages: "Tiada mesej lagi",
      },
      input: {
        label: "Taip mesej anda",
        placeholder: "Taip mesej anda... (Cmd/Ctrl + Enter untuk hantar)",
        shortcutHint: "Tekan Cmd/Ctrl + Enter untuk hantar",
        sendAria: "Hantar mesej",
      },
      toasts: {
        sent: "Mesej dihantar",
        sentLive: "Mesej berjaya dihantar",
        sendFailed: "Gagal menghantar mesej",
      },
    },
    caregivers: {
      breadcrumb: "Pasukan Sokongan",
      pageTitle: "Pasukan Sokongan Saya",
      pageDescriptionTemplate:
        "{name}, jemput ahli keluarga atau rakan untuk mengakses data kesihatan anda dengan selamat. Anda mengawal siapa yang melihat apa dan boleh membatalkan akses pada bila-bila masa.",
      invite: {
        title: "Jemput Ahli Pasukan Sokongan",
        description:
          "Hantar e-mel jemputan. Mereka perlu mencipta akaun atau log masuk untuk menerima.",
        form: {
          emailLabel: "E-mel",
          emailPlaceholder: "sokongan@example.com",
          relationshipLabel: "Hubungan (pilihan)",
          relationshipPlaceholder: "Ibu, pasangan, kawan...",
          sendButton: "Hantar Jemputan",
        },
      },
      empty: {
        title: "Tiada ahli pasukan sokongan lagi",
        description:
          "Jemput seseorang untuk menyokong anda dengan berkongsi data kesihatan anda dengan selamat.",
      },
      active: {
        title: "Pasukan Sokongan Aktif ({count})",
        description:
          "Ahli pasukan sokongan ini telah menerima dan boleh mengakses data anda.",
      },
      pending: {
        title: "Jemputan Belum Selesai ({count})",
        description: "Menunggu ahli pasukan sokongan menerima jemputan mereka.",
      },
      revoked: {
        title: "Akses Dibatalkan ({count})",
        description: "Ahli pasukan sokongan ini tidak lagi mempunyai akses.",
      },
      card: {
        access: {
          canEditTitle: "Boleh sunting data",
          canEditDescription:
            "Ahli ini boleh menambah atau mengubah suai data anda.",
          viewOnlyTitle: "Akses lihat sahaja",
          viewOnlyDescription:
            "Ahli ini boleh melihat kemas kini tetapi tidak boleh menyuntingnya.",
          editToggleLabel: "Hak suntingan",
          editToggleAriaEnable: "Dayakan hak suntingan untuk {name}",
          editToggleAriaDisable: "Lumpuhkan hak suntingan untuk {name}",
        },
        meta: {
          invited: "Dijemput {time}",
          accepted: "Diterima {time}",
          revoked: "Dibatalkan {time}",
        },
        revokeButton: "Batalkan Akses",
        sendingInvitation: "Menghantar jemputan...",
        pending: "belum selesai",
        status: {
          pending: "Belum Selesai",
          accepted: "Diterima",
          revoked: "Dibatalkan",
        },
      },
      toasts: {
        inviteSent: "Jemputan dihantar",
        accessRevoked: "Akses dibatalkan",
        permissionsUpdated: "Kebenaran pasukan sokongan dikemas kini",
      },
    },
    patients: {
      breadcrumb: "Pesakit Saya",
      pageTitle: "Pesakit Saya",
      pageDescriptionTemplate:
        "{name}, anda mempunyai akses selamat kepada data kesihatan pesakit yang telah menjemput anda. Anda boleh melihat rekod kesihatan mereka dan berkomunikasi melalui mesej selamat.",
      empty: {
        title: "Tiada pesakit lagi",
        description:
          "Tunggu pesakit menjemput anda ke pasukan sokongan mereka. Setelah mereka terima, anda akan melihat mereka di sini.",
      },
      active: {
        title: "Pesakit Aktif ({count})",
        description:
          "Anda mempunyai akses kepada data kesihatan dan mesej pesakit ini.",
      },
      pending: {
        title: "Jemputan Belum Selesai ({count})",
        description:
          "Pesakit ini telah menjemput anda tetapi anda belum menerimanya.",
      },
      card: {
        relationshipPrefix: "Hubungan: {relationship}",
        status: {
          pending: "Belum Selesai",
          accepted: "Diterima",
          revoked: "Dibatalkan",
        },
        meta: { invited: "Dijemput {time}", accepted: "Diterima {time}" },
        actions: {
          message: "Mesej",
          acceptInvitation: "Terima Jemputan",
        },
        pending: "belum selesai",
      },
    },
    timeline: {
      breadcrumb: "Garis Masa",
      pageTitle: "Garis Masa Kesihatan Anda",
      pageDescription:
        "Paparan kronologi perjalanan kesihatan anda, termasuk peristiwa penting, dokumen, dan tonggak pencapaian.",
      dateRange: {
        all: "Sepanjang Masa",
        last3m: "3 Bulan Terakhir",
        last6m: "6 Bulan Terakhir",
        last1y: "Tahun Lepas",
      },
      dateAgo: {
        today: "Hari Ini",
        daysAgoTemplate: "{count} hari lalu",
      },
      moreEventsTemplate: "+{count} lagi peristiwa",
      eventTypes: {
        milestone: "Tonggak penting",
        document: "Dokumen",
        biomarker: "Biomarker",
        appointment: "Janji temu",
        treatment: "Rawatan",
        alert: "Amaran",
        medication: "Ubat-ubatan",
        diagnosis: "Diagnosis",
        test: "Ujian",
        scan: "Imbasan",
        consultation: "Sesi rundingan",
        surgery: "Pembedahan",
      },
      status: {
        completed: "Selesai",
        pending: "Belum selesai",
        cancelled: "Dibatalkan",
        upcoming: "Akan datang",
      },
      severity: {
        low: "Rendah",
        medium: "Sederhana",
        high: "Tinggi",
      },
      filters: {
        label: "Tapis peristiwa garis masa",
        placeholder: "Tapis mengikut jenis peristiwa",
        allEvents: "Semua peristiwa",
      },
      views: { enhanced: "Paparan Dipertingkat", classic: "Paparan Klasik" },
      showingCount: "Menunjukkan {filtered} daripada {total} peristiwa.",
      actions: { print: "Cetak Garis Masa", exportCsv: "Eksport CSV" },
      empty:
        "Tiada peristiwa sepadan dengan penapis ini. Garis masa anda akan dibina secara automatik semasa anda menambah dokumen dan maklumat kesihatan lain.",
      group: { unscheduled: "Tidak Dijadualkan" },
      event: { sourceLinked: "Sumber: Dokumen Pautan" },
      csv: {
        headers: {
          date: "Tarikh",
          type: "Jenis",
          title: "Tajuk",
          description: "Penerangan",
          documentId: "ID Dokumen",
          status: "Status",
        },
      },
    },
    selfReports: {
      breadcrumb: "Laporan Kendiri",
      pageTitle: "Nota Laporan Kendiri",
      pageDescription:
        "Gejala harian, kemas kini kesejahteraan, dan nota pesakit.",
      filter: {
        label: "Tapis laporan kendiri",
        placeholder: "Tapis mengikut kategori",
        all: "Semua kategori",
      },
      empty:
        "Tiada laporan kendiri untuk penapis ini. Tambah nota baharu untuk memastikan pembantu sentiasa dimaklumkan.",
      list: { symptom: "Gejala: {value}", severity: "Keterukan: {value}" },
      dialog: {
        trigger: "Tambah nota",
        title: "Tambah laporan kendiri",
        description:
          "Catat kemas kini pantas supaya pembantu dan pasukan penjagaan anda boleh memantau trend antara lawatan.",
        form: {
          categoryLabel: "Kategori",
          categoryPlaceholder: "cth. gejala, mood",
          categorySuggestionsLabel: "Kategori dicadangkan",
          categorySuggestions: {
            symptom: "Gejala",
            mood: "Mood",
            medication: "Ubat",
            treatment: "Rawatan",
            sleep: "Tidur",
            energy: "Tenaga",
          },
          recordedLabel: "Dicatat pada",
          symptomLabel: "Gejala (pilihan)",
          symptomPlaceholder: "Apa yang berubah?",
          severityLabel: "Keterukan",
          severityPlaceholder: "Pilih keterukan",
          notesLabel: "Nota",
          notesPlaceholder:
            "Kongsikan apa yang anda perhatikan, perasaan anda, atau apa-apa yang perlu ditandakan.",
          saveButton: "Simpan nota",
          saving: "Menyimpan...",
          cancel: "Batal",
        },
      },
      toasts: {
        saved: "Laporan kendiri berjaya disimpan.",
        saveError: "Kami tidak dapat menyimpan nota itu. Sila cuba lagi.",
        invalid: "Semak medan yang diserlahkan dan cuba lagi.",
      },
    },
    trials: {
      breadcrumb: "Ujian",
      pageTitle: "Pencarian Ujian Klinikal",
      pageDescriptionTemplate:
        "{name}, padanan ini menggabungkan cadangan Polaris dengan penyelidikan mendalam. Semak kelayakan, gunakan penapis, dan cipta ringkasan yang boleh anda kongsi dengan yakin.",
      matching: {
        title: "Enjin padanan ujian klinikal",
        statusLabels: {
          pending: "Tertunda",
          queued: "Dalam giliran",
          processing: "Sedang diproses",
          completed: "Selesai",
          failed: "Gagal",
          idle: "Padanan belum bermula",
        },
        descriptions: {
          recently: "baru-baru ini",
          completed: "Larian terakhir selesai {time}.",
          failed: "Cubaan terakhir {time} gagal.",
          failedWithError: "Cubaan terakhir {time} gagal: {error}",
          processing:
            "Padanan sedang berjalan—mungkin mengambil masa beberapa minit.",
          queued:
            "Menunggu giliran untuk menjalankan permintaan padanan terkini.",
          idle: "Jalankan padanan ujian klinikal untuk menjana cadangan.",
        },
        matches: {
          singular: "{count} ujian disimpan daripada larian terakhir.",
          plural: "{count} ujian disimpan daripada larian terakhir.",
          none: "Belum ada ujian disimpan.",
        },
        updatedLabel: "Dikemas kini {time}",
        assessment: {
          label: "Kedalaman penilaian",
          descriptionTemplate:
            "Kami akan menilai {limit} ujian teratas secara mendalam (sehingga {max}). {hint}",
          selectAria: "Pemilih kedalaman penilaian",
          placeholder: "Pilih kedalaman",
          optionTemplate: "Top {count} ujian",
          hints: {
            fastest: "Larian terpantas (~15s).",
            balanced: "Kedalaman seimbang (~30-45s).",
            deeper: "Semakan lebih mendalam (~1 min).",
            thorough: "Semakan menyeluruh (~2+ min).",
          },
        },
        buttons: {
          running: "Padanan sedang berjalan...",
          rerun: "Jalankan semula padanan",
          start: "Mulakan padanan",
        },
        paymentRequiredToast:
          "Tambah kredit untuk menjalankan padanan percubaan atau penilaian.",
      },
      empty: {
        title: "Mencari Padanan Ujian Anda",
        description:
          "Semasa Polaris menganalisis rekod kesihatan anda, ujian klinikal berpotensi yang sepadan dengan profil unik anda akan muncul di sini.",
        ctaLabel: "Kembali ke dokumen",
      },
      wizard: {
        eligibility: {
          title: "Nilai Kelayakan",
          description:
            "Semak padanan teratas anda dan lihat sejauh mana profil anda sejajar.",
        },
        filters: {
          title: "Tapis & Senarai Pendek",
          description:
            "Gunakan penapis seperti lokasi dan fasa ujian untuk mengecilkan senarai anda.",
        },
        share: {
          title: "Kongsi Ringkasan",
          description:
            "Hasilkan ringkasan yang boleh dikongsi untuk doktor atau pasukan sokongan anda.",
        },
      },
      hero: {
        title: "Bestari Pencarian Ujian Klinikal",
        descriptionTemplate:
          "{name}, padanan ini menggabungkan cadangan Polaris dengan penyelidikan mendalam. Semak kelayakan, gunakan penapis, dan cipta ringkasan yang boleh anda kongsi dengan yakin.",
      },
      eligibility: {
        headerTitle: "Padanan Teratas Anda",
        headerDescriptionTemplate:
          "Polaris menganalisis {total} ujian dan menyerlahkan padanan kukuh ini berdasarkan profil kesihatan unik anda.",
        continueToFilters: "Teruskan ke penapis",
        labels: {
          location: "Lokasi",
          score: "Skor",
          matchedCriteria: "Kriteria sepadan",
          noCriteria: "Tiada kriteria disenaraikan",
          nextSteps: "Langkah Seterusnya / Maklumat Hilang",
          nothingOutstanding: "Tiada yang tertunggak",
          matchedOn: "Dipadankan {time}",
        },
        infoTitle: "Bagaimana Polaris Menilai Padanan Anda",
        infoDescription:
          "Pemarkahan kami mengambil kira biomarker, peringkat keadaan, terapi terdahulu, dan lokasi anda. Ujian dengan skor tinggi selalunya sangat sesuai dan mungkin hanya memerlukan beberapa butiran lagi untuk mengesahkan kelayakan.",
        badge: {
          recommendation: "Cadangan Polaris",
          research: "Penyelidikan mendalam",
        },
        statusUnknown: "Status tidak diketahui",
      },
      filterBar: {
        country: "Negara",
        decision: "Keputusan",
        phase: "Fasa",
        copySelected: "Salin yang dipilih ({count})",
        showingTemplate: "{count} ujian klinikal",
      },
      grouping: {
        targeted: "Terapi disasarkan",
        immunotherapy: "Imunoterapi",
        cell: "Terapi sel",
        other: "Ujian lain",
      },
      filters: {
        headerTitle: "Tapis & Senarai Pendek",
        subtextTemplate:
          "Menunjukkan {shown} daripada {total} padanan. Pilih ujian yang anda ingin sertakan dalam ringkasan boleh kongsi anda.",
        recruitingFocus:
          "Memberi fokus kepada {count} ujian yang sedang merekrut.",
        recruitingDisabled:
          "Memaparkan semua status, termasuk ujian yang telah ditutup.",
        actions: {
          selectAllFiltered: "Pilih Semua Ditapis",
          clearSelection: "Kosongkan pilihan",
          continueToShare: "Teruskan untuk berkongsi",
        },
        groups: {
          location: "Lokasi",
          decision: "Keputusan",
          status: "Status",
          all: "Semua",
          recruiting: "Sedang merekrut",
          statusHint:
            "Penapis perekrutan memaparkan ujian yang masih menerima peserta terlebih dahulu.",
        },
        card: {
          sourceRecommendation: "Cadangan",
          sourceResearch: "Penyelidikan mendalam",
          statusUnknown: "Status tidak diketahui",
          phasePrefix: "Fasa {phase}",
          remote: "Jarak Jauh",
          scoreLabel: "Skor {score}",
          lastAssessed: "Dinilai kali terakhir {time}",
          origin: "Sumber: {origin}",
          includeInSummary: "Sertakan dalam ringkasan",
          selected: "Dipilih",
          addToSummary: "Tambah ke ringkasan",
        },
        empty:
          "Tiada ujian yang sepadan dengan penapis semasa. Cuba luaskan kriteria.",
      },
      share: {
        headerTitle: "Ringkasan Boleh Kongsi",
        headerDescription:
          "Pilih ujian yang ingin diserlahkan dan jana taklimat sedia papan keratan untuk ahli pasukan sokongan atau doktor.",
        actions: {
          back: "Kembali",
          preparing: "Menyediakan...",
          copySummary: "Salin ringkasan ({count})",
        },
        info: {
          title: "Mengapa Kongsi Ringkasan Ini?",
          description:
            "Ringkasan ini menggabungkan sorotan ujian, skor kelayakan, dan butiran utama supaya pasukan penjagaan anda boleh bertindak pantas. Anda juga boleh memberikan ringkasan ini kepada Pembantu Polaris untuk mendapatkan bantuan dengan langkah seterusnya.",
          openAssistant: "Buka ruang kerja pembantu",
        },
        selectedTrials: "Ujian dipilih",
        adjustFilters:
          "Laraskan penapis untuk melihat ujian yang boleh anda sertakan dalam ringkasan.",
        summaryPreview: "Pratonton ringkasan",
        readyBadge: "Sedia untuk dikongsi",
        placeholder:
          "Pilih ujian dan pilih “Salin ringkasan” untuk menjana taklimat boleh kongsi.",
        toasts: {
          copied: "Ringkasan disalin ke papan keratan.",
          readyTitle: "Ringkasan sedia",
          readyDescription: "Salin secara manual daripada pratonton di bawah.",
          selectAtLeastOne:
            "Pilih sekurang-kurangnya satu ujian untuk disertakan.",
        },
      },
      detailModal: {
        title: "Butiran Ujian",
        viewOnCtGov: "Lihat di ClinicalTrials.gov",
        close: "Tutup",
        sections: {
          overview: "Gambaran Keseluruhan",
          eligibility: "Penilaian Kelayakan",
          criteria: "Kriteria Sepadan",
          missingInfo: "Maklumat Hilang",
          whyFit: "Mengapa ini mungkin sesuai",
          doubleCheck: "Perkara untuk disemak",
          participation: "Asas penyertaan",
          nextSteps: "Langkah seterusnya",
        },
        labels: {
          nctId: "ID NCT",
          title: "Tajuk",
          status: "Status",
          phase: "Fasa",
          location: "Lokasi",
          sponsor: "Penaja",
          decision: "Keputusan",
          rationale: "Rasional",
          matchLevel: "Tahap Padanan",
          score: "Skor",
          matchedOn: "Dipadankan pada",
          source: "Sumber",
          origin: "Dipadankan melalui",
          none: "Tiada",
          notSpecified: "Tidak dinyatakan",
          matchedCriteria: "Kriteria sepadan",
          therapyFocus: "Fokus terapi",
          therapyFocusUnknown: "Fokus terapi tidak dikenal pasti",
          needsClarification: "Perlu penjelasan",
          matchStrength: "Kekuatan padanan",
          matchedUnknown: "Masa padanan tidak diketahui",
        },
        summary: {
          title: "Ringkasan",
          description:
            "Fakta penting untuk dikongsi dengan penjaga atau klinisyen.",
        },
        buttons: {
          rerun: "Jalankan semula penilaian",
          assessing: "Menilai...",
        },
        notes: {
          safety:
            "Butiran ini bersifat maklumat. Sahkan kelayakan dan logistik dengan pasukan penjagaan serta penyelaras ujian.",
          focus:
            "Kami memfokuskan ujian terapi disasarkan, imunoterapi dan terapi sel dahulu. Jalankan semula padanan jika terdapat rekod atau biomarker baharu.",
        },
        fallbacks: {
          rationale:
            "Ringkasan kelayakan akan dipaparkan di sini selepas penilaian selesai.",
          noMissing:
            "Tiada kekurangan yang ditandakan. Pasukan penjagaan anda boleh mengesahkan kelayakan akhir.",
        },
        therapyFocus: {
          targeted: "Fokus terapi disasarkan",
          immunotherapy: "Fokus imunoterapi",
          cell: "Fokus terapi sel",
        },
      },
    },
    guidelines: {
      breadcrumb: "Garis Panduan",
      pageTitle: "Analisis Garis Panduan",
      pageDescription:
        "Polaris menterjemah garis panduan klinikal yang ditetapkan (daripada sumber seperti NCCN) kepada kad skor yang boleh diambil tindakan. Ini membantu anda melihat sejauh mana pelan penjagaan anda sejajar dan di mana anda mungkin perlu membuat susulan dengan doktor anda.",
      empty: {
        title: "Sedia untuk Analisis Garis Panduan Anda",
        description:
          "Semasa anda menambah lebih banyak rekod kesihatan, Polaris akan membandingkan pelan penjagaan anda dengan garis panduan klinikal yang ditetapkan dan menunjukkan sejauh mana ia sejajar.",
        cta: "Muat naik dokumen",
      },
      secondOpinion: {
        title: "Pendapat Kedua AI",
        form: {
          placeholder: "Pilihan: senaraikan soalan atau kebimbangan khusus",
          generate: "Jana pendapat kedua",
          generating: "Menjana pendapat kedua...",
        },
        toasts: {
          draftedTitle: "Pendapat kedua didraf",
          draftedDescription:
            "Menambah ringkasan gambaran keseluruhan doktor untuk garis panduan ini.",
          errorTitle: "Gagal menjana pendapat kedua",
          errorDescription: "Sila cuba lagi sebentar lagi.",
        },
        display: {
          draftedAtTemplate: "Didraf {time}",
          recently: "sebentar tadi",
          clinicianOverview: "Gambaran Keseluruhan Doktor",
          keyFindings: "Penemuan Utama",
          concerns: "Kebimbangan",
          recommendedActions: "Tindakan Disyorkan",
          questionsForOncologist: "Soalan untuk Pakar Onkologi",
          promptedWithPrefix: "Digesa dengan:",
        },
      },
      header: {
        badgePending: "wawasan tertunda",
        updated: "Dikemas kini {time}",
        ringAverageLabel: "Purata Penjajaran",
        ringAverageCaption: "Skor purata untuk semua: {avg}/100",
        aligned: "sejajar",
        partial: "kemajuan separa",
        needsAttention: "perlu perhatian",
      },
      howItWorks: {
        title: "Cara Analisis Ini Berfungsi",
        description:
          "Kami membandingkan terapi, biomarker, dan pelan susulan anda yang didokumenkan dengan laluan klinikal yang ditetapkan untuk keadaan anda. Kad skor menyerlahkan apa yang berada di landasan yang betul, apa yang separa lengkap, dan bahagian garis panduan mana yang mungkin memerlukan perbincangan dengan doktor anda.",
        badges: {
          nccn: "Rujukan NCCN",
          sourced: "Dokumen bersumber",
          readyToShare: "Sedia untuk Dikongsi",
        },
        actions: {
          askAssistant: "Tanya pembantu",
          askAssistantToastTitle: "Pembantu sedia",
          askAssistantToastDesc:
            "Beritahu pembantu garis panduan mana untuk diselami dan ia akan mendraf perkara perbincangan.",
          reviewDocuments: "Semak dokumen sumber",
          restart: "Mula semula analisis garis panduan",
          restartPending: "Memulakan semula...",
          restartToastTitle: "Mula semula diminta",
          restartToastDescription:
            "Kami sedang membina semula kad skor NCCN. Segarkan semula halaman ini sebentar lagi untuk melihat keputusan yang dikemas kini.",
          restartToastErrorTitle: "Mula semula gagal",
          restartToastErrorDescription:
            "Kami tidak dapat memulakan semula analisis garis panduan. Cuba lagi seminit lagi atau hubungi sokongan.",
          analyzeToastTitle: "Analisis garis panduan dimulakan",
          analyzeToastDescription:
            "Membina semula penjajaran NCCN. Segarkan semula halaman ini sebentar lagi.",
          analyzeToastErrorTitle: "Gagal memulakan analisis",
          analyzeToastErrorDescription: "Sila cuba lagi atau hubungi sokongan.",
        },
      },
      card: {
        alignmentLabel: "Penjajaran Garis Panduan",
        updated: "Dikemas kini {time}",
        sections: {
          summary: "Ringkasan",
          recommendations: "Cadangan",
          gaps: "Jurang untuk ditangani",
          education: "Pendidikan",
        },
        statusPending: "status tertunda",
        alignmentScore: "Skor Penjajaran: {score} / 100",
      },
      selection: {
        step1Title: "Langkah 1: Pilih garis panduan",
        step1Description:
          "Pilih garis panduan klinikal NCCN untuk menganalisis pelan penjagaan anda.",
        getSuggestions: "Dapatkan cadangan AI",
        getSuggestionsLoading: "Mengambil cadangan AI...",
        dividerLabel: "atau",
        browseAllLabelTemplate: "Lihat semua garis panduan ({count})",
        previousAnalysesTitle: "Analisis terdahulu",
        previousAnalysesAnalyzedTemplate: "Dianalisis pada {time}",
        selectedGuidelineTitle: "Garis panduan yang dipilih",
        changeButtonLabel: "Tukar",
        step2Title: "Langkah 2: Jalankan analisis",
        step2DescriptionTemplate:
          "Analisis pelan penjagaan anda berbanding garis panduan NCCN {guideline}.",
        runAnalysis: "▶ Jalankan analisis",
        runAnalysisLoading: "Memulakan analisis...",
        dialog: {
          title: "Garis panduan yang dicadangkan AI",
          description:
            "Berdasarkan dokumen perubatan dan profil kesihatan anda",
          analyzing: "Menganalisis data kesihatan anda...",
          errorHint:
            "Muat naik dokumen perubatan atau tunggu sehingga pemprosesan selesai, kemudian cuba lagi.",
          confidenceLabel: "Keyakinan:",
          select: "Pilih",
          cancel: "Batal",
          browseAll: "Lihat semua garis panduan",
          emptyLoading: "Menjana cadangan AI...",
          emptyNoSuggestions:
            "Tiada cadangan tersedia. Sila muat naik dokumen perubatan terlebih dahulu.",
          paymentRequiredToast:
            "Tambah kredit untuk terus menggunakan cadangan AI.",
          paymentRequiredMessage:
            "Anda memerlukan kredit untuk mendapatkan cadangan AI.",
        },
        toasts: {
          guidelineSelectedTemplate: "Dipilih: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "Analisis sedang diproses",
        inProgressDescriptionFallback:
          "Analisis garis panduan anda sedang diproses...",
        reportTitle: "Laporan strategi 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Jalankan semula analisis",
        tabs: {
          overview: "Gambaran keseluruhan",
          diagnosis: "Diagnosis",
          treatment: "Rawatan",
          toxicity: "Keselamatan",
          holistic: "Gaya hidup",
          questions: "Soalan",
        },
        legacyBannerTitle: "Format analisis lama dikesan",
        legacyBannerDescription:
          'Analisis ini dibuat menggunakan format lama. Klik "Jalankan semula analisis" di atas untuk menjana laporan strategi menyeluruh 360° dengan bahagian terperinci untuk diagnosis, rawatan, keselamatan dan banyak lagi.',
        legacyBannerUpgradeButton: "Naik taraf ke laporan menyeluruh",
      },
      progress: {
        title: "Analisis Garis Panduan",
        stageLabel: "Kemajuan peringkat",
        estimatedTime: "Ini biasanya mengambil masa 30-60 saat.",
        takingLonger:
          "Ini mengambil masa lebih lama daripada biasa. Sila tunggu...",
        canLeave:
          "Masih diproses. Anda boleh meninggalkan halaman ini dengan selamat.",
        retryAttemptTemplate: "Cubaan semula {current} daripada {max}",
        stages: {
          queued: {
            title: "Dalam barisan gilir",
            description: "Analisis anda akan bermula tidak lama lagi...",
          },
          preparing: {
            title: "Menyediakan",
            description: "Memuatkan konteks pesakit dan rekod perubatan...",
          },
          analyzing: {
            title: "Menganalisis",
            description:
              "Membandingkan pelan penjagaan dengan garis panduan NCCN...",
          },
          completed: {
            title: "Selesai",
            description: "Laporan strategi 360° anda sudah sedia.",
          },
          failed: {
            title: "Gagal",
            description: "Tidak dapat melengkapkan analisis. Sila cuba lagi.",
          },
        },
        errors: {
          generic:
            "Analisis gagal. Sila cuba lagi atau hubungi sokongan jika masalah berterusan.",
        },
      },
    },
    secondOpinionPage: {
      title: "Pendapat kedua bebas",
      description:
        "Minta pendapat kedua yang telus berasaskan garis panduan NCCN untuk menilai kepastian diagnosis, mengenal pasti jurang rawatan dan menggariskan langkah seterusnya yang tepat untuk kes anda.",
      emptyTitle: "Belum ada analisis garis panduan",
      emptyDescription:
        "Jalankan analisis garis panduan terlebih dahulu untuk membuka ciri pendapat kedua.",
      section: {
        latestAnalysisTemplate: "Analisis terkini {time}",
        inProgressTitle: "Pendapat kedua sedang diproses",
        inProgressDescriptionFallback: "Pendapat kedua anda sedang diproses...",
        summaryHeading: "Ringkasan garis panduan",
        defaultQuestionsHeading: "Soalan klinikal lalai",
        defaultQuestionsIntro:
          "Pendapat kedua menyeluruh kami secara automatik akan merangkumi:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Kepastian diagnosis:",
            description:
              "Adakah terdapat jurang dalam ujian diagnostik atau ujian tambahan yang patut dipertimbangkan?",
          },
          treatment: {
            title: "Penyelarasan rawatan:",
            description:
              "Adakah pelan rawatan semasa sejajar dengan garis panduan NCCN terkini dan bukti klinikal?",
          },
          alternatives: {
            title: "Pilihan alternatif:",
            description:
              "Adakah terdapat terapi lain yang disyorkan garis panduan atau ujian klinikal yang wajar diteroka?",
          },
          biomarkers: {
            title: "Peluang berasaskan biomarker:",
            description:
              "Berdasarkan biomarker yang tersedia, adakah terapi disasarkan atau pendekatan perubatan tepat yang patut dipertimbangkan?",
          },
          gaps: {
            title: "Jurang kritikal:",
            description:
              "Apakah langkah seterusnya yang paling penting atau jurang maklumat utama yang perlu ditangani?",
          },
        },
      },
      form: {
        summaryToggleLabel: "Tambah soalan fokus khusus (pilihan)",
        questionLabel: "Soalan khusus anda",
        counterTemplate: "{count} / 500 aksara",
        placeholder:
          "cth. Perlukah kita mempertimbangkan terapi gabungan memandangkan keputusan imbasan terkini?",
        helper:
          "Soalan ini akan dijawab sebagai tambahan kepada soalan klinikal lalai di atas.",
        submitLabel: "Minta pendapat kedua",
        submitQueuedLabel: "Dalam barisan",
        queuedHelper:
          "Kami akan memaklumkan anda apabila laporan siap (kebiasaannya dalam 2–5 minit).",
      },
      list: {
        noOpinionYet:
          "Belum ada pendapat kedua dijana untuk garis panduan ini.",
      },
      toasts: {
        queuedTitle: "Permintaan pendapat kedua dihantar",
        queuedDescriptionTemplate:
          "{guideline} akan dikemas kini dalam beberapa minit.",
        errorTitle: "Tidak dapat meletakkan pendapat kedua dalam barisan",
        paymentRequired: "Tambah kredit untuk meminta pendapat kedua.",
      },
      jobs: {
        title: "Kerja pendapat kedua terkini",
        description: "Sejarah pemprosesan untuk 10 permintaan terakhir",
        columns: {
          guideline: "Garis panduan",
          status: "Status",
          attempts: "Cubaan",
          queued: "Dalam barisan",
          completed: "Selesai",
          error: "Ralat",
        },
      },
      progress: {
        title: "Analisis Pendapat Kedua",
        stageLabel: "Kemajuan peringkat",
        estimatedTime: "Ini biasanya mengambil masa 1-2 minit.",
        takingLonger:
          "Ini mengambil masa lebih lama daripada biasa. Sila tunggu...",
        canLeave:
          "Masih diproses. Anda boleh meninggalkan halaman ini dengan selamat.",
        retryAttemptTemplate: "Cubaan semula {current} daripada {max}",
        unknownGuideline: "Analisis garis panduan",
        stages: {
          queued: {
            title: "Dalam barisan",
            description:
              "Analisis pendapat kedua anda akan dimulakan tidak lama lagi...",
          },
          loadingAnalysis: {
            title: "Memuatkan analisis",
            description:
              "Memuatkan analisis garis panduan dan konteks pesakit...",
          },
          generatingOpinion: {
            title: "Menjana pendapat",
            description:
              "Menganalisis pelan rawatan dan menjana penilaian klinikal yang bebas...",
          },
          completed: {
            title: "Selesai",
            description: "Laporan pendapat kedua anda sudah sedia.",
          },
          failed: {
            title: "Gagal",
            description: "Tidak dapat menyelesaikan analisis. Sila cuba lagi.",
          },
        },
        errors: {
          generic:
            "Analisis gagal. Sila cuba lagi atau hubungi sokongan jika masalah ini terus berlaku.",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Carian Mendalam",
      pageTitle: "Penyelidikan Carian Mendalam",
      pageDescription:
        "Jalankan aliran kerja berulang Gemini + Google Search untuk mencari pilihan rawatan baharu, bukti klinikal, dan petikan yang disesuaikan dengan profil anda.",
      newSearch: {
        label: "Apa yang perlu kami kaji?",
        title: "Mulakan carian baharu",
        description:
          "Terangkan soalan klinikal atau keputusan yang anda sedang pertimbangkan.",
        placeholder:
          "Contoh: Terokai terapi sasaran dan strategi gabungan untuk kanser payudara ER+/HER2- metastatik selepas perkembangan pada CDK4/6.",
        button: "Mulakan Carian Mendalam",
        buttonLoading: "Memulakan Carian Mendalam...",
        helper:
          "Kami akan menjalankan 3 pusingan carian mendalam menggunakan Gemini dengan Google Search Grounding: bermula luas, mendalami petunjuk berpotensi, kemudian mengesahkan dengan laporan kes dan ujian klinikal.",
        badges: {
          geminiWithSearch: "Gemini 3.0 + Carian Google",
          rounds: "Pusingan: 3",
          references: "Rujukan: petikan dalam teks + sumber terpilih",
        },
        toastSuccess:
          "Carian mendalam diletakkan dalam barisan. Kami akan memberitahu anda apabila selesai.",
        toastError: "Gagal memulakan carian mendalam. Sila cuba lagi.",
        paymentRequiredToast: "Tambah kredit untuk memulakan carian mendalam.",
      },
      previousSearches: {
        title: "Carian Terdahulu",
        description:
          "Pilih laporan untuk melihat hasil penuh, butiran pusingan, dan rujukan.",
        empty:
          "Tiada carian lagi. Mulakan Carian Mendalam pertama anda di atas.",
      },
      reportViewer: {
        disclaimer:
          "Carian Mendalam berjalan secara automatik dalam 3 pusingan. Keputusan bukan pengganti nasihat perubatan.",
        emptyTitle: "Laporan Carian Mendalam",
        emptyDescription: "Pilih carian terdahulu untuk melihat hasil.",
        emptyHelper:
          "Mulakan carian mendalam baharu untuk menghasilkan laporan penyelidikan tersuai dengan petikan dalam teks.",
        headerTitle: "Carian Mendalam Gemini",
        status: {
          completed: "Selesai",
          failed: "Gagal",
          researching: "Sedang menyelidik",
          queued: "Dalam barisan",
          round1: "Pusingan 1: Imbasan Landskap (Luas)",
          round2: "Pusingan 2: Analisis Mendalam",
          round3: "Pusingan 3: Pengesahan",
          generating: "Menjana laporan akhir...",
        },
        progressLabel: "Kemajuan Pusingan",
        patientContext: {
          title: "Konteks Pesakit",
          description:
            "Syot kilat + biomarker dikongsi dengan pekerja penyelidikan.",
          contextTitle: "Syot Kilat Konteks",
          contextEmpty: "Tiada syot kilat konteks tersedia.",
          biomarkerTitle: "Ringkasan Biomarker",
          biomarkerEmpty: "Tiada data biomarker.",
        },
        rounds: {
          title: "Pusingan Penyelidikan",
          description:
            "Setiap pusingan membina di atas pusingan sebelumnya untuk mendapatkan bukti berkualiti lebih tinggi.",
          awaitingFirst: "Menunggu keputusan pusingan pertama...",
          queuedTemplate: "{count} pusingan masih dalam barisan.",
          badgeTemplate: "Pusingan {n}",
          inProgress: "Sedang berjalan",
          toggleDetails: "Togol butiran pusingan",
          queryPrefix: "Pertanyaan:",
          keyFindings: "Penemuan Utama",
          recommendationsTitle: "Cadangan Langkah Seterusnya",
        },
        mainReport: {
          title: "Laporan Utama",
          description:
            "Eksport Markdown dijana selepas semua pusingan selesai. Termasuk petikan dalam teks.",
          pending: "Laporan akhir akan muncul apabila semua pusingan selesai.",
        },
        references: {
          title: "Rujukan",
          description: "Petikan dalam teks pautan ke senarai sumber di bawah.",
        },
      },
      reportCard: {
        status: {
          queued: "Dalam barisan",
          processing: "Sedang memproses",
          completed: "Selesai",
          failed: "Gagal",
        },
        inProgress: "Sedang berjalan",
        citationsLabel: "petikan",
        readyLabel: "Laporan sedia",
        roundProgressTemplate: "Kemajuan pusingan {done} / {total}",
      },
      citations: {
        empty:
          "Petikan akan muncul di sini apabila sekurang-kurangnya satu pusingan selesai.",
        viewSource: "Lihat sumber",
        publishedPrefix: "Diterbitkan ",
        accessedPrefix: "Diakses ",
      },
    },
    marketplace: {
      breadcrumb: "Pasaran Data",
      pageTitle: "Pasaran Sumbangan Data",
      pageDescriptionTemplate:
        "{name}, Polaris membolehkan anda menyertai penyelidikan mengikut terma anda. Semak kempen, kawal kebenaran, dan jejak pembayaran di satu tempat.",
      empty: {
        title: "Tiada kempen sumbangan tersedia",
        description:
          "Anda akan melihat kempen penyelidikan yang layak di sini apabila Polaris mempunyai data berstruktur yang mencukupi untuk memadankan anda.",
        cta: "Semak dokumen",
      },
      header: { matches: "{count} padanan aktif" },
      safety: {
        title: "Keselamatan Tiga Langkah",
        bullets: {
          consent: "Kokpit kebenaran mengawal setiap perkongsian.",
          payout: "Status pembayaran yang telus.",
          exports: "Sejarah eksport penuh & jejak audit.",
        },
      },
      protection: {
        title: "Bagaimana kami melindungi data anda",
        description:
          "Setiap kempen menerbitkan organisasi, ganjaran, jenis data yang diminta, dan garis masa pemprosesan. Anda boleh membatalkan kebenaran serta-merta dan kami menolak kemas kini pembayaran ke barisan gilir pembayaran sebaik sahaja kelompok diselaraskan.",
        badges: {
          consentLogged: "Kebenaran direkodkan",
          payoutTracked: "Pembayaran dijejaki",
          exportAudited: "Eksport diaudit",
        },
        assistant: {
          button: "Minta pembantu Polaris untuk menyemak teks kebenaran",
          toastTitle: "Perlukan bantuan?",
          toastDescription:
            "Pembantu boleh mendraf soalan untuk penyelaras penyelidikan.",
        },
      },
      cohortMatches: {
        title: "Padanan kohort",
        description:
          "Automasi malam membandingkan penapis kohort dengan rekod terkini anda. Semak padanan di bawah sebelum memberikan kebenaran.",
        empty:
          "Tiada padanan kohort lagi. Muat naik rekod baharu atau semak semula selepas penyegaran seterusnya.",
        table: {
          campaign: "Kempen",
          reason: "Sebab",
          matchedAt: "Dipadankan",
        },
        unknownCampaign: "Kempen tidak diketahui",
        reasonFallback: "Memenuhi kriteria kohort",
      },
      campaigns: {
        title: "Kempen",
        description:
          "Semak imbas program yang layak, kemudian togol kebenaran apabila anda perlukan.",
        organizationFallback: "Kajian bebas",
        badge: { consented: "Dibenarkan", review: "Semak" },
        rewardLabel: "Ganjaran {amount}",
      },
      consent: {
        title: "Kokpit kebenaran",
        description:
          "Berikan, semak, atau batalkan akses untuk kempen yang dipilih. Perubahan berkuat kuasa serta-merta.",
        status: {
          pending: "Menunggu semakan",
          active: "Kebenaran aktif",
          revoked: "Dibatalkan",
        },
        rewardLedger: {
          title: "Lejar ganjaran",
          empty:
            "Tiada pembayaran direkodkan lagi. Apabila kelompok diselaraskan, entri akan muncul di sini.",
          table: {
            amount: "Jumlah",
            type: "Jenis",
            status: "Status",
            notes: "Nota",
          },
        },
        exports: {
          title: "Garis masa ketelusan",
          empty:
            "Tiada eksport telah dilakukan lagi. Setelah data dikongsi, anda akan melihat rekod dengan rujukan pembayaran.",
          table: {
            exported: "Dieksport",
            dataTypes: "Jenis data",
            records: "Rekod",
            paymentStatus: "Status pembayaran",
          },
        },
        batches: {
          title: "Kelompok pembayaran",
          caption:
            "Kelompok pembayaran terkini yang diserahkan untuk pembayaran pasaran",
          table: {
            batch: "Kelompok",
            processor: "Pemproses",
            items: "Item",
            submitted: "Diserahkan",
            status: "Status",
          },
        },
      },
      tips: {
        title: "Petua Pasaran",
        description: "Kekal terkawal dengan peringatan pantas ini.",
        entries: {
          reviewConsent: {
            title: "Semak PDF kebenaran",
            description:
              "Setiap kempen memaut kepada teks kebenarannya yang mengikat secara sah. Polaris menyimpan setiap versi untuk kesediaan audit.",
          },
          trackPayouts: {
            title: "Jejak pembayaran",
            description:
              "Pembayaran tertunda bergerak ke diserahkan sebaik sahaja pekerja pembayaran memasukkan kelompok ke dalam barisan gilir. Kami memberitahu anda dalam panel pembantu.",
          },
          controlExports: {
            title: "Kawal eksport",
            description:
              "Anda boleh memuat turun sejarah eksport anda sendiri atau membatalkan perkongsian pada bila-bila masa. Polaris mengemas kini semua rakan kongsi secara automatik.",
          },
        },
      },
    },
    biomarkers: {
      breadcrumb: "Biomarker",
      pageTitle: "Penjejakan biomarker",
      pageDescription:
        "Jejaki keputusan makmal dari semasa ke semasa, bandingkan dengan julat rujukan dan terima makluman berasaskan AI apabila terdapat perubahan penting.",
      header: {
        showingTemplate:
          "Menunjukkan {biomarkers} biomarker · {readings} bacaan keseluruhan · {flagged} di luar julat",
        toggleAll: "Tunjukkan semua",
        toggleFlaggedOnly: "Hanya di luar julat",
      },
      empty:
        "Tiada keputusan untuk penapis ini. Tambahkan keputusan makmal pertama anda untuk mula menjejaki trend.",
      table: {
        biomarker: "Biomarker",
        trend: "Trend",
        latestValue: "Nilai terkini",
        referenceRange: "Julat rujukan",
        date: "Tarikh",
        status: "Status",
      },
      card: {
        readingsCount: "{count} bacaan",
        trendAria: "Trend biomarker untuk {biomarker}",
        latestValue: "Nilai terkini",
        referenceRange: "Julat rujukan",
        date: "Tarikh",
        status: "Status",
      },
      status: {
        noRange: "Tiada julat ditetapkan",
        noRangeHelper: "Julat rujukan belum disediakan",
        above: "Di atas julat",
        aboveHelper: "Sasaran ≤ {max}",
        below: "Di bawah julat",
        belowHelper: "Sasaran ≥ {min}",
        within: "Dalam julat",
        withinHelper: "Dalam sasaran",
        qualitative: "Kualitatif",
        qualitativeHelper: "Hasil bukan angka",
      },
      dialog: {
        trigger: "Tambah bacaan",
        title: "Tambah bacaan biomarker",
        description:
          "Log keputusan makmal baharu untuk memastikan trend sentiasa dikemas kini dan dapatkan maklum balas segera berbanding julat rujukan.",
        form: {
          biomarkerLabel: "Biomarker",
          biomarkerPlaceholder: "cth. CA‑125",
          valueLabel: "Nilai",
          unitLabel: "Unit",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Julat rujukan (min)",
          refMaxLabel: "Julat rujukan (maks)",
          optionalPlaceholder: "Opsyenal",
          observedLabel: "Direkod pada",
          saveButton: "Simpan bacaan",
          saving: "Menyimpan...",
          cancel: "Batal",
        },
      },
      toasts: {
        saved: "Bacaan biomarker telah disimpan.",
        saveError:
          "Kami tidak dapat menyimpan bacaan biomarker tersebut. Sila cuba lagi.",
        invalid: "Sila semak medan yang diserlahkan.",
      },
      categories: {
        trendable: {
          title: "Penanda tumor & ujian makmal",
          description:
            "Nilai berangka yang boleh kami pantau dari semasa ke semasa berbanding julat rujukan.",
        },
        molecular: {
          title: "Penemuan molekul & genomik",
          description:
            "Penemuan kualitatif seperti mutasi, gabungan atau penanda IHC.",
        },
        other: {
          title: "Biomarker lain",
          description: "Bacaan yang tidak sesuai dengan kategori di atas.",
        },
      },
      historyDialog: {
        titleTemplate: "Sejarah {biomarker}",
        descriptionTemplate: "Melihat {count} bacaan merentasi masa",
        empty: "Tiada data tersedia",
        close: "Tutup",
      },
    },

    settings: {
      menu: {
        account: "Akaun",
        appearance: "Penampilan",
        language: "Bahasa",
        connections: "Sambungan",
        notifications: "Pemberitahuan",
        sessions: "Sesi",
        password: "Kata laluan",
      },
      pages: {
        account: {
          title: "Akaun",
          avatar: "Avatar",
          clickToChange: "Klik avatar untuk menukar gambar profil.",
          nameEmail: "Nama & alamat e-mel",
          currentSignIn: "Sesi log masuk semasa",
          signedInAs: "Anda sedang log masuk sebagai {email}",
          deleteAccount: "Padam akaun",
          deleteDescription: "Padam akaun anda secara kekal.",
        },
        appearance: {
          title: "Penampilan",
          description:
            "Sesuaikan rupa aplikasi. Tukar antara tema cerah dan gelap secara automatik.",
        },
        language: {
          title: "Bahasa",
          description:
            "Tetapkan bahasa pilihan anda untuk kandungan yang dijana AI dan ringkasan.",
          hint: "Tetapan ini menentukan bahasa untuk kandungan yang dijana AI dan ringkasan.",
          save: "Simpan keutamaan",
          saving: "Menyimpan...",
        },
        connections: {
          title: "Sambungan",
          description:
            "Sambungkan akaun anda kepada perkhidmatan pihak ketiga di bawah.",
        },
        notifications: {
          title: "Pemberitahuan",
          description:
            "Tetapkan cara Polaris mengingatkan anda tentang kemas kini penjagaan.",
          form: {
            cardTitle: "Keutamaan peringatan",
            cardDescription:
              "Konfigurasi kekerapan, saluran penghantaran dan masa peringatan.",
            enableLabel: "Aktifkan peringatan",
            enableDescription:
              "Peringatan merangkumi ringkasan harian dokumen, ringkasan AI dan padanan ujian klinikal.",
            cadenceLabel: "Kekerapan",
            sendTimeLabel: "Masa peringatan (UTC)",
            timezoneLabel: "Zon waktu",
            timezoneFootnote:
              "Pilihan zon waktu akan disimpan untuk penghantaran masa hadapan.",
            channelsLabel: "Saluran penghantaran",
            cadenceOptions: {
              daily: "Harian",
              weekly: "Mingguan",
              monthly: "Bulanan",
            },
            channelNames: {
              email: "E-mel",
              sms: "SMS",
              push: "Pemberitahuan tolak",
            },
            save: "Simpan keutamaan",
            saving: "Menyimpan...",
          },
          upcoming: {
            title: "Jadual akan datang",
            description:
              "Jejaki penghantaran seterusnya dan peringatan yang baru dihantar.",
            nextReminder: "Peringatan seterusnya",
            disabled: "Peringatan sedang dinyahaktifkan.",
            recentTitle: "Peringatan terkini",
            recentEmpty: "Belum ada peringatan yang dihantar.",
          },
        },
        email: {
          title: "Pemberitahuan e-mel",
          description: "Urus keutamaan pemberitahuan e-mel dan langganan anda.",
          cardTitle: "Tetapan e-mel",
          cardDescription:
            "Tetapkan cara dan masa anda menerima pemberitahuan e-mel.",
          save: "Simpan tetapan",
          saving: "Menyimpan...",
          enableLabel: "Aktifkan pemberitahuan e-mel",
          enableDescription:
            "Terima pemberitahuan daripada Polaris melalui e-mel.",
          frequencyLabel: "Kekerapan pemberitahuan",
          frequencyHelp:
            "Pilih seberapa kerap anda mahu menerima pemberitahuan.",
          digestTimeLabel: "Masa ringkasan",
          digestTimeHelp:
            "Pilih masa yang sesuai untuk menerima ringkasan harian anda.",
          categoriesLabel: "Kategori pemberitahuan",
          categoriesDescription:
            "Pilih jenis pemberitahuan yang anda ingin terima.",
          frequencyOptions: {
            instant: "Serta-merta",
            daily: "Harian",
            weekly: "Mingguan",
            never: "Tiada",
          },
          categories: {
            appointments: {
              name: "Temu janji",
              description:
                "Terima peringatan tentang temu janji yang akan datang.",
            },
            documents: {
              name: "Dokumen",
              description: "Dimaklumkan apabila dokumen baharu dimuat naik.",
            },
            messages: {
              name: "Mesej",
              description:
                "Amaran apabila terdapat mesej baharu daripada pasukan penjagaan anda.",
            },
            biomarkers: {
              name: "Penanda biologi",
              description:
                "Pemberitahuan tentang keputusan penanda biologi dan amaran berkaitan.",
            },
            tasks: {
              name: "Tugasan & peringatan",
              description: "Peringatan untuk tugasan dan tarikh akhir penting.",
            },
            system: {
              name: "Pemberitahuan sistem",
              description: "Kemas kini sistem penting dan pemberitahuan akaun.",
            },
            marketing: {
              name: "Kemaskini & berita",
              description: "Kemaskini produk, tip penggunaan dan surat berita.",
            },
          },
        },
        password: {
          title: "Kata laluan",
          changeTitle: "Tukar kata laluan",
          changeDescription:
            "Jika anda telah menetapkan kata laluan, anda boleh mengemas kininya di sini. Jika anda terlupa, sila tetapkan semula menggunakan pautan di bawah.",
          resetTitle: "Tetapkan semula kata laluan",
          resetDescription:
            "Jika anda terlupa kata laluan, anda boleh menukarnya di sini. Jika anda mendaftar melalui Github / Google dan lain-lain, anda juga boleh menetapkan kata laluan baharu di halaman ini.",
          resetCta: "Tetapkan semula kata laluan ↗",
        },
        sessions: {
          title: "Sesi",
          description:
            "Jika perlu, anda boleh log keluar daripada semua sesi pelayar lain. Sesetengah sesi terkini dipaparkan di bawah, tetapi senarai ini mungkin tidak lengkap. Jika anda mengesyaki akaun anda terdedah, kemas kini kata laluan anda juga.",
        },
      },
    },
  },
};
