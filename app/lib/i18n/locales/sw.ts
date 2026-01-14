import { legalDocuments } from "../legal-documents";
import type { TranslationDictionaryOverride } from "../types";

export const sw: TranslationDictionaryOverride = {
  languageName: "Kiswahili",
  common: {
    home: "Nyumbani",
    labels: {
      patient: "Mgonjwa",
      you: "Wewe",
    },
    reports: {
      tagline: "Siri • Imetolewa na AI • Si ushauri wa matibabu",
      anonymousPatient: "Asiyejulikana",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "Mgonjwa",
        generated: "Imetolewa",
        reference: "Rejea",
        guideline: "Mwongozo",
        language: "Lugha",
        model: "Mfano",
        citations: "Nukuu",
        trials: "Majaribio ya kliniki",
        status: "Hali",
        agent: "Wakala",
        assessment: "Tathmini",
        complianceScore: "Alama ya kufuata",
        overallConfidence: "Ujasiri wa jumla",
      },
      markdown: {
        disclaimer:
          "**KANUSHO:** Ripoti hii ilitolewa na Polaris AI. Ni kwa madhumuni ya habari tu na haijumuishi ushauri wa matibabu, utambuzi, au matibabu. Kila mara shauriana na mtoa huduma wa afya aliyeidhinishwa.",
      },
      medicalDisclaimer: {
        label: "KANUSHO LA MATIBABU:",
        text: "Ripoti hii imetolewa na mfumo wa akili bandia (Polaris) na imekusudiwa kwa madhumuni ya habari na elimu tu. Haijumuishi ushauri wa matibabu, utambuzi, au matibabu. Maudhui yaliyotolewa hapa hayapaswi kutumiwa kama mbadala wa ushauri wa kitaalamu wa matibabu, utambuzi, au matibabu. Kila mara tafuta ushauri wa daktari wako au mtoa huduma mwingine wa afya aliyeidhinishwa kwa maswali yoyote uliyo nayo kuhusu hali ya matibabu. Usidharau kamwe ushauri wa kitaalamu wa matibabu au kuchelewa kuutafuta kwa sababu ya kitu ulichosoma kwenye ripoti hii.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Mgonjwa au Mwanafamilia",
      caregiver_support: "Timu ya Usaidizi",
      caregiver_family_doctor: "Daktari wa Familia",
      caregiver_oncologist: "Daktari wa Saratani",
      admin: "Msimamizi",
    },
    recommendations: {
      avoid: "Epuka",
      use_with_caution: "Tumia kwa tahadhari",
      acceptable: "Inakubalika",
    },
    actions: {
      signIn: "Ingia",
      signUp: "Jisajili",
      getStarted: "Anza Bure",
      startFreeToday: "Anza Bure Leo",
      seeHowItWorks: "Ona Jinsi Inavyofanya Kazi",
      signOut: "Ondoka",
      save: "Hifadhi",
      cancel: "Ghairi",
      delete: "Futa",
      edit: "Hariri",
      view: "Angalia",
      download: "Pakua",
      upload: "Pakia",
      search: "Tafuta",
      filter: "Chuja",
      addFilter: "Ongeza Kichujio",
      export: "Hamisha",
      remove: "Ondoa",
      clear: "Futa",
      more: "Zaidi",
      close: "Funga",
      confirm: "Thibitisha",
      submit: "Wasilisha",
      continue: "Endelea",
      back: "Nyuma",
      backToHome: "Rudi Nyumbani",
      goHome: "Nenda Nyumbani",
      reloadPage: "Pakia upya Ukurasa",
      scrollToTop: "Sogeza Juu",
      scrollToBottom: "Sogeza Chini",
    },
    a11y: {
      breadcrumb: "Njia ya mkato",
      analysisProgress: "Maendeleo ya uchambuzi",
      secondOpinionAnalysisProgress: "Maendeleo ya uchambuzi wa maoni ya pili",
    },
    languageSwitcher: {
      label: "Lugha",
      placeholder: "Chagua lugha",
    },
    passwordField: {
      show: "Onyesha nenosiri",
      hide: "Ficha nenosiri",
    },
    colorSchemeToggle: {
      toggleLabel: "Badilisha muonekano",
      lightTheme: "Nuru",
      darkTheme: "Giza",
      systemTheme: "Mfumo",
    },
    appLogo: {
      tagline: "Kuwezesha Wagonjwa",
    },
    avatarCropper: {
      changeImage: "Badilisha picha",
      uploadImage: "Pakia picha",
      userAvatar: "Picha ya mtumiaji",
      defaultAvatar: "Picha ya kawaida",
      removeImage: "Ondoa picha",
      uploadImageFile: "Pakia faili la picha",
      avatarCropperTitle: "Kihariri cha picha",
      avatarCropperDescription: "Sanduku la kihariri cha picha",
      zoomSlider: "Sogeza kukuza",
      cancel: "Ghairi",
      setAvatar: "Weka picha",
    },
    avatarSelector: {
      currentAvatarAlt: "Picha ya sasa",
      fileSizeError: "Ukubwa wa faili lazima uwe chini ya {maxSize}.",
      fileTypeError:
        "Aina za faili za .jpg, .jpeg, .png na .webp pekee ndizo zinazokubaliwa.",
      changeAvatar: "Badilisha picha",
      deleteAvatar: "Futa picha",
      addAvatar: "Ongeza picha",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'Faili "{file}" si aina inayokubaliwa.',
        maxFilesTemplate: "Unaweza kupakia upeo wa faili {maxFiles} pekee.",
        someFilesTooLargeTemplate:
          "Baadhi ya faili zinazidi ukubwa wa upeo wa {maxSize}.",
        fileTooLargeTemplateSingle:
          "Faili inazidi ukubwa wa upeo wa {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Kidokezo cha Polaris",
    },
    status: {
      loading: "Inapakia…",
      loadingIndicator: "Inapakia...",
      saving: "Inahifadhi…",
      deleting: "Inafuta…",
      signingOut: "Inatoka…",
      processing: "Inasindika…",
      reprocessing: "Inasindika tena…",
      updating: "Inasasisha…",
      creating: "Inaunda…",
      success: "Mafanikio",
      error: "Hitilafu",
      warning: "Onyo",
      info: "Habari",
      pending: "Inasubiri",
      ready: "Tayari",
      failed: "Imeshindwa",
      archived: "Imehifadhiwa",
      open: "Wazi",
      snoozed: "Imeahirishwa",
      cleared: "Imefutwa",
    },
    priorities: {
      low: "Chini",
      normal: "Kawaida",
      standard: "Kawaida",
      medium: "Kati",
      high: "Juu",
      urgent: "Haraka",
      critical: "Muhimu",
    },
    messages: {
      pleaseTryAgain: "Tafadhali jaribu tena",
      noResultsFound: "Hakuna matokeo yaliyopatikana",
      invalidRequest: "Ombi batili",
      failedToLoadImage: "Imeshindwa kupakia picha",
      unknown: "Haijulikani",
      unauthorized: "Haujaidhinishwa",
      forbidden: "Imezuiwa",
      profileIncomplete: "Wasifu haujakamilika",
      tooManyRequests: "Maombi mengi mno",
      internalServerError: "Hitilafu ya seva ya ndani",
      methodNotAllowed: "Njia hairuhusiwi",
      invalidJsonPayload: "Mzigo wa JSON batili",
      invalidJsonBody: "Mwili wa JSON batili",
      templateRequired: "Kiolezo kinahitajika",
      patientIdRequired: "ID ya mgonjwa inahitajika.",
      validationFailed: "Uthibitishaji umeshindwa",
      invalidIntent: "Nia batili",
      invalidAction: "Kitendo batili.",
      invalidColorScheme: "Muonekano batili",
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Aliangalia eneo la kazi la mgonjwa",
        viewedSummary: "Aliangalia muhtasari wa mgonjwa",
        viewedDocumentsTab: "Aliangalia kichupo cha hati",
        viewedMessagesTab: "Aliangalia kichupo cha ujumbe",
        viewedTasksTab: "Aliangalia kichupo cha kazi",
        viewedAccessTab: "Aliangalia kichupo cha ufikiaji",
        viewedDocument: "Aliangalia hati",
        viewedDocumentWithTitle: "Aliangalia hati: {title}",
        uploadedDocument: "Alipakia hati",
        uploadedDocumentWithTitle: "Alipakia hati: {title}",
        approvedExtraction: "Alithibitisha uchimbaji wa AI",
        approvedExtractionWithTitle:
          "Alithibitisha uchimbaji wa AI kwa: {title}",
        sentMessage: "Alituma ujumbe",
        markedMessagesRead: "Aliweka alama ujumbe umesomwa",
        markedMessagesReadWithCount: "Aliweka alama ujumbe {count} umesomwa",
        createdTask: "Aliunda kazi",
        createdTaskWithTitle: "Aliunda kazi: {title}",
        updatedTask: "Alisasisha kazi",
        updatedTaskWithTitle: "Alisasisha kazi: {title}",
        updatedTaskFieldWithTitle: "Alisasisha {field} kwa kazi: {title}",
        movedTask: "Alihamisha kazi",
        movedTaskWithDetails:
          'Alihamisha kazi "{title}" kutoka {from} kwenda {to}',
        changedAccessWithLevels:
          "Alibadilisha ufikiaji kutoka {prev} kwenda {newLevel}",
        updatedPermissions: "Alisasisha ruhusa",
        requestedManageAccess: "Aliomba ufikiaji wa usimamizi",
        approvedManageAccessRequest:
          "Alithibitisha ombi la ufikiaji wa usimamizi",
        deniedManageAccessRequest: "Alikataa ombi la ufikiaji wa usimamizi",
        adjustedCredits: "Alirekebisha salio",
        adjustedCreditsWithAmount: "Alirekebisha salio kwa {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Muda",
        actorName: "Jina la Mhusika",
        actorEmail: "Barua pepe ya Mhusika",
        actorRole: "Jukumu la Mhusika",
        patientName: "Jina la Mgonjwa",
        patientEmail: "Barua pepe ya Mgonjwa",
        action: "Kitendo",
        resourceType: "Aina ya Rasilimali",
        resourceId: "ID ya Rasilimali",
        description: "Maelezo",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Muhtasari wa Muktadha wa Mgonjwa",
        documentSummaries: "## Muhtasari wa Hati",
        selfReports: "## Ripoti za Kibinafsi",
        biomarkers: "## Alama za Kibaolojia",
        timeline: "## Ratiba",
        careTasks: "## Kazi za Matunzo",
        patientQuestions: "## Maswali ya Mgonjwa",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Tarehe",
            category: "Kundi",
            symptom: "Dalili",
            severity: "Ukali",
            notes: "Maelezo",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Alama ya Kibaolojia",
            value: "Thamani",
            flagged: "Iliwekwa alama",
            observed: "Iliyoonekana",
          },
        },
        timeline: {
          headers: {
            date: "Tarehe",
            type: "Aina",
            title: "Kichwa",
            description: "Maelezo",
          },
        },
        careTasks: {
          headers: {
            status: "Hali",
            category: "Kundi",
            priority: "Umuhimu",
            title: "Kichwa",
            due: "Muda",
          },
        },
      },
      defaults: {
        notReported: "Haijaripotiwa",
        unknown: "haijulikani",
        unknownDate: "tarehe isiyojulikana",
        symptomCategory: "dalili",
        unknownBiomarker: "Alama ya kibaolojia isiyojulikana",
        yes: "ndiyo",
        no: "hapana",
        eventType: "tukio",
        untitledEvent: "Tukio lisilo na kichwa",
        done: "tayari",
        open: "wazi",
        other: "nyingine",
        normalPriority: "kawaida",
        untitledTask: "Kazi isiyo na kichwa",
        dash: "—",
        recent: "hivi karibuni",
        sourceChat: "mazungumzo ya msaidizi",
        sourceDeepSearch: "utafutaji wa kina",
      },
      documentSummaryUnavailableTemplate:
        "Muhtasari haujapatikana kwa hati {id}",
      updatedTemplate: " _(imesasishwa {date})_",
    },
    tables: {
      defaults: {
        notReported: "Haijaripotiwa",
        untitledSource: "Chanzo kisicho na kichwa",
      },
      biomarkers: {
        headers: {
          observed: "Iliyoonekana",
        },
      },
    },
    shortcuts: {
      heading: "Njia za Mkato za Kibodi",
      descriptions: {
        goToDashboard: "Nenda Nyumbani",
        goToDocuments: "Nenda kwenye Hati",
        goToMessages: "Nenda kwenye Ujumbe",
        goToSettings: "Nenda kwenye Mipangilio",
        search: "Tafuta",
        newDocument: "Hati Mpya",
        toggleTheme: "Badilisha Muonekano",
        showHelp: "Onyesha Msaada",
        formSubmit: "Wasilisha fomu",
        formCancel: "Ghairi",
        formReset: "Anza upya fomu",
        table: {
          next: "Mstari unaofuata",
          previous: "Mstari uliopita",
          first: "Mstari wa kwanza",
          last: "Mstari wa mwisho",
          select: "Chagua mstari",
          open: "Fungua mstari",
        },
      },
    },
    pagination: {
      ariaLabel: "Ukurasa",
      pageOfTemplate: "Ukurasa wa {page} kati ya {total}",
      previous: "Iliyopita",
      next: "Inayofuata",
      goToPrevious: "Nenda kwenye ukurasa uliopita",
      goToNext: "Nenda kwenye ukurasa unaofuata",
      morePages: "Kurasa zaidi",
    },
    sidebar: {
      title: "Upau wa kando",
      mobileDescription: "Inaonyesha upau wa kando wa rununu.",
      toggleLabel: "Badilisha Upau wa Kando",
    },
    workspace: {
      viewModeLegend: "Hali ya kuona eneo la kazi",
    },
    brand: {
      polarisIconAlt: "Ikoni ya Polaris",
      polarisWordmarkAlt: "Alama ya Polaris",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Jina",
      email: "Barua pepe",
      password: "Nenosiri",
      confirmPassword: "Thibitisha Nenosiri",
      description: "Maelezo",
    },
    search: {
      quickPlaceholder: "Utafutaji wa haraka...",
      recent: "Hivi karibuni",
    },
    commandPalette: {
      title: "Palette ya Amri",
      description: "Tafuta amri ya kuendesha...",
    },
    assistant: {
      breadcrumb: "Msaidizi",
      heroTitle: "Eneo la Kazi la Msaidizi wa AI",
      heroDescription:
        "Endelea na mazungumzo, gusa vidokezo vya haraka, na upate majibu ya AI ya wakati halisi na ufahamu wa muktadha wenye akili.",
      sidebar: {
        title: "Mazungumzo",
        description: "Rudi kwenye mazungumzo yaliyopita au anza mapya.",
        newChatAria: "Anza gumzo jipya",
        empty:
          "Hakuna mazungumzo bado. Anza gumzo jipya ili kuanza safari yako inayowezeshwa na AI.",
      },
      header: {
        newConversation: "Mazungumzo Mapya",
        updatedAgo: "Imesasishwa {distance}",
        readyFirstMessage: "Tayari kwa ujumbe wako wa kwanza",
        messagesCount: "Ujumbe {count}",
      },
      conversation: {
        emptyState: {
          title: "Hakuna ujumbe bado",
          description: "Anza mazungumzo ili kuona ujumbe hapa",
        },
      },
      input: {
        placeholder:
          "Muulize msaidizi kwa muhtasari, hatua zinazofuata, au ufuatiliaji…",
        placeholderGeneric: "Ungependa kujua nini?",
      },
      toasts: {
        sendFailed: "Imeshindwa kutuma ujumbe. Tafadhali jaribu tena.",
        selectConversation: "Chagua mazungumzo kabla ya kutuma ujumbe.",
        waitStreaming: "Tafadhali subiri jibu la sasa limalizike.",
      },
      stats: {
        online: "Yuko Mtandaoni & Tayari",
        idle: "Hatumiki",
        prompts: "Vidokezo",
        responses: "Majibu",
        thisWeek: "wiki hii",
        flagged: "Iliwekwa alama",
        biomarkers: "alama za kibaolojia",
        latestDoc: "Hati ya hivi karibuni:",
        untitled: "Bila kichwa",
        nextEvent: "Tukio linalofuata:",
        onDate: "mwenye",
      },
      empty: {
        title: "Anza Mazungumzo Yako",
        description:
          "Uliza kuhusu hati zako, jiandae kwa ziara zijazo, au uombe muhtasari wa timu ya usaidizi. Msaidizi wako wa AI yuko hapa kukusaidia kila hatua.",
        features: {
          documentAnalysis: "Uchambuzi wa Hati",
          visitPreparation: "Maandalizi ya Ziara",
          healthSummaries: "Muhtasari wa Afya",
          biomarkerInsights: "Maarifa ya Alama za Kibaolojia",
        },
      },
      summaryCard: {
        title: "Muhtasari wa msaidizi",
        online: "Mtandaoni",
        idle: "Hatumiki",
        updated: "Imesasishwa {relative}",
        updatedFallback: "Imesasishwa muda mfupi uliopita",
      },
      ui: {
        quickPrompts: "Vidokezo vya Haraka",
        thinking: "Inafikiria...",
        thoughtShort: "Ilifikiria kwa sekunde chache",
        thoughtDuration: "Ilifikiria kwa sekunde {seconds}",
        usedSourcesTemplate: "Imetumia vyanzo {count}",
        send: "Tuma ujumbe",
        previousBranch: "Tawi lililopita",
        nextBranch: "Tawi linalofuata",
        branchPageTemplate: "{current} kati ya {total}",
      },
      attachments: {
        addPhotosOrFiles: "Ongeza picha au faili",
        uploadFiles: "Pakia faili",
        imageLabel: "Picha",
        fileLabel: "Kiambatisho",
        altFallback: "kiambatisho",
        removeAttachmentAria: "Ondoa kiambatisho",
        errors: {
          accept: "Hakuna faili zinazolingana na aina zinazokubalika.",
          maxFileSize: "Faili zote zinazidi ukubwa wa upeo.",
          maxFiles: "Faili nyingi mno. Baadhi hazikuongezwa.",
        },
      },
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | Kuwezesha Wagonjwa",
      description:
        "{app} husaidia wagonjwa na timu za usaidizi kupanga rekodi za matibabu, kufuatilia alama za kibaolojia, kutafsiri miongozo, kupata maarifa ya ziada kupitia utafutaji wa kina, na kuchunguza chaguzi za majaribio ya kliniki.",
    },
    hero: {
      badge: "Pata kila kitu unachohitaji kujua",
      title: "Uchambuzi wa kliniki uliowekwa kibinafsi unaoendeshwa na AI",
      highlight: "Maamuzi yako, yamewezeshwa na msaada wetu.",
      description:
        "Polaris iko hapa kila wakati kwa ajili yako na familia yako. AI yetu iliyofunzwa vizuri hutoa maarifa wazi na ya kibinafsi ili uweze kufanya maamuzi yenye ujasiri katika kila hatua ya matibabu.",
      primaryCta: "Anza Safari Yako",
      secondaryCta: "Jifunze Jinsi Tunavyosaidia",
      trustBadges: [
        "Anza bure",
        "Salio la bure unajisajili",
        "Faragha unayoweza kuamini (HIPAA/GDPR/PDPA)",
        "Mchango wa hiari wa R&D (fidia inapatikana)",
      ],
    },
    patients: {
      badge: "Kwa Wagonjwa na Familia",
      heading: "Gundua chaguzi bora za matibabu, pamoja.",
      description:
        "Polaris inachanganya uchambuzi wa hali ya juu wa AI na msaada wa kitaalamu—kutoka kuelewa utambuzi hadi kuchunguza majaribio ya kliniki yanayoleta tumaini jipya. Programu za mchango wa hiari wa R&D hukuruhusu kushiriki data isiyotambulika kwa masharti yako na kufuatilia fidia.",
      cta: "Anza Safari Yako ya Mgonjwa",
      features: {
        aiCompanion: {
          title: "Rafiki Yako wa Kibinafsi wa Afya wa AI",
          description:
            "Rafiki yako wa AI yuko hapa kusikiliza na kuelewa historia yako kamili ya afya. Inasaidia kufafanua utafiti, kuelezea matokeo ya vipimo, kukuandaa kwa miadi, na kukuongoza kwa upole kuelekea chaguzi za matibabu ya kibinafsi na majaribio ya kliniki.",
        },
        supportTeam: {
          title: "Mzunguko Wako wa Usaidizi, Karibu Daima",
          description:
            "Hauko peke yako kwenye safari hii. Alika familia na marafiki kwa urahisi kusaidia kusimamia miadi, kufuatilia maendeleo yako, na kufanya maamuzi muhimu na wewe, pamoja.",
        },
        documentHub: {
          title: "Kitovu Chako Salama cha Hati",
          description:
            "Sehemu salama na rahisi ya kupakia, kupanga, na kushiriki hati zako za matibabu. Kutoka matokeo ya maabara hadi ripoti za picha, kila kitu kimepangwa na kinapatikana unapohitaji.",
        },
      },
    },
    caregivers: {
      badge: "Kwa Timu Yako ya Usaidizi",
      heading: "Saidia wapendwa wako kwa uwazi na ujasiri.",
      description:
        "Iwe wewe ni familia, rafiki, au mwanachama wa timu ya usaidizi wa kitaalamu, Polaris inakupa zana na habari unazohitaji kutoa msaada bora zaidi.",
      cta: "Jiunge na Timu ya Usaidizi",
      features: {
        monitor: {
          title: "Mtazamo Wazi wa Safari Yao",
          description:
            "Ukurasa mmoja wa nyumbani ulioshirikiwa unakuonyesha hali ya kila mgonjwa aliyekualika, ili uweze kupata habari kwa muhtasari bila kuhitaji kupiga simu au kutuma ujumbe.",
        },
        coordinate: {
          title: "Uratibu wa Utunzaji Usio na Mfumo",
          description:
            "Wasiliana moja kwa moja na kwa usalama na wagonjwa. Pokea sasisho za wakati halisi juu ya dalili, dawa, na miadi, yote katika sehemu moja.",
        },
        assistant: {
          title: "Msaidizi wa AI kwa Timu Yako",
          description:
            "Pokea maarifa yanayotokana na data na uchambuzi wa mwenendo ili kujiandaa kwa ziara za daktari. Jihisi ukiwa na ujasiri ukijua maswali ya kuuliza na jinsi ya kuwasaidia bora.",
        },
      },
    },
    howItWorks: {
      heading: "Kuanza ni rahisi",
      description:
        "No complicated setup or training needed. Just a few simple steps to start coordinating care.",
      steps: {
        create: {
          step: "1",
          title: "Unda Akaunti Yako",
          description:
            "Kujisajili kama mgonjwa au mwanachama wa timu ya usaidizi ni haraka na rahisi—inachukua chini ya dakika mbili.",
        },
        connect: {
          step: "2",
          title: "Unganisha Mzunguko Wako wa Utunzaji",
          description:
            "Wagonjwa wanaweza kualika familia, marafiki, au washiriki wa timu ya usaidizi kujiunga na mzunguko wao. Washiriki wa timu ya usaidizi wanakubali tu mwaliko ili kuunganishwa.",
        },
        manage: {
          step: "3",
          title: "Simamieni Safari Yenu ya Afya, Pamoja",
          description:
            "Anza kupakia hati, kufuatilia dalili, kutuma ujumbe kwa usalama, na kupokea maarifa yenye msaada yanayotokana na AI.",
        },
      },
    },
    testimonials: {
      heading: "Hadithi halisi za tumaini na uwezeshaji",
      description:
        "Sikia kutoka kwa wagonjwa na familia ambao wamepata njia mpya na Polaris.",
      list: {
        sarah: {
          quote:
            "Polaris ilipata jaribio la kliniki ambalo nisingeweza kuligundua peke yangu. AI ilinisaidia kuelewa jinsi lingeweza kusaidia hali yangu maalum, na familia yangu ilikuwa hapo kusaidia uamuzi wangu. Ilituletea tumaini kubwa.",
          author: "Sarah M.",
          role: "Mgonjwa",
        },
        david: {
          quote:
            "Uchambuzi wa AI ulifunua mbinu mpya ya matibabu ambayo daktari wa mama yangu hakuwa ameifikiria. Tulileta habari hiyo kwenye miadi yake iliyofuata, na ilisababisha mabadiliko chanya katika mpango wake wa matibabu.",
          author: "David L.",
          role: "Msaidizi",
        },
        jennifer: {
          quote:
            "Kila wiki, Polaris hutoa utafiti wa hivi karibuni unaohusiana na hali ya baba yangu. Tunajihisi kuwa na uwezo zaidi tukijua hatukosi chaguzi zinazoweza kubadilisha maisha. Ukurasa wa nyumbani unaweka familia yetu nzima kwenye ukurasa mmoja.",
          author: "Jennifer K.",
          role: "Binti na Mratibu wa Utunzaji",
        },
      },
    },
    cta: {
      heading: "Anza safari yako kuelekea chaguzi bora za matibabu leo.",
      description:
        "Join a community of patients finding new hope through AI-powered research and clinical trial discovery, all while surrounded by the love and support of family and friends.",
      primaryCta: "Start Your Journey Free",
      secondaryCta: "Sign In to Your Account",
      footnote: "Free to start • No credit card required • You're in control",
    },
    footer: {
      description:
        "Helping you and your loved ones navigate the path to better health with compassionate AI and community support.",
      product: {
        title: "Bidhaa",
        links: {
          patients: "Kwa Wagonjwa na Familia",
          support: "Kwa Timu za Usaidizi",
          features: "Vipengele",
          pricing: "Bei",
        },
      },
      company: {
        title: "Kampuni",
        links: {
          about: "Kuhusu Sisi",
          privacy: "Sera ya Faragha",
          terms: "Masharti ya Huduma",
          security: "Usalama",
        },
      },
      support: {
        title: "Usaidizi",
        links: {
          docs: "Nyaraka",
          help: "Kituo cha Msaada",
          contact: "Wasiliana Nasi",
        },
      },
      legal:
        "© {year} {app}. Haki zote zimehifadhiwa. Huduma hii ni kwa madhumuni ya habari tu na si mbadala wa ushauri wa kitaalamu wa matibabu, utambuzi, au matibabu. Kila mara tafuta ushauri wa daktari wako au mtoa huduma mwingine wa afya aliyeidhinishwa kwa maswali yoyote uliyo nayo kuhusu hali ya matibabu.",
    },
  },
  legal: {
    documents: legalDocuments.sw,
  },
  emails: {
    footerCopyright: "© 2025 Polaris Health. Haki zote zimehifadhiwa.",
    verification: {
      subject: "Thibitisha akaunti yako ya Polaris Health",
      heroTitle: "Karibu kwenye Polaris Health",
      heroSubtitle: "Safari yako ya afya inaanzia hapa",
      heading: "Thibitisha Anuani Yako ya Barua Pepe",
      greeting: "Habari {name},,",
      intro:
        "Asante kwa kujiunga na Polaris Health! Ili kukamilisha usajili wako na kuanza kusimamia habari zako za afya, tafadhali thibitisha anuani yako ya barua pepe kwa kubofya kitufe hapa chini.",
      action: "Thibitisha Anuani ya Barua Pepe",
      copyInstruction: "Or copy and paste this link into your browser:",
      expiryLabel: "Important:",
      expiryDetail:
        "Kiungo hiki cha uthibitishaji kitaisha muda wake baada ya saa 24 kwa ajili ya usalama wako.",
      ignore:
        "Ikiwa hukuunda akaunti na Polaris Health, tafadhali puuza barua pepe hii.",
    },
    passwordReset: {
      subject: "Weka upya nenosiri lako la Polaris Health",
      heroTitle: "Kuweka Upya Nenosiri",
      heroSubtitle: "Linda akaunti yako",
      heading: "Weka Upya Nenosiri Lako",
      greeting: "Habari {name},,",
      intro:
        "Tumepokea ombi la kuweka upya nenosiri la akaunti yako ya Polaris Health. Ikiwa ulifanya ombi hili, tafadhali bofya kitufe hapa chini ili kuunda nenosiri jipya.",
      action: "Weka Upya Nenosiri",
      copyInstruction: "Or copy and paste this link into your browser:",
      expiryLabel: "Notisi ya Usalama:",
      expiryDetail:
        "Kiungo hiki cha kuweka upya nenosiri kitaisha muda wake baada ya saa 1 kwa ajili ya ulinzi wako.",
      ignore:
        "Ikiwa hukuomba kuwekwa upya kwa nenosiri, tafadhali puuza barua pepe hii. Akaunti yako inabaki salama.",
      supportNote:
        "Ikiwa unahitaji msaada zaidi, tafadhali wasiliana na timu yetu ya usaidizi.",
    },
    taskReminder: {
      common: {
        greeting: "Habari {name},,",
        labels: {
          task: "Kazi",
          due: "Muda",
          priority: "Umuhimu",
          category: "Kundi",
          notes: "Maelezo",
          createdBy: "Iliundwa na",
        },
        cta: "Angalia Kazi",
        signature: "Kila la heri,\nTimu ya Polaris Health",
      },
      created: {
        subject: "Kazi Mpya: {title}",
        heading: "Kazi Mpya Imeongezwa",
        intro: "Kazi mpya imeongezwa:",
        introWithCreator: "Kazi mpya imeongezwa na {creator}:",
        closing: "Unaweza kuangalia na kusimamia kazi hii wakati wowote.",
      },
      dueSoon: {
        subject: "Kumbusho: {title} inatakiwa ndani ya saa 24",
        heading: "Kazi Inatakiwa Karibuni",
        intro:
          "Hili ni kumbusho kwamba kazi ifuatayo inatakiwa ndani ya saa 24:",
        closing: "Usisahau kukamilisha kazi hii kabla ya muda kuisha!",
      },
      dueUrgent: {
        subject: "Haraka: {title} inatakiwa ndani ya saa 1",
        heading: "Kumbusho la Kazi ya Haraka",
        intro: "Kazi hii inatakiwa ndani ya saa 1:",
        closing: "Tafadhali kamilisha kazi hii haraka iwezekanavyo!",
      },
    },
    templates: {
      message_received: {
        subject: "Ujumbe Mpya kutoka kwa {{senderName}}",
        html: '<div><p>Habari {{firstName}},</p><p>Una ujumbe mpya kutoka kwa {{senderName}}.</p><p><strong>Imetumwa:</strong> {{sentTime}}</p><p>{{message}}</p><p><a href="{{messageUrl}}">Angalia ujumbe</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{firstName}},\nUna ujumbe mpya kutoka kwa {{senderName}} (imetumwa {{sentTime}}):\n{{message}}\nAngalia: {{messageUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}} amekualika kujiunge na timu yao ya usaidizi",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amekualika kujiunge na timu yao ya usaidizi kwenye Polaris Health.</p><p>Jukumu: {{relationship}}</p><p>Mwaliko unaisha muda: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Kubali mwaliko</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} amekualika kujiunge na timu yao ya usaidizi.\nJukumu: {{relationship}}\nMwaliko unaisha muda: {{expirationDate}}\nKubali: {{acceptInvitationUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} amekubali mwaliko wako",
        html: '<div><p>Habari {{patientName}},</p><p>{{caregiverName}} amekubali mwaliko wako.</p><p>Barua pepe: {{caregiverEmail}}</p><p>Uhusiano: {{relationship}}</p><p><a href="{{caregiversUrl}}">Simamia timu ya usaidizi</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{patientName}},\n{{caregiverName}} amekubali mwaliko wako.\nBarua pepe: {{caregiverEmail}}\nUhusiano: {{relationship}}\nSimamia: {{caregiversUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} amefuta mwaliko wako",
        html: "<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amefuta mwaliko wao kwako kujiunga na timu yao ya usaidizi.</p><p>Ikiwa hii haijatarajiwa, tafadhali wasiliana nao moja kwa moja.</p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>",
        text: "Habari {{caregiverName}},\n{{patientName}} amefuta mwaliko wao kwako kujiunga na timu yao ya usaidizi.\nIkiwa hii haijatarajiwa, tafadhali wasiliana nao moja kwa moja.\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_invitation_resent: {
        subject:
          "Kumbusho: {{patientName}} amekualika kwenye timu yao ya usaidizi",
        html: '<div><p>Habari {{caregiverName}},</p><p>Hili ni kumbusho kwamba {{patientName}} amekualika kwenye timu yao ya usaidizi.</p><p>Jukumu: {{relationship}}</p><p>Mwaliko unaisha muda: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Kubali mwaliko</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{caregiverName}},\nKumbusho: {{patientName}} amekualika kwenye timu yao ya usaidizi.\nJukumu: {{relationship}}\nMwaliko unaisha muda: {{newExpirationDate}}\nKubali: {{acceptInvitationUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_permission_updated: {
        subject: "Ruhusa zako kwa {{patientName}} zimesasishwa",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amesasisha ruhusa zako.</p><p>Iliyopita: {{previousPermission}}</p><p>Mpya: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Fungua eneo la kazi la usaidizi</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} amesasisha ruhusa zako.\nIliyopita: {{previousPermission}}\nMpya: {{newPermission}}\nFungua eneo la kazi: {{supportWorkspaceUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_access_revoked: {
        subject: "Ufikiaji wako kwa {{patientName}} umeondolewa",
        html: "<div><p>Habari {{caregiverName}},</p><p>{{patientName}} ameondoa ufikiaji wako kwa habari zake za afya.</p><p>Ikiwa hii haijatarajiwa, tafadhali wasiliana nao moja kwa moja.</p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>",
        text: "Habari {{caregiverName}},\n{{patientName}} ameondoa ufikiaji wako kwa habari zake za afya.\nIkiwa hii haijatarajiwa, tafadhali wasiliana nao moja kwa moja.\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_manage_access_approved: {
        subject:
          "{{patientName}} amethibitisha ombi lako la ufikiaji wa usimamizi",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amethibitisha ombi lako la ufikiaji wa usimamizi. Sasa unaweza kusimamia hati, ujumbe, na kazi.</p><p><a href="{{supportWorkspaceUrl}}">Fungua eneo la kazi la usaidizi</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} amethibitisha ombi lako la ufikiaji wa usimamizi. Sasa unaweza kusimamia hati, ujumbe, na kazi.\nFungua eneo la kazi: {{supportWorkspaceUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} amekataa ombi lako la ufikiaji wa usimamizi",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amekataa ombi lako la ufikiaji wa usimamizi. Bado una ufikiaji wa kuangalia tu.</p><p><a href="{{supportWorkspaceUrl}}">Fungua eneo la kazi la usaidizi</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} amekataa ombi lako la ufikiaji wa usimamizi. Bado una ufikiaji wa kuangalia tu.\nFungua eneo la kazi: {{supportWorkspaceUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} ameomba ufikiaji wa usimamizi",
        html: '<div><p>Habari {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) ameomba ufikiaji wa ngazi ya usimamizi ili kusaidia kupanga hati na kazi.</p><p><a href="{{dashboardUrl}}">Kagua ombi</a></p><p>Ikiwa tayari umeshajibu, unaweza kupuuza barua pepe hii.</p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) ameomba ufikiaji wa ngazi ya usimamizi ili kusaidia kupanga hati na kazi.\nKagua ombi: {{dashboardUrl}}\nIkiwa tayari umeshajibu, unaweza kupuuza barua pepe hii.\n\nKila la heri,\nTimu ya Polaris Health",
      },
      manage_access_request_decision: {
        subject: "Ombi lako la ufikiaji wa usimamizi lilikuwa {{decision}}",
        html: '<div><p>Habari {{caregiverName}},</p><p>Ombi lako la ufikiaji wa usimamizi kwa {{patientName}} lilikuwa {{decision}}.</p><p><a href="{{dashboardUrl}}">Fungua eneo la kazi</a></p><p>Kila la heri,<br/>Timu ya Polaris Health</p></div>',
        text: "Habari {{caregiverName}},\nOmbi lako la ufikiaji wa usimamizi kwa {{patientName}} lilikuwa {{decision}}.\nFungua eneo la kazi: {{dashboardUrl}}\n\nKila la heri,\nTimu ya Polaris Health",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "Barua pepe",
      passwordLabel: "Nenosiri",
      nameLabel: "Jina Kamili",
      newPasswordLabel: "Nenosiri Jipya",
      confirmPasswordLabel: "Thibitisha Nenosiri Jipya",
      emailPlaceholder: "baruapepe.yako@mfano.com",
      passwordPlaceholder: "Ingiza nenosiri lako",
      namePlaceholder: "Ingiza jina lako kamili",
      forgotPasswordLink: "Umesahau nenosiri lako?",
      backToSignIn: "Rudi kwenye Kuingia",
      orContinue: "Au endelea na",
      socialLoginWith: "Endelea na {provider}",
      sessionExpired:
        "Kwa ajili ya usalama wako, muda wako wa kuingia umeisha. Tafadhali ingia tena ili kuendelea.",
    },
    signIn: {
      title: "Karibu Tena",
      description: "Ingia kwenye akaunti yako ili kuendelea na safari yako.",
      button: "Ingia",
      buttonLoading: "Inaingia...",
      noAccount: "Hauna akaunti?",
      noAccountCta: "Unda moja sasa",
    },
    signUp: {
      title: "Unda Akaunti Yako",
      description:
        "Jiunge na jamii yetu ili kupata maarifa ya afya ya kibinafsi na msaada. Ni bure kuanza.",
      roleLegend: "Unajiunga nasi vipi leo?",
      roleHelper:
        "Hii inatusaidia kubinafsisha uzoefu wako. 'Timu ya Usaidizi' inajumuisha familia, marafiki, na yeyote anayesaidia katika utunzaji.",
      roles: {
        patient: {
          label: "Mimi ni Mgonjwa au Mwanafamilia",
          description:
            "Ninaendesha safari ya afya kwa ajili yangu au mpendwa wangu.",
        },
        caregiver_support: {
          label: "Mimi ni Mwanachama wa Timu ya Usaidizi",
          description: "Namsaidia mtu kwa kutoa utunzaji na msaada.",
        },
      },
      button: "Unda Akaunti",
      buttonLoading: "Inaunda Akaunti...",
      terms: {
        template: "Kwa kuendelea, unakubali {terms} zetu na {privacy}.",
        agreement:
          "Nimesoma na kukubaliana na {terms} na {privacy}, na kutambua {medicalDisclaimer}.",
        termsLabel: "Masharti ya Huduma",
        privacyLabel: "Sera ya Faragha",
        medicalDisclaimerLabel: "Kanusho la Matibabu",
      },
      hasAccount: "Tayari una akaunti?",
      hasAccountCta: "Ingia hapa",
    },
    forgotPassword: {
      title: "Umesahau Nenosiri Lako?",
      description:
        "Hakuna shida. Ingiza anuani yako ya barua pepe hapa chini na tutakutumia kiungo cha kuliweka upya.",
      placeholder: "Ingiza anuani yako ya barua pepe",
      button: "Tuma Kiungo cha Kuweka Upya",
      buttonLoading: "Inatuma...",
      successToast:
        "Kiungo cha kuweka upya nenosiri kimetumwa kwenye barua pepe yako!",
    },
    resetPassword: {
      title: "Weka Nenosiri Jipya",
      description:
        "Unda nenosiri jipya na thabiti kwa ajili ya akaunti yako. Lazima liwe na angalau herufi 8.",
      emailLabel: "Anuani ya barua pepe",
      button: "Weka Upya Nenosiri",
      buttonLoading: "Inaweka upya...",
      successToast:
        "Nenosiri limewekwa upya kwa mafanikio! Tafadhali ingia tena.",
    },
    betterError: {
      metaTitle: "Hitilafu ya Uthibitishaji",
      title: "Hitilafu ya Uthibitishaji",
      descriptionFallback:
        "Tumekumbana na tatizo wakati wa kushughulikia ombi lako. Tafadhali jaribu tena au wasiliana na mmiliki wa programu ikiwa tatizo litaendelea.",
      actions: {
        signIn: "Nenda kwenye kuingia",
        goHome: "Nipeleke nyumbani",
      },
      errorCodeTemplate: "Nambari ya hitilafu: {code}",
    },
    completeProfile: {
      titleTemplate: "Karibu, {name}! Hebu tuandae wasifu wako.",
      title: "Karibu! Hebu tuandae wasifu wako.",
      description:
        "Maelezo machache zaidi yatatusaidia kubinafsisha uzoefu wako na kukuunganisha na rasilimali sahihi.",
      roleLegend: "Jukumu lako kuu ni gani?",
      roleHelper:
        "Hii inatusaidia kuelewa jinsi utavyokuwa ukitumia Polaris. Unaweza kubadilisha hili baadaye kila wakati.",
      button: "Kamilisha Wasifu",
      buttonLoading: "Inahifadhi...",
      errors: {
        agreementRequired: "Lazima ukubaliane na masharti na vigezo.",
        saveFailed:
          "Hatukuweza kuhifadhi jukumu lako bado. Tafadhali jaribu tena.",
      },
    },
    errors: {
      invalidFormData: "Data ya fomu batili.",
      verifyEmailBeforeSignIn:
        "Tafadhali thibitisha anuani yako ya barua pepe kabla ya kuingia.",
      resendEmail: "Tuma tena Barua Pepe",
      signInFailed: "Kuingia kumeshindwa.",
      invalidLoginMethod: "Njia ya kuingia batili.",
      unexpectedError: "Hitilafu isiyotarajiwa imetokea.",
      signUpSuccessful:
        "Usajili umefanikiwa! Tafadhali kagua barua pepe yako kwa ajili ya kiungo cha uthibitishaji.",
      didntReceiveIt: "Hukuipata?",
    },
    pageTitles: {
      signIn: "Ingia",
      signUp: "Jisajili",
    },
    resendVerification: {
      title: "Tuma tena Barua Pepe ya Uthibitishaji",
      description:
        "Ingia anuani yako ya barua pepe ili kupokea kiungo kipya cha uthibitishaji",
      emailLabel: "Anuani ya barua pepe",
      emailPlaceholder: "baruapepe@mfano.com",
      submit: "Tuma Barua Pepe ya Uthibitishaji",
      submitting: "Inatuma...",
      tipsTitle: "Hukuipata barua pepe?",
      tips: [
        "Kagua folda yako ya spam au junk",
        "Hakikisha umeingiza anuani sahihi ya barua pepe",
        "Subiri dakika chache barua pepe ifike",
      ],
      alreadyVerified: "Tayari imethibitishwa?",
      signInCta: "Ingia",
      success:
        "Barua pepe ya uthibitishaji imetumwa! Tafadhali kagua sanduku lako la barua na folda ya spam.",
      invalidEmail: "Tafadhali ingiza anuani halali ya barua pepe",
      failedToSend:
        "Imeshindwa kutuma barua pepe ya uthibitishaji. Tafadhali jaribu tena.",
    },
  },
  notFound: {
    title: "Haijapatikana",
    message: "Ohoo! Hatuwezi kupata ukurasa huo.",
    content: "Haijapatikana",
    detail:
      "Inaonekana ukurasa unaotafuta haupo au unaweza kuwa umehamishwa. Hebu tukurudishe kwenye njia.",
    pageNotFoundDetail: "Ukurasa ulioombwa haukuweza kupatikana.",
  },
  errors: {
    unexpected: "Hitilafu isiyotarajiwa imetokea.",
    notFound404: "404 Haijapatikana",
    error: "Hitilafu",
    generic: "Hitilafu imetokea",
    operationFailed: "Operesheni imeshindwa",
    serverConfiguration: "Hitilafu ya usanidi wa seva. Tafadhali jaribu tena.",
    boundary: {
      title: "Ohoo! Kitu kimeenda vibaya",
      notFoundTitle: "Ukurasa haujapatikana.",
      unexpectedDetail:
        "Hitilafu isiyotarajiwa imetokea. Tafadhali jaribu tena.",
      stackTrace: "Ufuatiliaji wa mrundikano",
    },
  },
  validation: {
    password: {
      required: "Nenosiri linahitajika.",
      minLength: "Nenosiri lazima liwe na angalau herufi 8.",
      maxLength: "Nenosiri lazima liwe na herufi chini ya 32.",
    },
    name: {
      required: "Jina linahitajika.",
      minLength: "Jina lazima liwe na angalau herufi 3.",
    },
    adminName: {
      minLength: "Jina lazima liwe na angalau herufi 2.",
      maxLength: "Jina lazima liwe chini ya herufi 120.",
    },
    email: {
      required: "Barua pepe inahitajika.",
      tooLong: "Barua pepe lazima iwe chini ya herufi 190.",
      invalid: "Anuani ya barua pepe batili.",
    },
    token: {
      required: "Tokeni inahitajika.",
    },
    agreement: {
      required: "Lazima ukubaliane na masharti na vigezo.",
    },
    auth: {
      invalidProvider: "Mtoa huduma wa kuingia aliyeainishwa ni batili.",
      passwordConfirmationMismatch:
        "Nenosiri jipya na thibitisha nenosiri hailingani.",
    },
    todos: {
      titleRequired: "Kichwa cha kazi kinahitajika.",
      titleMinLength: "Kichwa cha kazi lazima liwe na angalau herufi 10.",
      titleMaxLength: "Kichwa cha kazi lazima liwe chini ya herufi 255.",
      patientIdRequired: "ID halali ya mgonjwa inahitajika.",
      dueDateFuture: "Tarehe ya muda lazima iwe ya baadaye.",
    },
    patientInsights: {
      numberInvalid: "Ingiza nambari halali.",
      valueRequired: "Thamani inahitajika.",
      observationDateRequired: "Tarehe ya uchunguzi inahitajika.",
      dateInvalid: "Ingiza tarehe halali.",
      biomarkerNameRequired: "Ingiza jina la alama ya kibaolojia.",
      biomarkerNameTooLong: "Jina la alama ya kibaolojia ni refu mno.",
      unitTooLong: "Kitengo lazima kiwe herufi 24 au chini.",
      minCannotExceedMax: "Kiwango cha chini hakiwezi kuzidi kiwango cha juu.",
      categoryRequired: "Chagua kundi.",
      categoryTooLong: "Kundi ni refu mno.",
      symptomTooLong: "Weka jina la dalili fupi.",
      severityInvalid: "Chagua kiwango cha ukali.",
      noteTooLong: "Weka maelezo chini ya herufi 2000.",
      noteOrSymptomRequired:
        "Tafadhali jumuisha maelezo au dalili ya kurekodi.",
    },
    adminPatients: {
      patientNameRequired: "Jina la mgonjwa linahitajika.",
      patientRequired: "Mgonjwa anahitajika.",
      patientIdRequired: "ID ya mgonjwa inahitajika.",
      supportConnectionRequired: "Uunganishaji wa usaidizi unahitajika.",
      relationshipIdRequired: "ID ya uhusiano inahitajika.",
      keepUnder190: "Weka hii chini ya herufi 190.",
      languageTooLong: "Lugha lazima iwe chini ya herufi 80.",
      dateFormatYyyyMmDd: "Tumia muundo wa YYYY-MM-DD.",
      permissionLevelRequired: "Chagua kiwango cha ruhusa.",
      relationshipTooLong: "Uhusiano lazima uwe chini ya herufi 120.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Jina la mlezi linahitajika.",
      caregiverRequired: "Mlezi anahitajika.",
      caregiverIdRequired: "ID ya mlezi inahitajika.",
      connectionRequired: "Uunganishaji unahitajika.",
      relationshipIdRequired: "ID ya uunganishaji inahitajika.",
      roleRequired: "Chagua jukumu.",
      permissionLevelRequired: "Chagua kiwango cha ruhusa.",
      relationshipTooLong: "Uhusiano lazima uwe chini ya herufi 120.",
    },
    adminUsers: {
      userIdRequired: "ID ya mtumiaji inahitajika.",
      amountRequired: "Kiasi kinahitajika.",
      amountInvalid: "Ingiza nambari nzima.",
      amountCannotBeZero: "Kiasi hakiwezi kuwa sifuri.",
      amountTooLarge: "Kiasi ni kikubwa mno.",
      reasonRequired: "Sababu inahitajika.",
      reasonTooLong: "Weka sababu chini ya herufi 190.",
    },
    file: {
      required: "Faili linahitajika.",
    },
  },
  todos: {
    title: "Kazi",
    addTask: "Ongeza Kazi",
    viewAllTasks: "Angalia kazi zote",
    createTaskTitle: "Unda Kazi Mpya",
    createTaskDescription:
      "Ongeza kazi mpya yenye maelezo, umuhimu, na tarehe ya muda.",
    assignedPatientRequired: "Unahitaji mgonjwa uliyepangiwa ili kuunda kazi.",
    summary: {
      caughtUp: "Umekamilisha kazi zote.",
      pendingTemplate: "Kazi zilizo wazi: {pending}",
      pendingOverdueTemplate:
        "Wazi: {pending} · Zilizopitwa na wakati: {overdue}",
    },
    emptyState: {
      title: "Hakuna kazi bado",
      description: "Ongeza kazi ili kuanza kufuatilia mpango wako wa utunzaji.",
    },
    noTasksFound: "Hakuna kazi zilizopatikana",
    noTasksFoundDetail: "Jaribu kurekebisha vichujio vyako au unda kazi mpya.",
    filters: {
      allTasks: "Kazi Zote",
      overdue: "Zilizopitwa na wakati",
      dueToday: "Zinatakiwa Leo",
      thisWeek: "Wiki Hii",
      completed: "Zilizokamilika",
      allPriorities: "Viwango Vyote vya Umuhimu",
      urgent: "Haraka",
      high: "Juu",
      normal: "Kawaida",
      low: "Chini",
      allCategories: "Makundi Yote",
      medication: "Dawa",
      appointment: "Miadi",
      exercise: "Mazoezi",
      diet: "Chakula",
      labWork: "Kazi ya Maabara",
      other: "Nyingine",
    },
    form: {
      patient: "Mgonjwa",
      selectPatient: "Chagua mgonjwa",
      taskTitle: "Kichwa cha Kazi",
      taskTitlePlaceholder: "Ingiza maelezo ya kazi",
      priority: "Umuhimu",
      selectPriority: "Chagua umuhimu",
      category: "Kundi",
      selectCategory: "Chagua kundi",
      dueDate: "Tarehe ya Muda (Hiari)",
      notes: "Maelezo (Hiari)",
      notesPlaceholder: "Ongeza maelezo ya ziada au maelekezo",
      addTask: "Ongeza Kazi",
      addingTask: "Inaongeza...",
    },
    item: {
      overdueBy: "Imepitwa na wakati kwa",
      due: "Muda",
      overdueByTemplate: "Imepitwa na wakati kwa {distance}",
      dueToday: "Inatakiwa leo",
      dueTemplate: "Inatakiwa {distance}",
    },
    errors: {
      patientRequired: "Mgonjwa anahitajika.",
      todoNotFound: "Kazi haijapatikana.",
      accessDenied: "Ufikiaji umekataliwa.",
    },
    apiErrors: {
      todoIdRequired: "ID ya kazi inahitajika.",
    },
  },
  userNav: {
    homePage: "Ukurasa wa Nyumbani",
    accountSettings: "Mipangilio ya Akaunti",
    adminPanel: "Paneli ya Usimamizi",
    logout: "Ondoka",
    avatarAlt: "Picha ya mtumiaji",
  },
  admin: {
    nav: {
      dashboard: "Nyumbani",
      auditLog: "Logi ya Ukaguzi",
      users: "Watumiaji",
      patients: "Wagonjwa",
      caregivers: "Walezi",
      systemSettings: "Mipangilio ya Mfumo",
      roles: "Majukumu",
      permissions: "Ruhusa",
      settings: "Mipangilio",
      cache: "Usimamizi wa Akiba",
    },
    userMenu: {
      accountSettings: "Mipangilio ya Akaunti",
      logout: "Ondoka",
      avatarAlt: "Picha ya mtumiaji",
    },
    patients: {
      pageTitle: "Wagonjwa",
      activeRecordsTemplate: {
        singular: "Rekodi 1 iliyo hai.",
        pluralTemplate: "Rekodi {count} zilizo hai.",
      },
      toasts: {
        deleted: "Mgonjwa ameondolewa.",
        deleteFailed: "Haiwezi kufuta mgonjwa.",
      },
      apiErrors: {
        "email-already-exists": "Mtumiaji mwenye barua pepe hiyo tayari yupo.",
        "email-already-in-use":
          "Mtumiaji mwingine tayari anatumia barua pepe hiyo.",
        "patient-load-failed":
          "Haiwezi kupakia maelezo ya mgonjwa. Tafadhali jaribu tena.",
        "patient-not-found": "Mgonjwa hajapatikana.",
        "support-email-required": "Barua pepe ya timu ya usaidizi inahitajika.",
        "support-email-not-caregiver":
          "Barua pepe hiyo ni ya akaunti ambayo si ya timu ya usaidizi.",
        "support-member-create-failed":
          "Haiwezi kuunda mwanachama wa timu ya usaidizi.",
        "support-connection-already-exists":
          "Mwanachama huyu wa timu ya usaidizi tayari ana uunganishaji.",
        "support-connection-load-failed":
          "Haiwezi kupakia uunganishaji wa usaidizi.",
        "support-connection-not-found":
          "Uunganishaji wa usaidizi haujapatikana.",
      },
      detail: {
        joinedTemplate: "Alijiunga {relative}",
        lastUpdatedTemplate: "Ilisasishwa mara ya mwisho {relative}",
        supportTeamDescription:
          "Simamia ufikiaji na mialiko ya timu ya usaidizi.",
        supportTeamEmpty: "Hakuna washiriki wa usaidizi bado.",
      },
      create: {
        title: "Mgonjwa mpya",
        description: "Unda rekodi mpya ya mgonjwa",
        addPatient: "Ongeza mgonjwa",
        fullName: "Jina kamili",
        email: "Barua pepe",
        preferredName: "Jina linalopendwa",
        preferredLanguage: "Lugha inayopendwa",
        primaryDiagnosis: "Utambuzi wa msingi",
        diagnosisStage: "Hatua ya utambuzi",
        careFacility: "Kituo cha utunzaji",
        oncologyLead: "Kiongozi wa onkolojia",
        dateOfBirth: "Tarehe ya kuzaliwa",
        cancel: "Ghairi",
        create: "Unda mgonjwa",
        creating: "Inaunda mgonjwa...",
        placeholders: {
          name: "Jordan Matthews",
          email: "mgonjwa@mfano.com",
          optional: "Hiari",
        },
        toasts: {
          added: "Mgonjwa ameongezwa.",
          saveFailed: "Haiwezi kuhifadhi mgonjwa.",
        },
      },
      edit: {
        trigger: "Hariri wasifu",
        title: "Hariri mgonjwa",
        description:
          "Sasisha maelezo ya mgonjwa. Mabadiliko yataonekana kwa timu yao ya usaidizi mara moja.",
        save: "Hifadhi mabadiliko",
        saving: "Inahifadhi...",
        toasts: {
          updated: "Mgonjwa amesasishwa.",
          updateFailed: "Haiwezi kusasisha mgonjwa.",
        },
      },
      table: {
        emptyMessage: "Hakuna wagonjwa bado.",
        notAvailable: "—",
        search: {
          placeholder: "Tafuta kwa jina au barua pepe",
          ariaLabel: "Tafuta wagonjwa",
          clearFilterAriaLabel: "Futa kichujio",
        },
        columns: {
          patient: "Mgonjwa",
          diagnosis: "Utambuzi",
          supportTeam: "Timu ya usaidizi",
          createdAt: "Iliundwa",
          preferredTemplate: "Inapendwa: {name}",
        },
        supportTeam: {
          activeTemplate: "Hai: {count}",
          pendingTemplate: "Inasubiri: {count}",
        },
        actions: {
          open: "Fungua",
          remove: "Ondoa",
        },
        deleteDialog: {
          title: "Futa rekodi ya mgonjwa?",
          description:
            "Hii inaondoa mgonjwa, hati zao, na uunganishaji wa usaidizi. Kitendo hiki hakiwezi kubatilishwa.",
          cancel: "Ghairi",
          confirm: "Futa",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "Mwanachama wa usaidizi",
            relationship: "Uhusiano",
            permissions: "Ruhusa",
            status: "Hali",
            invited: "Aliyalikwa",
            actions: "Vitendo",
          },
          fallbackSupportMember: "Mwanachama wa usaidizi",
        },
        removeDialog: {
          title: "Ondoa mwanachama wa usaidizi?",
          description: "Watapoteza ufikiaji wa mgonjwa huyu mara moja.",
        },
        toasts: {
          removed: "Mwanachama wa usaidizi ameondolewa.",
          removeFailed: "Haiwezi kuondoa mwanachama.",
        },
        add: {
          trigger: "Ongeza mwanachama wa usaidizi",
          title: "Alika mwanachama wa timu ya usaidizi",
          description:
            "Unganisha washiriki wa timu ya usaidizi, wanafamilia, au wataalamu wa kliniki kwa mgonjwa huyu.",
          fields: {
            relationship: "Uhusiano (hiari)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            email: "usaidizi@mfano.com",
            relationship: "kwa mfano Dada, Daktari wa Saratani",
            accessLevel: "Chagua ngazi",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Kuangalia tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            invite: "Alika usaidizi",
            inviting: "Inaalika...",
          },
          toasts: {
            added: "Mwanachama wa usaidizi ameongezwa.",
            addFailed: "Haiwezi kuongeza mwanachama wa usaidizi.",
          },
        },
        edit: {
          title: "Hariri ufikiaji",
          descriptionTemplate: "Rekebisha ruhusa au hali kwa ajili ya {name}.",
          supportMemberFallback: "mwanachama wa usaidizi",
          fields: {
            relationship: "Uhusiano (hiari)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            relationship: "kwa mfano Dada",
            accessLevel: "Chagua ngazi",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Kuangalia tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            save: "Hifadhi",
            saving: "Inahifadhi...",
          },
          toasts: {
            updated: "Mwanachama wa usaidizi amesasishwa.",
            updateFailed: "Haiwezi kusasisha mwanachama wa usaidizi.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "Walezi",
      activeRecordsTemplate: {
        singular: "Mlezi 1.",
        pluralTemplate: "Walezi {count}.",
      },
      toasts: {
        deleted: "Mlezi ameondolewa.",
        deleteFailed: "Haiwezi kufuta mlezi.",
      },
      apiErrors: {
        "email-already-exists": "Mtumiaji mwenye barua pepe hiyo tayari yupo.",
        "email-already-in-use":
          "Mtumiaji mwingine tayari anatumia barua pepe hiyo.",
        "invalid-role": "Chagua jukumu halali la mlezi.",
        "caregiver-load-failed":
          "Haiwezi kupakia maelezo ya mlezi. Tafadhali jaribu tena.",
        "caregiver-not-found": "Mlezi hajapatikana.",
        "patient-email-required": "Barua pepe ya mgonjwa inahitajika.",
        "patient-not-found": "Mgonjwa hajapatikana.",
        "patient-email-not-patient":
          "Barua pepe hiyo ni ya akaunti ambayo si ya mgonjwa.",
        "connection-already-exists":
          "Mlezi huyu tayari ameunganishwa na mgonjwa huyo.",
        "connection-load-failed": "Haiwezi kupakia uunganishaji wa mgonjwa.",
        "connection-not-found": "Uunganishaji wa mgonjwa haujapatikana.",
      },
      detail: {
        joinedTemplate: "Alijiunga {relative}",
        lastUpdatedTemplate: "Ilisasishwa mara ya mwisho {relative}",
        roleLabel: "Jukumu",
        statusLabel: "Hali",
        statusActive: "Hai",
        statusBanned: "Amepigwa marufuku",
        patientsDescription:
          "Simamia wagonjwa ambao mlezi huyu anaweza kuwafikia.",
        patientsEmpty: "Hakuna wagonjwa waliounganishwa bado.",
      },
      create: {
        title: "Mlezi mpya",
        description: "Unda akaunti mpya ya timu ya usaidizi",
        addCaregiver: "Ongeza mlezi",
        fullName: "Jina kamili",
        email: "Barua pepe",
        role: "Jukumu",
        create: "Unda mlezi",
        creating: "Inaunda mlezi...",
        placeholders: {
          name: "Alex Chen",
          email: "mlezi@mfano.com",
          role: "Chagua jukumu",
        },
        toasts: {
          added: "Mlezi ameongezwa.",
          saveFailed: "Haiwezi kuhifadhi mlezi.",
        },
      },
      edit: {
        trigger: "Hariri wasifu",
        title: "Hariri mlezi",
        description:
          "Sasisha maelezo ya mlezi. Mabadiliko yanahusu wagonjwa wote waliounganishwa.",
        save: "Hifadhi mabadiliko",
        saving: "Inahifadhi...",
        toasts: {
          updated: "Mlezi amesasishwa.",
          updateFailed: "Haiwezi kusasisha mlezi.",
        },
      },
      table: {
        emptyMessage: "Hakuna walezi bado.",
        notAvailable: "—",
        search: {
          placeholder: "Tafuta kwa jina au barua pepe",
          ariaLabel: "Tafuta walezi",
          clearFilterAriaLabel: "Futa kichujio",
        },
        columns: {
          caregiver: "Mlezi",
          patients: "Wagonjwa",
          createdAt: "Iliundwa",
        },
        patients: {
          activeTemplate: "Hai: {count}",
          pendingTemplate: "Inasubiri: {count}",
        },
        actions: {
          open: "Fungua",
          remove: "Ondoa",
        },
        deleteDialog: {
          title: "Futa akaunti ya mlezi?",
          description:
            "Hii inaondoa mlezi na uunganishaji wao wa mgonjwa. Kitendo hiki hakiwezi kubatilishwa.",
          cancel: "Ghairi",
          confirm: "Futa",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Mgonjwa",
            relationship: "Uhusiano",
            permissions: "Ruhusa",
            status: "Hali",
            invited: "Aliyalikwa",
            actions: "Vitendo",
          },
        },
        removeDialog: {
          title: "Ondoa uunganishaji wa mgonjwa?",
          description: "Watapoteza ufikiaji wa mgonjwa huyu mara moja.",
        },
        toasts: {
          removed: "Uunganishaji wa mgonjwa umeondolewa.",
          removeFailed: "Haiwezi kuondoa uunganishaji.",
        },
        add: {
          trigger: "Ongeza mgonjwa",
          title: "Unganisha mgonjwa",
          description: "Mpe mlezi huyu ufikiaji wa eneo la kazi la mgonjwa.",
          fields: {
            relationship: "Uhusiano (hiari)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            email: "mgonjwa@mfano.com",
            relationship: "kwa mfano Mlezi mkuu",
            accessLevel: "Chagua ngazi",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Kuangalia tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            connect: "Unganisha mgonjwa",
            connecting: "Inaunganisha...",
          },
          toasts: {
            added: "Mgonjwa ameunganishwa.",
            addFailed: "Haiwezi kuunganisha mgonjwa.",
          },
        },
        edit: {
          title: "Hariri ufikiaji",
          descriptionTemplate: "Rekebisha ruhusa au hali kwa ajili ya {name}.",
          fields: {
            relationship: "Uhusiano (hiari)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            relationship: "kwa mfano Mlezi mkuu",
            accessLevel: "Chagua ngazi",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Kuangalia tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            save: "Hifadhi",
            saving: "Inahifadhi...",
          },
          toasts: {
            updated: "Uunganishaji umesasishwa.",
            updateFailed: "Haiwezi kusasisha uunganishaji.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "Hakuna watumiaji waliopatikana.",
        selection: {
          selectAllAria: "Chagua wote",
          selectRowAria: "Chagua mstari",
        },
        search: {
          placeholder: "Tafuta kwa jina",
          ariaLabel: "Tafuta kwa jina",
          clearFilterAriaLabel: "Futa kichujio",
        },
        actions: {
          adjustCredits: "Rekebisha salio",
        },
        columns: {
          user: "Mtumiaji",
          id: "ID",
          role: "Jukumu",
          status: "Hali",
          emailVerified: "Barua pepe Imethibitishwa",
          createdAt: "Iliundwa Mnamo",
          credits: "Salio",
          rowActions: "Vitendo",
        },
        roles: {
          admin: "Msimamizi",
          user: "Mtumiaji",
        },
        status: {
          active: "Hai",
          banned: "Amepigwa marufuku",
        },
        emailVerified: {
          verified: "Imethibitishwa",
          notVerified: "Haijathibitishwa",
        },
        deleteDialog: {
          title: "Je, una uhakika kabisa?",
          descriptionTemplate:
            "Kitendo hiki hakiwezi kubatilishwa. Hii itafuta kabisa {count} waliochaguliwa watumiaji.",
          suffixPlural: "s",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "Rekebisha salio kwa ajili ya {name}",
          description:
            "Ongeza au punguza salio lililonunuliwa. Hii haibadilishi salio la majaribio ya bure.",
          currentBalance: "Salio la sasa",
          amountLabel: "Kiasi cha marekebisho",
          amountHelper:
            "Tumia nambari chanya kuongeza salio, au nambari hasi kupunguza.",
          reasonLabel: "Sababu",
          reasonPlaceholder:
            "kwa mfano, salio la ukarimu kwa muda wa kupumzika",
          submit: "Tumia marekebisho",
          submitting: "Inatumia…",
        },
        toasts: {
          updated: "Salio limesasishwa.",
          updateFailed: "Haiwezi kusasisha salio.",
        },
        apiErrors: {
          forbidden: "Imezuiwa",
          userNotFound: "Mtumiaji hajapatikana.",
          insufficientBalance: "Salio halitoshi kupunguza.",
          unknown: "Kitu kimeenda vibaya.",
        },
      },
    },
    dashboard: {
      metaTitle: "Nyumbani",
      breadcrumb: "Nyumbani",
      greetingTemplate: "👋 Habari, {name}",
      description:
        "Fuatilia operesheni za mchango wa R&D, kampeni, usafirishaji, na malipo.",
      metrics: {
        totalCampaigns: {
          title: "Jumla ya kampeni",
          helper: "Programu za mchango wa R&D zinazofuatiliwa",
        },
        activeConsents: {
          title: "Idhini hai",
          helper: "Uthibitisho wa wagonjwa kwenye kampeni zote",
        },
        pendingExports: {
          title: "Usafirishaji unaosubiri",
          helper: "Kazi zilizopangwa au zinazosindika",
        },
        pendingPayouts: {
          title: "Malipo yanayosubiri",
          helper: "Viingilio vya leja vinavyosubiri makundi",
        },
      },
      campaignManagement: {
        title: "Usimamizi wa kampeni",
        description:
          "Kagua hali, afya ya idhini, na anzisha malipo kwa kila kampeni.",
        headers: {
          campaign: "Kampeni",
          reward: "Tuzo",
          consents: "Idhini",
          pending: "Inasubiri",
          lastExport: "Usafirishaji wa mwisho",
          status: "Hali",
          actions: "Vitendo",
        },
        rewardTypeFallback: "kadi ya zawadi",
        consentsActive: "hai",
        consentsRevoked: "imeondolewa",
        pendingExportsLabel: "Usafirishaji",
        pendingRewardsLabel: "Tuzo",
        lastExportEmpty: "Hakuna usafirishaji",
        statusSelectLabel: "Chagua hali ya kampeni",
        queuePayouts: {
          idle: "Panga malipo",
          pending: "Inapanga…",
        },
      },
      recentConsents: {
        title: "Idhini za hivi karibuni",
        description:
          "Kagua uthibitisho wa wagonjwa na anzisha usafirishaji wa mwongozo.",
        headers: {
          patient: "Mgonjwa",
          campaign: "Kampeni",
          status: "Hali",
          updated: "Imesasishwa",
          export: "Hamisha",
        },
        statusActive: "Hai",
        statusRevoked: "Imeondolewa",
        patientUnknown: "Haijulikani",
        emailUnknown: "Hakuna barua pepe",
        exportButtons: {
          idle: "Omba usafirishaji",
          pending: "Inaomba…",
        },
      },
      audit: {
        title: "Shughuli ya ukaguzi",
        description:
          "Matukio ya hivi karibuni ya mchango wa R&D yaliyorekodiwa",
        realtime: "Wakati halisi",
        empty: "Hakuna viingilio vya ukaguzi bado.",
        actorSystem: "Mfumo",
        viewFullLog: "Angalia logi kamili ya ukaguzi",
      },
      exportJobs: {
        title: "Kazi za usafirishaji",
        description: "Usafirishaji wa kampeni uliopangwa na unaosindika",
        empty: "Hakuna kazi za usafirishaji zilizopatikana.",
        requestedByTemplate: "Iliombwa na {name}",
        created: "Iliundwa",
        completed: "Imekamilika",
        notAvailable: "—",
        errors: {
          export_section_required:
            "Angalau sehemu moja ya usafirishaji lazima ichaguliwe.",
          consent_required:
            "Idhini ya mgonjwa inahitajika kabla ya kusafirisha data ya kampeni.",
          unexpected_error: "Hitilafu isiyotarajiwa.",
        },
      },
      paymentBatches: {
        title: "Makundi ya malipo",
        description: "Wasilisho za hivi karibuni za malipo",
        empty: "Hakuna makundi ya malipo yaliyoundwa.",
        batchLabelTemplate: "Kundi {id}",
        itemCountTemplate: "vitu {count}",
        submitted: "Iliwasilishwa",
        notes: "Maelezo",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Hali ya kampeni imesasishwa",
        statusUpdateFailed: "Haiwezi kusasisha hali",
        payoutQueued: "Kundi la malipo limepangwa",
        payoutQueueFailed: "Haiwezi kupanga malipo",
        exportRequested: "Ombi la usafirishaji limewasilishwa",
        exportRequestFailed: "Haiwezi kuomba usafirishaji",
      },
      apiErrors: {
        forbidden: "Imezuiwa",
        missingIntent: "Nia inakosekana.",
        campaignReferenceMissing: "Rejea ya kampeni inakosekana.",
        invalidCampaignStatus: "Hali ya kampeni batili.",
        campaignNotFound: "Kampeni haijapatikana.",
        statusRequired: "Hali inahitajika.",
        patientReferenceMissing: "Rejea ya mgonjwa inakosekana.",
        patientConsentRequired: "Mgonjwa hana idhini hai kwa kampeni hii.",
        noPendingRewards: "Hakuna tuzo zinazosubiri kwa kampeni hii.",
        unsupportedIntent: "Nia ya usimamizi haitumiki.",
        internalServerError: "Hitilafu ya seva ya ndani.",
      },
    },
    auditLog: {
      metaTitle: "Logi ya Ukaguzi",
      breadcrumb: "Logi ya Ukaguzi",
      title: "Logi ya Ukaguzi",
      description:
        "Njia kamili ya ukaguzi kwa ajili ya uzingatiaji na ufuatiliaji wa usalama",
      stats: {
        totalEntries: "Jumla ya Viingilio",
        last24Hours: "Saa 24 Zilizopita",
        uniqueActors: "Wahusika wa Kipekee",
        uniquePatients: "Wagonjwa wa Kipekee",
      },
      export: {
        title: "Hamisha",
        fields: {
          format: "Muundo",
          actor: "Mhusika",
          action: "Kitendo",
          resourceType: "Aina ya Rasilimali",
          startDate: "Tarehe ya Kuanza",
          endDate: "Tarehe ya Kuisha",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Pakua Hamisho",
      },
      common: {
        allActors: "Wahusika wote",
        allActions: "Vitendo vyote",
        allResourceTypes: "Aina zote",
      },
      filters: {
        title: "Vichujio",
        actor: "Mhusika",
        action: "Kitendo",
        resourceType: "Aina ya Rasilimali",
        patientId: "ID ya Mgonjwa",
        patientIdPlaceholder: "Ingiza ID ya mgonjwa",
        clear: "Futa vichujio",
      },
      entries: {
        titleTemplate: "Viingilio vya Ukaguzi (jumla ya {total})",
        empty: "Hakuna viingilio vya ukaguzi vinavyolingana na vichujio vyako.",
        actorSystem: "Mfumo",
        patientTemplate: "Mgonjwa: {name} ({email})",
        resourceTemplate: "Rasilimali: {resourceId}",
        headers: {
          action: "Kitendo",
          actor: "Mhusika",
          patient: "Mgonjwa",
          resource: "Rasilimali",
          date: "Tarehe",
        },
      },
      relativeFallback: "hivi karibuni",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Eneo la Kazi la Usaidizi",
      subtitle: {
        caughtUp: "Umekamilisha kila kitu.",
        trackingTemplate: "Inafuatilia wagonjwa {count} wanaohitaji uangalizi.",
      },
      welcomeTemplate: "Karibu tena, {name}",
      welcomeFallbackName: "Timu ya Usaidizi",
      stats: {
        patientsInView: {
          label: "Wagonjwa wanaoonekana",
          help: "Inalingana na vichujio vyako",
        },
        highPriority: {
          label: "Umuhimu wa juu",
          help: "Arifa muhimu au za dharura",
        },
        unreadMessages: {
          label: "Ujumbe usiosomwa",
          help: "Mazungumzo yanayokungoja",
        },
        pendingInvites: {
          label: "Mialiko inayosubiri",
          help: "Mabadiliko ya ufikiaji ya kufuata",
        },
      },
      controls: {
        title: "Udhibiti wa foleni",
        description:
          "Rekebisha vichujio, tafuta wagonjwa, na pakia upya mwonekano wako.",
        searchPlaceholder: "Tafuta wagonjwa",
        searchAriaLabel: "Tafuta wagonjwa",
        searchButton: "Tafuta",
        sortAriaLabel: "Panga foleni",
        sortPlaceholder: "Panga foleni",
        sortOptions: {
          attention: "Mpangilio wa kawaida",
          severity: "Ukali wa juu zaidi",
          unread: "Vitu vingi visivyosomwa",
          name: "Jina A–Z",
        },
        refresh: "Pakia upya foleni",
        refreshing: "Inapakia upya...",
        configureAlerts: "Sanidi arifa",
      },
      filters: {
        labels: {
          all: "Wote",
          unread: "Bila Kusomwa",
          high: "Umuhimu wa Juu",
          "pending-invite": "Mialiko inayosubiri",
        },
        descriptions: {
          all: "Kila mgonjwa ambaye kwa sasa ana ishara ya uangalizi iliyo wazi.",
          unread: "Wagonjwa wenye ujumbe wa usaidizi usiosomwa.",
          high: "Onyesha tu arifa za ukali wa juu/muhimu.",
          "pending-invite":
            "Mialiko isiyokubaliwa au mabadiliko ya ufikiaji ya kufuata.",
        },
      },
      empty: {
        title: "Hakuna wagonjwa wanaohitaji uangalizi",
        description:
          "Ujumbe mpya, kazi, au hati zitakapofika, zitaonekana hapa moja kwa moja.",
      },
      pagination: {
        template: "Ukurasa {page} kati ya {totalPages} · {total} {unit}",
        unitSingular: "mgonjwa",
        unitPlural: "wagonjwa",
        previous: "Iliyopita",
        next: "Inayofuata",
      },
      patientCard: {
        needsAttention: "Inahitaji uangalizi",
        counts: {
          messages: "Ujumbe",
          tasks: "Kazi",
          documents: "Hati",
        },
        openWorkspace: "Fungua eneo la kazi",
        openWorkspaceAria: "Fungua eneo la kazi kwa ajili ya {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Ujumbe usiosomwa",
          singular: "Ujumbe 1 usiosomwa",
          pluralTemplate: "Ujumbe {count} usiosomwa",
        },
        overdue_todo: {
          label: "Kazi iliyopitwa na wakati",
          singular: "Kazi 1 iliyopitwa na wakati",
          pluralTemplate: "Kazi {count} zilizopitwa na wakati",
        },
        due_soon_todo: {
          label: "Kazi inayotakiwa karibuni",
          singular: "Kazi 1 inayotakiwa karibuni",
          pluralTemplate: "Kazi {count} zinazotakiwa karibuni",
        },
        new_document: {
          label: "Hati mpya",
          singular: "Hati 1 mpya",
          pluralTemplate: "Hati {count} mpya",
        },
        manual_review: {
          label: "Ukaguzi wa mwongozo",
        },
        pending_invite: {
          label: "Mwaliko unaosubiri",
        },
        guideline_alert: {
          label: "Arifa ya tafsiri ya mwongozo",
        },
        compliance_audit: {
          label: "Ukaguzi wa uzingatiaji",
        },
      },
      attentionReasons: {
        unread_message: "Ujumbe usiosomwa",
        overdue_todo: "Kazi iliyopitwa na wakati",
        due_soon_todo: "Kazi inayotakiwa karibuni",
        new_document: "Hati mpya",
        manual_review: "Ukaguzi wa mwongozo",
        pending_invite: "Mwaliko unaosubiri",
        guideline_alert: "Arifa ya tafsiri ya mwongozo",
        compliance_audit: "Ukaguzi wa uzingatiaji",
      },
      attentionReasonDescriptions: {
        unread_message:
          "A patient or support team member sent a new message that has not been acknowledged.",
        overdue_todo:
          "A support task assigned to this patient is past its due date.",
        due_soon_todo: "A task is approaching its due date within 48 hours.",
        new_document:
          "A recently uploaded document requires review or extraction approval.",
        manual_review:
          "An administrator or automated process flagged this patient for manual review.",
        pending_invite:
          "An invitation has not been accepted and is approaching expiration.",
        guideline_alert:
          "Mwongozo au matokeo ya maoni ya pili yanahitaji uangalizi.",
        compliance_audit:
          "Compliance or security flagged unusual activity that must be investigated.",
      },
    },
    layout: {
      metaTitle: "Eneo la Kazi la Mgonjwa",
      backToPatients: "Rudi kwa wagonjwa",
      overviewDescription:
        "Muhtasari wa eneo la kazi na kitovu cha ushirikiano kwa mgonjwa huyu.",
      fallbackPatientName: "Mgonjwa",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Jina linalopendwa",
      preferredNameFallback: "Haijawekwa",
      signedInAsLabel: "Umeingia kama",
      signedInAsFallback: "Timu ya Usaidizi",
      primaryDiagnosisLabel: "Utambuzi wa msingi",
      primaryDiagnosisFallback: "Haijakanaswa",
      contextPrompt: "Unahitaji muktadha zaidi?",
      manageSupportTeam: "Simamia Timu ya Usaidizi",
      shortcuts: {
        title: "Njia za mkato za eneo la kazi",
        description:
          "Ruka moja kwa moja kwenye vichupo na zana za mara kwa mara.",
      },
      tabs: {
        summary: "Muhtasari",
        documents: "Hati",
        messages: "Ujumbe",
        tasks: "Kazi",
        access: "Ufikiaji",
        marketplace: "Mchango wa R&D",
        guidelines: "Tafsiri za Mwongozo",
        trials: "Majaribio ya Kliniki",
        biomarkers: "Alama za Kibaolojia",
        timeline: "Ratiba",
        assistant: "Msaidizi wa AI",
        "self-reports": "Ripoti za Kibinafsi",
        "deep-search": "Utafutaji wa Kina",
        "second-opinion": "Maoni ya Pili",
        "molecular-tumor-board": "Tafsiri za Patholojia ya Molekuli",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Tafsiri za Patholojia ya Molekuli",
      cardDescription:
        "Kagua historia ya tafsiri ya patholojia ya molekuli ya mgonjwa na ripoti.",
      viewOnlyTitle: "Ufikiaji wa Kuangalia Tu",
      viewOnlyDescription:
        "Una ufikiaji wa kusoma tu kwa tafsiri za patholojia ya molekuli za mgonjwa huyu. Huwezi kutoa au kupakia tena ripoti.",
      sourcesTitle: "Ripoti zinazohitajika",
      sourcesDescription:
        "Ripoti hizi lazima zipatikane (na zichimbwe) kabla ya tafsiri kuweza kutolewa.",
      historyTitle: "Historia",
      historyDescription: "Tafsiri za patholojia ya molekuli zilizopita.",
      empty: "Hakuna tafsiri za patholojia ya molekuli bado.",
      reportTitle: "Ripoti",
      reportDescription:
        "Chagua mkondo ili kuona hali yake na tafsiri iliyotolewa.",
    },
    assistant: {
      bannerTitle: "Mazungumzo ya Msaidizi wa AI wa Mgonjwa (Kusoma Tu)",
      bannerDescription:
        "Unaangalia historia ya mazungumzo ya msaidizi wa AI ya mgonjwa. Washiriki wa timu ya usaidizi hawawezi kutuma ujumbe kwa niaba ya mgonjwa.",
      cardTitle: "Msaidizi wa AI",
      cardDescription: "Angalia mazungumzo ya mgonjwa na msaidizi wa AI.",
      empty: "Mgonjwa bado hajaanza mazungumzo yoyote ya msaidizi wa AI.",
      sidebarTitle: "Mazungumzo",
      threadFallbackTitle: "Mazungumzo bila kichwa",
      startedTemplate: "Ilianza {distance}",
      selectThread: "Chagua mazungumzo ili kuona ujumbe",
      noMessages: "Hakuna ujumbe katika mazungumzo haya.",
      readOnlyNote:
        "Huu ni mwonekano wa kusoma tu wa mazungumzo ya mgonjwa. Timu ya usaidizi haiwezi kutuma ujumbe kwenye uzi huu.",
    },
    messages: {
      noThreadTitle: "Uzi wa ujumbe",
      noThreadDescription:
        "Hakuna uzi wa ujumbe uliopo na mgonjwa huyu bado. Uzi utaundwa utakapotuma ujumbe wako wa kwanza.",
      conversationTitleTemplate: "Mazungumzo na {name}",
      unreadBadgeTemplate: "{count} hazijasomwa",
      emptyState: "Hakuna ujumbe bado. Anza mazungumzo hapa chini.",
      senderLabels: {
        patient: "Mgonjwa",
        you: "Wewe",
      },
      statusLabels: {
        sending: "Inatuma",
        read: "Imesomwa",
        sent: "Imetumwa",
        delivered: "Imewasilishwa",
      },
      statusAriaTemplate: "Ujumbe {status}",
      errors: {
        "patient-id-required": "ID ya mgonjwa inahitajika.",
        "invalid-request": "Ombi batili",
        "content-required": "Ujumbe hauwezi kuwa tupu",
        "send-failed": "Imeshindwa kutuma ujumbe",
        "invalid-action": "Kitendo batili",
        "manage-required":
          "Ruhusa hazitoshi. Ufikiaji wa usimamizi unahitajika.",
      },
      selectThreadPrompt: "Chagua mazungumzo ili kuona ujumbe",
      quickRepliesLabel: "Majibu ya haraka:",
      quickRepliesPlaceholder: "Chagua kiolezo",
      textareaPlaceholder: "Andika ujumbe wako...",
      send: "Tuma",
      sending: "Inatuma...",
      cannedResponses: {
        followUp: {
          label: "Ufuatiliaji unahitajika",
          content:
            "Habari, niligundua hili linahitaji ufuatiliaji. Je, unaweza kutoa maelezo zaidi?",
        },
        documentsReviewed: {
          label: "Hati zimekagua",
          content:
            "Nimekagua hati zako na kila kitu kinaonekana vizuri. Nijulishe ikiwa una maswali yoyote.",
        },
        appointmentReminder: {
          label: "Kumbusho la miadi",
          content:
            "Hili ni kumbusho kuhusu miadi yako ijayo. Tafadhali thibitisha ikiwa unaweza kufika.",
        },
        thankYou: {
          label: "Asante",
          content:
            "Asante kwa kushiriki habari hii. Nitazikagua na kukujibu hivi karibuni.",
        },
      },
    },
  },
};
