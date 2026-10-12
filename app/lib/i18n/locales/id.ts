import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { idAttention, idUserNav } from "../workspace-copy/id";

export const id: TranslationDictionary = {
  attention: idAttention,
  languageName: "Bahasa Indonesia",
  common: {
    home: "Beranda",
    accessibility: {
      skipToMainContent: "Lewati ke konten utama",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "Rekomendasi cadangan berdasarkan tumpang tindih kata kunci ringkasan pasien.",
      guidelineRelevanceUnknown:
        "Tidak dapat menentukan relevansi dari ringkasan pasien.",
      manualReviewRequired: "Peninjauan manual diperlukan.",
      manualReviewRequiredTemplate: "Peninjauan manual diperlukan: {reasons}",
      eligibilityUnavailable: "Tidak dapat menilai kelayakan secara otomatis.",
      rationaleUnavailable: "Tidak ada dasar pertimbangan yang diberikan.",
      trialSiteVerificationTemplate:
        "Lokasi uji klinis harus memverifikasi: {criterion}",
    },
    labels: {
      patient: "Pasien",
      you: "Anda",
      features: "Fitur",
      security: "Keamanan",
    },
    reports: {
      tagline: "Rahasia • Dihasilkan oleh AI • Bukan nasihat medis",
      anonymousPatient: "Anonim",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "Pasien",
        generated: "Dihasilkan",
        reference: "Referensi",
        guideline: "Panduan",
        language: "Bahasa",
        model: "Model",
        citations: "Sitasi",
        trials: "Uji klinis",
        status: "Status",
        agent: "Agen",
        assessment: "Penilaian",
        complianceScore: "Skor kepatuhan",
        overallConfidence: "Keyakinan keseluruhan",
      },
      markdown: {
        disclaimer:
          "**PENAFIAN:** Laporan ini dihasilkan oleh Polaris AI. Laporan ini hanya untuk tujuan informasi dan bukan merupakan nasihat medis, diagnosis, atau pengobatan. Selalu konsultasikan dengan tenaga kesehatan yang berkualifikasi.",
      },
      medicalDisclaimer: {
        label: "PENAFIAN MEDIS:",
        text: "Laporan ini dihasilkan oleh sistem kecerdasan buatan (Polaris) dan ditujukan hanya untuk tujuan informasi dan edukasi. Laporan ini bukan merupakan nasihat medis, diagnosis, atau pengobatan. Konten yang disediakan di sini tidak boleh digunakan sebagai pengganti nasihat, diagnosis, atau pengobatan medis profesional. Selalu mintalah saran dari dokter Anda atau penyedia layanan kesehatan lain yang berkualifikasi untuk setiap pertanyaan terkait kondisi medis. Jangan pernah mengabaikan nasihat medis profesional atau menunda mencari pertolongan karena sesuatu yang Anda baca dalam laporan ini.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Pasien atau Anggota Keluarga",
      caregiver_support: "Tim Pengasuh",
      caregiver_family_doctor: "Dokter Keluarga",
      caregiver_oncologist: "Dokter Onkologi",
      apply_as_clinician: "Daftar sebagai klinisi",
      admin: "Administrator",
    },
    recommendations: {
      avoid: "Hindari",
      use_with_caution: "Gunakan dengan hati-hati",
      acceptable: "Dapat diterima",
    },
    actions: {
      contactSupport: "Hubungi Dukungan",
      signIn: "Masuk",
      signUp: "Daftar",
      getStarted: "Mulai Gratis",
      startFreeToday: "Mulai Gratis Hari Ini",
      seeHowItWorks: "Pelajari Cara Kerjanya",
      signOut: "Keluar",
      save: "Simpan",
      cancel: "Batal",
      delete: "Hapus",
      deleteConfirmation: "Apakah Anda yakin ingin menghapus ini?",
      edit: "Edit",
      view: "Lihat",
      download: "Unduh",
      upload: "Unggah",
      search: "Cari",
      filter: "Filter",
      sort: "Urutkan",
      addFilter: "Tambahkan filter",
      export: "Ekspor",
      remove: "Hapus",
      clear: "Hapus",
      more: "Lainnya",
      close: "Tutup",
      confirm: "Konfirmasi",
      submit: "Kirim",
      continue: "Lanjutkan",
      back: "Kembali",
      backToHome: "Kembali ke beranda",
      goHome: "Ke beranda",
      reloadPage: "Muat ulang halaman",
      scrollToTop: "Gulir ke atas",
      scrollToBottom: "Gulir ke bawah",
    },
    reportPdfActions: {
      downloadPdf: "Unduh PDF",
      emailReport: "Kirim laporan melalui email",
      printFallback: "Cetak",
      generatingPdf: "Menghasilkan PDF...",
      pdfUnavailable: "PDF tidak tersedia",
      menuAriaLabel: "Tindakan laporan",
      emailDialog: {
        title: "Kirim PDF laporan melalui email",
        description: "Kirim salinan aman PDF laporan ini ke alamat email.",
        emailLabel: "Email penerima",
        emailPlaceholder: "doctor@example.com",
        cancel: "Batal",
        send: "Kirim email",
        sending: "Mengirim...",
        success: "Email laporan berhasil dimasukkan ke antrean.",
        errors: {
          invalidEmail: "Harap masukkan alamat email yang valid.",
          rateLimited:
            "Terlalu banyak permintaan email untuk laporan ini. Silakan coba lagi nanti.",
          reportNotFound: "Laporan tidak ditemukan.",
          pdfGenerating:
            "PDF masih dibuat. Harap tunggu dan coba lagi sebentar lagi.",
          pdfUnavailable: "PDF tidak tersedia untuk laporan ini.",
          queueUnavailable:
            "Pengiriman email untuk sementara tidak tersedia. Silakan coba lagi nanti.",
          generic: "Tidak dapat mengirim email laporan saat ini.",
        },
      },
    },
    a11y: {
      breadcrumb: "Jejak navigasi",
      analysisProgress: "Progres analisis",
      secondOpinionAnalysisProgress: "Progres analisis opini kedua",
    },
    languageSwitcher: {
      label: "Bahasa",
      placeholder: "Pilih bahasa",
    },
    localeAvailability: {
      title: "Ketersediaan bahasa",
      unavailableTemplate:
        "{language} disimpan sebagai preferensi Anda tetapi belum tersedia. Polaris menampilkan pengalaman bahasa Inggris lengkap hingga terjemahannya ditinjau.",
      unsupportedTemplate:
        'Bahasa yang diminta "{language}" tidak didukung. Polaris menampilkan pengalaman bahasa Inggris lengkap.',
      dictionaryLoadFailed:
        "Bahasa yang dipilih tidak dapat dimuat. Polaris menampilkan pengalaman bahasa Inggris lengkap dan mencatat kegagalan tersebut.",
      emailNoticeTemplate:
        "Preferensi bahasa yang Anda simpan adalah {language}. Pesan ini ditampilkan dalam bahasa Inggris karena lokal bahasa tersebut belum tersedia.",
      pdfOriginalArtifactNoticeTemplate:
        "{language} diminta, tetapi lokal bahasa tersebut belum tersedia. Label pembungkus dalam bahasa Inggris. Isi laporan di bawah ini adalah artefak asli yang tersimpan dan belum diterjemahkan.",
    },
    passwordField: {
      show: "Tampilkan kata sandi",
      hide: "Sembunyikan kata sandi",
    },
    colorSchemeToggle: {
      toggleLabel: "Alihkan skema warna",
      lightTheme: "Terang",
      darkTheme: "Gelap",
      systemTheme: "Sistem",
    },
    appLogo: {
      tagline: "Memberdayakan Pasien",
    },
    avatarCropper: {
      changeImage: "Ubah gambar",
      uploadImage: "Unggah gambar",
      userAvatar: "Avatar pengguna",
      defaultAvatar: "Avatar default",
      removeImage: "Hapus gambar",
      uploadImageFile: "Unggah file gambar",
      avatarCropperTitle: "Pemangkas avatar",
      avatarCropperDescription: "Dialog pemangkas avatar",
      zoomSlider: "Penggeser zoom",
      cancel: "Batal",
      setAvatar: "Atur avatar",
    },
    avatarSelector: {
      currentAvatarAlt: "Avatar saat ini",
      fileSizeError: "Ukuran file harus kurang dari {maxSize}.",
      fileTypeError: "Hanya format .jpg, .jpeg, .png dan .webp yang didukung.",
      changeAvatar: "Ubah avatar",
      deleteAvatar: "Hapus avatar",
      addAvatar: "Tambahkan avatar",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate:
          'Berkas "{file}" bukan jenis berkas yang diterima.',
        maxFilesTemplate:
          "Anda hanya dapat mengunggah maksimal {maxFiles} berkas.",
        someFilesTooLargeTemplate:
          "Beberapa berkas melebihi ukuran maksimum {maxSize}.",
        fileTooLargeTemplateSingle:
          "Berkas melebihi ukuran maksimum {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Tips Polaris",
    },
    status: {
      loading: "Memuat…",
      loadingIndicator: "Memuat…",
      saving: "Menyimpan…",
      deleting: "Menghapus…",
      signingOut: "Sedang keluar…",
      processing: "Memproses…",
      reprocessing: "Memproses ulang…",
      updating: "Memperbarui…",
      creating: "Membuat…",
      success: "Berhasil",
      error: "Kesalahan",
      warning: "Peringatan",
      info: "Info",
      pending: "Tertunda",
      ready: "Siap",
      failed: "Gagal",
      archived: "Diarsipkan",
      open: "Terbuka",
      snoozed: "Ditunda",
      cleared: "Dibersihkan",
    },
    priorities: {
      low: "Rendah",
      normal: "Normal",
      standard: "Standar",
      medium: "Sedang",
      high: "Tinggi",
      urgent: "Mendesak",
      critical: "Kritis",
    },
    messages: {
      pleaseTryAgain: "Silakan coba lagi",
      noResultsFound: "Tidak ada hasil",
      invalidRequest: "Permintaan tidak valid",
      failedToLoadImage: "Gagal memuat gambar",
      unknown: "Tidak diketahui",
      unauthorized: "Tidak berwenang",
      forbidden: "Dilarang",
      profileIncomplete: "Profil belum lengkap",
      tooManyRequests: "Terlalu banyak permintaan",
      internalServerError: "Kesalahan server internal",
      methodNotAllowed: "Metode tidak diizinkan",
      invalidJsonPayload: "Payload JSON tidak valid",
      invalidJsonBody: "Isi JSON tidak valid",
      templateRequired: "Template wajib diisi",
      patientIdRequired: "ID pasien wajib diisi.",
      validationFailed: "Validasi gagal",
      invalidIntent: "Maksud tidak valid",
      invalidAction: "Aksi tidak valid.",
      invalidColorScheme: "Skema warna tidak valid",
      invalidTextSize: "Preferensi ukuran teks tidak valid",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "Pengidentifikasi pasien diperlukan",
      assessmentIdentifierRequired: "Pengidentifikasi penilaian diperlukan",
      methodNotAllowed: "Metode tidak diizinkan",
      applicationJsonRequired: "Permintaan application/json diperlukan",
      invalidGenerationInput: "Input pembuatan penilaian tidak valid",
      assessmentAlreadyExists: "Penilaian sudah ada",
      clinicianAuthorizationRequired: "Otorisasi klinisi diperlukan",
      dispositionFieldsRequired:
        "Disposisi, alasan, dan kunci idempotensi diperlukan",
      validCorrectionRequired: "Payload koreksi yang valid diperlukan",
    },
    pageFeedback: {
      ariaLabel: "Umpan balik halaman",
      title: "Apakah ini membantu?",
      description:
        "Masukan Anda membantu kami membuat Polaris lebih mudah digunakan. Mohon hindari membagikan detail medis pribadi.",
      thanks: "Terima kasih — ini membantu kami menjadi lebih baik.",
      reasonPrompt: "Apa masalahnya?",
      actions: {
        yes: "Ya",
        no: "Tidak",
        skip: "Lewati",
      },
      reasons: {
        notSureNext: "Tidak yakin langkah berikutnya",
        tooConfusing: "Membingungkan",
        tooTechnical: "Terlalu teknis",
        missingInfo: "Info kurang",
        bug: "Ada yang tidak berfungsi",
        other: "Lainnya",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Melihat ruang kerja pasien",
        viewedSummary: "Melihat ringkasan pasien",
        viewedDocumentsTab: "Melihat tab dokumen",
        viewedMessagesTab: "Melihat tab pesan",
        viewedTasksTab: "Melihat tab tugas",
        viewedAccessTab: "Melihat tab akses",
        viewedDocument: "Melihat dokumen",
        viewedDocumentWithTitle: "Melihat dokumen: {title}",
        uploadedDocument: "Mengunggah dokumen",
        uploadedDocumentWithTitle: "Mengunggah dokumen: {title}",
        approvedExtraction: "Menyetujui ekstraksi AI",
        approvedExtractionWithTitle: "Menyetujui ekstraksi AI untuk: {title}",
        sentMessage: "Mengirim pesan",
        markedMessagesRead: "Menandai pesan sebagai telah dibaca",
        markedMessagesReadWithCount:
          "Menandai {count} pesan sebagai telah dibaca",
        createdTask: "Membuat tugas",
        createdTaskWithTitle: "Membuat tugas: {title}",
        updatedTask: "Memperbarui tugas",
        updatedTaskWithTitle: "Memperbarui tugas: {title}",
        updatedTaskFieldWithTitle: "Memperbarui {field} untuk tugas: {title}",
        movedTask: "Memindahkan tugas",
        movedTaskWithDetails: 'Memindahkan tugas "{title}" dari {from} ke {to}',
        changedAccessWithLevels: "Mengubah akses dari {prev} ke {newLevel}",
        updatedPermissions: "Memperbarui izin",
        requestedManageAccess: "Meminta akses kelola",
        approvedManageAccessRequest: "Menyetujui permintaan akses kelola",
        deniedManageAccessRequest: "Menolak permintaan akses kelola",
        adjustedCredits: "Menyesuaikan kredit",
        adjustedCreditsWithAmount: "Menyesuaikan kredit sebesar {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Stempel waktu",
        actorName: "Nama pelaku",
        actorEmail: "Email pelaku",
        actorRole: "Peran pelaku",
        patientName: "Nama pasien",
        patientEmail: "Email pasien",
        action: "Aksi",
        resourceType: "Jenis sumber daya",
        resourceId: "ID sumber daya",
        description: "Deskripsi",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Cuplikan konteks pasien",
        patientDemographics: "## Demografi pasien",
        clinicalEntities: "## Entitas klinis (dari dokumen)",
        documentSummaries: "## Ringkasan dokumen",
        selfReports: "## Laporan mandiri",
        labResults: "## Hasil Lab",
        cancerBiomarkers: "## Biomarker Kanker",
        biomarkers: "## Biomarker",
        timeline: "## Linimasa",
        careTasks: "## Tugas perawatan",
        patientQuestions: "## Pertanyaan pasien",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Tanggal",
            category: "Kategori",
            symptom: "Gejala",
            severity: "Keparahan",
            notes: "Catatan",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Biomarker",
            value: "Nilai",
            range: "Rentang",
            flagged: "Ditandai",
            observed: "Diamati",
          },
        },
        labResults: {
          headers: {
            test: "Tes",
            value: "Nilai",
            range: "Rentang",
            category: "Kategori",
            relevance: "Relevansi",
            flagged: "Ditandai",
            observed: "Diamati",
          },
        },
        timeline: {
          headers: {
            date: "Tanggal",
            type: "Jenis",
            title: "Judul",
            description: "Deskripsi",
          },
        },
        careTasks: {
          headers: {
            status: "Status",
            category: "Kategori",
            priority: "Prioritas",
            title: "Judul",
            due: "Jatuh tempo",
          },
        },
      },
      defaults: {
        notReported: "Tidak dilaporkan",
        unknown: "tidak diketahui",
        unknownDate: "tanggal tidak diketahui",
        symptomCategory: "gejala",
        unknownBiomarker: "Biomarker tidak diketahui",
        yes: "ya",
        no: "tidak",
        eventType: "peristiwa",
        untitledEvent: "Peristiwa tanpa judul",
        done: "selesai",
        open: "terbuka",
        other: "lainnya",
        normalPriority: "normal",
        untitledTask: "Tugas tanpa judul",
        dash: "—",
        recent: "baru-baru ini",
        sourceChat: "chat asisten",
        sourceDeepSearch: "pencarian mendalam",
        lowConfidenceUploadDateTemplate:
          "Tanggal tidak diketahui (disimpan dengan tanggal unggah {date} untuk ditinjau)",
      },
      profile: {
        primaryDiagnosis: "Diagnosis utama",
        stage: "Stadium",
        dateOfBirth: "Tanggal lahir",
        careFacility: "Fasilitas perawatan",
        oncologyLead: "Dokter onkologi utama",
      },
      entities: {
        diagnoses: "Diagnosis",
        treatments: "Pengobatan",
        medications: "Obat-obatan",
      },
      labels: {
        clinicalImplications: "Implikasi klinis",
      },
      documentSummaryUnavailableTemplate:
        "Ringkasan belum tersedia untuk dokumen {id}",
      updatedTemplate: " _(diperbarui {date})_",
    },
    tables: {
      defaults: {
        notReported: "Tidak dilaporkan",
        untitledSource: "Sumber tanpa judul",
      },
      biomarkers: {
        headers: {
          observed: "Diamati",
        },
      },
    },
    shortcuts: {
      heading: "Pintasan Keyboard",
      descriptions: {
        goToDashboard: "Buka Beranda",
        goToDocuments: "Buka Dokumen",
        goToMessages: "Buka Pesan",
        goToSettings: "Buka Pengaturan",
        search: "Cari",
        newDocument: "Dokumen baru",
        toggleTheme: "Ganti tema",
        showHelp: "Tampilkan bantuan",
        formSubmit: "Kirim formulir",
        formCancel: "Batal",
        formReset: "Reset formulir",
        table: {
          next: "Baris berikutnya",
          previous: "Baris sebelumnya",
          first: "Baris pertama",
          last: "Baris terakhir",
          select: "Pilih baris",
          open: "Buka baris",
        },
      },
    },
    pagination: {
      ariaLabel: "Paginasi",
      pageOfTemplate: "Halaman {page} dari {total}",
      previous: "Sebelumnya",
      next: "Berikutnya",
      goToPrevious: "Ke halaman sebelumnya",
      goToNext: "Ke halaman berikutnya",
      morePages: "Halaman lainnya",
    },
    sidebar: {
      title: "Bilah samping",
      mobileDescription: "Menampilkan bilah samping untuk perangkat seluler.",
      toggleLabel: "Tampilkan/sembunyikan bilah samping",
    },
    workspace: {
      viewModeLegend: "Mode tampilan ruang kerja",
    },
    reportViewMode: {
      legend: "Mode tampilan laporan",
      modes: {
        simple: {
          label: "Dengan kata-kata sederhana",
          description: "Ringkasan dan langkah berikutnya",
        },
        clinical: {
          label: "Detail klinis",
          description: "Laporan lengkap dan detail teknis",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "Tampilan sederhana",
      clinicalView: "Detail klinis",
      overview: "Ringkasan",
      bottomLine: "Kesimpulan utama",
      keyFindings: "Temuan utama",
      priority: "Prioritas",
      certainty: "Kepastian",
      urgentDiscussion: "Topik diskusi mendesak",
      dataCompleteness: "Kelengkapan data",
      limitations: "Keterbatasan",
      evidence: "Bukti dan sumber",
      gaps: "Kesenjangan data",
      discussionItems: "Pertanyaan dan tindakan",
      provenance: "Asal-usul",
      generated: "Dibuat",
      engine: "Mesin analisis",
      promptVersion: "Versi instruksi",
      schemaVersion: "Versi skema",
      inputSnapshot: "Cuplikan masukan",
      current: "Laporan terkini",
      outdated: "Laporan usang",
      unsupported: "Versi laporan tidak didukung",
      newerData: "Data pasien yang lebih baru tersedia",
      upgradeTitle: "Laporan ini memakai format analisis lama",
      upgradeDescription:
        "Keluaran lama tidak ditampilkan, disalin, dikirim lewat email, atau diekspor di sini. Jalankan peningkatan gratis satu kali yang dapat diaudit untuk membuat laporan terkini dari snapshot resmi terbaru.",
      upgradeAction: "Jalankan peningkatan gratis",
      upgradeError:
        "Peningkatan belum siap. Coba lagi sebentar lagi atau hubungi dukungan.",
      unsupportedTitle: "Laporan ini dibuat dengan format yang lebih baru",
      unsupportedDescription:
        "Versi ini tidak dapat ditampilkan dengan aman oleh penampil saat ini.",
      sectionSelector: "Bagian laporan",
      openSource: "Buka detail sumber",
      insufficientEvidence: "Bukti terverifikasi tidak mencukupi",
    },
    aiDataQuality: {
      title: "Tentang hasil ini",
      description:
        "Pemeriksaan singkat tentang apa yang digunakan untuk membuat laporan ini.",
      fields: {
        updated: "Diperbarui",
        records: "Catatan Anda yang digunakan",
        sources: "Sumber riset",
        missing: "Info yang kurang",
        confidence: "Tingkat keyakinan",
      },
      values: {
        unknown: "Tidak diketahui",
        recordsTemplate: "{count} catatan",
        sourcesTemplate: "{count} sumber",
        missingNone: "Tidak ada yang ditandai",
        missingTemplate: "{count} item",
      },
      warnings: {
        newerDataTitle: "Ada info baru",
        newerDataDescription:
          "Ada catatan yang lebih baru sejak ini dibuat. Pertimbangkan untuk menjalankannya lagi.",
      },
      actions: {
        addRecords: "Tambahkan catatan",
      },
      caveat:
        "Bukan nasihat medis. AI bisa keliru. Gunakan ini sebagai titik awal dan konfirmasi dengan tim medis Anda.",
    },
    brand: {
      polarisIconAlt: "Ikon Polaris",
      polarisWordmarkAlt: "Logo teks Polaris",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Nama",
      email: "Email",
      password: "Kata sandi",
      confirmPassword: "Konfirmasi kata sandi",
      description: "Deskripsi",
    },
    search: {
      quickPlaceholder: "Pencarian cepat…",
      recent: "Terbaru",
    },
    commandPalette: {
      title: "Palet Perintah",
      description: "Cari perintah untuk dijalankan…",
    },
    assistant: {
      breadcrumb: "Asisten",
      heroTitle: "Ruang Kerja Asisten AI",
      heroDescription:
        "Lanjutkan percakapan, gunakan instruksi cepat, dan terima respons AI secara langsung yang memahami konteks situasi Anda.",
      sidebar: {
        title: "Percakapan",
        description: "Kembali ke percakapan sebelumnya atau mulai yang baru.",
        newChatAria: "Mulai chat baru",
        empty:
          "Belum ada percakapan. Mulai chat baru untuk memulai perjalanan Anda bersama AI.",
      },
      header: {
        newConversation: "Percakapan Baru",
        updatedAgo: "Diperbarui {distance}",
        readyFirstMessage: "Siap menerima pesan pertama Anda",
        messagesCount: "{count} pesan",
      },
      conversation: {
        emptyState: {
          title: "Belum ada pesan",
          description: "Mulai percakapan untuk melihat pesan di sini",
        },
      },
      input: {
        placeholder:
          "Mintalah ringkasan, langkah selanjutnya, atau saran tindak lanjut kepada asisten…",
        placeholderGeneric: "Apa yang ingin Anda ketahui?",
      },
      toasts: {
        sendFailed: "Gagal mengirim pesan. Silakan coba lagi.",
        selectConversation: "Pilih percakapan sebelum mengirim pesan.",
        waitStreaming: "Mohon tunggu hingga respons saat ini selesai.",
      },
      stats: {
        online: "Online & siap membantu",
        idle: "Tidak aktif",
        prompts: "Instruksi",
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
        title: "Mulai Percakapan Anda",
        description:
          "Ajukan pertanyaan tentang dokumen Anda, persiapkan kunjungan mendatang, atau minta ringkasan untuk dibagikan ke tim pengasuh. Asisten AI siap mendampingi Anda di setiap langkah.",
        features: {
          documentAnalysis: "Analisis dokumen",
          visitPreparation: "Persiapan kunjungan",
          healthSummaries: "Ringkasan kesehatan",
          biomarkerInsights: "Wawasan biomarker",
        },
      },
      summaryCard: {
        title: "Ringkasan asisten",
        online: "Online",
        idle: "Tidak aktif",
        updated: "Diperbarui {relative}",
        updatedFallback: "Baru saja diperbarui",
      },
      ui: {
        quickPrompts: "Instruksi cepat",
        thinking: "Berpikir…",
        thoughtShort: "Berpikir beberapa detik",
        thoughtDuration: "Berpikir selama {seconds} detik",
        usedSourcesTemplate: "Menggunakan {count} sumber",
        send: "Kirim pesan",
        previousBranch: "Cabang sebelumnya",
        nextBranch: "Cabang berikutnya",
        branchPageTemplate: "{current} dari {total}",
      },
      attachments: {
        addPhotosOrFiles: "Tambahkan foto atau file",
        uploadFiles: "Unggah file",
        imageLabel: "Gambar",
        fileLabel: "Lampiran",
        altFallback: "lampiran",
        removeAttachmentAria: "Hapus lampiran",
        errors: {
          accept: "Tidak ada file yang sesuai dengan jenis yang diterima.",
          maxFileSize: "Semua file melebihi ukuran maksimum.",
          maxFiles: "Terlalu banyak file. Beberapa tidak ditambahkan.",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "Unggah rekam kesehatan",
    title: "Unggah rekam kesehatan",
    subtitle:
      "{caregiverName} mengundang Anda untuk mengunggah rekam kesehatan ke ruang kerja perawatan Polaris Anda. Tautan aman ini kedaluwarsa dalam 24 jam dan hanya mengizinkan satu pengiriman.",
    acceptedNotice: "Persetujuan unggah hanya berlaku untuk pengiriman ini.",
    paymentRequired:
      "Pendamping perlu menambahkan kredit sebelum rekam kesehatan ini dapat diproses. Silakan hubungi pendamping, lalu coba lagi nanti.",
    unavailable: {
      title: "Tautan unggah ini tidak tersedia",
      message:
        "Tautan mungkin telah kedaluwarsa, sudah digunakan, dicabut, atau dimasukkan dengan salah. Minta tautan unggah baru kepada pendamping.",
    },
    agreement: {
      title: "Persetujuan unggah",
      description:
        "Harap tinjau dan terima sebelum mengunggah dokumen melalui tautan ini.",
      checkboxLabel:
        "Saya mengonfirmasi bahwa saya berwenang mengirimkan dokumen ini dan setuju bahwa Polaris dapat menyimpan serta menganalisisnya hanya sejauh diperlukan untuk ruang kerja perawatan pasien ini. Persetujuan ini hanya berlaku untuk pengiriman ini dan tidak mengizinkan penggunaan untuk penelitian atau peningkatan model.",
      requiredMessage: "Terima persetujuan unggah sebelum menambahkan file.",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | Asisten Kesehatan AI untuk Pasien & Pengasuh",
      description:
        "Berdayakan perjalanan kesehatan Anda dengan {app}. Panduan perawatan, pencocokan uji klinis, opini kedua yang dipimpin pendamping, riset mendalam, dan dukungan dewan tumor molekuler.",
      keywords:
        "AI layanan kesehatan, panduan perawatan, uji klinis, opini kedua, riset mendalam, dewan tumor molekuler, pengelola rekam medis, dukungan pendamping, Polaris Health",
    },
    hero: {
      badge: "Dapatkan semua yang perlu Anda ketahui",
      title: "Analisis Klinis Individual Berbasis AI",
      highlight: "Keputusan Anda, diberdayakan oleh dukungan kami.",
      description:
        "Polaris membantu pasien dan keluarga mengatur rekam medis, memahami panduan perawatan, menemukan uji klinis, dan bekerja dengan pendamping yang dapat menjalankan tinjauan lanjutan seperti Opini Kedua, Riset Mendalam, dan Dewan Tumor Molekuler.",
      primaryCta: "Mulai Perjalanan Anda",
      secondaryCta: "Pelajari Cara Kami Membantu",
      trustBadges: [
        "Mulai gratis",
        "Kredit gratis saat daftar",
        "Kontrol privasi dan keamanan dengan pilihan penggunaan data yang transparan",
        "Kontribusi R&D opsional (kompensasi tersedia)",
      ],
    },
    patients: {
      badge: "Untuk Pasien dan Keluarga",
      heading: "Mulai dengan alat yang dapat digunakan langsung oleh pasien.",
      description:
        "Pasien mendapatkan jalur yang lebih jelas melalui panduan perawatan, pencocokan uji klinis, dan program kontribusi riset opsional. Alat tinjauan klinis lanjutan tetap tersedia melalui pendamping yang diundang.",
      cta: "Mulai Perjalanan Pasien Anda",
      features: {
        aiCompanion: {
          title: "Panduan perawatan",
          description:
            "Cocokkan rekam medis Anda dengan jalur pedoman berbasis bukti, lihat informasi apa yang digunakan, lalu ubah hasilnya menjadi pertanyaan untuk tim perawatan Anda.",
        },
        supportTeam: {
          title: "Uji klinis",
          description:
            "Temukan studi yang sedang merekrut dan mungkin relevan dengan diagnosis, biomarker, lokasi, serta riwayat pengobatan Anda, lalu tinjau prospek penyaringan dan kriteria yang perlu diverifikasi lokasi uji bersama klinisi.",
        },
        documentHub: {
          title: "Kontribusi riset",
          description:
            "Pilih untuk membagikan data tanpa identitas dengan program riset yang disetujui, kendalikan persetujuan, dan pantau kompensasi saat kampanye tersedia.",
        },
      },
    },
    caregivers: {
      badge: "Alat klinis khusus pendamping",
      heading:
        "Analisis pendamping menghubungkan rencana onkologi dengan dukungan harian.",
      description:
        "Keluarga, pendukung, dan pendamping profesional dapat meninjau konteks pedoman tumor NCCN bersama panduan perawatan suportif bagi pendamping, lalu menyiapkan pertanyaan dan tindakan perawatan yang lebih aman bersama pasien.",
      cta: "Bergabung sebagai Pendamping",
      features: {
        guidelineAnalysis: {
          title: "Analisis pedoman untuk pendamping",
          description:
            "Lihat diagnosis, stadium, biomarker, jalur pengobatan, dan linimasa bersama daftar pantau berbasis panduan perawatan, langkah persiapan, dan pertanyaan pendamping.",
        },
        monitor: {
          title: "Opini Kedua",
          description:
            "Tinjau rekam medis pasien, konteks pedoman, dan rencana pengobatan saat ini untuk mengidentifikasi opsi alternatif, detail yang terlewat, dan poin diskusi bagi tim perawatan.",
        },
        coordinate: {
          title: "Riset Mendalam",
          description:
            "Jalankan riset terfokus pada pertanyaan klinis dan terima sintesis bersumber yang dapat digunakan pendamping untuk mempersiapkan janji temu atau percakapan dengan spesialis.",
        },
        assistant: {
          title: "Dewan Tumor Molekuler",
          description:
            "Gabungkan temuan patologi dan genomik ke dalam tinjauan terstruktur atas biomarker, terapi, uji klinis, dan bukti yang mungkin penting untuk kasus tersebut.",
        },
        clinicalTrialMatching: {
          title: "Pencocokan Uji Klinis",
          description:
            "Bandingkan diagnosis, biomarker, lokasi, dan riwayat pengobatan pasien dengan studi yang sedang merekrut, lalu tinjau relevansi klinis, prospek penyaringan, dan kriteria yang perlu diverifikasi lokasi uji bersama tim klinis.",
        },
      },
    },
    howItWorks: {
      heading: "Memulai itu Sederhana",
      description:
        "Tidak memerlukan pengaturan atau pelatihan yang rumit. Cukup beberapa langkah mudah untuk mulai mengoordinasikan perawatan.",
      steps: {
        create: {
          step: "1",
          title: "Buat Akun Anda",
          description:
            "Mendaftar sebagai pasien atau bergabung sebagai pendamping sangat cepat dan mudah. Proses ini memerlukan waktu kurang dari dua menit.",
        },
        connect: {
          step: "2",
          title: "Hubungkan Lingkaran Perawatan Anda",
          description:
            "Pasien dapat mengundang keluarga, teman, atau pendamping untuk bergabung dalam lingkaran mereka. Pendamping cukup menerima undangan untuk terhubung.",
        },
        manage: {
          step: "3",
          title: "Kelola Perjalanan Kesehatan Bersama",
          description:
            "Mulai unggah dokumen, pantau gejala, kirim pesan aman, dan terima wawasan bermanfaat yang didukung AI.",
        },
      },
    },
    cta: {
      heading: "Mulailah menata perjalanan perawatan Anda hari ini.",
      description:
        "Gunakan Polaris untuk menata catatan, menyiapkan pertanyaan, dan menjelajahi informasi uji klinis yang perlu diverifikasi bersama tim perawatan dan lokasi uji klinis.",
      primaryCta: "Mulai Perjalanan Gratis",
      secondaryCta: "Masuk ke Akun",
      footnote:
        "Gratis untuk memulai • Tanpa kartu kredit • Kendali di tangan Anda",
    },
    footer: {
      description:
        "Membantu Anda dan orang terkasih menata informasi kesehatan, menyiapkan pertanyaan, dan mengoordinasikan tindak lanjut dengan tim perawatan.",
      product: {
        title: "Produk",
        links: {
          patients: "Untuk Pasien & Keluarga",
          support: "Untuk Pendamping",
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
          help: "Pusat Bantuan",
          contact: "Hubungi Kami",
        },
      },
      legal:
        "© {year} {app}. Polaris adalah produk dari DPATH PTE. LTD., sebuah perusahaan Singapura. Hak cipta dilindungi. Layanan ini hanya untuk tujuan informasi dan bukan pengganti saran, diagnosis, atau perawatan medis profesional. Selalu minta saran dari dokter Anda atau penyedia layanan kesehatan lain yang memenuhi syarat jika Anda memiliki pertanyaan mengenai kondisi medis.",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "Tentang Kami | {app}",
        description:
          "Pelajari tentang Polaris dan misi kami untuk memberdayakan pasien dan pendamping dengan alat manajemen kesehatan berbasis AI.",
      },
      hero: {
        title: "Tentang Polaris",
        description:
          "Memberdayakan pasien dan pendamping untuk menjalani perjalanan perawatan kesehatan dengan percaya diri.",
      },
      mission: {
        title: "Misi Kami",
        content:
          "Polaris didirikan dengan misi yang sederhana namun kuat: membantu pasien dan orang-orang terdekat mereka mengendalikan perjalanan perawatan kesehatan mereka. Kami percaya bahwa setiap orang berhak mendapatkan akses ke alat yang membuat pengelolaan informasi kesehatan lebih mudah, lebih terorganisir, dan tidak terlalu membebani.",
      },
      story: {
        title: "Cerita Kami",
        content:
          "Lahir dari pengalaman pribadi dalam menavigasi sistem perawatan kesehatan yang kompleks, Polaris diciptakan untuk menjembatani kesenjangan antara pasien, pendamping, dan tenaga medis profesional. Kami memahami tantangan dalam mengelola rekam medis, mengoordinasikan perawatan, dan membuat keputusan yang tepat di saat-saat sulit.",
      },
      values: {
        title: "Nilai-Nilai Kami",
        items: [
          {
            title: "Berpusat pada Pasien",
            description:
              "Segala sesuatu yang kami bangun dimulai dari pasien. Kebutuhan Anda, privasi Anda, dan kesejahteraan Anda berada di jantung setiap keputusan yang kami buat.",
          },
          {
            title: "Privasi Utama",
            description:
              "Data kesehatan Anda sangat berharga. Kami menerapkan langkah-langkah keamanan terkemuka di industri dan tidak pernah menjual atau membagikan informasi pribadi Anda.",
          },
          {
            title: "Inovasi yang Dapat Diakses",
            description:
              "Kami memanfaatkan teknologi AI mutakhir untuk membuat informasi kesehatan yang kompleks menjadi mudah dipahami dan dapat ditindaklanjuti bagi semua orang.",
          },
          {
            title: "Dukungan Penuh Empati",
            description:
              "Kami tahu bahwa perawatan kesehatan bisa sangat melelahkan. Platform kami dirancang untuk mengurangi stres dan memberikan kejelasan saat Anda sangat membutuhkannya.",
          },
        ],
      },
      team: {
        title: "Tim Kami",
        content:
          "Polaris dibangun oleh tim yang berdedikasi yang terdiri dari profesional kesehatan, insinyur, dan desainer yang memiliki semangat untuk meningkatkan hasil perawatan pasien melalui teknologi.",
      },
      cta: {
        title: "Bergabunglah dalam Perjalanan Ini",
        description:
          "Mulai kelola informasi kesehatan Anda dengan percaya diri hari ini.",
        button: "Mulai Gratis",
      },
    },
    contact: {
      meta: {
        title: "Hubungi Kami | {app}",
        description:
          "Hubungi tim Polaris. Kami siap membantu menjawab pertanyaan, masukan, dan dukungan.",
      },
      hero: {
        title: "Hubungi Kami",
        description:
          "Punya pertanyaan atau masukan? Kami senang mendengar dari Anda.",
      },
      email: {
        title: "Dukungan Email",
        description: "Untuk pertanyaan umum dan dukungan",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "Masalah Keamanan",
        description: "Laporkan kerentanan keamanan",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "Waktu Respons",
        description:
          "Kami biasanya merespons pertanyaan dalam 24-48 jam kerja. Untuk hal yang mendesak, harap cantumkan keterangan di baris subjek Anda.",
      },
      company: {
        title: "Informasi Perusahaan",
        name: "DPATH PTE. LTD.",
        location: "Singapura",
      },
    },
    help: {
      meta: {
        title: "Pusat Bantuan | {app}",
        description:
          "Temukan jawaban atas pertanyaan umum tentang penggunaan Polaris untuk manajemen rekam kesehatan dan koordinasi perawatan.",
      },
      hero: {
        title: "Pusat Bantuan",
        description:
          "Temukan jawaban atas pertanyaan umum dan pelajari cara memaksimalkan Polaris.",
      },
      categories: {
        all: "Semua",
        gettingStarted: "Memulai",
        documents: "Dokumen & Rekam Medis",
        caregivers: "Pendamping",
        aiFeatures: "Fitur AI",
        privacy: "Privasi & Keamanan",
        account: "Manajemen Akun",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Apa itu Polaris?",
          answer:
            "Polaris adalah platform manajemen kesehatan yang membantu pasien dan pendamping menyusun rekam medis, mengoordinasikan perawatan, dan mendapatkan wawasan dari dokumen kesehatan menggunakan teknologi AI.",
        },
        {
          category: "gettingStarted",
          question: "Bagaimana cara membuat akun?",
          answer:
            "Klik 'Mulai Gratis' di halaman beranda kami, lalu daftar menggunakan alamat email atau akun Google Anda. Anda harus memverifikasi email dan melengkapi profil untuk mulai menggunakannya.",
        },
        {
          category: "gettingStarted",
          question: "Apakah Polaris gratis untuk digunakan?",
          answer:
            "Polaris menawarkan tingkat gratis dengan fitur-fitur esensial. Fitur premium dan kredit analisis AI tambahan tersedia melalui paket berbayar kami.",
        },
        {
          category: "documents",
          question: "Jenis dokumen apa yang bisa saya unggah?",
          answer:
            "Anda bisa mengunggah berbagai dokumen medis termasuk hasil lab, laporan pencitraan, laporan patologi, catatan klinis, dan banyak lagi. Kami mendukung PDF, gambar (JPG, PNG), dan format dokumen umum.",
        },
        {
          category: "documents",
          question: "Bagaimana Polaris memproses dokumen saya?",
          answer:
            "AI kami menganalisis dokumen yang Anda unggah untuk mengekstrak informasi kunci seperti biomarker, diagnosis, dan detail perawatan. Informasi ini disusun ke dalam garis waktu kesehatan Anda untuk referensi yang mudah.",
        },
        {
          category: "caregivers",
          question: "Bagaimana cara mengundang pendamping ke akun saya?",
          answer:
            "Buka dasbor Anda, navigasikan ke bagian Pendamping, dan klik 'Undang Pendamping'. Masukkan alamat email mereka dan pilih tingkat izin mereka. Mereka akan menerima undangan untuk bergabung dengan tim perawatan Anda.",
        },
        {
          category: "caregivers",
          question: "Izin apa yang bisa saya berikan kepada pendamping?",
          answer:
            "Anda dapat memberikan akses lihat saja (untuk melihat rekam medis Anda) atau akses manajemen (untuk mengunggah dokumen dan mengelola tugas). Anda mengontrol sepenuhnya apa yang dapat dilihat dan dilakukan oleh setiap pendamping.",
        },
        {
          category: "aiFeatures",
          question: "Fitur AI apa yang ditawarkan Polaris?",
          answer:
            "Polaris menggunakan AI untuk mengekstrak informasi dari dokumen, mencocokkan pedoman klinis, menemukan uji klinis yang relevan, memberikan opini kedua, dan menjawab pertanyaan tentang rekam kesehatan Anda melalui asisten AI kami.",
        },
        {
          category: "aiFeatures",
          question: "Seberapa akurat analisis AI tersebut?",
          answer:
            "Meskipun AI kami sangat mumpuni, AI ini dirancang untuk membantu—bukan menggantikan—tenaga profesional medis. Selalu verifikasi wawasan yang dihasilkan AI dengan penyedia layanan kesehatan Anda dan rekam medis asli.",
        },
        {
          category: "privacy",
          question: "Bagaimana data kesehatan saya dilindungi?",
          answer:
            "Kami menggunakan langkah-langkah keamanan terdepan di industri termasuk enkripsi saat data disimpan maupun saat transit, kontrol akses berbasis peran, dan pencatatan audit yang komprehensif. Data Anda tidak pernah dijual atau dibagikan untuk tujuan pemasaran.",
        },
        {
          category: "privacy",
          question: "Siapa yang bisa melihat informasi kesehatan saya?",
          answer:
            "Hanya Anda dan pendamping yang Anda undang secara eksplisit yang dapat mengakses informasi kesehatan Anda. Anda memiliki kontrol penuh atas izin dan dapat mencabut akses kapan saja.",
        },
        {
          category: "account",
          question: "Bagaimana cara menghapus akun saya?",
          answer:
            "Anda dapat menghapus akun Anda dari halaman Pengaturan. Ini akan menghapus data Anda secara permanen dari sistem kami, tunduk pada persyaratan retensi hukum apa pun.",
        },
        {
          category: "account",
          question: "Bisakah saya mengekspor data saya?",
          answer:
            "Ya, Anda dapat mengekspor rekam kesehatan dan data Anda dari halaman Pengaturan. Kami mendukung berbagai format ekspor untuk memastikan Anda selalu memiliki akses ke informasi Anda.",
        },
      ],
      contact: {
        title: "Masih butuh bantuan?",
        description:
          "Jika Anda tidak menemukan jawaban yang dicari, tim dukungan kami siap membantu.",
        button: "Hubungi Dukungan",
      },
    },
    features: {
      meta: {
        title: "Fitur Platform | {app}",
        description:
          "Jelajahi fitur manajemen kesehatan canggih dari Polaris, mulai dari ekstraksi catatan bertenaga AI hingga pencocokan uji klinis.",
      },
      hero: {
        title: "Alat Canggih untuk Kesehatan yang Lebih Baik",
        description:
          "Polaris menggabungkan AI mutakhir dengan desain intuitif untuk membantu Anda dan pendamping Anda mengelola setiap aspek perjalanan perawatan kesehatan Anda.",
      },
      sections: [
        {
          id: "health-records",
          title: "Catatan Kesehatan Cerdas",
          description:
            "Ubah dokumen medis yang tersebar menjadi riwayat kesehatan yang terstruktur dan dapat dicari.",
          items: [
            {
              title: "Ekstraksi AI Cerdas",
              description:
                "Ekstrak diagnosis, perawatan, dan tanggal laporan secara otomatis dari PDF dan gambar ke dalam bidang terstruktur untuk ditinjau.",
            },
            {
              title: "Pelacakan Biomarker",
              description:
                "Visualisasikan hasil lab dari waktu ke waktu dengan standarisasi unit otomatis dan penandaan rentang referensi.",
            },
            {
              title: "Garis Waktu Terpadu",
              description:
                "Lihat seluruh riwayat medis Anda dalam satu tampilan kronologis yang disusun kembali dari catatan Anda.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "Dukungan Keputusan Klinis",
          description:
            "Manfaatkan AI canggih untuk memahami diagnosis Anda dan menjelajahi opsi perawatan.",
          items: [
            {
              title: "Pencocokan Panduan NCCN",
              description:
                "Lihat bagaimana profil Anda selaras dengan protokol standar perawatan dari National Comprehensive Cancer Network.",
            },
            {
              title: "Dewan Tumor Molekuler",
              description:
                "Analisis mendalam terhadap laporan patologi dan genomik dengan referensi Google Search untuk penelitian terbaru.",
            },
            {
              title: "Opini Kedua AI",
              description:
                "Dapatkan tinjauan komprehensif atas catatan Anda untuk mengidentifikasi wawasan yang terlewatkan atau opsi alternatif.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "Kolaborasi Tim Perawatan",
          description:
            "Tetap terhubung dengan orang-orang yang paling berarti dalam perjalanan kesehatan Anda.",
          items: [
            {
              title: "Pesan dengan Kontrol Akses",
              description:
                "Percakapan portal berulir dengan lingkaran perawatan yang Anda izinkan; notifikasi email tidak memuat isi pesan.",
            },
            {
              title: "Lingkaran Perawatan",
              description:
                "Undang keluarga dan teman untuk melihat catatan, mengelola tugas, dan mengoordinasikan perawatan secara real-time.",
            },
            {
              title: "Koordinasi Tugas",
              description:
                "Pengingat pengobatan bersama, pelacakan janji temu, dan rencana perawatan yang terkoordinasi.",
            },
          ],
        },
        {
          id: "research",
          title: "Penelitian & Uji Klinis",
          description:
            "Akses kemajuan medis terbaru dan peluang penelitian klinis.",
          items: [
            {
              title: "Pencocokan Uji Klinis",
              description:
                "Penyaringan otomatis terhadap ClinicalTrials.gov untuk menemukan kecocokan penelitian yang relevan dengan profil Anda.",
            },
            {
              title: "Pencarian Mendalam",
              description:
                "Alur kerja penelitian berbasis agen yang menyintesis literatur medis untuk menjawab pertanyaan kesehatan yang kompleks.",
            },
            {
              title: "Program Imbalan",
              description:
                "Kontribusikan data yang telah dianonimkan untuk penelitian dan dapatkan imbalan sambil membantu memajukan ilmu kedokteran.",
            },
          ],
        },
      ],
      security: {
        title: "Keamanan yang Dapat Anda Percayai",
        description:
          "Data kesehatan Anda sensitif, dan kami menanganinya dengan standar perlindungan tertinggi.",
        items: [
          {
            title: "Kontrol Pemrosesan AI",
            description:
              "Pemrosesan AI dokumen eksternal dinonaktifkan kecuali jika penerapan telah menyetujui kontrol privasi dan penyedianya secara eksplisit.",
          },
          {
            title: "Enkripsi",
            description:
              "TLS melindungi pengiriman melalui jaringan; perlindungan penyimpanan bergantung pada infrastruktur yang dikonfigurasi dan harus divalidasi untuk setiap penerapan.",
          },
          {
            title: "Log Audit",
            description:
              "Tindakan klinis yang didukung dan peka keamanan dicatat dalam log; cakupan audit harus diverifikasi untuk setiap alur kerja yang diterapkan.",
          },
        ],
      },
      cta: {
        title: "Siap untuk memegang kendali?",
        description:
          "Gunakan Polaris untuk menata rekam medis dan menyiapkan pertanyaan bertaut sumber untuk tim perawatan Anda.",
        button: "Mulai Sekarang",
      },
    },
    pricing: {
      meta: {
        title: "Harga | {app}",
        description:
          "Lihat dengan jelas berapa kredit yang dikenakan Polaris untuk fitur dasar dan lanjutan.",
      },
      hero: {
        badge: "Harga Kredit",
        title: "Biaya kredit yang jelas untuk setiap fitur",
        description:
          "Ketahui biaya sebelum menjalankan alur AI dasar maupun lanjutan.",
      },
      summary: {
        title: "Nilai kredit",
        pricePerCreditTemplate: "1 kredit = {price}",
        advancedRunTemplate: "{credits} kredit (proses lanjutan) = {price}",
        bullets: {
          cached: "Melihat hasil cache selalu gratis",
          refund: "Pengembalian dana penuh jika analisis gagal",
          neverExpire: "Kredit yang dibeli tidak kedaluwarsa",
        },
      },
      labels: {
        credits: {
          singular: "1 kredit",
          pluralTemplate: "{count} kredit",
        },
        estimatedCostTemplate: "Perkiraan biaya: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "Fitur dasar",
          description:
            "Alur inti untuk mengunggah dan merapikan rekam medis Anda.",
          items: {
            documentUpload: {
              title: "Unggah dan pemrosesan dokumen",
              description:
                "Dikenakan satu kali untuk setiap dokumen yang masuk ekstraksi AI.",
              unit: "per dokumen",
            },
          },
        },
        advanced: {
          title: "Fitur lanjutan",
          description:
            "Layanan AI dengan konteks lebih dalam untuk perencanaan perawatan dan riset.",
          items: {
            guidelineAnalysis: {
              title: "Analisis panduan",
              description:
                "Menjalankan interpretasi panduan dari rekam medis terbaru Anda.",
              unit: "per proses",
            },
            guidelineSuggestions: {
              title: "Saran panduan",
              description:
                "Membuat rekomendasi langkah berikutnya berbasis AI untuk profil Anda.",
              unit: "per proses",
            },
            secondOpinion: {
              title: "Opini kedua",
              description:
                "Membuat ringkasan opini kedua untuk rencana perawatan saat ini.",
              unit: "per laporan",
            },
            trialMatching: {
              title: "Pencocokan atau penilaian uji klinis",
              description:
                "Mencocokkan uji klinis dan menilai kecocokan uji terpilih.",
              unit: "per proses",
            },
            deepSearch: {
              title: "Pencarian mendalam",
              description:
                "Menjalankan riset medis multi-tahap di dokumen dan referensi.",
              unit: "per laporan",
            },
            molecularTumorBoard: {
              title: "Dewan Tumor Molekuler",
              description: "Membuat laporan interpretasi molekuler/patologi.",
              unit: "per laporan",
            },
          },
        },
      },
      cta: {
        title: "Siap mulai?",
        description:
          "Buat akun, gunakan kredit percobaan dulu, lalu tambah kredit kapan saja.",
        primary: "Mulai",
        secondary: "Hubungi dukungan",
      },
    },
  },
  emails: {
    testSubjectTemplate: "Uji: {subject}",
    testPlaceholder: "contoh",
    footerCopyright: "© 2025 Polaris. Hak Cipta Dilindungi.",
    verification: {
      subject: "Verifikasi akun Polaris Anda",
      heroTitle: "Selamat Datang di Polaris",
      heroSubtitle: "Perjalanan kesehatan Anda dimulai di sini",
      heading: "Verifikasi Alamat Email Anda",
      greeting: "Halo {name},",
      intro:
        "Terima kasih telah mendaftar di Polaris! Untuk menyelesaikan pendaftaran dan mulai mengelola informasi kesehatan Anda, silakan verifikasi alamat email Anda dengan mengeklik tombol di bawah ini.",
      action: "Verifikasi Alamat Email",
      copyInstruction: "Atau salin dan tempel tautan ini ke browser Anda:",
      expiryLabel: "Penting:",
      expiryDetail:
        "Tautan verifikasi ini akan kedaluwarsa dalam 24 jam demi keamanan Anda.",
      ignore:
        "Jika Anda tidak membuat akun di Polaris, harap abaikan email ini.",
    },
    passwordReset: {
      subject: "Reset kata sandi Polaris Anda",
      heroTitle: "Reset Kata Sandi",
      heroSubtitle: "Amankan akun Anda",
      heading: "Reset Kata Sandi Anda",
      greeting: "Halo {name},",
      intro:
        "Kami menerima permintaan untuk mereset kata sandi akun Polaris Anda. Jika Anda membuat permintaan ini, silakan klik tombol di bawah ini untuk membuat kata sandi baru.",
      action: "Reset Kata Sandi",
      copyInstruction: "Atau salin dan tempel tautan ini ke browser Anda:",
      expiryLabel: "Pemberitahuan Keamanan:",
      expiryDetail:
        "Tautan reset kata sandi ini akan kedaluwarsa dalam 1 jam demi perlindungan Anda.",
      ignore:
        "Jika Anda tidak meminta reset kata sandi, harap abaikan email ini. Akun Anda tetap aman.",
      supportNote:
        "Jika Anda memerlukan bantuan lebih lanjut, silakan hubungi tim pendamping kami.",
    },
    taskReminder: {
      common: {
        greeting: "Halo {name},",
        labels: {
          task: "Tugas",
          due: "Jatuh Tempo",
          priority: "Prioritas",
          category: "Kategori",
          notes: "Catatan",
          createdBy: "Dibuat oleh",
        },
        cta: "Lihat Tugas",
        signature: "Salam hangat,\nTim Polaris",
      },
      created: {
        subject: "Tugas Baru: {title}",
        heading: "Tugas Baru Ditambahkan",
        intro: "Tugas baru telah ditambahkan:",
        introWithCreator: "Tugas baru telah ditambahkan oleh {creator}:",
        closing: "Anda dapat melihat dan mengelola tugas ini kapan saja.",
      },
      dueSoon: {
        subject: "Pengingat: {title} jatuh tempo dalam 24 jam",
        heading: "Tugas Segera Jatuh Tempo",
        intro:
          "Ini adalah pengingat bahwa tugas berikut jatuh tempo dalam 24 jam:",
        closing:
          "Jangan lupa untuk menyelesaikan tugas ini sebelum batas waktu!",
      },
      dueUrgent: {
        subject: "Mendesak: {title} jatuh tempo dalam 1 jam",
        heading: "Pengingat Tugas Mendesak",
        intro: "Tugas ini jatuh tempo dalam 1 jam:",
        closing: "Harap selesaikan tugas ini sesegera mungkin!",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "Pengingat Janji Temu: {{title}} pada {{date}}",
        html: "<div><h2>Pengingat Janji Temu</h2><p>Halo {{firstName}},</p><p>Ini adalah pengingat tentang janji temu Anda yang akan datang.</p><p><strong>{{title}}</strong></p><p>Tanggal: {{date}}</p><p>Waktu: {{time}}</p><p>Lokasi: {{location}}</p><p>Penyedia Layanan: {{provider}}</p></div>",
        text: "Pengingat Janji Temu\n\nHalo {{firstName}},\n\n{{title}}\nTanggal: {{date}}\nWaktu: {{time}}\nLokasi: {{location}}\nPenyedia Layanan: {{provider}}",
      },
      document_uploaded: {
        subject: "Dokumen Baru Tersedia: {{documentTitle}}",
        html: '<div><h2>Dokumen Baru Tersedia</h2><p>Halo {{firstName}},</p><p>{{documentTitle}} telah ditambahkan ke rekam medis Anda.</p><p>Jenis: {{documentType}}</p><p>Diunggah: {{uploadDate}}</p><p>Diunggah oleh: {{uploadedBy}}</p><p><a href="{{loginUrl}}">Lihat dokumen</a></p></div>',
        text: "Dokumen Baru Tersedia\n\nHalo {{firstName}},\n\n{{documentTitle}}\nJenis: {{documentType}}\nDiunggah: {{uploadDate}}\nDiunggah oleh: {{uploadedBy}}\nLihat: {{loginUrl}}",
      },
      biomarker_alert: {
        subject: "Peringatan Biomarker: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>Peringatan Biomarker</h2><p>Halo {{firstName}},</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>Rentang rujukan: {{normalRange}}</p><p>Tanggal tes: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">Lihat hasil</a></p></div>',
        text: "Peringatan Biomarker\n\nHalo {{firstName}},\n\n{{biomarkerName}}: {{value}} {{unit}}\nRentang rujukan: {{normalRange}}\nTanggal tes: {{testDate}}\n{{recommendation}}\nLihat: {{loginUrl}}",
      },
      weekly_digest: {
        subject: "Rangkuman Kesehatan Mingguan Anda - Minggu {{weekOf}}",
        html: '<div><h2>Rangkuman Kesehatan Mingguan Anda</h2><p>Halo {{firstName}},</p><p>Tinjau aktivitas kesehatan Anda untuk minggu {{weekOf}}.</p><p><a href="{{dashboardUrl}}">Lihat dasbor lengkap</a></p></div>',
        text: "Rangkuman Kesehatan Mingguan Anda\n\nHalo {{firstName}},\n\nTinjau aktivitas kesehatan Anda untuk minggu {{weekOf}}.\nDasbor: {{dashboardUrl}}",
      },
      message_received: {
        subject: "Pesan aman baru di Polaris",
        html: '<div><p>Ada pesan aman baru yang menunggu di Polaris.</p><p><strong>Dikirim:</strong> {{sentTime}}</p><p>Demi privasi, isi pesan hanya tersedia setelah Anda masuk.</p><p><a href="{{messageUrl}}">Lihat pesan aman</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Ada pesan aman baru yang menunggu di Polaris (dikirim {{sentTime}}).\nDemi privasi, isi pesan hanya tersedia setelah Anda masuk.\nLihat pesan aman: {{messageUrl}}\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_invitation_sent: {
        subject:
          "{{patientName}} mengundang Anda untuk bergabung dengan tim pendamping mereka",
        html: '<div><p>Halo {{caregiverName}},</p><p>{{patientName}} mengundang Anda untuk bergabung dengan tim pendamping mereka di Polaris.</p><p>Peran: {{relationship}}</p><p>Undangan kedaluwarsa: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Terima undangan</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{caregiverName}},\n{{patientName}} mengundang Anda untuk bergabung dengan tim pendamping mereka.\nPeran: {{relationship}}\nUndangan kedaluwarsa: {{expirationDate}}\nTerima: {{acceptInvitationUrl}}\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} menerima undangan Anda",
        html: '<div><p>Halo {{patientName}},</p><p>{{caregiverName}} menerima undangan Anda.</p><p>Email: {{caregiverEmail}}</p><p>Hubungan: {{relationship}}</p><p><a href="{{caregiversUrl}}">Kelola pendamping</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{patientName}},\n{{caregiverName}} menerima undangan Anda.\nEmail: {{caregiverEmail}}\nHubungan: {{relationship}}\nKelola: {{caregiversUrl}}\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} membatalkan undangan Anda",
        html: "<div><p>Halo {{caregiverName}},</p><p>{{patientName}} membatalkan undangan mereka bagi Anda untuk bergabung dengan tim pendamping mereka.</p><p>Jika ini tampak tidak terduga, silakan hubungi mereka secara langsung.</p><p>Salam hangat,<br/>Tim Polaris</p></div>",
        text: "Halo {{caregiverName}},\n{{patientName}} membatalkan undangan mereka bagi Anda untuk bergabung dengan tim pendamping mereka.\nJika ini tampak tidak terduga, silakan hubungi mereka secara langsung.\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_invitation_resent: {
        subject:
          "Pengingat: {{patientName}} mengundang Anda ke tim pendamping mereka",
        html: '<div><p>Halo {{caregiverName}},</p><p>Ini adalah pengingat bahwa {{patientName}} mengundang Anda ke tim pendamping mereka.</p><p>Peran: {{relationship}}</p><p>Undangan kedaluwarsa: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Terima undangan</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{caregiverName}},\nPengingat: {{patientName}} mengundang Anda ke tim pendamping mereka.\nPeran: {{relationship}}\nUndangan kedaluwarsa: {{newExpirationDate}}\nTerima: {{acceptInvitationUrl}}\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_permission_updated: {
        subject: "Izin Anda untuk {{patientName}} telah diperbarui",
        html: '<div><p>Halo {{caregiverName}},</p><p>{{patientName}} memperbarui izin Anda.</p><p>Sebelumnya: {{previousPermission}}</p><p>Baru: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Buka ruang kerja dukungan</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{caregiverName}},\n{{patientName}} memperbarui izin Anda.\nSebelumnya: {{previousPermission}}\nBaru: {{newPermission}}\nBuka ruang kerja: {{supportWorkspaceUrl}}\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_access_revoked: {
        subject: "Akses Anda ke {{patientName}} dicabut",
        html: "<div><p>Halo {{caregiverName}},</p><p>{{patientName}} mencabut akses Anda ke informasi kesehatan mereka.</p><p>Jika ini tidak terduga, silakan hubungi mereka secara langsung.</p><p>Salam hangat,<br/>Tim Polaris</p></div>",
        text: "Halo {{caregiverName}},\n{{patientName}} mencabut akses Anda ke informasi kesehatan mereka.\nJika ini tidak terduga, silakan hubungi mereka secara langsung.\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} menyetujui permintaan akses pengelolaan Anda",
        html: '<div><p>Halo {{caregiverName}},</p><p>{{patientName}} menyetujui permintaan akses pengelolaan Anda. Anda sekarang dapat mengelola dokumen, pesan, dan tugas.</p><p><a href="{{supportWorkspaceUrl}}">Buka ruang kerja dukungan</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{caregiverName}},\n{{patientName}} menyetujui permintaan akses pengelolaan Anda. Anda sekarang dapat mengelola dokumen, pesan, dan tugas.\nBuka ruang kerja: {{supportWorkspaceUrl}}\n\nSalam hangat,\nTim Polaris",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} menolak permintaan akses pengelolaan Anda",
        html: '<div><p>Halo {{caregiverName}},</p><p>{{patientName}} menolak permintaan akses pengelolaan Anda. Anda tetap memiliki akses lihat-saja.</p><p><a href="{{supportWorkspaceUrl}}">Buka ruang kerja dukungan</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{caregiverName}},\n{{patientName}} menolak permintaan akses pengelolaan Anda. Anda tetap memiliki akses lihat-saja.\nBuka ruang kerja: {{supportWorkspaceUrl}}\n\nSalam hangat,\nTim Polaris",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} meminta akses pengelolaan",
        html: '<div><p>Halo {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) meminta akses tingkat pengelolaan untuk membantu memilah dokumen dan tugas.</p><p><a href="{{dashboardUrl}}">Tinjau permintaan</a></p><p>Jika Anda sudah merespons, Anda dapat mengabaikan email ini.</p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) meminta akses tingkat pengelolaan untuk membantu memilah dokumen dan tugas.\nTinjau permintaan: {{dashboardUrl}}\nJika Anda sudah merespons, Anda dapat mengabaikan email ini.\n\nSalam hangat,\nTim Polaris",
      },
      manage_access_request_decision: {
        subject: "Permintaan akses pengelolaan Anda telah {{decision}}",
        html: '<div><p>Halo {{caregiverName}},</p><p>Permintaan akses pengelolaan Anda untuk {{patientName}} telah {{decision}}.</p><p><a href="{{dashboardUrl}}">Buka ruang kerja</a></p><p>Salam hangat,<br/>Tim Polaris</p></div>',
        text: "Halo {{caregiverName}},\nPermintaan akses pengelolaan Anda untuk {{patientName}} telah {{decision}}.\nBuka ruang kerja: {{dashboardUrl}}\n\nSalam hangat,\nTim Polaris",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "Email",
      passwordLabel: "Kata Sandi",
      nameLabel: "Nama Lengkap",
      newPasswordLabel: "Kata Sandi Baru",
      confirmPasswordLabel: "Konfirmasi Kata Sandi Baru",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "Masukkan kata sandi Anda",
      namePlaceholder: "Masukkan nama lengkap Anda",
      forgotPasswordLink: "Lupa kata sandi?",
      backToSignIn: "Kembali ke Halaman Masuk",
      orContinue: "Atau lanjutkan dengan",
      socialLoginWith: "Lanjutkan dengan {provider}",
      sessionExpired:
        "Demi keamanan, sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.",
    },
    signIn: {
      title: "Selamat Datang Kembali",
      description: "Masuk untuk melanjutkan perjalanan kesehatan Anda.",
      button: "Masuk",
      buttonLoading: "Masuk…",
      noAccount: "Belum punya akun?",
      noAccountCta: "Buat sekarang",
    },
    signUp: {
      title: "Buat Akun Anda",
      description:
        "Bergabunglah dengan komunitas kami untuk mendapatkan wawasan dan dukungan kesehatan yang personal. Gratis untuk memulai.",
      roleLegend: "Apa peran utama Anda dalam perjalanan ini?",
      roleHelper:
        "Ini membantu kami mempersonalisasi pengalaman Anda. 'Pendamping' mencakup keluarga, teman, dan siapa pun yang membantu perawatan.",
      roles: {
        patient: {
          label: "Saya Pasien atau Keluarga",
          description:
            "Saya menjalani perjalanan kesehatan ini untuk diri sendiri atau orang terkasih.",
        },
        caregiver_support: {
          label: "Saya Anggota Tim Pendamping",
          description: "Saya hadir untuk merawat dan mendukung seseorang.",
        },
      },
      button: "Buat Akun",
      buttonLoading: "Membuat Akun…",
      terms: {
        template:
          "Dengan melanjutkan, Anda menyetujui {terms} dan {privacy} kami.",
        agreement:
          "Saya telah membaca dan menyetujui {terms} serta {privacy}, dan mengakui {medicalDisclaimer}.",
        termsLabel: "Ketentuan Layanan",
        privacyLabel: "Kebijakan Privasi",
        medicalDisclaimerLabel: "Sangkalan Medis",
      },
      hasAccount: "Sudah punya akun?",
      hasAccountCta: "Masuk di sini",
    },
    forgotPassword: {
      title: "Lupa Kata Sandi?",
      description:
        "Tidak masalah. Masukkan alamat email Anda di bawah ini dan kami akan mengirimkan tautan untuk meresetnya.",
      placeholder: "Masukkan alamat email Anda",
      button: "Kirim Tautan Reset",
      buttonLoading: "Mengirim…",
      successToast: "Tautan reset kata sandi telah dikirim ke email Anda!",
    },
    resetPassword: {
      title: "Atur Kata Sandi Baru",
      description:
        "Buat kata sandi baru yang kuat untuk akun Anda. Minimal 8 karakter.",
      emailLabel: "Alamat email",
      button: "Reset Kata Sandi",
      buttonLoading: "Mereset…",
      successToast: "Kata sandi berhasil direset! Silakan masuk kembali.",
    },
    betterError: {
      metaTitle: "Kesalahan Autentikasi",
      title: "Kesalahan Autentikasi",
      descriptionFallback:
        "Kami mengalami masalah saat memproses permintaan Anda. Silakan coba lagi atau hubungi pemilik aplikasi jika masalah berlanjut.",
      actions: {
        signIn: "Ke halaman masuk",
        goHome: "Kembali ke beranda",
      },
      errorCodeTemplate: "Kode kesalahan: {code}",
    },
    completeProfile: {
      titleTemplate: "Selamat datang, {name}! Mari lengkapi profil Anda.",
      title: "Selamat datang! Mari siapkan profil Anda.",
      description:
        "Beberapa detail lagi akan membantu kami menyesuaikan pengalaman dan menghubungkan Anda dengan sumber daya yang tepat.",
      roleLegend: "Apa peran utama Anda?",
      roleHelper:
        "Ini membantu kami memahami bagaimana Anda akan menggunakan Polaris. Anda bisa mengubahnya nanti.",
      button: "Lengkapi Profil",
      buttonLoading: "Menyimpan…",
      errors: {
        agreementRequired: "Anda harus menyetujui syarat dan ketentuan.",
        saveFailed: "Kami belum dapat menyimpan peran Anda. Silakan coba lagi.",
      },
    },
    errors: {
      invalidFormData: "Data formulir tidak valid.",
      verifyEmailBeforeSignIn:
        "Harap verifikasi alamat email Anda sebelum masuk.",
      resendEmail: "Kirim ulang email",
      signInFailed: "Gagal masuk.",
      invalidLoginMethod: "Metode masuk tidak valid.",
      unexpectedError: "Terjadi kesalahan yang tidak terduga.",
      signUpSuccessful:
        "Pendaftaran berhasil! Silakan cek email Anda untuk tautan verifikasi.",
      didntReceiveIt: "Tidak menerimanya?",
    },
    pageTitles: {
      signIn: "Masuk",
      signUp: "Daftar",
    },
    resendVerification: {
      title: "Kirim Ulang Email Verifikasi",
      description:
        "Masukkan email Anda untuk menerima tautan verifikasi yang baru.",
      emailLabel: "Alamat email",
      emailPlaceholder: "email@example.com",
      submit: "Kirim email verifikasi",
      submitting: "Mengirim…",
      tipsTitle: "Belum menerima email?",
      tips: [
        "Periksa folder spam atau sampah",
        "Pastikan email yang dimasukkan sudah benar",
        "Tunggu beberapa menit hingga email masuk",
      ],
      alreadyVerified: "Sudah terverifikasi?",
      signInCta: "Masuk",
      success:
        "Email verifikasi terkirim! Periksa kotak masuk dan folder spam Anda.",
      invalidEmail: "Masukkan alamat email yang valid",
      failedToSend: "Gagal mengirim email verifikasi. Silakan coba lagi.",
    },
  },
  notFound: {
    title: "Tidak ditemukan",
    message: "Ups! Kami tidak dapat menemukan halaman itu.",
    content: "Tidak ditemukan",
    detail:
      "Sepertinya halaman yang Anda cari tidak ada atau mungkin telah dipindahkan. Mari kita kembalikan Anda ke jalur yang benar.",
    pageNotFoundDetail: "Halaman yang diminta tidak dapat ditemukan.",
  },
  errors: {
    unexpected: "Terjadi kesalahan yang tidak terduga.",
    notFound404: "404 Tidak ditemukan",
    error: "Kesalahan",
    generic: "Terjadi kesalahan",
    operationFailed: "Operasi gagal",
    serverConfiguration: "Kesalahan konfigurasi server. Silakan coba lagi.",
    boundary: {
      title: "Ups! Terjadi kesalahan",
      notFoundTitle: "Halaman tidak ditemukan.",
      unexpectedDetail:
        "Terjadi kesalahan yang tidak terduga. Silakan coba lagi.",
      stackTrace: "Jejak stack",
    },
  },
  validation: {
    password: {
      required: "Kata sandi wajib diisi.",
      minLength: "Kata sandi harus minimal 8 karakter.",
      maxLength: "Kata sandi harus kurang dari 32 karakter.",
    },
    name: {
      required: "Nama wajib diisi.",
      minLength: "Nama harus minimal 3 karakter.",
    },
    adminName: {
      minLength: "Nama harus minimal 2 karakter.",
      maxLength: "Nama harus kurang dari 120 karakter.",
    },
    email: {
      required: "Email wajib diisi.",
      tooLong: "Email harus kurang dari 190 karakter.",
      invalid: "Alamat email tidak valid.",
    },
    token: {
      required: "Token wajib diisi.",
    },
    agreement: {
      required: "Anda harus menyetujui syarat dan ketentuan.",
    },
    auth: {
      invalidProvider: "Penyedia login yang ditentukan tidak valid.",
      passwordConfirmationMismatch:
        "Kata sandi baru dan konfirmasi kata sandi tidak cocok.",
    },
    todos: {
      titleRequired: "Judul tugas wajib diisi.",
      titleMinLength: "Judul tugas harus minimal 10 karakter.",
      titleMaxLength: "Judul tugas harus kurang dari 255 karakter.",
      patientIdRequired: "ID pasien yang valid diperlukan.",
      dueDateFuture: "Tanggal jatuh tempo harus di masa depan.",
    },
    patientInsights: {
      numberInvalid: "Masukkan angka yang valid.",
      valueRequired: "Nilai wajib diisi.",
      unitRequired: "Satuan wajib diisi untuk hasil numerik.",
      valueTooLong: "Nilai terlalu panjang (maksimal 500 karakter).",
      observationDateRequired: "Tanggal observasi wajib diisi.",
      dateInvalid: "Masukkan tanggal yang valid.",
      biomarkerNameRequired: "Masukkan nama biomarker.",
      biomarkerNameTooLong: "Nama biomarker terlalu panjang.",
      unitTooLong: "Satuan harus 24 karakter atau kurang.",
      minCannotExceedMax: "Minimum tidak boleh melebihi maksimum.",
      categoryRequired: "Pilih kategori.",
      categoryTooLong: "Kategori terlalu panjang.",
      symptomTooLong: "Jaga nama gejala tetap singkat.",
      severityInvalid: "Pilih tingkat keparahan.",
      noteTooLong: "Jaga catatan di bawah 2000 karakter.",
      noteOrSymptomRequired: "Tambahkan catatan atau gejala untuk dicatat.",
      idRequired: "ID wajib diisi.",
      eventTypeInvalid: "Pilih jenis peristiwa yang valid.",
      titleRequired: "Judul wajib diisi.",
      titleTooLong: "Judul terlalu panjang (maksimal 200 karakter).",
      descriptionTooLong: "Deskripsi terlalu panjang (maksimal 1000 karakter).",
    },
    adminPatients: {
      patientNameRequired: "Nama pasien wajib diisi.",
      patientRequired: "Pasien wajib diisi.",
      patientIdRequired: "ID pasien wajib diisi.",
      supportConnectionRequired: "Koneksi dukungan wajib diisi.",
      relationshipIdRequired: "ID hubungan wajib diisi.",
      keepUnder190: "Jaga ini di bawah 190 karakter.",
      languageTooLong: "Bahasa harus kurang dari 80 karakter.",
      dateFormatYyyyMmDd: "Gunakan format YYYY-MM-DD.",
      permissionLevelRequired: "Pilih tingkat izin.",
      relationshipTooLong: "Hubungan harus kurang dari 120 karakter.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Nama pendamping wajib diisi.",
      caregiverRequired: "Pendamping wajib diisi.",
      caregiverIdRequired: "ID pendamping wajib diisi.",
      connectionRequired: "Koneksi wajib diisi.",
      relationshipIdRequired: "ID koneksi wajib diisi.",
      roleRequired: "Pilih peran.",
      permissionLevelRequired: "Pilih tingkat izin.",
      relationshipTooLong: "Hubungan harus kurang dari 120 karakter.",
    },
    adminUsers: {
      userIdRequired: "ID pengguna wajib diisi.",
      amountRequired: "Jumlah wajib diisi.",
      amountInvalid: "Masukkan bilangan bulat.",
      amountCannotBeZero: "Jumlah tidak boleh nol.",
      amountTooLarge: "Jumlah terlalu besar.",
      reasonRequired: "Alasan wajib diisi.",
      reasonTooLong: "Alasan harus kurang dari 190 karakter.",
    },
    file: {
      required: "File wajib diisi.",
    },
  },
  todos: {
    title: "Daftar Tugas",
    addTask: "Tambah Tugas",
    viewAllTasks: "Lihat semua tugas",
    createTaskTitle: "Buat Tugas Baru",
    createTaskDescription:
      "Tambahkan tugas baru dengan detail, prioritas, dan tanggal jatuh tempo.",
    assignedPatientRequired:
      "Anda perlu pasien yang ditugaskan untuk membuat tugas.",
    summary: {
      caughtUp: "Semua tugas sudah selesai.",
      pendingTemplate: "Tugas terbuka: {pending}",
      pendingOverdueTemplate: "Terbuka: {pending} · Terlambat: {overdue}",
    },
    emptyState: {
      title: "Belum ada tugas",
      description:
        "Tambahkan tugas untuk mulai melacak rencana perawatan Anda.",
    },
    noTasksFound: "Tidak ada tugas ditemukan",
    noTasksFoundDetail: "Coba sesuaikan filter Anda atau buat tugas baru.",
    filters: {
      allTasks: "Semua Tugas",
      overdue: "Terlewat Tenggat",
      dueToday: "Tenggat Hari Ini",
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
      patient: "Pasien",
      selectPatient: "Pilih pasien",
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
      addingTask: "Menambahkan…",
    },
    item: {
      overdueBy: "Terlewat",
      due: "Jatuh tempo",
      overdueByTemplate: "Terlambat {distance}",
      dueToday: "Jatuh tempo hari ini",
      dueTemplate: "Jatuh tempo {distance}",
    },
    errors: {
      patientRequired: "Pasien wajib diisi.",
      todoNotFound: "Tugas tidak ditemukan.",
      accessDenied: "Akses ditolak.",
    },
    apiErrors: {
      todoIdRequired: "ID tugas wajib diisi.",
    },
  },
  userNav: idUserNav,
  admin: {
    nav: {
      dashboard: "Beranda",
      auditLog: "Log Audit",
      users: "Pengguna",
      patients: "Pasien",
      caregivers: "Pendamping",
      systemSettings: "Pengaturan Sistem",
      operations: "Operasi",
      roles: "Peran",
      permissions: "Izin",
      settings: "Pengaturan",
      cache: "Manajemen Cache",
    },
    operations: {
      activeJobs: "Pekerjaan aktif",
      pendingDispatches: "Pengiriman tertunda",
      failedJobs: "Pekerjaan gagal",
      pendingEmails: "Email tertunda",
      deadLetters: "Pesan gagal permanen",
      activeRuns: "Proses aktif",
      releaseState: "Status rilis",
      unavailable: "Tidak tersedia",
    },
    userMenu: {
      accountSettings: "Pengaturan Akun",
      logout: "Keluar",
      avatarAlt: "Avatar pengguna",
    },
    cache: {
      description: "Kelola dan pantau kinerja serta penyimpanan cache LLM",
      actions: {
        refresh: "Segarkan",
        clearExpired: "Hapus kedaluwarsa",
        clearAll: "Hapus semua",
      },
      dialogs: {
        clearExpired: {
          title: "Hapus entri kedaluwarsa?",
          description:
            "Menghapus baris cache yang sudah melewati waktu kedaluwarsanya.",
        },
        clearAll: {
          title: "Hapus semua entri cache?",
          description:
            "Menghapus semua entri cache LLM. Ini dapat meningkatkan latensi dan biaya sampai cache terisi kembali.",
        },
        clearNamespace: {
          title: "Hapus namespace?",
          descriptionTemplate:
            "Ini akan menghapus semua entri cache dalam {namespace}.",
        },
      },
      metrics: {
        namespaces: "Namespace",
        totalEntries: "Total entri",
        expiredEntries: "Entri kedaluwarsa",
        totalSize: "Total ukuran",
      },
      table: {
        title: "Namespace cache",
        headers: {
          namespace: "Namespace",
          entries: "Entri",
          expired: "Kedaluwarsa",
          size: "Ukuran",
          lastUpdated: "Terakhir diperbarui",
          nextExpiry: "Kedaluwarsa berikutnya",
          actions: "Aksi",
        },
        empty: "Tidak ada entri cache yang ditemukan.",
      },
    },
    patients: {
      pageTitle: "Pasien",
      activeRecordsTemplate: {
        singular: "1 catatan aktif.",
        pluralTemplate: "{count} catatan aktif.",
      },
      toasts: {
        deleted: "Pasien dihapus.",
        deleteFailed: "Tidak dapat menghapus pasien.",
      },
      apiErrors: {
        "email-already-exists": "Pengguna dengan email tersebut sudah ada.",
        "email-already-in-use":
          "Email tersebut sudah digunakan oleh pengguna lain.",
        "patient-delete-failed":
          "Gagal menghapus pasien. Silakan coba lagi atau hubungi dukungan.",
        "patient-load-failed":
          "Tidak dapat memuat detail pasien. Silakan coba lagi.",
        "patient-not-found": "Pasien tidak ditemukan.",
        "support-email-required": "Email pendamping wajib diisi.",
        "support-email-not-caregiver":
          "Email tersebut milik akun non-pendamping.",
        "support-member-create-failed": "Tidak dapat membuat pendamping.",
        "support-connection-already-exists":
          "Pendamping ini sudah memiliki koneksi.",
        "support-connection-load-failed":
          "Tidak dapat memuat koneksi dukungan.",
        "support-connection-not-found": "Koneksi dukungan tidak ditemukan.",
      },
      detail: {
        joinedTemplate: "Bergabung {relative}",
        lastUpdatedTemplate: "Terakhir diperbarui {relative}",
        supportTeamDescription: "Kelola akses dan undangan pendamping.",
        supportTeamEmpty: "Belum ada anggota pendukung.",
        deleteRecord: "Hapus catatan pasien",
      },
      create: {
        title: "Pasien baru",
        description: "Buat catatan pasien baru",
        addPatient: "Tambah pasien",
        fullName: "Nama lengkap",
        email: "Email",
        preferredName: "Nama panggilan",
        preferredLanguage: "Bahasa pilihan",
        primaryDiagnosis: "Diagnosis utama",
        diagnosisStage: "Stadium diagnosis",
        careFacility: "Fasilitas perawatan",
        oncologyLead: "Dokter onkologi penanggung jawab",
        dateOfBirth: "Tanggal lahir",
        cancel: "Batal",
        create: "Buat pasien",
        creating: "Membuat pasien…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Opsional",
        },
        toasts: {
          added: "Pasien ditambahkan.",
          saveFailed: "Tidak dapat menyimpan pasien.",
        },
      },
      edit: {
        trigger: "Edit profil",
        title: "Edit pasien",
        description:
          "Perbarui detail pasien. Perubahan akan segera terlihat oleh pendamping mereka.",
        save: "Simpan perubahan",
        saving: "Menyimpan…",
        toasts: {
          updated: "Pasien diperbarui.",
          updateFailed: "Tidak dapat memperbarui pasien.",
        },
      },
      table: {
        emptyMessage: "Belum ada pasien.",
        notAvailable: "—",
        search: {
          placeholder: "Cari berdasarkan nama atau email",
          ariaLabel: "Cari pasien",
          clearFilterAriaLabel: "Hapus filter",
        },
        columns: {
          patient: "Pasien",
          diagnosis: "Diagnosis",
          supportTeam: "Pendamping",
          createdAt: "Dibuat",
          preferredTemplate: "Nama panggilan: {name}",
        },
        supportTeam: {
          activeTemplate: "Aktif: {count}",
          pendingTemplate: "Menunggu: {count}",
        },
        actions: {
          open: "Buka",
          remove: "Hapus",
        },
        deleteDialog: {
          title: "Hapus data pasien?",
          description:
            "Ini akan menghapus pasien, dokumen mereka, dan koneksi dukungan. Tindakan ini tidak dapat dibatalkan.",
          cancel: "Batal",
          confirm: "Hapus",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "Anggota pendukung",
            relationship: "Hubungan",
            permissions: "Izin",
            status: "Status",
            invited: "Diundang",
            actions: "Aksi",
          },
          fallbackSupportMember: "Anggota pendukung",
        },
        removeDialog: {
          title: "Hapus anggota pendukung?",
          description: "Mereka akan langsung kehilangan akses ke pasien ini.",
        },
        toasts: {
          removed: "Anggota pendukung dihapus.",
          removeFailed: "Tidak dapat menghapus anggota.",
        },
        add: {
          trigger: "Tambah anggota pendukung",
          title: "Undang pendamping",
          description:
            "Hubungkan pendamping, anggota keluarga, atau klinisi ke pasien ini.",
          fields: {
            relationship: "Hubungan (opsional)",
            permissions: "Izin",
            status: "Status",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "mis. Saudara perempuan, Onkolog",
            accessLevel: "Pilih tingkat",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Hanya lihat",
            edit: "Dapat mengelola",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dicabut",
          },
          actions: {
            invite: "Undang pendukung",
            inviting: "Mengundang…",
          },
          toasts: {
            added: "Anggota pendukung ditambahkan.",
            addFailed: "Tidak dapat menambahkan anggota pendukung.",
          },
        },
        edit: {
          title: "Edit akses",
          descriptionTemplate: "Sesuaikan izin atau status untuk {name}.",
          supportMemberFallback: "anggota pendukung",
          fields: {
            relationship: "Hubungan (opsional)",
            permissions: "Izin",
            status: "Status",
          },
          placeholders: {
            relationship: "mis. Saudara perempuan",
            accessLevel: "Pilih tingkat",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Hanya lihat",
            edit: "Dapat mengelola",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dicabut",
          },
          actions: {
            save: "Simpan",
            saving: "Menyimpan…",
          },
          toasts: {
            updated: "Anggota pendukung diperbarui.",
            updateFailed: "Tidak dapat memperbarui anggota pendukung.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "Pendamping",
      professional: "Profesional",
      professionalBadge: "Pro",
      notProfessional: "Bukan Profesional",
      activeRecordsTemplate: {
        singular: "1 pendamping.",
        pluralTemplate: "{count} pendamping.",
      },
      toasts: {
        deleted: "Pendamping dihapus.",
        deleteFailed: "Tidak dapat menghapus pendamping.",
      },
      apiErrors: {
        "email-already-exists": "Pengguna dengan email tersebut sudah ada.",
        "email-already-in-use":
          "Pengguna lain sudah menggunakan email tersebut.",
        "invalid-role": "Pilih peran pendamping yang valid.",
        "caregiver-delete-failed":
          "Gagal menghapus pendamping. Silakan coba lagi atau hubungi dukungan.",
        "caregiver-load-failed":
          "Tidak dapat memuat detail pendamping. Silakan coba lagi.",
        "caregiver-not-found": "Pendamping tidak ditemukan.",
        "patient-email-required": "Email pasien wajib diisi.",
        "patient-not-found": "Pasien tidak ditemukan.",
        "patient-email-not-patient": "Email tersebut milik akun non-pasien.",
        "connection-already-exists":
          "Pendamping ini sudah terhubung dengan pasien tersebut.",
        "connection-load-failed": "Tidak dapat memuat koneksi pasien.",
        "connection-not-found": "Koneksi pasien tidak ditemukan.",
      },
      detail: {
        joinedTemplate: "Bergabung {relative}",
        lastUpdatedTemplate: "Terakhir diperbarui {relative}",
        roleLabel: "Peran",
        professionalLabel: "Keanggotaan",
        professionalGrantedByTemplate: "Diberikan oleh {name} pada {date}",
        statusLabel: "Status",
        statusActive: "Aktif",
        statusBanned: "Diblokir",
        patientsDescription:
          "Kelola pasien mana yang dapat diakses pendamping ini.",
        patientsEmpty: "Belum ada pasien yang terhubung.",
        deleteAccount: "Hapus akun pendamping",
      },
      create: {
        title: "Pendamping baru",
        description: "Buat akun pendamping baru",
        addCaregiver: "Tambah pendamping",
        fullName: "Nama lengkap",
        email: "Email",
        role: "Peran",
        create: "Buat pendamping",
        creating: "Membuat pendamping…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "Pilih peran",
        },
        toasts: {
          added: "Pendamping ditambahkan.",
          saveFailed: "Tidak dapat menyimpan pendamping.",
        },
      },
      edit: {
        trigger: "Edit profil",
        title: "Edit pendamping",
        description:
          "Perbarui detail pendamping. Perubahan berlaku untuk semua pasien yang terhubung.",
        professionalMembership: "Keanggotaan profesional",
        professionalMembershipDescription:
          "Berikan akses ke alat profesional eksklusif (Ekspor HIS/EMR dan Laporan Edukasi Pasien).",
        save: "Simpan perubahan",
        saving: "Menyimpan…",
        toasts: {
          updated: "Pendamping diperbarui.",
          updateFailed: "Tidak dapat memperbarui pendamping.",
        },
      },
      table: {
        emptyMessage: "Belum ada pendamping.",
        notAvailable: "—",
        search: {
          placeholder: "Cari berdasarkan nama atau email",
          ariaLabel: "Cari pendamping",
          clearFilterAriaLabel: "Hapus filter",
        },
        columns: {
          caregiver: "Pendamping",
          professional: "Profesional",
          patients: "Pasien",
          createdAt: "Dibuat",
        },
        filters: {
          professional: "Profesional",
          professionalBadge: "Pro",
          notProfessional: "Bukan Profesional",
        },
        patients: {
          activeTemplate: "Aktif: {count}",
          pendingTemplate: "Menunggu: {count}",
        },
        actions: {
          open: "Buka",
          remove: "Hapus",
        },
        membershipDialog: {
          title: "Cabut keanggotaan profesional?",
          description:
            "Pendamping ini akan kehilangan akses ke alat khusus profesional. Data pasien yang sudah ada tetap tidak berubah.",
          confirm: "Cabut keanggotaan",
        },
        deleteDialog: {
          title: "Hapus akun pendamping?",
          description:
            "Ini akan menghapus pendamping dan koneksi pasien mereka. Tindakan ini tidak dapat dibatalkan.",
          cancel: "Batal",
          confirm: "Hapus",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Pasien",
            relationship: "Hubungan",
            permissions: "Izin",
            status: "Status",
            invited: "Diundang",
            actions: "Tindakan",
          },
        },
        removeDialog: {
          title: "Hapus koneksi pasien?",
          description: "Mereka akan segera kehilangan akses ke pasien ini.",
        },
        toasts: {
          removed: "Koneksi pasien dihapus.",
          removeFailed: "Tidak dapat menghapus koneksi.",
        },
        add: {
          trigger: "Tambah pasien",
          title: "Hubungkan pasien",
          description: "Berikan pendamping ini akses ke ruang kerja pasien.",
          fields: {
            relationship: "Hubungan (opsional)",
            permissions: "Izin",
            status: "Status",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "mis. Pendamping utama",
            accessLevel: "Pilih tingkat",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Hanya lihat",
            edit: "Dapat mengelola",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dicabut",
          },
          actions: {
            connect: "Hubungkan pasien",
            connecting: "Menghubungkan…",
          },
          toasts: {
            added: "Pasien terhubung.",
            addFailed: "Tidak dapat menghubungkan pasien.",
          },
        },
        edit: {
          title: "Edit akses",
          descriptionTemplate: "Sesuaikan izin atau status untuk {name}.",
          fields: {
            relationship: "Hubungan (opsional)",
            permissions: "Izin",
            status: "Status",
          },
          placeholders: {
            relationship: "mis. Pendamping utama",
            accessLevel: "Pilih tingkat",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Hanya lihat",
            edit: "Dapat mengelola",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dicabut",
          },
          actions: {
            save: "Simpan",
            saving: "Menyimpan…",
          },
          toasts: {
            updated: "Koneksi diperbarui.",
            updateFailed: "Tidak dapat memperbarui koneksi.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "Tidak ada pengguna ditemukan.",
        selection: {
          selectAllAria: "Pilih semua",
          selectRowAria: "Pilih baris",
        },
        search: {
          placeholder: "Cari berdasarkan nama",
          ariaLabel: "Cari berdasarkan nama",
          clearFilterAriaLabel: "Hapus filter",
        },
        actions: {
          adjustCredits: "Sesuaikan kredit",
        },
        columns: {
          user: "Pengguna",
          id: "ID",
          role: "Peran",
          proxyOwner: "Pemilik Kuasa",
          proxyStatus: "Status Kuasa",
          status: "Status",
          emailVerified: "Email Terverifikasi",
          createdAt: "Dibuat Pada",
          credits: "Kredit",
          rowActions: "Tindakan",
        },
        roles: {
          admin: "Admin",
          user: "Pengguna",
        },
        status: {
          active: "Aktif",
          banned: "Diblokir",
        },
        proxy: {
          badge: "Kuasa",
          ownerLabel: "Pemilik",
          noOwner: "Tidak ada pemilik",
          status: {
            proxy: "Kuasa",
            regular: "Reguler",
          },
        },
        emailVerified: {
          verified: "Terverifikasi",
          notVerified: "Belum Terverifikasi",
        },
        reservedTemplate: "{count} dicadangkan",
        deleteDialog: {
          title: "Apakah Anda benar-benar yakin?",
          descriptionTemplate:
            "Tindakan ini tidak dapat dibatalkan. Ini akan menghapus secara permanen {count} pengguna terpilih{suffix}.",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "Sesuaikan kredit untuk {name}",
          description:
            "Tambah atau kurangi kredit yang dibeli. Ini tidak mengubah kredit uji coba gratis.",
          currentBalance: "Saldo saat ini",
          reservedTemplate: "{count} dicadangkan",
          amountLabel: "Jumlah penyesuaian",
          amountHelper:
            "Gunakan angka positif untuk menambah kredit, atau angka negatif untuk mengurangi.",
          reasonLabel: "Alasan",
          reasonPlaceholder: "mis. kredit kompensasi untuk gangguan layanan",
          submit: "Terapkan penyesuaian",
          submitting: "Menerapkan…",
        },
        toasts: {
          updated: "Kredit diperbarui.",
          updateFailed: "Tidak dapat memperbarui kredit.",
        },
        apiErrors: {
          forbidden: "Dilarang",
          userNotFound: "Pengguna tidak ditemukan.",
          insufficientBalance: "Kredit tidak cukup untuk dikurangi.",
          unknown: "Terjadi kesalahan.",
        },
      },
    },
    dashboard: {
      metaTitle: "Beranda",
      breadcrumb: "Beranda",
      greetingTemplate: "👋 Hai, {name}",
      description:
        "Pantau akses platform dan operasi R&D terkelola dari satu ruang kerja.",
      sectionNavigationLabel: "Bagian dasbor",
      platformOverview: {
        title: "Ringkasan platform",
        description: "Kesehatan akun dan akses di seluruh Polaris.",
        totalAccounts: {
          title: "Total akun",
          helper: "Semua identitas Polaris yang terdaftar",
        },
        patientAccounts: {
          title: "Akun pasien",
          helper: "Identitas pasien dan pasien yang dikelola",
        },
        caregiverAccounts: {
          title: "Akun pendamping",
          helper: "Identitas pendamping pendukung dan klinis",
        },
        restrictedAccounts: {
          title: "Akun yang dibatasi",
          helper: "Akun yang memerlukan peninjauan akses",
        },
      },
      researchOperations: {
        title: "Operasi penelitian",
        description:
          "Beban kerja kampanye, persetujuan, ekspor, dan pembayaran.",
      },
      metrics: {
        totalCampaigns: {
          title: "Total kampanye",
          helper: "Program kontribusi R&D terpantau",
        },
        activeConsents: {
          title: "Persetujuan aktif",
          helper: "Persetujuan pasien di seluruh kampanye",
        },
        pendingExports: {
          title: "Ekspor tertunda",
          helper: "Tugas dalam antrean atau sedang diproses",
        },
        pendingPayouts: {
          title: "Pembayaran tertunda",
          helper: "Entri buku besar yang menunggu batch",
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
        statuses: {
          draft: "Draf",
          active: "Aktif",
          paused: "Dijeda",
          archived: "Diarsipkan",
          completed: "Selesai",
        },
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
        description: "Peristiwa kontribusi R&D terbaru",
        realtime: "Waktu nyata",
        empty: "Belum ada entri audit.",
        actorSystem: "Sistem",
        viewFullLog: "Lihat log audit lengkap",
      },
      exportJobs: {
        title: "Pekerjaan ekspor",
        description: "Ekspor kampanye yang diantrekan atau diproses",
        empty: "Tidak ada pekerjaan ekspor.",
        requestedByTemplate: "Diminta oleh {name}",
        created: "Dibuat",
        completed: "Selesai",
        notAvailable: "—",
        statuses: {
          pending: "Tertunda",
          processing: "Memproses",
          completed: "Selesai",
          failed: "Gagal",
        },
        errors: {
          export_section_required: "Minimal satu bagian ekspor harus dipilih.",
          consent_required:
            "Persetujuan pasien diperlukan sebelum mengekspor data kampanye.",
          unexpected_error: "Kesalahan tak terduga.",
        },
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
        statuses: {
          pending: "Tertunda",
          processing: "Memproses",
          completed: "Selesai",
          failed: "Gagal",
        },
      },
      confirmations: {
        cancel: "Batal",
        status: {
          title: "Ubah status kampanye?",
          description:
            "Ubah {campaign} menjadi {status}. Hal ini dapat memengaruhi pendaftaran dan operasi lanjutan.",
          confirm: "Ubah status",
        },
        payout: {
          title: "Antrekan pembayaran kampanye?",
          description:
            "Buat batch pembayaran untuk {campaign} yang berisi {count} hadiah tertunda.",
          confirm: "Antrekan pembayaran",
        },
        export: {
          title: "Minta ekspor data pasien?",
          description:
            "Ekspor dokumen, biomarker, dan data lini masa yang disetujui untuk {patient} dalam {campaign}.",
          confirm: "Minta ekspor",
        },
      },
      toasts: {
        statusUpdated: "Status kampanye diperbarui",
        statusUpdateFailed: "Gagal memperbarui status",
        payoutQueued: "Batch pembayaran diantrekan",
        payoutQueueFailed: "Gagal mengantrekan pembayaran",
        exportRequested: "Permintaan ekspor dikirim",
        exportRequestFailed: "Gagal meminta ekspor",
      },
      apiErrors: {
        forbidden: "Dilarang",
        missingIntent: "Intent tidak ditemukan.",
        campaignReferenceMissing: "Referensi kampanye tidak ada.",
        invalidCampaignStatus: "Status kampanye tidak valid.",
        campaignNotFound: "Kampanye tidak ditemukan.",
        statusRequired: "Status wajib diisi.",
        patientReferenceMissing: "Referensi pasien tidak ada.",
        patientConsentRequired:
          "Pasien tidak memiliki persetujuan aktif untuk kampanye ini.",
        noPendingRewards: "Tidak ada hadiah yang tertunda untuk kampanye ini.",
        unsupportedIntent: "Intent admin tidak didukung.",
        internalServerError: "Kesalahan server internal.",
      },
    },
    auditLog: {
      metaTitle: "Log Audit",
      breadcrumb: "Log Audit",
      title: "Log Audit",
      description:
        "Jejak audit lengkap untuk pemantauan kepatuhan dan keamanan",
      stats: {
        totalEntries: "Total entri",
        last24Hours: "24 jam terakhir",
        uniqueActors: "Aktor unik",
        uniquePatients: "Pasien unik",
      },
      export: {
        title: "Ekspor",
        fields: {
          format: "Format",
          actor: "Aktor",
          action: "Aksi",
          resourceType: "Jenis sumber daya",
          startDate: "Tanggal mulai",
          endDate: "Tanggal selesai",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Unduh ekspor",
      },
      common: {
        allActors: "Semua aktor",
        allActions: "Semua aksi",
        allResourceTypes: "Semua jenis",
      },
      filters: {
        title: "Filter",
        actor: "Aktor",
        action: "Aksi",
        resourceType: "Jenis sumber daya",
        patientId: "ID pasien",
        patientIdPlaceholder: "Masukkan ID pasien",
        clear: "Hapus filter",
      },
      entries: {
        titleTemplate: "Entri audit ({total} total)",
        empty: "Tidak ada entri audit yang cocok dengan filter Anda.",
        actorSystem: "Sistem",
        patientTemplate: "Pasien: {name} ({email})",
        resourceTemplate: "Sumber daya: {resourceId}",
        headers: {
          action: "Tindakan",
          actor: "Pelaku",
          patient: "Pasien",
          resource: "Sumber Daya",
          date: "Tanggal",
        },
      },
      relativeFallback: "baru saja",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Ruang Kerja Dukungan",
      subtitle: {
        caughtUp: "Semua sudah terkendali.",
        trackingTemplate: "Memantau {count} pasien yang perlu perhatian.",
      },
      welcomeTemplate: "Selamat datang kembali, {name}",
      welcomeFallbackName: "Tim Pengasuh",
      severities: {
        critical: "Kritis",
        high: "Prioritas Tinggi",
        medium: "Prioritas Sedang",
        low: "Prioritas Rendah",
      },
      sla: {
        overdue: "SLA Terlambat",
        due: "SLA jatuh tempo dalam {time}",
        remaining: "{time} tersisa",
      },
      stats: {
        patientsInView: {
          label: "Pasien ditampilkan",
          help: "Sesuai dengan filter Anda",
        },
        highPriority: {
          label: "Prioritas tinggi",
          help: "Peringatan tinggi atau kritis",
        },
        unreadMessages: {
          label: "Pesan belum dibaca",
          help: "Percakapan yang menunggu respons Anda",
        },
        pendingInvites: {
          label: "Undangan tertunda",
          help: "Perubahan akses untuk ditindaklanjuti",
        },
      },
      controls: {
        title: "Kontrol antrean",
        description:
          "Sesuaikan filter, cari pasien, dan segarkan tampilan Anda.",
        searchPlaceholder: "Cari pasien",
        searchAriaLabel: "Cari pasien",
        searchButton: "Cari",
        sortAriaLabel: "Urutkan antrean",
        sortPlaceholder: "Urutkan antrean",
        sortOptions: {
          attention: "Urutan bawaan",
          severity: "Tingkat keparahan tertinggi",
          unread: "Paling banyak belum dibaca",
          name: "Nama A–Z",
        },
        refresh: "Segarkan antrean",
        refreshing: "Menyegarkan…",
        configureAlerts: "Atur peringatan",
      },
      filters: {
        labels: {
          all: "Semua",
          unread: "Belum dibaca",
          high: "Prioritas Tinggi",
          "pending-invite": "Undangan Tertunda",
        },
        descriptions: {
          all: "Semua pasien yang saat ini memiliki sinyal perhatian terbuka.",
          unread: "Pasien dengan pesan dukungan yang belum dibaca.",
          high: "Hanya tampilkan peringatan tingkat tinggi/kritis.",
          "pending-invite":
            "Undangan yang belum diterima atau perubahan akses untuk ditindaklanjuti.",
        },
      },
      empty: {
        title: "Tidak ada pasien yang perlu perhatian",
        description:
          "Saat ada pesan, tugas, atau dokumen baru, item tersebut akan muncul di sini secara otomatis.",
      },
      pagination: {
        template: "Halaman {page} dari {totalPages} · {total} {unit}",
        unitSingular: "pasien",
        unitPlural: "pasien",
        previous: "Sebelumnya",
        next: "Berikutnya",
      },
      patientCard: {
        needsAttention: "Perlu perhatian",
        counts: {
          messages: "Pesan",
          tasks: "Tugas",
          documents: "Dokumen",
        },
        openWorkspace: "Buka ruang kerja",
        openWorkspaceAria: "Buka ruang kerja untuk {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Pesan belum dibaca",
          singular: "1 pesan belum dibaca",
          pluralTemplate: "{count} pesan belum dibaca",
        },
        overdue_todo: {
          label: "Tugas terlambat",
          singular: "1 tugas terlambat",
          pluralTemplate: "{count} tugas terlambat",
        },
        due_soon_todo: {
          label: "Tugas segera jatuh tempo",
          singular: "1 tugas segera jatuh tempo",
          pluralTemplate: "{count} tugas segera jatuh tempo",
        },
        new_document: {
          label: "Dokumen baru",
          singular: "1 dokumen baru",
          pluralTemplate: "{count} dokumen baru",
        },
        manual_review: {
          label: "Tinjauan manual",
        },
        pending_invite: {
          label: "Undangan tertunda",
        },
        guideline_alert: {
          label: "Peringatan interpretasi pedoman",
        },
        compliance_audit: {
          label: "Audit kepatuhan",
        },
      },
      attentionReasons: {
        unread_message: "Pesan belum dibaca",
        overdue_todo: "Tugas terlambat",
        due_soon_todo: "Tugas segera jatuh tempo",
        new_document: "Dokumen baru",
        manual_review: "Tinjauan manual",
        pending_invite: "Undangan tertunda",
        guideline_alert: "Peringatan interpretasi pedoman",
        compliance_audit: "Audit kepatuhan",
      },
      attentionReasonDescriptions: {
        unread_message:
          "Pasien atau pengasuh mengirim pesan baru yang belum ditinjau.",
        overdue_todo:
          "Tugas dukungan yang ditetapkan untuk pasien ini sudah melewati tenggat.",
        due_soon_todo: "Tugas akan jatuh tempo dalam 48 jam.",
        new_document:
          "Dokumen yang baru diunggah memerlukan peninjauan atau persetujuan ekstraksi.",
        manual_review:
          "Administrator atau proses otomatis menandai pasien ini untuk peninjauan manual.",
        pending_invite:
          "Undangan belum diterima dan mendekati masa kedaluwarsa.",
        guideline_alert:
          "Temuan pedoman atau opini kedua memerlukan perhatian.",
        compliance_audit:
          "Kepatuhan atau keamanan menandai aktivitas tidak biasa yang harus diselidiki.",
      },
    },
    layout: {
      metaTitle: "Ruang Kerja Pasien",
      backToPatients: "Kembali ke pasien",
      overviewDescription:
        "Gambaran ruang kerja dan pusat kolaborasi untuk pasien ini.",
      fallbackPatientName: "Pasien",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Nama pilihan",
      preferredNameFallback: "Belum diatur",
      signedInAsLabel: "Masuk sebagai",
      signedInAsFallback: "Tim Pengasuh",
      primaryDiagnosisLabel: "Diagnosis utama",
      primaryDiagnosisFallback: "Tidak tercatat",
      contextPrompt: "Butuh konteks lebih lanjut?",
      manageSupportTeam: "Kelola tim pengasuh",
      shortcuts: {
        title: "Pintasan ruang kerja",
        description: "Langsung menuju tab dan alat yang sering digunakan.",
      },
      categories: {
        overview: "Ringkasan",
        care: "Koordinasi Perawatan",
        clinical: "Analisis Klinis",
        aiTools: "Kecerdasan AI",
        settings: "Pengaturan",
        navigation: "Menu Ruang Kerja",
        patientWorkspace: "Ruang Kerja Pasien",
      },
      tabs: {
        summary: "Ringkasan",
        documents: "Dokumen",
        messages: "Pesan",
        tasks: "Tugas",
        access: "Akses",
        "research-contribution": "Kontribusi penelitian",
        guidelines: "Interpretasi Pedoman",
        trials: "Uji Klinis",
        biomarkers: "Biomarker",
        timeline: "Linimasa",
        assistant: "Asisten AI",
        "self-reports": "Laporan Mandiri",
        "deep-search": "Pencarian Mendalam",
        "second-opinion": "Opini Kedua",
        "molecular-tumor-board": "Interpretasi Patologi Molekuler",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Interpretasi Patologi Molekuler",
      cardDescription: "Tinjau interpretasi patologi molekuler pasien.",
      viewOnlyTitle: "Akses Hanya Lihat",
      viewOnlyDescription:
        "Anda memiliki akses hanya baca ke interpretasi patologi molekuler pasien ini. Anda tidak dapat membuat atau memperbarui laporan.",
      sourcesTitle: "Laporan yang diperlukan",
      sourcesDescription:
        "Laporan-laporan ini harus tersedia (dan diekstraksi) sebelum interpretasi dapat dibuat.",
      historyTitle: "Riwayat",
      historyDescription: "Interpretasi patologi molekuler sebelumnya.",
      empty: "Belum ada interpretasi patologi molekuler.",
      reportTitle: "Laporan",
      reportDescription:
        "Lihat status dan hasil interpretasi dari analisis patologi molekuler terbaru.",
    },
    assistant: {
      bannerTitle: "Percakapan Asisten AI Pasien (Baca Saja)",
      bannerDescription:
        "Anda sedang melihat riwayat percakapan asisten AI pasien. Tim pengasuh tidak dapat mengirim pesan atas nama pasien.",
      cardTitle: "Asisten AI",
      cardDescription: "Lihat percakapan pasien dengan asisten AI.",
      empty: "Pasien belum memulai percakapan dengan asisten AI.",
      sidebarTitle: "Percakapan",
      threadFallbackTitle: "Percakapan tanpa judul",
      startedTemplate: "Dimulai {distance} lalu",
      selectThread: "Pilih percakapan untuk melihat pesan",
      noMessages: "Belum ada pesan di percakapan ini.",
      readOnlyNote:
        "Ini adalah tampilan baca-saja dari percakapan pasien. Tim pengasuh tidak dapat mengirim pesan di percakapan ini.",
    },
    messages: {
      noThreadTitle: "Percakapan Pesan",
      noThreadDescription:
        "Belum ada percakapan dengan pasien ini. Percakapan akan dimulai saat Anda mengirim pesan pertama.",
      conversationTitleTemplate: "Percakapan dengan {name}",
      unreadBadgeTemplate: "{count} belum dibaca",
      emptyState: "Belum ada pesan. Mulai percakapan di bawah.",
      senderLabels: {
        patient: "Pasien",
        you: "Anda",
      },
      statusLabels: {
        sending: "Mengirim",
        read: "Dibaca",
        sent: "Terkirim",
        delivered: "Tersampaikan",
      },
      statusAriaTemplate: "Pesan {status}",
      errors: {
        "patient-id-required": "ID pasien wajib diisi.",
        "invalid-request": "Permintaan tidak valid",
        "content-required": "Pesan tidak boleh kosong",
        "send-failed": "Gagal mengirim pesan",
        "invalid-action": "Aksi tidak valid",
        "manage-required": "Izin tidak mencukupi. Akses kelola diperlukan.",
      },
      selectThreadPrompt: "Pilih percakapan untuk melihat pesan",
      quickRepliesLabel: "Balasan Cepat:",
      quickRepliesPlaceholder: "Pilih templat",
      textareaPlaceholder: "Tulis pesan Anda…",
      send: "Kirim",
      sending: "Mengirim…",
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
            "Terima kasih telah membagikan informasi ini. Saya akan meninjaunya dan segera menghubungi Anda kembali.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "tidak diketahui",
        recently: "baru saja",
      },
      threadStartedTemplate: "Dimulai {distance} lalu",
      noConversationSelected: "Pilih percakapan untuk melihat pesan",
    },
    guidelines: {
      viewOnlyTitle: "Akses Hanya Lihat",
      viewOnlyDescription:
        "Anda memiliki akses baca-saja ke interpretasi pedoman pasien ini. Anda tidak dapat menjalankan analisis baru atau memilih interpretasi pedoman.",
      cardTitle: "Analisis Interpretasi Pedoman NCCN",
      cardDescription:
        "Lihat analisis interpretasi pedoman pasien berdasarkan pedoman praktik klinis NCCN.",
      languageToggle: {
        legend: "Bahasa tampilan",
        modes: {
          patient: "Bahasa pasien",
          my: "Bahasa saya",
        },
        translating: "Menerjemahkan…",
        automatedNotice:
          "Terjemahan otomatis — belum diverifikasi. Bandingkan dengan laporan asli dalam bahasa pasien sebelum mengambil keputusan.",
        errors: {
          translationFailed:
            "Tidak dapat menerjemahkan laporan. Silakan coba lagi.",
        },
      },
      noReport: "Tidak ada data laporan komprehensif yang tersedia.",
      generatedTemplate: "Dibuat {time}",
      unknownTime: "tidak diketahui",
      caregiverReport: {
        summaryTitle: "Ringkasan dukungan pengasuh",
        readinessTemplate: "Kesiapan {score}%",
        tumorGuidelineTitle: "Analisis pedoman tumor NCCN",
        tumorGuidelineDescription:
          "Tinjau diagnosis, stadium, biomarker, jalur pengobatan, dan linimasa agar dukungan pengasuh tetap selaras dengan rencana onkologi.",
        clarifyTitle: "Klarifikasi sebelum perawatan menjadi lebih sulit",
        clarifyWithCareTeam: "Klarifikasi dengan tim perawatan",
        watchlistTitle: "Daftar pantau dan eskalasi",
        watchNow: "Pantau sekarang",
        trackOverTime: "Pantau seiring waktu",
        longerTermConcern: "Kekhawatiran jangka lebih panjang",
        watchlistEmpty:
          "Tidak ada daftar pantau khusus yang dibuat. Tinjau rencana perawatan dengan tim onkologi sebelum menganggap tidak ada kebutuhan pemantauan.",
        careCadenceTitle: "Ritme perawatan dan linimasa pengobatan",
        cadenceEmpty:
          "Tidak ada ritme perawatan yang dibuat. Tanyakan kepada tim perawatan apa yang perlu dipantau sebelum kunjungan, setelah pengobatan, dan saat gejala berubah.",
        coordinationTitle: "Rencana persiapan dan koordinasi",
        coordinationEmpty:
          "Tidak ada langkah persiapan yang dibuat. Tanyakan kepada tim onkologi apa yang perlu diatur sebelum kunjungan atau pengobatan berikutnya.",
        tasks: "Tugas",
        cautions: "Perhatian",
        whyItMatters: "Mengapa ini penting",
        preparationSteps: "Langkah persiapan",
        questionsTitle: "Pertanyaan untuk tim perawatan",
        supportTitle: "Dukungan pengasuh",
        nutritionTitle: "Nutrisi dan kenyamanan",
        supportActions: "Tindakan dukungan",
        stressTitle: "Stres dan dukungan cadangan",
      },
      toasts: {
        analysisStarted: "Analisis interpretasi pedoman dimulai.",
      },
      emptyState: {
        noGuidelineSelected: "Belum ada interpretasi pedoman yang dipilih.",
        selectGuidelineButton: "Pilih interpretasi pedoman",
        noAnalysisYet:
          "Belum ada analisis yang tersedia untuk interpretasi pedoman ini.",
        runAnalysisButton: "Jalankan analisis",
      },
      selectorDialog: {
        title: "Pilih interpretasi pedoman",
        description: "Pilih interpretasi pedoman untuk menjalankan analisis.",
      },
    },
    timeline: {
      cardTitle: "Linimasa Kesehatan Pasien",
      cardDescription:
        "Lihat peristiwa kesehatan dan tonggak pasien dari waktu ke waktu.",
      viewOnly: {
        title: "Akses Hanya Lihat",
        description:
          "Anda memiliki akses baca-saja ke linimasa pasien ini. Anda tidak dapat menambah atau mengubah peristiwa linimasa.",
      },
      filters: {
        eventTypeLabel: "Jenis Peristiwa",
        viewLabel: "Tampilan",
      },
      empty: "Tidak ada peristiwa linimasa untuk pasien ini.",
      mockEvents: {
        initialConsultation: {
          title: "Konsultasi awal",
          description:
            "Pertemuan pertama untuk membahas gejala dan riwayat medis",
        },
        bloodWorkResults: {
          title: "Hasil tes darah",
          description:
            "Hitung darah lengkap dan panel metabolik telah dilakukan",
        },
        mriScan: {
          title: "Pemindaian MRI",
          description: "MRI dilakukan untuk menilai kerusakan sendi",
        },
        treatmentPlanStarted: {
          title: "Rencana perawatan dimulai",
          description: "Fisioterapi dan regimen obat dimulai",
        },
        progressReview: {
          title: "Tinjauan perkembangan",
          description: "Kontrol bulanan untuk memantau perkembangan perawatan",
        },
        biomarkerUpdate: {
          title: "Pembaruan biomarker",
          description: "Penanda inflamasi menunjukkan perbaikan",
        },
        medicalDocumentUpload: {
          title: "Unggah dokumen medis",
          description: "Laporan rujukan spesialis diunggah",
        },
        medicationInteractionAlert: {
          title: "Peringatan: interaksi obat",
          description:
            "Potensi interaksi terdeteksi antara obat yang sedang digunakan",
        },
        followUpAppointment: {
          title: "Janji temu tindak lanjut",
          description: "Tinjauan triwulanan dengan dokter layanan primer",
        },
        newPrescription: {
          title: "Resep baru",
          description: "Resep obat diperbarui",
        },
      },
    },
    biomarkers: {
      cardTitle: "Biomarker Pasien",
      cardDescription:
        "Pantau dan lacak hasil lab serta biomarker pasien dari waktu ke waktu.",
      viewOnlyTitle: "Akses Hanya Lihat",
      viewOnlyDescription:
        "Anda memiliki akses baca-saja ke biomarker pasien ini. Anda tidak dapat menambah pembacaan baru.",
      empty: "Tidak ada pembacaan biomarker untuk pasien ini.",
      recentReadings: "Pembacaan terbaru",
      trends: "Tren",
      trendsPanel: {
        empty: "Belum ada tren biomarker.",
        descriptionFallback: "Tidak ada deskripsi tersedia.",
      },
      metrics: {
        trackedSingular: "Biomarker terlacak",
        trackedPlural: "Biomarker terlacak",
        flaggedSingular: "Nilai ditandai",
        flaggedPlural: "Nilai ditandai",
      },
      table: {
        empty: "Tidak ada pembacaan tersedia.",
        headers: {
          biomarker: "Biomarker",
          value: "Nilai",
          referenceRange: "Rentang Referensi",
          date: "Tanggal",
          status: "Status",
        },
        status: {
          outOfRange: "Di luar rentang",
          normal: "Normal",
          notAssessed: "Belum dinilai",
          qualitative: "Kualitatif",
        },
        referenceRangeNa: "T/A",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Tambah laporan",
        title: "Tambah Entri Laporan Mandiri",
        description: "Catat entri laporan mandiri baru untuk pasien ini.",
        fieldLabels: {
          category: "Kategori",
          categoryPlaceholder: "Pilih kategori",
          symptom: "Gejala",
          symptomPlaceholder: "misalnya, Sakit kepala ringan",
          notes: "Catatan (opsional)",
          notesPlaceholder: "Detail tambahan",
          severity: "Tingkat keparahan",
          severityPlaceholder: "Pilih tingkat keparahan",
          recordedAt: "Tanggal dicatat",
        },
        actions: {
          cancel: "Batal",
          submit: "Tambah laporan",
          submitting: "Menambahkan…",
        },
      },
      toasts: {
        success: "Entri laporan mandiri berhasil ditambahkan",
        error: "Gagal menambahkan laporan mandiri",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "Akses Hanya Lihat",
        description:
          "Anda memiliki akses baca-saja ke pencarian mendalam pasien ini. Anda tidak dapat menjalankan pencarian baru.",
      },
      cardTitle: "Pencarian Literatur Mendalam",
      cardDescription:
        "Cari literatur medis untuk wawasan yang spesifik bagi pasien.",
      actions: {
        newSearch: "Pencarian Baru",
      },
      history: {
        title: "Riwayat Pencarian",
      },
      newSearch: {
        heading: "Mulai Pencarian Baru",
      },
      messages: {
        manageRequired:
          "Anda perlu izin kelola untuk menjalankan pencarian baru.",
        empty: "Belum ada pencarian. Mulai pencarian baru untuk memulai.",
        selectFromHistory: "Pilih pencarian dari riwayat untuk melihat hasil.",
      },
      toasts: {
        started: "Pencarian mendalam berhasil dimulai",
        failed: "Gagal memulai pencarian",
        permission: "Anda perlu izin kelola untuk menjalankan pencarian",
      },
      errors: {
        "query-required": "Kueri wajib diisi.",
        "start-failed": "Gagal memulai pencarian.",
      },
      failed: {
        title: "Pencarian Gagal",
        description: "Pencarian mengalami kesalahan. Silakan coba lagi.",
      },
    },
    marketplace: {
      overview: {
        title: "Pengawasan kontribusi R&D",
        descriptionTemplate:
          "Tinjau undangan kampanye, status persetujuan, dan riwayat ekspor untuk {name}.",
        stats: {
          eligibleCampaigns: "Kampanye memenuhi syarat",
          eligibleHint: "Berdasarkan filter kohort",
          activeConsents: "Persetujuan aktif",
          activeHint: "Persetujuan tertunda atau dicabut tidak dihitung",
          exportsRecorded: "Ekspor tercatat",
          exportsHint: "Termasuk antrean dan yang sudah selesai",
        },
      },
      matches: {
        title: "Kecocokan kohort",
        description:
          "Otomasi Polaris menyegarkan kecocokan setiap malam. Gunakan daftar ini untuk memandu percakapan tim pengasuh sebelum memulai ekspor.",
        empty: "Belum ada kecocokan kohort.",
        headers: {
          campaign: "Kampanye",
          reason: "Alasan",
          matched: "Cocok",
        },
        reasonFallback: "Memenuhi filter kohort",
      },
      campaigns: {
        title: "Undangan kampanye",
        description:
          "Ubah persetujuan dari beranda pasien. Dukungan dapat memicu ekspor ulang saat persetujuan aktif.",
        empty: "Belum ada kampanye untuk pasien ini.",
        headers: {
          campaign: "Kampanye",
          organization: "Organisasi",
          consent: "Persetujuan",
          reward: "Imbalan",
          updated: "Diperbarui",
          actions: "Aksi",
        },
        invitePending: "Undangan sedang diproses",
        independent: "Independen",
      },
      consentStatus: {
        pending: "Tertunda",
        active: "Aktif",
        revoked: "Dicabut",
      },
      exports: {
        title: "Log ekspor",
        description:
          "Lacak ekspor anonim dan status pembayaran untuk setiap kampanye.",
        empty: "Belum ada ekspor yang dihasilkan.",
        headers: {
          campaign: "Kampanye",
          exported: "Diekspor",
          sections: "Bagian",
          records: "Catatan",
          payment: "Pembayaran",
          reference: "Referensi",
          download: "Unduh",
        },
        paymentStatus: {
          pending: "Tertunda",
          processing: "Diproses",
          paid: "Dibayar",
          failed: "Gagal",
        },
        copyReference: "Salin referensi pembayaran",
        copied: "Tersalin",
        download: "Unduh",
        expiresLabel: "Kedaluwarsa {datetime}",
        linkExpired: "Tautan kedaluwarsa",
      },
      actions: {
        export: "Buat ekspor",
        exporting: "Mengekspor…",
      },
      toasts: {
        exportCreated: "Ekspor dibuat",
        exportQueued:
          "Pekerjaan ekspor masuk antrean. Pantau di bawah hingga selesai.",
        exportQueuedWithCount:
          "{count} catatan dimasukkan ke antrean untuk pengiriman. Pantau di bawah hingga selesai.",
        exportFailed: "Gagal mengekspor data",
        referenceCopied: "Referensi tersalin",
        referenceCopyFailed: "Tidak dapat menyalin referensi",
        clipboardUnavailable: "Akses clipboard tidak tersedia",
      },
      common: {
        na: "T/A",
        notAvailable: "Tidak tersedia",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Konteks dokumen tidak tersedia.",
        permission: "Hanya editor yang dapat melakukan aksi ini.",
        "note-required": "Catatan tidak boleh kosong.",
        "note-failed": "Tidak dapat menambahkan catatan.",
        "invalid-action": "Aksi cepat tidak valid.",
        "status-failed": "Tidak dapat memperbarui status dokumen.",
        "job-required": "ID pekerjaan wajib diisi.",
        "extraction-failed": "Tidak dapat menyetujui ekstraksi.",
        "unsupported-action": "Aksi tidak didukung.",
      },
      success: {
        "note-added": "Catatan ditambahkan.",
        "status-ready": "Dokumen ditandai siap.",
        "status-flagged": "Dokumen ditandai untuk tindak lanjut.",
        "extraction-approved": "Ekstraksi AI disetujui.",
      },
    },
    documents: {
      title: "Pustaka dokumen",
      empty: "Tidak ada dokumen. Sarankan pasien untuk mengunggah rekam medis.",
      goToWorkspace: "Buka ruang kerja dokumen lengkap",
      untitled: "Dokumen tanpa judul",
      mobileSummary: {
        text: "Pustaka rekam medis Anda yang aman. AI mengekstrak data penting dan merangkum setiap unggahan secara otomatis.",
        nextStep: "Tinjau ringkasan terbaru",
      },
      header: {
        uploadedTemplate: "Diunggah {relative} · {type}",
      },
      metadata: {
        title: "Metadata",
        type: "Jenis",
        source: "Sumber",
        priority: "Prioritas",
        uploaded: "Diunggah",
        uncategorized: "Tidak dikategorikan",
      },
      loading: "Memuat wawasan dokumen…",
      summary: {
        title: "Ringkasan AI",
        pending: "Ringkasan belum tersedia.",
        approve: "Setujui ekstraksi AI",
        approving: "Menyetujui…",
        helper:
          "Tinjau dan setujui ringkasan serta sorotan yang dibuat AI sebelum difinalisasi.",
        approved: "Disetujui",
        reviewedTemplate: "Ditinjau {relative} oleh {team}",
        reviewedByTeam: "tim pengasuh",
      },
      processing: {
        title: "Status pemrosesan",
        jobStatus: "Status pekerjaan",
        stage: "Tahap",
        queuedAt: "Diantrekan",
        completedAt: "Selesai",
        queued: "diantrekan",
        inProgress: "Memproses",
        lastError: "Kesalahan terakhir: {error}",
      },
      notes: {
        title: "Catatan internal",
        placeholder: "Tambahkan catatan internal…",
        save: "Simpan catatan",
        empty: "Belum ada catatan.",
        authorTemplate: "Penulis: {author}",
        supportAuthor: "Tim Pengasuh",
      },
      footer: {
        openDetails: "Buka detail lengkap",
        markReady: "Tandai siap",
        flagFollowUp: "Tandai tindak lanjut",
        readOnly:
          "Anda dapat melihat dokumen ini, tetapi hanya editor yang dapat menyetujui ekstraksi AI atau memperbarui metadata.",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "Akses Hanya Lihat",
        description:
          "Anda memiliki akses baca-saja ke opini kedua pasien ini. Anda tidak dapat membuat laporan baru.",
      },
      cardTitle: "Opini Kedua AI",
      cardDescription:
        "Lihat laporan opini kedua berbasis AI berdasarkan analisis interpretasi pedoman pasien.",
      languageToggle: {
        legend: "Bahasa tampilan",
        modes: {
          patient: "Bahasa pasien",
          my: "Bahasa saya",
        },
        translating: "Menerjemahkan…",
        automatedNotice:
          "Terjemahan otomatis — belum diverifikasi. Bandingkan dengan laporan asli dalam bahasa pasien sebelum mengambil keputusan.",
        errors: {
          translationFailed:
            "Tidak dapat menerjemahkan laporan. Silakan coba lagi.",
        },
      },
      toasts: {
        started: "Pembuatan laporan opini kedua dimulai",
        alreadyLatest: "Laporan terbaru sudah sesuai dengan input saat ini.",
        failed: "Gagal membuat laporan",
      },
      errors: {
        server_config: "Kesalahan konfigurasi server. Silakan coba lagi.",
        unexpected_error: "Terjadi kesalahan yang tidak terduga.",
        unknown_intent: "Permintaan tidak dikenal.",
        missing_guideline: "Analisis interpretasi pedoman diperlukan.",
        missing_analysis_context: "Konteks analisis tidak tersedia.",
      },
      messages: {
        noAnalyses:
          "Tidak ada analisis interpretasi pedoman yang ditemukan. Silakan jalankan analisis interpretasi pedoman terlebih dahulu sebelum meminta opini kedua.",
        manageRequired:
          "Anda perlu izin kelola untuk membuat laporan opini kedua baru.",
      },
      form: {
        analysisLabel: "Pilih Analisis Interpretasi Pedoman",
        notAvailable: "T/A",
        questionLabel: "Pertanyaan (opsional)",
        questionPlaceholder: "Ajukan pertanyaan spesifik untuk opini kedua…",
      },
      actions: {
        generate: "Buat Opini Kedua",
      },
      report: {
        title: "Laporan Opini Kedua",
        subtitleTemplate: "Berdasarkan analisis {guideline}",
        badge: "Dibuat",
      },
    },
    access: {
      permission: {
        title: "Tingkat izin Anda",
        labels: {
          admin: "Administrator",
          edit: "Dapat Mengelola",
          view: "Hanya Lihat",
          none: "Tidak ada akses langsung",
        },
        status: {
          fullAccess: "Akses penuh",
          waiting: "Menunggu undangan diterima",
        },
        request: {
          title: "Perlu mengelola dokumen atau tugas?",
          description:
            "Minta akses kelola agar pasien dapat menyetujui permintaan Anda.",
          buttons: {
            default: "Minta akses kelola",
            requesting: "Meminta…",
            sent: "Permintaan terkirim",
          },
          success:
            "Permintaan terkirim. Pasien akan diberi tahu untuk meninjaunya.",
          errorFallback: "Tidak dapat mengirim permintaan.",
          errors: {
            "patient-id-required": "ID pasien wajib diisi.",
            "only-caregiver":
              "Hanya anggota tim pengasuh yang dapat meminta akses kelola.",
            "relationship-not-found": "Hubungan pengasuh tidak ditemukan.",
            "caregiver-not-active":
              "Hanya pengasuh aktif yang dapat meminta akses kelola.",
            "already-has-manage-access": "Anda sudah memiliki akses kelola.",
            "request-failed": "Tidak dapat mengirim permintaan.",
            "unsupported-action": "Aksi tidak didukung.",
          },
        },
      },
      caregivers: {
        title: "Akses Tim Pengasuh",
        empty:
          "Saat ini tidak ada anggota tim pengasuh yang terhubung dengan pasien ini.",
        pendingName: "Anggota pengasuh tertunda",
        pendingEmail: "Menunggu penerimaan undangan",
        acceptedAtTemplate: "Diterima {relative}",
        invitedAtTemplate: "Diundang {relative}",
      },
      audit: {
        title: "Aktivitas terbaru",
        timeframeLabel: "Rentang waktu",
        timeframePlaceholder: "Rentang waktu",
        filterLabel: "Filter",
        filterPlaceholder: "Semua aktivitas",
        timeframes: {
          all: "Semua waktu",
          "24h": "24 jam terakhir",
          "7d": "7 hari terakhir",
          "30d": "30 hari terakhir",
        },
        filters: {
          all: "Semua aktivitas",
        },
        empty: {
          none: "Belum ada aktivitas ruang kerja yang tercatat.",
          filtered: "Tidak ada aktivitas yang sesuai filter.",
        },
        actorFallback: "Sistem",
        resourceIdLabel: "ID sumber: {id}",
        actions: {
          showMore: "Tampilkan lebih banyak",
          showLess: "Tampilkan lebih sedikit",
        },
        roles: {
          admin: "Admin",
          patient: "Pasien",
          supportTeam: "Pendamping",
          unknown: "Tidak diketahui",
        },
        resourceTypes: {
          patient_workspace: "Ruang Kerja Pasien",
          document: "Dokumen",
          message: "Pesan",
          message_thread: "Percakapan Pesan",
          task: "Tugas",
          caregiver_access: "Akses Pengasuh",
          audit_log: "Log Audit",
          data_campaign: "Kampanye Data",
          credits: "Kredit",
        },
      },
      relationshipStatus: {
        accepted: "Aktif",
        pending: "Tertunda",
        revoked: "Dicabut",
        unknown: "Tidak diketahui",
      },
      relativeFallback: "baru-baru ini",
    },
    summary: {
      overview: {
        label: "Ikhtisar pasien",
        diagnosisLabel: "Diagnosis utama: {diagnosis}",
        buttons: {
          documents: "Dokumen",
          tasks: "Tugas",
          messages: "Pesan",
        },
      },
      clinicalSummary: {
        title: "Ringkasan Klinis",
        regenerate: "Buat ulang",
        regeneratingToast: "Membuat ulang ringkasan klinis…",
        generating: "Membuat…",
        delayed: "Tertunda—mencoba lagi secara otomatis…",
        failed: "Tidak dapat membuat ringkasan klinis.",
        queueFailed: "Tidak dapat mengantrekan tugas ringkasan klinis.",
        regenerateFailed: "Tidak dapat membuat ulang ringkasan klinis.",
        empty: "Ringkasan klinis belum tersedia.",
        noSnapshot: "Konteks snapshot pasien tidak tersedia.",
      },
      insights: {
        guideline: {
          title: "Wawasan interpretasi pedoman",
          empty:
            "Belum ada analisis interpretasi pedoman yang dibuat untuk pasien ini.",
          cta: "Lihat interpretasi pedoman",
        },
        secondOpinion: {
          title: "Opini kedua",
          empty: "Belum ada laporan opini kedua untuk pasien ini.",
          cta: "Tinjau laporan",
        },
      },
      documents: {
        title: "Dokumen terbaru",
        empty: "Belum ada dokumen diunggah.",
        metaTemplate: "{status} • {relative}",
        viewAll: "Lihat semua dokumen",
      },
      tasks: {
        title: "Tugas terbuka",
        empty: "Tidak ada tugas dukungan terbuka.",
        dueTemplate: "Jatuh tempo {relative}",
        noDueDate: "Tidak ada tanggal jatuh tempo",
        viewAll: "Tinjau semua tugas",
        openMessages: "Buka pesan",
      },
      messages: {
        title: "Pesan",
        unreadTemplate:
          "{count} pesan{suffix} belum dibaca menunggu respons Anda.",
        unreadSuffixPlural: "",
        caughtUp: "Semua terkendali—tidak ada pesan belum dibaca.",
        recentEmpty: "Belum ada percakapan. Mulai percakapan dari tab Pesan.",
        viewAll: "Lihat semua pesan",
      },
      insightCard: {
        updatedTemplate: "Diperbarui {relative}",
        noActivity: "Tidak ada aktivitas",
      },
      relativeFallbacks: {
        unknown: "tidak diketahui",
        recently: "baru saja",
      },
    },
    trials: {
      viewOnlyTitle: "Akses Hanya Lihat",
      viewOnlyDescription:
        "Anda memiliki akses baca-saja ke uji klinis pasien ini. Anda tidak dapat menjalankan pencocokan baru.",
      cardTitle: "Pencocokan Uji Klinis",
      toasts: {
        started: "Pencocokan uji klinis dimulai",
        failed: "Gagal memulai pencocokan",
      },
      status: {
        running: "Pencocokan sedang berlangsung",
        lastRun: "Pencocokan terakhir",
        completedTemplate: "Selesai {distance}",
        failed: "Upaya terakhir gagal",
        processing: "Memproses uji klinis…",
      },
      matches: {
        none: "Belum ada uji klinis ditemukan.",
        singular: "1 uji klinis tersimpan dari proses terakhir.",
        plural: "{count} uji klinis tersimpan dari proses terakhir.",
      },
      assessment: {
        label: "Kedalaman penilaian",
        optionTemplate: "{count} uji klinis teratas{s}",
        description: "Kami akan meninjau mendalam {limit} uji klinis pertama.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "Pendamping yang lebih tenang untuk setiap perjalanan kanker.",
          subtitle:
            "Polaris mengumpulkan catatan Anda, menyorot hal yang perlu perhatian, dan menyelaraskan tim pengasuh Anda agar keputusan terasa mantap—bukan tergesa-gesa.",
          primaryCta: {
            label: "Masuk",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Jelajahi perjalanan",
            to: "#journey",
          },
          reassurance:
            "Akses dikendalikan pasien • Alur kerja tertaut sumber • Tinjauan klinisi dianjurkan",
        },
        promises: [
          {
            title: "Pahami setiap dokumen",
            body: "Penjelasan dengan bahasa sederhana dan konteks klinis mengubah catatan pulang, laporan patologi, dan hasil lab menjadi langkah berikutnya yang bisa Anda lakukan.",
          },
          {
            title: "Tetap selangkah di depan bersama",
            body: "Lihat janji temu, tugas, dan perubahan biomarker sekilas—lalu bagikan ringkasan kunjungan kepada orang-orang yang mendukung Anda.",
          },
          {
            title: "Bertanya dengan percaya diri",
            body: "Asisten Polaris menjelaskan hasil, menyusun poin pembicaraan, dan mengingat diskusi tim Anda agar Anda tidak perlu mulai dari nol.",
          },
        ],
        journey: {
          heading: "Bagaimana Polaris menemani Anda",
          lead: "Dari unggahan pertama hingga setiap tindak lanjut, kami mengurangi kebisingan agar Anda bisa bernapas.",
          steps: [
            {
              stage: "01",
              title: "Kumpulkan & rapikan",
              description:
                "Unggah PDF, hasil scan, atau foto dari email. Polaris menjaga file asli tetap aman dan membangun rekam medis terstruktur secara otomatis.",
              helper:
                "Bawa semua yang sudah Anda miliki—tanpa perlu input data manual.",
            },
            {
              stage: "02",
              title: "Lihat yang penting",
              description:
                "Nilai lab utama, tonggak perawatan, dan ringkasan AI tampil berdampingan agar Anda selalu tahu yang terbaru.",
              helper:
                "Linimasa, tren biomarker, dan dokumen tetap tersinkron untuk Anda dan tim perawatan.",
            },
            {
              stage: "03",
              title: "Siapkan kunjungan",
              description:
                "Buat ringkasan kunjungan dengan pertanyaan yang perlu diajukan, perubahan yang perlu disebutkan, dan panduan selaras NCCN untuk ditinjau.",
              helper:
                "Unduh atau bagikan ringkasan kunjungan secara aman dengan siapa pun yang hadir di janji temu.",
            },
            {
              stage: "04",
              title: "Berbagi & putuskan bersama",
              description:
                "Undang anggota tim pengasuh ke ruang kerja terkontrol, atau kontribusikan data anonim untuk riset sesuai ketentuan Anda.",
              helper:
                "Anda yang menentukan siapa melihat apa—persetujuan granular, bisa dicabut, dan tercatat.",
            },
          ],
        },
        careNetwork: {
          heading: "Dukungan untuk tim Anda juga",
          lead: "Kanker tidak terjadi pada satu orang saja. Polaris membuat semua orang selaras tanpa menambah pekerjaan Anda.",
          points: [
            {
              title: "Ringkasan bersama",
              body: "Kirim ringkasan yang disesuaikan ke keluarga atau teman agar mereka datang dengan informasi dan siap membantu.",
            },
            {
              title: "Catatan pribadi",
              body: "Catat perasaan Anda, tambahkan pertanyaan, atau rekam arahan dokter—tim pengasuh hanya melihat apa yang Anda bagikan.",
            },
            {
              title: "Kejelasan saat darurat",
              body: "Cetak atau ekspor ringkasan perawatan satu halaman untuk kunjungan darurat atau spesialis baru.",
            },
          ],
          note: "Beralih antara mode pasien dan mode tim pengasuh kapan saja. Polaris menyesuaikan bahasa, saran, dan peringatan sesuai peran Anda.",
        },
        metrics: [
          {
            label: "Menit yang dihemat sebelum janji temu",
            value: "36",
          },
          {
            label: "Dokumen diterjemahkan ke bahasa sederhana",
            value: "1.200+",
          },
          {
            label: "Anggota tim pengasuh yang diundang ke ruang kerja Polaris",
            value: "900+",
          },
        ],
        trust: {
          heading: "Dibangun untuk mendapatkan kepercayaan Anda",
          lead: "Kami menggabungkan AI modern dengan pengaman klinis agar Anda selalu tahu dari mana wawasan berasal.",
          badges: [
            {
              label: "Data tetap milik Anda",
              body: "Penyimpanan milik pasien dengan kontrol persetujuan yang jelas, terenkripsi saat tersimpan dan saat ditransmisikan.",
            },
            {
              label: "AI yang dapat dijelaskan",
              body: "Setiap rekomendasi mencantumkan dokumen sumber, panduan NCCN, atau kriteria uji klinis yang menjadi dasarnya.",
            },
            {
              label: "Selaras dengan ahli",
              body: "Dikembangkan bersama ahli onkologi dan selaras dengan standar NCCN agar percakapan tetap berbasis bukti.",
            },
          ],
        },
        dataTransparency: {
          heading: "Data Anda, dalam kendali Anda",
          description:
            "Kami merancang Polaris agar Anda dapat melihat persis bagaimana informasi Anda digunakan dan mengubah keputusan kapan saja.",
          points: [
            {
              title: "Pusat persetujuan",
              body: "Tinjau setiap permintaan riset, cabut akses seketika, dan lihat status pembayaran secara real time.",
            },
            {
              title: "Riwayat siap audit",
              body: "Setiap unduhan dokumen, eksekusi AI, dan berbagi ke tim pengasuh dicatat agar Anda dapat merujuknya atau mengekspornya nanti.",
            },
            {
              title: "Biaya AI yang transparan",
              body: "Kami menampilkan penggunaan token dan detail pemrosesan agar Anda memahami di mana otomatisasi membantu dan biayanya.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris mengubah setumpuk file menjadi cerita perawatan yang jelas. Saya dan saudara perempuan saya akhirnya merasa siap setiap kali masuk ke janji temu.",
          attribution:
            "Maya & Lina, menjalani kanker payudara Stadium II bersama",
        },
        outro: {
          heading: "Siap merasa lebih tenang menghadapi langkah berikutnya?",
          body: "Buat ruang kerja aman Anda, undang orang-orang yang mendukung Anda, dan biarkan Polaris menangani pengorganisasiannya.",
          primaryCta: {
            label: "Buat akun",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "Masuk",
            to: "/auth/sign-in",
          },
          note: "Tidak perlu pembayaran. Bawa catatan yang sudah Anda miliki—kami akan mulai dari sana.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Ringkasan Polaris hari ini",
        todaysBriefLead:
          "Berikut kabar terbaru tentang dokumen, janji temu, dan sinyal kesehatan Anda. Ambil yang Anda butuhkan dan kembali kapan saja.",
        assistantTagline:
          "Asisten Polaris dapat merangkum dokumen, menjelaskan perubahan lab, dan menyusun poin pembicaraan untuk kunjungan berikutnya.",
        metricLabels: {
          pendingDocuments: "Item menunggu peninjauan",
          upcomingEvents: "Janji temu terjadwal",
          assistantStatus: "Status analisis pedoman",
          totalDocuments: "Dokumen terorganisir",
          careTeam: "Orang di lingkar perawatan Anda",
          biomarkers: "Sinyal kesehatan yang dilacak",
          assistantResponses: "Jawaban AI minggu ini",
        },
        aiSummaryCallToActions: [
          "Tinjau dokumen terbaru",
          "Periksa sinyal kesehatan Anda",
          "Catat perasaan Anda",
        ],
        encouragement:
          "Kemajuan tidak selalu lurus. Polaris menjaga semuanya teratur agar Anda bisa fokus beristirahat saat dibutuhkan.",
      },
      reminderContent: {
        title: "Tetap di jalur dengan tenang",
        description:
          "Atur ritme dan kanal yang terasa mendukung—ringkasan email, pengingat SMS, atau check-in di aplikasi.",
        cadenceLabels: {
          daily: "Check-in harian",
          weekly: "Rangkuman mingguan",
          monthly: "Ringkasan bulanan",
        },
        channelDescriptions: {
          email:
            "Pengingat email merangkum dokumen baru, janji temu mendatang, dan sorotan hasil lab.",
          sms: "Pengingat SMS datang lembut saat Anda jauh dari komputer.",
          push: "Notifikasi push muncul saat Anda masuk di web app.",
        },
        previewHeading: "Contoh pengingat",
        previewBody:
          "Selamat pagi! Satu hasil lab baru siap ditinjau. Besok pukul 14:30: kontrol onkologi di North Clinic. Ketuk untuk membuka dokumen Anda di Polaris.",
      },
    },
  },
  dashboard: {
    title: "Beranda",
    uploadDocument: "Unggah rekam medis",
    reviewTimeline: "Lihat linimasa",
    inviteSupportTeam: "Undang seseorang",
    getSecondOpinion: "Opini kedua",
    greeting: "Hai, {preferredName}!",
    greetingFallback: "Hai!",
    header: {
      assistant: {
        ready: "Asisten AI siap",
        inactive: "Asisten AI tidak aktif",
        lastSessionTemplate: "Sesi terakhir {timestamp}",
        promptsTemplate: "Instruksi {count}",
        promptsThisWeekLabel: "Instruksi minggu ini",
        repliesTemplate: "Respons {count}",
      },
      careCircle: {
        label: "Lingkaran dukungan",
        membersSingular: "{count} orang di lingkar dukungan",
        membersPlural: "{count} orang di lingkar dukungan",
      },
      quickActions: "Aksi cepat",
    },
    sidebar: {
      patientHub: "Pusat Pasien",
      carePlanVersionTemplate: "Rencana perawatan v{version}",
      items: {
        overview: "Beranda",
        supportTeam: "Lingkaran dukungan",
        documents: "Rekam medis saya",
        selfReports: "Catatan gejala",
        todos: "Tugas",
        messages: "Pesan",
        timeline: "Linimasa",
        biomarkers: "Hasil lab",
        guidelines: "Panduan perawatan",
        deepSearch: "Riset",
        molecularTumorBoard: "Bantuan laporan genomik",
        trials: "Uji klinis",
        assistant: "Asisten",
        marketplace: "Kontribusi riset",
        explore: "Jelajahi",
      },
    },
    bottomNav: {
      ariaLabel: "Navigasi bawah seluler",
      items: {
        home: "Beranda",
        assistant: "Asisten",
        documents: "Rekam Medis",
        todos: "Tugas",
        timeline: "Linimasa",
        explore: "Jelajahi",
        messages: "Pesan",
        patients: "Pasien",
        more: "Lainnya",
      },
    },
    explore: {
      breadcrumb: "Jelajahi",
      pageTitle: "Jelajahi alat",
      pageDescription:
        "Alat tambahan yang bisa Anda gunakan saat Anda siap untuk lebih detail.",
      hisExport: "Input Klinis untuk EMR",
      hisExportDescription:
        "Hasilkan draf klinis terikat sumber untuk ditinjau oleh klinisi berlisensi sebelum digunakan di HIS/EMR.",
      hisExportRequiresGuideline:
        "Jalankan analisis pedoman terlebih dahulu untuk mengaktifkan fitur ini.",
      hisExportUnavailable:
        "Tidak tersedia hingga kontrol verifikasi sumber dan tinjauan klinisi berlisensi diterapkan.",
      hisExportGuidelineDate: "Berdasarkan analisis pedoman dari {date}",
      patientEducation: "Laporan Edukasi Pasien",
      patientEducationDescription:
        "Buat laporan berbahasa sederhana yang dapat dibawa pulang oleh pasien.",
      proFeatureCost: "{credits} kredit",
      hisExportFields: {
        diagnosis: "Diagnosis",
        staging: "Stadium",
        treatmentPlan: "Rencana pengobatan",
        medications: "Obat-obatan",
        biomarkers: "Biomarker",
        narrative: "Narasi",
      },
      copyToClipboard: "Salin ke papan klip",
      copiedToClipboard: "Tersalin!",
      downloadPdf: "Unduh PDF",
      openTool: "Buka",
      runAll: {
        title: "Jalankan semua analisis",
        description:
          "Mulai analisis pedoman, opini kedua, uji klinis, dan molekuler secara bersamaan.",
        button: "Jalankan semua",
        running: "Memulai...",
        earlierSnapshot:
          "Hasil ini menggunakan snapshot pasien sebelumnya. Mulai analisis baru untuk menyertakan catatan yang lebih baru.",
        noGuidelineNotice:
          "Tidak ditemukan pedoman yang didukung untuk snapshot pasien ini.",
        statuses: {
          notApplicable: "Tidak berlaku",
          guidelineUnavailable:
            "Tidak tersedia — memerlukan pedoman yang didukung",
        },
        secondOpinionErrors: {
          incomplete:
            "Laporan berhenti sebelum selesai dan tidak dipublikasikan.",
          missingSections:
            "Laporan tidak memiliki bagian wajib dan tidak dipublikasikan.",
          diagnosticReview:
            "Tinjauan diagnostik tidak dapat divalidasi dengan aman.",
          treatmentReview:
            "Tinjauan pengobatan tidak dapat divalidasi dengan aman.",
          actionSections: "Bagian tindakan tidak dapat divalidasi dengan aman.",
          invalid: "Laporan tidak dapat divalidasi dengan aman.",
          retry: "Coba lagi",
        },
        conditionTieDescription:
          "Catatan berisi beberapa kemungkinan diagnosis utama. Pilih diagnosis yang telah dikonfirmasi oleh tim perawatan sebelum menjalankan analisis.",
        verificationReminder: {
          title: "Periksa informasi yang diekstrak",
          description:
            "Detail yang diekstrak AI dapat tidak lengkap atau keliru. Bandingkan dengan dokumen asli sebelum menggunakan analisis ini.",
        },
        toasts: {
          started: "Analisis sedang berjalan.",
          partialFailureTemplate:
            "Dimulai dengan beberapa masalah. Gagal memulai: {tools}.",
          allFailedTemplate:
            "Tidak dapat memulai analisis. Gagal memulai: {tools}.",
          noRecommendations:
            "Belum ada rekomendasi pedoman yang siap. Silakan coba lagi.",
          paymentRequired:
            "Kredit tidak cukup untuk menjalankan semua analisis.",
          failed: "Tidak dapat menjalankan semua analisis saat ini.",
        },
      },
      tools: {
        guidelines: {
          description:
            "Bandingkan rekam medis Anda dengan panduan perawatan standar dan dapatkan pertanyaan untuk diajukan.",
        },
        secondOpinion: {
          description:
            "Tinjauan terstruktur yang menyoroti hal-hal untuk dibahas dengan dokter Anda.",
        },
        deepSearch: {
          description: "Cari dan ringkas riset medis dengan sitasi.",
        },
        trials: {
          description:
            "Jelajahi uji klinis yang mungkin cocok dengan diagnosis dan riwayat Anda.",
        },
        molecularTumorBoard: {
          description:
            "Pahami laporan genomik dan patologi dengan bahasa yang lebih jelas dan sederhana.",
        },
        selfReports: {
          description:
            "Catat gejala, efek samping, dan bagaimana perasaan Anda dari waktu ke waktu.",
        },
        messages: {
          description: "Kirim pesan dengan aman ke lingkaran dukungan Anda.",
        },
        marketplace: {
          description:
            "Secara opsional kontribusikan data untuk program riset (dengan persetujuan).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "Tim Dukungan",
      recentPatients: "Pasien Terbaru",
      supportHub: "Pusat dukungan",
      proxyPatients: "Pasien yang dikelola",
      proxyPatientsCountTemplate: "Pasien yang dikelola ({count})",
      patientsCountTemplate: "Orang yang saya dukung ({count})",
      items: {
        overview: "Beranda",
        myPatients: "Orang yang saya dukung",
        todos: "Tugas",
        messages: "Pesan",
      },
      roleCard: {
        title: "Peran dukungan",
        description:
          "Anda dapat melihat rekam medis yang dibagikan dan mengirim pesan dengan aman, sesuai akses yang diberikan setiap orang.",
      },
    },
    access: {
      audit: {
        title: "Aktivitas terbaru",
        timeframeLabel: "Rentang waktu",
        timeframePlaceholder: "Rentang waktu",
        filterLabel: "Filter",
        filterPlaceholder: "Semua aktivitas",
        timeframes: {
          all: "Semua waktu",
          "24h": "24 jam terakhir",
          "7d": "7 hari terakhir",
          "30d": "30 hari terakhir",
        },
        filters: {
          all: "Semua aktivitas",
        },
        empty: {
          none: "Belum ada aktivitas ruang kerja yang tercatat.",
          filtered: "Tidak ada aktivitas yang sesuai dengan filter Anda.",
        },
        actorFallback: "Sistem",
        actions: {
          showMore: "Tampilkan lebih banyak",
          showLess: "Tampilkan lebih sedikit",
        },
        roles: {
          admin: "Admin",
          patient: "Pasien",
          supportTeam: "Pendamping",
          unknown: "Tidak diketahui",
        },
        resourceTypes: {
          patient_workspace: "Ruang Kerja Pasien",
          document: "Dokumen",
          message: "Pesan",
          message_thread: "Percakapan Pesan",
          task: "Tugas",
          caregiver_access: "Akses Pengasuh",
          audit_log: "Log Audit",
          data_campaign: "Kampanye Data",
          credits: "Kredit",
        },
      },
      relativeFallback: "baru-baru ini",
    },
    overview: {
      title: "Beranda Anda",
      breadcrumb: "Beranda",
      welcomeBack: "Selamat datang kembali",
      healthSummary: "Inilah ringkasan kesehatan terkini Anda.",
      mobileSummary: {
        withFlaggedBiomarkers:
          "Hasil lab Anda memerlukan perhatian: {count} ditandai.",
        withTasks: "Anda memiliki {count} tugas tertunda untuk ditinjau.",
        withDocuments: "Catatan terbaru Anda sedang diproses.",
        allClear:
          "Semuanya terlihat baik. Periksa linimasa Anda untuk pembaruan.",
        nextStep: "Lihat detail",
      },
      nextSteps: {
        firstTimeTitle: "Mulai di sini",
        firstTimeDescription:
          "Unggah rekam medis pertama Anda dan kami akan mengatur detail penting untuk Anda.",
        title: "Langkah selanjutnya",
        description: "Daftar cek singkat agar Anda merasa lebih teratur.",
        allSetTitle: "Anda sudah siap",
        allSetDescription: "Pilih apa yang ingin Anda lakukan selanjutnya.",
        progressTemplate: "{completed} dari {total} selesai",
        addTask: "Tambah tugas",
        steps: {
          upload: "Unggah rekam medis",
          reviewProcessed: "Tunggu dan tinjau isi rekam medis yang diproses",
          invite: "Undang seseorang ke lingkaran dukungan Anda",
          tasksOrNotes: "Tambah tugas atau catatan gejala",
        },
      },
      pendingReviews: "Tugas mendatang",
      document: "dokumen",
      documents: "dokumen",
      upcomingEvents: "Acara mendatang",
      none: "Tidak ada",
      assistantStatus: "Status analisis interpretasi pedoman",
      ready: "Siap",
      wakingUp: "Sedang Menyiapkan",
      totalDocuments: "Total dokumen",
      timelineEventsTracked: "Peristiwa linimasa yang dilacak",
      biomarkersTracked: "Biomarker yang dilacak",
      selfReportsThisWeek: "Laporan Mandiri Minggu Ini",
      latestDocuments: "Dokumen terbaru",
      latestDocumentsDescription:
        "Dokumen yang baru saja Anda tambahkan dan statusnya.",
      buildYourHealthRecord: "Buat Catatan Kesehatan Anda",
      buildYourHealthRecordDescription:
        "Mulailah dengan mengunggah catatan medis pertama Anda. Polaris akan mengaturnya secara otomatis dan menghasilkan ringkasan serta entri linimasa untuk Anda.",
      uploadDocumentAction: "Unggah dokumen",
      autoExtractTip:
        "Polaris secara otomatis mengekstrak diagnosis, obat-obatan, dan biomarker sehingga muncul di seluruh hub dalam hitungan detik.",
      untitledDocument: "Dokumen tanpa judul",
      uploaded: "Diunggah",
      recentTimelineEvents: "Peristiwa linimasa terkini",
      recentTimelineEventsDescription:
        "Tonggak penting dan aktivitas dari perjalanan kesehatan Anda.",
      timelineStartsHere: "Linimasa Kesehatan Anda Dimulai di Sini",
      timelineStartsHereDescription:
        "Saat Anda menambahkan dokumen, tonggak penting akan muncul secara otomatis. Anda juga dapat menambahkan acara sendiri, seperti janji temu atau perawatan.",
      openTimeline: "Buka linimasa",
      visitBrief: "Butuh ringkasan kunjungan?",
      visitBriefDescription:
        "Mulai entri linimasa untuk menghasilkan ringkasan yang dapat dicetak untuk janji temu berikutnya.",
      createTimelineEntry: "Buat entri linimasa",
      biomarkerHighlights: "Sorotan hasil lab",
      biomarkerHighlightsDescription:
        "Hasil lab terbaru Anda dan wawasan yang didukung AI.",
      trackedBiomarker: "biomarker yang dilacak",
      trackedBiomarkers: "biomarker yang dilacak",
      flaggedValue: "nilai yang ditandai",
      flaggedValues: "nilai yang ditandai",
      trackFirstBiomarker: "Lacak hasil lab pertama Anda",
      trackFirstBiomarkerDescription:
        "Catatan yang Anda tambahkan sekarang akan otomatis mengisi hasil lab di sini. Catat hasil secara manual jika Anda ingin mendokumentasikan sesuatu yang belum ada di rekam medis Anda.",
      logBiomarker: "Catat hasil lab",
      baselineLabsTip:
        "Bawa hasil lab dasar dari 90 hari terakhir—Polaris akan langsung menyoroti nilai di luar rentang.",
      observed: "Diamati",
      range: "Rentang",
      selfReportedNotes: "Catatan gejala",
      selfReportedNotesDescription: "Entri gejala dan catatan terbaru Anda.",
      entryLogged: "entri dicatat",
      entriesLogged: "entri dicatat",
      categoryTracked: "kategori dilacak",
      categoriesTracked: "kategori dilacak",
      highSeverityNote: "catatan tingkat keparahan tinggi",
      highSeverityNotes: "catatan tingkat keparahan tinggi",
      captureHowYouFeel: "Catat Perasaan Anda",
      captureHowYouFeelDescription:
        "Catatan harian singkat membantu tim perawatan melihat apa yang efektif. Mulailah dengan gejala, suasana hati, atau efek obat.",
      addSelfReport: "Tambah laporan mandiri",
      sharingPatternTip:
        "Berbagi pola dengan tim pengasuh? Tandai catatan Anda agar mereka menerima pembaruan dalam ringkasan mereka.",
      symptom: "Gejala:",
      unableToLoadDashboard: "Tidak dapat memuat beranda",
      unableToLoadDashboardDescription:
        "Harap segarkan halaman atau coba lagi dalam beberapa saat.",
      workflowIllustrations: {
        title: "Perjalanan Polaris Anda",
        description:
          "Ubah rekam medis mentah menjadi linimasa terstruktur, beranda biomarker, dan panduan klinis yang jelas dalam tiga langkah.",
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
              title: "Ringkasan opini kedua",
              description:
                "Kemasi catatan Polaris menjadi ringkasan siap klinisi yang menonjolkan biomarker kunci, pertanyaan, dan tindak lanjut yang disarankan.",
              tag: "Tinjauan perawatan",
              highlights: ["Ringkasan kunjungan", "Pertanyaan spesialis"],
            },
            deepSearch: {
              title: "Ruang kerja pencarian mendalam",
              description:
                "Ajukan pertanyaan kompleks di seluruh dokumen, riset terbaru, dan kumpulan data referensi—Polaris mencantumkan sumber untuk setiap jawaban.",
              tag: "Riset",
              highlights: ["Jawaban lintas dokumen", "Wawasan tersimpan"],
            },
            trialMatching: {
              title: "Pencocokan uji klinis",
              description:
                "Pindai langsung uji klinis kedokteran presisi yang cocok dengan biomarker, diagnosis, lokasi, dan lini terapi Anda.",
              tag: "Pilihan baru",
              highlights: ["Filter kelayakan", "Tindak lanjut sekali klik"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Beranda Tim Pengasuh",
      metaTitle: "Beranda Tim Pengasuh",
      nameFallback: "Anggota Tim Pengasuh",
      breadcrumb: "Beranda",
      goToQueue: "Buka Antrean",
      myPatients: "Pasien Saya",
      welcomeBack: "Selamat datang kembali, {name}!",
      supportingPatient: "Anda mendampingi {count} pasien.",
      supportingPatients: "Anda mendampingi {count} pasien.",
      description:
        "Ruang untuk mengelola undangan, meninjau pembaruan, dan berkomunikasi dengan aman.",
      professionalMembership: {
        title: "Keanggotaan",
        enabledBadge: "Profesional",
        disabledBadge: "Standar",
        enabledDescription:
          "Keanggotaan profesional aktif. Anda dapat mengakses Generator Input Klinis HIS/EMR dan alat Edukasi Pasien dari dasbor ini.",
        disabledDescription:
          "Keanggotaan profesional belum aktif pada akun ini.",
      },
      uploadLinks: {
        title: "Tautan unggah pasien",
        description:
          "Bagikan tautan sekali pakai agar pasien ini dapat mengunggah catatan tanpa masuk. Tautan kedaluwarsa dalam 24 jam.",
        createButton: "Buat tautan unggah",
        creating: "Membuat…",
        activeBadge: "Aktif",
        revokedBadge: "Tidak tersedia",
        copyButton: "Salin tautan",
        revokeButton: "Cabut tautan",
        revoking: "Mencabut…",
        empty: "Belum ada tautan unggah yang dibuat untuk pasien ini.",
        activeDescription:
          "Siapa pun yang memiliki URL ini dapat melakukan satu pengiriman unggahan untuk pasien yang dikelola ini sebelum tautan kedaluwarsa.",
        revokedDescription:
          "Tautan ini telah kedaluwarsa, telah digunakan, atau telah dicabut. Buat tautan baru saat unggahan diperlukan lagi.",
        agreementAcceptedTemplate: "Perjanjian disetujui {date}",
        lastUsedTemplate: "Terakhir digunakan {date}",
        neverUsed: "Belum digunakan",
        toasts: {
          created: "Tautan unggah siap.",
          revoked: "Tautan unggah dicabut.",
          copied: "Tautan unggah disalin.",
          copyFailed:
            "Kami tidak dapat menyalin tautan. Pilih dan salin secara manual.",
          failed: "Tindakan tautan unggah gagal.",
        },
      },
      professionalTools: {
        title: "Alat profesional",
        badge: "Profesional",
        description:
          "Luncurkan laporan untuk klinisi bagi pasien proxy langsung dari dasbor Anda.",
        hisExportTitle: "Generator Input Klinis HIS/EMR",
        hisExportDescription:
          "Buat input klinis terstruktur dan catatan naratif yang cocok untuk sistem medis.",
        patientEducationTitle: "Laporan Edukasi Pasien",
        patientEducationDescription:
          "Buat materi edukasi pulang dengan bahasa sederhana untuk pasien dan keluarga.",
        launchTitle: "Luncurkan untuk pasien proxy",
        launchLabel: "Buka Explore {name}",
        patientNameFallback: "pasien proxy",
        noProxyPatients:
          "Buat pasien proxy untuk membuka alat ini di ruang kerja khusus pasien.",
      },
      activePatients: "Pasien aktif",
      secureAccess: "Anda memiliki akses aman",
      pendingInvitations: "Undangan tertunda",
      waitingResponse: "Menunggu tanggapan Anda",
      unreadThreads: "Percakapan belum dibaca",
      newMessages: "Pesan baru untuk ditinjau",
      activePatientsCount: "Pasien aktif ({count})",
      secureAccessDescription: "Anda memiliki akses aman ke pasien berikut.",
      readyToSupport: "Siap Mendampingi",
      readyToSupportDescription:
        "Pasien akan muncul di sini setelah mereka menerima undangan Anda untuk bergabung dengan tim perawatan.",
      pendingInvitationsCount: "Undangan tertunda ({count})",
      acceptInvitations:
        "Terima undangan ini untuk mulai berkolaborasi dalam perjalanan kesehatan mereka.",
      allCaughtUp: "Semua Terkendali",
      noPendingInvitations: "Tidak ada undangan tertunda saat ini.",
      relationship: "Hubungan:",
      unreadMessages: "Pesan belum dibaca",
      upToDate: "Terkini",
      joined: "Bergabung",
      invited: "Diundang",
      viewMessages: "Lihat pesan",
      manageAccess: "Kelola akses",
      invitationPending: "Undangan tertunda",
      reviewInvitation: "Tinjau undangan",
      justNow: "baru saja",
      priorityInbox: {
        title: "Kotak Masuk Prioritas",
        description: "Item mendesak yang membutuhkan perhatian segera.",
        viewAll: "Lihat seluruh antrean",
      },
      upcomingTasks: {
        title: "Tugas Mendatang",
        description: "Tugas terjadwal dan tenggat waktu untuk pasien Anda.",
        empty: "Tidak ada tugas mendatang.",
        dueToday: "Jatuh tempo hari ini",
        overdueLabel: "Tugas Terlambat",
      },
      quickActions: {
        openQueue: "Buka Antrean",
        newMessage: "Pesan Baru",
        viewPatients: "Lihat Pasien",
      },
      creditsCard: {
        title: "Kredit",
        unavailable: "Kredit tidak tersedia",
        cta: "Beli kredit",
        analysesRemaining: {
          singular: "analisis tersisa",
          pluralTemplate: "analisis tersisa",
        },
        balance: "Saldo",
        freeTrial: "Uji coba gratis",
        used: "Terpakai",
        freeTrialProgress: "{remaining} dari {total} kredit gratis tersisa",
      },
      proxy: {
        sectionTitle: "Pasien Kuasa",
        createButton: "Buat Pasien Kuasa",
        createTitle: "Buat Pasien Kuasa",
        createDescription:
          "Buat akun pasien yang Anda kelola atas nama mereka.",
        creating: "Membuat…",
        nameLabel: "Nama lengkap",
        dateOfBirthLabel: "Tanggal lahir",
        primaryDiagnosisLabel: "Diagnosis utama",
        diagnosisStageLabel: "Stadium diagnosis",
        namePlaceholder: "Nama lengkap",
        diagnosisPlaceholder: "misal, Kanker Payudara",
        stagePlaceholder: "misal, Stadium II",
        emptyState:
          "Belum ada pasien kuasa. Buat satu untuk mengelola catatan pasien atas nama mereka.",
        managingBanner: "Mengelola atas nama {patientName}",
        scopeDescription:
          "Catatan, tugas, dan alur kerja yang disetujui tersedia. Pesan dan persetujuan riset tidak tersedia.",
        backToOverview: "Kembali ke ringkasan",
        deleteConfirm:
          "Apakah Anda yakin ingin menghapus pasien kuasa ini? Data mereka tidak akan bisa diakses lagi.",
        deleteButton: "Hapus Pasien Kuasa",
        settings: "Buka dasbor",
        settingsTitle: "Pengaturan Pasien",
        maxReached: "Anda telah mencapai batas maksimum {max} pasien kuasa.",
      },
      recentActivity: "Aktivitas Terbaru",
    },
    billing: {
      breadcrumb: "Penagihan",
      pageTitle: "Penagihan & Kredit",
      pageDescription: "Kelola kredit Anda dan lihat riwayat transaksi",
      stripeProduct: {
        name: "Kredit Analisis",
        descriptionTemplate:
          "Kredit untuk layanan analisis berbasis AI. {creditsPerAnalysis} kredit = 1 analisis.",
      },
      apiErrors: {
        paymentNotConfigured: "Pemrosesan pembayaran tidak dikonfigurasi",
        invalidJsonBody: "Body JSON tidak valid",
        invalidCreditsTemplate:
          "Kredit harus berupa bilangan bulat yang lebih besar atau sama dengan {minCredits}",
        checkoutFailed: "Gagal membuat checkout",
      },
      balance: {
        title: "Saldo Kredit",
        subtitle: "Gunakan kredit untuk menjalankan analisis berbasis AI",
        availableLabel: "kredit tersedia",
        readyToUseTemplate: {
          singular: "1 kredit siap digunakan",
          pluralTemplate: "{count} kredit siap digunakan",
        },
        reservedSuffixTemplate:
          ", ditambah {count} yang dicadangkan untuk pekerjaan yang sedang berjalan",
        freeTrialRunsTemplate: {
          singular: "1 kredit gratis tersisa",
          pluralTemplate: "{count} kredit gratis tersisa",
        },
        freeTrialCreditsTemplate: {
          singular: "1 kredit uji coba gratis tersedia",
          pluralTemplate: "{count} kredit uji coba gratis tersedia",
        },
        lifetimePurchased: "Total dibeli",
        lifetimeUsed: "Total digunakan",
        purchaseCta: "Beli Kredit",
        compactLabel: {
          singular: "1 kredit",
          pluralTemplate: "{count} kredit",
        },
        freeTrialBadge: {
          singular: "1 kredit gratis",
          pluralTemplate: "{count} kredit gratis",
        },
        creditDeductedToastTitle: "Kredit digunakan",
        creditDeductedToastMessage: {
          singular: "1 kredit telah dipotong",
          pluralTemplate: "{count} kredit telah dipotong",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Uji Coba Gratis Berakhir",
          insufficient: "Kredit Diperlukan",
        },
        descriptions: {
          expired:
            "Anda telah menggunakan semua kredit uji coba gratis. Beli kredit untuk terus menggunakan {serviceName}.",
          insufficient:
            "Kredit Anda tidak cukup untuk menjalankan {serviceName}. Setiap analisis memerlukan {credits} kredit.",
        },
        serviceNameFallback: "layanan ini",
        balanceLabel: {
          singular: "1 kredit tersedia",
          pluralTemplate: "{count} kredit tersedia",
        },
        freeTrialRunsLabel: {
          singular: "1 uji coba gratis tersisa",
          pluralTemplate: "{count} uji coba gratis tersisa",
        },
        freeTrialCreditsLabel: {
          singular: "1 kredit uji coba gratis",
          pluralTemplate: "{count} kredit uji coba gratis",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Beli Kredit",
          viewBilling: "Lihat Penagihan",
        },
        banner: {
          title: "Kredit diperlukan untuk menjalankan analisis",
          purchase: "Beli",
        },
      },
      purchaseDialog: {
        title: "Beli Kredit",
        descriptionTemplate:
          "{creditsPerAnalysis} kredit = 1 analisis. ${pricePerCredit} per kredit (${pricePerAnalysis} per analisis).",
        quickSelectLabel: "Pilihan Cepat",
        popularBadge: "Populer",
        analysisCount: {
          singular: "1 analisis",
          pluralTemplate: "{count} analisis",
        },
        customAmountLabel: "Atau masukkan jumlah khusus",
        customAmountPlaceholder: "Minimal {minCredits} kredit",
        customAmountError: "Minimal pembelian {minCredits} kredit (1 analisis)",
        summaryLabel: "{count} kredit",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "Beli {credits} Kredit seharga ${price}",
          processing: "Memproses…",
        },
        stripeNote: "Pembayaran aman didukung oleh Stripe",
      },
      pricing: {
        title: "Harga",
        description: "Harga sederhana dan transparan untuk layanan AI",
        perCredit: "Per Kredit",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} kredit = 1 analisis (${pricePerAnalysis} per analisis)",
        bullets: {
          cached: "Melihat hasil tersimpan selalu gratis",
          refund: "Pengembalian dana penuh jika analisis gagal",
          neverExpire: "Kredit tidak pernah kedaluwarsa",
        },
        purchaseCta: "Beli Kredit",
      },
      transactions: {
        title: "Riwayat Transaksi",
        description: "Transaksi kredit terbaru Anda",
        empty: "Belum ada transaksi",
        headers: {
          date: "Tanggal",
          type: "Jenis",
          service: "Layanan",
          description: "Deskripsi",
          amount: "Jumlah",
        },
        badgeLabels: {
          purchase: "Pembelian",
          usage: "Digunakan",
          freeTrial: "Uji coba gratis",
          refund: "Pengembalian dana",
          reservation: "Dicadangkan",
          release: "Dilepas",
        },
        serviceLabels: {
          document_ingestion: "Unggah & pemrosesan dokumen",
          guideline_analysis: "Analisis Interpretasi Pedoman",
          guideline_recommendation: "Rekomendasi Interpretasi Pedoman",
          second_opinion: "Opini Kedua",
          deep_search: "Pencarian Mendalam",
          trial_matcher: "Pencocokan Uji Klinis",
          molecular_tumor_board: "Interpretasi Patologi Molekuler",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "Pusat Dokumen",
      breadcrumb: "Dokumen",
      pageTitle: "Pusat Dokumen Anda",
      pageDescription:
        "Unggah dan kelola catatan kesehatan Anda. Polaris akan merangkum dan menyoroti detail penting saat diproses.",
      mobileSummary: {
        text: "Unggah dan kelola catatan kesehatan Anda dengan ringkasan AI cepat.",
        nextStep: "Unggah dokumen",
      },
      untitledDocument: "Dokumen tanpa judul",
      upload: {
        dragDrop: "Seret dan lepas dokumen di sini, atau ",
        browse: "pilih berkas",
        acceptsTemplate:
          "Mendukung PDF, JPEG, PNG · hingga {size}MB per berkas",
        modes: {
          single: "Dokumen tunggal",
          multipage: "Laporan banyak halaman",
        },
        recoveredReport: {
          title: "Laporan banyak halaman",
          description: "Tambahkan foto halaman sesuai urutan.",
          addPages: "Tambah halaman",
          fallbackName: "Laporan yang dipulihkan",
          pageCountError:
            "Laporan beberapa halaman harus menyertakan 2 hingga 15 halaman.",
          upload: "Unggah laporan yang dipulihkan",
          pageLabelTemplate: "Halaman {page}",
          removePage: "Hapus halaman",
          moveEarlier: "Pindahkan lebih awal",
          moveLater: "Pindahkan lebih akhir",
          minPagesMessage: "Tambahkan setidaknya 2 halaman.",
          maxPagesMessage: "Maksimal 15 halaman per laporan yang dipulihkan.",
          successTemplate:
            "{file} diunggah sebagai satu laporan yang dipulihkan.",
        },
        features: {
          triage: {
            title: "Pemilahan Cerdas",
            description:
              "Dokumen langsung masuk antrean ekstraksi AI segera setelah diunggah.",
          },
          storage: {
            title: "Penyimpanan Aman",
            description:
              "Berkas disimpan di bucket Cloudflare yang dikonfigurasi. Pemrosesan AI opsional hanya dapat memakai penyedia yang diungkapkan jika diaktifkan secara tegas.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} bukan jenis berkas yang didukung.",
          tooLargeTemplate: "{file} melebihi batas {size}MB.",
          successTemplate: "{file} berhasil diunggah.",
          unexpectedResponse: "Respons server tidak terduga.",
          unsupportedFileSignature: "Tanda tangan file tidak didukung.",
          signatureNotRecognised:
            "Tanda tangan file tidak dikenali. Unggah file PDF, JPEG, atau PNG.",
          mimeMismatchWarningTemplate:
            "Terdeteksi konten {detectedMime} meskipun file dideklarasikan sebagai {declaredMime}.",
          uploadFailed: "Gagal mengunggah berkas. Silakan coba lagi.",
          uploadQueuedForRetry:
            "Dokumen telah diunggah, tetapi pemrosesan belum dapat dimulai. Kami akan mencoba lagi secara otomatis.",
          paymentRequiredToast:
            "Tambahkan kredit untuk mengunggah dan memproses dokumen.",
          onlyPatientsCanUploadDocuments:
            "Hanya pasien yang dapat mengunggah dokumen.",
          documentFileRequired: "File dokumen wajib diisi.",
          processingStarted: "Dokumen diunggah. Pemrosesan telah dimulai.",
          unreachable: "Tidak dapat menjangkau server.",
          duplicate: {
            alreadyUploadedToast: "Berkas ini sudah diunggah.",
            alreadyUploadedInline: "Sudah diunggah.",
            viewDocument: "Lihat dokumen",
          },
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
        updatedTemplate: "Diperbarui {relative}",
        source: "Sumber",
        notSummarized:
          "Dokumen ini masih diproses. Ringkasan AI akan muncul di sini setelah siap.",
        tokensProcessed: "{count} token diproses",
        highlightedFindings: "Temuan Penting",
        fullText: "Teks Lengkap",
        clinicalNotes: "Catatan Klinis",
        original: "Asli",
        inlineViewer: "Penampil Dokumen",
        structuredTextNotAvailable:
          "Teks terstruktur belum tersedia untuk dokumen ini. Coba proses ulang setelah OCR selesai.",
        reviewTab: "Tinjauan",
        reviewInstructions:
          "Sunting ringkasan Markdown di bawah ini. Perubahan akan menggantikan hasil AI pada tab Teks Lengkap.",
        reviewPlaceholder:
          "Tambahkan Markdown yang sudah dirapikan untuk dibaca oleh pasien dan asisten.",
        tabs: {
          summary: "Ringkasan",
          fullText: "Teks lengkap",
          original: "Asli",
          review: "Tinjauan",
        },
        validation: {
          addMarkdownBeforeSave: "Tambahkan konten Markdown sebelum menyimpan.",
          addMarkdownBeforeReview:
            "Tambahkan konten Markdown sebelum menandai sudah ditinjau.",
        },
        actionMessages: {
          missingDocumentReference: "Referensi dokumen tidak ditemukan.",
          retryQueued: "Percobaan ulang masuk antrean.",
          invalidPriority: "Prioritas tidak valid.",
          priorityUpdatedTemplate: "Prioritas diperbarui menjadi {priority}.",
          priorityAlreadySetTemplate:
            "Dokumen sudah disetel ke prioritas {priority}.",
          noteRequired: "Catatan wajib diisi.",
          annotationAdded: "Catatan ditambahkan.",
          invalidAnnotationPayload: "Payload anotasi tidak valid.",
          unsupportedAction: "Aksi tidak didukung.",
          requestFailed: "Permintaan gagal. Silakan coba lagi.",
          onlyPatientsCanManageDocuments:
            "Hanya pasien yang dapat mengelola dokumen.",
          documentDetailsUpdated: "Detail dokumen diperbarui.",
          documentRemoved: "Dokumen dihapus.",
          onlyPatientsCanEditDocuments:
            "Hanya pasien yang dapat mengedit dokumen.",
          markdownContentRequired: "Konten Markdown wajib diisi.",
          documentMarkdownUpdated: "Markdown dokumen diperbarui.",
          onlyPatientsCanReprocessDocuments:
            "Hanya pasien yang dapat memproses ulang dokumen.",
          documentReprocessingRequested:
            "Permintaan pemrosesan ulang dokumen dikirim.",
          documentNotFound: "Dokumen tidak ditemukan.",
          documentDataUnavailable: "Data dokumen tidak tersedia.",
          documentQueueNotConfigured:
            "Antrean dokumen belum dikonfigurasi. Silakan hubungi dukungan.",
          documentTypeCannotBeReprocessedAutomatically:
            "Jenis dokumen ini tidak dapat diproses ulang secara otomatis.",
          noMetadataChangesDetected:
            "Tidak ada perubahan metadata yang terdeteksi.",
          documentNotProcessedYet:
            "Dokumen belum diproses. Silakan coba lagi nanti.",
          structuredDataUpdateFailed:
            "Markdown Anda sudah disimpan, tetapi kami tidak dapat memperbarui data terstruktur. Silakan coba lagi.",
          unsupportedExportFormat: "Format ekspor tidak didukung.",
        },
        status: {
          saving: "Menyimpan…",
          notReviewed: "Belum ditinjau",
          reviewedByCareTeam: " · Ditinjau oleh tim perawatan",
          reviewedTemplate: "Ditinjau {relative}{reviewer}",
        },
        processing: {
          completed: "Selesai",
          failed: "Gagal",
          canceled: "Dibatalkan",
          manualReview: "Tinjauan manual",
          queued: "Dalam antrean",
          steps: {
            contentIngestion: "Pengambilan konten…",
            geminiExtraction: "Ekstraksi AI…",
            structuredExtraction: "Ekstraksi terstruktur…",
            entityPersistence: "Penyimpanan entitas…",
            processing: "Memproses…",
          },
        },
        markAsReviewed: "Tandai Sudah Ditinjau",
        saveChanges: "Simpan Perubahan",
        reviewOptionalLabel: "Langkah opsional",
        notReviewedYet: "Belum ditinjau.",
        reviewStatusNotReviewed: "Belum ditinjau",
        reviewedByCareTeam: "Ditinjau oleh tim perawatan",
        reprocessWithGemini: "Proses Ulang dengan AI",
        reprocessing: "Memproses ulang…",
        extractionDetails: "Detail Ekstraksi",
        extractionModelLabel: "Model",
        extractionLatencyLabel: "Latensi",
        extractionFileSizeLabel: "Ukuran Berkas",
        extractionStrategyLabel: "Strategi",
        extractionReviewedLabel: "Status Tinjauan",
        manualReviewLabel: "Tinjauan Manual",
        geminiPdfLabel: "AI PDF",
        geminiImageLabel: "Gambar AI",
        downloadOriginal: "Unduh Asli",
        addNotePlaceholder: "Tambahkan catatan atau observasi…",
        contextOptional: "Konteks (opsional)",
        useSelectedText: "Gunakan teks terpilih",
        pasteExcerptPlaceholder:
          "Tempel kutipan relevan atau biarkan Polaris menangkap sorotan.",
        maxCharacters:
          "Maks 500 karakter. Pilihan disimpan bersama catatan Anda.",
        saving: "Menyimpan…",
        saveNote: "Simpan Catatan",
        notesAndHighlights: "Catatan & Sorotan",
        noAnnotations:
          "Belum ada anotasi. Catat hal penting atau pertanyaan untuk didiskusikan dengan tim perawatan.",
        added: "Ditambahkan",
        documentMetadata: "Metadata Dokumen",
        operationalDetails: "Detail operasional dan pelacakan.",
        priority: "Prioritas",
        version: "v{version}",
        uploadedLabel: "Diunggah",
        checksum: "Checksum",
        lastUpdate: "Pembaruan Terakhir",
        archived: "Diarsipkan",
        downloadOriginalButton: "Unduh Asli",
        openInNewTab: "Buka di Tab Baru",
        documentDetails: "Detail Dokumen",
        titleLabel: "Judul",
        titlePlaceholder: "mis. Laporan MRI",
        documentTypeLabel: "Jenis Dokumen",
        documentTypePlaceholder: "Hasil lab, pencitraan, rujukan…",
        retryIngestion: "Coba Lagi Penyerapan",
        jobStatus: {
          completed: "Selesai",
          failed: "Gagal",
          canceled: "Dibatalkan",
          needsManualReview: "Perlu Tinjauan Manual",
          queued: "Dalam Antrean",
          processing: "Memproses…",
          contentIngestion: "Penyerapan Konten…",
          geminiExtraction: "Ekstraksi AI…",
          structuredExtraction: "Ekstraksi Terstruktur…",
          entityPersistence: "Menyimpan Entitas…",
        },
        requeuing: "Mengantre ulang…",
        retryIngestionDescription:
          "Kirim ulang dokumen ini ke antrean penyerapan. Gunakan jika pemrosesan macet atau gagal.",
        returnToStandardPriority: "Kembali ke Prioritas Standar",
        escalateToHighPriority: "Tingkatkan ke Prioritas Tinggi",
        standardPriorityDescription:
          "Prioritas standar merutekan dokumen melalui antrean batch reguler.",
        highPriorityDescription:
          "Prioritas tinggi memindahkan dokumen ke jalur cepat.",
        updating: "Memperbarui…",
        dangerZone: "Zona Bahaya",
        dangerZoneDescription:
          "Menghapus akan menghilangkan dokumen ini beserta wawasannya secara permanen.",
        deleteDocument: "Hapus Dokumen",
        deleteDocumentTitle: "Hapus dokumen ini?",
        deleteDocumentDescription:
          "Tindakan ini tidak dapat dibatalkan. Berkas asli, anotasi, dan wawasan AI akan dihapus selamanya.",
        cancel: "Batal",
        delete: "Hapus",
        deleting: "Menghapus…",
        aiInsight: "Wawasan AI",
        summariesGenerated:
          "Ringkasan dihasilkan dari konten dokumen yang diperkaya.",
        notProcessed: "Dokumen ini belum diproses oleh asisten AI.",
        tokensProcessedLabel: "Token diproses: {count}",
        processingHistory: "Riwayat Pemrosesan",
        queueAttempts: "Upaya antrean, percobaan ulang, dan info kesalahan.",
        noJobs: "Belum ada pekerjaan tercatat untuk dokumen ini.",
        queued: "Dalam antrean",
        statusLabel: "Status",
        attempts: "Upaya",
        completed: "Selesai",
        error: "Kesalahan",
        extractedEntities: "Entitas Terekstrak",
        structuredValues: "Nilai terstruktur yang ditangkap selama analisis.",
        noEntities: "Tidak ada entitas terstruktur yang diekstrak.",
        type: "Jenis",
        value: "Nilai",
        confidence: "Keyakinan",
        revisionHistory: "Riwayat Revisi",
        loggedActions: "Tindakan dan versi yang tercatat untuk dokumen ini.",
        exportAudit: "Ekspor Audit (CSV)",
        noRevisions: "Belum ada revisi tercatat.",
      },
      list: {
        error: {
          title: "Ada masalah saat memuat dokumen Anda.",
          retryLabel: "Coba Lagi",
        },
        filters: {
          all: "Semua",
          pending: "Tertunda",
          processing: "Diproses",
          manual_review: "Tinjauan Manual",
          ready: "Siap",
          failed: "Gagal",
          archived: "Diarsipkan",
        },
        table: {
          document: "Dokumen",
          status: "Status",
          priority: "Prioritas",
          uploaded: "Waktu Unggah",
          documentDate: "Tanggal",
          documentDateMissing: "Tetapkan tanggal",
          documentDateAwaitingExtraction: "Menunggu ekstraksi",
          documentDateTooltip: "Klik untuk mengubah tanggal dokumen",
          documentDateUpdated: "Tanggal dokumen diperbarui.",
          queueStatus: "Status Antrean",
          summary: "Ringkasan",
          viewSummaryAriaTemplate: "Lihat ringkasan untuk {title}",
          aiStatus: "Status AI",
          queueStatusNoJobs: "Tidak ada tugas tertunda",
          queueStatusWaitingTemplate: "Menunggu analisis sejak {time}",
          queueStatusNotAvailable: "tidak tersedia",
          summaryAwaiting: "Menunggu wawasan AI",
          aiInsight: "Wawasan AI",
          documentUntitled: "Dokumen Tanpa Judul",
          documentUnknownType: "Jenis Tidak Dikenal",
          mobileViewDetails: "Lihat Detail",
          mobileDownload: "Unduh",
          mobileShowingTemplate: "Menampilkan {count} dokumen",
        },
        empty: {
          message:
            "Tidak ada dokumen yang cocok dengan filter. Coba pilih status lain.",
        },
        recoveredReport: {
          pageCountTemplate: "{count} halaman dipulihkan",
        },
        rowActions: {
          ariaLabel: "Buka tindakan dokumen",
          viewDetails: "Lihat Detail",
          downloadOriginal: "Unduh Asli",
          delete: "Hapus",
          confirmTitle: "Hapus dokumen?",
          confirmDescription:
            "Tindakan ini akan menghapus dokumen dan semua data terkait secara permanen, termasuk peristiwa linimasa, biomarker, wawasan AI, anotasi, dan ringkasan tersimpan. Tindakan ini tidak dapat dibatalkan.",
          confirmCancel: "Batal",
          confirmDelete: "Hapus",
          confirmDeleting: "Menghapus…",
          toastDeleted: "Dokumen telah dihapus.",
        },
        actions: {
          loadMore: "Muat lebih banyak dokumen",
          loadingMore: "Memuat…",
        },
      },
    },
    assistant: {
      metaTitle: "Ruang Kerja Asisten",
      threadFallbackTitle: "Percakapan tanpa judul",
      sessionFromTemplate: "Sesi dari {started}",
      actions: {
        missingSessionId: "ID sesi tidak ditemukan",
        unsupportedAction: "Tindakan tidak didukung",
      },
      apiErrors: {
        invalidRequestBody: "Body permintaan tidak valid",
        missingMessages: "Pesan tidak ada",
        missingSessionId: "ID sesi tidak ada",
        sessionNotFoundOrArchived: "Sesi tidak ditemukan atau diarsipkan",
        emptyPrompt: "Prompt kosong",
        failedToProcessRequest: "Gagal memproses permintaan chat",
      },
      breadcrumb: "Asisten",
      heroTitle: "Ruang Kerja Asisten AI",
      heroDescription:
        "Lanjutkan percakapan, gunakan instruksi cepat, dan terima respons AI secara langsung yang memahami konteks situasi Anda.",
      sidebar: {
        title: "Percakapan",
        description: "Kembali ke percakapan sebelumnya atau mulai yang baru.",
        newChatAria: "Mulai chat baru",
        empty:
          "Belum ada percakapan. Mulai chat baru untuk memulai perjalanan Anda bersama AI.",
      },
      header: {
        newConversation: "Percakapan Baru",
        updatedAgo: "Diperbarui {distance}",
        readyFirstMessage: "Siap menerima pesan pertama Anda",
        messagesCount: "{count} pesan",
      },
      input: {
        placeholder:
          "Mintalah ringkasan, langkah selanjutnya, atau saran tindak lanjut kepada asisten…",
      },
      reliability: {
        inputLabel: "Kirim pesan ke asisten kesehatan AI",
        retry: "Coba lagi",
        stop: "Hentikan",
        incompleteResponse:
          "Respons terputus dan mungkin belum lengkap. Tinjau dengan saksama atau coba lagi.",
        safetyNotice:
          "Polaris adalah asisten AI, bukan klinisi, dan obrolan ini tidak dipantau. Jangan gunakan untuk keadaan darurat. Jika ini mungkin keadaan darurat, hubungi layanan darurat setempat sekarang.",
      },
      toasts: {
        sendFailed: "Gagal mengirim pesan. Silakan coba lagi.",
        selectConversation: "Pilih percakapan sebelum mengirim pesan.",
        waitStreaming: "Mohon tunggu hingga respons saat ini selesai.",
      },
      stats: {
        online: "Online & siap membantu",
        idle: "Tidak aktif",
        prompts: "Instruksi",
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
        title: "Mulai Percakapan Anda",
        description:
          "Ajukan pertanyaan tentang dokumen Anda, persiapkan kunjungan mendatang, atau minta ringkasan untuk dibagikan ke tim pengasuh. Asisten AI siap mendampingi Anda di setiap langkah.",
        features: {
          documentAnalysis: "Analisis dokumen",
          visitPreparation: "Persiapan kunjungan",
          healthSummaries: "Ringkasan kesehatan",
          biomarkerInsights: "Wawasan biomarker",
        },
      },
    },
    messages: {
      breadcrumb: "Pesan",
      pageTitle: "Pesan Aman",
      pageDescriptionPatient:
        "Berkomunikasi dengan tim pengasuh Anda secara aman.",
      pageDescriptionCaregiver: "Berkomunikasi dengan pasien Anda secara aman.",
      threadsTitle: "Percakapan",
      tabs: {
        all: "Semua",
        archived: "Diarsipkan",
      },
      search: {
        placeholder: "Cari percakapan…",
        noMatches: "Tidak ada hasil yang ditemukan",
        noConversations: "Belum ada percakapan",
      },
      dateSeparator: {
        today: "Hari ini",
        yesterday: "Kemarin",
      },
      newMessagesDivider: "Pesan baru",
      actions: {
        messageActions: "Tindakan pesan",
        copy: "Salin teks",
        delete: "Hapus pesan",
        deleteConfirm: "Apakah Anda yakin ingin menghapus pesan ini?",
      },
      dropdown: {
        viewProfile: "Lihat Profil",
        archiveThread: "Arsipkan Percakapan",
        blockUser: "Blokir Pengguna",
      },
      archive: {
        button: "Arsipkan",
        unarchive: "Batalkan arsip",
        showArchived: "Tampilkan arsip",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "Mendekati batas karakter",
        attachFile: "Lampirkan file",
        attachFileComingSoon: "Lampirkan file (Segera hadir)",
      },
      emptyThreads: {
        title: "Belum ada percakapan",
        descriptionPatient:
          "Mulailah dengan mengundang anggota tim pengasuh ke lingkaran perawatan Anda.",
        descriptionCaregiver:
          "Tunggu hingga pasien mengundang Anda ke tim pengasuh mereka.",
      },
      selectThread: {
        title: "Pilih percakapan",
        description: "Pilih percakapan dari daftar untuk melihat pesan.",
      },
      threadItem: {
        noMessages: "Belum ada pesan",
      },
      threadEmptyState: {
        title: "Mulai percakapan",
        description: "Kirim pesan pertama untuk memulai.",
      },
      statusLabels: {
        sending: "Mengirim",
        sent: "Terkirim",
        delivered: "Tersampaikan",
        read: "Dibaca",
      },
      statusAriaTemplate: "Pesan {status}",
      input: {
        label: "Ketik pesan Anda",
        placeholder: "Ketik pesan… (Cmd/Ctrl + Enter untuk mengirim)",
        shortcutHint: "Tekan Cmd/Ctrl + Enter untuk mengirim",
        sendAria: "Kirim pesan",
      },
      toasts: {
        sent: "Pesan terkirim",
        sentLive: "Pesan berhasil dikirim",
        sendFailed: "Gagal mengirim pesan",
        deleted: "Pesan dihapus",
        archived: "Percakapan diarsipkan",
        unarchived: "Percakapan dibatalkan arsipnya",
        copied: "Pesan disalin",
      },
      apiErrors: {
        failedToGetThread: "Gagal mengambil thread.",
        failedToGetMessages: "Gagal mengambil pesan.",
        failedToGetThreads: "Gagal mengambil daftar thread.",
        threadIdAndContentRequired: "ID thread dan konten wajib diisi.",
        contentRequired: "Pesan tidak boleh kosong.",
        contentTooLong: "Pesan terlalu panjang (maks. 10.000 karakter).",
        threadIdRequired: "ID thread wajib diisi.",
        messageIdRequired: "ID pesan wajib diisi.",
        invalidAction: "Aksi tidak valid.",
        failedToSendMessage: "Gagal mengirim pesan.",
        failedToMarkRead: "Gagal menandai pesan sebagai dibaca.",
        failedToArchiveThread: "Gagal mengarsipkan thread.",
        failedToDeleteMessage: "Gagal menghapus pesan.",
      },
    },
    caregivers: {
      metaTitle: "Tim Pengasuh Saya",
      breadcrumb: "Tim Pengasuh",
      patientNameFallback: "Pasien",
      actions: {
        inviteErrorRole:
          "Hanya pasien yang dapat mengundang anggota tim pengasuh.",
        emailRequired: "Email wajib diisi.",
        maxInvitesError:
          "Anda telah mencapai batas maksimal undangan tertunda (10). Harap tunggu undangan yang ada diterima atau batalkan sebelum mengirim lagi.",
        inviteErrorGeneric: "Tidak dapat mengirim undangan.",
        invalidRequest: "Permintaan tidak valid.",
        updateError: "Tidak dapat memperbarui izin tim pengasuh.",
        revokeError: "Tidak dapat mencabut akses.",
        respondErrorRole:
          "Hanya pasien yang dapat menyelesaikan permintaan kelola akses.",
        respondErrorGeneric: "Tidak dapat memperbarui permintaan akses ini.",
        resendErrorRole: "Hanya pasien yang dapat mengirim ulang undangan.",
        resendErrorGeneric: "Tidak dapat mengirim ulang undangan.",
        unsupportedAction: "Tindakan tidak didukung.",
        successInvite: "Undangan terkirim",
        successAccessRevoked: "Akses dicabut",
        successPermissionsUpdated: "Izin tim pengasuh diperbarui",
        successRequestUpdated: "Permintaan akses diperbarui.",
        successResend: "Undangan berhasil dikirim ulang",
        newRequestToast: "Permintaan kelola akses diterima",
        newRequestDesc: "Tinjau dan tanggapi di bawah.",
      },
      apiErrors: {
        acceptRoleRequired:
          "Hanya anggota tim pengasuh yang dapat menerima undangan.",
        relationshipIdRequired: "ID hubungan wajib diisi.",
        acceptFailed: "Gagal menerima undangan.",
        revokeFailed: "Gagal mencabut akses.",
      },
      pageTitle: "Tim Pengasuh Saya",
      pageDescriptionTemplate:
        "{name}, undang anggota keluarga atau teman untuk membantu Anda tetap teratur. Anda mengontrol apa yang dapat mereka lihat dan dapat mencabut akses kapan saja.",
      invite: {
        title: "Undang seseorang",
        description:
          "Kirim email undangan. Mereka perlu membuat akun atau masuk untuk menerimanya.",
        form: {
          emailLabel: "Email",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Hubungan (opsional)",
          relationshipPlaceholder: "Ibu, pasangan, teman…",
          sendButton: "Kirim Undangan",
        },
        validation: {
          alreadyInvited: "Orang ini sudah memiliki undangan tertunda.",
          alreadyMember:
            "Orang ini sudah menjadi bagian dari tim pengasuh Anda.",
        },
      },
      empty: {
        title: "Belum ada anggota tim pengasuh",
        description:
          "Undang seseorang untuk mendampingi Anda dengan berbagi data kesehatan secara aman.",
      },
      active: {
        title: "Tim pengasuh aktif ({count})",
        description:
          "Anggota ini telah menerima undangan dan dapat mengakses data Anda.",
      },
      pending: {
        title: "Undangan tertunda ({count})",
        description: "Menunggu anggota tim pengasuh menerima undangan.",
      },
      revoked: {
        title: "Akses dicabut ({count})",
        description: "Anggota ini tidak lagi memiliki akses.",
      },
      activity: {
        title: "Aktivitas tim pengasuh",
        emptyMessage: "Tim pengasuh Anda belum mengakses ruang kerja Anda.",
      },
      manageRequests: {
        title: "Kelola permintaan akses",
        description:
          "Anggota tim pengasuh dapat meminta izin tingkat kelola dari ruang kerja Dukungan. Setujui atau tolak permintaan tersebut di bawah.",
        caregiverNameFallback: "Anggota Tim Pengasuh",
        emailPending: "Email tertunda",
        requestedTemplate: "Diminta {time}",
        pendingReview: "Menunggu tinjauan",
        actions: {
          grant: "Berikan akses kelola",
          deny: "Tolak permintaan",
        },
      },
      card: {
        access: {
          canEditTitle: "Dapat menyunting data",
          canEditDescription:
            "Anggota ini dapat menambah atau mengubah data Anda.",
          viewOnlyTitle: "Akses hanya lihat",
          viewOnlyDescription:
            "Anggota ini dapat melihat pembaruan tetapi tidak dapat menyunting.",
          editToggleLabel: "Hak penyuntingan",
          editToggleAriaEnable: "Aktifkan hak sunting untuk {name}",
          editToggleAriaDisable: "Nonaktifkan hak sunting untuk {name}",
        },
        meta: {
          invited: "Diundang {time}",
          accepted: "Diterima {time}",
          revoked: "Dicabut {time}",
        },
        invitationExpiry: {
          expiredTemplate: "Undangan kedaluwarsa {time}",
          expiresTemplate: "Undangan akan kedaluwarsa {time}",
        },
        actions: {
          resendInvitation: "Kirim ulang undangan",
          cancelInvitation: "Batalkan undangan",
        },
        dialogs: {
          cancelInvitation: {
            title: "Batalkan undangan?",
            descriptionTemplate:
              "Anda yakin ingin membatalkan undangan untuk {name}? Mereka tidak akan bisa menerima undangan ini lagi.",
            cancel: "Pertahankan undangan",
            confirm: "Ya, batalkan undangan",
          },
          revokeAccess: {
            title: "Cabut akses?",
            descriptionTemplate:
              "Anda yakin ingin mencabut akses untuk {name}? Mereka akan langsung kehilangan akses ke informasi kesehatan Anda.",
            cancel: "Pertahankan akses",
            confirm: "Ya, cabut akses",
          },
        },
        permissionsSheet: {
          title: "Izin",
          viewDetailsAria: "Lihat detail izin",
          descriptionTemplate: "Tingkat akses: {level}",
          whatTheyCanDo: "Yang dapat mereka lakukan",
          levels: {
            manage: "Kelola",
            view: "Hanya lihat",
          },
          items: {
            viewDocuments: {
              label: "Lihat dokumen",
              description: "Dapat melihat dokumen yang diunggah",
            },
            uploadDocuments: {
              label: "Unggah dokumen",
              description: "Dapat mengunggah dokumen baru",
            },
            readMessages: {
              label: "Baca pesan",
              description: "Dapat melihat utas pesan",
            },
            sendMessages: {
              label: "Kirim pesan",
              description: "Dapat mengirim pesan kepada Anda dan tim Anda",
            },
            viewTasks: {
              label: "Lihat tugas",
              description: "Dapat melihat daftar tugas dan pekerjaan Anda",
            },
            manageTasks: {
              label: "Kelola tugas",
              description: "Dapat membuat, mengedit, dan menyelesaikan tugas",
            },
          },
        },
        revokeButton: "Cabut akses",
        sendingInvitation: "Mengirim undangan…",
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
        permissionsUpdated: "Izin tim pengasuh diperbarui",
      },
    },
    patients: {
      breadcrumb: "Pasien Saya",
      pageTitle: "Pasien Saya",
      pageDescriptionTemplate:
        "{name}, Anda memiliki akses aman ke data kesehatan pasien yang mengundang Anda. Anda dapat meninjau riwayat kesehatan mereka dan berkomunikasi lewat pesan aman.",
      empty: {
        title: "Belum ada pasien",
        description:
          "Tunggu hingga pasien mengundang Anda ke tim pengasuh mereka. Setelah Anda menerima, mereka akan muncul di sini.",
      },
      active: {
        title: "Pasien aktif ({count})",
        description:
          "Anda memiliki akses ke data kesehatan dan pesan pasien-pasien ini.",
      },
      pending: {
        title: "Undangan tertunda ({count})",
        description:
          "Pasien-pasien ini telah mengundang Anda, tetapi Anda belum menerimanya.",
      },
      card: {
        relationshipPrefix: "Hubungan: {relationship}",
        status: {
          pending: "Tertunda",
          accepted: "Diterima",
          revoked: "Dicabut",
        },
        meta: {
          invited: "Diundang {time}",
          accepted: "Diterima {time}",
        },
        actions: {
          viewWorkspace: "Lihat ruang kerja",
          message: "Kirim pesan",
          acceptInvitation: "Terima undangan",
        },
        pending: "tertunda",
      },
      toasts: {
        invitationAccepted: "Undangan diterima",
      },
    },
    timeline: {
      breadcrumb: "Linimasa",
      pageTitle: "Linimasa Kesehatan Anda",
      mobileSummary: {
        text: "Linimasa terstruktur perjalanan kesehatan Anda, diisi secara otomatis dari rekam medis Anda.",
        nextStep: "Lihat peristiwa terbaru",
      },
      pageDescription:
        "Setiap dokumen yang diproses otomatis menjadi titik waktu penting. Anda dapat memfilter, mengekspor, atau menambahkan peristiwa sendiri untuk melengkapi detail perjalanan Anda.",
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
      moreEventsTemplate: "+{count} peristiwa lainnya",
      eventTypes: {
        milestone: "Tonggak Penting",
        document: "Dokumen",
        biomarker: "Biomarker",
        appointment: "Janji Temu",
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
        upcoming: "Akan Datang",
      },
      severity: {
        low: "Ringan",
        medium: "Sedang",
        high: "Berat",
      },
      filters: {
        label: "Filter peristiwa",
        placeholder: "Filter berdasarkan jenis",
        allEvents: "Semua Peristiwa",
      },
      views: {
        enhanced: "Tampilan Detail",
        classic: "Tampilan Klasik",
      },
      showingCount: "Menampilkan {filtered} dari {total} peristiwa.",
      actions: {
        print: "Cetak Linimasa",
        exportCsv: "Ekspor CSV",
      },
      dateUnknown: "Tanggal tidak diketahui",
      uploadedDateDetailTemplate: "Diunggah {date}",
      empty:
        "Tidak ada peristiwa yang cocok dengan filter ini. Polaris akan terus menambahkan entri baru seiring dokumen diproses.",
      group: {
        unscheduled: "Belum Terjadwal",
      },
      event: {
        sourceLinked: "Sumber: Dokumen tertaut",
      },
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
      mockEvents: {
        initialConsultation: {
          title: "Konsultasi awal",
          description:
            "Pertemuan pertama untuk membahas gejala dan riwayat medis",
        },
        bloodWorkResults: {
          title: "Hasil tes darah",
          description:
            "Hitung darah lengkap dan panel metabolik telah dilakukan",
        },
        mriScan: {
          title: "Pemindaian MRI",
          description: "MRI dilakukan untuk menilai kerusakan sendi",
        },
        treatmentPlanStarted: {
          title: "Rencana perawatan dimulai",
          description: "Fisioterapi dan regimen obat dimulai",
        },
        progressReview: {
          title: "Tinjauan perkembangan",
          description: "Kontrol bulanan untuk memantau perkembangan perawatan",
        },
        biomarkerUpdate: {
          title: "Pembaruan biomarker",
          description: "Penanda inflamasi menunjukkan perbaikan",
        },
        medicalDocumentUpload: {
          title: "Unggah dokumen medis",
          description: "Laporan rujukan spesialis diunggah",
        },
        medicationInteractionAlert: {
          title: "Peringatan: interaksi obat",
          description:
            "Potensi interaksi terdeteksi antara obat yang sedang digunakan",
        },
        followUpAppointment: {
          title: "Janji temu tindak lanjut",
          description: "Tinjauan triwulanan dengan dokter layanan primer",
        },
        newPrescription: {
          title: "Resep baru",
          description: "Resep obat diperbarui",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "Laporan Mandiri Pasien",
        cardDescription:
          "Lihat gejala, suasana hati, dan pengalaman yang dilaporkan pasien.",
        viewOnlyTitle: "Akses Hanya Lihat",
        viewOnlyDescription:
          "Anda memiliki akses baca saja ke laporan mandiri pasien ini. Anda tidak dapat menambahkan entri baru.",
        filterLabel: "Kategori:",
        filterPlaceholder: "Filter berdasarkan kategori",
        filterAll: "Semua Kategori",
        countTemplate: "{count} laporan{s} ditemukan",
        fallbackTitle: "Laporan Mandiri",
        severityLabel: "Tingkat keparahan {value}",
      },
      breadcrumb: "Catatan gejala",
      pageTitle: "Catatan gejala",
      pageDescription:
        "Gejala harian, pembaruan kondisi kesehatan, dan catatan yang dimasukkan pasien.",
      safetyNotice:
        "Catatan ini tidak dipantau terus-menerus oleh Polaris atau tim perawatan Anda. Jangan gunakan untuk keadaan darurat. Jika gejala mungkin mendesak, hubungi layanan darurat setempat atau tim onkologi yang sedang berjaga sekarang.",
      assistantSummary: {
        empty:
          "Belum ada laporan mandiri. Tambahkan catatan singkat agar asisten dapat menemukan pola untuk tim perawatan Anda.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " tentang {symptom}",
        dateLabelTemplate: " dicatat pada {date}",
        summaryOneTemplate:
          "Terbaru: {category}{severityLabel}{symptomLabel}{dateLabel}. Total 1 catatan.",
        summaryManyTemplate:
          "Terbaru: {category}{severityLabel}{symptomLabel}{dateLabel}. Total {count} catatan.",
      },
      filter: {
        label: "Filter laporan",
        placeholder: "Filter berdasarkan kategori",
        all: "Semua Kategori",
      },
      empty:
        "Belum ada laporan untuk filter ini. Tambahkan catatan baru agar asisten tetap mengetahui perkembangan terkini Anda.",
      list: {
        symptom: "Gejala: {value}",
        severity: "Tingkat keparahan: {value}",
      },
      dialog: {
        trigger: "Buat Catatan",
        title: "Buat Laporan Mandiri",
        description:
          "Simpan catatan kesehatan pribadi untuk rekam medis Anda. Catatan ini tidak dipantau terus-menerus oleh Polaris atau tim perawatan Anda.",
        urgent: {
          title: "Dapatkan bantuan mendesak sekarang",
          acknowledge: "Saya mengerti",
        },
        form: {
          categoryLabel: "Kategori",
          categoryPlaceholder: "mis. gejala, suasana hati",
          categorySuggestionsLabel: "Saran kategori",
          categorySuggestions: {
            symptom: "Gejala",
            mood: "Suasana Hati",
            medication: "Obat",
            treatment: "Perawatan",
            sleep: "Tidur",
            energy: "Energi",
          },
          recordedLabel: "Dicatat pada",
          symptomLabel: "Gejala (opsional)",
          symptomPlaceholder: "Apa yang berubah?",
          severityLabel: "Tingkat Keparahan",
          severityPlaceholder: "Pilih tingkat keparahan",
          severityOptions: {
            none: "Tidak ada",
            mild: "Ringan",
            moderate: "Sedang",
            severe: "Berat",
            critical: "Kritis",
          },
          notesLabel: "Catatan",
          notesPlaceholder:
            "Ceritakan apa yang Anda rasakan, perubahan yang terlihat, atau hal penting lainnya.",
          saveButton: "Simpan Catatan",
          saving: "Menyimpan…",
          cancel: "Batal",
        },
        dictation: {
          start: "Gunakan mikrofon",
          startAria: "Gunakan mikrofon untuk mendikte laporan mandiri",
          disclosureTitle: "Sebelum mengakses mikrofon",
          disclosureDescription:
            "Jika Anda melanjutkan, audio mikrofon dialirkan ke Google untuk transkripsi langsung hingga Anda berhenti atau meninggalkan halaman ini. Polaris tidak menyimpan rekaman audio. Tidak ada yang ditambahkan ke catatan kesehatan Anda sampai Anda meninjau dan menyimpan laporan mandiri.",
          disclosureContinue: "Lanjutkan dengan mikrofon",
          disclosureCancel: "Jangan sekarang",
          stop: "Berhenti",
          cancel: "Batalkan dikte",
          listening:
            "Mendengarkan... bicaralah secara alami, lalu berhenti untuk meninjau.",
          useTranscript: "Gunakan transkrip",
          drafting: "Membuat draf...",
          generated: "Dibuat dari suara. Tinjau sebelum menyimpan.",
          safetyReminder:
            "Catatan ini menyebutkan gejala mendesak. Hubungi layanan darurat atau tim perawatan Anda jika ini bisa menjadi keadaan darurat.",
          draftError:
            "Kami tidak dapat menyusun ucapan secara otomatis. Transkrip ditempatkan di catatan untuk ditinjau.",
          apiErrors: {
            patientOnlyDraft:
              "Hanya pasien yang dapat membuat draf laporan mandiri.",
            patientOnlyVoice:
              "Hanya pasien yang dapat menggunakan dikte suara.",
            methodNotAllowed: "Metode tidak diizinkan.",
            transcriptRequired: "Transkrip diperlukan.",
            draftUnavailable: "Draf suara tidak dikonfigurasi.",
            voiceUnavailable: "Dikte suara tidak dikonfigurasi.",
            tokenUnavailable: "Token dikte suara tidak diterbitkan.",
          },
          errors: {
            "microphone-unavailable":
              "Akses mikrofon diblokir atau tidak tersedia. Anda masih dapat mengetik catatan.",
            "token-unavailable":
              "Dikte suara sedang tidak tersedia. Anda masih dapat mengetik catatan.",
            "connection-failed":
              "Dikte suara terputus. Anda dapat mencoba lagi atau mengetik catatan.",
            "not-supported":
              "Browser ini tidak mendukung dikte mikrofon. Anda masih dapat mengetik catatan.",
          },
        },
      },
      toasts: {
        saved: "Laporan mandiri tersimpan.",
        saveError:
          "Kami tidak dapat menyimpan laporan tersebut. Silakan coba lagi.",
        invalid: "Periksa kolom yang disorot lalu coba lagi.",
      },
    },
    trials: {
      breadcrumb: "Uji Klinis",
      pageTitle: "Cari Uji Klinis",
      resultsExperience: {
        patientContextTemplate: "Hasil untuk {patient}",
        eyebrow: "Hasil uji klinis",
        title: "Kandidat Uji Klinis",
        conditionTitleTemplate: "Kandidat Uji Klinis {condition}",
        snapshotTemplate: "Snapshot Pasien {id} · {date}",
        noCompletedSnapshot: "Belum ada Snapshot Pasien yang selesai",
        reassess: "Nilai Ulang Kandidat Uji Klinis",
        refreshTrialResults: "Perbarui Hasil Uji Klinis",
        runCurrentAssessment: "Jalankan Penilaian Saat Ini",
        runAssessment: "Cari Kandidat Uji Klinis",
        execution: {
          ...trialProgressCopy["id"],
          waiting: "Menunggu",
          running: "Sedang berjalan",
          retrying: "Mencoba ulang",
          complete: "Selesai",
          needsAttention: "Perlu perhatian",
          attemptTemplate: "Percobaan {attempt}",
          priorSnapshotTemplate:
            "Hasil yang selesai di bawah ini menggunakan Snapshot Pasien sebelumnya dari {date} sementara catatan yang lebih baru sedang dinilai.",
          failedWithPrior:
            "Proses terbaru tidak dapat diselesaikan. Hasil valid terakhir tetap tersedia.",
          failedWithoutPrior:
            "Kandidat Uji Klinis tidak tersedia karena proses ini tidak dapat diselesaikan. Anda dapat mencoba lagi.",
        },
        legacyWarning:
          "Penilaian Historis Terdahulu. Hasil ini tidak dapat dibandingkan dengan penilaian saat ini.",
        filters: {
          regionLabel: "Filter Kandidat Uji Klinis",
          search: "Cari judul atau pengidentifikasi NCT",
          recruitment: "Status perekrutan",
          country: "Negara atau lokasi",
          phase: "Fase uji klinis",
          criterionState: "Status kriteria",
          all: "Semua",
          allCriterionStates: "Semua status kriteria",
          noKnownConflicts: "Tidak ada konflik yang diketahui",
          unresolved: "Kriteria belum terselesaikan",
          verifiedConflicts: "Konflik Terverifikasi",
          countTemplate:
            "{filtered} dari {total} Kandidat Uji Klinis · {shortlisted} masuk daftar pendek",
          reset: "Atur ulang filter",
          empty:
            "Tidak ada Kandidat Uji Klinis yang cocok dengan filter aktif.",
          noCandidates:
            "Penilaian ini selesai, tetapi tidak ada kandidat uji klinis yang dipertahankan.",
          noResults:
            "Belum ada hasil Kandidat Uji Klinis yang selesai tersedia.",
        },
        exports: {
          label: "Ekspor hasil",
          print: "Cetak",
          pdf: "PDF",
          csv: "CSV",
          email: "Email daftar pendek",
          copyShortlist: "Salin daftar pendek ({count})",
          copied: "Daftar pendek berhasil disalin dengan aman.",
          copyFailed: "Daftar pendek tidak dapat disalin.",
        },
        threeAnswer: {
          portfolioHeading: "Portofolio Tinjauan",
          portfolioDescription:
            "Sekumpulan terbatas pilihan yang layak dan berbeda secara bermakna untuk ditinjau terlebih dahulu.",
          completeHeading: "Kumpulan lengkap kandidat yang dipertahankan",
          whyHeading: "Alasan kemungkinan cocok",
          outlookHeading: "Prospek skrining",
          siteHeading: "Lokasi perekrutan terdekat",
          confirmationHeading: "Hal yang masih perlu dikonfirmasi",
          reviewDetails: "Tinjau detail skrining",
          noConfirmation:
            "Tidak ada kebutuhan konfirmasi penting yang dicatat oleh kebijakan ini.",
          straightLine: "jarak garis lurus",
          siteUnavailable: "Jarak terdekat yang andal tidak tersedia",
          sourceUpdated: "Sumber registri diperbarui",
          locationPrecision: "Ketepatan lokasi",
          remoteParticipation: "Partisipasi jarak jauh",
          orderingHeading: "Alasan urutan ini",
          candidateLabelTemplate: "Peringkat {rank}: {title} ({identifier})",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "Semua prospek skrining",
          strongApparentFit: "Tampak sangat cocok",
          possibleFit: "Mungkin cocok—perlu konfirmasi",
          knownConflict: "Konflik yang diketahui",
          maximumDistance: "Jarak maksimum ke lokasi (km)",
          freshness: "Kemutakhiran registri",
          allFreshness: "Semua status kemutakhiran",
          loadFailed:
            "Halaman kandidat tidak dapat dimuat. Coba lagi tanpa mengubah daftar pilihan Anda.",
          loading: "Memuat kandidat…",
          loadMore: "Muat lebih banyak",
          englishFallbackNotice:
            "Label tiga jawaban utama dan tinjauan otomatis diterjemahkan oleh mesin untuk evaluasi tahap uji dan belum ditinjau oleh spesialis penerjemahan klinis.",
        },
        rankedTitle: "Kandidat Uji Klinis Berperingkat",
        rankTemplate: "Peringkat {rank}",
        score: {
          label: "Skor Relevansi",
          valueTemplate: "Skor Relevansi {score}/100",
          unavailable: "Tidak tersedia dalam format penilaian ini",
          explanation:
            "Nilai pengurutan heuristik, bukan probabilitas kelayakan.",
        },
        metadata: {
          recruitmentUnavailable: "Status perekrutan tidak dilaporkan",
          phaseUnavailable: "Fase tidak dilaporkan",
          locationUnavailable: "Lokasi tidak dilaporkan",
          reviewTierTemplate: "Tingkat Peninjauan: {tier}",
          freshnessTemplate: "Kebaruan registri: {freshness}",
          registryVersionTemplate: "Versi registri: {version}",
        },
        evidence: {
          why: "Alasan tinjauan klinisi diperlukan",
          concern: "Perhatian penting",
          confirmation: "Hal yang masih memerlukan konfirmasi",
          noConflict:
            "Tidak ada Konflik Terverifikasi yang tercatat; kelayakan masih belum dikonfirmasi.",
          noneRecorded:
            "Tidak ada yang tercatat; ini tidak mengonfirmasi kelayakan.",
          inclusion: "Kriteria inklusi",
          exclusion: "Kriteria eksklusi",
          unspecified: "Kriteria terdahulu (jenis tidak tercatat)",
          inclusionCountsTemplate:
            "{met} Didukung · {notMet} Tidak didukung · {unknown} Perlu peninjauan",
          exclusionCountsTemplate:
            "{met} Kemungkinan eksklusi · {notMet} Dikesampingkan · {unknown} Perlu peninjauan",
          unspecifiedCountsTemplate:
            "{met} Cocok · {notMet} Tidak cocok · {unknown} Perlu peninjauan",
          inclusionNone:
            "Tidak ada kriteria inklusi yang dinilai untuk kandidat uji klinis ini.",
          exclusionNone:
            "Tidak ada kriteria eksklusi yang dinilai untuk kandidat uji klinis ini.",
          inclusionKindUnavailable:
            "Hasil historis ini tidak mencatat temuan mana yang merupakan kriteria inklusi. Jalankan penilaian saat ini untuk mengklasifikasikannya.",
          exclusionKindUnavailable:
            "Hasil historis ini tidak mencatat temuan mana yang merupakan kriteria eksklusi. Jalankan penilaian saat ini untuk mengklasifikasikannya.",
          unspecifiedNone:
            "Tidak ada kriteria terdahulu yang dinilai untuk kandidat uji klinis ini.",
          inclusionMet: "Didukung",
          inclusionNotMet: "Tidak didukung",
          exclusionMet: "Kemungkinan eksklusi",
          exclusionNotMet: "Dikesampingkan",
          needsReview: "Perlu peninjauan",
          reviewAllTemplate: "Tinjau semua temuan {kind} ({count})",
          met: "Terpenuhi",
          notMet: "Tidak terpenuhi",
          unknown: "Tidak diketahui",
          missingTemplate: "Hilang: {items}",
          exclusionConcern:
            "Perhatian penting: kriteria eksklusi ini tampaknya terpenuhi dan memerlukan peninjauan oleh tenaga berkualifikasi.",
          inclusionConcern:
            "Perhatian penting: kriteria inklusi ini tampaknya tidak terpenuhi dan memerlukan peninjauan oleh tenaga berkualifikasi.",
          exclusionConcernSummaryOne:
            "1 kriteria eksklusi mungkin berlaku. Tinjau detailnya bersama tim uji klinis.",
          exclusionConcernSummaryMany:
            "{count} kriteria eksklusi mungkin berlaku. Tinjau detailnya bersama tim uji klinis.",
          inclusionConcernSummaryOne:
            "1 kriteria inklusi wajib mungkin tidak terpenuhi. Tinjau detailnya bersama tim uji klinis.",
          inclusionConcernSummaryMany:
            "{count} kriteria inklusi wajib mungkin tidak terpenuhi. Tinjau detailnya bersama tim uji klinis.",
          exactCriterionTemplate: "Kriteria registri persis · {criterion}",
          noPatientEvidence:
            "Bukti pasien: tidak ada yang tercatat untuk temuan ini.",
          patientEvidenceTemplate:
            "Bukti pasien: {value} · {verification} · {date}",
          restrictedEvidence: "Bukti pasien: dibatasi untuk audiens ini.",
        },
        shortlist: "Daftar pendek",
        details: {
          open: "Detail studi dan logistik",
          close: "Tutup detail studi",
          description: "Deskripsi studi",
          descriptionUnavailable:
            "Deskripsi studi tidak tercatat dalam penilaian ini.",
          sponsor: "Sponsor",
          sponsorUnavailable: "Tidak dilaporkan",
          travel: "Informasi perjalanan",
          travelUnavailable:
            "Jarak perjalanan dan partisipasi jarak jauh tidak dilaporkan.",
          interventions: "Intervensi",
          sites: "Lokasi dan kontak",
          registry: "Metadata registri",
          contactFallback: "Kontak registri",
        },
        latestAssessmentCard: {
          title: "Penilaian Kandidat Uji Klinis",
          description:
            "Buka penilaian berbasis bukti terbaru, termasuk tingkat peninjauan, temuan kriteria, hal yang belum diketahui, konflik, lokasi, kontak, dan ekspor diskusi. Hanya dukungan skrining—bukan penentuan kelayakan.",
          action: "Buka penilaian terbaru",
        },
      },
      assessmentPdf: {
        title: "Penilaian Kandidat Uji Klinis",
        lifecycle: "Siklus hidup:",
        snapshotDate: "Tanggal Snapshot Pasien:",
        coverage: "Cakupan sumber",
        retainedFailures: "dipertahankan; kegagalan:",
        candidates: "Kandidat",
        relevanceScore: "Skor Relevansi:",
        scoreUnavailable: "Tidak tersedia dalam format penilaian ini",
        scoreTemplate: "{score}/100 (heuristik; bukan probabilitas kelayakan)",
        freshness: "kebaruan:",
        source: "Sumber:",
        unknowns: "Faktor tidak diketahui:",
        conflicts: "Konflik terverifikasi:",
        criteria: "Bukti kriteria dan asal-usul:",
        interventions: "Intervensi:",
        sites: "Lokasi:",
        history: "Riwayat peninjauan klinisi",
        noDispositions: "Tidak ada Disposisi Peninjauan yang telah dicatat.",
        rank: "Peringkat",
        whyRelevant: "Mengapa uji klinis ini mungkin relevan:",
        correctionProposed:
          "Koreksi diusulkan; temuan mesin yang tidak dapat diubah tidak mengalami perubahan.",
        noneRecorded: "tidak ada yang dicatat",
        noneReported: "tidak ada yang dilaporkan",
        cityUnavailable: "kota tidak tersedia",
        regionUnavailable: "wilayah tidak tersedia",
        countryUnavailable: "negara tidak tersedia",
        unavailable: "tidak tersedia",
        roleUnavailable: "peran tidak tersedia",
        nameUnavailable: "nama tidak tersedia",
        detailsUnavailable: "detail tidak tersedia",
        retrieved: "diambil",
        checked: "diperiksa",
        notIndependentlyChecked: "tidak diperiksa secara independen",
        screeningNotice:
          "Polaris mendukung skrining dan diskusi. Ini tidak mengonfirmasi kelayakan, pendaftaran, ketersediaan lokasi, atau cakupan global yang lengkap. Lokasi uji klinis yang bertanggung jawab dan tim perawatan yang berkualifikasi harus memverifikasi pendaftaran.",
        legacyNotice:
          "Penilaian Historis Terdahulu (Legacy). Penilaian ini tidak dapat dibandingkan dengan penilaian saat ini dan tidak dapat dinilai ulang atau digunakan sebagai hasil skrining saat ini.",
      },
      mobileSummary: {
        text: "Urutkan uji klinis saat ini berdasarkan relevansi heuristik dengan diagnosis dan riwayat Anda.",
        nextStep: "Mulai pencocokan",
      },
      pageDescriptionTemplate:
        "Jelajahi uji klinis yang diurutkan berdasarkan relevansinya dengan diagnosis dan riwayat Anda. Gunakan ini untuk membuat daftar pendek guna didiskusikan dengan klinisi Anda.",
      printHeader: {
        title: "Ekspor Uji Klinis Polaris",
        subtitle: "Daftar pendek uji klinis terpilih",
      },
      matching: {
        title: "Pencocokan Uji Klinis",
        statusLabels: {
          pending: "Menunggu",
          queued: "Dalam antrean",
          processing: "Sedang diproses",
          completed: "Selesai",
          failed: "Gagal",
          idle: "Pencocokan belum dimulai",
        },
        descriptions: {
          recently: "baru saja",
          completed: "Terakhir selesai {time}.",
          failed: "Percobaan terakhir {time} gagal.",
          failedWithError: "Percobaan terakhir {time} gagal: {error}",
          processing:
            "Pencocokan sedang berjalan—mungkin butuh beberapa menit.",
          queued:
            "Menunggu antrean untuk menjalankan permintaan pencocokan terbaru.",
          idle: "Jalankan pencocokan uji klinis untuk menghasilkan rekomendasi.",
        },
        progressPhases: {
          waiting: "Menyiapkan permintaan pencocokan Anda…",
          searching: "Mencari studi yang relevan di ClinicalTrials.gov…",
          analyzing: "Menganalisis {count} uji klinis terhadap profil Anda…",
          saving: "Menyelesaikan hasil…",
          done: "Pencocokan selesai.",
          error: "Terjadi kesalahan saat pencocokan.",
        },
        matches: {
          singular: "{count} uji klinis disimpan dari proses terakhir.",
          plural: "{count} uji klinis disimpan dari proses terakhir.",
          none: "Belum ada uji klinis yang disimpan.",
        },
        updatedLabel: "Diperbarui {time}",
        assessment: {
          label: "Kedalaman Penilaian",
          descriptionTemplate:
            "Kami akan meninjau mendalam {limit} uji klinis teratas (maksimal {max}). {hint}",
          selectAria: "Pilih kedalaman penilaian",
          placeholder: "Pilih kedalaman",
          optionTemplate: "{count} Uji Klinis Teratas",
          hints: {
            fastest: "Tercepat (~15 dtk).",
            balanced: "Seimbang (~30-45 dtk).",
            deeper: "Lebih mendalam (~1 mnt).",
            thorough: "Menyeluruh (~2+ mnt).",
          },
        },
        buttons: {
          running: "Pencocokan sedang berjalan…",
          rerun: "Jalankan Ulang Pencocokan",
          start: "Mulai Pencocokan",
        },
        advancedSearch: {
          toggleSimple: "Sederhana",
          toggleAdvanced: "Lanjutan",
          title: "Pencarian lanjutan",
          fields: {
            conditionLabel: "Kondisi",
            conditionPlaceholder: "mis. melanoma metastatik",
            locationLabel: "Lokasi",
            locationPlaceholder: "Kota/Provinsi/Negara",
            biomarkersLabel: "Biomarker",
            biomarkersPlaceholder: "mis. PD-L1 positif, TMB tinggi, MSI-H",
            mutationsLabel: "Mutasi",
            mutationsPlaceholder: "mis. KRAS G12C, BRAF V600E",
            keywordsLabel: "Kata kunci",
            keywordsPlaceholder:
              "Istilah tambahan, sinonim, informasi stadium…",
            commaSeparatedHint: "Nilai dipisahkan koma",
          },
          therapyFocus: {
            label: "Fokus terapi",
            placeholder: "Otomatis",
            autoRecommended: "Otomatis (Direkomendasikan)",
            targeted: "Terapi bertarget",
            immunotherapy: "Imunoterapi",
            cell: "Terapi sel",
          },
          strictLocation: {
            ariaLabel: "Lokasi ketat",
            label: "Pencocokan lokasi ketat",
          },
        },
        progressLabel: "Progres pencocokan",
        paymentRequiredToast:
          "Tambahkan kredit untuk menjalankan pencocokan uji klinis atau penilaian.",
      },
      actions: {
        shareSummaryError:
          "Pilih setidaknya satu uji klinis untuk membuat ringkasan.",
        shareSummaryMismatch:
          "Uji klinis yang dipilih tidak lagi tersedia. Segarkan dan coba lagi.",
        shareSummaryBuildError:
          "Kami tidak dapat membuat ringkasan Anda. Silakan coba lagi.",
        insufficientData:
          "Kami memerlukan setidaknya satu dokumen atau laporan mandiri untuk menjalankan pencocokan uji klinis.",
        cloudflareError: "Lingkungan Cloudflare tidak tersedia.",
        startMatchingError:
          "Tidak dapat memulai pencocokan uji klinis. Silakan coba lagi.",
        currentAssessmentUnavailable:
          "Penilaian saat ini tidak tersedia untuk sementara. Silakan coba lagi nanti.",
        trialIdRequired: "ID Uji Klinis diperlukan",
        nctIdRequired: "ID NCT diperlukan",
        trialNotFound: "Uji klinis tidak ditemukan",
        assessError: "Tidak dapat menilai uji klinis. Silakan coba lagi.",
        unsupportedAction: "Tindakan tidak didukung.",
      },
      shareSummary: {
        titleTemplate: "Daftar pendek uji klinis untuk {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Skor relevansi heuristik {score}/100",
        statusTemplate: "Status: {status}.",
        locationTemplate: "Lokasi: {location}.",
        sponsorTemplate: "Sponsor: {sponsor}.",
        matchedTemplate: "Detail profil yang dipertimbangkan: {criteria}.",
        missingTemplate:
          "Kriteria tidak diketahui atau informasi kurang: {items}.",
        footer:
          "Polaris mengurutkan studi menggunakan heuristik; skor bukan probabilitas kelayakan. Lokasi uji klinis dan klinisi Anda harus mengonfirmasi kelayakan berdasarkan seluruh kriteria.",
      },
      toasts: {
        assessmentStarted: "Penilaian dimulai. Hasil akan segera muncul.",
        matchingStarted:
          "Pencocokan uji klinis dimulai. Kami akan menyegarkan hasil segera setelah siap.",
      },
      payment: {
        creditsRequiredTitle: "Kredit Diperlukan",
        creditsRequiredDesc:
          "Anda tidak memiliki cukup kredit untuk menjalankan pencocokan uji klinis. Setiap analisis memerlukan {credits} kredit.",
        availableCredits: "{count} kredit{s} tersedia",
        freeRunsLeft:
          "{runs} kredit{s_runs} gratis tersisa ({credits} kredit{s} gratis)",
        purchaseButton: "Beli Kredit",
      },
      empty: {
        title: "Mencari Kecocokan Uji Klinis Anda",
        description:
          "Saat Polaris menganalisis rekam medis Anda, uji klinis yang berpotensi sesuai dengan profil unik Anda akan muncul di sini.",
        ctaLabel: "Kembali ke dokumen",
      },
      wizard: {
        eligibility: {
          title: "Tinjau Relevansi",
          description:
            "Tinjau studi berperingkat dan detail profil yang digunakan untuk mengurutkannya.",
        },
        filters: {
          title: "Filter & Daftar Pendek",
          description:
            "Gunakan filter seperti lokasi dan fase uji klinis untuk mempersempit daftar Anda.",
        },
        share: {
          title: "Bagikan Ringkasan",
          description:
            "Buat ringkasan yang dapat dibagikan untuk dokter atau pendamping Anda.",
        },
      },
      hero: {
        title: "Panduan Penemuan Uji Klinis",
        descriptionTemplate:
          "{name}, hasil ini memadukan rekomendasi Polaris dengan riset mendalam. Tinjau alasan studi diperingkatkan di sini, periksa kriteria yang belum diketahui, terapkan filter, dan buat ringkasan untuk tim perawatan Anda.",
      },
      eligibility: {
        headerTitle: "Studi Diurutkan berdasarkan Relevansi",
        headerDescriptionTemplate:
          "Polaris menganalisis {total} uji klinis dan mengurutkannya menggunakan detail profil kesehatan yang tersedia.",
        continueToFilters: "Lanjut ke Filter",
        labels: {
          location: "Lokasi",
          score: "Skor relevansi heuristik",
          matchedCriteria: "Detail profil yang dipertimbangkan",
          noCriteria: "Tidak ada detail profil yang tercatat",
          nextSteps: "Kriteria tidak diketahui atau kurang",
          nothingOutstanding:
            "Tidak ada kriteria tidak diketahui yang tercatat; kelayakan lengkap belum dikonfirmasi",
          matchedOn: "Dicocokkan {time}",
        },
        infoTitle: "Polaris tidak menentukan kelayakan uji klinis",
        infoDescription:
          "Skor relevansi adalah heuristik untuk mengurutkan studi dari detail profil yang tersedia, bukan probabilitas kelayakan. Hanya lokasi uji klinis, bersama klinisi Anda, yang dapat mengonfirmasi kelayakan setelah meninjau semua kriteria inklusi dan eksklusi.",
        badge: {
          recommendation: "Rekomendasi Polaris",
          research: "Riset Mendalam",
        },
        statusUnknown: "Status tidak diketahui",
      },
      csvHeaders: {
        nctId: "ID NCT",
        title: "Judul",
        phase: "Fase",
        location: "Lokasi",
        decision: "Label buatan model",
        rationale: "Alasan",
        score: "Skor relevansi heuristik (/100)",
      },
      filterBar: {
        country: "Negara",
        decision: "Keputusan",
        phase: "Fase",
        exportSelected: "Ekspor ({count})",
        exportCsv: "Ekspor CSV",
        exportPdf: "Ekspor PDF",
        copySelected: "Salin Pilihan ({count})",
        preparing: "Menyiapkan…",
        showingTemplate: "{count} uji klinis",
        all: "Semua",
      },
      grouping: {
        targeted: "Terapi Terarah",
        immunotherapy: "Imunoterapi",
        cell: "Terapi Sel",
        other: "Uji Klinis Lainnya",
        trialCount: "{count} uji klinis{s}",
      },
      card: {
        selectAria: "Pilih {title}",
        nctPrefix: "NCT",
        score: "Relevansi heuristik {score}/100",
        recruiting: "Merekrut",
        analysis: "Alasan studi diperingkatkan di sini",
        assessNow: "Nilai Sekarang",
        assessing: "Menilai…",
        matchedCriteria: "Detail profil yang dipertimbangkan",
        missingInfo: "Kriteria tidak diketahui atau kurang",
        moreTemplate: "+{count} lagi",
      },
      filters: {
        headerTitle: "Filter & Daftar Pendek",
        subtextTemplate:
          "Menampilkan {shown} dari {total} kecocokan. Pilih uji klinis yang ingin Anda sertakan dalam ringkasan yang dapat dibagikan.",
        recruitingFocus: "Fokus pada {count} uji klinis yang sedang merekrut.",
        recruitingDisabled:
          "Menampilkan semua status, termasuk uji klinis yang sudah ditutup.",
        actions: {
          selectAllFiltered: "Pilih Semua Hasil Filter",
          clearSelection: "Hapus Pilihan",
          continueToShare: "Lanjut untuk Membagikan",
        },
        groups: {
          location: "Lokasi",
          decision: "Keputusan",
          status: "Status",
          all: "Semua",
          recruiting: "Sedang Merekrut",
          statusHint:
            "Filter perekrutan menampilkan uji klinis yang aktif menerima peserta baru terlebih dahulu.",
        },
        card: {
          sourceRecommendation: "Rekomendasi",
          sourceResearch: "Riset Mendalam",
          statusUnknown: "Status tidak diketahui",
          phasePrefix: "Fase {phase}",
          remote: "Jarak Jauh",
          scoreLabel: "Relevansi heuristik {score}/100",
          lastAssessed: "Terakhir dinilai {time}",
          origin: "Sumber: {origin}",
          includeInSummary: "Sertakan dalam ringkasan",
          selected: "Dipilih",
          addToSummary: "Tambahkan ke Ringkasan",
        },
        empty:
          "Tidak ada uji klinis yang cocok dengan filter saat ini. Coba perluas kriteria.",
      },
      share: {
        headerTitle: "Ringkasan untuk Dibagikan",
        headerDescription:
          "Pilih uji klinis yang ingin disorot dan buat ringkasan siap salin untuk pendamping atau klinisi.",
        actions: {
          back: "Kembali",
          preparing: "Menyiapkan…",
          copySummary: "Salin Ringkasan ({count})",
        },
        info: {
          title: "Mengapa membagikan ringkasan ini?",
          description:
            "Ringkasan ini merangkum sorotan uji klinis, skor relevansi heuristik, kriteria yang belum diketahui, dan detail penting untuk ditinjau oleh tim perawatan. Anda juga dapat memberikannya ke Asisten AI Polaris untuk membantu menyiapkan pertanyaan.",
          openAssistant: "Buka ruang kerja Asisten AI",
        },
        selectedTrials: "Uji Klinis Terpilih",
        adjustFilters:
          "Sesuaikan filter untuk melihat uji klinis yang dapat Anda sertakan dalam ringkasan.",
        summaryPreview: "Pratinjau Ringkasan",
        readyBadge: "Siap Dibagikan",
        placeholder:
          "Pilih uji klinis dan pilih “Salin Ringkasan” untuk membuat ringkasan yang dapat dibagikan.",
        toasts: {
          copied: "Ringkasan disalin ke papan klip.",
          readyTitle: "Ringkasan Siap",
          readyDescription: "Salin secara manual dari pratinjau di bawah.",
          selectAtLeastOne:
            "Pilih setidaknya satu uji klinis untuk disertakan.",
        },
      },
      detailModal: {
        title: "Detail Uji Klinis",
        viewOnCtGov: "Lihat di ClinicalTrials.gov",
        close: "Tutup",
        sections: {
          overview: "Ikhtisar",
          eligibility: "Tinjauan Relevansi",
          criteria: "Detail Profil yang Dipertimbangkan",
          missingInfo: "Kriteria Tidak Diketahui atau Kurang",
          whyFit: "Alasan Studi Diperingkatkan di Sini",
          doubleCheck: "Kriteria kelayakan yang perlu dikonfirmasi",
          participation: "Ketentuan Partisipasi",
          nextSteps: "Langkah Selanjutnya",
        },
        labels: {
          nctId: "ID NCT",
          title: "Judul",
          status: "Status",
          phase: "Fase",
          location: "Lokasi",
          sponsor: "Sponsor",
          decision: "Label buatan model",
          rationale: "Alasan",
          matchLevel: "Relevansi heuristik",
          score: "Skor relevansi heuristik",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Tanggal Kecocokan",
          source: "Sumber",
          origin: "Dicocokkan Melalui",
          none: "Tidak ada",
          notSpecified: "Tidak ditentukan",
          matchedCriteria: "Detail profil yang dipertimbangkan",
          therapyFocus: "Fokus Terapi",
          therapyFocusUnknown: "Fokus terapi tidak teridentifikasi",
          needsClarification: "Kriteria tidak diketahui atau kurang",
          matchStrength: "Skor relevansi heuristik",
          matchedUnknown: "Waktu kecocokan tidak tersedia",
          criteriaMet: "Terpenuhi",
          criteriaNotMet: "Tidak terpenuhi",
          criteriaUnclear: "Tidak jelas",
          registryUpdated: "Registri diperbarui {date}",
          scoreBreakdown: "Rincian skor",
        },
        summary: {
          title: "Ringkasan",
          description:
            "Fakta penting untuk dibagikan kepada pendamping atau klinisi.",
        },
        buttons: {
          rerun: "Jalankan Ulang Penilaian",
          assessing: "Menilai…",
        },
        notes: {
          safety:
            "Polaris tidak menentukan kelayakan. Skor relevansi bukan merupakan probabilitas kelayakan; lokasi uji klinis dan klinisi Anda harus mengonfirmasi kelayakan serta logistik berdasarkan kriteria lengkap.",
          focus:
            "Kami memprioritaskan uji klinis terapi terarah, imunoterapi, dan terapi sel terlebih dahulu. Jalankan ulang pencocokan jika ada rekam medis atau biomarker baru.",
        },
        fallbacks: {
          rationale:
            "Alasan relevansi akan muncul di sini setelah Polaris meninjau detail profil yang tersedia.",
          noMissing:
            "Tidak ada kriteria yang tidak diketahui atau kurang yang tercatat. Ini bukan berarti setiap kriteria terpenuhi; lokasi uji klinis dan klinisi Anda harus meninjau kriteria inklusi dan eksklusi secara lengkap.",
        },
        therapyFocus: {
          targeted: "Fokus Terapi Terarah",
          immunotherapy: "Fokus Imunoterapi",
          cell: "Fokus Terapi Sel",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Pencarian Mendalam",
      pageTitle: "Pencarian Mendalam",
      mobileSummary: {
        text: "Cari penelitian medis dan dapatkan ringkasan berbasis sumber berdasarkan rekam medis Anda.",
        nextStep: "Mulai penelitian baru",
      },
      pageDescription:
        "Cari riset medis dan dapatkan ringkasan berbasis sumber berdasarkan pertanyaan serta rekam medis Anda. Gunakan ini saat Anda menginginkan sitasi untuk didiskusikan dengan tim perawatan Anda.",
      reportModal: {
        userQuestionLabel: "Pertanyaan pengguna",
        reportTitle: "Laporan Pencarian Mendalam Polaris",
        reportSubtitle: "Pencarian literatur mendalam dengan sitasi",
        clinicalQuestionTitle: "Pertanyaan klinis",
      },
      newSearch: {
        label: "Apa yang ingin Anda teliti?",
        title: "Mulai Pencarian Baru",
        description:
          "Jelaskan pertanyaan klinis atau keputusan yang sedang Anda pertimbangkan.",
        placeholder:
          "Contoh: Selidiki terapi terarah dan strategi kombinasi untuk kanker payudara metastatik ER+/HER2- setelah progresi CDK4/6.",
        button: "Mulai Pencarian Mendalam",
        buttonLoading: "Memulai pencarian mendalam…",
        helper:
          "Kami akan menjalankan alur kerja AI + Google Search dalam 3 putaran: mulai luas, dalami temuan yang menjanjikan, lalu validasi dengan studi kasus dan uji klinis.",
        suggestionsLabel: "Butuh inspirasi?",
        suggestions: [
          "Apa pilihan pengobatan terbaru untuk jenis dan stadium kanker saya?",
          "Bandingkan efek samping dan efektivitas alternatif pengobatan saya saat ini.",
          "Apa arti hasil biomarker saya bagi pilihan pengobatan saya?",
          "Jelajahi opsi imunoterapi yang tersedia untuk kondisi saya.",
        ],
        placeholderTitle: "Mulai Pencarian Mendalam pertama Anda",
        placeholderDescription:
          "Beri tahu kami apa yang ingin Anda teliti dan kami akan menjalankan alur kerja AI + Google Search 3 putaran untuk Anda.",
        badges: {
          geminiWithSearch: "AI + Google Search",
          rounds: "Putaran: 3",
          references: "Referensi: Kutipan inline + Sumber terkurasi",
        },
        toastSuccess:
          "Pencarian mendalam ditambahkan ke antrean. Kami akan memberi tahu Anda saat selesai.",
        toastError:
          "Tidak dapat memulai pencarian mendalam. Silakan coba lagi.",
        paymentRequiredToast:
          "Tambahkan kredit untuk memulai pencarian mendalam.",
      },
      previousSearches: {
        title: "Pencarian Sebelumnya",
        description:
          "Pilih laporan untuk melihat hasil lengkap, detail setiap putaran, dan referensi.",
        empty:
          "Belum ada pencarian. Mulai pencarian mendalam pertama Anda di atas.",
        filterPlaceholder:
          "Filter berdasarkan diagnosis, biomarker, atau pengobatan",
        clearFilter: "Bersihkan",
        noMatches: "Tidak ada pencarian yang cocok dengan filter Anda.",
        placeholderTitle: "Pilih laporan untuk melihat hasil",
        placeholderDescription:
          "Gunakan panel di sebelah kiri untuk membuka kembali laporan atau membuat kueri baru.",
        viewLatest: "Lihat laporan terbaru",
      },
      errors: {
        queryTooShort:
          "Beri tahu kami apa yang harus diteliti (minimal 8 karakter).",
        insufficientData:
          "Kami memerlukan setidaknya satu dokumen atau laporan mandiri untuk menjalankan pencarian mendalam.",
        unknownAction: "Tindakan tidak dikenal",
        roundSummaryFallback: "Gagal membuat ringkasan untuk putaran ini.",
      },
      apiErrors: {
        reportIdRequired: "ID laporan wajib diisi",
        patientIdRequired: "ID pasien wajib diisi",
        reportNotFound: "Laporan tidak ditemukan",
      },
      credits: {
        title: "Kredit Diperlukan",
        description:
          "Anda tidak memiliki cukup kredit untuk menjalankan pencarian mendalam. Setiap analisis memerlukan {credits} kredit.",
        available: "{count} kredit{s} tersedia",
        freeTrial:
          "{runs} kredit{s_runs} gratis tersisa ({credits} kredit{s_credits} percobaan gratis)",
        purchase: "Beli Kredit",
      },
      reportViewer: {
        disclaimer:
          "Pencarian mendalam berjalan otomatis dalam 3 putaran. Hasil ini bukan saran medis.",
        tabs: {
          answer: "Jawaban",
          sources: "Sumber",
          details: "Detail",
        },
        actions: {
          copy: "Salin",
          print: "Cetak",
        },
        toasts: {
          copied: "Laporan disalin ke papan klip.",
          copyFailed: "Gagal menyalin laporan.",
        },
        helpers: {
          queued:
            "Pencarian mendalam Anda sedang dalam antrean dan akan segera dimulai…",
          processing:
            "Meneliti dan menganalisis sumber. Ini mungkin memerlukan beberapa menit…",
          failed: "Terjadi kesalahan saat pencarian. Silakan coba lagi.",
          groundingUnavailable:
            "Sumber riset tidak dapat diverifikasi setelah beberapa percobaan. Tidak ada kredit yang digunakan. Mulai pencarian baru untuk mencoba lagi.",
          evidenceValidationFailed:
            "Bukti riset tidak dapat divalidasi dengan aman setelah beberapa percobaan. Tidak ada kredit yang digunakan. Mulai pencarian baru untuk mencoba lagi.",
        },
        emptyTitle: "Laporan Pencarian Mendalam",
        emptyDescription: "Pilih pencarian sebelumnya untuk melihat hasil.",
        emptyHelper:
          "Mulai pencarian mendalam baru untuk membuat laporan riset dengan kutipan inline.",
        headerTitle: "Pencarian Mendalam AI",
        answer: {
          keySourcesTitle: "Sumber utama",
          keySourcesDescription:
            "Beberapa sumber yang mendukung ringkasan ini.",
          viewAllSources: "Lihat semua sumber",
        },
        status: {
          completed: "Selesai",
          failed: "Gagal",
          researching: "Sedang Meneliti",
          queued: "Dalam Antrean",
          round1: "Putaran 1: Eksplorasi Luas",
          round2: "Putaran 2: Pendalaman",
          round3: "Putaran 3: Validasi",
          generating: "Menghasilkan laporan akhir…",
        },
        progressLabel: "Kemajuan Putaran",
        patientContext: {
          title: "Konteks Pasien",
          description:
            "Cuplikan dan data biomarker yang dibagikan dengan pemroses riset.",
          contextTitle: "Cuplikan Konteks",
          contextEmpty: "Tidak ada cuplikan konteks yang tersedia.",
          biomarkerTitle: "Ringkasan Biomarker",
          biomarkerEmpty: "Tidak ada data biomarker yang diberikan.",
        },
        rounds: {
          title: "Putaran Riset",
          description:
            "Setiap putaran dibangun di atas putaran sebelumnya untuk menemukan bukti berkualitas lebih tinggi.",
          awaitingFirst: "Menunggu hasil putaran pertama…",
          queuedTemplate: "{count} putaran masih dalam antrean.",
          badgeTemplate: "Putaran {n}",
          inProgress: "Sedang Berjalan",
          toggleDetails: "Tampilkan/Sembunyikan detail putaran",
          queryPrefix: "Kueri:",
          keyFindings: "Temuan Penting",
          recommendationsTitle: "Langkah Berikutnya yang Disarankan",
        },
        details: {
          technicalTitle: "Detail teknis",
          technicalDescription:
            "Output mentah dari setiap putaran riset (bisa panjang).",
          showTechnicalDetails: "Tampilkan detail teknis",
          hideTechnicalDetails: "Sembunyikan detail teknis",
        },
        mainReport: {
          title: "Laporan Utama",
          description: "",
          pending: "Laporan akhir akan muncul setelah semua putaran selesai.",
        },
        references: {
          title: "Referensi",
          description: "Kutipan inline tertaut ke daftar sumber di bawah ini.",
        },
      },
      reportCard: {
        status: {
          queued: "Dalam Antrean",
          processing: "Sedang Diproses",
          completed: "Selesai",
          failed: "Gagal",
        },
        inProgress: "Sedang Berjalan",
        citationsLabel: "Kutipan",
        readyLabel: "Laporan Siap",
        roundProgressTemplate: "Kemajuan Putaran {done} / {total}",
      },
      citations: {
        empty:
          "Kutipan akan muncul di sini setelah setidaknya satu putaran selesai.",
        viewSource: "Lihat Sumber",
        publishedPrefix: "Diterbitkan ",
        accessedPrefix: "Diakses ",
      },
    },
    molecularTumorBoard: {
      breadcrumb: "Bantuan laporan genomik",
      pageTitle: "Bantuan laporan genomik",
      mobileSummary: {
        text: "Dapatkan ringkasan laporan patologi dan genomik yang lebih jelas untuk membantu Anda bersiap menghadapi kunjungan berikutnya.",
        nextStep: "Buat laporan",
      },
      title: "Bantuan laporan genomik",
      description:
        "Dapatkan ringkasan yang lebih jelas dari laporan patologi dan genomik Anda. Gunakan ini saat meninjau hasil atau menyiapkan pertanyaan untuk tim perawatan Anda.",
      printHeader: {
        title: "Laporan Tumor Board Molekuler Polaris",
        subtitle: "Interpretasi onkologi presisi untuk patologi dan genomik",
      },
      actions: {
        generate: "Buat laporan",
        refresh: "Perbarui status",
        openDocuments: "Buka dokumen",
        recheckSources: "Periksa ulang laporan",
        creditCost: "Menggunakan {credits} kredit per laporan.",
        copy: "Salin laporan",
        retry: "Coba lagi pembuatan",
        print: "Cetak laporan",
      },
      requirements: {
        pathology: "Laporan patologi",
        genomics: "Laporan genetik / mutasi",
        found: "Ditemukan",
        missing: "Tidak ada",
        updatedLabel: "Diperbarui",
        missingPathology:
          "Unggah laporan patologi (atau beri label jenis dokumen dengan “pathology”).",
        missingGenomics:
          "Unggah laporan genomik/mutasi (atau beri label jenis dokumen dengan “genomic”, “mutation”, atau “NGS”).",
        hint: "Tips: jika laporan sudah diunggah tetapi belum terdeteksi, buka detail dokumen (Dokumen → Tindakan → Lihat Detail), lalu perbarui judul atau jenis dokumen agar memuat “pathology” dan “genomic”.",
      },
      sections: {
        executive: "Ringkasan Klinis Eksekutif",
        variants: "Analisis Varian & Signifikansi Biologis",
        pathway: "Analisis Jalur",
        therapeutic: "Implikasi Terapeutik",
        immunotherapy: "Penilaian Imunoterapi",
        cellTherapy: "Penilaian Terapi Sel",
        hereditary: "Risiko Kanker Turunan",
        references: "Referensi",
        patientBottomLine: "Kesimpulan (bahasa sederhana)",
        caseFacts: "Apa yang kami baca di laporan Anda (fakta saja)",
        keyTakeaways: "Hal penting (yang paling penting sekarang)",
        variantInterpretation: "Interpretasi per varian (per perubahan)",
        trials: "Uji klinis",
        nextSteps: "Langkah selanjutnya + pertanyaan untuk tim perawatan Anda",
        uncertainty: "Data kurang / ketidakpastian",
      },
      sectionsShort: {
        executive: "Ringkasan",
        variants: "Varian",
        pathway: "Jalur",
        therapeutic: "Terapi",
        immunotherapy: "Imunoterapi",
        cellTherapy: "Terapi Sel",
        hereditary: "Turunan",
        references: "Referensi",
        patientBottomLine: "Kesimpulan",
        caseFacts: "Fakta",
        keyTakeaways: "Inti",
        variantInterpretation: "Detail varian",
        trials: "Uji klinis",
        nextSteps: "Langkah",
        uncertainty: "Ketidakpastian",
      },
      patientOverview: {
        backToOverview: "Kembali ke ikhtisar",
        disclaimerTitle: "Penting",
        disclaimerDescription:
          "Laporan ini bersifat informatif dan mungkin tidak lengkap. Harap konfirmasi detail di laporan asli Anda dan diskusikan dengan tim perawatan Anda.",
        summaryTitle: "Dengan bahasa sederhana",
        summaryDescription:
          "Ringkasan singkat berdasarkan laporan patologi dan genomik Anda.",
        summaryEmpty:
          "Kami tidak menemukan bagian ringkasan singkat di laporan ini. Buka laporan lengkap untuk meninjau detail.",
        factsTitle: "Apa yang kami baca di laporan Anda",
        factsDescription:
          "Temuan yang diekstrak langsung dari teks patologi/genomik yang Anda unggah.",
        factsEmpty:
          "Tidak ada bagian fakta-saja yang ditemukan. Buka laporan lengkap untuk meninjau detail.",
        keyTakeawaysTitle: "Yang paling penting sekarang",
        keyTakeawaysDescription:
          "Temuan berdampak tinggi untuk dibahas pada kunjungan onkologi berikutnya.",
        keyTakeawaysEmpty:
          "Tidak ada bagian hal penting yang ditemukan. Buka laporan lengkap untuk meninjau detail.",
        variantsTitle: "Perubahan gen utama yang disebutkan",
        variantsDescription:
          "Jika ada yang terlihat tidak tepat, rujuk laporan genomik asli (OCR bisa memiliki kesalahan).",
        variantsEmpty:
          "Buka laporan lengkap untuk melihat rincian gen/varian secara lengkap.",
        openVariantDetails: "Buka detail gen/varian",
        nextStepsTitle: "Langkah selanjutnya",
        nextStepsDescription:
          "Beberapa ide untuk membantu Anda menggunakan laporan ini dengan aman.",
        nextSteps: [
          "Bawa laporan ini ke janji temu berikutnya (atau bagikan dengan lingkaran dukungan Anda).",
          "Tanyakan perubahan gen mana yang paling penting saat ini, dan apakah ada yang tidak pasti.",
          "Tanyakan tentang terapi terarah, imunoterapi, dan uji klinis yang mungkin berlaku untuk situasi Anda.",
          "Tanyakan apakah konseling genetik direkomendasikan untuk Anda atau keluarga Anda.",
        ],
        uncertaintyTitle: "Apa yang belum pasti atau kurang",
        uncertaintyDescription:
          "Kekosongan data atau ambiguitas yang dapat mengubah interpretasi.",
        uncertaintyEmpty:
          "Tidak ada bagian ketidakpastian yang ditemukan. Buka laporan lengkap untuk meninjau detail.",
        openReferences: "Lihat referensi",
        openClinicalDetails: "Lihat laporan lengkap",
        questionsTitle: "Pertanyaan untuk diajukan",
        questionsDescription:
          "Gunakan ini untuk memandu diskusi dengan tim Anda.",
        questions: [
          "Temuan mana yang paling penting untuk keputusan perawatan saya?",
          "Apakah ada hasil yang tidak pasti atau hilang berdasarkan laporan saya?",
          "Apakah ada temuan yang menyarankan terapi terarah atau uji klinis yang sebaiknya saya tanyakan?",
          "Apakah imunoterapi kemungkinan membantu dalam kasus saya, dan mengapa?",
          "Apakah saya perlu mempertimbangkan konseling genetik untuk risiko kanker herediter?",
        ],
      },
      history: {
        title: "Riwayat",
        description: "Buka kembali interpretasi patologi molekuler sebelumnya.",
        empty: "Belum ada interpretasi patologi molekuler.",
        runLabel: "Putaran",
        reportReadyLabel: "Laporan siap",
        runNumberTemplate: "Putaran #{id}",
      },
      viewer: {
        title: "Laporan",
        description:
          "Segarkan untuk mengambil status analisis molekuler terbaru.",
        documentsLabel: "dokumen",
        empty: "Pilih sebuah putaran untuk melihat status dan hasil.",
        emptyDescription:
          "Pilih putaran dari riwayat atau mulai analisis baru untuk melihat hasil di sini.",
        runCreated: "Dibuat",
        deepResearchAgent: "Tumor Board Molekuler AI",
        processingHint:
          "Analisis molekuler sedang berjalan. Segarkan nanti untuk mengambil laporan.",
        queuedHint:
          "Dalam antrean. Segarkan sebentar lagi untuk memeriksa progres.",
        failedHint:
          "Tugas analisis gagal. Anda dapat menjalankannya lagi setelah memeriksa laporan.",
        emptyReportHint:
          "Belum ada laporan. Segarkan untuk memeriksa apakah sudah selesai.",
        references: {
          openSource: "Buka sumber",
          empty:
            "Tidak dapat mengurai referensi bernomor secara otomatis. Markdown referensi mentah ditampilkan di bawah.",
        },
      },
      status: {
        queued: "Dalam antrean",
        processing: "Sedang meneliti",
        completed: "Selesai",
        failed: "Gagal",
      },
      errors: {
        unknown_intent: "Tindakan tidak dikenal.",
        missing_sources:
          "Harap unggah laporan patologi dan laporan genomik/mutasi.",
        task_id_required: "ID tugas wajib diisi.",
        payment_required: "Tambahkan kredit untuk membuat laporan.",
        unknown_error: "Terjadi kesalahan yang tidak dikenal.",
      },
      toasts: {
        started: "Interpretasi Patologi Molekuler dimulai.",
        refreshed: "Status diperbarui.",
        alreadyLatest: "Laporan terbaru sudah sesuai dengan input saat ini.",
        failed: "Terjadi kesalahan. Silakan coba lagi.",
        paymentRequired:
          "Tambahkan kredit untuk membuat laporan. Analisis ini memakai {credits} kredit.",
        copied: "Laporan disalin ke papan klip.",
      },
    },
    guidelines: {
      versionTemplate: "Versi {version}",
      versionWithDateTemplate: "Versi {version} ({date})",
      printHeader: {
        title: "Laporan Analisis Pedoman Polaris",
        subtitle: "Analisis kepatuhan pedoman perawatan sesuai NCCN",
      },
      markdown: {
        executiveSummary: "Ringkasan eksekutif",
        diagnosis: "Diagnosis",
        oneLineSummary: "Ringkasan satu baris",
        tnmStaging: "Stadifikasi TNM",
        molecularProfile: "Profil molekuler",
        criticalDataGaps: "Kesenjangan data kritis",
        treatmentStrategy: "Strategi pengobatan",
        treatmentPaths: "Jalur pengobatan",
        suggestedTimeline: "Linimasa yang disarankan",
        clinicalTrialKeywords: "Kata kunci uji klinis",
        toxicitySafety: "Manajemen toksisitas & keselamatan",
        sideEffectMatrix: "Matriks efek samping",
        prehabilitationPlan: "Rencana prehabilitasi",
        holisticCare: "Perawatan holistik",
        nutritionStrategy: "Strategi nutrisi",
        supplementInteractions: "Interaksi suplemen",
        psychosocial: "Dukungan psikososial",
        labels: {
          tumor: "Tumor",
          nodes: "Kelenjar",
          metastasis: "Metastasis",
          clinicalStage: "Stadium klinis",
          stageExplanation: "Penjelasan stadium",
          visualImplication: "Implikasi visual",
          prognosticImplication: "Implikasi prognostik",
          urgency: "Urgensi",
          mechanism: "Mekanisme",
          protocol: "Protokol",
          contraindications: "Peringatan kontraindikasi",
          estimatedDuration: "Estimasi durasi",
          description: "Deskripsi",
          phase: "Fase",
          keywords: "Kata kunci",
          acute: "Akut",
          cumulative: "Kumulatif",
          longTerm: "Jangka panjang",
          timing: "Waktu",
          rationale: "Rasional",
          dietaryApproach: "Pendekatan diet",
          recommendations: "Rekomendasi",
          biomarker: "Biomarker",
          result: "Hasil",
          type: "Jenis",
          significance: "Signifikansi",
          interaction: "Interaksi",
          missingTest: "Tes yang kurang",
          heritableRiskAnalysis: "Analisis risiko keturunan",
          familialPattern: "Pola riwayat keluarga",
          caregiverGuidance: "Panduan pendamping",
          context: "Konteks",
          doctorDiscussionGuide: "Panduan diskusi dengan dokter",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "Ringkasan Diagnosis",
          },
          tnm: {
            title: "Pendalaman Stadifikasi TNM",
            tumor: "T - Tumor",
            visualImplication: "Implikasi Visual:",
            nodes: "N - Kelenjar Getah Bening",
            prognosticImplication: "Implikasi Prognostik:",
            metastasis: "M - Metastasis",
            clinicalStage: "Kelompok Stadium Klinis",
            notAvailable: "Informasi stadifikasi TNM tidak tersedia",
            notAvailableDesc:
              "Detail stadifikasi tidak ditemukan di rekam medis Anda. Silakan diskusikan dengan ahli onkologi Anda untuk mendapatkan informasi stadifikasi yang lengkap.",
          },
          molecular: {
            title: 'Profil Molekuler & Biologis ("Sidik Jari")',
            understanding: "Memahami Biomarker:",
            prognosticLabel: "Penanda Prognostik:",
            prognosticDesc: "Menunjukkan seberapa agresif penyakit",
            predictiveLabel: "Penanda Prediktif:",
            predictiveDesc: "Menunjukkan obat mana yang paling efektif",
            bothLabel: "Keduanya:",
            bothDesc:
              "Penanda yang memiliki nilai prognostik dan prediktif sekaligus",
          },
          gaps: {
            title: "Kesenjangan Data Kritis (Perlu Tindakan)",
            nextSteps: "Langkah Selanjutnya:",
            requestTests:
              "Minta pemeriksaan ini segera kepada ahli onkologi Anda. Pemeriksaan ini diwajibkan oleh pedoman NCCN untuk perencanaan terapi yang optimal.",
          },
        },
        doctorQuestions: {
          title: "Panduan Diskusi dengan Dokter",
          howToUse: {
            title: "Cara Menggunakan Panduan Ini:",
            description:
              "Pertanyaan-pertanyaan ini disesuaikan dengan situasi medis Anda dan dirancang untuk membantu Anda berdiskusi secara produktif dengan ahli onkologi. Anda dapat menyalinnya ke catatan atau mencetak halaman ini untuk dibawa ke janji temu.",
          },
          copyAll: "Salin Semua Pertanyaan",
          critical: {
            title: "Pertanyaan Kritis",
            description:
              "Pertanyaan-pertanyaan ini membahas aspek mendesak atau krusial dari perawatan Anda yang perlu didiskusikan sesegera mungkin.",
          },
          important: {
            title: "Pertanyaan Penting",
            description:
              "Pertanyaan-pertanyaan ini membantu memperjelas keputusan terapi penting dan mengoptimalkan rencana perawatan Anda.",
          },
          helpful: {
            title: "Pertanyaan Bermanfaat",
            description:
              "Pertanyaan-pertanyaan ini dapat memberi wawasan tambahan dan membantu Anda memahami kondisi serta terapi Anda dengan lebih baik.",
          },
          noQuestions:
            "Tidak ada pertanyaan spesifik yang teridentifikasi. Silakan diskusikan rencana perawatan Anda dan kekhawatiran apa pun dengan ahli onkologi.",
          whyMatters: "Mengapa ini penting:",
          copied: "Tersalin!",
          copy: "Salin",
          toasts: {
            questionCopied: "Pertanyaan disalin ke papan klip",
            allCopied: "Semua pertanyaan disalin ke papan klip",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Sesuai",
            partiallyCompliant: "Sebagian sesuai",
            needsOptimization: "Perlu optimalisasi",
            criticalGaps: "Kesenjangan kritis",
          },
          overallAssessment: {
            title: "Penilaian Keseluruhan",
            statusLabel: "Status Kepatuhan NCCN:",
            scoreLabel: "Skor Kepatuhan:",
            scoreVisualization: "Visualisasi Skor:",
          },
          summary: {
            title: "Ringkasan Eksekutif",
          },
          insights: {
            title: "Isi Laporan Ini",
            diagnosis: {
              title: "Diagnosis Presisi",
              description:
                "Stadifikasi TNM, profil molekuler, dan kesenjangan data yang teridentifikasi",
            },
            treatment: {
              title: "Strategi Perawatan",
              description:
                "Opsi terapi berbasis bukti, linimasa, dan uji klinis",
            },
            toxicity: {
              title: "Manajemen Toksisitas",
              description:
                "Profil efek samping dan langkah persiapan sebelum terapi",
            },
            holistic: {
              title: "Perawatan Holistik",
              description:
                "Strategi nutrisi, interaksi suplemen, dan pertimbangan keluarga",
            },
            questions: {
              title: "Pertanyaan untuk Dokter",
              description:
                "Pertanyaan yang diprioritaskan dan disesuaikan dengan situasi Anda",
            },
            trials: {
              title: "Uji Klinis",
              keyword: "kata kunci pencocokan uji klinis",
              keywordSingular: "kata kunci pencocokan uji klinis",
              keywordPlural: "kata kunci pencocokan uji klinis",
              identified: "teridentifikasi",
            },
          },
          disclaimer: {
            title: "📋 Laporan Ini Dirancang untuk Memberdayakan",
            description:
              "Analisis komprehensif ini bertujuan membantu Anda memahami diagnosis dan opsi terapi secara mendalam. Ini bukan pengganti nasihat medis profesional. Selalu diskusikan isi laporan ini dengan tim onkologi Anda sebelum membuat keputusan terapi.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Kemungkinan Familial (Herediter)",
            possiblyFamilial: "Mungkin Familial",
            likelySporadic: "Kemungkinan Sporadis (Non-herediter)",
          },
          nutritional: {
            title: "Presisi Nutrisi",
            dietaryApproach: "Strategi Diet:",
            specificRecommendations: "Rekomendasi Spesifik:",
            supplementInteractions: "Interaksi Suplemen:",
            important: "Penting:",
            supplementWarning:
              "Beberapa suplemen dapat mengganggu terapi Anda. Tinjau daftar ini bersama ahli onkologi sebelum mengonsumsi suplemen, herbal, atau vitamin apa pun.",
            notAvailable: "Informasi strategi nutrisi tidak tersedia",
            table: {
              supplement: "Suplemen",
              interaction: "Interaksi",
              recommendation: "Rekomendasi",
            },
          },
          psychosocial: {
            title: "Pertimbangan Psikososial & Keluarga",
            heritableRisk: "Analisis Risiko Herediter:",
            geneticCounseling: "Konseling Genetik Direkomendasikan:",
            geneticCounselingDesc:
              "Berdasarkan analisis, Anda mungkin mendapat manfaat dari konseling dan tes genetik. Ini dapat membantu mengidentifikasi sindrom kanker herediter (seperti sindrom Lynch atau mutasi BRCA) yang dapat memengaruhi keputusan terapi dan rekomendasi skrining bagi anggota keluarga.",
            caregiver: "Untuk Pengasuh Anda:",
          },
        },
        toxicity: {
          matrix: {
            title: "Matriks Efek Samping yang Dipersonalisasi",
            understanding: "Memahami Efek Samping:",
            acuteLabel: "Akut/Segera:",
            acuteDesc:
              "Efek samping yang terjadi selama atau segera setelah terapi (misalnya mual, reaksi infus)",
            cumulativeLabel: "Kumulatif:",
            cumulativeDesc:
              "Efek samping yang memburuk atau menumpuk seiring waktu dengan dosis berulang (misalnya neuropati, kelelahan, anemia)",
            longTermLabel: "Jangka panjang/Laten:",
            longTermDesc:
              "Efek samping yang dapat muncul berbulan-bulan atau bertahun-tahun setelah terapi (misalnya toksisitas jantung, keganasan sekunder)",
            importantNote: "Catatan Penting:",
            importantNoteDesc:
              "Efek samping ini dipetakan ke obat-obatan spesifik dalam rencana terapi Anda. Tidak semua pasien mengalami semua efek samping. Tim medis Anda akan memantau dengan saksama dan memberikan perawatan suportif untuk menangani efek samping yang terjadi.",
          },
          prehab: {
            title: "Rencana Prahabilitasi",
            preparing: "Persiapan untuk Terapi:",
            preparingDesc:
              "Tindakan ini sebaiknya dilakukan sebelum terapi dimulai untuk meminimalkan risiko dan mengoptimalkan kesiapan tubuh Anda. Diskusikan setiap item dengan tim perawatan.",
            notAvailable:
              "Tidak ada rekomendasi prahabilitasi spesifik yang teridentifikasi saat ini.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Pohon Keputusan Perawatan",
            understanding: "Memahami Jalur Terapi:",
            understandingDesc:
              "Pedoman NCCN menawarkan beberapa pendekatan terapi. Setiap jalur di bawah ini merupakan strategi yang valid dengan pertimbangan yang berbeda. Diskusikan dengan ahli onkologi jalur mana yang terbaik untuk situasi Anda.",
            notAvailable:
              "Pohon keputusan perawatan tidak tersedia. Silakan diskusikan opsi terapi dengan ahli onkologi.",
          },
          timeline: {
            title: "Linimasa Perawatan",
            phases: "Tahap Perawatan:",
            phasesDesc:
              "Linimasa ini menunjukkan urutan perawatan yang diharapkan dan perkiraan durasi tiap tahap. Waktu sebenarnya dapat bervariasi tergantung respons terapi dan efek samping.",
            notAvailable: "Linimasa perawatan tidak tersedia",
          },
          trials: {
            title: "Pencocokan Uji Klinis",
            howToFind: "Cara Menemukan Uji Klinis yang Relevan:",
            howToFindDescPrefix: "Gunakan kata kunci ini untuk mencari ",
            howToFindDescSuffix:
              "atau tanyakan kepada ahli onkologi tentang uji klinis yang sesuai dengan mutasi spesifik Anda.",
            keywords: "Kata Kunci Pencarian:",
          },
        },
        utils: {
          priority: {
            critical: "Kritis",
            important: "Penting",
            helpful: "Membantu",
            unknown: "Prioritas tidak diketahui",
          },
          urgency: {
            immediate: "Segera",
            high: "Tinggi",
            moderate: "Sedang",
            unknown: "Urgensi tidak diketahui",
          },
          markerType: {
            prognostic: "Prognostik",
            predictive: "Prediktif",
            both: "Keduanya",
            unknown: "Penanda tidak diketahui",
          },
          biomarkerTable: {
            empty: "Tidak ada penanda molekuler yang teridentifikasi",
            biomarker: "Biomarker",
            result: "Hasil",
            significance: "Makna Klinis",
          },
          timeline: {
            notAvailable: "Linimasa perawatan tidak tersedia",
          },
          treatmentPath: {
            protocol: "Protokol:",
            mechanism: "Mekanisme:",
            evidence: "Tingkat Bukti:",
            contraindications: "Peringatan Kontraindikasi",
          },
          sideEffectMatrix: {
            empty: "Tidak ada informasi efek samping yang tersedia",
            drug: "Obat",
            acute: "Akut (Segera)",
            cumulative: "Kumulatif (Seiring Waktu)",
            longTerm: "Jangka panjang/Laten",
          },
          prehab: {
            empty: "Tidak ada rekomendasi prahabilitasi yang tersedia",
            timing: "Waktu:",
          },
        },
      },
      common: {
        unknown: "tidak diketahui",
      },
      breadcrumb: "Pedoman",
      pageTitle: "Panduan Perawatan",
      mobileSummary: {
        text: "Analisis berbasis AI terhadap rekam medis Anda dibandingkan dengan pedoman perawatan standar untuk mengidentifikasi jalur optimalisasi.",
        nextStep: "Jalankan analisis",
      },
      pageDescription:
        "Bandingkan rekam medis Anda dengan panduan perawatan standar (seperti NCCN) dan dapatkan pertanyaan untuk diajukan ke dokter Anda. Gunakan ini saat Anda mempersiapkan kunjungan atau meninjau rencana Anda.",
      empty: {
        title: "Analisis interpretasi pedoman sedang berlangsung",
        description:
          "Kami secara otomatis membandingkan terapi Anda yang terdokumentasi dengan alur NCCN segera setelah dokumen baru selesai diproses. Mengunggah rekam medis tambahan akan memperjelas kartu skor.",
        cta: "Buka dokumen",
      },
      secondOpinion: {
        title: "Pendapat Kedua dari AI",
        form: {
          placeholder: "Ada pertanyaan atau kekhawatiran khusus?",
          generate: "Buat laporan",
          generating: "Sedang membuat laporan…",
        },
        toasts: {
          draftedTitle: "Draf laporan dibuat",
          draftedDescription: "Perspektif klinis telah ditambahkan.",
          errorTitle: "Kesalahan",
          errorDescription: "Silakan coba lagi.",
        },
        display: {
          draftedAtTemplate: "Dibuat pada {time}",
          recently: "baru saja",
          clinicianOverview: "Gambaran Klinis",
          keyFindings: "Temuan Penting",
          concerns: "Kekhawatiran",
          recommendedActions: "Tindakan yang Disarankan",
          questionsForOncologist: "Pertanyaan untuk ahli onkologi Anda",
          promptedWithPrefix: "Pertanyaan Anda:",
        },
      },
      header: {
        badgePending: "wawasan tertunda",
        updated: "Diperbarui {time}",
        ringAverageLabel: "Rata-rata Keselarasan",
        ringAverageCaption: "Skor rata-rata untuk semua: {avg}/100",
        aligned: "selaras",
        partial: "progres parsial",
        needsAttention: "perlu perhatian",
      },
      howItWorks: {
        title: "Cara Kerja Analisis Ini",
        description:
          "Kami membandingkan terapi, biomarker, dan rencana tindak lanjut yang terdokumentasi dengan jalur klinis standar untuk kondisi Anda. Kartu skor menyoroti apa yang sudah sesuai, apa yang baru sebagian, dan bagian mana yang mungkin perlu didiskusikan dengan dokter.",
        badges: {
          nccn: "Referensi NCCN",
          sourced: "Bersumber dari Dokumen",
          readyToShare: "Siap Dibagikan",
        },
        actions: {
          askAssistant: "Tanya asisten AI",
          askAssistantToastTitle: "Asisten AI siap",
          askAssistantToastDesc:
            "Beri tahu asisten AI interpretasi pedoman mana yang ingin didalami dan asisten akan menyiapkan poin pembicaraan.",
          reviewDocuments: "Tinjau dokumen sumber",
          restart: "Mulai ulang analisis pedoman",
          restartPending: "Memulai ulang…",
          restartToastTitle: "Permintaan mulai ulang dikirim",
          restartToastDescription:
            "Kami sedang menyusun ulang skor NCCN. Segarkan halaman sebentar lagi untuk melihat hasilnya.",
          restartToastErrorTitle: "Gagal memulai ulang",
          restartToastErrorDescription:
            "Kami tidak dapat memulai ulang analisis interpretasi pedoman. Coba lagi dalam satu menit atau hubungi dukungan.",
          analyzeToastTitle: "Analisis pedoman dimulai",
          analyzeToastDescription:
            "Sedang menyusun keselarasan NCCN baru. Harap segarkan halaman sebentar lagi.",
          analyzeToastErrorTitle: "Tidak dapat memulai analisis",
          analyzeToastErrorDescription:
            "Silakan coba lagi atau hubungi dukungan.",
        },
      },
      card: {
        alignmentLabel: "Keselarasan Pedoman",
        updated: "Diperbarui {time}",
        noSummary: "Tidak ada ringkasan tersedia.",
        sections: {
          summary: "Ringkasan",
          recommendations: "Rekomendasi",
          gaps: "Celah untuk ditangani",
          education: "Edukasi",
        },
        statusPending: "status tertunda",
        status: {
          analysisFailed: "Analisis Gagal",
          initializing: "Menginisialisasi…",
          loadingContext: "Memuat Konteks Pasien…",
          analyzingCompliance: "Menganalisis Kepatuhan…",
          pending: "Menunggu…",
        },
        alignmentScore: "Skor Keselarasan: {score} / 100",
      },
      selection: {
        step1Title: "Langkah 1: Pilih Pedoman",
        step1Description:
          "Pilih pedoman klinis NCCN yang akan digunakan untuk menganalisis rencana perawatan Anda.",
        getSuggestions: "Dapatkan Saran AI",
        getSuggestionsLoading: "Mengambil saran AI…",
        dividerLabel: "atau",
        browseAllLabelTemplate: "Lihat semua pedoman ({count})",
        previousAnalysesTitle: "Analisis Sebelumnya",
        previousAnalysesAnalyzedTemplate: "Dianalisis {time}",
        selectedGuidelineTitle: "Pedoman Terpilih",
        changeButtonLabel: "Ubah",
        analysisReportTitle: "Laporan Analisis",
        step2DescriptionTemplate:
          "Analisis rencana perawatan Anda terhadap pedoman NCCN {guideline}.",
        runAnalysis: "▶ Jalankan Analisis",
        runAnalysisLoading: "Memulai analisis…",
        dialog: {
          title: "Pedoman Saran AI",
          description: "Berdasarkan dokumen medis dan profil kesehatan Anda",
          analyzing: "Menganalisis data kesehatan Anda…",
          errorHint:
            "Unggah dokumen medis atau tunggu hingga pemrosesan selesai, lalu coba lagi.",
          confidenceLabel: "Keyakinan:",
          select: "Pilih",
          cancel: "Batal",
          browseAll: "Lihat Semua Pedoman",
          emptyLoading: "Membuat saran AI…",
          emptyNoSuggestions:
            "Belum ada saran. Harap unggah dokumen medis terlebih dahulu.",
          paymentRequiredToast:
            "Tambahkan kredit untuk terus menggunakan saran AI.",
          paymentRequiredMessage:
            "Anda membutuhkan kredit untuk mendapatkan saran AI.",
          snapshotMissingError:
            "Kami belum menemukan dokumen yang sudah diproses. Harap unggah rekam medis dan tunggu hingga pemrosesan selesai.",
          genericError: "Gagal mendapatkan saran AI. Silakan coba lagi.",
        },
        toasts: {
          guidelineSelectedTemplate: "Dipilih: {guideline}",
        },
        languageMismatch: {
          title: "Bahasa analisis sebelumnya tidak lagi cocok dengan akun Anda",
          description:
            "Bahasa akun Anda adalah sumber acuan utama. Beberapa analisis/tugas pedoman sebelumnya dibuat dalam bahasa lain, sehingga disembunyikan di sini.",
          regenerateButton: "Buat ulang dalam bahasa akun",
          selectHint:
            "Pilih pedoman, lalu jalankan analisis baru untuk memperbarui hasil dalam bahasa akun Anda saat ini.",
        },
        creditsRequired: {
          title: "Kredit Diperlukan",
          descriptionTemplate:
            "Kredit Anda tidak cukup untuk menjalankan analisis ini. Setiap analisis membutuhkan {credits} kredit.",
          button: "Beli Kredit",
        },
        allGuidelines: {
          title: "Semua Pedoman NCCN",
          description: "Pilih pedoman yang paling sesuai dengan kondisi Anda",
        },
      },
      analysis: {
        inProgressTitle: "Analisis Sedang Diproses",
        inProgressDescriptionFallback: "Analisis pedoman Anda sedang diproses…",
        reportTitle: "Laporan Strategi 360 Derajat",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "Bukan saran medis",
          disclaimerDescription:
            "Ini hanya untuk informasi. Informasi ini mungkin tidak lengkap jika ada rekam medis yang belum disertakan, dan tidak dapat menggantikan perawatan medis.",
          summaryTitle: "Apa yang dikatakan",
          summaryDescription:
            "Ringkasan singkat berdasarkan rekam medis yang Anda unggah.",
          nextStepsTitle: "Langkah selanjutnya",
          nextStepsDescription:
            "Beberapa poin diskusi untuk membantu Anda mempersiapkan kunjungan berikutnya.",
          nextStepsBringToVisit:
            "Bawa ini ke janji temu berikutnya dan bahas bersama dokter Anda.",
          nextStepsUseQuestions:
            "Gunakan pertanyaan di bawah untuk memandu percakapan.",
          missingInfoTitle: "Info yang mungkin penting tetapi belum ada",
          missingInfoNone:
            "Tidak ada pemeriksaan yang terlewat yang ditandai dalam laporan ini.",
          openClinicalDetails: "Buka detail klinis",
          showClinicalDetails: "Tampilkan detail klinis",
          hideClinicalDetails: "Sembunyikan detail klinis",
          clinicalDetailsTitle: "Detail klinis (opsional)",
          clinicalDetailsDescription:
            "Bagian detail yang dapat Anda tinjau bersama tim perawatan Anda.",
          questionsTitle: "Pertanyaan untuk dokter Anda",
          questionsDescription:
            "Pertanyaan utama yang diambil dari laporan ini.",
          questionsEmpty:
            "Tidak ada pertanyaan khusus yang dibuat. Tambahkan lebih banyak rekam medis dan coba lagi, atau tanyakan kepada dokter Anda apa yang harus difokuskan selanjutnya.",
          viewAllQuestions: "Lihat semua pertanyaan",
        },
        toasts: {
          copied: "Laporan disalin ke papan klip.",
          copyFailed: "Gagal menyalin laporan.",
        },
        actions: {
          copyFullReport: "Salin laporan lengkap",
          printReport: "Cetak laporan",
        },
        rerunButton: "🔄 Jalankan Ulang Analisis",
        tabs: {
          overview: "Ringkasan",
          diagnosis: "Diagnosis",
          treatment: "Pengobatan",
          toxicity: "Keamanan",
          holistic: "Gaya Hidup",
          questions: "Pertanyaan",
        },
        legacyBannerTitle: "Format Analisis Lama Terdeteksi",
        legacyBannerDescription:
          'Analisis ini dibuat dengan format lama. Klik "Jalankan Ulang Analisis" di atas untuk membuat laporan strategi komprehensif 360 derajat dengan detail diagnosis, pengobatan, keamanan, dan lainnya.',
        legacyBannerUpgradeButton: "Tingkatkan ke Laporan Komprehensif",
      },
      progress: {
        title: "Analisis Pedoman",
        stageLabel: "Tahapan",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Progres analisis",
        estimatedTime: "Biasanya memakan waktu 30-60 detik.",
        takingLonger: "Sedikit lebih lama dari biasanya. Mohon tunggu…",
        canLeave:
          "Masih diproses. Anda dapat meninggalkan halaman ini dengan aman.",
        retryAttemptTemplate: "Percobaan ulang {current} dari {max}",
        stages: {
          queued: {
            title: "Dalam Antrean",
            description: "Analisis Anda akan segera dimulai…",
          },
          preparing: {
            title: "Mempersiapkan",
            description: "Memuat konteks pasien dan rekam medis…",
          },
          analyzing: {
            title: "Menganalisis",
            description: "Membandingkan rencana perawatan dengan pedoman NCCN…",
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
            "Analisis gagal. Silakan coba lagi atau hubungi dukungan jika masalah berlanjut.",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "Pendapat Kedua",
      metaTitle: "Pendapat Kedua Independen",
      title: "Pendapat Kedua Independen",
      description:
        "Dapatkan tinjauan terstruktur atas rekam medis Anda yang menyoroti pertanyaan untuk diajukan dan hal-hal yang perlu diperiksa ulang. Gunakan ini saat Anda menginginkan evaluasi kedua sebelum kunjungan berikutnya.",
      languageMismatch: {
        title: "Bahasa analisis sebelumnya tidak lagi cocok dengan akun Anda",
        description:
          "Bahasa akun Anda adalah sumber acuan utama. Beberapa analisis pedoman/opini kedua sebelumnya dibuat dalam bahasa lain, sehingga disembunyikan di sini.",
        regenerateButton: "Buka Pedoman untuk membuat ulang",
      },
      printHeader: {
        title: "Laporan Opini Kedua Polaris",
        subtitle:
          "Tinjauan AI independen terhadap diagnosis dan rencana perawatan",
      },
      reportActions: {
        copyFullReport: "Salin laporan lengkap",
        printReport: "Cetak laporan",
      },
      emptyTitle: "Belum Ada Analisis Pedoman",
      emptyDescription:
        "Jalankan analisis pedoman terlebih dahulu untuk membuka fitur pendapat kedua.",
      section: {
        latestAnalysisTemplate: "Analisis terbaru {time}",
        generatedTemplate: "Dibuat {time}",
        unknownTime: "tidak diketahui",
        carePlanLabel: "Rencana perawatan Anda",
        currentPlanDescription:
          "Kami secara otomatis menggunakan konteks perawatan terbaru Anda—tidak perlu pemilihan pedoman.",
        latestRecordsTitle:
          "Menggunakan rekam medis terbaru Anda—tidak perlu analisis sebelumnya.",
        latestRecordsSubtitle:
          "Secara otomatis terhubung ke rekam medis terbaru Anda.",
        viewDefaultQuestions: "Lihat pertanyaan bawaan",
        cardTitle: "Pendapat Kedua Independen",
        noReportData: "Data laporan tidak tersedia.",
        inProgressTitle: "Pendapat Kedua Sedang Diproses",
        inProgressDescriptionFallback: "Pendapat kedua Anda sedang diproses…",
        summaryHeading: "Ringkasan Pedoman",
        defaultQuestionsHeading: "Pertanyaan Klinis Bawaan",
        defaultQuestionsIntro:
          "Pendapat kedua menyeluruh kami akan otomatis membahas:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Kepastian Diagnosis:",
            description:
              "Apakah ada kekurangan dalam pemeriksaan diagnostik atau tes tambahan yang perlu dipertimbangkan?",
          },
          treatment: {
            title: "Kesesuaian Pengobatan:",
            description:
              "Apakah rencana pengobatan saat ini selaras dengan pedoman NCCN terbaru dan bukti klinis?",
          },
          alternatives: {
            title: "Opsi Alternatif:",
            description:
              "Apakah ada terapi lain yang direkomendasikan pedoman atau uji klinis yang sebaiknya dieksplorasi?",
          },
          biomarkers: {
            title: "Peluang Berbasis Biomarker:",
            description:
              "Berdasarkan biomarker yang tersedia, adakah terapi bertarget atau pendekatan pengobatan presisi yang perlu dipertimbangkan?",
          },
          gaps: {
            title: "Celah Kritis:",
            description:
              "Apa langkah penting berikutnya atau kesenjangan informasi utama yang perlu ditangani?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "Bukan saran medis",
        disclaimerDescription:
          "Ini hanya untuk informasi. Informasi ini mungkin tidak lengkap jika ada rekam medis yang belum disertakan, dan tidak dapat menggantikan perawatan medis.",
        summaryTitle: "Apa yang dikatakan",
        summaryDescription: "Ringkasan singkat berdasarkan rekam medis Anda.",
        keyTakeawaysTitle: "Poin penting",
        nextStepsTitle: "Langkah selanjutnya",
        nextStepsDescription:
          "Beberapa langkah berikutnya yang disarankan untuk Anda tinjau bersama dokter.",
        actionsEmpty:
          "Tidak ada langkah selanjutnya yang spesifik tercantum dalam laporan ini.",
        viewActionPlan: "Lihat rencana tindakan lengkap",
        questionsTitle: "Pertanyaan untuk dokter Anda",
        questionsDescription: "Pertanyaan utama yang diambil dari laporan ini.",
        questionsEmpty:
          "Tidak ada pertanyaan khusus yang dibuat. Tambahkan lebih banyak rekam medis dan coba lagi, atau tanyakan kepada dokter Anda apa yang harus difokuskan selanjutnya.",
        viewAllQuestions: "Lihat semua pertanyaan",
        showClinicalDetails: "Tampilkan detail klinis",
        hideClinicalDetails: "Sembunyikan detail klinis",
        clinicalDetailsTitle: "Detail klinis (opsional)",
        clinicalDetailsDescription:
          "Bagian detail yang dapat Anda tinjau bersama tim perawatan Anda.",
      },
      tabs: {
        overview: "Ikhtisar",
        diagnosis: "Diagnosis",
        treatment: "Pengobatan",
        critical: "Kritis",
        actions: "Tindakan",
        candid: "Jujur",
      },
      report: {
        fallback: {
          executiveSummary:
            "Opini kedua ini tidak dapat memuat detail lengkap. Jalankan ulang analisis jika Anda membutuhkan wawasan yang diperbarui.",
          diagnosticCertaintyExplanation:
            "Rincian kepastian diagnostik tidak tersedia dalam laporan ini.",
          diagnosticQuality:
            "Tidak ada catatan kualitas diagnostik yang disertakan.",
          treatmentAssessment:
            "Rincian penilaian perawatan tidak ada dalam laporan ini.",
          alignmentWithStandards: "Kesesuaian dengan standar tidak disertakan.",
          candidAssessment: "Penilaian jujur tidak tersedia.",
        },
        badges: {
          severity: {
            critical: "Kritis",
            high: "Tinggi",
            moderate: "Sedang",
          },
          priority: {
            critical: "Kritis",
            important: "Penting",
            helpful: "Bermanfaat",
          },
          urgency: {
            immediate: "Segera",
            high: "Tinggi",
            moderate: "Sedang",
            routine: "Rutin",
          },
          confidence: {
            high: "Keyakinan Tinggi",
            moderate: "Keyakinan Sedang",
            low: "Keyakinan Rendah",
          },
        },
        likelihood: {
          unknown: "Tidak Diketahui",
        },
        executiveSummary: {
          headerTitle: "Opini Kedua Independen",
          labels: {
            overallConfidence: "Keyakinan Keseluruhan:",
            diagnosticCertainty: "Kepastian Diagnostik:",
          },
          sections: {
            executiveSummaryTitle: "Ringkasan Eksekutif",
            keyTakeawaysTitle: "Poin-poin Penting",
            reportContainsTitle: "Isi Laporan Ini",
            diagnosticReviewTitle: "Tinjauan Diagnostik",
            treatmentOptionsTitle: "Opsi Pengobatan",
            criticalIssuesTitle: "Masalah Kritis",
            actionableGuidanceTitle: "Panduan Tindakan",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} diagnosis banding, {tests} tes yang direkomendasikan",
            treatmentTemplate:
              "{alternatives} pengobatan alternatif, {trials} kecocokan uji klinis",
            criticalTemplate:
              "{redFlags} tanda peringatan teridentifikasi, {gaps} celah perawatan dicatat",
            actionableTemplate:
              "{questions} pertanyaan untuk onkolog, {actions} tindakan pasien",
          },
          disclaimer: {
            title: "📋 Ini adalah Opini Kedua Independen",
            description:
              "Analisis ini memberikan perspektif klinis yang segar dan independen tentang kasus Anda. Ini dirancang untuk membantu Anda mengajukan pertanyaan yang lebih baik dan membuat keputusan yang lebih tepat bersama tim onkologi Anda. Selalu diskusikan isi laporan ini dengan dokter Anda sebelum melakukan perubahan pengobatan.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "Kepastian Tinggi",
            moderate: "Kepastian Sedang",
            needsVerification: "Perlu Verifikasi",
            unavailable: "Penilaian tidak tersedia",
          },
          titles: {
            certaintyAssessment: "Penilaian Kepastian Diagnostik",
            differentialDiagnoses: "Diagnosis Banding",
            recommendedTests: "Tes Tambahan yang Direkomendasikan",
            summary: "Ringkasan Penilaian Diagnostik",
          },
          labels: {
            assessment: "Penilaian:",
            confidence: "Tingkat Keyakinan:",
            explanation: "Penjelasan:",
            diagnosticDataQuality: "Kualitas Data Diagnostik:",
          },
          differentialDiagnoses: {
            calloutTitle: "Memahami Diagnosis Banding:",
            calloutDescription:
              "Ini adalah kondisi alternatif yang berpotensi menjelaskan gejala atau temuan Anda. Kemungkinan menunjukkan seberapa besar probabilitas setiap alternatif berdasarkan data yang tersedia. Diskusikan hal ini dengan onkolog Anda jika Anda memiliki kekhawatiran.",
            empty: "Tidak ada diagnosis alternatif yang teridentifikasi",
            columns: {
              condition: "Kondisi",
              clinicalReasoning: "Penalaran klinis",
            },
          },
          recommendedTests: {
            calloutTitle: "Mengapa Tes Tambahan Penting:",
            calloutDescription:
              "Tes-tes ini dapat memberikan kepastian diagnostik tambahan, memandu pemilihan pengobatan, atau menyingkirkan diagnosis alternatif. Tes diprioritaskan berdasarkan urgensi. Diskusikan dengan onkolog Anda tes mana yang sesuai untuk situasi Anda.",
            empty: "Tidak ada tes tambahan yang direkomendasikan saat ini",
            columns: {
              test: "Tes",
              whyItHelps: "Mengapa ini membantu",
            },
          },
          summary: {
            goodTitle: "✓ Fondasi Diagnostik yang Kuat",
            goodDescription:
              "Diagnosis tampak sudah mapan dengan kepastian tinggi berdasarkan data yang tersedia. Tidak ada diagnosis alternatif yang signifikan atau celah pengujian tambahan yang teridentifikasi.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment:
              "Penilaian Pendekatan Pengobatan Saat Ini",
            alternativeOptions: "Opsi Pengobatan Alternatif",
            clinicalTrials: "Peluang Uji Klinis",
            emergingTherapies: "Terapi Baru (Emerging)",
            summary: "Ringkasan Penilaian Pengobatan",
          },
          labels: {
            assessment: "Penilaian:",
            alignmentWithStandards: "Kesesuaian dengan Standar:",
            evidence: "Bukti:",
            rationale: "Rasional:",
            tradeoffs: "Pertimbangan (Tradeoffs):",
            relevantBiomarkers: "Biomarker Relevan:",
            searchKeywords: "Kata Kunci Pencarian untuk ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "Memahami Alternatif Pengobatan:",
            calloutDescription:
              "Ini adalah opsi pengobatan berbasis bukti yang layak dipertimbangkan berdasarkan kasus spesifik Anda. Masing-masing menyertakan tingkat bukti (kekuatan data pendukung) dan kategori NCCN jika berlaku. Diskusikan alternatif-alternatif ini dengan onkolog Anda untuk memahami mana yang mungkin sesuai untuk Anda.",
          },
          clinicalTrials: {
            calloutTitle: "Cara Menemukan Uji Klinis yang Relevan:",
            calloutBeforeLink:
              "Gunakan kata kunci yang disediakan untuk mencari di",
            calloutAfterLink:
              "atau diskusikan dengan onkolog Anda tentang uji klinis yang sesuai dengan profil biomarker Anda. Uji klinis dapat memberikan akses ke pengobatan mutakhir yang belum tersedia secara luas.",
          },
          emergingTherapies: {
            calloutTitle: "Tentang Terapi Baru:",
            calloutDescription:
              "Ini adalah pengobatan baru yang saat ini sedang dikembangkan dan menunjukkan harapan untuk kondisi Anda. Meskipun belum menjadi standar perawatan, terapi ini mungkin tersedia melalui uji klinis atau program penggunaan khusus. Diskusikan dengan onkolog Anda apakah ini mungkin relevan dengan situasi Anda.",
          },
          summary: {
            goodTitle: "✓ Pendekatan Saat Ini Tampak Optimal",
            goodDescription:
              "Berdasarkan bukti saat ini dan kasus spesifik Anda, tidak ada opsi pengobatan alternatif yang signifikan atau peluang uji klinis yang teridentifikasi yang secara jelas akan meningkatkan pendekatan saat ini. Ini menunjukkan bahwa rencana pengobatan selaras dengan praktik terbaik.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "Disalin ke papan klip",
            questionCopiedDescription: "Pertanyaan disalin",
            allCopiedDescription: "Semua pertanyaan disalin",
          },
          clipboard: {
            headerTitle:
              "Pertanyaan untuk Onkolog Saya (dari Laporan Opini Kedua)",
            contextLabel: "Konteks:",
            priorityLabels: {
              critical: "KRITIS",
              important: "PENTING",
              helpful: "BERMANFAAT",
            },
          },
          questions: {
            title: "Pertanyaan untuk Onkolog Anda",
            calloutTitle: "Cara Menggunakan Pertanyaan-pertanyaan Ini:",
            calloutDescription:
              "Pertanyaan-pertanyaan ini disesuaikan dengan situasi spesifik Anda dan diprioritaskan berdasarkan kepentingan klinis. Pertanyaan kritis dapat memengaruhi keputusan pengobatan segera, sementara pertanyaan penting memperjelas strategi dan pertanyaan bermanfaat meningkatkan pemahaman. Salin pertanyaan individu atau daftar lengkap untuk dibawa ke janji temu berikutnya.",
            copyAll: "Salin Semua Pertanyaan",
            whyThisMatters: "Mengapa ini penting:",
            copyQuestion: "Salin Pertanyaan",
          },
          patientActions: {
            title: "Tindakan Pasien yang Direkomendasikan",
            calloutTitle: "Mengambil Tindakan:",
            calloutDescription:
              "Ini adalah langkah-langkah konkret yang dapat Anda ambil untuk mengoptimalkan perawatan Anda. Tindakan diprioritaskan berdasarkan urgensi (Segera = dalam beberapa hari, Tinggi = dalam 1-2 minggu, Sedang = janji temu berikutnya, Rutin = jangka panjang). Centang tindakan setelah Anda menyelesaikannya.",
          },
          prep: {
            title: "Mempersiapkan Janji Temu Anda Berikutnya",
            tipsTitle: "Tips untuk Diskusi yang Produktif:",
            items: {
              shareTitle: "Bagikan laporan ini:",
              shareDescription:
                "Bawa salinan opini kedua ini (atau bagikan secara digital) kepada onkolog Anda sebelum atau selama janji temu.",
              startTitle: "Mulai dengan pertanyaan kritis:",
              startDescription:
                "Sampaikan pertanyaan prioritas tinggi terlebih dahulu jika waktu terbatas.",
              notesTitle: "Buat catatan:",
              notesDescription:
                "Tuliskan (atau rekam dengan izin) tanggapan dokter Anda untuk ditinjau nanti.",
              clarifyTitle: "Minta klarifikasi:",
              clarifyDescription:
                "Jika jawaban tidak jelas, minta dokter Anda untuk menjelaskan dalam istilah yang lebih sederhana atau memberikan materi informasi tambahan.",
              timeTitle: "Minta waktu untuk memutuskan:",
              timeDescription:
                "Jika perubahan pengobatan besar dibahas, tidak apa-apa untuk meminta waktu untuk berpikir atau mencari masukan tambahan.",
            },
          },
          whyLabel: "Mengapa: ",
        },
        criticalIssues: {
          noIssues: {
            title: "Penilaian Perawatan",
            goodTitle: "✓ Tidak Ada Masalah Kritis yang Teridentifikasi",
            goodDescription:
              "Tidak ada tanda peringatan signifikan atau celah kritis yang teridentifikasi dalam pendekatan perawatan saat ini. Ini menunjukkan bahwa perawatan dikelola dengan tepat berdasarkan informasi yang tersedia.",
          },
          redFlags: {
            title: "Tanda Peringatan (Red Flags)",
            calloutTitle: "Memahami Tanda Peringatan:",
            calloutDescription:
              "Ini adalah pola atau masalah yang mengkhawatirkan yang memerlukan perhatian segera. Tanda peringatan diprioritaskan berdasarkan keparahan (Kritis → Tinggi → Sedang). Diskusikan temuan ini dengan onkolog Anda sesegera mungkin.",
          },
          gaps: {
            title: "Celah dalam Perawatan",
            calloutTitle: "Tentang Celah Perawatan:",
            calloutDescription:
              "Ini adalah elemen perawatan standar yang tampak hilang atau tidak lengkap berdasarkan informasi yang tersedia. Celah diprioritaskan berdasarkan urgensi (Segera → Tinggi → Sedang → Rutin). Mengatasi celah ini dapat meningkatkan hasil atau kualitas perawatan.",
            potentialImpactLabel: "Dampak Potensial:",
          },
          guidance: {
            title: "Cara Mengatasi Masalah Ini",
            recommendedNextSteps: "Langkah Selanjutnya yang Direkomendasikan:",
            steps: {
              reviewTitle: "Tinjau dengan Onkolog Anda:",
              reviewDescription:
                "Bagikan laporan opini kedua ini dengan tim perawatan Anda. Minta mereka untuk menangani setiap tanda peringatan dan celah yang teridentifikasi.",
              prioritizeTitle: "Prioritaskan berdasarkan Keparahan/Urgensi:",
              prioritizeDescription:
                "Fokuslah terlebih dahulu pada masalah kritis/segera, lalu kerjakan item prioritas tinggi.",
              documentTitle: "Dokumentasikan Tanggapan:",
              documentDescription:
                "Simpan catatan tentang bagaimana onkolog Anda menangani setiap kekhawatiran. Jika penjelasan tidak jelas, minta klarifikasi.",
              considerTitle: "Pertimbangkan Opini Medis Kedua:",
              considerDescription:
                "Jika Anda memiliki kekhawatiran tentang bagaimana masalah ditangani, Anda mungkin ingin berkonsultasi dengan onkolog lain secara langsung.",
            },
          },
        },
        candidAssessment: {
          title: "Penilaian Jujur",
          calloutTitle: "Apa yang Disediakan Bagian Ini:",
          calloutDescription:
            "Ini adalah penilaian langsung dan jujur tentang situasi Anda, seolah-olah Anda adalah anggota keluarga dari onkolog yang memberikan opini kedua ini. Ini mensintesis semua temuan menjadi panduan praktis dan sederhana tentang kekuatan dalam pendekatan Anda saat ini dan area yang perlu dikhawatirkan.",
          quickReference: {
            title: "Referensi Cepat: Di Mana Harus Fokus",
            items: {
              onlyOne: {
                title:
                  "Jika Anda hanya punya waktu untuk meninjau satu bagian:",
                prefix: "Mulailah dengan tab",
                suffix:
                  "untuk mengidentifikasi tanda peringatan atau celah yang memerlukan perhatian segera.",
              },
              doctorVisit: {
                title: "Jika Anda sedang mempersiapkan kunjungan dokter:",
                prefix: "Fokuslah pada tab",
                suffix:
                  ", yang berisi pertanyaan yang diprioritaskan dan fitur salin-ke-papan-klip untuk persiapan yang mudah.",
              },
              treatmentOptions: {
                title: "Jika Anda ingin menjelajahi opsi pengobatan:",
                prefix: "Tinjau tab",
                suffix:
                  "untuk alternatif berbasis bukti, uji klinis, dan terapi baru yang relevan dengan kasus Anda.",
              },
              diagnosisConcerns: {
                title: "Jika Anda memiliki kekhawatiran tentang diagnosis:",
                prefix: "Periksa tab",
                suffix:
                  "untuk penilaian kepastian diagnostik, diagnosis banding, dan tes tambahan yang direkomendasikan.",
              },
            },
          },
          reminders: {
            title: "Pengingat Penting",
            disclaimerTitle:
              "Ini adalah opini kedua, bukan pengganti tim perawatan Anda",
            disclaimerDescription:
              "Analisis ini didasarkan pada dokumentasi yang tersedia dan panduan klinis standar. Onkolog Anda memiliki konteks tambahan tentang kasus Anda (status performa, komorbiditas, preferensi pribadi, faktor logistik) yang memengaruhi keputusan pengobatan. Gunakan laporan ini sebagai alat untuk diskusi, bukan sebagai saran medis definitif.",
            nextSteps: "Langkah Selanjutnya:",
            items: {
              share:
                "Bagikan laporan ini kepada onkolog dan tim perawatan Anda",
              discuss:
                "Diskusikan setiap perbedaan antara penilaian ini dan rencana Anda saat ini",
              ask: "Minta dokter Anda untuk menangani kekhawatiran atau celah spesifik yang teridentifikasi",
              consider:
                "Jika Anda tetap tidak yakin, pertimbangkan opini kedua secara langsung dengan onkolog lain",
              remember:
                "Ingat: Adalah hak Anda untuk memahami pengobatan Anda dan mengajukan pertanyaan",
            },
          },
        },
      },
      credits: {
        reserveError:
          "Tambahkan kredit untuk melanjutkan. Kami tidak dapat mengalokasikan kredit untuk permintaan ini.",
        creditsRequiredTitle: "Kredit Diperlukan",
        notEnoughCredits:
          "Kredit tidak cukup. Setiap analisis membutuhkan {credits} kredit.",
        couldNotReserve:
          "Kami tidak dapat mengalokasikan kredit untuk permintaan ini. Tambahkan kredit dan coba lagi.",
        availableBalance: "{balance} kredit{s} tersedia",
        freeTrialRemaining:
          "{remaining} kredit{s_runs} gratis tersisa ({total} kredit{s_credits} percobaan gratis)",
        purchaseButton: "Beli Kredit",
      },
      form: {
        summaryToggleLabel: "Tambahkan pertanyaan khusus (opsional)",
        questionLabel: "Pertanyaan Spesifik Anda",
        counterTemplate: "{count} / 500 karakter",
        placeholder:
          "mis. Haruskah kami mempertimbangkan untuk beralih ke terapi kombinasi mengingat hasil pemindaian terbaru?",
        helper:
          "Pertanyaan ini akan dibahas selain pertanyaan klinis bawaan di atas.",
        refreshingHelper: "Memperbarui pendapat kedua Anda—biasanya 2–5 menit.",
        submitLabel: "Minta Pendapat Kedua",
        submitQueuedLabel: "Dalam Antrean",
        queuedHelper:
          "Kami akan memberi tahu Anda saat laporan siap (biasanya 2–5 menit).",
      },
      list: {
        noOpinionYet: "Belum ada pendapat kedua yang dibuat untuk pedoman ini.",
      },
      toasts: {
        queuedTitle: "Pendapat Kedua Diminta",
        queuedDescriptionTemplate:
          "{guideline} akan diperbarui dalam beberapa menit.",
        errorTitle: "Gagal mengantrekan pendapat kedua",
        alreadyLatest: "Laporan terbaru sudah sesuai dengan input saat ini.",
        paymentRequired: "Tambahkan kredit untuk meminta pendapat kedua.",
        copied: "Laporan disalin ke papan klip.",
        copyFailed: "Gagal menyalin laporan.",
      },
      statuses: {
        queued: "Dalam Antrean",
        processing: "Memproses",
        completed: "Selesai",
        failed: "Gagal",
        unknown: "Tidak diketahui",
      },
      errors: {
        unknownIntent: "Permintaan tidak valid.",
        missingGuideline: "Pedoman belum dipilih.",
        serverConfiguration: "Kesalahan konfigurasi server. Silakan coba lagi.",
        unexpected: "Terjadi kesalahan. Silakan coba lagi.",
      },
      jobs: {
        title: "Riwayat Tugas Pendapat Kedua Terbaru",
        description: "Riwayat pemrosesan untuk 10 permintaan terakhir",
        columns: {
          guideline: "Pedoman",
          status: "Status",
          attempts: "Percobaan",
          queued: "Dalam Antrean",
          completed: "Selesai",
          error: "Galat",
        },
      },
      progress: {
        title: "Analisis Pendapat Kedua",
        stageLabel: "Tahapan",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Progres analisis opini kedua",
        estimatedTime: "Biasanya memakan waktu 1–2 menit.",
        takingLonger:
          "Ini membutuhkan waktu lebih lama dari biasanya. Mohon tunggu…",
        canLeave:
          "Masih diproses. Anda dapat meninggalkan halaman ini dengan aman.",
        retryAttemptTemplate: "Percobaan ulang {current} dari {max}",
        unknownGuideline: "Analisis interpretasi pedoman",
        stages: {
          queued: {
            title: "Dalam Antrean",
            description: "Analisis pendapat kedua Anda akan segera dimulai…",
          },
          loadingAnalysis: {
            title: "Memuat Analisis",
            description:
              "Memuat analisis interpretasi pedoman dan konteks pasien…",
          },
          generatingOpinion: {
            title: "Membuat Pendapat",
            description:
              "Menganalisis rencana perawatan dan menyusun penilaian klinis independen…",
          },
          completed: {
            title: "Selesai",
            description: "Laporan pendapat kedua Anda siap.",
          },
          failed: {
            title: "Gagal",
            description:
              "Tidak dapat menyelesaikan analisis. Silakan coba lagi.",
          },
        },
        errors: {
          generic:
            "Analisis gagal. Silakan coba lagi atau hubungi dukungan jika masalah berlanjut.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Kontribusi riset",
      pageTitle: "Kontribusi riset",
      pageDescriptionTemplate:
        "{name}, berkontribusilah pada riset yang disetujui sesuai ketentuan Anda. Ikut serta per kampanye, cabut kapan saja, dan pantau kompensasi di satu tempat.",
      nameFallback: "Pasien",
      summaryCards: {
        earnings: {
          title: "Pendapatan seumur hidup",
          helper:
            "Total kompensasi dari pembayaran yang telah direkonsiliasi dan didanai mitra di semua kampanye.",
        },
        consents: {
          title: "Persetujuan aktif",
          valueTemplate: "{active} / {total}",
          helper:
            "Lacak berapa banyak kampanye yang dapat menerima data tanpa identitas Anda.",
          activeLabel: "Aktif",
        },
        privacy: {
          title: "Jaminan privasi",
          helper:
            "Anda tetap memegang kendali melalui persetujuan per kampanye, kontrol pencabutan, dan riwayat ekspor. Pelepasan tetap dinonaktifkan hingga validasi privasi disetujui.",
          bullets: {
            encrypt:
              "Ekspor dienkripsi dengan tautan unduhan yang memiliki batas waktu kedaluwarsa.",
            audit:
              "Riwayat persetujuan, pembayaran, dan ekspor dicatat per kampanye.",
            revoke:
              "Mencabut persetujuan akan langsung menghentikan pembagian di masa mendatang.",
          },
        },
      },
      empty: {
        title: "Belum Ada Kampanye Kontribusi Tersedia",
        description:
          "Kampanye riset yang sesuai akan muncul di sini ketika Polaris memiliki data terstruktur yang cukup untuk mencocokkan profil Anda.",
        cta: "Tinjau Dokumen",
      },
      header: {
        matches: "{count} kecocokan aktif",
      },
      safety: {
        title: "Keamanan Tiga Langkah",
        bullets: {
          consent: "Persetujuan opt-in mengontrol setiap pembagian data.",
          payout: "Kompensasi transparan yang didanai mitra per ekspor.",
          exports: "Riwayat ekspor lengkap & jejak audit.",
        },
      },
      protection: {
        title: "Cara Kami Melindungi Data Anda",
        description:
          "Setiap kampanye mencantumkan organisasi sponsor dan ketentuan kompensasi di awal. Anda dapat mencabut persetujuan seketika, dan Anda selalu dapat meninjau riwayat ekspor serta status pembayaran per kampanye.",
        rules: {
          title: "Aturan program",
          items: {
            rndOnly: "Hanya untuk R&D yang disetujui—bukan untuk pemasaran.",
            internalTraining:
              "Tidak untuk pelatihan AI pihak ketiga. Pelatihan model internal Polaris diperbolehkan.",
            compensation:
              "Kompensasi didanai sponsor per ekspor, dilacak dengan referensi.",
            revocation:
              "Cabut kapan saja; pencabutan membatalkan ekspor yang mengantre secara langsung.",
          },
        },
        badges: {
          consentLogged: "Persetujuan Dicatat",
          payoutTracked: "Pembayaran Dilacak",
          exportAudited: "Ekspor Diaudit",
        },
        assistant: {
          button: "Minta Asisten Polaris meninjau teks persetujuan",
          toastTitle: "Butuh Bantuan?",
          toastDescription:
            "Asisten dapat menyusun pertanyaan untuk koordinator riset.",
        },
      },
      cohortMatches: {
        title: "Kecocokan Kohort",
        description:
          "Setiap malam, sistem otomatis membandingkan filter kohort dengan catatan kesehatan terbaru Anda. Tinjau kecocokan di bawah ini sebelum memberikan persetujuan.",
        empty:
          "Belum ada kohort yang cocok. Unggah catatan baru atau periksa kembali setelah pembaruan berikutnya.",
        table: {
          campaign: "Kampanye",
          reason: "Alasan",
          matchedAt: "Waktu Kecocokan",
        },
        unknownCampaign: "Kampanye tidak dikenal",
        reasonFallback: "Memenuhi kriteria kohort",
      },
      campaigns: {
        title: "Kampanye",
        description:
          "Telusuri program yang memenuhi syarat, lalu atur persetujuan kapan saja Anda mau.",
        organizationFallback: "Studi Independen",
        badge: {
          consented: "Disetujui",
          review: "Tinjau",
        },
        rewardLabel: "Hadiah {amount}",
        descriptionFallback: "Tidak ada deskripsi tersedia.",
      },
      consent: {
        title: "Kokpit Persetujuan",
        description:
          "Berikan, tinjau, atau cabut akses untuk kampanye terpilih. Perubahan berlaku seketika.",
        toggleLabel:
          "Izinkan Polaris membagikan data yang telah dianonimkan untuk kampanye ini.",
        toggleHelper:
          "Anda dapat mencabut persetujuan secara instan. Pencabutan menghentikan ekspor di masa mendatang dan membatalkan pekerjaan ekspor yang mengantre.",
        receipt: {
          title: "Tanda terima persetujuan",
          description:
            "Untuk keperluan audit, Polaris menyimpan hash kriptografis tanda terima untuk setiap pembaruan persetujuan (disimpan tanpa batas waktu).",
          hashLabel: "Hash tanda terima",
          jsonTitle: "JSON tanda terima",
          integrity: {
            verified: "Terverifikasi",
            unverified: "Belum terverifikasi",
          },
          readOnlyDescriptionTemplate: "Tanda terima hanya-baca untuk {name}",
          copy: "Salin hash",
          copied: "Tersalin",
          copyError: "Kami tidak dapat menyalin hash tersebut. Coba lagi.",
          unavailable: "Belum tersedia",
        },
        emptyState:
          "Pilih kampanye untuk mengelola persetujuan dan meninjau pembayaran.",
        status: {
          pending: "Menunggu Tinjauan",
          active: "Persetujuan Aktif",
          revoked: "Dicabut",
        },
        revocationDialog: {
          title: "Cabut persetujuan",
          description:
            "Beri tahu kami alasan Anda mencabut persetujuan. Kami mencatat ini bersama riwayat pembayaran dan ekspor untuk kepatuhan.",
          reasonLabel: "Alasan (opsional)",
          reasonPlaceholder: "Bagikan alasan pencabutan persetujuan…",
          recentReferences: "Referensi pembayaran terbaru",
          noReferences:
            "Belum ada referensi pembayaran. Anda tetap dapat mencabut secara instan—perubahan berlaku segera.",
          cancel: "Batal",
          submit: "Cabut persetujuan",
          submitting: "Mencabut…",
        },
        rewardLedger: {
          title: "Riwayat Pembayaran",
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
          title: "Linimasa transparansi",
          empty:
            "Belum ada ekspor data yang dilakukan. Setelah data dibagikan, Anda akan melihat catatan dengan referensi pembayaran di sini.",
          caption: "Riwayat ekspor untuk kampanye yang dipilih",
          table: {
            exported: "Waktu Ekspor",
            dataTypes: "Jenis Data",
            records: "Jumlah Rekaman",
            paymentStatus: "Status Pembayaran",
            reference: "Referensi",
            download: "Unduh",
          },
          actions: {
            generate: "Buat ekspor",
            generating: "Membuat…",
            download: "Unduh",
            downloadAria: "Unduh ekspor {format}",
            expired: "Tautan kedaluwarsa",
            unavailable: "Belum tersedia",
            expiresLabel: "Tautan kedaluwarsa {date}",
          },
        },
        batches: {
          title: "Batch Pembayaran",
          description:
            "Pembayaran mengalir melalui antrean pembayaran Polaris. Anda dapat meninjau batch terbaru di bawah ini.",
          empty: "Belum ada batch pembayaran yang tercatat.",
          caption:
            "Batch pembayaran terbaru yang diajukan untuk pembayaran kontribusi",
          table: {
            batch: "Batch",
            processor: "Pemroses",
            items: "Item",
            submitted: "Diajukan",
            status: "Status",
          },
        },
        payoutReferences: {
          title: "Referensi pembayaran terbaru",
          description:
            "Tanda terima ekspor dengan referensi muncul di sini setelah batch direkonsiliasi.",
          copied: "Referensi disalin ke papan klip.",
          copiedBadge: "Disalin",
          copyLabel: "Salin referensi pembayaran {reference}",
          copyError: "Kami tidak dapat menyalin referensi tersebut. Coba lagi.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Persetujuan diberikan",
          grantedDescription:
            "Polaris akan menyertakan data anonim Anda pada ekspor berikutnya.",
          revokedTitle: "Persetujuan dicabut",
          revokedDescription: "Ekspor berikutnya akan berhenti segera.",
          updateFailedTitle: "Tidak dapat memperbarui persetujuan",
        },
        exports: {
          queuedTitle: "Ekspor dimasukkan ke antrean",
          queuedDescriptionTemplate:
            "Memasukkan {count} catatan ke antrean ekspor.",
          queuedDescriptionFallback:
            "Tugas ekspor dimasukkan ke antrean. Pantau statusnya di bawah ini hingga selesai.",
          failedTitle: "Gagal mengekspor data",
          queueNotConfigured: "Antrean ekspor belum dikonfigurasi.",
          releaseNotApproved:
            "Ekspor riset dijeda hingga validasi de-identifikasi independen dan tinjauan pelepasan selesai.",
          sectionRequired: "Pilih setidaknya satu bagian ekspor.",
          startFailed:
            "Kami tidak dapat memulai ekspor tersebut. Silakan coba lagi sebentar lagi.",
        },
      },
      apiErrors: {
        campaignNotFound: "Kampanye tidak ditemukan.",
        campaignNotAcceptingResponses:
          "Kampanye ini saat ini tidak menerima respons.",
        consentChangeNotConfirmed:
          "Tidak dapat mengonfirmasi perubahan persetujuan.",
      },
      tips: {
        title: "Tips Kontribusi",
        description: "Tetap pegang kendali dengan pengingat cepat ini.",
        entries: {
          reviewConsent: {
            title: "Tinjau PDF Persetujuan",
            description:
              "Setiap kampanye tertaut ke teks persetujuan yang mengikat secara hukum. Polaris menyimpan setiap versi untuk kesiapan audit.",
          },
          trackPayouts: {
            title: "Pantau Pembayaran",
            description:
              "Pembayaran tertunda berubah menjadi diajukan setelah pekerja pembayaran mengantrekan batch. Kami akan memberi tahu Anda di beranda asisten.",
          },
          controlExports: {
            title: "Kendali Ekspor",
            description:
              "Anda dapat mengunduh riwayat ekspor Anda sendiri atau mencabut pembagian kapan saja. Polaris memperbarui semua mitra secara otomatis.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Hasil lab",
      breadcrumb: "Hasil lab",
      pageTitle: "Hasil lab",
      mobileSummary: {
        text: "Lacak hasil laboratorium Anda dari waktu ke waktu dengan analisis tren dan perbandingan rentang referensi.",
        nextStep: "Tambah pembacaan baru",
      },
      pageDescription:
        "Hasil lab yang diambil dari catatan Anda akan muncul di sini secara otomatis sehingga Anda dapat melacak tren dan membandingkannya dengan rentang referensi. Tambahkan hasil pembacaan manual kapan saja.",
      header: {
        showingTemplate:
          "Menampilkan {results} hasil · {readings} catatan total · {flagged} di luar rentang",
        toggleAll: "Tampilkan Semua",
        toggleFlaggedOnly: "Hanya di Luar Rentang",
      },
      empty:
        "Tidak ada hasil untuk filter ini. Dokumen terbaru akan mengisi tabel ini secara otomatis—catat hasil pembacaan secara manual jika Anda membutuhkannya lebih cepat.",
      table: {
        test: "Tes",
        biomarker: "Biomarker",
        trend: "Tren",
        latestValue: "Nilai Terbaru",
        referenceRange: "Rentang Referensi",
        date: "Tanggal",
        status: "Status",
      },
      dateUnknown: "Tanggal tidak diketahui",
      uploadedDateDetailTemplate: "Diunggah {date}",
      card: {
        readingsCount: "{count} catatan",
        trendAria: "Grafik tren {biomarker}",
        viewDescriptionAria: "Lihat deskripsi untuk {biomarker}",
        latestValue: "Nilai Terbaru",
        referenceRange: "Rentang Referensi",
        date: "Tanggal",
        status: "Status",
      },
      assistantSummary: {
        emptyNoNumeric:
          "Belum ada tren hasil lab numerik untuk ditampilkan. Tambahkan nilai lab berbentuk angka untuk melihat tren.",
        emptyNoReadings:
          "Belum ada hasil lab yang tercatat. Tambahkan nilai lab pertama agar asisten dapat menampilkan tren dan peringatan.",
        dateLabelTemplate: " pada {date}",
        flaggedOneTemplate:
          "Polaris menandai 1 hasil lab. {biomarker} tercatat {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris menandai {count} hasil lab. {biomarker} tercatat {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "Hasil lab ini bergerak dalam rentang. {biomarker} terbaru tercatat {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "Semua {count} hasil lab numerik bergerak dalam rentang. {biomarker} terbaru tercatat {value}{unit}{dateLabel}.",
        notAssessedOneTemplate:
          "Sumber tidak menyediakan rentang referensi, sehingga Polaris tidak menilai apakah {biomarker} berada dalam rentang. Nilai terbaru: {value}{unit}{dateLabel}.",
        notAssessedManyTemplate:
          "Rentang referensi tidak tersedia untuk {count} hasil, sehingga Polaris tidak menilai apakah hasil tersebut berada dalam rentang. {biomarker} terbaru: {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Status hanya membandingkan nilai terbaru dengan rentang referensi yang dicatat oleh sumber. Warna merah berarti di luar rentang atau ditandai oleh sumber.",
      status: {
        noRange: "Rentang Belum Diatur",
        noRangeHelper: "Rentang referensi tidak disediakan",
        notAssessed: "Belum dinilai",
        notAssessedHelper: "Sumber tidak menyediakan rentang referensi",
        flagged: "Ditandai oleh sumber",
        flaggedHelper: "Sumber menandai hasil ini sebagai abnormal",
        above: "Di Atas Rentang",
        aboveHelper: "Target ≤ {max}",
        below: "Di Bawah Rentang",
        belowHelper: "Target ≥ {min}",
        within: "Dalam Rentang",
        withinHelper: "Sesuai target",
        qualitative: "Kualitatif",
        qualitativeHelper: "Hasil non-numerik",
      },
      dialog: {
        trigger: "Tambah Catatan",
        title: "Tambahkan hasil lab",
        description:
          "Catat hasil lab agar tren tetap terbaru dan dapat dibandingkan dengan rentang rujukan.",
        form: {
          biomarkerLabel: "Tes",
          biomarkerPlaceholder: "mis. Hemoglobin atau CA 125",
          valueLabel: "Nilai",
          unitLabel: "Satuan",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Rentang Referensi (min)",
          refMaxLabel: "Rentang Referensi (maks)",
          optionalPlaceholder: "Opsional",
          observedLabel: "Dicatat pada",
          saveButton: "Simpan Catatan",
          saving: "Menyimpan…",
          cancel: "Batal",
        },
      },
      toasts: {
        saved: "Hasil lab disimpan.",
        saveError: "Hasil lab tersebut tidak dapat disimpan. Coba lagi.",
        invalid: "Periksa kolom yang disorot lalu coba lagi.",
      },
      categories: {
        trendable: {
          title: "Penanda Tumor & Pemeriksaan Lab",
          description:
            "Nilai numerik yang dapat kami pantau dari waktu ke waktu terhadap rentang referensi.",
        },
        molecular: {
          title: "Temuan Molekuler & Genomik",
          description:
            "Temuan kualitatif seperti mutasi, fusi, atau penanda IHK.",
        },
        other: {
          title: "Biomarker Lainnya",
          description: "Catatan yang tidak masuk dalam kategori di atas.",
        },
        needsAttention: {
          title: "Perlu perhatian",
          description:
            "Hasil lab di luar rentang rujukan atau ditandai tidak normal.",
        },
        cancerBiomarkers: {
          title: "Biomarker kanker",
          description:
            "Penanda tumor, temuan molekuler, IHC, MSI/MMR/TMB, PD-L1, serta hasil kanker germline atau somatik.",
        },
        treatmentMonitoring: {
          title: "Pemantauan pengobatan",
          description:
            "Hitung darah, fungsi ginjal, hati, elektrolit, tiroid, koagulasi, dan tes lab lain yang umumnya dipantau selama perawatan kanker.",
        },
        otherRelevant: {
          title: "Hasil relevan lain",
          description:
            "Hasil abnormal atau relevan dengan perawatan yang tidak termasuk dalam bagian utama.",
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
        title: "Pengaturan",
        account: "Akun",
        credits: "Kredit",
        appearance: "Tampilan",
        language: "Bahasa",
        connections: "Koneksi",
        notifications: "Notifikasi",
        email: "Email",
        sessions: "Sesi",
        password: "Kata Sandi",
      },
      pages: {
        account: {
          title: "Akun",
          avatar: "Avatar",
          clickToChange: "Klik avatar untuk mengubah foto profil.",
          nameEmail: "Nama & Email",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "Sesi saat ini",
          signedInAs: "Anda masuk sebagai {email}",
          deleteAccount: "Hapus Akun",
          deleteDescription:
            "Tindakan ini akan menghapus akun Anda secara permanen.",
          deleteDialog: {
            title: "Konfirmasi terakhir",
            descriptionTemplate:
              "Tindakan ini tidak dapat dibatalkan. Untuk mengonfirmasi, masukkan alamat email {email}.",
            placeholderTemplate: "Ketik {email} untuk mengonfirmasi",
          },
          errors: {
            invalidFormData: "Data formulir tidak valid.",
            adminAccountCannotDelete: "Akun admin tidak dapat dihapus.",
            accountDeleted: "Akun dihapus.",
            noAvatarToDelete: "Tidak ada avatar untuk dihapus.",
            avatarDeleted: "Avatar dihapus.",
            avatarUpdated: "Avatar diperbarui.",
            invalidIntent: "Aksi tidak valid.",
            unexpectedError: "Terjadi kesalahan yang tidak terduga.",
          },
        },
        credits: {
          title: "Kredit",
          description:
            "Lihat saldo Anda, tambahkan kredit, dan lihat penggunaan terbaru.",
          addCredits: {
            title: "Tambah kredit",
            description: "Pembayaran diproses aman melalui {provider}.",
            helper:
              "Kredit tidak pernah kedaluwarsa dan dapat digunakan untuk analisis bertenaga AI.",
            cta: "Tambah kredit dengan Stripe",
          },
          history: {
            title: "Transaksi terbaru",
            description: "10 pembaruan kredit terakhir Anda.",
            empty: "Belum ada transaksi tercatat.",
            headers: {
              date: "Tanggal",
              type: "Jenis",
              description: "Deskripsi",
              amount: "Jumlah",
            },
          },
        },
        appearance: {
          title: "Tampilan",
          description:
            "Sesuaikan tampilan aplikasi. Tema dapat berganti otomatis antara mode siang dan malam.",
          largeText: {
            title: "Teks besar",
            description: "Perbesar ukuran teks dan jarak di seluruh aplikasi.",
          },
        },
        language: {
          title: "Bahasa",
          description:
            "Atur bahasa pilihan Anda untuk konten dan ringkasan yang dihasilkan AI.",
          hint: "Pengaturan ini menentukan bahasa untuk konten AI dan ringkasan.",
          save: "Simpan Preferensi",
          saving: "Menyimpan…",
          toasts: {
            invalidSelection: "Pilihan bahasa tidak valid.",
            updated: "Preferensi bahasa diperbarui.",
          },
        },
        connections: {
          title: "Koneksi",
          description:
            "Hubungkan akun Anda dengan layanan pihak ketiga di bawah ini.",
          status: {
            connectedOnTemplate: "Terhubung pada {date}",
            notConnected: "Tidak terhubung",
          },
          actions: {
            connect: "Hubungkan",
            disconnect: "Putuskan",
            connecting: "Menghubungkan…",
            disconnecting: "Memutuskan…",
          },
          toasts: {
            connectFailed: "Gagal menghubungkan.",
            disconnectFailed: "Gagal memutuskan koneksi.",
          },
        },
        notifications: {
          title: "Notifikasi",
          description:
            "Pilih cara Polaris mengingatkan Anda tentang pembaruan perawatan.",
          toasts: {
            unsupportedAction: "Tindakan tidak didukung",
            channelsRequired: "Pilih setidaknya satu saluran pengiriman.",
            updateFailed: "Tidak dapat memperbarui preferensi pengingat.",
            updated: "Preferensi pengingat diperbarui.",
          },
          form: {
            cardTitle: "Preferensi Pengingat",
            cardDescription:
              "Atur frekuensi, saluran pengiriman, dan waktu pengingat.",
            enableLabel: "Aktifkan Pengingat",
            enableDescription:
              "Pengingat mencakup ringkasan harian dokumen, rangkuman AI, dan kecocokan uji klinis.",
            cadenceLabel: "Frekuensi",
            sendTimeLabel: "Waktu Pengingat (UTC)",
            timezoneLabel: "Zona Waktu",
            timezoneFootnote:
              "Pilihan zona waktu disimpan untuk pelokalan di masa mendatang.",
            channelsLabel: "Saluran Pengiriman",
            cadenceOptions: {
              daily: "Harian",
              weekly: "Mingguan",
              monthly: "Bulanan",
            },
            channelNames: {
              email: "Email",
              sms: "SMS",
              push: "Push",
            },
            save: "Simpan Pengaturan",
            saving: "Menyimpan…",
          },
          upcoming: {
            title: "Jadwal Mendatang",
            description:
              "Lihat jadwal pengiriman berikutnya dan riwayat terbaru.",
            nextReminder: "Pengingat Berikutnya",
            disabled: "Pengingat saat ini dinonaktifkan.",
            recentTitle: "Pengiriman Terbaru",
            recentEmpty: "Belum ada pengiriman pengingat yang tercatat.",
            table: {
              headers: {
                scheduled: "Dijadwalkan",
                channel: "Saluran",
                status: "Status",
                sent: "Terkirim",
              },
              statuses: {
                sent: "Terkirim",
                failed: "Gagal",
                pending: "Tertunda",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "Kesalahan",
              errorDescription: "Gagal memuat statistik notifikasi.",
              cards: {
                totalTitle: "Total Terkirim",
                totalSubtitle: "Semua notifikasi email sepanjang waktu",
                deliveredTitle: "Tersampaikan",
                deliveredSubtitle: "Tingkat keberhasilan {rate}%",
                failedTitle: "Gagal",
                failedSubtitle: "Tingkat kegagalan {rate}%",
                pendingTitle: "Menunggu",
                pendingSubtitle: "Menunggu pengiriman",
              },
              activity: {
                title: "Aktivitas Terbaru",
                description:
                  "Aktivitas notifikasi email selama 7 hari terakhir",
                legendDaily: "Aktivitas Harian",
                legendSent: "Terkirim",
                legendFailed: "Gagal",
                emptyTitle: "Tidak ada aktivitas terbaru",
                emptySubtitle: "Aktivitas notifikasi Anda akan muncul di sini",
              },
              quick: {
                title: "Metrik Kinerja",
                description: "Indikator kinerja pengiriman email",
                successRate: "Tingkat Keberhasilan Pengiriman",
                avgDaily: "Rata-rata Email Harian",
                perDaySuffix: "/hari",
                systemHealth: "Kesehatan Sistem",
                healthGood: "Baik",
                healthNeedsAttention: "Perlu Perhatian",
              },
            },
            history: {
              errorTitle: "Kesalahan",
              errorDescription: "Gagal memuat riwayat notifikasi.",
              headerTitle: "Riwayat Email",
              headerDescription:
                "Lihat riwayat notifikasi email dan status pengiriman Anda",
              totalTemplate: "{count} total notifikasi",
              searchPlaceholder: "Cari notifikasi…",
              statusPlaceholder: "Filter berdasarkan status",
              filterAll: "Semua Status",
              filterSent: "Terkirim",
              filterFailed: "Gagal",
              filterPending: "Menunggu",
              filterCancelled: "Dibatalkan",
              emptyTitle: "Tidak ada notifikasi ditemukan",
              emptyAdjustFilters: "Coba sesuaikan filter Anda",
              emptyWillAppear:
                "Anda akan melihat notifikasi email di sini setelah terkirim",
              loadMore: "Muat Lebih Banyak (Segera Hadir)",
              item: {
                toPrefix: "Kepada: ",
                sentTemplate: "Terkirim {date}",
                createdTemplate: "Dibuat {date}",
                showMore: "Tampilkan Lebih Banyak",
                showLess: "Tampilkan Lebih Sedikit",
                idLabel: "ID Notifikasi:",
                errorLabel: "Kesalahan:",
                templateLabel: "Templat:",
              },
            },
          },
        },
        email: {
          title: "Notifikasi Email",
          description: "Kelola preferensi notifikasi email dan langganan Anda.",
          cardTitle: "Pengaturan Email",
          cardDescription:
            "Atur bagaimana dan kapan Anda ingin menerima notifikasi melalui email.",
          save: "Simpan Pengaturan",
          saving: "Menyimpan…",
          unsavedChanges: "Anda memiliki perubahan yang belum disimpan",
          toasts: {
            saveSuccess: "Preferensi notifikasi berhasil diperbarui.",
            saveError: "Gagal memperbarui preferensi.",
          },
          enableLabel: "Aktifkan Notifikasi Email",
          enableDescription: "Terima notifikasi email dari Polaris",
          enableDescriptionTemplate: "Terima notifikasi email di {email}",
          frequencyLabel: "Frekuensi Notifikasi",
          frequencyHelp:
            "Pilih seberapa sering Anda ingin menerima notifikasi.",
          digestTimeLabel: "Waktu Ringkasan",
          digestTimeHelp: "Jam berapa Anda ingin menerima ringkasan Anda?",
          categoriesLabel: "Kategori Notifikasi",
          categoriesDescription:
            "Pilih jenis notifikasi yang ingin Anda terima.",
          testEmail: {
            button: "Email Uji",
            sendingLabel: "Mengirim…",
            firstNameFallback: "Pengguna uji",
            successToast: "Email uji berhasil dikirim.",
            errorToast: "Gagal mengirim email uji.",
          },
          frequencyOptions: {
            instant: "Seketika",
            daily: "Harian",
            weekly: "Mingguan",
            never: "Tidak Pernah",
          },
          categories: {
            appointments: {
              name: "Janji Temu",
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
              name: "Tugas & Pengingat",
              description: "Pengingat tugas dan tenggat waktu penting.",
            },
            system: {
              name: "Notifikasi Sistem",
              description:
                "Pembaruan sistem penting dan notifikasi terkait akun.",
            },
            marketing: {
              name: "Berita & Pembaruan",
              description: "Pembaruan produk, tips, dan buletin.",
            },
          },
        },
        password: {
          title: "Kata Sandi",
          changeTitle: "Ubah Kata Sandi",
          changeDescription:
            "Jika Anda sudah mengatur kata sandi, Anda dapat memperbaruinya di sini. Jika lupa kata sandi, silakan atur ulang di bawah ini.",
          resetTitle: "Atur Ulang Kata Sandi",
          resetDescription:
            "Jika lupa kata sandi, Anda dapat mengatur ulangnya di sini. Atau, jika Anda mendaftar melalui GitHub / Google dan lainnya, Anda juga dapat mengatur kata sandi di sini.",
          resetCta: "Atur Ulang Kata Sandi ↗",
          dialog: {
            trigger: "Ubah Kata Sandi",
            title: "Ubah Kata Sandi",
            description:
              "Ubah kata sandi Anda di sini. Anda dapat mengubah kata sandi dan menetapkan kata sandi baru.",
            fields: {
              currentPassword: "Kata Sandi Saat Ini",
              newPassword: "Kata Sandi Baru",
              confirmNewPassword: "Konfirmasi Kata Sandi Baru",
            },
            actions: {
              save: "Simpan perubahan",
              saving: "Menyimpan…",
            },
            toasts: {
              success: "Kata sandi berhasil diubah! Sesi lain telah dicabut.",
              error: "Terjadi kesalahan yang tidak terduga.",
            },
          },
        },
        sessions: {
          title: "Sesi",
          description:
            "Jika perlu, Anda dapat keluar dari semua sesi browser lainnya. Beberapa sesi terbaru Anda tercantum di bawah ini, tetapi daftar ini mungkin tidak lengkap. Jika Anda merasa akun Anda telah disusupi, Anda juga harus memperbarui kata sandi Anda.",
          errorLoading: "Terjadi kesalahan saat memuat sesi.",
          refresh: "Segarkan",
          empty: "Tidak ada sesi.",
          toastSuccess: "Berhasil keluar dari sesi lain.",
          toastError: "Terjadi kesalahan yang tidak terduga.",
          revoke: {
            trigger: "Keluar dari sesi lain",
            title: "Anda yakin?",
            description:
              "Anda yakin ingin keluar dari sesi lain? Ini akan mengeluarkan Anda dari semua sesi kecuali sesi saat ini.",
            cancel: "Batal",
            confirm: "Keluar",
            confirming: "Mengeluarkan…",
          },
          labels: {
            currentDevice: "Perangkat saat ini",
            ipAddress: "Alamat IP: {address}",
            unknownIp: "IP tidak dikenal",
            unknownSystem: "Sistem tidak dikenal",
            unknownBrowser: "Browser tidak dikenal",
            lastActive: "Aktif terakhir: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Tambah tugas",
        addTaskDisabled: "Hanya manajer yang dapat menambah tugas baru.",
        adding: "Menambahkan…",
        add: "Tambah tugas",
        addPlaceholder: "Tambahkan ke {column}",
        viewDetails: "Lihat detail",
        moveUp: "Pindahkan ke atas",
        moveDown: "Pindahkan ke bawah",
        toPreviousColumn: "Ke kolom sebelumnya",
        toNextColumn: "Ke kolom berikutnya",
        dragHandleDescription: "Gagang seret",
        caregiver: "Anggota Tim Pengasuh",
        unassigned: "Tidak ditugaskan",
        noDueDate: "Tanpa tenggat waktu",
        due: "Jatuh tempo {date}",
        empty: {
          manage:
            "Belum ada tugas. Tambahkan tugas agar pekerjaan tetap terpantau.",
          view: "Tidak ada tugas di jalur ini.",
        },
        reorderAriaLabel: "Atur ulang urutan tugas {title}",
        normal: "Normal",
        priority: {
          low: "Rendah",
          normal: "Normal",
          high: "Tinggi",
          urgent: "Mendesak",
        },
        keyboardInstructions: {
          grab: "Fokus pada pegangan seret lalu tekan Enter atau Space untuk mengambil tugas ini, kemudian gunakan tombol panah untuk memindahkannya. Tekan Escape untuk membatalkan.",
          grabbed:
            "Tugas diambil. Gunakan tombol panah untuk memindahkan dalam kolom atau antar kolom. Tekan Enter untuk meletakkan atau Escape untuk membatalkan.",
        },
        form: {
          title: "Detail tugas",
          currentlyIn: "Saat ini di {column}",
          titleLabel: "Judul",
          priorityLabel: "Prioritas",
          dueDateLabel: "Tanggal jatuh tempo",
          descriptionLabel: "Deskripsi",
          selectPriorityPlaceholder: "Pilih prioritas",
          saveChanges: "Simpan perubahan",
          saving: "Menyimpan…",
          saveDueDate: "Simpan tanggal jatuh tempo",
          savingDueDate: "Menyimpan…",
          clearDueDate: "Hapus tanggal",
          descriptionPlaceholder:
            "Tambahkan konteks atau langkah selanjutnya untuk tugas ini.",
        },
        lanes: {
          tasks: "Tugas",
          todo: "Harus dilakukan",
          inProgress: "Sedang dikerjakan",
          review: "Tinjauan",
          done: "Selesai",
          notSet: "Belum diatur",
        },
        laneDescriptions: {
          todo: "Pekerjaan dukungan baru atau belum ditugaskan.",
          inProgress:
            "Anggota tim perawatan sedang mengerjakan tugas-tugas ini.",
          done: "Upaya dan tindak lanjut yang baru saja selesai.",
        },
        summary: {
          lane: "Jalur",
          assignee: "Penanggung jawab",
          dueDate: "Tanggal jatuh tempo",
          priority: "Prioritas",
          notSet: "Belum diatur",
        },
        activity: {
          title: "Riwayat Aktivitas",
          loading: "Memuat aktivitas…",
          empty: "Belum ada aktivitas yang tercatat.",
        },
        assignSelf: "Tetapkan ke saya",
        clearAssignee: "Hapus penanggung jawab",
        readOnly: {
          titleLabel: "Judul",
          descriptionLabel: "Deskripsi",
          noDetails: "Belum ada detail tambahan.",
          notice:
            "Anda dapat melihat tugas ini tetapi hanya pengasuh dengan akses kelola yang dapat mengeditnya.",
        },
        errors: {
          "patient-id-required": "ID pasien wajib diisi.",
          "permission-denied":
            "Anda tidak memiliki izin untuk mengelola tugas.",
          "title-required": "Judul tugas wajib diisi.",
          "invalid-column": "Kolom tidak valid.",
          "invalid-due-date": "Tanggal jatuh tempo tidak valid.",
          "invalid-assignment": "Perubahan penugasan tidak valid.",
          "task-id-required": "ID tugas wajib diisi.",
          "invalid-description": "Deskripsi tidak valid.",
          "invalid-priority": "Prioritas tidak valid.",
          "no-changes": "Tidak ada perubahan yang dikirim.",
          "unsupported-action": "Aksi tidak didukung.",
        },
        relativeFallback: "segera",
      },
    },
  },
};
