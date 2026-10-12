import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { swAttention, swUserNav } from "../workspace-copy/sw";

export const sw: TranslationDictionary = {
  attention: swAttention,
  languageName: "Kiswahili",
  common: {
    home: "Nyumbani",
    accessibility: {
      skipToMainContent: "Ruka hadi maudhui makuu",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "Pendekezo mbadala kulingana na mwingiliano wa maneno muhimu ya muhtasari wa mgonjwa.",
      guidelineRelevanceUnknown:
        "Haiwezekani kubaini umuhimu kutoka kwa muhtasari wa mgonjwa.",
      manualReviewRequired: "Uhakiki kwa mikono unahitajika.",
      manualReviewRequiredTemplate: "Uhakiki kwa mikono unahitajika: {reasons}",
      eligibilityUnavailable: "Haiwezekani kutathmini ustahiki kiotomatiki.",
      rationaleUnavailable: "Hakuna sababu iliyotolewa.",
      trialSiteVerificationTemplate:
        "Kituo cha majaribio lazima kithibitishe: {criterion}",
    },
    labels: {
      patient: "Mgonjwa",
      you: "Wewe",
      features: "Vipengele",
      security: "Usalama",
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
        model: "Modeli",
        citations: "Marejeo",
        trials: "Majaribio ya kliniki",
        status: "Hali",
        agent: "Wakala",
        assessment: "Tathmini",
        complianceScore: "Alama ya ufuataji",
        overallConfidence: "Uhakika wa jumla",
      },
      markdown: {
        disclaimer:
          "**KANUSHO:** Ripoti hii imetolewa na Polaris AI. Ni kwa madhumuni ya taarifa tu na haijumuishi ushauri wa matibabu, utambuzi, au matibabu. Daima shauriana na mtaalamu wa afya aliyehitimu.",
      },
      medicalDisclaimer: {
        label: "KANUSHO LA MATIBABU:",
        text: "Ripoti hii imetolewa na mfumo wa akili bandia (Polaris) na imekusudiwa kwa madhumuni ya taarifa na elimu pekee. Haitoi ushauri wa matibabu, utambuzi, au matibabu. Maudhui yaliyo hapa hayapaswi kutumiwa kama mbadala wa ushauri wa kitaalamu wa matibabu, utambuzi, au matibabu. Daima tafuta ushauri wa daktari wako au mtoa huduma mwingine wa afya aliyehitimu kwa maswali yoyote uliyo nayo kuhusu hali ya matibabu. Usidharau kamwe ushauri wa kitaalamu wa matibabu au kuchelewa kuutafuta kwa sababu ya kitu ulichosoma kwenye ripoti hii.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Mgonjwa au Mwanafamilia",
      caregiver_support: "Watunzaji",
      caregiver_family_doctor: "Daktari wa Familia",
      caregiver_oncologist: "Daktari Bingwa wa Saratani",
      apply_as_clinician: "Omba kuwa mtaalamu wa kliniki",
      admin: "Msimamizi",
    },
    recommendations: {
      avoid: "Epuka",
      use_with_caution: "Tumia kwa tahadhari",
      acceptable: "Inakubalika",
    },
    actions: {
      contactSupport: "Wasiliana na Usaidizi",
      signIn: "Ingia",
      signUp: "Jisajili",
      getStarted: "Anza bila malipo",
      startFreeToday: "Anza bila malipo leo",
      seeHowItWorks: "Angalia jinsi inavyofanya kazi",
      signOut: "Ondoka",
      save: "Hifadhi",
      cancel: "Ghairi",
      delete: "Futa",
      deleteConfirmation: "Una uhakika unataka kufuta?",
      edit: "Hariri",
      view: "Tazama",
      download: "Pakua",
      upload: "Pakia",
      search: "Tafuta",
      filter: "Chuja",
      sort: "Panga",
      addFilter: "Ongeza kichujio",
      export: "Hamisha",
      remove: "Ondoa",
      clear: "Futa",
      more: "Zaidi",
      close: "Funga",
      confirm: "Thibitisha",
      submit: "Wasilisha",
      continue: "Endelea",
      back: "Nyuma",
      backToHome: "Rudi nyumbani",
      goHome: "Nenda nyumbani",
      reloadPage: "Pakia upya ukurasa",
      scrollToTop: "Sogeza juu",
      scrollToBottom: "Sogeza chini",
    },
    reportPdfActions: {
      downloadPdf: "Pakua PDF",
      emailReport: "Tuma ripoti kwa barua pepe",
      printFallback: "Chapa",
      generatingPdf: "Inatayarisha PDF...",
      pdfUnavailable: "PDF haipatikani",
      menuAriaLabel: "Hatua za ripoti",
      emailDialog: {
        title: "Tuma ripoti ya PDF kwa barua pepe",
        description:
          "Tuma nakala salama ya ripoti hii ya PDF kwa anwani ya barua pepe.",
        emailLabel: "Barua pepe ya mpokeaji",
        emailPlaceholder: "doctor@example.com",
        cancel: "Ghairi",
        send: "Tuma barua pepe",
        sending: "Inatuma...",
        success: "Barua pepe ya ripoti imewekwa kwenye foleni kwa mafanikio.",
        errors: {
          invalidEmail: "Tafadhali weka anwani halali ya barua pepe.",
          rateLimited:
            "Maombi mengi ya barua pepe kwa ripoti hii. Tafadhali jaribu tena baadaye.",
          reportNotFound: "Ripoti haijapatikana.",
          pdfGenerating:
            "PDF bado inatayarishwa. Tafadhali subiri na ujaribu tena baada ya muda mfupi.",
          pdfUnavailable: "PDF haipatikani kwa ripoti hii.",
          queueUnavailable:
            "Uwasilishaji wa barua pepe haupatikani kwa sasa. Tafadhali jaribu tena baadaye.",
          generic: "Haiwezekani kutuma barua pepe ya ripoti sasa hivi.",
        },
      },
    },
    a11y: {
      breadcrumb: "Njia ya urambazaji",
      analysisProgress: "Maendeleo ya uchambuzi",
      secondOpinionAnalysisProgress: "Maendeleo ya uchambuzi wa maoni ya pili",
    },
    languageSwitcher: {
      label: "Lugha",
      placeholder: "Chagua lugha",
    },
    localeAvailability: {
      title: "Upatikanaji wa lugha",
      unavailableTemplate:
        "{language} imehifadhiwa kama chaguo lako lakini bado haipatikani. Polaris inaonyesha toleo kamili la Kiingereza hadi tafsiri zake zitakapohakikiwa.",
      unsupportedTemplate:
        'Lugha iliyoombwa "{language}" haitumiki. Polaris inaonyesha toleo kamili la Kiingereza.',
      dictionaryLoadFailed:
        "Lugha iliyochaguliwa haikuweza kupakiwa. Polaris inaonyesha toleo kamili la Kiingereza na imerekodi hitilafu hiyo.",
      emailNoticeTemplate:
        "Lugha uliyochagua na kuhifadhi ni {language}. Ujumbe huu uko kwa Kiingereza kwa sababu lugha hiyo bado haipatikani.",
      pdfOriginalArtifactNoticeTemplate:
        "{language} iliombwa, lakini lugha hiyo bado haipatikani. Lebo za nje ziko kwa Kiingereza. Sehemu kuu ya ripoti hapa chini ni hati halisi iliyohifadhiwa na haijatafsiriwa.",
    },
    passwordField: {
      show: "Onyesha nenosiri",
      hide: "Ficha nenosiri",
    },
    colorSchemeToggle: {
      toggleLabel: "Badilisha mpangilio wa rangi",
      lightTheme: "Mwanga",
      darkTheme: "Giza",
      systemTheme: "Mfumo",
    },
    appLogo: {
      tagline: "Kuwawezesha Wagonjwa",
    },
    avatarCropper: {
      changeImage: "Badilisha picha",
      uploadImage: "Pakia picha",
      userAvatar: "Avata ya mtumiaji",
      defaultAvatar: "Avata chaguo-msingi",
      removeImage: "Ondoa picha",
      uploadImageFile: "Pakia faili la picha",
      avatarCropperTitle: "Kikataji cha avata",
      avatarCropperDescription: "Dirisha la kikataji cha avata",
      zoomSlider: "Kitelezaji cha kukuza",
      cancel: "Ghairi",
      setAvatar: "Weka avata",
    },
    avatarSelector: {
      currentAvatarAlt: "Avata ya sasa",
      fileSizeError: "Ukubwa wa faili lazima uwe chini ya {maxSize}.",
      fileTypeError: "Ni .jpg, .jpeg, .png na .webp pekee ndizo zinazotumika.",
      changeAvatar: "Badilisha avata",
      deleteAvatar: "Futa avata",
      addAvatar: "Ongeza avata",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'Faili "{file}" si aina ya faili inayokubalika.',
        maxFilesTemplate: "Unaweza kupakia upeo wa faili {maxFiles} pekee.",
        someFilesTooLargeTemplate:
          "Baadhi ya faili zimezidi ukubwa wa juu wa {maxSize}.",
        fileTooLargeTemplateSingle: "Faili imezidi ukubwa wa juu wa {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Kidokezo cha Polaris",
    },
    status: {
      loading: "Inapakia…",
      loadingIndicator: "Inapakia…",
      saving: "Inahifadhi…",
      deleting: "Inafuta…",
      signingOut: "Inaondoka…",
      processing: "Inachakata…",
      reprocessing: "Inachakata upya…",
      updating: "Inasasisha…",
      creating: "Inaunda…",
      success: "Mafanikio",
      error: "Hitilafu",
      warning: "Onyo",
      info: "Taarifa",
      pending: "Inasubiri",
      ready: "Tayari",
      failed: "Imeshindwa",
      archived: "Imehifadhiwa",
      open: "Wazi",
      snoozed: "Imeahirishwa",
      cleared: "Imeondolewa",
    },
    priorities: {
      low: "Chini",
      normal: "Kawaida",
      standard: "Kawaida",
      medium: "Wastani",
      high: "Juu",
      urgent: "Haraka",
      critical: "Muhimu sana",
    },
    messages: {
      pleaseTryAgain: "Tafadhali jaribu tena",
      noResultsFound: "Hakuna matokeo yaliyopatikana",
      invalidRequest: "Ombi batili",
      failedToLoadImage: "Imeshindwa kupakia picha",
      unknown: "Haijulikani",
      unauthorized: "Huna ruhusa",
      forbidden: "Imezuiwa",
      profileIncomplete: "Wasifu haujakamilika",
      tooManyRequests: "Maombi ni mengi sana",
      internalServerError: "Hitilafu ya seva ya ndani",
      methodNotAllowed: "Njia hairuhusiwi",
      invalidJsonPayload: "Data ya JSON si sahihi",
      invalidJsonBody: "Maudhui ya JSON si sahihi",
      templateRequired: "Kiolezo kinahitajika",
      patientIdRequired: "Kitambulisho cha mgonjwa kinahitajika.",
      validationFailed: "Uthibitishaji umeshindwa",
      invalidIntent: "Nia si sahihi",
      invalidAction: "Kitendo batili.",
      invalidColorScheme: "Mpangilio wa rangi si sahihi",
      invalidTextSize: "Chaguo la ukubwa wa maandishi si sahihi",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "Kitambulisho cha mgonjwa kinahitajika",
      assessmentIdentifierRequired: "Kitambulisho cha tathmini kinahitajika",
      methodNotAllowed: "Mbinu hairuhusiwi",
      applicationJsonRequired: "Ombi la application/json linahitajika",
      invalidGenerationInput: "Data ya kuingiza ya kutoa tathmini si sahihi",
      assessmentAlreadyExists: "Tathmini tayari ipo",
      clinicianAuthorizationRequired: "Idhini ya daktari inahitajika",
      dispositionFieldsRequired:
        "Uamuzi, sababu, na ufunguo wa idempotency vinahitajika",
      validCorrectionRequired: "Payload sahihi ya marekebisho inahitajika",
    },
    pageFeedback: {
      ariaLabel: "Maoni ya ukurasa",
      title: "Je, hii ilikusaidia?",
      description:
        "Maoni yako yanatusaidia kuboresha Polaris. Tafadhali epuka kushiriki maelezo ya kibinafsi ya afya.",
      thanks: "Asante — hii inatusaidia kuboresha.",
      reasonPrompt: "Tatizo lilikuwa nini?",
      actions: {
        yes: "Ndiyo",
        no: "Hapana",
        skip: "Ruka",
      },
      reasons: {
        notSureNext: "Sijui nifanye nini baada ya hapa",
        tooConfusing: "Inachanganya",
        tooTechnical: "Kitaalamu sana",
        missingInfo: "Taarifa hazitoshi",
        bug: "Kuna kitu hakikufanya kazi",
        other: "Nyingine",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Ametazama eneo la kazi la mgonjwa",
        viewedSummary: "Ametazama muhtasari wa mgonjwa",
        viewedDocumentsTab: "Ametazama kichupo cha hati",
        viewedMessagesTab: "Ametazama kichupo cha ujumbe",
        viewedTasksTab: "Ametazama kichupo cha kazi",
        viewedAccessTab: "Ametazama kichupo cha ufikiaji",
        viewedDocument: "Ametazama hati",
        viewedDocumentWithTitle: "Ametazama hati: {title}",
        uploadedDocument: "Amepakia hati",
        uploadedDocumentWithTitle: "Amepakia hati: {title}",
        approvedExtraction: "Ameidhinisha uchimbaji wa AI",
        approvedExtractionWithTitle:
          "Ameidhinisha uchimbaji wa AI kwa: {title}",
        sentMessage: "Ametuma ujumbe",
        markedMessagesRead: "Ameweka ujumbe kuwa umesomwa",
        markedMessagesReadWithCount: "Ameweka ujumbe {count} kuwa umesomwa",
        createdTask: "Ameunda kazi",
        createdTaskWithTitle: "Ameunda kazi: {title}",
        updatedTask: "Amesasisha kazi",
        updatedTaskWithTitle: "Amesasisha kazi: {title}",
        updatedTaskFieldWithTitle: "Amesasisha {field} kwa kazi: {title}",
        movedTask: "Amehamisha kazi",
        movedTaskWithDetails:
          'Amehamisha kazi "{title}" kutoka {from} hadi {to}',
        changedAccessWithLevels:
          "Amebadilisha ufikiaji kutoka {prev} hadi {newLevel}",
        updatedPermissions: "Amesasisha ruhusa",
        requestedManageAccess: "Ameomba ufikiaji wa kusimamia",
        approvedManageAccessRequest:
          "Ameidhinisha ombi la ufikiaji wa kusimamia",
        deniedManageAccessRequest: "Amekataa ombi la ufikiaji wa kusimamia",
        adjustedCredits: "Amebadilisha krediti",
        adjustedCreditsWithAmount: "Amebadilisha krediti kwa {amount}",
      },
      csvHeaders: {
        id: "Kitambulisho",
        timestamp: "Muhuri wa wakati",
        actorName: "Jina la mtekelezaji",
        actorEmail: "Barua pepe ya mtekelezaji",
        actorRole: "Jukumu la mtekelezaji",
        patientName: "Jina la mgonjwa",
        patientEmail: "Barua pepe ya mgonjwa",
        action: "Kitendo",
        resourceType: "Aina ya rasilimali",
        resourceId: "Kitambulisho cha rasilimali",
        description: "Maelezo",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Muhtasari wa muktadha wa mgonjwa",
        patientDemographics: "## Taarifa za mgonjwa",
        clinicalEntities: "## Vipengele vya kitabibu (kutoka kwenye hati)",
        documentSummaries: "## Muhtasari wa hati",
        selfReports: "## Ripoti binafsi",
        labResults: "## Matokeo ya maabara",
        cancerBiomarkers: "## Vihashiria vya kibiolojia vya saratani",
        biomarkers: "## Vihashiria vya kibiolojia",
        timeline: "## Ratiba",
        careTasks: "## Kazi za utunzaji",
        patientQuestions: "## Maswali ya mgonjwa",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Tarehe",
            category: "Kategoria",
            symptom: "Dalili",
            severity: "Ukali",
            notes: "Maelezo",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Kihashiria cha kibiolojia",
            value: "Thamani",
            range: "Kiwango",
            flagged: "Imewekewa alama",
            observed: "Imeonekana",
          },
        },
        labResults: {
          headers: {
            test: "Kipimo",
            value: "Thamani",
            range: "Kiwango",
            category: "Aina",
            relevance: "Umuhimu",
            flagged: "Imewekwa alama",
            observed: "Ilipimwa",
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
            category: "Kategoria",
            priority: "Umuhimu",
            title: "Kichwa",
            due: "Mwisho",
          },
        },
      },
      defaults: {
        notReported: "Haijaripotiwa",
        unknown: "haijulikani",
        unknownDate: "tarehe isiyojulikana",
        symptomCategory: "dalili",
        unknownBiomarker: "Kihashiria cha kibiolojia kisichojulikana",
        yes: "ndiyo",
        no: "hapana",
        eventType: "tukio",
        untitledEvent: "Tukio lisilo na kichwa",
        done: "imekamilika",
        open: "wazi",
        other: "nyingine",
        normalPriority: "kawaida",
        untitledTask: "Kazi isiyo na kichwa",
        dash: "—",
        recent: "hivi karibuni",
        sourceChat: "Mazungumzo ya msaidizi",
        sourceDeepSearch: "Utafutaji wa kina",
        lowConfidenceUploadDateTemplate:
          "Tarehe haijulikani (imehifadhiwa chini ya tarehe ya upakiaji {date} kwa ukaguzi)",
      },
      profile: {
        primaryDiagnosis: "Utambuzi mkuu",
        stage: "Hatua",
        dateOfBirth: "Tarehe ya kuzaliwa",
        careFacility: "Kituo cha huduma",
        oncologyLead: "Msimamizi wa onkolojia",
      },
      entities: {
        diagnoses: "Utambuzi",
        treatments: "Matibabu",
        medications: "Dawa",
      },
      labels: {
        clinicalImplications: "Athari za kitabibu",
      },
      documentSummaryUnavailableTemplate:
        "Muhtasari bado haujapatikana kwa hati {id}",
      updatedTemplate: " _(imesasishwa {date})_",
    },
    tables: {
      defaults: {
        notReported: "Haijaripotiwa",
        untitledSource: "Chanzo kisicho na kichwa",
      },
      biomarkers: {
        headers: {
          observed: "Imeonekana",
        },
      },
    },
    shortcuts: {
      heading: "Njia za mkato za kibodi",
      descriptions: {
        goToDashboard: "Nenda Nyumbani",
        goToDocuments: "Nenda kwenye Hati",
        goToMessages: "Nenda kwenye Ujumbe",
        goToSettings: "Nenda kwenye Mipangilio",
        search: "Tafuta",
        newDocument: "Hati mpya",
        toggleTheme: "Badilisha mandhari",
        showHelp: "Onyesha msaada",
        formSubmit: "Wasilisha fomu",
        formCancel: "Ghairi",
        formReset: "Weka upya fomu",
        table: {
          next: "Safu inayofuata",
          previous: "Safu iliyopita",
          first: "Safu ya kwanza",
          last: "Safu ya mwisho",
          select: "Chagua safu",
          open: "Fungua safu",
        },
      },
    },
    pagination: {
      ariaLabel: "Urambazaji wa kurasa",
      pageOfTemplate: "Ukurasa {page} kati ya {total}",
      previous: "Uliopita",
      next: "Ufuatao",
      goToPrevious: "Nenda ukurasa uliopita",
      goToNext: "Nenda ukurasa unaofuata",
      morePages: "Kurasa zaidi",
    },
    sidebar: {
      title: "Upau wa pembeni",
      mobileDescription: "Huonyesha upau wa pembeni wa simu.",
      toggleLabel: "Washa/zima upau wa pembeni",
    },
    workspace: {
      viewModeLegend: "Hali ya mwonekano wa eneo la kazi",
    },
    reportViewMode: {
      legend: "Hali ya mwonekano wa ripoti",
      modes: {
        simple: {
          label: "Kwa maneno rahisi",
          description: "Muhtasari na hatua zinazofuata",
        },
        clinical: {
          label: "Maelezo ya kitabibu",
          description: "Ripoti kamili na maelezo ya kiufundi",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "Mwonekano rahisi",
      clinicalView: "Maelezo ya kliniki",
      overview: "Muhtasari",
      bottomLine: "Hitimisho kuu",
      keyFindings: "Matokeo muhimu",
      priority: "Kipaumbele",
      certainty: "Uhakika",
      urgentDiscussion: "Mada za kujadili kwa haraka",
      dataCompleteness: "Ukamilifu wa data",
      limitations: "Vikwazo",
      evidence: "Ushahidi na vyanzo",
      gaps: "Mapengo ya data",
      discussionItems: "Maswali na hatua",
      provenance: "Asili ya data",
      generated: "Imetengenezwa",
      engine: "Injini ya uchanganuzi",
      promptVersion: "Toleo la maagizo",
      schemaVersion: "Toleo la muundo",
      inputSnapshot: "Picha ya data ya kuingiza",
      current: "Ripoti ya sasa",
      outdated: "Ripoti iliyopitwa na wakati",
      unsupported: "Toleo la ripoti halitumiki",
      newerData: "Data mpya zaidi ya mgonjwa inapatikana",
      upgradeTitle: "Ripoti hii inatumia muundo wa zamani wa uchambuzi",
      upgradeDescription:
        "Matokeo ya zamani hayaonyeshwi, hayanakiliwi, hayatumiwi kwa barua pepe, wala hayahamishwi hapa. Endesha sasisho la bure la mara moja linaloweza kukaguliwa ili kuunda ripoti ya sasa kutoka kwa nakala ya hivi karibuni iliyoidhinishwa.",
      upgradeAction: "Endesha sasisho la bure",
      upgradeError:
        "Sasisho bado halijawa tayari. Jaribu tena baada ya muda mfupi au wasiliana na usaidizi.",
      unsupportedTitle: "Ripoti hii iliundwa kwa muundo mpya zaidi",
      unsupportedDescription:
        "Kionyeshi cha sasa hakiwezi kuonyesha toleo hili kwa usalama.",
      sectionSelector: "Sehemu ya ripoti",
      openSource: "Fungua maelezo ya chanzo",
      insufficientEvidence: "Ushahidi uliothibitishwa hautoshi",
    },
    aiDataQuality: {
      title: "Kuhusu matokeo haya",
      description: "Muhtasari mfupi wa kilichotumika kutengeneza ripoti hii.",
      fields: {
        updated: "Imesasishwa",
        records: "Rekodi zako zilizotumika",
        sources: "Vyanzo vya utafiti",
        missing: "Taarifa inayokosekana",
        confidence: "Uhakika",
      },
      values: {
        unknown: "Haijulikani",
        recordsTemplate: "{count} rekodi",
        sourcesTemplate: "{count} vyanzo",
        missingNone: "Hakuna iliyobainishwa",
        missingTemplate: "{count} vipengele",
      },
      warnings: {
        newerDataTitle: "Kuna taarifa mpya",
        newerDataDescription:
          "Una rekodi mpya tangu hii ilipotengenezwa. Fikiria kuendesha tena.",
      },
      actions: {
        addRecords: "Ongeza rekodi zaidi",
      },
      caveat:
        "Si ushauri wa kitabibu. AI inaweza kukosea. Tumia hili kama mwanzo na thibitisha na timu yako ya huduma.",
    },
    brand: {
      polarisIconAlt: "Ikoni ya Polaris",
      polarisWordmarkAlt: "Nembo ya Polaris",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Jina",
      email: "Barua pepe",
      password: "Nenosiri",
      confirmPassword: "Thibitisha nenosiri",
      description: "Maelezo",
    },
    search: {
      quickPlaceholder: "Tafuta haraka…",
      recent: "Za hivi karibuni",
    },
    commandPalette: {
      title: "Paleti ya Amri",
      description: "Tafuta amri ya kuendesha…",
    },
    assistant: {
      breadcrumb: "Msaidizi",
      heroTitle: "Eneo la Kazi la Msaidizi wa AI",
      heroDescription:
        "Endelea na mazungumzo, tumia vidokezo vya haraka, na upokee majibu ya AI ya muda halisi kwa uelewa wa muktadha.",
      sidebar: {
        title: "Mazungumzo",
        description: "Rudi kwenye mjadala uliopita au anza upya.",
        newChatAria: "Anza gumzo jipya",
        empty:
          "Bado hakuna mazungumzo. Anza gumzo jipya ili kuanza safari yako inayoendeshwa na AI.",
      },
      header: {
        newConversation: "Mazungumzo mapya",
        updatedAgo: "Imesasishwa {distance}",
        readyFirstMessage: "Tayari kwa ujumbe wako wa kwanza",
        messagesCount: "{count} ujumbe",
      },
      conversation: {
        emptyState: {
          title: "Bado hakuna ujumbe",
          description: "Anza mazungumzo ili kuona ujumbe hapa",
        },
      },
      input: {
        placeholder:
          "Muulize msaidizi muhtasari, hatua zinazofuata, au ufuatiliaji…",
        placeholderGeneric: "Ungependa kujua nini?",
      },
      toasts: {
        sendFailed: "Imeshindwa kutuma ujumbe. Tafadhali jaribu tena.",
        selectConversation: "Chagua mazungumzo kabla ya kutuma ujumbe.",
        waitStreaming: "Tafadhali subiri jibu la sasa likamilike.",
      },
      stats: {
        online: "Mtandaoni na tayari",
        idle: "Haina shughuli",
        prompts: "Maombi",
        responses: "Majibu",
        thisWeek: "wiki hii",
        flagged: "Imewekewa alama",
        biomarkers: "vihashiria vya kibiolojia",
        latestDoc: "Hati ya hivi karibuni:",
        untitled: "Bila kichwa",
        nextEvent: "Tukio lijalo:",
        onDate: "tarehe",
      },
      empty: {
        title: "Anza mazungumzo yako",
        description:
          "Uliza kuhusu hati zako, jiandae kwa miadi ijayo, au omba muhtasari unaofaa kushirikiwa na timu ya watunzaji. Msaidizi wako wa AI yuko hapa kukusaidia kila hatua.",
        features: {
          documentAnalysis: "Uchanganuzi wa hati",
          visitPreparation: "Maandalizi ya miadi",
          healthSummaries: "Muhtasari wa afya",
          biomarkerInsights: "Maarifa ya vihashiria vya kibiolojia",
        },
      },
      summaryCard: {
        title: "Muhtasari wa msaidizi",
        online: "Mtandaoni",
        idle: "Haina shughuli",
        updated: "Imesasishwa {relative}",
        updatedFallback: "Imesasishwa muda mfupi uliopita",
      },
      ui: {
        quickPrompts: "Vidokezo vya haraka",
        thinking: "Inafikiri…",
        thoughtShort: "Ilifikiri kwa sekunde chache",
        thoughtDuration: "Ilifikiri kwa sekunde {seconds}",
        usedSourcesTemplate: "Imetumia vyanzo {count}",
        send: "Tuma ujumbe",
        previousBranch: "Tawi la awali",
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
          maxFileSize: "Faili zote zimezidi ukubwa wa juu unaoruhusiwa.",
          maxFiles: "Faili ni nyingi sana. Baadhi hazikuongezwa.",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "Pakia rekodi za afya",
    title: "Pakia rekodi za afya",
    subtitle:
      "{caregiverName} amekualika upakie rekodi kwenye nafasi yako ya huduma ya Polaris. Kiungo hiki salama kinaisha muda ndani ya saa 24 na kinaruhusu uwasilishaji mmoja tu.",
    acceptedNotice:
      "Makubaliano ya upakiaji yanatumika kwa uwasilishaji huu pekee.",
    paymentRequired:
      "Mtunzaji anahitaji kuongeza krediti kabla ya rekodi hizi kuchakatwa. Tafadhali wasiliana naye kisha ujaribu tena baadaye.",
    unavailable: {
      title: "Kiungo hiki cha upakiaji hakipatikani",
      message:
        "Huenda muda wa kiungo umeisha, kimetumika tayari, kimebatilishwa au kimeingizwa vibaya. Tafadhali mwombe mtunzaji kiungo kipya cha upakiaji.",
    },
    agreement: {
      title: "Makubaliano ya upakiaji",
      description:
        "Tafadhali kagua na ukubali kabla ya kupakia hati kupitia kiungo hiki.",
      checkboxLabel:
        "Ninathibitisha kuwa nimeidhinishwa kuwasilisha hati hizi na ninakubali kwamba Polaris inaweza kuzihifadhi na kuzichambua tu kadiri inavyohitajika kwa nafasi ya huduma ya mgonjwa huyu. Makubaliano haya yanatumika kwa uwasilishaji huu pekee na hayaruhusu matumizi kwa utafiti au uboreshaji wa modeli.",
      requiredMessage:
        "Kubali makubaliano ya upakiaji kabla ya kuongeza faili.",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | Msaidizi wa Afya wa AI kwa Wagonjwa na Watunzaji",
      description:
        "Imarisha safari yako ya afya na {app}. Mwongozo wa utunzaji, ulinganishaji wa majaribio ya kliniki, maoni ya pili yanayoongozwa na mtunzaji, utafiti wa kina, na msaada wa bodi ya uvimbe ya molekuli.",
      keywords:
        "AI ya huduma ya afya, mwongozo wa utunzaji, majaribio ya kliniki, maoni ya pili, utafiti wa kina, bodi ya uvimbe ya molekuli, mpangaji wa rekodi za matibabu, usaidizi wa mtunzaji, Polaris Health",
    },
    hero: {
      badge: "Pata kila kitu unachohitaji kujua",
      title: "Uchambuzi wa Kliniki wa Mtu Binafsi Unaoendeshwa na AI",
      highlight: "Maamuzi yako, yakiwezeshwa na usaidizi wetu.",
      description:
        "Polaris huwasaidia wagonjwa na familia kupanga rekodi, kuelewa mwongozo wa utunzaji, kupata majaribio ya kliniki, na kufanya kazi na watunzaji wanaoweza kuendesha mapitio ya kina kama Maoni ya Pili, Utafiti wa Kina, na Bodi ya Uvimbe ya Molekuli.",
      primaryCta: "Anza Safari Yako",
      secondaryCta: "Jifunze Jinsi Tunavyosaidia",
      trustBadges: [
        "Anza bila malipo",
        "Krediti za bure ukijisajili",
        "Vidhibiti vya faragha na usalama vyenye chaguo wazi za matumizi ya data",
        "Mchango wa hiari wa R&D (fidia inapatikana)",
      ],
    },
    patients: {
      badge: "Kwa Wagonjwa na Familia",
      heading: "Anza na zana ambazo wagonjwa wanaweza kutumia moja kwa moja.",
      description:
        "Wagonjwa hupata njia iliyo wazi zaidi kupitia mwongozo wa utunzaji, ulinganishaji wa majaribio ya kliniki, na programu za hiari za kuchangia utafiti. Zana za mapitio ya juu ya kliniki bado zinapatikana kupitia watunzaji walioalikwa.",
      cta: "Anza Safari Yako ya Mgonjwa",
      features: {
        aiCompanion: {
          title: "Mwongozo wa utunzaji",
          description:
            "Linganisha rekodi zako na njia za miongozo inayotegemea ushahidi, ona taarifa zilizotumiwa, kisha geuza matokeo kuwa maswali kwa timu yako ya utunzaji.",
        },
        supportTeam: {
          title: "Majaribio ya kliniki",
          description:
            "Onyesha tafiti zinazowaandikisha washiriki ambazo zinaweza kuhusiana na utambuzi wako, biomaka, eneo na historia ya matibabu, kisha pitia matarajio ya uchunguzi na vigezo vinavyohitaji uthibitisho wa kituo cha jaribio pamoja na daktari wako.",
        },
        documentHub: {
          title: "Mchango wa utafiti",
          description:
            "Chagua kushiriki data isiyotambulika na programu za utafiti zilizoidhinishwa, dhibiti idhini, na fuatilia fidia kampeni inapopatikana.",
        },
      },
    },
    caregivers: {
      badge: "Zana za kliniki kwa watunzaji pekee",
      heading:
        "Uchambuzi kwa watunzaji unaunganisha mpango wa onkolojia na msaada wa kila siku.",
      description:
        "Familia, wasaidizi, na watunzaji wa kitaalamu wanaweza kukagua muktadha wa miongozo ya uvimbe ya NCCN pamoja na mwongozo wa uangalizi wa kusaidia watunzaji, kisha kuandaa maswali na hatua za uangalizi salama zaidi pamoja na mgonjwa.",
      cta: "Jiunge na Timu ya Watunzaji",
      features: {
        guidelineAnalysis: {
          title: "Uchambuzi wa mwongozo kwa watunzaji",
          description:
            "Ona utambuzi, hatua ya ugonjwa, biomaka, njia za matibabu, na ratiba pamoja na orodha za ufuatiliaji zinazotokana na mwongozo wa uangalizi, hatua za maandalizi, na maswali ya watunzaji.",
        },
        monitor: {
          title: "Maoni ya Pili",
          description:
            "Pitia rekodi ya mgonjwa, muktadha wa miongozo, na mpango wa sasa wa matibabu ili kutambua chaguo mbadala, maelezo yaliyopuuzwa, na hoja za kujadili na timu ya matibabu.",
        },
        coordinate: {
          title: "Utafiti wa Kina",
          description:
            "Endesha utafiti uliolengwa kuhusu swali la kliniki na upokee muhtasari wenye vyanzo ambao watunzaji wanaweza kutumia kujiandaa kwa miadi au mazungumzo na wataalamu.",
        },
        assistant: {
          title: "Bodi ya Uvimbe ya Molekuli",
          description:
            "Unganisha matokeo ya patholojia na genomiki katika pitio lenye muundo la biomaka, tiba, majaribio, na ushahidi unaoweza kuwa muhimu kwa kesi.",
        },
        clinicalTrialMatching: {
          title: "Ulinganishaji wa Majaribio ya Kliniki",
          description:
            "Linganisha utambuzi, biomaka, eneo na historia ya matibabu ya mgonjwa na tafiti zinazoandikisha washiriki, kisha pitia umuhimu wa kliniki, matarajio ya uchunguzi na vigezo vinavyohitaji uthibitisho wa kituo cha jaribio pamoja na timu ya kliniki.",
        },
      },
    },
    howItWorks: {
      heading: "Kuanza ni rahisi",
      description:
        "Hakuna usanidi mgumu au mafunzo yanayohitajika. Hatua chache rahisi tu kuanza kuratibu utunzaji.",
      steps: {
        create: {
          step: "1",
          title: "Unda akaunti yako",
          description:
            "Kujisajili kama mgonjwa au mwanachama wa timu ya watunzaji ni haraka na rahisi. Inachukua chini ya dakika mbili.",
        },
        connect: {
          step: "2",
          title: "Unganisha mzunguko wako wa utunzaji",
          description:
            "Wagonjwa wanaweza kuwaalika familia, marafiki, au wanachama wa timu ya watunzaji kujiunga nao. Wanachama wa timu ya watunzaji hukubali tu mwaliko ili kuunganishwa.",
        },
        manage: {
          step: "3",
          title: "Simamia safari yako ya afya, pamoja",
          description:
            "Anza kupakia hati, kufuatilia dalili, kutuma ujumbe kwa usalama, na kupokea maarifa ya kusaidia yanayoendeshwa na AI.",
        },
      },
    },
    cta: {
      heading: "Anza kupanga safari yako ya huduma leo.",
      description:
        "Tumia Polaris kupanga rekodi, kuandaa maswali, na kuchunguza taarifa za majaribio ya kliniki ili kuthibitisha na timu yako ya huduma na vituo vya majaribio.",
      primaryCta: "Anza safari yako bila malipo",
      secondaryCta: "Ingia kwenye akaunti yako",
      footnote:
        "Bure kuanza • Hakuna kadi ya mkopo inayohitajika • Wewe ndiye unayedhibiti",
    },
    footer: {
      description:
        "Tunakusaidia wewe na wapendwa wako kupanga taarifa za afya, kuandaa maswali na kuratibu ufuatiliaji na timu yako ya huduma.",
      product: {
        title: "Bidhaa",
        links: {
          patients: "Kwa Wagonjwa na Familia",
          support: "Kwa Timu za Watunzaji",
          features: "Vipengele",
          pricing: "Bei",
        },
      },
      company: {
        title: "Kampuni",
        links: {
          about: "Kuhusu sisi",
          privacy: "Sera ya Faragha",
          terms: "Masharti ya Huduma",
          security: "Usalama",
        },
      },
      support: {
        title: "Msaada",
        links: {
          help: "Kituo cha Msaada",
          contact: "Wasiliana nasi",
        },
      },
      legal:
        "© {year} {app}. Polaris ni bidhaa ya DPATH PTE. LTD., kampuni ya Singapore. Haki zote zimehifadhiwa. Huduma hii ni kwa madhumuni ya taarifa tu na si mbadala wa ushauri wa kitaalamu wa matibabu, utambuzi, au matibabu. Daima tafuta ushauri wa daktari wako au mtoa huduma mwingine wa afya aliyehitimu kwa maswali yoyote kuhusu hali ya matibabu.",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "Kuhusu Sisi | {app}",
        description:
          "Jifunze kuhusu Polaris na dhamira yetu ya kuwawezesha wagonjwa na watunzaji kwa zana za usimamizi wa afya zinazoendeshwa na AI.",
      },
      hero: {
        title: "Kuhusu Polaris",
        description:
          "Kuwawezesha wagonjwa na watunzaji kupitia safari ya huduma ya afya kwa ujasiri.",
      },
      mission: {
        title: "Dhamira Yetu",
        content:
          "Polaris ilianzishwa kwa dhamira rahisi lakini yenye nguvu: kusaidia wagonjwa na wapendwa wao kudhibiti safari yao ya huduma ya afya. Tunaamini kila mtu anastahili kupata zana zinazofanya usimamizi wa taarifa za afya kuwa rahisi, uliopangwa zaidi, na usio na msongo.",
      },
      story: {
        title: "Hadithi Yetu",
        content:
          "Ikizaliwa kutokana na uzoefu binafsi wa kupitia mifumo changamano ya huduma ya afya, Polaris iliundwa kuziba pengo kati ya wagonjwa, watunzaji, na wataalamu wa matibabu. Tunaelewa changamoto za kusimamia rekodi za matibabu, kuratibu huduma, na kufanya maamuzi sahihi wakati wa nyakati ngumu.",
      },
      values: {
        title: "Maadili Yetu",
        items: [
          {
            title: "Mgonjwa Kwanza",
            description:
              "Kila kitu tunachojenga huanza na mgonjwa. Mahitaji yako, faragha yako, na hali yako njema ziko moyoni mwa kila uamuzi tunaofanya.",
          },
          {
            title: "Faragha Kwanza",
            description:
              "Data yako ya afya ni takatifu. Tunatumia hatua za usalama zinazoongoza katika sekta hii na kamwe hatuuzi au kushiriki maelezo yako ya kibinafsi.",
          },
          {
            title: "Uvumbuzi Unaofikika",
            description:
              "Tunatumia teknolojia ya kisasa ya AI kufanya taarifa tata za afya kueleweka na kutekelezeka kwa kila mtu.",
          },
          {
            title: "Msaada wa Huruma",
            description:
              "Tunajua huduma ya afya inaweza kulemea. Jukwaa letu limeundwa ili kupunguza msongo wa mawazo na kutoa ufafanuzi unapouhitaji zaidi.",
          },
        ],
      },
      team: {
        title: "Timu Yetu",
        content:
          "Polaris imejengwa na timu iliyojitolea ya wataalamu wa huduma ya afya, wahandisi, na wabunifu wanaoshiriki shauku ya kuboresha matokeo ya wagonjwa kupitia teknolojia.",
      },
      cta: {
        title: "Jiunge Nasi Katika Safari",
        description: "Anza kusimamia taarifa zako za afya kwa ujasiri leo.",
        button: "Anza Bila Malipo",
      },
    },
    contact: {
      meta: {
        title: "Wasiliana Nasi | {app}",
        description:
          "Wasiliana na timu ya Polaris. Tuko hapa kukusaidia na maswali, maoni, na msaada.",
      },
      hero: {
        title: "Wasiliana Nasi",
        description: "Una maswali au maoni? Tungependa kusikia kutoka kwako.",
      },
      email: {
        title: "Msaada wa Barua Pepe",
        description: "Kwa maswali ya jumla na msaada",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "Wasiwasi wa Usalama",
        description: "Ripoti udhaifu wa usalama",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "Muda wa Majibu",
        description:
          "Kwa kawaida tunajibu maswali ndani ya saa 24-48 za kazi. Kwa mambo ya dharura, tafadhali onyesha hivyo kwenye mada ya barua pepe yako.",
      },
      company: {
        title: "Taarifa za Kampuni",
        name: "DPATH PTE. LTD.",
        location: "Singapore",
      },
    },
    help: {
      meta: {
        title: "Kituo cha Msaada | {app}",
        description:
          "Pata majibu ya maswali ya kawaida kuhusu kutumia Polaris kwa usimamizi wa rekodi za afya na uratibu wa huduma.",
      },
      hero: {
        title: "Kituo cha Msaada",
        description:
          "Pata majibu ya maswali ya kawaida na ujifunze jinsi ya kupata manufaa zaidi kutoka Polaris.",
      },
      categories: {
        all: "Zote",
        gettingStarted: "Kuanza",
        documents: "Hati na Rekodi",
        caregivers: "Watunzaji",
        aiFeatures: "Vipengele vya AI",
        privacy: "Faragha na Usalama",
        account: "Usimamizi wa Akaunti",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Polaris ni nini?",
          answer:
            "Polaris ni jukwaa la usimamizi wa huduma ya afya ambalo husaidia wagonjwa na watunzaji kupanga rekodi za matibabu, kuratibu huduma, na kupata ufahamu kutoka kwa hati za afya kwa kutumia teknolojia ya AI.",
        },
        {
          category: "gettingStarted",
          question: "Ninawezaje kuunda akaunti?",
          answer:
            "Bofya 'Anza Bila Malipo' kwenye ukurasa wetu wa nyumbani, kisha ujiandikishe kwa kutumia anwani yako ya barua pepe au akaunti ya Google. Utahitaji kuthibitisha barua pepe yako na kukamilisha wasifu wako ili kuanza.",
        },
        {
          category: "gettingStarted",
          question: "Je, Polaris ni bure kutumia?",
          answer:
            "Polaris hutoa kiwango cha bure chenye vipengele muhimu. Vipengele vya kulipia na krediti za ziada za uchambuzi wa AI vinapatikana kupitia mipango yetu ya kulipia.",
        },
        {
          category: "documents",
          question: "Ninaweza kupakia aina gani za hati?",
          answer:
            "Unaweza kupakia hati mbalimbali za matibabu ikiwa ni pamoja na matokeo ya maabara, ripoti za picha, ripoti za patholojia, maelezo ya kliniki, na zaidi. Tunatumia PDF, picha (JPG, PNG), na aina za kawaida za hati.",
        },
        {
          category: "documents",
          question: "Polaris huchakataje hati zangu?",
          answer:
            "AI yetu huchambua hati ulizopakia ili kutoa taarifa muhimu kama vile alama za kibayolojia, utambuzi, na maelezo ya matibabu. Taarifa hii hupangwa katika mstari wa muda wa afya yako kwa marejeleo rahisi.",
        },
        {
          category: "caregivers",
          question: "Ninawezaje kualika watunzaji kwenye akaunti yangu?",
          answer:
            "Nenda kwenye dashibodi yako, nenda kwenye sehemu ya Watunzaji, na ubofye 'Alika Mtunzaji'. Ingiza anwani yao ya barua pepe na uchague kiwango chao cha ruhusa. Watapokea mwaliko wa kujiunga na timu yako ya huduma.",
        },
        {
          category: "caregivers",
          question: "Ni ruhusa gani ninaweza kuwapa watunzaji?",
          answer:
            "Unaweza kutoa ufikiaji wa kutazama tu (kuona rekodi zako) au ufikiaji wa usimamizi (kupakia hati na kusimamia kazi). Unadhibiti kikamilifu kile ambacho kila mtunzaji anaweza kuona na kufanya.",
        },
        {
          category: "aiFeatures",
          question: "Polaris inatoa vipengele gani vya AI?",
          answer:
            "Polaris hutumia AI kutoa taarifa kutoka kwa hati, kulinganisha miongozo ya kliniki, kupata majaribio ya kliniki yanayofaa, kutoa maoni ya pili, na kujibu maswali kuhusu rekodi zako za afya kupitia msaidizi wetu wa AI.",
        },
        {
          category: "aiFeatures",
          question: "Uchambuzi wa AI una usahihi gani?",
          answer:
            "Ingawa AI yetu ina uwezo mkubwa, imeundwa kusaidia—si kuchukua nafasi—ya wataalamu wa matibabu. Kila mara thibitisha maarifa yanayotolewa na AI na mtoa huduma wako wa afya na rekodi asili za matibabu.",
        },
        {
          category: "privacy",
          question: "Data yangu ya afya inalindwaje?",
          answer:
            "Tunatumia hatua za usalama zinazoongoza katika sekta hii zikiwemo usimbaji fiche unapohifadhiwa na unaposafirishwa, udhibiti wa ufikiaji kulingana na majukumu, na uwekaji wa kina wa kumbukumbu za ukaguzi. Data yako haiuzwi kamwe au kushirikiwa kwa madhumuni ya uuzaji.",
        },
        {
          category: "privacy",
          question: "Ni nani anayeweza kuona taarifa zangu za afya?",
          answer:
            "Ni wewe tu na watunzaji unaowaalika kwa uwazi ndio wanaoweza kufikia taarifa zako za afya. Una udhibiti kamili juu ya ruhusa na unaweza kubatilisha ufikiaji wakati wowote.",
        },
        {
          category: "account",
          question: "Ninawezaje kufuta akaunti yangu?",
          answer:
            "Unaweza kufuta akaunti yako kutoka kwa ukurasa wa Mipangilio. Hii itaondoa data yako kabisa kutoka kwa mifumo yetu, kulingana na mahitaji yoyote ya kisheria ya uhifadhi.",
        },
        {
          category: "account",
          question: "Je, ninaweza kutoa data yangu?",
          answer:
            "Ndiyo, unaweza kutoa rekodi zako za afya na data kutoka kwa ukurasa wa Mipangilio. Tunatumia aina mbalimbali za utoaji ili kuhakikisha unakuwa na ufikiaji wa taarifa zako kila wakati.",
        },
      ],
      contact: {
        title: "Bado unahitaji msaada?",
        description:
          "Ikiwa hukupata jibu unalotafuta, timu yetu ya msaada iko hapa kukusaidia.",
        button: "Wasiliana na Msaada",
      },
    },
    features: {
      meta: {
        title: "Vipengele vya Jukwaa | {app}",
        description:
          "Chunguza vipengele vya juu vya usimamizi wa afya vya Polaris, kuanzia uchimbaji wa rekodi kwa kutumia AI hadi ulinganishaji wa majaribio ya kliniki.",
      },
      hero: {
        title: "Zana Zenye Nguvu kwa Afya Bora",
        description:
          "Polaris inaunganisha AI ya kisasa na muundo angavu ili kukusaidia wewe na wale wanaokuhudumia kusimamia kila nyanja ya safari yako ya afya.",
      },
      sections: [
        {
          id: "health-records",
          title: "Rekodi Mahiri za Afya",
          description:
            "Badilisha nyaraka za matibabu zilizotawanyika kuwa historia ya afya iliyopangwa na inayoweza kutafutwa.",
          items: [
            {
              title: "Uchimbaji wa AI Mahiri",
              description:
                "Chimba utambuzi, matibabu, na tarehe za ripoti kiotomatiki kutoka kwa PDF na picha kwa usahihi wa juu.",
            },
            {
              title: "Ufuatiliaji wa Viashiria vya Kibaiolojia",
              description:
                "Onyesha matokeo ya maabara kwa muda na ulinganishaji wa vitengo kiotomatiki na uwekaji alama wa viwango vya marejeleo.",
            },
            {
              title: "Mpangilio wa Muda Uliounganishwa",
              description:
                "Tazama historia yako yote ya matibabu katika mwonekano mmoja wa mpangilio wa muda ulioundwa upya kutoka kwa rekodi zako.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "Usaidizi wa Uamuzi wa Kliniki",
          description:
            "Tumia AI ya juu kuelewa utambuzi wako na kuchunguza chaguzi za matibabu.",
          items: [
            {
              title: "Ulinganishaji wa Mwongozo wa NCCN",
              description:
                "Ona jinsi wasifu wako unavyoendana na itifaki za kiwango cha kawaida cha huduma kutoka National Comprehensive Cancer Network.",
            },
            {
              title: "Bodi ya Uvimbe ya Molekuli",
              description:
                "Uchambuzi wa kina wa ripoti za patholojia na genomiki ukiwa na msingi wa utafutaji wa Google kwa utafiti wa hivi karibuni.",
            },
            {
              title: "Maoni ya Pili ya AI",
              description:
                "Pata ukaguzi wa kina wa rekodi zako ili kutambua maarifa yaliyosahaulika au chaguzi mbadala.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "Ushirikiano wa Timu ya Huduma",
          description:
            "Kaa na uhusiano na wale ambao ni muhimu zaidi katika safari yako ya afya.",
          items: [
            {
              title: "Ujumbe Wenye Udhibiti wa Ufikiaji",
              description:
                "Mazungumzo yenye nyuzi ndani ya tovuti na mzunguko wako wa huduma ulioidhinishwa; arifa za barua pepe hazina maudhui ya ujumbe.",
            },
            {
              title: "Mzunguko wa Huduma",
              description:
                "Alika familia na marafiki kuona rekodi, kusimamia majukumu, na kuratibu huduma kwa wakati halisi.",
            },
            {
              title: "Uratibu wa Majukumu",
              description:
                "Vikumbusho vya dawa vilivyoshirikiwa, ufuatiliaji wa miadi, na mipango ya huduma iliyoratibiwa.",
            },
          ],
        },
        {
          id: "research",
          title: "Utafiti na Majaribio",
          description:
            "Fikia maendeleo ya hivi karibuni ya matibabu na fursa za utafiti wa kliniki.",
          items: [
            {
              title: "Ulinganishaji wa Majaribio",
              description:
                "Uchunguzi wa kiotomatiki kupitia ClinicalTrials.gov ili kupata tafiti zinazolingana na wasifu wako.",
            },
            {
              title: "Utafutaji wa Kina",
              description:
                "Mchakato wa utafiti wa wakala ambao unaunganisha fasihi ya matibabu ili kujibu maswali tata ya afya.",
            },
            {
              title: "Programu za Tuzo",
              description:
                "Changia data isiyoweza kutambulika kwa utafiti na upate tuzo wakati unasaidia kuendeleza sayansi ya matibabu.",
            },
          ],
        },
      ],
      security: {
        title: "Usalama Unaoweza Kuuamini",
        description:
          "Data yako ya afya ni nyeti, na tunaishughulikia kwa viwango vya juu zaidi vya ulinzi.",
        items: [
          {
            title: "Udhibiti wa Uchakataji wa AI",
            description:
              "Uchakataji wa hati wa nje kwa kutumia AI umezimwa isipokuwa usakinishaji umeidhinisha waziwazi vidhibiti vyake vya faragha na watoa huduma.",
          },
          {
            title: "Usimbaji fiche",
            description:
              "TLS hulinda usafirishaji wa mtandao; ulinzi wa hifadhi hutegemea miundombinu iliyosanidiwa na lazima uthibitishwe kwa kila usakinishaji.",
          },
          {
            title: "Logi za Ukaguzi",
            description:
              "Vitendo vinavyogusa usalama na vinavyotumika kliniki hurekodiwa; upeo wa ukaguzi unapaswa kuthibitishwa kwa kila mtiririko wa kazi uliosakinishwa.",
          },
        ],
      },
      cta: {
        title: "Uko tayari kuchukua udhibiti?",
        description:
          "Tumia Polaris kupanga rekodi na kuandaa maswali yenye viungo vya vyanzo kwa ajili ya timu yako ya huduma.",
        button: "Anza Sasa",
      },
    },
    pricing: {
      meta: {
        title: "Bei | {app}",
        description:
          "Ona wazi ni krediti ngapi Polaris inatoza kwa vipengele vya msingi na vya juu.",
      },
      hero: {
        badge: "Bei ya Krediti",
        title: "Gharama wazi ya krediti kwa kila kipengele",
        description:
          "Jua gharama kabla ya kuendesha kazi za AI za msingi au za juu.",
      },
      summary: {
        title: "Thamani ya krediti",
        pricePerCreditTemplate: "Krediti 1 = {price}",
        advancedRunTemplate: "{credits} krediti (uendeshaji wa juu) = {price}",
        bullets: {
          cached: "Kuona matokeo yaliyohifadhiwa ni bure kila wakati",
          refund: "Rejesho kamili ikiwa uchambuzi utashindwa",
          neverExpire: "Krediti ulizonunua haziishi muda wake",
        },
      },
      labels: {
        credits: {
          singular: "krediti 1",
          pluralTemplate: "krediti {count}",
        },
        estimatedCostTemplate: "Gharama inayokadiriwa: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "Vipengele vya msingi",
          description:
            "Michakato ya msingi ya kuingiza data inayopanga rekodi zako kwa ajili ya uchambuzi.",
          items: {
            documentUpload: {
              title: "Kupakia na kuchakata hati",
              description:
                "Hutozwa mara moja kwa kila hati inayoingia kwenye uchimbaji wa AI.",
              unit: "kwa kila hati",
            },
          },
        },
        advanced: {
          title: "Vipengele vya juu",
          description:
            "Huduma za AI zenye muktadha wa kina kwa ajili ya upangaji wa huduma na maamuzi ya utafiti.",
          items: {
            guidelineAnalysis: {
              title: "Uchambuzi wa miongozo",
              description:
                "Huendesha tafsiri ya mwongozo kulingana na rekodi zako za hivi karibuni.",
              unit: "kwa kila uendeshaji",
            },
            guidelineSuggestions: {
              title: "Mapendekezo ya miongozo",
              description:
                "Hutengeneza mapendekezo ya hatua zinazofuata kwa kutumia AI kutoka kwenye wasifu wako.",
              unit: "kwa kila uendeshaji",
            },
            secondOpinion: {
              title: "Maoni ya pili",
              description:
                "Hutengeneza muhtasari wa maoni ya pili kwa ajili ya mpango wako wa sasa wa huduma.",
              unit: "kwa kila ripoti",
            },
            trialMatching: {
              title: "Ulinganishaji au tathmini ya majaribio ya kliniki",
              description:
                "Hulinganisha majaribio na kutathmini ufaafu wa jaribio ulilochagua.",
              unit: "kwa kila uendeshaji",
            },
            deepSearch: {
              title: "Utafutaji wa kina",
              description:
                "Huendesha utafiti wa kitabibu wa hatua nyingi kwenye rekodi na ushahidi.",
              unit: "kwa kila ripoti",
            },
            molecularTumorBoard: {
              title: "Bodi ya Uvimbe ya Molekuli",
              description:
                "Hutengeneza ripoti ya tafsiri ya molekuli/patholojia.",
              unit: "kwa kila ripoti",
            },
          },
        },
      },
      cta: {
        title: "Uko tayari kuanza?",
        description:
          "Fungua akaunti, tumia kwanza krediti za majaribio, kisha ongeza zaidi wakati wowote.",
        primary: "Anza",
        secondary: "Wasiliana na usaidizi",
      },
    },
  },
  emails: {
    testSubjectTemplate: "Jaribio: {subject}",
    testPlaceholder: "sampuli",
    footerCopyright: "© 2025 Polaris. Haki zote zimehifadhiwa.",
    verification: {
      subject: "Thibitisha akaunti yako ya Polaris",
      heroTitle: "Karibu Polaris",
      heroSubtitle: "Safari yako ya huduma ya afya inaanza hapa",
      heading: "Thibitisha anuani yako ya barua pepe",
      greeting: "Habari {name},",
      intro:
        "Asante kwa kujisajili Polaris! Ili kukamilisha usajili wako na kuanza kusimamia taarifa zako za afya, tafadhali thibitisha anuani yako ya barua pepe kwa kubofya kitufe hapa chini.",
      action: "Thibitisha barua pepe",
      copyInstruction:
        "Au nakili na ubandike kiungo hiki kwenye kivinjari chako:",
      expiryLabel: "Muhimu:",
      expiryDetail:
        "Kiungo hiki cha uthibitishaji kitaisha baada ya saa 24 kwa usalama wako.",
      ignore:
        "Ikiwa hukuunda akaunti ya Polaris, tafadhali puuza barua pepe hii.",
    },
    passwordReset: {
      subject: "Weka upya nenosiri lako la Polaris",
      heroTitle: "Kuweka upya nenosiri",
      heroSubtitle: "Linda akaunti yako",
      heading: "Weka upya nenosiri lako",
      greeting: "Habari {name},",
      intro:
        "Tumepokea ombi la kuweka upya nenosiri la akaunti yako ya Polaris. Ikiwa uliomba hili, tafadhali bofya kitufe hapa chini ili kuunda nenosiri jipya.",
      action: "Weka upya nenosiri",
      copyInstruction:
        "Au nakili na ubandike kiungo hiki kwenye kivinjari chako:",
      expiryLabel: "Taarifa ya usalama:",
      expiryDetail:
        "Kiungo hiki cha kuweka upya nenosiri kitaisha baada ya saa 1 kwa ulinzi wako.",
      ignore:
        "Ikiwa hukuomba kuweka upya nenosiri, tafadhali puuza barua pepe hii. Akaunti yako bado iko salama.",
      supportNote:
        "Ikiwa unahitaji msaada zaidi, tafadhali wasiliana na timu yetu ya watunzaji.",
    },
    taskReminder: {
      common: {
        greeting: "Habari {name},",
        labels: {
          task: "Kazi",
          due: "Mwisho",
          priority: "Umuhimu",
          category: "Kategoria",
          notes: "Madokezo",
          createdBy: "Imeundwa na",
        },
        cta: "Tazama kazi",
        signature: "Kwa heri,\nTimu ya Polaris",
      },
      created: {
        subject: "Kazi mpya: {title}",
        heading: "Kazi mpya imeongezwa",
        intro: "Kazi mpya imeongezwa:",
        introWithCreator: "Kazi mpya imeongezwa na {creator}:",
        closing: "Unaweza kuona na kusimamia kazi hii wakati wowote.",
      },
      dueSoon: {
        subject: "Kikumbusho: {title} ina mwisho baada ya saa 24",
        heading: "Kazi inakaribia tarehe ya mwisho",
        intro:
          "Hiki ni kikumbusho kwamba kazi ifuatayo ina mwisho baada ya saa 24:",
        closing: "Usisahau kukamilisha kazi hii kabla ya muda kuisha!",
      },
      dueUrgent: {
        subject: "Haraka: {title} ina mwisho baada ya saa 1",
        heading: "Kikumbusho cha kazi ya haraka",
        intro: "Kazi hii ina mwisho baada ya saa 1:",
        closing: "Tafadhali kamilisha kazi hii haraka iwezekanavyo!",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "Kikumbusho cha Miadi: {{title}} mnamo {{date}}",
        html: "<div><h2>Kikumbusho cha Miadi</h2><p>Habari {{firstName}},</p><p>Hiki ni kikumbusho kuhusu miadi yako ijayo.</p><p><strong>{{title}}</strong></p><p>Tarehe: {{date}}</p><p>Muda: {{time}}</p><p>Mahali: {{location}}</p><p>Mhudumu: {{provider}}</p></div>",
        text: "Kikumbusho cha Miadi\n\nHabari {{firstName}},\n\n{{title}}\nTarehe: {{date}}\nMuda: {{time}}\nMahali: {{location}}\nMhudumu: {{provider}}",
      },
      document_uploaded: {
        subject: "Hati Mpya Inapatikana: {{documentTitle}}",
        html: '<div><h2>Hati Mpya Inapatikana</h2><p>Habari {{firstName}},</p><p>{{documentTitle}} imeongezwa kwenye kumbukumbu yako ya afya.</p><p>Aina: {{documentType}}</p><p>Imepakiwa: {{uploadDate}}</p><p>Imepakiwa na: {{uploadedBy}}</p><p><a href="{{loginUrl}}">Tazama hati</a></p></div>',
        text: "Hati Mpya Inapatikana\n\nHabari {{firstName}},\n\n{{documentTitle}}\nAina: {{documentType}}\nImepakiwa: {{uploadDate}}\nImepakiwa na: {{uploadedBy}}\nTazama: {{loginUrl}}",
      },
      biomarker_alert: {
        subject:
          "Tahadhari ya Biomarker: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>Tahadhari ya Biomarker</h2><p>Habari {{firstName}},</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>Kiwango cha marejeleo: {{normalRange}}</p><p>Tarehe ya kipimo: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">Tazama matokeo</a></p></div>',
        text: "Tahadhari ya Biomarker\n\nHabari {{firstName}},\n\n{{biomarkerName}}: {{value}} {{unit}}\nKiwango cha marejeleo: {{normalRange}}\nTarehe ya kipimo: {{testDate}}\n{{recommendation}}\nTazama: {{loginUrl}}",
      },
      weekly_digest: {
        subject: "Muhtasari Wako wa Afya wa Kila Wiki - Wiki ya {{weekOf}}",
        html: '<div><h2>Muhtasari Wako wa Afya wa Kila Wiki</h2><p>Habari {{firstName}},</p><p>Kagua shughuli zako za afya kwa wiki ya {{weekOf}}.</p><p><a href="{{dashboardUrl}}">Tazama dashibodi kamili</a></p></div>',
        text: "Muhtasari Wako wa Afya wa Kila Wiki\n\nHabari {{firstName}},\n\nKagua shughuli zako za afya kwa wiki ya {{weekOf}}.\nDashibodi: {{dashboardUrl}}",
      },
      message_received: {
        subject: "Ujumbe mpya salama katika Polaris",
        html: '<div><p>Ujumbe mpya salama unasubiri katika Polaris.</p><p><strong>Umetumwa:</strong> {{sentTime}}</p><p>Kwa faragha, maudhui ya ujumbe yanapatikana baada ya kuingia tu.</p><p><a href="{{messageUrl}}">Tazama ujumbe salama</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Ujumbe mpya salama unasubiri katika Polaris (umetumwa {{sentTime}}).\nKwa faragha, maudhui ya ujumbe yanapatikana baada ya kuingia tu.\nTazama ujumbe salama: {{messageUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}} amekualika ujiunge na timu yake ya watunzaji",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amekualika ujiunge na timu yake ya watunzaji kwenye Polaris.</p><p>Jukumu: {{relationship}}</p><p>Mwaliko unaisha: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Kubali mwaliko</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} amekualika ujiunge na timu yake ya watunzaji.\nJukumu: {{relationship}}\nMwaliko unaisha: {{expirationDate}}\nKubali: {{acceptInvitationUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} amekubali mwaliko wako",
        html: '<div><p>Habari {{patientName}},</p><p>{{caregiverName}} amekubali mwaliko wako.</p><p>Barua pepe: {{caregiverEmail}}</p><p>Uhusiano: {{relationship}}</p><p><a href="{{caregiversUrl}}">Simamia timu ya watunzaji</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{patientName}},\n{{caregiverName}} amekubali mwaliko wako.\nBarua pepe: {{caregiverEmail}}\nUhusiano: {{relationship}}\nSimamia: {{caregiversUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} ameghairi mwaliko wako",
        html: "<div><p>Habari {{caregiverName}},</p><p>{{patientName}} ameghairi mwaliko wake kwako ujiunge na timu yake ya watunzaji.</p><p>Ikiwa hili halikutarajiwa, tafadhali wasiliana naye moja kwa moja.</p><p>Kwa heri,<br/>Timu ya Polaris</p></div>",
        text: "Habari {{caregiverName}},\n{{patientName}} ameghairi mwaliko wake kwako kujiunga na timu yake ya watunzaji.\nIkiwa hili halikutarajiwa, tafadhali wasiliana naye moja kwa moja.\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_invitation_resent: {
        subject:
          "Kikumbusho: {{patientName}} amekualika ujiunge na timu yake ya watunzaji",
        html: '<div><p>Habari {{caregiverName}},</p><p>Hiki ni kikumbusho kwamba {{patientName}} amekualika ujiunge na timu yake ya watunzaji.</p><p>Jukumu: {{relationship}}</p><p>Mwaliko unaisha: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Kubali mwaliko</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{caregiverName}},\nKikumbusho: {{patientName}} amekualika ujiunge na timu yake ya watunzaji.\nJukumu: {{relationship}}\nMwaliko unaisha: {{newExpirationDate}}\nKubali: {{acceptInvitationUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_permission_updated: {
        subject: "Ruhusa zako kwa {{patientName}} zimesasishwa",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amesasisha ruhusa zako.</p><p>Zamani: {{previousPermission}}</p><p>Sasa: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Fungua eneo la kazi la usaidizi</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} amesasisha ruhusa zako.\nZamani: {{previousPermission}}\nSasa: {{newPermission}}\nFungua eneo la kazi: {{supportWorkspaceUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_access_revoked: {
        subject: "Ufikiaji wako kwa {{patientName}} umeondolewa",
        html: "<div><p>Habari {{caregiverName}},</p><p>{{patientName}} ameondoa ufikiaji wako wa taarifa zake za afya.</p><p>Ikiwa hili halikutarajiwa, tafadhali wasiliana naye moja kwa moja.</p><p>Kwa heri,<br/>Timu ya Polaris</p></div>",
        text: "Habari {{caregiverName}},\n{{patientName}} ameondoa ufikiaji wako wa taarifa zake za afya.\nIkiwa hili halikutarajiwa, tafadhali wasiliana naye moja kwa moja.\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} ameidhinisha ombi lako la kusimamia",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} ameidhinisha ombi lako la ufikiaji wa kusimamia. Sasa unaweza kusimamia hati, ujumbe, na kazi.</p><p><a href="{{supportWorkspaceUrl}}">Fungua eneo la kazi la usaidizi</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} ameidhinisha ombi lako la ufikiaji wa kusimamia. Sasa unaweza kusimamia hati, ujumbe, na kazi.\nFungua eneo la kazi: {{supportWorkspaceUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} amekataa ombi lako la kusimamia",
        html: '<div><p>Habari {{caregiverName}},</p><p>{{patientName}} amekataa ombi lako la ufikiaji wa kusimamia. Bado una ufikiaji wa kutazama tu.</p><p><a href="{{supportWorkspaceUrl}}">Fungua eneo la kazi la usaidizi</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{caregiverName}},\n{{patientName}} amekataa ombi lako la ufikiaji wa kusimamia. Bado una ufikiaji wa kutazama tu.\nFungua eneo la kazi: {{supportWorkspaceUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} ameomba ufikiaji wa kusimamia",
        html: '<div><p>Habari {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) ameomba ufikiaji wa kiwango cha kusimamia ili kusaidia kuchuja hati na kazi.</p><p><a href="{{dashboardUrl}}">Kagua ombi</a></p><p>Ikiwa tayari umejibu, unaweza kupuuza barua pepe hii.</p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) ameomba ufikiaji wa kiwango cha kusimamia ili kusaidia kuchuja hati na kazi.\nKagua ombi: {{dashboardUrl}}\nIkiwa tayari umejibu, unaweza kupuuza barua pepe hii.\n\nKwa heri,\nTimu ya Polaris",
      },
      manage_access_request_decision: {
        subject: "Ombi lako la kusimamia {{decision}}",
        html: '<div><p>Habari {{caregiverName}},</p><p>Ombi lako la ufikiaji wa kusimamia kwa {{patientName}} {{decision}}.</p><p><a href="{{dashboardUrl}}">Fungua eneo la kazi</a></p><p>Kwa heri,<br/>Timu ya Polaris</p></div>',
        text: "Habari {{caregiverName}},\nOmbi lako la ufikiaji wa kusimamia kwa {{patientName}} {{decision}}.\nFungua eneo la kazi: {{dashboardUrl}}\n\nKwa heri,\nTimu ya Polaris",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "Barua pepe",
      passwordLabel: "Nenosiri",
      nameLabel: "Jina kamili",
      newPasswordLabel: "Nenosiri jipya",
      confirmPasswordLabel: "Thibitisha nenosiri jipya",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "Weka nenosiri lako",
      namePlaceholder: "Weka jina lako kamili",
      forgotPasswordLink: "Umesahau nenosiri?",
      backToSignIn: "Rudi kuingia",
      orContinue: "Au endelea na",
      socialLoginWith: "Endelea na {provider}",
      sessionExpired:
        "Kwa usalama wako, kikao chako kimeisha. Tafadhali ingia tena ili kuendelea.",
    },
    signIn: {
      title: "Karibu tena",
      description: "Ingia kwenye akaunti yako ili kuendelea na safari yako.",
      button: "Ingia",
      buttonLoading: "Inaingia…",
      noAccount: "Huna akaunti?",
      noAccountCta: "Fungua sasa",
    },
    signUp: {
      title: "Fungua akaunti",
      description:
        "Jiunge na jamii yetu upate taarifa binafsi na usaidizi. Ni bure kuanza.",
      roleLegend: "Unaungana nasi kama nani leo?",
      roleHelper:
        "Hii hutusaidia kubinafsisha uzoefu wako. 'Timu ya Watunzaji' inajumuisha familia, marafiki, na yeyote anayesaidia katika matunzo.",
      roles: {
        patient: {
          label: "Mimi ni Mgonjwa au Mwanafamilia",
          description: "Ninafuatilia safari ya afya yangu au ya mpendwa wangu.",
        },
        caregiver_support: {
          label: "Mimi ni Mwanachama wa Timu ya Watunzaji",
          description: "Ninamsaidia mtu kwa kutoa huduma na usaidizi.",
        },
      },
      button: "Fungua akaunti",
      buttonLoading: "Inaunda akaunti…",
      terms: {
        template: "Kwa kuendelea, unakubali {terms} na {privacy}.",
        agreement:
          "Nimesoma na ninakubali {terms} na {privacy}, na ninakiri {medicalDisclaimer}.",
        termsLabel: "Masharti ya Huduma",
        privacyLabel: "Sera ya Faragha",
        medicalDisclaimerLabel: "Kanusho la Matibabu",
      },
      hasAccount: "Tayari una akaunti?",
      hasAccountCta: "Ingia hapa",
    },
    forgotPassword: {
      title: "Umesahau nenosiri?",
      description:
        "Hakuna tatizo. Weka barua pepe yako hapa chini na tutakutumia kiungo cha kulibadilisha.",
      placeholder: "Weka barua pepe yako",
      button: "Tuma kiungo cha kurejesha",
      buttonLoading: "Inatuma…",
      successToast:
        "Kiungo cha kurejesha nenosiri kimetumwa kwenye barua pepe!",
    },
    resetPassword: {
      title: "Weka nenosiri jipya",
      description:
        "Tengeneza nenosiri jipya na imara kwa ajili ya akaunti yako. Lazima liwe na angalau herufi 8.",
      emailLabel: "Anuani ya barua pepe",
      button: "Badilisha nenosiri",
      buttonLoading: "Inabadilisha…",
      successToast:
        "Nenosiri limewekwa upya kwa mafanikio! Tafadhali ingia tena.",
    },
    betterError: {
      metaTitle: "Hitilafu ya uthibitishaji",
      title: "Hitilafu ya uthibitishaji",
      descriptionFallback:
        "Tumekutana na tatizo wakati wa kuchakata ombi lako. Tafadhali jaribu tena au wasiliana na mmiliki wa programu ikiwa tatizo linaendelea.",
      actions: {
        signIn: "Nenda kuingia",
        goHome: "Nipeleke nyumbani",
      },
      errorCodeTemplate: "Msimbo wa hitilafu: {code}",
    },
    completeProfile: {
      titleTemplate: "Karibu, {name}! Hebu tukamilishe wasifu wako.",
      title: "Karibu! Hebu tukamilishe wasifu wako.",
      description:
        "Maelezo machache zaidi yatatusaidia kubinafsisha uzoefu wako na kukuunganisha na rasilimali sahihi.",
      roleLegend: "Jukumu lako kuu ni lipi?",
      roleHelper:
        "Hii hutusaidia kuelewa jinsi utakavyotumia Polaris. Unaweza kubadilisha hili baadaye.",
      button: "Kamilisha wasifu",
      buttonLoading: "Inahifadhi…",
      errors: {
        agreementRequired: "Lazima ukubali masharti na vigezo.",
        saveFailed:
          "Hatujaweza kuhifadhi jukumu lako kwa sasa. Tafadhali jaribu tena.",
      },
    },
    errors: {
      invalidFormData: "Taarifa za fomu si sahihi.",
      verifyEmailBeforeSignIn:
        "Tafadhali thibitisha barua pepe yako kabla ya kuingia.",
      resendEmail: "Tuma tena barua pepe",
      signInFailed: "Kuingia kumeshindwa.",
      invalidLoginMethod: "Njia ya kuingia si sahihi.",
      unexpectedError: "Hitilafu isiyotarajiwa imetokea.",
      signUpSuccessful:
        "Usajili umefanikiwa! Tafadhali angalia barua pepe yako kwa kiungo cha uthibitishaji.",
      didntReceiveIt: "Hujaipokea?",
    },
    pageTitles: {
      signIn: "Ingia",
      signUp: "Jisajili",
    },
    resendVerification: {
      title: "Tuma tena barua pepe ya uthibitishaji",
      description:
        "Weka barua pepe yako ili upokee kiungo kipya cha uthibitisho",
      emailLabel: "Anuani ya barua pepe",
      emailPlaceholder: "email@example.com",
      submit: "Tuma barua pepe ya uthibitishaji",
      submitting: "Inatuma…",
      tipsTitle: "Hujaipokea barua pepe?",
      tips: [
        "Angalia folda ya spam au junk",
        "Hakikisha umeweka barua pepe sahihi",
        "Subiri dakika chache barua pepe ifike",
      ],
      alreadyVerified: "Tayari umethibitisha?",
      signInCta: "Ingia",
      success:
        "Barua pepe ya uthibitishaji imetumwa! Tafadhali angalia kikasha na folda ya spam.",
      invalidEmail: "Tafadhali weka anuani sahihi ya barua pepe",
      failedToSend:
        "Imeshindwa kutuma barua pepe ya uthibitishaji. Tafadhali jaribu tena.",
    },
  },
  notFound: {
    title: "Haipatikani",
    message: "Samahani! Hatuwezi kupata ukurasa huo.",
    content: "Haipatikani",
    detail:
      "Inaonekana ukurasa unaoutafuta haupo au umehamishwa. Hebu tukurudishe.",
    pageNotFoundDetail: "Ukurasa ulioombwa haukupatikana.",
  },
  errors: {
    unexpected: "Hitilafu isiyotarajiwa imetokea.",
    notFound404: "404 Haipatikani",
    error: "Hitilafu",
    generic: "Hitilafu imetokea",
    operationFailed: "Utekelezaji umeshindwa",
    serverConfiguration: "Hitilafu ya usanidi wa seva. Tafadhali jaribu tena.",
    boundary: {
      title: "Samahani! Kuna kitu kimeenda vibaya",
      notFoundTitle: "Ukurasa haukupatikana.",
      unexpectedDetail:
        "Hitilafu isiyotarajiwa imetokea. Tafadhali jaribu tena.",
      stackTrace: "Mfuatano wa hitilafu",
    },
  },
  validation: {
    password: {
      required: "Nenosiri linahitajika.",
      minLength: "Nenosiri lazima liwe na angalau herufi 8.",
      maxLength: "Nenosiri lazima liwe chini ya herufi 32.",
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
      invalid: "Anuani ya barua pepe si sahihi.",
    },
    token: {
      required: "Token inahitajika.",
    },
    agreement: {
      required: "Lazima ukubali masharti na vigezo.",
    },
    auth: {
      invalidProvider: "Mtoa huduma wa kuingia uliobainishwa si sahihi.",
      passwordConfirmationMismatch:
        "Nenosiri jipya na uthibitisho wa nenosiri havilingani.",
    },
    todos: {
      titleRequired: "Kichwa cha kazi kinahitajika.",
      titleMinLength: "Kichwa cha kazi lazima kiwe na angalau herufi 10.",
      titleMaxLength: "Kichwa cha kazi lazima kiwe chini ya herufi 255.",
      patientIdRequired: "Kitambulisho halali cha mgonjwa kinahitajika.",
      dueDateFuture: "Tarehe ya mwisho lazima iwe siku zijazo.",
    },
    patientInsights: {
      numberInvalid: "Weka nambari sahihi.",
      valueRequired: "Thamani inahitajika.",
      unitRequired: "Kizio kinahitajika kwa matokeo ya nambari.",
      valueTooLong: "Thamani ni ndefu sana (upeo wa herufi 500).",
      observationDateRequired: "Tarehe ya uchunguzi inahitajika.",
      dateInvalid: "Weka tarehe sahihi.",
      biomarkerNameRequired: "Weka jina la biomarker.",
      biomarkerNameTooLong: "Jina la biomarker ni refu sana.",
      unitTooLong: "Kipimo lazima kiwe herufi 24 au chini.",
      minCannotExceedMax: "Kiwango cha chini hakiwezi kuzidi cha juu.",
      categoryRequired: "Chagua kategoria.",
      categoryTooLong: "Kategoria ni ndefu sana.",
      symptomTooLong: "Weka jina la dalili liwe fupi.",
      severityInvalid: "Chagua kiwango cha ukali.",
      noteTooLong: "Weka dokezo liwe chini ya herufi 2000.",
      noteOrSymptomRequired: "Tafadhali weka dokezo au dalili ili kurekodi.",
      idRequired: "Kitambulisho kinahitajika.",
      eventTypeInvalid: "Chagua aina halali ya tukio.",
      titleRequired: "Kichwa kinahitajika.",
      titleTooLong: "Kichwa ni kirefu sana (upeo wa herufi 200).",
      descriptionTooLong: "Maelezo ni marefu sana (upeo wa herufi 1000).",
    },
    adminPatients: {
      patientNameRequired: "Jina la mgonjwa linahitajika.",
      patientRequired: "Mgonjwa anahitajika.",
      patientIdRequired: "Kitambulisho cha mgonjwa kinahitajika.",
      supportConnectionRequired: "Muunganisho wa usaidizi unahitajika.",
      relationshipIdRequired: "Kitambulisho cha uhusiano kinahitajika.",
      keepUnder190: "Weka hili liwe chini ya herufi 190.",
      languageTooLong: "Lugha lazima iwe chini ya herufi 80.",
      dateFormatYyyyMmDd: "Tumia muundo wa YYYY-MM-DD.",
      permissionLevelRequired: "Chagua kiwango cha ruhusa.",
      relationshipTooLong: "Uhusiano lazima uwe chini ya herufi 120.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Jina la mtunzaji linahitajika.",
      caregiverRequired: "Mtunzaji anahitajika.",
      caregiverIdRequired: "Kitambulisho cha mtunzaji kinahitajika.",
      connectionRequired: "Muunganisho unahitajika.",
      relationshipIdRequired: "Kitambulisho cha muunganisho kinahitajika.",
      roleRequired: "Chagua jukumu.",
      permissionLevelRequired: "Chagua kiwango cha ruhusa.",
      relationshipTooLong: "Uhusiano lazima uwe chini ya herufi 120.",
    },
    adminUsers: {
      userIdRequired: "Kitambulisho cha mtumiaji kinahitajika.",
      amountRequired: "Kiasi kinahitajika.",
      amountInvalid: "Weka nambari kamili.",
      amountCannotBeZero: "Kiasi hakiwezi kuwa sifuri.",
      amountTooLarge: "Kiasi ni kikubwa sana.",
      reasonRequired: "Sababu inahitajika.",
      reasonTooLong: "Weka sababu iwe chini ya herufi 190.",
    },
    file: {
      required: "Faili inahitajika.",
    },
  },
  todos: {
    title: "Kazi",
    addTask: "Ongeza kazi",
    viewAllTasks: "Tazama kazi zote",
    createTaskTitle: "Unda kazi mpya",
    createTaskDescription:
      "Ongeza kazi mpya yenye maelezo, umuhimu, na tarehe ya mwisho.",
    assignedPatientRequired: "Unahitaji mgonjwa uliyepangiwa ili kuunda kazi.",
    summary: {
      caughtUp: "Umemaliza zote.",
      pendingTemplate: "Kazi zilizo wazi: {pending}",
      pendingOverdueTemplate: "Wazi: {pending} · Zilizochelewa: {overdue}",
    },
    emptyState: {
      title: "Bado hakuna kazi",
      description: "Ongeza kazi ili kuanza kufuatilia mpango wa utunzaji.",
    },
    noTasksFound: "Hakuna kazi zilizopatikana",
    noTasksFoundDetail: "Jaribu kubadilisha vichujio au unda kazi mpya.",
    filters: {
      allTasks: "Kazi zote",
      overdue: "Zilizochelewa",
      dueToday: "Zinazostahili leo",
      thisWeek: "Wiki hii",
      completed: "Zilizokamilika",
      allPriorities: "Vipaumbele vyote",
      urgent: "Haraka",
      high: "Juu",
      normal: "Wastani",
      low: "Chini",
      allCategories: "Kategoria zote",
      medication: "Dawa",
      appointment: "Miadi",
      exercise: "Mazoezi",
      diet: "Lishe",
      labWork: "Vipimo vya maabara",
      other: "Nyingine",
    },
    form: {
      patient: "Mgonjwa",
      selectPatient: "Chagua mgonjwa",
      taskTitle: "Kichwa cha kazi",
      taskTitlePlaceholder: "Weka maelezo ya kazi",
      priority: "Umuhimu",
      selectPriority: "Chagua umuhimu",
      category: "Kategoria",
      selectCategory: "Chagua kategoria",
      dueDate: "Tarehe ya mwisho (si lazima)",
      notes: "Madokezo (si lazima)",
      notesPlaceholder: "Ongeza maelezo ya ziada au maelekezo",
      addTask: "Ongeza kazi",
      addingTask: "Inaongeza…",
    },
    item: {
      overdueBy: "Imechelewa kwa",
      due: "Mwisho",
      overdueByTemplate: "Imechelewa kwa {distance}",
      dueToday: "Mwisho leo",
      dueTemplate: "Mwisho {distance}",
    },
    errors: {
      patientRequired: "Mgonjwa anahitajika.",
      todoNotFound: "Kazi haikupatikana.",
      accessDenied: "Ufikiaji umekataliwa.",
    },
    apiErrors: {
      todoIdRequired: "Kitambulisho cha kazi kinahitajika.",
    },
  },
  userNav: swUserNav,
  admin: {
    nav: {
      dashboard: "Nyumbani",
      auditLog: "Kumbukumbu ya Ukaguzi",
      users: "Watumiaji",
      patients: "Wagonjwa",
      caregivers: "Timu ya Watunzaji",
      systemSettings: "Mipangilio ya Mfumo",
      operations: "Uendeshaji",
      roles: "Majukumu",
      permissions: "Ruhusa",
      settings: "Mipangilio",
      cache: "Usimamizi wa Kache",
    },
    operations: {
      activeJobs: "Kazi zinazoendelea",
      pendingDispatches: "Utumaji unaosubiri",
      failedJobs: "Kazi zilizoshindwa",
      pendingEmails: "Barua pepe zinazosubiri",
      deadLetters: "Ujumbe ulioshindikana kabisa",
      activeRuns: "Uendeshaji unaoendelea",
      releaseState: "Hali ya toleo",
      unavailable: "Haipatikani",
    },
    userMenu: {
      accountSettings: "Mipangilio ya Akaunti",
      logout: "Ondoka",
      avatarAlt: "Picha ya mtumiaji",
    },
    cache: {
      description: "Dhibiti na fuatilia utendaji na hifadhi ya kache ya LLM",
      actions: {
        refresh: "Onyesha upya",
        clearExpired: "Futa vilivyokwisha muda",
        clearAll: "Futa yote",
      },
      dialogs: {
        clearExpired: {
          title: "Futa maingizo yaliyokwisha muda?",
          description: "Hufuta safu za kache zilizopita muda wa kuisha.",
        },
        clearAll: {
          title: "Futa maingizo yote ya kache?",
          description:
            "Huondoa kila ingizo la kache ya LLM. Hii inaweza kuongeza ucheleweshaji na gharama hadi kache ijazwe tena.",
        },
        clearNamespace: {
          title: "Futa namespace?",
          descriptionTemplate:
            "Hii hufuta maingizo yote ya kache ndani ya {namespace}.",
        },
      },
      metrics: {
        namespaces: "Nafasi za majina",
        totalEntries: "Jumla ya maingizo",
        expiredEntries: "Maingizo yaliyokwisha muda",
        totalSize: "Jumla ya ukubwa",
      },
      table: {
        title: "Nafasi za majina ya kache",
        headers: {
          namespace: "Namespace",
          entries: "Maingizo",
          expired: "Yaliyokwisha muda",
          size: "Ukubwa",
          lastUpdated: "Ilisasishwa mwisho",
          nextExpiry: "Muda wa kuisha unaofuata",
          actions: "Vitendo",
        },
        empty: "Hakuna maingizo ya kache yaliyopatikana.",
      },
    },
    patients: {
      pageTitle: "Wagonjwa",
      activeRecordsTemplate: {
        singular: "Rekodi 1 hai.",
        pluralTemplate: "Rekodi {count} hai.",
      },
      toasts: {
        deleted: "Mgonjwa ameondolewa.",
        deleteFailed: "Imeshindwa kufuta mgonjwa.",
      },
      apiErrors: {
        "email-already-exists": "Mtumiaji mwenye barua pepe hiyo tayari yupo.",
        "email-already-in-use":
          "Mtumiaji mwingine tayari anatumia barua pepe hiyo.",
        "patient-delete-failed":
          "Imeshindwa kufuta mgonjwa. Tafadhali jaribu tena au wasiliana na msaada.",
        "patient-load-failed":
          "Imeshindwa kupakia maelezo ya mgonjwa. Tafadhali jaribu tena.",
        "patient-not-found": "Mgonjwa hakupatikana.",
        "support-email-required":
          "Barua pepe ya timu ya watunzaji inahitajika.",
        "support-email-not-caregiver":
          "Barua pepe hiyo ni ya akaunti isiyo ya timu ya watunzaji.",
        "support-member-create-failed":
          "Imeshindwa kuunda mwanachama wa timu ya watunzaji.",
        "support-connection-already-exists":
          "Mwanachama huyu wa timu ya watunzaji tayari ana muunganisho.",
        "support-connection-load-failed":
          "Imeshindwa kupakia muunganisho wa usaidizi.",
        "support-connection-not-found":
          "Muunganisho wa usaidizi haukupatikana.",
      },
      detail: {
        joinedTemplate: "Alijiunga {relative}",
        lastUpdatedTemplate: "Ilisasishwa mwisho {relative}",
        supportTeamDescription:
          "Simamia ufikiaji na mialiko ya timu ya watunzaji.",
        supportTeamEmpty: "Bado hakuna wanachama wa timu ya watunzaji.",
        deleteRecord: "Futa rekodi ya mgonjwa",
      },
      create: {
        title: "Mgonjwa mpya",
        description: "Unda rekodi mpya ya mgonjwa",
        addPatient: "Ongeza mgonjwa",
        fullName: "Jina kamili",
        email: "Barua pepe",
        preferredName: "Jina linalopendelewa",
        preferredLanguage: "Lugha inayopendelewa",
        primaryDiagnosis: "Utambuzi wa msingi",
        diagnosisStage: "Hatua ya utambuzi",
        careFacility: "Kituo cha matibabu",
        oncologyLead: "Kiongozi wa onkolojia",
        dateOfBirth: "Tarehe ya kuzaliwa",
        cancel: "Ghairi",
        create: "Unda mgonjwa",
        creating: "Inaunda mgonjwa…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Si lazima",
        },
        toasts: {
          added: "Mgonjwa ameongezwa.",
          saveFailed: "Imeshindwa kuhifadhi mgonjwa.",
        },
      },
      edit: {
        trigger: "Hariri wasifu",
        title: "Hariri mgonjwa",
        description:
          "Sasisha maelezo ya mgonjwa. Mabadiliko yataonekana kwa timu yake ya watunzaji mara moja.",
        save: "Hifadhi mabadiliko",
        saving: "Inahifadhi…",
        toasts: {
          updated: "Mgonjwa amesasishwa.",
          updateFailed: "Imeshindwa kusasisha mgonjwa.",
        },
      },
      table: {
        emptyMessage: "Bado hakuna wagonjwa.",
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
          createdAt: "Imeundwa",
          preferredTemplate: "Anapendelea: {name}",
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
          title: "Ufute rekodi ya mgonjwa?",
          description:
            "Hii itaondoa mgonjwa, hati zake, na miunganisho ya usaidizi. Kitendo hiki hakiwezi kutenduliwa.",
          cancel: "Ghairi",
          confirm: "Futa",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "Mwanachama wa timu ya watunzaji",
            relationship: "Uhusiano",
            permissions: "Ruhusa",
            status: "Hali",
            invited: "Amealikwa",
            actions: "Vitendo",
          },
          fallbackSupportMember: "Mwanachama wa timu ya watunzaji",
        },
        removeDialog: {
          title: "Uondoe mwanachama wa timu ya watunzaji?",
          description: "Atapoteza ufikiaji wa mgonjwa huyu mara moja.",
        },
        toasts: {
          removed: "Mwanachama wa timu ya watunzaji ameondolewa.",
          removeFailed: "Imeshindwa kuondoa mwanachama.",
        },
        add: {
          trigger: "Ongeza mwanachama",
          title: "Alika mwanachama wa timu ya watunzaji",
          description:
            "Unganisha watunzaji, wanafamilia, au matabibu na mgonjwa huyu.",
          fields: {
            relationship: "Uhusiano (si lazima)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "mf. Dada, Daktari wa onkolojia",
            accessLevel: "Chagua kiwango",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Tazama tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            invite: "Tuma mwaliko",
            inviting: "Inaalika…",
          },
          toasts: {
            added: "Mwanachama ameongezwa.",
            addFailed: "Imeshindwa kuongeza mwanachama.",
          },
        },
        edit: {
          title: "Hariri ufikiaji",
          descriptionTemplate: "Rekebisha ruhusa au hali kwa {name}.",
          supportMemberFallback: "mwanachama wa timu ya watunzaji",
          fields: {
            relationship: "Uhusiano (si lazima)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            relationship: "mf. Dada",
            accessLevel: "Chagua kiwango",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Tazama tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            save: "Hifadhi",
            saving: "Inahifadhi…",
          },
          toasts: {
            updated: "Mwanachama wa timu ya watunzaji amesasishwa.",
            updateFailed:
              "Imeshindwa kusasisha mwanachama wa timu ya watunzaji.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "Wanachama wa Timu ya Watunzaji",
      professional: "Mtaalamu",
      professionalBadge: "Pro",
      notProfessional: "Si mtaalamu",
      activeRecordsTemplate: {
        singular: "Mwanachama 1 wa timu ya watunzaji.",
        pluralTemplate: "Wanachama {count} wa timu ya watunzaji.",
      },
      toasts: {
        deleted: "Mwanachama wa timu ya watunzaji ameondolewa.",
        deleteFailed: "Imeshindwa kufuta mwanachama wa timu ya watunzaji.",
      },
      apiErrors: {
        "email-already-exists": "Mtumiaji mwenye barua pepe hiyo tayari yupo.",
        "email-already-in-use":
          "Mtumiaji mwingine tayari anatumia barua pepe hiyo.",
        "invalid-role": "Chagua jukumu sahihi la timu ya watunzaji.",
        "caregiver-delete-failed":
          "Imeshindwa kufuta mlezi. Tafadhali jaribu tena au wasiliana na msaada.",
        "caregiver-load-failed":
          "Imeshindwa kupakia maelezo ya mwanachama wa timu ya watunzaji. Tafadhali jaribu tena.",
        "caregiver-not-found": "Mwanachama wa timu ya watunzaji hakupatikana.",
        "patient-email-required": "Barua pepe ya mgonjwa inahitajika.",
        "patient-not-found": "Mgonjwa hakupatikana.",
        "patient-email-not-patient":
          "Barua pepe hiyo ni ya akaunti isiyo ya mgonjwa.",
        "connection-already-exists":
          "Mwanachama huyu tayari ameunganishwa na mgonjwa huyo.",
        "connection-load-failed": "Imeshindwa kupakia muunganisho wa mgonjwa.",
        "connection-not-found": "Muunganisho wa mgonjwa haukupatikana.",
      },
      detail: {
        joinedTemplate: "Alijiunga {relative}",
        lastUpdatedTemplate: "Ilisasishwa mwisho {relative}",
        roleLabel: "Jukumu",
        professionalLabel: "Uanachama",
        professionalGrantedByTemplate: "Umetolewa na {name} tarehe {date}",
        statusLabel: "Hali",
        statusActive: "Inatumika",
        statusBanned: "Imefungiwa",
        patientsDescription:
          "Simamia ni wagonjwa gani mwanachama huyu anaweza kufikia.",
        patientsEmpty: "Bado hakuna wagonjwa waliounganishwa.",
        deleteAccount: "Futa akaunti ya timu ya watunzaji",
      },
      create: {
        title: "Mwanachama mpya wa timu ya watunzaji",
        description: "Unda akaunti mpya ya timu ya watunzaji",
        addCaregiver: "Ongeza mwanachama",
        fullName: "Jina kamili",
        email: "Barua pepe",
        role: "Jukumu",
        create: "Unda mwanachama",
        creating: "Inaunda mwanachama…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "Chagua jukumu",
        },
        toasts: {
          added: "Mwanachama ameongezwa.",
          saveFailed: "Imeshindwa kuhifadhi mwanachama.",
        },
      },
      edit: {
        trigger: "Hariri wasifu",
        title: "Hariri mwanachama wa timu ya watunzaji",
        description:
          "Sasisha maelezo ya mwanachama. Mabadiliko yatatumika kwa wagonjwa wote waliounganishwa.",
        professionalMembership: "Uanachama wa kitaalamu",
        professionalMembershipDescription:
          "Toa ufikiaji wa zana za kipekee za wataalamu (uhamishaji wa HIS/EMR na ripoti za elimu ya mgonjwa).",
        save: "Hifadhi mabadiliko",
        saving: "Inahifadhi…",
        toasts: {
          updated: "Mwanachama amesasishwa.",
          updateFailed: "Imeshindwa kusasisha mwanachama.",
        },
      },
      table: {
        emptyMessage: "Bado hakuna wanachama wa timu ya watunzaji.",
        notAvailable: "—",
        search: {
          placeholder: "Tafuta kwa jina au barua pepe",
          ariaLabel: "Tafuta wanachama wa timu ya watunzaji",
          clearFilterAriaLabel: "Futa kichujio",
        },
        columns: {
          caregiver: "Mwanachama",
          professional: "Mtaalamu",
          patients: "Wagonjwa",
          createdAt: "Imeundwa",
        },
        filters: {
          professional: "Mtaalamu",
          professionalBadge: "Pro",
          notProfessional: "Si mtaalamu",
        },
        patients: {
          activeTemplate: "Hai: {count}",
          pendingTemplate: "Inasubiri: {count}",
        },
        actions: {
          open: "Fungua",
          remove: "Ondoa",
        },
        membershipDialog: {
          title: "Ufutwe uanachama wa kitaalamu?",
          description:
            "Mlezi huyu atapoteza ufikiaji wa zana za wataalamu pekee. Data iliyopo ya wagonjwa haitabadilika.",
          confirm: "Futa uanachama",
        },
        deleteDialog: {
          title: "Ufute akaunti ya mwanachama?",
          description:
            "Hii itaondoa mwanachama na miunganisho yake ya wagonjwa. Kitendo hiki hakiwezi kutenduliwa.",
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
            invited: "Amealikwa",
            actions: "Vitendo",
          },
        },
        removeDialog: {
          title: "Uondoe muunganisho wa mgonjwa?",
          description: "Atapoteza ufikiaji wa mgonjwa huyu mara moja.",
        },
        toasts: {
          removed: "Muunganisho wa mgonjwa umeondolewa.",
          removeFailed: "Imeshindwa kuondoa muunganisho.",
        },
        add: {
          trigger: "Ongeza mgonjwa",
          title: "Unganisha mgonjwa",
          description:
            "Mpe mwanachama huyu ufikiaji wa eneo la kazi la mgonjwa.",
          fields: {
            relationship: "Uhusiano (si lazima)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "mf. mlezi mkuu",
            accessLevel: "Chagua kiwango",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Tazama tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            connect: "Unganisha mgonjwa",
            connecting: "Inaunganisha…",
          },
          toasts: {
            added: "Mgonjwa ameunganishwa.",
            addFailed: "Imeshindwa kuunganisha mgonjwa.",
          },
        },
        edit: {
          title: "Hariri ufikiaji",
          descriptionTemplate: "Rekebisha ruhusa au hali kwa {name}.",
          fields: {
            relationship: "Uhusiano (si lazima)",
            permissions: "Ruhusa",
            status: "Hali",
          },
          placeholders: {
            relationship: "mf. mlezi mkuu",
            accessLevel: "Chagua kiwango",
            status: "Chagua hali",
          },
          accessLevels: {
            view: "Tazama tu",
            edit: "Anaweza kusimamia",
          },
          statuses: {
            pending: "Inasubiri",
            accepted: "Imekubaliwa",
            revoked: "Imeondolewa",
          },
          actions: {
            save: "Hifadhi",
            saving: "Inahifadhi…",
          },
          toasts: {
            updated: "Muunganisho umesasishwa.",
            updateFailed: "Imeshindwa kusasisha muunganisho.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "Hakuna watumiaji waliopatikana.",
        selection: {
          selectAllAria: "Chagua zote",
          selectRowAria: "Chagua safu",
        },
        search: {
          placeholder: "Tafuta kwa jina",
          ariaLabel: "Tafuta kwa jina",
          clearFilterAriaLabel: "Futa kichujio",
        },
        actions: {
          adjustCredits: "Rekebisha krediti",
        },
        columns: {
          user: "Mtumiaji",
          id: "Kitambulisho",
          role: "Jukumu",
          proxyOwner: "Mmiliki wa Wakala",
          proxyStatus: "Hali ya Wakala",
          status: "Hali",
          emailVerified: "Barua pepe imethibitishwa",
          createdAt: "Imeundwa",
          credits: "Krediti",
          rowActions: "Vitendo",
        },
        roles: {
          admin: "Msimamizi",
          user: "Mtumiaji",
        },
        status: {
          active: "Inatumika",
          banned: "Imefungiwa",
        },
        proxy: {
          badge: "Wakala",
          ownerLabel: "Mmiliki",
          noOwner: "Hakuna mmiliki",
          status: {
            proxy: "Wakala",
            regular: "Kawaida",
          },
        },
        emailVerified: {
          verified: "Imethibitishwa",
          notVerified: "Haijathibitishwa",
        },
        reservedTemplate: "{count} zimehifadhiwa",
        deleteDialog: {
          title: "Una uhakika kabisa?",
          descriptionTemplate:
            "Kitendo hiki hakiwezi kutenduliwa. Hii itafuta kabisa mtumiaji {count} uliyochagua{suffix}.",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "Rekebisha krediti za {name}",
          description:
            "Ongeza au punguza krediti zilizonunuliwa. Hii haibadilishi krediti za majaribio ya bila malipo.",
          currentBalance: "Salio la sasa",
          reservedTemplate: "{count} zimehifadhiwa",
          amountLabel: "Kiasi cha marekebisho",
          amountHelper:
            "Tumia namba chanya kuongeza krediti, au namba hasi kupunguza.",
          reasonLabel: "Sababu",
          reasonPlaceholder: "mf. krediti ya nia njema kwa kukatika kwa huduma",
          submit: "Tekeleza marekebisho",
          submitting: "Inatekeleza…",
        },
        toasts: {
          updated: "Krediti zimesasishwa.",
          updateFailed: "Imeshindwa kusasisha krediti.",
        },
        apiErrors: {
          forbidden: "Imezuiwa",
          userNotFound: "Mtumiaji hakupatikana.",
          insufficientBalance: "Hakuna krediti za kutosha kupunguza.",
          unknown: "Kuna kitu kimeenda vibaya.",
        },
      },
    },
    dashboard: {
      metaTitle: "Nyumbani",
      breadcrumb: "Nyumbani",
      greetingTemplate: "👋 Habari, {name}",
      description:
        "Fuatilia ufikiaji wa jukwaa na shughuli zinazosimamiwa za R&D kutoka sehemu moja ya kazi.",
      sectionNavigationLabel: "Sehemu za dashibodi",
      platformOverview: {
        title: "Muhtasari wa jukwaa",
        description: "Hali ya akaunti na ufikiaji kote kwenye Polaris.",
        totalAccounts: {
          title: "Jumla ya akaunti",
          helper: "Vitambulisho vyote vilivyosajiliwa vya Polaris",
        },
        patientAccounts: {
          title: "Akaunti za wagonjwa",
          helper: "Vitambulisho vya wagonjwa na wagonjwa wanaosimamiwa",
        },
        caregiverAccounts: {
          title: "Akaunti za walezi",
          helper: "Vitambulisho vya walezi wa usaidizi na wa kliniki",
        },
        restrictedAccounts: {
          title: "Akaunti zilizowekewa vikwazo",
          helper: "Akaunti zinazohitaji ukaguzi wa ufikiaji",
        },
      },
      researchOperations: {
        title: "Shughuli za utafiti",
        description:
          "Mzigo wa kazi wa kampeni, idhini, uhamishaji data, na malipo.",
      },
      metrics: {
        totalCampaigns: {
          title: "Jumla ya kampeni",
          helper: "Programu za michango ya R&D zinazofuatiliwa",
        },
        activeConsents: {
          title: "Idhini zinazotumika",
          helper: "Idhini za wagonjwa katika kampeni",
        },
        pendingExports: {
          title: "Uhamisho unaosubiri",
          helper: "Kazi zilizo kwenye foleni au zinazoendelea",
        },
        pendingPayouts: {
          title: "Malipo yanayosubiri",
          helper: "Maingizo ya leja yanayosubiri vifurushi",
        },
      },
      campaignManagement: {
        title: "Usimamizi wa kampeni",
        description:
          "Kagua hali, afya ya idhini, na anza malipo kwa kila kampeni.",
        headers: {
          campaign: "Kampeni",
          reward: "Zawadi",
          consents: "Idhini",
          pending: "Inasubiri",
          lastExport: "Uhamisho wa mwisho",
          status: "Hali",
          actions: "Vitendo",
        },
        rewardTypeFallback: "kadi ya zawadi",
        consentsActive: "hai",
        consentsRevoked: "imefutwa",
        pendingExportsLabel: "Uhamisho",
        pendingRewardsLabel: "Zawadi",
        lastExportEmpty: "Hakuna uhamisho",
        statusSelectLabel: "Chagua hali ya kampeni",
        statuses: {
          draft: "Rasimu",
          active: "Inaendelea",
          paused: "Imesimamishwa",
          archived: "Imehifadhiwa",
          completed: "Imekamilika",
        },
        queuePayouts: {
          idle: "Weka malipo kwenye foleni",
          pending: "Inaweka kwenye foleni…",
        },
      },
      recentConsents: {
        title: "Idhini za hivi karibuni",
        description: "Kagua idhini za wagonjwa na anzisha uhamisho wa mkono.",
        headers: {
          patient: "Mgonjwa",
          campaign: "Kampeni",
          status: "Hali",
          updated: "Imesasishwa",
          export: "Hamisha",
        },
        statusActive: "Inatumika",
        statusRevoked: "Imeondolewa",
        patientUnknown: "Haijulikani",
        emailUnknown: "Hakuna barua pepe",
        exportButtons: {
          idle: "Omba uhamisho",
          pending: "Inaomba…",
        },
      },
      audit: {
        title: "Shughuli za ukaguzi",
        description:
          "Matukio ya hivi karibuni ya michango ya R&D yaliyorekodiwa",
        realtime: "Muda halisi",
        empty: "Bado hakuna ingizo la ukaguzi.",
        actorSystem: "Mfumo",
        viewFullLog: "Tazama kumbukumbu kamili ya ukaguzi",
      },
      exportJobs: {
        title: "Kazi za uhamisho",
        description:
          "Kazi za uhamisho wa kampeni zilizo kwenye foleni/zinazoendelea",
        empty: "Hakuna kazi za uhamisho zilizopatikana.",
        requestedByTemplate: "Imeombwa na {name}",
        created: "Imeundwa",
        completed: "Imekamilika",
        notAvailable: "—",
        statuses: {
          pending: "Inasubiri",
          processing: "Inachakata",
          completed: "Imekamilika",
          failed: "Imeshindwa",
        },
        errors: {
          export_section_required:
            "Angalau sehemu moja ya uhamisho lazima ichaguliwe.",
          consent_required:
            "Idhini ya mgonjwa inahitajika kabla ya kuhamisha data ya kampeni.",
          unexpected_error: "Hitilafu isiyotarajiwa.",
        },
      },
      paymentBatches: {
        title: "Vifurushi vya malipo",
        description: "Uwasilishaji wa malipo ya hivi karibuni",
        empty: "Bado hakuna vifurushi vya malipo vilivyoundwa.",
        batchLabelTemplate: "Kifurushi {id}",
        itemCountTemplate: "Vipengee {count}",
        submitted: "Imewasilishwa",
        notes: "Maelezo",
        noNotes: "—",
        statuses: {
          pending: "Inasubiri",
          processing: "Inachakata",
          completed: "Imekamilika",
          failed: "Imeshindwa",
        },
      },
      confirmations: {
        cancel: "Ghairi",
        status: {
          title: "Kubadilisha hali ya kampeni?",
          description:
            "Badilisha {campaign} kuwa {status}. Hii inaweza kubadilisha uandikishaji na shughuli zinazofuata.",
          confirm: "Badilisha hali",
        },
        payout: {
          title: "Kuweka malipo ya kampeni kwenye foleni?",
          description:
            "Unda kifurushi cha malipo cha {campaign} chenye zawadi {count} zinazosubiri.",
          confirm: "Weka malipo kwenye foleni",
        },
        export: {
          title: "Kuomba uhamishaji wa data ya mgonjwa?",
          description:
            "Hamisha hati zilizoidhinishwa, viashiria vya kibiolojia, na data ya mfuatano wa matukio kwa ajili ya {patient} katika {campaign}.",
          confirm: "Omba uhamishaji",
        },
      },
      toasts: {
        statusUpdated: "Hali ya kampeni imesasishwa",
        statusUpdateFailed: "Imeshindwa kusasisha hali",
        payoutQueued: "Kifurushi cha malipo kimewekwa kwenye foleni",
        payoutQueueFailed: "Imeshindwa kuweka malipo kwenye foleni",
        exportRequested: "Ombi la uhamisho limewasilishwa",
        exportRequestFailed: "Imeshindwa kuomba uhamisho",
      },
      apiErrors: {
        forbidden: "Imezuiwa",
        missingIntent: "Nia haipo.",
        campaignReferenceMissing: "Rejea ya kampeni haipo.",
        invalidCampaignStatus: "Hali ya kampeni si sahihi.",
        campaignNotFound: "Kampeni haikupatikana.",
        statusRequired: "Hali inahitajika.",
        patientReferenceMissing: "Rejea ya mgonjwa haipo.",
        patientConsentRequired:
          "Mgonjwa hana idhini inayotumika kwa kampeni hii.",
        noPendingRewards:
          "Hakuna zawadi zinazosubiri kwa ajili ya kampeni hii.",
        unsupportedIntent: "Nia ya msimamizi haitumiki.",
        internalServerError: "Hitilafu ya ndani ya seva.",
      },
    },
    auditLog: {
      metaTitle: "Kumbukumbu ya Ukaguzi",
      breadcrumb: "Kumbukumbu ya Ukaguzi",
      title: "Kumbukumbu ya Ukaguzi",
      description:
        "Rekodi kamili ya ukaguzi kwa ufuatiliaji wa utiifu na usalama",
      stats: {
        totalEntries: "Jumla ya maingizo",
        last24Hours: "Saa 24 zilizopita",
        uniqueActors: "Watekelezaji wa kipekee",
        uniquePatients: "Wagonjwa wa kipekee",
      },
      export: {
        title: "Hamisha",
        fields: {
          format: "Umbizo",
          actor: "Mtekelezaji",
          action: "Kitendo",
          resourceType: "Aina ya rasilimali",
          startDate: "Tarehe ya kuanza",
          endDate: "Tarehe ya mwisho",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Pakua hamisho",
      },
      common: {
        allActors: "Watekelezaji wote",
        allActions: "Vitendo vyote",
        allResourceTypes: "Aina zote",
      },
      filters: {
        title: "Vichujio",
        actor: "Mtekelezaji",
        action: "Kitendo",
        resourceType: "Aina ya rasilimali",
        patientId: "Kitambulisho cha mgonjwa",
        patientIdPlaceholder: "Ingiza kitambulisho cha mgonjwa",
        clear: "Futa vichujio",
      },
      entries: {
        titleTemplate: "Maingizo ya ukaguzi (jumla {total})",
        empty: "Hakuna ingizo la ukaguzi linalolingana na vichujio vyako.",
        actorSystem: "Mfumo",
        patientTemplate: "Mgonjwa: {name} ({email})",
        resourceTemplate: "Rasilimali: {resourceId}",
        headers: {
          action: "Kitendo",
          actor: "Mtekelezaji",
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
        caughtUp: "Umemaliza zote.",
        trackingTemplate: "Unafuatilia wagonjwa {count} wanaohitaji uangalizi.",
      },
      welcomeTemplate: "Karibu tena, {name}",
      welcomeFallbackName: "Timu ya Watunzaji",
      severities: {
        critical: "Mahututi",
        high: "Kipaumbele cha Juu",
        medium: "Kipaumbele cha Kati",
        low: "Kipaumbele cha Chini",
      },
      sla: {
        overdue: "SLA Imechelewa",
        due: "SLA inatakiwa ifikapo {time}",
        remaining: "{time} imesalia",
      },
      stats: {
        patientsInView: {
          label: "Wagonjwa wanaoonekana",
          help: "Inalingana na vichujio vyako",
        },
        highPriority: {
          label: "Umuhimu wa juu",
          help: "Tahadhari za juu au muhimu",
        },
        unreadMessages: {
          label: "Ujumbe haujasomwa",
          help: "Mijadala inayokungoja",
        },
        pendingInvites: {
          label: "Mialiko inayosubiri",
          help: "Mabadiliko ya ufikiaji ya kufuatilia",
        },
      },
      controls: {
        title: "Vidhibiti vya foleni",
        description:
          "Rekebisha vichujio, tafuta wagonjwa, na sasisha mwonekano wako.",
        searchPlaceholder: "Tafuta wagonjwa",
        searchAriaLabel: "Tafuta wagonjwa",
        searchButton: "Tafuta",
        sortAriaLabel: "Panga foleni",
        sortPlaceholder: "Panga foleni",
        sortOptions: {
          attention: "Mpangilio chaguo-msingi",
          severity: "Ukali wa juu zaidi",
          unread: "Vipengee vingi visivyosomwa",
          name: "Jina A–Z",
        },
        refresh: "Sasisha foleni",
        refreshing: "Inasasisha…",
        configureAlerts: "Sanidi tahadhari",
      },
      filters: {
        labels: {
          all: "Zote",
          unread: "Haijasomwa",
          high: "Umuhimu wa juu",
          "pending-invite": "Mialiko inayosubiri",
        },
        descriptions: {
          all: "Kila mgonjwa ambaye kwa sasa ana ishara ya uangalizi.",
          unread: "Wagonjwa walio na ujumbe wa usaidizi ambao haujasomwa.",
          high: "Onyesha tu tahadhari za ukali wa juu/muhimu.",
          "pending-invite":
            "Mialiko isiyokubaliwa au mabadiliko ya ufikiaji ya kufuatilia.",
        },
      },
      empty: {
        title: "Hakuna mgonjwa anayehitaji uangalizi",
        description:
          "Ujumbe, kazi, au hati mpya zinapowasili, zitaonekana hapa kiotomatiki.",
      },
      pagination: {
        template: "Ukurasa {page} kati ya {totalPages} · {total} {unit}",
        unitSingular: "mgonjwa",
        unitPlural: "wagonjwa",
        previous: "Uliopita",
        next: "Ufuatao",
      },
      patientCard: {
        needsAttention: "Anahitaji uangalizi",
        counts: {
          messages: "Ujumbe",
          tasks: "Kazi",
          documents: "Hati",
        },
        openWorkspace: "Fungua eneo la kazi",
        openWorkspaceAria: "Fungua eneo la kazi la {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Ujumbe haujasomwa",
          singular: "Ujumbe 1 haujasomwa",
          pluralTemplate: "Ujumbe {count} haujasomwa",
        },
        overdue_todo: {
          label: "Kazi iliyochelewa",
          singular: "Kazi 1 iliyochelewa",
          pluralTemplate: "Kazi {count} zilizochelewa",
        },
        due_soon_todo: {
          label: "Kazi inakaribia",
          singular: "Kazi 1 inakaribia",
          pluralTemplate: "Kazi {count} zinakaribia",
        },
        new_document: {
          label: "Hati mpya",
          singular: "Hati 1 mpya",
          pluralTemplate: "Hati {count} mpya",
        },
        manual_review: {
          label: "Ukaguzi usio wa kiotomatiki",
        },
        pending_invite: {
          label: "Mwaliko unaosubiri",
        },
        guideline_alert: {
          label: "Tahadhari ya tafsiri ya mwongozo",
        },
        compliance_audit: {
          label: "Ukaguzi wa ufuasi",
        },
      },
      attentionReasons: {
        unread_message: "Ujumbe haujasomwa",
        overdue_todo: "Kazi iliyochelewa",
        due_soon_todo: "Kazi inakaribia",
        new_document: "Hati mpya",
        manual_review: "Ukaguzi usio wa kiotomatiki",
        pending_invite: "Mwaliko unaosubiri",
        guideline_alert: "Tahadhari ya tafsiri ya mwongozo",
        compliance_audit: "Ukaguzi wa ufuasi",
      },
      attentionReasonDescriptions: {
        unread_message:
          "Mgonjwa au mwanachama wa timu ya watunzaji ametuma ujumbe mpya ambao haujathibitishwa kupokelewa.",
        overdue_todo:
          "Kazi ya usaidizi iliyopangiwa mgonjwa huyu imepita tarehe ya mwisho.",
        due_soon_todo: "Kazi inakaribia tarehe ya mwisho ndani ya saa 48.",
        new_document:
          "Hati iliyopakiwa hivi karibuni inahitaji ukaguzi au idhini ya uchimbaji.",
        manual_review:
          "Msimamizi au mchakato wa kiotomatiki amemtia alama mgonjwa huyu kwa ukaguzi usio wa kiotomatiki.",
        pending_invite: "Mwaliko haujakubaliwa na unakaribia kuisha muda wake.",
        guideline_alert:
          "Matokeo ya mwongozo au maoni ya pili yanahitaji uangalizi.",
        compliance_audit:
          "Ufuasi au usalama umebaini shughuli isiyo ya kawaida inayopaswa kuchunguzwa.",
      },
    },
    layout: {
      metaTitle: "Eneo la Kazi la Mgonjwa",
      backToPatients: "Rudi kwa wagonjwa",
      overviewDescription:
        "Muhtasari wa eneo la kazi na kitovu cha ushirikiano kwa mgonjwa huyu.",
      fallbackPatientName: "Mgonjwa",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Jina linalopendelewa",
      preferredNameFallback: "Haijawekwa",
      signedInAsLabel: "Umeingia kama",
      signedInAsFallback: "Timu ya Watunzaji",
      primaryDiagnosisLabel: "Utambuzi mkuu",
      primaryDiagnosisFallback: "Haijarekodiwa",
      contextPrompt: "Unahitaji muktadha zaidi?",
      manageSupportTeam: "Simamia Timu ya Watunzaji",
      shortcuts: {
        title: "Njia za mkato za eneo la kazi",
        description: "Ruka moja kwa moja kwenye vichupo na zana zinazotumika.",
      },
      categories: {
        overview: "Muhtasari",
        care: "Uratibu wa Huduma",
        clinical: "Uchambuzi wa Kliniki",
        aiTools: "Akili Bandia (AI)",
        settings: "Mipangilio",
        navigation: "Menyu ya Eneo la Kazi",
        patientWorkspace: "Eneo la Kazi la Mgonjwa",
      },
      tabs: {
        summary: "Muhtasari",
        documents: "Hati",
        messages: "Ujumbe",
        tasks: "Kazi",
        access: "Ufikiaji",
        "research-contribution": "Mchango wa utafiti",
        guidelines: "Tafsiri za Miongozo",
        trials: "Majaribio ya Kliniki",
        biomarkers: "Vihashiria vya kibaolojia",
        timeline: "Ratiba",
        assistant: "Msaidizi wa AI",
        "self-reports": "Ripoti Binafsi",
        "deep-search": "Utafutaji wa Kina",
        "second-opinion": "Maoni ya pili",
        "molecular-tumor-board": "Tafsiri za Patholojia ya Molekuli",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Tafsiri za Patholojia ya Molekuli",
      cardDescription: "Kagua tafsiri za patholojia ya molekuli za mgonjwa.",
      viewOnlyTitle: "Ufikiaji wa kutazama tu",
      viewOnlyDescription:
        "Una ufikiaji wa kutazama tu tafsiri za patholojia ya molekuli za mgonjwa huyu. Huwezi kuzalisha au kusasisha ripoti.",
      sourcesTitle: "Ripoti zinazohitajika",
      sourcesDescription:
        "Ripoti hizi lazima zipatikane (na taarifa zake zitolewe) kabla ya tafsiri kuzalishwa.",
      historyTitle: "Historia",
      historyDescription: "Tafsiri za awali za patholojia ya molekuli.",
      empty: "Bado hakuna tafsiri za patholojia ya molekuli.",
      reportTitle: "Ripoti",
      reportDescription:
        "Tazama hali na tafsiri iliyozalishwa ya uchambuzi wa hivi karibuni wa patholojia ya molekuli.",
    },
    assistant: {
      bannerTitle: "Mazungumzo ya Mgonjwa na Msaidizi wa AI (Kusoma Tu)",
      bannerDescription:
        "Unaangalia historia ya mazungumzo ya mgonjwa na msaidizi wa AI. Watunzaji hawawezi kutuma ujumbe kwa niaba ya mgonjwa.",
      cardTitle: "Msaidizi wa AI",
      cardDescription: "Tazama mazungumzo ya mgonjwa na msaidizi wa AI.",
      empty: "Mgonjwa bado hajaanza mazungumzo yoyote na msaidizi wa AI.",
      sidebarTitle: "Mazungumzo",
      threadFallbackTitle: "Mazungumzo yasiyo na jina",
      startedTemplate: "Ilianza {distance}",
      selectThread: "Chagua mazungumzo ili kuona ujumbe",
      noMessages: "Hakuna ujumbe kwenye mazungumzo haya.",
      readOnlyNote:
        "Huu ni mwonekano wa kusoma tu wa mazungumzo ya mgonjwa. Watunzaji hawawezi kutuma ujumbe kwenye mjadala huu.",
    },
    messages: {
      noThreadTitle: "Mtiririko wa ujumbe",
      noThreadDescription:
        "Bado hakuna mtiririko wa ujumbe na mgonjwa huyu. Mtiririko utaanzishwa unapotuma ujumbe wako wa kwanza.",
      conversationTitleTemplate: "Mazungumzo na {name}",
      unreadBadgeTemplate: "{count} haijasomwa",
      emptyState: "Bado hakuna ujumbe. Anza mazungumzo hapa chini.",
      senderLabels: {
        patient: "Mgonjwa",
        you: "Wewe",
      },
      statusLabels: {
        sending: "Inatuma",
        read: "Imesomwa",
        sent: "Imetumwa",
        delivered: "Imefika",
      },
      statusAriaTemplate: "Ujumbe {status}",
      errors: {
        "patient-id-required": "Kitambulisho cha mgonjwa kinahitajika.",
        "invalid-request": "Ombi batili",
        "content-required": "Ujumbe hauwezi kuwa mtupu",
        "send-failed": "Imeshindwa kutuma ujumbe",
        "invalid-action": "Kitendo batili",
        "manage-required":
          "Ruhusa haitoshi. Ufikiaji wa kusimamia unahitajika.",
      },
      selectThreadPrompt: "Chagua mazungumzo ili kuona ujumbe",
      quickRepliesLabel: "Majibu ya haraka:",
      quickRepliesPlaceholder: "Chagua kiolezo",
      textareaPlaceholder: "Andika ujumbe wako…",
      send: "Tuma",
      sending: "Inatuma…",
      cannedResponses: {
        followUp: {
          label: "Ufuatiliaji unahitajika",
          content:
            "Habari, nimeona hili linahitaji ufuatiliaji. Tafadhali unaweza kutoa maelezo zaidi?",
        },
        documentsReviewed: {
          label: "Hati zimekaguliwa",
          content:
            "Nimekagua hati zako na kila kitu kinaonekana sawa. Nijulishe ikiwa una maswali yoyote.",
        },
        appointmentReminder: {
          label: "Kikumbusho cha miadi",
          content:
            "Hiki ni kikumbusho kuhusu miadi yako ijayo. Tafadhali thibitisha ikiwa utaweza kuhudhuria.",
        },
        thankYou: {
          label: "Asante",
          content:
            "Asante kwa kushiriki taarifa hii. Nitaikagua na nitakurudia hivi karibuni.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "haijulikani",
        recently: "hivi karibuni",
      },
      threadStartedTemplate: "Ilianza {distance}",
      noConversationSelected: "Chagua mazungumzo ili kuona ujumbe",
    },
    guidelines: {
      viewOnlyTitle: "Ufikiaji wa kutazama tu",
      viewOnlyDescription:
        "Una ufikiaji wa kutazama tu tafsiri za miongozo ya mgonjwa huyu. Huwezi kuanzisha uchambuzi mpya au kuchagua tafsiri za miongozo.",
      cardTitle: "Uchambuzi wa Tafsiri ya Mwongozo wa NCCN",
      cardDescription:
        "Tazama uchambuzi wa tafsiri ya mwongozo wa mgonjwa kulingana na miongozo ya kliniki ya NCCN.",
      languageToggle: {
        legend: "Lugha ya onyesho",
        modes: {
          patient: "Lugha ya mgonjwa",
          my: "Lugha yangu",
        },
        translating: "Inatafsiri…",
        automatedNotice:
          "Tafsiri ya kiotomatiki — haijathibitishwa. Linganisha na ripoti asili ya lugha ya mgonjwa kabla ya kufanya maamuzi.",
        errors: {
          translationFailed:
            "Imeshindikana kutafsiri ripoti. Tafadhali jaribu tena.",
        },
      },
      noReport: "Hakuna data ya ripoti ya kina inayopatikana.",
      generatedTemplate: "Imetolewa {time}",
      unknownTime: "haijulikani",
      caregiverReport: {
        summaryTitle: "Muhtasari wa msaada kwa mlezi",
        readinessTemplate: "Utayari {score}%",
        tumorGuidelineTitle: "Uchambuzi wa mwongozo wa uvimbe wa NCCN",
        tumorGuidelineDescription:
          "Kagua utambuzi, hatua ya ugonjwa, vihashiria vya kibiolojia, njia za matibabu, na ratiba ili msaada wa uangalizi ubaki umeunganishwa na mpango wa onkolojia.",
        clarifyTitle: "Fafanua kabla uangalizi haujawa mgumu zaidi",
        clarifyWithCareTeam: "Fafanua na timu ya uangalizi",
        watchlistTitle: "Orodha ya kufuatilia na kuongeza hatua",
        watchNow: "Fuatilia sasa",
        trackOverTime: "Fuatilia kwa muda",
        longerTermConcern: "Jambo la muda mrefu la kuzingatia",
        watchlistEmpty:
          "Hakuna orodha mahususi ya kufuatilia iliyotengenezwa. Kagua mpango wa uangalizi na timu ya onkolojia kabla ya kudhani hakuna mahitaji ya ufuatiliaji.",
        careCadenceTitle: "Mtiririko wa uangalizi na ratiba ya matibabu",
        cadenceEmpty:
          "Hakuna mtiririko uliotengenezwa. Uliza timu ya uangalizi nini cha kufuatilia kabla ya miadi, baada ya matibabu, na dalili zinapobadilika.",
        coordinationTitle: "Mpango wa maandalizi na uratibu",
        coordinationEmpty:
          "Hakuna hatua za maandalizi zilizotengenezwa. Uliza timu ya onkolojia nini kinahitaji kupangwa kabla ya miadi au matibabu yanayofuata.",
        tasks: "Kazi",
        cautions: "Tahadhari",
        whyItMatters: "Kwa nini ni muhimu",
        preparationSteps: "Hatua za maandalizi",
        questionsTitle: "Maswali kwa timu ya uangalizi",
        supportTitle: "Msaada kwa mlezi",
        nutritionTitle: "Lishe na faraja",
        supportActions: "Hatua za msaada",
        stressTitle: "Msongo na msaada wa akiba",
      },
      toasts: {
        analysisStarted: "Uchambuzi wa tafsiri ya mwongozo umeanza.",
      },
      emptyState: {
        noGuidelineSelected: "Bado hakuna tafsiri ya mwongozo iliyochaguliwa.",
        selectGuidelineButton: "Chagua tafsiri ya mwongozo",
        noAnalysisYet:
          "Bado hakuna uchambuzi unaopatikana kwa tafsiri hii ya mwongozo.",
        runAnalysisButton: "Endesha uchambuzi",
      },
      selectorDialog: {
        title: "Chagua tafsiri ya mwongozo",
        description: "Chagua tafsiri ya mwongozo ili kuendesha uchambuzi.",
      },
    },
    timeline: {
      cardTitle: "Ratiba ya afya ya mgonjwa",
      cardDescription:
        "Tazama matukio ya afya na hatua muhimu za mgonjwa kwa muda.",
      viewOnly: {
        title: "Ufikiaji wa kutazama tu",
        description:
          "Una ufikiaji wa kutazama tu ratiba ya mgonjwa huyu. Huwezi kuongeza au kubadilisha matukio ya ratiba.",
      },
      filters: {
        eventTypeLabel: "Aina ya tukio",
        viewLabel: "Mwonekano",
      },
      empty: "Hakuna matukio ya ratiba yaliyopatikana kwa mgonjwa huyu.",
      mockEvents: {
        initialConsultation: {
          title: "Ushauri wa awali",
          description:
            "Mkutano wa kwanza kujadili dalili na historia ya matibabu",
        },
        bloodWorkResults: {
          title: "Matokeo ya vipimo vya damu",
          description:
            "Kipimo kamili cha damu (CBC) na jopo la kimetaboliki vimekamilika",
        },
        mriScan: {
          title: "Uchunguzi wa MRI",
          description: "MRI imefanywa kutathmini uharibifu wa viungo",
        },
        treatmentPlanStarted: {
          title: "Mpango wa matibabu umeanza",
          description: "Tiba ya mwili na mpango wa dawa umeanzishwa",
        },
        progressReview: {
          title: "Ukaguzi wa maendeleo",
          description:
            "Uchunguzi wa kila mwezi kufuatilia maendeleo ya matibabu",
        },
        biomarkerUpdate: {
          title: "Sasisho la kihashiria cha kibiolojia",
          description: "Alama za uchochezi zinaonyesha kuimarika",
        },
        medicalDocumentUpload: {
          title: "Upakiaji wa hati ya matibabu",
          description: "Ripoti ya rufaa ya mtaalamu imepakiwa",
        },
        medicationInteractionAlert: {
          title: "Tahadhari: Mwingiliano wa dawa",
          description:
            "Mwingiliano unaowezekana umegunduliwa kati ya dawa za sasa",
        },
        followUpAppointment: {
          title: "Miadi ya ufuatiliaji",
          description:
            "Ukaguzi wa kila robo mwaka na daktari wa huduma ya msingi",
        },
        newPrescription: {
          title: "Maagizo mapya ya dawa",
          description: "Maagizo ya dawa yaliyosasishwa",
        },
      },
    },
    biomarkers: {
      cardTitle: "Vihashiria vya kibiolojia vya mgonjwa",
      cardDescription:
        "Fuatilia na uangalie matokeo ya maabara na vihashiria vya kibiolojia vya mgonjwa kwa muda.",
      viewOnlyTitle: "Ufikiaji wa kutazama tu",
      viewOnlyDescription:
        "Una ufikiaji wa kutazama tu vihashiria vya kibiolojia vya mgonjwa huyu. Huwezi kuongeza vipimo vipya.",
      empty:
        "Hakuna vipimo vya kihashiria cha kibiolojia vilivyopatikana kwa mgonjwa huyu.",
      recentReadings: "Vipimo vya hivi karibuni",
      trends: "Mienendo",
      trendsPanel: {
        empty:
          "Bado hakuna mienendo ya vihashiria vya kibiolojia inayopatikana.",
        descriptionFallback: "Hakuna maelezo yanayopatikana.",
      },
      metrics: {
        trackedSingular: "Kihashiria cha kibiolojia kinachofuatiliwa",
        trackedPlural: "Vihashiria vya kibiolojia vinavyofuatiliwa",
        flaggedSingular: "Thamani iliyotiliwa alama",
        flaggedPlural: "Thamani zilizotiliwa alama",
      },
      table: {
        empty: "Hakuna vipimo vinavyopatikana.",
        headers: {
          biomarker: "Kihashiria cha kibiolojia",
          value: "Thamani",
          referenceRange: "Kiwango rejea",
          date: "Tarehe",
          status: "Hali",
        },
        status: {
          outOfRange: "Nje ya kiwango",
          normal: "Ya kawaida",
          notAssessed: "Haijatathminiwa",
          qualitative: "Ya kimaelezo",
        },
        referenceRangeNa: "N/A",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Ongeza ripoti",
        title: "Ongeza ingizo la ripoti binafsi",
        description: "Rekodi ingizo jipya la ripoti binafsi kwa mgonjwa huyu.",
        fieldLabels: {
          category: "Kategoria",
          categoryPlaceholder: "Chagua kategoria",
          symptom: "Dalili",
          symptomPlaceholder: "mf., maumivu madogo ya kichwa",
          notes: "Madokezo (si lazima)",
          notesPlaceholder: "Maelezo ya ziada",
          severity: "Ukali",
          severityPlaceholder: "Chagua ukali",
          recordedAt: "Tarehe iliyorekodiwa",
        },
        actions: {
          cancel: "Ghairi",
          submit: "Ongeza ripoti",
          submitting: "Inaongeza…",
        },
      },
      toasts: {
        success: "Ingizo la ripoti binafsi limeongezwa kwa mafanikio",
        error: "Imeshindwa kuongeza ripoti binafsi",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "Ufikiaji wa kutazama tu",
        description:
          "Una ufikiaji wa kutazama tu utafutaji wa kina wa mgonjwa huyu. Huwezi kuendesha utafutaji mpya.",
      },
      cardTitle: "Utafutaji wa kina wa fasihi",
      cardDescription:
        "Tafuta fasihi ya matibabu kwa maarifa yanayohusiana na mgonjwa.",
      actions: {
        newSearch: "Utafutaji mpya",
      },
      history: {
        title: "Historia ya utafutaji",
      },
      newSearch: {
        heading: "Anza utafutaji mpya",
      },
      messages: {
        manageRequired:
          "Unahitaji ruhusa ya kusimamia ili kuendesha utafutaji mpya.",
        empty: "Hakuna utafutaji uliopatikana. Anza utafutaji mpya ili kuanza.",
        selectFromHistory:
          "Chagua utafutaji kutoka historia ili kuona matokeo.",
      },
      toasts: {
        started: "Utafutaji wa kina umeanza kwa mafanikio",
        failed: "Imeshindwa kuanza utafutaji",
        permission: "Unahitaji ruhusa ya kusimamia ili kuendesha utafutaji",
      },
      errors: {
        "query-required": "Hoja ya utafutaji inahitajika.",
        "start-failed": "Imeshindwa kuanza utafutaji.",
      },
      failed: {
        title: "Utafutaji umeshindwa",
        description: "Utafutaji ulikumbana na hitilafu. Tafadhali jaribu tena.",
      },
    },
    marketplace: {
      overview: {
        title: "Uangalizi wa mchango wa R&D",
        descriptionTemplate:
          "Kagua mialiko ya kampeni, hali ya idhini, na historia ya uhamishaji kwa {name}.",
        stats: {
          eligibleCampaigns: "Kampeni zinazostahiki",
          eligibleHint: "Kulingana na vichujio vya kundi",
          activeConsents: "Idhini zinazoendelea",
          activeHint: "Idhini zilizoondolewa au zinazosubiri hazijajumuishwa",
          exportsRecorded: "Uhamishaji uliorekodiwa",
          exportsHint:
            "Inajumuisha zilizopangwa kwenye foleni na zilizokamilika",
        },
      },
      matches: {
        title: "Ulinganifu wa kundi",
        description:
          "Uotomatiki wa Polaris husasisha ulinganifu kila usiku. Tumia orodha hii kuongoza mazungumzo ya timu ya watunzaji kabla ya kuanzisha uhamishaji.",
        empty: "Bado hakuna ulinganifu wa kundi.",
        headers: {
          campaign: "Kampeni",
          reason: "Sababu",
          matched: "Imefanana",
        },
        reasonFallback: "Inakidhi vichujio vya kundi",
      },
      campaigns: {
        title: "Mialiko ya kampeni",
        description:
          "Washa/zima idhini kutoka ukurasa mkuu wa mgonjwa. Timu ya usaidizi inaweza kuanzisha uhamishaji uliosasishwa hapa chini idhini ikiwa hai.",
        empty: "Bado hakuna kampeni zilizotolewa kwa mgonjwa huyu.",
        headers: {
          campaign: "Kampeni",
          organization: "Shirika",
          consent: "Idhini",
          reward: "Zawadi",
          updated: "Imesasishwa",
          actions: "Vitendo",
        },
        invitePending: "Mwaliko unaendelea",
        independent: "Huru",
      },
      consentStatus: {
        pending: "Inasubiri",
        active: "Hai",
        revoked: "Imeondolewa",
      },
      exports: {
        title: "Kumbukumbu ya uhamishaji",
        description:
          "Fuatilia uhamishaji uliotenganishwa na utambulisho na hali za malipo kwa kila kampeni.",
        empty: "Bado hakuna uhamishaji uliozalishwa.",
        headers: {
          campaign: "Kampeni",
          exported: "Imehamishwa",
          sections: "Sehemu",
          records: "Rekodi",
          payment: "Malipo",
          reference: "Rejea",
          download: "Pakua",
        },
        paymentStatus: {
          pending: "Inasubiri",
          processing: "Inachakata",
          paid: "Imelipwa",
          failed: "Imeshindwa",
        },
        copyReference: "Nakili rejea ya malipo",
        copied: "Imenakiliwa",
        download: "Pakua",
        expiresLabel: "Inaisha {datetime}",
        linkExpired: "Kiungo kimeisha muda",
      },
      actions: {
        export: "Zalisha uhamishaji",
        exporting: "Inahamisha…",
      },
      toasts: {
        exportCreated: "Uhamishaji umeundwa",
        exportQueued:
          "Kazi ya uhamishaji imewekwa kwenye foleni. Fuata hapa chini hadi ikamilike.",
        exportQueuedWithCount:
          "Imeweka rekodi {count} kwa uwasilishaji. Fuata hapa chini hadi ikamilike.",
        exportFailed: "Imeshindwa kuhamisha data",
        referenceCopied: "Rejea imenakiliwa",
        referenceCopyFailed: "Hatujaweza kunakili rejea",
        clipboardUnavailable: "Ufikiaji wa ubao wa kunakili haupatikani",
      },
      common: {
        na: "N/A",
        notAvailable: "Haipatikani",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Muktadha wa hati unakosekana.",
        permission: "Wahariri pekee wanaweza kutekeleza kitendo hiki.",
        "note-required": "Dokezo haliwezi kuwa tupu.",
        "note-failed": "Hatujaweza kuongeza dokezo.",
        "invalid-action": "Kitendo cha haraka si halali.",
        "status-failed": "Hatujaweza kusasisha hali ya hati.",
        "job-required": "Kitambulisho cha kazi kinahitajika.",
        "extraction-failed": "Hatujaweza kuidhinisha uchimbaji.",
        "unsupported-action": "Kitendo kisichotumika.",
      },
      success: {
        "note-added": "Dokezo limeongezwa.",
        "status-ready": "Hati imewekwa kama tayari.",
        "status-flagged": "Hati imetiwa alama kwa ufuatiliaji.",
        "extraction-approved": "Uchimbaji wa AI umeidhinishwa.",
      },
    },
    documents: {
      title: "Maktaba ya hati",
      empty: "Hakuna hati zinazopatikana. Himiza mgonjwa kupakia rekodi.",
      goToWorkspace: "Nenda kwenye eneo kamili la kazi la hati",
      untitled: "Hati isiyo na jina",
      mobileSummary: {
        text: "Maktaba yako salama ya rekodi za matibabu. AI inachambua data muhimu na kufanya muhtasari wa kila upakiaji kiotomatiki.",
        nextStep: "Kagua muhtasari wa hivi karibuni",
      },
      header: {
        uploadedTemplate: "Imepakiwa {relative} · {type}",
      },
      metadata: {
        title: "Metadata ya hati",
        type: "Aina",
        source: "Chanzo",
        priority: "Kipaumbele",
        uploaded: "Imepakiwa",
        uncategorized: "Haijapangiliwa",
      },
      loading: "Inapakia maarifa ya hati…",
      summary: {
        title: "Muhtasari wa AI",
        pending: "Muhtasari unasubiri.",
        approve: "Idhinisha uchimbaji wa AI",
        approving: "Inaidhinisha…",
        helper:
          "Kagua na uidhinishe muhtasari na mambo muhimu yanayotolewa na AI kabla hayajakamilishwa.",
        approved: "Imeidhinishwa",
        reviewedTemplate: "Imekaguliwa {relative} na {team}",
        reviewedByTeam: "timu ya watunzaji",
      },
      processing: {
        title: "Hali ya uchakataji",
        jobStatus: "Hali ya kazi",
        stage: "Hatua",
        queuedAt: "Imewekwa kwenye foleni",
        completedAt: "Imekamilika",
        queued: "imewekwa kwenye foleni",
        inProgress: "Inachakata",
        lastError: "Hitilafu ya mwisho: {error}",
      },
      notes: {
        title: "Madokezo ya ndani",
        placeholder: "Ongeza dokezo la ndani…",
        save: "Hifadhi dokezo",
        empty: "Bado hakuna madokezo.",
        authorTemplate: "Mwandishi: {author}",
        supportAuthor: "Timu ya watunzaji",
      },
      footer: {
        openDetails: "Fungua maelezo kamili",
        markReady: "Weka kama tayari",
        flagFollowUp: "Tia alama kwa ufuatiliaji",
        readOnly:
          "Unaweza kukagua hati hii, lakini ni wahariri pekee wanaoweza kuidhinisha uchimbaji wa AI au kusasisha metadata.",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "Ufikiaji wa kutazama tu",
        description:
          "Una ufikiaji wa kutazama tu maoni ya pili ya mgonjwa huyu. Huwezi kuzalisha ripoti mpya.",
      },
      cardTitle: "Maoni ya pili ya AI",
      cardDescription:
        "Tazama ripoti za maoni ya pili zinazoendeshwa na AI kulingana na uchambuzi wa tafsiri ya mwongozo wa mgonjwa.",
      languageToggle: {
        legend: "Lugha ya onyesho",
        modes: {
          patient: "Lugha ya mgonjwa",
          my: "Lugha yangu",
        },
        translating: "Inatafsiri…",
        automatedNotice:
          "Tafsiri ya kiotomatiki — haijathibitishwa. Linganisha na ripoti asili ya lugha ya mgonjwa kabla ya kufanya maamuzi.",
        errors: {
          translationFailed:
            "Imeshindikana kutafsiri ripoti. Tafadhali jaribu tena.",
        },
      },
      toasts: {
        started: "Uzalishaji wa ripoti ya maoni ya pili umeanza",
        alreadyLatest:
          "Ripoti ya hivi karibuni tayari inalingana na pembejeo za sasa.",
        failed: "Imeshindwa kuzalisha ripoti",
      },
      errors: {
        server_config: "Hitilafu ya usanidi wa seva. Tafadhali jaribu tena.",
        unexpected_error: "Hitilafu isiyotarajiwa imetokea.",
        unknown_intent: "Ombi lisilojulikana.",
        missing_guideline: "Uchambuzi wa tafsiri ya mwongozo unahitajika.",
        missing_analysis_context: "Muktadha wa uchambuzi unakosekana.",
      },
      messages: {
        noAnalyses:
          "Hakuna uchambuzi wa tafsiri ya mwongozo uliopatikana. Tafadhali endesha uchambuzi wa tafsiri ya mwongozo kwanza kabla ya kuomba maoni ya pili.",
        manageRequired:
          "Unahitaji ruhusa ya kusimamia ili kuzalisha ripoti mpya za maoni ya pili.",
      },
      form: {
        analysisLabel: "Chagua uchambuzi wa tafsiri ya mwongozo",
        notAvailable: "N/A",
        questionLabel: "Swali (si lazima)",
        questionPlaceholder: "Uliza swali maalum kwa maoni ya pili…",
      },
      actions: {
        generate: "Zalisha maoni ya pili",
      },
      report: {
        title: "Ripoti ya maoni ya pili",
        subtitleTemplate: "Kulingana na uchambuzi wa {guideline}",
        badge: "Imezalishwa",
      },
    },
    access: {
      permission: {
        title: "Kiwango chako cha ruhusa",
        labels: {
          admin: "Msimamizi",
          edit: "Anaweza kusimamia",
          view: "Tazama tu",
          none: "Hakuna ufikiaji wa moja kwa moja",
        },
        status: {
          fullAccess: "Ufikiaji kamili",
          waiting: "Inasubiri kukubaliwa kwa mwaliko",
        },
        request: {
          title: "Unahitaji kusimamia hati au kazi?",
          description:
            "Omba ufikiaji wa juu zaidi ili mgonjwa aweze kuidhinisha.",
          buttons: {
            default: "Omba ufikiaji wa kusimamia",
            requesting: "Inaomba…",
            sent: "Ombi limetumwa",
          },
          success: "Ombi limewasilishwa. Mgonjwa ataarifiwa kuliangalia.",
          errorFallback: "Hatujaweza kuwasilisha ombi.",
          errors: {
            "patient-id-required": "Kitambulisho cha mgonjwa kinahitajika.",
            "only-caregiver":
              "Ni wanachama wa timu ya watunzaji pekee wanaoweza kuomba ufikiaji wa kusimamia.",
            "relationship-not-found": "Uhusiano wa usaidizi haukupatikana.",
            "caregiver-not-active":
              "Ni watunzaji amilifu pekee wanaoweza kuomba ufikiaji wa kusimamia.",
            "already-has-manage-access": "Tayari una ufikiaji wa kusimamia.",
            "request-failed": "Hatujaweza kuwasilisha ombi.",
            "unsupported-action": "Kitendo kisichotumika.",
          },
        },
      },
      caregivers: {
        title: "Ufikiaji wa timu ya watunzaji",
        empty:
          "Hakuna wanachama wa timu ya watunzaji waliounganishwa na mgonjwa huyu kwa sasa.",
        pendingName: "Mwanachama wa usaidizi anayesubiri",
        pendingEmail: "Inasubiri kukubaliwa kwa mwaliko",
        acceptedAtTemplate: "Imekubaliwa {relative}",
        invitedAtTemplate: "Imealikwa {relative}",
      },
      audit: {
        title: "Shughuli za hivi karibuni",
        timeframeLabel: "Muda",
        timeframePlaceholder: "Muda",
        filterLabel: "Kichujio",
        filterPlaceholder: "Shughuli zote",
        timeframes: {
          all: "Muda wote",
          "24h": "Saa 24 zilizopita",
          "7d": "Siku 7 zilizopita",
          "30d": "Siku 30 zilizopita",
        },
        filters: {
          all: "Shughuli zote",
        },
        empty: {
          none: "Bado hakuna shughuli za eneo la kazi zilizorekodiwa.",
          filtered: "Hakuna shughuli inayolingana na kichujio chako.",
        },
        actorFallback: "Mfumo",
        resourceIdLabel: "Kitambulisho cha rasilimali: {id}",
        actions: {
          showMore: "Onyesha zaidi",
          showLess: "Onyesha chache",
        },
        roles: {
          admin: "Msimamizi",
          patient: "Mgonjwa",
          supportTeam: "Timu ya Watunzaji",
          unknown: "Haijulikani",
        },
        resourceTypes: {
          patient_workspace: "Eneo la Kazi la Mgonjwa",
          document: "Hati",
          message: "Ujumbe",
          message_thread: "Mjadala wa Ujumbe",
          task: "Kazi",
          caregiver_access: "Ufikiaji wa Mtunzaji",
          audit_log: "Logi ya Ukaguzi",
          data_campaign: "Kampeni ya data",
          credits: "Krediti",
        },
      },
      relationshipStatus: {
        accepted: "Inatumika",
        pending: "Inasubiri",
        revoked: "Imeondolewa",
        unknown: "Haijulikani",
      },
      relativeFallback: "hivi karibuni",
    },
    summary: {
      overview: {
        label: "Muhtasari wa mgonjwa",
        diagnosisLabel: "Utambuzi mkuu: {diagnosis}",
        buttons: {
          documents: "Hati",
          tasks: "Kazi",
          messages: "Ujumbe",
        },
      },
      clinicalSummary: {
        title: "Muhtasari wa kliniki",
        regenerate: "Zalisha tena",
        regeneratingToast: "Inazalisha upya muhtasari wa kliniki…",
        generating: "Inazalisha…",
        delayed: "Imechelewa—inajaribu tena kiotomatiki…",
        failed: "Hatujaweza kuzalisha muhtasari wa kliniki.",
        queueFailed:
          "Hatujaweza kuweka kazi ya muhtasari wa kliniki kwenye foleni.",
        regenerateFailed: "Hatujaweza kuzalisha upya muhtasari wa kliniki.",
        empty: "Muhtasari wa kliniki bado haupatikani.",
        noSnapshot: "Hakuna muktadha wa taswira ya mgonjwa unaopatikana.",
      },
      insights: {
        guideline: {
          title: "Maarifa ya tafsiri ya mwongozo",
          empty:
            "Bado hakuna uchambuzi wa tafsiri ya mwongozo uliotengenezwa kwa mgonjwa huyu.",
          cta: "Tazama tafsiri za miongozo",
        },
        secondOpinion: {
          title: "Maoni ya pili",
          empty:
            "Bado hakuna ripoti ya maoni ya pili iliyozalishwa kwa mgonjwa huyu.",
          cta: "Kagua ripoti",
        },
      },
      documents: {
        title: "Hati za hivi karibuni",
        empty: "Bado hakuna hati zilizopakiwa.",
        metaTemplate: "{status} • {relative}",
        viewAll: "Tazama hati zote",
      },
      tasks: {
        title: "Kazi zilizo wazi",
        empty: "Hakuna kazi za usaidizi zilizo wazi.",
        dueTemplate: "Inapaswa {relative}",
        noDueDate: "Hakuna tarehe ya mwisho",
        viewAll: "Kagua kazi zote",
        openMessages: "Fungua ujumbe",
      },
      messages: {
        title: "Ujumbe",
        unreadTemplate:
          "{count} ujumbe ambao haujasomwa{suffix} unaosubiri jibu lako.",
        unreadSuffixPlural: "",
        caughtUp: "Umemaliza yote—hakuna ujumbe usiosomwa.",
        recentEmpty:
          "Bado hakuna mazungumzo. Anza mjadala kutoka kwenye kichupo cha Ujumbe.",
        viewAll: "Tazama ujumbe wote",
      },
      insightCard: {
        updatedTemplate: "Imesasishwa {relative}",
        noActivity: "Hakuna shughuli",
      },
      relativeFallbacks: {
        unknown: "haijulikani",
        recently: "hivi karibuni",
      },
    },
    trials: {
      viewOnlyTitle: "Ufikiaji wa kutazama tu",
      viewOnlyDescription:
        "Una ufikiaji wa kutazama tu majaribio ya kliniki ya mgonjwa huyu. Huwezi kuendesha ulinganishaji mpya.",
      cardTitle: "Ulinganishaji wa Majaribio ya Kliniki",
      toasts: {
        started: "Ulinganishaji wa majaribio umeanza",
        failed: "Imeshindwa kuanza ulinganishaji",
      },
      status: {
        running: "Ulinganishaji unaendelea",
        lastRun: "Uendeshaji wa mwisho wa ulinganishaji",
        completedTemplate: "Imekamilika {distance}",
        failed: "Jaribio la mwisho lilishindwa",
        processing: "Inachakata majaribio…",
      },
      matches: {
        none: "Bado hakuna majaribio yaliyopatikana.",
        singular: "Jaribio 1 limehifadhiwa kutoka uendeshaji wa mwisho.",
        plural: "Majaribio {count} yamehifadhiwa kutoka uendeshaji wa mwisho.",
      },
      assessment: {
        label: "Kiwango cha tathmini",
        optionTemplate: "Majaribio {count} ya juu{s}",
        description: "Tutakagua kwa kina majaribio {limit} ya kwanza.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "Mshirika mtulivu kwa kila safari ya saratani.",
          subtitle:
            "Polaris hukusanya rekodi zako, huangazia kinachohitaji uangalizi, na huweka timu yako ya watunzaji katika mwelekeo mmoja ili maamuzi yawe thabiti—si ya haraka.",
          primaryCta: {
            label: "Ingia",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Chunguza safari",
            to: "#journey",
          },
          reassurance:
            "Ufikiaji unaodhibitiwa na mgonjwa • Taratibu zilizounganishwa na vyanzo • Mapitio ya daktari yanahimizwa",
        },
        promises: [
          {
            title: "Elewa kila hati",
            body: "Maarifa ya lugha rahisi na muktadha wa kliniki hubadilisha maelezo ya kutoka hospitalini, ripoti za patholojia, na karatasi za maabara kuwa hatua zinazofuata unazoweza kuchukua.",
          },
          {
            title: "Bakini mbele pamoja",
            body: "Ona miadi ijayo, kazi, na mabadiliko ya biomarker kwa muhtasari—kisha shiriki muhtasari na watu wanaokusaidia.",
          },
          {
            title: "Uliza kwa ujasiri",
            body: "Msaidizi wa Polaris hueleza matokeo, huandaa hoja za kuzungumza, na hukumbuka kile timu yako ilichojadili ili usianze upya kila mara.",
          },
        ],
        journey: {
          heading: "Jinsi Polaris inavyotembea kando yako",
          lead: "Kuanzia upakiaji wa kwanza hadi kila ufuatiliaji, tunapunguza kelele ili uweze kupumua.",
          steps: [
            {
              stage: "01",
              title: "Kusanya na kupanga",
              description:
                "Pakia PDF, skani, au picha kutoka barua pepe. Polaris huhifadhi asili salama na hujenga rekodi iliyopangwa kiotomatiki.",
              helper:
                "Leta kila kitu ulicho nacho tayari—hakuna uingizaji data wa mkono unaohitajika.",
            },
            {
              stage: "02",
              title: "Ona yaliyo muhimu",
              description:
                "Thamani muhimu za maabara, hatua za matibabu, na muhtasari wa AI hukaa bega kwa bega ili ujue kila wakati kilicho kipya zaidi.",
              helper:
                "Ratiba, mienendo ya biomarker, na hati husawazishwa kwa ajili yako na timu yako ya utunzaji.",
            },
            {
              stage: "03",
              title: "Jitayarishe kwa miadi",
              description:
                "Tengeneza muhtasari wa miadi wenye maswali ya kuuliza, mabadiliko ya kutaja, na mwongozo unaolingana na NCCN wa kukagua.",
              helper:
                "Pakua au shiriki muhtasari kwa usalama na yeyote anayehudhuria miadi.",
            },
            {
              stage: "04",
              title: "Shiriki na uamue pamoja",
              description:
                "Alika wanachama wa timu ya watunzaji kwenye eneo la kazi linalodhibitiwa, au changia data isiyotambulika kwenye utafiti kwa masharti yako.",
              helper:
                "Wewe ndiye unayeamua nani anaona nini—idhini ni ya kina, inaweza kuondolewa, na huandikwa.",
            },
          ],
        },
        careNetwork: {
          heading: "Msaada kwa timu yako pia",
          lead: "Saratani haitokei kwa mtu mmoja. Polaris huwaweka wote katika mwelekeo mmoja bila kukuongezea kazi.",
          points: [
            {
              title: "Muhtasari wa pamoja",
              body: "Tuma muhtasari ulioboreshwa kwa familia au marafiki ili wafike wakiwa wameelewa na tayari kusaidia.",
            },
            {
              title: "Madokezo binafsi",
              body: "Nasa jinsi unavyojisikia, ongeza maswali, au rekodi ushauri wa daktari—wanachama wa timu ya watunzaji huona tu unachoshiriki.",
            },
            {
              title: "Uwazi wa dharura",
              body: "Chapisha au hamisha muhtasari wa ukurasa mmoja wa matibabu kwa ziara za dharura au wataalamu wapya.",
            },
          ],
          note: "Badilisha kati ya hali ya mgonjwa na ya timu ya watunzaji wakati wowote. Polaris hubadilisha lugha, mapendekezo, na tahadhari ili kuendana na jukumu ulilonalo.",
        },
        metrics: [
          {
            label: "Dakika zilizookolewa kabla ya miadi",
            value: "36",
          },
          {
            label: "Hati zilizotafsiriwa kwa lugha rahisi",
            value: "1,200+",
          },
          {
            label:
              "Wanachama wa timu ya watunzaji walioalikwa kwenye maeneo ya kazi ya Polaris",
            value: "900+",
          },
        ],
        trust: {
          heading: "Imejengwa ili kupata imani yako",
          lead: "Tunachanganya AI ya kisasa na ulinzi wa kliniki ili ujue kila wakati maarifa yametoka wapi.",
          badges: [
            {
              label: "Data inabaki yako",
              body: "Uhifadhi unaomilikiwa na mgonjwa wenye udhibiti wa idhini ulio wazi, uliosimbwa wakati umehifadhiwa na wakati wa kusafirishwa.",
            },
            {
              label: "AI inayoelezeka",
              body: "Kila pendekezo hutaja hati ya chanzo, mwongozo wa NCCN, au vigezo vya jaribio vilivyoliongoza.",
            },
            {
              label: "Inalingana na wataalamu",
              body: "Imeundwa na wataalamu wa onkolojia na kulingana na viwango vya NCCN ili mazungumzo yabaki yenye msingi wa ushahidi.",
            },
          ],
        },
        dataTransparency: {
          heading: "Data yako, chini ya udhibiti wako",
          description:
            "Tulibuni Polaris ili uweze kuona kwa uwazi jinsi taarifa zako zinavyotumika na kubadilisha uamuzi wako wakati wowote.",
          points: [
            {
              title: "Kituo kimoja cha idhini",
              body: "Kagua kila ombi la utafiti, ondoa ufikiaji mara moja, na uone hali ya malipo kwa muda halisi.",
            },
            {
              title: "Historia iliyo tayari kwa ukaguzi",
              body: "Kila upakuaji wa hati, uendeshaji wa AI, na kushiriki na timu ya watunzaji huandikwa ili uweze kurejea au kuhamisha baadaye.",
            },
            {
              title: "Gharama za AI zilizo wazi",
              body: "Tunaonyesha matumizi ya tokeni na maelezo ya uchakataji ili uelewe mifumo ya kiotomatiki inavyosaidia na inavyogharimu.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris ilibadilisha folda iliyojaa faili kuwa hadithi iliyo wazi ya utunzaji wangu. Mimi na dada yangu hatimaye tunajisikia tumejiandaa tunapoingia kwenye kila miadi.",
          attribution:
            "Maya & Lina, wakipitia saratani ya matiti Hatua ya II pamoja",
        },
        outro: {
          heading: "Uko tayari kujisikia mtulivu kuhusu kinachofuata?",
          body: "Unda eneo lako salama la kazi, alika watu wanaokusaidia, na acha Polaris ishughulikie upangaji.",
          primaryCta: {
            label: "Unda akaunti",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "Ingia",
            to: "/auth/sign-in",
          },
          note: "Hakuna malipo yanayohitajika. Leta rekodi ulizo nazo tayari—tutakutana nawe hapo.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Muhtasari wa Polaris wa leo",
        todaysBriefLead:
          "Haya ndiyo ya hivi karibuni kuhusu hati zako, miadi, na ishara za afya. Chukua unachohitaji na urudi wakati wowote.",
        assistantTagline:
          "Msaidizi wa Polaris anaweza kufupisha hati, kueleza mabadiliko ya maabara, na kuandaa hoja za kuzungumza kwa miadi yako ijayo.",
        metricLabels: {
          pendingDocuments: "Vipengee vinavyosubiri ukaguzi",
          upcomingEvents: "Miadi iliyopangwa",
          assistantStatus: "Hali ya uchambuzi wa mwongozo",
          totalDocuments: "Hati zilizopangwa",
          careTeam: "Watu kwenye mzunguko wako wa utunzaji",
          biomarkers: "Ishara za afya zinazofuatiliwa",
          assistantResponses: "Majibu ya AI wiki hii",
        },
        aiSummaryCallToActions: [
          "Kagua hati za hivi karibuni",
          "Kagua ishara zako za afya",
          "Rekodi jinsi unavyojisikia",
        ],
        encouragement:
          "Maendeleo si mstari wa moja kwa moja. Polaris huweka mambo yakiwa yamepangwa ili uweze kuzingatia kupumzika unapohitaji.",
      },
      reminderContent: {
        title: "Baki katika mstari kwa upole",
        description:
          "Weka marudio na njia zinazokufaa—muhtasari wa barua pepe, vikumbusho vya SMS, au ukaguzi ndani ya programu.",
        cadenceLabels: {
          daily: "Ukaguzi wa kila siku",
          weekly: "Muhtasari wa kila wiki",
          monthly: "Muhtasari wa kila mwezi",
        },
        channelDescriptions: {
          email:
            "Vikumbusho vya barua pepe hukusanya hati mpya, miadi ijayo, na mambo muhimu ya maabara.",
          sms: "Vikumbusho vya SMS hufika kwa upole unapokuwa mbali na kompyuta.",
          push: "Arifa za push huonekana unapokuwa umeingia kwenye programu ya wavuti.",
        },
        previewHeading: "Mfano wa kikumbusho",
        previewBody:
          "Habari za asubuhi! Tokeo 1 jipya la maabara liko tayari kukaguliwa. Kesho saa 2:30 PM: Ufuatiliaji wa onkolojia katika North Clinic. Gusa kufungua hati zako kwenye Polaris.",
      },
    },
  },
  dashboard: {
    title: "Nyumbani",
    uploadDocument: "Pakia rekodi",
    reviewTimeline: "Tazama ratiba",
    inviteSupportTeam: "Alika mtu",
    getSecondOpinion: "Maoni ya pili",
    greeting: "Habari, {preferredName}!",
    greetingFallback: "Habari!",
    header: {
      assistant: {
        ready: "Msaidizi wa AI yuko tayari",
        inactive: "Msaidizi wa AI si amilifu",
        lastSessionTemplate: "Kikao cha mwisho {timestamp}",
        promptsTemplate: "Maelekezo {count}",
        promptsThisWeekLabel: "Maelekezo wiki hii",
        repliesTemplate: "Majibu {count}",
      },
      careCircle: {
        label: "Mzunguko wa huduma",
        membersSingular: "Mwanachama {count} wa mzunguko wa huduma",
        membersPlural: "Wanachama {count} wa mzunguko wa huduma",
      },
      quickActions: "Vitendo vya haraka",
    },
    sidebar: {
      patientHub: "Kituo cha Mgonjwa",
      carePlanVersionTemplate: "Mpango wa utunzaji v{version}",
      items: {
        overview: "Nyumbani",
        supportTeam: "Mzunguko wa huduma",
        documents: "Rekodi zangu",
        selfReports: "Maelezo ya dalili",
        todos: "Kazi",
        messages: "Ujumbe",
        timeline: "Ratiba",
        biomarkers: "Matokeo ya maabara",
        guidelines: "Mwongozo wa huduma",
        deepSearch: "Utafiti",
        molecularTumorBoard: "Msaada wa ripoti ya jenomu",
        trials: "Majaribio ya kliniki",
        assistant: "Msaidizi",
        marketplace: "Mchango wa utafiti",
        explore: "Gundua",
      },
    },
    bottomNav: {
      ariaLabel: "Uabiri wa chini (simu)",
      items: {
        home: "Nyumbani",
        assistant: "Msaidizi",
        documents: "Rekodi",
        todos: "Kazi",
        timeline: "Ratiba",
        explore: "Gundua",
        messages: "Ujumbe",
        patients: "Wagonjwa",
        more: "Zaidi",
      },
    },
    explore: {
      breadcrumb: "Gundua",
      pageTitle: "Gundua zana",
      pageDescription:
        "Zana za ziada unazoweza kutumia ukiwa tayari kwa maelezo zaidi.",
      hisExport: "Ingizo la kitabibu kwa HIS/EMR",
      hisExportDescription:
        "Tengeneza rasimu ya kliniki inayofungamana na vyanzo kwa ajili ya mapitio ya daktari mwenye leseni kabla ya kutumia katika HIS/EMR.",
      hisExportRequiresGuideline:
        "Endesha kwanza uchambuzi wa mwongozo ili kuwasha kipengele hiki.",
      hisExportUnavailable:
        "Haipatikani hadi uthibitishaji wa vyanzo na vidhibiti vya mapitio ya daktari mwenye leseni viwepo.",
      hisExportGuidelineDate:
        "Kulingana na uchambuzi wa mwongozo wa tarehe {date}",
      patientEducation: "Ripoti ya elimu ya mgonjwa",
      patientEducationDescription:
        "Tengeneza ripoti ya lugha rahisi kwa mgonjwa kubeba kwenda nyumbani.",
      proFeatureCost: "Krediti {credits}",
      hisExportFields: {
        diagnosis: "Utambuzi",
        staging: "Uainishaji wa hatua",
        treatmentPlan: "Mpango wa matibabu",
        medications: "Dawa",
        biomarkers: "Vihashiria vya kibiolojia",
        narrative: "Maelezo simulizi",
      },
      copyToClipboard: "Nakili kwenye ubao wa kunakili",
      copiedToClipboard: "Imenakiliwa!",
      downloadPdf: "Pakua PDF",
      openTool: "Fungua",
      runAll: {
        title: "Tekeleza uchambuzi wote",
        description:
          "Anza uchambuzi wa miongozo, maoni ya pili, majaribio, na molekuli pamoja.",
        button: "Tekeleza yote",
        running: "Inaanza...",
        earlierSnapshot:
          "Matokeo haya yanatumia picha ya awali ya taarifa za mgonjwa. Anza uchambuzi mpya ili kujumuisha rekodi za hivi karibuni.",
        noGuidelineNotice:
          "Hakuna mwongozo unaotumika uliopatikana kwa picha hii ya taarifa za mgonjwa.",
        statuses: {
          notApplicable: "Haitumiki",
          guidelineUnavailable: "Haipatikani — inahitaji mwongozo unaotumika",
        },
        secondOpinionErrors: {
          incomplete: "Ripoti ilikatika kabla ya kukamilika na haikuchapishwa.",
          missingSections:
            "Ripoti ilikosa sehemu zinazohitajika na haikuchapishwa.",
          diagnosticReview:
            "Mapitio ya uchunguzi hayakuweza kuthibitishwa kwa usalama.",
          treatmentReview:
            "Mapitio ya matibabu hayakuweza kuthibitishwa kwa usalama.",
          actionSections:
            "Sehemu za hatua hazikuweza kuthibitishwa kwa usalama.",
          invalid: "Ripoti haikuweza kuthibitishwa kwa usalama.",
          retry: "Jaribu tena",
        },
        conditionTieDescription:
          "Rekodi zina utambuzi kadhaa unaowezekana kuwa wa msingi. Chagua utambuzi uliothibitishwa na timu ya huduma kabla ya kuendesha uchanganuzi.",
        verificationReminder: {
          title: "Kagua taarifa zilizotolewa",
          description:
            "Taarifa zilizotolewa na AI zinaweza kuwa pungufu au si sahihi. Zilinganishe na rekodi asili kabla ya kutumia uchambuzi huu.",
        },
        toasts: {
          started: "Uchambuzi unaendelea sasa.",
          partialFailureTemplate:
            "Imeanza na matatizo. Imeshindwa kuanza: {tools}.",
          allFailedTemplate:
            "Imeshindwa kuanza uchambuzi. Imeshindwa kuanza: {tools}.",
          noRecommendations:
            "Hakuna mapendekezo ya mwongozo yaliyo tayari bado. Tafadhali jaribu tena.",
          paymentRequired: "Krediti hazitoshi kutekeleza uchambuzi wote.",
          failed: "Haiwezi kutekeleza uchambuzi wote kwa sasa.",
        },
      },
      tools: {
        guidelines: {
          description:
            "Linganisha rekodi zako na mwongozo wa huduma wa kawaida na upate maswali ya kuuliza.",
        },
        secondOpinion: {
          description:
            "Mapitio yaliyoandaliwa yanayoonyesha mambo ya kujadili na daktari wako.",
        },
        deepSearch: {
          description:
            "Tafuta na ufupishe utafiti wa kitabibu ukiwa na marejeo.",
        },
        trials: {
          description:
            "Chunguza majaribio ya kliniki yanayoweza kulingana na utambuzi wako na historia yako.",
        },
        molecularTumorBoard: {
          description:
            "Elewa ripoti za jenomu na patholojia kwa lugha iliyo wazi na rahisi zaidi.",
        },
        selfReports: {
          description:
            "Fuatilia dalili, madhara, na jinsi unavyojisikia kwa muda.",
        },
        messages: {
          description: "Tuma ujumbe salama kwa timu yako ya watunzaji.",
        },
        marketplace: {
          description:
            "Chagua kuchangia data kwa programu za utafiti (kwa ridhaa).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "Timu ya Usaidizi",
      recentPatients: "Wagonjwa wa Hivi Karibuni",
      supportHub: "Kituo cha usaidizi",
      proxyPatients: "Wagonjwa wanaosimamiwa",
      proxyPatientsCountTemplate: "Wagonjwa wanaosimamiwa ({count})",
      patientsCountTemplate: "Watu ninaowasaidia ({count})",
      items: {
        overview: "Nyumbani",
        myPatients: "Watu ninaowasaidia",
        todos: "Kazi",
        messages: "Ujumbe",
      },
      roleCard: {
        title: "Jukumu la usaidizi",
        description:
          "Unaweza kuona rekodi zilizoshirikiwa na kutuma ujumbe kwa usalama, kulingana na ufikiaji ambao kila mtu anakupa.",
      },
    },
    access: {
      audit: {
        title: "Shughuli za hivi karibuni",
        timeframeLabel: "Muda",
        timeframePlaceholder: "Muda",
        filterLabel: "Kichujio",
        filterPlaceholder: "Shughuli zote",
        timeframes: {
          all: "Muda wote",
          "24h": "Saa 24 zilizopita",
          "7d": "Siku 7 zilizopita",
          "30d": "Siku 30 zilizopita",
        },
        filters: {
          all: "Shughuli zote",
        },
        empty: {
          none: "Bado hakuna shughuli za eneo la kazi zilizorekodiwa.",
          filtered: "Hakuna shughuli inayolingana na kichujio chako.",
        },
        actorFallback: "Mfumo",
        actions: {
          showMore: "Onyesha zaidi",
          showLess: "Onyesha chache",
        },
        roles: {
          admin: "Msimamizi",
          patient: "Mgonjwa",
          supportTeam: "Timu ya Watunzaji",
          unknown: "Haijulikani",
        },
        resourceTypes: {
          patient_workspace: "Eneo la Kazi la Mgonjwa",
          document: "Hati",
          message: "Ujumbe",
          message_thread: "Mjadala wa Ujumbe",
          task: "Kazi",
          caregiver_access: "Ufikiaji wa Mtunzaji",
          audit_log: "Logi ya Ukaguzi",
          data_campaign: "Kampeni ya data",
          credits: "Krediti",
        },
      },
      relativeFallback: "hivi karibuni",
    },
    overview: {
      title: "Nyumbani",
      breadcrumb: "Nyumbani",
      welcomeBack: "Karibu tena",
      healthSummary: "Huu ndio muhtasari wako wa afya kwa sasa.",
      mobileSummary: {
        withFlaggedBiomarkers:
          "Matokeo yako ya maabara yanahitaji uangalifu: {count} yametiwa alama.",
        withTasks: "Una kazi {count} zinazosubiri kukaguliwa.",
        withDocuments: "Rekodi zako za hivi karibuni zinachakatwa.",
        allClear:
          "Kila kitu kinaonekana sawa. Angalia ratiba yako kwa masasisho.",
        nextStep: "Tazama maelezo",
      },
      nextSteps: {
        firstTimeTitle: "Anza hapa",
        firstTimeDescription:
          "Pakia rekodi yako ya kwanza na tutapanga maelezo muhimu kwa ajili yako.",
        title: "Hatua zinazofuata",
        description: "Orodha fupi ya kukusaidia ujisikie umepangika zaidi.",
        allSetTitle: "Umejiandaa",
        allSetDescription: "Chagua unachotaka kufanya kinachofuata.",
        progressTemplate: "{completed} kati ya {total} imekamilika",
        addTask: "Ongeza kazi",
        steps: {
          upload: "Pakia rekodi",
          reviewProcessed:
            "Subiri kisha ukague maudhui ya rekodi iliyochakatwa",
          invite: "Alika mtu kwenye mzunguko wako wa huduma",
          tasksOrNotes: "Ongeza kazi au dokezo la dalili",
        },
      },
      pendingReviews: "Kazi zijazo",
      document: "hati",
      documents: "hati",
      upcomingEvents: "Matukio yajayo",
      none: "Hakuna",
      assistantStatus: "Hali ya uchambuzi wa tafsiri ya mwongozo",
      ready: "Tayari",
      wakingUp: "Inaamka",
      totalDocuments: "Jumla ya hati",
      timelineEventsTracked: "Matukio ya ratiba yaliyofuatiliwa",
      biomarkersTracked: "Biomarkers zilizofuatiliwa",
      selfReportsThisWeek: "Ripoti Binafsi Wiki Hii",
      latestDocuments: "Rekodi za hivi karibuni",
      latestDocumentsDescription:
        "Rekodi zako zilizoongezwa hivi karibuni na hali zake.",
      buildYourHealthRecord: "Jenga rekodi yako ya afya",
      buildYourHealthRecordDescription:
        "Anza kwa kupakia rekodi yako ya kwanza ya matibabu. Polaris itaipanga kiotomatiki na kuzalisha muhtasari na maingizo ya ratiba kwa ajili yako.",
      uploadDocumentAction: "Pakia rekodi",
      autoExtractTip:
        "Polaris hutoa kiotomatiki utambuzi, dawa, na viashiria vya kibiolojia ili vionekane kwenye kituo ndani ya sekunde chache.",
      untitledDocument: "Hati isiyo na jina",
      uploaded: "Imepakiwa",
      recentTimelineEvents: "Matukio ya ratiba ya hivi karibuni",
      recentTimelineEventsDescription:
        "Hatua muhimu na shughuli kutoka katika safari yako ya afya.",
      timelineStartsHere: "Ratiba yako ya afya inaanzia hapa",
      timelineStartsHereDescription:
        "Unapoongeza hati, hatua muhimu zitaonekana kiotomatiki. Unaweza pia kuongeza matukio yako mwenyewe, kama miadi au matibabu.",
      openTimeline: "Fungua ratiba",
      visitBrief: "Unahitaji muhtasari wa miadi?",
      visitBriefDescription:
        "Anza kuunda tukio la ratiba ili kuzalisha muhtasari unaoweza kuchapishwa kwa miadi yako ijayo.",
      createTimelineEntry: "Unda tukio la ratiba",
      biomarkerHighlights: "Mambo muhimu ya maabara",
      biomarkerHighlightsDescription:
        "Matokeo yako ya hivi karibuni ya maabara na maarifa yanayoendeshwa na AI.",
      trackedBiomarker: "biomarker iliyofuatiliwa",
      trackedBiomarkers: "biomarkers zilizofuatiliwa",
      flaggedValue: "thamani iliyo na alama",
      flaggedValues: "thamani zilizo na alama",
      trackFirstBiomarker: "Fuatilia tokeo lako la kwanza la maabara",
      trackFirstBiomarkerDescription:
        "Rekodi utakazoongeza sasa zitajaza matokeo ya maabara hapa kiotomatiki. Rekodi kipimo wewe mwenyewe ikiwa unataka kujumuisha kitu ambacho hakipo kwenye chati yako bado.",
      logBiomarker: "Rekodi tokeo la maabara",
      baselineLabsTip:
        "Leta matokeo ya maabara ya msingi ya siku 90 zilizopita—Polaris itaangazia thamani zilizo nje ya masafa mara moja.",
      observed: "Imeonekana",
      range: "Masafa",
      selfReportedNotes: "Madokezo ya dalili",
      selfReportedNotesDescription:
        "Maingizo yako ya hivi karibuni ya dalili na madokezo.",
      entryLogged: "ingizo limeandikwa",
      entriesLogged: "maingizo yameandikwa",
      categoryTracked: "kategoria imefuatiliwa",
      categoriesTracked: "kategoria zimefuatiliwa",
      highSeverityNote: "dokezo la ukali wa juu",
      highSeverityNotes: "madokezo ya ukali wa juu",
      captureHowYouFeel: "Rekodi unavyojisikia",
      captureHowYouFeelDescription:
        "Madokezo mafupi ya kila siku husaidia timu yako ya utunzaji kuona kinachofanya kazi. Anza na dalili, hisia, au athari za dawa.",
      addSelfReport: "Ongeza ripoti binafsi",
      sharingPatternTip:
        "Unashiriki mwelekeo na timu yako ya watunzaji? Weka lebo kwenye dokezo lako ili wapokee sasisho kwenye muhtasari wao.",
      symptom: "Dalili:",
      unableToLoadDashboard: "Imeshindwa kupakia ukurasa wa nyumbani",
      unableToLoadDashboardDescription:
        "Tafadhali pakia upya ukurasa au jaribu tena baada ya muda mfupi.",
      workflowIllustrations: {
        title: "Safari yako ya Polaris",
        description:
          "Badilisha rekodi ghafi za matibabu kuwa ratiba iliyopangwa, kituo cha biomarkers, na mwongozo wa kliniki ulio wazi kwa hatua tatu.",
        cta: "Anza",
        steps: {
          uploadRecords: {
            title: "Pakia rekodi zako",
            description:
              "Weka picha, madokezo, na ripoti za maabara. Polaris hupanga kila ukurasa na hutoa kiotomatiki biomarkers, dawa, na muktadha wa miadi.",
            badge: "Hati",
          },
          seeTimeline: {
            title: "Ona ratiba yako",
            description:
              "Kila hati hujaza ratiba ya Polaris, huonyesha hatua muhimu, na kuangazia biomarkers ili ufuatilie mwelekeo bila lahajedwali.",
            badge: "Ratiba",
          },
          reviewGuidelines: {
            title: "Kagua miongozo",
            description:
              "Mwongozo wa mtindo wa NCCN/ESMO huchuja kinachokuhusu, huonyesha mapengo ya uchunguzi, na hukutayarisha kwa majadiliano yenye taarifa.",
            badge: "Miongozo",
          },
        },
        advanced: {
          title: "Zana za hali ya juu",
          badge: "Vipengele vya pro",
          description: "Wasaidizi kwa utafiti wa kina na kupanga utunzaji.",
          tools: {
            secondOpinion: {
              title: "Muhtasari wa maoni ya pili",
              description:
                "Panga rekodi yako ya Polaris kuwa muhtasari unaofaa kwa daktari unaoonyesha biomarkers muhimu, maswali, na hatua zinazopendekezwa.",
              tag: "Ukaguzi wa utunzaji",
              highlights: ["Muhtasari wa miadi", "Maswali ya mtaalamu"],
            },
            deepSearch: {
              title: "Eneo la kazi la Utafutaji wa Kina",
              description:
                "Uliza maswali magumu kuhusu hati zako, utafiti wa hivi karibuni, na seti za data za marejeo—Polaris hutaja vyanzo kwa kila jibu.",
              tag: "Utafiti",
              highlights: ["Majibu ya hati nyingi", "Maarifa yaliyohifadhiwa"],
            },
            trialMatching: {
              title: "Ulinganishaji wa majaribio",
              description:
                "Changanua mara moja majaribio ya tiba ya usahihi yanayolingana na biomarkers, utambuzi, jiografia, na hatua ya matibabu.",
              tag: "Chaguo jipya",
              highlights: [
                "Vichujio vya uhalali",
                "Ufuatiliaji kwa mbofyo mmoja",
              ],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Nyumbani kwa Timu ya Watunzaji",
      metaTitle: "Nyumbani kwa Timu ya Watunzaji",
      nameFallback: "Mwanachama wa Timu ya Watunzaji",
      breadcrumb: "Nyumbani",
      goToQueue: "Nenda kwenye foleni",
      myPatients: "Wagonjwa Wangu",
      welcomeBack: "Karibu tena, {name}!",
      supportingPatient: "Unamsaidia mgonjwa {count}.",
      supportingPatients: "Unawasaidia wagonjwa {count}.",
      description:
        "Hapa ndipo pa kusimamia mialiko, kukagua masasisho, na kuwasiliana kwa usalama.",
      professionalMembership: {
        title: "Uanachama",
        enabledBadge: "Mtaalamu",
        disabledBadge: "Kawaida",
        enabledDescription:
          "Uanachama wa kitaalamu umewezeshwa. Unaweza kutumia Kizalishaji cha Maingizo ya Kliniki cha HIS/EMR na zana za Elimu ya Mgonjwa kutoka dashibodi hii.",
        disabledDescription:
          "Uanachama wa kitaalamu bado haujawezeshwa kwenye akaunti hii.",
      },
      uploadLinks: {
        title: "Kiungo cha mgonjwa kupakia rekodi",
        description:
          "Shiriki kiungo cha mara moja ili mgonjwa huyu aweze kupakia rekodi bila kuingia kwenye akaunti. Kiungo hiki huisha muda wake ndani ya saa 24.",
        createButton: "Unda kiungo cha kupakia",
        creating: "Inaunda…",
        activeBadge: "Amilifu",
        revokedBadge: "Haipatikani",
        copyButton: "Nakili kiungo",
        revokeButton: "Batilisha kiungo",
        revoking: "Inabatilisha…",
        empty:
          "Hakuna kiungo cha kupakia kilichoundwa kwa ajili ya mgonjwa huyu.",
        activeDescription:
          "Mtu yeyote aliye na URL hii anaweza kuwasilisha upakiaji mmoja kwa mgonjwa huyu anayesimamiwa kabla ya kiungo kuisha muda wake.",
        revokedDescription:
          "Kiungo hiki kimeisha muda wake, kilitumika, au kilibatilishwa. Unda kiungo kipya wakati upakiaji unapohitajika tena.",
        agreementAcceptedTemplate: "Makubaliano yalikubaliwa {date}",
        lastUsedTemplate: "Kilitumika mara ya mwisho {date}",
        neverUsed: "Bado hakijatumika",
        toasts: {
          created: "Kiungo cha kupakia kiko tayari.",
          revoked: "Kiungo cha kupakia kimebatilishwa.",
          copied: "Kiungo cha kupakia kimenakiliwa.",
          copyFailed:
            "Hatukuweza kunakili kiungo. Chagua na ukinakili wewe mwenyewe.",
          failed: "Kitendo cha kiungo cha kupakia kimeshindikana.",
        },
      },
      professionalTools: {
        title: "Zana za kitaalamu",
        badge: "Mtaalamu",
        description:
          "Anzisha ripoti za kimatibabu za wagonjwa wa proksi moja kwa moja kutoka dashibodi yako.",
        hisExportTitle: "Kizalishaji cha Maingizo ya Kliniki cha HIS/EMR",
        hisExportDescription:
          "Tengeneza maingizo ya kliniki yaliyopangwa na maelezo simulizi yanayofaa kwa mifumo ya kitabibu.",
        patientEducationTitle: "Ripoti ya Elimu ya Mgonjwa",
        patientEducationDescription:
          "Unda nyenzo za elimu za lugha rahisi za kubeba nyumbani kwa wagonjwa na familia.",
        launchTitle: "Anzisha kwa mgonjwa wa proksi",
        launchLabel: "Fungua Gundua ya {name}",
        patientNameFallback: "mgonjwa wa proksi",
        noProxyPatients:
          "Unda mgonjwa wa proksi ili kufungua zana hizi ndani ya nafasi mahususi ya mgonjwa.",
      },
      activePatients: "Wagonjwa wanaoendelea",
      secureAccess: "Una ufikiaji salama",
      pendingInvitations: "Mialiko inayosubiri",
      waitingResponse: "Inasubiri jibu lako",
      unreadThreads: "Mijadala isiyosomwa",
      newMessages: "Ujumbe mpya wa kukagua",
      activePatientsCount: "Wagonjwa wanaoendelea ({count})",
      secureAccessDescription: "Una ufikiaji salama kwa wagonjwa wafuatao.",
      readyToSupport: "Tayari kusaidia",
      readyToSupportDescription:
        "Mara mgonjwa atakapokubali mwaliko wako wa kujiunga na timu yake ya utunzaji, ataonekana hapa.",
      pendingInvitationsCount: "Mialiko inayosubiri ({count})",
      acceptInvitations:
        "Kubali mialiko hii ili kuanza kushirikiana katika safari yao ya afya.",
      allCaughtUp: "Hakuna kilichosalia",
      noPendingInvitations: "Huna mialiko inayosubiri kwa sasa.",
      relationship: "Uhusiano:",
      unreadMessages: "Ujumbe usiosomwa",
      upToDate: "Imesasishwa",
      joined: "Alijiunga",
      invited: "Amealikwa",
      viewMessages: "Tazama ujumbe",
      manageAccess: "Simamia ufikiaji",
      invitationPending: "Mwaliko unasubiri",
      reviewInvitation: "Kagua mwaliko",
      justNow: "hivi sasa",
      priorityInbox: {
        title: "Sanduku la Kipaumbele",
        description:
          "Vipengee vya dharura vinavyohitaji uangalizi wako wa haraka.",
        viewAll: "Tazama foleni kamili",
      },
      upcomingTasks: {
        title: "Kazi Zinazokuja",
        description: "Kazi zilizopangwa na tarehe za mwisho kwa wagonjwa wako.",
        empty: "Hakuna kazi zinazokuja.",
        dueToday: "Inapaswa leo",
        overdueLabel: "Kazi Zilizochelewa",
      },
      quickActions: {
        openQueue: "Fungua Foleni",
        newMessage: "Ujumbe Mpya",
        viewPatients: "Tazama Wagonjwa",
      },
      creditsCard: {
        title: "Krediti",
        unavailable: "Krediti hazipatikani",
        cta: "Nunua krediti",
        analysesRemaining: {
          singular: "uchanganuzi uliobaki",
          pluralTemplate: "uchanganuzi uliobaki",
        },
        balance: "Salio",
        freeTrial: "Jaribio la bure",
        used: "Zimetumika",
        freeTrialProgress:
          "{remaining} kati ya {total} krediti za bure zimebaki",
      },
      proxy: {
        sectionTitle: "Wagonjwa wa Wakala",
        createButton: "Tengeneza Mgonjwa wa Wakala",
        createTitle: "Tengeneza Mgonjwa wa Wakala",
        createDescription:
          "Tengeneza akaunti ya mgonjwa unayoisimamia kwa niaba yao.",
        creating: "Inatengeneza…",
        nameLabel: "Jina kamili",
        dateOfBirthLabel: "Tarehe ya kuzaliwa",
        primaryDiagnosisLabel: "Utambuzi mkuu",
        diagnosisStageLabel: "Hatua ya utambuzi",
        namePlaceholder: "Jina kamili",
        diagnosisPlaceholder: "mfano, Saratani ya Matiti",
        stagePlaceholder: "mfano, Hatua ya II",
        emptyState:
          "Hakuna wagonjwa wa wakala bado. Tengeneza mmoja ili kusimamia rekodi za mgonjwa kwa niaba yao.",
        managingBanner: "Kusimamia kwa niaba ya {patientName}",
        scopeDescription:
          "Rekodi, kazi na mtiririko ulioidhinishwa vinapatikana. Ujumbe na idhini ya utafiti havipatikani.",
        backToOverview: "Rudi kwenye muhtasari",
        deleteConfirm:
          "Je, una uhakika unataka kufuta mgonjwa huyu wa wakala? Data zao hazitaweza kupatikana tena.",
        deleteButton: "Futa Mgonjwa wa Wakala",
        settings: "Fungua dashibodi",
        settingsTitle: "Mipangilio ya Mgonjwa",
        maxReached: "Umefikia kiwango cha juu cha wagonjwa wa wakala {max}.",
      },
      recentActivity: "Shughuli za Hivi Karibuni",
    },
    billing: {
      breadcrumb: "Malipo",
      pageTitle: "Malipo na Krediti",
      pageDescription: "Simamia krediti zako na tazama historia ya miamala",
      stripeProduct: {
        name: "Krediti za Uchambuzi",
        descriptionTemplate:
          "Krediti kwa huduma za uchambuzi zinazoendeshwa na AI. {creditsPerAnalysis} krediti = uchambuzi 1.",
      },
      apiErrors: {
        paymentNotConfigured: "Uchakataji wa malipo haujawekwa",
        invalidJsonBody: "Mwili wa JSON batili",
        invalidCreditsTemplate:
          "Krediti lazima ziwe namba kamili iliyo kubwa kuliko au sawa na {minCredits}",
        checkoutFailed: "Imeshindwa kuunda malipo",
      },
      balance: {
        title: "Salio la krediti",
        subtitle: "Tumia krediti kuendesha uchambuzi unaoendeshwa na AI",
        availableLabel: "krediti zinazopatikana",
        readyToUseTemplate: {
          singular: "Krediti 1 iko tayari kutumika",
          pluralTemplate: "Krediti {count} ziko tayari kutumika",
        },
        reservedSuffixTemplate:
          ", pamoja na {count} zilizohifadhiwa kwa kazi zinazoendelea",
        freeTrialRunsTemplate: {
          singular: "Krediti 1 ya bure imebaki",
          pluralTemplate: "Krediti {count} za bure zimebaki",
        },
        freeTrialCreditsTemplate: {
          singular: "Krediti 1 ya bure inapatikana",
          pluralTemplate: "Krediti {count} za bure zinapatikana",
        },
        lifetimePurchased: "Jumla iliyonunuliwa",
        lifetimeUsed: "Jumla iliyotumika",
        purchaseCta: "Nunua krediti",
        compactLabel: {
          singular: "Krediti 1",
          pluralTemplate: "Krediti {count}",
        },
        freeTrialBadge: {
          singular: "Krediti 1 ya bure",
          pluralTemplate: "Krediti {count} za bure",
        },
        creditDeductedToastTitle: "Krediti zimetumika",
        creditDeductedToastMessage: {
          singular: "Krediti 1 imekatwa",
          pluralTemplate: "Krediti {count} zimekatwa",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Jaribio la bure limeisha",
          insufficient: "Krediti zinahitajika",
        },
        descriptions: {
          expired:
            "Umetumia krediti zako zote za jaribio la bure. Nunua krediti ili kuendelea kutumia {serviceName}.",
          insufficient:
            "Huna krediti za kutosha kuendesha {serviceName}. Kila uchambuzi hugharimu krediti {credits}.",
        },
        serviceNameFallback: "huduma hii",
        balanceLabel: {
          singular: "Krediti 1 inapatikana",
          pluralTemplate: "Krediti {count} zinapatikana",
        },
        freeTrialRunsLabel: {
          singular: "Jaribio 1 la bure limebaki",
          pluralTemplate: "Majaribio {count} ya bure yamebaki",
        },
        freeTrialCreditsLabel: {
          singular: "Krediti 1 ya jaribio la bure",
          pluralTemplate: "Krediti {count} za jaribio la bure",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Nunua krediti",
          viewBilling: "Tazama malipo",
        },
        banner: {
          title: "Krediti zinahitajika ili kuendesha uchambuzi",
          purchase: "Nunua",
        },
      },
      purchaseDialog: {
        title: "Nunua krediti",
        descriptionTemplate:
          "{creditsPerAnalysis} krediti = uchambuzi 1. ${pricePerCredit} kwa kila krediti (${pricePerAnalysis} kwa kila uchambuzi).",
        quickSelectLabel: "Chagua haraka",
        popularBadge: "Maarufu",
        analysisCount: {
          singular: "uchambuzi 1",
          pluralTemplate: "uchambuzi {count}",
        },
        customAmountLabel: "Au ingiza kiasi maalum",
        customAmountPlaceholder: "Kima cha chini: krediti {minCredits}",
        customAmountError:
          "Ununuzi wa chini ni {minCredits} krediti (uchambuzi 1)",
        summaryLabel: "krediti {count}",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "Nunua krediti {credits} kwa ${price}",
          processing: "Inachakata…",
        },
        stripeNote: "Malipo salama yanayoendeshwa na Stripe",
      },
      pricing: {
        title: "Bei",
        description: "Bei rahisi na wazi kwa huduma za AI",
        perCredit: "Kwa kila krediti",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} krediti = uchambuzi 1 (${pricePerAnalysis} kwa kila uchambuzi)",
        bullets: {
          cached: "Kutazama matokeo yaliyohifadhiwa ni bure kila wakati",
          refund: "Rejesho kamili ikiwa uchambuzi umeshindwa",
          neverExpire: "Krediti haziishi muda wake",
        },
        purchaseCta: "Nunua krediti",
      },
      transactions: {
        title: "Historia ya miamala",
        description: "Miamala yako ya hivi karibuni ya krediti",
        empty: "Bado hakuna miamala",
        headers: {
          date: "Tarehe",
          type: "Aina",
          service: "Huduma",
          description: "Maelezo",
          amount: "Kiasi",
        },
        badgeLabels: {
          purchase: "Ununuzi",
          usage: "Imetumika",
          freeTrial: "Jaribio la bure",
          refund: "Rejesho",
          reservation: "Imehifadhiwa",
          release: "Imeachiliwa",
        },
        serviceLabels: {
          document_ingestion: "Upakiaji wa hati na uchakataji",
          guideline_analysis: "Uchanganuzi wa tafsiri ya mwongozo",
          guideline_recommendation: "Mapendekezo ya tafsiri ya mwongozo",
          second_opinion: "Maoni ya pili",
          deep_search: "Utafutaji wa Kina",
          trial_matcher: "Ulinganishaji wa majaribio ya kliniki",
          molecular_tumor_board: "Tafsiri za patholojia ya molekuli",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "Rekodi zangu",
      breadcrumb: "Rekodi zangu",
      pageTitle: "Rekodi zangu",
      pageDescription:
        "Pakia na upange rekodi zako za afya. Polaris itatoa muhtasari na kuangazia maelezo muhimu yanapochakatwa.",
      mobileSummary: {
        text: "Pakia na panga rekodi zako za afya kwa muhtasari wa haraka wa AI.",
        nextStep: "Pakia hati",
      },
      untitledDocument: "Hati isiyo na jina",
      upload: {
        dragDrop: "Buruta na udondoshe hati hapa, au ",
        browse: "vinjari faili",
        acceptsTemplate: "Inakubali PDF, JPEG, PNG · hadi {size}MB kila moja",
        modes: {
          single: "Hati moja",
          multipage: "Ripoti ya kurasa nyingi",
        },
        recoveredReport: {
          title: "Ripoti ya kurasa nyingi",
          description: "Ongeza picha za kurasa kwa mpangilio.",
          addPages: "Ongeza kurasa",
          fallbackName: "Ripoti iliyorejeshwa",
          pageCountError:
            "Ripoti za kurasa nyingi lazima ziwe na kurasa 2 hadi 15.",
          upload: "Pakia ripoti iliyorejeshwa",
          pageLabelTemplate: "Ukurasa {page}",
          removePage: "Ondoa ukurasa",
          moveEarlier: "Sogeza awali",
          moveLater: "Sogeza baadaye",
          minPagesMessage: "Ongeza angalau kurasa 2.",
          maxPagesMessage: "Hadi kurasa 15 kwa kila ripoti iliyorejeshwa.",
          successTemplate: "{file} imepakiwa kama ripoti moja iliyorejeshwa.",
        },
        features: {
          triage: {
            title: "Uchunguzi wa haraka",
            description:
              "Hati huwekwa kwenye foleni ya uchimbaji wa AI mara baada ya kupakiwa.",
          },
          storage: {
            title: "Hifadhi salama",
            description:
              "Faili huhifadhiwa katika bucket ya Cloudflare iliyosanidiwa. Uchakataji wa hiari wa AI unaweza kutumia watoa huduma waliotajwa tu unapowezeshwa waziwazi.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} si aina ya faili inayokubaliwa.",
          tooLargeTemplate: "{file} inazidi kikomo cha {size}MB.",
          successTemplate: "{file} imepakiwa kwa mafanikio.",
          unexpectedResponse: "Jibu lisilotarajiwa kutoka kwa seva.",
          unsupportedFileSignature: "Saini ya faili haiauniwi.",
          signatureNotRecognised:
            "Saini ya faili haitambuliki. Pakia faili la PDF, JPEG, au PNG.",
          mimeMismatchWarningTemplate:
            "Imetambuliwa maudhui ya {detectedMime} ingawa faili lilitangazwa kama {declaredMime}.",
          uploadFailed: "Kupakia kumeshindwa. Tafadhali jaribu tena.",
          uploadQueuedForRetry:
            "Hati imepakiwa, lakini uchakataji haukuweza kuanza bado. Tutajaribu tena kiotomatiki.",
          paymentRequiredToast: "Ongeza krediti ili kupakia na kuchakata hati.",
          onlyPatientsCanUploadDocuments:
            "Wagonjwa pekee ndio wanaoweza kupakia hati.",
          documentFileRequired: "Faili la hati linahitajika.",
          processingStarted: "Hati imepakiwa. Uchakataji umeanza.",
          unreachable: "Haikuweza kufikia seva.",
          duplicate: {
            alreadyUploadedToast: "Faili hili tayari limepakiwa.",
            alreadyUploadedInline: "Tayari imepakiwa.",
            viewDocument: "Tazama hati",
          },
        },
      },
      detail: {
        metaTitle: "Hati",
        metaTitleDocument: "Hati",
        breadcrumb: "Rekodi zangu",
        breadcrumbDocument: "Maelezo ya hati",
        backToDocuments: "Rudi kwenye hati",
        document: "Hati",
        documentDetail: "Maelezo ya hati",
        uploaded: "Imepakiwa",
        updatedTemplate: "Imesasishwa {relative}",
        source: "Chanzo",
        notSummarized:
          "Hati hii bado inachakatwa. Muhtasari wa AI utaonekana hapa punde utakapokuwa tayari.",
        tokensProcessed: "{count} tokeni zimechakatwa",
        highlightedFindings: "Mambo muhimu yaliyoangaziwa",
        fullText: "Maandishi kamili",
        clinicalNotes: "Maelezo ya kliniki",
        original: "Asili",
        inlineViewer: "Kisomaji cha ndani",
        structuredTextNotAvailable:
          "Maandishi yaliyopangwa bado hayapatikani kwa hati hii. Jaribu kuchakata tena baada ya OCR kukamilika.",
        reviewTab: "Kagua",
        reviewInstructions:
          "Hariri muhtasari wa Markdown hapa chini. Mabadiliko yatachukua nafasi ya matokeo ya AI yanayoonekana kwenye kichupo cha Maandishi kamili.",
        reviewPlaceholder:
          "Ongeza Markdown iliyosafishwa unayotaka wagonjwa na wasaidizi wasome.",
        tabs: {
          summary: "Muhtasari",
          fullText: "Maandishi kamili",
          original: "Asili",
          review: "Kagua",
        },
        validation: {
          addMarkdownBeforeSave:
            "Ongeza maudhui ya Markdown kabla ya kuhifadhi.",
          addMarkdownBeforeReview:
            "Ongeza maudhui ya Markdown kabla ya kuweka kuwa imekaguliwa.",
        },
        actionMessages: {
          missingDocumentReference: "Rejea ya hati haipo.",
          retryQueued: "Jaribio limewekwa kwenye foleni.",
          invalidPriority: "Umuhimu si sahihi.",
          priorityUpdatedTemplate: "Umuhimu umesasishwa kuwa {priority}.",
          priorityAlreadySetTemplate:
            "Hati tayari imewekwa katika kipaumbele cha {priority}.",
          noteRequired: "Dokezo linahitajika.",
          annotationAdded: "Dokezo limeongezwa.",
          invalidAnnotationPayload: "Mzigo wa dokezo si sahihi.",
          unsupportedAction: "Kitendo kisichotumika.",
          requestFailed: "Ombi limeshindwa. Tafadhali jaribu tena.",
          onlyPatientsCanManageDocuments:
            "Wagonjwa pekee ndio wanaoweza kusimamia hati.",
          documentDetailsUpdated: "Maelezo ya hati yamesasishwa.",
          documentRemoved: "Hati imeondolewa.",
          onlyPatientsCanEditDocuments:
            "Wagonjwa pekee ndio wanaoweza kuhariri hati.",
          markdownContentRequired: "Maudhui ya Markdown yanahitajika.",
          documentMarkdownUpdated: "Markdown ya hati imesasishwa.",
          onlyPatientsCanReprocessDocuments:
            "Wagonjwa pekee ndio wanaoweza kuchakata tena hati.",
          documentReprocessingRequested:
            "Ombi la kuchakata tena hati limetumwa.",
          documentNotFound: "Hati haikupatikana.",
          documentDataUnavailable: "Data ya hati haipatikani.",
          documentQueueNotConfigured:
            "Foleni ya hati haijawekwa. Tafadhali wasiliana na msaada.",
          documentTypeCannotBeReprocessedAutomatically:
            "Aina hii ya hati haiwezi kuchakatwa tena kiotomatiki.",
          noMetadataChangesDetected:
            "Hakuna mabadiliko ya metadata yaliyogunduliwa.",
          documentNotProcessedYet:
            "Hati bado haijachakatwa. Tafadhali jaribu tena baadaye.",
          structuredDataUpdateFailed:
            "Markdown imehifadhiwa, lakini hatukuweza kusasisha data iliyopangwa. Tafadhali jaribu tena.",
          unsupportedExportFormat: "Umbizo la uhamisho haliauniwi.",
        },
        status: {
          saving: "Inahifadhi…",
          notReviewed: "Haijakaguliwa",
          reviewedByCareTeam: " · Imekaguliwa na timu ya watunzaji",
          reviewedTemplate: "Imekaguliwa {relative}{reviewer}",
        },
        processing: {
          completed: "Imekamilika",
          failed: "Imeshindwa",
          canceled: "Imeghairiwa",
          manualReview: "Ukaguzi wa mkono",
          queued: "Imepangwa kwenye foleni",
          steps: {
            contentIngestion: "Inachukua maudhui…",
            geminiExtraction: "Uchimbaji wa AI…",
            structuredExtraction: "Uchimbaji uliopangwa…",
            entityPersistence: "Inahifadhi miundo…",
            processing: "Inachakata…",
          },
        },
        markAsReviewed: "Weka kuwa imekaguliwa",
        saveChanges: "Hifadhi mabadiliko",
        reviewOptionalLabel: "Hatua ya hiari",
        notReviewedYet: "Bado haijakaguliwa.",
        reviewStatusNotReviewed: "Haijakaguliwa",
        reviewedByCareTeam: "Imekaguliwa na timu ya watunzaji",
        reprocessWithGemini: "Chakata tena kwa AI",
        reprocessing: "Inachakata tena…",
        extractionDetails: "Maelezo ya uchimbaji",
        extractionModelLabel: "Modeli",
        extractionLatencyLabel: "Muda wa kusubiri",
        extractionFileSizeLabel: "Ukubwa wa faili",
        extractionStrategyLabel: "Mkakati",
        extractionReviewedLabel: "Imekaguliwa",
        manualReviewLabel: "Ukaguzi wa mkono",
        geminiPdfLabel: "PDF ya AI",
        geminiImageLabel: "Picha ya AI",
        downloadOriginal: "Pakua asili",
        addNotePlaceholder: "Ongeza dokezo au uchunguzi…",
        contextOptional: "Muktadha (si lazima)",
        useSelectedText: "Tumia maandishi yaliyochaguliwa",
        pasteExcerptPlaceholder:
          "Bandika dondoo husika au acha Polaris inakili maandishi yaliyoangaziwa.",
        maxCharacters:
          "Upeo wa herufi 500. Maandishi yaliyochaguliwa huhifadhiwa pamoja na dokezo lako.",
        saving: "Inahifadhi…",
        saveNote: "Hifadhi dokezo",
        notesAndHighlights: "Madokezo na maangazio",
        noAnnotations:
          "Bado hakuna maangazio. Weka mambo muhimu au maswali ya kujadili na timu yako ya utunzaji.",
        added: "Imeongezwa",
        documentMetadata: "Metadata ya hati",
        operationalDetails: "Maelezo ya uendeshaji na ufuatiliaji.",
        priority: "umuhimu",
        version: "v{version}",
        uploadedLabel: "Imepakiwa",
        checksum: "Jumla ya ukaguzi",
        lastUpdate: "Sasisho la mwisho",
        archived: "Imehifadhiwa",
        downloadOriginalButton: "Pakua asili",
        openInNewTab: "Fungua kwenye kichupo kipya",
        documentDetails: "Maelezo ya hati",
        titleLabel: "Kichwa",
        titlePlaceholder: "mf. ripoti ya MRI",
        documentTypeLabel: "Aina ya hati",
        documentTypePlaceholder: "Matokeo ya maabara, picha, rufaa…",
        retryIngestion: "Jaribu kuchakata tena",
        jobStatus: {
          completed: "Imekamilika",
          failed: "Imeshindwa",
          canceled: "Imeghairiwa",
          needsManualReview: "Ukaguzi wa mkono",
          queued: "Imepangwa kwenye foleni",
          processing: "Inachakata…",
          contentIngestion: "Inachukua maudhui…",
          geminiExtraction: "Uchimbaji wa AI…",
          structuredExtraction: "Uchimbaji uliopangwa…",
          entityPersistence: "Inahifadhi miundo…",
        },
        requeuing: "Inaweka kwenye foleni tena…",
        retryIngestionDescription:
          "Inatuma hati hii tena kwenye foleni ya uchakataji. Tumia ikiwa imekwama au imeshindwa hivi karibuni.",
        returnToStandardPriority: "Rudi kwenye umuhimu wa kawaida",
        escalateToHighPriority: "Pandisha hadi umuhimu wa juu",
        standardPriorityDescription:
          "Umuhimu wa kawaida hupitisha hati kwenye foleni ya kawaida ya batch.",
        highPriorityDescription:
          "Umuhimu wa juu hupeleka hati kwenye foleni ya haraka.",
        updating: "Inasasisha…",
        dangerZone: "Eneo hatari",
        dangerZoneDescription:
          "Kufuta huondoa hati hii na maarifa yote yanayohusiana nayo.",
        deleteDocument: "Futa hati",
        deleteDocumentTitle: "Ufute hati hii?",
        deleteDocumentDescription:
          "Kitendo hiki hakiwezi kutenduliwa. Faili asili, maangazio, na maarifa ya AI yataondolewa.",
        cancel: "Ghairi",
        delete: "Futa",
        deleting: "Inafuta…",
        aiInsight: "Maarifa ya AI",
        summariesGenerated:
          "Muhtasari uliotolewa kutoka kwa maudhui yaliyoboreshwa ya hati.",
        notProcessed: "Hati hii bado haijachakatwa na msaidizi wa AI.",
        tokensProcessedLabel: "Tokeni zilizochakatwa: {count}",
        processingHistory: "Historia ya uchakataji",
        queueAttempts: "Majaribio ya foleni, kurudia, na taarifa za hitilafu.",
        noJobs: "Bado hakuna kazi zilizorekodiwa kwa hati hii.",
        queued: "Imepangwa kwenye foleni",
        statusLabel: "Hali",
        attempts: "Majaribio",
        completed: "Imekamilika",
        error: "Hitilafu",
        extractedEntities: "Vipengele vilivyochimbwa",
        structuredValues:
          "Thamani zilizopangwa zilizorekodiwa wakati wa uchambuzi.",
        noEntities: "Hakuna vipengele vilivyopangwa vilivyochimbwa.",
        type: "Aina",
        value: "Thamani",
        confidence: "Uhakika",
        revisionHistory: "Historia ya marekebisho",
        loggedActions:
          "Vitendo vilivyorekodiwa na matukio ya toleo la hati hii.",
        exportAudit: "Hamisha ukaguzi (CSV)",
        noRevisions: "Bado hakuna matukio ya marekebisho yaliyorekodiwa.",
      },
      list: {
        error: {
          title: "Kulikuwa na tatizo kupakia hati zako.",
          retryLabel: "Jaribu tena",
        },
        filters: {
          all: "Zote",
          pending: "Inasubiri",
          processing: "Inachakata",
          manual_review: "Ukaguzi wa mkono",
          ready: "Tayari",
          failed: "Imeshindwa",
          archived: "Imehifadhiwa",
        },
        table: {
          document: "Hati",
          status: "Hali",
          priority: "Umuhimu",
          uploaded: "Imepakiwa",
          documentDate: "Tarehe",
          documentDateMissing: "Weka tarehe",
          documentDateAwaitingExtraction: "Inasubiri kutolewa",
          documentDateTooltip: "Bofya ili kuhariri tarehe ya hati",
          documentDateUpdated: "Tarehe ya hati imesasishwa.",
          queueStatus: "Hali ya foleni",
          summary: "Muhtasari",
          viewSummaryAriaTemplate: "Tazama muhtasari wa {title}",
          aiStatus: "Hali ya AI",
          queueStatusNoJobs: "Hakuna kazi zinazosubiri",
          queueStatusWaitingTemplate: "Inasubiri uchambuzi {time}",
          queueStatusNotAvailable: "haipatikani",
          summaryAwaiting: "Inasubiri maarifa ya AI",
          aiInsight: "Maarifa ya AI",
          documentUntitled: "Hati isiyo na jina",
          documentUnknownType: "Aina haijulikani",
          mobileViewDetails: "Tazama maelezo",
          mobileDownload: "Pakua",
          mobileShowingTemplate: "Inaonyesha hati {count}",
        },
        empty: {
          message:
            "Hakuna hati zinazolingana na kichujio chako. Jaribu kuchagua hali nyingine.",
        },
        recoveredReport: {
          pageCountTemplate: "Kurasa {count} zimerejeshwa",
        },
        rowActions: {
          ariaLabel: "Fungua vitendo vya hati",
          viewDetails: "Tazama maelezo",
          downloadOriginal: "Pakua asili",
          delete: "Futa",
          confirmTitle: "Futa hati?",
          confirmDescription:
            "Hii itaondoa kabisa hati na data yote inayohusiana nayo, ikijumuisha matukio ya ratiba, vihashiria vya kibiolojia, maarifa ya AI, madokezo, na muhtasari uliowekwa akiba. Kitendo hiki hakiwezi kutenduliwa.",
          confirmCancel: "Ghairi",
          confirmDelete: "Futa",
          confirmDeleting: "Inafuta…",
          toastDeleted: "Hati imefutwa.",
        },
        actions: {
          loadMore: "Pakia hati zaidi",
          loadingMore: "Inapakia…",
        },
      },
    },
    assistant: {
      metaTitle: "Eneo la Kazi la Msaidizi",
      threadFallbackTitle: "Mazungumzo yasiyo na jina",
      sessionFromTemplate: "Kikao cha {started}",
      actions: {
        missingSessionId: "Kitambulisho cha kikao hakipo",
        unsupportedAction: "Kitendo kisichotumika",
      },
      apiErrors: {
        invalidRequestBody: "Mwili wa ombi si sahihi",
        missingMessages: "Ujumbe haupo",
        missingSessionId: "Kitambulisho cha kikao hakipo",
        sessionNotFoundOrArchived: "Kikao hakikupatikana au kimehifadhiwa",
        emptyPrompt: "Maelekezo ni matupu",
        failedToProcessRequest: "Imeshindwa kuchakata ombi la mazungumzo",
      },
      breadcrumb: "Msaidizi",
      heroTitle: "Eneo la Kazi la Msaidizi wa AI",
      heroDescription:
        "Endelea na mazungumzo, tumia maelekezo ya haraka, na upokee majibu ya AI kwa wakati halisi kwa muktadha wenye akili.",
      sidebar: {
        title: "Mazungumzo",
        description: "Rudi kwenye mjadala uliopita au anza upya.",
        newChatAria: "Anza mazungumzo mapya",
        empty:
          "Bado hakuna mazungumzo. Anza mazungumzo mapya kuanza safari yako inayoendeshwa na AI.",
      },
      header: {
        newConversation: "Mazungumzo mapya",
        updatedAgo: "Imesasishwa {distance}",
        readyFirstMessage: "Tayari kwa ujumbe wako wa kwanza",
        messagesCount: "Ujumbe {count}",
      },
      input: {
        placeholder:
          "Muulize msaidizi muhtasari, hatua zinazofuata, au ufuatiliaji…",
      },
      reliability: {
        inputLabel: "Tuma ujumbe kwa msaidizi wa afya wa AI",
        retry: "Jaribu tena",
        stop: "Simamisha",
        incompleteResponse:
          "Jibu lilikatizwa na huenda halijakamilika. Likague kwa makini au ujaribu tena.",
        safetyNotice:
          "Polaris ni msaidizi wa AI, si daktari, na gumzo hili halifuatiliwi. Halifai kwa dharura. Ikiwa hii inaweza kuwa dharura, wasiliana na huduma za dharura za eneo lako sasa.",
      },
      toasts: {
        sendFailed: "Imeshindwa kutuma ujumbe. Tafadhali jaribu tena.",
        selectConversation: "Chagua mazungumzo kabla ya kutuma ujumbe.",
        waitStreaming: "Tafadhali subiri jibu la sasa likamilike.",
      },
      stats: {
        online: "Mtandaoni na tayari",
        idle: "Imetulia",
        prompts: "Maelekezo",
        responses: "Majibu",
        thisWeek: "wiki hii",
        flagged: "Imebainishwa",
        biomarkers: "vihashiria vya kibiolojia",
        latestDoc: "Hati ya hivi karibuni:",
        untitled: "Isiyo na jina",
        nextEvent: "Tukio lijalo:",
        onDate: "tarehe",
      },
      empty: {
        title: "Anza mazungumzo yako",
        description:
          "Uliza kuhusu hati zako, jiandae kwa miadi ijayo, au omba muhtasari unaoweza kushirikiwa na timu ya watunzaji. Msaidizi wako wa AI yupo kukusaidia kila hatua.",
        features: {
          documentAnalysis: "Uchambuzi wa hati",
          visitPreparation: "Maandalizi ya miadi",
          healthSummaries: "Muhtasari wa afya",
          biomarkerInsights: "Maarifa ya Vihashiria vya Kibiolojia",
        },
      },
    },
    messages: {
      breadcrumb: "Ujumbe",
      pageTitle: "Ujumbe salama",
      pageDescriptionPatient:
        "Wasiliana kwa usalama na timu yako ya watunzaji.",
      pageDescriptionCaregiver: "Wasiliana kwa usalama na wagonjwa wako.",
      threadsTitle: "Mazungumzo",
      tabs: {
        all: "Zote",
        archived: "Zilizohifadhiwa",
      },
      search: {
        placeholder: "Tafuta mazungumzo…",
        noMatches: "Hakuna matokeo yaliyopatikana",
        noConversations: "Bado hakuna mazungumzo",
      },
      dateSeparator: {
        today: "Leo",
        yesterday: "Jana",
      },
      newMessagesDivider: "Ujumbe mpya",
      actions: {
        messageActions: "Vitendo vya ujumbe",
        copy: "Nakili maandishi",
        delete: "Futa ujumbe",
        deleteConfirm: "Je, una uhakika unataka kufuta ujumbe huu?",
      },
      dropdown: {
        viewProfile: "Angalia Profaili",
        archiveThread: "Hifadhi Mazungumzo",
        blockUser: "Mzuie Mtumiaji",
      },
      archive: {
        button: "Hifadhi",
        unarchive: "Ondoa hifadhi",
        showArchived: "Onyesha zilizohifadhiwa",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "Unakaribia kikomo cha herufi",
        attachFile: "Ambatisha faili",
        attachFileComingSoon: "Ambatisha faili (Inakuja hivi karibuni)",
      },
      emptyThreads: {
        title: "Bado hakuna mazungumzo",
        descriptionPatient:
          "Anza kwa kumwalika mwanachama wa timu ya watunzaji kwenye mzunguko wako wa huduma.",
        descriptionCaregiver:
          "Subiri mgonjwa akualike kwenye timu yake ya watunzaji.",
      },
      selectThread: {
        title: "Chagua mazungumzo",
        description: "Chagua mazungumzo kutoka kwenye orodha ili kuona ujumbe.",
      },
      threadItem: {
        noMessages: "Bado hakuna ujumbe",
      },
      threadEmptyState: {
        title: "Anza mazungumzo",
        description: "Tuma ujumbe wa kwanza kuanza.",
      },
      statusLabels: {
        sending: "Inatuma",
        sent: "Imetumwa",
        delivered: "Imefika",
        read: "Imesomwa",
      },
      statusAriaTemplate: "Ujumbe {status}",
      input: {
        label: "Andika ujumbe wako",
        placeholder: "Andika ujumbe wako… (Cmd/Ctrl + Enter kutuma)",
        shortcutHint: "Bonyeza Cmd/Ctrl + Enter kutuma",
        sendAria: "Tuma ujumbe",
      },
      toasts: {
        sent: "Ujumbe umetumwa",
        sentLive: "Ujumbe umetumwa kwa mafanikio",
        sendFailed: "Imeshindwa kutuma ujumbe",
        deleted: "Ujumbe umefutwa",
        archived: "Mazungumzo yamehifadhiwa",
        unarchived: "Mazungumzo yameondolewa hifadhi",
        copied: "Ujumbe umenakiliwa",
      },
      apiErrors: {
        failedToGetThread: "Imeshindwa kupata mjadala.",
        failedToGetMessages: "Imeshindwa kupata ujumbe.",
        failedToGetThreads: "Imeshindwa kupata mijadala.",
        threadIdAndContentRequired:
          "Kitambulisho cha mjadala na maudhui yanahitajika.",
        contentRequired: "Ujumbe hauwezi kuwa mtupu.",
        contentTooLong: "Ujumbe ni mrefu sana (upeo herufi 10,000).",
        threadIdRequired: "Kitambulisho cha mjadala kinahitajika.",
        messageIdRequired: "Kitambulisho cha ujumbe kinahitajika.",
        invalidAction: "Kitendo batili.",
        failedToSendMessage: "Imeshindwa kutuma ujumbe.",
        failedToMarkRead: "Imeshindwa kuweka ujumbe kuwa umesomwa.",
        failedToArchiveThread: "Imeshindwa kuhifadhi mjadala.",
        failedToDeleteMessage: "Imeshindwa kufuta ujumbe.",
      },
    },
    caregivers: {
      metaTitle: "Timu yangu ya Watunzaji",
      breadcrumb: "Timu ya Watunzaji",
      patientNameFallback: "Mgonjwa",
      actions: {
        inviteErrorRole: "Wagonjwa pekee ndio wanaoweza kualika watunzaji.",
        emailRequired: "Barua pepe inahitajika.",
        maxInvitesError:
          "Umefikia upeo wa mialiko inayosubiri (10). Tafadhali subiri mialiko iliyopo ikubaliwe au ighairi kabla ya kutuma zaidi.",
        inviteErrorGeneric: "Imeshindwa kutuma mwaliko.",
        invalidRequest: "Ombi batili.",
        updateError: "Imeshindwa kusasisha ruhusa za timu ya watunzaji.",
        revokeError: "Imeshindwa kuondoa ufikiaji.",
        respondErrorRole:
          "Wagonjwa pekee ndio wanaoweza kushughulikia maombi ya ufikiaji wa kusimamia.",
        respondErrorGeneric: "Imeshindwa kusasisha ombi hili la ufikiaji.",
        resendErrorRole: "Wagonjwa pekee ndio wanaoweza kutuma tena mialiko.",
        resendErrorGeneric: "Imeshindwa kutuma tena mwaliko.",
        unsupportedAction: "Kitendo kisichotumika.",
        successInvite: "Mwaliko umetumwa",
        successAccessRevoked: "Ufikiaji umeondolewa",
        successPermissionsUpdated: "Ruhusa za timu ya watunzaji zimesasishwa",
        successRequestUpdated: "Ombi la ufikiaji limesasishwa.",
        successResend: "Mwaliko umetumwa tena kwa mafanikio",
        newRequestToast: "Ombi la ufikiaji wa kusimamia limepokelewa",
        newRequestDesc: "Kagua na ujibu hapa chini.",
      },
      apiErrors: {
        acceptRoleRequired:
          "Wanachama wa timu ya watunzaji pekee ndio wanaoweza kukubali mialiko.",
        relationshipIdRequired: "Kitambulisho cha uhusiano kinahitajika.",
        acceptFailed: "Imeshindwa kukubali mwaliko.",
        revokeFailed: "Imeshindwa kuondoa ufikiaji.",
      },
      pageTitle: "Timu yangu ya Watunzaji",
      pageDescriptionTemplate:
        "{name}, alika wanafamilia au marafiki wakusaidie kujipanga. Unadhibiti kile wanachoweza kuona na unaweza kuondoa ufikiaji wakati wowote.",
      invite: {
        title: "Mwalike mtu",
        description:
          "Tuma barua pepe ya mwaliko. Atahitaji kufungua akaunti au kuingia ili kukubali.",
        form: {
          emailLabel: "Barua pepe",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Uhusiano (si lazima)",
          relationshipPlaceholder: "Mama, mwenzi, rafiki…",
          sendButton: "Tuma mwaliko",
        },
        validation: {
          alreadyInvited: "Mtu huyu tayari ana mwaliko unaosubiri.",
          alreadyMember: "Mtu huyu tayari ni sehemu ya timu yako ya watunzaji.",
        },
      },
      empty: {
        title: "Bado hakuna wanachama wa timu ya watunzaji",
        description:
          "Mwalike mtu akusaidie kwa kushiriki data yako ya afya kwa usalama.",
      },
      active: {
        title: "Watunzaji Amilifu ({count})",
        description:
          "Wanachama hawa wa timu ya watunzaji wamekubali na wanaweza kufikia data yako.",
      },
      pending: {
        title: "Mialiko inayosubiri ({count})",
        description:
          "Inasubiri wanachama wa timu ya watunzaji wakubali mialiko.",
      },
      revoked: {
        title: "Ufikiaji ulioondolewa ({count})",
        description: "Wanachama hawa hawana ufikiaji tena.",
      },
      activity: {
        title: "Shughuli za timu ya watunzaji",
        emptyMessage:
          "Timu yako ya watunzaji bado haijaingia kwenye eneo lako la kazi.",
      },
      manageRequests: {
        title: "Maombi ya ufikiaji wa kusimamia",
        description:
          "Wanachama wa timu ya watunzaji wanaweza kuomba ruhusa ya kusimamia kutoka kwenye Eneo la Usaidizi. Kubali au kataa maombi hayo hapa chini.",
        caregiverNameFallback: "Mwanachama wa Timu ya Watunzaji",
        emailPending: "Barua pepe inasubiri",
        requestedTemplate: "Imeombwa {time}",
        pendingReview: "Inasubiri mapitio",
        actions: {
          grant: "Toa ufikiaji wa kusimamia",
          deny: "Kataa ombi",
        },
      },
      card: {
        access: {
          canEditTitle: "Anaweza kuhariri data",
          canEditDescription:
            "Mwanachama huyu anaweza kuongeza au kubadilisha data yako.",
          viewOnlyTitle: "Ufikiaji wa kutazama tu",
          viewOnlyDescription:
            "Mwanachama huyu anaweza kuona masasisho lakini hawezi kuyahariri.",
          editToggleLabel: "Haki za kuhariri",
          editToggleAriaEnable: "Washa haki za kuhariri kwa {name}",
          editToggleAriaDisable: "Zima haki za kuhariri kwa {name}",
        },
        meta: {
          invited: "Amealikwa {time}",
          accepted: "Amekubali {time}",
          revoked: "Ufikiaji umeondolewa {time}",
        },
        invitationExpiry: {
          expiredTemplate: "Mwaliko umeisha {time}",
          expiresTemplate: "Mwaliko unaisha {time}",
        },
        actions: {
          resendInvitation: "Tuma tena mwaliko",
          cancelInvitation: "Ghairi mwaliko",
        },
        dialogs: {
          cancelInvitation: {
            title: "Ghairi mwaliko?",
            descriptionTemplate:
              "Una uhakika unataka kughairi mwaliko wa {name}? Hataweza kukubali mwaliko huu tena.",
            cancel: "Bakiza mwaliko",
            confirm: "Ndiyo, ghairi mwaliko",
          },
          revokeAccess: {
            title: "Ondoa ufikiaji?",
            descriptionTemplate:
              "Una uhakika unataka kuondoa ufikiaji wa {name}? Atapoteza ufikiaji wa taarifa zako za afya mara moja.",
            cancel: "Bakiza ufikiaji",
            confirm: "Ndiyo, ondoa ufikiaji",
          },
        },
        permissionsSheet: {
          title: "Ruhusa",
          viewDetailsAria: "Tazama maelezo ya ruhusa",
          descriptionTemplate: "Kiwango cha ufikiaji: {level}",
          whatTheyCanDo: "Wanachoweza kufanya",
          levels: {
            manage: "Simamia",
            view: "Tazama tu",
          },
          items: {
            viewDocuments: {
              label: "Tazama hati",
              description: "Anaweza kuona hati zilizopakiwa",
            },
            uploadDocuments: {
              label: "Pakia hati",
              description: "Anaweza kupakia hati mpya",
            },
            readMessages: {
              label: "Soma ujumbe",
              description: "Anaweza kuona mijadala ya ujumbe",
            },
            sendMessages: {
              label: "Tuma ujumbe",
              description: "Anaweza kukutumia ujumbe wewe na timu yako",
            },
            viewTasks: {
              label: "Tazama kazi",
              description: "Anaweza kuona orodha yako ya kazi na majukumu",
            },
            manageTasks: {
              label: "Simamia kazi",
              description: "Anaweza kuunda, kuhariri, na kukamilisha kazi",
            },
          },
        },
        revokeButton: "Ondoa ufikiaji",
        sendingInvitation: "Inatuma mwaliko…",
        pending: "inasubiri",
        status: {
          pending: "Inasubiri",
          accepted: "Imekubaliwa",
          revoked: "Imeondolewa",
        },
      },
      toasts: {
        inviteSent: "Mwaliko umetumwa",
        accessRevoked: "Ufikiaji umeondolewa",
        permissionsUpdated: "Ruhusa za timu ya watunzaji zimesasishwa",
      },
    },
    patients: {
      breadcrumb: "Wagonjwa wangu",
      pageTitle: "Wagonjwa wangu",
      pageDescriptionTemplate:
        "{name}, una ufikiaji salama wa data ya afya ya wagonjwa waliokualika. Unaweza kuona rekodi zao za afya na kuwasiliana kupitia ujumbe salama.",
      empty: {
        title: "Bado hakuna wagonjwa",
        description:
          "Subiri mgonjwa akualike kwenye timu yake ya watunzaji. Akishakubali, utawaona hapa.",
      },
      active: {
        title: "Wagonjwa wanaoendelea ({count})",
        description: "Una ufikiaji wa data ya afya ya wagonjwa hawa na ujumbe.",
      },
      pending: {
        title: "Mialiko inayosubiri ({count})",
        description: "Wagonjwa hawa wamekualika lakini bado hujakubali.",
      },
      card: {
        relationshipPrefix: "Uhusiano: {relationship}",
        status: {
          pending: "Inasubiri",
          accepted: "Imekubaliwa",
          revoked: "Imeondolewa",
        },
        meta: {
          invited: "Umealikwa {time}",
          accepted: "Umekubali {time}",
        },
        actions: {
          viewWorkspace: "Tazama eneo la kazi",
          message: "Ujumbe",
          acceptInvitation: "Kubali mwaliko",
        },
        pending: "inasubiri",
      },
      toasts: {
        invitationAccepted: "Mwaliko umekubaliwa",
      },
    },
    timeline: {
      breadcrumb: "Ratiba",
      pageTitle: "Ratiba ya Afya Yako",
      mobileSummary: {
        text: "Ratiba iliyopangwa ya safari yako ya afya, inayojazwa kiotomatiki kutoka kwenye rekodi zako.",
        nextStep: "Tazama matukio ya hivi karibuni",
      },
      pageDescription:
        "Kila hati iliyochakatwa huwa hatua yenye tarehe kiotomatiki. Chuja, hamisha, au ongeza matukio yako mwenyewe unapohitaji maelezo zaidi.",
      dateRange: {
        all: "Muda wote",
        last3m: "Miezi 3 iliyopita",
        last6m: "Miezi 6 iliyopita",
        last1y: "Mwaka uliopita",
      },
      dateAgo: {
        today: "Leo",
        daysAgoTemplate: "Siku {count} zilizopita",
      },
      moreEventsTemplate: "+{count} matukio zaidi",
      eventTypes: {
        milestone: "Hatua",
        document: "Hati",
        biomarker: "Kiashiria cha kibiolojia",
        appointment: "Miadi",
        treatment: "Matibabu",
        alert: "Tahadhari",
        medication: "Dawa",
        diagnosis: "Utambuzi",
        test: "Kipimo",
        scan: "Uchunguzi",
        consultation: "Ushauri",
        surgery: "Upasuaji",
      },
      status: {
        completed: "Imekamilika",
        pending: "Inasubiri",
        cancelled: "Imeghairiwa",
        upcoming: "Inayokuja",
      },
      severity: {
        low: "Chini",
        medium: "Kati",
        high: "Juu",
      },
      filters: {
        label: "Chuja matukio ya ratiba",
        placeholder: "Chuja kwa aina ya tukio",
        allEvents: "Matukio yote",
      },
      views: {
        enhanced: "Mwonekano ulioboreshwa",
        classic: "Mwonekano wa kawaida",
      },
      showingCount: "Inaonyesha matukio {filtered} kati ya {total}.",
      actions: {
        print: "Chapisha ratiba",
        exportCsv: "Hamisha CSV",
      },
      dateUnknown: "Tarehe haijulikani",
      uploadedDateDetailTemplate: "Imepakiwa {date}",
      empty:
        "Hakuna matukio yanayolingana na kichujio hiki. Polaris huongeza maingizo mara tu hati mpya zinapomaliza kuchakatwa.",
      group: {
        unscheduled: "Bila ratiba",
      },
      event: {
        sourceLinked: "Chanzo: Hati iliyounganishwa",
      },
      csv: {
        headers: {
          date: "Tarehe",
          type: "Aina",
          title: "Kichwa",
          description: "Maelezo",
          documentId: "Kitambulisho cha hati",
          status: "Hali",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "Ushauri wa awali",
          description:
            "Mkutano wa kwanza kujadili dalili na historia ya matibabu",
        },
        bloodWorkResults: {
          title: "Matokeo ya vipimo vya damu",
          description:
            "Hesabu kamili ya damu na paneli ya kimetaboliki zimekamilika",
        },
        mriScan: {
          title: "Uchunguzi wa MRI",
          description: "MRI imefanywa kutathmini uharibifu wa viungo",
        },
        treatmentPlanStarted: {
          title: "Mpango wa matibabu umeanza",
          description: "Tiba ya mazoezi na mpangilio wa dawa umeanzishwa",
        },
        progressReview: {
          title: "Mapitio ya maendeleo",
          description: "Ukaguzi wa kila mwezi kufuatilia maendeleo ya matibabu",
        },
        biomarkerUpdate: {
          title: "Sasisho la Kiashiria cha Kibiolojia",
          description: "Viashiria vya uvimbe vinaonyesha kuboreka",
        },
        medicalDocumentUpload: {
          title: "Upakiaji wa hati ya matibabu",
          description: "Ripoti ya rufaa ya daktari bingwa imepakiwa",
        },
        medicationInteractionAlert: {
          title: "Tahadhari: Mwingiliano wa dawa",
          description:
            "Mwingiliano unaowezekana umegunduliwa kati ya dawa za sasa",
        },
        followUpAppointment: {
          title: "Miadi ya ufuatiliaji",
          description: "Mapitio ya robo mwaka na daktari wa huduma ya msingi",
        },
        newPrescription: {
          title: "Maelekezo mapya ya dawa",
          description: "Maelekezo ya dawa yamesasishwa",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "Ripoti binafsi za mgonjwa",
        cardDescription:
          "Tazama dalili, hisia, na uzoefu ulioripotiwa na mgonjwa.",
        viewOnlyTitle: "Ufikiaji wa kutazama tu",
        viewOnlyDescription:
          "Una ufikiaji wa kutazama tu wa ripoti binafsi za mgonjwa huyu. Huwezi kuongeza maingizo mapya.",
        filterLabel: "Kategoria:",
        filterPlaceholder: "Chuja kwa kategoria",
        filterAll: "Kategoria zote",
        countTemplate: "{count} ripoti{s} zimepatikana",
        fallbackTitle: "Ripoti binafsi",
        severityLabel: "Ukali: {value}",
      },
      breadcrumb: "Madokezo ya dalili",
      pageTitle: "Madokezo ya dalili",
      pageDescription: "Dalili za kila siku, ustawi, na madokezo ya mgonjwa.",
      safetyNotice:
        "Madokezo haya hayafuatiliwi kila wakati na Polaris au timu yako ya huduma. Usiyatumie kwa dharura. Ikiwa dalili zinaweza kuwa za haraka, wasiliana na huduma za dharura za eneo lako au timu ya zamu ya saratani sasa.",
      assistantSummary: {
        empty:
          "Bado hakuna ripoti binafsi. Shiriki dokezo fupi ili msaidizi atambue mwelekeo kwa timu yako ya utunzaji.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " kuhusu {symptom}",
        dateLabelTemplate: " ilirekodiwa {date}",
        summaryOneTemplate:
          "Ya hivi karibuni: {category}{severityLabel}{symptomLabel}{dateLabel}. Dokezo 1 limeandikwa kwa jumla.",
        summaryManyTemplate:
          "Ya hivi karibuni: {category}{severityLabel}{symptomLabel}{dateLabel}. Madokezo {count} yameandikwa kwa jumla.",
      },
      filter: {
        label: "Chuja ripoti binafsi",
        placeholder: "Chuja kwa kategoria",
        all: "Kategoria zote",
      },
      empty:
        "Hakuna ripoti binafsi kwa kichujio hiki. Ongeza dokezo jipya ili msaidizi aendelee kufuatilia.",
      list: {
        symptom: "Dalili: {value}",
        severity: "Ukali: {value}",
      },
      dialog: {
        trigger: "Ongeza dokezo",
        title: "Ongeza ripoti binafsi",
        description:
          "Hifadhi dokezo la faragha la afya kwa ajili ya kumbukumbu yako. Halifuatiliwi mfululizo na Polaris au timu yako ya huduma.",
        urgent: {
          title: "Pata msaada wa haraka sasa",
          acknowledge: "Ninaelewa",
        },
        form: {
          categoryLabel: "Kategoria",
          categoryPlaceholder: "mf. dalili, hisia",
          categorySuggestionsLabel: "Mapendekezo ya kategoria",
          categorySuggestions: {
            symptom: "Dalili",
            mood: "Hisia",
            medication: "Dawa",
            treatment: "Matibabu",
            sleep: "Usingizi",
            energy: "Nishati",
          },
          recordedLabel: "Imerekodiwa tarehe",
          symptomLabel: "Dalili (si lazima)",
          symptomPlaceholder: "Nini kimebadilika?",
          severityLabel: "Ukali",
          severityPlaceholder: "Chagua ukali",
          severityOptions: {
            none: "Hakuna",
            mild: "Kidogo",
            moderate: "Wastani",
            severe: "Sana",
            critical: "Hatari",
          },
          notesLabel: "Madokezo",
          notesPlaceholder:
            "Shiriki ulichogundua, unavyojisikia, au jambo lolote muhimu kuashiria.",
          saveButton: "Hifadhi dokezo",
          saving: "Inahifadhi…",
          cancel: "Ghairi",
        },
        dictation: {
          start: "Tumia maikrofoni",
          startAria: "Tumia maikrofoni kutamka ripoti binafsi",
          disclosureTitle: "Kabla ya kufikia maikrofoni",
          disclosureDescription:
            "Ukiendelea, sauti ya maikrofoni itatumwa moja kwa moja kwa Google ili inukuliwe hadi usimamishe au uondoke kwenye ukurasa huu. Polaris haihifadhi rekodi ya sauti. Hakuna kinachoongezwa kwenye rekodi yako ya afya hadi ukague na kuhifadhi ripoti binafsi.",
          disclosureContinue: "Endelea kwa maikrofoni",
          disclosureCancel: "Si sasa",
          stop: "Simamisha",
          cancel: "Ghairi utamkaji",
          listening:
            "Inasikiliza... zungumza kawaida, kisha simamisha ili ukague.",
          useTranscript: "Tumia maandishi",
          drafting: "Inaunda rasimu...",
          generated: "Imetengenezwa kutoka sauti. Kagua kabla ya kuhifadhi.",
          safetyReminder:
            "Dokezo hili linataja dalili za dharura. Wasiliana na huduma za dharura au timu yako ya huduma ikiwa huenda ni dharura.",
          draftError:
            "Hatukuweza kupanga hotuba kiotomatiki. Maandishi yamewekwa kwenye madokezo ili yakaguliwe.",
          apiErrors: {
            patientOnlyDraft:
              "Wagonjwa pekee ndio wanaoweza kuandaa ripoti binafsi.",
            patientOnlyVoice:
              "Wagonjwa pekee ndio wanaoweza kutumia imla ya sauti.",
            methodNotAllowed: "Mbinu hairuhusiwi.",
            transcriptRequired: "Nakala ya maandishi inahitajika.",
            draftUnavailable: "Rasimu ya sauti haijasanidiwa.",
            voiceUnavailable: "Imla ya sauti haijasanidiwa.",
            tokenUnavailable: "Tokeni ya imla ya sauti haikutolewa.",
          },
          errors: {
            "microphone-unavailable":
              "Ufikiaji wa maikrofoni umezuiwa au haupatikani. Bado unaweza kuandika dokezo.",
            "token-unavailable":
              "Utamkaji kwa sauti haupatikani sasa. Bado unaweza kuandika dokezo.",
            "connection-failed":
              "Utamkaji kwa sauti umetenganishwa. Unaweza kujaribu tena au kuandika dokezo.",
            "not-supported":
              "Kivinjari hiki hakitumii utamkaji kwa maikrofoni. Bado unaweza kuandika dokezo.",
          },
        },
      },
      toasts: {
        saved: "Ripoti binafsi imehifadhiwa.",
        saveError: "Hatujaweza kuhifadhi dokezo hilo. Tafadhali jaribu tena.",
        invalid: "Kagua sehemu zilizoangaziwa kisha jaribu tena.",
      },
    },
    trials: {
      breadcrumb: "Majaribio ya Kliniki",
      pageTitle: "Tafuta Majaribio ya Kliniki",
      resultsExperience: {
        patientContextTemplate: "Matokeo ya {patient}",
        eyebrow: "Matokeo ya majaribio ya kliniki",
        title: "Majaribio Tarajiwa",
        conditionTitleTemplate: "Majaribio Tarajiwa ya {condition}",
        snapshotTemplate: "Muhtasari wa Mgonjwa {id} · {date}",
        noCompletedSnapshot: "Bado hakuna Muhtasari wa Mgonjwa uliokamilika",
        reassess: "Tathmini Upya Majaribio Tarajiwa",
        refreshTrialResults: "Sasisha Matokeo ya Majaribio ya Kliniki",
        runCurrentAssessment: "Endesha Tathmini ya Sasa",
        runAssessment: "Tafuta Majaribio Tarajiwa",
        execution: {
          ...trialProgressCopy["sw"],
          waiting: "Inasubiri",
          running: "Inaendelea",
          retrying: "Inajaribu tena",
          complete: "Imekamilika",
          needsAttention: "Inahitaji uangalifu",
          attemptTemplate: "Jaribio {attempt}",
          priorSnapshotTemplate:
            "Matokeo yaliyokamilika hapa chini yanatumia Muhtasari wa awali wa Mgonjwa wa {date} wakati rekodi mpya zaidi zinatathminiwa.",
          failedWithPrior:
            "Tathmini ya hivi karibuni haikuweza kukamilika. Matokeo halali ya mwisho yanasalia kupatikana.",
          failedWithoutPrior:
            "Majaribio Tarajiwa hayapatikani kwa sababu mchakato huu haukuweza kukamilika. Unaweza kujaribu tena.",
        },
        legacyWarning:
          "Tathmini ya Kihistoria ya Awali. Matokeo haya hayalinganishiki na tathmini za sasa.",
        filters: {
          regionLabel: "Chuja Majaribio Tarajiwa",
          search: "Tafuta jina au kitambulishi cha NCT",
          recruitment: "Hali ya uandikishaji",
          country: "Nchi au eneo",
          phase: "Awamu ya jaribio",
          criterionState: "Hali ya kigezo",
          all: "Zote",
          allCriterionStates: "Hali zote za vigezo",
          noKnownConflicts: "Hakuna migongano inayojulikana",
          unresolved: "Vigezo ambavyo havijatatuliwa",
          verifiedConflicts: "Migongano Iliyothibitishwa",
          countTemplate:
            "{filtered} kati ya {total} Majaribio Tarajiwa · {shortlisted} yameorodheshwa",
          reset: "Weka upya vichujio",
          empty: "Hakuna Majaribio Tarajiwa yanayolingana na vichujio amilifu.",
          noCandidates:
            "Tathmini hii imekamilika, lakini hakuna Majaribio Tarajiwa yaliyohifadhiwa.",
          noResults:
            "Bado hakuna matokeo yaliyokamilika ya Majaribio Tarajiwa yanayopatikana.",
        },
        exports: {
          label: "Uhamishaji wa matokeo",
          print: "Chapisha",
          pdf: "PDF",
          csv: "CSV",
          email: "Tuma orodha fupi kwa barua pepe",
          copyShortlist: "Nakili orodha fupi ({count})",
          copied: "Orodha fupi imenakiliwa kwa usalama.",
          copyFailed: "Orodha fupi haikuweza kunakiliwa.",
        },
        threeAnswer: {
          portfolioHeading: "Orodha ya Kipaumbele ya Kukaguliwa",
          portfolioDescription:
            "Seti yenye mipaka ya chaguo zinazowezekana na zinazotofautiana kwa maana, za kukaguliwa kwanza.",
          completeHeading: "Seti kamili ya wagombea waliobaki",
          whyHeading: "Kwa nini inaweza kufaa",
          outlookHeading: "Mtazamo wa uchunguzi wa awali",
          siteHeading: "Kituo cha karibu zaidi kinachoandikisha washiriki",
          confirmationHeading: "Mambo ambayo bado yanahitaji kuthibitishwa",
          reviewDetails: "Kagua maelezo ya uchunguzi wa awali",
          noConfirmation:
            "Hakuna mahitaji muhimu ya uthibitisho yaliyorekodiwa na sera hii.",
          straightLine: "umbali wa mstari ulionyooka",
          siteUnavailable: "Taarifa ya kuaminika ya ukaribu haipatikani",
          sourceUpdated: "Chanzo cha sajili kilisasishwa",
          locationPrecision: "Usahihi wa eneo",
          remoteParticipation: "Ushiriki wa mbali",
          orderingHeading: "Sababu ya mpangilio huu",
          candidateLabelTemplate: "Nafasi {rank}: {title} ({identifier})",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "Mitazamo yote ya uchunguzi wa awali",
          strongApparentFit: "Inaonekana kufaa sana",
          possibleFit: "Huenda ikafaa—uthibitisho unahitajika",
          knownConflict: "Mgongano unaojulikana",
          maximumDistance: "Umbali wa juu zaidi hadi kituoni (km)",
          freshness: "Usasa wa sajili",
          allFreshness: "Hali zote za usasa",
          loadFailed:
            "Ukurasa wa wagombea haukuweza kupakiwa. Jaribu tena bila kubadilisha orodha yako fupi.",
          loading: "Inapakia wagombea…",
          loadMore: "Pakia zaidi",
          englishFallbackNotice:
            "Lebo za majibu matatu makuu na ukaguzi wa kiotomatiki zimetafsiriwa kwa mashine kwa tathmini ya hatua ya majaribio na bado hazijakaguliwa na wataalamu wa tafsiri za kimatibabu.",
        },
        rankedTitle: "Majaribio Tarajiwa Yaliyoorodheshwa",
        rankTemplate: "Nafasi {rank}",
        score: {
          label: "Alama ya Uhusika",
          valueTemplate: "Alama ya Uhusika {score}/100",
          unavailable: "Haipatikani katika muundo huu wa tathmini",
          explanation:
            "Thamani ya upangaji wa kiheuristiki, si uwezekano wa ustahiki.",
        },
        metadata: {
          recruitmentUnavailable: "Hali ya uandikishaji haijaripotiwa",
          phaseUnavailable: "Awamu haijaripotiwa",
          locationUnavailable: "Eneo halijaripotiwa",
          reviewTierTemplate: "Kiwango cha Ukaguzi: {tier}",
          freshnessTemplate: "Usasa wa sajili: {freshness}",
          registryVersionTemplate: "Toleo la sajili: {version}",
        },
        evidence: {
          why: "Sababu inayohitaji ukaguzi wa mtaalamu wa kliniki",
          concern: "Suala muhimu la kutilia maanani",
          confirmation: "Kile kinachohitaji uthibitisho bado",
          noConflict:
            "Hakuna Mgongano Uliothibitishwa uliorekodiwa; ustahiki bado haujathibitishwa.",
          noneRecorded: "Hakuna kilichorekodiwa; hii haithibitishi ustahiki.",
          inclusion: "Vigezo vya kujumuisha",
          exclusion: "Vigezo vya kutojumuisha",
          unspecified: "Vigezo vya awali (aina haikurekodiwa)",
          inclusionCountsTemplate:
            "{met} Vinavyoungwa mkono · {notMet} Visivyoungwa mkono · {unknown} Vinahitaji ukaguzi",
          exclusionCountsTemplate:
            "{met} Uwezekano wa kutojumuishwa · {notMet} Vimeondolewa · {unknown} Vinahitaji ukaguzi",
          unspecifiedCountsTemplate:
            "{met} Vinalingana · {notMet} Havilingani · {unknown} Vinahitaji ukaguzi",
          inclusionNone:
            "Hakuna vigezo vya kujumuisha vilivyotathminiwa kwa jaribio hili tarajiwa.",
          exclusionNone:
            "Hakuna vigezo vya kutojumuisha vilivyotathminiwa kwa jaribio hili tarajiwa.",
          inclusionKindUnavailable:
            "Matokeo haya ya kihistoria hayakurekodi ni matokeo gani yaliyokuwa vigezo vya kujumuisha. Endesha tathmini ya sasa ili kuviainisha.",
          exclusionKindUnavailable:
            "Matokeo haya ya kihistoria hayakurekodi ni matokeo gani yaliyokuwa vigezo vya kutojumuisha. Endesha tathmini ya sasa ili kuviainisha.",
          unspecifiedNone:
            "Hakuna vigezo vya awali vilivyotathminiwa kwa jaribio hili tarajiwa.",
          inclusionMet: "Inaungwa mkono",
          inclusionNotMet: "Haiungwi mkono",
          exclusionMet: "Uwezekano wa kutojumuishwa",
          exclusionNotMet: "Imeondolewa",
          needsReview: "Inahitaji ukaguzi",
          reviewAllTemplate: "Kagua matokeo yote ya {kind} ({count})",
          met: "Imetimizwa",
          notMet: "Haijatimizwa",
          unknown: "Haijulikani",
          missingTemplate: "Inakosekana: {items}",
          exclusionConcern:
            "Suala muhimu: kigezo hiki cha kutojumuisha kinaonekana kimetimizwa na kinahitaji uhakiki wa kitaalamu.",
          inclusionConcern:
            "Suala muhimu: kigezo hiki cha kujumuisha kinaonekana hakijatimizwa na kinahitaji uhakiki wa kitaalamu.",
          exclusionConcernSummaryOne:
            "Kigezo 1 cha kutojumuisha kinaweza kutumika. Pitia maelezo haya pamoja na timu ya jaribio.",
          exclusionConcernSummaryMany:
            "Vigezo {count} vya kutojumuisha vinaweza kutumika. Pitia maelezo haya pamoja na timu ya jaribio.",
          inclusionConcernSummaryOne:
            "Kigezo 1 cha lazima cha kujumuisha kinaweza kuwa hakijatimizwa. Pitia maelezo haya pamoja na timu ya jaribio.",
          inclusionConcernSummaryMany:
            "Vigezo {count} vya lazima vya kujumuisha vinaweza kuwa havijatimizwa. Pitia maelezo haya pamoja na timu ya jaribio.",
          exactCriterionTemplate: "Kigezo kamili cha sajili · {criterion}",
          noPatientEvidence:
            "Ushahidi wa mgonjwa: hakuna uliorekodiwa kwa matokeo haya.",
          patientEvidenceTemplate:
            "Ushahidi wa mgonjwa: {value} · {verification} · {date}",
          restrictedEvidence: "Ushahidi wa mgonjwa: umezuiwa kwa hadhira hii.",
        },
        shortlist: "Orodha fupi",
        details: {
          open: "Maelezo ya utafiti na uratibu",
          close: "Funga maelezo ya utafiti",
          description: "Maelezo ya utafiti",
          descriptionUnavailable:
            "Maelezo ya utafiti hayakurekodiwa katika tathmini hii.",
          sponsor: "Mfadhili",
          sponsorUnavailable: "Haijaripotiwa",
          travel: "Taarifa za usafiri",
          travelUnavailable:
            "Umbali wa kusafiri na ushiriki wa mbali havikuripotiwa.",
          interventions: "Afua",
          sites: "Vituo na anwani za mawasiliano",
          registry: "Metadata ya sajili",
          contactFallback: "Mawasiliano ya sajili",
        },
        latestAssessmentCard: {
          title: "Tathmini ya Jaribio Tarajiwa",
          description:
            "Fungua tathmini ya hivi karibuni inayoungwa mkono na ushahidi, ikijumuisha viwango vya uhakiki, matokeo ya vigezo, mambo yasiyojulikana, migongano, vituo, anwani za mawasiliano, na usafirishaji wa majadiliano. Ni usaidizi wa uchunguzi wa awali pekee—si uamuzi wa ustahiki.",
          action: "Fungua tathmini ya hivi karibuni",
        },
      },
      assessmentPdf: {
        title: "Tathmini ya Jaribio Tarajiwa",
        lifecycle: "Mzunguko wa maisha:",
        snapshotDate: "Tarehe ya Muhtasari wa Mgonjwa:",
        coverage: "Ufikiaji wa vyanzo",
        retainedFailures: "yaliyobakizwa; hitilafu:",
        candidates: "Majaribio Tarajiwa",
        relevanceScore: "Alama ya Umuhimu:",
        scoreUnavailable: "Haipatikani katika muundo huu wa tathmini",
        scoreTemplate: "{score}/100 (makadirio; si uwezekano wa ustahiki)",
        freshness: "upya:",
        source: "Chanzo:",
        unknowns: "Yasiyojulikana:",
        conflicts: "Migongano iliyothibitishwa:",
        criteria: "Ushahidi na asili ya vigezo:",
        interventions: "Afua:",
        sites: "Vituo:",
        history: "Historia ya uhakiki wa daktari",
        noDispositions: "Hakuna Maamuzi ya Uhakiki yaliyorekodiwa.",
        rank: "Nafasi",
        whyRelevant: "Kwa nini jaribio hili linaweza kuwa muhimu:",
        correctionProposed:
          "Marekebisho yalipendekezwa; matokeo yasiyobadilika ya mashine hayakubadilishwa.",
        noneRecorded: "hakuna yaliyorekodiwa",
        noneReported: "hakuna yaliyoripotiwa",
        cityUnavailable: "jiji halipatikani",
        regionUnavailable: "eneo halipatikani",
        countryUnavailable: "nchi haipatikani",
        unavailable: "haipatikani",
        roleUnavailable: "jukumu halipatikani",
        nameUnavailable: "jina halipatikani",
        detailsUnavailable: "maelezo hayapatikani",
        retrieved: "imerejeshwa",
        checked: "imekaguliwa",
        notIndependentlyChecked: "haijakaguliwa kwa kujitegemea",
        screeningNotice:
          "Polaris inasaidia uchunguzi na majadiliano. Haithibitishi ustahiki, uandikishaji, upatikanaji wa kituo, au ufikiaji kamili wa kimataifa. Kituo cha majaribio kinachohusika na timu ya matunzo iliyohitimu lazima wathibitishe uandikishaji.",
        legacyNotice:
          "Tathmini ya Kihistoria ya Awali. Hailinganishiki na tathmini za sasa na haiwezi kutathminiwa upya au kutumiwa kama matokeo ya sasa ya uchunguzi.",
      },
      mobileSummary: {
        text: "Panga majaribio ya sasa ya kliniki kulingana na umuhimu wa makadirio kwa utambuzi na historia yako.",
        nextStep: "Anza ulinganishaji",
      },
      pageDescriptionTemplate:
        "Chunguza majaribio ya kliniki ambayo yanaweza kufaa kwa utambuzi na historia yako. Tumia hili kuunda orodha fupi ya kujadili na daktari wako.",
      printHeader: {
        title: "Uhamishaji wa Majaribio ya Kliniki wa Polaris",
        subtitle: "Orodha fupi ya majaribio yaliyochaguliwa",
      },
      matching: {
        title: "Injini ya Ulinganishaji wa Majaribio ya Kliniki",
        statusLabels: {
          pending: "Inasubiri",
          queued: "Imepangwa kwenye foleni",
          processing: "Inachakata",
          completed: "Imekamilika",
          failed: "Imeshindwa",
          idle: "Ulinganishaji haujaanza",
        },
        descriptions: {
          recently: "hivi karibuni",
          completed: "Ilimalizika {time}.",
          failed: "Jaribio la mwisho {time} lilishindwa.",
          failedWithError: "Jaribio la mwisho {time} lilishindwa: {error}",
          processing:
            "Ulinganishaji unaendelea—huenda ukachukua dakika chache.",
          queued:
            "Inasubiri foleni kutekeleza ombi la hivi karibuni la ulinganishaji.",
          idle: "Endesha ulinganishaji wa majaribio ya kliniki ili kuzalisha mapendekezo.",
        },
        progressPhases: {
          waiting: "Inaandaa ombi lako la ulinganishaji…",
          searching: "Inatafuta tafiti zinazofaa kwenye ClinicalTrials.gov…",
          analyzing: "Inachambua majaribio {count} kulingana na wasifu wako…",
          saving: "Inakamilisha matokeo…",
          done: "Ulinganishaji umekamilika.",
          error: "Ulinganishaji ulikumbana na hitilafu.",
        },
        matches: {
          singular:
            "{count} jaribio la kliniki limehifadhiwa kutoka uendeshaji wa mwisho.",
          plural:
            "{count} majaribio ya kliniki yamehifadhiwa kutoka uendeshaji wa mwisho.",
          none: "Bado hakuna majaribio ya kliniki yaliyohifadhiwa.",
        },
        updatedLabel: "Imesasishwa {time}",
        assessment: {
          label: "Kiwango cha tathmini",
          descriptionTemplate:
            "Tutakagua kwa kina majaribio ya kliniki {limit} ya kwanza (hadi {max}). {hint}",
          selectAria: "Kiteuzi cha kiwango cha tathmini",
          placeholder: "Chagua kiwango",
          optionTemplate: "Majaribio ya kliniki {count} ya juu",
          hints: {
            fastest: "Haraka zaidi (~15s).",
            balanced: "Uwiano mzuri (~30-45s).",
            deeper: "Ukaguzi wa kina zaidi (~1 min).",
            thorough: "Ukaguzi wa kina sana (~2+ min).",
          },
        },
        buttons: {
          running: "Ulinganishaji unaendelea…",
          rerun: "Endesha tena ulinganishaji",
          start: "Anza ulinganishaji",
        },
        advancedSearch: {
          toggleSimple: "Rahisi",
          toggleAdvanced: "Ya kina",
          title: "Utafutaji wa Kina",
          fields: {
            conditionLabel: "Hali",
            conditionPlaceholder: "mf. melanoma iliyosambaa",
            locationLabel: "Eneo",
            locationPlaceholder: "Jiji/Jimbo/Nchi",
            biomarkersLabel: "Viashiria vya kibiolojia",
            biomarkersPlaceholder: "mf. PD-L1 chanya, TMB ya juu, MSI-H",
            mutationsLabel: "Mabadiliko ya kijeni",
            mutationsPlaceholder: "mf. KRAS G12C, BRAF V600E",
            keywordsLabel: "Maneno ya utafutaji",
            keywordsPlaceholder: "Maneno ya ziada, visawe, maelezo ya hatua…",
            commaSeparatedHint: "Thamani zilizotenganishwa kwa koma",
          },
          therapyFocus: {
            label: "Mkazo wa tiba",
            placeholder: "Otomatiki",
            autoRecommended: "Otomatiki (Inapendekezwa)",
            targeted: "Tiba lengwa",
            immunotherapy: "Tiba ya kinga mwilini",
            cell: "Tiba ya seli",
          },
          strictLocation: {
            ariaLabel: "Eneo kamili",
            label: "Ulinganishaji kamili wa eneo",
          },
        },
        progressLabel: "Maendeleo ya ulinganishaji",
        paymentRequiredToast:
          "Ongeza krediti ili kuendesha ulinganishaji wa majaribio ya kliniki au tathmini.",
      },
      actions: {
        shareSummaryError:
          "Chagua angalau jaribio moja la kliniki ili kuunda muhtasari wa kushiriki.",
        shareSummaryMismatch:
          "Majaribio ya kliniki uliyochagua hayapatikani tena. Sasisha kisha jaribu tena.",
        shareSummaryBuildError:
          "Hatujaweza kuunda muhtasari wako. Tafadhali jaribu tena.",
        insufficientData:
          "Tunahitaji angalau hati moja au ripoti binafsi ili kuendesha ulinganishaji wa majaribio.",
        cloudflareError: "Mazingira ya Cloudflare hayapatikani.",
        startMatchingError:
          "Imeshindwa kuanza ulinganishaji wa majaribio ya kliniki. Tafadhali jaribu tena.",
        currentAssessmentUnavailable:
          "Tathmini za sasa hazipatikani kwa muda. Tafadhali jaribu tena baadaye.",
        trialIdRequired: "Kitambulisho cha jaribio la kliniki kinahitajika",
        nctIdRequired: "NCT ID inahitajika",
        trialNotFound: "Jaribio la kliniki halikupatikana",
        assessError:
          "Imeshindwa kutathmini jaribio la kliniki. Tafadhali jaribu tena.",
        unsupportedAction: "Kitendo kisichotumika.",
      },
      shareSummary: {
        titleTemplate: "Orodha fupi ya majaribio ya kliniki kwa {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Alama ya umuhimu ya kukadiria {score}/100",
        statusTemplate: "Hali: {status}.",
        locationTemplate: "Eneo: {location}.",
        sponsorTemplate: "Mdhamini: {sponsor}.",
        matchedTemplate: "Maelezo ya wasifu yaliyozingatiwa: {criteria}.",
        missingTemplate: "Vigezo visivyojulikana au vinavyokosekana: {items}.",
        footer:
          "Polaris hupanga majaribio kwa makadirio; alama si uwezekano wa ustahiki. Kituo cha jaribio na daktari wako lazima wathibitishe ustahiki kwa vigezo vyote.",
      },
      toasts: {
        assessmentStarted:
          "Tathmini imeanza. Matokeo yataonekana hivi karibuni.",
        matchingStarted:
          "Ulinganishaji wa majaribio ya kliniki umeanza. Tutasasisha matokeo yakishakuwa tayari.",
      },
      payment: {
        creditsRequiredTitle: "Krediti zinahitajika",
        creditsRequiredDesc:
          "Huna krediti za kutosha kuendesha ulinganishaji wa majaribio ya kliniki. Kila uchambuzi hugharimu krediti {credits}.",
        availableCredits: "Krediti {count}{s} zinapatikana",
        freeRunsLeft:
          "Ulinganishaji {runs} wa bure{s_runs} umebaki (Krediti {credits} za bure{s})",
        purchaseButton: "Nunua krediti",
      },
      empty: {
        title: "Kutafuta Majaribio Yako ya Kliniki Yanayolingana",
        description:
          "Polaris inapochambua rekodi zako za afya, majaribio ya kliniki yanayolingana na wasifu wako yataonekana hapa.",
        ctaLabel: "Rudi kwenye hati",
      },
      wizard: {
        eligibility: {
          title: "Kagua Umuhimu",
          description:
            "Kagua tafiti zilizoorodheshwa na maelezo ya wasifu yaliyotumika kuzipanga.",
        },
        filters: {
          title: "Chuja na chagua orodha fupi",
          description:
            "Tumia vichujio kama eneo na hatua ya jaribio la kliniki ili kupunguza orodha.",
        },
        share: {
          title: "Shiriki muhtasari",
          description:
            "Zalisha muhtasari wa kushiriki kwa daktari wako au timu ya watunzaji.",
        },
      },
      hero: {
        title: "Mwongozo wa Ugunduzi wa Majaribio ya Kliniki",
        descriptionTemplate:
          "{name}, matokeo haya yanachanganya mapendekezo ya Polaris na utafiti wa kina. Kagua kwa nini tafiti zimeorodheshwa hapa, angalia vigezo visivyojulikana, tumia vichujio, na uunde muhtasari kwa ajili ya timu yako ya huduma.",
      },
      eligibility: {
        headerTitle: "Majaribio yaliyopangwa kwa umuhimu",
        headerDescriptionTemplate:
          "Polaris ilichambua majaribio ya kliniki {total} na kuyapanga kwa kutumia maelezo yanayopatikana kutoka kwenye wasifu wako wa afya.",
        continueToFilters: "Endelea kwenye vichujio",
        labels: {
          location: "Eneo",
          score: "Alama ya umuhimu ya kukadiria",
          matchedCriteria: "Maelezo ya wasifu yaliyozingatiwa",
          noCriteria: "Hakuna maelezo ya wasifu yaliyorekodiwa",
          nextSteps: "Vigezo visivyojulikana au vinavyokosekana",
          nothingOutstanding:
            "Hakuna vigezo visivyojulikana vilivyorekodiwa; ustahiki kamili bado haujathibitishwa",
          matchedOn: "Ililingana {time}",
        },
        infoTitle: "Polaris haiamui ustahiki wa jaribio",
        infoDescription:
          "Alama ya umuhimu ni makadirio ya kupanga majaribio kwa maelezo yanayopatikana, si uwezekano wa ustahiki. Ni kituo cha jaribio pekee, pamoja na daktari wako, kinachoweza kuthibitisha ustahiki baada ya kukagua vigezo vyote vya kujumuisha na kuondoa.",
        badge: {
          recommendation: "Pendekezo la Polaris",
          research: "Utafiti wa kina",
        },
        statusUnknown: "Hali haijulikani",
      },
      csvHeaders: {
        nctId: "Kitambulisho cha NCT",
        title: "Kichwa",
        phase: "Hatua",
        location: "Mahali",
        decision: "Lebo iliyotolewa na modeli",
        rationale: "Sababu",
        score: "Alama ya umuhimu ya kukadiria (/100)",
      },
      filterBar: {
        country: "Nchi",
        decision: "Uamuzi",
        phase: "Hatua",
        exportSelected: "Hamisha ({count})",
        exportCsv: "Hamisha CSV",
        exportPdf: "Hamisha PDF",
        copySelected: "Nakili yaliyochaguliwa ({count})",
        preparing: "Inaandaa…",
        showingTemplate: "Majaribio ya kliniki {count}",
        all: "Zote",
      },
      grouping: {
        targeted: "Tiba lengwa",
        immunotherapy: "Tiba ya kinga mwilini",
        cell: "Tiba ya seli",
        other: "Majaribio mengine ya kliniki",
        trialCount: "{count} jaribio la kliniki{s}",
      },
      card: {
        selectAria: "Chagua {title}",
        nctPrefix: "NCT",
        score: "Alama ya umuhimu ya kukadiria {score}/100",
        recruiting: "Inapokea washiriki",
        analysis: "Kwa nini utafiti huu umeorodheshwa hapa",
        assessNow: "Tathmini sasa",
        assessing: "Inatathmini…",
        matchedCriteria: "Maelezo ya wasifu yaliyozingatiwa",
        missingInfo: "Vigezo visivyojulikana au vinavyokosekana",
        moreTemplate: "+{count} zaidi",
      },
      filters: {
        headerTitle: "Chuja na chagua orodha fupi",
        subtextTemplate:
          "Inaonyesha {shown} kati ya {total} yanayolingana. Chagua majaribio ya kliniki unayotaka kujumuisha kwenye muhtasari wako wa kushiriki.",
        recruitingFocus:
          "Tunazingatia majaribio ya kliniki {count} yanayopokea washiriki kwa sasa.",
        recruitingDisabled:
          "Inaonyesha hali zote, ikijumuisha majaribio ya kliniki yaliyofungwa.",
        actions: {
          selectAllFiltered: "Chagua yote yaliyochujwa",
          clearSelection: "Futa uteuzi",
          continueToShare: "Endelea kwenye kushiriki",
        },
        groups: {
          location: "Eneo",
          decision: "Uamuzi",
          status: "Hali",
          all: "Zote",
          recruiting: "Inapokea washiriki sasa",
          statusHint:
            "Kichujio cha inapokea washiriki huonyesha kwanza majaribio ya kliniki yanayoandikisha washiriki wapya.",
        },
        card: {
          sourceRecommendation: "Pendekezo",
          sourceResearch: "Utafiti wa kina",
          statusUnknown: "Hali haijulikani",
          phasePrefix: "Hatua {phase}",
          remote: "Kwa mbali",
          scoreLabel: "Alama ya umuhimu ya kukadiria {score}/100",
          lastAssessed: "Ilitathminiwa mwisho {time}",
          origin: "Chanzo: {origin}",
          includeInSummary: "Jumuisha kwenye muhtasari",
          selected: "Imechaguliwa",
          addToSummary: "Ongeza kwenye muhtasari",
        },
        empty:
          "Hakuna majaribio ya kliniki yanayolingana na vichujio vya sasa. Jaribu kupanua vigezo.",
      },
      share: {
        headerTitle: "Muhtasari wa kushiriki",
        headerDescription:
          "Chagua majaribio ya kliniki ya kuangazia na uzalishe muhtasari wa kunakili kwa timu ya watunzaji au watoa huduma.",
        actions: {
          back: "Rudi",
          preparing: "Inaandaa…",
          copySummary: "Nakili muhtasari ({count})",
        },
        info: {
          title: "Kwa nini kushiriki muhtasari huu?",
          description:
            "Muhtasari huu unajumuisha mambo muhimu ya majaribio ya kliniki, alama za umuhimu za kukadiria, vigezo visivyojulikana, na maelezo muhimu kwa ajili ya ukaguzi wa timu ya huduma. Unaweza pia kumpa Msaidizi wa AI wa Polaris ili kupata msaada wa kuandaa maswali.",
          openAssistant: "Fungua eneo la kazi la msaidizi wa AI",
        },
        selectedTrials: "Majaribio ya kliniki yaliyochaguliwa",
        adjustFilters:
          "Rekebisha vichujio ili kuona majaribio ya kliniki unayoweza kujumuisha kwenye muhtasari.",
        summaryPreview: "Hakiki ya muhtasari",
        readyBadge: "Tayari kushirikiwa",
        placeholder:
          'Chagua majaribio ya kliniki kisha uchague "Nakili muhtasari" ili kuzalisha muhtasari wa kushiriki.',
        toasts: {
          copied: "Muhtasari umenakiliwa kwenye ubao wa kunakili.",
          readyTitle: "Muhtasari uko tayari",
          readyDescription:
            "Nakili mwenyewe kutoka kwenye hakiki iliyo hapa chini.",
          selectAtLeastOne:
            "Chagua angalau jaribio moja la kliniki ili kujumuisha.",
        },
      },
      detailModal: {
        title: "Maelezo ya jaribio la kliniki",
        viewOnCtGov: "Tazama kwenye ClinicalTrials.gov",
        close: "Funga",
        sections: {
          overview: "Muhtasari",
          eligibility: "Tathmini ya Umuhimu",
          criteria: "Maelezo ya Wasifu Yaliyozingatiwa",
          missingInfo: "Vigezo Visivyojulikana au Vinavyokosekana",
          whyFit: "Kwa nini utafiti huu umeorodheshwa hapa",
          doubleCheck: "Vigezo vya ustahiki vya kuthibitisha",
          participation: "Mambo ya msingi ya ushiriki",
          nextSteps: "Hatua zinazofuata",
        },
        labels: {
          nctId: "Kitambulisho cha NCT",
          title: "Kichwa",
          status: "Hali",
          phase: "Hatua",
          location: "Eneo",
          sponsor: "Mdhamini",
          decision: "Lebo iliyotolewa na modeli",
          rationale: "Hoja",
          matchLevel: "Umuhimu wa kukadiria",
          score: "Alama ya umuhimu ya kukadiria",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Ililingana tarehe",
          source: "Chanzo",
          origin: "Ililingana kupitia",
          none: "Hakuna",
          notSpecified: "Haijaainishwa",
          matchedCriteria: "Maelezo ya wasifu yaliyozingatiwa",
          therapyFocus: "Mwelekeo wa tiba",
          therapyFocusUnknown: "Mwelekeo wa tiba haujatambuliwa",
          needsClarification: "Vigezo visivyojulikana au vinavyokosekana",
          matchStrength: "Alama ya umuhimu ya kukadiria",
          matchedUnknown: "Muda wa ulinganifu haupatikani",
          criteriaMet: "Imetimizwa",
          criteriaNotMet: "Haijatimizwa",
          criteriaUnclear: "Haijulikani",
          registryUpdated: "Sajili imesasishwa {date}",
          scoreBreakdown: "Mchanganuo wa alama",
        },
        summary: {
          title: "Muhtasari",
          description:
            "Mambo muhimu ya kushiriki na timu yako ya watunzaji au madaktari.",
        },
        buttons: {
          rerun: "Tathmini tena",
          assessing: "Inatathmini…",
        },
        notes: {
          safety:
            "Polaris haiamui ustahiki. Alama ya umuhimu si uwezekano wa ustahiki; kituo cha jaribio na daktari wako lazima wathibitishe ustahiki na uendeshaji kulingana na vigezo kamili.",
          focus:
            "Tunazingatia majaribio ya tiba lengwa, tiba ya kinga mwilini, na tiba ya seli kwanza. Endesha ulinganishaji tena ikiwa rekodi au viashiria vipya vya kibiolojia vinapatikana.",
        },
        fallbacks: {
          rationale:
            "Sababu ya umuhimu itaonekana hapa baada ya Polaris kukagua maelezo ya wasifu yanayopatikana.",
          noMissing:
            "Hakuna vigezo visivyojulikana au vinavyokosekana vilivyorekodiwa. Hii haimaanishi kuwa kila kigezo kimetimizwa; kituo cha jaribio na daktari wako lazima wakague vigezo vyote vya kujumuisha na kutojumuisha.",
        },
        therapyFocus: {
          targeted: "Mwelekeo wa tiba lengwa",
          immunotherapy: "Mwelekeo wa tiba ya kinga mwilini",
          cell: "Mwelekeo wa tiba ya seli",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Utafiti",
      pageTitle: "Utafiti",
      mobileSummary: {
        text: "Tafuta utafiti wa matibabu na upate muhtasari unaotegemea vyanzo kulingana na rekodi zako za afya.",
        nextStep: "Anza utafiti mpya",
      },
      pageDescription:
        "Tafuta utafiti wa matibabu na upate muhtasari unaoungwa mkono na vyanzo kulingana na swali na rekodi zako. Tumia hii unapotaka nukuu za kujadili na timu yako ya huduma.",
      reportModal: {
        userQuestionLabel: "Swali la mtumiaji",
        reportTitle: "Ripoti ya Utafutaji wa Kina ya Polaris",
        reportSubtitle: "Utafutaji wa kina wa fasihi wenye marejeo",
        clinicalQuestionTitle: "Swali la kliniki",
      },
      newSearch: {
        label: "Tuchunguze nini?",
        title: "Anza utafutaji mpya",
        description: "Eleza swali au uamuzi wa kliniki unaochunguza.",
        placeholder:
          "Mfano: Chunguza tiba lengwa na mikakati ya mchanganyiko kwa saratani ya matiti ya metastatiki ER+/HER2- baada ya kuendelea kwa ugonjwa chini ya CDK4/6.",
        button: "Anza utafiti",
        buttonLoading: "Inaanzisha utafiti…",
        helper:
          "Tutaendesha mtiririko wa AI + Utafutaji wa Google wa mizunguko 3: anza kwa upana, chunguza kwa kina dalili zenye matumaini, kisha thibitisha kwa masomo ya visa na majaribio.",
        suggestionsLabel: "Unahitaji wazo?",
        suggestions: [
          "Ni chaguo gani za hivi karibuni za matibabu kwa aina na hatua ya saratani yangu?",
          "Linganisha madhara na ufanisi wa njia mbadala za matibabu yangu ya sasa.",
          "Matokeo ya viashiria vyangu vya kibiolojia yanamaanisha nini kwa chaguo zangu za matibabu?",
          "Chunguza chaguo za tiba ya kinga mwilini zinazopatikana kwa hali yangu.",
        ],
        placeholderTitle: "Anzisha Utafutaji wako wa Kina wa kwanza",
        placeholderDescription:
          "Tuambie tutafiti nini na tutaendesha mtiririko wa mizunguko 3 wa AI + Utafutaji wa Google kwa ajili yako.",
        badges: {
          geminiWithSearch: "AI + Utafutaji wa Google",
          rounds: "Mizunguko: 3",
          references:
            "Marejeo: marejeo ya ndani ya maandishi + vyanzo vilivyochaguliwa",
        },
        toastSuccess:
          "Utafiti umewekwa kwenye foleni. Tutakujulisha utakapokamilika.",
        toastError: "Imeshindwa kuanzisha utafiti. Tafadhali jaribu tena.",
        paymentRequiredToast: "Ongeza krediti ili kuanza utafutaji wa kina.",
      },
      previousSearches: {
        title: "Utafutaji uliopita",
        description:
          "Chagua ripoti ili kuona matokeo kamili, mchanganuo wa mizunguko, na marejeo.",
        empty: "Bado hakuna utafutaji. Anza Utafutaji wa Kina hapo juu.",
        filterPlaceholder:
          "Chuja kwa utambuzi, kiashiria cha kibiolojia, au matibabu",
        clearFilter: "Futa",
        noMatches: "Hakuna utafutaji unaolingana na kichujio chako.",
        placeholderTitle: "Chagua ripoti ili kuona matokeo",
        placeholderDescription:
          "Tumia paneli ya kushoto kufungua ripoti tena au kuunda swali jipya.",
        viewLatest: "Tazama ripoti ya hivi karibuni",
      },
      errors: {
        queryTooShort: "Tuambie tutafiti nini (angalau herufi 8).",
        insufficientData:
          "Tunahitaji angalau hati moja au ripoti binafsi ili kuendesha utafutaji wa kina.",
        unknownAction: "Kitendo kisichojulikana",
        roundSummaryFallback: "Imeshindwa kuzalisha muhtasari wa mzunguko huu.",
      },
      apiErrors: {
        reportIdRequired: "Kitambulisho cha ripoti kinahitajika",
        patientIdRequired: "Kitambulisho cha mgonjwa kinahitajika",
        reportNotFound: "Ripoti haikupatikana",
      },
      credits: {
        title: "Krediti zinahitajika",
        description:
          "Huna krediti za kutosha kuendesha utafutaji wa kina. Kila uchambuzi hugharimu krediti {credits}.",
        available: "Krediti {count}{s} zinapatikana",
        freeTrial:
          "Utafutaji {runs} wa bure{s_runs} umebaki (Krediti {credits} za bure{s_credits})",
        purchase: "Nunua krediti",
      },
      reportViewer: {
        disclaimer:
          "Utafutaji wa Kina kwa sasa huendesha mizunguko mitatu ya utafiti kiotomatiki. Matokeo si mbadala wa ushauri wa matibabu.",
        tabs: {
          answer: "Jibu",
          sources: "Vyanzo",
          details: "Maelezo",
        },
        actions: {
          copy: "Nakili",
          print: "Chapisha",
        },
        toasts: {
          copied: "Ripoti imenakiliwa kwenye ubao wa kunakili.",
          copyFailed: "Imeshindwa kunakili ripoti.",
        },
        helpers: {
          queued:
            "Utafutaji wako wa kina uko kwenye foleni na utaanza hivi karibuni…",
          processing:
            "Inatafiti na kuchambua vyanzo. Huenda ikachukua dakika chache…",
          failed:
            "Hitilafu imetokea wakati wa utafutaji. Tafadhali jaribu tena.",
          groundingUnavailable:
            "Vyanzo vya utafiti havikuweza kuthibitishwa baada ya majaribio kadhaa. Hakuna krediti zilizotumika. Anza utafutaji mpya ili ujaribu tena.",
          evidenceValidationFailed:
            "Ushahidi wa utafiti haukuweza kuthibitishwa kwa usalama baada ya majaribio kadhaa. Hakuna krediti zilizotumika. Anza utafutaji mpya ili ujaribu tena.",
        },
        emptyTitle: "Ripoti ya Utafutaji wa Kina",
        emptyDescription: "Chagua utafutaji uliopita ili kukagua matokeo.",
        emptyHelper:
          "Anza utafutaji mpya wa kina ili kuzalisha ripoti mahususi ya utafiti yenye nukuu za ndani ya maandishi.",
        headerTitle: "Utafutaji wa Kina wa AI",
        answer: {
          keySourcesTitle: "Vyanzo muhimu",
          keySourcesDescription:
            "Vyanzo vichache vinavyounga mkono muhtasari huu.",
          viewAllSources: "Tazama vyanzo vyote",
        },
        status: {
          completed: "Imekamilika",
          failed: "Imeshindwa",
          researching: "Inatafiti",
          queued: "Imepangwa kwenye foleni",
          round1: "Mzunguko 1: Upekuzi wa mazingira (mpana)",
          round2: "Mzunguko 2: Uchunguzi wa kina",
          round3: "Mzunguko 3: Uthibitishaji",
          generating: "Inazalisha ripoti ya mwisho…",
        },
        progressLabel: "Maendeleo ya mizunguko",
        patientContext: {
          title: "Muktadha wa mgonjwa",
          description:
            "Muhtasari + viashiria vya kibiolojia vilivyoshirikiwa na mfanyakazi wa utafiti.",
          contextTitle: "Muhtasari wa muktadha",
          contextEmpty: "Hakuna muhtasari wa muktadha unaopatikana.",
          biomarkerTitle: "Muhtasari wa viashiria vya kibiolojia",
          biomarkerEmpty:
            "Hakuna data ya viashiria vya kibiolojia iliyotolewa.",
        },
        rounds: {
          title: "Mizunguko ya utafiti",
          description:
            "Kila mzunguko hujenga juu ya uliotangulia ili kuleta ushahidi wa ubora zaidi.",
          awaitingFirst: "Inasubiri matokeo ya mzunguko wa kwanza…",
          queuedTemplate: "Mizunguko {count} bado iko kwenye foleni.",
          badgeTemplate: "Mzunguko {n}",
          inProgress: "Inaendelea",
          toggleDetails: "Onyesha/ficha maelezo ya mzunguko",
          queryPrefix: "Swali:",
          keyFindings: "Matokeo muhimu",
          recommendationsTitle: "Hatua zinazopendekezwa",
        },
        details: {
          technicalTitle: "Maelezo ya kiufundi",
          technicalDescription:
            "Matokeo ghafi kutoka kila mzunguko wa utafiti (yanaweza kuwa marefu).",
          showTechnicalDetails: "Onyesha maelezo ya kiufundi",
          hideTechnicalDetails: "Ficha maelezo ya kiufundi",
        },
        mainReport: {
          title: "Ripoti kuu",
          description: "",
          pending:
            "Ripoti ya mwisho itaonekana mara mizunguko yote itakapokamilika.",
        },
        references: {
          title: "Marejeo",
          description:
            "Marejeo ndani ya maandishi huonyesha orodha ya vyanzo hapa chini.",
        },
      },
      reportCard: {
        status: {
          queued: "Imepangwa kwenye foleni",
          processing: "Inachakata",
          completed: "Imekamilika",
          failed: "Imeshindwa",
        },
        inProgress: "Inaendelea",
        citationsLabel: "marejeo",
        readyLabel: "Ripoti iko tayari",
        roundProgressTemplate: "Maendeleo ya mzunguko {done} / {total}",
      },
      citations: {
        empty:
          "Marejeo yataonekana hapa mara angalau mzunguko mmoja utakapokamilika.",
        viewSource: "Tazama chanzo",
        publishedPrefix: "Imechapishwa ",
        accessedPrefix: "Imefikiwa ",
      },
    },
    molecularTumorBoard: {
      breadcrumb: "Msaada wa ripoti ya jenomiki",
      pageTitle: "Msaada wa ripoti ya jenomiki",
      mobileSummary: {
        text: "Pata muhtasari ulio wazi zaidi wa ripoti zako za patholojia na jenomiki ili kukusaidia kujiandaa kwa ziara yako ijayo.",
        nextStep: "Tengeneza ripoti",
      },
      title: "Msaada wa ripoti ya jenomiki",
      description:
        "Pata muhtasari ulio wazi zaidi wa ripoti zako za patholojia na jenomiki. Tumia hili unapokagua matokeo au kuandaa maswali kwa timu yako ya huduma.",
      printHeader: {
        title: "Ripoti ya Kamati ya Uvimbe ya Molekuli ya Polaris",
        subtitle: "Tafsiri ya onkolojia sahihi ya patholojia na jenomiki",
      },
      actions: {
        generate: "Zalisha ripoti",
        refresh: "Sasisha hali",
        openDocuments: "Fungua hati",
        recheckSources: "Kagua tena ripoti",
        creditCost: "Hutumia krediti {credits} kwa kila ripoti.",
        copy: "Nakili ripoti",
        retry: "Jaribu tena",
        print: "Chapisha ripoti",
      },
      requirements: {
        pathology: "Ripoti ya patholojia",
        genomics: "Ripoti ya jenomiki/mabadiliko ya kijeni",
        found: "Imepatikana",
        missing: "Haipo",
        updatedLabel: "Imesasishwa",
        missingPathology:
          "Pakia ripoti ya patholojia (au weka aina ya hati ijumuishe “pathology”).",
        missingGenomics:
          "Pakia ripoti ya jenomiki/mabadiliko ya kijeni (au weka aina ya hati ijumuishe “genomic”, “mutation”, au “NGS”).",
        hint: "Kidokezo: Ikiwa ripoti zimepakiwa lakini hazitambuliki, fungua maelezo ya hati (Hati → Vitendo → Tazama maelezo) kisha sasisha kichwa au aina ya hati ijumuishe “pathology” na “genomic”.",
      },
      sections: {
        executive: "Muhtasari Mkuu wa Kliniki",
        variants: "Uchambuzi wa mabadiliko ya kijeni na umuhimu wa kibaolojia",
        pathway: "Uchambuzi wa njia za kibiolojia",
        therapeutic: "Maana ya Matibabu",
        immunotherapy: "Tathmini ya tiba ya kinga mwilini",
        cellTherapy: "Tathmini ya tiba ya seli",
        hereditary: "Hatari ya Saratani ya Kurithi",
        references: "Marejeo",
        patientBottomLine: "Hitimisho kwa lugha rahisi",
        caseFacts: "Tulichosoma kwenye ripoti zako (ukweli tu)",
        keyTakeaways: "Mambo Muhimu (Yaliyo muhimu zaidi sasa)",
        variantInterpretation:
          "Tafsiri ya Kila Mabadiliko ya Kijeni (Kwa Kila Badiliko)",
        trials: "Majaribio ya kliniki",
        nextSteps:
          "Hatua Zinazopendekezwa Zinazofuata + Maswali kwa Timu Yako ya Huduma",
        uncertainty: "Data inayokosekana / kutokuwa na uhakika",
      },
      sectionsShort: {
        executive: "Muhtasari",
        variants: "Mabadiliko",
        pathway: "Njia",
        therapeutic: "Tiba",
        immunotherapy: "Tiba ya kinga",
        cellTherapy: "Tiba ya seli",
        hereditary: "Kurithi",
        references: "Marejeo",
        patientBottomLine: "Hitimisho",
        caseFacts: "Ukweli",
        keyTakeaways: "Muhimu",
        variantInterpretation: "Maelezo ya mabadiliko",
        trials: "Majaribio",
        nextSteps: "Hatua",
        uncertainty: "Kutokuwa na uhakika",
      },
      patientOverview: {
        backToOverview: "Rudi kwenye muhtasari",
        disclaimerTitle: "Muhimu",
        disclaimerDescription:
          "Ripoti hii ni ya taarifa na huenda isiwe kamili. Tafadhali thibitisha maelezo katika ripoti zako za asili na uyajadili na timu yako ya huduma.",
        summaryTitle: "Kwa maneno rahisi",
        summaryDescription:
          "Muhtasari mfupi unaotokana na ripoti zako za patholojia na jenomiki.",
        summaryEmpty:
          "Hatukupata sehemu ya muhtasari mfupi katika ripoti hii. Fungua ripoti kamili kukagua maelezo.",
        factsTitle: "Tulichosoma kwenye ripoti zako",
        factsDescription:
          "Matokeo yaliyotolewa moja kwa moja kutoka maandishi ya patholojia/jenomiki uliyopakia.",
        factsEmpty:
          'Hakuna sehemu ya "ukweli tu" iliyopatikana. Fungua ripoti kamili kukagua maelezo.',
        keyTakeawaysTitle: "Kilicho muhimu zaidi sasa",
        keyTakeawaysDescription:
          "Matokeo yenye athari kubwa ya kujadili kwenye miadi yako ijayo ya onkolojia.",
        keyTakeawaysEmpty:
          "Hakuna sehemu ya mambo muhimu iliyopatikana. Fungua ripoti kamili kukagua maelezo.",
        variantsTitle: "Mabadiliko muhimu ya jeni yaliyotajwa",
        variantsDescription:
          "Ikiwa kuna jambo lolote linaonekana si sahihi, tegemea ripoti ya asili ya jenomiki (OCR inaweza kuwa na makosa).",
        variantsEmpty:
          "Fungua ripoti kamili ili kuona uchambuzi kamili wa jeni/mabadiliko ya kijeni.",
        openVariantDetails: "Fungua maelezo ya jeni/mabadiliko ya kijeni",
        nextStepsTitle: "Hatua zinazofuata",
        nextStepsDescription:
          "Mawazo machache ya kukusaidia kutumia ripoti hii kwa usalama.",
        nextSteps: [
          "Leta ripoti hii kwenye miadi yako ijayo (au ishiriki na mzunguko wako wa huduma).",
          "Uliza ni mabadiliko gani ya jeni yana umuhimu zaidi sasa, na kama kuna ambayo hayana uhakika.",
          "Uliza kuhusu tiba lengwa, tiba ya kinga mwilini, na majaribio ya kliniki ambayo yanaweza kufaa hali yako.",
          "Uliza kama ushauri wa kinasaba unapendekezwa kwako au kwa familia yako.",
        ],
        uncertaintyTitle: "Kisicho na uhakika au kinachokosekana",
        uncertaintyDescription:
          "Mapengo ya data au utata unaoweza kubadilisha tafsiri.",
        uncertaintyEmpty:
          "Hakuna sehemu ya kutokuwa na uhakika iliyopatikana. Fungua ripoti kamili kukagua maelezo.",
        openReferences: "Tazama marejeo",
        openClinicalDetails: "Tazama ripoti kamili",
        questionsTitle: "Maswali ya kuuliza",
        questionsDescription:
          "Tumia haya kuongoza mazungumzo na timu yako ya huduma.",
        questions: [
          "Ni matokeo yapi muhimu zaidi kwa maamuzi yangu ya matibabu?",
          "Je, kuna matokeo yoyote yasiyo na uhakika au yanayokosekana kulingana na ripoti zangu?",
          "Je, matokeo yoyote yanaonyesha tiba lengwa au jaribio la kliniki ambalo napaswa kuuliza?",
          "Je, tiba ya kinga mwilini ina uwezekano wa kusaidia katika hali yangu, na kwa nini?",
          "Je, napaswa kuzingatia ushauri wa vinasaba kwa hatari ya saratani ya kurithi?",
        ],
      },
      history: {
        title: "Historia",
        description: "Fungua tena tafsiri za awali za patholojia ya molekuli.",
        empty: "Bado hakuna tafsiri za patholojia ya molekuli.",
        runLabel: "Mzunguko",
        reportReadyLabel: "Ripoti iko tayari",
        runNumberTemplate: "Mzunguko #{id}",
      },
      viewer: {
        title: "Ripoti",
        description:
          "Sasisha ili kupata hali ya hivi karibuni ya uchambuzi wa molekuli.",
        documentsLabel: "hati",
        empty: "Chagua mzunguko ili kuona hali na matokeo.",
        emptyDescription:
          "Chagua mzunguko kutoka kwenye historia au anza uchambuzi mpya ili kuona matokeo hapa.",
        runCreated: "Imeundwa",
        deepResearchAgent: "AI ya Kamati ya Uvimbe ya Molekuli",
        processingHint:
          "Uchambuzi wa molekuli unaendelea. Sasisha baada ya muda mfupi kupata ripoti.",
        queuedHint:
          "Imepangwa kwenye foleni. Sasisha hivi karibuni kuangalia maendeleo.",
        failedHint:
          "Kazi ya uchambuzi imeshindwa. Unaweza kuendesha tena baada ya kuthibitisha ripoti zako.",
        emptyReportHint:
          "Bado hakuna ripoti inayopatikana. Sasisha ili kuangalia kama imekamilika.",
        references: {
          openSource: "Fungua chanzo",
          empty:
            "Haikuweza kuchanganua marejeo yenye namba kiotomatiki. Markdown ghafi ya marejeo imeonyeshwa hapa chini.",
        },
      },
      status: {
        queued: "Imepangwa kwenye foleni",
        processing: "Inatafiti",
        completed: "Imekamilika",
        failed: "Imeshindwa",
      },
      errors: {
        unknown_intent: "Kitendo kisichojulikana.",
        missing_sources:
          "Tafadhali pakia ripoti ya patholojia na ripoti ya jenomiki/mabadiliko ya kijeni.",
        task_id_required: "Kitambulisho cha kazi kinahitajika.",
        payment_required: "Ongeza krediti ili kuzalisha ripoti.",
        unknown_error: "Hitilafu isiyojulikana imetokea.",
      },
      toasts: {
        started: "Tafsiri ya Patholojia ya Molekuli imeanza.",
        refreshed: "Hali imesasishwa.",
        alreadyLatest:
          "Ripoti ya hivi karibuni tayari inalingana na pembejeo za sasa.",
        failed: "Hitilafu imetokea. Tafadhali jaribu tena.",
        paymentRequired:
          "Ongeza krediti ili kuzalisha ripoti. Uchambuzi huu hutumia krediti {credits}.",
        copied: "Ripoti imenakiliwa kwenye ubao wa kunakili.",
      },
    },
    guidelines: {
      versionTemplate: "Toleo {version}",
      versionWithDateTemplate: "Toleo {version} ({date})",
      printHeader: {
        title: "Ripoti ya Uchambuzi wa Miongozo ya Polaris",
        subtitle:
          "Uchambuzi wa ufuasi wa mwongozo wa matibabu unaolingana na NCCN",
      },
      markdown: {
        executiveSummary: "Muhtasari wa utendaji",
        diagnosis: "Utambuzi",
        oneLineSummary: "Muhtasari wa mstari mmoja",
        tnmStaging: "Uainishaji wa TNM",
        molecularProfile: "Wasifu wa molekuli",
        criticalDataGaps: "Mapengo muhimu ya data",
        treatmentStrategy: "Mkakati wa matibabu",
        treatmentPaths: "Njia za matibabu",
        suggestedTimeline: "Ratiba inayopendekezwa",
        clinicalTrialKeywords: "Maneno muhimu ya majaribio ya kliniki",
        toxicitySafety: "Usimamizi wa sumu na usalama",
        sideEffectMatrix: "Jedwali la madhara",
        prehabilitationPlan:
          "Mpango wa maandalizi kabla ya matibabu (prehabilitation)",
        holisticCare: "Huduma kamilifu",
        nutritionStrategy: "Mkakati wa lishe",
        supplementInteractions: "Mwingiliano wa virutubisho",
        psychosocial: "Usaidizi wa kisaikolojia na kijamii",
        labels: {
          tumor: "Uvimbe",
          nodes: "Tezi",
          metastasis: "Uenezaji",
          clinicalStage: "Hatua ya kliniki",
          stageExplanation: "Maelezo ya hatua",
          visualImplication: "Maana ya mwonekano",
          prognosticImplication: "Maana ya utabiri",
          urgency: "Uharaka",
          mechanism: "Mfumo wa utendaji",
          protocol: "Itifaki",
          contraindications: "Onyo la kutotumika",
          estimatedDuration: "Muda unaokadiriwa",
          description: "Maelezo",
          phase: "Hatua",
          keywords: "Maneno muhimu",
          acute: "Papo hapo",
          cumulative: "Mkusanyiko",
          longTerm: "Muda mrefu",
          timing: "Muda",
          rationale: "Sababu",
          dietaryApproach: "Mbinu ya lishe",
          recommendations: "Mapendekezo",
          biomarker: "Kiashiria cha kibiolojia",
          result: "Matokeo",
          type: "Aina",
          significance: "Umuhimu",
          interaction: "Mwingiliano",
          missingTest: "Kipimo kinachokosekana",
          heritableRiskAnalysis: "Uchambuzi wa hatari ya kurithi",
          familialPattern: "Mfumo wa kifamilia",
          caregiverGuidance: "Mwongozo kwa mtunzaji",
          context: "Muktadha",
          doctorDiscussionGuide: "Mwongozo wa majadiliano na daktari",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "Muhtasari wa utambuzi",
          },
          tnm: {
            title: "Uchambuzi wa kina wa uainishaji wa TNM",
            tumor: "T - Uvimbe",
            visualImplication: "Maana ya mwonekano:",
            nodes: "N - Tezi za limfu",
            prognosticImplication: "Maana ya utabiri:",
            metastasis: "M - Uenezaji (metastasis)",
            clinicalStage: "Kundi la hatua ya kliniki",
            notAvailable: "Taarifa za uainishaji wa TNM hazipatikani",
            notAvailableDesc:
              "Maelezo ya hatua hayakupatikana kwenye rekodi zako za matibabu. Tafadhali jadili na daktari wako wa saratani ili kupata taarifa kamili za hatua.",
          },
          molecular: {
            title: "Wasifu wa Molekuli na Kibiolojia (Alama ya 'Vidole')",
            understanding: "Kuelewa viashiria vya kibiolojia:",
            prognosticLabel: "Alama za utabiri:",
            prognosticDesc: "Huonyesha ugonjwa ni mkali kwa kiasi gani",
            predictiveLabel: "Alama za utabiri wa mwitikio:",
            predictiveDesc: "Huonyesha dawa zipi zitafanya kazi vizuri",
            bothLabel: "Zote mbili:",
            bothDesc:
              "Alama zenye thamani ya utabiri na utabiri wa mwitikio kwa pamoja",
          },
          gaps: {
            title: "Mapengo muhimu ya data (hatua inahitajika)",
            nextSteps: "Hatua zinazofuata:",
            requestTests:
              "Omba vipimo hivi mara moja kutoka kwa daktari wako wa saratani. Vipimo hivi vinahitajika na miongozo ya NCCN kwa upangaji bora wa matibabu.",
          },
        },
        doctorQuestions: {
          title: "Mwongozo wa Majadiliano na Daktari",
          howToUse: {
            title: "Jinsi ya kutumia mwongozo huu:",
            description:
              "Maswali haya yameboreshwa kwa hali yako mahususi ya matibabu na yamekusudiwa kukusaidia kuwa na mazungumzo yenye tija na daktari wako wa saratani. Unaweza kuyanakili kwenye madokezo yako au kuchapisha ukurasa huu na kuubeba kwenye miadi yako.",
          },
          copyAll: "Nakili maswali yote",
          critical: {
            title: "Maswali ya muhimu sana",
            description:
              "Maswali haya yanahusu vipengele vya haraka au muhimu vinavyopaswa kujadiliwa haraka iwezekanavyo.",
          },
          important: {
            title: "Maswali muhimu",
            description:
              "Maswali haya yatasaidia kufafanua maamuzi muhimu ya matibabu na kuboresha mpango wako wa utunzaji.",
          },
          helpful: {
            title: "Maswali ya kusaidia",
            description:
              "Maswali haya yanaweza kutoa maarifa ya ziada na kukusaidia kuelewa hali yako na matibabu vizuri zaidi.",
          },
          noQuestions:
            "Hakuna maswali maalum yaliyotambuliwa. Tafadhali jadili mpango wako wa matibabu na wasiwasi wowote na daktari wako wa saratani.",
          whyMatters: "Kwa nini hili ni muhimu:",
          copied: "Imenakiliwa!",
          copy: "Nakili",
          toasts: {
            questionCopied: "Swali limenakiliwa kwenye ubao wa kunakili",
            allCopied: "Maswali yote yamenakiliwa kwenye ubao wa kunakili",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Inafuata",
            partiallyCompliant: "Inafuata kwa sehemu",
            needsOptimization: "Inahitaji kuboreshwa",
            criticalGaps: "Mapengo muhimu",
          },
          overallAssessment: {
            title: "Tathmini ya jumla",
            statusLabel: "Hali ya ufuasi wa NCCN:",
            scoreLabel: "Alama ya ufuasi:",
            scoreVisualization: "Uwasilishaji wa alama:",
          },
          summary: {
            title: "Muhtasari wa utendaji",
          },
          insights: {
            title: "Yaliyomo kwenye ripoti hii",
            diagnosis: {
              title: "Utambuzi sahihi",
              description:
                "Uainishaji wa TNM, wasifu wa molekuli, na mapengo ya data yaliyotambuliwa",
            },
            treatment: {
              title: "Mkakati wa matibabu",
              description:
                "Chaguo za matibabu zinazotegemea ushahidi, ratiba, na majaribio ya kliniki",
            },
            toxicity: {
              title: "Usimamizi wa sumu",
              description:
                "Wasifu wa madhara na hatua za maandalizi kabla ya matibabu",
            },
            holistic: {
              title: "Huduma kamilifu",
              description:
                "Mikakati ya lishe, mwingiliano wa virutubisho, na masuala ya familia",
            },
            questions: {
              title: "Maswali kwa daktari",
              description:
                "Maswali yaliyopangwa kwa kipaumbele kulingana na hali yako",
            },
            trials: {
              title: "Majaribio ya kliniki",
              keyword: "neno muhimu la ulinganishaji wa majaribio",
              keywordSingular: "neno la ulinganishaji wa majaribio",
              keywordPlural: "maneno ya ulinganishaji wa majaribio",
              identified: "imetambuliwa",
            },
          },
          disclaimer: {
            title: "📋 Ripoti hii imeundwa ili kukuwezesha",
            description:
              "Uchanganuzi huu wa kina umekusudiwa kukusaidia kuelewa utambuzi wako na chaguo za matibabu kwa undani. Si mbadala wa ushauri wa kitaalamu wa matibabu. Daima jadili yaliyomo kwenye ripoti hii na timu yako ya onkolojia kabla ya kufanya maamuzi yoyote ya matibabu.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Inaelekea kuwa ya kifamilia (ya kurithi)",
            possiblyFamilial: "Inaweza kuwa ya kifamilia",
            likelySporadic: "Inaelekea kujitokeza yenyewe (isiyo ya kurithi)",
          },
          nutritional: {
            title: "Usahihi wa lishe",
            dietaryApproach: "Mkakati wa lishe:",
            specificRecommendations: "Mapendekezo mahususi:",
            supplementInteractions: "Mwingiliano wa virutubisho:",
            important: "Muhimu:",
            supplementWarning:
              "Baadhi ya virutubisho vinaweza kuingiliana na matibabu yako. Kagua orodha hii na daktari wako wa saratani kabla ya kutumia virutubisho, mimea, au vitamini.",
            notAvailable: "Taarifa za mkakati wa lishe hazipatikani",
            table: {
              supplement: "Kirutubisho",
              interaction: "Mwingiliano",
              recommendation: "Pendekezo",
            },
          },
          psychosocial: {
            title: "Masuala ya kisaikolojia na familia",
            heritableRisk: "Uchanganuzi wa hatari ya kurithiwa:",
            geneticCounseling: "Ushauri wa kijeni unapendekezwa:",
            geneticCounselingDesc:
              "Kulingana na uchambuzi, unaweza kufaidika na ushauri wa kijeni na vipimo. Hii inaweza kusaidia kutambua sindromu za saratani za kurithi (kama Lynch syndrome au mabadiliko ya jeni ya BRCA) ambazo zinaweza kuathiri maamuzi ya matibabu na mapendekezo ya uchunguzi kwa wanafamilia.",
            caregiver: "Kwa watunzaji wako:",
          },
        },
        toxicity: {
          matrix: {
            title: "Jedwali binafsi la madhara",
            understanding: "Kuelewa madhara:",
            acuteLabel: "Ya haraka/mara moja:",
            acuteDesc:
              "Madhara yanayotokea wakati wa matibabu au muda mfupi baada yake (mf. kichefuchefu, athari za uingizaji dawa mwilini)",
            cumulativeLabel: "Yanayokusanyika:",
            cumulativeDesc:
              "Madhara yanayoongezeka au kukusanyika kwa muda kwa dozi za kurudia (mf. uharibifu wa neva (neuropathy), uchovu, upungufu wa damu)",
            longTermLabel: "Ya muda mrefu/ya kuchelewa:",
            longTermDesc:
              "Madhara yanayoweza kuonekana miezi au miaka baada ya matibabu (mf. sumu ya moyo, saratani ya pili)",
            importantNote: "Dokezo muhimu:",
            importantNoteDesc:
              "Madhara haya yamehusishwa na dawa maalum kwenye mpango wako wa matibabu uliopendekezwa. Sio wagonjwa wote hupata madhara yote. Timu yako ya matibabu itakufuatilia kwa karibu na kutoa usaidizi wa kudhibiti madhara yatakayotokea.",
          },
          prehab: {
            title: "Mpango wa maandalizi kabla ya matibabu",
            preparing: "Kujiandaa kwa matibabu:",
            preparingDesc:
              "Hatua hizi zinapaswa kuchukuliwa kabla ya matibabu kuanza ili kupunguza hatari na kuboresha utayari wa mwili wako kwa tiba. Jadili kila kipengee na timu yako ya utunzaji.",
            notAvailable:
              "Hakuna mapendekezo mahususi ya maandalizi yaliyotambuliwa kwa sasa.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Mti wa maamuzi ya matibabu",
            understanding: "Kuelewa njia za matibabu:",
            understandingDesc:
              "Miongozo ya NCCN hutoa mbinu kadhaa za matibabu. Kila njia hapa chini ni mkakati halali wa matibabu wenye vizingatio tofauti. Jadili na daktari wako wa saratani ni njia ipi bora kwa hali yako.",
            notAvailable:
              "Mti wa maamuzi ya matibabu haupatikani. Tafadhali jadili chaguo za matibabu na daktari wako wa saratani.",
          },
          timeline: {
            title: "Ratiba ya matibabu",
            phases: "Awamu za matibabu:",
            phasesDesc:
              "Ratiba hii inaonyesha mpangilio unaotarajiwa wa utunzaji na muda unaokadiriwa kwa kila awamu. Ratiba halisi inaweza kutofautiana kulingana na mwitikio wako wa matibabu na madhara.",
            notAvailable: "Ratiba ya matibabu haipatikani",
          },
          trials: {
            title: "Ulinganishaji wa majaribio ya kliniki",
            howToFind: "Jinsi ya kupata majaribio yanayofaa:",
            howToFindDescPrefix: "Tumia maneno haya kutafuta ",
            howToFindDescSuffix:
              "au muulize daktari wako wa saratani kuhusu majaribio yanayolingana na mabadiliko yako maalum ya kijeni.",
            keywords: "Maneno ya utafutaji:",
          },
        },
        utils: {
          priority: {
            critical: "Muhimu sana",
            important: "Muhimu",
            helpful: "Inasaidia",
            unknown: "Umuhimu haujulikani",
          },
          urgency: {
            immediate: "Mara moja",
            high: "Juu",
            moderate: "Wastani",
            unknown: "Uharaka haujulikani",
          },
          markerType: {
            prognostic: "Ya utabiri",
            predictive: "Ya mwitikio",
            both: "Zote mbili",
            unknown: "Alama haijulikani",
          },
          biomarkerTable: {
            empty: "Hakuna alama za molekuli zilizotambuliwa",
            biomarker: "Kihashiria cha kibiolojia",
            result: "Matokeo",
            significance: "Umuhimu wa kliniki",
          },
          timeline: {
            notAvailable: "Ratiba ya matibabu haipatikani",
          },
          treatmentPath: {
            protocol: "Protokali:",
            mechanism: "Utaratibu:",
            evidence: "Kiwango cha ushahidi:",
            contraindications: "Maonyo ya vikwazo",
          },
          sideEffectMatrix: {
            empty: "Hakuna taarifa za madhara zinazopatikana",
            drug: "Dawa",
            acute: "Ya haraka (mara moja)",
            cumulative: "Yanayokusanyika (kwa muda)",
            longTerm: "Ya muda mrefu/ya kuchelewa",
          },
          prehab: {
            empty: "Hakuna mapendekezo ya maandalizi yanayopatikana",
            timing: "Muda:",
          },
        },
      },
      common: {
        unknown: "Haijulikani",
      },
      breadcrumb: "Mwongozo wa utunzaji",
      pageTitle: "Mwongozo wa utunzaji",
      mobileSummary: {
        text: "Uchambuzi unaoendeshwa na AI wa rekodi zako dhidi ya miongozo ya kawaida ya huduma ili kutambua njia za kuboresha.",
        nextStep: "Endesha uchambuzi",
      },
      pageDescription:
        "Linganisha rekodi zako na mwongozo wa kawaida wa utunzaji (kama NCCN) na upate maswali ya kumuuliza daktari wako. Tumia hii unapojiandaa kwa miadi au kupitia mpango wako.",
      empty: {
        title: "Uchambuzi wa tafsiri ya mwongozo unaendelea",
        description:
          "Tunalinganisha tiba zilizorekodiwa dhidi ya njia za NCCN mara hati mpya zinapomaliza kuchakatwa. Kupakia rekodi zaidi huboresha kadi za alama.",
        cta: "Fungua hati",
      },
      secondOpinion: {
        title: "Maoni ya pili ya AI",
        form: {
          placeholder: "Swali au wasiwasi maalum?",
          generate: "Zalisha ripoti",
          generating: "Inazalisha ripoti…",
        },
        toasts: {
          draftedTitle: "Ripoti imeandaliwa",
          draftedDescription: "Mtazamo wa kliniki umeongezwa.",
          errorTitle: "Hitilafu",
          errorDescription: "Tafadhali jaribu tena.",
        },
        display: {
          draftedAtTemplate: "Imeandaliwa {time}",
          recently: "hivi sasa",
          clinicianOverview: "Muhtasari wa daktari",
          keyFindings: "Matokeo muhimu",
          concerns: "Wasiwasi",
          recommendedActions: "Hatua zinazopendekezwa",
          questionsForOncologist: "Maswali kwa daktari wako wa saratani",
          promptedWithPrefix: "Swali lako:",
        },
      },
      header: {
        badgePending: "maarifa yanasubiri",
        updated: "Imesasishwa {time}",
        ringAverageLabel: "Wastani wa ulinganifu",
        ringAverageCaption: "Wastani kwa yote: {avg}/100",
        aligned: "inalingana",
        partial: "maendeleo kwa sehemu",
        needsAttention: "inahitaji uangalizi",
      },
      howItWorks: {
        title: "Jinsi uchambuzi huu unavyofanya kazi",
        description:
          "Tunalinganisha matibabu, vihashiria vya kibayolojia, na mipango ya ufuatiliaji iliyorekodiwa dhidi ya njia ya kliniki iliyoanzishwa kwa hali yako. Kadi za alama huonyesha kilicho sawa, kilichokamilika kwa sehemu, na maeneo ya mwongozo yanayoweza kuhitaji majadiliano na daktari wako.",
        badges: {
          nccn: "Imerejelewa NCCN",
          sourced: "Chanzo cha hati",
          readyToShare: "Tayari kushirikiwa",
        },
        actions: {
          askAssistant: "Muulize msaidizi wa AI",
          askAssistantToastTitle: "Msaidizi wa AI yuko tayari",
          askAssistantToastDesc:
            "Mwambie msaidizi wa AI achunguze kwa kina tafsiri ya mwongozo na ataandaa hoja za kujadili.",
          reviewDocuments: "Kagua hati za chanzo",
          restart: "Anzisha upya uchambuzi wa tafsiri ya mwongozo",
          restartPending: "Inaanzisha upya…",
          restartToastTitle: "Ombi la kuanzisha upya limewasilishwa",
          restartToastDescription:
            "Tunajenga upya kadi za alama za NCCN. Sasisha ukurasa huu baada ya muda mfupi ili kuona matokeo yaliyoboreshwa.",
          restartToastErrorTitle: "Kuanzisha upya kumeshindwa",
          restartToastErrorDescription:
            "Hatujaweza kuanzisha upya uchambuzi wa tafsiri ya mwongozo. Jaribu tena baada ya dakika moja au wasiliana na msaada.",
          analyzeToastTitle: "Uchambuzi wa tafsiri ya mwongozo umeanza",
          analyzeToastDescription:
            "Tunajenga upya ulinganifu wa NCCN sasa. Sasisha baada ya muda mfupi kwa matokeo.",
          analyzeToastErrorTitle: "Imeshindwa kuanza uchambuzi",
          analyzeToastErrorDescription:
            "Tafadhali jaribu tena au wasiliana na msaada.",
        },
      },
      card: {
        alignmentLabel: "Ulinganifu wa tafsiri ya mwongozo",
        updated: "Imesasishwa {time}",
        noSummary: "Hakuna muhtasari unaopatikana.",
        sections: {
          summary: "Muhtasari",
          recommendations: "Mapendekezo",
          gaps: "Mapengo ya kushughulikia",
          education: "Elimu",
        },
        statusPending: "hali inasubiri",
        status: {
          analysisFailed: "Uchambuzi umeshindwa",
          initializing: "Inaandaa…",
          loadingContext: "Inapakia muktadha wa mgonjwa…",
          analyzingCompliance: "Inachambua ufuasi…",
          pending: "Inasubiri…",
        },
        alignmentScore: "Alama ya ulinganifu: {score} / 100",
      },
      selection: {
        step1Title: "Hatua ya 1: Chagua tafsiri ya mwongozo",
        step1Description:
          "Chagua tafsiri ya mwongozo wa kliniki wa NCCN ili kuchambua mpango wako wa utunzaji dhidi yake.",
        getSuggestions: "Pata mapendekezo ya AI",
        getSuggestionsLoading: "Inapata mapendekezo ya AI…",
        dividerLabel: "au",
        browseAllLabelTemplate: "Vinjari tafsiri zote za miongozo ({count})",
        previousAnalysesTitle: "Uchambuzi uliopita",
        previousAnalysesAnalyzedTemplate: "Imechambuliwa {time}",
        selectedGuidelineTitle: "Tafsiri ya mwongozo iliyochaguliwa",
        changeButtonLabel: "Badilisha",
        analysisReportTitle: "Ripoti ya Uchambuzi",
        step2DescriptionTemplate:
          "Chambua mpango wako wa utunzaji dhidi ya tafsiri ya mwongozo wa NCCN {guideline}.",
        runAnalysis: "▶ Endesha uchambuzi",
        runAnalysisLoading: "Inaanza uchambuzi…",
        dialog: {
          title: "Mapendekezo ya AI ya tafsiri za miongozo",
          description: "Kulingana na hati zako za matibabu na wasifu wa afya",
          analyzing: "Inachambua data yako ya afya…",
          errorHint:
            "Pakia hati ya matibabu au subiri uchakataji ukamilike, kisha jaribu tena.",
          confidenceLabel: "Uhakika:",
          select: "Chagua",
          cancel: "Ghairi",
          browseAll: "Vinjari tafsiri zote za miongozo",
          emptyLoading: "Inazalisha mapendekezo ya AI…",
          emptyNoSuggestions:
            "Hakuna mapendekezo yanayopatikana. Tafadhali pakia hati za matibabu kwanza.",
          paymentRequiredToast:
            "Ongeza krediti ili kuendelea kutumia mapendekezo ya AI.",
          paymentRequiredMessage:
            "Unahitaji krediti ili kupata mapendekezo ya AI.",
          snapshotMissingError:
            "Hatukuweza kupata hati zozote zilizochakatwa bado. Tafadhali pakia rekodi ya matibabu na subiri ikamilike kuchakatwa.",
          genericError:
            "Imeshindwa kupata mapendekezo ya AI. Tafadhali jaribu tena.",
        },
        toasts: {
          guidelineSelectedTemplate: "Imechaguliwa: {guideline}",
        },
        languageMismatch: {
          title: "Lugha ya uchambuzi wa awali haiendani tena na akaunti yako",
          description:
            "Lugha ya akaunti ndiyo chanzo pekee cha kweli. Baadhi ya uchambuzi/kazi za mwongozo za zamani ziliundwa kwa lugha tofauti, hivyo zimefichwa hapa.",
          regenerateButton: "Tengeneza upya kwa lugha ya akaunti",
          selectHint:
            "Chagua mwongozo, kisha endesha uchambuzi mpya ili kusasisha matokeo kwa lugha ya sasa ya akaunti yako.",
        },
        creditsRequired: {
          title: "Krediti zinahitajika",
          descriptionTemplate:
            "Huna krediti za kutosha kuendesha uchambuzi huu. Kila uchambuzi hugharimu krediti {credits}.",
          button: "Nunua krediti",
        },
        allGuidelines: {
          title: "Tafsiri zote za miongozo ya NCCN",
          description:
            "Chagua tafsiri ya mwongozo inayolingana zaidi na hali yako",
        },
      },
      analysis: {
        inProgressTitle: "Uchambuzi unaendelea",
        inProgressDescriptionFallback:
          "Inachakata uchambuzi wako wa tafsiri ya mwongozo…",
        reportTitle: "Ripoti ya mkakati wa pande 360",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "Si ushauri wa matibabu",
          disclaimerDescription:
            "Hii ni kwa taarifa tu. Huenda isiwe kamili ikiwa rekodi zinakosekana, na haiwezi kuchukua nafasi ya huduma ya matibabu.",
          summaryTitle: "Kinachosema",
          summaryDescription:
            "Muhtasari mfupi unaotokana na rekodi ulizopakia.",
          nextStepsTitle: "Hatua zinazofuata",
          nextStepsDescription:
            "Mambo machache ya kujadili ili kukusaidia kujiandaa kwa miadi yako ijayo.",
          nextStepsBringToVisit:
            "Leta hili kwenye miadi yako ijayo na ulipitie pamoja na daktari wako.",
          nextStepsUseQuestions:
            "Tumia maswali yaliyo hapa chini kuongoza mazungumzo.",
          missingInfoTitle:
            "Taarifa zinazokosekana ambazo zinaweza kuwa muhimu",
          missingInfoNone:
            "Hakuna vipimo vinavyokosekana vilivyoainishwa kwenye ripoti hii.",
          openClinicalDetails: "Fungua maelezo ya kliniki",
          showClinicalDetails: "Onyesha maelezo ya kliniki",
          hideClinicalDetails: "Ficha maelezo ya kliniki",
          clinicalDetailsTitle: "Maelezo ya kliniki (si lazima)",
          clinicalDetailsDescription:
            "Sehemu za kina unazoweza kuzipitia pamoja na timu yako ya huduma.",
          questionsTitle: "Maswali ya kumuuliza daktari",
          questionsDescription:
            "Maswali muhimu yaliyotolewa kutoka kwenye ripoti hii.",
          questionsEmpty:
            "Hakuna maswali mahsusi yaliyozalishwa. Ongeza rekodi zaidi kisha jaribu tena, au muulize daktari wako nini cha kuzingatia kinachofuata.",
          viewAllQuestions: "Tazama maswali yote",
        },
        toasts: {
          copied: "Ripoti imenakiliwa kwenye ubao wa kunakili.",
          copyFailed: "Imeshindwa kunakili ripoti.",
        },
        actions: {
          copyFullReport: "Nakili ripoti nzima",
          printReport: "Chapisha ripoti",
        },
        rerunButton: "🔄 Endesha uchambuzi tena",
        tabs: {
          overview: "Muhtasari",
          diagnosis: "Utambuzi",
          treatment: "Matibabu",
          toxicity: "Usalama",
          holistic: "Mtindo wa maisha",
          questions: "Maswali",
        },
        legacyBannerTitle: "Umbizo la uchambuzi la zamani limetambuliwa",
        legacyBannerDescription:
          'Uchambuzi huu uliundwa kwa umbizo la zamani. Bofya "Endesha uchambuzi tena" hapo juu ili kuzalisha ripoti kamili ya mkakati wa pande 360 yenye sehemu za utambuzi, matibabu, usalama, na zaidi.',
        legacyBannerUpgradeButton: "Boresha hadi ripoti kamili",
      },
      progress: {
        title: "Uchambuzi wa mwongozo",
        stageLabel: "Maendeleo ya hatua",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Maendeleo ya uchambuzi",
        estimatedTime: "Hii kwa kawaida huchukua sekunde 30–60.",
        takingLonger: "Inachukua muda mrefu kuliko kawaida. Tafadhali subiri…",
        canLeave:
          "Bado inachakata. Unaweza kuondoka kwenye ukurasa huu kwa usalama.",
        retryAttemptTemplate: "Jaribio la kurudia {current} kati ya {max}",
        stages: {
          queued: {
            title: "Imepangwa kwenye foleni",
            description: "Uchambuzi wako utaanza hivi karibuni…",
          },
          preparing: {
            title: "Inaandaa",
            description: "Inapakia muktadha wa mgonjwa na rekodi za matibabu…",
          },
          analyzing: {
            title: "Inachambua",
            description:
              "Inalinganisha mpango wa utunzaji dhidi ya miongozo ya NCCN…",
          },
          completed: {
            title: "Imekamilika",
            description: "Ripoti yako ya mkakati wa pande 360 iko tayari.",
          },
          failed: {
            title: "Imeshindwa",
            description:
              "Imeshindwa kukamilisha uchambuzi. Tafadhali jaribu tena.",
          },
        },
        errors: {
          generic:
            "Uchambuzi umeshindwa. Tafadhali jaribu tena au wasiliana na msaada ikiwa itaendelea.",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "Maoni ya pili",
      metaTitle: "Maoni ya pili huru",
      title: "Maoni ya pili huru",
      description:
        "Pata uhakiki uliopangwa wa rekodi zako unaobainisha maswali ya kuuliza na mambo ya kuangalia tena. Tumia hii unapotaka mtazamo wa pili kabla ya miadi yako ijayo.",
      languageMismatch: {
        title: "Lugha ya uchambuzi wa awali haiendani tena na akaunti yako",
        description:
          "Lugha ya akaunti ndiyo chanzo pekee cha kweli. Baadhi ya uchambuzi wa miongozo/maoni ya pili ya zamani yaliundwa kwa lugha tofauti, hivyo yamefichwa hapa.",
        regenerateButton: "Nenda kwenye Miongozo kutengeneza upya",
      },
      printHeader: {
        title: "Ripoti ya Maoni ya Pili ya Polaris",
        subtitle: "Uhakiki huru wa AI wa utambuzi na mpango wa matibabu",
      },
      reportActions: {
        copyFullReport: "Nakili ripoti yote",
        printReport: "Chapisha ripoti",
      },
      emptyTitle: "Bado hakuna uchambuzi wa tafsiri ya mwongozo",
      emptyDescription:
        "Endesha uchambuzi wa tafsiri ya mwongozo kwanza ili kufungua maoni ya pili.",
      section: {
        latestAnalysisTemplate: "Uchambuzi wa hivi karibuni {time}",
        generatedTemplate: "Imetolewa {time}",
        unknownTime: "haijulikani",
        carePlanLabel: "Mpango wako wa utunzaji",
        currentPlanDescription:
          "Tunatumia kiotomatiki muktadha wako wa hivi karibuni wa utunzaji—hakuna uteuzi wa mwongozo unaohitajika.",
        latestRecordsTitle:
          "Inatumia rekodi zako za hivi karibuni—hakuna uchambuzi wa awali unaohitajika.",
        latestRecordsSubtitle:
          "Imefungamanishwa na rekodi zako za hivi karibuni kiotomatiki.",
        viewDefaultQuestions: "Tazama maswali chaguo-msingi",
        cardTitle: "Maoni ya pili huru",
        noReportData: "Data ya ripoti haipatikani.",
        inProgressTitle: "Maoni ya pili yanaendelea",
        inProgressDescriptionFallback: "Inachakata maoni yako ya pili…",
        summaryHeading: "Muhtasari wa mwongozo",
        defaultQuestionsHeading: "Maswali ya kliniki chaguo-msingi",
        defaultQuestionsIntro:
          "Maoni yetu ya pili ya kina hushughulikia kiotomatiki:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Uhakika wa utambuzi:",
            description:
              "Je, kuna mapengo katika uchunguzi wa utambuzi au vipimo vya ziada vinavyopaswa kuzingatiwa?",
          },
          treatment: {
            title: "Ulinganifu wa matibabu:",
            description:
              "Je, mpango wa sasa wa matibabu unaendana na miongozo ya hivi karibuni ya NCCN na ushahidi wa kliniki?",
          },
          alternatives: {
            title: "Chaguo mbadala:",
            description:
              "Je, kuna tiba nyingine zinazopendekezwa na mwongozo au majaribio ya kliniki yanayopaswa kuchunguzwa?",
          },
          biomarkers: {
            title: "Fursa zinazoongozwa na vihashiria vya kibayolojia:",
            description:
              "Kwa kuzingatia vihashiria vya kibayolojia vilivyopo, je, kuna tiba lengwa au mbinu za tiba sahihi zinazofaa kuzingatiwa?",
          },
          gaps: {
            title: "Mapengo muhimu:",
            description:
              "Ni hatua zipi muhimu zaidi zinazofuata au mapengo ya taarifa yanayopaswa kushughulikiwa?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "Si ushauri wa matibabu",
        disclaimerDescription:
          "Hii ni kwa taarifa tu. Huenda isiwe kamili ikiwa rekodi zinakosekana, na haiwezi kuchukua nafasi ya huduma ya matibabu.",
        summaryTitle: "Kinachosema",
        summaryDescription: "Muhtasari mfupi unaotokana na rekodi zako.",
        keyTakeawaysTitle: "Hoja muhimu",
        nextStepsTitle: "Hatua zinazofuata",
        nextStepsDescription:
          "Hatua chache zinazopendekezwa unazoweza kuzipitia pamoja na daktari wako.",
        actionsEmpty:
          "Hakuna hatua mahsusi zinazofuata zilizoorodheshwa kwenye ripoti hii.",
        viewActionPlan: "Tazama mpango kamili wa hatua",
        questionsTitle: "Maswali ya kumuuliza daktari",
        questionsDescription:
          "Maswali muhimu yaliyotolewa kutoka kwenye ripoti hii.",
        questionsEmpty:
          "Hakuna maswali mahsusi yaliyozalishwa. Ongeza rekodi zaidi kisha jaribu tena, au muulize daktari wako nini cha kuzingatia kinachofuata.",
        viewAllQuestions: "Tazama maswali yote",
        showClinicalDetails: "Onyesha maelezo ya kliniki",
        hideClinicalDetails: "Ficha maelezo ya kliniki",
        clinicalDetailsTitle: "Maelezo ya kliniki (si lazima)",
        clinicalDetailsDescription:
          "Sehemu za kina unazoweza kuzipitia pamoja na timu yako ya huduma.",
      },
      tabs: {
        overview: "Muhtasari",
        diagnosis: "Utambuzi",
        treatment: "Matibabu",
        critical: "Muhimu",
        actions: "Hatua",
        candid: "Kwa uwazi",
      },
      report: {
        fallback: {
          executiveSummary:
            "Maoni haya ya pili hayakuweza kupakia maelezo kamili. Endesha uchambuzi tena ikiwa unahitaji maarifa yaliyosasishwa.",
          diagnosticCertaintyExplanation:
            "Maelezo ya uhakika wa utambuzi hayakupatikana kwenye ripoti hii.",
          diagnosticQuality:
            "Hakuna madokezo ya ubora wa utambuzi yaliyotolewa.",
          treatmentAssessment:
            "Maelezo ya tathmini ya matibabu hayakupatikana kwenye ripoti hii.",
          alignmentWithStandards: "Ulinganifu na viwango haukutolewa.",
          candidAssessment: "Tathmini ya wazi haipatikani.",
        },
        badges: {
          severity: {
            critical: "Muhimu sana",
            high: "Juu",
            moderate: "Wastani",
          },
          priority: {
            critical: "Muhimu sana",
            important: "Muhimu",
            helpful: "Inasaidia",
          },
          urgency: {
            immediate: "Mara moja",
            high: "Juu",
            moderate: "Wastani",
            routine: "Kawaida",
          },
          confidence: {
            high: "Uhakika wa juu",
            moderate: "Uhakika wa wastani",
            low: "Uhakika wa chini",
          },
        },
        likelihood: {
          unknown: "Haijulikani",
        },
        executiveSummary: {
          headerTitle: "Maoni ya pili huru",
          labels: {
            overallConfidence: "Uhakika wa jumla:",
            diagnosticCertainty: "Uhakika wa utambuzi:",
          },
          sections: {
            executiveSummaryTitle: "Muhtasari wa utendaji",
            keyTakeawaysTitle: "Mambo muhimu ya kukumbuka",
            reportContainsTitle: "Yaliyomo kwenye ripoti hii",
            diagnosticReviewTitle: "Ukaguzi wa utambuzi",
            treatmentOptionsTitle: "Chaguo za matibabu",
            criticalIssuesTitle: "Masuala muhimu",
            actionableGuidanceTitle: "Mwongozo wa kuchukua hatua",
          },
          stats: {
            diagnosticTemplate:
              "utambuzi mbadala {differentials}, vipimo {tests} vinavyopendekezwa",
            treatmentTemplate:
              "matibabu mbadala {alternatives}, majaribio ya kliniki {trials} yanayolingana",
            criticalTemplate:
              "alama nyekundu {redFlags} zimetambuliwa, mapengo {gaps} ya utunzaji yamebainishwa",
            actionableTemplate:
              "maswali {questions} kwa daktari wa saratani, hatua {actions} za mgonjwa",
          },
          disclaimer: {
            title: "📋 Haya ni maoni ya pili huru",
            description:
              "Uchanganuzi huu unatoa mtazamo mpya na huru wa kliniki kuhusu kesi yako. Umeundwa kukusaidia kuuliza maswali bora na kufanya maamuzi yenye taarifa zaidi pamoja na timu yako ya onkolojia. Daima jadili yaliyomo kwenye ripoti hii na madaktari wako kabla ya kubadilisha matibabu.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "Uhakika wa juu",
            moderate: "Uhakika wa wastani",
            needsVerification: "Inahitaji kuthibitishwa",
            unavailable: "Tathmini haipatikani",
          },
          titles: {
            certaintyAssessment: "Tathmini ya uhakika wa utambuzi",
            differentialDiagnoses: "Utambuzi Mbadala",
            recommendedTests: "Vipimo vya ziada vinavyopendekezwa",
            summary: "Muhtasari wa tathmini ya utambuzi",
          },
          labels: {
            assessment: "Tathmini:",
            confidence: "Kiwango cha uhakika:",
            explanation: "Ufafanuzi:",
            diagnosticDataQuality: "Ubora wa data ya utambuzi:",
          },
          differentialDiagnoses: {
            calloutTitle: "Kuelewa utambuzi mbadala:",
            calloutDescription:
              "Hizi ni hali mbadala zinazoweza kuelezea dalili au matokeo yako. Uwezekano unaonyesha ni kwa kiasi gani kila mbadala inawezekana kulingana na data iliyopo. Jadili haya na daktari wako wa saratani ikiwa una wasiwasi.",
            empty: "Hakuna utambuzi mbadala uliotambuliwa",
            columns: {
              condition: "Hali",
              clinicalReasoning: "Hoja za kliniki",
            },
          },
          recommendedTests: {
            calloutTitle: "Kwa nini vipimo vya ziada ni muhimu:",
            calloutDescription:
              "Vipimo hivi vinaweza kuongeza uhakika wa utambuzi, kuongoza uteuzi wa matibabu, au kuondoa utambuzi mbadala. Vipimo vimepangwa kwa uharaka. Jadili na daktari wako wa saratani ni vipimo vipi vinafaa kwa hali yako.",
            empty: "Hakuna vipimo vya ziada vinavyopendekezwa kwa sasa",
            columns: {
              test: "Kipimo",
              whyItHelps: "Kwa nini husaidia",
            },
          },
          summary: {
            goodTitle: "✓ Msingi thabiti wa utambuzi",
            goodDescription:
              "Utambuzi unaonekana kuwa umejengeka vizuri kwa uhakika wa juu kulingana na data iliyopo. Hakuna utambuzi mbadala mkubwa au mapengo ya vipimo vya ziada yaliyotambuliwa.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "Tathmini ya mbinu ya sasa ya matibabu",
            alternativeOptions: "Chaguo mbadala za matibabu",
            clinicalTrials: "Fursa za majaribio ya kliniki",
            emergingTherapies: "Tiba zinazoibuka",
            summary: "Muhtasari wa tathmini ya matibabu",
          },
          labels: {
            assessment: "Tathmini:",
            alignmentWithStandards: "Ulinganifu na viwango:",
            evidence: "Ushahidi:",
            rationale: "Hoja:",
            tradeoffs: "Mabadilishano:",
            relevantBiomarkers: "Vihashiria vya kibayolojia husika:",
            searchKeywords: "Maneno ya kutafuta ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "Kuelewa mbadala za matibabu:",
            calloutDescription:
              "Hizi ni chaguo za matibabu zinazotegemea ushahidi zinazofaa kuzingatiwa kulingana na hali yako. Kila moja ina kiwango cha ushahidi (nguvu ya data inayounga mkono) na kategoria ya NCCN inapofaa. Jadili mbadala hizi na daktari wako wa saratani ili kuelewa ni zipi zinaweza kukufaa.",
          },
          clinicalTrials: {
            calloutTitle: "Jinsi ya kupata majaribio yanayofaa:",
            calloutBeforeLink: "Tumia maneno yaliyotolewa kutafuta",
            calloutAfterLink:
              "au jadili na daktari wako wa saratani kuhusu majaribio yanayolingana na wasifu wako wa vihashiria vya kibayolojia. Majaribio ya kliniki yanaweza kutoa ufikiaji wa matibabu mapya ambayo bado hayajapatikana kwa upana.",
          },
          emergingTherapies: {
            calloutTitle: "Kuhusu tiba zinazoibuka:",
            calloutDescription:
              "Hizi ni tiba mpya zinazotengenezwa kwa sasa ambazo zinaonyesha matumaini kwa hali yako. Ingawa bado si kiwango cha kawaida cha utunzaji, zinaweza kupatikana kupitia majaribio ya kliniki au programu za matumizi ya huruma (compassionate use). Jadili na daktari wako wa saratani ikiwa zinaweza kuwa muhimu kwa hali yako.",
          },
          summary: {
            goodTitle: "✓ Mbinu ya sasa inaonekana kuwa bora",
            goodDescription:
              "Kulingana na ushahidi wa sasa na hali yako mahususi, hakuna mbadala muhimu za matibabu au fursa za majaribio ya kliniki zilizotambuliwa ambazo zingeboresha kwa uwazi mbinu ya sasa. Hii inaashiria mpango wa matibabu unalingana vizuri na mbinu bora.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "Imenakiliwa kwenye ubao wa kunakili",
            questionCopiedDescription: "Swali limenakiliwa",
            allCopiedDescription: "Maswali yote yamenakiliwa",
          },
          clipboard: {
            headerTitle:
              "Maswali kwa Daktari Wangu wa Saratani (kutoka Ripoti ya Maoni ya Pili)",
            contextLabel: "Muktadha:",
            priorityLabels: {
              critical: "MUHIMU SANA",
              important: "MUHIMU",
              helpful: "INASAIDIA",
            },
          },
          questions: {
            title: "Maswali kwa Daktari Wako wa Saratani",
            calloutTitle: "Jinsi ya kutumia maswali haya:",
            calloutDescription:
              "Maswali haya yameboreshwa kwa hali yako na yamepangwa kwa kipaumbele cha kitabibu. Maswali ya muhimu sana yanaweza kuathiri maamuzi ya matibabu mara moja, maswali muhimu hufafanua mkakati, na maswali ya kusaidia huongeza uelewa. Nakili swali moja moja au orodha yote ili uibebe kwenye miadi yako ijayo.",
            copyAll: "Nakili maswali yote",
            whyThisMatters: "Kwa nini hili ni muhimu:",
            copyQuestion: "Nakili swali",
          },
          patientActions: {
            title: "Hatua zinazopendekezwa kwa mgonjwa",
            calloutTitle: "Chukua hatua:",
            calloutDescription:
              "Hizi ni hatua za vitendo unazoweza kuchukua kuboresha utunzaji wako. Hatua zimepangwa kwa uharaka (Mara moja = ndani ya siku chache, Juu = ndani ya wiki 1–2, Wastani = miadi ijayo, Kawaida = muda mrefu). Weka alama unapokamilisha kila hatua.",
          },
          prep: {
            title: "Kujiandaa kwa miadi yako ijayo",
            tipsTitle: "Vidokezo kwa majadiliano yenye tija:",
            items: {
              shareTitle: "Shiriki ripoti hii:",
              shareDescription:
                "Beba nakala ya maoni haya ya pili (au shiriki kidijitali) na daktari wako wa saratani kabla au wakati wa miadi.",
              startTitle: "Anza na maswali muhimu sana:",
              startDescription:
                "Shughulikia maswali ya kipaumbele cha juu kwanza endapo muda utapungua.",
              notesTitle: "Andika madokezo:",
              notesDescription:
                "Andika (au rekodi kwa ruhusa) majibu ya daktari wako ili uyakague baadaye.",
              clarifyTitle: "Omba ufafanuzi:",
              clarifyDescription:
                "Ikiwa majibu si wazi, omba daktari wako aeleze kwa maneno rahisi au akupe rasilimali za ziada.",
              timeTitle: "Omba muda wa kuamua:",
              timeDescription:
                "Ikiwa mabadiliko makubwa ya matibabu yanajadiliwa, ni sawa kuomba muda wa kufikiria au kupata maoni ya ziada.",
            },
          },
          whyLabel: "Kwa nini: ",
        },
        criticalIssues: {
          noIssues: {
            title: "Tathmini ya utunzaji",
            goodTitle: "✓ Hakuna masuala muhimu yaliyotambuliwa",
            goodDescription:
              "Hakuna alama nyekundu kubwa au mapengo muhimu yaliyotambuliwa katika mbinu ya sasa ya utunzaji. Hii inaashiria kuwa utunzaji unasimamiwa ipasavyo kulingana na taarifa zilizopo.",
          },
          redFlags: {
            title: "Alama nyekundu",
            calloutTitle: "Kuelewa alama nyekundu:",
            calloutDescription:
              "Hii ni mienendo au masuala yanayotia wasiwasi yanayohitaji uangalizi wa haraka. Alama nyekundu zimepangwa kwa ukali (Muhimu sana → Juu → Wastani). Jadili matokeo haya na daktari wako wa saratani haraka iwezekanavyo.",
          },
          gaps: {
            title: "Mapengo katika utunzaji",
            calloutTitle: "Kuhusu mapengo ya utunzaji:",
            calloutDescription:
              "Hivi ni vipengele vya utunzaji wa kawaida vinavyoonekana kukosekana au kutokamilika kulingana na taarifa zilizopo. Mapengo yamepangwa kwa uharaka (Mara moja → Juu → Wastani → Kawaida). Kushughulikia mapengo haya kunaweza kuboresha matokeo au ubora wa utunzaji.",
            potentialImpactLabel: "Athari inayowezekana:",
          },
          guidance: {
            title: "Jinsi ya kushughulikia masuala haya",
            recommendedNextSteps: "Hatua zinazopendekezwa:",
            steps: {
              reviewTitle: "Kagua na daktari wako wa saratani:",
              reviewDescription:
                "Shiriki ripoti hii ya maoni ya pili na timu yako ya utunzaji. Waombe washughulikie kila alama nyekundu na pengo lililotambuliwa.",
              prioritizeTitle: "Panga kwa ukali/uharaka:",
              prioritizeDescription:
                "Anza na masuala ya muhimu sana/mara moja, kisha endelea na vipengele vya kipaumbele cha juu.",
              documentTitle: "Andika majibu:",
              documentDescription:
                "Hifadhi madokezo kuhusu jinsi daktari wako wa saratani anavyoshughulikia kila wasiwasi. Ikiwa maelezo si wazi, omba ufafanuzi.",
              considerTitle: "Zingatia maoni ya pili ya kitabibu:",
              considerDescription:
                "Ikiwa una wasiwasi kuhusu jinsi masuala yanavyoshughulikiwa, unaweza kutaka kushauriana na daktari mwingine wa saratani ana kwa ana.",
            },
          },
        },
        candidAssessment: {
          title: "Tathmini ya wazi",
          calloutTitle: "Kipengele hiki kinatoa nini:",
          calloutDescription:
            "Huu ni mtazamo wa moja kwa moja na wa ukweli kuhusu hali yako kana kwamba wewe ni mwanafamilia wa daktari wa saratani anayetoa maoni haya ya pili. Huunganisha matokeo yote kuwa mwongozo wa vitendo na ulio wazi kuhusu nguvu za mpango wako wa sasa na maeneo ya wasiwasi.",
          quickReference: {
            title: "Rejea ya haraka: wapi pa kuzingatia",
            items: {
              onlyOne: {
                title: "Ikiwa una muda wa kukagua sehemu moja tu:",
                prefix: "Anza na kichupo cha",
                suffix:
                  "ili kutambua alama nyekundu au mapengo yanayohitaji uangalizi wa haraka.",
              },
              doctorVisit: {
                title: "Ikiwa unajiandaa kwa miadi na daktari:",
                prefix: "Zingatia kichupo cha",
                suffix:
                  "ambacho kina maswali yaliyopangwa kwa kipaumbele na njia ya kunakili kwa urahisi.",
              },
              treatmentOptions: {
                title: "Ikiwa unataka kuchunguza chaguo za matibabu:",
                prefix: "Kagua kichupo cha",
                suffix:
                  "kwa mbadala zinazotegemea ushahidi, majaribio ya kliniki, na tiba zinazoibuka zinazohusiana na hali yako.",
              },
              diagnosisConcerns: {
                title: "Ikiwa una wasiwasi kuhusu utambuzi:",
                prefix: "Angalia kichupo cha",
                suffix:
                  "kwa tathmini ya uhakika wa utambuzi, utambuzi mbadala, na vipimo vya ziada vinavyopendekezwa.",
              },
            },
          },
          reminders: {
            title: "Vikumbusho muhimu",
            disclaimerTitle:
              "Haya ni maoni ya pili, si mbadala wa timu yako ya utunzaji",
            disclaimerDescription:
              "Uchanganuzi huu unategemea nyaraka zinazopatikana na miongozo ya kawaida ya kliniki. Daktari wako wa saratani ana muktadha wa ziada kuhusu kesi yako (hali ya utendaji, magonjwa yanayoambatana, mapendeleo binafsi, na mambo ya kivitendo) unaoathiri maamuzi ya matibabu. Tumia ripoti hii kama zana ya majadiliano, si kama ushauri wa mwisho wa matibabu.",
            nextSteps: "Hatua zinazofuata:",
            items: {
              share:
                "Shiriki ripoti hii na daktari wako wa saratani na timu ya utunzaji",
              discuss:
                "Jadili tofauti zozote kati ya tathmini hii na mpango wako wa sasa",
              ask: "Muulize daktari wako ashughulikie wasiwasi au mapengo yaliyotambuliwa",
              consider:
                "Ikiwa bado huna uhakika, zingatia maoni ya pili ya ana kwa ana na daktari mwingine wa saratani",
              remember:
                "Kumbuka: Ni haki yako kuelewa matibabu yako na kuuliza maswali",
            },
          },
        },
      },
      credits: {
        reserveError:
          "Ongeza krediti ili kuendelea. Hatukuweza kuhifadhi krediti kwa ombi hili.",
        creditsRequiredTitle: "Krediti zinahitajika",
        notEnoughCredits:
          "Krediti hazitoshi. Kila uchambuzi hugharimu krediti {credits}.",
        couldNotReserve:
          "Hatukuweza kuhifadhi krediti kwa ombi hili. Ongeza krediti kisha jaribu tena.",
        availableBalance: "Krediti {balance}{s} zinapatikana",
        freeTrialRemaining:
          "Uchambuzi {remaining} wa bure{s_runs} umebaki (Krediti {total} za bure{s_credits})",
        purchaseButton: "Nunua krediti",
      },
      form: {
        summaryToggleLabel: "Ongeza swali maalum la kuzingatia (si lazima)",
        questionLabel: "Swali lako maalum",
        counterTemplate: "{count} / herufi 500",
        placeholder:
          "mf. Je, tunapaswa kuzingatia kubadilisha kwenda tiba mchanganyiko (combination therapy) kutokana na matokeo ya hivi karibuni ya uchunguzi?",
        helper:
          "Hili litashughulikiwa pamoja na maswali chaguo-msingi ya kliniki hapo juu.",
        refreshingHelper:
          "Inasasisha maoni yako ya pili—kwa kawaida dakika 2–5.",
        submitLabel: "Omba maoni ya pili",
        submitQueuedLabel: "Imepangwa kwenye foleni",
        queuedHelper:
          "Tutakutumia arifa ripoti ikikamilika (kwa kawaida dakika 2-5).",
      },
      list: {
        noOpinionYet:
          "Bado hakuna maoni ya pili yaliyotolewa kwa mwongozo huu.",
      },
      toasts: {
        queuedTitle: "Maoni ya pili yameombwa",
        queuedDescriptionTemplate:
          "{guideline} itasasishwa baada ya dakika chache.",
        errorTitle: "Imeshindwa kuweka maoni ya pili kwenye foleni",
        alreadyLatest:
          "Ripoti ya hivi karibuni tayari inalingana na pembejeo za sasa.",
        paymentRequired: "Ongeza krediti ili kuomba maoni ya pili.",
        copied: "Ripoti imenakiliwa kwenye ubao wa kunakili.",
        copyFailed: "Imeshindwa kunakili ripoti.",
      },
      statuses: {
        queued: "Imepangwa kwenye foleni",
        processing: "Inachakata",
        completed: "Imekamilika",
        failed: "Imeshindwa",
        unknown: "Haijulikani",
      },
      errors: {
        unknownIntent: "Ombi si sahihi.",
        missingGuideline: "Uteuzi wa mwongozo haupo.",
        serverConfiguration:
          "Hitilafu ya usanidi wa seva. Tafadhali jaribu tena.",
        unexpected: "Kuna kitu kimeenda vibaya. Tafadhali jaribu tena.",
      },
      jobs: {
        title: "Kazi za hivi karibuni za maoni ya pili",
        description: "Historia ya uchakataji kwa maombi 10 ya mwisho",
        columns: {
          guideline: "Mwongozo",
          status: "Hali",
          attempts: "Majaribio",
          queued: "Imepangwa kwenye foleni",
          completed: "Imekamilika",
          error: "Hitilafu",
        },
      },
      progress: {
        title: "Uchambuzi wa maoni ya pili",
        stageLabel: "Maendeleo ya hatua",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Maendeleo ya uchambuzi wa maoni ya pili",
        estimatedTime: "Hii kwa kawaida huchukua dakika 1–2.",
        takingLonger: "Inachukua muda mrefu kuliko kawaida. Tafadhali subiri…",
        canLeave:
          "Bado inachakatwa. Unaweza kuondoka kwenye ukurasa huu kwa usalama.",
        retryAttemptTemplate: "Jaribio la kurudia {current} kati ya {max}",
        unknownGuideline: "Uchambuzi wa tafsiri ya mwongozo",
        stages: {
          queued: {
            title: "Imepangwa kwenye foleni",
            description:
              "Uchambuzi wako wa maoni ya pili utaanza hivi karibuni…",
          },
          loadingAnalysis: {
            title: "Inapakia uchambuzi",
            description:
              "Inapakia uchambuzi wa tafsiri ya mwongozo na muktadha wa mgonjwa…",
          },
          generatingOpinion: {
            title: "Inazalisha maoni",
            description:
              "Inachambua mpango wa utunzaji na kuzalisha tathmini huru ya kliniki…",
          },
          completed: {
            title: "Imekamilika",
            description: "Ripoti yako ya maoni ya pili iko tayari.",
          },
          failed: {
            title: "Imeshindwa",
            description:
              "Imeshindwa kukamilisha uchambuzi. Tafadhali jaribu tena.",
          },
        },
        errors: {
          generic:
            "Uchambuzi umeshindwa. Tafadhali jaribu tena au wasiliana na usaidizi ikiwa hili litaendelea.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Mchango wa utafiti",
      pageTitle: "Mchango wa utafiti",
      pageDescriptionTemplate:
        "{name}, changia utafiti ulioidhinishwa kwa masharti yako. Jiunge kwa kila kampeni, ondoa idhini wakati wowote, na ufuatilie fidia katika sehemu moja.",
      nameFallback: "Mgonjwa",
      summaryCards: {
        earnings: {
          title: "Mapato ya maisha yote",
          helper:
            "Jumla ya fidia kutoka kwa malipo yaliyokamilishwa na kufadhiliwa na washirika katika kampeni zote.",
        },
        consents: {
          title: "Idhini zilizo hai",
          valueTemplate: "{active} / {total}",
          helper:
            "Fuatilia kampeni ngapi zinaweza kupokea data yako isiyotambulika.",
          activeLabel: "Hai",
        },
        privacy: {
          title: "Uhakikisho wa faragha",
          helper:
            "Unabaki na udhibiti kupitia idhini kwa kila kampeni, vidhibiti vya kuondoa idhini na historia ya uhamishaji. Utoaji hubaki umezimwa hadi uthibitishaji wa faragha uidhinishwe.",
          bullets: {
            encrypt:
              "Uhamishaji husimbwa kwa viungo vya kupakua vinavyoisha muda.",
            audit:
              "Idhini, malipo, na historia ya uhamishaji huhifadhiwa kwa kila kampeni.",
            revoke:
              "Kuondoa idhini kunasimamisha ushiriki wa baadaye mara moja.",
          },
        },
      },
      empty: {
        title: "Hakuna kampeni za mchango zinazopatikana",
        description:
          "Utaona kampeni za utafiti zinazokufaa mara Polaris itakapokuwa na data ya kutosha iliyopangwa kukulinganisha.",
        cta: "Kagua hati",
      },
      header: {
        matches: "Malingano {count} amilifu",
      },
      safety: {
        title: "Usalama wa hatua tatu",
        bullets: {
          consent: "Idhini ya kujiunga hudhibiti kila ushiriki.",
          payout: "Fidia wazi inayofadhiliwa na mshirika kwa kila uhamishaji.",
          exports: "Historia kamili ya uhamishaji na kumbukumbu ya ukaguzi.",
        },
      },
      protection: {
        title: "Jinsi tunavyolinda data yako",
        description:
          "Kila kampeni huonyesha shirika linalodhamini na masharti ya fidia mapema. Unaweza kuondoa idhini mara moja, na utaweza kukagua historia ya uhamishaji na hali ya malipo kwa kila kampeni.",
        rules: {
          title: "Sheria za programu",
          items: {
            rndOnly: "R&D iliyoidhinishwa tu—kamwe si masoko.",
            internalTraining:
              "Hakuna mafunzo ya AI ya watu wengine. Mafunzo ya ndani ya miundo ya Polaris yanaruhusiwa.",
            compensation:
              "Fidia hufadhiliwa na mdhamini kwa kila uhamishaji, ikifuatiliwa kwa marejeo.",
            revocation:
              "Ondoa idhini wakati wowote; kuondoa kunaghairi uhamishaji uliopangwa mara moja.",
          },
        },
        badges: {
          consentLogged: "Idhini imehifadhiwa",
          payoutTracked: "Malipo yamefuatiliwa",
          exportAudited: "Uhamishaji umekaguliwa",
        },
        assistant: {
          button: "Muulize msaidizi wa Polaris akague maandishi ya idhini",
          toastTitle: "Unahitaji msaada?",
          toastDescription:
            "Msaidizi anaweza kuandaa maswali ya kumuuliza mratibu wa utafiti.",
        },
      },
      cohortMatches: {
        title: "Ulinganishaji wa kundi (cohort)",
        description:
          "Uendeshaji wa kiotomatiki wa usiku hulinganisha vichujio vya kundi dhidi ya rekodi zako za hivi karibuni. Kagua zinazolingana hapa chini kabla ya kutoa idhini.",
        empty:
          "Bado hakuna ulinganishaji wa kundi. Pakia rekodi mpya au angalia tena baada ya usasishaji unaofuata.",
        table: {
          campaign: "Kampeni",
          reason: "Sababu",
          matchedAt: "Imelingana",
        },
        unknownCampaign: "Kampeni isiyojulikana",
        reasonFallback: "Inakidhi vigezo vya kundi",
      },
      campaigns: {
        title: "Kampeni",
        description:
          "Vinjari programu zinazokufaa, kisha washa/zima idhini unapotaka.",
        organizationFallback: "Utafiti huru",
        badge: {
          consented: "Imeidhinishwa",
          review: "Kagua",
        },
        rewardLabel: "Zawadi {amount}",
        descriptionFallback: "Hakuna maelezo yanayopatikana.",
      },
      consent: {
        title: "Ubao wa idhini",
        description:
          "Toa, kagua, au ondoa ufikiaji kwa kampeni uliyochagua. Mabadiliko huanza kutumika mara moja.",
        toggleLabel:
          "Ruhusu Polaris kushiriki data isiyotambulika kwa kampeni hii.",
        toggleHelper:
          "Unaweza kuondoa idhini mara moja. Kuondoa kunasimamisha uhamishaji wa baadaye na kunaghairi kazi za uhamishaji zilizo kwenye foleni.",
        receipt: {
          title: "Risiti ya idhini",
          description:
            "Kwa ukaguzi, Polaris huhifadhi hash ya risiti ya kriptografia kwa kila sasisho la idhini (huhifadhiwa milele).",
          hashLabel: "Hash ya risiti",
          jsonTitle: "JSON ya risiti",
          integrity: {
            verified: "Imethibitishwa",
            unverified: "Haijathibitishwa",
          },
          readOnlyDescriptionTemplate: "Risiti ya kusoma tu kwa {name}",
          copy: "Nakili hash",
          copied: "Imenakiliwa",
          copyError: "Hatujaweza kunakili hash hiyo. Jaribu tena.",
          unavailable: "Bado haipatikani",
        },
        emptyState: "Chagua kampeni ili kusimamia idhini na kukagua malipo.",
        status: {
          pending: "Inasubiri ukaguzi",
          active: "Idhini hai",
          revoked: "Imeondolewa",
        },
        revocationDialog: {
          title: "Ondoa idhini",
          description:
            "Tuambie kwa nini unaondoa idhini. Tunarekodi hili pamoja na historia ya malipo na uhamishaji kwa ufuasi.",
          reasonLabel: "Sababu (si lazima)",
          reasonPlaceholder: "Shiriki sababu ya kuondoa idhini…",
          recentReferences: "Marejeo ya malipo ya hivi karibuni",
          noReferences:
            "Bado hakuna marejeo ya malipo. Bado unaweza kuondoa mara moja—mabadiliko hutumika papo hapo.",
          cancel: "Ghairi",
          submit: "Ondoa idhini",
          submitting: "Inaondoa…",
        },
        rewardLedger: {
          title: "Daftari la zawadi",
          empty:
            "Bado hakuna malipo yaliyorekodiwa. Kadri makundi yanavyopatanishwa, maingizo yataonekana hapa.",
          table: {
            amount: "Kiasi",
            type: "Aina",
            status: "Hali",
            notes: "Madokezo",
          },
        },
        exports: {
          title: "Ratiba ya uwazi",
          empty:
            "Bado hakuna uhamishaji uliofanywa. Data ikishashirikiwa, utaona rekodi zenye marejeo ya malipo.",
          caption: "Historia ya uhamishaji kwa kampeni uliyochagua",
          table: {
            exported: "Imehamishwa",
            dataTypes: "Aina za data",
            records: "Rekodi",
            paymentStatus: "Hali ya malipo",
            reference: "Rejea",
            download: "Pakua",
          },
          actions: {
            generate: "Tengeneza uhamishaji",
            generating: "Inatengeneza…",
            download: "Pakua",
            downloadAria: "Pakua uhamishaji wa {format}",
            expired: "Kiungo kimeisha muda",
            unavailable: "Bado haipatikani",
            expiresLabel: "Kiungo kinaisha {date}",
          },
        },
        batches: {
          title: "Makundi ya malipo",
          description:
            "Malipo hupitia foleni ya malipo ya Polaris. Unaweza kukagua makundi ya hivi karibuni hapa chini.",
          empty: "Bado hakuna makundi ya malipo yaliyorekodiwa.",
          caption:
            "Makundi ya hivi karibuni yaliyowasilishwa kwa malipo ya mchango",
          table: {
            batch: "Kundi",
            processor: "Mchakataji",
            items: "Vipengee",
            submitted: "Imewasilishwa",
            status: "Hali",
          },
        },
        payoutReferences: {
          title: "Marejeo ya malipo ya hivi karibuni",
          description:
            "Risiti za uhamishaji zenye marejeo zitaonekana hapa baada ya makundi kupatanishwa.",
          copied: "Rejea imenakiliwa kwenye ubao wa kunakili.",
          copiedBadge: "Imenakiliwa",
          copyLabel: "Nakili rejea ya malipo {reference}",
          copyError: "Hatujaweza kunakili rejea hiyo. Jaribu tena.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Idhini imetolewa",
          grantedDescription:
            "Polaris itajumuisha data yako isiyotambulika kwenye uhamishaji unaofuata.",
          revokedTitle: "Idhini imeondolewa",
          revokedDescription: "Uhamishaji wa baadaye utasimama mara moja.",
          updateFailedTitle: "Imeshindwa kusasisha idhini",
        },
        exports: {
          queuedTitle: "Uhamishaji umewekwa kwenye foleni",
          queuedDescriptionTemplate:
            "Imeweka rekodi {count} kwenye foleni ya uhamishaji.",
          queuedDescriptionFallback:
            "Kazi ya uhamishaji imewekwa kwenye foleni. Fuatilia hapa chini hadi ikamilike.",
          failedTitle: "Imeshindwa kuhamisha data",
          queueNotConfigured: "Foleni ya uhamishaji haijasanidiwa.",
          releaseNotApproved:
            "Uhamishaji wa utafiti umesitishwa hadi uthibitishaji huru wa kuondoa utambulisho na mapitio ya utoaji yakamilike.",
          sectionRequired: "Chagua angalau sehemu moja ya uhamishaji.",
          startFailed:
            "Hatujaweza kuanzisha uhamishaji huo. Tafadhali jaribu tena baada ya muda mfupi.",
        },
      },
      apiErrors: {
        campaignNotFound: "Kampeni haikupatikana.",
        campaignNotAcceptingResponses: "Kampeni hii kwa sasa haipokei majibu.",
        consentChangeNotConfirmed:
          "Imeshindwa kuthibitisha mabadiliko ya idhini.",
      },
      tips: {
        title: "Vidokezo vya mchango",
        description: "Baki na udhibiti kwa vikumbusho hivi vifupi.",
        entries: {
          reviewConsent: {
            title: "Kagua PDF za idhini",
            description:
              "Kila kampeni ina kiungo cha maandishi yake ya idhini yanayofunga kisheria. Polaris huhifadhi kila toleo kwa utayari wa ukaguzi.",
          },
          trackPayouts: {
            title: "Fuatilia malipo",
            description:
              "Malipo yanayosubiri hubadilika kuwa yamewasilishwa baada ya mfanyakazi wa malipo kuweka kundi kwenye foleni. Tutakutaarifu kwenye ukurasa mkuu wa msaidizi.",
          },
          controlExports: {
            title: "Dhibiti uhamishaji",
            description:
              "Unaweza kupakua historia yako ya uhamishaji au kuondoa ushiriki wakati wowote. Polaris husasisha washirika wote kiotomatiki.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Matokeo ya maabara",
      breadcrumb: "Matokeo ya maabara",
      pageTitle: "Matokeo ya maabara",
      mobileSummary: {
        text: "Fuatilia matokeo yako ya maabara kwa muda na uchambuzi wa mwelekeo na ulinganishaji wa viwango rejea.",
        nextStep: "Ongeza usomaji mpya",
      },
      pageDescription:
        "Vipimo vya maabara vilivyotolewa kutoka kwenye rekodi zako huonekana hapa kiotomatiki ili uweze kufuatilia mienendo na kulinganisha na viwango rejea. Ongeza usomaji mwenyewe wakati wowote.",
      header: {
        showingTemplate:
          "Inaonyesha matokeo {results} · jumla ya usomaji {readings} · {flagged} nje ya kiwango",
        toggleAll: "Onyesha zote",
        toggleFlaggedOnly: "Nje ya kiwango tu",
      },
      empty:
        "Hakuna matokeo kwa kichujio hiki. Hati za hivi karibuni zitajaza jedwali hili kiotomatiki—weka usomaji kwa mkono ikiwa unahitaji mapema.",
      table: {
        test: "Kipimo",
        biomarker: "Kihashiria cha kibiolojia",
        trend: "Mwelekeo",
        latestValue: "Thamani ya hivi karibuni",
        referenceRange: "Kiwango rejea",
        date: "Tarehe",
        status: "Hali",
      },
      dateUnknown: "Tarehe haijulikani",
      uploadedDateDetailTemplate: "Imepakiwa {date}",
      card: {
        readingsCount: "Vipimo {count}",
        trendAria: "Chati ya mwelekeo wa {biomarker}",
        viewDescriptionAria: "Tazama maelezo ya {biomarker}",
        latestValue: "Thamani ya hivi karibuni",
        referenceRange: "Kiwango rejea",
        date: "Tarehe",
        status: "Hali",
      },
      assistantSummary: {
        emptyNoNumeric:
          "Hakuna mienendo ya nambari ya matokeo ya maabara ya kuonyesha. Ongeza thamani ya maabara yenye nambari ili kuona mienendo.",
        emptyNoReadings:
          "Hakuna matokeo ya maabara yaliyorekodiwa bado. Ongeza thamani yako ya kwanza ya maabara ili msaidizi aonyeshe mienendo na tahadhari.",
        dateLabelTemplate: " tarehe {date}",
        flaggedOneTemplate:
          "Polaris imeweka alama kwenye tokeo 1 la maabara. {biomarker} ilipimwa kuwa {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris imeweka alama kwenye matokeo {count} ya maabara. {biomarker} ilipimwa kuwa {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "Tokeo hili la maabara linaendelea ndani ya kiwango. {biomarker} ya karibuni ilirekodiwa kuwa {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "Matokeo yote {count} ya maabara ya nambari yanaendelea ndani ya kiwango. {biomarker} ya karibuni ilirekodiwa kuwa {value}{unit}{dateLabel}.",
        notAssessedOneTemplate:
          "Chanzo hakikutoa kiwango cha marejeleo, kwa hivyo Polaris haikutathmini ikiwa {biomarker} iko ndani ya kiwango. Thamani ya karibuni: {value}{unit}{dateLabel}.",
        notAssessedManyTemplate:
          "Viwango vya marejeleo havikutolewa kwa matokeo {count}, kwa hivyo Polaris haikutathmini ikiwa yako ndani ya kiwango. {biomarker} ya karibuni: {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Hali inalinganisha thamani ya hivi karibuni pekee na kiwango rejea kilichorekodiwa na chanzo. Rangi nyekundu inamaanisha iko nje ya kiwango au imetiwa alama na chanzo.",
      status: {
        noRange: "Hakuna kiwango kilichowekwa",
        noRangeHelper: "Kiwango rejea hakijatolewa",
        notAssessed: "Haijatathminiwa",
        notAssessedHelper: "Chanzo hakikutoa kiwango cha marejeleo",
        flagged: "Imetiwa alama na chanzo",
        flaggedHelper:
          "Chanzo kilitia alama matokeo haya kuwa yasiyo ya kawaida",
        above: "Juu ya kiwango",
        aboveHelper: "Lengo ≤ {max}",
        below: "Chini ya kiwango",
        belowHelper: "Lengo ≥ {min}",
        within: "Ndani ya kiwango",
        withinHelper: "Kwenye lengo",
        qualitative: "Kimaelezo",
        qualitativeHelper: "Matokeo yasiyo ya nambari",
      },
      dialog: {
        trigger: "Ongeza usomaji",
        title: "Ongeza tokeo la maabara",
        description:
          "Rekodi tokeo la maabara ili kusasisha mienendo na kulinganisha na viwango vya marejeo.",
        form: {
          biomarkerLabel: "Kipimo",
          biomarkerPlaceholder: "mf. Hemoglobini au CA 125",
          valueLabel: "Thamani",
          unitLabel: "Kizio",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Kiwango Rejea (Chini)",
          refMaxLabel: "Kiwango Rejea (Juu)",
          optionalPlaceholder: "Si lazima",
          observedLabel: "Imechukuliwa tarehe",
          saveButton: "Hifadhi usomaji",
          saving: "Inahifadhi…",
          cancel: "Ghairi",
        },
      },
      toasts: {
        saved: "Tokeo la maabara limehifadhiwa.",
        saveError: "Hatukuweza kuhifadhi tokeo hilo la maabara. Jaribu tena.",
        invalid: "Tafadhali kagua sehemu zilizoangaziwa.",
      },
      categories: {
        trendable: {
          title: "Alama za uvimbe na vipimo vya maabara",
          description:
            "Thamani za nambari tunazoweza kufuatilia kwa muda dhidi ya kiwango rejea.",
        },
        molecular: {
          title: "Matokeo ya molekuli na jenomu",
          description:
            "Matokeo ya kimaelezo kama mabadiliko, muunganiko, au alama za IHC.",
        },
        other: {
          title: "Vihashiria vingine vya kibiolojia",
          description: "Usomaji usioingia kwenye kategoria zilizo juu.",
        },
        needsAttention: {
          title: "Yanahitaji umakini",
          description:
            "Matokeo yaliyo nje ya kiwango au yaliyotiwa alama kuwa si ya kawaida kwenye ripoti ya chanzo.",
        },
        cancerBiomarkers: {
          title: "Vihashiria vya kibiolojia vya saratani",
          description:
            "Alama za uvimbe, matokeo ya kimolekuli, IHC, MSI/MMR/TMB, PD-L1, na matokeo ya saratani ya germline au somatic.",
        },
        treatmentMonitoring: {
          title: "Ufuatiliaji wa matibabu",
          description:
            "Hesabu ya damu, figo, ini, elektrolaiti, tezi dundumio, mgando wa damu, na vipimo vingine vya maabara vinavyofuatiliwa mara kwa mara wakati wa utunzaji wa saratani.",
        },
        otherRelevant: {
          title: "Matokeo mengine muhimu",
          description:
            "Matokeo yasiyo ya kawaida au yanayohusiana na utunzaji yasiyoingia kwenye sehemu kuu.",
        },
      },
      historyDialog: {
        titleTemplate: "Historia ya {biomarker}",
        descriptionTemplate: "Inaonyesha usomaji {count} kwa muda",
        empty: "Hakuna data inayopatikana",
        close: "Funga",
      },
    },
    settings: {
      menu: {
        title: "Mipangilio",
        account: "Akaunti",
        credits: "Krediti",
        appearance: "Mwonekano",
        language: "Lugha",
        connections: "Miunganisho",
        notifications: "Arifa",
        email: "Barua pepe",
        sessions: "Vikao",
        password: "Nenosiri",
      },
      pages: {
        account: {
          title: "Akaunti",
          avatar: "Avata",
          clickToChange: "Bofya avata ili kubadilisha picha ya wasifu.",
          nameEmail: "Jina na Barua Pepe",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "Kuingia kwa sasa",
          signedInAs: "Umeingia kama {email}",
          deleteAccount: "Futa akaunti",
          deleteDescription: "Futa akaunti yako kabisa.",
          deleteDialog: {
            title: "Uthibitisho wa mwisho",
            descriptionTemplate:
              "Kitendo hiki hakiwezi kutenduliwa. Ili kuthibitisha, tafadhali weka anuani ya barua pepe {email}.",
            placeholderTemplate: "Andika {email} kuthibitisha",
          },
          errors: {
            invalidFormData: "Taarifa za fomu si sahihi.",
            adminAccountCannotDelete: "Akaunti ya msimamizi haiwezi kufutwa.",
            accountDeleted: "Akaunti imefutwa.",
            noAvatarToDelete: "Hakuna picha ya kufuta.",
            avatarDeleted: "Picha imefutwa.",
            avatarUpdated: "Picha imesasishwa.",
            invalidIntent: "Nia batili.",
            unexpectedError: "Hitilafu isiyotarajiwa imetokea.",
          },
        },
        credits: {
          title: "Krediti",
          description:
            "Tazama salio lako, ongeza krediti, na angalia matumizi ya hivi karibuni.",
          addCredits: {
            title: "Ongeza krediti",
            description: "Malipo huchakatwa kwa usalama kupitia {provider}.",
            helper:
              "Krediti haziishi muda na zinaweza kutumika kwa uchambuzi unaoendeshwa na AI.",
            cta: "Ongeza krediti kwa Stripe",
          },
          history: {
            title: "Miamala ya hivi karibuni",
            description: "Masasisho yako 10 ya mwisho ya krediti.",
            empty: "Bado hakuna miamala iliyorekodiwa.",
            headers: {
              date: "Tarehe",
              type: "Aina",
              description: "Maelezo",
              amount: "Kiasi",
            },
          },
        },
        appearance: {
          title: "Mwonekano",
          description:
            "Binafsisha mwonekano wa programu. Badilisha kiotomatiki kati ya mandhari ya mchana na usiku.",
          largeText: {
            title: "Maandishi makubwa",
            description:
              "Ongeza ukubwa wa maandishi na nafasi kwenye programu yote.",
          },
        },
        language: {
          title: "Lugha",
          description:
            "Weka lugha unayopendelea kwa maudhui na muhtasari unaozalishwa na AI.",
          hint: "Mpangilio huu huamua lugha ya maudhui na muhtasari unaozalishwa na AI.",
          save: "Hifadhi upendeleo",
          saving: "Inahifadhi…",
          toasts: {
            invalidSelection: "Uteuzi wa lugha si sahihi.",
            updated: "Upendeleo wa lugha umesasishwa.",
          },
        },
        connections: {
          title: "Miunganisho",
          description:
            "Unaweza kuunganisha akaunti yako na huduma za watu wengine hapa chini.",
          status: {
            connectedOnTemplate: "Imeunganishwa tarehe {date}",
            notConnected: "Haijaunganishwa",
          },
          actions: {
            connect: "Unganisha",
            disconnect: "Tenganisha",
            connecting: "Inaunganisha…",
            disconnecting: "Inatenganisha…",
          },
          toasts: {
            connectFailed: "Imeshindwa kuunganisha.",
            disconnectFailed: "Imeshindwa kutenganisha.",
          },
        },
        notifications: {
          title: "Arifa",
          description:
            "Chagua jinsi Polaris inavyopaswa kukukumbusha masasisho ya utunzaji.",
          toasts: {
            unsupportedAction: "Kitendo kisichotumika",
            channelsRequired: "Chagua angalau njia moja ya kutuma.",
            updateFailed: "Imeshindwa kusasisha mapendeleo ya vikumbusho.",
            updated: "Mapendeleo ya vikumbusho yamesasishwa.",
          },
          form: {
            cardTitle: "Mapendeleo ya vikumbusho",
            cardDescription:
              "Sanidi marudio, njia za kutuma, na muda wa vikumbusho.",
            enableLabel: "Washa vikumbusho",
            enableDescription:
              "Vikumbusho vinajumuisha muhtasari wa kila siku wa hati, muhtasari wa AI, na ulinganishaji wa majaribio.",
            cadenceLabel: "Marudio",
            sendTimeLabel: "Muda wa vikumbusho (UTC)",
            timezoneLabel: "Ukanda wa saa",
            timezoneFootnote:
              "Uteuzi wa ukanda wa saa huhifadhiwa kwa ujanibishaji wa baadaye.",
            channelsLabel: "Njia za kutuma",
            cadenceOptions: {
              daily: "Kila siku",
              weekly: "Kila wiki",
              monthly: "Kila mwezi",
            },
            channelNames: {
              email: "Barua pepe",
              sms: "SMS",
              push: "Push",
            },
            save: "Hifadhi mapendeleo",
            saving: "Inahifadhi…",
          },
          upcoming: {
            title: "Ratiba ijayo",
            description:
              "Fuatilia utumaji ujao uliopangwa na uwasilishaji wa hivi karibuni.",
            nextReminder: "Kikumbusho kijacho",
            disabled: "Vikumbusho vimezimwa kwa sasa.",
            recentTitle: "Uwasilishaji wa hivi karibuni",
            recentEmpty: "Bado hakuna uwasilishaji wa vikumbusho uliorekodiwa.",
            table: {
              headers: {
                scheduled: "Imepangwa",
                channel: "Njia",
                status: "Hali",
                sent: "Imetumwa",
              },
              statuses: {
                sent: "Imetumwa",
                failed: "Imeshindwa",
                pending: "Inasubiri",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "Hitilafu",
              errorDescription: "Imeshindwa kupakia takwimu za arifa.",
              cards: {
                totalTitle: "Jumla iliyotumwa",
                totalSubtitle: "Arifa za barua pepe za muda wote",
                deliveredTitle: "Imewasilishwa",
                deliveredSubtitle: "{rate}% kiwango cha mafanikio",
                failedTitle: "Imeshindwa",
                failedSubtitle: "{rate}% kiwango cha kushindwa",
                pendingTitle: "Inasubiri",
                pendingSubtitle: "Inasubiri uwasilishaji",
              },
              activity: {
                title: "Shughuli za hivi karibuni",
                description:
                  "Shughuli za arifa za barua pepe kwa siku 7 zilizopita",
                legendDaily: "Shughuli ya kila siku",
                legendSent: "Imetumwa",
                legendFailed: "Imeshindwa",
                emptyTitle: "Hakuna shughuli za hivi karibuni",
                emptySubtitle: "Shughuli zako za arifa zitaonekana hapa",
              },
              quick: {
                title: "Vipimo vya utendaji",
                description:
                  "Viashiria vya utendaji wa uwasilishaji wa barua pepe",
                successRate: "Kiwango cha mafanikio ya uwasilishaji",
                avgDaily: "Wastani wa barua pepe kwa siku",
                perDaySuffix: "/siku",
                systemHealth: "Afya ya mfumo",
                healthGood: "Nzuri",
                healthNeedsAttention: "Inahitaji uangalizi",
              },
            },
            history: {
              errorTitle: "Hitilafu",
              errorDescription: "Imeshindwa kupakia historia ya arifa.",
              headerTitle: "Historia ya barua pepe",
              headerDescription:
                "Tazama historia ya arifa zako za barua pepe na hali ya uwasilishaji",
              totalTemplate: "Jumla ya arifa {count}",
              searchPlaceholder: "Tafuta arifa…",
              statusPlaceholder: "Chuja kwa hali",
              filterAll: "Hali zote",
              filterSent: "Imetumwa",
              filterFailed: "Imeshindwa",
              filterPending: "Inasubiri",
              filterCancelled: "Imeghairiwa",
              emptyTitle: "Hakuna arifa zilizopatikana",
              emptyAdjustFilters: "Jaribu kurekebisha vichujio vyako",
              emptyWillAppear:
                "Utaona arifa zako za barua pepe hapa mara zinapotumwa",
              loadMore: "Pakia zaidi (inakuja hivi karibuni)",
              item: {
                toPrefix: "Kwa: ",
                sentTemplate: "Imetumwa {date}",
                createdTemplate: "Imeundwa {date}",
                showMore: "Onyesha zaidi",
                showLess: "Onyesha chache",
                idLabel: "Kitambulisho cha arifa:",
                errorLabel: "Hitilafu:",
                templateLabel: "Kiolezo:",
              },
            },
          },
        },
        email: {
          title: "Arifa za barua pepe",
          description:
            "Dhibiti mapendeleo yako ya arifa za barua pepe na usajili.",
          cardTitle: "Mipangilio ya barua pepe",
          cardDescription:
            "Sanidi jinsi na lini unavyopokea arifa za barua pepe.",
          save: "Hifadhi mapendeleo",
          saving: "Inahifadhi…",
          unsavedChanges: "Una mabadiliko ambayo hayajahifadhiwa",
          toasts: {
            saveSuccess: "Mapendeleo ya arifa yamesasishwa kwa mafanikio.",
            saveError: "Imeshindwa kusasisha mapendeleo.",
          },
          enableLabel: "Washa arifa za barua pepe",
          enableDescription: "Pokea arifa za barua pepe kutoka Polaris",
          enableDescriptionTemplate: "Pokea arifa za barua pepe kwenye {email}",
          frequencyLabel: "Marudio ya arifa",
          frequencyHelp: "Chagua ni mara ngapi unataka kupokea arifa",
          digestTimeLabel: "Muda wa muhtasari",
          digestTimeHelp: "Ungependa kupokea muhtasari wako saa ngapi?",
          categoriesLabel: "Kategoria za arifa",
          categoriesDescription: "Chagua aina za arifa unazotaka kupokea.",
          testEmail: {
            button: "Tuma barua pepe ya majaribio",
            sendingLabel: "Inatuma…",
            firstNameFallback: "Mtumiaji wa majaribio",
            successToast: "Barua pepe ya majaribio imetumwa kwa mafanikio.",
            errorToast: "Imeshindwa kutuma barua pepe ya majaribio.",
          },
          frequencyOptions: {
            instant: "Mara moja",
            daily: "Kila siku",
            weekly: "Kila wiki",
            never: "Kamwe",
          },
          categories: {
            appointments: {
              name: "Miadi",
              description: "Pokea arifa kuhusu miadi inayokuja",
            },
            documents: {
              name: "Hati",
              description: "Pata taarifa hati mpya zinapopakiwa",
            },
            messages: {
              name: "Ujumbe",
              description:
                "Tahadhari za ujumbe mpya kutoka kwa timu yako ya utunzaji",
            },
            biomarkers: {
              name: "Vihashiria vya kibiolojia",
              description:
                "Arifa za matokeo na tahadhari za vihashiria vya kibiolojia",
            },
            tasks: {
              name: "Kazi na vikumbusho",
              description: "Vikumbusho vya kazi na tarehe za mwisho",
            },
            system: {
              name: "Arifa za mfumo",
              description: "Masasisho muhimu ya mfumo na arifa za akaunti",
            },
            marketing: {
              name: "Masoko na masasisho",
              description: "Masasisho ya bidhaa, vidokezo, na jarida",
            },
          },
        },
        password: {
          title: "Nenosiri",
          changeTitle: "Badilisha nenosiri lako",
          changeDescription:
            "Ikiwa tayari umeweka nenosiri, unaweza kulisasisha hapa. Ikiwa umesahau nenosiri, tafadhali liweke upya hapa chini.",
          resetTitle: "Weka upya nenosiri lako",
          resetDescription:
            "Ikiwa umesahau nenosiri lako, unaweza kuliweka upya hapa. Vinginevyo, ikiwa umejisajili kupitia GitHub / Google na zaidi, unaweza pia kuweka nenosiri hapa.",
          resetCta: "Weka upya nenosiri ↗",
          dialog: {
            trigger: "Badilisha nenosiri",
            title: "Badilisha nenosiri",
            description:
              "Fanya mabadiliko ya nenosiri hapa. Unaweza kubadilisha nenosiri na kuweka nenosiri jipya.",
            fields: {
              currentPassword: "Nenosiri la sasa",
              newPassword: "Nenosiri jipya",
              confirmNewPassword: "Thibitisha nenosiri jipya",
            },
            actions: {
              save: "Hifadhi mabadiliko",
              saving: "Inahifadhi…",
            },
            toasts: {
              success:
                "Nenosiri limebadilishwa kwa mafanikio! Vikao vingine vimeondolewa.",
              error: "Hitilafu isiyotarajiwa imetokea.",
            },
          },
        },
        sessions: {
          title: "Vikao",
          description:
            "Ikiwa ni lazima, unaweza kutoka kwenye vikao vingine vyote vya kivinjari. Baadhi ya vikao vya hivi karibuni vinaonyeshwa hapa chini, lakini orodha hii huenda isiwe kamili. Ikiwa unadhani akaunti yako imeathiriwa, unapaswa pia kusasisha nenosiri lako.",
          errorLoading: "Hitilafu kupakia vikao.",
          refresh: "Sasisha",
          empty: "Hakuna vikao vilivyopatikana.",
          toastSuccess: "Umetoka kwenye vikao vingine kwa mafanikio.",
          toastError: "Hitilafu isiyotarajiwa imetokea.",
          revoke: {
            trigger: "Toka kwenye vikao vingine",
            title: "Una uhakika?",
            description:
              "Una uhakika unataka kutoka kwenye vikao vingine? Hii itakutoa kwenye vikao vyote isipokuwa hiki cha sasa.",
            cancel: "Ghairi",
            confirm: "Toka",
            confirming: "Inatoka…",
          },
          labels: {
            currentDevice: "Kifaa cha sasa",
            ipAddress: "Anuani ya IP: {address}",
            unknownIp: "IP isiyojulikana",
            unknownSystem: "Mfumo usiojulikana",
            unknownBrowser: "Kivinjari kisichojulikana",
            lastActive: "Mara ya mwisho kutumika: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Ongeza kazi",
        addTaskDisabled: "Wasimamizi pekee ndio wanaoweza kuongeza kazi mpya.",
        adding: "Inaongeza…",
        add: "Ongeza kazi",
        addPlaceholder: "Ongeza kwenye {column}",
        viewDetails: "Tazama maelezo",
        moveUp: "Sogeza juu",
        moveDown: "Sogeza chini",
        toPreviousColumn: "Kwenye safu iliyopita",
        toNextColumn: "Kwenye safu inayofuata",
        dragHandleDescription: "Kishikio cha kuburuta",
        caregiver: "Watunzaji",
        unassigned: "Haijapangiwa mtu",
        noDueDate: "Haina tarehe ya mwisho",
        due: "Mwisho {date}",
        empty: {
          manage: "Bado hakuna kazi. Ongeza moja ili kazi ionekane.",
          view: "Hakuna kazi katika safu hii.",
        },
        reorderAriaLabel: "Panga upya kazi {title}",
        normal: "Kawaida",
        priority: {
          low: "Chini",
          normal: "Kawaida",
          high: "Juu",
          urgent: "Haraka",
        },
        keyboardInstructions: {
          grab: "Lenga kishikio cha kuburuta kisha bonyeza Enter au Space ili kushika kazi hii, halafu tumia vitufe vya mshale kuisogeza. Bonyeza Escape kughairi.",
          grabbed:
            "Kazi imeshikiliwa. Tumia vitufe vya mshale kuisogeza ndani ya safu au kati ya safu. Bonyeza Enter ili kuachia au Escape kughairi.",
        },
        form: {
          title: "Maelezo ya kazi",
          currentlyIn: "Kwa sasa iko kwenye {column}",
          titleLabel: "Kichwa",
          priorityLabel: "Umuhimu",
          dueDateLabel: "Tarehe ya mwisho",
          descriptionLabel: "Maelezo",
          selectPriorityPlaceholder: "Chagua umuhimu",
          saveChanges: "Hifadhi mabadiliko",
          saving: "Inahifadhi…",
          saveDueDate: "Hifadhi tarehe ya mwisho",
          savingDueDate: "Inahifadhi…",
          clearDueDate: "Futa tarehe",
          descriptionPlaceholder:
            "Ongeza muktadha zaidi au hatua zinazofuata kwa ajili ya kazi hii.",
        },
        lanes: {
          tasks: "Kazi",
          todo: "Zinazopaswa kufanywa",
          inProgress: "Zinaendelea",
          review: "Kukagua",
          done: "Zimekamilika",
          notSet: "Haijawekwa",
        },
        laneDescriptions: {
          todo: "Kazi mpya za usaidizi au ambazo hazijapangiwa mtu.",
          inProgress:
            "Washiriki wa timu ya utunzaji wanafanyia kazi kazi hizi.",
          done: "Juhudi zilizokamilika hivi karibuni na ufuatiliaji.",
        },
        summary: {
          lane: "Safu",
          assignee: "Mhusika",
          dueDate: "Tarehe ya mwisho",
          priority: "Kipaumbele",
          notSet: "Haijawekwa",
        },
        activity: {
          title: "Historia ya shughuli",
          loading: "Inapakia shughuli…",
          empty: "Bado hakuna shughuli iliyorekodiwa.",
        },
        assignSelf: "Jipangie",
        clearAssignee: "Ondoa mhusika",
        readOnly: {
          titleLabel: "Kichwa",
          descriptionLabel: "Maelezo",
          noDetails: "Bado hakuna maelezo ya ziada.",
          notice:
            "Unaweza kuona kazi hii lakini ni watunzaji wenye ufikiaji wa kusimamia pekee ndio wanaoweza kuihariri.",
        },
        errors: {
          "patient-id-required": "Kitambulisho cha mgonjwa kinahitajika.",
          "permission-denied": "Huna ruhusa ya kusimamia kazi.",
          "title-required": "Kichwa cha kazi kinahitajika.",
          "invalid-column": "Safu si sahihi.",
          "invalid-due-date": "Tarehe ya mwisho si sahihi.",
          "invalid-assignment": "Mabadiliko ya upangaji si sahihi.",
          "task-id-required": "Kitambulisho cha kazi kinahitajika.",
          "invalid-description": "Maelezo si sahihi.",
          "invalid-priority": "Kipaumbele si sahihi.",
          "no-changes": "Hakuna mabadiliko yaliyowasilishwa.",
          "unsupported-action": "Kitendo kisichoungwa mkono.",
        },
        relativeFallback: "hivi karibuni",
      },
    },
  },
};
