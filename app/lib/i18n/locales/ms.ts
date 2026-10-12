import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { msAttention, msUserNav } from "../workspace-copy/ms";

export const ms: TranslationDictionary = {
  attention: msAttention,
  languageName: "Bahasa Melayu",
  common: {
    home: "Laman utama",
    accessibility: {
      skipToMainContent: "Langkau ke kandungan utama",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "Syor sandaran berdasarkan pertindihan kata kunci ringkasan pesakit.",
      guidelineRelevanceUnknown:
        "Tidak dapat menentukan kerelevanan daripada ringkasan pesakit.",
      manualReviewRequired: "Semakan manual diperlukan.",
      manualReviewRequiredTemplate: "Semakan manual diperlukan: {reasons}",
      eligibilityUnavailable: "Tidak dapat menilai kelayakan secara automatik.",
      rationaleUnavailable: "Tiada rasional diberikan.",
      trialSiteVerificationTemplate:
        "Pusat percubaan mesti mengesahkan: {criterion}",
    },
    labels: {
      patient: "Pesakit",
      you: "Anda",
      features: "Ciri",
      security: "Keselamatan",
    },
    reports: {
      tagline: "Sulit • Dijana oleh AI • Bukan nasihat perubatan",
      anonymousPatient: "Tanpa nama",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "Pesakit",
        generated: "Dijana",
        reference: "Rujukan",
        guideline: "Garis panduan",
        language: "Bahasa",
        model: "Model",
        citations: "Sitasi",
        trials: "Ujian klinikal",
        status: "Status",
        agent: "Ejen",
        assessment: "Penilaian",
        complianceScore: "Skor pematuhan",
        overallConfidence: "Keyakinan keseluruhan",
      },
      markdown: {
        disclaimer:
          "**PENAFIAN:** Laporan ini dijana oleh Polaris AI. Laporan ini adalah untuk tujuan maklumat sahaja dan bukan merupakan nasihat perubatan, diagnosis atau rawatan. Sentiasa berunding dengan penyedia penjagaan kesihatan yang berkelayakan.",
      },
      medicalDisclaimer: {
        label: "PENAFIAN PERUBATAN:",
        text: "Laporan ini dijana oleh sistem kecerdasan buatan (Polaris) dan disediakan untuk tujuan maklumat serta pendidikan sahaja. Ia bukan merupakan nasihat perubatan, diagnosis atau rawatan. Kandungan yang disediakan di sini tidak boleh digunakan sebagai pengganti bagi nasihat, diagnosis atau rawatan perubatan profesional. Sentiasa dapatkan nasihat doktor anda atau penyedia penjagaan kesihatan lain yang berkelayakan untuk sebarang pertanyaan mengenai keadaan perubatan. Jangan sekali-kali mengabaikan nasihat perubatan profesional atau menangguhkan daripada mendapatkannya disebabkan oleh sesuatu yang anda baca dalam laporan ini.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Pesakit atau Ahli Keluarga",
      caregiver_support: "Penjaga",
      caregiver_family_doctor: "Doktor Keluarga",
      caregiver_oncologist: "Pakar Onkologi",
      apply_as_clinician: "Mohon sebagai klinisian",
      admin: "Pentadbir",
    },
    recommendations: {
      avoid: "Elakkan",
      use_with_caution: "Gunakan dengan berhati-hati",
      acceptable: "Boleh diterima",
    },
    actions: {
      contactSupport: "Hubungi Sokongan",
      signIn: "Log masuk",
      signUp: "Daftar",
      getStarted: "Mulakan secara percuma",
      startFreeToday: "Mulakan secara percuma hari ini",
      seeHowItWorks: "Lihat cara ia berfungsi",
      signOut: "Log keluar",
      save: "Simpan",
      cancel: "Batal",
      delete: "Padam",
      deleteConfirmation: "Adakah anda pasti mahu memadamkan ini?",
      edit: "Edit",
      view: "Lihat",
      download: "Muat turun",
      upload: "Muat naik",
      search: "Cari",
      filter: "Tapis",
      sort: "Isih",
      addFilter: "Tambah penapis",
      export: "Eksport",
      remove: "Alih keluar",
      clear: "Kosongkan",
      more: "Lagi",
      close: "Tutup",
      confirm: "Sahkan",
      submit: "Hantar",
      continue: "Teruskan",
      back: "Kembali",
      backToHome: "Kembali ke laman utama",
      goHome: "Ke laman utama",
      reloadPage: "Muat semula halaman",
      scrollToTop: "Tatal ke atas",
      scrollToBottom: "Tatal ke bawah",
    },
    reportPdfActions: {
      downloadPdf: "Muat turun PDF",
      emailReport: "E-mel laporan",
      printFallback: "Cetak",
      generatingPdf: "Menjana PDF...",
      pdfUnavailable: "PDF tidak tersedia",
      menuAriaLabel: "Tindakan laporan",
      emailDialog: {
        title: "E-mel laporan PDF",
        description: "Hantar salinan selamat PDF laporan ini ke alamat e-mel.",
        emailLabel: "E-mel penerima",
        emailPlaceholder: "doctor@example.com",
        cancel: "Batal",
        send: "Hantar e-mel",
        sending: "Menghantar...",
        success: "E-mel laporan berjaya dimasukkan ke dalam barisan.",
        errors: {
          invalidEmail: "Sila masukkan alamat e-mel yang sah.",
          rateLimited:
            "Terlalu banyak permintaan e-mel untuk laporan ini. Sila cuba lagi kemudian.",
          reportNotFound: "Laporan tidak ditemui.",
          pdfGenerating:
            "PDF masih dijana. Sila tunggu dan cuba lagi sebentar lagi.",
          pdfUnavailable: "PDF tidak tersedia untuk laporan ini.",
          queueUnavailable:
            "Penghantaran e-mel tidak tersedia buat sementara waktu. Sila cuba lagi kemudian.",
          generic: "Tidak dapat menghantar e-mel laporan sekarang.",
        },
      },
    },
    a11y: {
      breadcrumb: "Jejak laluan",
      analysisProgress: "Kemajuan analisis",
      secondOpinionAnalysisProgress: "Kemajuan analisis pendapat kedua",
    },
    languageSwitcher: {
      label: "Bahasa",
      placeholder: "Pilih bahasa",
    },
    localeAvailability: {
      title: "Ketersediaan bahasa",
      unavailableTemplate:
        "{language} disimpan sebagai keutamaan anda tetapi belum tersedia. Polaris memaparkan pengalaman Bahasa Inggeris sepenuhnya sehingga terjemahannya disemak.",
      unsupportedTemplate:
        'Bahasa yang diminta "{language}" tidak disokong. Polaris memaparkan pengalaman Bahasa Inggeris sepenuhnya.',
      dictionaryLoadFailed:
        "Bahasa yang dipilih tidak dapat dimuatkan. Polaris memaparkan pengalaman Bahasa Inggeris sepenuhnya dan telah merekodkan kegagalan tersebut.",
      emailNoticeTemplate:
        "Keutamaan bahasa anda yang disimpan ialah {language}. Mesej ini dalam Bahasa Inggeris kerana lokal tersebut belum tersedia.",
      pdfOriginalArtifactNoticeTemplate:
        "{language} telah diminta, tetapi lokal tersebut belum tersedia. Label pembalut adalah dalam Bahasa Inggeris. Badan laporan di bawah ialah artifak asal yang disimpan dan belum diterjemahkan.",
    },
    passwordField: {
      show: "Tunjukkan kata laluan",
      hide: "Sembunyikan kata laluan",
    },
    colorSchemeToggle: {
      toggleLabel: "Tukar skema warna",
      lightTheme: "Cerah",
      darkTheme: "Gelap",
      systemTheme: "Sistem",
    },
    appLogo: {
      tagline: "Memperkasa Pesakit",
    },
    avatarCropper: {
      changeImage: "Tukar imej",
      uploadImage: "Muat naik imej",
      userAvatar: "Avatar pengguna",
      defaultAvatar: "Avatar lalai",
      removeImage: "Buang imej",
      uploadImageFile: "Muat naik fail imej",
      avatarCropperTitle: "Pemotong avatar",
      avatarCropperDescription: "Dialog pemotong avatar",
      zoomSlider: "Peluncur zum",
      cancel: "Batal",
      setAvatar: "Tetapkan avatar",
    },
    avatarSelector: {
      currentAvatarAlt: "Avatar semasa",
      fileSizeError: "Saiz fail mestilah kurang daripada {maxSize}.",
      fileTypeError: "Hanya format .jpg, .jpeg, .png dan .webp disokong.",
      changeAvatar: "Tukar avatar",
      deleteAvatar: "Padam avatar",
      addAvatar: "Tambah avatar",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'Fail "{file}" bukan jenis fail yang diterima.',
        maxFilesTemplate:
          "Anda hanya boleh memuat naik maksimum {maxFiles} fail.",
        someFilesTooLargeTemplate:
          "Sesetengah fail melebihi saiz maksimum {maxSize}.",
        fileTooLargeTemplateSingle: "Fail melebihi saiz maksimum {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Tip Polaris",
    },
    status: {
      loading: "Memuatkan…",
      loadingIndicator: "Memuatkan…",
      saving: "Menyimpan…",
      deleting: "Memadam…",
      signingOut: "Sedang log keluar…",
      processing: "Memproses…",
      reprocessing: "Memproses semula…",
      updating: "Mengemas kini…",
      creating: "Mencipta…",
      success: "Berjaya",
      error: "Ralat",
      warning: "Amaran",
      info: "Maklumat",
      pending: "Belum selesai",
      ready: "Sedia",
      failed: "Gagal",
      archived: "Diarkibkan",
      open: "Terbuka",
      snoozed: "Ditunda",
      cleared: "Dibersihkan",
    },
    priorities: {
      low: "Rendah",
      normal: "Biasa",
      standard: "Standard",
      medium: "Sederhana",
      high: "Tinggi",
      urgent: "Segera",
      critical: "Kritikal",
    },
    messages: {
      pleaseTryAgain: "Sila cuba lagi",
      noResultsFound: "Tiada hasil ditemui",
      invalidRequest: "Permintaan tidak sah",
      failedToLoadImage: "Gagal memuatkan imej",
      unknown: "Tidak diketahui",
      unauthorized: "Tidak dibenarkan",
      forbidden: "Dilarang",
      profileIncomplete: "Profil tidak lengkap",
      tooManyRequests: "Terlalu banyak permintaan",
      internalServerError: "Ralat pelayan dalaman",
      methodNotAllowed: "Kaedah tidak dibenarkan",
      invalidJsonPayload: "Muatan JSON tidak sah",
      invalidJsonBody: "Badan JSON tidak sah",
      templateRequired: "Templat diperlukan",
      patientIdRequired: "ID pesakit diperlukan.",
      validationFailed: "Pengesahan gagal",
      invalidIntent: "Niat tidak sah",
      invalidAction: "Tindakan tidak sah.",
      invalidColorScheme: "Skema warna tidak sah",
      invalidTextSize: "Keutamaan saiz teks tidak sah",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "Pengecam pesakit diperlukan",
      assessmentIdentifierRequired: "Pengecam penilaian diperlukan",
      methodNotAllowed: "Kaedah tidak dibenarkan",
      applicationJsonRequired: "Permintaan application/json diperlukan",
      invalidGenerationInput: "Input penjanaan penilaian tidak sah",
      assessmentAlreadyExists: "Penilaian sudah wujud",
      clinicianAuthorizationRequired: "Kebenaran pengamal klinikal diperlukan",
      dispositionFieldsRequired:
        "Disposisi, sebab, dan kunci keidempotanan diperlukan",
      validCorrectionRequired: "Muatan pembetulan yang sah diperlukan",
    },
    pageFeedback: {
      ariaLabel: "Maklum balas halaman",
      title: "Adakah ini membantu?",
      description:
        "Maklum balas anda membantu kami menambah baik Polaris. Sila elakkan berkongsi butiran perubatan peribadi.",
      thanks: "Terima kasih — ini membantu kami membuat penambahbaikan.",
      reasonPrompt: "Apakah masalahnya?",
      actions: {
        yes: "Ya",
        no: "Tidak",
        skip: "Langkau",
      },
      reasons: {
        notSureNext: "Tidak pasti apa langkah seterusnya",
        tooConfusing: "Mengelirukan",
        tooTechnical: "Terlalu teknikal",
        missingInfo: "Maklumat tidak mencukupi",
        bug: "Ada sesuatu tidak berfungsi",
        other: "Lain-lain",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Melihat ruang kerja pesakit",
        viewedSummary: "Melihat ringkasan pesakit",
        viewedDocumentsTab: "Melihat tab dokumen",
        viewedMessagesTab: "Melihat tab mesej",
        viewedTasksTab: "Melihat tab tugasan",
        viewedAccessTab: "Melihat tab akses",
        viewedDocument: "Melihat dokumen",
        viewedDocumentWithTitle: "Melihat dokumen: {title}",
        uploadedDocument: "Memuat naik dokumen",
        uploadedDocumentWithTitle: "Memuat naik dokumen: {title}",
        approvedExtraction: "Meluluskan pengekstrakan AI",
        approvedExtractionWithTitle:
          "Meluluskan pengekstrakan AI untuk: {title}",
        sentMessage: "Menghantar mesej",
        markedMessagesRead: "Menandakan mesej sebagai dibaca",
        markedMessagesReadWithCount: "Menandakan {count} mesej sebagai dibaca",
        createdTask: "Mencipta tugasan",
        createdTaskWithTitle: "Mencipta tugasan: {title}",
        updatedTask: "Mengemas kini tugasan",
        updatedTaskWithTitle: "Mengemas kini tugasan: {title}",
        updatedTaskFieldWithTitle:
          "Mengemas kini {field} untuk tugasan: {title}",
        movedTask: "Memindahkan tugasan",
        movedTaskWithDetails:
          'Memindahkan tugasan "{title}" dari {from} ke {to}',
        changedAccessWithLevels:
          "Menukar akses daripada {prev} kepada {newLevel}",
        updatedPermissions: "Mengemas kini kebenaran",
        requestedManageAccess: "Meminta akses pengurusan",
        approvedManageAccessRequest: "Meluluskan permintaan akses pengurusan",
        deniedManageAccessRequest: "Menolak permintaan akses pengurusan",
        adjustedCredits: "Menyelaraskan kredit",
        adjustedCreditsWithAmount: "Menyelaraskan kredit sebanyak {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Cap masa",
        actorName: "Nama pelaku",
        actorEmail: "E-mel pelaku",
        actorRole: "Peranan pelaku",
        patientName: "Nama pesakit",
        patientEmail: "E-mel pesakit",
        action: "Tindakan",
        resourceType: "Jenis sumber",
        resourceId: "ID sumber",
        description: "Perihalan",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Syot kilat konteks pesakit",
        patientDemographics: "## Demografi pesakit",
        clinicalEntities: "## Entiti klinikal (daripada dokumen)",
        documentSummaries: "## Ringkasan dokumen",
        selfReports: "## Laporan kendiri",
        labResults: "## Keputusan Makmal",
        cancerBiomarkers: "## Penanda Bio Kanser",
        biomarkers: "## Penanda Bio",
        timeline: "## Garis masa",
        careTasks: "## Tugasan penjagaan",
        patientQuestions: "## Soalan pesakit",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Tarikh",
            category: "Kategori",
            symptom: "Gejala",
            severity: "Tahap",
            notes: "Nota",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Penanda Bio",
            value: "Nilai",
            range: "Julat",
            flagged: "Ditanda",
            observed: "Diperhatikan",
          },
        },
        labResults: {
          headers: {
            test: "Ujian",
            value: "Nilai",
            range: "Julat",
            category: "Kategori",
            relevance: "Kerelevanan",
            flagged: "Ditanda",
            observed: "Diperhatikan",
          },
        },
        timeline: {
          headers: {
            date: "Tarikh",
            type: "Jenis",
            title: "Tajuk",
            description: "Perihalan",
          },
        },
        careTasks: {
          headers: {
            status: "Status",
            category: "Kategori",
            priority: "Keutamaan",
            title: "Tajuk",
            due: "Tarikh akhir",
          },
        },
      },
      defaults: {
        notReported: "Tidak dilaporkan",
        unknown: "tidak diketahui",
        unknownDate: "tarikh tidak diketahui",
        symptomCategory: "gejala",
        unknownBiomarker: "Penanda bio tidak diketahui",
        yes: "ya",
        no: "tidak",
        eventType: "peristiwa",
        untitledEvent: "Peristiwa tanpa tajuk",
        done: "selesai",
        open: "terbuka",
        other: "lain-lain",
        normalPriority: "normal",
        untitledTask: "Tugasan tanpa tajuk",
        dash: "—",
        recent: "baru-baru ini",
        sourceChat: "sembang pembantu",
        sourceDeepSearch: "carian mendalam",
        lowConfidenceUploadDateTemplate:
          "Tarikh tidak diketahui (disimpan di bawah tarikh muat naik {date} untuk semakan)",
      },
      profile: {
        primaryDiagnosis: "Diagnosis utama",
        stage: "Tahap",
        dateOfBirth: "Tarikh lahir",
        careFacility: "Fasiliti rawatan",
        oncologyLead: "Pakar onkologi utama",
      },
      entities: {
        diagnoses: "Diagnosis",
        treatments: "Rawatan",
        medications: "Ubat",
      },
      labels: {
        clinicalImplications: "Implikasi klinikal",
      },
      documentSummaryUnavailableTemplate:
        "Ringkasan belum tersedia untuk dokumen {id}",
      updatedTemplate: " _(dikemas kini {date})_",
    },
    tables: {
      defaults: {
        notReported: "Tidak dilaporkan",
        untitledSource: "Sumber tanpa tajuk",
      },
      biomarkers: {
        headers: {
          observed: "Diperhatikan",
        },
      },
    },
    shortcuts: {
      heading: "Pintasan Papan Kekunci",
      descriptions: {
        goToDashboard: "Pergi ke Laman Utama",
        goToDocuments: "Pergi ke Dokumen",
        goToMessages: "Pergi ke Mesej",
        goToSettings: "Pergi ke Tetapan",
        search: "Cari",
        newDocument: "Dokumen baharu",
        toggleTheme: "Tukar tema",
        showHelp: "Tunjukkan bantuan",
        formSubmit: "Hantar borang",
        formCancel: "Batal",
        formReset: "Set semula borang",
        table: {
          next: "Baris seterusnya",
          previous: "Baris sebelumnya",
          first: "Baris pertama",
          last: "Baris terakhir",
          select: "Pilih baris",
          open: "Buka baris",
        },
      },
    },
    pagination: {
      ariaLabel: "Penomboran halaman",
      pageOfTemplate: "Halaman {page} daripada {total}",
      previous: "Sebelumnya",
      next: "Seterusnya",
      goToPrevious: "Pergi ke halaman sebelumnya",
      goToNext: "Pergi ke halaman seterusnya",
      morePages: "Lebih banyak halaman",
    },
    sidebar: {
      title: "Bar sisi",
      mobileDescription: "Memaparkan bar sisi mudah alih.",
      toggleLabel: "Togol Bar Sisi",
    },
    workspace: {
      viewModeLegend: "Mod paparan ruang kerja",
    },
    reportViewMode: {
      legend: "Mod paparan laporan",
      modes: {
        simple: {
          label: "Dalam bahasa mudah",
          description: "Ringkasan dan langkah seterusnya",
        },
        clinical: {
          label: "Butiran klinikal",
          description: "Laporan penuh dan butiran teknikal",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "Paparan ringkas",
      clinicalView: "Butiran klinikal",
      overview: "Gambaran keseluruhan",
      bottomLine: "Kesimpulan utama",
      keyFindings: "Dapatan utama",
      priority: "Keutamaan",
      certainty: "Kepastian",
      urgentDiscussion: "Topik perbincangan segera",
      dataCompleteness: "Kelengkapan data",
      limitations: "Batasan",
      evidence: "Bukti dan sumber",
      gaps: "Jurang data",
      discussionItems: "Soalan dan tindakan",
      provenance: "Asal-usul",
      generated: "Dijana",
      engine: "Enjin analisis",
      promptVersion: "Versi arahan",
      schemaVersion: "Versi skema",
      inputSnapshot: "Syot kilat input",
      current: "Laporan semasa",
      outdated: "Laporan lapuk",
      unsupported: "Versi laporan tidak disokong",
      newerData: "Data pesakit yang lebih baharu tersedia",
      upgradeTitle: "Laporan ini menggunakan format analisis lama",
      upgradeDescription:
        "Output lama tidak dipaparkan, disalin, die-melkan atau dieksport di sini. Jalankan naik taraf percuma sekali sahaja yang boleh diaudit untuk menghasilkan laporan semasa daripada syot kilat yang dibenarkan terkini.",
      upgradeAction: "Jalankan naik taraf percuma",
      upgradeError:
        "Naik taraf belum bersedia. Cuba lagi sebentar lagi atau hubungi sokongan.",
      unsupportedTitle:
        "Laporan ini dihasilkan dengan format yang lebih baharu",
      unsupportedDescription:
        "Versi ini tidak dapat dipaparkan dengan selamat oleh pemapar semasa.",
      sectionSelector: "Bahagian laporan",
      openSource: "Buka butiran sumber",
      insufficientEvidence: "Bukti yang disahkan tidak mencukupi",
    },
    aiDataQuality: {
      title: "Tentang keputusan ini",
      description:
        "Semakan ringkas tentang apa yang digunakan untuk menghasilkan laporan ini.",
      fields: {
        updated: "Dikemas kini",
        records: "Rekod anda yang digunakan",
        sources: "Sumber penyelidikan",
        missing: "Maklumat yang kurang",
        confidence: "Tahap keyakinan",
      },
      values: {
        unknown: "Tidak diketahui",
        recordsTemplate: "{count} rekod",
        sourcesTemplate: "{count} sumber",
        missingNone: "Tiada yang ditandakan",
        missingTemplate: "{count} item",
      },
      warnings: {
        newerDataTitle: "Maklumat baharu tersedia",
        newerDataDescription:
          "Anda mempunyai rekod yang lebih baharu sejak ini dibuat. Pertimbangkan untuk menjalankannya semula.",
      },
      actions: {
        addRecords: "Tambah lagi rekod",
      },
      caveat:
        "Bukan nasihat perubatan. AI boleh tersilap. Gunakan ini sebagai permulaan dan sahkan dengan pasukan rawatan anda.",
    },
    brand: {
      polarisIconAlt: "Ikon Polaris",
      polarisWordmarkAlt: "Logo perkataan Polaris",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Nama",
      email: "E-mel",
      password: "Kata laluan",
      confirmPassword: "Sahkan kata laluan",
      description: "Keterangan",
    },
    search: {
      quickPlaceholder: "Carian pantas…",
      recent: "Terkini",
    },
    commandPalette: {
      title: "Palet Arahan",
      description: "Cari arahan untuk dijalankan…",
    },
    assistant: {
      breadcrumb: "Pembantu",
      heroTitle: "Ruang Kerja Pembantu AI",
      heroDescription:
        "Sambung perbualan, gunakan gesaan pantas, dan strim respons AI masa nyata dengan kesedaran konteks pintar.",
      sidebar: {
        title: "Perbualan",
        description:
          "Kembali ke perbualan sebelumnya atau mulakan yang baharu.",
        newChatAria: "Mulakan sembang baharu",
        empty:
          "Belum ada perbualan. Mulakan sembang baharu untuk memulakan perjalanan berkuasa AI anda.",
      },
      header: {
        newConversation: "Perbualan Baharu",
        updatedAgo: "Dikemas kini {distance}",
        readyFirstMessage: "Sedia untuk mesej pertama anda",
        messagesCount: "{count} mesej",
      },
      conversation: {
        emptyState: {
          title: "Belum ada mesej",
          description: "Mulakan perbualan untuk melihat mesej di sini",
        },
      },
      input: {
        placeholder:
          "Tanya pembantu untuk ringkasan, langkah seterusnya, atau susulan…",
        placeholderGeneric: "Apa yang anda ingin tahu?",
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
        flagged: "Ditanda",
        biomarkers: "penanda bio",
        latestDoc: "Dokumen terkini:",
        untitled: "Tanpa tajuk",
        nextEvent: "Acara seterusnya:",
        onDate: "pada",
      },
      empty: {
        title: "Mulakan Perbualan Anda",
        description:
          "Tanya tentang dokumen anda, bersedia untuk lawatan akan datang, atau minta ringkasan untuk penjaga. Pembantu AI anda sedia membantu anda pada setiap langkah.",
        features: {
          documentAnalysis: "Analisis Dokumen",
          visitPreparation: "Persediaan Lawatan",
          healthSummaries: "Ringkasan Kesihatan",
          biomarkerInsights: "Cerapan Penanda Bio",
        },
      },
      summaryCard: {
        title: "Ringkasan pembantu",
        online: "Dalam talian",
        idle: "Tidak aktif",
        updated: "Dikemas kini {relative}",
        updatedFallback: "Baru sahaja dikemas kini",
      },
      ui: {
        quickPrompts: "Gesaan Pantas",
        thinking: "Sedang berfikir…",
        thoughtShort: "Berfikir selama beberapa saat",
        thoughtDuration: "Berfikir selama {seconds} saat",
        usedSourcesTemplate: "Menggunakan {count} sumber",
        send: "Hantar mesej",
        previousBranch: "Cabang sebelumnya",
        nextBranch: "Cabang seterusnya",
        branchPageTemplate: "{current} daripada {total}",
      },
      attachments: {
        addPhotosOrFiles: "Tambah foto atau fail",
        uploadFiles: "Muat naik fail",
        imageLabel: "Imej",
        fileLabel: "Lampiran",
        altFallback: "lampiran",
        removeAttachmentAria: "Buang lampiran",
        errors: {
          accept: "Tiada fail yang sepadan dengan jenis yang diterima.",
          maxFileSize: "Semua fail melebihi saiz maksimum.",
          maxFiles: "Terlalu banyak fail. Sebahagian tidak ditambah.",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "Muat naik rekod kesihatan",
    title: "Muat naik rekod kesihatan",
    subtitle:
      "{caregiverName} menjemput anda memuat naik rekod ke ruang kerja penjagaan Polaris anda. Pautan selamat ini tamat tempoh dalam masa 24 jam dan hanya membenarkan satu penghantaran.",
    acceptedNotice:
      "Perjanjian muat naik hanya terpakai pada penghantaran ini.",
    paymentRequired:
      "Penjaga perlu menambah kredit sebelum rekod ini boleh diproses. Sila hubungi mereka dan cuba lagi kemudian.",
    unavailable: {
      title: "Pautan muat naik ini tidak tersedia",
      message:
        "Pautan mungkin telah tamat tempoh, sudah digunakan, dibatalkan atau dimasukkan dengan salah. Sila minta pautan muat naik baharu daripada penjaga.",
    },
    agreement: {
      title: "Perjanjian muat naik",
      description:
        "Sila semak dan terima sebelum memuat naik dokumen melalui pautan ini.",
      checkboxLabel:
        "Saya mengesahkan bahawa saya diberi kuasa untuk menghantar dokumen ini dan bersetuju bahawa Polaris boleh menyimpan serta menganalisisnya hanya setakat yang diperlukan untuk ruang kerja penjagaan pesakit ini. Perjanjian ini hanya terpakai pada penghantaran ini dan tidak membenarkan penggunaan untuk penyelidikan atau penambahbaikan model.",
      requiredMessage: "Terima perjanjian muat naik sebelum menambah fail.",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | Pembantu Kesihatan AI untuk Pesakit & Penjaga",
      description:
        "Perkasakan perjalanan kesihatan anda dengan {app}. Panduan penjagaan, pemadanan ujian klinikal, pendapat kedua yang dipimpin penjaga, penyelidikan mendalam dan sokongan lembaga tumor molekul.",
      keywords:
        "AI kesihatan, panduan penjagaan, ujian klinikal, pendapat kedua, penyelidikan mendalam, lembaga tumor molekul, pengurus rekod perubatan, sokongan penjaga, Polaris Health",
    },
    hero: {
      badge: "Dapatkan semua yang anda perlu tahu",
      title: "Analisis Klinikal Individu Berasaskan AI",
      highlight: "Keputusan anda, diperkasakan oleh sokongan kami.",
      description:
        "Polaris membantu pesakit dan keluarga menyusun rekod, memahami panduan penjagaan, mencari ujian klinikal, dan bekerjasama dengan penjaga yang boleh menjalankan semakan lanjutan seperti Pendapat Kedua, Penyelidikan Mendalam, dan Lembaga Tumor Molekul.",
      primaryCta: "Mulakan Perjalanan Anda",
      secondaryCta: "Ketahui cara kami membantu",
      trustBadges: [
        "Mulakan percuma",
        "Kredit percuma semasa pendaftaran",
        "Kawalan privasi dan keselamatan dengan pilihan penggunaan data yang telus",
        "Sumbangan R&D pilihan (pampasan tersedia)",
      ],
    },
    patients: {
      badge: "Untuk Pesakit dan Keluarga",
      heading: "Mulakan dengan alat yang boleh digunakan terus oleh pesakit.",
      description:
        "Pesakit mendapat laluan yang lebih jelas melalui panduan penjagaan, pemadanan ujian klinikal, dan program sumbangan penyelidikan pilihan. Alat semakan klinikal lanjutan kekal tersedia melalui penjaga yang dijemput.",
      cta: "Mulakan perjalanan pesakit anda",
      features: {
        aiCompanion: {
          title: "Panduan penjagaan",
          description:
            "Padankan rekod anda dengan laluan garis panduan berasaskan bukti, lihat maklumat yang digunakan, dan tukarkan output menjadi soalan untuk pasukan penjagaan anda.",
        },
        supportTeam: {
          title: "Ujian klinikal",
          description:
            "Kenal pasti kajian yang sedang merekrut dan mungkin berkaitan dengan diagnosis, biomarker, lokasi serta sejarah rawatan anda, kemudian semak prospek saringan dan kriteria yang perlu disahkan oleh tapak percubaan bersama klinisyen.",
        },
        documentHub: {
          title: "Sumbangan penyelidikan",
          description:
            "Pilih untuk berkongsi data tanpa pengenalan dengan program penyelidikan yang diluluskan, kawal persetujuan, dan jejak pampasan apabila kempen tersedia.",
        },
      },
    },
    caregivers: {
      badge: "Alat klinikal khusus untuk penjaga",
      heading:
        "Analisis penjaga menghubungkan pelan onkologi dengan sokongan harian.",
      description:
        "Keluarga, penyokong dan penjaga profesional boleh menyemak konteks garis panduan tumor NCCN bersama panduan penjagaan sokongan untuk penjaga, kemudian menyediakan soalan dan tindakan penjagaan yang lebih selamat bersama pesakit.",
      cta: "Sertai Pasukan Penjaga",
      features: {
        guidelineAnalysis: {
          title: "Analisis garis panduan penjaga",
          description:
            "Lihat diagnosis, peringkat, biomarker, laluan rawatan dan garis masa bersama senarai pemantauan berasaskan panduan penjagaan, langkah persediaan dan soalan penjaga.",
        },
        monitor: {
          title: "Pendapat Kedua",
          description:
            "Semak rekod pesakit, konteks garis panduan, dan pelan rawatan semasa untuk mengenal pasti pilihan alternatif, butiran yang terlepas pandang, dan perkara perbincangan untuk pasukan rawatan.",
        },
        coordinate: {
          title: "Penyelidikan Mendalam",
          description:
            "Jalankan penyelidikan berfokus tentang soalan klinikal dan terima sintesis bersumber yang boleh digunakan penjaga untuk bersedia menghadapi janji temu atau perbualan dengan pakar.",
        },
        assistant: {
          title: "Lembaga Tumor Molekul",
          description:
            "Gabungkan penemuan patologi dan genomik dalam semakan berstruktur tentang biomarker, terapi, ujian, dan bukti yang mungkin penting untuk kes tersebut.",
        },
        clinicalTrialMatching: {
          title: "Pemadanan Ujian Klinikal",
          description:
            "Bandingkan diagnosis, biomarker, lokasi dan sejarah rawatan pesakit dengan kajian yang sedang merekrut, kemudian semak kaitan klinikal, prospek saringan dan kriteria yang perlu disahkan oleh tapak percubaan bersama pasukan klinikal.",
        },
      },
    },
    howItWorks: {
      heading: "Mudah untuk bermula",
      description:
        "Tidak perlu persediaan atau latihan yang rumit. Hanya beberapa langkah ringkas untuk mula menyelaraskan penjagaan.",
      steps: {
        create: {
          step: "1",
          title: "Cipta akaun anda",
          description:
            "Pendaftaran sebagai pesakit atau ahli pasukan penjaga cepat dan mudah. Proses ini mengambil masa kurang daripada dua minit.",
        },
        connect: {
          step: "2",
          title: "Sambungkan Bulatan Penjagaan Anda",
          description:
            "Pesakit boleh menjemput keluarga, rakan, atau ahli pasukan penjaga untuk menyertai bulatan mereka. Ahli pasukan penjaga hanya perlu menerima jemputan untuk berhubung.",
        },
        manage: {
          step: "3",
          title: "Urus perjalanan kesihatan bersama-sama",
          description:
            "Muat naik dokumen, jejaki gejala, hantar mesej dengan selamat, dan dapatkan pandangan berguna daripada AI.",
        },
      },
    },
    cta: {
      heading: "Mula susun perjalanan penjagaan anda hari ini.",
      description:
        "Gunakan Polaris untuk menyusun rekod, menyediakan soalan dan meneroka maklumat ujian klinikal yang perlu disahkan bersama pasukan penjagaan dan pusat ujian.",
      primaryCta: "Mulakan perjalanan anda secara percuma",
      secondaryCta: "Log masuk ke akaun anda",
      footnote:
        "Percuma untuk bermula • Tiada kad kredit diperlukan • Anda yang mengawal",
    },
    footer: {
      description:
        "Membantu anda dan orang tersayang menyusun maklumat kesihatan, menyediakan soalan dan menyelaraskan susulan bersama pasukan penjagaan.",
      product: {
        title: "Produk",
        links: {
          patients: "Untuk pesakit & keluarga",
          support: "Untuk pasukan penjaga",
          features: "Ciri",
          pricing: "Harga",
        },
      },
      company: {
        title: "Syarikat",
        links: {
          about: "Tentang kami",
          privacy: "Dasar Privasi",
          terms: "Syarat Perkhidmatan",
          security: "Keselamatan",
        },
      },
      support: {
        title: "Sokongan",
        links: {
          help: "Pusat Bantuan",
          contact: "Hubungi kami",
        },
      },
      legal:
        "© {year} {app}. Polaris ialah produk DPATH PTE. LTD., sebuah syarikat Singapura. Hak cipta terpelihara. Perkhidmatan ini disediakan untuk tujuan maklumat sahaja dan tidak menggantikan nasihat, diagnosis atau rawatan perubatan profesional. Sentiasa rujuk doktor anda atau penyedia kesihatan yang berkelayakan jika anda mempunyai sebarang soalan tentang keadaan perubatan anda.",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "Tentang Kami | {app}",
        description:
          "Ketahui tentang Polaris dan misi kami untuk memperkasakan pesakit dan penjaga dengan alat pengurusan kesihatan berkuasa AI.",
      },
      hero: {
        title: "Tentang Polaris",
        description:
          "Memperkasakan pesakit dan penjaga untuk mengemudi perjalanan penjagaan kesihatan dengan yakin.",
      },
      mission: {
        title: "Misi Kami",
        content:
          "Polaris diasaskan dengan misi yang mudah tetapi berkesan: membantu pesakit dan orang tersayang mereka mengawal perjalanan penjagaan kesihatan mereka. Kami percaya setiap orang berhak mendapat akses kepada alat yang menjadikan pengurusan maklumat kesihatan lebih mudah, lebih teratur, dan kurang membebankan.",
      },
      story: {
        title: "Kisah Kami",
        content:
          "Lahir daripada pengalaman peribadi mengemudi sistem penjagaan kesihatan yang kompleks, Polaris dicipta untuk merapatkan jurang antara pesakit, penjaga, dan profesional perubatan. Kami memahami cabaran menguruskan rekod perubatan, menyelaraskan penjagaan, dan membuat keputusan yang tepat semasa waktu yang sukar.",
      },
      values: {
        title: "Nilai Kami",
        items: [
          {
            title: "Berpusatkan Pesakit",
            description:
              "Segala yang kami bina bermula dengan pesakit. Keperluan anda, privasi anda, dan kesejahteraan anda berada di tengah-tengah setiap keputusan yang kami buat.",
          },
          {
            title: "Privasi Utama",
            description:
              "Data kesihatan anda adalah suci. Kami menggunakan langkah keselamatan yang menerajui industri dan tidak pernah menjual atau berkongsi maklumat peribadi anda.",
          },
          {
            title: "Inovasi Boleh Diakses",
            description:
              "Kami memanfaatkan teknologi AI yang canggih untuk menjadikan maklumat kesihatan yang kompleks dapat difahami dan diambil tindakan oleh semua orang.",
          },
          {
            title: "Sokongan Berempati",
            description:
              "Kami tahu penjagaan kesihatan boleh menjadi sangat membebankan. Platform kami direka untuk mengurangkan tekanan dan memberikan kejelasan apabila anda amat memerlukannya.",
          },
        ],
      },
      team: {
        title: "Pasukan Kami",
        content:
          "Polaris dibina oleh pasukan profesional penjagaan kesihatan, jurutera, dan pereka bentuk yang berdedikasi yang berkongsi semangat untuk meningkatkan hasil pesakit melalui teknologi.",
      },
      cta: {
        title: "Sertai Kami dalam Perjalanan Ini",
        description:
          "Mula menguruskan maklumat kesihatan anda dengan yakin hari ini.",
        button: "Mulakan Percuma",
      },
    },
    contact: {
      meta: {
        title: "Hubungi Kami | {app}",
        description:
          "Hubungi pasukan Polaris. Kami sedia membantu dengan soalan, maklum balas, dan sokongan.",
      },
      hero: {
        title: "Hubungi Kami",
        description:
          "Ada soalan atau maklum balas? Kami ingin mendengar daripada anda.",
      },
      email: {
        title: "Sokongan E-mel",
        description: "Untuk pertanyaan umum dan sokongan",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "Kebimbangan Keselamatan",
        description: "Laporkan kelemahan keselamatan",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "Masa Respons",
        description:
          "Kami biasanya membalas pertanyaan dalam masa 24-48 jam bekerja. Untuk perkara mendesak, sila nyatakan dalam baris subjek anda.",
      },
      company: {
        title: "Maklumat Syarikat",
        name: "DPATH PTE. LTD.",
        location: "Singapura",
      },
    },
    help: {
      meta: {
        title: "Pusat Bantuan | {app}",
        description:
          "Cari jawapan kepada soalan lazim tentang penggunaan Polaris untuk pengurusan rekod kesihatan dan penyelarasan penjagaan.",
      },
      hero: {
        title: "Pusat Bantuan",
        description:
          "Cari jawapan kepada soalan lazim dan ketahui cara memanfaatkan Polaris sepenuhnya.",
      },
      categories: {
        all: "Semua",
        gettingStarted: "Bermula",
        documents: "Dokumen & Rekod",
        caregivers: "Penjaga",
        aiFeatures: "Ciri AI",
        privacy: "Privasi & Keselamatan",
        account: "Pengurusan Akaun",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Apakah itu Polaris?",
          answer:
            "Polaris ialah platform pengurusan penjagaan kesihatan yang membantu pesakit dan penjaga menyusun rekod perubatan, menyelaraskan penjagaan dan mendapatkan pandangan daripada dokumen kesihatan menggunakan teknologi AI.",
        },
        {
          category: "gettingStarted",
          question: "Bagaimanakah cara saya membuat akaun?",
          answer:
            "Klik 'Mula Percuma' di halaman utama kami, kemudian daftar menggunakan alamat e-mel atau akaun Google anda. Anda perlu mengesahkan e-mel anda dan melengkapkan profil anda untuk bermula.",
        },
        {
          category: "gettingStarted",
          question: "Adakah Polaris percuma untuk digunakan?",
          answer:
            "Polaris menawarkan pelan percuma dengan ciri-ciri penting. Ciri premium dan kredit analisis AI tambahan tersedia melalui pelan berbayar kami.",
        },
        {
          category: "documents",
          question: "Apakah jenis dokumen yang boleh saya muat naik?",
          answer:
            "Anda boleh memuat naik pelbagai dokumen perubatan termasuk keputusan makmal, laporan pengimejan, laporan patologi, nota klinikal dan banyak lagi. Kami menyokong PDF, imej (JPG, PNG) dan format dokumen biasa.",
        },
        {
          category: "documents",
          question: "Bagaimanakah Polaris memproses dokumen saya?",
          answer:
            "AI kami menganalisis dokumen yang anda muat naik untuk mengekstrak maklumat penting seperti penanda biologi, diagnosis dan butiran rawatan. Maklumat ini disusun ke dalam garis masa kesihatan anda untuk rujukan mudah.",
        },
        {
          category: "caregivers",
          question: "Bagaimanakah cara saya menjemput penjaga ke akaun saya?",
          answer:
            "Pergi ke papan pemuka anda, navigasi ke bahagian Penjaga, dan klik 'Jemput Penjaga'. Masukkan alamat e-mel mereka dan pilih tahap kebenaran mereka. Mereka akan menerima jemputan untuk menyertai pasukan penjagaan anda.",
        },
        {
          category: "caregivers",
          question: "Apakah kebenaran yang boleh saya berikan kepada penjaga?",
          answer:
            "Anda boleh memberikan akses lihat sahaja (untuk melihat rekod anda) atau akses pengurusan (untuk memuat naik dokumen dan mengurus tugas). Anda mengawal sepenuhnya apa yang boleh dilihat dan dilakukan oleh setiap penjaga.",
        },
        {
          category: "aiFeatures",
          question: "Apakah ciri AI yang ditawarkan oleh Polaris?",
          answer:
            "Polaris menggunakan AI untuk mengekstrak maklumat daripada dokumen, memadankan garis panduan klinikal, mencari ujian klinikal yang berkaitan, memberikan pendapat kedua dan menjawab soalan tentang rekod kesihatan anda melalui pembantu AI kami.",
        },
        {
          category: "aiFeatures",
          question: "Sejauh manakah ketepatan analisis AI?",
          answer:
            "Walaupun AI kami sangat berkemampuan, ia direka untuk membantu—bukan menggantikan—profesional perubatan. Sentiasa sahkan pandangan yang dijana AI dengan penyedia penjagaan kesihatan anda dan rekod perubatan asal.",
        },
        {
          category: "privacy",
          question: "Bagaimanakah data kesihatan saya dilindungi?",
          answer:
            "Kami menggunakan langkah keselamatan yang menerajui industri termasuk penyulitan semasa rehat dan semasa transit, kawalan akses berasaskan peranan dan pengelogan audit yang komprehensif. Data anda tidak pernah dijual atau dikongsi untuk tujuan pemasaran.",
        },
        {
          category: "privacy",
          question: "Siapa yang boleh melihat maklumat kesihatan saya?",
          answer:
            "Hanya anda dan penjaga yang anda jemput secara jelas boleh mengakses maklumat kesihatan anda. Anda mempunyai kawalan penuh ke atas kebenaran dan boleh membatalkan akses pada bila-bila masa.",
        },
        {
          category: "account",
          question: "Bagaimanakah cara saya memadam akaun saya?",
          answer:
            "Anda boleh memadam akaun anda daripada halaman Tetapan. Ini akan memadamkan data anda secara kekal daripada sistem kami, tertakluk kepada sebarang keperluan pengekalan undang-undang.",
        },
        {
          category: "account",
          question: "Bolehkah saya mengeksport data saya?",
          answer:
            "Ya, anda boleh mengeksport rekod kesihatan dan data anda daripada halaman Tetapan. Kami menyokong pelbagai format eksport untuk memastikan anda sentiasa mempunyai akses kepada maklumat anda.",
        },
      ],
      contact: {
        title: "Masih perlukan bantuan?",
        description:
          "Jika anda tidak menemui jawapan yang dicari, pasukan sokongan kami sedia membantu.",
        button: "Hubungi Sokongan",
      },
    },
    features: {
      meta: {
        title: "Ciri Platform | {app}",
        description:
          "Terokai ciri pengurusan penjagaan kesihatan lanjutan Polaris, daripada pengekstrakan rekod berkuasa AI kepada pemadanan ujian klinikal.",
      },
      hero: {
        title: "Alatan Berkuasa untuk Kesihatan yang Lebih Baik",
        description:
          "Polaris menggabungkan AI termaju dengan reka bentuk intuitif untuk membantu anda dan penjaga anda menguruskan setiap aspek perjalanan penjagaan kesihatan anda.",
      },
      sections: [
        {
          id: "health-records",
          title: "Rekod Kesihatan Pintar",
          description:
            "Tukarkan dokumen perubatan yang bersepah kepada sejarah kesihatan yang tersusun dan boleh dicari.",
          items: [
            {
              title: "Pengekstrakan AI Pintar",
              description:
                "Ekstrak diagnosis, rawatan dan tarikh laporan secara automatik daripada PDF dan imej ke dalam medan berstruktur untuk semakan.",
            },
            {
              title: "Penjejakan Biomarker",
              description:
                "Visualisasikan keputusan makmal dari semasa ke semasa dengan penstandardan unit automatik dan penandaan julat rujukan.",
            },
            {
              title: "Garis Masa Bersepadu",
              description:
                "Lihat keseluruhan sejarah perubatan anda dalam paparan kronologi tunggal yang dibina semula daripada rekod anda.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "Sokongan Keputusan Klinikal",
          description:
            "Manfaatkan AI lanjutan untuk memahami diagnosis anda dan meneroka pilihan rawatan.",
          items: [
            {
              title: "Pemadanan Garis Panduan NCCN",
              description:
                "Lihat cara profil anda selaras dengan protokol standard penjagaan daripada National Comprehensive Cancer Network.",
            },
            {
              title: "Lembaga Tumor Molekul",
              description:
                "Analisis mendalam laporan patologi dan genomik dengan rujukan Carian Google untuk penyelidikan terkini.",
            },
            {
              title: "Pendapat Kedua AI",
              description:
                "Dapatkan semakan komprehensif rekod anda untuk mengenal pasti pandangan yang terlepas pandang atau pilihan alternatif.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "Kolaborasi Pasukan Penjagaan",
          description:
            "Kekal berhubung dengan orang yang paling penting dalam perjalanan kesihatan anda.",
          items: [
            {
              title: "Pemesejan Kawalan Akses",
              description:
                "Perbualan portal berulir dengan bulatan penjagaan yang anda benarkan; pemberitahuan e-mel tidak mengandungi kandungan mesej.",
            },
            {
              title: "Bulatan Penjagaan",
              description:
                "Jemput keluarga dan rakan untuk melihat rekod, mengurus tugas dan menyelaraskan penjagaan dalam masa nyata.",
            },
            {
              title: "Penyelarasan Tugas",
              description:
                "Peringatan ubat bersama, penjejakan janji temu dan rancangan penjagaan yang diselaraskan.",
            },
          ],
        },
        {
          id: "research",
          title: "Penyelidikan & Ujian Klinikal",
          description:
            "Akses kemajuan perubatan terkini dan peluang penyelidikan klinikal.",
          items: [
            {
              title: "Pemadanan Ujian Klinikal",
              description:
                "Penapisan automatik terhadap ClinicalTrials.gov untuk mencari padanan penyelidikan yang relevan untuk profil anda.",
            },
            {
              title: "Carian Mendalam",
              description:
                "Aliran kerja penyelidikan ejen yang mensintesis literatur perubatan untuk menjawab soalan kesihatan yang kompleks.",
            },
            {
              title: "Program Ganjaran",
              description:
                "Sumbangkan data yang telah dinyahkenal pasti kepada penyelidikan dan peroleh ganjaran sambil membantu memajukan sains perubatan.",
            },
          ],
        },
      ],
      security: {
        title: "Keselamatan yang Anda Boleh Percayai",
        description:
          "Data kesihatan anda adalah sensitif, dan kami mengendalikannya dengan piawaian perlindungan tertinggi.",
        items: [
          {
            title: "Kawalan Pemprosesan AI",
            description:
              "Pemprosesan AI dokumen luaran dinyahdayakan melainkan pelaksanaan telah meluluskan kawalan privasi dan penyedianya secara jelas.",
          },
          {
            title: "Penyulitan",
            description:
              "TLS melindungi penghantaran rangkaian; perlindungan storan bergantung pada infrastruktur yang dikonfigurasi dan mesti disahkan bagi setiap penggunaan.",
          },
          {
            title: "Log Audit",
            description:
              "Tindakan klinikal yang disokong dan sensitif keselamatan dilogkan; liputan audit perlu disahkan bagi setiap aliran kerja yang dilaksanakan.",
          },
        ],
      },
      cta: {
        title: "Bersedia untuk mengambil alih kawalan?",
        description:
          "Gunakan Polaris untuk menyusun rekod dan menyediakan soalan yang dipautkan dengan sumber untuk pasukan penjagaan anda.",
        button: "Mulakan Sekarang",
      },
    },
    pricing: {
      meta: {
        title: "Harga | {app}",
        description:
          "Lihat dengan jelas berapa kredit yang dikenakan Polaris untuk ciri asas dan lanjutan.",
      },
      hero: {
        badge: "Harga Kredit",
        title: "Kos kredit yang jelas untuk setiap ciri",
        description:
          "Ketahui caj sebelum menjalankan aliran AI asas atau lanjutan.",
      },
      summary: {
        title: "Nilai kredit",
        pricePerCreditTemplate: "1 kredit = {price}",
        advancedRunTemplate: "{credits} kredit (larian lanjutan) = {price}",
        bullets: {
          cached: "Paparan hasil cache sentiasa percuma",
          refund: "Bayaran balik penuh jika analisis gagal",
          neverExpire: "Kredit yang dibeli tidak luput",
        },
      },
      labels: {
        credits: {
          singular: "1 kredit",
          pluralTemplate: "{count} kredit",
        },
        estimatedCostTemplate: "Anggaran kos: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "Ciri asas",
          description:
            "Aliran kerja pengingesan teras yang menyusun rekod anda untuk analisis.",
          items: {
            documentUpload: {
              title: "Muat naik dan pemprosesan dokumen",
              description:
                "Dicaj sekali bagi setiap dokumen yang masuk pengekstrakan AI.",
              unit: "setiap dokumen",
            },
          },
        },
        advanced: {
          title: "Ciri lanjutan",
          description:
            "Perkhidmatan AI berkonteks lebih tinggi untuk perancangan penjagaan dan keputusan penyelidikan.",
          items: {
            guidelineAnalysis: {
              title: "Analisis garis panduan",
              description:
                "Menjalankan tafsiran garis panduan daripada rekod terkini anda.",
              unit: "setiap larian",
            },
            guidelineSuggestions: {
              title: "Cadangan garis panduan",
              description:
                "Menjana cadangan langkah seterusnya berasaskan AI untuk profil anda.",
              unit: "setiap larian",
            },
            secondOpinion: {
              title: "Pendapat kedua",
              description:
                "Mewujudkan ringkasan pendapat kedua untuk pelan rawatan semasa.",
              unit: "setiap laporan",
            },
            trialMatching: {
              title: "Pemadanan atau penilaian ujian klinikal",
              description:
                "Memadankan ujian klinikal dan menilai kesesuaian untuk ujian klinikal terpilih.",
              unit: "setiap larian",
            },
            deepSearch: {
              title: "Carian Mendalam",
              description:
                "Menjalankan penyelidikan perubatan berbilang langkah merentas rekod dan bukti.",
              unit: "setiap laporan",
            },
            molecularTumorBoard: {
              title: "Lembaga Tumor Molekul",
              description: "Menjana laporan tafsiran molekul/patologi.",
              unit: "setiap laporan",
            },
          },
        },
      },
      cta: {
        title: "Sedia untuk bermula?",
        description:
          "Cipta akaun, gunakan kredit percubaan dahulu, kemudian tambah kredit bila-bila masa.",
        primary: "Mulakan",
        secondary: "Hubungi sokongan",
      },
    },
  },
  emails: {
    testSubjectTemplate: "Ujian: {subject}",
    testPlaceholder: "sampel",
    footerCopyright: "© 2025 Polaris. Hak cipta terpelihara.",
    verification: {
      subject: "Sahkan akaun Polaris anda",
      heroTitle: "Selamat Datang ke Polaris",
      heroSubtitle: "Perjalanan kesihatan anda bermula di sini",
      heading: "Sahkan Alamat E-mel Anda",
      greeting: "Hai {name},",
      intro:
        "Terima kasih kerana mendaftar dengan Polaris! Untuk melengkapkan pendaftaran anda dan mula menguruskan maklumat kesihatan anda, sila sahkan alamat e-mel anda dengan mengklik butang di bawah.",
      action: "Sahkan Alamat E-mel",
      copyInstruction:
        "Atau salin dan tampal pautan ini ke dalam pelayar anda:",
      expiryLabel: "Penting:",
      expiryDetail:
        "Pautan pengesahan ini akan tamat tempoh dalam masa 24 jam untuk keselamatan anda.",
      ignore:
        "Jika anda tidak mencipta akaun dengan Polaris, sila abaikan e-mel ini.",
    },
    passwordReset: {
      subject: "Tetapkan semula kata laluan Polaris anda",
      heroTitle: "Tetapan Semula Kata Laluan",
      heroSubtitle: "Lindungi akaun anda",
      heading: "Tetapkan Semula Kata Laluan Anda",
      greeting: "Hai {name},",
      intro:
        "Kami menerima permintaan untuk menetapkan semula kata laluan akaun Polaris anda. Jika anda membuat permintaan ini, sila klik butang di bawah untuk mencipta kata laluan baharu.",
      action: "Tetapkan Semula Kata Laluan",
      copyInstruction:
        "Atau salin dan tampal pautan ini ke dalam pelayar anda:",
      expiryLabel: "Notis Keselamatan:",
      expiryDetail:
        "Pautan tetapan semula kata laluan ini akan tamat tempoh dalam masa 1 jam untuk perlindungan anda.",
      ignore:
        "Jika anda tidak meminta tetapan semula kata laluan, sila abaikan e-mel ini. Akaun anda tetap selamat.",
      supportNote:
        "Jika anda memerlukan bantuan lanjut, sila hubungi pasukan penjaga kami.",
    },
    taskReminder: {
      common: {
        greeting: "Hai {name},",
        labels: {
          task: "Tugasan",
          due: "Tarikh Akhir",
          priority: "Keutamaan",
          category: "Kategori",
          notes: "Nota",
          createdBy: "Dicipta oleh",
        },
        cta: "Lihat Tugasan",
        signature: "Salam hormat,\nPasukan Polaris",
      },
      created: {
        subject: "Tugasan Baharu: {title}",
        heading: "Tugasan Baharu Ditambah",
        intro: "Tugasan baharu telah ditambah:",
        introWithCreator: "Tugasan baharu telah ditambah oleh {creator}:",
        closing:
          "Anda boleh melihat dan mengurus tugasan ini pada bila-bila masa.",
      },
      dueSoon: {
        subject: "Peringatan: {title} berakhir dalam masa 24 jam",
        heading: "Tugasan Hampir Tamat Tempoh",
        intro:
          "Ini adalah peringatan bahawa tugasan berikut akan berakhir dalam masa 24 jam:",
        closing:
          "Jangan lupa untuk menyiapkan tugasan ini sebelum tarikh akhir!",
      },
      dueUrgent: {
        subject: "Segera: {title} berakhir dalam masa 1 jam",
        heading: "Peringatan Tugasan Segera",
        intro: "Tugasan ini akan berakhir dalam masa 1 jam:",
        closing: "Sila siapkan tugasan ini secepat mungkin!",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "Peringatan Janji Temu: {{title}} pada {{date}}",
        html: "<div><h2>Peringatan Janji Temu</h2><p>Hai {{firstName}},</p><p>Ini ialah peringatan tentang janji temu anda yang akan datang.</p><p><strong>{{title}}</strong></p><p>Tarikh: {{date}}</p><p>Masa: {{time}}</p><p>Lokasi: {{location}}</p><p>Penyedia: {{provider}}</p></div>",
        text: "Peringatan Janji Temu\n\nHai {{firstName}},\n\n{{title}}\nTarikh: {{date}}\nMasa: {{time}}\nLokasi: {{location}}\nPenyedia: {{provider}}",
      },
      document_uploaded: {
        subject: "Dokumen Baharu Tersedia: {{documentTitle}}",
        html: '<div><h2>Dokumen Baharu Tersedia</h2><p>Hai {{firstName}},</p><p>{{documentTitle}} telah ditambahkan pada rekod kesihatan anda.</p><p>Jenis: {{documentType}}</p><p>Dimuat naik: {{uploadDate}}</p><p>Dimuat naik oleh: {{uploadedBy}}</p><p><a href="{{loginUrl}}">Lihat dokumen</a></p></div>',
        text: "Dokumen Baharu Tersedia\n\nHai {{firstName}},\n\n{{documentTitle}}\nJenis: {{documentType}}\nDimuat naik: {{uploadDate}}\nDimuat naik oleh: {{uploadedBy}}\nLihat: {{loginUrl}}",
      },
      biomarker_alert: {
        subject: "Makluman Penanda Bio: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>Makluman Penanda Bio</h2><p>Hai {{firstName}},</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>Julat rujukan: {{normalRange}}</p><p>Tarikh ujian: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">Lihat keputusan</a></p></div>',
        text: "Makluman Penanda Bio\n\nHai {{firstName}},\n\n{{biomarkerName}}: {{value}} {{unit}}\nJulat rujukan: {{normalRange}}\nTarikh ujian: {{testDate}}\n{{recommendation}}\nLihat: {{loginUrl}}",
      },
      weekly_digest: {
        subject: "Ringkasan Kesihatan Mingguan Anda - Minggu {{weekOf}}",
        html: '<div><h2>Ringkasan Kesihatan Mingguan Anda</h2><p>Hai {{firstName}},</p><p>Semak aktiviti kesihatan anda untuk minggu {{weekOf}}.</p><p><a href="{{dashboardUrl}}">Lihat papan pemuka penuh</a></p></div>',
        text: "Ringkasan Kesihatan Mingguan Anda\n\nHai {{firstName}},\n\nSemak aktiviti kesihatan anda untuk minggu {{weekOf}}.\nPapan pemuka: {{dashboardUrl}}",
      },
      message_received: {
        subject: "Mesej selamat baharu dalam Polaris",
        html: '<div><p>Mesej selamat baharu sedang menunggu dalam Polaris.</p><p><strong>Dihantar:</strong> {{sentTime}}</p><p>Demi privasi, kandungan mesej hanya tersedia selepas anda log masuk.</p><p><a href="{{messageUrl}}">Lihat mesej selamat</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Mesej selamat baharu sedang menunggu dalam Polaris (dihantar {{sentTime}}).\nDemi privasi, kandungan mesej hanya tersedia selepas anda log masuk.\nLihat mesej selamat: {{messageUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_invitation_sent: {
        subject:
          "{{patientName}} menjemput anda menyertai pasukan penjaga mereka",
        html: '<div><p>Hai {{caregiverName}},</p><p>{{patientName}} menjemput anda menyertai pasukan penjaga mereka di Polaris.</p><p>Peranan: {{relationship}}</p><p>Jemputan tamat tempoh: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Terima jemputan</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{caregiverName}},\n{{patientName}} menjemput anda menyertai pasukan penjaga mereka.\nPeranan: {{relationship}}\nJemputan tamat tempoh: {{expirationDate}}\nTerima: {{acceptInvitationUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} menerima jemputan anda",
        html: '<div><p>Hai {{patientName}},</p><p>{{caregiverName}} menerima jemputan anda.</p><p>E-mel: {{caregiverEmail}}</p><p>Hubungan: {{relationship}}</p><p><a href="{{caregiversUrl}}">Urus pasukan penjaga</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{patientName}},\n{{caregiverName}} menerima jemputan anda.\nE-mel: {{caregiverEmail}}\nHubungan: {{relationship}}\nUrus: {{caregiversUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} membatalkan jemputan anda",
        html: "<div><p>Hai {{caregiverName}},</p><p>{{patientName}} membatalkan jemputan mereka untuk anda menyertai pasukan penjaga mereka.</p><p>Jika ini tidak dijangka, sila hubungi mereka secara terus.</p><p>Salam hormat,<br/>Pasukan Polaris</p></div>",
        text: "Hai {{caregiverName}},\n{{patientName}} membatalkan jemputan mereka untuk anda menyertai pasukan penjaga mereka.\nJika ini tidak dijangka, sila hubungi mereka secara terus.\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_invitation_resent: {
        subject:
          "Peringatan: {{patientName}} menjemput anda ke pasukan penjaga mereka",
        html: '<div><p>Hai {{caregiverName}},</p><p>Ini adalah peringatan bahawa {{patientName}} menjemput anda ke pasukan penjaga mereka.</p><p>Peranan: {{relationship}}</p><p>Jemputan tamat tempoh: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Terima jemputan</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{caregiverName}},\nPeringatan: {{patientName}} menjemput anda ke pasukan penjaga mereka.\nPeranan: {{relationship}}\nJemputan tamat tempoh: {{newExpirationDate}}\nTerima: {{acceptInvitationUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_permission_updated: {
        subject: "Kebenaran anda untuk {{patientName}} telah dikemas kini",
        html: '<div><p>Hai {{caregiverName}},</p><p>{{patientName}} mengemas kini kebenaran anda.</p><p>Sebelum ini: {{previousPermission}}</p><p>Baharu: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Buka ruang kerja sokongan</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{caregiverName}},\n{{patientName}} mengemas kini kebenaran anda.\nSebelum ini: {{previousPermission}}\nBaharu: {{newPermission}}\nBuka ruang kerja: {{supportWorkspaceUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_access_revoked: {
        subject: "Akses anda kepada {{patientName}} telah dibatalkan",
        html: "<div><p>Hai {{caregiverName}},</p><p>{{patientName}} membatalkan akses anda kepada maklumat kesihatan mereka.</p><p>Jika ini tidak dijangka, sila hubungi mereka secara terus.</p><p>Salam hormat,<br/>Pasukan Polaris</p></div>",
        text: "Hai {{caregiverName}},\n{{patientName}} membatalkan akses anda kepada maklumat kesihatan mereka.\nJika ini tidak dijangka, sila hubungi mereka secara terus.\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} meluluskan permintaan akses pengurusan anda",
        html: '<div><p>Hai {{caregiverName}},</p><p>{{patientName}} meluluskan permintaan akses pengurusan anda. Anda kini boleh mengurus dokumen, mesej dan tugasan.</p><p><a href="{{supportWorkspaceUrl}}">Buka ruang kerja sokongan</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{caregiverName}},\n{{patientName}} meluluskan permintaan akses pengurusan anda. Anda kini boleh mengurus dokumen, mesej dan tugasan.\nBuka ruang kerja: {{supportWorkspaceUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} menolak permintaan akses pengurusan anda",
        html: '<div><p>Hai {{caregiverName}},</p><p>{{patientName}} menolak permintaan akses pengurusan anda. Anda masih mempunyai akses lihat sahaja.</p><p><a href="{{supportWorkspaceUrl}}">Buka ruang kerja sokongan</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{caregiverName}},\n{{patientName}} menolak permintaan akses pengurusan anda. Anda masih mempunyai akses lihat sahaja.\nBuka ruang kerja: {{supportWorkspaceUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} meminta akses pengurusan",
        html: '<div><p>Hai {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) meminta akses tahap pengurusan untuk membantu mengasingkan dokumen dan tugasan.</p><p><a href="{{dashboardUrl}}">Semak permintaan</a></p><p>Jika anda sudah memberi maklum balas, anda boleh mengabaikan e-mel ini.</p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) meminta akses tahap pengurusan untuk membantu mengasingkan dokumen dan tugasan.\nSemak permintaan: {{dashboardUrl}}\nJika anda sudah memberi maklum balas, anda boleh mengabaikan e-mel ini.\n\nSalam hormat,\nPasukan Polaris",
      },
      manage_access_request_decision: {
        subject: "Permintaan akses pengurusan anda telah {{decision}}",
        html: '<div><p>Hai {{caregiverName}},</p><p>Permintaan akses pengurusan anda untuk {{patientName}} telah {{decision}}.</p><p><a href="{{dashboardUrl}}">Buka ruang kerja</a></p><p>Salam hormat,<br/>Pasukan Polaris</p></div>',
        text: "Hai {{caregiverName}},\nPermintaan akses pengurusan anda untuk {{patientName}} telah {{decision}}.\nBuka ruang kerja: {{dashboardUrl}}\n\nSalam hormat,\nPasukan Polaris",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "E-mel",
      passwordLabel: "Kata laluan",
      nameLabel: "Nama penuh",
      newPasswordLabel: "Kata laluan baharu",
      confirmPasswordLabel: "Sahkan kata laluan baharu",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "Masukkan kata laluan",
      namePlaceholder: "Masukkan nama penuh",
      forgotPasswordLink: "Lupa kata laluan?",
      backToSignIn: "Kembali ke log masuk",
      orContinue: "Atau teruskan dengan",
      socialLoginWith: "Teruskan dengan {provider}",
      sessionExpired:
        "Demi keselamatan, sesi anda telah tamat tempoh. Sila log masuk semula untuk meneruskan.",
    },
    signIn: {
      title: "Selamat kembali",
      description: "Log masuk ke akaun anda untuk meneruskan perjalanan anda.",
      button: "Log masuk",
      buttonLoading: "Sedang log masuk…",
      noAccount: "Belum ada akaun?",
      noAccountCta: "Daftar sekarang",
    },
    signUp: {
      title: "Cipta akaun",
      description:
        "Sertai komuniti kami untuk mendapatkan pandangan dan sokongan kesihatan yang diperibadikan. Percuma untuk bermula.",
      roleLegend: "Anda menyertai sebagai siapa hari ini?",
      roleHelper:
        "Ini membantu kami menyesuaikan pengalaman anda. 'Pasukan penjaga' merangkumi keluarga, rakan, dan sesiapa sahaja yang membantu penjagaan.",
      roles: {
        patient: {
          label: "Saya pesakit atau ahli keluarga",
          description:
            "Saya sedang menjalani perjalanan kesihatan untuk diri sendiri atau orang tersayang.",
        },
        caregiver_support: {
          label: "Saya ahli pasukan penjaga",
          description: "Saya membantu seseorang dengan penjagaan dan sokongan.",
        },
      },
      button: "Cipta akaun",
      buttonLoading: "Sedang mencipta akaun…",
      terms: {
        template:
          "Dengan meneruskan, anda bersetuju dengan {terms} dan {privacy} kami.",
        agreement:
          "Saya telah membaca dan bersetuju dengan {terms} dan {privacy}, dan mengakui {medicalDisclaimer}.",
        termsLabel: "Syarat perkhidmatan",
        privacyLabel: "Dasar privasi",
        medicalDisclaimerLabel: "Penafian perubatan",
      },
      hasAccount: "Sudah ada akaun?",
      hasAccountCta: "Log masuk di sini",
    },
    forgotPassword: {
      title: "Lupa kata laluan?",
      description:
        "Tiada masalah. Masukkan alamat e-mel anda di bawah dan kami akan menghantar pautan untuk menetapkannya semula.",
      placeholder: "Masukkan alamat e-mel anda",
      button: "Hantar pautan tetapan semula",
      buttonLoading: "Sedang menghantar…",
      successToast:
        "Pautan tetapan semula kata laluan telah dihantar ke e-mel anda!",
    },
    resetPassword: {
      title: "Tetapkan kata laluan baharu",
      description:
        "Cipta kata laluan baharu yang kukuh untuk akaun anda. Panjangnya mestilah sekurang-kurangnya 8 aksara.",
      emailLabel: "Alamat e-mel",
      button: "Tetapkan semula kata laluan",
      buttonLoading: "Sedang menetapkan semula…",
      successToast:
        "Kata laluan berjaya ditetapkan semula! Sila log masuk semula.",
    },
    betterError: {
      metaTitle: "Ralat Pengesahan",
      title: "Ralat Pengesahan",
      descriptionFallback:
        "Kami menghadapi masalah semasa memproses permintaan anda. Sila cuba lagi atau hubungi pemilik aplikasi jika masalah berterusan.",
      actions: {
        signIn: "Pergi ke log masuk",
        goHome: "Bawa saya ke laman utama",
      },
      errorCodeTemplate: "Kod ralat: {code}",
    },
    completeProfile: {
      titleTemplate: "Selamat datang, {name}! Mari lengkapkan profil anda.",
      title: "Selamat datang! Mari sediakan profil anda.",
      description:
        "Beberapa maklumat tambahan akan membantu kami menyesuaikan pengalaman anda dan menghubungkan anda dengan sumber yang tepat.",
      roleLegend: "Apakah peranan utama anda?",
      roleHelper:
        "Ini membantu kami memahami cara anda menggunakan Polaris. Anda boleh mengubahnya bila-bila masa kemudian.",
      button: "Lengkapkan profil",
      buttonLoading: "Sedang menyimpan…",
      errors: {
        agreementRequired: "Anda mesti bersetuju dengan terma dan syarat.",
        saveFailed: "Kami belum dapat menyimpan peranan anda. Sila cuba lagi.",
      },
    },
    errors: {
      invalidFormData: "Data borang tidak sah.",
      verifyEmailBeforeSignIn: "Sila sahkan e-mel anda sebelum log masuk.",
      resendEmail: "Hantar semula e-mel",
      signInFailed: "Log masuk gagal.",
      invalidLoginMethod: "Kaedah log masuk tidak sah.",
      unexpectedError: "Ralat tidak dijangka telah berlaku.",
      signUpSuccessful:
        "Pendaftaran berjaya! Sila semak e-mel anda untuk pautan pengesahan.",
      didntReceiveIt: "Tidak menerimanya?",
    },
    pageTitles: {
      signIn: "Log masuk",
      signUp: "Daftar",
    },
    resendVerification: {
      title: "Hantar Semula E-mel Pengesahan",
      description:
        "Masukkan alamat e-mel anda untuk menerima pautan pengesahan baharu.",
      emailLabel: "Alamat e-mel",
      emailPlaceholder: "email@example.com",
      submit: "Hantar e-mel pengesahan",
      submitting: "Sedang menghantar…",
      tipsTitle: "Tidak menerima e-mel?",
      tips: [
        "Semak folder spam atau junk",
        "Pastikan e-mel yang dimasukkan adalah betul",
        "Tunggu beberapa minit sehingga e-mel tiba",
      ],
      alreadyVerified: "Sudah disahkan?",
      signInCta: "Log masuk",
      success:
        "E-mel pengesahan telah dihantar! Semak peti masuk dan folder spam anda.",
      invalidEmail: "Sila masukkan alamat e-mel yang sah",
      failedToSend: "Gagal menghantar e-mel pengesahan. Sila cuba lagi.",
    },
  },
  notFound: {
    title: "Tidak ditemui",
    message: "Alamak! Kami tidak dapat mencari halaman itu.",
    content: "Tidak ditemui",
    detail:
      "Nampaknya halaman yang anda cari tidak wujud atau mungkin telah dialihkan. Mari kami bantu anda kembali ke halaman yang betul.",
    pageNotFoundDetail: "Halaman yang diminta tidak dapat dijumpai.",
  },
  errors: {
    unexpected: "Ralat tidak dijangka telah berlaku.",
    notFound404: "404 Tidak ditemui",
    error: "Ralat",
    generic: "Ralat telah berlaku",
    operationFailed: "Operasi gagal",
    serverConfiguration: "Ralat konfigurasi pelayan. Sila cuba lagi.",
    boundary: {
      title: "Alamak! Sesuatu masalah telah berlaku",
      notFoundTitle: "Halaman tidak ditemui.",
      unexpectedDetail: "Ralat tidak dijangka berlaku. Sila cuba lagi.",
      stackTrace: "Jejak tindanan",
    },
  },
  validation: {
    password: {
      required: "Kata laluan diperlukan.",
      minLength: "Kata laluan mesti sekurang-kurangnya 8 aksara.",
      maxLength: "Kata laluan mesti kurang daripada 32 aksara.",
    },
    name: {
      required: "Nama diperlukan.",
      minLength: "Nama mesti sekurang-kurangnya 3 aksara.",
    },
    adminName: {
      minLength: "Nama mesti sekurang-kurangnya 2 aksara.",
      maxLength: "Nama mesti kurang daripada 120 aksara.",
    },
    email: {
      required: "E-mel diperlukan.",
      tooLong: "E-mel mestilah kurang daripada 190 aksara.",
      invalid: "Alamat e-mel tidak sah.",
    },
    token: {
      required: "Token diperlukan.",
    },
    agreement: {
      required: "Anda mesti bersetuju dengan terma dan syarat.",
    },
    auth: {
      invalidProvider: "Penyedia log masuk yang dinyatakan tidak sah.",
      passwordConfirmationMismatch:
        "Kata laluan baharu dan pengesahan kata laluan tidak sepadan.",
    },
    todos: {
      titleRequired: "Tajuk tugasan diperlukan.",
      titleMinLength: "Tajuk tugasan mesti sekurang-kurangnya 10 aksara.",
      titleMaxLength: "Tajuk tugasan mesti kurang daripada 255 aksara.",
      patientIdRequired: "ID pesakit yang sah diperlukan.",
      dueDateFuture: "Tarikh akhir mesti pada masa hadapan.",
    },
    patientInsights: {
      numberInvalid: "Masukkan nombor yang sah.",
      valueRequired: "Nilai diperlukan.",
      unitRequired: "Unit diperlukan untuk keputusan berangka.",
      valueTooLong: "Nilai terlalu panjang (maksimum 500 aksara).",
      observationDateRequired: "Tarikh pemerhatian diperlukan.",
      dateInvalid: "Masukkan tarikh yang sah.",
      biomarkerNameRequired: "Masukkan nama biomarker.",
      biomarkerNameTooLong: "Nama biomarker terlalu panjang.",
      unitTooLong: "Unit mesti 24 aksara atau kurang.",
      minCannotExceedMax: "Minimum tidak boleh melebihi maksimum.",
      categoryRequired: "Pilih kategori.",
      categoryTooLong: "Kategori terlalu panjang.",
      symptomTooLong: "Pastikan nama simptom ringkas.",
      severityInvalid: "Pilih tahap keterukan.",
      noteTooLong: "Pastikan nota di bawah 2000 aksara.",
      noteOrSymptomRequired: "Sertakan nota atau simptom untuk direkodkan.",
      idRequired: "ID diperlukan.",
      eventTypeInvalid: "Pilih jenis peristiwa yang sah.",
      titleRequired: "Tajuk diperlukan.",
      titleTooLong: "Tajuk terlalu panjang (maksimum 200 aksara).",
      descriptionTooLong: "Perihalan terlalu panjang (maksimum 1000 aksara).",
    },
    adminPatients: {
      patientNameRequired: "Nama pesakit diperlukan.",
      patientRequired: "Pesakit diperlukan.",
      patientIdRequired: "ID pesakit diperlukan.",
      supportConnectionRequired: "Sambungan sokongan diperlukan.",
      relationshipIdRequired: "ID hubungan diperlukan.",
      keepUnder190: "Pastikan ini di bawah 190 aksara.",
      languageTooLong: "Bahasa mesti kurang daripada 80 aksara.",
      dateFormatYyyyMmDd: "Gunakan format YYYY-MM-DD.",
      permissionLevelRequired: "Pilih tahap kebenaran.",
      relationshipTooLong: "Hubungan mesti kurang daripada 120 aksara.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Nama penjaga diperlukan.",
      caregiverRequired: "Penjaga diperlukan.",
      caregiverIdRequired: "ID penjaga diperlukan.",
      connectionRequired: "Sambungan diperlukan.",
      relationshipIdRequired: "ID sambungan diperlukan.",
      roleRequired: "Pilih peranan.",
      permissionLevelRequired: "Pilih tahap kebenaran.",
      relationshipTooLong: "Hubungan mesti kurang daripada 120 aksara.",
    },
    adminUsers: {
      userIdRequired: "ID pengguna diperlukan.",
      amountRequired: "Jumlah diperlukan.",
      amountInvalid: "Masukkan nombor bulat.",
      amountCannotBeZero: "Jumlah tidak boleh sifar.",
      amountTooLarge: "Jumlah terlalu besar.",
      reasonRequired: "Sebab diperlukan.",
      reasonTooLong: "Pastikan sebab kurang daripada 190 aksara.",
    },
    file: {
      required: "Fail diperlukan.",
    },
  },
  todos: {
    title: "Tugasan",
    addTask: "Tambah tugasan",
    viewAllTasks: "Lihat semua tugasan",
    createTaskTitle: "Cipta tugasan baharu",
    createTaskDescription:
      "Tambah tugasan baharu dengan butiran, keutamaan dan tarikh akhir.",
    assignedPatientRequired:
      "Anda memerlukan pesakit yang ditetapkan untuk mencipta tugasan.",
    summary: {
      caughtUp: "Anda sudah selesai semuanya.",
      pendingTemplate: "Tugasan terbuka: {pending}",
      pendingOverdueTemplate: "Terbuka: {pending} · Lewat: {overdue}",
    },
    emptyState: {
      title: "Belum ada tugasan",
      description: "Tambah tugasan untuk mula menjejak pelan penjagaan anda.",
    },
    noTasksFound: "Tiada tugasan ditemui",
    noTasksFoundDetail: "Cuba laraskan penapis anda atau cipta tugasan baharu.",
    filters: {
      allTasks: "Semua tugasan",
      overdue: "Lewat",
      dueToday: "Tarikh akhir hari ini",
      thisWeek: "Minggu ini",
      completed: "Selesai",
      allPriorities: "Semua keutamaan",
      urgent: "Mendesak",
      high: "Tinggi",
      normal: "Biasa",
      low: "Rendah",
      allCategories: "Semua kategori",
      medication: "Ubat",
      appointment: "Janji temu",
      exercise: "Senaman",
      diet: "Diet",
      labWork: "Ujian makmal",
      other: "Lain-lain",
    },
    form: {
      patient: "Pesakit",
      selectPatient: "Pilih pesakit",
      taskTitle: "Tajuk tugasan",
      taskTitlePlaceholder: "Masukkan perihalan tugasan",
      priority: "Keutamaan",
      selectPriority: "Pilih keutamaan",
      category: "Kategori",
      selectCategory: "Pilih kategori",
      dueDate: "Tarikh akhir (pilihan)",
      notes: "Nota (pilihan)",
      notesPlaceholder: "Tambah butiran atau arahan tambahan",
      addTask: "Tambah tugasan",
      addingTask: "Sedang menambah…",
    },
    item: {
      overdueBy: "Lewat selama",
      due: "Tarikh akhir",
      overdueByTemplate: "Lewat {distance}",
      dueToday: "Tarikh akhir hari ini",
      dueTemplate: "Tarikh akhir {distance}",
    },
    errors: {
      patientRequired: "Pesakit diperlukan.",
      todoNotFound: "Tugasan tidak ditemui.",
      accessDenied: "Akses ditolak.",
    },
    apiErrors: {
      todoIdRequired: "ID tugasan diperlukan.",
    },
  },
  userNav: msUserNav,
  admin: {
    nav: {
      dashboard: "Laman utama",
      auditLog: "Log Audit",
      users: "Pengguna",
      patients: "Pesakit",
      caregivers: "Penjaga",
      systemSettings: "Tetapan sistem",
      operations: "Operasi",
      roles: "Peranan",
      permissions: "Kebenaran",
      settings: "Tetapan",
      cache: "Pengurusan cache",
    },
    operations: {
      activeJobs: "Kerja aktif",
      pendingDispatches: "Penghantaran tertunda",
      failedJobs: "Kerja gagal",
      pendingEmails: "E-mel tertunda",
      deadLetters: "Mesej gagal kekal",
      activeRuns: "Larian aktif",
      releaseState: "Status keluaran",
      unavailable: "Tidak tersedia",
    },
    userMenu: {
      accountSettings: "Tetapan akaun",
      logout: "Log keluar",
      avatarAlt: "Avatar pengguna",
    },
    cache: {
      description: "Urus dan pantau prestasi serta storan cache LLM",
      actions: {
        refresh: "Segarkan",
        clearExpired: "Kosongkan tamat tempoh",
        clearAll: "Kosongkan semua",
      },
      dialogs: {
        clearExpired: {
          title: "Kosongkan entri tamat tempoh?",
          description: "Memadam baris cache yang melepasi masa tamat tempoh.",
        },
        clearAll: {
          title: "Kosongkan semua entri cache?",
          description:
            "Memadam setiap entri cache LLM. Ini boleh meningkatkan latensi dan kos sehingga cache kembali dipanaskan.",
        },
        clearNamespace: {
          title: "Kosongkan namespace?",
          descriptionTemplate:
            "Ini memadam semua entri cache dalam {namespace}.",
        },
      },
      metrics: {
        namespaces: "Namespace",
        totalEntries: "Jumlah entri",
        expiredEntries: "Entri tamat tempoh",
        totalSize: "Jumlah saiz",
      },
      table: {
        title: "Namespace cache",
        headers: {
          namespace: "Ruang Nama",
          entries: "Entri",
          expired: "Tamat tempoh",
          size: "Saiz",
          lastUpdated: "Kemas kini terakhir",
          nextExpiry: "Tamat tempoh seterusnya",
          actions: "Tindakan",
        },
        empty: "Tiada entri cache ditemui.",
      },
    },
    patients: {
      pageTitle: "Pesakit",
      activeRecordsTemplate: {
        singular: "1 rekod aktif.",
        pluralTemplate: "{count} rekod aktif.",
      },
      toasts: {
        deleted: "Pesakit dibuang.",
        deleteFailed: "Tidak dapat memadam pesakit.",
      },
      apiErrors: {
        "email-already-exists": "Pengguna dengan e-mel tersebut sudah wujud.",
        "email-already-in-use":
          "Pengguna lain sudah menggunakan e-mel tersebut.",
        "patient-delete-failed":
          "Gagal memadam pesakit. Sila cuba lagi atau hubungi sokongan.",
        "patient-load-failed":
          "Tidak dapat memuatkan butiran pesakit. Sila cuba lagi.",
        "patient-not-found": "Pesakit tidak ditemui.",
        "support-email-required": "E-mel penjaga diperlukan.",
        "support-email-not-caregiver":
          "E-mel tersebut milik akaun bukan penjaga.",
        "support-member-create-failed": "Tidak dapat mencipta penjaga.",
        "support-connection-already-exists":
          "Penjaga ini sudah mempunyai sambungan.",
        "support-connection-load-failed":
          "Tidak dapat memuatkan sambungan sokongan.",
        "support-connection-not-found": "Sambungan sokongan tidak ditemui.",
      },
      detail: {
        joinedTemplate: "Menyertai {relative}",
        lastUpdatedTemplate: "Terakhir dikemas kini {relative}",
        supportTeamDescription: "Urus akses dan jemputan penjaga.",
        supportTeamEmpty: "Belum ada ahli sokongan.",
        deleteRecord: "Padam rekod pesakit",
      },
      create: {
        title: "Pesakit baharu",
        description: "Cipta rekod pesakit baharu",
        addPatient: "Tambah pesakit",
        fullName: "Nama penuh",
        email: "E-mel",
        preferredName: "Nama pilihan",
        preferredLanguage: "Bahasa pilihan",
        primaryDiagnosis: "Diagnosis utama",
        diagnosisStage: "Peringkat diagnosis",
        careFacility: "Fasiliti penjagaan",
        oncologyLead: "Ketua onkologi",
        dateOfBirth: "Tarikh lahir",
        cancel: "Batal",
        create: "Cipta pesakit",
        creating: "Mencipta pesakit…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Pilihan",
        },
        toasts: {
          added: "Pesakit ditambah.",
          saveFailed: "Tidak dapat menyimpan pesakit.",
        },
      },
      edit: {
        trigger: "Edit profil",
        title: "Edit pesakit",
        description:
          "Kemas kini butiran pesakit. Perubahan akan dapat dilihat oleh penjaga mereka serta-merta.",
        save: "Simpan perubahan",
        saving: "Menyimpan…",
        toasts: {
          updated: "Pesakit dikemas kini.",
          updateFailed: "Tidak dapat mengemas kini pesakit.",
        },
      },
      table: {
        emptyMessage: "Belum ada pesakit.",
        notAvailable: "—",
        search: {
          placeholder: "Cari mengikut nama atau e-mel",
          ariaLabel: "Cari pesakit",
          clearFilterAriaLabel: "Kosongkan penapis",
        },
        columns: {
          patient: "Pesakit",
          diagnosis: "Diagnosis",
          supportTeam: "Penjaga",
          createdAt: "Dicipta",
          preferredTemplate: "Pilihan: {name}",
        },
        supportTeam: {
          activeTemplate: "Aktif: {count}",
          pendingTemplate: "Menunggu: {count}",
        },
        actions: {
          open: "Buka",
          remove: "Buang",
        },
        deleteDialog: {
          title: "Padam rekod pesakit?",
          description:
            "Ini akan membuang pesakit, dokumen mereka, dan sambungan sokongan. Tindakan ini tidak boleh dibatalkan.",
          cancel: "Batal",
          confirm: "Padam",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "Ahli sokongan",
            relationship: "Hubungan",
            permissions: "Kebenaran",
            status: "Status",
            invited: "Dijemput",
            actions: "Tindakan",
          },
          fallbackSupportMember: "Ahli sokongan",
        },
        removeDialog: {
          title: "Buang ahli sokongan?",
          description:
            "Mereka akan kehilangan akses kepada pesakit ini serta-merta.",
        },
        toasts: {
          removed: "Ahli sokongan dibuang.",
          removeFailed: "Tidak dapat membuang ahli.",
        },
        add: {
          trigger: "Tambah ahli sokongan",
          title: "Jemput penjaga",
          description:
            "Sambungkan penjaga, ahli keluarga, atau ahli klinik kepada pesakit ini.",
          fields: {
            relationship: "Hubungan (pilihan)",
            permissions: "Kebenaran",
            status: "Status",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "cth. Kakak, Pakar Onkologi",
            accessLevel: "Pilih tahap",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Lihat sahaja",
            edit: "Boleh mengurus",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dibatalkan",
          },
          actions: {
            invite: "Jemput sokongan",
            inviting: "Menjemput…",
          },
          toasts: {
            added: "Ahli sokongan ditambah.",
            addFailed: "Tidak dapat menambah ahli sokongan.",
          },
        },
        edit: {
          title: "Edit akses",
          descriptionTemplate: "Laraskan kebenaran atau status untuk {name}.",
          supportMemberFallback: "ahli sokongan",
          fields: {
            relationship: "Hubungan (pilihan)",
            permissions: "Kebenaran",
            status: "Status",
          },
          placeholders: {
            relationship: "cth. Kakak",
            accessLevel: "Pilih tahap",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Lihat sahaja",
            edit: "Boleh mengurus",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dibatalkan",
          },
          actions: {
            save: "Simpan",
            saving: "Menyimpan…",
          },
          toasts: {
            updated: "Ahli sokongan dikemas kini.",
            updateFailed: "Tidak dapat mengemas kini ahli sokongan.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "Penjaga",
      professional: "Profesional",
      professionalBadge: "Pro",
      notProfessional: "Bukan Profesional",
      activeRecordsTemplate: {
        singular: "1 penjaga.",
        pluralTemplate: "{count} penjaga.",
      },
      toasts: {
        deleted: "Penjaga dibuang.",
        deleteFailed: "Tidak dapat memadam penjaga.",
      },
      apiErrors: {
        "email-already-exists": "Pengguna dengan e-mel tersebut sudah wujud.",
        "email-already-in-use":
          "Pengguna lain sudah menggunakan e-mel tersebut.",
        "invalid-role": "Pilih peranan penjaga yang sah.",
        "caregiver-delete-failed":
          "Gagal memadam penjaga. Sila cuba lagi atau hubungi sokongan.",
        "caregiver-load-failed":
          "Tidak dapat memuatkan butiran penjaga. Sila cuba lagi.",
        "caregiver-not-found": "Penjaga tidak ditemui.",
        "patient-email-required": "E-mel pesakit diperlukan.",
        "patient-not-found": "Pesakit tidak ditemui.",
        "patient-email-not-patient":
          "E-mel tersebut milik akaun bukan pesakit.",
        "connection-already-exists":
          "Penjaga ini sudah disambungkan kepada pesakit tersebut.",
        "connection-load-failed": "Tidak dapat memuatkan sambungan pesakit.",
        "connection-not-found": "Sambungan pesakit tidak ditemui.",
      },
      detail: {
        joinedTemplate: "Menyertai {relative}",
        lastUpdatedTemplate: "Terakhir dikemas kini {relative}",
        roleLabel: "Peranan",
        professionalLabel: "Keahlian",
        professionalGrantedByTemplate: "Diberikan oleh {name} pada {date}",
        statusLabel: "Status",
        statusActive: "Aktif",
        statusBanned: "Disekat",
        patientsDescription:
          "Urus pesakit yang boleh diakses oleh penjaga ini.",
        patientsEmpty: "Belum ada pesakit yang disambungkan.",
        deleteAccount: "Padam akaun penjaga",
      },
      create: {
        title: "Penjaga baharu",
        description: "Cipta akaun penjaga baharu",
        addCaregiver: "Tambah penjaga",
        fullName: "Nama penuh",
        email: "E-mel",
        role: "Peranan",
        create: "Cipta penjaga",
        creating: "Mencipta penjaga…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "Pilih peranan",
        },
        toasts: {
          added: "Penjaga ditambah.",
          saveFailed: "Tidak dapat menyimpan penjaga.",
        },
      },
      edit: {
        trigger: "Edit profil",
        title: "Edit penjaga",
        description:
          "Kemas kini butiran penjaga. Perubahan akan digunakan untuk semua pesakit yang disambungkan.",
        professionalMembership: "Keahlian profesional",
        professionalMembershipDescription:
          "Berikan akses kepada alat profesional eksklusif (Eksport HIS/EMR dan Laporan Pendidikan Pesakit).",
        save: "Simpan perubahan",
        saving: "Menyimpan…",
        toasts: {
          updated: "Penjaga dikemas kini.",
          updateFailed: "Tidak dapat mengemas kini penjaga.",
        },
      },
      table: {
        emptyMessage: "Belum ada penjaga.",
        notAvailable: "—",
        search: {
          placeholder: "Cari mengikut nama atau e-mel",
          ariaLabel: "Cari penjaga",
          clearFilterAriaLabel: "Kosongkan penapis",
        },
        columns: {
          caregiver: "Penjaga",
          professional: "Profesional",
          patients: "Pesakit",
          createdAt: "Dicipta",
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
          remove: "Buang",
        },
        membershipDialog: {
          title: "Batalkan keahlian profesional?",
          description:
            "Penjaga ini akan kehilangan akses kepada alat khusus profesional. Data pesakit sedia ada kekal tidak berubah.",
          confirm: "Batalkan keahlian",
        },
        deleteDialog: {
          title: "Padam akaun penjaga?",
          description:
            "Ini akan membuang penjaga dan sambungan pesakit mereka. Tindakan ini tidak boleh dibatalkan.",
          cancel: "Batal",
          confirm: "Padam",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Pesakit",
            relationship: "Hubungan",
            permissions: "Kebenaran",
            status: "Status",
            invited: "Dijemput",
            actions: "Tindakan",
          },
        },
        removeDialog: {
          title: "Buang sambungan pesakit?",
          description:
            "Mereka akan kehilangan akses kepada pesakit ini serta-merta.",
        },
        toasts: {
          removed: "Sambungan pesakit dibuang.",
          removeFailed: "Tidak dapat membuang sambungan.",
        },
        add: {
          trigger: "Tambah pesakit",
          title: "Sambungkan pesakit",
          description: "Berikan penjaga ini akses kepada ruang kerja pesakit.",
          fields: {
            relationship: "Hubungan (pilihan)",
            permissions: "Kebenaran",
            status: "Status",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "cth. Penjaga utama",
            accessLevel: "Pilih tahap",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Lihat sahaja",
            edit: "Boleh mengurus",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dibatalkan",
          },
          actions: {
            connect: "Sambungkan pesakit",
            connecting: "Menyambung…",
          },
          toasts: {
            added: "Pesakit disambungkan.",
            addFailed: "Tidak dapat menyambungkan pesakit.",
          },
        },
        edit: {
          title: "Edit akses",
          descriptionTemplate: "Laraskan kebenaran atau status untuk {name}.",
          fields: {
            relationship: "Hubungan (pilihan)",
            permissions: "Kebenaran",
            status: "Status",
          },
          placeholders: {
            relationship: "cth. Penjaga utama",
            accessLevel: "Pilih tahap",
            status: "Pilih status",
          },
          accessLevels: {
            view: "Lihat sahaja",
            edit: "Boleh mengurus",
          },
          statuses: {
            pending: "Menunggu",
            accepted: "Diterima",
            revoked: "Dibatalkan",
          },
          actions: {
            save: "Simpan",
            saving: "Menyimpan…",
          },
          toasts: {
            updated: "Sambungan dikemas kini.",
            updateFailed: "Tidak dapat mengemas kini sambungan.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "Tiada pengguna ditemui.",
        selection: {
          selectAllAria: "Pilih semua",
          selectRowAria: "Pilih baris",
        },
        search: {
          placeholder: "Cari mengikut nama",
          ariaLabel: "Cari mengikut nama",
          clearFilterAriaLabel: "Kosongkan penapis",
        },
        actions: {
          adjustCredits: "Laraskan kredit",
        },
        columns: {
          user: "Pengguna",
          id: "ID",
          role: "Peranan",
          proxyOwner: "Pemilik Proksi",
          proxyStatus: "Status Proksi",
          status: "Status",
          emailVerified: "E-mel Disahkan",
          createdAt: "Dicipta Pada",
          credits: "Kredit",
          rowActions: "Tindakan",
        },
        roles: {
          admin: "Pentadbir",
          user: "Pengguna",
        },
        status: {
          active: "Aktif",
          banned: "Disekat",
        },
        proxy: {
          badge: "Proksi",
          ownerLabel: "Pemilik",
          noOwner: "Tiada pemilik",
          status: {
            proxy: "Proksi",
            regular: "Biasa",
          },
        },
        emailVerified: {
          verified: "Disahkan",
          notVerified: "Belum Disahkan",
        },
        reservedTemplate: "{count} diperuntukkan",
        deleteDialog: {
          title: "Adakah anda benar-benar pasti?",
          descriptionTemplate:
            "Tindakan ini tidak boleh dibatalkan. Ini akan memadam {count} pengguna yang dipilih{suffix} secara kekal.",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "Laraskan kredit untuk {name}",
          description:
            "Tambah atau tolak kredit yang dibeli. Ini tidak mengubah kredit percubaan percuma.",
          currentBalance: "Baki semasa",
          reservedTemplate: "{count} diperuntukkan",
          amountLabel: "Jumlah pelarasan",
          amountHelper:
            "Gunakan nombor positif untuk menambah kredit, atau nombor negatif untuk menolak.",
          reasonLabel: "Sebab",
          reasonPlaceholder: "cth., kredit muhibah untuk masa henti",
          submit: "Gunakan pelarasan",
          submitting: "Menggunakan…",
        },
        toasts: {
          updated: "Kredit dikemas kini.",
          updateFailed: "Tidak dapat mengemas kini kredit.",
        },
        apiErrors: {
          forbidden: "Dilarang",
          userNotFound: "Pengguna tidak ditemui.",
          insufficientBalance: "Kredit tidak mencukupi untuk ditolak.",
          unknown: "Sesuatu telah berlaku.",
        },
      },
    },
    dashboard: {
      metaTitle: "Laman Utama",
      breadcrumb: "Laman Utama",
      greetingTemplate: "👋 Hai, {name}",
      description:
        "Pantau akses platform dan operasi R&D yang dikawal selia daripada satu ruang kerja.",
      sectionNavigationLabel: "Bahagian papan pemuka",
      platformOverview: {
        title: "Gambaran keseluruhan platform",
        description: "Kesihatan akaun dan akses di seluruh Polaris.",
        totalAccounts: {
          title: "Jumlah akaun",
          helper: "Semua identiti Polaris yang berdaftar",
        },
        patientAccounts: {
          title: "Akaun pesakit",
          helper: "Identiti pesakit dan pesakit terurus",
        },
        caregiverAccounts: {
          title: "Akaun penjaga",
          helper: "Identiti penjaga sokongan dan klinikal",
        },
        restrictedAccounts: {
          title: "Akaun terhad",
          helper: "Akaun yang memerlukan semakan akses",
        },
      },
      researchOperations: {
        title: "Operasi penyelidikan",
        description: "Beban kerja kempen, keizinan, eksport dan pembayaran.",
      },
      metrics: {
        totalCampaigns: {
          title: "Jumlah kempen",
          helper: "Program sumbangan R&D yang dipantau",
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
          helper: "Entri lejar menunggu kumpulan",
        },
      },
      campaignManagement: {
        title: "Pengurusan kempen",
        description:
          "Semak status, tahap persetujuan, dan jalankan pembayaran mengikut kempen.",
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
        statuses: {
          draft: "Draf",
          active: "Aktif",
          paused: "Dijeda",
          archived: "Diarkibkan",
          completed: "Selesai",
        },
        queuePayouts: {
          idle: "Bariskan pembayaran",
          pending: "Sedang membariskan…",
        },
      },
      recentConsents: {
        title: "Persetujuan terkini",
        description:
          "Semak kelulusan pesakit dan jalankan eksport secara manual.",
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
        emailUnknown: "Tiada e-mel",
        exportButtons: {
          idle: "Minta eksport",
          pending: "Meminta…",
        },
      },
      audit: {
        title: "Aktiviti audit",
        description: "Peristiwa sumbangan R&D terkini yang direkodkan",
        realtime: "Masa nyata",
        empty: "Belum ada rekod audit.",
        actorSystem: "Sistem",
        viewFullLog: "Lihat log audit penuh",
      },
      exportJobs: {
        title: "Kerja eksport",
        description: "Eksport kempen dalam barisan atau sedang diproses",
        empty: "Tiada kerja eksport ditemui.",
        requestedByTemplate: "Diminta oleh {name}",
        created: "Dicipta",
        completed: "Selesai",
        notAvailable: "—",
        statuses: {
          pending: "Belum selesai",
          processing: "Memproses",
          completed: "Selesai",
          failed: "Gagal",
        },
        errors: {
          export_section_required:
            "Sekurang-kurangnya satu bahagian eksport mesti dipilih.",
          consent_required:
            "Persetujuan pesakit diperlukan sebelum mengeksport data kempen.",
          unexpected_error: "Ralat tidak dijangka.",
        },
      },
      paymentBatches: {
        title: "Kumpulan pembayaran",
        description: "Penyerahan pembayaran terkini",
        empty: "Belum ada kumpulan pembayaran dibuat.",
        batchLabelTemplate: "Kumpulan {id}",
        itemCountTemplate: "{count} item",
        submitted: "Dihantar",
        notes: "Nota",
        noNotes: "—",
        statuses: {
          pending: "Belum selesai",
          processing: "Memproses",
          completed: "Selesai",
          failed: "Gagal",
        },
      },
      confirmations: {
        cancel: "Batal",
        status: {
          title: "Ubah status kempen?",
          description:
            "Tukar {campaign} kepada {status}. Ini mungkin mengubah pendaftaran dan operasi hiliran.",
          confirm: "Ubah status",
        },
        payout: {
          title: "Letakkan pembayaran kempen dalam baris gilir?",
          description:
            "Cipta kumpulan pembayaran untuk {campaign} yang mengandungi {count} ganjaran tertunda.",
          confirm: "Letakkan pembayaran dalam baris gilir",
        },
        export: {
          title: "Minta eksport data pesakit?",
          description:
            "Eksport dokumen, penanda biologi, dan data garis masa yang dipersetujui untuk {patient} dalam {campaign}.",
          confirm: "Minta eksport",
        },
      },
      toasts: {
        statusUpdated: "Status kempen dikemas kini",
        statusUpdateFailed: "Gagal mengemas kini status",
        payoutQueued: "Kumpulan pembayaran dibariskan",
        payoutQueueFailed: "Gagal membariskan pembayaran",
        exportRequested: "Permintaan eksport dihantar",
        exportRequestFailed: "Gagal meminta eksport",
      },
      apiErrors: {
        forbidden: "Dilarang",
        missingIntent: "Niat tiada.",
        campaignReferenceMissing: "Rujukan kempen tiada.",
        invalidCampaignStatus: "Status kempen tidak sah.",
        campaignNotFound: "Kempen tidak ditemui.",
        statusRequired: "Status diperlukan.",
        patientReferenceMissing: "Rujukan pesakit tiada.",
        patientConsentRequired:
          "Pesakit tidak mempunyai persetujuan aktif untuk kempen ini.",
        noPendingRewards: "Tiada ganjaran tertunda tersedia untuk kempen ini.",
        unsupportedIntent: "Niat admin tidak disokong.",
        internalServerError: "Ralat pelayan dalaman.",
      },
    },
    auditLog: {
      metaTitle: "Log Audit",
      breadcrumb: "Log Audit",
      title: "Log Audit",
      description:
        "Jejak audit komprehensif untuk pematuhan dan pemantauan keselamatan",
      stats: {
        totalEntries: "Jumlah entri",
        last24Hours: "24 jam terakhir",
        uniqueActors: "Pelaku unik",
        uniquePatients: "Pesakit unik",
      },
      export: {
        title: "Eksport",
        fields: {
          format: "Format",
          actor: "Pelaku",
          action: "Tindakan",
          resourceType: "Jenis sumber",
          startDate: "Tarikh mula",
          endDate: "Tarikh tamat",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Muat turun eksport",
      },
      common: {
        allActors: "Semua pelaku",
        allActions: "Semua tindakan",
        allResourceTypes: "Semua jenis",
      },
      filters: {
        title: "Penapis",
        actor: "Pelaku",
        action: "Tindakan",
        resourceType: "Jenis sumber",
        patientId: "ID pesakit",
        patientIdPlaceholder: "Masukkan ID pesakit",
        clear: "Kosongkan penapis",
      },
      entries: {
        titleTemplate: "Entri audit ({total} jumlah)",
        empty: "Tiada entri audit yang sepadan dengan penapis anda.",
        actorSystem: "Sistem",
        patientTemplate: "Pesakit: {name} ({email})",
        resourceTemplate: "Sumber: {resourceId}",
        headers: {
          action: "Tindakan",
          actor: "Pelaku",
          patient: "Pesakit",
          resource: "Sumber",
          date: "Tarikh",
        },
      },
      relativeFallback: "baru-baru ini",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Ruang Kerja Sokongan",
      subtitle: {
        caughtUp: "Anda sudah mengikuti semuanya.",
        trackingTemplate: "Menjejak {count} pesakit yang perlukan perhatian.",
      },
      welcomeTemplate: "Selamat kembali, {name}",
      welcomeFallbackName: "Pasukan Penjaga",
      severities: {
        critical: "Kritikal",
        high: "Keutamaan Tinggi",
        medium: "Keutamaan Sederhana",
        low: "Keutamaan Rendah",
      },
      sla: {
        overdue: "SLA Terlewat",
        due: "SLA tamat tempoh {time}",
        remaining: "Baki {time}",
      },
      stats: {
        patientsInView: {
          label: "Pesakit dipaparkan",
          help: "Sepadan dengan penapis anda",
        },
        highPriority: {
          label: "Keutamaan tinggi",
          help: "Amaran tinggi atau kritikal",
        },
        unreadMessages: {
          label: "Mesej belum dibaca",
          help: "Utas menunggu tindakan anda",
        },
        pendingInvites: {
          label: "Jemputan tertunda",
          help: "Perubahan akses untuk disusuli",
        },
      },
      controls: {
        title: "Kawalan barisan",
        description:
          "Laraskan penapis, cari pesakit, dan segarkan paparan anda.",
        searchPlaceholder: "Cari pesakit",
        searchAriaLabel: "Cari pesakit",
        searchButton: "Cari",
        sortAriaLabel: "Isih barisan",
        sortPlaceholder: "Isih barisan",
        sortOptions: {
          attention: "Susunan lalai",
          severity: "Keparahan tertinggi",
          unread: "Paling banyak belum dibaca",
          name: "Nama A–Z",
        },
        refresh: "Segar semula barisan",
        refreshing: "Menyegar semula…",
        configureAlerts: "Konfigurasi amaran",
      },
      filters: {
        labels: {
          all: "Semua",
          unread: "Belum dibaca",
          high: "Keutamaan tinggi",
          "pending-invite": "Jemputan tertunda",
        },
        descriptions: {
          all: "Semua pesakit yang mempunyai isyarat perhatian terbuka.",
          unread: "Pesakit dengan mesej sokongan yang belum dibaca.",
          high: "Hanya papar amaran keparahan tinggi/kritikal.",
          "pending-invite":
            "Jemputan belum diterima atau perubahan akses untuk disusuli.",
        },
      },
      empty: {
        title: "Tiada pesakit perlukan perhatian",
        description:
          "Apabila mesej, tugasan, atau dokumen baharu tiba, ia akan muncul di sini secara automatik.",
      },
      pagination: {
        template: "Halaman {page} daripada {totalPages} · {total} {unit}",
        unitSingular: "pesakit",
        unitPlural: "pesakit",
        previous: "Sebelumnya",
        next: "Seterusnya",
      },
      patientCard: {
        needsAttention: "Perlu perhatian",
        counts: {
          messages: "Mesej",
          tasks: "Tugasan",
          documents: "Dokumen",
        },
        openWorkspace: "Buka ruang kerja",
        openWorkspaceAria: "Buka ruang kerja untuk {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Mesej belum dibaca",
          singular: "1 mesej belum dibaca",
          pluralTemplate: "{count} mesej belum dibaca",
        },
        overdue_todo: {
          label: "Tugasan lewat",
          singular: "1 tugasan lewat",
          pluralTemplate: "{count} tugasan lewat",
        },
        due_soon_todo: {
          label: "Tugasan hampir tamat tempoh",
          singular: "1 tugasan hampir tamat tempoh",
          pluralTemplate: "{count} tugasan hampir tamat tempoh",
        },
        new_document: {
          label: "Dokumen baharu",
          singular: "1 dokumen baharu",
          pluralTemplate: "{count} dokumen baharu",
        },
        manual_review: {
          label: "Semakan manual",
        },
        pending_invite: {
          label: "Jemputan tertunda",
        },
        guideline_alert: {
          label: "Amaran tafsiran garis panduan",
        },
        compliance_audit: {
          label: "Audit pematuhan",
        },
      },
      attentionReasons: {
        unread_message: "Mesej belum dibaca",
        overdue_todo: "Tugasan lewat",
        due_soon_todo: "Tugasan hampir tamat tempoh",
        new_document: "Dokumen baharu",
        manual_review: "Semakan manual",
        pending_invite: "Jemputan tertunda",
        guideline_alert: "Amaran tafsiran garis panduan",
        compliance_audit: "Audit pematuhan",
      },
      attentionReasonDescriptions: {
        unread_message:
          "Pesakit atau penjaga menghantar mesej baharu yang belum disahkan.",
        overdue_todo:
          "Tugasan sokongan yang ditugaskan kepada pesakit ini telah melepasi tarikh akhir.",
        due_soon_todo: "Tarikh akhir tugasan akan tiba dalam 48 jam.",
        new_document:
          "Dokumen yang baru dimuat naik memerlukan semakan atau kelulusan pengekstrakan.",
        manual_review:
          "Pentadbir atau proses automatik menandai pesakit ini untuk semakan manual.",
        pending_invite: "Jemputan belum diterima dan hampir tamat tempoh.",
        guideline_alert:
          "Dapatan garis panduan atau pendapat kedua memerlukan perhatian.",
        compliance_audit:
          "Pematuhan atau keselamatan menandai aktiviti luar biasa yang perlu disiasat.",
      },
    },
    layout: {
      metaTitle: "Ruang Kerja Pesakit",
      backToPatients: "Kembali ke senarai pesakit",
      overviewDescription:
        "Gambaran keseluruhan ruang kerja dan hab kolaborasi untuk pesakit ini.",
      fallbackPatientName: "Pesakit",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Nama pilihan",
      preferredNameFallback: "Tidak ditetapkan",
      signedInAsLabel: "Log masuk sebagai",
      signedInAsFallback: "Pasukan Penjaga",
      primaryDiagnosisLabel: "Diagnosis utama",
      primaryDiagnosisFallback: "Tidak direkodkan",
      contextPrompt: "Perlukan lebih konteks?",
      manageSupportTeam: "Urus pasukan penjaga",
      shortcuts: {
        title: "Pintasan ruang kerja",
        description: "Pergi terus ke tab dan alat yang kerap digunakan.",
      },
      categories: {
        overview: "Gambaran Keseluruhan",
        care: "Koordinasi Penjagaan",
        clinical: "Analisis Klinikal",
        aiTools: "Kecerdasan AI",
        settings: "Tetapan",
        navigation: "Menu Ruang Kerja",
        patientWorkspace: "Ruang Kerja Pesakit",
      },
      tabs: {
        summary: "Ringkasan",
        documents: "Dokumen",
        messages: "Mesej",
        tasks: "Tugasan",
        access: "Akses",
        "research-contribution": "Sumbangan R&D",
        guidelines: "Tafsiran Garis Panduan",
        trials: "Ujian Klinikal",
        biomarkers: "Biomarker",
        timeline: "Garis Masa",
        assistant: "Pembantu AI",
        "self-reports": "Laporan Kendiri",
        "deep-search": "Carian Mendalam",
        "second-opinion": "Pendapat Kedua",
        "molecular-tumor-board": "Interpretasi Patologi Molekul",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Interpretasi Patologi Molekul",
      cardDescription: "Semak interpretasi patologi molekul pesakit.",
      viewOnlyTitle: "Akses Lihat Sahaja",
      viewOnlyDescription:
        "Anda mempunyai akses baca sahaja kepada interpretasi patologi molekul pesakit ini. Anda tidak boleh menjana atau mengemas kini laporan.",
      sourcesTitle: "Laporan yang diperlukan",
      sourcesDescription:
        "Laporan ini mesti tersedia (dan diekstrak) sebelum interpretasi boleh dijana.",
      historyTitle: "Sejarah",
      historyDescription: "Interpretasi patologi molekul terdahulu.",
      empty: "Belum ada interpretasi patologi molekul.",
      reportTitle: "Laporan",
      reportDescription:
        "Lihat status dan interpretasi yang dijana daripada analisis patologi molekul terkini.",
    },
    assistant: {
      bannerTitle: "Perbualan Pembantu AI Pesakit (Baca Sahaja)",
      bannerDescription:
        "Anda sedang melihat sejarah perbualan pembantu AI pesakit. Pasukan penjaga tidak boleh menghantar mesej bagi pihak pesakit.",
      cardTitle: "Pembantu AI",
      cardDescription: "Lihat perbualan pesakit dengan pembantu AI.",
      empty:
        "Pesakit belum memulakan sebarang perbualan dengan pembantu AI lagi.",
      sidebarTitle: "Perbualan",
      threadFallbackTitle: "Perbualan tanpa tajuk",
      startedTemplate: "Bermula {distance} lalu",
      selectThread: "Pilih perbualan untuk melihat mesej",
      noMessages: "Tiada mesej dalam perbualan ini.",
      readOnlyNote:
        "Ini ialah paparan baca sahaja bagi perbualan pesakit. Pasukan penjaga tidak boleh menghantar mesej dalam utas ini.",
    },
    messages: {
      noThreadTitle: "Utas mesej",
      noThreadDescription:
        "Belum ada utas dengan pesakit ini. Utas akan dibuat apabila anda menghantar mesej pertama.",
      conversationTitleTemplate: "Perbualan dengan {name}",
      unreadBadgeTemplate: "{count} belum dibaca",
      emptyState: "Tiada mesej lagi. Mulakan perbualan di bawah.",
      senderLabels: {
        patient: "Pesakit",
        you: "Anda",
      },
      statusLabels: {
        sending: "Menghantar",
        read: "Dibaca",
        sent: "Dihantar",
        delivered: "Disampaikan",
      },
      statusAriaTemplate: "Mesej {status}",
      errors: {
        "patient-id-required": "ID pesakit diperlukan.",
        "invalid-request": "Permintaan tidak sah",
        "content-required": "Mesej tidak boleh kosong",
        "send-failed": "Gagal menghantar mesej",
        "invalid-action": "Tindakan tidak sah",
        "manage-required":
          "Kebenaran tidak mencukupi. Akses pengurusan diperlukan.",
      },
      selectThreadPrompt: "Pilih perbualan untuk melihat mesej",
      quickRepliesLabel: "Balasan pantas:",
      quickRepliesPlaceholder: "Pilih templat",
      textareaPlaceholder: "Tulis mesej anda…",
      send: "Hantar",
      sending: "Sedang menghantar…",
      cannedResponses: {
        followUp: {
          label: "Perlu susulan",
          content:
            "Hai, saya mendapati perkara ini memerlukan susulan. Bolehkah anda berikan butiran lanjut?",
        },
        documentsReviewed: {
          label: "Dokumen disemak",
          content:
            "Saya telah menyemak dokumen anda dan semuanya kelihatan baik. Beritahu saya jika anda mempunyai sebarang soalan.",
        },
        appointmentReminder: {
          label: "Peringatan janji temu",
          content:
            "Ini ialah peringatan mengenai janji temu anda yang akan datang. Sila sahkan sama ada anda boleh hadir.",
        },
        thankYou: {
          label: "Terima kasih",
          content:
            "Terima kasih kerana berkongsi maklumat ini. Saya akan menyemaknya dan memberikan maklum balas tidak lama lagi.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "tidak diketahui",
        recently: "baru-baru ini",
      },
      threadStartedTemplate: "Bermula {distance} lalu",
      noConversationSelected: "Pilih perbualan untuk melihat mesej",
    },
    guidelines: {
      viewOnlyTitle: "Akses lihat sahaja",
      viewOnlyDescription:
        "Anda mempunyai akses baca sahaja kepada tafsiran garis panduan pesakit ini. Anda tidak boleh mencetuskan analisis baharu atau memilih tafsiran garis panduan.",
      cardTitle: "Analisis Tafsiran Garis Panduan NCCN",
      cardDescription:
        "Lihat analisis tafsiran garis panduan pesakit berdasarkan garis panduan amalan klinikal NCCN.",
      languageToggle: {
        legend: "Bahasa paparan",
        modes: {
          patient: "Bahasa pesakit",
          my: "Bahasa saya",
        },
        translating: "Menterjemah…",
        automatedNotice:
          "Terjemahan automatik — belum disahkan. Bandingkan dengan laporan bahasa asal pesakit sebelum membuat keputusan.",
        errors: {
          translationFailed: "Tidak dapat menterjemah laporan. Sila cuba lagi.",
        },
      },
      noReport: "Tiada data laporan komprehensif tersedia.",
      generatedTemplate: "Dijana {time}",
      unknownTime: "tidak diketahui",
      caregiverReport: {
        summaryTitle: "Ringkasan sokongan penjaga",
        readinessTemplate: "Kesediaan {score}%",
        tumorGuidelineTitle: "Analisis garis panduan tumor NCCN",
        tumorGuidelineDescription:
          "Semak diagnosis, tahap penyakit, biomarker, laluan rawatan dan garis masa supaya sokongan penjaga kekal selaras dengan pelan onkologi.",
        clarifyTitle: "Jelaskan sebelum penjagaan menjadi lebih sukar",
        clarifyWithCareTeam: "Jelaskan dengan pasukan penjagaan",
        watchlistTitle: "Senarai pemantauan dan eskalasi",
        watchNow: "Pantau sekarang",
        trackOverTime: "Jejak dari semasa ke semasa",
        longerTermConcern: "Kebimbangan jangka lebih panjang",
        watchlistEmpty:
          "Tiada senarai pemantauan khusus dijana. Semak pelan penjagaan dengan pasukan onkologi sebelum menganggap tiada keperluan pemantauan.",
        careCadenceTitle: "Rentak penjagaan dan garis masa rawatan",
        cadenceEmpty:
          "Tiada rentak penjagaan dijana. Tanya pasukan penjagaan perkara yang perlu dipantau sebelum lawatan, selepas rawatan dan apabila simptom berubah.",
        coordinationTitle: "Pelan persediaan dan penyelarasan",
        coordinationEmpty:
          "Tiada langkah persediaan dijana. Tanya pasukan onkologi perkara yang perlu diatur sebelum lawatan atau rawatan seterusnya.",
        tasks: "Tugas",
        cautions: "Peringatan",
        whyItMatters: "Mengapa ini penting",
        preparationSteps: "Langkah persediaan",
        questionsTitle: "Soalan untuk pasukan penjagaan",
        supportTitle: "Sokongan penjaga",
        nutritionTitle: "Pemakanan dan keselesaan",
        supportActions: "Tindakan sokongan",
        stressTitle: "Tekanan dan sokongan sandaran",
      },
      toasts: {
        analysisStarted: "Analisis tafsiran garis panduan dimulakan.",
      },
      emptyState: {
        noGuidelineSelected: "Belum ada tafsiran garis panduan dipilih.",
        selectGuidelineButton: "Pilih tafsiran garis panduan",
        noAnalysisYet:
          "Belum ada analisis tersedia untuk tafsiran garis panduan ini.",
        runAnalysisButton: "Jalankan analisis",
      },
      selectorDialog: {
        title: "Pilih tafsiran garis panduan",
        description: "Pilih tafsiran garis panduan untuk menjalankan analisis.",
      },
    },
    timeline: {
      cardTitle: "Garis Masa Kesihatan Pesakit",
      cardDescription:
        "Lihat peristiwa kesihatan dan pencapaian penting pesakit dari semasa ke semasa.",
      viewOnly: {
        title: "Akses lihat sahaja",
        description:
          "Anda mempunyai akses baca sahaja kepada garis masa pesakit ini. Anda tidak boleh menambah atau mengubah peristiwa.",
      },
      filters: {
        eventTypeLabel: "Jenis peristiwa",
        viewLabel: "Paparan",
      },
      empty: "Tiada peristiwa garis masa ditemui untuk pesakit ini.",
      mockEvents: {
        initialConsultation: {
          title: "Konsultasi awal",
          description:
            "Temu janji pertama untuk membincangkan simptom dan sejarah perubatan",
        },
        bloodWorkResults: {
          title: "Keputusan ujian darah",
          description:
            "Kiraan darah lengkap dan panel metabolik telah disiapkan",
        },
        mriScan: {
          title: "Imbasan MRI",
          description: "MRI dilakukan untuk menilai kerosakan sendi",
        },
        treatmentPlanStarted: {
          title: "Pelan rawatan dimulakan",
          description: "Fisioterapi dan rejimen ubat dimulakan",
        },
        progressReview: {
          title: "Semakan kemajuan",
          description: "Pemeriksaan bulanan untuk memantau kemajuan rawatan",
        },
        biomarkerUpdate: {
          title: "Kemas kini biomarker",
          description: "Penanda keradangan menunjukkan peningkatan",
        },
        medicalDocumentUpload: {
          title: "Muat naik dokumen perubatan",
          description: "Laporan rujukan pakar dimuat naik",
        },
        medicationInteractionAlert: {
          title: "Amaran: interaksi ubat",
          description: "Interaksi berpotensi dikesan antara ubat semasa",
        },
        followUpAppointment: {
          title: "Temu janji susulan",
          description: "Semakan suku tahunan dengan doktor penjagaan primer",
        },
        newPrescription: {
          title: "Preskripsi baharu",
          description: "Preskripsi ubat dikemas kini",
        },
      },
    },
    biomarkers: {
      cardTitle: "Biomarker Pesakit",
      cardDescription:
        "Jejaki dan pantau keputusan makmal serta biomarker pesakit dari semasa ke semasa.",
      viewOnlyTitle: "Akses lihat sahaja",
      viewOnlyDescription:
        "Anda mempunyai akses baca sahaja kepada biomarker pesakit ini. Anda tidak boleh menambah bacaan baharu.",
      empty: "Tiada bacaan biomarker ditemui untuk pesakit ini.",
      recentReadings: "Bacaan terkini",
      trends: "Trend",
      trendsPanel: {
        empty: "Belum ada trend biomarker.",
        descriptionFallback: "Tiada penerangan tersedia.",
      },
      metrics: {
        trackedSingular: "Biomarker dijejaki",
        trackedPlural: "Biomarker dijejaki",
        flaggedSingular: "Nilai ditanda",
        flaggedPlural: "Nilai ditanda",
      },
      table: {
        empty: "Tiada bacaan tersedia.",
        headers: {
          biomarker: "Biomarker",
          value: "Nilai",
          referenceRange: "Julat rujukan",
          date: "Tarikh",
          status: "Status",
        },
        status: {
          outOfRange: "Di luar julat",
          normal: "Normal",
          notAssessed: "Tidak dinilai",
          qualitative: "Kualitatif",
        },
        referenceRangeNa: "T/A",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Tambah laporan",
        title: "Tambah entri laporan kendiri",
        description: "Rekod entri laporan kendiri baharu untuk pesakit ini.",
        fieldLabels: {
          category: "Kategori",
          categoryPlaceholder: "Pilih kategori",
          symptom: "Gejala",
          symptomPlaceholder: "cth., Sakit kepala ringan",
          notes: "Nota (pilihan)",
          notesPlaceholder: "Butiran tambahan",
          severity: "Tahap keparahan",
          severityPlaceholder: "Pilih tahap keparahan",
          recordedAt: "Tarikh direkodkan",
        },
        actions: {
          cancel: "Batal",
          submit: "Tambah laporan",
          submitting: "Sedang menambah…",
        },
      },
      toasts: {
        success: "Entri laporan kendiri berjaya ditambah",
        error: "Gagal menambah laporan kendiri",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "Akses lihat sahaja",
        description:
          "Anda mempunyai akses baca sahaja kepada carian mendalam pesakit ini. Anda tidak boleh menjalankan carian baharu.",
      },
      cardTitle: "Carian literatur mendalam",
      cardDescription:
        "Cari literatur perubatan untuk pandangan khusus pesakit.",
      actions: {
        newSearch: "Carian baharu",
      },
      history: {
        title: "Sejarah carian",
      },
      newSearch: {
        heading: "Mulakan carian baharu",
      },
      messages: {
        manageRequired:
          "Anda perlu kebenaran urus untuk menjalankan carian baharu.",
        empty: "Tiada carian ditemui. Mulakan carian baharu untuk bermula.",
        selectFromHistory:
          "Pilih carian daripada sejarah untuk melihat keputusan.",
      },
      toasts: {
        started: "Carian mendalam berjaya dimulakan",
        failed: "Gagal memulakan carian",
        permission: "Anda perlu kebenaran urus untuk menjalankan carian",
      },
      errors: {
        "query-required": "Pertanyaan diperlukan.",
        "start-failed": "Gagal memulakan carian.",
      },
      failed: {
        title: "Carian gagal",
        description: "Carian mengalami ralat. Sila cuba lagi.",
      },
    },
    marketplace: {
      overview: {
        title: "Pengawasan sumbangan R&D",
        descriptionTemplate:
          "Semak jemputan kempen, status persetujuan, dan sejarah eksport untuk {name}.",
        stats: {
          eligibleCampaigns: "Kempen layak",
          eligibleHint: "Berdasarkan penapis kohort",
          activeConsents: "Persetujuan aktif",
          activeHint:
            "Persetujuan yang menunggu atau ditarik balik dikecualikan",
          exportsRecorded: "Eksport direkodkan",
          exportsHint: "Termasuk eksport dalam giliran dan selesai",
        },
      },
      matches: {
        title: "Padanan kohort",
        description:
          "Automasi Polaris menyegarkan padanan setiap malam. Gunakan senarai ini untuk membimbing perbualan penjaga sebelum memulakan eksport.",
        empty: "Belum ada padanan kohort.",
        headers: {
          campaign: "Kempen",
          reason: "Sebab",
          matched: "Dipadankan",
        },
        reasonFallback: "Memenuhi penapis kohort",
      },
      campaigns: {
        title: "Jemputan kempen",
        description:
          "Togol persetujuan dari laman utama pesakit. Sokongan boleh mencetuskan eksport yang disegarkan di bawah apabila persetujuan aktif.",
        empty: "Belum ada kempen yang dikeluarkan kepada pesakit ini.",
        headers: {
          campaign: "Kempen",
          organization: "Organisasi",
          consent: "Persetujuan",
          reward: "Ganjaran",
          updated: "Dikemas kini",
          actions: "Tindakan",
        },
        invitePending: "Jemputan sedang diproses",
        independent: "Bebas",
      },
      consentStatus: {
        pending: "Menunggu",
        active: "Aktif",
        revoked: "Ditarik balik",
      },
      exports: {
        title: "Log eksport",
        description:
          "Jejak eksport tanpa nama dan status pembayaran untuk setiap kempen.",
        empty: "Belum ada eksport yang dijana.",
        headers: {
          campaign: "Kempen",
          exported: "Dieksport",
          sections: "Bahagian",
          records: "Rekod",
          payment: "Pembayaran",
          reference: "Rujukan",
          download: "Muat turun",
        },
        paymentStatus: {
          pending: "Menunggu",
          processing: "Memproses",
          paid: "Dibayar",
          failed: "Gagal",
        },
        copyReference: "Salin rujukan pembayaran",
        copied: "Disalin",
        download: "Muat turun",
        expiresLabel: "Tamat tempoh {datetime}",
        linkExpired: "Pautan tamat tempoh",
      },
      actions: {
        export: "Jana eksport",
        exporting: "Mengeksport…",
      },
      toasts: {
        exportCreated: "Eksport dicipta",
        exportQueued:
          "Tugas eksport dalam giliran. Pantau di bawah untuk penyelesaian.",
        exportQueuedWithCount:
          "{count} rekod dimasukkan ke giliran untuk penghantaran. Pantau di bawah untuk penyelesaian.",
        exportFailed: "Gagal mengeksport data",
        referenceCopied: "Rujukan disalin",
        referenceCopyFailed: "Tidak dapat menyalin rujukan",
        clipboardUnavailable: "Akses papan keratan tidak tersedia",
      },
      common: {
        na: "T/B",
        notAvailable: "Tidak tersedia",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Konteks dokumen hilang.",
        permission: "Hanya penyunting boleh melakukan tindakan ini.",
        "note-required": "Nota tidak boleh kosong.",
        "note-failed": "Tidak dapat menambah nota.",
        "invalid-action": "Tindakan pantas tidak sah.",
        "status-failed": "Tidak dapat mengemas kini status dokumen.",
        "job-required": "ID kerja diperlukan.",
        "extraction-failed": "Tidak dapat meluluskan pengekstrakan.",
        "unsupported-action": "Tindakan tidak disokong.",
      },
      success: {
        "note-added": "Nota ditambah.",
        "status-ready": "Dokumen ditandakan sebagai sedia.",
        "status-flagged": "Dokumen ditandakan untuk susulan.",
        "extraction-approved": "Pengekstrakan AI diluluskan.",
      },
    },
    documents: {
      title: "Perpustakaan dokumen",
      empty:
        "Tiada dokumen tersedia. Galakkan pesakit memuat naik rekod perubatan.",
      goToWorkspace: "Pergi ke ruang kerja dokumen penuh",
      untitled: "Dokumen tanpa tajuk",
      mobileSummary: {
        text: "Pustaka rekod perubatan selamat anda. AI mengekstrak data utama dan meringkaskan setiap muat naik secara automatik.",
        nextStep: "Semak ringkasan terkini",
      },
      header: {
        uploadedTemplate: "Dimuat naik {relative} · {type}",
      },
      metadata: {
        title: "Metadata",
        type: "Jenis",
        source: "Sumber",
        priority: "Keutamaan",
        uploaded: "Dimuat naik",
        uncategorized: "Tidak dikategorikan",
      },
      loading: "Memuatkan pandangan dokumen…",
      summary: {
        title: "Ringkasan AI",
        pending: "Ringkasan belum tersedia.",
        approve: "Luluskan pengekstrakan AI",
        approving: "Sedang meluluskan…",
        helper:
          "Semak dan luluskan ringkasan serta sorotan yang dijana AI sebelum dimuktamadkan.",
        approved: "Diluluskan",
        reviewedTemplate: "Disemak {relative} oleh {team}",
        reviewedByTeam: "pasukan penjaga",
      },
      processing: {
        title: "Status pemprosesan",
        jobStatus: "Status kerja",
        stage: "Peringkat",
        queuedAt: "Dibariskan",
        completedAt: "Selesai",
        queued: "dibariskan",
        inProgress: "Memproses",
        lastError: "Ralat terakhir: {error}",
      },
      notes: {
        title: "Nota dalaman",
        placeholder: "Tambah nota dalaman…",
        save: "Simpan nota",
        empty: "Belum ada nota.",
        authorTemplate: "Pengarang: {author}",
        supportAuthor: "Pasukan Penjaga",
      },
      footer: {
        openDetails: "Buka butiran penuh",
        markReady: "Tandakan sebagai sedia",
        flagFollowUp: "Tandakan susulan",
        readOnly:
          "Anda boleh melihat dokumen ini, tetapi hanya penyunting boleh meluluskan pengekstrakan AI atau mengemas kini metadata.",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "Akses lihat sahaja",
        description:
          "Anda mempunyai akses baca sahaja kepada pendapat kedua pesakit ini. Anda tidak boleh menjana laporan baharu.",
      },
      cardTitle: "Pendapat Kedua AI",
      cardDescription:
        "Lihat laporan pendapat kedua berkuasa AI berdasarkan analisis tafsiran garis panduan pesakit.",
      languageToggle: {
        legend: "Bahasa paparan",
        modes: {
          patient: "Bahasa pesakit",
          my: "Bahasa saya",
        },
        translating: "Menterjemah…",
        automatedNotice:
          "Terjemahan automatik — belum disahkan. Bandingkan dengan laporan bahasa asal pesakit sebelum membuat keputusan.",
        errors: {
          translationFailed: "Tidak dapat menterjemah laporan. Sila cuba lagi.",
        },
      },
      toasts: {
        started: "Penjanaan laporan pendapat kedua dimulakan",
        alreadyLatest: "Laporan terkini sudah sepadan dengan input semasa.",
        failed: "Gagal menjana laporan",
      },
      errors: {
        server_config: "Ralat konfigurasi pelayan. Sila cuba lagi.",
        unexpected_error: "Ralat tidak dijangka telah berlaku.",
        unknown_intent: "Permintaan tidak diketahui.",
        missing_guideline: "Analisis tafsiran garis panduan diperlukan.",
        missing_analysis_context: "Konteks analisis hilang.",
      },
      messages: {
        noAnalyses:
          "Tiada analisis tafsiran garis panduan ditemui. Sila jalankan analisis tafsiran garis panduan terlebih dahulu sebelum meminta pendapat kedua.",
        manageRequired:
          "Anda perlu kebenaran urus untuk menjana laporan pendapat kedua baharu.",
      },
      form: {
        analysisLabel: "Pilih analisis tafsiran garis panduan",
        notAvailable: "T/A",
        questionLabel: "Soalan (pilihan)",
        questionPlaceholder: "Tanya soalan khusus untuk pendapat kedua…",
      },
      actions: {
        generate: "Jana pendapat kedua",
      },
      report: {
        title: "Laporan pendapat kedua",
        subtitleTemplate: "Berdasarkan analisis {guideline}",
        badge: "Dijana",
      },
    },
    access: {
      permission: {
        title: "Tahap kebenaran anda",
        labels: {
          admin: "Pentadbir",
          edit: "Boleh urus",
          view: "Lihat sahaja",
          none: "Tiada akses langsung",
        },
        status: {
          fullAccess: "Akses penuh",
          waiting: "Menunggu penerimaan jemputan",
        },
        request: {
          title: "Perlu mengurus dokumen atau tugasan?",
          description:
            "Mohon akses lanjutan supaya pesakit boleh meluluskannya.",
          buttons: {
            default: "Mohon akses urus",
            requesting: "Sedang memohon…",
            sent: "Permintaan dihantar",
          },
          success:
            "Permintaan dihantar. Pesakit akan dimaklumkan untuk menyemaknya.",
          errorFallback: "Tidak dapat menghantar permintaan.",
          errors: {
            "patient-id-required": "ID pesakit diperlukan.",
            "only-caregiver":
              "Hanya ahli pasukan penjaga boleh memohon akses urus.",
            "relationship-not-found": "Hubungan sokongan tidak ditemui.",
            "caregiver-not-active":
              "Hanya penjaga yang aktif boleh memohon akses pengurusan.",
            "already-has-manage-access":
              "Anda sudah mempunyai akses pengurusan.",
            "request-failed": "Tidak dapat menghantar permintaan.",
            "unsupported-action": "Tindakan tidak disokong.",
          },
        },
      },
      caregivers: {
        title: "Akses Pasukan Penjaga",
        empty:
          "Tiada ahli pasukan penjaga yang disambungkan kepada pesakit ini pada masa ini.",
        pendingName: "Ahli sokongan tertunda",
        pendingEmail: "Menunggu penerimaan jemputan",
        acceptedAtTemplate: "Diterima {relative}",
        invitedAtTemplate: "Dijemput {relative}",
      },
      audit: {
        title: "Aktiviti terkini",
        timeframeLabel: "Tempoh",
        timeframePlaceholder: "Tempoh",
        filterLabel: "Tapis",
        filterPlaceholder: "Semua aktiviti",
        timeframes: {
          all: "Sepanjang masa",
          "24h": "24 jam lepas",
          "7d": "7 hari lepas",
          "30d": "30 hari lepas",
        },
        filters: {
          all: "Semua aktiviti",
        },
        empty: {
          none: "Belum ada aktiviti ruang kerja direkodkan.",
          filtered: "Tiada aktiviti yang sepadan dengan penapis anda.",
        },
        actorFallback: "Sistem",
        resourceIdLabel: "ID sumber: {id}",
        actions: {
          showMore: "Tunjukkan lagi",
          showLess: "Tunjukkan kurang",
        },
        roles: {
          admin: "Pentadbir",
          patient: "Pesakit",
          supportTeam: "Penjaga",
          unknown: "Tidak diketahui",
        },
        resourceTypes: {
          patient_workspace: "Ruang Kerja Pesakit",
          document: "Dokumen",
          message: "Mesej",
          message_thread: "Utas Mesej",
          task: "Tugasan",
          caregiver_access: "Akses Penjaga",
          audit_log: "Log Audit",
          data_campaign: "Kempen Data",
          credits: "Kredit",
        },
      },
      relationshipStatus: {
        accepted: "Aktif",
        pending: "Tertunda",
        revoked: "Dibatalkan",
        unknown: "Tidak diketahui",
      },
      relativeFallback: "baru-baru ini",
    },
    summary: {
      overview: {
        label: "Gambaran pesakit",
        diagnosisLabel: "Diagnosis utama: {diagnosis}",
        buttons: {
          documents: "Dokumen",
          tasks: "Tugasan",
          messages: "Mesej",
        },
      },
      clinicalSummary: {
        title: "Ringkasan Klinikal",
        regenerate: "Jana semula",
        regeneratingToast: "Menjana semula ringkasan klinikal…",
        generating: "Menjana…",
        delayed: "Tertunda—mencuba semula secara automatik…",
        failed: "Tidak dapat menjana ringkasan klinikal.",
        queueFailed:
          "Tidak dapat memasukkan tugasan ringkasan klinikal ke dalam baris gilir.",
        regenerateFailed: "Tidak dapat menjana semula ringkasan klinikal.",
        empty: "Ringkasan klinikal belum tersedia.",
        noSnapshot: "Tiada konteks gambaran pesakit tersedia.",
      },
      insights: {
        guideline: {
          title: "Wawasan tafsiran garis panduan",
          empty:
            "Belum ada analisis tafsiran garis panduan dijana untuk pesakit ini.",
          cta: "Lihat tafsiran garis panduan",
        },
        secondOpinion: {
          title: "Pendapat kedua",
          empty: "Tiada laporan pendapat kedua untuk pesakit ini.",
          cta: "Semak laporan",
        },
      },
      documents: {
        title: "Dokumen terkini",
        empty: "Belum ada dokumen dimuat naik.",
        metaTemplate: "{status} • {relative}",
        viewAll: "Lihat semua dokumen",
      },
      tasks: {
        title: "Tugasan terbuka",
        empty: "Tiada tugasan sokongan terbuka.",
        dueTemplate: "Tarikh akhir {relative}",
        noDueDate: "Tiada tarikh akhir",
        viewAll: "Semak semua tugasan",
        openMessages: "Buka mesej",
      },
      messages: {
        title: "Mesej",
        unreadTemplate:
          "{count} mesej{suffix} belum dibaca menunggu respons anda.",
        unreadSuffixPlural: "",
        caughtUp: "Semua terkini—tiada mesej belum dibaca.",
        recentEmpty: "Belum ada perbualan. Mulakan utas dari tab Mesej.",
        viewAll: "Lihat semua mesej",
      },
      insightCard: {
        updatedTemplate: "Dikemas kini {relative}",
        noActivity: "Tiada aktiviti",
      },
      relativeFallbacks: {
        unknown: "tidak diketahui",
        recently: "baru-baru ini",
      },
    },
    trials: {
      viewOnlyTitle: "Akses lihat sahaja",
      viewOnlyDescription:
        "Anda mempunyai akses baca sahaja kepada ujian klinikal pesakit ini. Anda tidak boleh menjalankan padanan baharu.",
      cardTitle: "Padanan Ujian Klinikal",
      toasts: {
        started: "Padanan ujian dimulakan",
        failed: "Gagal memulakan padanan",
      },
      status: {
        running: "Padanan sedang berjalan",
        lastRun: "Larian padanan terakhir",
        completedTemplate: "Selesai {distance}",
        failed: "Cubaan terakhir gagal",
        processing: "Memproses ujian…",
      },
      matches: {
        none: "Belum ada ujian ditemui.",
        singular: "1 ujian disimpan daripada larian terakhir.",
        plural: "{count} ujian disimpan daripada larian terakhir.",
      },
      assessment: {
        label: "Kedalaman penilaian",
        optionTemplate: "{count} ujian teratas{s}",
        description:
          "Kami akan menyemak secara mendalam {limit} ujian pertama.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "Teman yang lebih tenang untuk setiap perjalanan kanser.",
          subtitle:
            "Polaris mengumpulkan rekod anda, menonjolkan perkara yang perlu diberi perhatian, dan menyelaraskan pasukan penjaga anda supaya keputusan terasa kukuh—bukan tergesa-gesa.",
          primaryCta: {
            label: "Log masuk",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Terokai perjalanan",
            to: "#journey",
          },
          reassurance:
            "Akses dikawal pesakit • Aliran kerja dipautkan kepada sumber • Semakan klinikal digalakkan",
        },
        promises: [
          {
            title: "Fahami setiap dokumen",
            body: "Pandangan berbahasa mudah dan konteks klinikal menukar nota discaj, laporan patologi, dan keputusan makmal kepada langkah seterusnya yang boleh anda ambil.",
          },
          {
            title: "Kekal mendahului bersama",
            body: "Lihat janji temu, tugasan, dan perubahan biomarker sepintas lalu—kemudian kongsi ringkasan dengan orang yang menyokong anda.",
          },
          {
            title: "Bertanya dengan yakin",
            body: "Pembantu Polaris menerangkan keputusan, menyediakan poin perbincangan, dan mengingati apa yang dibincangkan pasukan anda supaya anda tidak perlu bermula dari awal.",
          },
        ],
        journey: {
          heading: "Bagaimana Polaris berjalan bersama anda",
          lead: "Dari muat naik pertama hingga setiap susulan, kami mengurangkan gangguan supaya anda boleh bernafas.",
          steps: [
            {
              stage: "01",
              title: "Kumpul & susun",
              description:
                "Muat naik PDF, imbasan, atau gambar dari e-mel. Polaris menyimpan yang asal dengan selamat dan membina rekod berstruktur secara automatik.",
              helper:
                "Bawa semua yang anda sudah ada—tiada kemasukan data manual diperlukan.",
            },
            {
              stage: "02",
              title: "Lihat yang penting",
              description:
                "Nilai makmal utama, pencapaian rawatan, dan ringkasan AI dipaparkan sebelah-menyebelah supaya anda sentiasa tahu yang terkini.",
              helper:
                "Garis masa, trend biomarker, dan dokumen kekal segerak untuk anda dan pasukan penjagaan.",
            },
            {
              stage: "03",
              title: "Bersedia untuk janji temu",
              description:
                "Jana ringkasan lawatan dengan soalan untuk ditanya, perubahan untuk disebut, dan panduan selaras NCCN untuk disemak.",
              helper:
                "Muat turun atau kongsi ringkasan dengan selamat dengan sesiapa yang hadir.",
            },
            {
              stage: "04",
              title: "Kongsi & putuskan bersama",
              description:
                "Jemput ahli pasukan penjaga ke ruang kerja terkawal, atau sumbang data tanpa nama kepada penyelidikan mengikut syarat anda.",
              helper:
                "Anda memilih siapa melihat apa—persetujuan adalah terperinci, boleh ditarik balik, dan direkodkan.",
            },
          ],
        },
        careNetwork: {
          heading: "Sokongan untuk pasukan anda juga",
          lead: "Kanser tidak berlaku kepada seorang sahaja. Polaris memastikan semua selaras tanpa menambah kerja untuk anda.",
          points: [
            {
              title: "Ringkasan dikongsi",
              body: "Hantar ringkasan yang disesuaikan kepada keluarga atau rakan supaya mereka tiba dengan maklumat dan bersedia membantu.",
            },
            {
              title: "Nota peribadi",
              body: "Catat perasaan anda, tambah soalan, atau rekod nasihat doktor—ahli sokongan hanya melihat apa yang anda kongsi.",
            },
            {
              title: "Kejelasan semasa kecemasan",
              body: "Cetak atau eksport gambaran rawatan satu halaman untuk lawatan kecemasan atau pakar baharu.",
            },
          ],
          note: "Tukar antara mod pesakit dan mod pasukan penjaga bila-bila masa. Polaris menyesuaikan bahasa, cadangan, dan amaran mengikut peranan anda.",
        },
        metrics: [
          {
            label: "Minit dijimatkan sebelum janji temu",
            value: "36",
          },
          {
            label: "Dokumen diterjemah ke bahasa mudah",
            value: "1,200+",
          },
          {
            label: "Ahli pasukan penjaga dijemput ke ruang kerja Polaris",
            value: "900+",
          },
        ],
        trust: {
          heading: "Dibina untuk mendapat kepercayaan anda",
          lead: "Kami menggabungkan AI moden dengan perlindungan klinikal supaya anda sentiasa tahu dari mana pandangan datang.",
          badges: [
            {
              label: "Data kekal milik anda",
              body: "Storan milik pesakit dengan kawalan persetujuan yang jelas, disulitkan semasa disimpan dan ketika dihantar.",
            },
            {
              label: "AI yang boleh dijelaskan",
              body: "Setiap cadangan menyertakan rujukan dokumen sumber, panduan NCCN, atau kriteria ujian yang menjadi asasnya.",
            },
            {
              label: "Selaras dengan pakar",
              body: "Dibangunkan bersama pakar onkologi dan selaras dengan standard NCCN supaya perbualan kekal berasaskan bukti.",
            },
          ],
        },
        dataTransparency: {
          heading: "Data anda, di bawah kawalan anda",
          description:
            "Kami mereka Polaris supaya anda boleh melihat dengan jelas bagaimana maklumat anda digunakan dan mengubah fikiran pada bila-bila masa.",
          points: [
            {
              title: "Kokpit persetujuan",
              body: "Semak setiap permintaan penyelidikan, tarik balik akses serta-merta, dan lihat status pembayaran secara masa nyata.",
            },
            {
              title: "Sejarah sedia audit",
              body: "Setiap muat turun dokumen, larian AI, dan perkongsian pasukan penjaga direkodkan untuk rujukan atau eksport kemudian.",
            },
            {
              title: "Kos AI yang telus",
              body: "Kami memaparkan penggunaan token dan butiran pemprosesan supaya anda memahami di mana automasi membantu dan kosnya.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris menukar folder penuh fail menjadi cerita penjagaan yang jelas. Saya dan adik perempuan saya akhirnya rasa bersedia setiap kali ke janji temu.",
          attribution: "Maya & Lina, menempuh kanser payudara Tahap II bersama",
        },
        outro: {
          heading:
            "Bersedia untuk rasa lebih tenang tentang apa yang seterusnya?",
          body: "Cipta ruang kerja selamat anda, jemput orang yang menyokong anda, dan biar Polaris uruskan penyusunan.",
          primaryCta: {
            label: "Cipta akaun",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "Log masuk",
            to: "/auth/sign-in",
          },
          note: "Tiada bayaran diperlukan. Bawa rekod yang anda sudah ada—kami akan bermula di situ.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Gambaran Polaris hari ini",
        todaysBriefLead:
          "Inilah yang terkini tentang dokumen, janji temu, dan isyarat kesihatan anda. Ambil yang anda perlukan dan kembali bila-bila masa.",
        assistantTagline:
          "Pembantu Polaris boleh merumus dokumen, menerangkan perubahan makmal, dan merangka poin perbincangan untuk lawatan seterusnya.",
        metricLabels: {
          pendingDocuments: "Item menunggu semakan",
          upcomingEvents: "Janji temu dijadualkan",
          assistantStatus: "Status analisis garis panduan",
          totalDocuments: "Dokumen disusun",
          careTeam: "Orang dalam lingkaran penjagaan anda",
          biomarkers: "Isyarat kesihatan dipantau",
          assistantResponses: "Jawapan AI minggu ini",
        },
        aiSummaryCallToActions: [
          "Semak dokumen terkini",
          "Semak isyarat kesihatan anda",
          "Catat bagaimana anda rasa",
        ],
        encouragement:
          "Kemajuan bukan garis lurus. Polaris memastikan semuanya tersusun supaya anda boleh fokus untuk berehat apabila perlu.",
      },
      reminderContent: {
        title: "Kekal di landasan dengan tenang",
        description:
          "Tetapkan kekerapan dan saluran yang terasa menyokong—ringkasan e-mel, peringatan SMS, atau semakan dalam aplikasi.",
        cadenceLabels: {
          daily: "Semakan harian",
          weekly: "Rekap mingguan",
          monthly: "Gambaran bulanan",
        },
        channelDescriptions: {
          email:
            "Peringatan e-mel mengumpulkan dokumen baharu, janji temu akan datang, dan sorotan makmal.",
          sms: "Peringatan SMS tiba dengan lembut apabila anda jauh dari komputer.",
          push: "Pemberitahuan tolak muncul apabila anda log masuk ke aplikasi web.",
        },
        previewHeading: "Contoh peringatan",
        previewBody:
          "Selamat pagi! Satu keputusan makmal baharu sedia untuk disemak. Esok 2:30 PTG: susulan onkologi di North Clinic. Ketik untuk membuka dokumen anda di Polaris.",
      },
    },
  },
  dashboard: {
    title: "Laman utama",
    uploadDocument: "Muat naik rekod",
    reviewTimeline: "Lihat garis masa",
    inviteSupportTeam: "Jemput seseorang",
    getSecondOpinion: "Pendapat kedua",
    greeting: "Hai, {preferredName}!",
    greetingFallback: "Hai!",
    header: {
      assistant: {
        ready: "Pembantu AI sedia",
        inactive: "Pembantu AI tidak aktif",
        lastSessionTemplate: "Sesi terakhir {timestamp}",
        promptsTemplate: "Prompt {count}",
        promptsThisWeekLabel: "Soalan minggu ini",
        repliesTemplate: "Balasan {count}",
      },
      careCircle: {
        label: "Lingkaran penjagaan",
        membersSingular: "{count} orang dalam lingkaran penjagaan",
        membersPlural: "{count} orang dalam lingkaran penjagaan",
      },
      quickActions: "Tindakan pantas",
    },
    sidebar: {
      patientHub: "Hab Pesakit",
      carePlanVersionTemplate: "Pelan penjagaan v{version}",
      items: {
        overview: "Laman utama",
        supportTeam: "Lingkaran penjagaan",
        documents: "Rekod saya",
        selfReports: "Catatan simptom",
        todos: "Tugasan",
        messages: "Mesej",
        timeline: "Garis masa",
        biomarkers: "Keputusan makmal",
        guidelines: "Panduan penjagaan",
        deepSearch: "Penyelidikan",
        molecularTumorBoard: "Bantuan laporan genomik",
        trials: "Ujian klinikal",
        assistant: "Pembantu",
        marketplace: "Sumbangan penyelidikan",
        explore: "Teroka",
      },
    },
    bottomNav: {
      ariaLabel: "Navigasi bawah mudah alih",
      items: {
        home: "Laman utama",
        assistant: "Pembantu",
        documents: "Rekod",
        todos: "Tugasan",
        timeline: "Garis masa",
        explore: "Teroka",
        messages: "Mesej",
        patients: "Pesakit",
        more: "Lagi",
      },
    },
    explore: {
      breadcrumb: "Teroka",
      pageTitle: "Teroka alat",
      pageDescription:
        "Alat tambahan yang boleh anda gunakan apabila anda bersedia untuk lebih perincian.",
      hisExport: "Input Klinikal untuk EMR",
      hisExportDescription:
        "Jana draf klinikal terikat sumber untuk semakan pakar klinikal berlesen sebelum penggunaan HIS/EMR.",
      hisExportRequiresGuideline:
        "Jalankan analisis garis panduan dahulu untuk mengaktifkan ciri ini.",
      hisExportUnavailable:
        "Tidak tersedia sehingga kawalan pengesahan sumber dan semakan klinikal berlesen tersedia.",
      hisExportGuidelineDate: "Berdasarkan analisis garis panduan pada {date}",
      patientEducation: "Laporan Pendidikan Pesakit",
      patientEducationDescription:
        "Jana laporan bahasa mudah untuk pesakit bawa pulang.",
      proFeatureCost: "{credits} kredit",
      hisExportFields: {
        diagnosis: "Diagnosis",
        staging: "Peringkatan",
        treatmentPlan: "Pelan rawatan",
        medications: "Ubat",
        biomarkers: "Biomarker",
        narrative: "Naratif",
      },
      copyToClipboard: "Salin ke papan keratan",
      copiedToClipboard: "Disalin!",
      downloadPdf: "Muat turun PDF",
      openTool: "Buka",
      runAll: {
        title: "Jalankan semua analisis",
        description:
          "Mulakan analisis garis panduan, pendapat kedua, ujian klinikal, dan molekul bersama-sama.",
        button: "Jalankan semua",
        running: "Memulakan...",
        earlierSnapshot:
          "Keputusan ini menggunakan gambaran pesakit yang terdahulu. Mulakan analisis baharu untuk memasukkan rekod yang lebih terkini.",
        noGuidelineNotice:
          "Tiada garis panduan yang disokong ditemui untuk gambaran pesakit ini.",
        statuses: {
          notApplicable: "Tidak berkenaan",
          guidelineUnavailable:
            "Tidak tersedia — memerlukan garis panduan yang disokong",
        },
        secondOpinionErrors: {
          incomplete: "Laporan terhenti sebelum selesai dan tidak diterbitkan.",
          missingSections:
            "Laporan kehilangan bahagian wajib dan tidak diterbitkan.",
          diagnosticReview:
            "Semakan diagnostik tidak dapat disahkan dengan selamat.",
          treatmentReview:
            "Semakan rawatan tidak dapat disahkan dengan selamat.",
          actionSections:
            "Bahagian tindakan tidak dapat disahkan dengan selamat.",
          invalid: "Laporan tidak dapat disahkan dengan selamat.",
          retry: "Cuba lagi",
        },
        conditionTieDescription:
          "Rekod mengandungi beberapa kemungkinan diagnosis utama. Pilih diagnosis yang disahkan oleh pasukan penjagaan sebelum menjalankan analisis.",
        verificationReminder: {
          title: "Semak maklumat yang diekstrak",
          description:
            "Butiran yang diekstrak AI mungkin tidak lengkap atau tidak tepat. Bandingkan dengan rekod asal sebelum menggunakan analisis ini.",
        },
        toasts: {
          started: "Analisis sedang dijalankan.",
          partialFailureTemplate:
            "Dimulakan dengan isu. Gagal memulakan: {tools}.",
          allFailedTemplate:
            "Tidak dapat memulakan analisis. Gagal memulakan: {tools}.",
          noRecommendations:
            "Tiada pengesyoran garis panduan yang sedia lagi. Sila cuba sebentar lagi.",
          paymentRequired:
            "Kredit tidak mencukupi untuk menjalankan semua analisis.",
          failed: "Tidak dapat menjalankan semua analisis buat masa ini.",
        },
      },
      tools: {
        guidelines: {
          description:
            "Bandingkan rekod anda dengan panduan penjagaan standard dan dapatkan soalan untuk ditanya.",
        },
        secondOpinion: {
          description:
            "Semakan berstruktur yang menyerlahkan perkara untuk dibincangkan dengan doktor anda.",
        },
        deepSearch: {
          description:
            "Cari dan ringkaskan penyelidikan perubatan dengan sitasi.",
        },
        trials: {
          description:
            "Teroka ujian klinikal yang mungkin sepadan dengan diagnosis dan sejarah anda.",
        },
        molecularTumorBoard: {
          description:
            "Fahami laporan genomik dan patologi dengan bahasa yang lebih jelas dan mudah.",
        },
        selfReports: {
          description:
            "Jejaki simptom, kesan sampingan, dan bagaimana anda berasa dari semasa ke semasa.",
        },
        messages: {
          description:
            "Hantar mesej dengan selamat kepada lingkaran penjagaan anda.",
        },
        marketplace: {
          description:
            "Secara pilihan, sumbang data kepada program penyelidikan (dengan persetujuan).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "Pasukan Sokongan",
      recentPatients: "Pesakit Baru-baru Ini",
      supportHub: "Hab sokongan",
      proxyPatients: "Pesakit terurus",
      proxyPatientsCountTemplate: "Pesakit terurus ({count})",
      patientsCountTemplate: "Orang yang saya sokong ({count})",
      items: {
        overview: "Laman utama",
        myPatients: "Orang yang saya sokong",
        todos: "Tugasan",
        messages: "Mesej",
      },
      roleCard: {
        title: "Peranan sokongan",
        description:
          "Anda boleh melihat rekod kesihatan yang dikongsi dan menghantar mesej dengan selamat, mengikut akses yang diberikan oleh setiap individu kepada anda.",
      },
    },
    access: {
      audit: {
        title: "Aktiviti terkini",
        timeframeLabel: "Tempoh masa",
        timeframePlaceholder: "Tempoh masa",
        filterLabel: "Penapis",
        filterPlaceholder: "Semua aktiviti",
        timeframes: {
          all: "Sepanjang masa",
          "24h": "24 jam terakhir",
          "7d": "7 hari terakhir",
          "30d": "30 hari terakhir",
        },
        filters: {
          all: "Semua aktiviti",
        },
        empty: {
          none: "Belum ada aktiviti ruang kerja yang direkodkan.",
          filtered: "Tiada aktiviti sepadan dengan penapis anda.",
        },
        actorFallback: "Sistem",
        actions: {
          showMore: "Tunjukkan lagi",
          showLess: "Tunjukkan kurang",
        },
        roles: {
          admin: "Pentadbir",
          patient: "Pesakit",
          supportTeam: "Penjaga",
          unknown: "Tidak diketahui",
        },
        resourceTypes: {
          patient_workspace: "Ruang Kerja Pesakit",
          document: "Dokumen",
          message: "Mesej",
          message_thread: "Utas Mesej",
          task: "Tugasan",
          caregiver_access: "Akses Penjaga",
          audit_log: "Log Audit",
          data_campaign: "Kempen Data",
          credits: "Kredit",
        },
      },
      relativeFallback: "baru-baru ini",
    },
    overview: {
      title: "Laman utama",
      breadcrumb: "Laman utama",
      welcomeBack: "Selamat kembali",
      healthSummary: "Ini ringkasan kesihatan semasa anda.",
      mobileSummary: {
        withFlaggedBiomarkers:
          "Keputusan makmal anda memerlukan perhatian: {count} ditandakan.",
        withTasks: "Anda mempunyai {count} tugasan tertunda untuk disemak.",
        withDocuments: "Rekod terkini anda sedang diproses.",
        allClear:
          "Semuanya kelihatan baik. Semak garis masa anda untuk kemas kini.",
        nextStep: "Lihat butiran",
      },
      nextSteps: {
        firstTimeTitle: "Mulakan di sini",
        firstTimeDescription:
          "Muat naik rekod pertama anda dan kami akan susun butiran penting untuk anda.",
        title: "Langkah seterusnya",
        description:
          "Senarai semak ringkas untuk membantu anda rasa lebih teratur.",
        allSetTitle: "Anda sudah bersedia",
        allSetDescription: "Pilih apa yang anda ingin lakukan seterusnya.",
        progressTemplate: "{completed} daripada {total} selesai",
        addTask: "Tambah tugasan",
        steps: {
          upload: "Muat naik rekod",
          reviewProcessed: "Tunggu dan semak kandungan rekod yang diproses",
          invite: "Jemput seseorang ke lingkaran penjagaan anda",
          tasksOrNotes: "Tambah tugasan atau catatan simptom",
        },
      },
      pendingReviews: "Tugasan akan datang",
      document: "dokumen",
      documents: "dokumen",
      upcomingEvents: "Acara yang akan datang",
      none: "Tiada",
      assistantStatus: "Status analisis tafsiran garis panduan",
      ready: "Sedia",
      wakingUp: "Sedang bersedia",
      totalDocuments: "Jumlah dokumen",
      timelineEventsTracked: "Peristiwa garis masa yang dijejaki",
      biomarkersTracked: "Biomarker yang dijejaki",
      selfReportsThisWeek: "Laporan kendiri minggu ini",
      latestDocuments: "Rekod terkini",
      latestDocumentsDescription:
        "Rekod yang paling baru anda tambah beserta statusnya.",
      buildYourHealthRecord: "Bina rekod kesihatan anda",
      buildYourHealthRecordDescription:
        "Mulakan dengan memuat naik rekod perubatan pertama anda. Polaris akan menyusunnya secara automatik dan menghasilkan ringkasan serta entri garis masa untuk anda.",
      uploadDocumentAction: "Muat naik rekod",
      autoExtractTip:
        "Polaris mengekstrak diagnosis, ubat-ubatan, dan biomarker secara automatik supaya ia muncul di seluruh hab dalam beberapa saat.",
      untitledDocument: "Dokumen tanpa tajuk",
      uploaded: "Dimuat naik",
      recentTimelineEvents: "Peristiwa garis masa terkini",
      recentTimelineEventsDescription:
        "Tonggak penting dan aktiviti dalam perjalanan kesihatan anda.",
      timelineStartsHere: "Garis masa kesihatan anda bermula di sini",
      timelineStartsHereDescription:
        "Apabila anda menambah dokumen, tonggak penting akan muncul secara automatik. Anda juga boleh menambah acara anda sendiri, seperti janji temu atau rawatan.",
      openTimeline: "Buka garis masa",
      visitBrief: "Perlukan ringkasan lawatan?",
      visitBriefDescription:
        "Mulakan entri garis masa untuk menghasilkan ringkasan yang boleh dicetak untuk janji temu anda yang seterusnya.",
      createTimelineEntry: "Buat entri garis masa",
      biomarkerHighlights: "Sorotan makmal",
      biomarkerHighlightsDescription:
        "Keputusan makmal terkini anda dan pandangan berkuasa AI.",
      trackedBiomarker: "biomarker yang dijejaki",
      trackedBiomarkers: "biomarker yang dijejaki",
      flaggedValue: "nilai yang ditandakan",
      flaggedValues: "nilai yang ditandakan",
      trackFirstBiomarker: "Jejaki keputusan makmal pertama anda",
      trackFirstBiomarkerDescription:
        "Rekod yang anda tambah sekarang akan mengisi data makmal di sini secara automatik. Catat bacaan secara manual jika anda ingin merekodkan sesuatu yang belum ada dalam carta anda.",
      logBiomarker: "Catat keputusan makmal",
      baselineLabsTip:
        "Bawa keputusan makmal asas dalam 90 hari lepas—Polaris akan terus menyerlahkan nilai yang di luar julat.",
      observed: "Diperhatikan",
      range: "Julat",
      selfReportedNotes: "Catatan simptom",
      selfReportedNotesDescription: "Entri gejala dan nota terkini anda.",
      entryLogged: "entri dicatat",
      entriesLogged: "entri dicatat",
      categoryTracked: "kategori dijejaki",
      categoriesTracked: "kategori dijejaki",
      highSeverityNote: "nota keterukan tinggi",
      highSeverityNotes: "nota keterukan tinggi",
      captureHowYouFeel: "Catat perasaan anda",
      captureHowYouFeelDescription:
        "Nota harian ringkas membantu pasukan penjagaan anda melihat apa yang berkesan. Mulakan dengan gejala, emosi atau kesan ubat.",
      addSelfReport: "Tambah laporan kendiri",
      sharingPatternTip:
        "Ingin berkongsi corak dengan pasukan penjaga anda? Tandakan nota anda supaya mereka menerima kemas kini dalam taklimat mereka.",
      symptom: "Gejala:",
      unableToLoadDashboard: "Gagal memuatkan laman utama",
      unableToLoadDashboardDescription:
        "Sila muat semula halaman atau cuba lagi sebentar lagi.",
      workflowIllustrations: {
        title: "Perjalanan Polaris anda",
        description:
          "Tukar rekod perubatan mentah kepada garis masa berstruktur, laman utama biomarker dan panduan klinikal yang jelas dalam tiga langkah mudah.",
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
              "Panduan menyeluruh gaya NCCN/ESMO merumuskan perkara yang relevan untuk anda, menunjukkan apa yang masih tertangguh dan membantu anda bersedia untuk perbincangan bermaklumat.",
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
                "Gabungkan rekod Polaris anda ke dalam ringkasan sedia klinikal yang menyerlahkan biomarker utama, soalan dan susulan yang dicadangkan.",
              tag: "Semakan penjagaan",
              highlights: ["Ringkasan lawatan", "Soalan pakar"],
            },
            deepSearch: {
              title: "Ruang kerja Carian Mendalam",
              description:
                "Ajukan soalan kompleks merentas dokumen, penyelidikan terkini dan set data rujukan—Polaris memetik setiap jawapan yang diberi.",
              tag: "Penyelidikan",
              highlights: ["Jawapan rentas dokumen", "Wawasan tersimpan"],
            },
            trialMatching: {
              title: "Padanan ujian klinikal",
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
      title: "Laman Utama Pasukan Penjaga",
      metaTitle: "Laman Utama Pasukan Penjaga",
      nameFallback: "Ahli Pasukan Penjaga",
      breadcrumb: "Utama",
      goToQueue: "Buka Baris Gilir",
      myPatients: "Pesakit Saya",
      welcomeBack: "Selamat kembali, {name}!",
      supportingPatient: "Anda menyokong {count} pesakit.",
      supportingPatients: "Anda menyokong {count} pesakit.",
      description:
        "Ini ruang anda untuk mengurus jemputan, menyemak kemas kini, dan berkomunikasi dengan selamat.",
      professionalMembership: {
        title: "Keahlian",
        enabledBadge: "Profesional",
        disabledBadge: "Standard",
        enabledDescription:
          "Keahlian profesional aktif. Anda boleh mengakses Penjana Input Klinikal HIS/EMR dan alat Pendidikan Pesakit daripada papan pemuka ini.",
        disabledDescription: "Keahlian profesional belum aktif pada akaun ini.",
      },
      uploadLinks: {
        title: "Pautan muat naik pesakit",
        description:
          "Kongsi pautan sekali guna supaya pesakit ini boleh memuat naik rekod tanpa log masuk. Pautan ini tamat tempoh dalam masa 24 jam.",
        createButton: "Cipta pautan muat naik",
        creating: "Mencipta…",
        activeBadge: "Aktif",
        revokedBadge: "Tidak tersedia",
        copyButton: "Salin pautan",
        revokeButton: "Batalkan pautan",
        revoking: "Membatalkan…",
        empty: "Tiada pautan muat naik telah dicipta untuk pesakit ini.",
        activeDescription:
          "Sesiapa sahaja yang mempunyai URL ini boleh membuat satu penyerahan muat naik untuk pesakit terurus ini sebelum pautan tamat tempoh.",
        revokedDescription:
          "Pautan ini telah tamat tempoh, telah digunakan, atau telah dibatalkan. Cipta pautan baharu apabila muat naik diperlukan lagi.",
        agreementAcceptedTemplate: "Perjanjian diterima {date}",
        lastUsedTemplate: "Kali terakhir digunakan {date}",
        neverUsed: "Belum digunakan lagi",
        toasts: {
          created: "Pautan muat naik sedia digunakan.",
          revoked: "Pautan muat naik dibatalkan.",
          copied: "Pautan muat naik disalin.",
          copyFailed:
            "Kami tidak dapat menyalin pautan. Pilih dan salin pautan secara manual.",
          failed: "Tindakan pautan muat naik gagal.",
        },
      },
      professionalTools: {
        title: "Alat profesional",
        badge: "Profesional",
        description:
          "Lancarkan laporan untuk pakar klinikal bagi pesakit proksi terus dari papan pemuka anda.",
        hisExportTitle: "Penjana Input Klinikal HIS/EMR",
        hisExportDescription:
          "Jana input klinikal berstruktur dan nota naratif yang sesuai untuk sistem perubatan.",
        patientEducationTitle: "Laporan Pendidikan Pesakit",
        patientEducationDescription:
          "Cipta bahan pendidikan berbahasa mudah untuk dibawa pulang oleh pesakit dan keluarga.",
        launchTitle: "Lancarkan untuk pesakit proksi",
        launchLabel: "Buka Teroka {name}",
        patientNameFallback: "pesakit proksi",
        noProxyPatients:
          "Cipta pesakit proksi untuk membuka alat ini dalam ruang kerja khusus pesakit.",
      },
      activePatients: "Pesakit aktif",
      secureAccess: "Anda mempunyai akses selamat",
      pendingInvitations: "Jemputan belum selesai",
      waitingResponse: "Menunggu jawapan anda",
      unreadThreads: "Utas yang belum dibaca",
      newMessages: "Mesej baharu untuk disemak",
      activePatientsCount: "Pesakit aktif ({count})",
      secureAccessDescription:
        "Anda mempunyai akses selamat kepada pesakit berikut.",
      readyToSupport: "Sedia untuk menyokong",
      readyToSupportDescription:
        "Sebaik sahaja pesakit menerima jemputan anda untuk menyertai pasukan penjagaan mereka, mereka akan muncul di sini.",
      pendingInvitationsCount: "Jemputan belum selesai ({count})",
      acceptInvitations:
        "Terima jemputan ini untuk mula bekerjasama dalam perjalanan kesihatan mereka.",
      allCaughtUp: "Semua sudah dikemas kini",
      noPendingInvitations: "Tiada jemputan tertangguh buat masa ini.",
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
      priorityInbox: {
        title: "Peti Masuk Keutamaan",
        description: "Item mendesak yang memerlukan perhatian segera.",
        viewAll: "Lihat baris gilir penuh",
      },
      upcomingTasks: {
        title: "Tugasan Akan Datang",
        description: "Tugasan berjadual dan tarikh akhir untuk pesakit anda.",
        empty: "Tiada tugasan akan datang.",
        dueToday: "Tamat hari ini",
        overdueLabel: "Tugasan Terlewat",
      },
      quickActions: {
        openQueue: "Buka Baris Gilir",
        newMessage: "Mesej Baharu",
        viewPatients: "Lihat Pesakit",
      },
      creditsCard: {
        title: "Kredit",
        unavailable: "Kredit tidak tersedia",
        cta: "Beli kredit",
        analysesRemaining: {
          singular: "analisis berbaki",
          pluralTemplate: "analisis berbaki",
        },
        balance: "Baki",
        freeTrial: "Percubaan percuma",
        used: "Digunakan",
        freeTrialProgress:
          "{remaining} daripada {total} kredit percuma berbaki",
      },
      proxy: {
        sectionTitle: "Pesakit yang diuruskan",
        createButton: "Cipta pesakit yang diuruskan",
        createTitle: "Cipta pesakit yang diuruskan",
        createDescription:
          "Cipta akaun pesakit yang anda uruskan bagi pihak mereka.",
        creating: "Mencipta…",
        nameLabel: "Nama penuh",
        dateOfBirthLabel: "Tarikh lahir",
        primaryDiagnosisLabel: "Diagnosis utama",
        diagnosisStageLabel: "Tahap diagnosis",
        namePlaceholder: "Nama penuh",
        diagnosisPlaceholder: "cth., Kanser Payudara",
        stagePlaceholder: "cth., Tahap II",
        emptyState:
          "Tiada pesakit proksi lagi. Cipta satu untuk mengurus rekod pesakit bagi pihak mereka.",
        managingBanner: "Menguruskan bagi pihak {patientName}",
        scopeDescription:
          "Rekod, tugasan dan aliran kerja yang diluluskan tersedia. Pemesejan dan persetujuan penyelidikan tidak tersedia.",
        backToOverview: "Kembali ke gambaran keseluruhan",
        deleteConfirm:
          "Adakah anda pasti mahu memadam pesakit proksi ini? Data mereka tidak lagi dapat diakses.",
        deleteButton: "Padam Pesakit Proksi",
        settings: "Buka papan pemuka",
        settingsTitle: "Tetapan Pesakit",
        maxReached: "Anda telah mencapai had maksimum {max} pesakit proksi.",
      },
      recentActivity: "Aktiviti Terkini",
    },
    billing: {
      breadcrumb: "Bil",
      pageTitle: "Bil & Kredit",
      pageDescription: "Urus kredit anda dan lihat sejarah transaksi",
      stripeProduct: {
        name: "Kredit Analisis",
        descriptionTemplate:
          "Kredit untuk perkhidmatan analisis berkuasa AI. {creditsPerAnalysis} kredit = 1 analisis.",
      },
      apiErrors: {
        paymentNotConfigured: "Pemprosesan pembayaran tidak dikonfigurasi",
        invalidJsonBody: "Badan JSON tidak sah",
        invalidCreditsTemplate:
          "Kredit mestilah integer lebih besar atau sama dengan {minCredits}",
        checkoutFailed: "Gagal membuat daftar keluar",
      },
      balance: {
        title: "Baki kredit",
        subtitle: "Gunakan kredit untuk menjalankan analisis berkuasa AI",
        availableLabel: "kredit tersedia",
        readyToUseTemplate: {
          singular: "1 kredit sedia digunakan",
          pluralTemplate: "{count} kredit sedia digunakan",
        },
        reservedSuffixTemplate:
          ", serta {count} dikhaskan untuk kerja sedang berjalan",
        freeTrialRunsTemplate: {
          singular: "1 kredit percuma berbaki",
          pluralTemplate: "{count} kredit percuma berbaki",
        },
        freeTrialCreditsTemplate: {
          singular: "1 kredit percubaan percuma tersedia",
          pluralTemplate: "{count} kredit percubaan percuma tersedia",
        },
        lifetimePurchased: "Jumlah dibeli",
        lifetimeUsed: "Jumlah digunakan",
        purchaseCta: "Beli kredit",
        compactLabel: {
          singular: "1 kredit",
          pluralTemplate: "{count} kredit",
        },
        freeTrialBadge: {
          singular: "1 kredit percuma",
          pluralTemplate: "{count} kredit percuma",
        },
        creditDeductedToastTitle: "Kredit digunakan",
        creditDeductedToastMessage: {
          singular: "1 kredit telah ditolak",
          pluralTemplate: "{count} kredit telah ditolak",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Percubaan percuma tamat",
          insufficient: "Kredit diperlukan",
        },
        descriptions: {
          expired:
            "Anda telah menggunakan semua kredit percubaan percuma. Beli kredit untuk terus menggunakan {serviceName}.",
          insufficient:
            "Anda tidak mempunyai kredit mencukupi untuk menjalankan {serviceName}. Setiap analisis memerlukan {credits} kredit.",
        },
        serviceNameFallback: "perkhidmatan ini",
        balanceLabel: {
          singular: "1 kredit tersedia",
          pluralTemplate: "{count} kredit tersedia",
        },
        freeTrialRunsLabel: {
          singular: "1 larian percuma berbaki",
          pluralTemplate: "{count} larian percuma berbaki",
        },
        freeTrialCreditsLabel: {
          singular: "1 kredit percubaan percuma",
          pluralTemplate: "{count} kredit percubaan percuma",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Beli kredit",
          viewBilling: "Lihat bil",
        },
        banner: {
          title: "Kredit diperlukan untuk menjalankan analisis",
          purchase: "Beli",
        },
      },
      purchaseDialog: {
        title: "Beli kredit",
        descriptionTemplate:
          "{creditsPerAnalysis} kredit = 1 analisis. ${pricePerCredit} setiap kredit (${pricePerAnalysis} setiap analisis).",
        quickSelectLabel: "Pilih pantas",
        popularBadge: "Popular",
        analysisCount: {
          singular: "1 analisis",
          pluralTemplate: "{count} analisis",
        },
        customAmountLabel: "Atau masukkan jumlah tersuai",
        customAmountPlaceholder: "Minimum {minCredits} kredit",
        customAmountError:
          "Minimum pembelian ialah {minCredits} kredit (1 analisis)",
        summaryLabel: "{count} kredit",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "Beli {credits} kredit dengan ${price}",
          processing: "Sedang memproses…",
        },
        stripeNote: "Pembayaran selamat dikuasakan oleh Stripe",
      },
      pricing: {
        title: "Harga",
        description: "Harga yang mudah dan telus untuk perkhidmatan AI",
        perCredit: "Setiap kredit",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} kredit = 1 analisis (${pricePerAnalysis} setiap analisis)",
        bullets: {
          cached: "Melihat keputusan cache sentiasa percuma",
          refund: "Bayaran balik penuh jika analisis gagal",
          neverExpire: "Kredit tidak akan luput",
        },
        purchaseCta: "Beli kredit",
      },
      transactions: {
        title: "Sejarah transaksi",
        description: "Transaksi kredit terkini anda",
        empty: "Belum ada transaksi",
        headers: {
          date: "Tarikh",
          type: "Jenis",
          service: "Perkhidmatan",
          description: "Keterangan",
          amount: "Jumlah",
        },
        badgeLabels: {
          purchase: "Pembelian",
          usage: "Digunakan",
          freeTrial: "Percubaan percuma",
          refund: "Bayaran balik",
          reservation: "Dikhaskan",
          release: "Dilepaskan",
        },
        serviceLabels: {
          document_ingestion: "Muat naik & pemprosesan dokumen",
          guideline_analysis: "Analisis tafsiran garis panduan",
          guideline_recommendation: "Cadangan tafsiran garis panduan",
          second_opinion: "Pendapat kedua",
          deep_search: "Carian mendalam",
          trial_matcher: "Padanan ujian klinikal",
          molecular_tumor_board: "Tafsiran Patologi Molekul",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "Rekod saya",
      breadcrumb: "Rekod saya",
      pageTitle: "Rekod saya",
      pageDescription:
        "Muat naik dan susun rekod kesihatan anda. Polaris akan meringkaskan dan menyerlahkan butiran utama semasa ia diproses.",
      mobileSummary: {
        text: "Muat naik dan susun rekod kesihatan anda dengan ringkasan AI pantas.",
        nextStep: "Muat naik dokumen",
      },
      untitledDocument: "Dokumen tanpa tajuk",
      upload: {
        dragDrop: "Seret dan lepaskan dokumen di sini, atau ",
        browse: "pilih fail",
        acceptsTemplate:
          "Menyokong PDF, JPEG, PNG · sehingga {size}MB setiap fail",
        modes: {
          single: "Dokumen tunggal",
          multipage: "Laporan berbilang halaman",
        },
        recoveredReport: {
          title: "Laporan berbilang halaman",
          description: "Tambah foto halaman mengikut susunan.",
          addPages: "Tambah halaman",
          fallbackName: "Laporan yang dipulihkan",
          pageCountError:
            "Laporan berbilang halaman mesti mengandungi 2 hingga 15 halaman.",
          upload: "Muat naik laporan dipulihkan",
          pageLabelTemplate: "Halaman {page}",
          removePage: "Buang halaman",
          moveEarlier: "Alih lebih awal",
          moveLater: "Alih lebih lewat",
          minPagesMessage: "Tambah sekurang-kurangnya 2 halaman.",
          maxPagesMessage:
            "Sehingga 15 halaman bagi setiap laporan dipulihkan.",
          successTemplate:
            "{file} dimuat naik sebagai satu laporan dipulihkan.",
        },
        features: {
          triage: {
            title: "Triage pintar",
            description:
              "Dokumen akan dimasukkan ke dalam baris gilir pengekstrakan AI sebaik sahaja dimuat naik.",
          },
          storage: {
            title: "Penyimpanan selamat",
            description:
              "Fail disimpan dalam bucket Cloudflare yang dikonfigurasi. Pemprosesan AI pilihan hanya boleh menggunakan penyedia yang didedahkan apabila diaktifkan secara jelas.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} bukan jenis fail yang disokong.",
          tooLargeTemplate: "{file} melebihi had {size}MB.",
          successTemplate: "{file} berjaya dimuat naik.",
          unexpectedResponse: "Respons pelayan tidak dijangka.",
          unsupportedFileSignature: "Tandatangan fail tidak disokong.",
          signatureNotRecognised:
            "Tandatangan fail tidak dikenali. Muat naik fail PDF, JPEG atau PNG.",
          mimeMismatchWarningTemplate:
            "Kandungan {detectedMime} dikesan walaupun fail diisytiharkan sebagai {declaredMime}.",
          uploadFailed: "Gagal memuat naik fail. Sila cuba lagi.",
          uploadQueuedForRetry:
            "Dokumen dimuat naik, tetapi pemprosesan belum dapat bermula. Kami akan mencuba semula secara automatik.",
          paymentRequiredToast:
            "Tambah kredit untuk memuat naik dan memproses dokumen.",
          onlyPatientsCanUploadDocuments:
            "Hanya pesakit boleh memuat naik dokumen.",
          documentFileRequired: "Fail dokumen diperlukan.",
          processingStarted: "Dokumen dimuat naik. Pemprosesan telah bermula.",
          unreachable: "Tidak dapat menghubungi pelayan.",
          duplicate: {
            alreadyUploadedToast: "Fail ini telah dimuat naik.",
            alreadyUploadedInline: "Sudah dimuat naik.",
            viewDocument: "Lihat dokumen",
          },
        },
      },
      detail: {
        metaTitle: "Dokumen",
        metaTitleDocument: "Dokumen",
        breadcrumb: "Rekod saya",
        breadcrumbDocument: "Butiran dokumen",
        backToDocuments: "Kembali ke dokumen",
        document: "Dokumen",
        documentDetail: "Butiran dokumen",
        uploaded: "Dimuat naik",
        updatedTemplate: "Dikemas kini {relative}",
        source: "Sumber",
        notSummarized:
          "Dokumen ini masih sedang diproses. Ringkasan AI akan dipaparkan di sini sebaik sahaja ia siap.",
        tokensProcessed: "{count} token diproses",
        highlightedFindings: "Penemuan diserlahkan",
        fullText: "Teks penuh",
        clinicalNotes: "Nota klinikal",
        original: "Asal",
        inlineViewer: "Paparan terus",
        structuredTextNotAvailable:
          "Teks berstruktur belum tersedia untuk dokumen ini. Cuba proses semula selepas OCR selesai.",
        reviewTab: "Semakan",
        reviewInstructions:
          "Sunting ringkasan Markdown di bawah. Perubahan anda akan menggantikan output AI pada tab Teks penuh.",
        reviewPlaceholder:
          "Tambah Markdown yang telah dikemas kini supaya mudah dibaca oleh pesakit dan pembantu.",
        tabs: {
          summary: "Ringkasan",
          fullText: "Teks penuh",
          original: "Asal",
          review: "Semakan",
        },
        validation: {
          addMarkdownBeforeSave:
            "Tambahkan kandungan Markdown sebelum menyimpan.",
          addMarkdownBeforeReview:
            "Tambahkan kandungan Markdown sebelum menandakan sebagai disemak.",
        },
        actionMessages: {
          missingDocumentReference: "Rujukan dokumen tiada.",
          retryQueued: "Cuba semula telah diletakkan dalam giliran.",
          invalidPriority: "Keutamaan tidak sah.",
          priorityUpdatedTemplate: "Keutamaan dikemas kini kepada {priority}.",
          priorityAlreadySetTemplate:
            "Dokumen sudah ditetapkan kepada keutamaan {priority}.",
          noteRequired: "Nota diperlukan.",
          annotationAdded: "Nota ditambah.",
          invalidAnnotationPayload: "Muatan anotasi tidak sah.",
          unsupportedAction: "Tindakan tidak disokong.",
          requestFailed: "Permintaan gagal. Sila cuba lagi.",
          onlyPatientsCanManageDocuments:
            "Hanya pesakit boleh mengurus dokumen.",
          documentDetailsUpdated: "Butiran dokumen dikemas kini.",
          documentRemoved: "Dokumen dibuang.",
          onlyPatientsCanEditDocuments: "Hanya pesakit boleh mengedit dokumen.",
          markdownContentRequired: "Kandungan Markdown diperlukan.",
          documentMarkdownUpdated: "Markdown dokumen dikemas kini.",
          onlyPatientsCanReprocessDocuments:
            "Hanya pesakit boleh memproses semula dokumen.",
          documentReprocessingRequested: "Pemprosesan semula dokumen diminta.",
          documentNotFound: "Dokumen tidak ditemui.",
          documentDataUnavailable: "Data dokumen tidak tersedia.",
          documentQueueNotConfigured:
            "Baris gilir dokumen tidak dikonfigurasi. Sila hubungi sokongan.",
          documentTypeCannotBeReprocessedAutomatically:
            "Jenis dokumen ini tidak boleh diproses semula secara automatik.",
          noMetadataChangesDetected: "Tiada perubahan metadata dikesan.",
          documentNotProcessedYet:
            "Dokumen belum diproses lagi. Sila cuba semula kemudian.",
          structuredDataUpdateFailed:
            "Markdown anda telah disimpan, tetapi kami tidak dapat mengemas kini data berstruktur. Sila cuba lagi.",
          unsupportedExportFormat: "Format eksport tidak disokong.",
        },
        status: {
          saving: "Menyimpan…",
          notReviewed: "Belum disemak",
          reviewedByCareTeam: " · Disemak oleh pasukan penjagaan",
          reviewedTemplate: "Disemak {relative}{reviewer}",
        },
        processing: {
          completed: "Selesai",
          failed: "Gagal",
          canceled: "Dibatalkan",
          manualReview: "Semakan manual",
          queued: "Dalam barisan",
          steps: {
            contentIngestion: "Pengambilan kandungan…",
            geminiExtraction: "Pengekstrakan AI…",
            structuredExtraction: "Pengekstrakan berstruktur…",
            entityPersistence: "Penyimpanan entiti…",
            processing: "Memproses…",
          },
        },
        markAsReviewed: "Tandakan sebagai disemak",
        saveChanges: "Simpan perubahan",
        reviewOptionalLabel: "Langkah pilihan",
        notReviewedYet: "Belum disemak.",
        reviewStatusNotReviewed: "Belum disemak",
        reviewedByCareTeam: "Disemak oleh pasukan penjagaan",
        reprocessWithGemini: "Proses semula dengan AI",
        reprocessing: "Sedang memproses semula…",
        extractionDetails: "Butiran pengekstrakan",
        extractionModelLabel: "Model",
        extractionLatencyLabel: "Kelewatan",
        extractionFileSizeLabel: "Saiz fail",
        extractionStrategyLabel: "Strategi",
        extractionReviewedLabel: "Status semakan",
        manualReviewLabel: "Semakan manual",
        geminiPdfLabel: "PDF AI",
        geminiImageLabel: "Imej AI",
        downloadOriginal: "Muat turun fail asal",
        addNotePlaceholder: "Tambah nota atau pemerhatian…",
        contextOptional: "Konteks (pilihan)",
        useSelectedText: "Gunakan teks yang dipilih",
        pasteExcerptPlaceholder:
          "Tampal petikan yang relevan, atau biarkan Polaris ambil sorotan untuk anda.",
        maxCharacters:
          "Maksimum 500 aksara. Pilihan disimpan bersama nota anda.",
        saving: "Menyimpan…",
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
        downloadOriginalButton: "Muat turun fail asal",
        openInNewTab: "Buka dalam tab baharu",
        documentDetails: "Butiran dokumen",
        titleLabel: "Tajuk",
        titlePlaceholder: "cth. laporan MRI",
        documentTypeLabel: "Jenis dokumen",
        documentTypePlaceholder: "Keputusan makmal, pengimejan, rujukan…",
        retryIngestion: "Cuba semula pemprosesan",
        jobStatus: {
          completed: "Selesai",
          failed: "Gagal",
          canceled: "Dibatalkan",
          needsManualReview: "Perlu semakan manual",
          queued: "Dalam barisan",
          processing: "Memproses…",
          contentIngestion: "Pemprosesan Kandungan…",
          geminiExtraction: "Pengekstrakan AI…",
          structuredExtraction: "Pengekstrakan berstruktur…",
          entityPersistence: "Penyimpanan Entiti…",
        },
        requeuing: "Memasukkan semula ke baris gilir…",
        retryIngestionDescription:
          "Hantar semula dokumen ini ke baris gilir pemprosesan. Gunakan jika pemprosesan tersekat atau baru sahaja gagal.",
        returnToStandardPriority: "Kembali ke keutamaan biasa",
        escalateToHighPriority: "Naikkan ke keutamaan tinggi",
        standardPriorityDescription:
          "Keutamaan biasa menghalakan dokumen melalui barisan biasa.",
        highPriorityDescription:
          "Keutamaan tinggi memindahkan dokumen ke barisan pantas.",
        updating: "Mengemas kini…",
        dangerZone: "Zon bahaya",
        dangerZoneDescription:
          "Memadam akan membuang dokumen ini dan semua pandangan yang berkaitan.",
        deleteDocument: "Padam dokumen",
        deleteDocumentTitle: "Padam dokumen ini?",
        deleteDocumentDescription:
          "Tindakan ini tidak boleh dibuat asal. Fail asal, anotasi, dan pandangan AI akan dialih keluar.",
        cancel: "Batal",
        delete: "Padam",
        deleting: "Memadam…",
        aiInsight: "Pandangan AI",
        summariesGenerated:
          "Ringkasan yang dijana daripada kandungan dokumen yang diperkaya.",
        notProcessed: "Dokumen ini belum diproses oleh pembantu AI lagi.",
        tokensProcessedLabel: "Token diproses: {count}",
        processingHistory: "Sejarah pemprosesan",
        queueAttempts:
          "Percubaan barisan, percubaan semula, dan maklumat ralat.",
        noJobs: "Belum ada kerja yang direkodkan untuk dokumen ini.",
        queued: "Dalam barisan",
        statusLabel: "Status",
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
          documentDate: "Tarikh",
          documentDateMissing: "Tetapkan tarikh",
          documentDateAwaitingExtraction: "Menunggu pengekstrakan",
          documentDateTooltip: "Klik untuk mengedit tarikh dokumen",
          documentDateUpdated: "Tarikh dokumen dikemas kini.",
          queueStatus: "Status baris gilir",
          summary: "Ringkasan",
          viewSummaryAriaTemplate: "Lihat ringkasan untuk {title}",
          aiStatus: "Status AI",
          queueStatusNoJobs: "Tiada kerja tertunda",
          queueStatusWaitingTemplate: "Menunggu analisis sejak {time}",
          queueStatusNotAvailable: "tiada",
          summaryAwaiting: "Menunggu pandangan AI",
          aiInsight: "Pandangan AI",
          documentUntitled: "Dokumen tanpa tajuk",
          documentUnknownType: "Jenis tidak diketahui",
          mobileViewDetails: "Lihat butiran",
          mobileDownload: "Muat turun",
          mobileShowingTemplate: "Menunjukkan {count} dokumen",
        },
        empty: {
          message:
            "Tiada dokumen yang sepadan dengan penapis semasa. Cuba pilih status lain.",
        },
        recoveredReport: {
          pageCountTemplate: "{count} halaman dipulihkan",
        },
        rowActions: {
          ariaLabel: "Buka tindakan dokumen",
          viewDetails: "Lihat butiran",
          downloadOriginal: "Muat turun fail asal",
          delete: "Padam",
          confirmTitle: "Padam dokumen?",
          confirmDescription:
            "Tindakan ini akan memadam dokumen dan semua data berkaitan, termasuk peristiwa garis masa, biomarker, pandangan AI, anotasi dan ringkasan yang disimpan. Tindakan ini tidak boleh dibuat asal.",
          confirmCancel: "Batal",
          confirmDelete: "Padam",
          confirmDeleting: "Memadam…",
          toastDeleted: "Dokumen telah dipadam.",
        },
        actions: {
          loadMore: "Muatkan lebih banyak dokumen",
          loadingMore: "Memuat…",
        },
      },
    },
    assistant: {
      metaTitle: "Ruang Kerja Pembantu",
      threadFallbackTitle: "Perbualan tanpa tajuk",
      sessionFromTemplate: "Sesi dari {started}",
      actions: {
        missingSessionId: "ID sesi tiada",
        unsupportedAction: "Tindakan tidak disokong",
      },
      apiErrors: {
        invalidRequestBody: "Badan permintaan tidak sah",
        missingMessages: "Mesej tiada",
        missingSessionId: "ID sesi tiada",
        sessionNotFoundOrArchived: "Sesi tidak ditemui atau diarkibkan",
        emptyPrompt: "Gesaan kosong",
        failedToProcessRequest: "Gagal memproses permintaan sembang",
      },
      breadcrumb: "Pembantu",
      heroTitle: "Ruang kerja pembantu AI",
      heroDescription:
        "Teruskan perbualan, gunakan gesaan pantas, dan lihat respons AI masa nyata dengan konteks yang pintar.",
      sidebar: {
        title: "Perbualan",
        description: "Kembali ke utas sebelumnya atau mulakan yang baharu.",
        newChatAria: "Mulakan sembang baharu",
        empty:
          "Tiada perbualan lagi. Mulakan sembang baharu untuk memulakan perjalanan berkuasa AI anda.",
      },
      header: {
        newConversation: "Perbualan baharu",
        updatedAgo: "Dikemas kini {distance}",
        readyFirstMessage: "Sedia untuk mesej pertama anda",
        messagesCount: "{count} mesej",
      },
      input: {
        placeholder:
          "Tanya pembantu untuk ringkasan, langkah seterusnya, atau susulan…",
      },
      reliability: {
        inputLabel: "Hantar mesej kepada pembantu kesihatan AI",
        retry: "Cuba lagi",
        stop: "Hentikan",
        incompleteResponse:
          "Respons terganggu dan mungkin tidak lengkap. Semak dengan teliti atau cuba lagi.",
        safetyNotice:
          "Polaris ialah pembantu AI, bukan pengamal klinikal, dan sembang ini tidak dipantau. Jangan gunakannya untuk kecemasan. Jika ini mungkin kecemasan, hubungi perkhidmatan kecemasan tempatan sekarang.",
      },
      toasts: {
        sendFailed: "Gagal menghantar mesej. Sila cuba lagi.",
        selectConversation: "Pilih perbualan sebelum menghantar mesej.",
        waitStreaming: "Sila tunggu sehingga respons selesai dijana.",
      },
      stats: {
        online: "Dalam talian & sedia",
        idle: "Melahu",
        prompts: "Gesaan",
        responses: "Respons",
        thisWeek: "minggu ini",
        flagged: "Ditandakan",
        biomarkers: "biomarker",
        latestDoc: "Dokumen terkini:",
        untitled: "Tanpa tajuk",
        nextEvent: "Acara seterusnya:",
        onDate: "pada",
      },
      empty: {
        title: "Mulakan perbualan anda",
        description:
          "Tanya tentang dokumen anda, bersedia untuk lawatan akan datang, atau minta ringkasan untuk dikongsi dengan pasukan penjaga. Pembantu AI anda di sini untuk membantu, langkah demi langkah.",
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
      pageTitle: "Pemesejan Selamat",
      pageDescriptionPatient:
        "Berhubung secara selamat dengan pasukan penjaga anda.",
      pageDescriptionCaregiver: "Berhubung secara selamat dengan pesakit anda.",
      threadsTitle: "Perbualan",
      tabs: {
        all: "Semua",
        archived: "Diarkibkan",
      },
      search: {
        placeholder: "Cari perbualan…",
        noMatches: "Tiada padanan ditemui",
        noConversations: "Tiada perbualan lagi",
      },
      dateSeparator: {
        today: "Hari ini",
        yesterday: "Semalam",
      },
      newMessagesDivider: "Mesej baharu",
      actions: {
        messageActions: "Tindakan mesej",
        copy: "Salin teks",
        delete: "Padam mesej",
        deleteConfirm: "Adakah anda pasti mahu memadamkan mesej ini?",
      },
      dropdown: {
        viewProfile: "Lihat Profil",
        archiveThread: "Arkibkan Perbualan",
        blockUser: "Sekat Pengguna",
      },
      archive: {
        button: "Arkib",
        unarchive: "Nyaharkib",
        showArchived: "Tunjukkan arkib",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "Menghampiri had aksara",
        attachFile: "Lampirkan fail",
        attachFileComingSoon: "Lampirkan fail (Akan datang)",
      },
      emptyThreads: {
        title: "Tiada perbualan lagi",
        descriptionPatient:
          "Mulakan dengan menjemput ahli pasukan penjaga ke rangkaian penjagaan anda.",
        descriptionCaregiver:
          "Tunggu pesakit menjemput anda ke pasukan penjaga mereka.",
      },
      selectThread: {
        title: "Pilih perbualan",
        description: "Pilih perbualan daripada senarai untuk melihat mesej.",
      },
      threadItem: {
        noMessages: "Tiada mesej lagi",
      },
      threadEmptyState: {
        title: "Mulakan perbualan",
        description: "Hantar mesej pertama untuk bermula.",
      },
      statusLabels: {
        sending: "Menghantar",
        sent: "Dihantar",
        delivered: "Diterima",
        read: "Dibaca",
      },
      statusAriaTemplate: "Mesej {status}",
      input: {
        label: "Taip mesej anda",
        placeholder: "Taip mesej anda… (Cmd/Ctrl + Enter untuk hantar)",
        shortcutHint: "Tekan Cmd/Ctrl + Enter untuk hantar",
        sendAria: "Hantar mesej",
      },
      toasts: {
        sent: "Mesej dihantar",
        sentLive: "Mesej berjaya dihantar",
        sendFailed: "Gagal menghantar mesej",
        deleted: "Mesej dipadam",
        archived: "Perbualan diarkibkan",
        unarchived: "Perbualan dinyaharkibkan",
        copied: "Mesej disalin",
      },
      apiErrors: {
        failedToGetThread: "Gagal mendapatkan utas.",
        failedToGetMessages: "Gagal mendapatkan mesej.",
        failedToGetThreads: "Gagal mendapatkan utas.",
        threadIdAndContentRequired: "ID utas dan kandungan diperlukan.",
        contentRequired: "Mesej tidak boleh kosong.",
        contentTooLong: "Mesej terlalu panjang (maksimum 10,000 aksara).",
        threadIdRequired: "ID utas diperlukan.",
        messageIdRequired: "ID mesej diperlukan.",
        invalidAction: "Tindakan tidak sah.",
        failedToSendMessage: "Gagal menghantar mesej.",
        failedToMarkRead: "Gagal menanda mesej sebagai dibaca.",
        failedToArchiveThread: "Gagal mengarkibkan utas.",
        failedToDeleteMessage: "Gagal memadam mesej.",
      },
    },
    caregivers: {
      metaTitle: "Rangkaian penjagaan saya",
      breadcrumb: "Rangkaian penjagaan",
      patientNameFallback: "Pesakit",
      actions: {
        inviteErrorRole: "Hanya pesakit boleh menjemput ahli pasukan penjaga.",
        emailRequired: "E-mel diperlukan.",
        maxInvitesError:
          "Anda telah mencapai had maksimum jemputan tertunda (10). Sila tunggu jemputan sedia ada diterima atau batalkan sebelum menghantar lagi.",
        inviteErrorGeneric: "Tidak dapat menghantar jemputan.",
        invalidRequest: "Permintaan tidak sah.",
        updateError: "Tidak dapat mengemas kini kebenaran pasukan penjaga.",
        revokeError: "Tidak dapat membatalkan akses.",
        respondErrorRole:
          "Hanya pesakit boleh menyelesaikan permintaan pengurusan akses.",
        respondErrorGeneric: "Tidak dapat mengemas kini permintaan akses ini.",
        resendErrorRole: "Hanya pesakit boleh menghantar semula jemputan.",
        resendErrorGeneric: "Tidak dapat menghantar semula jemputan.",
        unsupportedAction: "Tindakan tidak disokong.",
        successInvite: "Jemputan dihantar",
        successAccessRevoked: "Akses dibatalkan",
        successPermissionsUpdated: "Kebenaran pasukan penjaga dikemas kini",
        successRequestUpdated: "Permintaan akses dikemas kini.",
        successResend: "Jemputan berjaya dihantar semula",
        newRequestToast: "Permintaan urus akses diterima",
        newRequestDesc: "Semak dan balas di bawah.",
      },
      apiErrors: {
        acceptRoleRequired:
          "Hanya ahli pasukan penjaga boleh menerima jemputan.",
        relationshipIdRequired: "ID hubungan diperlukan.",
        acceptFailed: "Gagal menerima jemputan.",
        revokeFailed: "Gagal menarik balik akses.",
      },
      pageTitle: "Pasukan sokongan saya",
      pageDescriptionTemplate:
        "{name}, jemput ahli keluarga atau rakan untuk membantu anda kekal teratur. Anda mengawal apa yang boleh mereka lihat dan boleh membatalkan akses pada bila-bila masa.",
      invite: {
        title: "Jemput seseorang",
        description:
          "Hantar e-mel jemputan. Mereka perlu mencipta akaun atau log masuk untuk menerimanya.",
        form: {
          emailLabel: "E-mel",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Hubungan (pilihan)",
          relationshipPlaceholder: "Ibu, pasangan, rakan…",
          sendButton: "Hantar jemputan",
        },
        validation: {
          alreadyInvited:
            "Orang ini sudah mempunyai jemputan yang belum diterima.",
          alreadyMember: "Orang ini sudah menjadi ahli pasukan penjaga anda.",
        },
      },
      empty: {
        title: "Tiada ahli pasukan penjaga lagi",
        description:
          "Jemput seseorang untuk menyokong anda dengan berkongsi data kesihatan anda dengan selamat.",
      },
      active: {
        title: "Penjaga aktif ({count})",
        description:
          "Ahli pasukan penjaga ini telah menerima dan boleh mengakses data anda.",
      },
      pending: {
        title: "Jemputan belum selesai ({count})",
        description: "Menunggu ahli pasukan penjaga menerima jemputan mereka.",
      },
      revoked: {
        title: "Akses dibatalkan ({count})",
        description: "Ahli pasukan penjaga ini tidak lagi mempunyai akses.",
      },
      activity: {
        title: "Aktiviti pasukan penjaga",
        emptyMessage: "Penjaga anda belum mengakses ruang kerja anda lagi.",
      },
      manageRequests: {
        title: "Urus permintaan akses",
        description:
          "Ahli pasukan penjaga boleh meminta kebenaran tahap urus daripada ruang kerja Sokongan. Luluskan atau tolak permintaan tersebut di bawah.",
        caregiverNameFallback: "Ahli Pasukan Penjaga",
        emailPending: "E-mel tertunda",
        requestedTemplate: "Diminta {time}",
        pendingReview: "Menunggu semakan",
        actions: {
          grant: "Berikan akses urus",
          deny: "Tolak permintaan",
        },
      },
      card: {
        access: {
          canEditTitle: "Boleh sunting data",
          canEditDescription:
            "Ahli ini boleh menambah atau mengemas kini data anda.",
          viewOnlyTitle: "Akses lihat sahaja",
          viewOnlyDescription:
            "Ahli ini boleh melihat kemas kini tetapi tidak boleh menyuntingnya.",
          editToggleLabel: "Akses suntingan",
          editToggleAriaEnable: "Dayakan hak suntingan untuk {name}",
          editToggleAriaDisable: "Lumpuhkan hak suntingan untuk {name}",
        },
        meta: {
          invited: "Dijemput {time}",
          accepted: "Diterima {time}",
          revoked: "Dibatalkan {time}",
        },
        invitationExpiry: {
          expiredTemplate: "Jemputan tamat tempoh {time}",
          expiresTemplate: "Jemputan akan tamat tempoh {time}",
        },
        actions: {
          resendInvitation: "Hantar semula jemputan",
          cancelInvitation: "Batalkan jemputan",
        },
        dialogs: {
          cancelInvitation: {
            title: "Batalkan jemputan?",
            descriptionTemplate:
              "Adakah anda pasti mahu membatalkan jemputan untuk {name}? Mereka tidak lagi boleh menerima jemputan ini.",
            cancel: "Kekalkan jemputan",
            confirm: "Ya, batalkan jemputan",
          },
          revokeAccess: {
            title: "Tarik balik akses?",
            descriptionTemplate:
              "Adakah anda pasti mahu menarik balik akses untuk {name}? Mereka akan serta-merta kehilangan akses kepada maklumat kesihatan anda.",
            cancel: "Kekalkan akses",
            confirm: "Ya, tarik balik akses",
          },
        },
        permissionsSheet: {
          title: "Kebenaran",
          viewDetailsAria: "Lihat butiran kebenaran",
          descriptionTemplate: "Tahap akses: {level}",
          whatTheyCanDo: "Apa yang mereka boleh lakukan",
          levels: {
            manage: "Urus",
            view: "Lihat sahaja",
          },
          items: {
            viewDocuments: {
              label: "Lihat dokumen",
              description: "Boleh melihat dokumen yang dimuat naik",
            },
            uploadDocuments: {
              label: "Muat naik dokumen",
              description: "Boleh memuat naik dokumen baharu",
            },
            readMessages: {
              label: "Baca mesej",
              description: "Boleh melihat utas mesej",
            },
            sendMessages: {
              label: "Hantar mesej",
              description:
                "Boleh menghantar mesej kepada anda dan pasukan anda",
            },
            viewTasks: {
              label: "Lihat tugas",
              description: "Boleh melihat senarai tugasan anda",
            },
            manageTasks: {
              label: "Urus tugas",
              description:
                "Boleh menambah, mengedit, atau menandakan tugas selesai",
            },
          },
        },
        revokeButton: "Batalkan akses",
        sendingInvitation: "Sedang menghantar jemputan…",
        pending: "belum selesai",
        status: {
          pending: "Belum selesai",
          accepted: "Diterima",
          revoked: "Dibatalkan",
        },
      },
      toasts: {
        inviteSent: "Jemputan dihantar",
        accessRevoked: "Akses dibatalkan",
        permissionsUpdated: "Kebenaran pasukan penjaga dikemas kini",
      },
    },
    patients: {
      breadcrumb: "Pesakit Saya",
      pageTitle: "Pesakit saya",
      pageDescriptionTemplate:
        "{name}, anda mempunyai akses selamat kepada data kesihatan pesakit yang telah menjemput anda. Anda boleh melihat rekod kesihatan mereka dan berkomunikasi melalui mesej selamat.",
      empty: {
        title: "Tiada pesakit lagi",
        description:
          "Tunggu pesakit menjemput anda ke pasukan penjaga mereka. Setelah mereka terima, anda akan melihat mereka di sini.",
      },
      active: {
        title: "Pesakit aktif ({count})",
        description:
          "Anda mempunyai akses kepada data kesihatan dan mesej pesakit ini.",
      },
      pending: {
        title: "Jemputan belum selesai ({count})",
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
        meta: {
          invited: "Dijemput {time}",
          accepted: "Diterima {time}",
        },
        actions: {
          viewWorkspace: "Lihat ruang kerja",
          message: "Mesej",
          acceptInvitation: "Terima jemputan",
        },
        pending: "belum selesai",
      },
      toasts: {
        invitationAccepted: "Jemputan diterima",
      },
    },
    timeline: {
      breadcrumb: "Garis Masa",
      pageTitle: "Garis masa kesihatan anda",
      mobileSummary: {
        text: "Garis masa berstruktur perjalanan kesihatan anda, diisi secara automatik daripada rekod anda.",
        nextStep: "Lihat peristiwa terkini",
      },
      pageDescription:
        "Setiap dokumen yang diproses menjadi peristiwa penting bertarikh secara automatik. Tapis, eksport, atau tambah peristiwa anda sendiri pada bila-bila masa anda memerlukan butiran lanjut.",
      dateRange: {
        all: "Sepanjang masa",
        last3m: "3 bulan terakhir",
        last6m: "6 bulan terakhir",
        last1y: "Tahun lepas",
      },
      dateAgo: {
        today: "Hari ini",
        daysAgoTemplate: "{count} hari lalu",
      },
      moreEventsTemplate: "+{count} lagi peristiwa",
      eventTypes: {
        milestone: "Tonggak penting",
        document: "Dokumen",
        biomarker: "Biopenanda",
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
      views: {
        enhanced: "Paparan Dipertingkat",
        classic: "Paparan Klasik",
      },
      showingCount: "Menunjukkan {filtered} daripada {total} peristiwa.",
      actions: {
        print: "Cetak garis masa",
        exportCsv: "Eksport CSV",
      },
      dateUnknown: "Tarikh tidak diketahui",
      uploadedDateDetailTemplate: "Dimuat naik {date}",
      empty:
        "Tiada peristiwa yang sepadan dengan penapis ini. Polaris terus menambah entri sebaik sahaja dokumen baharu selesai diproses.",
      group: {
        unscheduled: "Tidak dijadualkan",
      },
      event: {
        sourceLinked: "Sumber: dokumen berkaitan",
      },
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
      mockEvents: {
        initialConsultation: {
          title: "Konsultasi awal",
          description:
            "Temu janji pertama untuk membincangkan simptom dan sejarah perubatan",
        },
        bloodWorkResults: {
          title: "Keputusan ujian darah",
          description:
            "Kiraan darah lengkap dan panel metabolik telah disiapkan",
        },
        mriScan: {
          title: "Imbasan MRI",
          description: "MRI dilakukan untuk menilai kerosakan sendi",
        },
        treatmentPlanStarted: {
          title: "Pelan rawatan dimulakan",
          description: "Fisioterapi dan rejimen ubat dimulakan",
        },
        progressReview: {
          title: "Semakan kemajuan",
          description: "Pemeriksaan bulanan untuk memantau kemajuan rawatan",
        },
        biomarkerUpdate: {
          title: "Kemas kini biomarker",
          description: "Penanda keradangan menunjukkan penambahbaikan",
        },
        medicalDocumentUpload: {
          title: "Muat naik dokumen perubatan",
          description: "Laporan rujukan pakar dimuat naik",
        },
        medicationInteractionAlert: {
          title: "Amaran: interaksi ubat",
          description: "Interaksi berpotensi dikesan antara ubat semasa",
        },
        followUpAppointment: {
          title: "Temu janji susulan",
          description: "Semakan suku tahunan dengan doktor penjagaan primer",
        },
        newPrescription: {
          title: "Preskripsi baharu",
          description: "Preskripsi ubat dikemas kini",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "Laporan Kendiri Pesakit",
        cardDescription:
          "Lihat simptom, mood, dan pengalaman yang dilaporkan pesakit.",
        viewOnlyTitle: "Akses Lihat Sahaja",
        viewOnlyDescription:
          "Anda mempunyai akses baca sahaja kepada laporan kendiri pesakit ini. Anda tidak boleh menambah entri baharu.",
        filterLabel: "Kategori:",
        filterPlaceholder: "Tapis mengikut kategori",
        filterAll: "Semua Kategori",
        countTemplate: "{count} laporan{s} ditemui",
        fallbackTitle: "Laporan Kendiri",
        severityLabel: "Keterukan {value}",
      },
      breadcrumb: "Nota gejala",
      pageTitle: "Nota gejala",
      pageDescription:
        "Gejala harian, kemas kini kesejahteraan, dan nota pesakit.",
      safetyNotice:
        "Nota ini tidak dipantau secara berterusan oleh Polaris atau pasukan penjagaan anda. Jangan gunakannya untuk kecemasan. Jika gejala mungkin mendesak, hubungi perkhidmatan kecemasan tempatan atau pasukan onkologi bertugas sekarang.",
      assistantSummary: {
        empty:
          "Belum ada laporan kendiri. Tambahkan nota ringkas supaya pembantu boleh mengenal pasti corak untuk pasukan penjagaan anda.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " tentang {symptom}",
        dateLabelTemplate: " direkod pada {date}",
        summaryOneTemplate:
          "Terbaharu: {category}{severityLabel}{symptomLabel}{dateLabel}. Jumlah 1 nota direkodkan.",
        summaryManyTemplate:
          "Terbaharu: {category}{severityLabel}{symptomLabel}{dateLabel}. Jumlah {count} nota direkodkan.",
      },
      filter: {
        label: "Tapis laporan kendiri",
        placeholder: "Tapis mengikut kategori",
        all: "Semua kategori",
      },
      empty:
        "Tiada laporan kendiri yang tersedia untuk penapis ini. Tambah nota baharu untuk memastikan pembantu sentiasa mendapat maklumat terkini.",
      list: {
        symptom: "Gejala: {value}",
        severity: "Keterukan: {value}",
      },
      dialog: {
        trigger: "Tambah nota",
        title: "Tambah laporan kendiri",
        description:
          "Simpan nota kesihatan peribadi untuk rekod anda. Nota ini tidak dipantau secara berterusan oleh Polaris atau pasukan penjagaan anda.",
        urgent: {
          title: "Dapatkan bantuan segera sekarang",
          acknowledge: "Saya faham",
        },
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
          severityOptions: {
            none: "Tiada",
            mild: "Ringan",
            moderate: "Sederhana",
            severe: "Teruk",
            critical: "Kritikal",
          },
          notesLabel: "Nota",
          notesPlaceholder:
            "Kongsikan apa yang anda perhatikan, bagaimana perasaan anda, atau apa-apa yang perlu ditandakan.",
          saveButton: "Simpan nota",
          saving: "Menyimpan…",
          cancel: "Batal",
        },
        dictation: {
          start: "Guna mikrofon",
          startAria: "Guna mikrofon untuk mengimlak laporan kendiri",
          disclosureTitle: "Sebelum akses mikrofon",
          disclosureDescription:
            "Jika anda meneruskan, audio mikrofon distrim ke Google untuk transkripsi langsung sehingga anda berhenti atau meninggalkan halaman ini. Polaris tidak menyimpan rakaman audio. Tiada apa-apa ditambahkan pada rekod kesihatan anda sehingga anda menyemak dan menyimpan laporan kendiri.",
          disclosureContinue: "Teruskan dengan mikrofon",
          disclosureCancel: "Bukan sekarang",
          stop: "Berhenti",
          cancel: "Batalkan imlak",
          listening:
            "Sedang mendengar... bercakap secara semula jadi, kemudian berhenti untuk semakan.",
          useTranscript: "Guna transkrip",
          drafting: "Mencipta draf...",
          generated: "Dijana daripada suara. Semak sebelum menyimpan.",
          safetyReminder:
            "Nota ini menyebut simptom mendesak. Hubungi perkhidmatan kecemasan atau pasukan penjagaan anda jika ini mungkin kecemasan.",
          draftError:
            "Kami tidak dapat menstrukturkan pertuturan secara automatik. Transkrip diletakkan dalam nota untuk semakan.",
          apiErrors: {
            patientOnlyDraft: "Hanya pesakit boleh mendraf laporan kendiri.",
            patientOnlyVoice: "Hanya pesakit boleh menggunakan imlak suara.",
            methodNotAllowed: "Kaedah tidak dibenarkan.",
            transcriptRequired: "Transkrip diperlukan.",
            draftUnavailable: "Draf suara tidak dikonfigurasikan.",
            voiceUnavailable: "Imlak suara tidak dikonfigurasikan.",
            tokenUnavailable: "Token imlak suara tidak dikeluarkan.",
          },
          errors: {
            "microphone-unavailable":
              "Akses mikrofon disekat atau tidak tersedia. Anda masih boleh menaip nota.",
            "token-unavailable":
              "Imlak suara tidak tersedia buat masa ini. Anda masih boleh menaip nota.",
            "connection-failed":
              "Imlak suara terputus. Anda boleh mencuba lagi atau menaip nota.",
            "not-supported":
              "Pelayar ini tidak menyokong imlak mikrofon. Anda masih boleh menaip nota.",
          },
        },
      },
      toasts: {
        saved: "Laporan kendiri berjaya disimpan.",
        saveError: "Kami tidak dapat menyimpan nota itu. Sila cuba lagi.",
        invalid: "Semak medan yang diserlahkan dan cuba lagi.",
      },
    },
    trials: {
      breadcrumb: "Ujian klinikal",
      pageTitle: "Cari ujian klinikal",
      resultsExperience: {
        patientContextTemplate: "Keputusan untuk {patient}",
        eyebrow: "Keputusan ujian klinikal",
        title: "Calon Ujian",
        conditionTitleTemplate: "Calon Ujian {condition}",
        snapshotTemplate: "Snapshot Pesakit {id} · {date}",
        noCompletedSnapshot: "Belum ada Snapshot Pesakit yang selesai",
        reassess: "Nilai Semula Calon Ujian",
        refreshTrialResults: "Kemas Kini Keputusan Percubaan Klinikal",
        runCurrentAssessment: "Jalankan Penilaian Semasa",
        runAssessment: "Cari Calon Ujian",
        execution: {
          ...trialProgressCopy["ms"],
          waiting: "Menunggu",
          running: "Sedang berjalan",
          retrying: "Mencuba semula",
          complete: "Selesai",
          needsAttention: "Memerlukan perhatian",
          attemptTemplate: "Percubaan {attempt}",
          priorSnapshotTemplate:
            "Keputusan selesai di bawah menggunakan Snapshot Pesakit yang terdahulu dari {date} sementara rekod yang lebih baharu dinilai.",
          failedWithPrior:
            "Proses terkini tidak dapat diselesaikan. Keputusan sah yang terakhir masih tersedia.",
          failedWithoutPrior:
            "Calon Ujian tidak tersedia kerana proses ini tidak dapat diselesaikan. Anda boleh mencuba lagi.",
        },
        legacyWarning:
          "Penilaian Legasi Sejarah. Keputusan ini tidak boleh dibandingkan dengan penilaian semasa.",
        filters: {
          regionLabel: "Tapis Calon Ujian",
          search: "Cari tajuk atau pengecam NCT",
          recruitment: "Status pengambilan",
          country: "Negara atau lokasi",
          phase: "Fasa ujian",
          criterionState: "Keadaan kriteria",
          all: "Semua",
          allCriterionStates: "Semua keadaan kriteria",
          noKnownConflicts: "Tiada konflik yang diketahui",
          unresolved: "Kriteria belum selesai",
          verifiedConflicts: "Konflik Disahkan",
          countTemplate:
            "{filtered} daripada {total} Calon Ujian · {shortlisted} disenarai pendek",
          reset: "Tetapkan semula penapis",
          empty: "Tiada Calon Ujian yang sepadan dengan penapis aktif.",
          noCandidates:
            "Penilaian ini telah selesai, tetapi tiada calon ujian dikekalkan.",
          noResults: "Belum ada keputusan Calon Ujian yang selesai tersedia.",
        },
        exports: {
          label: "Eksport keputusan",
          print: "Cetak",
          pdf: "PDF",
          csv: "CSV",
          email: "E-mel senarai pendek",
          copyShortlist: "Salin senarai pendek ({count})",
          copied: "Senarai pendek disalin dengan selamat.",
          copyFailed: "Senarai pendek tidak dapat disalin.",
        },
        threeAnswer: {
          portfolioHeading: "Portfolio Semakan",
          portfolioDescription:
            "Set terhad pilihan yang berdaya maju dan berbeza secara bermakna untuk disemak terlebih dahulu.",
          completeHeading: "Set lengkap calon yang dikekalkan",
          whyHeading: "Sebab ia mungkin sesuai",
          outlookHeading: "Prospek saringan",
          siteHeading: "Pusat pengambilan peserta terdekat",
          confirmationHeading: "Perkara yang masih perlu disahkan",
          reviewDetails: "Semak butiran saringan",
          noConfirmation:
            "Tiada keperluan pengesahan penting direkodkan oleh dasar ini.",
          straightLine: "jarak garis lurus",
          siteUnavailable:
            "Maklumat jarak berdekatan yang boleh dipercayai tidak tersedia",
          sourceUpdated: "Sumber daftar dikemas kini",
          locationPrecision: "Ketepatan lokasi",
          remoteParticipation: "Penyertaan jarak jauh",
          orderingHeading: "Sebab susunan ini",
          candidateLabelTemplate: "Kedudukan {rank}: {title} ({identifier})",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "Semua prospek saringan",
          strongApparentFit: "Kelihatan sangat sepadan",
          possibleFit: "Mungkin sepadan—pengesahan diperlukan",
          knownConflict: "Konflik yang diketahui",
          maximumDistance: "Jarak maksimum ke pusat (km)",
          freshness: "Kemutakhiran daftar",
          allFreshness: "Semua status kemutakhiran",
          loadFailed:
            "Halaman calon tidak dapat dimuatkan. Cuba lagi tanpa mengubah senarai pendek anda.",
          loading: "Memuatkan calon…",
          loadMore: "Muatkan lagi",
          englishFallbackNotice:
            "Label tiga jawapan utama dan semakan automatik diterjemahkan oleh mesin untuk penilaian peringkat ujian dan belum disemak oleh pakar terjemahan klinikal.",
        },
        rankedTitle: "Calon Ujian Mengikut Kedudukan",
        rankTemplate: "Kedudukan {rank}",
        score: {
          label: "Skor Perkaitan",
          valueTemplate: "Skor Perkaitan {score}/100",
          unavailable: "Tidak tersedia dalam format penilaian ini",
          explanation:
            "Nilai susunan heuristik, bukan kebarangkalian kelayakan.",
        },
        metadata: {
          recruitmentUnavailable: "Status pengambilan tidak dilaporkan",
          phaseUnavailable: "Fasa tidak dilaporkan",
          locationUnavailable: "Lokasi tidak dilaporkan",
          reviewTierTemplate: "Tahap Semakan: {tier}",
          freshnessTemplate: "Kekinian pendaftaran: {freshness}",
          registryVersionTemplate: "Versi pendaftaran: {version}",
        },
        evidence: {
          why: "Sebab semakan pakar klinikal diperlukan",
          concern: "Kebimbangan penting",
          confirmation: "Perkara yang masih memerlukan pengesahan",
          noConflict:
            "Tiada Konflik Disahkan direkodkan; kelayakan masih belum disahkan.",
          noneRecorded:
            "Tiada yang direkodkan; ini tidak mengesahkan kelayakan.",
          inclusion: "Kriteria kemasukan",
          exclusion: "Kriteria pengecualian",
          unspecified: "Kriteria legasi (jenis tidak direkodkan)",
          inclusionCountsTemplate:
            "{met} Disokong · {notMet} Tidak disokong · {unknown} Perlu semakan",
          exclusionCountsTemplate:
            "{met} Kemungkinan pengecualian · {notMet} Diketepikan · {unknown} Perlu semakan",
          unspecifiedCountsTemplate:
            "{met} Sepadan · {notMet} Tidak sepadan · {unknown} Perlu semakan",
          inclusionNone:
            "Tiada kriteria kemasukan dinilai untuk calon ujian ini.",
          exclusionNone:
            "Tiada kriteria pengecualian dinilai untuk calon ujian ini.",
          inclusionKindUnavailable:
            "Hasil sejarah ini tidak merekodkan penemuan mana yang merupakan kriteria kemasukan. Jalankan penilaian semasa untuk mengklasifikasikannya.",
          exclusionKindUnavailable:
            "Hasil sejarah ini tidak merekodkan penemuan mana yang merupakan kriteria pengecualian. Jalankan penilaian semasa untuk mengklasifikasikannya.",
          unspecifiedNone:
            "Tiada kriteria legasi dinilai untuk calon ujian ini.",
          inclusionMet: "Disokong",
          inclusionNotMet: "Tidak disokong",
          exclusionMet: "Kemungkinan pengecualian",
          exclusionNotMet: "Diketepikan",
          needsReview: "Perlu semakan",
          reviewAllTemplate: "Semak semua penemuan {kind} ({count})",
          met: "Dipenuhi",
          notMet: "Tidak dipenuhi",
          unknown: "Tidak diketahui",
          missingTemplate: "Hilang: {items}",
          exclusionConcern:
            "Kebimbangan penting: kriteria pengecualian ini nampaknya dipenuhi dan memerlukan semakan berkelayakan.",
          inclusionConcern:
            "Kebimbangan penting: kriteria kemasukan ini nampaknya tidak dipenuhi dan memerlukan semakan berkelayakan.",
          exclusionConcernSummaryOne:
            "1 kriteria pengecualian mungkin terpakai. Semak butiran bersama pasukan ujian.",
          exclusionConcernSummaryMany:
            "{count} kriteria pengecualian mungkin terpakai. Semak butiran bersama pasukan ujian.",
          inclusionConcernSummaryOne:
            "1 kriteria kemasukan yang diperlukan mungkin tidak dipenuhi. Semak butiran bersama pasukan ujian.",
          inclusionConcernSummaryMany:
            "{count} kriteria kemasukan yang diperlukan mungkin tidak dipenuhi. Semak butiran bersama pasukan ujian.",
          exactCriterionTemplate: "Kriteria pendaftaran tepat · {criterion}",
          noPatientEvidence:
            "Bukti pesakit: tiada yang direkodkan untuk penemuan ini.",
          patientEvidenceTemplate:
            "Bukti pesakit: {value} · {verification} · {date}",
          restrictedEvidence: "Bukti pesakit: dihadkan untuk khalayak ini.",
        },
        shortlist: "Senarai pendek",
        details: {
          open: "Butiran kajian dan logistik",
          close: "Tutup butiran kajian",
          description: "Penerangan kajian",
          descriptionUnavailable:
            "Penerangan kajian tidak direkodkan dalam penilaian ini.",
          sponsor: "Penaja",
          sponsorUnavailable: "Tidak dilaporkan",
          travel: "Maklumat perjalanan",
          travelUnavailable:
            "Jarak perjalanan dan penyertaan jarak jauh tidak dilaporkan.",
          interventions: "Intervensi",
          sites: "Tapak dan kenalan",
          registry: "Metadata pendaftaran",
          contactFallback: "Kenalan pendaftaran",
        },
        latestAssessmentCard: {
          title: "Penilaian Calon Ujian",
          description:
            "Buka penilaian terkini yang disokong bukti, termasuk tahap semakan, penemuan kriteria, faktor tidak diketahui, konflik, tapak, kenalan dan eksport perbincangan. Sokongan saringan sahaja—bukan penentuan kelayakan.",
          action: "Buka penilaian terkini",
        },
      },
      assessmentPdf: {
        title: "Penilaian Calon Ujian",
        lifecycle: "Kitaran hayat:",
        snapshotDate: "Tarikh Snapshot Pesakit:",
        coverage: "Liputan sumber",
        retainedFailures: "dikekalkan; kegagalan:",
        candidates: "Calon",
        relevanceScore: "Skor Kerelevanan:",
        scoreUnavailable: "Tidak tersedia dalam format penilaian ini",
        scoreTemplate:
          "{score}/100 (heuristik; bukan kebarangkalian kelayakan)",
        freshness: "kebaharuan:",
        source: "Sumber:",
        unknowns: "Tidak diketahui:",
        conflicts: "Percanggahan yang disahkan:",
        criteria: "Bukti kriteria dan asal-usul:",
        interventions: "Intervensi:",
        sites: "Pusat:",
        history: "Sejarah semakan klinisi",
        noDispositions: "Tiada Disposisi Semakan telah direkodkan.",
        rank: "Kedudukan",
        whyRelevant: "Mengapa ujian ini mungkin relevan:",
        correctionProposed:
          "Satu pembetulan telah dicadangkan; dapatan mesin tidak boleh ubah tidak diubah.",
        noneRecorded: "tiada direkodkan",
        noneReported: "tiada dilaporkan",
        cityUnavailable: "bandar tidak tersedia",
        regionUnavailable: "wilayah tidak tersedia",
        countryUnavailable: "negara tidak tersedia",
        unavailable: "tidak tersedia",
        roleUnavailable: "peranan tidak tersedia",
        nameUnavailable: "nama tidak tersedia",
        detailsUnavailable: "butiran tidak tersedia",
        retrieved: "diperoleh",
        checked: "diperiksa",
        notIndependentlyChecked: "tidak diperiksa secara bebas",
        screeningNotice:
          "Polaris menyokong saringan dan perbincangan. Ia tidak mengesahkan kelayakan, pendaftaran, ketersediaan tapak ujian, atau liputan global yang lengkap. Tapak ujian yang bertanggungjawab dan pasukan penjagaan yang berkelayakan mesti mengesahkan pendaftaran.",
        legacyNotice:
          "Penilaian Legasi Sejarah. Ia tidak boleh dibandingkan dengan penilaian semasa dan tidak boleh dinilai semula atau digunakan sebagai hasil saringan semasa.",
      },
      mobileSummary: {
        text: "Susun kedudukan ujian klinikal semasa mengikut perkaitan heuristik dengan diagnosis dan sejarah anda.",
        nextStep: "Mulakan padanan",
      },
      pageDescriptionTemplate:
        "Terokai ujian klinikal yang disusun mengikut perkaitan dengan diagnosis dan sejarah anda. Gunakan ini untuk membina senarai pendek bagi dibincangkan dengan klinisi anda.",
      printHeader: {
        title: "Eksport Ujian Klinikal Polaris",
        subtitle: "Senarai pendek ujian terpilih",
      },
      matching: {
        title: "Enjin padanan ujian klinikal",
        statusLabels: {
          pending: "Tertunda",
          queued: "Dalam barisan",
          processing: "Sedang diproses",
          completed: "Selesai",
          failed: "Gagal",
          idle: "Padanan belum bermula",
        },
        descriptions: {
          recently: "baru-baru ini",
          completed: "Padanan terakhir selesai {time}.",
          failed: "Cubaan terakhir {time} gagal.",
          failedWithError: "Cubaan terakhir {time} gagal: {error}",
          processing:
            "Padanan sedang berjalan—mungkin mengambil masa beberapa minit.",
          queued:
            "Menunggu giliran untuk menjalankan permintaan padanan terkini.",
          idle: "Jalankan padanan ujian klinikal untuk menjana cadangan.",
        },
        progressPhases: {
          waiting: "Sedang menyediakan permintaan padanan anda…",
          searching:
            "Sedang mencari kajian yang relevan di ClinicalTrials.gov…",
          analyzing: "Sedang menganalisis {count} ujian terhadap profil anda…",
          saving: "Sedang memuktamadkan keputusan…",
          done: "Padanan selesai.",
          error: "Padanan mengalami ralat.",
        },
        matches: {
          singular: "{count} ujian klinikal disimpan daripada larian terakhir.",
          plural: "{count} ujian klinikal disimpan daripada larian terakhir.",
          none: "Belum ada ujian klinikal disimpan.",
        },
        updatedLabel: "Dikemas kini {time}",
        assessment: {
          label: "Kedalaman penilaian",
          descriptionTemplate:
            "Kami akan menilai {limit} ujian teratas secara mendalam (sehingga {max}). {hint}",
          selectAria: "Pemilih kedalaman penilaian",
          placeholder: "Pilih kedalaman",
          optionTemplate: "{count} ujian klinikal teratas",
          hints: {
            fastest: "Larian terpantas (~15s).",
            balanced: "Kedalaman seimbang (~30-45s).",
            deeper: "Semakan lebih mendalam (~1 min).",
            thorough: "Semakan menyeluruh (~2+ min).",
          },
        },
        buttons: {
          running: "Padanan sedang berjalan…",
          rerun: "Jalankan semula padanan",
          start: "Mulakan padanan",
        },
        advancedSearch: {
          toggleSimple: "Ringkas",
          toggleAdvanced: "Lanjutan",
          title: "Carian lanjutan",
          fields: {
            conditionLabel: "Keadaan",
            conditionPlaceholder: "cth. melanoma metastatik",
            locationLabel: "Lokasi",
            locationPlaceholder: "Bandar/Negeri/Negara",
            biomarkersLabel: "Biomarker",
            biomarkersPlaceholder: "cth. PD-L1 positif, TMB tinggi, MSI-H",
            mutationsLabel: "Mutasi",
            mutationsPlaceholder: "cth. KRAS G12C, BRAF V600E",
            keywordsLabel: "Kata kunci",
            keywordsPlaceholder:
              "Istilah tambahan, sinonim, maklumat peringkat…",
            commaSeparatedHint: "Nilai dipisahkan koma",
          },
          therapyFocus: {
            label: "Fokus terapi",
            placeholder: "Auto",
            autoRecommended: "Auto (Disyorkan)",
            targeted: "Terapi sasaran",
            immunotherapy: "Imunoterapi",
            cell: "Terapi sel",
          },
          strictLocation: {
            ariaLabel: "Lokasi ketat",
            label: "Padanan lokasi ketat",
          },
        },
        progressLabel: "Kemajuan padanan",
        paymentRequiredToast:
          "Tambah kredit untuk menjalankan padanan ujian klinikal atau penilaian.",
      },
      actions: {
        shareSummaryError:
          "Pilih sekurang-kurangnya satu ujian klinikal untuk membina ringkasan perkongsian.",
        shareSummaryMismatch:
          "Ujian klinikal yang anda pilih tidak lagi tersedia. Muat semula dan cuba lagi.",
        shareSummaryBuildError:
          "Kami tidak dapat membina ringkasan anda. Sila cuba lagi.",
        insufficientData:
          "Kami perlukan sekurang-kurangnya satu dokumen atau laporan kendiri untuk menjalankan padanan ujian klinikal.",
        cloudflareError: "Persekitaran Cloudflare tidak tersedia.",
        startMatchingError:
          "Tidak dapat memulakan padanan ujian klinikal. Sila cuba lagi.",
        currentAssessmentUnavailable:
          "Penilaian semasa tidak tersedia buat sementara waktu. Sila cuba lagi kemudian.",
        trialIdRequired: "ID ujian klinikal diperlukan",
        nctIdRequired: "ID NCT diperlukan",
        trialNotFound: "Ujian klinikal tidak ditemui",
        assessError: "Tidak dapat menilai ujian klinikal. Sila cuba lagi.",
        unsupportedAction: "Tindakan tidak disokong.",
      },
      shareSummary: {
        titleTemplate: "Senarai pendek ujian klinikal untuk {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Skor kaitan heuristik {score}/100",
        statusTemplate: "Status: {status}.",
        locationTemplate: "Lokasi: {location}.",
        sponsorTemplate: "Penaja: {sponsor}.",
        matchedTemplate: "Butiran profil yang dipertimbangkan: {criteria}.",
        missingTemplate: "Kriteria tidak diketahui atau hilang: {items}.",
        footer:
          "Polaris menyusun kajian dengan heuristik; skor bukan kebarangkalian kelayakan. Tapak ujian dan doktor anda mesti mengesahkan kelayakan berdasarkan semua kriteria.",
      },
      toasts: {
        assessmentStarted:
          "Penilaian bermula. Keputusan akan muncul tidak lama lagi.",
        matchingStarted:
          "Padanan ujian klinikal bermula. Kami akan memuat semula keputusan sebaik sahaja ia sedia.",
      },
      payment: {
        creditsRequiredTitle: "Kredit Diperlukan",
        creditsRequiredDesc:
          "Anda tidak mempunyai kredit yang mencukupi untuk menjalankan padanan ujian klinikal. Setiap analisis berharga {credits} kredit.",
        availableCredits: "{count} kredit{s} tersedia",
        freeRunsLeft:
          "{runs} kredit{s_runs} percuma lagi ({credits} kredit{s} percuma)",
        purchaseButton: "Beli Kredit",
      },
      empty: {
        title: "Mencari Padanan Ujian Klinikal Anda",
        description:
          "Semasa Polaris menganalisis rekod kesihatan anda, ujian klinikal berpotensi yang sepadan dengan profil unik anda akan muncul di sini.",
        ctaLabel: "Kembali ke dokumen",
      },
      wizard: {
        eligibility: {
          title: "Semak Kaitan",
          description:
            "Semak kajian yang disusun mengikut kedudukan dan butiran profil yang digunakan untuk menyusunnya.",
        },
        filters: {
          title: "Tapis & Senarai Pendek",
          description:
            "Gunakan penapis seperti lokasi dan fasa ujian untuk mengecilkan senarai anda.",
        },
        share: {
          title: "Kongsi Ringkasan",
          description:
            "Hasilkan ringkasan yang boleh dikongsi untuk doktor atau pasukan penjaga anda.",
        },
      },
      hero: {
        title: "Bestari Penemuan Ujian Klinikal",
        descriptionTemplate:
          "{name}, hasil ini menggabungkan cadangan Polaris dengan penyelidikan mendalam. Semak sebab kajian disusun di sini, periksa kriteria yang tidak diketahui, gunakan penapis dan cipta ringkasan untuk pasukan penjagaan anda.",
      },
      eligibility: {
        headerTitle: "Kajian Disusun Mengikut Kaitan",
        headerDescriptionTemplate:
          "Polaris menganalisis {total} ujian klinikal dan menyusunnya menggunakan butiran daripada profil kesihatan anda yang tersedia.",
        continueToFilters: "Teruskan ke penapis",
        labels: {
          location: "Lokasi",
          score: "Skor kaitan heuristik",
          matchedCriteria: "Butiran profil yang dipertimbangkan",
          noCriteria: "Tiada butiran profil direkodkan",
          nextSteps: "Kriteria tidak diketahui atau hilang",
          nothingOutstanding:
            "Tiada kriteria tidak diketahui direkodkan; kelayakan penuh masih belum disahkan",
          matchedOn: "Dipadankan {time}",
        },
        infoTitle: "Polaris tidak menentukan kelayakan ujian",
        infoDescription:
          "Skor kaitan ialah heuristik untuk menyusun kajian daripada butiran profil yang tersedia, bukan kebarangkalian kelayakan. Hanya tapak ujian bersama doktor anda boleh mengesahkan kelayakan selepas menyemak semua kriteria kemasukan dan pengecualian.",
        badge: {
          recommendation: "Cadangan Polaris",
          research: "Penyelidikan mendalam",
        },
        statusUnknown: "Status tidak diketahui",
      },
      csvHeaders: {
        nctId: "ID NCT",
        title: "Tajuk",
        phase: "Fasa",
        location: "Lokasi",
        decision: "Label dijana model",
        rationale: "Rasional",
        score: "Skor kaitan heuristik (/100)",
      },
      filterBar: {
        country: "Negara",
        decision: "Keputusan",
        phase: "Fasa",
        exportSelected: "Eksport ({count})",
        exportCsv: "Eksport CSV",
        exportPdf: "Eksport PDF",
        copySelected: "Salin yang dipilih ({count})",
        preparing: "Menyediakan…",
        showingTemplate: "{count} ujian klinikal",
        all: "Semua",
      },
      grouping: {
        targeted: "Terapi disasarkan",
        immunotherapy: "Imunoterapi",
        cell: "Terapi sel",
        other: "Ujian klinikal lain",
        trialCount: "{count} ujian klinikal{s}",
      },
      card: {
        selectAria: "Pilih {title}",
        nctPrefix: "NCT",
        score: "Kaitan heuristik {score}/100",
        recruiting: "Merekrut",
        analysis: "Sebab kajian ini disusun di sini",
        assessNow: "Nilai Sekarang",
        assessing: "Menilai…",
        matchedCriteria: "Butiran profil yang dipertimbangkan",
        missingInfo: "Kriteria tidak diketahui atau hilang",
        moreTemplate: "+{count} lagi",
      },
      filters: {
        headerTitle: "Tapis & Senarai Pendek",
        subtextTemplate:
          "Menunjukkan {shown} daripada {total} padanan. Pilih ujian yang anda ingin sertakan dalam ringkasan boleh kongsi anda.",
        recruitingFocus:
          "Memberi fokus kepada {count} ujian klinikal yang sedang merekrut.",
        recruitingDisabled:
          "Memaparkan semua status, termasuk ujian klinikal yang telah ditutup.",
        actions: {
          selectAllFiltered: "Pilih Semua yang Ditapis",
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
            "Penapis perekrutan memaparkan ujian klinikal yang aktif mendaftarkan peserta baharu terlebih dahulu.",
        },
        card: {
          sourceRecommendation: "Cadangan",
          sourceResearch: "Penyelidikan mendalam",
          statusUnknown: "Status tidak diketahui",
          phasePrefix: "Fasa {phase}",
          remote: "Jarak jauh",
          scoreLabel: "Kaitan heuristik {score}/100",
          lastAssessed: "Dinilai kali terakhir {time}",
          origin: "Sumber: {origin}",
          includeInSummary: "Sertakan dalam ringkasan",
          selected: "Dipilih",
          addToSummary: "Tambah ke ringkasan",
        },
        empty:
          "Tiada ujian klinikal yang sepadan dengan penapis semasa. Cuba luaskan kriteria.",
      },
      share: {
        headerTitle: "Ringkasan Boleh Kongsi",
        headerDescription:
          "Pilih ujian yang ingin diserlahkan dan jana taklimat sedia papan keratan untuk ahli pasukan penjaga atau doktor.",
        actions: {
          back: "Kembali",
          preparing: "Menyediakan…",
          copySummary: "Salin ringkasan ({count})",
        },
        info: {
          title: "Mengapa Kongsi Ringkasan Ini?",
          description:
            "Ringkasan ini menggabungkan sorotan ujian klinikal, skor kaitan heuristik, kriteria yang tidak diketahui dan butiran utama untuk semakan pasukan penjagaan. Anda juga boleh memberikannya kepada Pembantu AI Polaris untuk bantuan menyediakan soalan.",
          openAssistant: "Buka ruang kerja pembantu AI",
        },
        selectedTrials: "Ujian klinikal yang dipilih",
        adjustFilters:
          "Laraskan penapis untuk melihat ujian klinikal yang boleh anda sertakan dalam ringkasan.",
        summaryPreview: "Pratonton ringkasan",
        readyBadge: "Sedia untuk dikongsi",
        placeholder:
          "Pilih ujian klinikal dan pilih “Salin ringkasan” untuk menjana taklimat boleh kongsi.",
        toasts: {
          copied: "Ringkasan disalin ke papan keratan.",
          readyTitle: "Ringkasan sedia",
          readyDescription: "Salin secara manual daripada pratonton di bawah.",
          selectAtLeastOne:
            "Pilih sekurang-kurangnya satu ujian klinikal untuk disertakan.",
        },
      },
      detailModal: {
        title: "Butiran Ujian Klinikal",
        viewOnCtGov: "Lihat di ClinicalTrials.gov",
        close: "Tutup",
        sections: {
          overview: "Gambaran Keseluruhan",
          eligibility: "Semakan Kaitan",
          criteria: "Butiran Profil yang Dipertimbangkan",
          missingInfo: "Kriteria Tidak Diketahui atau Hilang",
          whyFit: "Sebab kajian ini disusun di sini",
          doubleCheck: "Kriteria kelayakan untuk disahkan",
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
          decision: "Label dijana model",
          rationale: "Rasional",
          matchLevel: "Kaitan heuristik",
          score: "Skor kaitan heuristik",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Dipadankan pada",
          source: "Sumber",
          origin: "Dipadankan melalui",
          none: "Tiada",
          notSpecified: "Tidak dinyatakan",
          matchedCriteria: "Butiran profil yang dipertimbangkan",
          therapyFocus: "Fokus terapi",
          therapyFocusUnknown: "Fokus terapi tidak dikenal pasti",
          needsClarification: "Kriteria tidak diketahui atau hilang",
          matchStrength: "Skor kaitan heuristik",
          matchedUnknown: "Masa padanan tidak tersedia",
          criteriaMet: "Dipenuhi",
          criteriaNotMet: "Tidak dipenuhi",
          criteriaUnclear: "Tidak jelas",
          registryUpdated: "Pendaftaran dikemas kini {date}",
          scoreBreakdown: "Pecahan skor",
        },
        summary: {
          title: "Ringkasan",
          description:
            "Fakta penting untuk dikongsi dengan penjaga atau klinisyen.",
        },
        buttons: {
          rerun: "Jalankan semula penilaian",
          assessing: "Menilai…",
        },
        notes: {
          safety:
            "Polaris tidak menentukan kelayakan. Skor kaitan bukan kebarangkalian kelayakan; tapak ujian dan klinisyen anda mesti mengesahkan kelayakan dan logistik terhadap kriteria penuh.",
          focus:
            "Kami memfokuskan ujian terapi disasarkan, imunoterapi dan terapi sel dahulu. Jalankan semula padanan jika terdapat rekod atau biomarker baharu.",
        },
        fallbacks: {
          rationale:
            "Rasional kaitan akan dipaparkan di sini selepas Polaris menyemak butiran profil yang tersedia.",
          noMissing:
            "Tiada kriteria yang tidak diketahui atau hilang direkodkan. Ini tidak bermakna setiap kriteria dipenuhi; tapak ujian dan klinisyen anda mesti menyemak kriteria kemasukan dan pengecualian yang lengkap.",
        },
        therapyFocus: {
          targeted: "Fokus terapi disasarkan",
          immunotherapy: "Fokus imunoterapi",
          cell: "Fokus terapi sel",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Penyelidikan",
      pageTitle: "Penyelidikan",
      mobileSummary: {
        text: "Cari penyelidikan perubatan dan dapatkan ringkasan bersumber berdasarkan rekod kesihatan anda.",
        nextStep: "Mulakan penyelidikan baharu",
      },
      pageDescription:
        "Cari penyelidikan perubatan dan dapatkan ringkasan bersumberkan rujukan berdasarkan soalan dan rekod anda. Gunakan ini apabila anda mahukan sitasi untuk dibincangkan dengan pasukan penjagaan anda.",
      reportModal: {
        userQuestionLabel: "Soalan pengguna",
        reportTitle: "Laporan Carian Mendalam Polaris",
        reportSubtitle: "Carian literatur mendalam dengan sitasi",
        clinicalQuestionTitle: "Soalan klinikal",
      },
      newSearch: {
        label: "Apa yang perlu kami kaji?",
        title: "Mulakan carian baharu",
        description:
          "Terangkan soalan klinikal atau keputusan yang anda sedang pertimbangkan.",
        placeholder:
          "Contoh: Terokai terapi sasaran dan strategi gabungan untuk kanser payudara ER+/HER2- metastatik selepas perkembangan pada CDK4/6.",
        button: "Mulakan penyelidikan",
        buttonLoading: "Sedang memulakan penyelidikan…",
        helper:
          "Kami akan menjalankan aliran kerja AI + Google Search dalam 3 pusingan: bermula secara luas, mendalami petunjuk berpotensi, kemudian mengesahkan dengan laporan kes dan ujian klinikal.",
        suggestionsLabel: "Perlukan inspirasi?",
        suggestions: [
          "Apakah pilihan rawatan terkini untuk jenis dan tahap kanser saya?",
          "Bandingkan kesan sampingan dan keberkesanan alternatif rawatan saya sekarang.",
          "Apakah maksud keputusan biomarker saya untuk pilihan rawatan saya?",
          "Teroka pilihan imunoterapi yang tersedia untuk keadaan saya.",
        ],
        placeholderTitle: "Mulakan carian penyelidikan pertama anda",
        placeholderDescription:
          "Beritahu kami perkara yang ingin anda selidiki dan kami akan menjalankan aliran kerja AI + Google Search 3 pusingan untuk anda.",
        badges: {
          geminiWithSearch: "AI + Carian Google",
          rounds: "Pusingan: 3",
          references: "Rujukan: sitasi dalam teks + sumber terpilih",
        },
        toastSuccess:
          "Carian mendalam sudah dibariskan. Kami akan maklumkan anda apabila siap.",
        toastError: "Gagal memulakan carian mendalam. Sila cuba lagi.",
        paymentRequiredToast: "Tambah kredit untuk memulakan carian mendalam.",
      },
      previousSearches: {
        title: "Carian terdahulu",
        description:
          "Pilih laporan untuk melihat hasil penuh, butiran pusingan, dan rujukan.",
        empty:
          "Tiada carian lagi. Mulakan carian mendalam pertama anda di atas.",
        filterPlaceholder: "Tapis mengikut diagnosis, biomarker, atau rawatan",
        clearFilter: "Kosongkan",
        noMatches: "Tiada carian yang sepadan dengan penapis anda.",
        placeholderTitle: "Pilih laporan untuk melihat hasil",
        placeholderDescription:
          "Gunakan panel di sebelah kiri untuk membuka semula laporan atau membuat pertanyaan baharu.",
        viewLatest: "Lihat laporan terbaharu",
      },
      errors: {
        queryTooShort:
          "Beritahu kami perkara yang perlu diselidiki (sekurang-kurangnya 8 aksara).",
        insufficientData:
          "Kami memerlukan sekurang-kurangnya satu dokumen atau laporan kendiri untuk menjalankan carian mendalam.",
        unknownAction: "Tindakan tidak diketahui",
        roundSummaryFallback:
          "Gagal menghasilkan ringkasan untuk pusingan ini.",
      },
      apiErrors: {
        reportIdRequired: "ID laporan diperlukan",
        patientIdRequired: "ID pesakit diperlukan",
        reportNotFound: "Laporan tidak ditemui",
      },
      credits: {
        title: "Kredit Diperlukan",
        description:
          "Anda tidak mempunyai kredit yang mencukupi untuk menjalankan carian mendalam. Setiap analisis memerlukan {credits} kredit.",
        available: "{count} kredit{s} tersedia",
        freeTrial:
          "{runs} kredit{s_runs} percuma lagi ({credits} kredit{s_credits} percuma)",
        purchase: "Beli Kredit",
      },
      reportViewer: {
        disclaimer:
          "Carian mendalam berjalan secara automatik dalam 3 pusingan. Keputusan ini bukan pengganti nasihat perubatan.",
        tabs: {
          answer: "Jawapan",
          sources: "Sumber",
          details: "Butiran",
        },
        actions: {
          copy: "Salin",
          print: "Cetak",
        },
        toasts: {
          copied: "Laporan disalin ke papan keratan.",
          copyFailed: "Gagal menyalin laporan.",
        },
        helpers: {
          queued:
            "Carian mendalam anda berada dalam barisan dan akan bermula sebentar lagi…",
          processing:
            "Sedang menyelidik dan menganalisis sumber. Ini mungkin mengambil beberapa minit…",
          failed: "Sesuatu telah berlaku semasa carian. Sila cuba lagi.",
          groundingUnavailable:
            "Sumber penyelidikan tidak dapat disahkan selepas beberapa percubaan. Tiada kredit digunakan. Mulakan carian baharu untuk mencuba lagi.",
          evidenceValidationFailed:
            "Bukti penyelidikan tidak dapat disahkan dengan selamat selepas beberapa percubaan. Tiada kredit digunakan. Mulakan carian baharu untuk mencuba lagi.",
        },
        emptyTitle: "Laporan Carian Mendalam",
        emptyDescription: "Pilih carian terdahulu untuk melihat hasil.",
        emptyHelper:
          "Mulakan carian mendalam baharu untuk menghasilkan laporan penyelidikan tersuai dengan sitasi dalam teks.",
        headerTitle: "Carian Mendalam AI",
        answer: {
          keySourcesTitle: "Sumber utama",
          keySourcesDescription:
            "Beberapa sumber yang menyokong ringkasan ini.",
          viewAllSources: "Lihat semua sumber",
        },
        status: {
          completed: "Selesai",
          failed: "Gagal",
          researching: "Sedang menyelidik",
          queued: "Dalam barisan",
          round1: "Pusingan 1: Imbasan Landskap (Luas)",
          round2: "Pusingan 2: Analisis Mendalam",
          round3: "Pusingan 3: Pengesahan",
          generating: "Menjana laporan akhir…",
        },
        progressLabel: "Kemajuan Pusingan",
        patientContext: {
          title: "Konteks pesakit",
          description:
            "Syot kilat konteks dan biomarker dikongsi dengan pekerja penyelidikan.",
          contextTitle: "Syot kilat konteks",
          contextEmpty: "Tiada syot kilat konteks tersedia.",
          biomarkerTitle: "Ringkasan biomarker",
          biomarkerEmpty: "Tiada data biomarker disediakan.",
        },
        rounds: {
          title: "Pusingan penyelidikan",
          description:
            "Setiap pusingan membina di atas pusingan sebelumnya untuk mendapatkan bukti berkualiti lebih tinggi.",
          awaitingFirst: "Menunggu keputusan pusingan pertama…",
          queuedTemplate: "{count} pusingan masih dalam barisan.",
          badgeTemplate: "Pusingan {n}",
          inProgress: "Sedang berjalan",
          toggleDetails: "Togol butiran pusingan",
          queryPrefix: "Pertanyaan:",
          keyFindings: "Penemuan utama",
          recommendationsTitle: "Cadangan langkah seterusnya",
        },
        details: {
          technicalTitle: "Butiran teknikal",
          technicalDescription:
            "Output mentah daripada setiap pusingan penyelidikan (boleh jadi panjang).",
          showTechnicalDetails: "Tunjukkan butiran teknikal",
          hideTechnicalDetails: "Sembunyikan butiran teknikal",
        },
        mainReport: {
          title: "Laporan utama",
          description: "",
          pending: "Laporan akhir akan muncul apabila semua pusingan selesai.",
        },
        references: {
          title: "Rujukan",
          description:
            "Sitasi dalam teks merujuk kepada senarai sumber di bawah.",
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
        citationsLabel: "sitasi",
        readyLabel: "Laporan siap",
        roundProgressTemplate: "Kemajuan pusingan {done} / {total}",
      },
      citations: {
        empty:
          "Sitasi akan muncul di sini apabila sekurang-kurangnya satu pusingan selesai.",
        viewSource: "Lihat sumber",
        publishedPrefix: "Diterbitkan ",
        accessedPrefix: "Diakses ",
      },
    },
    molecularTumorBoard: {
      breadcrumb: "Bantuan laporan genomik",
      pageTitle: "Bantuan laporan genomik",
      mobileSummary: {
        text: "Dapatkan ringkasan laporan patologi dan genomik yang lebih jelas untuk membantu anda bersedia bagi lawatan seterusnya.",
        nextStep: "Jana laporan",
      },
      title: "Bantuan laporan genomik",
      description:
        "Dapatkan ringkasan yang lebih jelas bagi laporan patologi dan genomik anda. Gunakan ini apabila anda menyemak keputusan atau menyediakan soalan untuk pasukan penjagaan anda.",
      printHeader: {
        title: "Laporan Lembaga Tumor Molekul Polaris",
        subtitle: "Tafsiran onkologi ketepatan untuk patologi dan genomik",
      },
      actions: {
        generate: "Jana laporan",
        refresh: "Kemas kini status",
        openDocuments: "Buka dokumen",
        recheckSources: "Periksa semula laporan",
        creditCost: "Menggunakan {credits} kredit setiap laporan.",
        copy: "Salin laporan",
        retry: "Cuba lagi penjanaan",
        print: "Cetak laporan",
      },
      requirements: {
        pathology: "Laporan patologi",
        genomics: "Laporan genetik / mutasi",
        found: "Ditemui",
        missing: "Tiada",
        updatedLabel: "Dikemas kini",
        missingPathology:
          "Muat naik laporan patologi (atau label jenis dokumen sebagai “pathology”).",
        missingGenomics:
          "Muat naik laporan genomik/mutasi (atau label jenis dokumen sebagai “genomic”, “mutation” atau “NGS”).",
        hint: "Petua: Jika laporan sudah dimuat naik tetapi belum dikesan, buka butiran dokumen (Dokumen → Tindakan → Lihat butiran) dan kemas kini tajuk atau jenis dokumen untuk memasukkan “pathology” dan “genomic”.",
      },
      sections: {
        executive: "Ringkasan Klinikal Eksekutif",
        variants: "Analisis Varian & Kepentingan Biologi",
        pathway: "Analisis Laluan",
        therapeutic: "Implikasi Terapeutik",
        immunotherapy: "Penilaian Imunoterapi",
        cellTherapy: "Penilaian Terapi Sel",
        hereditary: "Risiko Kanser Keturunan",
        references: "Rujukan",
        patientBottomLine: "Ringkasan (bahasa mudah)",
        caseFacts: "Apa yang kami baca dalam laporan anda (fakta sahaja)",
        keyTakeaways: "Intipati (yang paling penting sekarang)",
        variantInterpretation: "Tafsiran varian demi varian (setiap perubahan)",
        trials: "Ujian klinikal",
        nextSteps: "Langkah seterusnya + soalan untuk pasukan penjagaan",
        uncertainty: "Data kurang / ketidakpastian",
      },
      sectionsShort: {
        executive: "Ringkasan",
        variants: "Varian",
        pathway: "Laluan",
        therapeutic: "Terapi",
        immunotherapy: "Imunoterapi",
        cellTherapy: "Terapi Sel",
        hereditary: "Keturunan",
        references: "Rujukan",
        patientBottomLine: "Ringkasan",
        caseFacts: "Fakta",
        keyTakeaways: "Intipati",
        variantInterpretation: "Butiran varian",
        trials: "Ujian",
        nextSteps: "Langkah seterusnya",
        uncertainty: "Ketidakpastian",
      },
      patientOverview: {
        backToOverview: "Kembali ke gambaran keseluruhan",
        disclaimerTitle: "Penting",
        disclaimerDescription:
          "Laporan ini bersifat maklumat dan mungkin tidak lengkap. Sila sahkan butiran dalam laporan asal anda dan bincang dengan pasukan penjagaan anda.",
        summaryTitle: "Dalam bahasa mudah",
        summaryDescription:
          "Ringkasan pendek berdasarkan laporan patologi dan genomik anda.",
        summaryEmpty:
          "Kami tidak menemui bahagian ringkasan pendek dalam laporan ini. Buka laporan penuh untuk menyemak butiran.",
        factsTitle: "Apa yang kami baca dalam laporan anda",
        factsDescription:
          "Dapatan diekstrak terus daripada teks patologi/genomik yang anda muat naik.",
        factsEmpty:
          "Tiada bahagian fakta-sahaja ditemui. Buka laporan penuh untuk menyemak butiran.",
        keyTakeawaysTitle: "Yang paling penting sekarang",
        keyTakeawaysDescription:
          "Dapatan berimpak tinggi untuk dibincangkan pada lawatan onkologi seterusnya.",
        keyTakeawaysEmpty:
          "Tiada bahagian intipati ditemui. Buka laporan penuh untuk menyemak butiran.",
        variantsTitle: "Perubahan gen utama yang disebut",
        variantsDescription:
          "Jika ada yang kelihatan tidak tepat, rujuk laporan genomik asal (OCR boleh mempunyai ralat).",
        variantsEmpty:
          "Buka laporan penuh untuk melihat pecahan gen/varian yang lengkap.",
        openVariantDetails: "Buka butiran gen/varian",
        nextStepsTitle: "Apa yang perlu dibuat seterusnya",
        nextStepsDescription:
          "Beberapa idea untuk membantu anda menggunakan laporan ini dengan selamat.",
        nextSteps: [
          "Bawa laporan ini ke janji temu seterusnya (atau kongsikan dengan lingkaran sokongan anda).",
          "Tanya perubahan gen mana yang paling penting sekarang, dan sama ada ada yang tidak pasti.",
          "Tanya tentang terapi sasaran, imunoterapi, dan ujian klinikal yang mungkin sesuai untuk situasi anda.",
          "Tanya sama ada kaunseling genetik disyorkan untuk anda atau keluarga anda.",
        ],
        uncertaintyTitle: "Apa yang tidak pasti atau kurang",
        uncertaintyDescription:
          "Jurang data atau kekaburan yang boleh mengubah tafsiran.",
        uncertaintyEmpty:
          "Tiada bahagian ketidakpastian ditemui. Buka laporan penuh untuk menyemak butiran.",
        openReferences: "Lihat rujukan",
        openClinicalDetails: "Lihat laporan penuh",
        questionsTitle: "Soalan untuk ditanya",
        questionsDescription:
          "Gunakan ini untuk memandu perbincangan dengan pasukan anda.",
        questions: [
          "Dapatan mana yang paling penting untuk keputusan rawatan saya?",
          "Adakah ada keputusan yang tidak pasti atau hilang berdasarkan laporan saya?",
          "Adakah mana-mana dapatan mencadangkan terapi sasaran atau ujian yang patut saya tanya?",
          "Adakah imunoterapi berkemungkinan membantu dalam kes saya, dan mengapa?",
          "Patutkah saya mempertimbangkan kaunseling genetik untuk risiko kanser keturunan?",
        ],
      },
      history: {
        title: "Sejarah",
        description: "Buka semula tafsiran patologi molekul terdahulu.",
        empty: "Belum ada tafsiran patologi molekul.",
        runLabel: "Larian",
        reportReadyLabel: "Laporan sedia",
        runNumberTemplate: "Larian #{id}",
      },
      viewer: {
        title: "Laporan",
        description:
          "Segarkan untuk mendapatkan status analisis molekul terkini.",
        documentsLabel: "dokumen",
        empty: "Pilih satu larian untuk melihat status dan hasil.",
        emptyDescription:
          "Pilih larian daripada sejarah atau mulakan analisis baharu untuk melihat hasil di sini.",
        runCreated: "Dicipta",
        deepResearchAgent: "Lembaga Tumor Molekul AI",
        processingHint:
          "Analisis molekul sedang berjalan. Segarkan sebentar lagi untuk mendapatkan laporan.",
        queuedHint:
          "Dalam barisan. Segarkan sebentar lagi untuk memeriksa kemajuan.",
        failedHint:
          "Tugas analisis gagal. Anda boleh jalankannya semula selepas mengesahkan laporan.",
        emptyReportHint:
          "Belum ada laporan. Segarkan untuk memeriksa jika telah siap.",
        references: {
          openSource: "Buka sumber",
          empty:
            "Tidak dapat menghuraikan rujukan bernombor secara automatik. Markdown rujukan mentah dipaparkan di bawah.",
        },
      },
      status: {
        queued: "Dalam barisan",
        processing: "Sedang menyelidik",
        completed: "Selesai",
        failed: "Gagal",
      },
      errors: {
        unknown_intent: "Tindakan tidak diketahui.",
        missing_sources:
          "Sila muat naik laporan patologi dan laporan genomik/mutasi.",
        task_id_required: "ID tugasan diperlukan.",
        payment_required: "Tambah kredit untuk menjana laporan.",
        unknown_error: "Ralat tidak diketahui berlaku.",
      },
      toasts: {
        started: "Tafsiran Patologi Molekul dimulakan.",
        refreshed: "Status dikemas kini.",
        alreadyLatest: "Laporan terkini sudah sepadan dengan input semasa.",
        failed: "Sesuatu masalah telah berlaku. Sila cuba lagi.",
        paymentRequired:
          "Tambah kredit untuk menjana laporan. Analisis ini menggunakan {credits} kredit.",
        copied: "Laporan disalin ke papan keratan.",
      },
    },
    guidelines: {
      versionTemplate: "Versi {version}",
      versionWithDateTemplate: "Versi {version} ({date})",
      printHeader: {
        title: "Laporan Analisis Garis Panduan Polaris",
        subtitle: "Analisis pematuhan garis panduan rawatan sejajar NCCN",
      },
      markdown: {
        executiveSummary: "Ringkasan eksekutif",
        diagnosis: "Diagnosis",
        oneLineSummary: "Ringkasan satu baris",
        tnmStaging: "Peringkat TNM",
        molecularProfile: "Profil molekul",
        criticalDataGaps: "Jurang data kritikal",
        treatmentStrategy: "Strategi rawatan",
        treatmentPaths: "Laluan rawatan",
        suggestedTimeline: "Garis masa dicadangkan",
        clinicalTrialKeywords: "Kata kunci ujian klinikal",
        toxicitySafety: "Pengurusan toksisiti & keselamatan",
        sideEffectMatrix: "Matriks kesan sampingan",
        prehabilitationPlan: "Pelan prahabilitasi",
        holisticCare: "Penjagaan holistik",
        nutritionStrategy: "Strategi pemakanan",
        supplementInteractions: "Interaksi suplemen",
        psychosocial: "Sokongan psikososial",
        labels: {
          tumor: "Tumor",
          nodes: "Nodus",
          metastasis: "Metastasis",
          clinicalStage: "Peringkat klinikal",
          stageExplanation: "Penjelasan peringkat",
          visualImplication: "Implikasi visual",
          prognosticImplication: "Implikasi prognostik",
          urgency: "Kesegeraan",
          mechanism: "Mekanisme",
          protocol: "Protokol",
          contraindications: "Amaran kontraindikasi",
          estimatedDuration: "Anggaran tempoh",
          description: "Perihalan",
          phase: "Fasa",
          keywords: "Kata kunci",
          acute: "Akut",
          cumulative: "Kumulatif",
          longTerm: "Jangka panjang",
          timing: "Masa",
          rationale: "Rasional",
          dietaryApproach: "Pendekatan diet",
          recommendations: "Syor",
          biomarker: "Biopenanda",
          result: "Keputusan",
          type: "Jenis",
          significance: "Kepentingan",
          interaction: "Interaksi",
          missingTest: "Ujian yang tiada",
          heritableRiskAnalysis: "Analisis risiko keturunan",
          familialPattern: "Corak keluarga",
          caregiverGuidance: "Panduan penjaga",
          context: "Konteks",
          doctorDiscussionGuide: "Panduan perbincangan doktor",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "Ringkasan Diagnosis",
          },
          tnm: {
            title: "Kupasan Mendalam Peringkat TNM",
            tumor: "T - Tumor",
            visualImplication: "Implikasi Visual:",
            nodes: "N - Nodus Limfa",
            prognosticImplication: "Implikasi Prognostik:",
            metastasis: "M - Metastasis",
            clinicalStage: "Kumpulan Peringkat Klinikal",
            notAvailable: "Maklumat peringkat TNM tidak tersedia",
            notAvailableDesc:
              "Butiran peringkat tidak ditemui dalam rekod perubatan anda. Sila berbincang dengan pakar onkologi anda untuk mendapatkan maklumat peringkat yang lengkap.",
          },
          molecular: {
            title: 'Profil Molekul & Biologi ("Cap Jari")',
            understanding: "Memahami Biomarker:",
            prognosticLabel: "Penanda Prognostik:",
            prognosticDesc: "Menunjukkan betapa agresifnya penyakit",
            predictiveLabel: "Penanda Prediktif:",
            predictiveDesc: "Menunjukkan ubat mana yang paling berkesan",
            bothLabel: "Kedua-duanya:",
            bothDesc: "Penanda yang mempunyai nilai prognostik dan prediktif",
          },
          gaps: {
            title: "Jurang Data Kritikal (Tindakan Diperlukan)",
            nextSteps: "Langkah Seterusnya:",
            requestTests:
              "Minta ujian ini segera daripada pakar onkologi anda. Ujian ini diperlukan oleh garis panduan NCCN untuk perancangan rawatan yang optimum.",
          },
        },
        doctorQuestions: {
          title: "Panduan Perbincangan Dengan Doktor",
          howToUse: {
            title: "Cara Menggunakan Panduan Ini:",
            description:
              "Soalan-soalan ini disesuaikan dengan situasi perubatan anda dan direka untuk membantu anda berbincang secara produktif dengan pakar onkologi. Anda boleh menyalinnya ke nota atau mencetak halaman ini untuk dibawa ke janji temu anda.",
          },
          copyAll: "Salin Semua Soalan",
          critical: {
            title: "Soalan Kritikal",
            description:
              "Soalan-soalan ini merangkumi aspek mendesak atau penting dalam penjagaan anda yang perlu dibincangkan secepat mungkin.",
          },
          important: {
            title: "Soalan Penting",
            description:
              "Soalan-soalan ini membantu menjelaskan keputusan rawatan yang penting dan mengoptimumkan pelan penjagaan anda.",
          },
          helpful: {
            title: "Soalan Bermanfaat",
            description:
              "Soalan-soalan ini boleh memberikan pandangan tambahan dan membantu anda memahami keadaan serta rawatan anda dengan lebih baik.",
          },
          noQuestions:
            "Tiada soalan khusus dikenal pasti. Sila bincangkan pelan rawatan anda dan sebarang kebimbangan dengan pakar onkologi anda.",
          whyMatters: "Mengapa ini penting:",
          copied: "Disalin!",
          copy: "Salin",
          toasts: {
            questionCopied: "Soalan disalin ke papan keratan",
            allCopied: "Semua soalan disalin ke papan keratan",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Patuh",
            partiallyCompliant: "Sebahagian Patuh",
            needsOptimization: "Perlu Dioptimumkan",
            criticalGaps: "Jurang Kritikal",
          },
          overallAssessment: {
            title: "Penilaian Keseluruhan",
            statusLabel: "Status Pematuhan NCCN:",
            scoreLabel: "Skor Pematuhan:",
            scoreVisualization: "Visualisasi Skor:",
          },
          summary: {
            title: "Ringkasan Eksekutif",
          },
          insights: {
            title: "Apa yang Terkandung dalam Laporan Ini",
            diagnosis: {
              title: "Diagnosis Tepat",
              description:
                "Peringkat TNM, profil molekul, dan jurang data dikenal pasti",
            },
            treatment: {
              title: "Strategi Rawatan",
              description:
                "Pilihan rawatan berasaskan bukti, garis masa, dan ujian klinikal",
            },
            toxicity: {
              title: "Pengurusan Toksisiti",
              description:
                "Profil kesan sampingan dan langkah persediaan pra-rawatan",
            },
            holistic: {
              title: "Penjagaan Holistik",
              description:
                "Strategi pemakanan, interaksi suplemen, dan pertimbangan keluarga",
            },
            questions: {
              title: "Soalan Doktor",
              description:
                "Soalan berkeutamaan yang disesuaikan dengan situasi khusus anda",
            },
            trials: {
              title: "Ujian Klinikal",
              keyword: "kata kunci padanan ujian klinikal",
              keywordSingular: "kata kunci padanan ujian klinikal",
              keywordPlural: "kata kunci padanan ujian klinikal",
              identified: "dikenal pasti",
            },
          },
          disclaimer: {
            title: "📋 Laporan Ini Direka untuk Memperkasakan Anda",
            description:
              "Analisis komprehensif ini bertujuan membantu anda memahami diagnosis dan pilihan rawatan secara mendalam. Ia bukan pengganti nasihat perubatan profesional. Sentiasa bincangkan kandungan laporan ini dengan pasukan onkologi anda sebelum membuat sebarang keputusan rawatan.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Kemungkinan Kekeluargaan (Keturunan)",
            possiblyFamilial: "Mungkin Kekeluargaan",
            likelySporadic: "Kemungkinan Sporadik (Bukan Keturunan)",
          },
          nutritional: {
            title: "Ketepatan Pemakanan",
            dietaryApproach: "Strategi Diet:",
            specificRecommendations: "Cadangan Khusus:",
            supplementInteractions: "Interaksi Suplemen:",
            important: "Penting:",
            supplementWarning:
              "Sesetengah suplemen boleh mengganggu rawatan anda. Semak senarai ini dengan pakar onkologi anda sebelum mengambil sebarang suplemen, herba atau vitamin.",
            notAvailable: "Maklumat strategi pemakanan tidak tersedia",
            table: {
              supplement: "Suplemen",
              interaction: "Interaksi",
              recommendation: "Cadangan",
            },
          },
          psychosocial: {
            title: "Pertimbangan Psikososial & Keluarga",
            heritableRisk: "Analisis Risiko Keturunan:",
            geneticCounseling: "Kaunseling Genetik Disyorkan:",
            geneticCounselingDesc:
              "Berdasarkan analisis, anda mungkin mendapat manfaat daripada kaunseling dan ujian genetik. Ini boleh membantu mengenal pasti sindrom kanser keturunan (seperti sindrom Lynch atau mutasi BRCA) yang boleh mempengaruhi keputusan rawatan dan cadangan saringan untuk ahli keluarga.",
            caregiver: "Untuk Penjaga Anda:",
          },
        },
        toxicity: {
          matrix: {
            title: "Matriks Kesan Sampingan Diperibadikan",
            understanding: "Memahami Kesan Sampingan:",
            acuteLabel: "Akut/Serta-merta:",
            acuteDesc:
              "Kesan sampingan yang berlaku semasa atau sejurus selepas rawatan (cth., loya, reaksi infusi)",
            cumulativeLabel: "Kumulatif:",
            cumulativeDesc:
              "Kesan sampingan yang bertambah teruk atau terkumpul dari masa ke masa dengan dos berulang (cth., neuropati, keletihan, anemia)",
            longTermLabel: "Jangka panjang/Laten:",
            longTermDesc:
              "Kesan sampingan yang boleh muncul beberapa bulan atau tahun selepas rawatan (cth., ketoksikan jantung, kemalignanan sekunder)",
            importantNote: "Nota Penting:",
            importantNoteDesc:
              "Kesan sampingan ini dipadankan dengan ubat khusus dalam pelan rawatan yang dicadangkan. Tidak semua pesakit mengalami semua kesan sampingan. Pasukan perubatan anda akan memantau dengan teliti dan menyediakan penjagaan sokongan untuk mengurus kesan sampingan yang berlaku.",
          },
          prehab: {
            title: "Pelan Prahabilitasi",
            preparing: "Persediaan untuk Rawatan:",
            preparingDesc:
              "Tindakan ini perlu diambil sebelum rawatan bermula untuk meminimumkan risiko dan mengoptimumkan kesediaan badan anda untuk terapi. Bincangkan setiap item dengan pasukan penjagaan anda.",
            notAvailable:
              "Tiada cadangan prahabilitasi khusus dikenal pasti buat masa ini.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Pokok Keputusan Rawatan",
            understanding: "Memahami Laluan Rawatan:",
            understandingDesc:
              "Garis panduan NCCN menawarkan beberapa pendekatan rawatan. Setiap laluan di bawah mewakili strategi rawatan yang sah dengan pertimbangan yang berbeza. Bincangkan dengan pakar onkologi laluan mana yang terbaik untuk situasi anda.",
            notAvailable:
              "Pokok keputusan rawatan tidak tersedia. Sila bincangkan pilihan rawatan dengan pakar onkologi anda.",
          },
          timeline: {
            title: "Garis Masa Rawatan",
            phases: "Fasa Rawatan:",
            phasesDesc:
              "Garis masa ini menunjukkan urutan penjagaan yang dijangka dan tempoh anggaran bagi setiap fasa. Garis masa sebenar mungkin berbeza bergantung pada respons rawatan dan kesan sampingan.",
            notAvailable: "Garis masa rawatan tidak tersedia",
          },
          trials: {
            title: "Padanan Ujian Klinikal",
            howToFind: "Cara Mencari Ujian Berkaitan:",
            howToFindDescPrefix: "Gunakan kata kunci ini untuk mencari ",
            howToFindDescSuffix:
              "atau tanya pakar onkologi anda tentang ujian yang sepadan dengan mutasi khusus anda.",
            keywords: "Kata Kunci Carian:",
          },
        },
        utils: {
          priority: {
            critical: "Kritikal",
            important: "Penting",
            helpful: "Membantu",
            unknown: "Keutamaan Tidak Diketahui",
          },
          urgency: {
            immediate: "Serta-merta",
            high: "Tinggi",
            moderate: "Sederhana",
            unknown: "Kesegeraan Tidak Diketahui",
          },
          markerType: {
            prognostic: "Prognostik",
            predictive: "Prediktif",
            both: "Kedua-duanya",
            unknown: "Penanda Tidak Diketahui",
          },
          biomarkerTable: {
            empty: "Tiada penanda molekul dikenal pasti",
            biomarker: "Biopenanda",
            result: "Keputusan",
            significance: "Kepentingan Klinikal",
          },
          timeline: {
            notAvailable: "Garis masa rawatan tidak tersedia",
          },
          treatmentPath: {
            protocol: "Protokol:",
            mechanism: "Mekanisme:",
            evidence: "Tahap Bukti:",
            contraindications: "Amaran Kontraindikasi",
          },
          sideEffectMatrix: {
            empty: "Tiada maklumat kesan sampingan tersedia",
            drug: "Ubat",
            acute: "Akut (Serta-merta)",
            cumulative: "Kumulatif (Dari Masa ke Masa)",
            longTerm: "Jangka panjang/Laten",
          },
          prehab: {
            empty: "Tiada cadangan prahabilitasi tersedia",
            timing: "Masa:",
          },
        },
      },
      common: {
        unknown: "tidak diketahui",
      },
      breadcrumb: "Panduan penjagaan",
      pageTitle: "Panduan penjagaan",
      mobileSummary: {
        text: "Analisis berkuasa AI terhadap rekod anda berbanding garis panduan penjagaan standard untuk mengenal pasti laluan pengoptimuman.",
        nextStep: "Jalankan analisis",
      },
      pageDescription:
        "Bandingkan rekod anda dengan panduan penjagaan standard (seperti NCCN) dan dapatkan soalan untuk ditanya kepada doktor anda. Gunakan ini apabila anda bersedia untuk janji temu atau menyemak pelan anda.",
      empty: {
        title: "Analisis tafsiran garis panduan sedang dijalankan",
        description:
          "Kami membandingkan terapi anda yang didokumenkan dengan laluan NCCN secara automatik sebaik sahaja dokumen baharu selesai diproses. Memuat naik rekod tambahan akan memperincikan kad skor.",
        cta: "Buka dokumen",
      },
      secondOpinion: {
        title: "Pendapat kedua AI",
        form: {
          placeholder: "Ada sebarang soalan atau kebimbangan khusus?",
          generate: "Jana laporan",
          generating: "Sedang menjana laporan…",
        },
        toasts: {
          draftedTitle: "Laporan didraf",
          draftedDescription: "Perspektif klinikal telah ditambah.",
          errorTitle: "Ralat",
          errorDescription: "Sila cuba lagi.",
        },
        display: {
          draftedAtTemplate: "Didraf {time}",
          recently: "sebentar tadi",
          clinicianOverview: "Gambaran keseluruhan doktor",
          keyFindings: "Penemuan utama",
          concerns: "Kebimbangan",
          recommendedActions: "Tindakan disyorkan",
          questionsForOncologist: "Soalan untuk pakar onkologi anda",
          promptedWithPrefix: "Gesaan anda:",
        },
      },
      header: {
        badgePending: "pandangan belum selesai",
        updated: "Dikemas kini {time}",
        ringAverageLabel: "Purata penjajaran",
        ringAverageCaption: "Skor purata untuk semua: {avg}/100",
        aligned: "sejajar",
        partial: "kemajuan separa",
        needsAttention: "perlu perhatian",
      },
      howItWorks: {
        title: "Cara analisis ini berfungsi",
        description:
          "Kami membandingkan terapi, biomarker dan pelan susulan yang didokumenkan dengan laluan klinikal yang disyorkan untuk keadaan anda. Kad skor menunjukkan apa yang sudah selari, apa yang separa lengkap, dan bahagian mana yang mungkin perlu anda bincangkan dengan doktor anda.",
        badges: {
          nccn: "Rujukan NCCN",
          sourced: "Bersumberkan dokumen",
          readyToShare: "Sedia untuk dikongsi",
        },
        actions: {
          askAssistant: "Tanya pembantu AI",
          askAssistantToastTitle: "Pembantu AI sedia",
          askAssistantToastDesc:
            "Beritahu pembantu AI garis panduan mana yang anda mahu dalami, dan ia akan mendraf perkara untuk dibincangkan.",
          reviewDocuments: "Semak dokumen sumber",
          restart: "Mula semula analisis garis panduan",
          restartPending: "Sedang memulakan semula…",
          restartToastTitle: "Mula semula diminta",
          restartToastDescription:
            "Kami sedang membina semula kad skor NCCN. Segarkan semula halaman ini sebentar lagi untuk melihat keputusan yang dikemas kini.",
          restartToastErrorTitle: "Mula semula gagal",
          restartToastErrorDescription:
            "Kami tidak dapat memulakan semula analisis garis panduan. Cuba lagi sebentar lagi atau hubungi sokongan.",
          analyzeToastTitle: "Analisis garis panduan dimulakan",
          analyzeToastDescription:
            "Sedang membina semula penjajaran NCCN sekarang. Segarkan semula sebentar lagi untuk melihat keputusan.",
          analyzeToastErrorTitle: "Gagal memulakan analisis",
          analyzeToastErrorDescription: "Sila cuba lagi atau hubungi sokongan.",
        },
      },
      card: {
        alignmentLabel: "Penjajaran garis panduan",
        updated: "Dikemas kini {time}",
        noSummary: "Tiada ringkasan tersedia.",
        sections: {
          summary: "Ringkasan",
          recommendations: "Cadangan",
          gaps: "Jurang untuk ditangani",
          education: "Pendidikan",
        },
        statusPending: "status belum selesai",
        status: {
          analysisFailed: "Analisis Gagal",
          initializing: "Memulakan…",
          loadingContext: "Memuatkan Konteks Pesakit…",
          analyzingCompliance: "Menganalisis Pematuhan…",
          pending: "Menunggu…",
        },
        alignmentScore: "Skor penjajaran: {score} / 100",
      },
      selection: {
        step1Title: "Langkah 1: Pilih garis panduan",
        step1Description:
          "Pilih garis panduan klinikal NCCN untuk menganalisis pelan penjagaan anda.",
        getSuggestions: "Dapatkan cadangan AI",
        getSuggestionsLoading: "Sedang mendapatkan cadangan AI…",
        dividerLabel: "atau",
        browseAllLabelTemplate: "Lihat semua garis panduan ({count})",
        previousAnalysesTitle: "Analisis terdahulu",
        previousAnalysesAnalyzedTemplate: "Dianalisis pada {time}",
        selectedGuidelineTitle: "Garis panduan yang dipilih",
        changeButtonLabel: "Tukar",
        analysisReportTitle: "Laporan Analisis",
        step2DescriptionTemplate:
          "Analisis pelan penjagaan anda berbanding garis panduan NCCN {guideline}.",
        runAnalysis: "▶ Jalankan analisis",
        runAnalysisLoading: "Sedang memulakan analisis…",
        dialog: {
          title: "Garis panduan yang dicadangkan AI",
          description:
            "Berdasarkan dokumen perubatan dan profil kesihatan anda",
          analyzing: "Sedang menganalisis data kesihatan anda…",
          errorHint:
            "Muat naik dokumen perubatan atau tunggu sehingga pemprosesan selesai, kemudian cuba lagi.",
          confidenceLabel: "Keyakinan:",
          select: "Pilih",
          cancel: "Batal",
          browseAll: "Lihat semua garis panduan",
          emptyLoading: "Sedang menjana cadangan AI…",
          emptyNoSuggestions:
            "Tiada cadangan tersedia. Sila muat naik dokumen perubatan terlebih dahulu.",
          paymentRequiredToast:
            "Tambah kredit untuk terus menggunakan cadangan AI.",
          paymentRequiredMessage:
            "Anda memerlukan kredit untuk mendapatkan cadangan AI.",
          snapshotMissingError:
            "Kami belum menjumpai sebarang dokumen yang diproses. Sila muat naik rekod perubatan dan tunggu sehingga pemprosesan selesai.",
          genericError: "Gagal mendapatkan cadangan AI. Sila cuba lagi.",
        },
        toasts: {
          guidelineSelectedTemplate: "Dipilih: {guideline}",
        },
        languageMismatch: {
          title:
            "Bahasa analisis terdahulu tidak lagi sepadan dengan akaun anda",
          description:
            "Bahasa akaun ialah satu-satunya sumber kebenaran. Sebahagian analisis/tugasan garis panduan lama dijana dalam bahasa lain, jadi ia disembunyikan di sini.",
          regenerateButton: "Jana semula dalam bahasa akaun",
          selectHint:
            "Pilih garis panduan, kemudian jalankan analisis baharu untuk memuat semula hasil dalam bahasa akaun semasa anda.",
        },
        creditsRequired: {
          title: "Kredit Diperlukan",
          descriptionTemplate:
            "Anda tidak mempunyai kredit yang mencukupi untuk menjalankan analisis ini. Setiap analisis memerlukan {credits} kredit.",
          button: "Beli Kredit",
        },
        allGuidelines: {
          title: "Semua Garis Panduan NCCN",
          description:
            "Pilih garis panduan yang paling sesuai dengan keadaan anda",
        },
      },
      analysis: {
        inProgressTitle: "Analisis sedang dijalankan",
        inProgressDescriptionFallback:
          "Analisis garis panduan anda sedang dijalankan…",
        reportTitle: "Laporan strategi 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "Bukan nasihat perubatan",
          disclaimerDescription:
            "Ini untuk maklumat sahaja. Ia mungkin tidak lengkap jika rekod tiada dan tidak boleh menggantikan rawatan perubatan.",
          summaryTitle: "Apa yang dinyatakan",
          summaryDescription:
            "Ringkasan ringkas berdasarkan rekod yang anda muat naik.",
          nextStepsTitle: "Apa yang perlu dibuat seterusnya",
          nextStepsDescription:
            "Beberapa perkara untuk dibincangkan bagi membantu anda bersedia untuk janji temu seterusnya.",
          nextStepsBringToVisit:
            "Bawa ini ke janji temu seterusnya dan semak bersama doktor anda.",
          nextStepsUseQuestions:
            "Gunakan soalan di bawah untuk memandu perbualan.",
          missingInfoTitle: "Maklumat tiada yang mungkin penting",
          missingInfoNone: "Tiada ujian yang hilang ditanda dalam laporan ini.",
          openClinicalDetails: "Buka butiran klinikal",
          showClinicalDetails: "Tunjukkan butiran klinikal",
          hideClinicalDetails: "Sembunyikan butiran klinikal",
          clinicalDetailsTitle: "Butiran klinikal (pilihan)",
          clinicalDetailsDescription:
            "Bahagian terperinci yang boleh anda semak bersama pasukan penjagaan anda.",
          questionsTitle: "Soalan untuk doktor anda",
          questionsDescription:
            "Soalan utama yang diambil daripada laporan ini.",
          questionsEmpty:
            "Tiada soalan khusus dihasilkan. Tambah lebih banyak rekod dan cuba lagi, atau tanya doktor anda apa yang perlu diberi tumpuan seterusnya.",
          viewAllQuestions: "Lihat semua soalan",
        },
        toasts: {
          copied: "Laporan disalin ke papan klip.",
          copyFailed: "Gagal menyalin laporan.",
        },
        actions: {
          copyFullReport: "Salin laporan penuh",
          printReport: "Cetak laporan",
        },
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
        title: "Analisis garis panduan",
        stageLabel: "Kemajuan peringkat",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Kemajuan analisis",
        estimatedTime: "Biasanya mengambil masa 30–60 saat.",
        takingLonger:
          "Ini mengambil masa lebih lama daripada biasa. Sila tunggu…",
        canLeave:
          "Masih diproses. Anda boleh meninggalkan halaman ini dengan selamat.",
        retryAttemptTemplate: "Cubaan semula {current} daripada {max}",
        stages: {
          queued: {
            title: "Dalam barisan",
            description: "Analisis anda akan bermula tidak lama lagi…",
          },
          preparing: {
            title: "Menyediakan",
            description: "Memuatkan konteks pesakit dan rekod perubatan…",
          },
          analyzing: {
            title: "Menganalisis",
            description:
              "Membandingkan pelan penjagaan dengan garis panduan NCCN…",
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
      breadcrumb: "Pendapat Kedua",
      metaTitle: "Pendapat kedua yang bebas",
      title: "Pendapat kedua yang bebas",
      description:
        "Dapatkan semakan berstruktur tentang rekod anda yang mengetengahkan soalan untuk ditanya dan perkara yang perlu disemak semula. Gunakan ini apabila anda inginkan pandangan kedua sebelum janji temu seterusnya.",
      languageMismatch: {
        title: "Bahasa analisis terdahulu tidak lagi sepadan dengan akaun anda",
        description:
          "Bahasa akaun ialah satu-satunya sumber kebenaran. Sebahagian analisis garis panduan/pendapat kedua lama dijana dalam bahasa lain, jadi ia disembunyikan di sini.",
        regenerateButton: "Pergi ke Garis Panduan untuk jana semula",
      },
      printHeader: {
        title: "Laporan Pendapat Kedua Polaris",
        subtitle: "Semakan AI bebas terhadap diagnosis dan pelan rawatan",
      },
      reportActions: {
        copyFullReport: "Salin laporan penuh",
        printReport: "Cetak laporan",
      },
      emptyTitle: "Belum ada analisis garis panduan",
      emptyDescription:
        "Jalankan analisis garis panduan terlebih dahulu untuk membuka ciri pendapat kedua.",
      section: {
        latestAnalysisTemplate: "Analisis terkini {time}",
        generatedTemplate: "Dihasilkan {time}",
        unknownTime: "tidak diketahui",
        carePlanLabel: "Pelan rawatan anda",
        currentPlanDescription:
          "Kami secara automatik menggunakan konteks penjagaan terkini anda—tiada pemilihan garis panduan diperlukan.",
        latestRecordsTitle:
          "Menggunakan rekod terkini anda—tiada analisis terdahulu diperlukan.",
        latestRecordsSubtitle:
          "Dipautkan secara automatik ke rekod terkini anda.",
        viewDefaultQuestions: "Lihat soalan lalai",
        cardTitle: "Pendapat kedua yang bebas",
        noReportData: "Data laporan tidak tersedia.",
        inProgressTitle: "Pendapat kedua sedang dijana",
        inProgressDescriptionFallback: "Pendapat kedua anda sedang diproses…",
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
              "Berdasarkan biomarker yang tersedia, adakah terapi sasaran atau pendekatan perubatan tepat yang patut dipertimbangkan?",
          },
          gaps: {
            title: "Jurang kritikal:",
            description:
              "Apakah langkah seterusnya yang paling penting atau jurang maklumat utama yang perlu ditangani?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "Bukan nasihat perubatan",
        disclaimerDescription:
          "Ini untuk maklumat sahaja. Ia mungkin tidak lengkap jika rekod tiada dan tidak boleh menggantikan rawatan perubatan.",
        summaryTitle: "Apa yang dinyatakan",
        summaryDescription: "Ringkasan ringkas berdasarkan rekod anda.",
        keyTakeawaysTitle: "Perkara utama",
        nextStepsTitle: "Apa yang perlu dibuat seterusnya",
        nextStepsDescription:
          "Beberapa langkah seterusnya yang dicadangkan untuk anda semak bersama doktor.",
        actionsEmpty:
          "Tiada langkah seterusnya khusus disenaraikan dalam laporan ini.",
        viewActionPlan: "Lihat pelan tindakan penuh",
        questionsTitle: "Soalan untuk doktor anda",
        questionsDescription: "Soalan utama yang diambil daripada laporan ini.",
        questionsEmpty:
          "Tiada soalan khusus dihasilkan. Tambah lebih banyak rekod dan cuba lagi, atau tanya doktor anda apa yang perlu diberi tumpuan seterusnya.",
        viewAllQuestions: "Lihat semua soalan",
        showClinicalDetails: "Tunjukkan butiran klinikal",
        hideClinicalDetails: "Sembunyikan butiran klinikal",
        clinicalDetailsTitle: "Butiran klinikal (pilihan)",
        clinicalDetailsDescription:
          "Bahagian terperinci yang boleh anda semak bersama pasukan penjagaan anda.",
      },
      tabs: {
        overview: "Gambaran Keseluruhan",
        diagnosis: "Diagnosis",
        treatment: "Rawatan",
        critical: "Kritikal",
        actions: "Tindakan",
        candid: "Telus",
      },
      report: {
        fallback: {
          executiveSummary:
            "Pendapat kedua ini tidak dapat memuatkan butiran lengkap. Sila jalankan semula analisis jika anda memerlukan pandangan yang dikemas kini.",
          diagnosticCertaintyExplanation:
            "Butiran kepastian diagnosis tidak tersedia dalam laporan ini.",
          diagnosticQuality: "Tiada nota kualiti diagnostik disediakan.",
          treatmentAssessment:
            "Butiran penilaian rawatan tiada dalam laporan ini.",
          alignmentWithStandards:
            "Penjajaran dengan piawaian tidak disediakan.",
          candidAssessment: "Penilaian telus tidak tersedia.",
        },
        badges: {
          severity: {
            critical: "Kritikal",
            high: "Tinggi",
            moderate: "Sederhana",
          },
          priority: {
            critical: "Kritikal",
            important: "Penting",
            helpful: "Membantu",
          },
          urgency: {
            immediate: "Segera",
            high: "Tinggi",
            moderate: "Sederhana",
            routine: "Rutin",
          },
          confidence: {
            high: "Keyakinan Tinggi",
            moderate: "Keyakinan Sederhana",
            low: "Keyakinan Rendah",
          },
        },
        likelihood: {
          unknown: "Tidak Diketahui",
        },
        executiveSummary: {
          headerTitle: "Pendapat Kedua Bebas",
          labels: {
            overallConfidence: "Keyakinan Keseluruhan:",
            diagnosticCertainty: "Kepastian Diagnostik:",
          },
          sections: {
            executiveSummaryTitle: "Ringkasan Eksekutif",
            keyTakeawaysTitle: "Rumusan Penting",
            reportContainsTitle: "Kandungan Laporan Ini",
            diagnosticReviewTitle: "Semakan Diagnostik",
            treatmentOptionsTitle: "Pilihan Rawatan",
            criticalIssuesTitle: "Isu Kritikal",
            actionableGuidanceTitle: "Panduan Tindakan",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} diagnosis pembezaan, {tests} ujian disyorkan",
            treatmentTemplate:
              "{alternatives} rawatan alternatif, {trials} padanan ujian klinikal",
            criticalTemplate:
              "{redFlags} tanda amaran dikenal pasti, {gaps} jurang penjagaan dicatatkan",
            actionableTemplate:
              "{questions} soalan untuk pakar onkologi, {actions} tindakan pesakit",
          },
          disclaimer: {
            title: "📋 Ini adalah Pendapat Kedua Bebas",
            description:
              "Analisis ini memberikan perspektif klinikal yang baharu dan bebas mengenai kes anda. Ia direka untuk membantu anda bertanya soalan yang lebih baik dan membuat keputusan yang lebih termaklum bersama pasukan onkologi anda. Sentiasa bincangkan kandungan laporan ini dengan doktor anda sebelum membuat perubahan rawatan.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "Kepastian Tinggi",
            moderate: "Kepastian Sederhana",
            needsVerification: "Memerlukan Pengesahan",
            unavailable: "Penilaian tidak tersedia",
          },
          titles: {
            certaintyAssessment: "Penilaian Kepastian Diagnostik",
            differentialDiagnoses: "Diagnosis Pembezaan",
            recommendedTests: "Ujian Tambahan Disyorkan",
            summary: "Ringkasan Penilaian Diagnostik",
          },
          labels: {
            assessment: "Penilaian:",
            confidence: "Tahap Keyakinan:",
            explanation: "Penjelasan:",
            diagnosticDataQuality: "Kualiti Data Diagnostik:",
          },
          differentialDiagnoses: {
            calloutTitle: "Memahami Diagnosis Pembezaan:",
            calloutDescription:
              "Ini adalah keadaan alternatif yang berpotensi menjelaskan simptom atau penemuan anda. Kebarangkalian menunjukkan sejauh mana setiap alternatif itu mungkin berdasarkan data yang ada. Bincangkan perkara ini dengan pakar onkologi anda jika anda mempunyai kebimbangan.",
            empty: "Tiada diagnosis alternatif dikenal pasti",
            columns: {
              condition: "Keadaan",
              clinicalReasoning: "Penaakulan klinikal",
            },
          },
          recommendedTests: {
            calloutTitle: "Mengapa Ujian Tambahan Penting:",
            calloutDescription:
              "Ujian ini dapat memberikan kepastian diagnostik tambahan, membimbing pemilihan rawatan, atau menolak diagnosis alternatif. Ujian diutamakan mengikut kesegeraan. Bincangkan dengan pakar onkologi anda ujian mana yang sesuai untuk situasi anda.",
            empty: "Tiada ujian tambahan disyorkan pada masa ini",
            columns: {
              test: "Ujian",
              whyItHelps: "Mengapa ia membantu",
            },
          },
          summary: {
            goodTitle: "✓ Asas Diagnostik yang Kukuh",
            goodDescription:
              "Diagnosis nampaknya mantap dengan kepastian yang tinggi berdasarkan data yang ada. Tiada diagnosis alternatif yang ketara atau jurang ujian tambahan dikenal pasti.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "Penilaian Pendekatan Rawatan Semasa",
            alternativeOptions: "Pilihan Rawatan Alternatif",
            clinicalTrials: "Peluang Ujian Klinikal",
            emergingTherapies: "Terapi Baharu",
            summary: "Ringkasan Penilaian Rawatan",
          },
          labels: {
            assessment: "Penilaian:",
            alignmentWithStandards: "Penyelarasan dengan Standard:",
            evidence: "Bukti:",
            rationale: "Rasional:",
            tradeoffs: "Pertimbangan (Tradeoffs):",
            relevantBiomarkers: "Biomarker Berkaitan:",
            searchKeywords: "Kata Kunci Carian untuk ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "Memahami Alternatif Rawatan:",
            calloutDescription:
              "Ini adalah pilihan rawatan berasaskan bukti yang layak dipertimbangkan berdasarkan kes khusus anda. Setiap satu merangkumi tahap bukti (kekuatan data sokongan) dan kategori NCCN jika berkenaan. Bincangkan alternatif ini dengan pakar onkologi anda untuk memahami mana yang mungkin sesuai untuk anda.",
          },
          clinicalTrials: {
            calloutTitle: "Cara Mencari Ujian Klinikal yang Berkaitan:",
            calloutBeforeLink:
              "Gunakan kata kunci yang disediakan untuk mencari di",
            calloutAfterLink:
              "atau bincangkan dengan pakar onkologi anda tentang ujian yang sepadan dengan profil biomarker anda. Ujian klinikal boleh memberikan akses kepada rawatan terkini yang belum tersedia secara meluas.",
          },
          emergingTherapies: {
            calloutTitle: "Mengenai Terapi Baharu:",
            calloutDescription:
              "Ini adalah rawatan baharu yang sedang dibangunkan dan menunjukkan harapan untuk keadaan anda. Walaupun belum menjadi standard penjagaan, ia mungkin tersedia melalui ujian klinikal atau program penggunaan belas kasihan. Bincangkan dengan pakar onkologi anda sama ada ini mungkin relevan dengan situasi anda.",
          },
          summary: {
            goodTitle: "✓ Pendekatan Semasa Kelihatan Optimum",
            goodDescription:
              "Berdasarkan bukti semasa dan kes khusus anda, tiada pilihan rawatan alternatif yang ketara atau peluang ujian klinikal dikenal pasti yang akan menambah baik pendekatan semasa secara jelas. Ini menunjukkan bahawa pelan rawatan selaras dengan amalan terbaik.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "Disalin ke papan keratan",
            questionCopiedDescription: "Soalan disalin",
            allCopiedDescription: "Semua soalan disalin",
          },
          clipboard: {
            headerTitle:
              "Soalan untuk Pakar Onkologi Saya (daripada Laporan Pendapat Kedua)",
            contextLabel: "Konteks:",
            priorityLabels: {
              critical: "KRITIKAL",
              important: "PENTING",
              helpful: "MEMBANTU",
            },
          },
          questions: {
            title: "Soalan untuk Pakar Onkologi Anda",
            calloutTitle: "Cara Menggunakan Soalan-soalan Ini:",
            calloutDescription:
              "Soalan-soalan ini disesuaikan dengan situasi khusus anda dan diutamakan mengikut kepentingan klinikal. Soalan kritikal boleh menjejaskan keputusan rawatan dengan segera, manakala soalan penting menjelaskan strategi dan soalan yang membantu meningkatkan pemahaman. Salin soalan individu atau senarai penuh untuk dibawa ke janji temu anda yang seterusnya.",
            copyAll: "Salin Semua Soalan",
            whyThisMatters: "Mengapa ini penting:",
            copyQuestion: "Salin Soalan",
          },
          patientActions: {
            title: "Tindakan Pesakit Disyorkan",
            calloutTitle: "Mengambil Tindakan:",
            calloutDescription:
              "Ini adalah langkah konkrit yang boleh anda ambil untuk mengoptimumkan penjagaan anda. Tindakan diutamakan mengikut kesegeraan (Segera = dalam beberapa hari, Tinggi = dalam 1-2 minggu, Sederhana = janji temu seterusnya, Rutin = jangka panjang). Tandakan tindakan apabila anda menyelesaikannya.",
          },
          prep: {
            title: "Menyediakan Diri untuk Janji Temu Seterusnya",
            tipsTitle: "Petua untuk Perbincangan yang Produktif:",
            items: {
              shareTitle: "Kongsi laporan ini:",
              shareDescription:
                "Bawa salinan pendapat kedua ini (atau kongsi secara digital) dengan pakar onkologi anda sebelum atau semasa janji temu.",
              startTitle: "Mulakan dengan soalan kritikal:",
              startDescription:
                "Tangani soalan keutamaan tinggi terlebih dahulu jika masa suntuk.",
              notesTitle: "Ambil nota:",
              notesDescription:
                "Tulis (atau rakam dengan kebenaran) respons doktor anda untuk disemak kemudian.",
              clarifyTitle: "Minta penjelasan:",
              clarifyDescription:
                "Jika jawapan tidak jelas, minta doktor anda menjelaskan dalam istilah yang lebih mudah atau berikan sumber tambahan.",
              timeTitle: "Minta masa untuk membuat keputusan:",
              timeDescription:
                "Jika perubahan rawatan utama dibincangkan, tidak mengapa untuk meminta masa untuk berfikir atau mendapatkan input tambahan.",
            },
          },
          whyLabel: "Mengapa: ",
        },
        criticalIssues: {
          noIssues: {
            title: "Penilaian Penjagaan",
            goodTitle: "✓ Tiada Isu Kritikal Dikenal Pasti",
            goodDescription:
              "Tiada tanda amaran yang ketara atau jurang kritikal dikenal pasti dalam pendekatan penjagaan semasa. Ini menunjukkan bahawa penjagaan sedang diuruskan dengan sewajarnya berdasarkan maklumat yang ada.",
          },
          redFlags: {
            title: "Tanda Amaran (Red Flags)",
            calloutTitle: "Memahami Tanda Amaran:",
            calloutDescription:
              "Ini adalah corak atau isu yang membimbangkan yang memerlukan perhatian segera. Tanda amaran diutamakan mengikut tahap keterukan (Kritikal → Tinggi → Sederhana). Bincangkan penemuan ini dengan pakar onkologi anda secepat mungkin.",
          },
          gaps: {
            title: "Jurang dalam Penjagaan",
            calloutTitle: "Mengenai Jurang Penjagaan:",
            calloutDescription:
              "Ini adalah elemen penjagaan standard yang nampaknya hilang atau tidak lengkap berdasarkan maklumat yang ada. Jurang diutamakan mengikut kesegeraan (Segera → Tinggi → Sederhana → Rutin). Menangani jurang ini boleh meningkatkan hasil atau kualiti penjagaan.",
            potentialImpactLabel: "Kesan Berpotensi:",
          },
          guidance: {
            title: "Cara Menangani Isu-isu Ini",
            recommendedNextSteps: "Langkah Seterusnya yang Disyorkan:",
            steps: {
              reviewTitle: "Semak dengan Pakar Onkologi Anda:",
              reviewDescription:
                "Kongsi laporan pendapat kedua ini dengan pasukan penjagaan anda. Minta mereka menangani setiap tanda amaran dan jurang yang dikenal pasti.",
              prioritizeTitle: "Utamakan mengikut Tahap Keterukan/Kesegeraan:",
              prioritizeDescription:
                "Fokus dahulu pada isu kritikal/segera, kemudian selesaikan item keutamaan tinggi.",
              documentTitle: "Dokumenkan Respons:",
              documentDescription:
                "Simpan nota tentang cara pakar onkologi anda menangani setiap kebimbangan. Jika penjelasan tidak jelas, minta penjelasan lanjut.",
              considerTitle: "Pertimbangkan Pendapat Perubatan Kedua:",
              considerDescription:
                "Jika anda mempunyai kebimbangan tentang cara isu ditangani, anda mungkin ingin berunding dengan pakar onkologi lain secara bersemuka.",
            },
          },
        },
        candidAssessment: {
          title: "Penilaian Telus",
          calloutTitle: "Apa yang Disediakan oleh Bahagian Ini:",
          calloutDescription:
            "Ini adalah penilaian langsung dan jujur tentang situasi anda seolah-olah anda adalah ahli keluarga pakar onkologi yang memberikan pendapat kedua ini. Ia menyatukan semua penemuan menjadi panduan praktikal dan jelas tentang kekuatan dalam pendekatan semasa anda dan bidang yang membimbangkan.",
          quickReference: {
            title: "Rujukan Pantas: Di Mana Perlu Fokus",
            items: {
              onlyOne: {
                title:
                  "Jika anda hanya mempunyai masa untuk menyemak satu bahagian:",
                prefix: "Mulakan dengan tab",
                suffix:
                  "untuk mengenal pasti sebarang tanda amaran atau jurang yang memerlukan perhatian segera.",
              },
              doctorVisit: {
                title: "Jika anda sedang bersedia untuk lawatan doktor:",
                prefix: "Fokus pada tab",
                suffix:
                  ", yang mengandungi soalan yang diutamakan dan ciri salin ke papan keratan untuk persediaan mudah.",
              },
              treatmentOptions: {
                title: "Jika anda ingin meneroka pilihan rawatan:",
                prefix: "Semak tab",
                suffix:
                  "untuk alternatif berasaskan bukti, ujian klinikal, dan terapi baharu yang relevan dengan kes anda.",
              },
              diagnosisConcerns: {
                title: "Jika anda mempunyai kebimbangan tentang diagnosis:",
                prefix: "Semak tab",
                suffix:
                  "untuk penilaian kepastian diagnostik, diagnosis pembezaan, dan ujian tambahan yang disyorkan.",
              },
            },
          },
          reminders: {
            title: "Peringatan Penting",
            disclaimerTitle:
              "Ini adalah pendapat kedua, bukan pengganti pasukan penjagaan anda",
            disclaimerDescription:
              "Analisis ini berdasarkan dokumentasi yang ada dan garis panduan klinikal standard. Pakar onkologi anda mempunyai konteks tambahan tentang kes anda (status prestasi, komorbiditi, pilihan peribadi, faktor logistik) yang mempengaruhi keputusan rawatan. Gunakan laporan ini sebagai alat untuk perbincangan, bukan sebagai nasihat perubatan muktamad.",
            nextSteps: "Langkah Seterusnya:",
            items: {
              share:
                "Kongsi laporan ini dengan pakar onkologi dan pasukan penjagaan anda",
              discuss:
                "Bincangkan sebarang percanggahan antara penilaian ini dan pelan semasa anda",
              ask: "Minta doktor anda menangani kebimbangan atau jurang khusus yang dikenal pasti",
              consider:
                "Jika anda tetap tidak pasti, pertimbangkan pendapat kedua secara bersemuka dengan pakar onkologi lain",
              remember:
                "Ingat: Hak anda untuk memahami rawatan anda dan bertanya soalan",
            },
          },
        },
      },
      credits: {
        reserveError:
          "Sila tambah kredit untuk meneruskan. Kami tidak dapat menempah kredit untuk permintaan ini.",
        creditsRequiredTitle: "Kredit Diperlukan",
        notEnoughCredits:
          "Kredit tidak mencukupi. Setiap analisis memerlukan {credits} kredit.",
        couldNotReserve:
          "Kami tidak dapat menempah kredit untuk permintaan ini. Sila tambah kredit dan cuba lagi.",
        availableBalance: "{balance} kredit{s} tersedia",
        freeTrialRemaining:
          "{remaining} kredit{s_runs} percuma lagi ({total} kredit{s_credits} percubaan percuma)",
        purchaseButton: "Beli Kredit",
      },
      form: {
        summaryToggleLabel: "Tambah soalan fokus khusus (pilihan)",
        questionLabel: "Soalan khusus anda",
        counterTemplate: "{count} / 500 aksara",
        placeholder:
          "cth. Perlukah kita mempertimbangkan untuk beralih kepada terapi gabungan memandangkan keputusan imbasan terkini?",
        helper:
          "Soalan ini akan dijawab sebagai tambahan kepada soalan klinikal lalai di atas.",
        refreshingHelper:
          "Mengemas kini pendapat kedua anda—biasanya 2–5 minit.",
        submitLabel: "Minta pendapat kedua",
        submitQueuedLabel: "Dalam barisan",
        queuedHelper:
          "Kami akan memaklumkan anda apabila laporan siap (biasanya dalam 2–5 minit).",
      },
      list: {
        noOpinionYet:
          "Belum ada pendapat kedua dijana untuk garis panduan ini.",
      },
      toasts: {
        queuedTitle: "Permintaan pendapat kedua dihantar",
        queuedDescriptionTemplate:
          "{guideline} akan dikemas kini dalam beberapa minit.",
        errorTitle: "Tidak dapat memproses permintaan pendapat kedua",
        alreadyLatest: "Laporan terkini sudah sepadan dengan input semasa.",
        paymentRequired: "Tambah kredit untuk meminta pendapat kedua.",
        copied: "Laporan disalin ke papan klip.",
        copyFailed: "Gagal menyalin laporan.",
      },
      statuses: {
        queued: "Dalam barisan",
        processing: "Sedang diproses",
        completed: "Selesai",
        failed: "Gagal",
        unknown: "Tidak diketahui",
      },
      errors: {
        unknownIntent: "Permintaan tidak sah.",
        missingGuideline: "Pilihan garis panduan tiada.",
        serverConfiguration: "Ralat konfigurasi pelayan. Sila cuba lagi.",
        unexpected: "Sesuatu tidak kena. Sila cuba lagi.",
      },
      jobs: {
        title: "Permintaan pendapat kedua terkini",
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
        title: "Analisis pendapat kedua",
        stageLabel: "Kemajuan peringkat",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Kemajuan analisis pendapat kedua",
        estimatedTime: "Biasanya mengambil masa 1–2 minit.",
        takingLonger:
          "Ini mengambil masa lebih lama daripada biasa. Sila tunggu…",
        canLeave:
          "Masih diproses. Anda boleh meninggalkan halaman ini dengan selamat.",
        retryAttemptTemplate: "Cubaan semula {current} daripada {max}",
        unknownGuideline: "Analisis tafsiran garis panduan",
        stages: {
          queued: {
            title: "Dalam giliran",
            description:
              "Analisis pendapat kedua anda akan dimulakan tidak lama lagi…",
          },
          loadingAnalysis: {
            title: "Memuatkan analisis",
            description:
              "Memuatkan analisis tafsiran garis panduan dan konteks pesakit…",
          },
          generatingOpinion: {
            title: "Menjana pendapat",
            description:
              "Menganalisis pelan rawatan dan menjana penilaian klinikal yang bebas…",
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
    marketplace: {
      breadcrumb: "Sumbangan penyelidikan",
      pageTitle: "Sumbangan penyelidikan",
      pageDescriptionTemplate:
        "{name}, sumbang kepada penyelidikan yang diluluskan mengikut terma anda. Sertai bagi setiap kempen, batalkan pada bila-bila masa dan jejak pampasan di satu tempat.",
      nameFallback: "Pesakit",
      summaryCards: {
        earnings: {
          title: "Pendapatan sepanjang hayat",
          helper:
            "Jumlah pampasan daripada pembayaran yang diselaraskan dan dibiayai rakan kongsi merentas semua kempen.",
        },
        consents: {
          title: "Persetujuan aktif",
          valueTemplate: "{active} / {total}",
          helper:
            "Jejak bilangan kempen yang boleh menerima data tanpa pengenalan anda.",
          activeLabel: "Aktif",
        },
        privacy: {
          title: "Jaminan privasi",
          helper:
            "Anda kekal mengawal melalui persetujuan penyertaan bagi setiap kempen, kawalan pembatalan dan sejarah eksport. Pelepasan kekal dinyahdayakan sehingga pengesahan privasi diluluskan.",
          bullets: {
            encrypt:
              "Eksport disulitkan dengan pautan muat turun yang tamat tempoh.",
            audit:
              "Persetujuan, pembayaran, dan sejarah eksport direkodkan bagi setiap kempen.",
            revoke:
              "Membatalkan persetujuan menghentikan perkongsian masa hadapan serta-merta.",
          },
        },
      },
      empty: {
        title: "Tiada kempen sumbangan tersedia",
        description:
          "Anda akan melihat kempen penyelidikan yang layak di sini apabila Polaris mempunyai data berstruktur yang mencukupi untuk memadankan anda.",
        cta: "Semak dokumen",
      },
      header: {
        matches: "{count} padanan aktif",
      },
      safety: {
        title: "Keselamatan tiga langkah",
        bullets: {
          consent: "Persetujuan penyertaan mengawal setiap perkongsian.",
          payout:
            "Pampasan telus yang dibiayai rakan kongsi bagi setiap eksport.",
          exports: "Sejarah eksport penuh & jejak audit.",
        },
      },
      protection: {
        title: "Bagaimana kami melindungi data anda",
        description:
          "Setiap kempen menerbitkan organisasi penaja dan terma pampasan terlebih dahulu. Anda boleh membatalkan persetujuan serta-merta, dan anda akan sentiasa dapat menyemak sejarah eksport serta status pembayaran bagi setiap kempen.",
        rules: {
          title: "Peraturan program",
          items: {
            rndOnly: "R&D yang diluluskan sahaja—bukan pemasaran.",
            internalTraining:
              "Tiada latihan AI pihak ketiga. Latihan model dalaman Polaris dibenarkan.",
            compensation:
              "Pampasan dibiayai penaja bagi setiap eksport, dijejak dengan rujukan.",
            revocation:
              "Batalkan bila-bila masa; pembatalan membatalkan eksport dalam giliran serta-merta.",
          },
        },
        badges: {
          consentLogged: "Persetujuan direkodkan",
          payoutTracked: "Pembayaran dijejaki",
          exportAudited: "Eksport diaudit",
        },
        assistant: {
          button: "Minta pembantu Polaris menyemak teks persetujuan",
          toastTitle: "Perlukan bantuan?",
          toastDescription:
            "Pembantu boleh mendraf soalan untuk penyelaras penyelidikan.",
        },
      },
      cohortMatches: {
        title: "Padanan kohort",
        description:
          "Automasi setiap malam membandingkan penapis kohort dengan rekod terkini anda. Semak padanan di bawah sebelum memberikan persetujuan.",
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
          "Semak program yang layak, kemudian togol persetujuan apabila anda perlukan.",
        organizationFallback: "Kajian bebas",
        badge: {
          consented: "Persetujuan diberikan",
          review: "Semak",
        },
        rewardLabel: "Ganjaran {amount}",
        descriptionFallback: "Tiada penerangan tersedia.",
      },
      consent: {
        title: "Kokpit persetujuan",
        description:
          "Berikan, semak, atau batalkan akses untuk kempen yang dipilih. Perubahan berkuat kuasa serta-merta.",
        toggleLabel:
          "Benarkan Polaris berkongsi data tanpa pengenalan untuk kempen ini.",
        toggleHelper:
          "Anda boleh membatalkan persetujuan serta-merta. Pembatalan menghentikan eksport masa hadapan dan membatalkan kerja eksport dalam giliran.",
        receipt: {
          title: "Resit persetujuan",
          description:
            "Untuk kebolehauditan, Polaris menyimpan hash resit kriptografi bagi setiap kemas kini persetujuan (disimpan selama-lamanya).",
          hashLabel: "Hash resit",
          jsonTitle: "JSON resit",
          integrity: {
            verified: "Disahkan",
            unverified: "Tidak disahkan",
          },
          readOnlyDescriptionTemplate: "Resit baca sahaja untuk {name}",
          copy: "Salin hash",
          copied: "Disalin",
          copyError: "Kami tidak dapat menyalin hash tersebut. Cuba lagi.",
          unavailable: "Belum tersedia",
        },
        emptyState:
          "Pilih kempen untuk mengurus persetujuan dan menyemak pembayaran.",
        status: {
          pending: "Menunggu semakan",
          active: "Persetujuan aktif",
          revoked: "Dibatalkan",
        },
        revocationDialog: {
          title: "Batalkan persetujuan",
          description:
            "Beritahu kami mengapa anda membatalkan persetujuan. Kami merekodkan ini bersama sejarah pembayaran dan eksport untuk pematuhan.",
          reasonLabel: "Sebab (pilihan)",
          reasonPlaceholder: "Kongsikan sebab pembatalan persetujuan…",
          recentReferences: "Rujukan pembayaran terkini",
          noReferences:
            "Belum ada rujukan pembayaran. Anda masih boleh membatalkan serta-merta—perubahan berkuat kuasa segera.",
          cancel: "Batal",
          submit: "Batalkan persetujuan",
          submitting: "Membatalkan…",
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
          caption: "Sejarah eksport untuk kempen yang dipilih",
          table: {
            exported: "Dieksport",
            dataTypes: "Jenis data",
            records: "Rekod",
            paymentStatus: "Status pembayaran",
            reference: "Rujukan",
            download: "Muat turun",
          },
          actions: {
            generate: "Jana eksport",
            generating: "Menjana…",
            download: "Muat turun",
            downloadAria: "Muat turun eksport {format}",
            expired: "Pautan tamat tempoh",
            unavailable: "Belum tersedia",
            expiresLabel: "Pautan tamat tempoh {date}",
          },
        },
        batches: {
          title: "Kelompok pembayaran",
          description:
            "Pembayaran mengalir melalui giliran pembayaran Polaris. Anda boleh menyemak kelompok terkini di bawah.",
          empty: "Tiada kelompok pembayaran direkodkan lagi.",
          caption:
            "Kelompok pembayaran terkini yang diserahkan untuk pembayaran sumbangan",
          table: {
            batch: "Kelompok",
            processor: "Pemproses",
            items: "Item",
            submitted: "Diserahkan",
            status: "Status",
          },
        },
        payoutReferences: {
          title: "Rujukan pembayaran terkini",
          description:
            "Resit eksport dengan rujukan akan muncul di sini selepas kelompok diselaraskan.",
          copied: "Rujukan disalin ke papan keratan.",
          copiedBadge: "Disalin",
          copyLabel: "Salin rujukan pembayaran {reference}",
          copyError: "Kami tidak dapat menyalin rujukan tersebut. Cuba lagi.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Persetujuan diberikan",
          grantedDescription:
            "Polaris akan menyertakan data tanpa nama anda dalam eksport seterusnya.",
          revokedTitle: "Persetujuan dibatalkan",
          revokedDescription:
            "Eksport pada masa hadapan akan dihentikan serta-merta.",
          updateFailedTitle: "Tidak dapat mengemas kini persetujuan",
        },
        exports: {
          queuedTitle: "Eksport dalam giliran",
          queuedDescriptionTemplate: "{count} rekod dibariskan untuk eksport.",
          queuedDescriptionFallback:
            "Kerja eksport dibariskan. Pantau di bawah sehingga selesai.",
          failedTitle: "Gagal mengeksport data",
          queueNotConfigured: "Giliran eksport tidak dikonfigurasi.",
          releaseNotApproved:
            "Eksport penyelidikan dijeda sehingga pengesahan nyahpengenalan bebas dan semakan pelepasan selesai.",
          sectionRequired: "Pilih sekurang-kurangnya satu bahagian eksport.",
          startFailed:
            "Kami tidak dapat memulakan eksport tersebut. Sila cuba lagi sebentar lagi.",
        },
      },
      apiErrors: {
        campaignNotFound: "Kempen tidak ditemui.",
        campaignNotAcceptingResponses:
          "Kempen ini tidak menerima respons buat masa ini.",
        consentChangeNotConfirmed:
          "Tidak dapat mengesahkan perubahan persetujuan.",
      },
      tips: {
        title: "Petua sumbangan",
        description: "Kekal mengawal dengan peringatan pantas ini.",
        entries: {
          reviewConsent: {
            title: "Semak PDF persetujuan",
            description:
              "Setiap kempen memaut kepada teks persetujuannya yang mengikat secara sah. Polaris menyimpan setiap versi untuk kesediaan audit.",
          },
          trackPayouts: {
            title: "Jejak pembayaran",
            description:
              "Pembayaran tertunda akan bertukar kepada 'diserahkan' sebaik sahaja pekerja pembayaran memasukkan kelompok ke dalam baris gilir. Kami akan memaklumkan anda di laman utama pembantu.",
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
      metaTitle: "Keputusan makmal",
      breadcrumb: "Keputusan makmal",
      pageTitle: "Keputusan makmal",
      mobileSummary: {
        text: "Jejak keputusan makmal anda dari semasa ke semasa dengan analisis trend dan perbandingan julat rujukan.",
        nextStep: "Tambah bacaan baharu",
      },
      pageDescription:
        "Keputusan makmal yang diambil daripada rekod anda akan dipaparkan di sini secara automatik supaya anda boleh menjejak trend dan membandingkannya dengan julat rujukan. Tambahkan bacaan manual pada bila-bila masa.",
      header: {
        showingTemplate:
          "Menunjukkan {results} keputusan · {readings} bacaan keseluruhan · {flagged} di luar julat",
        toggleAll: "Tunjukkan semua",
        toggleFlaggedOnly: "Hanya di luar julat",
      },
      empty:
        "Tiada keputusan untuk penapis ini. Dokumen terkini akan mengisi jadual ini secara automatik—rekodkan bacaan secara manual jika anda memerlukannya lebih awal.",
      table: {
        test: "Ujian",
        biomarker: "Biopenanda",
        trend: "Trend",
        latestValue: "Nilai terkini",
        referenceRange: "Julat rujukan",
        date: "Tarikh",
        status: "Status",
      },
      dateUnknown: "Tarikh tidak diketahui",
      uploadedDateDetailTemplate: "Dimuat naik {date}",
      card: {
        readingsCount: "{count} bacaan",
        trendAria: "Carta trend {biomarker}",
        viewDescriptionAria: "Lihat perihalan untuk {biomarker}",
        latestValue: "Nilai terkini",
        referenceRange: "Julat rujukan",
        date: "Tarikh",
        status: "Status",
      },
      assistantSummary: {
        emptyNoNumeric:
          "Tiada trend keputusan makmal berangka untuk dipaparkan. Tambah nilai makmal bernombor untuk melihat trend.",
        emptyNoReadings:
          "Belum ada keputusan makmal direkodkan. Tambah nilai makmal pertama supaya pembantu dapat memaparkan trend dan amaran.",
        dateLabelTemplate: " pada {date}",
        flaggedOneTemplate:
          "Polaris menandakan 1 keputusan makmal. {biomarker} diukur pada {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris menandakan {count} keputusan makmal. {biomarker} diukur pada {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "Keputusan makmal ini menunjukkan trend dalam julat. {biomarker} terkini direkodkan pada {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "Kesemua {count} keputusan makmal berangka menunjukkan trend dalam julat. {biomarker} terkini direkodkan pada {value}{unit}{dateLabel}.",
        notAssessedOneTemplate:
          "Sumber tidak menyediakan julat rujukan, jadi Polaris tidak menilai sama ada {biomarker} berada dalam julat. Nilai terkini: {value}{unit}{dateLabel}.",
        notAssessedManyTemplate:
          "Julat rujukan tidak disediakan untuk {count} keputusan, jadi Polaris tidak menilai sama ada ia berada dalam julat. {biomarker} terkini: {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Status hanya membandingkan nilai terkini dengan julat rujukan yang direkodkan oleh sumber. Merah bermaksud di luar julat atau ditandakan oleh sumber.",
      status: {
        noRange: "Tiada julat ditetapkan",
        noRangeHelper: "Julat rujukan tidak disediakan",
        notAssessed: "Tidak dinilai",
        notAssessedHelper: "Sumber tidak menyediakan julat rujukan",
        flagged: "Ditanda oleh sumber",
        flaggedHelper: "Sumber menandakan keputusan ini sebagai tidak normal",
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
        title: "Tambah keputusan makmal",
        description:
          "Rekodkan keputusan makmal untuk memastikan trend sentiasa terkini dan membandingkannya dengan julat rujukan.",
        form: {
          biomarkerLabel: "Ujian",
          biomarkerPlaceholder: "cth. Hemoglobin atau CA 125",
          valueLabel: "Nilai",
          unitLabel: "Unit",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Julat rujukan (min)",
          refMaxLabel: "Julat rujukan (maks)",
          optionalPlaceholder: "Pilihan",
          observedLabel: "Direkod pada",
          saveButton: "Simpan bacaan",
          saving: "Menyimpan…",
          cancel: "Batal",
        },
      },
      toasts: {
        saved: "Keputusan makmal disimpan.",
        saveError: "Keputusan makmal itu tidak dapat disimpan. Cuba lagi.",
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
          title: "Biopenanda lain",
          description: "Bacaan yang tidak sesuai dengan kategori di atas.",
        },
        needsAttention: {
          title: "Perlu perhatian",
          description:
            "Keputusan di luar julat atau ditandakan tidak normal dalam laporan sumber.",
        },
        cancerBiomarkers: {
          title: "Biopenanda kanser",
          description:
            "Penanda tumor, penemuan molekul, IHC, MSI/MMR/TMB, PD-L1, serta keputusan kanser germa atau somatik.",
        },
        treatmentMonitoring: {
          title: "Pemantauan rawatan",
          description:
            "Kiraan darah, buah pinggang, hati, elektrolit, tiroid, pembekuan darah, dan ujian makmal lain yang lazimnya dipantau semasa penjagaan kanser.",
        },
        otherRelevant: {
          title: "Keputusan relevan lain",
          description:
            "Keputusan tidak normal atau berkaitan penjagaan yang tidak sesuai dengan bahagian utama.",
        },
      },
      historyDialog: {
        titleTemplate: "Sejarah {biomarker}",
        descriptionTemplate: "Melihat {count} bacaan dari semasa ke semasa",
        empty: "Tiada data tersedia",
        close: "Tutup",
      },
    },
    settings: {
      menu: {
        title: "Tetapan",
        account: "Akaun",
        credits: "Kredit",
        appearance: "Penampilan",
        language: "Bahasa",
        connections: "Sambungan",
        notifications: "Pemberitahuan",
        email: "E-mel",
        sessions: "Sesi",
        password: "Kata laluan",
      },
      pages: {
        account: {
          title: "Akaun",
          avatar: "Avatar",
          clickToChange: "Klik avatar untuk menukar gambar profil.",
          nameEmail: "Nama & E-mel",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "Log masuk semasa",
          signedInAs: "Anda sedang log masuk sebagai {email}",
          deleteAccount: "Padam akaun",
          deleteDescription: "Padam akaun anda secara kekal.",
          deleteDialog: {
            title: "Pengesahan akhir",
            descriptionTemplate:
              "Tindakan ini tidak boleh dibatalkan. Untuk mengesahkan, masukkan alamat e-mel {email}.",
            placeholderTemplate: "Taip {email} untuk mengesahkan",
          },
          errors: {
            invalidFormData: "Data borang tidak sah.",
            adminAccountCannotDelete: "Akaun pentadbir tidak boleh dipadam.",
            accountDeleted: "Akaun dipadam.",
            noAvatarToDelete: "Tiada avatar untuk dipadam.",
            avatarDeleted: "Avatar dipadam.",
            avatarUpdated: "Avatar dikemas kini.",
            invalidIntent: "Tindakan tidak sah.",
            unexpectedError: "Ralat tidak dijangka berlaku.",
          },
        },
        credits: {
          title: "Kredit",
          description:
            "Semak baki anda, tambah kredit, dan lihat penggunaan terkini.",
          addCredits: {
            title: "Tambah kredit",
            description:
              "Pembayaran diproses dengan selamat melalui {provider}.",
            helper:
              "Kredit tidak pernah luput dan boleh digunakan untuk analisis dikuasakan AI.",
            cta: "Tambah kredit dengan Stripe",
          },
          history: {
            title: "Transaksi terkini",
            description: "10 kemas kini kredit terkini anda.",
            empty: "Belum ada transaksi direkodkan.",
            headers: {
              date: "Tarikh",
              type: "Jenis",
              description: "Penerangan",
              amount: "Jumlah",
            },
          },
        },
        appearance: {
          title: "Penampilan",
          description:
            "Sesuaikan rupa aplikasi. Tukar antara tema cerah dan gelap secara automatik.",
          largeText: {
            title: "Teks besar",
            description: "Besarkan saiz teks dan jarak di seluruh aplikasi.",
          },
        },
        language: {
          title: "Bahasa",
          description:
            "Tetapkan bahasa pilihan anda untuk kandungan yang dijana AI dan ringkasan.",
          hint: "Tetapan ini menentukan bahasa untuk kandungan yang dijana AI dan ringkasan.",
          save: "Simpan keutamaan",
          saving: "Menyimpan…",
          toasts: {
            invalidSelection: "Pilihan bahasa tidak sah.",
            updated: "Keutamaan bahasa dikemas kini.",
          },
        },
        connections: {
          title: "Sambungan",
          description:
            "Anda boleh menyambungkan akaun anda kepada perkhidmatan pihak ketiga di bawah.",
          status: {
            connectedOnTemplate: "Disambungkan pada {date}",
            notConnected: "Tidak disambungkan",
          },
          actions: {
            connect: "Sambung",
            disconnect: "Putuskan sambungan",
            connecting: "Menyambung…",
            disconnecting: "Memutuskan sambungan…",
          },
          toasts: {
            connectFailed: "Gagal menyambung.",
            disconnectFailed: "Gagal memutuskan sambungan.",
          },
        },
        notifications: {
          title: "Pemberitahuan",
          description:
            "Pilih cara Polaris mengingatkan anda tentang kemas kini penjagaan.",
          toasts: {
            unsupportedAction: "Tindakan tidak disokong",
            channelsRequired:
              "Pilih sekurang-kurangnya satu saluran penghantaran.",
            updateFailed: "Tidak dapat mengemas kini keutamaan peringatan.",
            updated: "Keutamaan peringatan dikemas kini.",
          },
          form: {
            cardTitle: "Keutamaan peringatan",
            cardDescription:
              "Konfigurasi kekerapan, saluran penghantaran dan masa peringatan.",
            enableLabel: "Aktifkan peringatan",
            enableDescription:
              "Peringatan merangkumi ringkasan harian dokumen, ringkasan AI dan padanan ujian klinikal.",
            cadenceLabel: "Kekerapan",
            sendTimeLabel: "Masa peringatan (UTC)",
            timezoneLabel: "Zon masa",
            timezoneFootnote:
              "Pilihan zon masa disimpan untuk penyetempatan masa hadapan.",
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
            saving: "Menyimpan…",
          },
          upcoming: {
            title: "Jadual akan datang",
            description:
              "Jejak penghantaran terancang seterusnya dan penghantaran terkini.",
            nextReminder: "Peringatan seterusnya",
            disabled: "Peringatan sedang dinyahaktifkan.",
            recentTitle: "Penghantaran terkini",
            recentEmpty: "Tiada penghantaran peringatan direkodkan lagi.",
            table: {
              headers: {
                scheduled: "Dijadualkan",
                channel: "Saluran",
                status: "Status",
                sent: "Dihantar",
              },
              statuses: {
                sent: "Dihantar",
                failed: "Gagal",
                pending: "Menunggu",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "Ralat",
              errorDescription: "Gagal memuatkan statistik pemberitahuan.",
              cards: {
                totalTitle: "Jumlah Dihantar",
                totalSubtitle: "Pemberitahuan e-mel sepanjang masa",
                deliveredTitle: "Berjaya Dihantar",
                deliveredSubtitle: "Kadar kejayaan {rate}%",
                failedTitle: "Gagal",
                failedSubtitle: "Kadar kegagalan {rate}%",
                pendingTitle: "Menunggu",
                pendingSubtitle: "Menunggu penghantaran",
              },
              activity: {
                title: "Aktiviti Terkini",
                description:
                  "Aktiviti pemberitahuan e-mel dalam 7 hari terakhir",
                legendDaily: "Aktiviti Harian",
                legendSent: "Dihantar",
                legendFailed: "Gagal",
                emptyTitle: "Tiada aktiviti terkini",
                emptySubtitle:
                  "Aktiviti pemberitahuan anda akan muncul di sini",
              },
              quick: {
                title: "Metrik Prestasi",
                description: "Penunjuk prestasi penghantaran e-mel",
                successRate: "Kadar Kejayaan Penghantaran",
                avgDaily: "Purata E-mel Harian",
                perDaySuffix: "/hari",
                systemHealth: "Kesihatan Sistem",
                healthGood: "Baik",
                healthNeedsAttention: "Perlu Perhatian",
              },
            },
            history: {
              errorTitle: "Ralat",
              errorDescription: "Gagal memuatkan sejarah pemberitahuan.",
              headerTitle: "Sejarah E-mel",
              headerDescription:
                "Lihat sejarah pemberitahuan e-mel dan status penghantaran anda",
              totalTemplate: "{count} jumlah pemberitahuan",
              searchPlaceholder: "Cari pemberitahuan…",
              statusPlaceholder: "Tapis mengikut status",
              filterAll: "Semua Status",
              filterSent: "Dihantar",
              filterFailed: "Gagal",
              filterPending: "Menunggu",
              filterCancelled: "Dibatalkan",
              emptyTitle: "Tiada pemberitahuan ditemui",
              emptyAdjustFilters: "Cuba laraskan penapis anda",
              emptyWillAppear:
                "Anda akan melihat pemberitahuan e-mel anda di sini setelah ia dihantar",
              loadMore: "Muatkan Lagi (Akan Datang)",
              item: {
                toPrefix: "Kepada: ",
                sentTemplate: "Dihantar {date}",
                createdTemplate: "Dicipta {date}",
                showMore: "Tunjukkan Lagi",
                showLess: "Tunjukkan Kurang",
                idLabel: "ID Pemberitahuan:",
                errorLabel: "Ralat:",
                templateLabel: "Templat:",
              },
            },
          },
        },
        email: {
          title: "Pemberitahuan e-mel",
          description: "Urus keutamaan pemberitahuan e-mel dan langganan anda.",
          cardTitle: "Tetapan e-mel",
          cardDescription:
            "Tetapkan cara dan masa anda menerima pemberitahuan e-mel.",
          save: "Simpan Keutamaan",
          saving: "Menyimpan…",
          unsavedChanges: "Anda mempunyai perubahan yang belum disimpan",
          toasts: {
            saveSuccess: "Keutamaan pemberitahuan berjaya dikemas kini.",
            saveError: "Gagal mengemas kini keutamaan.",
          },
          enableLabel: "Aktifkan pemberitahuan e-mel",
          enableDescription: "Terima pemberitahuan e-mel daripada Polaris",
          enableDescriptionTemplate: "Terima pemberitahuan e-mel di {email}",
          frequencyLabel: "Kekerapan pemberitahuan",
          frequencyHelp:
            "Pilih seberapa kerap anda mahu menerima pemberitahuan",
          digestTimeLabel: "Masa ringkasan",
          digestTimeHelp: "Pukul berapa anda ingin menerima ringkasan anda?",
          categoriesLabel: "Kategori pemberitahuan",
          categoriesDescription:
            "Pilih jenis pemberitahuan yang anda ingin terima.",
          testEmail: {
            button: "E-mel Ujian",
            sendingLabel: "Menghantar…",
            firstNameFallback: "Pengguna ujian",
            successToast: "E-mel ujian berjaya dihantar.",
            errorToast: "Gagal menghantar e-mel ujian.",
          },
          frequencyOptions: {
            instant: "Serta-merta",
            daily: "Harian",
            weekly: "Mingguan",
            never: "Tidak Pernah",
          },
          categories: {
            appointments: {
              name: "Temu janji",
              description:
                "Terima pemberitahuan tentang temu janji akan datang",
            },
            documents: {
              name: "Dokumen",
              description:
                "Terima pemberitahuan apabila dokumen baharu dimuat naik",
            },
            messages: {
              name: "Mesej",
              description:
                "Amaran untuk mesej baharu daripada pasukan penjagaan anda",
            },
            biomarkers: {
              name: "Biopenanda",
              description:
                "Pemberitahuan untuk keputusan biopenanda dan amaran",
            },
            tasks: {
              name: "Tugasan & peringatan",
              description: "Peringatan untuk tugasan dan tarikh akhir",
            },
            system: {
              name: "Pemberitahuan sistem",
              description: "Kemas kini sistem penting dan pemberitahuan akaun",
            },
            marketing: {
              name: "Pemasaran & Kemas Kini",
              description: "Kemas kini produk, petua dan surat berita",
            },
          },
        },
        password: {
          title: "Kata laluan",
          changeTitle: "Tukar kata laluan",
          changeDescription:
            "Jika anda telah menetapkan kata laluan anda, anda boleh mengemas kininya di sini. Jika anda terlupa kata laluan anda, sila tetapkan semula di bawah.",
          resetTitle: "Tetapkan semula kata laluan",
          resetDescription:
            "Jika anda terlupa kata laluan anda, anda boleh menetapkannya semula di sini. Selain itu, jika anda telah mendaftar melalui GitHub / Google dan lain-lain, anda juga boleh menetapkan kata laluan anda di sini.",
          resetCta: "Tetapkan semula kata laluan ↗",
          dialog: {
            trigger: "Tukar Kata Laluan",
            title: "Tukar Kata Laluan",
            description:
              "Buat perubahan pada kata laluan anda di sini. Anda boleh menukar kata laluan dan menetapkan kata laluan baharu.",
            fields: {
              currentPassword: "Kata Laluan Semasa",
              newPassword: "Kata Laluan Baharu",
              confirmNewPassword: "Sahkan Kata Laluan Baharu",
            },
            actions: {
              save: "Simpan perubahan",
              saving: "Menyimpan…",
            },
            toasts: {
              success:
                "Kata laluan berjaya ditukar! Sesi lain telah dibatalkan.",
              error: "Ralat tidak dijangka berlaku.",
            },
          },
        },
        sessions: {
          title: "Sesi",
          description:
            "Jika perlu, anda boleh log keluar daripada semua sesi pelayar lain. Sesetengah sesi terkini dipaparkan di bawah, tetapi senarai ini mungkin tidak lengkap. Jika anda mengesyaki akaun anda mungkin terdedah, sila kemas kini kata laluan anda.",
          errorLoading: "Ralat memuatkan sesi.",
          refresh: "Segar semula",
          empty: "Tiada sesi ditemui.",
          toastSuccess: "Sesi lain berjaya dilog keluar.",
          toastError: "Ralat tidak dijangka telah berlaku.",
          revoke: {
            trigger: "Log keluar daripada sesi lain",
            title: "Adakah anda pasti?",
            description:
              "Adakah anda pasti mahu log keluar daripada sesi lain? Ini akan log keluar daripada semua sesi kecuali sesi semasa.",
            cancel: "Batal",
            confirm: "Log keluar",
            confirming: "Sedang log keluar…",
          },
          labels: {
            currentDevice: "Peranti semasa",
            ipAddress: "Alamat IP: {address}",
            unknownIp: "IP tidak diketahui",
            unknownSystem: "Sistem tidak diketahui",
            unknownBrowser: "Pelayar tidak diketahui",
            lastActive: "Aktif terakhir: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Tambah tugasan",
        addTaskDisabled: "Hanya pengurus boleh menambah tugasan baharu.",
        adding: "Sedang menambah…",
        add: "Tambah tugasan",
        addPlaceholder: "Tambah ke {column}",
        viewDetails: "Lihat butiran",
        moveUp: "Alih ke atas",
        moveDown: "Alih ke bawah",
        toPreviousColumn: "Ke lajur sebelumnya",
        toNextColumn: "Ke lajur seterusnya",
        dragHandleDescription: "Pemegang seret",
        caregiver: "Penjaga",
        unassigned: "Tidak ditugaskan",
        noDueDate: "Tiada tarikh akhir",
        due: "Tarikh akhir {date}",
        empty: {
          manage:
            "Belum ada tugasan. Tambah satu untuk menjadikan kerja lebih jelas.",
          view: "Tiada tugasan dalam lorong ini.",
        },
        reorderAriaLabel: "Susun semula tugasan {title}",
        normal: "Biasa",
        priority: {
          low: "Rendah",
          normal: "Biasa",
          high: "Tinggi",
          urgent: "Mendesak",
        },
        keyboardInstructions: {
          grab: "Fokus pada pemegang seret dan tekan Enter atau Space untuk mengambil tugasan ini, kemudian gunakan kekunci anak panah untuk mengalihkannya. Tekan Escape untuk batal.",
          grabbed:
            "Tugasan diambil. Gunakan kekunci anak panah untuk mengalih dalam lajur atau antara lajur. Tekan Enter untuk lepaskan atau Escape untuk batal.",
        },
        form: {
          title: "Butiran tugasan",
          currentlyIn: "Kini di {column}",
          titleLabel: "Tajuk",
          priorityLabel: "Keutamaan",
          dueDateLabel: "Tarikh akhir",
          descriptionLabel: "Keterangan",
          selectPriorityPlaceholder: "Pilih keutamaan",
          saveChanges: "Simpan perubahan",
          saving: "Menyimpan…",
          saveDueDate: "Simpan tarikh akhir",
          savingDueDate: "Menyimpan…",
          clearDueDate: "Padam tarikh",
          descriptionPlaceholder:
            "Tambah konteks atau langkah seterusnya untuk tugasan ini.",
        },
        lanes: {
          tasks: "Tugasan",
          todo: "Untuk dibuat",
          inProgress: "Sedang berjalan",
          review: "Semakan",
          done: "Selesai",
          notSet: "Tidak ditetapkan",
        },
        laneDescriptions: {
          todo: "Kerja sokongan baharu atau belum ditugaskan.",
          inProgress: "Ahli pasukan penjagaan sedang mengusahakan tugasan ini.",
          done: "Usaha dan susulan yang baru sahaja diselesaikan.",
        },
        summary: {
          lane: "Lorong",
          assignee: "Ditugaskan kepada",
          dueDate: "Tarikh akhir",
          priority: "Keutamaan",
          notSet: "Tidak ditetapkan",
        },
        activity: {
          title: "Sejarah aktiviti",
          loading: "Memuatkan aktiviti…",
          empty: "Belum ada aktiviti direkodkan.",
        },
        assignSelf: "Tugaskan kepada saya",
        clearAssignee: "Kosongkan penugasan",
        readOnly: {
          titleLabel: "Tajuk",
          descriptionLabel: "Perihalan",
          noDetails: "Belum ada butiran tambahan.",
          notice:
            "Anda boleh melihat tugasan ini tetapi hanya penjaga dengan akses pengurusan boleh mengeditnya.",
        },
        errors: {
          "patient-id-required": "ID pesakit diperlukan.",
          "permission-denied":
            "Anda tidak mempunyai kebenaran untuk mengurus tugasan.",
          "title-required": "Tajuk tugasan diperlukan.",
          "invalid-column": "Lajur tidak sah.",
          "invalid-due-date": "Tarikh akhir tidak sah.",
          "invalid-assignment": "Perubahan penugasan tidak sah.",
          "task-id-required": "ID tugasan diperlukan.",
          "invalid-description": "Keterangan tidak sah.",
          "invalid-priority": "Keutamaan tidak sah.",
          "no-changes": "Tiada perubahan dihantar.",
          "unsupported-action": "Tindakan tidak disokong.",
        },
        relativeFallback: "tidak lama lagi",
      },
    },
  },
};
