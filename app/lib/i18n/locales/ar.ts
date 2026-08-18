// biome-ignore-all lint/style/noNonNullAssertion: locale augmentation mutates guaranteed base branches
import type { TranslationDictionaryOverride } from "../types";
import {
  adminDashboardUiFallback,
  clinicalTrialResultsExperienceFallback,
  patientOverviewMobileSummaryFallback,
} from "./dashboard-ui-fallback";

export const ar: TranslationDictionaryOverride = {
  languageName: "العربية",
  common: {
    home: "الرئيسية",
    labels: {
      patient: "المريض",
      you: "أنت",
      features: "المزايا",
      security: "الأمان",
    },
    reports: {
      tagline: "سري • مُولَّد بالذكاء الاصطناعي • ليس نصيحة طبية",
      anonymousPatient: "مجهول",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "المريض",
        generated: "تم الإنشاء",
        reference: "المرجع",
        guideline: "الإرشادات",
        language: "اللغة",
        model: "النموذج",
        citations: "الاستشهادات",
        trials: "التجارب السريرية",
        status: "الحالة",
        agent: "الوكيل",
        assessment: "التقييم",
        complianceScore: "درجة الامتثال",
        overallConfidence: "الثقة الإجمالية",
      },
      markdown: {
        disclaimer:
          "**إخلاء المسؤولية:** تم إنشاء هذا التقرير بواسطة Polaris AI. وهو لأغراض معلوماتية فقط ولا يشكل نصيحة طبية أو تشخيصًا أو علاجًا. استشر دائمًا مقدم رعاية صحية مؤهلاً.",
      },
      medicalDisclaimer: {
        label: "إخلاء المسؤولية الطبية:",
        text: "تم إنشاء هذا التقرير بواسطة نظام ذكاء اصطناعي (Polaris) وهو مخصص لأغراض معلوماتية وتعليمية فقط. لا يُعد نصيحة طبية أو تشخيصًا أو علاجًا. لا ينبغي استخدام المحتوى الوارد هنا كبديل عن المشورة الطبية أو التشخيص أو العلاج المهني. اطلب دائمًا مشورة طبيبك أو أي مقدم رعاية صحية مؤهل آخر بشأن أي أسئلة قد تكون لديك حول حالة طبية. لا تتجاهل أبدًا المشورة الطبية المهنية ولا تؤخر طلب الرعاية بسبب شيء قرأته في هذا التقرير.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "المريض أو أحد أفراد الأسرة",
      caregiver_support: "فريق مقدمي الرعاية",
      caregiver_family_doctor: "طبيب الأسرة",
      caregiver_oncologist: "طبيب الأورام",
      admin: "المسؤول",
    },
    recommendations: {
      avoid: "تجنب",
      use_with_caution: "استخدم بحذر",
      acceptable: "مقبول",
    },
    actions: {
      contactSupport: "اتصل بالدعم",
      signIn: "تسجيل الدخول",
      signUp: "إنشاء حساب",
      getStarted: "ابدأ مجانًا",
      startFreeToday: "ابدأ مجانًا اليوم",
      seeHowItWorks: "كيف يعمل",
      signOut: "تسجيل الخروج",
      save: "حفظ",
      cancel: "إلغاء",
      delete: "حذف",
      deleteConfirmation: "هل أنت متأكد أنك تريد الحذف؟",
      edit: "تعديل",
      view: "عرض",
      download: "تنزيل",
      upload: "رفع",
      search: "بحث",
      filter: "تصفية",
      sort: "ترتيب",
      addFilter: "إضافة عامل تصفية",
      export: "تصدير",
      remove: "إزالة",
      more: "المزيد",
      close: "إغلاق",
      confirm: "تأكيد",
      submit: "إرسال",
      continue: "متابعة",
      back: "رجوع",
      backToHome: "العودة إلى الصفحة الرئيسية",
      clear: "مسح",
      goHome: "الذهاب للرئيسية",
      reloadPage: "إعادة تحميل الصفحة",
      scrollToTop: "التمرير للأعلى",
      scrollToBottom: "التمرير للأسفل",
    },
    reportPdfActions: {
      downloadPdf: "تنزيل ملف PDF",
      emailReport: "إرسال التقرير عبر البريد",
      printFallback: "طباعة",
      generatingPdf: "جاري إنشاء ملف PDF...",
      pdfUnavailable: "ملف PDF غير متوفر",
      menuAriaLabel: "إجراءات التقرير",
      emailDialog: {
        title: "إرسال التقرير بصيغة PDF عبر البريد",
        description:
          "إرسال نسخة آمنة من هذا التقرير بصيغة PDF إلى عنوان بريد إلكتروني.",
        emailLabel: "البريد الإلكتروني للمستلم",
        emailPlaceholder: "doctor@example.com",
        cancel: "إلغاء",
        send: "إرسال البريد",
        sending: "جاري الإرسال...",
        success: "تم إدراج إرسال التقرير في قائمة الانتظار بنجاح.",
        errors: {
          invalidEmail: "يرجى إدخال عنوان بريد إلكتروني صالح.",
          rateLimited:
            "طلبات البريد الإلكتروني لهذا التقرير كثيرة جداً. يرجى المحاولة مرة أخرى لاحقاً.",
          reportNotFound: "التقرير غير موجود.",
          pdfGenerating:
            "ملف PDF لا يزال قيد الإنشاء. يرجى الانتظار والمحاولة مرة أخرى قريباً.",
          pdfUnavailable: "ملف PDF غير متوفر لهذا التقرير.",
          queueUnavailable:
            "خدمة توصيل البريد غير متوفرة مؤقتاً. يرجى المحاولة مرة أخرى لاحقاً.",
          generic: "تعذر إرسال التقرير عبر البريد الآن.",
        },
      },
    },
    a11y: {
      breadcrumb: "مسار التنقل",
      analysisProgress: "تقدم التحليل",
      secondOpinionAnalysisProgress: "تقدم تحليل الرأي الثاني",
    },
    languageSwitcher: {
      label: "اللغة",
      placeholder: "اختر لغة",
    },
    passwordField: {
      show: "إظهار كلمة المرور",
      hide: "إخفاء كلمة المرور",
    },
    colorSchemeToggle: {
      toggleLabel: "تبديل نظام الألوان",
      lightTheme: "فاتح",
      darkTheme: "داكن",
      systemTheme: "النظام",
    },
    appLogo: {
      tagline: "تمكين المرضى",
    },
    avatarCropper: {
      changeImage: "تغيير الصورة",
      uploadImage: "تحميل الصورة",
      userAvatar: "صورة المستخدم الرمزية",
      defaultAvatar: "الصورة الرمزية الافتراضية",
      removeImage: "إزالة الصورة",
      uploadImageFile: "تحميل ملف الصورة",
      avatarCropperTitle: "قص الصورة الرمزية",
      avatarCropperDescription: "مربع حوار قص الصورة الرمزية",
      zoomSlider: "شريط تمرير التكبير",
      cancel: "إلغاء",
      setAvatar: "تعيين الصورة الرمزية",
    },
    avatarSelector: {
      currentAvatarAlt: "الصورة الرمزية الحالية",
      fileSizeError: "يجب أن يكون حجم الملف أقل من {maxSize} ميغابايت.",
      fileTypeError: "يتم دعم تنسيقات .jpg و .jpeg و .png و .webp فقط.",
      changeAvatar: "تغيير الصورة الرمزية",
      deleteAvatar: "حذف الصورة الرمزية",
      addAvatar: "إضافة صورة رمزية",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'الملف "{file}" ليس نوع ملف مقبول.',
        maxFilesTemplate: "يمكنك تحميل {maxFiles} ملفًا كحد أقصى.",
        someFilesTooLargeTemplate:
          "تتجاوز بعض الملفات الحد الأقصى للحجم {maxSize}.",
        fileTooLargeTemplateSingle: "يتجاوز الملف الحد الأقصى للحجم {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "نصيحة Polaris",
    },
    status: {
      loading: "جارٍ التحميل…",
      loadingIndicator: "جارٍ التحميل…",
      deleting: "جارٍ الحذف…",
      signingOut: "جارٍ تسجيل الخروج…",
      processing: "جارٍ المعالجة…",
      reprocessing: "جارٍ إعادة المعالجة…",
      updating: "جارٍ التحديث…",
      creating: "جارٍ الإنشاء…",
      success: "نجاح",
      error: "خطأ",
      warning: "تحذير",
      info: "معلومات",
      pending: "قيد الانتظار",
      ready: "جاهز",
      failed: "فشل",
      archived: "مؤرشف",
      open: "مفتوح",
      snoozed: "مؤجل",
      cleared: "تم مسحه",
      saving: "جارٍ الحفظ…",
    },
    priorities: {
      low: "منخفضة",
      normal: "عادية",
      standard: "قياسية",
      medium: "متوسطة",
      high: "عالية",
      urgent: "عاجلة",
      critical: "حرجة",
    },
    messages: {
      pleaseTryAgain: "يرجى المحاولة مرة أخرى",
      noResultsFound: "لم يتم العثور على نتائج",
      invalidRequest: "طلب غير صالح",
      unknown: "غير معروف",
      unauthorized: "غير مصرح",
      forbidden: "ممنوع",
      profileIncomplete: "الملف الشخصي غير مكتمل",
      tooManyRequests: "طلبات كثيرة جدًا",
      internalServerError: "خطأ داخلي في الخادم",
      methodNotAllowed: "الطريقة غير مسموح بها",
      invalidJsonPayload: "بيانات JSON غير صالحة",
      invalidJsonBody: "محتوى JSON غير صالح",
      templateRequired: "القالب مطلوب",
      patientIdRequired: "معرّف المريض مطلوب.",
      validationFailed: "فشل التحقق",
      invalidIntent: "نية غير صالحة",
      invalidAction: "إجراء غير صالح.",
      invalidColorScheme: "نظام ألوان غير صالح",
      invalidTextSize: "تفضيل حجم النص غير صالح",
      failedToLoadImage: "فشل تحميل الصورة",
    },
    pageFeedback: {
      ariaLabel: "ملاحظات الصفحة",
      title: "هل كان هذا مفيدًا؟",
      description:
        "ملاحظاتك تساعدنا على تحسين Polaris. يرجى تجنب مشاركة تفاصيل طبية شخصية.",
      thanks: "شكرًا — يساعدنا ذلك على التحسين.",
      reasonPrompt: "ما المشكلة؟",
      actions: {
        yes: "نعم",
        no: "لا",
        skip: "تخطي",
      },
      reasons: {
        notSureNext: "غير متأكد مما يجب فعله بعد ذلك",
        tooConfusing: "مربك",
        tooTechnical: "تقني أكثر من اللازم",
        missingInfo: "معلومات ناقصة",
        bug: "هناك شيء لم يعمل",
        other: "أخرى",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "تم عرض مساحة عمل المريض",
        viewedSummary: "تم عرض ملخص المريض",
        viewedDocumentsTab: "تم عرض تبويب المستندات",
        viewedMessagesTab: "تم عرض تبويب الرسائل",
        viewedTasksTab: "تم عرض تبويب المهام",
        viewedAccessTab: "تم عرض تبويب الوصول",
        viewedDocument: "تم عرض المستند",
        viewedDocumentWithTitle: "تم عرض المستند: {title}",
        uploadedDocument: "تم تحميل مستند",
        uploadedDocumentWithTitle: "تم تحميل مستند: {title}",
        approvedExtraction: "تمت الموافقة على استخراج الذكاء الاصطناعي",
        approvedExtractionWithTitle:
          "تمت الموافقة على استخراج الذكاء الاصطناعي لـ: {title}",
        sentMessage: "تم إرسال رسالة",
        markedMessagesRead: "تم وضع علامة مقروء على الرسائل",
        markedMessagesReadWithCount: "تم وضع علامة مقروء على {count} رسالة",
        createdTask: "تم إنشاء مهمة",
        createdTaskWithTitle: "تم إنشاء مهمة: {title}",
        updatedTask: "تم تحديث المهمة",
        updatedTaskWithTitle: "تم تحديث المهمة: {title}",
        updatedTaskFieldWithTitle: "تم تحديث {field} للمهمة: {title}",
        movedTask: "تم نقل مهمة",
        movedTaskWithDetails: 'تم نقل المهمة "{title}" من {from} إلى {to}',
        changedAccessWithLevels:
          "تم تغيير مستوى الوصول من {prev} إلى {newLevel}",
        updatedPermissions: "تم تحديث الأذونات",
        requestedManageAccess: "تم طلب صلاحية الإدارة",
        approvedManageAccessRequest: "تمت الموافقة على طلب صلاحية الإدارة",
        deniedManageAccessRequest: "تم رفض طلب صلاحية الإدارة",
        adjustedCredits: "تعديل الرصيد",
        adjustedCreditsWithAmount: "تعديل الرصيد بمقدار {amount}",
      },
      csvHeaders: {
        id: "المعرّف",
        timestamp: "الوقت",
        actorName: "اسم المنفذ",
        actorEmail: "بريد المنفذ الإلكتروني",
        actorRole: "دور المنفذ",
        patientName: "اسم المريض",
        patientEmail: "بريد المريض الإلكتروني",
        action: "الإجراء",
        resourceType: "نوع المورد",
        resourceId: "معرّف المورد",
        description: "الوصف",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# لقطة سياق المريض",
        patientDemographics: "## البيانات الديموغرافية للمريض",
        clinicalEntities: "## الكيانات السريرية (من المستندات)",
        documentSummaries: "## ملخصات المستندات",
        selfReports: "## التقارير الذاتية",
        biomarkers: "## المؤشرات الحيوية",
        timeline: "## الخط الزمني",
        careTasks: "## مهام الرعاية",
        patientQuestions: "## أسئلة المريض",
      },
      tables: {
        selfReports: {
          headers: {
            date: "التاريخ",
            category: "الفئة",
            symptom: "العَرَض",
            severity: "الشدة",
            notes: "ملاحظات",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "المؤشر الحيوي",
            value: "القيمة",
            range: "النطاق",
            flagged: "مُعلّم",
            observed: "تمت ملاحظته",
          },
        },
        timeline: {
          headers: {
            date: "التاريخ",
            type: "النوع",
            title: "العنوان",
            description: "الوصف",
          },
        },
        careTasks: {
          headers: {
            status: "الحالة",
            category: "الفئة",
            priority: "الأولوية",
            title: "العنوان",
            due: "موعد الاستحقاق",
          },
        },
      },
      defaults: {
        notReported: "غير مُبلّغ",
        unknown: "غير معروف",
        unknownDate: "تاريخ غير معروف",
        symptomCategory: "عَرَض",
        unknownBiomarker: "مؤشر حيوي غير معروف",
        yes: "نعم",
        no: "لا",
        eventType: "حدث",
        untitledEvent: "حدث بدون عنوان",
        done: "تم",
        open: "مفتوح",
        other: "أخرى",
        normalPriority: "عادية",
        untitledTask: "مهمة بدون عنوان",
        dash: "—",
        recent: "مؤخرًا",
        sourceChat: "دردشة المساعد",
        sourceDeepSearch: "بحث عميق",
        lowConfidenceUploadDateTemplate:
          "تاريخ غير معروف (مخزن تحت تاريخ التحميل {date} للمراجعة)",
      },
      profile: {
        primaryDiagnosis: "التشخيص الأساسي",
        stage: "المرحلة",
        dateOfBirth: "تاريخ الميلاد",
        careFacility: "مرفق الرعاية",
        oncologyLead: "طبيب الأورام المسؤول",
      },
      entities: {
        diagnoses: "التشخيصات",
        treatments: "العلاجات",
        medications: "الأدوية",
      },
      labels: {
        clinicalImplications: "الآثار السريرية",
      },
      documentSummaryUnavailableTemplate: "الملخص غير متوفر بعد للمستند {id}",
      updatedTemplate: " _(تم التحديث {date})_",
    },
    tables: {
      defaults: {
        notReported: "غير مُبلّغ",
        untitledSource: "مصدر بدون عنوان",
      },
      biomarkers: {
        headers: {
          observed: "تمت ملاحظته",
        },
      },
    },
    shortcuts: {
      heading: "اختصارات لوحة المفاتيح",
      descriptions: {
        goToDashboard: "الانتقال إلى الصفحة الرئيسية",
        goToDocuments: "الانتقال إلى المستندات",
        goToMessages: "الانتقال إلى الرسائل",
        goToSettings: "الانتقال إلى الإعدادات",
        search: "بحث",
        newDocument: "مستند جديد",
        toggleTheme: "تبديل السمة",
        showHelp: "عرض المساعدة",
        formSubmit: "إرسال النموذج",
        formCancel: "إلغاء",
        formReset: "إعادة ضبط النموذج",
        table: {
          next: "السطر التالي",
          previous: "السطر السابق",
          first: "السطر الأول",
          last: "السطر الأخير",
          select: "تحديد السطر",
          open: "فتح السطر",
        },
      },
    },
    pagination: {
      previous: "السابق",
      next: "التالي",
      goToPrevious: "الانتقال إلى الصفحة السابقة",
      goToNext: "الانتقال إلى الصفحة التالية",
      morePages: "صفحات أكثر",
      ariaLabel: "التنقل بين الصفحات",
      pageOfTemplate: "الصفحة {page} من {total}",
    },
    form: {
      name: "الاسم",
      email: "البريد الإلكتروني",
      password: "كلمة المرور",
      confirmPassword: "تأكيد كلمة المرور",
      description: "الوصف",
    },
    commandPalette: {
      title: "لوحة الأوامر",
      description: "ابحث عن أمر لتشغيله…",
    },
    reportViewMode: {
      legend: "وضع عرض التقرير",
      modes: {
        simple: {
          label: "بكلمات بسيطة",
          description: "ملخص والخطوات التالية",
        },
        clinical: {
          label: "تفاصيل سريرية",
          description: "التقرير الكامل والتفاصيل التقنية",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "عرض مبسّط",
      clinicalView: "التفاصيل السريرية",
      overview: "نظرة عامة",
      bottomLine: "الخلاصة",
      keyFindings: "النتائج الرئيسية",
      priority: "الأولوية",
      certainty: "درجة اليقين",
      urgentDiscussion: "موضوعات عاجلة للنقاش",
      dataCompleteness: "اكتمال البيانات",
      limitations: "القيود",
      evidence: "الأدلة والمصادر",
      gaps: "فجوات البيانات",
      discussionItems: "الأسئلة والإجراءات",
      provenance: "مصدر البيانات",
      generated: "تاريخ الإنشاء",
      engine: "محرك التحليل",
      promptVersion: "إصدار التعليمات",
      schemaVersion: "إصدار المخطط",
      inputSnapshot: "لقطة بيانات الإدخال",
      current: "التقرير الحالي",
      outdated: "تقرير قديم",
      unsupported: "إصدار تقرير غير مدعوم",
      newerData: "تتوفر بيانات أحدث للمريض",
      upgradeTitle: "يستخدم هذا التقرير تنسيق تحليل أقدم",
      upgradeDescription:
        "لا يتم هنا عرض المحتوى القديم أو نسخه أو إرساله بالبريد الإلكتروني أو تصديره. شغّل الترقية المجانية لمرة واحدة والقابلة للتدقيق لإنشاء تقرير حالي من أحدث لقطة مصرّح بها.",
      upgradeAction: "تشغيل الترقية المجانية",
      upgradeError:
        "الترقية غير جاهزة بعد. حاول مجددًا بعد قليل أو تواصل مع الدعم.",
      unsupportedTitle: "أُنشئ هذا التقرير بتنسيق أحدث",
      unsupportedDescription:
        "لا يمكن للعارض الحالي إظهار هذا الإصدار بصورة آمنة.",
      sectionSelector: "قسم التقرير",
      openSource: "فتح تفاصيل المصدر",
      insufficientEvidence: "الأدلة المتحقق منها غير كافية",
    },
    aiDataQuality: {
      title: "حول هذه النتائج",
      description: "نظرة سريعة على ما تم استخدامه لإعداد هذا التقرير.",
      fields: {
        updated: "آخر تحديث",
        records: "سجلاتك المستخدمة",
        sources: "مصادر البحث",
        missing: "معلومات مفقودة",
        confidence: "مستوى الثقة",
      },
      values: {
        unknown: "غير معروف",
        recordsTemplate: "{count} سجلات",
        sourcesTemplate: "{count} مصادر",
        missingNone: "لا شيء محدد",
        missingTemplate: "{count} عناصر",
      },
      warnings: {
        newerDataTitle: "توجد معلومات أحدث",
        newerDataDescription:
          "لديك سجلات أحدث منذ إنشاء هذا التقرير. فكّر في تشغيله مرة أخرى.",
      },
      actions: {
        addRecords: "أضف المزيد من السجلات",
      },
      caveat:
        "ليس نصيحة طبية. قد يخطئ الذكاء الاصطناعي. استخدم هذا كنقطة بداية وتأكد مع فريق الرعاية الخاص بك.",
    },
    assistant: {
      conversation: {
        emptyState: {
          title: "لا توجد رسائل بعد",
          description: "ابدأ محادثة لعرض الرسائل هنا",
        },
      },
      summaryCard: {
        title: "ملخص المساعد",
        online: "متصل",
        idle: "خامل",
        updated: "تم التحديث {relative}",
        updatedFallback: "تم التحديث للتو",
      },
      ui: {
        quickPrompts: "اقتراحات سريعة",
        thinking: "يفكّر…",
        thoughtShort: "فكّر لبضع ثوانٍ",
        thoughtDuration: "فكّر لمدة {seconds} ثانية",
        usedSourcesTemplate: "تم استخدام {count} مصدر",
        send: "إرسال رسالة",
        previousBranch: "الفرع السابق",
        nextBranch: "الفرع التالي",
        branchPageTemplate: "{current} من {total}",
      },
      attachments: {
        addPhotosOrFiles: "إضافة صور أو ملفات",
        uploadFiles: "رفع ملفات",
        imageLabel: "صورة",
        fileLabel: "مرفق",
        altFallback: "مرفق",
        removeAttachmentAria: "إزالة المرفق",
        errors: {
          accept: "لا توجد ملفات تطابق الأنواع المقبولة.",
          maxFileSize: "جميع الملفات تتجاوز الحجم الأقصى.",
          maxFiles: "عدد كبير جداً من الملفات. لم تتم إضافة بعضها.",
        },
      },
      breadcrumb: "المساعد",
      heroTitle: "مساحة عمل المساعد الذكي",
      heroDescription:
        "تابع المحادثات، واستخدم الأوامر السريعة، واستقبل ردود الذكاء الاصطناعي الفورية مع وعي ذكي بالسياق.",
      sidebar: {
        title: "المحادثات",
        description: "عُد إلى محادثة سابقة أو ابدأ محادثة جديدة.",
        newChatAria: "بدء محادثة جديدة",
        empty:
          "لا توجد محادثات بعد. ابدأ محادثة جديدة لبدء رحلتك مع الذكاء الاصطناعي.",
      },
      header: {
        newConversation: "محادثة جديدة",
        updatedAgo: "آخر تحديث {distance}",
        readyFirstMessage: "جاهز لرسالتك الأولى",
        messagesCount: "{count} رسالة",
      },
      input: {
        placeholder:
          "اسأل المساعد عن الملخصات أو الخطوات التالية أو المتابعات…",
        placeholderGeneric: "ماذا تريد أن تعرف؟",
      },
      toasts: {
        sendFailed: "فشل إرسال الرسالة. يرجى المحاولة مرة أخرى.",
        selectConversation: "اختر محادثة قبل إرسال رسالة.",
        waitStreaming: "يرجى الانتظار حتى ينتهي الرد الحالي.",
      },
      stats: {
        online: "متصل وجاهز",
        idle: "خامل",
        prompts: "الأوامر",
        responses: "الردود",
        thisWeek: "هذا الأسبوع",
        flagged: "مُعلَّم",
        biomarkers: "مؤشرات حيوية",
        latestDoc: "آخر مستند:",
        untitled: "بدون عنوان",
        nextEvent: "الحدث التالي:",
        onDate: "في",
      },
      empty: {
        title: "ابدأ محادثتك",
        description:
          "اسأل عن مستنداتك، أو استعد للزيارات القادمة، أو اطلب ملخصات جاهزة لمقدمي الرعاية. مساعدك الذكي هنا لمساعدتك في كل خطوة.",
        features: {
          documentAnalysis: "تحليل المستندات",
          visitPreparation: "التحضير للزيارات",
          healthSummaries: "الملخصات الصحية",
          biomarkerInsights: "تحليل المؤشرات الحيوية",
        },
      },
    },
    sidebar: {
      title: "الشريط الجانبي",
      mobileDescription: "عرض الشريط الجانبي للجوال.",
      toggleLabel: "تبديل الشريط الجانبي",
    },
    workspace: {
      viewModeLegend: "وضع عرض مساحة العمل",
    },
    brand: {
      polarisIconAlt: "أيقونة Polaris",
      polarisWordmarkAlt: "شعار Polaris النصي",
      google: "Google",
      github: "GitHub",
    },
    search: {
      quickPlaceholder: "بحث سريع…",
      recent: "الأخيرة",
    },
  },
  publicUpload: {
    metaTitle: "تحميل السجلات الصحية",
    title: "تحميل السجلات الصحية",
    subtitle:
      "دعاك {caregiverName} إلى تحميل السجلات إلى مساحة رعاية Polaris الخاصة بك. تنتهي صلاحية هذا الرابط الآمن خلال 24 ساعة ويسمح بإرسال واحد فقط.",
    acceptedNotice: "تنطبق اتفاقية التحميل على هذا الإرسال فقط.",
    paymentRequired:
      "يحتاج مقدم الرعاية إلى إضافة أرصدة قبل أن يمكن معالجة هذه السجلات. يرجى التواصل معه والمحاولة مرة أخرى لاحقًا.",
    unavailable: {
      title: "رابط التحميل هذا غير متاح",
      message:
        "ربما انتهت صلاحية الرابط أو تم استخدامه بالفعل أو إلغاؤه أو إدخاله بشكل غير صحيح. يرجى طلب رابط تحميل جديد من مقدم الرعاية.",
    },
    agreement: {
      title: "اتفاقية التحميل",
      description:
        "يرجى المراجعة والقبول قبل تحميل المستندات من خلال هذا الرابط.",
      checkboxLabel:
        "أؤكد أنني مخول بإرسال هذه المستندات، وأوافق على أن Polaris قد يخزنها ويحللها فقط بالقدر اللازم لمساحة رعاية هذا المريض. تنطبق هذه الاتفاقية على هذا الإرسال فقط ولا تسمح باستخدامها للبحث أو تحسين النماذج.",
      requiredMessage: "اقبل اتفاقية التحميل قبل إضافة الملفات.",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | مساعد الصحة الذكي للمرضى ومقدمي الرعاية",
      description:
        "عزّز رحلتك الصحية مع {app}. إرشادات رعاية، ومطابقة للتجارب السريرية، وآراء ثانية يقودها مقدمو الرعاية، وبحث معمق، ودعم من مجلس الأورام الجزيئي.",
      keywords:
        "ذكاء اصطناعي طبي، إرشادات الرعاية، تجارب سريرية، رأي ثانٍ، بحث معمق، مجلس الأورام الجزيئي، تنظيم السجلات الطبية، دعم مقدمي الرعاية، Polaris Health",
    },
    hero: {
      badge: "كل ما تحتاج معرفته، في متناول يدك",
      title: "تحليل سريري مخصص مدعوم بالذكاء الاصطناعي",
      highlight: "قراراتك، مدعومة بخبرتنا التقنية.",
      description:
        "يساعد Polaris المرضى والعائلات على تنظيم السجلات، وفهم إرشادات الرعاية، والعثور على تجارب سريرية، والعمل مع مقدمي رعاية يمكنهم إجراء مراجعات متقدمة مثل الرأي الثاني، والبحث المعمق، ومجلس الأورام الجزيئي.",
      primaryCta: "ابدأ رحلتك الآن",
      secondaryCta: "تعرف على خدماتنا",
      trustBadges: [
        "ابدأ مجاناً",
        "رصيد مجاني عند التسجيل",
        "ضوابط للخصوصية والأمان مع خيارات شفافة لاستخدام البيانات",
        "مساهمة بحثية اختيارية (تعويض متاح)",
      ],
    },
    patients: {
      badge: "للمرضى والعائلات",
      heading: "ابدأ بالأدوات التي يستطيع المرضى استخدامها مباشرة.",
      description:
        "يحصل المرضى على مسار أوضح عبر إرشادات الرعاية، ومطابقة التجارب السريرية، وبرامج المساهمة البحثية الاختيارية. وتظل أدوات المراجعة السريرية المتقدمة متاحة من خلال مقدمي الرعاية المدعوين.",
      cta: "ابدأ رحلتك كمريض",
      features: {
        aiCompanion: {
          title: "إرشادات الرعاية",
          description:
            "طابِق سجلاتك مع مسارات الإرشادات المبنية على الأدلة، واطّلع على المعلومات التي استُخدمت، ثم حوّل المخرجات إلى أسئلة لفريق الرعاية.",
        },
        supportTeam: {
          title: "التجارب السريرية",
          description:
            "اعرض الدراسات التي تستقطب مشاركين وقد تناسب تشخيصك، والمؤشرات الحيوية، وموقعك، وتاريخ علاجك، ثم راجع تفاصيل الأهلية قبل مناقشة الخيارات مع الأطباء.",
        },
        documentHub: {
          title: "المساهمة البحثية",
          description:
            "اختر مشاركة بيانات منزوعة الهوية مع برامج بحثية معتمدة، وتحكّم بالموافقة، وتابع التعويض عند توفر حملة.",
        },
      },
    },
    caregivers: {
      badge: "أدوات سريرية لمقدمي الرعاية فقط",
      heading: "يربط تحليل مقدمي الرعاية خطة الأورام بالدعم اليومي.",
      description:
        "يمكن لأفراد العائلة والداعمين ومقدمي الرعاية المحترفين مراجعة سياق إرشادات أورام NCCN جنبًا إلى جنب مع إرشادات الرعاية الداعمة لمقدمي الرعاية، ثم إعداد أسئلة وإجراءات رعاية أكثر أمانًا مع المريض.",
      cta: "انضم إلى فريق مقدمي الرعاية",
      features: {
        guidelineAnalysis: {
          title: "تحليل الإرشادات لمقدمي الرعاية",
          description:
            "اطّلع على التشخيص، والمرحلة، والمؤشرات الحيوية، ومسارات العلاج، والجدول الزمني مع قوائم مراقبة مستندة إلى دليل الرعاية، وخطوات التحضير، وأسئلة مقدمي الرعاية.",
        },
        monitor: {
          title: "الرأي الثاني",
          description:
            "راجع سجل المريض، وسياق الإرشادات، وخطة العلاج الحالية لتحديد الخيارات البديلة، والتفاصيل التي ربما أُغفلت، ونقاط النقاش مع فريق العلاج.",
        },
        coordinate: {
          title: "البحث المعمق",
          description:
            "أجرِ بحثًا مركزًا حول سؤال سريري وتلقَّ ملخصًا مدعومًا بالمصادر يمكن لمقدمي الرعاية استخدامه للتحضير للمواعيد أو المحادثات مع الاختصاصيين.",
        },
        assistant: {
          title: "مجلس الأورام الجزيئي",
          description:
            "اجمع نتائج علم الأمراض والنتائج الجينومية في مراجعة منظمة للمؤشرات الحيوية، والعلاجات، والتجارب، والأدلة التي قد تهم الحالة.",
        },
        clinicalTrialMatching: {
          title: "مطابقة التجارب السريرية",
          description:
            "طابِق تشخيص المريض ومؤشراته الحيوية وموقعه وتاريخه العلاجي مع الدراسات التي تستقطب مشاركين، ثم راجع مدى الملاءمة وتفاصيل الأهلية مع الفريق السريري.",
        },
      },
    },
    howItWorks: {
      heading: "بداية سهلة وسريعة",
      description:
        "بدون تعقيدات أو إعدادات طويلة. خطوات بسيطة لتبدأ في تنسيق الرعاية فورًا.",
      steps: {
        create: {
          step: "1",
          title: "أنشئ حسابك",
          description:
            "التسجيل كمريض أو عضو في فريق مقدمي الرعاية سريع وسهل، ولن يستغرق أكثر من دقيقتين.",
        },
        connect: {
          step: "2",
          title: "اربط دائرة الرعاية الخاصة بك",
          description:
            "يمكن للمرضى دعوة العائلة أو الأصدقاء أو أعضاء فريق مقدمي الرعاية للانضمام إلى دائرتهم. يقوم أعضاء فريق مقدمي الرعاية ببساطة بقبول الدعوة للاتصال.",
        },
        manage: {
          step: "3",
          title: "أديروا الرحلة الصحية معًا",
          description:
            "ابدأ برفع المستندات، تتبع الأعراض، التواصل الآمن، وتلقي رؤى قيمة مدعومة بالذكاء الاصطناعي.",
        },
      },
    },
    cta: {
      heading: "ابدأ بتنظيم مسار رعايتك اليوم.",
      description:
        "استخدم Polaris لتنظيم السجلات وإعداد الأسئلة واستكشاف معلومات التجارب السريرية للتحقق منها مع فريق رعايتك ومواقع التجارب.",
      primaryCta: "ابدأ رحلتك مجانًا",
      secondaryCta: "تسجيل الدخول",
      footnote: "البدء مجاني • لا نطلب بطاقة ائتمان • القرار بيدك",
    },
    footer: {
      description:
        "نساعدك أنت وأحبائك على تنظيم المعلومات الصحية وإعداد الأسئلة وتنسيق المتابعة مع فريق رعايتك.",
      product: {
        title: "المنتج",
        links: {
          patients: "للمرضى والعائلات",
          support: "لفريق مقدمي الرعاية",
          features: "المزايا",
          pricing: "الأسعار",
        },
      },
      company: {
        title: "الشركة",
        links: {
          about: "من نحن",
          privacy: "الخصوصية",
          terms: "الشروط",
          security: "الأمان",
        },
      },
      support: {
        title: "المساعدة",
        links: {
          help: "مركز المساعدة",
          contact: "تواصل معنا",
        },
      },
      legal:
        "© {year} {app}. Polaris هو منتج لشركة DPATH PTE. LTD.، وهي شركة سنغافورية. جميع الحقوق محفوظة. هذه الخدمة لأغراض إعلامية فقط وليست بديلًا عن المشورة الطبية المتخصصة أو التشخيص أو العلاج. استشر دائمًا طبيبك أو مقدم الرعاية الصحية المؤهل بشأن أي تساؤلات طبية.",
    },
  },
  emails: {
    footerCopyright: "© 2025 Polaris. جميع الحقوق محفوظة.",
    verification: {
      subject: "تحقق من حسابك في Polaris",
      heroTitle: "مرحبًا بك في Polaris",
      heroSubtitle: "رحلتك الصحية تبدأ من هنا",
      heading: "تحقق من عنوان بريدك الإلكتروني",
      greeting: "مرحبًا {name}،",
      intro:
        "شكرًا لانضمامك إلى Polaris! لإكمال تسجيلك والبدء في إدارة معلوماتك الصحية، يرجى التحقق من عنوان بريدك الإلكتروني من خلال النقر على الزر أدناه.",
      action: "تحقق من عنوان البريد الإلكتروني",
      copyInstruction: "أو انسخ هذا الرابط وألصقه في متصفحك:",
      expiryLabel: "هام:",
      expiryDetail: "ستنتهي صلاحية رابط التحقق هذا خلال 24 ساعة لضمان أمانك.",
      ignore:
        "إذا لم تقم بإنشاء حساب في Polaris، يرجى تجاهل هذا البريد الإلكتروني.",
    },
    passwordReset: {
      subject: "إعادة تعيين كلمة مرور Polaris الخاصة بك",
      heroTitle: "إعادة تعيين كلمة المرور",
      heroSubtitle: "تأمين حسابك",
      heading: "إعادة تعيين كلمة المرور الخاصة بك",
      greeting: "مرحبًا {name}،",
      intro:
        "تلقينا طلبًا لإعادة تعيين كلمة مرور حساب Polaris الخاص بك. إذا قمت بإجراء هذا الطلب، يرجى النقر على الزر أدناه لإنشاء كلمة مرور جديدة.",
      action: "إعادة تعيين كلمة المرور",
      copyInstruction: "أو انسخ هذا الرابط وألصقه في متصفحك:",
      expiryLabel: "إشعار أمني:",
      expiryDetail:
        "ستنتهي صلاحية رابط إعادة تعيين كلمة المرور هذا خلال ساعة واحدة لحمايتك.",
      ignore:
        "إذا لم تطلب إعادة تعيين كلمة المرور، فيرجى تجاهل هذا البريد الإلكتروني. سيبقى حسابك آمنًا.",
      supportNote:
        "إذا كنت بحاجة إلى مزيد من المساعدة، يرجى الاتصال بفريق مقدمي الرعاية لدينا.",
    },
    taskReminder: {
      common: {
        greeting: "مرحبًا {name}،",
        labels: {
          task: "المهمة",
          due: "تاريخ الاستحقاق",
          priority: "الأولوية",
          category: "الفئة",
          notes: "ملاحظات",
          createdBy: "تم الإنشاء بواسطة",
        },
        cta: "عرض المهام",
        signature: "مع أطيب التحيات،\nفريق Polaris",
      },
      created: {
        subject: "مهمة جديدة: {title}",
        heading: "تمت إضافة مهمة جديدة",
        intro: "تمت إضافة مهمة جديدة:",
        introWithCreator: "تمت إضافة مهمة جديدة بواسطة {creator}:",
        closing: "يمكنك عرض وإدارة هذه المهمة في أي وقت.",
      },
      dueSoon: {
        subject: "تذكير: {title} يستحق خلال 24 ساعة",
        heading: "مهمة تستحق قريبًا",
        intro: "هذا تذكير بأن المهمة التالية تستحق خلال 24 ساعة:",
        closing: "لا تنس إكمال هذه المهمة قبل الموعد النهائي!",
      },
      dueUrgent: {
        subject: "عاجل: {title} يستحق خلال ساعة واحدة",
        heading: "تذكير بمهمة عاجلة",
        intro: "هذه المهمة تستحق خلال ساعة واحدة:",
        closing: "يرجى إكمال هذه المهمة في أقرب وقت ممكن!",
      },
    },
    templates: {
      message_received: {
        subject: "رسالة آمنة جديدة في Polaris",
        html: '<div><p>توجد رسالة آمنة جديدة بانتظارك في Polaris.</p><p><strong>وقت الإرسال:</strong> {{sentTime}}</p><p>لحماية الخصوصية، لا يتوفر محتوى الرسالة إلا بعد تسجيل الدخول.</p><p><a href="{{messageUrl}}">عرض الرسالة الآمنة</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "توجد رسالة آمنة جديدة بانتظارك في Polaris (أُرسلت في {{sentTime}}).\nلحماية الخصوصية، لا يتوفر محتوى الرسالة إلا بعد تسجيل الدخول.\nعرض الرسالة الآمنة: {{messageUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_invitation_sent: {
        subject:
          "دعاك {{patientName}} للانضمام إلى فريق مقدمي الرعاية الخاص به",
        html: '<div><p>مرحبًا {{caregiverName}}،</p><p>دعاك {{patientName}} للانضمام إلى فريق مقدمي الرعاية الخاص به على Polaris.</p><p>الدور: {{relationship}}</p><p>تنتهي صلاحية الدعوة في: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">قبول الدعوة</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{caregiverName}}،\nدعاك {{patientName}} للانضمام إلى فريق مقدمي الرعاية الخاص به.\nالدور: {{relationship}}\nتنتهي صلاحية الدعوة في: {{expirationDate}}\nالقبول: {{acceptInvitationUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "قبل {{caregiverName}} دعوتك",
        html: '<div><p>مرحبًا {{patientName}}،</p><p>قبل {{caregiverName}} دعوتك.</p><p>البريد الإلكتروني: {{caregiverEmail}}</p><p>العلاقة: {{relationship}}</p><p><a href="{{caregiversUrl}}">إدارة فريق مقدمي الرعاية</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{patientName}}،\nقبل {{caregiverName}} دعوتك.\nالبريد الإلكتروني: {{caregiverEmail}}\nالعلاقة: {{relationship}}\nإدارة: {{caregiversUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "ألغى {{patientName}} دعوتك",
        html: "<div><p>مرحبًا {{caregiverName}}،</p><p>ألغى {{patientName}} دعوته لك للانضمام إلى فريق مقدمي الرعاية الخاص به.</p><p>إذا كان هذا يبدو غير متوقع، يرجى التواصل معه مباشرة.</p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>",
        text: "مرحبًا {{caregiverName}}،\nألغى {{patientName}} دعوته لك للانضمام إلى فريق مقدمي الرعاية الخاص به.\nإذا كان هذا يبدو غير متوقع، يرجى التواصل معه مباشرة.\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_invitation_resent: {
        subject: "تذكير: دعاك {{patientName}} إلى فريق مقدمي الرعاية الخاص به",
        html: '<div><p>مرحبًا {{caregiverName}}،</p><p>هذا تذكير بأن {{patientName}} دعاك إلى فريق مقدمي الرعاية الخاص به.</p><p>الدور: {{relationship}}</p><p>تنتهي صلاحية الدعوة في: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">قبول الدعوة</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{caregiverName}}،\nتذكير: دعاك {{patientName}} إلى فريق مقدمي الرعاية الخاص به.\nالدور: {{relationship}}\nتنتهي صلاحية الدعوة في: {{newExpirationDate}}\nالقبول: {{acceptInvitationUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_permission_updated: {
        subject: "تم تحديث أذوناتك لـ {{patientName}}",
        html: '<div><p>مرحبًا {{caregiverName}}،</p><p>قام {{patientName}} بتحديث أذوناتك.</p><p>السابق: {{previousPermission}}</p><p>الجديد: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">فتح مساحة عمل الدعم</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{caregiverName}}،\nقام {{patientName}} بتحديث أذوناتك.\nالسابق: {{previousPermission}}\nالجديد: {{newPermission}}\nفتح مساحة العمل: {{supportWorkspaceUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_access_revoked: {
        subject: "تم إلغاء وصولك إلى {{patientName}}",
        html: "<div><p>مرحبًا {{caregiverName}}،</p><p>قام {{patientName}} بإلغاء وصولك إلى معلوماته الصحية.</p><p>إذا كان هذا غير متوقع، يرجى الاتصال به مباشرة.</p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>",
        text: "مرحبًا {{caregiverName}}،\nقام {{patientName}} بإلغاء وصولك إلى معلوماته الصحية.\nإذا كان هذا غير متوقع، يرجى الاتصال به مباشرة.\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_manage_access_approved: {
        subject: "وافق {{patientName}} على طلب الوصول الخاص بالإدارة",
        html: '<div><p>مرحبًا {{caregiverName}}،</p><p>وافق {{patientName}} على طلب الوصول الخاص بالإدارة. يمكنك الآن إدارة المستندات والرسائل والمهام.</p><p><a href="{{supportWorkspaceUrl}}">فتح مساحة عمل الدعم</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{caregiverName}}،\nوافق {{patientName}} على طلب الوصول الخاص بالإدارة. يمكنك الآن إدارة المستندات والرسائل والمهام.\nفتح مساحة العمل: {{supportWorkspaceUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      caregiver_manage_access_denied: {
        subject: "رفض {{patientName}} طلب الوصول الخاص بالإدارة",
        html: '<div><p>مرحبًا {{caregiverName}}،</p><p>رفض {{patientName}} طلب الوصول الخاص بالإدارة. لا يزال لديك وصول للعرض فقط.</p><p><a href="{{supportWorkspaceUrl}}">فتح مساحة عمل الدعم</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{caregiverName}}،\nرفض {{patientName}} طلب الوصول الخاص بالإدارة. لا يزال لديك وصول للعرض فقط.\nفتح مساحة العمل: {{supportWorkspaceUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      manage_access_request_patient: {
        subject: "طلب {{caregiverName}} وصول الإدارة",
        html: '<div><p>مرحبًا {{patientName}}،</p><p>طلب {{caregiverName}} ({{caregiverEmail}}) وصولاً بمستوى الإدارة للمساعدة في فرز المستندات والمهام.</p><p><a href="{{dashboardUrl}}">مراجعة الطلب</a></p><p>إذا كنت قد استجبت بالفعل، يمكنك تجاهل هذا البريد الإلكتروني.</p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{patientName}}،\nطلب {{caregiverName}} ({{caregiverEmail}}) وصولاً بمستوى الإدارة للمساعدة في فرز المستندات والمهام.\nمراجعة الطلب: {{dashboardUrl}}\nإذا كنت قد استجبت بالفعل، يمكنك تجاهل هذا البريد الإلكتروني.\n\nمع أطيب التحيات،\nفريق Polaris",
      },
      manage_access_request_decision: {
        subject: "كان قرار طلب وصول الإدارة الخاص بك هو {{decision}}",
        html: '<div><p>مرحبًا {{caregiverName}}،</p><p>كان قرار طلب وصول الإدارة الخاص بك لـ {{patientName}} هو {{decision}}.</p><p><a href="{{dashboardUrl}}">فتح مساحة العمل</a></p><p>مع أطيب التحيات،<br/>فريق Polaris</p></div>',
        text: "مرحبًا {{caregiverName}}،\nكان قرار طلب وصول الإدارة الخاص بك لـ {{patientName}} هو {{decision}}.\nفتح مساحة العمل: {{dashboardUrl}}\n\nمع أطيب التحيات،\nفريق Polaris",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "البريد الإلكتروني",
      passwordLabel: "كلمة المرور",
      nameLabel: "الاسم بالكامل",
      newPasswordLabel: "كلمة المرور الجديدة",
      confirmPasswordLabel: "تأكيد كلمة المرور الجديدة",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "أدخل كلمة المرور الخاصة بك",
      namePlaceholder: "أدخل اسمك بالكامل",
      forgotPasswordLink: "هل نسيت كلمة المرور؟",
      backToSignIn: "العودة إلى تسجيل الدخول",
      orContinue: "أو المتابعة عبر",
      socialLoginWith: "متابعة باستخدام {provider}",
      sessionExpired:
        "حفاظًا على أمانك، انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجددًا للمتابعة.",
    },
    signIn: {
      title: "أهلاً بك من جديد",
      description: "سجل دخولك لتكمل مشوارك الصحي معنا.",
      button: "تسجيل الدخول",
      buttonLoading: "جارٍ تسجيل الدخول…",
      noAccount: "ليس لديك حساب؟",
      noAccountCta: "أنشئ حسابك الآن",
    },
    signUp: {
      title: "أنشئ حسابًا جديدًا",
      description:
        "انضم لمجتمعنا واحصل على رؤى صحية ودعم مخصص لك. والبداية مجانية تمامًا.",
      roleLegend: "ما هو الدور الأنسب لك؟",
      roleHelper:
        "يساعدنا هذا في تصميم تجربة تناسب احتياجاتك. يشمل 'فريق مقدمي الرعاية' العائلة والأصدقاء وأي شخص يساعد في الرعاية.",
      roles: {
        patient: {
          label: "أنا مريض أو قريب لمريض",
          description:
            "أبحث عن دعم وتوجيه في رحلة علاجية لي أو لأحد أفراد أسرتي.",
        },
        caregiver_support: {
          label: "أنا من فريق مقدمي الرعاية والرعاية",
          description: "أقدم الرعاية والدعم لمريض وأرغب في متابعة حالته.",
        },
      },
      button: "إنشاء حساب",
      buttonLoading: "جارٍ إنشاء الحساب…",
      terms: {
        template:
          "من خلال المتابعة، فإنك توافق على {terms} و {privacy} الخاصة بنا.",
        agreement:
          "لقد قرأت ووافقت على {terms} و {privacy}، وأقر بـ {medicalDisclaimer}.",
        termsLabel: "شروط الخدمة",
        privacyLabel: "سياسة الخصوصية",
        medicalDisclaimerLabel: "إخلاء المسؤولية الطبية",
      },
      hasAccount: "هل لديك حساب بالفعل؟",
      hasAccountCta: "سجل الدخول من هنا",
    },
    forgotPassword: {
      title: "نسيت كلمة المرور؟",
      description:
        "لا تقلق. أدخل بريدك الإلكتروني أدناه وسنرسل لك رابطًا لإعادة تعيينها.",
      placeholder: "أدخل عنوان بريدك الإلكتروني",
      button: "إرسال رابط إعادة التعيين",
      buttonLoading: "جارٍ الإرسال…",
      successToast:
        "تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني!",
    },
    resetPassword: {
      title: "تعيين كلمة مرور جديدة",
      description:
        "أنشئ كلمة مرور قوية وجديدة لحسابك. يجب أن تتكون من 8 خانات على الأقل.",
      emailLabel: "عنوان البريد الإلكتروني",
      button: "إعادة تعيين كلمة المرور",
      buttonLoading: "جارٍ إعادة التعيين…",
      successToast:
        "تمت إعادة تعيين كلمة المرور بنجاح! يرجى تسجيل الدخول مرة أخرى.",
    },
    betterError: {
      metaTitle: "خطأ في المصادقة",
      title: "خطأ في المصادقة",
      descriptionFallback:
        "واجهنا مشكلة أثناء معالجة طلبك. يرجى المحاولة مرة أخرى أو التواصل مع مالك التطبيق إذا استمرت المشكلة.",
      actions: {
        signIn: "الانتقال إلى تسجيل الدخول",
        goHome: "أعدني إلى الصفحة الرئيسية",
      },
      errorCodeTemplate: "رمز الخطأ: {code}",
    },
    completeProfile: {
      title: "مرحبًا! لنقم بإعداد ملفك الشخصي.",
      titleTemplate: "مرحبًا بك، {name}! لنكمل إعداد ملفك.",
      description:
        "بعض التفاصيل الإضافية ستساعدنا في تخصيص تجربتك وربطك بالموارد الأنسب لك.",
      roleLegend: "ما هو دورك الأساسي؟",
      roleHelper:
        "يساعدنا هذا في فهم كيفية استخدامك لـ Polaris. ويمكنك تغيير هذا لاحقًا.",
      button: "إكمال الملف الشخصي",
      buttonLoading: "جارٍ الحفظ…",
      errors: {
        agreementRequired: "يجب عليك الموافقة على الشروط والأحكام.",
        saveFailed: "لم نتمكن من حفظ دورك بعد. يرجى المحاولة مرة أخرى.",
      },
    },
    errors: {
      invalidFormData: "بيانات النموذج غير صالحة.",
      verifyEmailBeforeSignIn: "يرجى تأكيد بريدك الإلكتروني قبل تسجيل الدخول.",
      resendEmail: "إعادة إرسال البريد",
      signInFailed: "فشل تسجيل الدخول.",
      invalidLoginMethod: "طريقة تسجيل الدخول غير صالحة.",
      unexpectedError: "حدث خطأ غير متوقع.",
      signUpSuccessful:
        "تم إنشاء الحساب بنجاح! يرجى التحقق من بريدك الإلكتروني للحصول على رابط التحقق.",
      didntReceiveIt: "لم تستلمه؟",
    },
    pageTitles: {
      signIn: "تسجيل الدخول",
      signUp: "إنشاء حساب",
    },
    resendVerification: {
      title: "إعادة إرسال بريد التحقق",
      description: "أدخل بريدك الإلكتروني لاستلام رابط تحقق جديد",
      emailLabel: "عنوان البريد الإلكتروني",
      emailPlaceholder: "email@example.com",
      submit: "إرسال بريد التحقق",
      submitting: "جارٍ الإرسال…",
      tipsTitle: "لم يصلك البريد؟",
      tips: [
        "تحقق من مجلد الرسائل غير المرغوب فيها (Spam)",
        "تأكد من إدخال البريد الإلكتروني الصحيح",
        "انتظر بضع دقائق حتى يصل البريد",
      ],
      alreadyVerified: "تم التحقق بالفعل؟",
      signInCta: "تسجيل الدخول",
      success:
        "تم إرسال بريد التحقق! يرجى التحقق من صندوق الوارد والرسائل غير المرغوب فيها.",
      invalidEmail: "يرجى إدخال عنوان بريد إلكتروني صالح",
      failedToSend: "تعذر إرسال رسالة التحقق. يرجى المحاولة مرة أخرى.",
    },
  },
  notFound: {
    title: "غير موجود",
    message: "عفوًا! لا يمكننا العثور على تلك الصفحة.",
    content: "غير موجود",
    detail:
      "يبدو أن الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها. دعنا نعيدك إلى المسار الصحيح.",
    pageNotFoundDetail: "تعذر العثور على الصفحة المطلوبة.",
  },
  errors: {
    unexpected: "حدث خطأ غير متوقع.",
    notFound404: "404 غير موجود",
    error: "خطأ",
    generic: "حدث خطأ",
    operationFailed: "فشلت العملية",
    serverConfiguration: "خطأ في إعدادات الخادم. يرجى المحاولة مرة أخرى.",
    boundary: {
      title: "عذراً! حدث خطأ ما",
      notFoundTitle: "الصفحة غير موجودة.",
      unexpectedDetail: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.",
      stackTrace: "تتبع الأخطاء",
    },
  },
  validation: {
    password: {
      required: "كلمة المرور مطلوبة.",
      minLength: "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.",
      maxLength: "يجب أن تكون كلمة المرور أقل من 32 حرفًا.",
    },
    name: {
      required: "الاسم مطلوب.",
      minLength: "يجب أن يتكون الاسم من 3 أحرف على الأقل.",
    },
    adminName: {
      minLength: "يجب أن يتكون الاسم من حرفين على الأقل.",
      maxLength: "يجب ألا يزيد الاسم عن 120 حرفًا.",
    },
    email: {
      required: "البريد الإلكتروني مطلوب.",
      tooLong: "يجب ألا يزيد البريد الإلكتروني عن 190 حرفًا.",
      invalid: "عنوان البريد الإلكتروني غير صالح.",
    },
    token: {
      required: "الرمز مطلوب.",
    },
    agreement: {
      required: "يجب الموافقة على الشروط والأحكام.",
    },
    auth: {
      invalidProvider: "تم تحديد مزود تسجيل دخول غير صالح.",
      passwordConfirmationMismatch:
        "كلمة المرور الجديدة وتأكيد كلمة المرور غير متطابقين.",
    },
    todos: {
      titleRequired: "عنوان المهمة مطلوب.",
      titleMinLength: "يجب ألا يقل عنوان المهمة عن 10 أحرف.",
      titleMaxLength: "يجب أن يكون عنوان المهمة أقل من 255 حرفًا.",
      patientIdRequired: "مطلوب معرّف مريض صالح.",
      dueDateFuture: "يجب أن يكون تاريخ الاستحقاق في المستقبل.",
    },
    patientInsights: {
      numberInvalid: "أدخل رقمًا صالحًا.",
      valueRequired: "القيمة مطلوبة.",
      valueTooLong: "القيمة طويلة جدًا (500 حرفًا كحد أقصى).",
      observationDateRequired: "تاريخ الملاحظة مطلوب.",
      dateInvalid: "أدخل تاريخًا صالحًا.",
      biomarkerNameRequired: "أدخل اسم المؤشر الحيوي.",
      biomarkerNameTooLong: "اسم المؤشر الحيوي طويل جدًا.",
      unitTooLong: "يجب ألا تتجاوز الوحدة 24 حرفًا.",
      minCannotExceedMax: "لا يمكن أن يكون الحد الأدنى أكبر من الحد الأقصى.",
      categoryRequired: "اختر فئة.",
      categoryTooLong: "الفئة طويلة جدًا.",
      symptomTooLong: "يرجى إبقاء اسم العرض قصيرًا.",
      severityInvalid: "اختر مستوى الشدة.",
      noteTooLong: "يرجى إبقاء الملاحظة أقل من 2000 حرف.",
      noteOrSymptomRequired: "يرجى إضافة ملاحظة أو عرض للتسجيل.",
      idRequired: "المعرّف مطلوب.",
      eventTypeInvalid: "اختر نوع حدث صالحًا.",
      titleRequired: "العنوان مطلوب.",
      titleTooLong: "العنوان طويل جدًا (200 حرف كحد أقصى).",
      descriptionTooLong: "الوصف طويل جدًا (1000 حرف كحد أقصى).",
    },
    adminPatients: {
      patientNameRequired: "اسم المريض مطلوب.",
      patientRequired: "المريض مطلوب.",
      patientIdRequired: "معرّف المريض مطلوب.",
      supportConnectionRequired: "اتصال الدعم مطلوب.",
      relationshipIdRequired: "معرّف العلاقة مطلوب.",
      keepUnder190: "يرجى إبقاء هذا أقل من 190 حرفًا.",
      languageTooLong: "يجب أن تكون اللغة أقل من 80 حرفًا.",
      dateFormatYyyyMmDd: "استخدم تنسيق YYYY-MM-DD.",
      permissionLevelRequired: "اختر مستوى الإذن.",
      relationshipTooLong: "يجب ألا تتجاوز العلاقة 120 حرفًا.",
    },
    file: {
      required: "الملف مطلوب.",
    },
    adminCaregivers: {
      caregiverNameRequired: "اسم مقدم الرعاية مطلوب.",
      caregiverRequired: "مقدم الرعاية مطلوب.",
      caregiverIdRequired: "معرّف مقدم الرعاية مطلوب.",
      connectionRequired: "الربط مطلوب.",
      relationshipIdRequired: "معرّف الربط مطلوب.",
      roleRequired: "اختر دوراً.",
      permissionLevelRequired: "اختر مستوى الصلاحيات.",
      relationshipTooLong: "يجب أن تكون العلاقة أقل من 120 حرفاً.",
    },
    adminUsers: {
      userIdRequired: "معرّف المستخدم مطلوب.",
      amountRequired: "المبلغ مطلوب.",
      amountInvalid: "أدخل عدداً صحيحاً.",
      amountCannotBeZero: "لا يمكن أن يكون المبلغ صفراً.",
      amountTooLarge: "المبلغ كبير جداً.",
      reasonRequired: "السبب مطلوب.",
      reasonTooLong: "يجب أن يكون السبب أقل من 190 حرفاً.",
    },
  },
  todos: {
    title: "المهام",
    viewAllTasks: "عرض جميع المهام",
    addTask: "إضافة مهمة",
    createTaskTitle: "إنشاء مهمة جديدة",
    createTaskDescription:
      "أضف مهمة جديدة مع التفاصيل والأولوية وتاريخ الاستحقاق.",
    assignedPatientRequired: "تحتاج إلى مريض مُعيّن لإنشاء مهام.",
    summary: {
      caughtUp: "أنت على اطلاع بكل شيء.",
      pendingTemplate: "المهام المفتوحة: {pending}",
      pendingOverdueTemplate: "المفتوحة: {pending} · المتأخرة: {overdue}",
    },
    emptyState: {
      title: "لا توجد مهام بعد",
      description: "أضف مهمة لبدء تتبع خطة الرعاية الخاصة بك.",
    },
    noTasksFound: "لم يتم العثور على مهام",
    noTasksFoundDetail: "حاول تعديل عوامل التصفية أو إنشاء مهمة جديدة.",
    filters: {
      allTasks: "كل المهام",
      overdue: "متأخرة",
      dueToday: "تستحق اليوم",
      thisWeek: "هذا الأسبوع",
      completed: "مكتملة",
      allPriorities: "كل الأولويات",
      urgent: "عاجل",
      high: "عالية",
      normal: "عادية",
      low: "منخفضة",
      allCategories: "كل الفئات",
      medication: "الدواء",
      appointment: "موعد",
      exercise: "تمرين",
      diet: "حمية",
      labWork: "تحاليل مخبرية",
      other: "أخرى",
    },
    form: {
      taskTitle: "عنوان المهمة",
      taskTitlePlaceholder: "أدخل وصف المهمة",
      priority: "الأولوية",
      selectPriority: "اختر الأولوية",
      category: "الفئة",
      selectCategory: "اختر الفئة",
      dueDate: "تاريخ الاستحقاق (اختياري)",
      notes: "ملاحظات (اختياري)",
      notesPlaceholder: "أضف تفاصيل أو تعليمات إضافية",
      addTask: "إضافة مهمة",
      addingTask: "جارٍ الإضافة…",
      patient: "المريض",
      selectPatient: "اختر مريضاً",
    },
    errors: {
      patientRequired: "المريض مطلوب.",
      todoNotFound: "لم يتم العثور على المهمة.",
      accessDenied: "تم رفض الوصول.",
    },
    apiErrors: {
      todoIdRequired: "معرّف المهمة مطلوب.",
    },
    item: {
      overdueBy: "متأخرة بـ",
      overdueByTemplate: "متأخر بـ {distance}",
      dueToday: "مستحق اليوم",
      due: "تستحق",
      dueTemplate: "مستحق {distance}",
    },
  },
  userNav: {
    homePage: "الصفحة الرئيسية",
    accountSettings: "إعدادات الحساب",
    adminPanel: "لوحة الإدارة",
    logout: "تسجيل الخروج",
    avatarAlt: "صورة المستخدم",
  },
  admin: {
    nav: {
      dashboard: "الصفحة الرئيسية",
      users: "المستخدمون",
      patients: "المرضى",
      systemSettings: "إعدادات النظام",
      roles: "الأدوار",
      permissions: "الصلاحيات",
      settings: "الإعدادات",
      cache: "إدارة الذاكرة المؤقتة",
      auditLog: "سجل المراجعة",
      caregivers: "مقدمو الرعاية",
    },
    userMenu: {
      accountSettings: "إعدادات الحساب",
      logout: "تسجيل الخروج",
      avatarAlt: "صورة المستخدم",
    },
    cache: {
      description: "إدارة ومراقبة أداء وتخزين ذاكرة التخزين المؤقت لـ LLM",
      actions: {
        refresh: "تحديث",
        clearExpired: "مسح المنتهي",
        clearAll: "مسح الكل",
      },
      dialogs: {
        clearExpired: {
          title: "مسح الإدخالات المنتهية؟",
          description: "يحذف صفوف الذاكرة المؤقتة التي تجاوزت وقت الانتهاء.",
        },
        clearAll: {
          title: "مسح جميع إدخالات الذاكرة المؤقتة؟",
          description:
            "يزيل كل إدخال ذاكرة مؤقتة لـ LLM. قد يزيد ذلك من زمن الاستجابة والتكلفة حتى تُعاد تهيئة الذاكرة المؤقتة.",
        },
        clearNamespace: {
          title: "مسح مساحة الاسم؟",
          descriptionTemplate:
            "يحذف هذا جميع إدخالات الذاكرة المؤقتة في {namespace}.",
        },
      },
      metrics: {
        namespaces: "مساحات الأسماء",
        totalEntries: "إجمالي الإدخالات",
        expiredEntries: "الإدخالات المنتهية",
        totalSize: "إجمالي الحجم",
      },
      table: {
        title: "مساحات أسماء الذاكرة المؤقتة",
        headers: {
          namespace: "مساحة الاسم",
          entries: "الإدخالات",
          expired: "منتهية",
          size: "الحجم",
          lastUpdated: "آخر تحديث",
          nextExpiry: "الانتهاء التالي",
          actions: "الإجراءات",
        },
        empty: "لم يتم العثور على إدخالات في الذاكرة المؤقتة.",
      },
    },
    patients: {
      create: {
        title: "مريض جديد",
        description: "إنشاء سجل مريض جديد",
        addPatient: "إضافة مريض",
        fullName: "الاسم الكامل",
        email: "البريد الإلكتروني",
        preferredName: "الاسم المفضل",
        preferredLanguage: "اللغة المفضلة",
        primaryDiagnosis: "التشخيص الأساسي",
        diagnosisStage: "مرحلة التشخيص",
        careFacility: "مرفق الرعاية",
        oncologyLead: "طبيب الأورام المسؤول",
        dateOfBirth: "تاريخ الميلاد",
        cancel: "إلغاء",
        create: "إنشاء مريض",
        creating: "جارٍ إنشاء المريض…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "اختياري",
        },
        toasts: {
          added: "تمت إضافة المريض.",
          saveFailed: "تعذر حفظ بيانات المريض.",
        },
      },
      edit: {
        title: "تعديل بيانات المريض",
        description: "تحديث معلومات المريض",
        save: "حفظ التغييرات",
        saving: "جارٍ الحفظ…",
        trigger: "تعديل الملف الشخصي",
        toasts: {
          updated: "تم تحديث بيانات المريض.",
          updateFailed: "تعذر تحديث بيانات المريض.",
        },
      },
      pageTitle: "المرضى",
      activeRecordsTemplate: {
        singular: "سجل نشط واحد.",
        pluralTemplate: "{count} سجلات نشطة.",
      },
      toasts: {
        deleted: "تمت إزالة المريض.",
        deleteFailed: "تعذر حذف المريض.",
      },
      apiErrors: {
        "email-already-exists": "يوجد مستخدم بهذا البريد الإلكتروني بالفعل.",
        "email-already-in-use":
          "يستخدم مستخدم آخر هذا البريد الإلكتروني بالفعل.",
        "patient-delete-failed":
          "فشل حذف المريض. يرجى المحاولة مرة أخرى أو الاتصال بالدعم.",
        "patient-load-failed":
          "تعذر تحميل تفاصيل المريض. يرجى المحاولة مرة أخرى.",
        "patient-not-found": "لم يتم العثور على المريض.",
        "support-email-required":
          "البريد الإلكتروني لفريق مقدمي الرعاية مطلوب.",
        "support-email-not-caregiver":
          "هذا البريد الإلكتروني مرتبط بحساب ليس لمقدّم رعاية.",
        "support-member-create-failed": "تعذر إنشاء عضو فريق مقدمي الرعاية.",
        "support-connection-already-exists":
          "لدى عضو فريق مقدمي الرعاية هذا اتصال بالفعل.",
        "support-connection-load-failed": "تعذر تحميل اتصال الدعم.",
        "support-connection-not-found": "لم يتم العثور على اتصال الدعم.",
      },
      detail: {
        joinedTemplate: "انضم {relative}",
        lastUpdatedTemplate: "آخر تحديث {relative}",
        supportTeamDescription: "إدارة الوصول والدعوات لفريق مقدمي الرعاية.",
        supportTeamEmpty: "لا يوجد أعضاء دعم بعد.",
        deleteRecord: "حذف سجل المريض",
      },
      support: {
        table: {
          headers: {
            supportMember: "عضو الدعم",
            relationship: "العلاقة",
            permissions: "الأذونات",
            status: "الحالة",
            invited: "تمت الدعوة",
            actions: "إجراءات",
          },
          fallbackSupportMember: "عضو الدعم",
        },
        removeDialog: {
          title: "إزالة عضو دعم؟",
          description: "سيفقد الوصول إلى هذا المريض فورًا.",
        },
        toasts: {
          removed: "تمت إزالة عضو الدعم.",
          removeFailed: "تعذر إزالة العضو.",
        },
        add: {
          trigger: "إضافة عضو دعم",
          title: "دعوة مقدمي الرعاية",
          description:
            "ربط مقدمي الرعاية أو أفراد العائلة أو الأطباء بهذا المريض.",
          fields: {
            relationship: "العلاقة (اختياري)",
            permissions: "الصلاحيات",
            status: "الحالة",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "مثال: أخت، طبيب أورام",
            accessLevel: "اختر المستوى",
            status: "اختر الحالة",
          },
          accessLevels: {
            view: "عرض فقط",
            edit: "يمكنه الإدارة",
          },
          statuses: {
            pending: "قيد الانتظار",
            accepted: "مقبول",
            revoked: "ملغى",
          },
          actions: {
            invite: "دعوة عضو دعم",
            inviting: "جارٍ الدعوة…",
          },
          toasts: {
            added: "تمت إضافة عضو الدعم.",
            addFailed: "تعذرت إضافة عضو الدعم.",
          },
        },
        edit: {
          title: "تعديل الوصول",
          descriptionTemplate: "تعديل الصلاحيات أو الحالة لـ {name}.",
          supportMemberFallback: "عضو الدعم",
          fields: {
            relationship: "العلاقة (اختياري)",
            permissions: "الصلاحيات",
            status: "الحالة",
          },
          placeholders: {
            relationship: "مثال: أخت",
            accessLevel: "اختر المستوى",
            status: "اختر الحالة",
          },
          accessLevels: {
            view: "عرض فقط",
            edit: "يمكنه الإدارة",
          },
          statuses: {
            pending: "قيد الانتظار",
            accepted: "مقبول",
            revoked: "ملغى",
          },
          actions: {
            save: "حفظ",
            saving: "جارٍ الحفظ…",
          },
          toasts: {
            updated: "تم تحديث عضو الدعم.",
            updateFailed: "تعذر تحديث عضو الدعم.",
          },
        },
      },
      table: {
        emptyMessage: "لا يوجد مرضى بعد.",
        notAvailable: "—",
        search: {
          placeholder: "البحث بالاسم أو البريد الإلكتروني",
          ariaLabel: "البحث عن المرضى",
          clearFilterAriaLabel: "مسح عامل التصفية",
        },
        columns: {
          patient: "المريض",
          diagnosis: "التشخيص",
          supportTeam: "مقدمو الرعاية",
          createdAt: "تاريخ الإنشاء",
          preferredTemplate: "المفضل: {name}",
        },
        supportTeam: {
          activeTemplate: "نشط: {count}",
          pendingTemplate: "قيد الانتظار: {count}",
        },
        actions: {
          open: "فتح",
          remove: "إزالة",
        },
        deleteDialog: {
          title: "حذف سجل المريض؟",
          description:
            "سيؤدي هذا إلى إزالة المريض ومستنداته وروابط الدعم. لا يمكن التراجع عن هذا الإجراء.",
          cancel: "إلغاء",
          confirm: "حذف",
        },
      },
    },
    dashboard: {
      metaTitle: "الصفحة الرئيسية",
      breadcrumb: "الصفحة الرئيسية",
      greetingTemplate: "👋 أهلاً، {name}",
      description: "راقب عمليات السوق، الحملات، التصدير والمدفوعات.",
      ...adminDashboardUiFallback,
      metrics: {
        totalCampaigns: {
          title: "إجمالي الحملات",
          helper: "برامج السوق التي تتم متابعتها",
        },
        activeConsents: {
          title: "الموافقات النشطة",
          helper: "موافقات المرضى عبر الحملات",
        },
        pendingExports: {
          title: "تصدير قيد الانتظار",
          helper: "مهام في الطابور أو قيد المعالجة",
        },
        pendingPayouts: {
          title: "مدفوعات قيد الانتظار",
          helper: "سجلات بانتظار المعالجة",
        },
      },
      campaignManagement: {
        title: "إدارة الحملات",
        description: "راجع الحالة وصحة الموافقات وشغّل المدفوعات لكل حملة.",
        headers: {
          campaign: "الحملة",
          reward: "المكافأة",
          consents: "الموافقات",
          pending: "قيد الانتظار",
          lastExport: "آخر تصدير",
          status: "الحالة",
          actions: "إجراءات",
        },
        rewardTypeFallback: "بطاقة هدية",
        consentsActive: "نشطة",
        consentsRevoked: "تم إلغاؤها",
        pendingExportsLabel: "تصدير",
        pendingRewardsLabel: "مكافآت",
        lastExportEmpty: "لا يوجد تصدير",
        statusSelectLabel: "اختر حالة الحملة",
        statuses: {
          draft: "مسودة",
          active: "نشطة",
          paused: "متوقفة مؤقتًا",
          archived: "مؤرشفة",
          completed: "مكتملة",
        },
        queuePayouts: {
          idle: "إدراج المدفوعات في الطابور",
          pending: "يتم الإدراج…",
        },
      },
      recentConsents: {
        title: "الموافقات الأخيرة",
        description: "راجع موافقات المرضى وشغّل التصدير اليدوي.",
        headers: {
          patient: "المريض",
          campaign: "الحملة",
          status: "الحالة",
          updated: "تم التحديث",
          export: "تصدير",
        },
        statusActive: "نشطة",
        statusRevoked: "تم إلغاؤها",
        patientUnknown: "غير معروف",
        emailUnknown: "لا يوجد بريد",
        exportButtons: {
          idle: "طلب تصدير",
          pending: "يتم الطلب…",
        },
      },
      audit: {
        title: "نشاط التدقيق",
        description: "أحدث أحداث السوق",
        realtime: "في الوقت الفعلي",
        empty: "لا توجد سجلات تدقيق بعد.",
        actorSystem: "النظام",
        viewFullLog: "عرض سجل التدقيق كاملًا",
      },
      exportJobs: {
        title: "مهام التصدير",
        description: "تصدير الحملات في الطابور أو قيد المعالجة",
        empty: "لا توجد مهام تصدير.",
        requestedByTemplate: "طُلب بواسطة {name}",
        created: "تم الإنشاء",
        completed: "تم الإكمال",
        notAvailable: "—",
        statuses: {
          pending: "قيد الانتظار",
          processing: "جارٍ المعالجة",
          completed: "مكتملة",
          failed: "فاشلة",
        },
        errors: {
          export_section_required: "يجب تحديد قسم تصدير واحد على الأقل.",
          consent_required: "موافقة المريض مطلوبة قبل تصدير بيانات الحملة.",
          unexpected_error: "حدث خطأ غير متوقع.",
        },
      },
      paymentBatches: {
        title: "دفعات المدفوعات",
        description: "إرسالات المدفوعات الأخيرة",
        empty: "لا توجد دفعات مدفوعات بعد.",
        batchLabelTemplate: "دفعة {id}",
        itemCountTemplate: "{count} عناصر",
        submitted: "تم الإرسال",
        notes: "ملاحظات",
        noNotes: "—",
        statuses: {
          pending: "قيد الانتظار",
          processing: "جارٍ المعالجة",
          completed: "مكتملة",
          failed: "فاشلة",
        },
      },
      toasts: {
        statusUpdated: "تم تحديث حالة الحملة",
        statusUpdateFailed: "تعذر تحديث الحالة",
        payoutQueued: "تم إدراج دفعة المدفوعات في الطابور",
        payoutQueueFailed: "تعذر إدراج المدفوعات في الطابور",
        exportRequested: "تم إرسال طلب التصدير",
        exportRequestFailed: "تعذر طلب التصدير",
      },
      apiErrors: {
        forbidden: "ممنوع",
        missingIntent: "النية مفقودة.",
        campaignReferenceMissing: "مرجع الحملة مفقود.",
        invalidCampaignStatus: "حالة الحملة غير صالحة.",
        campaignNotFound: "لم يتم العثور على الحملة.",
        statusRequired: "الحالة مطلوبة.",
        patientReferenceMissing: "مرجع المريض مفقود.",
        patientConsentRequired: "لا يملك المريض موافقة نشطة لهذه الحملة.",
        noPendingRewards: "لا توجد مكافآت معلّقة متاحة لهذه الحملة.",
        unsupportedIntent: "نية سوق المسؤول غير مدعومة.",
        internalServerError: "خطأ داخلي في الخادم.",
      },
    },
    auditLog: {
      metaTitle: "سجل التدقيق",
      breadcrumb: "سجل التدقيق",
      title: "سجل التدقيق",
      description: "سجل تدقيق شامل لمراقبة الامتثال والأمان",
      stats: {
        totalEntries: "إجمالي الإدخالات",
        uniqueActors: "جهات فاعلة فريدة",
        uniquePatients: "مرضى فريدون",
        last24Hours: "آخر 24 ساعة",
      },
      export: {
        title: "تصدير",
        fields: {
          format: "التنسيق",
          actor: "الفاعل",
          action: "الإجراء",
          resourceType: "نوع المورد",
          startDate: "تاريخ البدء",
          endDate: "تاريخ الانتهاء",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "تنزيل التصدير",
      },
      common: {
        allActors: "كل الجهات الفاعلة",
        allActions: "كل الإجراءات",
        allResourceTypes: "كل الأنواع",
      },
      filters: {
        title: "عوامل التصفية",
        actor: "الفاعل",
        action: "الإجراء",
        resourceType: "نوع المورد",
        patientId: "معرّف المريض",
        patientIdPlaceholder: "أدخل معرّف المريض",
        clear: "مسح عوامل التصفية",
      },
      entries: {
        titleTemplate: "إدخالات التدقيق ({total} إجماليًا)",
        empty: "لا توجد إدخالات تدقيق تطابق عوامل التصفية.",
        actorSystem: "النظام",
        patientTemplate: "المريض: {name} ({email})",
        resourceTemplate: "المورد: {resourceId}",
        headers: {
          action: "الإجراء",
          actor: "المنفّذ",
          patient: "المريض",
          resource: "المورد",
          date: "التاريخ",
        },
      },
      relativeFallback: "مؤخرًا",
    },
    caregivers: {
      professional: "مهني",
      professionalBadge: "Pro",
      notProfessional: "غير مهني",
      detail: {
        deleteAccount: "حذف حساب مقدّم الرعاية",
        joinedTemplate: "انضم {relative}",
        lastUpdatedTemplate: "آخر تحديث {relative}",
        roleLabel: "الدور",
        professionalLabel: "العضوية",
        professionalGrantedByTemplate: "ممنوحة بواسطة {name} بتاريخ {date}",
        statusLabel: "الحالة",
        statusActive: "نشط",
        statusBanned: "محظور",
        patientsDescription:
          "إدارة المرضى الذين يمكن لمقدم الرعاية هذا الوصول إليهم.",
        patientsEmpty: "لا يوجد مرضى مرتبطون بعد.",
      },
      pageTitle: "مقدمو الرعاية",
      activeRecordsTemplate: {
        singular: "مقدم رعاية واحد.",
        pluralTemplate: "{count} من مقدمي الرعاية.",
      },
      toasts: {
        deleted: "تمت إزالة مقدم الرعاية.",
        deleteFailed: "تعذر حذف مقدم الرعاية.",
      },
      apiErrors: {
        "email-already-exists": "يوجد مستخدم بهذا البريد الإلكتروني بالفعل.",
        "email-already-in-use":
          "مستخدم آخر يستخدم هذا البريد الإلكتروني بالفعل.",
        "invalid-role": "اختر دوراً صالحاً لمقدم الرعاية.",
        "caregiver-delete-failed":
          "فشل حذف مقدم الرعاية. يرجى المحاولة مرة أخرى أو الاتصال بالدعم.",
        "caregiver-load-failed":
          "تعذر تحميل تفاصيل مقدم الرعاية. يرجى المحاولة مرة أخرى.",
        "caregiver-not-found": "مقدم الرعاية غير موجود.",
        "patient-email-required": "البريد الإلكتروني للمريض مطلوب.",
        "patient-not-found": "المريض غير موجود.",
        "patient-email-not-patient":
          "هذا البريد الإلكتروني ينتمي لحساب غير مريض.",
        "connection-already-exists":
          "مقدم الرعاية هذا مرتبط بالفعل بهذا المريض.",
        "connection-load-failed": "تعذر تحميل ربط المريض.",
        "connection-not-found": "ربط المريض غير موجود.",
      },
      create: {
        title: "مقدم رعاية جديد",
        description: "إنشاء حساب مقدم رعاية جديد",
        addCaregiver: "إضافة مقدم رعاية",
        fullName: "الاسم الكامل",
        email: "البريد الإلكتروني",
        role: "الدور",
        create: "إنشاء مقدم رعاية",
        creating: "جارٍ إنشاء مقدم الرعاية…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "اختر الدور",
        },
        toasts: {
          added: "تمت إضافة مقدم الرعاية.",
          saveFailed: "تعذر حفظ بيانات مقدم الرعاية.",
        },
      },
      edit: {
        trigger: "تعديل الملف الشخصي",
        title: "تعديل مقدم الرعاية",
        description:
          "تحديث تفاصيل مقدم الرعاية. تُطبَّق التغييرات على جميع المرضى المرتبطين.",
        professionalMembership: "العضوية المهنية",
        professionalMembershipDescription:
          "تمنح الوصول إلى أدوات حصرية للمهنيين (تصدير HIS/EMR وتقارير تثقيف المرضى).",
        save: "حفظ التغييرات",
        saving: "جارٍ الحفظ…",
        toasts: {
          updated: "تم تحديث مقدم الرعاية.",
          updateFailed: "تعذر تحديث مقدم الرعاية.",
        },
      },
      table: {
        emptyMessage: "لا يوجد مقدمو رعاية بعد.",
        notAvailable: "—",
        search: {
          placeholder: "البحث بالاسم أو البريد الإلكتروني",
          ariaLabel: "البحث عن مقدمي الرعاية",
          clearFilterAriaLabel: "مسح عامل التصفية",
        },
        columns: {
          caregiver: "مقدم الرعاية",
          professional: "مهني",
          patients: "المرضى",
          createdAt: "تاريخ الإنشاء",
        },
        filters: {
          professional: "مهني",
          professionalBadge: "Pro",
          notProfessional: "غير مهني",
        },
        patients: {
          activeTemplate: "نشط: {count}",
          pendingTemplate: "قيد الانتظار: {count}",
        },
        actions: {
          open: "فتح",
          remove: "إزالة",
        },
        membershipDialog: {
          title: "هل تريد إلغاء العضوية المهنية؟",
          description:
            "سيفقد هذا مقدم الرعاية إمكانية الوصول إلى الأدوات المخصصة للأعضاء المهنيين فقط. ستبقى بيانات المرضى الحالية كما هي.",
          confirm: "إلغاء العضوية",
        },
        deleteDialog: {
          title: "حذف حساب مقدم الرعاية؟",
          description:
            "سيؤدي هذا إلى إزالة مقدم الرعاية وروابط المرضى الخاصة به. لا يمكن التراجع عن هذا الإجراء.",
          cancel: "إلغاء",
          confirm: "حذف",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "المريض",
            relationship: "العلاقة",
            permissions: "الصلاحيات",
            status: "الحالة",
            invited: "تاريخ الدعوة",
            actions: "الإجراءات",
          },
        },
        removeDialog: {
          title: "إزالة ربط المريض؟",
          description: "سيفقد الوصول إلى هذا المريض فوراً.",
        },
        toasts: {
          removed: "تمت إزالة ربط المريض.",
          removeFailed: "تعذرت إزالة الربط.",
        },
        add: {
          trigger: "إضافة مريض",
          title: "ربط مريض",
          description: "منح مقدم الرعاية هذا حق الوصول إلى مساحة عمل المريض.",
          fields: {
            relationship: "العلاقة (اختياري)",
            permissions: "الصلاحيات",
            status: "الحالة",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "مثال: مقدم الرعاية الرئيسي",
            accessLevel: "اختر المستوى",
            status: "اختر الحالة",
          },
          accessLevels: {
            view: "عرض فقط",
            edit: "يمكنه الإدارة",
          },
          statuses: {
            pending: "قيد الانتظار",
            accepted: "مقبول",
            revoked: "ملغى",
          },
          actions: {
            connect: "ربط المريض",
            connecting: "جارٍ الربط…",
          },
          toasts: {
            added: "تم ربط المريض.",
            addFailed: "تعذر ربط المريض.",
          },
        },
        edit: {
          title: "تعديل الوصول",
          descriptionTemplate: "تعديل الصلاحيات أو الحالة لـ {name}.",
          fields: {
            relationship: "العلاقة (اختياري)",
            permissions: "الصلاحيات",
            status: "الحالة",
          },
          placeholders: {
            relationship: "مثال: مقدم الرعاية الرئيسي",
            accessLevel: "اختر المستوى",
            status: "اختر الحالة",
          },
          accessLevels: {
            view: "عرض فقط",
            edit: "يمكنه الإدارة",
          },
          statuses: {
            pending: "قيد الانتظار",
            accepted: "مقبول",
            revoked: "ملغى",
          },
          actions: {
            save: "حفظ",
            saving: "جارٍ الحفظ…",
          },
          toasts: {
            updated: "تم تحديث الربط.",
            updateFailed: "تعذر تحديث الربط.",
          },
        },
      },
    },
    users: {
      table: {
        reservedTemplate: "{count} محجوزة",
        emptyMessage: "لم يتم العثور على مستخدمين.",
        selection: {
          selectAllAria: "تحديد الكل",
          selectRowAria: "تحديد الصف",
        },
        search: {
          placeholder: "البحث بالاسم",
          ariaLabel: "البحث بالاسم",
          clearFilterAriaLabel: "مسح عامل التصفية",
        },
        actions: {
          adjustCredits: "تعديل الرصيد",
        },
        columns: {
          user: "المستخدم",
          id: "المعرّف",
          role: "الدور",
          proxyOwner: "مالك الوكيل",
          proxyStatus: "حالة الوكيل",
          status: "الحالة",
          emailVerified: "البريد الإلكتروني مُوثَّق",
          createdAt: "تاريخ الإنشاء",
          credits: "الرصيد",
          rowActions: "الإجراءات",
        },
        roles: {
          admin: "مسؤول",
          user: "مستخدم",
        },
        status: {
          active: "نشط",
          banned: "محظور",
        },
        proxy: {
          badge: "وكيل",
          ownerLabel: "المالك",
          noOwner: "لا يوجد مالك",
          status: {
            proxy: "وكيل",
            regular: "عادي",
          },
        },
        emailVerified: {
          verified: "مُوثَّق",
          notVerified: "غير مُوثَّق",
        },
        deleteDialog: {
          title: "هل أنت متأكد تماماً؟",
          descriptionTemplate:
            "لا يمكن التراجع عن هذا الإجراء. سيتم حذف {count} مستخدم مُحدَّد{suffix} نهائياً.",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          reservedTemplate: "{count} محجوزة",
          titleTemplate: "تعديل رصيد {name}",
          description:
            "إضافة أو خصم الأرصدة المشتراة. لا يؤثر هذا على أرصدة الفترة التجريبية المجانية.",
          currentBalance: "الرصيد الحالي",
          amountLabel: "مبلغ التعديل",
          amountHelper: "استخدم رقماً موجباً لإضافة أرصدة، أو رقماً سالباً للخصم.",
          reasonLabel: "السبب",
          reasonPlaceholder: "مثال: رصيد حسن نية بسبب انقطاع الخدمة",
          submit: "تطبيق التعديل",
          submitting: "جارٍ التطبيق…",
        },
        toasts: {
          updated: "تم تحديث الرصيد.",
          updateFailed: "تعذر تحديث الرصيد.",
        },
        apiErrors: {
          forbidden: "محظور",
          userNotFound: "المستخدم غير موجود.",
          insufficientBalance: "الرصيد غير كافٍ للخصم.",
          unknown: "حدث خطأ ما.",
        },
      },
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "مساحة عمل الدعم",
      subtitle: {
        caughtUp: "أنت على اطلاع بكل شيء.",
        trackingTemplate: "نُتابع {count} مريضًا يحتاجون إلى اهتمام.",
      },
      welcomeTemplate: "مرحبًا بعودتك، {name}",
      welcomeFallbackName: "فريق مقدمي الرعاية",
      severities: {
        critical: "حرج",
        high: "أولوية عالية",
        medium: "أولوية متوسطة",
        low: "أولوية منخفضة",
      },
      sla: {
        overdue: "SLA متأخر",
        due: "SLA مستحق خلال {time}",
        remaining: "متبقي {time}",
      },
      stats: {
        patientsInView: {
          label: "المرضى المعروضون",
          help: "مطابقة لمرشحاتك",
        },
        highPriority: {
          label: "أولوية عالية",
          help: "تنبيهات عالية أو حرجة",
        },
        unreadMessages: {
          label: "رسائل غير مقروءة",
          help: "محادثات بانتظارك",
        },
        pendingInvites: {
          label: "دعوات معلّقة",
          help: "تغييرات وصول تحتاج متابعة",
        },
      },
      controls: {
        title: "عناصر التحكم",
        description: "عدّل المرشحات وابحث عن المرضى وحدّث العرض.",
        searchPlaceholder: "ابحث عن المرضى",
        searchAriaLabel: "ابحث عن المرضى",
        searchButton: "بحث",
        sortAriaLabel: "ترتيب القائمة",
        sortPlaceholder: "ترتيب القائمة",
        sortOptions: {
          attention: "الترتيب الافتراضي",
          severity: "الأعلى خطورة",
          unread: "الأكثر غير مقروء",
          name: "الاسم A–Z",
        },
        refresh: "تحديث القائمة",
        refreshing: "جارٍ التحديث…",
        configureAlerts: "إعداد التنبيهات",
      },
      filters: {
        labels: {
          all: "الكل",
          unread: "غير مقروء",
          high: "أولوية عالية",
          "pending-invite": "دعوات معلّقة",
        },
        descriptions: {
          all: "جميع المرضى الذين لديهم إشارة اهتمام مفتوحة.",
          unread: "مرضى لديهم رسائل دعم غير مقروءة.",
          high: "عرض التنبيهات عالية/حرجة فقط.",
          "pending-invite": "دعوات غير مقبولة أو تغييرات وصول تحتاج متابعة.",
        },
      },
      empty: {
        title: "لا يوجد مرضى بحاجة لاهتمام",
        description:
          "عند وصول رسائل أو مهام أو مستندات جديدة، ستظهر هنا تلقائيًا.",
      },
      pagination: {
        template: "الصفحة {page} من {totalPages} · {total} {unit}",
        unitSingular: "مريض",
        unitPlural: "مرضى",
        previous: "السابق",
        next: "التالي",
      },
      patientCard: {
        needsAttention: "بحاجة لاهتمام",
        counts: {
          messages: "الرسائل",
          tasks: "المهام",
          documents: "المستندات",
        },
        openWorkspace: "فتح مساحة العمل",
        openWorkspaceAria: "فتح مساحة العمل لـ {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "رسالة غير مقروءة",
          singular: "رسالة واحدة غير مقروءة",
          pluralTemplate: "{count} رسائل غير مقروءة",
        },
        overdue_todo: {
          label: "مهمة متأخرة",
          singular: "مهمة واحدة متأخرة",
          pluralTemplate: "{count} مهام متأخرة",
        },
        due_soon_todo: {
          label: "مهمة على وشك الاستحقاق",
          singular: "مهمة واحدة على وشك الاستحقاق",
          pluralTemplate: "{count} مهام على وشك الاستحقاق",
        },
        new_document: {
          label: "مستند جديد",
          singular: "مستند واحد جديد",
          pluralTemplate: "{count} مستندات جديدة",
        },
        manual_review: {
          label: "مراجعة يدوية",
        },
        pending_invite: {
          label: "دعوة معلّقة",
        },
        guideline_alert: {
          label: "تنبيه تفسير الإرشادات",
        },
        compliance_audit: {
          label: "تدقيق امتثال",
        },
      },
      attentionReasons: {
        unread_message: "رسالة غير مقروءة",
        overdue_todo: "مهمة متأخرة",
        due_soon_todo: "مهمة على وشك الاستحقاق",
        new_document: "مستند جديد",
        manual_review: "مراجعة يدوية",
        pending_invite: "دعوة معلّقة",
        guideline_alert: "تنبيه تفسير الإرشادات",
        compliance_audit: "تدقيق امتثال",
      },
      attentionReasonDescriptions: {
        unread_message:
          "أرسل مريض أو مُقدّم رعاية رسالة جديدة لم يتم تأكيدها بعد.",
        overdue_todo: "مهمة دعم مُسندة لهذا المريض تجاوزت تاريخ الاستحقاق.",
        due_soon_todo: "مهمة تقترب من تاريخ الاستحقاق خلال 48 ساعة.",
        new_document:
          "مستند تم رفعه مؤخرًا يحتاج إلى مراجعة أو موافقة على الاستخراج.",
        manual_review:
          "قام مسؤول أو عملية آلية بوضع علامة على هذا المريض للمراجعة اليدوية.",
        pending_invite: "لم يتم قبول دعوة وهي تقترب من انتهاء صلاحيتها.",
        guideline_alert: "نتائج الإرشادات أو الرأي الثاني تحتاج إلى اهتمام.",
        compliance_audit:
          "قامت جهة الامتثال أو الأمن بالإبلاغ عن نشاط غير معتاد يجب التحقيق فيه.",
      },
    },
    layout: {
      metaTitle: "مساحة عمل المريض",
      backToPatients: "العودة إلى المرضى",
      overviewDescription: "نظرة عامة ومساحة تعاون لهذا المريض.",
      fallbackPatientName: "المريض",
      idLabelTemplate: "المعرف · {id}",
      preferredNameLabel: "الاسم المفضل",
      preferredNameFallback: "غير محدد",
      signedInAsLabel: "تسجيل الدخول باسم",
      signedInAsFallback: "فريق مقدمي الرعاية",
      primaryDiagnosisLabel: "التشخيص الأساسي",
      primaryDiagnosisFallback: "غير مسجّل",
      contextPrompt: "هل تحتاج إلى سياق إضافي؟",
      manageSupportTeam: "إدارة فريق مقدمي الرعاية",
      categories: {
        overview: "نظرة عامة",
        care: "تنسيق الرعاية",
        clinical: "التحليل السريري",
        aiTools: "ذكاء AI",
        settings: "الإعدادات",
        navigation: "قائمة مساحة العمل",
        patientWorkspace: "مساحة عمل المريض",
      },
      shortcuts: {
        title: "اختصارات مساحة العمل",
        description: "انتقل بسرعة إلى التبويبات والأدوات الأكثر استخدامًا.",
      },
      tabs: {
        summary: "الملخص",
        documents: "المستندات",
        messages: "الرسائل",
        tasks: "المهام",
        access: "الوصول",
        "research-contribution": "المساهمة",
        guidelines: "تفسيرات الإرشادات",
        trials: "التجارب السريرية",
        biomarkers: "المؤشرات الحيوية",
        timeline: "الخط الزمني",
        assistant: "مساعد الذكاء الاصطناعي",
        "self-reports": "تقارير ذاتية",
        "deep-search": "بحث عميق",
        "second-opinion": "رأي ثان",
        "molecular-tumor-board": "تفسيرات علم الأمراض الجزيئي",
      },
    },
    molecularTumorBoard: {
      cardTitle: "تفسيرات علم الأمراض الجزيئي",
      cardDescription: "راجع تفسيرات علم الأمراض الجزيئي للمريض.",
      viewOnlyTitle: "وصول للعرض فقط",
      viewOnlyDescription:
        "لديك وصول للقراءة فقط لتفسيرات علم الأمراض الجزيئي لهذا المريض. لا يمكنك إنشاء أو تحديث التقارير.",
      sourcesTitle: "التقارير المطلوبة",
      sourcesDescription:
        "يجب أن تكون هذه التقارير متاحة (ومستخرجة) قبل إمكانية إنشاء تفسير.",
      historyTitle: "السجل",
      historyDescription: "تفسيرات علم الأمراض الجزيئي السابقة.",
      empty: "لا توجد تفسيرات لعلم الأمراض الجزيئي بعد.",
      reportTitle: "التقرير",
      reportDescription:
        "عرض الحالة والتفسير الناتج عن أحدث تحليل لعلم الأمراض الجزيئي.",
    },
    assistant: {
      bannerTitle: "محادثات المساعد الذكي (قراءة فقط)",
      bannerDescription:
        "أنت تعرض سجل محادثات المريض مع المساعد. لا يمكن لفريق مقدمي الرعاية الإرسال نيابة عن المريض.",
      cardTitle: "المساعد الذكي",
      cardDescription: "اطلع على محادثات المريض مع المساعد.",
      empty: "لم يبدأ المريض أي محادثات مع المساعد بعد.",
      sidebarTitle: "المحادثات",
      threadFallbackTitle: "محادثة بلا عنوان",
      startedTemplate: "بدأت قبل {distance}",
      selectThread: "اختر محادثة لعرض الرسائل",
      noMessages: "لا توجد رسائل في هذه المحادثة.",
      readOnlyNote:
        "عرض للقراءة فقط. لا يمكن لفريق مقدمي الرعاية الإرسال في هذا المسار.",
    },
    messages: {
      noThreadTitle: "مسار الرسائل",
      noThreadDescription:
        "لا يوجد مسار مع هذا المريض بعد. سيتم إنشاؤه عند إرسال أول رسالة.",
      conversationTitleTemplate: "محادثة مع {name}",
      unreadBadgeTemplate: "{count} غير مقروءة",
      emptyState: "لا توجد رسائل. ابدأ المحادثة أدناه.",
      senderLabels: {
        patient: "المريض",
        you: "أنت",
      },
      statusLabels: {
        read: "مقروءة",
        sent: "مُرسلة",
        sending: "جارٍ الإرسال",
        delivered: "تم التسليم",
      },
      errors: {
        "patient-id-required": "معرّف المريض مطلوب.",
        "invalid-request": "طلب غير صالح",
        "content-required": "لا يمكن أن تكون الرسالة فارغة",
        "send-failed": "تعذر إرسال الرسالة",
        "invalid-action": "إجراء غير صالح",
        "manage-required": "الأذونات غير كافية. يلزم إذن الإدارة.",
      },
      selectThreadPrompt: "اختر محادثة لعرض الرسائل",
      quickRepliesLabel: "ردود سريعة:",
      quickRepliesPlaceholder: "اختر القالب",
      textareaPlaceholder: "اكتب رسالتك…",
      send: "إرسال",
      sending: "جارٍ الإرسال…",
      cannedResponses: {
        followUp: {
          label: "بحاجة لمتابعة",
          content:
            "مرحبًا، يبدو أن هذا يحتاج متابعة. هل يمكنك تزويدنا بمزيد من التفاصيل؟",
        },
        documentsReviewed: {
          label: "تمت مراجعة المستندات",
          content: "لقد راجعت مستنداتك وكل شيء جيد. أخبرني إن كانت لديك أسئلة.",
        },
        appointmentReminder: {
          label: "تذكير بالمواعيد",
          content: "تذكير بموعدك القادم. يرجى تأكيد الحضور.",
        },
        thankYou: {
          label: "شكرًا لك",
          content: "شكرًا لمشاركة هذه المعلومات. سأراجعها وأعود إليك قريبًا.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "غير معروف",
        recently: "مؤخرًا",
      },
      threadStartedTemplate: "بدأت قبل {distance}",
      noConversationSelected: "اختر محادثة لعرض الرسائل",
      statusAriaTemplate: "حالة الرسالة: {status}",
    },
    guidelines: {
      generatedTemplate: "تم إنشاؤه {time}",
      unknownTime: "غير معروف",
      viewOnlyTitle: "وصول للعرض فقط",
      viewOnlyDescription:
        "لديك وصول للقراءة فقط لإرشادات هذا المريض. لا يمكنك تشغيل تحليلات جديدة أو اختيار إرشادات.",
      cardTitle: "تحليل إرشادات NCCN",
      cardDescription:
        "اعرض تحليل الإرشادات اعتمادًا على إرشادات الممارسة السريرية NCCN.",
      languageToggle: {
        legend: "لغة العرض",
        modes: {
          patient: "لغة المريض",
          my: "لغتي",
        },
        translating: "جارٍ الترجمة…",
        errors: {
          translationFailed: "تعذرت ترجمة التقرير. يُرجى المحاولة مرة أخرى.",
        },
      },
      noReport: "لا تتوفر بيانات تقرير شامل.",
      caregiverReport: {
        summaryTitle: "موجز دعم مقدم الرعاية",
        readinessTemplate: "الجاهزية {score}%",
        tumorGuidelineTitle: "تحليل إرشادات NCCN للورم",
        tumorGuidelineDescription:
          "راجع التشخيص والتصنيف المرحلي والمؤشرات الحيوية ومسارات العلاج والجدول الزمني حتى يبقى دعم الرعاية مرتبطًا بخطة الأورام.",
        clarifyTitle: "وضّح الأمور قبل أن تصبح الرعاية أصعب",
        clarifyWithCareTeam: "وضّح مع فريق الرعاية",
        watchlistTitle: "قائمة المراقبة والتصعيد",
        watchNow: "راقب الآن",
        trackOverTime: "تابع مع الوقت",
        longerTermConcern: "مشكلة على المدى الأطول",
        watchlistEmpty:
          "لم يتم إنشاء قائمة مراقبة محددة. راجع خطة الرعاية مع فريق الأورام قبل افتراض عدم وجود احتياجات للمراقبة.",
        careCadenceTitle: "إيقاع الرعاية والجدول الزمني للعلاج",
        cadenceEmpty:
          "لم يتم إنشاء إيقاع للرعاية. اسأل فريق الرعاية عمّا يجب مراقبته قبل الزيارات وبعد العلاج وعند تغيّر الأعراض.",
        coordinationTitle: "خطة التحضير والتنسيق",
        coordinationEmpty:
          "لم يتم إنشاء خطوات تحضير. اسأل فريق الأورام عمّا يجب تنظيمه قبل الزيارة أو العلاج التالي.",
        tasks: "المهام",
        cautions: "تنبيهات",
        whyItMatters: "لماذا يهم",
        preparationSteps: "خطوات التحضير",
        questionsTitle: "أسئلة لفريق الرعاية",
        supportTitle: "دعم مقدم الرعاية",
        nutritionTitle: "التغذية والراحة",
        supportActions: "إجراءات الدعم",
        stressTitle: "التوتر والدعم الاحتياطي",
      },
      toasts: {
        analysisStarted: "بدأ تحليل الإرشادات.",
      },
      emptyState: {
        noGuidelineSelected: "لم يتم اختيار إرشاد بعد.",
        selectGuidelineButton: "اختر إرشادًا",
        noAnalysisYet: "لا يوجد تحليل متاح بعد لهذا الإرشاد.",
        runAnalysisButton: "تشغيل التحليل",
      },
      selectorDialog: {
        title: "اختر إرشادًا",
        description: "اختر إرشادًا لتشغيل التحليل.",
      },
    },
    timeline: {
      cardTitle: "الخط الزمني الصحي للمريض",
      cardDescription: "اعرض أحداث الصحة والإنجازات عبر الزمن.",
      viewOnly: {
        title: "وصول للعرض فقط",
        description:
          "لديك وصول للقراءة فقط للخط الزمني. لا يمكنك إضافة أو تعديل الأحداث.",
      },
      filters: {
        eventTypeLabel: "نوع الحدث",
        viewLabel: "عرض",
      },
      empty: "لم يتم العثور على أحداث في الخط الزمني لهذا المريض.",
      mockEvents: {
        initialConsultation: {
          title: "استشارة أولية",
          description: "اللقاء الأول لمناقشة الأعراض والتاريخ الطبي",
        },
        bloodWorkResults: {
          title: "نتائج فحوصات الدم",
          description: "تم الانتهاء من تعداد الدم الكامل ولوحة الأيض",
        },
        mriScan: {
          title: "فحص MRI",
          description: "إجراء تصوير بالرنين المغناطيسي لتقييم تلف المفاصل",
        },
        treatmentPlanStarted: {
          title: "بدء خطة العلاج",
          description: "بدء العلاج الطبيعي ونظام الأدوية",
        },
        progressReview: {
          title: "مراجعة التقدم",
          description: "فحص شهري لمتابعة تقدم العلاج",
        },
        biomarkerUpdate: {
          title: "تحديث المؤشرات الحيوية",
          description: "مؤشرات الالتهاب تُظهر تحسناً",
        },
        medicalDocumentUpload: {
          title: "رفع مستند طبي",
          description: "تم رفع تقرير إحالة من طبيب مختص",
        },
        medicationInteractionAlert: {
          title: "تنبيه: تفاعل دوائي",
          description: "تم اكتشاف تفاعل محتمل بين الأدوية الحالية",
        },
        followUpAppointment: {
          title: "موعد متابعة",
          description: "مراجعة ربع سنوية مع طبيب الرعاية الأولية",
        },
        newPrescription: {
          title: "وصفة جديدة",
          description: "تم تحديث وصفة الدواء",
        },
      },
    },
    biomarkers: {
      cardTitle: "المؤشرات الحيوية للمريض",
      cardDescription: "تتبّع وراقب نتائج المختبر والمؤشرات الحيوية عبر الزمن.",
      viewOnlyTitle: "وصول للعرض فقط",
      viewOnlyDescription:
        "لديك وصول للقراءة فقط للمؤشرات الحيوية. لا يمكنك إضافة قراءات جديدة.",
      empty: "لم يتم العثور على قراءات للمؤشرات الحيوية لهذا المريض.",
      recentReadings: "القراءات الأخيرة",
      trends: "الاتجاهات",
      trendsPanel: {
        empty: "لا توجد اتجاهات للمؤشرات الحيوية بعد.",
        descriptionFallback: "لا يوجد وصف متاح.",
      },
      metrics: {
        trackedSingular: "مؤشر حيوي مُتتبّع",
        trackedPlural: "مؤشرات حيوية مُتتبّعة",
        flaggedSingular: "قيمة مُعلّمة",
        flaggedPlural: "قيم مُعلّمة",
      },
      table: {
        empty: "لا توجد قراءات متاحة.",
        headers: {
          biomarker: "المؤشر الحيوي",
          value: "القيمة",
          referenceRange: "المدى المرجعي",
          date: "التاريخ",
          status: "الحالة",
        },
        status: {
          outOfRange: "خارج النطاق",
          normal: "طبيعي",
        },
        referenceRangeNa: "غير متاح",
      },
    },
    selfReports: {
      addReport: {
        trigger: "إضافة تقرير",
        title: "إضافة تقرير ذاتي",
        description: "سجّل إدخال تقرير ذاتي جديد لهذا المريض.",
        fieldLabels: {
          category: "الفئة",
          categoryPlaceholder: "اختر فئة",
          symptom: "العَرَض",
          symptomPlaceholder: "مثال: صداع خفيف",
          notes: "ملاحظات (اختياري)",
          notesPlaceholder: "تفاصيل إضافية",
          severity: "الشدة",
          severityPlaceholder: "اختر الشدة",
          recordedAt: "تاريخ التسجيل",
        },
        actions: {
          cancel: "إلغاء",
          submit: "إضافة",
          submitting: "جارٍ الإضافة…",
        },
      },
      toasts: {
        success: "تمت إضافة التقرير الذاتي بنجاح",
        error: "تعذر إضافة التقرير الذاتي",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "وصول للعرض فقط",
        description:
          "لديك وصول للقراءة فقط لعمليات البحث العميق. لا يمكنك تشغيل بحث جديد.",
      },
      cardTitle: "بحث عميق في الأدبيات",
      cardDescription: "ابحث في الأدبيات الطبية لاستخلاص رؤى مخصصة للمريض.",
      actions: {
        newSearch: "بحث جديد",
      },
      history: {
        title: "سجل البحث",
      },
      newSearch: {
        heading: "ابدأ بحثًا جديدًا",
      },
      messages: {
        manageRequired: "تحتاج صلاحية إدارة لتشغيل بحث جديد.",
        empty: "لا توجد عمليات بحث. ابدأ بحثًا جديدًا للبدء.",
        selectFromHistory: "اختر بحثًا من السجل لعرض النتائج.",
      },
      toasts: {
        started: "تم بدء البحث العميق بنجاح",
        failed: "تعذر بدء البحث",
        permission: "تحتاج صلاحية إدارة لتشغيل البحث",
      },
      errors: {
        "query-required": "الاستعلام مطلوب.",
        "start-failed": "تعذر بدء البحث.",
      },
      failed: {
        title: "فشل البحث",
        description: "واجه البحث خطأً. يرجى المحاولة مرة أخرى.",
      },
    },
    marketplace: {
      overview: {
        title: "إشراف مساهمة البيانات",
        descriptionTemplate:
          "راجع الدعوات وحالة الموافقة وسجل التصدير لـ {name}.",
        stats: {
          eligibleCampaigns: "حملات مؤهلة",
          eligibleHint: "استنادًا إلى مرشحات المجموعات",
          activeConsents: "موافقات نشطة",
          activeHint: "يتم استبعاد الموافقات المعلقة أو الملغاة",
          exportsRecorded: "عمليات تصدير مسجلة",
          exportsHint: "يشمل المُدرَجة في الطابور والمكتملة",
        },
      },
      matches: {
        title: "مطابقات المجموعة",
        description:
          "يقوم نظام Polaris بتحديث المطابقات ليلياً. استخدم هذه القائمة لتوجيه محادثات فريق مقدمي الرعاية قبل بدء عمليات التصدير.",
        empty: "لا توجد مطابقات للمجموعة بعد.",
        headers: {
          campaign: "الحملة",
          reason: "السبب",
          matched: "تمت المطابقة",
        },
        reasonFallback: "مطابق لمرشحات المجموعة",
      },
      campaigns: {
        title: "دعوات الحملات",
        description:
          "يمكن للمريض تبديل الموافقة من الصفحة الرئيسية. يمكن لفريق مقدمي الرعاية تشغيل التصدير عند تفعيل الموافقة.",
        empty: "لم يتم إصدار أي حملات لهذا المريض بعد.",
        headers: {
          campaign: "الحملة",
          organization: "الجهة",
          consent: "الموافقة",
          reward: "المكافأة",
          updated: "تم التحديث",
          actions: "الإجراءات",
        },
        invitePending: "الدعوة قيد التنفيذ",
        independent: "مستقل",
      },
      consentStatus: {
        pending: "قيد الانتظار",
        active: "نشط",
        revoked: "ملغى",
      },
      exports: {
        title: "سجل التصدير",
        description: "تتبّع عمليات التصدير وحالات الدفع لكل حملة.",
        empty: "لا توجد عمليات تصدير بعد.",
        headers: {
          campaign: "الحملة",
          exported: "تم التصدير",
          sections: "الأقسام",
          records: "السجلات",
          payment: "الدفع",
          reference: "المرجع",
          download: "تنزيل",
        },
        paymentStatus: {
          pending: "قيد الانتظار",
          processing: "قيد المعالجة",
          paid: "مدفوع",
          failed: "فشل",
        },
        copyReference: "نسخ مرجع الدفع",
        copied: "تم النسخ",
        download: "تنزيل",
        expiresLabel: "ينتهي {datetime}",
        linkExpired: "انتهت صلاحية الرابط",
      },
      actions: {
        export: "إنشاء تصدير",
        exporting: "جارٍ التصدير…",
      },
      toasts: {
        exportCreated: "تم إنشاء التصدير",
        exportQueued: "تمت إضافة مهمة التصدير للطابور. تابع التقدم أدناه.",
        exportQueuedWithCount:
          "تمت إضافة {count} سجل للطابور. تابع التقدم أدناه.",
        exportFailed: "تعذر تصدير البيانات",
        referenceCopied: "تم نسخ المرجع",
        referenceCopyFailed: "تعذر نسخ المرجع",
        clipboardUnavailable: "لا يمكن الوصول إلى الحافظة",
      },
      common: {
        na: "غير متاح",
        notAvailable: "غير متوفر",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "سياق المستند مفقود.",
        permission: "يمكن للمحررين فقط تنفيذ هذا الإجراء.",
        "note-required": "لا يمكن أن تكون الملاحظة فارغة.",
        "note-failed": "تعذر إضافة الملاحظة.",
        "invalid-action": "إجراء سريع غير صالح.",
        "status-failed": "تعذر تحديث حالة المستند.",
        "job-required": "معرّف المهمة مطلوب.",
        "extraction-failed": "تعذر اعتماد الاستخراج.",
        "unsupported-action": "إجراء غير مدعوم.",
      },
      success: {
        "note-added": "تمت إضافة الملاحظة.",
        "status-ready": "تم تعليم المستند كجاهز.",
        "status-flagged": "تم وضع علامة للمتابعة.",
        "extraction-approved": "تم اعتماد استخلاص الذكاء الاصطناعي.",
      },
    },
    documents: {
      title: "مكتبة المستندات",
      empty: "لا توجد مستندات. شجّع المريض على رفع السجلات.",
      goToWorkspace: "الانتقال لمساحة عمل المستندات الكاملة",
      untitled: "مستند بلا عنوان",
      header: {
        uploadedTemplate: "رُفع {relative} · {type}",
      },
      metadata: {
        title: "البيانات الوصفية",
        type: "النوع",
        source: "المصدر",
        priority: "الأولوية",
        uploaded: "تاريخ الرفع",
        uncategorized: "غير مصنّف",
      },
      loading: "جارٍ تحميل رؤى المستند…",
      summary: {
        title: "ملخص الذكاء الاصطناعي",
        pending: "الملخص قيد الانتظار.",
        approve: "اعتماد الاستخراج",
        approving: "جارٍ الاعتماد…",
        helper: "راجع واعتمد الملخص والنقاط البارزة قبل اعتمادها نهائيًا.",
        approved: "تم الاعتماد",
        reviewedTemplate: "تمت المراجعة {relative} بواسطة {team}",
        reviewedByTeam: "فريق مقدمي الرعاية",
      },
      processing: {
        title: "حالة المعالجة",
        jobStatus: "حالة المهمة",
        stage: "المرحلة",
        queuedAt: "أُدرجت",
        completedAt: "اكتملت",
        queued: "في الطابور",
        inProgress: "قيد المعالجة",
        lastError: "آخر خطأ: {error}",
      },
      notes: {
        title: "ملاحظات داخلية",
        placeholder: "أضف ملاحظة داخلية…",
        save: "حفظ الملاحظة",
        empty: "لا توجد ملاحظات بعد.",
        authorTemplate: "الكاتب: {author}",
        supportAuthor: "فريق مقدمي الرعاية",
      },
      footer: {
        openDetails: "فتح التفاصيل الكاملة",
        markReady: "تعليم كجاهز",
        flagFollowUp: "وضع علامة للمتابعة",
        readOnly:
          "يمكنك عرض المستند، لكن يمكن للمحررين فقط اعتماد الاستخراج أو تحديث البيانات.",
      },
      common: {
        notAvailable: "—",
      },
      mobileSummary: {
        text: "مكتبة سجلاتك الطبية الآمنة. يستخرج الذكاء الاصطناعي البيانات الرئيسية ويلخص كل ملف مرفوع تلقائياً.",
        nextStep: "مراجعة آخر ملخص",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "وصول للعرض فقط",
        description:
          "لديك وصول للقراءة فقط لآراء ثانية. لا يمكنك إنشاء تقارير جديدة.",
      },
      cardTitle: "رأي ثان بالذكاء الاصطناعي",
      cardDescription:
        "اعرض تقارير الرأي الثاني المبنية على تحليلات الإرشادات.",
      languageToggle: {
        legend: "لغة العرض",
        modes: {
          patient: "لغة المريض",
          my: "لغتي",
        },
        translating: "جارٍ الترجمة…",
        errors: {
          translationFailed: "تعذرت ترجمة التقرير. يُرجى المحاولة مرة أخرى.",
        },
      },
      toasts: {
        started: "تم بدء إنشاء تقرير رأي ثان",
        alreadyLatest: "التقرير الأخير يطابق المدخلات الحالية بالفعل.",
        failed: "تعذر إنشاء التقرير",
      },
      errors: {
        server_config: "خطأ في إعدادات الخادم. يرجى المحاولة مرة أخرى.",
        unexpected_error: "حدث خطأ غير متوقع.",
        unknown_intent: "طلب غير معروف.",
        missing_guideline: "تحليل الإرشادات مطلوب.",
        missing_analysis_context: "سياق التحليل مفقود.",
      },
      messages: {
        noAnalyses:
          "لا توجد تحليلات إرشادات. يرجى تشغيل تحليل الإرشادات أولًا قبل طلب رأي ثان.",
        manageRequired: "تحتاج صلاحية إدارة لإنشاء تقارير جديدة.",
      },
      form: {
        analysisLabel: "اختر تحليل الإرشادات",
        notAvailable: "غير متاح",
        questionLabel: "سؤال اختياري",
        questionPlaceholder: "اطرح سؤالًا محددًا للرأي الثاني…",
      },
      actions: {
        generate: "إنشاء رأي ثان",
      },
      report: {
        title: "تقرير رأي ثان",
        subtitleTemplate: "استنادًا إلى تحليل {guideline}",
        badge: "تم إنشاؤه",
      },
    },
    access: {
      permission: {
        title: "مستوى صلاحيتك",
        labels: {
          admin: "مسؤول",
          edit: "يمكنه الإدارة",
          view: "عرض فقط",
          none: "لا يوجد وصول مباشر",
        },
        status: {
          fullAccess: "وصول كامل",
          waiting: "بانتظار قبول الدعوة",
        },
        request: {
          title: "هل تحتاج لإدارة المستندات أو المهام؟",
          description: "اطلب صلاحية أعلى ليوافق عليها المريض.",
          buttons: {
            default: "طلب صلاحية الإدارة",
            requesting: "جارٍ الطلب…",
            sent: "تم إرسال الطلب",
          },
          success: "تم إرسال الطلب. سيُخطر المريض لمراجعته.",
          errorFallback: "تعذر إرسال الطلب.",
          errors: {
            "patient-id-required": "معرّف المريض مطلوب.",
            "only-caregiver":
              "يمكن لأعضاء فريق مقدمي الرعاية فقط طلب صلاحية الإدارة.",
            "relationship-not-found": "تعذر العثور على علاقة مقدّم الرعاية.",
            "caregiver-not-active":
              "يمكن لمقدّمي الرعاية النشطين فقط طلب صلاحية الإدارة.",
            "already-has-manage-access": "لديك بالفعل صلاحية الإدارة.",
            "request-failed": "تعذر إرسال الطلب.",
            "unsupported-action": "إجراء غير مدعوم.",
          },
        },
      },
      caregivers: {
        title: "وصول فريق مقدمي الرعاية",
        empty: "لا يوجد أعضاء في فريق مقدمي الرعاية متصلون بهذا المريض حالياً.",
        pendingName: "عضو دعم معلق",
        pendingEmail: "في انتظار قبول الدعوة",
        acceptedAtTemplate: "تم القبول {relative}",
        invitedAtTemplate: "تمت الدعوة {relative}",
      },
      audit: {
        title: "النشاط الأخير",
        timeframeLabel: "الإطار الزمني",
        timeframePlaceholder: "الإطار الزمني",
        filterLabel: "تصفية",
        filterPlaceholder: "كل النشاط",
        timeframes: {
          all: "كل الوقت",
          "24h": "آخر 24 ساعة",
          "7d": "آخر 7 أيام",
          "30d": "آخر 30 يومًا",
        },
        filters: {
          all: "كل النشاط",
        },
        empty: {
          none: "لم يتم تسجيل أي نشاط بعد.",
          filtered: "لا يوجد نشاط يطابق التصفية.",
        },
        actorFallback: "النظام",
        resourceIdLabel: "معرّف المورد: {id}",
        actions: {
          showMore: "عرض المزيد",
          showLess: "عرض أقل",
        },
        resourceTypes: {
          patient_workspace: "مساحة عمل المريض",
          document: "مستند",
          message: "رسالة",
          message_thread: "مسار رسائل",
          task: "مهمة",
          caregiver_access: "وصول مقدّم الرعاية",
          audit_log: "سجل التدقيق",
          data_campaign: "حملة بيانات",
          credits: "رصيد",
        },
        roles: {
          admin: "مسؤول",
          patient: "مريض",
          supportTeam: "مقدمو الرعاية",
          unknown: "غير معروف",
        },
      },
      relationshipStatus: {
        accepted: "نشط",
        pending: "معلّق",
        revoked: "مُلغى",
        unknown: "غير معروف",
      },
      relativeFallback: "مؤخرًا",
    },
    summary: {
      overview: {
        label: "نظرة عامة على المريض",
        diagnosisLabel: "التشخيص الأساسي: {diagnosis}",
        buttons: {
          documents: "المستندات",
          tasks: "المهام",
          messages: "الرسائل",
        },
      },
      clinicalSummary: {
        title: "الملخص السريري",
        regenerate: "إعادة التوليد",
        regeneratingToast: "جارٍ إعادة توليد الملخص السريري…",
        generating: "جارٍ التوليد…",
        failed: "تعذر توليد الملخص السريري.",
        queueFailed: "تعذر إدراج مهمة الملخص السريري في الطابور.",
        regenerateFailed: "تعذر إعادة توليد الملخص السريري.",
        empty: "الملخص السريري غير متاح بعد.",
        noSnapshot: "لا يوجد سياق لقطة للمريض متاح.",
      },
      insights: {
        guideline: {
          title: "رؤى الإرشادات",
          empty: "لم يتم إنشاء تحليل إرشادات لهذا المريض بعد.",
          cta: "عرض الإرشادات",
        },
        secondOpinion: {
          title: "رأي ثان",
          empty: "لم يتم إنشاء تقرير رأي ثان لهذا المريض بعد.",
          cta: "مراجعة التقرير",
        },
      },
      documents: {
        title: "المستندات الأخيرة",
        empty: "لم يتم رفع أي مستند بعد.",
        metaTemplate: "{status} • {relative}",
        viewAll: "عرض كل المستندات",
      },
      tasks: {
        title: "المهام المفتوحة",
        empty: "لا توجد مهام دعم مفتوحة.",
        dueTemplate: "مستحقة {relative}",
        noDueDate: "لا يوجد تاريخ استحقاق",
        viewAll: "مراجعة كل المهام",
        openMessages: "فتح الرسائل",
      },
      messages: {
        title: "الرسائل",
        unreadTemplate: "{count} رسالة غير مقروءة بانتظار ردّك.",
        unreadSuffixPlural: "",
        caughtUp: "تمت متابعة كل شيء — لا توجد رسائل غير مقروءة.",
        recentEmpty: "لا توجد محادثات بعد. ابدأ من تبويب الرسائل.",
        viewAll: "عرض كل الرسائل",
      },
      insightCard: {
        updatedTemplate: "تم التحديث {relative}",
        noActivity: "لا يوجد نشاط",
      },
      relativeFallbacks: {
        unknown: "غير معروف",
        recently: "مؤخرًا",
      },
    },
    trials: {
      viewOnlyTitle: "وصول للعرض فقط",
      viewOnlyDescription:
        "لديك وصول للقراءة فقط لتجارب هذا المريض. لا يمكنك تشغيل مطابقة جديدة.",
      cardTitle: "مطابقة التجارب السريرية",
      toasts: {
        started: "تم بدء مطابقة التجارب",
        failed: "تعذر بدء المطابقة",
      },
      status: {
        running: "المطابقة قيد التنفيذ",
        lastRun: "آخر تشغيل",
        completedTemplate: "اكتملت {distance}",
        failed: "فشلت المحاولة الأخيرة",
        processing: "جارٍ معالجة التجارب…",
      },
      matches: {
        none: "لم يتم العثور على تجارب بعد.",
        singular: "تم حفظ تجربة واحدة من آخر تشغيل.",
        plural: "تم حفظ {count} تجارب من آخر تشغيل.",
      },
      assessment: {
        label: "عمق التقييم",
        optionTemplate: "أفضل {count} تجربة{s}",
        description: "سنراجع بعمق أول {limit} تجربة.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "رفيق أكثر هدوءًا لكل رحلة مع السرطان.",
          subtitle:
            "يجمع Polaris سجلاتك، ويبرز ما يحتاج إلى اهتمام، ويُبقي فريق مقدمي الرعاية متماسكًا كي تكون القرارات ثابتة وليست متسرعة.",
          primaryCta: {
            label: "تسجيل الدخول",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "استكشف الرحلة",
            to: "#journey",
          },
          reassurance:
            "وصول يتحكم فيه المريض • سير عمل مرتبط بالمصادر • يُنصح بمراجعة الطبيب",
        },
        promises: [
          {
            title: "افهم كل مستند",
            body: "تحويلات بلغة بسيطة وسياق سريري يحول ملاحظات الخروج وتقارير علم الأمراض ونتائج المختبر إلى خطوات تالية قابلة للتنفيذ.",
          },
          {
            title: "ابقَ متقدمًا معًا",
            body: "اطلع على المواعيد القادمة والمهام وتغييرات المؤشرات الحيوية بسرعة—ثم شارك موجزًا مع من يدعمونك.",
          },
          {
            title: "اسأل بثقة",
            body: "يشرح مساعد Polaris النتائج ويصيغ نقاط الحديث ويتذكر ما ناقشه فريقك كي لا تبدأ من الصفر.",
          },
        ],
        journey: {
          heading: "كيف يسير Polaris بجانبك",
          lead: "من أول رفع وحتى كل متابعة، نخفف الضجيج لتتنفس براحة.",
          steps: [
            {
              stage: "01",
              title: "اجمع ونظّم",
              description:
                "ارفع ملفات PDF أو صورًا ممسوحة أو لقطات من البريد الإلكتروني. يحفظ Polaris الأصول بأمان ويبني سجلًا منظمًا تلقائيًا.",
              helper: "أحضر كل ما لديك بالفعل—لا حاجة لإدخال البيانات يدويًا.",
            },
            {
              stage: "02",
              title: "رَ ما يهم",
              description:
                "تظهر قيم المختبر الأساسية ومحطات العلاج وملخصات الذكاء الاصطناعي جنبًا إلى جنب لتعرف دائمًا أحدث المستجدات.",
              helper:
                "يبقى الخط الزمني واتجاهات المؤشرات الحيوية والمستندات متزامنة لك ولفريق الرعاية.",
            },
            {
              stage: "03",
              title: "استعد للمواعيد",
              description:
                "أنشئ موجز الزيارة مع أسئلة تقترح طرحها وتغييرات ينبغي ذكرها وإرشادات متوافقة مع NCCN للمراجعة.",
              helper: "نزّل أو شارك الموجز بأمان مع أي شخص سيحضر الموعد.",
            },
            {
              stage: "04",
              title: "شارك وقرّر معًا",
              description:
                "ادعُ أعضاء فريق مقدمي الرعاية إلى مساحة عمل مضبوطة، أو ساهم ببيانات مُجهّلة للبحث وفق شروطك.",
              helper:
                "أنت من يحدد من يرى ماذا—الموافقة تفصيلية وقابلة للسحب ويتم تسجيلها.",
            },
          ],
        },
        careNetwork: {
          heading: "دعم لفريقك أيضًا",
          lead: "السرطان لا يحدث لشخص واحد. يُبقي Polaris الجميع على نفس الصفحة دون إضافة عمل عليك.",
          points: [
            {
              title: "موجزات مشتركة",
              body: "أرسل ملخصًا مُفصّلًا للعائلة أو الأصدقاء ليصلوا وهم مطلعون وجاهزون للمساعدة.",
            },
            {
              title: "ملاحظات خاصة",
              body: "سجّل شعورك وأضف أسئلة أو دوّن نصيحة الطبيب—يرى فريق مقدمي الرعاية فقط ما تشاركه.",
            },
            {
              title: "وضوح في الطوارئ",
              body: "اطبع أو صدّر نظرة عامة من صفحة واحدة للعلاج لزيارات الطوارئ أو الأخصائيين الجدد.",
            },
          ],
          note: "بدّل بين وضع المريض ووضع فريق مقدمي الرعاية في أي وقت. يكيّف Polaris اللغة والاقتراحات والتنبيهات وفق الدور الذي تستخدمه.",
        },
        metrics: [
          { label: "دقائق موفّرة قبل المواعيد", value: "36" },
          { label: "مستندات مُترجمة إلى لغة بسيطة", value: "1,200+" },
          {
            label: "أعضاء فريق دعم تمت دعوتهم إلى مساحات عمل Polaris",
            value: "900+",
          },
        ],
        trust: {
          heading: "مُصمم لكسب ثقتك",
          lead: "نجمع بين الذكاء الاصطناعي الحديث وضوابط سريرية لتعرف دائمًا مصدر النتائج.",
          badges: [
            {
              label: "بياناتك تبقى لك",
              body: "تخزين مملوك للمريض مع ضوابط موافقة واضحة، ومشفّر أثناء التخزين والنقل.",
            },
            {
              label: "ذكاء اصطناعي قابل للتفسير",
              body: "كل توصية تستند إلى مستند المصدر أو إرشادات NCCN أو معايير التجارب التي دعمتها.",
            },
            {
              label: "متوافق مع الخبراء",
              body: "طُوّر مع خبراء أورام ومتوافق مع معايير NCCN كي تبقى النقاشات قائمة على الدليل.",
            },
          ],
        },
        dataTransparency: {
          heading: "بياناتك تحت سيطرتك",
          description:
            "صممنا Polaris لتتمكن من رؤية كيفية استخدام معلوماتك بدقة وتغيير قرارك في أي وقت.",
          points: [
            {
              title: "لوحة تحكم للموافقات",
              body: "راجع كل طلب بحث، واسحب الوصول فورًا، واطلع على حالة الدفع في الوقت الحقيقي.",
            },
            {
              title: "سجل جاهز للتدقيق",
              body: "يتم تسجيل كل تنزيل للمستندات وتشغيل للذكاء الاصطناعي ومشاركة لفريق مقدمي الرعاية لتتمكن من الرجوع إليه أو تصديره لاحقًا.",
            },
            {
              title: "تكاليف ذكاء اصطناعي شفافة",
              body: "نعرض استخدام الرموز وتفاصيل المعالجة لتفهم أين تساعد الأتمتة وما تكلفته.",
            },
          ],
        },
        testimonial: {
          quote:
            "حوّل Polaris مجلدًا مليئًا بالملفات إلى قصة واضحة عن رعايتي. أنا وأختي نشعر أخيرًا أننا مستعدون قبل كل موعد.",
          attribution: "Maya & Lina، معًا في رحلة سرطان الثدي المرحلة الثانية",
        },
        outro: {
          heading: "هل أنت مستعد للشعور بطمأنينة أكبر تجاه القادم؟",
          body: "أنشئ مساحة عملك الآمنة، وادعُ من يدعمونك، ودع Polaris يتولى التنظيم.",
          primaryCta: {
            label: "إنشاء حساب",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "تسجيل الدخول",
            to: "/auth/sign-in",
          },
          note: "لا يلزم الدفع. أحضر السجلات التي لديك بالفعل—سنبدأ من هناك.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "نظرة عامة Polaris لليوم",
        todaysBriefLead:
          "إليك آخر المستجدات حول مستنداتك ومواعيدك وإشارات صحتك. خذ ما تحتاجه وارجع متى شئت.",
        assistantTagline:
          "يمكن لمساعد Polaris تلخيص المستندات وشرح تغييرات المختبر وصياغة نقاط للحديث في موعدك القادم.",
        metricLabels: {
          pendingDocuments: "عناصر بانتظار المراجعة",
          upcomingEvents: "مواعيد مجدولة",
          assistantStatus: "حالة تحليل الإرشادات",
          totalDocuments: "مستندات منظّمة",
          careTeam: "أشخاص في دائرة رعايتك",
          biomarkers: "إشارات صحة مُتتبعة",
          assistantResponses: "إجابات الذكاء الاصطناعي هذا الأسبوع",
        },
        aiSummaryCallToActions: [
          "راجع المستندات الأخيرة",
          "تحقق من إشارات صحتك",
          "سجّل كيف تشعر",
        ],
        encouragement:
          "التقدم ليس خطًا مستقيمًا. يُبقي Polaris الأمور منظمة لتتمكن من التركيز على الراحة عندما تحتاج.",
      },
      reminderContent: {
        title: "ابقَ على المسار بلطف",
        description:
          "اضبط الإيقاع والقنوات التي تشعر بالدعم—ملخصات بريدية وتنبيهات SMS أو تسجيلات داخل التطبيق.",
        cadenceLabels: {
          daily: "تسجيل يومي",
          weekly: "ملخص أسبوعي",
          monthly: "نظرة شهرية",
        },
        channelDescriptions: {
          email:
            "تجمع تذكيرات البريد الإلكتروني المستندات الجديدة والمواعيد القادمة وأبرز نتائج المختبر.",
          sms: "تصل تنبيهات SMS بلطف عندما تكون بعيدًا عن الكمبيوتر.",
          push: "تظهر إشعارات الدفع عند تسجيل الدخول إلى تطبيق الويب.",
        },
        previewHeading: "مثال تذكير",
        previewBody:
          "صباح الخير! نتيجة مختبر جديدة جاهزة للمراجعة. غدًا الساعة 2:30 مساءً: متابعة أورام في North Clinic. اضغط لفتح مستنداتك في Polaris.",
      },
    },
  },
  dashboard: {
    molecularTumorBoard: {
      breadcrumb: "مساعدة تقرير الجينوم",
      pageTitle: "مساعدة تقرير الجينوم",
      mobileSummary: {
        text: "احصل على ملخص أوضح لتقارير علم الأمراض والجينوم لمساعدتك في الاستعداد لزيارتك القادمة.",
        nextStep: "إنشاء تقرير",
      },
      title: "مساعدة تقرير الجينوم",
      description:
        "احصل على ملخص أوضح لتقارير علم الأمراض والجينوم لديك. استخدمه عند مراجعة النتائج أو تحضير أسئلة لفريق الرعاية.",
      printHeader: {
        title: "تقرير لجنة الأورام الجزيئية من Polaris",
        subtitle: "تفسير أورام دقيق لعلم الأمراض والجينوم",
      },
      actions: {
        generate: "إنشاء تقرير",
        refresh: "تحديث الحالة",
        openDocuments: "فتح المستندات",
        recheckSources: "إعادة التحقق من التقارير",
        creditCost: "يستهلك {credits} رصيدًا لكل تقرير.",
        copy: "نسخ التقرير",
        retry: "إعادة محاولة الإنشاء",
        print: "طباعة التقرير",
      },
      requirements: {
        pathology: "تقرير علم الأمراض",
        genomics: "تقرير جيني/طفرة",
        found: "موجود",
        missing: "مفقود",
        updatedLabel: "تم التحديث",
        missingPathology:
          'حمّل تقرير علم الأمراض (أو سمِّ نوع المستند بـ "pathology").',
        missingGenomics:
          'حمّل تقرير الجينات/الطفرات (أو سمِّ نوع المستند بـ "genomic" أو "mutation" أو "NGS").',
        hint: 'نصيحة: إذا كانت التقارير مرفوعة لكن غير مكتشفة، عدّل نوع المستند في مركز المستندات لإضافة "pathology" و"genomic".',
      },
      sections: {
        executive: "الملخص السريري التنفيذي",
        variants: "تحليل المتغيرات والأهمية البيولوجية",
        pathway: "تحليل المسارات",
        therapeutic: "الآثار العلاجية",
        immunotherapy: "تقييم العلاج المناعي",
        cellTherapy: "تقييم العلاج الخلوي",
        hereditary: "مخاطر السرطان الوراثي",
        references: "المراجع",
        patientBottomLine: "الخلاصة بلغة بسيطة",
        caseFacts: "ما قرأناه في تقاريرك (حقائق فقط)",
        keyTakeaways: "أهم النقاط (ما يهم الآن)",
        variantInterpretation: "تفسير متغير-بمتغير (لكل تغير)",
        trials: "التجارب السريرية",
        nextSteps: "الخطوات التالية المقترحة + أسئلة لفريق الرعاية",
        uncertainty: "بيانات ناقصة / عدم يقين",
      },
      sectionsShort: {
        executive: "ملخص",
        variants: "متغيرات",
        pathway: "مسارات",
        therapeutic: "علاج",
        immunotherapy: "مناعي",
        cellTherapy: "خلوي",
        hereditary: "وراثي",
        references: "مراجع",
        patientBottomLine: "الخلاصة",
        caseFacts: "حقائق",
        keyTakeaways: "نقاط",
        variantInterpretation: "تفاصيل",
        trials: "تجارب",
        nextSteps: "التالي",
        uncertainty: "عدم اليقين",
      },
      patientOverview: {
        backToOverview: "العودة إلى النظرة العامة",
        disclaimerTitle: "مهم",
        disclaimerDescription:
          "هذا التقرير معلوماتي وقد يكون غير مكتمل. يرجى تأكيد التفاصيل في تقاريرك الأصلية ومناقشتها مع فريق الرعاية.",
        summaryTitle: "بعبارات بسيطة",
        summaryDescription:
          "ملخص قصير استنادًا إلى تقارير علم الأمراض وتقارير الجينوم لديك.",
        summaryEmpty:
          "لم نعثر على قسم ملخص قصير في هذا التقرير. افتح التقرير الكامل لمراجعة التفاصيل.",
        factsTitle: "ما قرأناه في تقاريرك",
        factsDescription:
          "نتائج مستخرجة مباشرة من نص تقارير علم الأمراض/الجينوم المرفوعة.",
        factsEmpty:
          "لم يتم العثور على قسم حقائق فقط بشكل صريح. افتح التقرير الكامل لمراجعة التفاصيل.",
        keyTakeawaysTitle: "ما يهم أكثر الآن",
        keyTakeawaysDescription:
          "نتائج عالية التأثير لمناقشتها في زيارتك القادمة.",
        keyTakeawaysEmpty:
          "لم يتم العثور على قسم أهم النقاط. افتح التقرير الكامل لمراجعة التفاصيل.",
        variantsTitle: "أهم التغيرات الجينية المذكورة",
        variantsDescription:
          "إذا بدا شيء غير صحيح، فاعتمد على تقرير الجينوم الأصلي (قد يحتوي OCR على أخطاء).",
        variantsEmpty:
          "افتح التقرير الكامل لرؤية تفصيل الجينات/المتغيرات بالكامل.",
        openVariantDetails: "افتح تفاصيل الجينات/المتغيرات",
        nextStepsTitle: "ما الذي ينبغي فعله بعد ذلك",
        nextStepsDescription:
          "بعض الأفكار لمساعدتك على استخدام هذا التقرير بأمان.",
        nextSteps: [
          "اصطحب هذا التقرير إلى موعدك القادم (أو شاركه مع دائرة الدعم الخاصة بك).",
          "اسأل عن التغيرات الجينية الأكثر أهمية الآن، وما إذا كانت أيٌ منها غير مؤكدة.",
          "اسأل عن العلاجات الموجّهة، والعلاج المناعي، والتجارب السريرية التي قد تنطبق على حالتك.",
          "اسأل ما إذا كانت الاستشارة الوراثية موصى بها لك أو لعائلتك.",
        ],
        uncertaintyTitle: "ما هو غير مؤكد أو مفقود",
        uncertaintyDescription: "ثغرات بيانات أو غموض قد يغير التفسير.",
        uncertaintyEmpty:
          "لم يتم العثور على قسم عدم اليقين بشكل صريح. افتح التقرير الكامل لمراجعة التفاصيل.",
        openReferences: "عرض المراجع",
        openClinicalDetails: "عرض التقرير الكامل",
        questionsTitle: "أسئلة لطرحها",
        questionsDescription: "استخدم هذه الأسئلة لتوجيه نقاش مع فريقك.",
        questions: [
          "أي النتائج هي الأكثر أهمية لقرارات علاجي؟",
          "هل توجد أي نتائج غير مؤكدة أو مفقودة بناءً على تقاريري؟",
          "هل تشير أي نتائج إلى علاج موجّه أو تجربة يجب أن أسأل عنها؟",
          "هل من المحتمل أن يفيد العلاج المناعي حالتي، ولماذا؟",
          "هل ينبغي أن أفكر في الاستشارة الوراثية بسبب خطر السرطان الوراثي؟",
        ],
      },
      history: {
        title: "السجل",
        description: "أعد فتح تفسيرات علم الأمراض الجزيئي السابقة.",
        empty: "لا توجد تفسيرات لعلم الأمراض الجزيئي بعد.",
        runLabel: "تشغيل",
        reportReadyLabel: "التقرير جاهز",
        runNumberTemplate: "تشغيل #{id}",
      },
      viewer: {
        title: "تقرير",
        description: "حدّث للحصول على أحدث حالة من التحليل الجزيئي.",
        documentsLabel: "مستندات",
        empty: "اختر تشغيلًا لعرض الحالة والنتائج.",
        emptyDescription:
          "اختر تشغيلًا من السجل أو ابدأ تحليلًا جديدًا لعرض النتائج هنا.",
        runCreated: "تم الإنشاء",
        deepResearchAgent: "لجنة الأورام الجزيئية بالذكاء الاصطناعي",
        processingHint:
          "جارٍ تشغيل التحليل الجزيئي. حدّث بعد قليل للحصول على التقرير.",
        queuedHint: "في قائمة الانتظار. حدّث قريبًا لعرض التقدم.",
        failedHint:
          "فشلت مهمة التحليل. يمكنك إعادة التشغيل بعد التحقق من تقاريرك.",
        emptyReportHint: "لا يوجد تقرير متاح بعد. حدّث للتحقق من الاكتمال.",
        references: {
          openSource: "فتح المصدر",
          empty:
            "تعذّر تحليل المراجع المرقمة تلقائيًا. سيتم عرض Markdown الخام للمراجع أدناه.",
        },
      },
      status: {
        queued: "قيد الانتظار",
        processing: "جارٍ البحث",
        completed: "مكتمل",
        failed: "فشل",
      },
      errors: {
        unknown_intent: "إجراء غير معروف.",
        missing_sources: "يرجى تحميل تقرير علم الأمراض وتقرير الجينات/الطفرات.",
        task_id_required: "مطلوب معرف المهمة.",
        payment_required: "أضف أرصدة لإنشاء تقرير.",
        unknown_error: "حدث خطأ غير معروف.",
      },
      toasts: {
        started: "تم بدء تفسير علم الأمراض الجزيئي.",
        refreshed: "تم تحديث الحالة.",
        alreadyLatest: "التقرير الأخير يطابق المدخلات الحالية بالفعل.",
        failed: "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
        paymentRequired:
          "أضف أرصدة لإنشاء تقرير. يستخدم هذا التحليل {credits} رصيدًا.",
        copied: "تم نسخ التقرير إلى الحافظة.",
      },
    },
    title: "الصفحة الرئيسية",
    uploadDocument: "تحميل سجل",
    reviewTimeline: "عرض الخط الزمني",
    inviteSupportTeam: "دعوة شخص",
    getSecondOpinion: "رأي ثانٍ",
    greeting: "مرحباً، {preferredName}!",
    greetingFallback: "مرحبًا!",
    header: {
      assistant: {
        ready: "المساعد جاهز",
        inactive: "المساعد غير نشط",
        lastSessionTemplate: "آخر جلسة {timestamp}",
        promptsTemplate: "الأسئلة {count}",
        promptsThisWeekLabel: "المحفزات هذا الأسبوع",
        repliesTemplate: "الردود {count}",
      },
      careCircle: {
        label: "دائرة الرعاية",
        membersSingular: "{count} شخص في دائرة الرعاية",
        membersPlural: "{count} أشخاص في دائرة الرعاية",
      },
      quickActions: "إجراءات سريعة",
    },
    sidebar: {
      patientHub: "مركز المريض",
      carePlanVersionTemplate: "خطة الرعاية v{version}",
      items: {
        overview: "الرئيسية",
        supportTeam: "دائرة الرعاية",
        documents: "سجلاتي",
        selfReports: "ملاحظات الأعراض",
        todos: "المهام",
        messages: "الرسائل",
        timeline: "الخط الزمني",
        biomarkers: "نتائج المختبر",
        guidelines: "إرشادات الرعاية",
        deepSearch: "بحث",
        molecularTumorBoard: "مساعدة تقرير الجينوم",
        trials: "التجارب السريرية",
        assistant: "المساعد",
        marketplace: "مساهمة في البحث",
        explore: "استكشاف",
      },
    },
    bottomNav: {
      ariaLabel: "شريط التنقل السفلي",
      items: {
        home: "الرئيسية",
        assistant: "المساعد",
        documents: "السجلات",
        todos: "المهام",
        timeline: "الخط الزمني",
        explore: "استكشاف",
        messages: "الرسائل",
        patients: "المرضى",
        more: "المزيد",
      },
    },
    explore: {
      breadcrumb: "استكشاف",
      pageTitle: "استكشاف الأدوات",
      pageDescription:
        "أدوات إضافية يمكنك استخدامها عندما تكون مستعدًا لمزيد من التفاصيل.",
      hisExport: "إدخال سريري لنظام EMR",
      hisExportDescription:
        "أنشئ بيانات سريرية منظمة وملاحظات سردية لأنظمة HIS/EMR.",
      hisExportRequiresGuideline: "شغّل تحليل الإرشادات أولاً لتفعيل هذه الميزة.",
      hisExportGuidelineDate: "استنادًا إلى تحليل الإرشادات بتاريخ {date}",
      patientEducation: "تقرير تثقيف المريض",
      patientEducationDescription:
        "أنشئ تقريرًا بلغة مبسطة يمكن للمريض أخذه معه إلى المنزل.",
      proFeatureCost: "{credits} أرصدة",
      hisExportFields: {
        diagnosis: "التشخيص",
        staging: "التدريج",
        treatmentPlan: "خطة العلاج",
        medications: "الأدوية",
        biomarkers: "المؤشرات الحيوية",
        narrative: "السرد",
      },
      copyToClipboard: "نسخ إلى الحافظة",
      copiedToClipboard: "تم النسخ!",
      downloadPdf: "تنزيل PDF",
      openTool: "فتح",
      runAll: {
        title: "تشغيل جميع التحليلات",
        description:
          "ابدأ تحليلات الإرشادات، والرأي الثاني، والتجارب، والتحليلات الجزيئية معًا.",
        button: "تشغيل الكل",
        running: "جاري البدء...",
        earlierSnapshot:
          "تستند هذه النتائج إلى لقطة سابقة لبيانات المريض. ابدأ تحليلاً جديدًا لتضمين السجلات الأحدث.",
        toasts: {
          started: "بدأت جميع التحليلات.",
          partialFailureTemplate: "بدأت مع وجود مشكلات. فشل بدء: {tools}.",
          allFailedTemplate: "تعذر بدء التحليلات. فشل بدء: {tools}.",
          noRecommendations:
            "لا توجد توصيات إرشادية جاهزة بعد. يرجى المحاولة مرة أخرى.",
          paymentRequired: "لا توجد أرصدة كافية لتشغيل جميع التحليلات.",
          failed: "تعذر تشغيل جميع التحليلات في الوقت الحالي.",
        },
      },
      tools: {
        guidelines: {
          description:
            "قارن سجلاتك بإرشادات الرعاية واحصل على أسئلة لطرحها على طبيبك.",
        },
        secondOpinion: {
          description: "مراجعة منظمة تُبرز ما يستحق المناقشة مع طبيبك.",
        },
        deepSearch: {
          description: "ابحث في الأبحاث الطبية ولخّصها مع الاستشهادات.",
        },
        trials: {
          description: "استكشف التجارب السريرية التي قد تناسب حالتك وتاريخك.",
        },
        molecularTumorBoard: {
          description: "افهم تقارير الجينوم وعلم الأمراض بلغة أوضح وأسهل.",
        },
        selfReports: {
          description: "تتبّع الأعراض والآثار الجانبية وكيف تشعر بمرور الوقت.",
        },
        messages: {
          description: "أرسل رسائل بأمان إلى دائرة الرعاية الخاصة بك.",
        },
        marketplace: {
          description: "ساهم اختياريًا بالبيانات في برامج البحث (بموافقة).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "فريق الدعم",
      recentPatients: "المرضى الأخيرون",
      supportHub: "مركز الدعم",
      proxyPatients: "مرضى وكلاء",
      proxyPatientsCountTemplate: "المرضى الوكلاء ({count})",
      patientsCountTemplate: "أشخاص أدعمهم ({count})",
      items: {
        overview: "الرئيسية",
        myPatients: "أشخاص أدعمهم",
        todos: "المهام",
        messages: "الرسائل",
      },
      roleCard: {
        title: "دور الدعم",
        description:
          "يمكنك عرض السجلات المشتركة وإرسال الرسائل بأمان، حسب الصلاحيات التي يمنحها لك كل شخص.",
      },
    },
    deepSearch: {
      breadcrumb: "البحث المتعمّق",
      pageTitle: "البحث المتعمّق",
      pageDescription:
        "ابحث في الأبحاث الطبية واحصل على ملخص مدعوم بالمصادر بناءً على سؤالك وسجلاتك. استخدمه عندما تحتاج إلى مراجع لمناقشتها مع فريق الرعاية.",
      reportModal: {
        userQuestionLabel: "سؤال المستخدم",
        reportTitle: "تقرير البحث المعمّق من Polaris",
        reportSubtitle: "بحث معمّق في الأدبيات الطبية مع الاستشهادات",
        clinicalQuestionTitle: "السؤال السريري",
      },
      newSearch: {
        label: "بماذا يمكننا مساعدتك في البحث اليوم؟",
        title: "ابدأ بحثًا جديدًا",
        description: "صِف لنا السؤال الطبي أو القرار العلاجي الذي تود استكشافه.",
        placeholder:
          "مثال: استكشاف العلاجات الموجّهة واستراتيجيات المزج لسرطان الثدي النقيلي ER+/HER2- بعد التقدّم على مثبّطات CDK4/6.",
        button: "ابدأ البحث المتعمّق",
        buttonLoading: "جارٍ بدء البحث…",
        helper:
          "سنقوم بإجراء 3 جولات بحثية متعمقة باستخدام الذكاء الاصطناعي مع الاستعانة ببحث Google: نبدأ بنظرة شاملة، ثم نتعمّق في المسارات الواعدة، وأخيرًا نتحقق عبر دراسات الحالات والتجارب السريرية.",
        suggestionsLabel: "هل تحتاج إلى إلهام؟",
        suggestions: [
          "ما هي أحدث خيارات العلاج لنوع السرطان ومرحلته لدي؟",
          "قارن بين الآثار الجانبية وفعالية بدائل علاجي الحالي.",
          "ماذا تعني نتائج المؤشرات الحيوية الخاصة بي لخيارات علاجي؟",
          "استكشف خيارات العلاج المناعي المتاحة لحالتي.",
        ],
        placeholderTitle: "ابدأ أول بحث عميق لك",
        placeholderDescription:
          "أخبرنا بما تريد البحث عنه وسنقوم بتشغيل سير عمل AI + بحث Google المكون من 3 جولات من أجلك.",
        badges: {
          geminiWithSearch: "AI + بحث Google",
          rounds: "الجولات: 3",
          references: "المراجع: استشهادات نصية + مصادر مُنتقاة",
        },
        toastSuccess:
          "تم وضع البحث المتعمّق في قائمة الانتظار. سنخبرك فور اكتماله.",
        toastError: "تعذّر بدء البحث المتعمّق. يرجى المحاولة مرة أخرى.",
        paymentRequiredToast: "يرجى إضافة رصيد لبدء بحث متعمّق.",
      },
      previousSearches: {
        title: "أبحاثك السابقة",
        description:
          "اختر تقريرًا للاطلاع على النتائج الكاملة وتفاصيل الجولات والمراجع.",
        empty: "لا توجد عمليات بحث سابقة. ابدأ أول بحث متعمّق لك من الأعلى.",
        filterPlaceholder: "تصفية حسب التشخيص أو المؤشر الحيوي أو العلاج",
        clearFilter: "مسح",
        noMatches: "لا توجد عمليات بحث تطابق الفلتر الخاص بك.",
        placeholderTitle: "حدد تقريراً لعرض النتائج",
        placeholderDescription:
          "استخدم اللوحة الموجودة على اليسار لإعادة فتح تقرير أو إنشاء استعلام جديد.",
        viewLatest: "عرض أحدث تقرير",
      },
      errors: {
        queryTooShort: "أخبرنا بما يجب البحث عنه (8 أحرف على الأقل).",
        insufficientData:
          "نحتاج إلى مستند واحد على الأقل أو تقرير ذاتي لتشغيل البحث المتعمّق.",
        unknownAction: "إجراء غير معروف",
        roundSummaryFallback: "تعذر إنشاء ملخص لهذه الجولة.",
      },
      apiErrors: {
        reportIdRequired: "معرّف التقرير مطلوب",
        patientIdRequired: "معرّف المريض مطلوب",
        reportNotFound: "لم يتم العثور على التقرير",
      },
      credits: {
        title: "الرصيد مطلوب",
        description:
          "ليس لديك رصيد كافٍ لإجراء بحث عميق. تكلف كل عملية تحليل {credits} رصيد.",
        available: "{count} رصيد متاح",
        freeTrial:
          "تبقى {runs} عمليات تشغيل مجانية ({credits} رصيد تجريبي مجاني)",
        purchase: "شراء رصيد",
      },
      reportViewer: {
        disclaimer:
          "يعمل البحث المتعمّق حاليًا عبر ثلاث جولات آلية. هذه النتائج للاسترشاد فقط وليست بديلًا عن المشورة الطبية المتخصصة.",
        actions: {
          copy: "نسخ",
          print: "طباعة",
        },
        toasts: {
          copied: "تم نسخ التقرير إلى الحافظة.",
          copyFailed: "تعذر نسخ التقرير.",
        },
        helpers: {
          queued: "تمت إضافة البحث العميق إلى قائمة الانتظار وسيبدأ قريبًا…",
          processing: "جارٍ البحث وتحليل المصادر. قد يستغرق ذلك بضع دقائق…",
          failed: "حدث خطأ أثناء البحث. يرجى المحاولة مرة أخرى.",
          groundingUnavailable:
            "تعذر التحقق من مصادر البحث بعد عدة محاولات. لم يتم استخدام أي رصيد. ابدأ بحثًا جديدًا للمحاولة مرة أخرى.",
          evidenceValidationFailed:
            "تعذر التحقق الآمن من الأدلة البحثية بعد عدة محاولات. لم يتم استخدام أي رصيد. ابدأ بحثًا جديدًا للمحاولة مرة أخرى.",
        },
        emptyTitle: "تقرير البحث المتعمّق",
        emptyDescription: "اختر عملية بحث سابقة لمراجعة نتائجها.",
        emptyHelper:
          "ابدأ بحثًا جديدًا للحصول على تقرير مُخصص يتضمن استشهادات موثقة.",
        headerTitle: "البحث المتعمّق بالذكاء الاصطناعي",
        status: {
          completed: "مكتمل",
          failed: "فشل",
          researching: "جارٍ البحث",
          queued: "قيد الانتظار",
          round1: "الجولة 1: مسح شامل (واسع)",
          round2: "الجولة 2: تعمّق في التفاصيل",
          round3: "الجولة 3: التحقق والتأكيد",
          generating: "جارٍ إعداد التقرير النهائي…",
        },
        progressLabel: "تقدّم الجولات",
        patientContext: {
          title: "سياق المريض",
          description:
            "لمحة عامة والمؤشرات الحيوية التي شاركناها مع خدمة البحث.",
          contextTitle: "لقطة السياق",
          contextEmpty: "لا تتوفر لقطة للسياق.",
          biomarkerTitle: "ملخّص المؤشرات الحيوية",
          biomarkerEmpty: "لا توجد بيانات للمؤشرات الحيوية.",
        },
        rounds: {
          title: "جولات البحث",
          description:
            "كل جولة تبني على ما قبلها للوصول إلى أدلة ذات جودة أعلى.",
          awaitingFirst: "بانتظار نتائج الجولة الأولى…",
          queuedTemplate: "لا تزال {count} جولة في قائمة الانتظار.",
          badgeTemplate: "الجولة {n}",
          inProgress: "قيد التنفيذ",
          toggleDetails: "إظهار/إخفاء تفاصيل الجولة",
          queryPrefix: "الاستعلام:",
          keyFindings: "أهم النتائج",
          recommendationsTitle: "الخطوات التالية المقترحة",
        },
        mainReport: {
          title: "التقرير الرئيسي",
          description: "",
          pending: "سيظهر التقرير النهائي هنا بمجرد اكتمال جميع الجولات.",
        },
        references: {
          title: "المراجع",
          description:
            "الاستشهادات الواردة في النص تتطابق مع قائمة المصادر أدناه.",
        },
        tabs: {
          answer: "الإجابة",
          sources: "المصادر",
          details: "التفاصيل",
        },
        answer: {
          keySourcesTitle: "مصادر رئيسية",
          keySourcesDescription: "بعض المصادر التي تدعم هذا الملخص.",
          viewAllSources: "عرض جميع المصادر",
        },
        details: {
          technicalTitle: "تفاصيل تقنية",
          technicalDescription:
            "المخرجات الخام من كل جولة بحث (قد تكون طويلة).",
          showTechnicalDetails: "إظهار التفاصيل التقنية",
          hideTechnicalDetails: "إخفاء التفاصيل التقنية",
        },
      },
      reportCard: {
        status: {
          queued: "قيد الانتظار",
          processing: "جارٍ المعالجة",
          completed: "مكتمل",
          failed: "فشل",
        },
        inProgress: "قيد التنفيذ",
        citationsLabel: "استشهادات",
        readyLabel: "التقرير جاهز",
        roundProgressTemplate: "تقدّم الجولات {done} / {total}",
      },
      citations: {
        empty: "ستظهر الاستشهادات هنا بمجرد اكتمال جولة واحدة على الأقل.",
        viewSource: "عرض المصدر",
        publishedPrefix: "نُشر في: ",
        accessedPrefix: "تم الاطلاع في: ",
      },
      mobileSummary: {
        text: "ابحث في الأبحاث الطبية واحصل على ملخصات مدعومة بالمصادر بناءً على سجلاتك الصحية.",
        nextStep: "بدء بحث جديد",
      },
    },
    overview: {
      title: "صفحتك الرئيسية",
      breadcrumb: "نظرة عامة",
      welcomeBack: "أهلاً بك مجددًا",
      healthSummary: "إليك نظرة سريعة على حالتك الصحية.",
      mobileSummary: {
        ...patientOverviewMobileSummaryFallback,
        withTasks: "لديك {count} مهام معلّقة للمراجعة.",
        withDocuments: "يتم الآن معالجة أحدث سجلاتك.",
        allClear:
          "كل شيء يبدو جيدًا. تحقق من المخطط الزمني للاطلاع على التحديثات.",
        nextStep: "عرض التفاصيل",
      },
      nextSteps: {
        firstTimeTitle: "ابدأ من هنا",
        firstTimeDescription:
          "ارفع سجلك الأول وسنقوم بتنظيم التفاصيل الأساسية لك.",
        title: "الخطوات التالية",
        description: "قائمة قصيرة لمساعدتك على الشعور بمزيد من التنظيم.",
        allSetTitle: "تم الإعداد",
        allSetDescription: "اختر ما ترغب في فعله بعد ذلك.",
        progressTemplate: "تم إنجاز {completed} من {total}",
        addTask: "أضف مهمة",
        steps: {
          upload: "ارفع سجلًا",
          invite: "ادعُ شخصًا إلى دائرة الرعاية",
          tasksOrNotes: "أضف مهمة أو ملاحظة أعراض",
        },
      },
      pendingReviews: "المهام القادمة",
      document: "مستند",
      documents: "مستندات",
      upcomingEvents: "الأحداث القادمة",
      none: "لا يوجد",
      assistantStatus: "حالة تحليل الإرشادات",
      ready: "جاهز",
      wakingUp: "يستعد للعمل",
      totalDocuments: "إجمالي المستندات",
      timelineEventsTracked: "أحداث مسجلة في الخط الزمني",
      biomarkersTracked: "مؤشرات حيوية يتم تتبعها",
      selfReportsThisWeek: "ملاحظاتك هذا الأسبوع",
      latestDocuments: "أحدث المستندات",
      latestDocumentsDescription: "آخر ما تم رفعه من ملفات وحالتها الحالية.",
      buildYourHealthRecord: "ابنِ سجلك الطبي الشامل",
      buildYourHealthRecordDescription:
        "ابدأ برفع أول ملف طبي لك. سيقوم Polaris بتنظيمه، استخراج الملخصات، وإضافته لخطك الزمني تلقائيًا.",
      uploadDocumentAction: "رفع مستند",
      autoExtractTip:
        "يستخرج Polaris التشخيصات والأدوية والمؤشرات الحيوية تلقائيًا لتظهر في لوحتك خلال ثوانٍ.",
      untitledDocument: "مستند بدون عنوان",
      uploaded: "تم الرفع",
      recentTimelineEvents: "آخر أحداث الخط الزمني",
      recentTimelineEventsDescription:
        "أهم المحطات والأنشطة في رحلتك العلاجية.",
      timelineStartsHere: "من هنا تبدأ رحلتك",
      timelineStartsHereDescription:
        "بمجرد إضافة المستندات، ستظهر المحطات الرئيسية تلقائيًا. ويمكنك دائمًا إضافة أحداثك الخاصة كالمواعيد والعلاجات.",
      openTimeline: "فتح الخط الزمني",
      visitBrief: "هل تستعد لزيارة الطبيب؟",
      visitBriefDescription:
        "سجل موعدًا جديدًا في الخط الزمني، وسنجهز لك ملخصًا شاملًا يمكنك طباعته ومناقشته بثقة.",
      createTimelineEntry: "إضافة حدث للخط الزمني",
      biomarkerHighlights: "أهم القراءات الحيوية",
      biomarkerHighlightsDescription:
        "أحدث نتائج المختبر ورؤى الذكاء الاصطناعي حولها.",
      trackedBiomarker: "مؤشر يتم تتبعه",
      trackedBiomarkers: "مؤشرات يتم تتبعها",
      flaggedValue: "قيمة تستدعي الانتباه",
      flaggedValues: "قيم تستدعي الانتباه",
      trackFirstBiomarker: "تتبع أول مؤشر حيوي",
      trackFirstBiomarkerDescription:
        "سجل نتيجة تحليل حديثة لتبدأ بتتبع الاتجاهات والحصول على تنبيهات ذكية حول أي تغييرات مهمة.",
      logBiomarker: "تسجيل قراءة جديدة",
      baselineLabsTip:
        "أضف نتائج المختبر من آخر 90 يومًا — وسينبهك Polaris فورًا لأي قيم خارج النطاق الطبيعي.",
      observed: "تاريخ الفحص",
      range: "المعدل الطبيعي",
      selfReportedNotes: "ملاحظاتك الشخصية",
      selfReportedNotesDescription: "آخر ما سجلته من أعراض وملاحظات.",
      entryLogged: "تم التسجيل",
      entriesLogged: "تم التسجيل",
      categoryTracked: "فئة",
      categoriesTracked: "فئات",
      highSeverityNote: "ملاحظة هامة",
      highSeverityNotes: "ملاحظات هامة",
      captureHowYouFeel: "كيف تشعر اليوم؟",
      captureHowYouFeelDescription:
        "ملاحظاتك اليومية تساعد فريقك الطبي على فهم ما يناسبك. ابدأ بتسجيل عرض، مزاج، أو أثر جانبي لدواء.",
      addSelfReport: "إضافة ملاحظة",
      sharingPatternTip:
        "هل تشارك نمطًا معينًا مع فريقك؟ ضع علامة على ملاحظتك ليتم إحاطتهم بها.",
      symptom: "العَرَض:",
      unableToLoadDashboard: "تعذر تحميل الصفحة الرئيسية",
      unableToLoadDashboardDescription:
        "يرجى تحديث الصفحة أو المحاولة مرة أخرى بعد قليل.",
      workflowIllustrations: {
        title: "كيف يساعدك Polaris؟",
        description:
          "نحول ملفاتك الطبية المتفرقة إلى سجل منظم، لوحة مؤشرات واضحة، وإرشادات سريرية في 3 خطوات.",
        cta: "ابدأ الآن",
        steps: {
          uploadRecords: {
            title: "ارفع ملفاتك",
            description:
              "ارفع صور الأشعة، التقارير الطبية، ونتائج المختبر. وسيتولى Polaris تنظيم كل شيء واستخراج المعلومات الهامة تلقائيًا.",
            badge: "المستندات",
          },
          seeTimeline: {
            title: "تابع خطك الزمني",
            description:
              "يغذي كل مستند خطك الزمني، موضحًا المحطات الهامة وتطور المؤشرات الحيوية دون الحاجة لجداول معقدة.",
            badge: "الخط الزمني",
          },
          reviewGuidelines: {
            title: "راجع الإرشادات",
            description:
              "قارن خطتك العلاجية بأحدث إرشادات NCCN/ESMO، واعرف الفحوصات الناقصة لتكون مستعدًا لنقاش مثمر مع طبيبك.",
            badge: "الإرشادات",
          },
        },
        advanced: {
          title: "أدوات متقدمة",
          badge: "ميزات احترافية",
          description: "مساعدون لأبحاث أعمق وتخطيط أدق للرعاية.",
          tools: {
            secondOpinion: {
              title: "موجز الرأي الثاني",
              description:
                "حول سجلك في Polaris إلى ملخص احترافي جاهز للطبيب، يبرز أهم المؤشرات والأسئلة المقترحة.",
              tag: "مراجعة الرعاية",
              highlights: ["موجزات الزيارة", "أسئلة للمختصين"],
            },
            deepSearch: {
              title: "مساحة البحث المتعمق",
              description:
                "اطرح أسئلة معقدة عبر ملفاتك وأحدث الأبحاث الطبية، مع توثيق المصدر لكل معلومة.",
              tag: "بحث",
              highlights: ["إجابات موثقة", "حفظ الأفكار"],
            },
            trialMatching: {
              title: "مطابقة التجارب",
              description:
                "امسح فورًا تجارب الطب الدقيق المطابقة لمؤشراتك الحيوية وتشخيصك وموقعك.",
              tag: "خيارات جديدة",
              highlights: ["فلترة الأهلية", "متابعة سهلة"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "منزل فريق مقدمي الرعاية",
      metaTitle: "منزل فريق مقدمي الرعاية",
      nameFallback: "عضو فريق مقدمي الرعاية",
      breadcrumb: "الرئيسية",
      goToQueue: "الذهاب إلى القائمة",
      myPatients: "مرضاي",
      welcomeBack: "أهلاً بك، {name}!",
      supportingPatient: "أنت سند لـ {count} مريض.",
      supportingPatients: "أنت سند لـ {count} مريض.",
      description:
        "مساحتك المخصصة لإدارة الدعوات، متابعة التحديثات، والتواصل الآمن مع من تدعمهم.",
      professionalMembership: {
        title: "العضوية",
        enabledBadge: "مهني",
        disabledBadge: "قياسي",
        enabledDescription:
          "العضوية المهنية مفعلة. يمكنك الوصول إلى مولّد الإدخال السريري HIS/EMR وأدوات تثقيف المرضى من هذه اللوحة.",
        disabledDescription: "العضوية المهنية غير مفعلة لهذا الحساب حتى الآن.",
      },
      uploadLinks: {
        title: "Patient upload link",
        description:
          "Share a one-time link so this patient can upload records without signing in. The link expires within 24 hours.",
        createButton: "Create upload link",
        creating: "Creating…",
        activeBadge: "Active",
        revokedBadge: "Unavailable",
        copyButton: "Copy link",
        revokeButton: "Revoke link",
        revoking: "Revoking…",
        empty: "No upload link has been created for this patient.",
        activeDescription:
          "Anyone with this URL can make one upload submission for this managed patient before the link expires.",
        revokedDescription:
          "This link has expired, was used, or was revoked. Create a new link when uploads are needed again.",
        agreementAcceptedTemplate: "Agreement accepted {date}",
        lastUsedTemplate: "Last used {date}",
        neverUsed: "Not used yet",
        toasts: {
          created: "Upload link is ready.",
          revoked: "Upload link revoked.",
          copied: "Upload link copied.",
          copyFailed: "We couldn't copy the link. Select and copy it manually.",
          failed: "Upload link action failed.",
        },
      },
      professionalTools: {
        title: "الأدوات المهنية",
        badge: "مهني",
        description:
          "شغّل التقارير المخصصة للأطباء لمرضى الوكالة مباشرة من لوحة التحكم.",
        hisExportTitle: "مولّد الإدخال السريري HIS/EMR",
        hisExportDescription:
          "أنشئ مدخلات سريرية منظمة وملاحظات سردية مناسبة للأنظمة الطبية.",
        patientEducationTitle: "تقرير تثقيف المريض",
        patientEducationDescription:
          "أنشئ مواد تثقيفية مبسطة يمكن للمرضى والعائلات اصطحابها معهم.",
        launchTitle: "تشغيله لمريض وكالة",
        launchLabel: "فتح مساحة الاستكشاف لـ {name}",
        patientNameFallback: "مريض وكالة",
        noProxyPatients:
          "أنشئ مريض وكالة لفتح هذه الأدوات داخل مساحة عمل خاصة بالمريض.",
      },
      activePatients: "مرضى تدعمهم حاليًا",
      secureAccess: "وصول آمن",
      pendingInvitations: "دعوات بانتظارك",
      waitingResponse: "بانتظار ردك",
      unreadThreads: "رسائل غير مقروءة",
      newMessages: "رسائل جديدة",
      activePatientsCount: "المرضى الحاليون ({count})",
      secureAccessDescription:
        "لديك صلاحية الوصول الآمن لبيانات المرضى التاليين.",
      readyToSupport: "مستعد للدعم",
      readyToSupportDescription:
        "بمجرد أن يقبل المريض دعوتك للانضمام، سيظهر ملفه هنا لتتمكن من مساندته.",
      pendingInvitationsCount: "دعوات معلقة ({count})",
      acceptInvitations: "اقبل الدعوات لتكون جزءًا فعالًا في رحلتهم العلاجية.",
      allCaughtUp: "أنت على اطلاع تام",
      noPendingInvitations: "لا توجد دعوات جديدة حاليًا.",
      relationship: "صلة القرابة:",
      unreadMessages: "رسائل جديدة",
      upToDate: "مُحدّث",
      joined: "انضم",
      invited: "مدعو",
      viewMessages: "فتح المحادثة",
      manageAccess: "إدارة الصلاحيات",
      invitationPending: "الدعوة قيد الانتظار",
      reviewInvitation: "مراجعة الطلب",
      justNow: "الآن",
      priorityInbox: {
        title: "صندوق الوارد ذو الأولوية",
        description: "عناصر عاجلة تتطلب انتباهك الفوري.",
        viewAll: "عرض القائمة الكاملة",
      },
      upcomingTasks: {
        title: "المهام القادمة",
        description: "المهام المجدولة والمواعيد النهائية لمرضاك.",
        empty: "لا توجد مهام قادمة.",
        dueToday: "مستحق اليوم",
        overdueLabel: "المهام المتأخرة",
      },
      quickActions: {
        openQueue: "فتح القائمة",
        newMessage: "رسالة جديدة",
        viewPatients: "عرض المرضى",
      },

      creditsCard: {
        title: "الأرصدة",
        unavailable: "الأرصدة غير متاحة",
        cta: "شراء الأرصدة",
        analysesRemaining: {
          singular: "تحليل متبقٍ",
          pluralTemplate: "تحليلات متبقية",
        },
        balance: "الرصيد",
        freeTrial: "تجربة مجانية",
        used: "مُستخدم",
        freeTrialProgress: "{remaining} من {total} رصيد مجاني متبقٍ",
      },
      proxy: {
        sectionTitle: "المرضى الوكلاء",
        createButton: "إنشاء مريض وكيل",
        createTitle: "إنشاء مريض وكيل",
        createDescription: "أنشئ حساب مريض تديره نيابة عنهم.",
        creating: "جارٍ الإنشاء…",
        nameLabel: "الاسم الكامل",
        dateOfBirthLabel: "تاريخ الميلاد",
        primaryDiagnosisLabel: "التشخيص الأساسي",
        diagnosisStageLabel: "مرحلة التشخيص",
        namePlaceholder: "الاسم الكامل",
        diagnosisPlaceholder: "مثلاً: سرطان الثدي",
        stagePlaceholder: "مثلاً: المرحلة الثانية",
        emptyState:
          "لا يوجد مرضى وكلاء بعد. أنشئ واحداً لإدارة سجلات المريض نيابة عنهم.",
        managingBanner: "الإدارة نيابة عن {patientName}",
        backToOverview: "العودة إلى النظرة العامة",
        deleteConfirm:
          "هل أنت متأكد من رغبتك في حذف هذا المريض الوكيل؟ لن يكون من الممكن الوصول إلى بياناته بعد الآن.",
        deleteButton: "حذف المريض الوكيل",
        settings: "فتح لوحة التحكم",
        settingsTitle: "إعدادات المريض",
        maxReached: "لقد وصلت إلى الحد الأقصى وهو {max} من المرضى الوكلاء.",
      },
      recentActivity: "النشاط الأخير",
    },
    billing: {
      breadcrumb: "الفوترة",
      pageTitle: "الفوترة والأرصدة",
      pageDescription: "إدارة أرصدتك وعرض سجل المعاملات",
      stripeProduct: {
        name: "أرصدة التحليل",
        descriptionTemplate:
          "أرصدة لخدمات التحليل المدعومة بالذكاء الاصطناعي. {creditsPerAnalysis} رصيدًا = تحليل واحد.",
      },
      apiErrors: {
        paymentNotConfigured: "لم يتم إعداد معالجة الدفع",
        invalidJsonBody: "محتوى JSON غير صالح",
        invalidCreditsTemplate:
          "يجب أن تكون الأرصدة عددًا صحيحًا أكبر من أو يساوي {minCredits}",
        checkoutFailed: "تعذر إنشاء صفحة الدفع",
      },
      balance: {
        title: "رصيد الأرصدة",
        subtitle: "استخدم الأرصدة لتشغيل تحليلات مدعومة بالذكاء الاصطناعي",
        availableLabel: "الأرصدة المتاحة",
        readyToUseTemplate: {
          singular: "1 رصيد جاهز للاستخدام",
          pluralTemplate: "{count} أرصدة جاهزة للاستخدام",
        },
        reservedSuffixTemplate: "، بالإضافة إلى {count} محجوزة للمهام الجارية",
        freeTrialRunsTemplate: {
          singular: "تشغيل تجريبي مجاني واحد متبقٍ",
          pluralTemplate: "{count} تشغيلات تجريبية مجانية متبقية",
        },
        freeTrialCreditsTemplate: {
          singular: "رصيد تجريبي مجاني واحد متاح",
          pluralTemplate: "{count} أرصدة تجريبية مجانية متاحة",
        },
        lifetimePurchased: "إجمالي ما تم شراؤه",
        lifetimeUsed: "إجمالي ما تم استخدامه",
        purchaseCta: "شراء أرصدة",
        compactLabel: {
          singular: "1 رصيد",
          pluralTemplate: "{count} أرصدة",
        },
        freeTrialBadge: {
          singular: "1 رصيد مجاني",
          pluralTemplate: "{count} رصيد مجاني",
        },
        creditDeductedToastTitle: "تم استخدام الرصيد",
        creditDeductedToastMessage: {
          singular: "تم خصم 1 رصيد",
          pluralTemplate: "تم خصم {count} أرصدة",
        },
      },
      paymentRequired: {
        titles: {
          expired: "انتهت الفترة التجريبية المجانية",
          insufficient: "الأرصدة مطلوبة",
        },
        descriptions: {
          expired:
            "لقد استخدمت جميع أرصدة التجربة المجانية. اشترِ أرصدة لمتابعة استخدام {serviceName}.",
          insufficient:
            "لا تملك أرصدة كافية لتشغيل {serviceName}. كل تحليل يكلف {credits} رصيدًا.",
        },
        serviceNameFallback: "هذه الخدمة",
        balanceLabel: {
          singular: "1 رصيد متاح",
          pluralTemplate: "{count} أرصدة متاحة",
        },
        freeTrialRunsLabel: {
          singular: "تشغيل مجاني واحد متبقٍ",
          pluralTemplate: "{count} تشغيلات مجانية متبقية",
        },
        freeTrialCreditsLabel: {
          singular: "رصيد تجريبي مجاني واحد",
          pluralTemplate: "{count} أرصدة تجريبية مجانية",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "شراء أرصدة",
          viewBilling: "عرض الفوترة",
        },
        banner: {
          title: "الأرصدة مطلوبة لتشغيل التحليل",
          purchase: "شراء",
        },
      },
      purchaseDialog: {
        title: "شراء أرصدة",
        descriptionTemplate:
          "{creditsPerAnalysis} رصيد = تحليل واحد. $" +
          "{pricePerCredit} لكل رصيد ($" +
          "{pricePerAnalysis} لكل تحليل).",
        quickSelectLabel: "اختيار سريع",
        popularBadge: "الأكثر شيوعًا",
        analysisCount: {
          singular: "تحليل واحد",
          pluralTemplate: "{count} تحليلات",
        },
        customAmountLabel: "أو أدخل مبلغًا مخصصًا",
        customAmountPlaceholder: "الحد الأدنى {minCredits} رصيد",
        customAmountError:
          "الحد الأدنى للشراء هو {minCredits} رصيد (تحليل واحد)",
        summaryLabel: "{count} رصيد",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "اشترِ {credits} رصيدًا مقابل $" + "{price}",
          processing: "جارٍ المعالجة…",
        },
        stripeNote: "دفع آمن عبر Stripe",
      },
      pricing: {
        title: "الأسعار",
        description: "تسعير بسيط وشفاف لخدمات الذكاء الاصطناعي",
        perCredit: "لكل رصيد",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} رصيد = تحليل واحد ($" +
          "{pricePerAnalysis} لكل تحليل)",
        bullets: {
          cached: "عرض النتائج المخزنة مؤقتًا مجاني دائمًا",
          refund: "استرداد كامل إذا فشل التحليل",
          neverExpire: "الأرصدة لا تنتهي صلاحيتها",
        },
        purchaseCta: "شراء أرصدة",
      },
      transactions: {
        title: "سجل المعاملات",
        description: "أحدث معاملات الأرصدة لديك",
        empty: "لا توجد معاملات بعد",
        headers: {
          date: "التاريخ",
          type: "النوع",
          service: "الخدمة",
          description: "الوصف",
          amount: "القيمة",
        },
        badgeLabels: {
          purchase: "شراء",
          usage: "استخدام",
          freeTrial: "تجربة مجانية",
          refund: "استرداد",
          reservation: "محجوز",
          release: "مُحرَّر",
        },
        serviceLabels: {
          guideline_analysis: "تحليل تفسير الإرشادات",
          guideline_recommendation: "توصية تفسير الإرشادات",
          second_opinion: "رأي ثان",
          deep_search: "بحث متعمّق",
          trial_matcher: "مطابقة التجارب السريرية",
          molecular_tumor_board: "تفسيرات علم الأمراض الجزيئي",
          fallback: "{service}",
          document_ingestion: "رفع ومعالجة المستندات",
        },
      },
    },
    documents: {
      title: "مركز المستندات",
      breadcrumb: "المستندات",
      pageTitle: "ملفك الطبي",
      pageDescription:
        "المكان المركزي لكل سجلاتك الطبية. تابع حالة معالجتها واطلع على الرؤى الذكية التي نستخلصها منها.",
      mobileSummary: {
        text: "حمّل سجلاتك الصحية ونظمها مع ملخصات ذكاء اصطناعي سريعة.",
        nextStep: "تحميل مستند",
      },
      untitledDocument: "مستند بدون عنوان",
      upload: {
        dragDrop: "اسحب وأفلت المستندات هنا، أو ",
        browse: "اختر من جهازك",
        acceptsTemplate: "نقبل ملفات PDF وJPEG وPNG · بحد أقصى {size}MB للملف",
        modes: {
          single: "مستند واحد",
          multipage: "تقرير متعدد الصفحات",
        },
        recoveredReport: {
          title: "تقرير متعدد الصفحات",
          description: "أضف صور الصفحات بالترتيب.",
          addPages: "إضافة صفحات",
          upload: "رفع التقرير المستعاد",
          pageLabelTemplate: "الصفحة {page}",
          removePage: "إزالة الصفحة",
          moveEarlier: "نقل للأمام",
          moveLater: "نقل للخلف",
          minPagesMessage: "أضف صفحتين على الأقل.",
          maxPagesMessage: "حتى 15 صفحة لكل تقرير مستعاد.",
          successTemplate: "تم رفع {file} كتقرير مستعاد واحد.",
        },
        features: {
          triage: {
            title: "فرز ذكي وتلقائي",
            description:
              "نبدأ فورًا في تحليل المستندات واستخراج البيانات الهامة بمجرد رفعها.",
          },
          storage: {
            title: "خصوصية وأمان تام",
            description:
              "تُخزّن الملفات في حاوية Cloudflare المُهيأة. قد تستخدم المعالجة الاختيارية بالذكاء الاصطناعي مزودين مُعلنين فقط عند تفعيلها صراحةً.",
          },
        },
        messages: {
          invalidTypeTemplate: "عذرًا، نوع الملف {file} غير مدعوم.",
          tooLargeTemplate: "حجم الملف {file} أكبر من الحد المسموح ({size}MB).",
          successTemplate: "تم رفع {file} بنجاح.",
          unexpectedResponse: "استجابة غير متوقعة من الخادم.",
          unsupportedFileSignature: "توقيع الملف غير مدعوم.",
          signatureNotRecognised:
            "لم يتم التعرّف على توقيع الملف. يرجى رفع ملف PDF أو JPEG أو PNG.",
          mimeMismatchWarningTemplate:
            "تم اكتشاف محتوى {detectedMime} رغم أن الملف مُعلن كـ {declaredMime}.",
          uploadFailed: "تعذر رفع الملف. يرجى المحاولة مرة أخرى.",
          uploadQueuedForRetry:
            "تم رفع المستند، لكن لم نتمكن من بدء المعالجة بعد. سنعيد المحاولة تلقائيًا.",
          unreachable: "لا يمكن الاتصال بالخادم حاليًا.",
          documentFileRequired: "ملف المستند مطلوب.",
          onlyPatientsCanUploadDocuments: "يمكن للمرضى فقط رفع المستندات.",
          processingStarted: "تم رفع المستند. بدأت المعالجة.",
          duplicate: {
            alreadyUploadedToast: "تم رفع هذا الملف مسبقًا.",
            alreadyUploadedInline: "تم رفعه مسبقًا.",
            viewDocument: "عرض المستند",
          },
          paymentRequiredToast: "أضف رصيداً لرفع المستندات ومعالجتها.",
        },
      },
      detail: {
        metaTitle: "مستند",
        metaTitleDocument: "المستندات",
        breadcrumb: "المستندات",
        breadcrumbDocument: "تفاصيل المستند",
        backToDocuments: "العودة إلى المستندات",
        document: "مستند",
        documentDetail: "تفاصيل المستند",
        uploaded: "تاريخ الرفع",
        source: "المصدر",
        notSummarized:
          "لم يتم تلخيص المستند بعد. حاول إعادة المعالجة لإنشاء ملخص نصي.",
        tokensProcessed: "{count} رمز تمت معالجته",
        highlightedFindings: "نتائج بارزة",
        fullText: "النص الكامل",
        clinicalNotes: "ملاحظات سريرية",
        original: "الملف الأصلي",
        inlineViewer: "عارض المستندات",
        structuredTextNotAvailable:
          "النص المنظم غير متوفر بعد. يرجى إعادة المعالجة بمجرد اكتمال التعرف الضوئي على الحروف.",
        reviewTab: "المراجعة",
        reviewInstructions:
          "قم بتحرير ملخص Markdown أدناه. أي تغييرات ستستبدل المخرجات التلقائية من الذكاء الاصطناعي.",
        reviewPlaceholder:
          "أضف نسخة Markdown منسقة وسهلة القراءة للمريض والمساعد.",
        tabs: {
          summary: "الملخص",
          fullText: "النص الكامل",
          original: "الأصل",
          review: "المراجعة",
        },
        validation: {
          addMarkdownBeforeSave: "أضف محتوى Markdown قبل الحفظ.",
          addMarkdownBeforeReview: "أضف محتوى Markdown قبل تأكيد المراجعة.",
        },
        updatedTemplate: "آخر تحديث {relative}",
        actionMessages: {
          missingDocumentReference: "مرجع المستند مفقود.",
          retryQueued: "تمت إضافة إعادة المحاولة إلى قائمة الانتظار.",
          invalidPriority: "أولوية غير صالحة.",
          priorityUpdatedTemplate: "تم تحديث الأولوية إلى {priority}.",
          priorityAlreadySetTemplate:
            "تم تعيين أولوية المستند بالفعل إلى {priority}.",
          noteRequired: "الملاحظة مطلوبة.",
          annotationAdded: "تمت إضافة الملاحظة.",
          invalidAnnotationPayload: "بيانات التعليق غير صالحة.",
          unsupportedAction: "إجراء غير مدعوم.",
          requestFailed: "فشل الطلب. يرجى المحاولة مرة أخرى.",
          onlyPatientsCanManageDocuments: "يمكن للمرضى فقط إدارة المستندات.",
          documentDetailsUpdated: "تم تحديث تفاصيل المستند.",
          documentRemoved: "تمت إزالة المستند.",
          onlyPatientsCanEditDocuments: "يمكن للمرضى فقط تعديل المستندات.",
          markdownContentRequired: "محتوى Markdown مطلوب.",
          documentMarkdownUpdated: "تم تحديث Markdown للمستند.",
          onlyPatientsCanReprocessDocuments:
            "يمكن للمرضى فقط إعادة معالجة المستندات.",
          documentReprocessingRequested: "تم طلب إعادة معالجة المستند.",
          documentNotFound: "لم يتم العثور على المستند.",
          documentDataUnavailable: "بيانات المستند غير متاحة.",
          documentQueueNotConfigured:
            "لم يتم تكوين قائمة انتظار المستندات. يرجى الاتصال بالدعم.",
          documentTypeCannotBeReprocessedAutomatically:
            "لا يمكن إعادة معالجة هذا النوع من المستندات تلقائيًا.",
          noMetadataChangesDetected:
            "لم يتم اكتشاف أي تغييرات في البيانات الوصفية.",
          documentNotProcessedYet:
            "لم تتم معالجة المستند بعد. يرجى المحاولة لاحقًا.",
          structuredDataUpdateFailed:
            "تم حفظ تنسيق Markdown، لكن تعذر تحديث البيانات المنظمة. يرجى المحاولة مرة أخرى.",
          unsupportedExportFormat: "تنسيق تصدير غير مدعوم.",
        },
        status: {
          saving: "جارٍ الحفظ…",
          notReviewed: "غير مُراجع",
          reviewedTemplate: "تمت المراجعة {relative}{reviewer}",
          reviewedByCareTeam: " · تمت مراجعته من الفريق الطبي",
        },
        processing: {
          completed: "مكتمل",
          failed: "فشل",
          canceled: "أُلغي",
          manualReview: "مراجعة يدوية",
          queued: "في الانتظار",
          steps: {
            contentIngestion: "إدخال المحتوى…",
            geminiExtraction: "استخراج بالذكاء الاصطناعي…",
            structuredExtraction: "استخراج منظم…",
            entityPersistence: "حفظ الكيانات…",
            processing: "جارٍ المعالجة…",
          },
        },
        markAsReviewed: "تأكيد المراجعة",
        reviewOptionalLabel: "خطوة اختيارية",
        notReviewedYet: "لم تتم المراجعة بعد.",
        reviewStatusNotReviewed: "غير مُراجع",
        reviewedByCareTeam: "تمت مراجعته من الفريق الطبي",
        reprocessWithGemini: "إعادة المعالجة باستخدام الذكاء الاصطناعي",
        reprocessing: "جارٍ إعادة المعالجة…",
        extractionDetails: "تفاصيل الاستخراج",
        extractionModelLabel: "النموذج المستخدم",
        extractionLatencyLabel: "زمن الاستجابة",
        extractionFileSizeLabel: "حجم الملف",
        extractionStrategyLabel: "استراتيجية الاستخراج",
        extractionReviewedLabel: "حالة المراجعة",
        manualReviewLabel: "مراجعة يدوية",
        geminiPdfLabel: "PDF بالذكاء الاصطناعي",
        geminiImageLabel: "صور بالذكاء الاصطناعي",
        downloadOriginal: "تنزيل الملف الأصلي",
        addNotePlaceholder: "أضف ملاحظة…",
        contextOptional: "سياق إضافي (اختياري)",
        useSelectedText: "اقتباس النص المحدد",
        pasteExcerptPlaceholder:
          "الصق جزءًا من النص أو دع Polaris يلتقط التحديد تلقائيًا.",
        maxCharacters: "الحد الأقصى 500 حرف. سيتم حفظ التحديد مع ملاحظتك.",
        saving: "جارٍ الحفظ…",
        saveNote: "حفظ الملاحظة",
        notesAndHighlights: "ملاحظات وإبرازات",
        noAnnotations:
          "لا توجد ملاحظات بعد. سجل أهم النقاط أو الأسئلة لمناقشتها لاحقًا.",
        added: "أُضيفت",
        documentMetadata: "بيانات المستند",
        operationalDetails: "التفاصيل التقنية وسجل التتبع.",
        priority: "الأولوية",
        version: "نسخة {version}",
        uploadedLabel: "تاريخ الرفع",
        checksum: "المجموع الاختباري",
        lastUpdate: "آخر تحديث",
        archived: "مؤرشف",
        downloadOriginalButton: "تنزيل الملف الأصلي",
        openInNewTab: "فتح في تبويب جديد",
        documentDetails: "تعديل التفاصيل",
        titleLabel: "العنوان",
        titlePlaceholder: "مثال: تقرير الرنين المغناطيسي",
        documentTypeLabel: "نوع المستند",
        documentTypePlaceholder: "تحليل مختبر، أشعة، تقرير خروج…",
        saveChanges: "حفظ التغييرات",
        retryIngestion: "إعادة محاولة المعالجة",
        jobStatus: {
          completed: "مكتمل",
          failed: "فشل",
          canceled: "ملغى",
          needsManualReview: "يحتاج مراجعة يدوية",
          queued: "قيد الانتظار",
          processing: "جارٍ المعالجة…",
          contentIngestion: "جارٍ استيعاب المحتوى…",
          geminiExtraction: "جارٍ استخراج البيانات بالذكاء الاصطناعي…",
          structuredExtraction: "جارٍ تنظيم البيانات…",
          entityPersistence: "جارٍ حفظ الكيانات…",
        },
        requeuing: "إعادة الإرسال للطابور…",
        retryIngestionDescription:
          "يعيد إرسال المستند للمعالجة من جديد. مفيد في حال توقف المعالجة أو حدوث خطأ.",
        returnToStandardPriority: "عودة للأولوية العادية",
        escalateToHighPriority: "تصعيد لأولوية قصوى",
        standardPriorityDescription:
          "الأولوية العادية تضع المستند في طابور المعالجة القياسي.",
        highPriorityDescription:
          "الأولوية القصوى تنقل المستند إلى مسار معالجة سريع.",
        updating: "جارٍ التحديث…",
        dangerZone: "منطقة الخطر",
        dangerZoneDescription:
          "حذف المستند سيؤدي لإزالة جميع الرؤى والبيانات المستخلصة منه.",
        deleteDocument: "حذف المستند",
        deleteDocumentTitle: "هل أنت متأكد من حذف المستند؟",
        deleteDocumentDescription:
          "هذا الإجراء نهائي ولا يمكن التراجع عنه. سيتم حذف الملف الأصلي وكل الملاحظات والرؤى المرتبطة به.",
        cancel: "إلغاء",
        delete: "حذف نهائي",
        deleting: "جارٍ الحذف…",
        aiInsight: "رؤى الذكاء الاصطناعي",
        summariesGenerated: "ملخصات تم إنشاؤها بناءً على محتوى المستند.",
        notProcessed: "لم تتم معالجة هذا المستند بعد.",
        tokensProcessedLabel: "الرموز المعالجة: {count}",
        processingHistory: "سجل المعالجة",
        queueAttempts: "محاولات المعالجة وأي أخطاء مسجلة.",
        noJobs: "لا توجد سجلات معالجة لهذا المستند.",
        queued: "في الانتظار",
        statusLabel: "الحالة",
        attempts: "المحاولات",
        completed: "مكتمل",
        error: "خطأ",
        extractedEntities: "البيانات المستخرجة",
        structuredValues: "القيم المنظمة التي تم استخلاصها.",
        noEntities: "لم يتم استخراج أي بيانات منظمة.",
        type: "النوع",
        value: "القيمة",
        confidence: "الثقة",
        revisionHistory: "سجل التعديلات",
        loggedActions: "الإجراءات والتعديلات التي تمت على هذا المستند.",
        exportAudit: "تصدير السجل (CSV)",
        noRevisions: "لا توجد تعديلات سابقة.",
      },
      list: {
        error: {
          title: "واجهنا مشكلة أثناء تحميل المستندات.",
          retryLabel: "إعادة المحاولة",
        },
        filters: {
          all: "الكل",
          pending: "قيد الانتظار",
          processing: "جارٍ المعالجة",
          manual_review: "قيد المراجعة اليدوية",
          ready: "جاهز",
          failed: "فشل",
          archived: "مؤرشف",
        },
        table: {
          document: "المستند",
          status: "الحالة",
          priority: "الأولوية",
          uploaded: "تاريخ الرفع",
          documentDate: "التاريخ",
          documentDateMissing: "تعيين التاريخ",
          documentDateTooltip: "انقر لتعديل تاريخ المستند",
          documentDateUpdated: "تم تحديث تاريخ المستند.",
          queueStatus: "حالة الطابور",
          summary: "الملخص",
          viewSummaryAriaTemplate: "عرض الملخص لـ {title}",
          aiStatus: "تحليل الذكاء الاصطناعي",
          queueStatusNoJobs: "لا توجد مهام في الطابور",
          queueStatusWaitingTemplate: "بانتظار التحليل منذ {time}",
          queueStatusNotAvailable: "غير متوفر",
          summaryAwaiting: "جارٍ إعداد الملخص الذكي…",
          aiInsight: "رؤى الذكاء الاصطناعي",
          documentUntitled: "مستند بدون عنوان",
          documentUnknownType: "نوع غير معروف",
          mobileViewDetails: "عرض التفاصيل",
          mobileDownload: "تنزيل",
          mobileShowingTemplate: "عرض {count} مستند",
        },
        empty: {
          message: "لا توجد مستندات تطابق اختيارك الحالي. جرب تغيير الفلتر.",
        },
        recoveredReport: {
          pageCountTemplate: "تمت استعادة {count} صفحة",
        },
        rowActions: {
          ariaLabel: "خيارات المستند",
          viewDetails: "عرض التفاصيل",
          downloadOriginal: "تنزيل الملف الأصلي",
          delete: "حذف",
          confirmTitle: "هل تريد حذف المستند؟",
          confirmDescription:
            "سيتم حذف المستند وجميع البيانات المرتبطة به نهائيًا، بما في ذلك الأحداث الزمنية والمؤشرات الحيوية والرؤى والملاحظات. هذا الإجراء لا رجعة فيه.",
          confirmCancel: "إلغاء",
          confirmDelete: "حذف نهائي",
          confirmDeleting: "جارٍ الحذف…",
          toastDeleted: "تم حذف المستند بنجاح.",
        },
        actions: {
          loadMore: "تحميل المزيد من المستندات",
          loadingMore: "جارٍ التحميل…",
        },
      },
    },
    assistant: {
      metaTitle: "مساحة المساعد",
      threadFallbackTitle: "محادثة بلا عنوان",
      sessionFromTemplate: "جلسة بتاريخ {started}",
      actions: {
        missingSessionId: "معرف الجلسة مفقود",
        unsupportedAction: "إجراء غير مدعوم",
      },
      apiErrors: {
        invalidRequestBody: "محتوى الطلب غير صالح",
        missingMessages: "الرسائل مفقودة",
        missingSessionId: "معرّف الجلسة مفقود",
        sessionNotFoundOrArchived: "لم يتم العثور على الجلسة أو تم أرشفتها",
        emptyPrompt: "موجّه فارغ",
        failedToProcessRequest: "تعذر معالجة طلب الدردشة",
      },
      breadcrumb: "المساعد",
      heroTitle: "المساعد الطبي الذكي",
      heroDescription:
        "مساحتك الخاصة للحوار مع ذكاء اصطناعي يفهم حالتك. اسأل، استفسر، واحصل على إجابات دقيقة وفورية.",
      sidebar: {
        title: "المحادثات السابقة",
        description: "يمكنك العودة لأي محادثة سابقة أو بدء موضوع جديد.",
        newChatAria: "محادثة جديدة",
        empty: "لم تبدأ أي محادثات بعد. ابدأ الآن وتحدث مع مساعدك الطبي.",
      },
      header: {
        newConversation: "محادثة جديدة",
        updatedAgo: "آخر تحديث {distance}",
        readyFirstMessage: "نحن في انتظار رسالتك الأولى…",
        messagesCount: "{count} رسالة",
      },
      input: {
        placeholder:
          "اسأل عن ملخص لحالتك، نصائح للخطوة القادمة، أو شرح لتقرير طبي…",
      },
      toasts: {
        sendFailed: "واجهنا مشكلة في إرسال الرسالة. حاول مرة أخرى.",
        selectConversation: "اختر محادثة لتبدأ الكتابة.",
        waitStreaming: "يرجى الانتظار حتى يكتمل الرد الحالي.",
      },
      stats: {
        online: "متصل الآن",
        idle: "غير نشط",
        prompts: "أسئلتك",
        responses: "الردود",
        thisWeek: "هذا الأسبوع",
        flagged: "تنبيهات",
        biomarkers: "مؤشرات حيوية",
        latestDoc: "أحدث ملف:",
        untitled: "بدون عنوان",
        nextEvent: "الموعد القادم:",
        onDate: "بتاريخ",
      },
      empty: {
        title: "كيف يمكنني مساعدتك اليوم؟",
        description:
          "أنا هنا لمساعدتك في فهم ملفاتك الطبية، التحضير لمواعيدك، أو تلخيص حالتك الصحية لتشاركها مع عائلتك وطبيبك.",
        features: {
          documentAnalysis: "تحليل التقارير الطبية",
          visitPreparation: "التحضير لزيارة الطبيب",
          healthSummaries: "تلخيص الحالة الصحية",
          biomarkerInsights: "متابعة المؤشرات الحيوية",
        },
      },
    },
    messages: {
      breadcrumb: "الرسائل",
      pageTitle: "الرسائل الخاصة",
      pageDescriptionPatient:
        "مساحة آمنة للتواصل مع فريق مقدمي الرعاية الخاص بك.",
      pageDescriptionCaregiver: "تواصل مباشر وآمن مع المرضى.",
      threadsTitle: "المحادثات",
      tabs: {
        all: "الكل",
        archived: "المؤرشفة",
      },
      search: {
        placeholder: "البحث في المحادثات…",
        noMatches: "لم يتم العثور على نتائج",
        noConversations: "لا توجد محادثات بعد",
      },
      dateSeparator: {
        today: "اليوم",
        yesterday: "أمس",
      },
      newMessagesDivider: "رسائل جديدة",
      actions: {
        copy: "نسخ النص",
        delete: "حذف الرسالة",
        deleteConfirm: "هل أنت متأكد أنك تريد حذف هذه الرسالة؟",
        messageActions: "إجراءات الرسالة",
      },
      dropdown: {
        viewProfile: "عرض الملف الشخصي",
        archiveThread: "أرشفة المحادثة",
        blockUser: "حظر المستخدم",
      },
      archive: {
        button: "أرشفة",
        unarchive: "إلغاء الأرشفة",
        showArchived: "عرض المؤرشف",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "اقتراب من حد الأحرف",
        attachFile: "إرفاق ملف",
        attachFileComingSoon: "إرفاق ملف (قريبًا)",
      },
      emptyThreads: {
        title: "صندوق الرسائل فارغ",
        descriptionPatient:
          "ادعُ شخصًا لفريق مقدمي الرعاية لتبدأ التواصل معه هنا.",
        descriptionCaregiver:
          "ستظهر المحادثات هنا عندما ينضم إليك مريض أو يرسل لك رسالة.",
      },
      selectThread: {
        title: "اختر محادثة",
        description: "اضغط على اسم من القائمة لفتح المحادثة.",
      },
      threadItem: {
        noMessages: "محادثة جديدة",
      },
      threadEmptyState: {
        title: "ابدأ المحادثة",
        description: "أرسل الرسالة الأولى للبدء.",
      },
      input: {
        label: "نص الرسالة",
        placeholder: "اكتب هنا… (اضغط Cmd/Ctrl + Enter للإرسال)",
        shortcutHint: "اختصار: Cmd/Ctrl + Enter للإرسال",
        sendAria: "إرسال",
      },
      toasts: {
        sent: "تم الإرسال",
        sentLive: "وصلت رسالتك بنجاح",
        sendFailed: "لم نتمكن من إرسال الرسالة",
        deleted: "تم حذف الرسالة",
        archived: "تمت أرشفة المحادثة",
        unarchived: "تم إلغاء أرشفة المحادثة",
        copied: "تم نسخ الرسالة",
      },
      apiErrors: {
        failedToGetThread: "تعذر الحصول على سلسلة الرسائل.",
        failedToGetMessages: "تعذر الحصول على الرسائل.",
        failedToGetThreads: "تعذر الحصول على سلاسل الرسائل.",
        threadIdAndContentRequired: "معرّف السلسلة والمحتوى مطلوبان.",
        contentRequired: "لا يمكن أن تكون الرسالة فارغة.",
        contentTooLong: "الرسالة طويلة جدًا (الحد الأقصى 10,000 حرف).",
        threadIdRequired: "معرّف السلسلة مطلوب.",
        messageIdRequired: "معرّف الرسالة مطلوب.",
        invalidAction: "إجراء غير صالح.",
        failedToSendMessage: "تعذر إرسال الرسالة.",
        failedToMarkRead: "تعذر وضع علامة مقروء.",
        failedToArchiveThread: "تعذر أرشفة السلسلة.",
        failedToDeleteMessage: "تعذر حذف الرسالة.",
      },
      statusLabels: {
        sending: "جارٍ الإرسال",
        sent: "تم الإرسال",
        delivered: "تم التسليم",
        read: "مقروءة",
      },
      statusAriaTemplate: "حالة الرسالة: {status}",
    },
    caregivers: {
      metaTitle: "فريق مقدمي الرعاية",
      breadcrumb: "فريق مقدمي الرعاية",
      patientNameFallback: "المريض",
      actions: {
        inviteErrorRole: "يمكن للمرضى فقط دعوة أعضاء فريق مقدمي الرعاية.",
        emailRequired: "البريد الإلكتروني مطلوب.",
        maxInvitesError:
          "لقد وصلت إلى الحد الأقصى للدعوات المعلقة (10). يرجى الانتظار حتى يتم قبول الدعوات الحالية أو إلغاؤها قبل إرسال المزيد.",
        inviteErrorGeneric: "تعذر إرسال الدعوة.",
        invalidRequest: "طلب غير صالح.",
        updateError: "تعذر تحديث أذونات فريق مقدمي الرعاية.",
        revokeError: "تعذر إلغاء الوصول.",
        respondErrorRole: "يمكن للمرضى فقط حل طلبات إدارة الوصول.",
        respondErrorGeneric: "تعذر تحديث طلب الوصول هذا.",
        resendErrorRole: "يمكن للمرضى فقط إعادة إرسال الدعوات.",
        resendErrorGeneric: "تعذر إعادة إرسال الدعوة.",
        unsupportedAction: "إجراء غير مدعوم.",
        successInvite: "تم إرسال الدعوة",
        successAccessRevoked: "تم إلغاء الوصول",
        successPermissionsUpdated: "تم تحديث أذونات فريق مقدمي الرعاية",
        successRequestUpdated: "تم تحديث طلب الوصول.",
        successResend: "تم إعادة إرسال الدعوة بنجاح",
        newRequestToast: "تم استلام طلب إدارة الوصول",
        newRequestDesc: "راجع واستجب أدناه.",
      },
      apiErrors: {
        acceptRoleRequired: "يمكن لأعضاء فريق مقدمي الرعاية فقط قبول الدعوات.",
        relationshipIdRequired: "معرّف العلاقة مطلوب.",
        acceptFailed: "تعذر قبول الدعوة.",
        revokeFailed: "تعذر إلغاء الوصول.",
      },
      pageTitle: "فريق مقدمي الرعاية",
      pageDescriptionTemplate:
        "{name}، هنا يمكنك بناء دائرة دعمك. ادعُ عائلتك وأصدقائك وشاركهم رحلتك الصحية بأمان، مع تحكم كامل فيمن يرى ماذا.",
      invite: {
        title: "دعوة عضو جديد",
        description:
          "أرسل دعوة لأحد المقربين عبر بريده الإلكتروني لينضم إلى فريقك.",
        form: {
          emailLabel: "البريد الإلكتروني",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "صلة القرابة (اختياري)",
          relationshipPlaceholder: "الأم، الزوج، صديق مقرب…",
          sendButton: "إرسال الدعوة",
        },
        validation: {
          alreadyInvited: "هذا الشخص لديه دعوة معلقة بالفعل.",
          alreadyMember: "هذا الشخص بالفعل ضمن فريق مقدمي الرعاية الخاص بك.",
        },
      },
      empty: {
        title: "فريقك بانتظار تكوينه",
        description: "وجود من يدعمك يحدث فرقًا كبيرًا. ابدأ بدعوة شخص تثق به.",
      },
      active: {
        title: "أعضاء نشطون ({count})",
        description: "أشخاص قبلوا الدعوة وهم بجانبك الآن.",
      },
      pending: {
        title: "دعوات مرسلة ({count})",
        description: "بانتظار قبول الدعوة من هؤلاء الأشخاص.",
      },
      revoked: {
        title: "صلاحيات ملغاة ({count})",
        description: "أعضاء لم يعد لديهم إمكانية الوصول لبياناتك.",
      },
      activity: {
        title: "نشاط فريق مقدمي الرعاية",
        emptyMessage: "لم يصل فريق مقدمي الرعاية الخاص بك إلى مساحة عملك بعد.",
      },
      manageRequests: {
        title: "إدارة طلبات الوصول",
        description:
          "يمكن لأعضاء فريق مقدمي الرعاية طلب أذونات على مستوى الإدارة من مساحة عمل الدعم. وافق على هذه الطلبات أو ارفضها أدناه.",
        caregiverNameFallback: "عضو فريق مقدمي الرعاية",
        emailPending: "البريد الإلكتروني معلق",
        pendingReview: "بانتظار المراجعة",
        requestedTemplate: "تم الطلب {time}",
        actions: {
          grant: "منح صلاحية الإدارة",
          deny: "رفض الطلب",
        },
      },
      card: {
        access: {
          canEditTitle: "صلاحية كاملة",
          canEditDescription: "يمكنه الإضافة والتعديل على بياناتك الصحية.",
          viewOnlyTitle: "للمشاهدة فقط",
          viewOnlyDescription: "يمكنه متابعة التحديثات دون إمكانية التعديل.",
          editToggleLabel: "السماح بالتعديل",
          editToggleAriaEnable: "منح صلاحية التعديل لـ {name}",
          editToggleAriaDisable: "إلغاء صلاحية التعديل لـ {name}",
        },
        meta: {
          invited: "أُرسلت الدعوة: {time}",
          accepted: "انضم: {time}",
          revoked: "أُلغي الوصول: {time}",
        },
        invitationExpiry: {
          expiredTemplate: "انتهت صلاحية الدعوة {time}",
          expiresTemplate: "ستنتهي صلاحية الدعوة {time}",
        },
        actions: {
          resendInvitation: "إعادة إرسال الدعوة",
          cancelInvitation: "إلغاء الدعوة",
        },
        dialogs: {
          cancelInvitation: {
            title: "إلغاء الدعوة؟",
            descriptionTemplate:
              "هل أنت متأكد أنك تريد إلغاء الدعوة لـ {name}؟ لن يتمكن من قبول هذه الدعوة بعد الآن.",
            cancel: "الاحتفاظ بالدعوة",
            confirm: "نعم، إلغاء الدعوة",
          },
          revokeAccess: {
            title: "إلغاء الوصول؟",
            descriptionTemplate:
              "هل أنت متأكد أنك تريد إلغاء وصول {name}؟ سيفقد الوصول إلى معلوماتك الصحية فورًا.",
            cancel: "الاحتفاظ بالوصول",
            confirm: "نعم، إلغاء الوصول",
          },
        },
        permissionsSheet: {
          title: "الأذونات",
          viewDetailsAria: "عرض تفاصيل الأذونات",
          descriptionTemplate: "مستوى الوصول: {level}",
          whatTheyCanDo: "ما يمكنه فعله",
          levels: {
            manage: "إدارة",
            view: "عرض فقط",
          },
          items: {
            viewDocuments: {
              label: "عرض المستندات",
              description: "يمكنه عرض المستندات المرفوعة",
            },
            uploadDocuments: {
              label: "رفع المستندات",
              description: "يمكنه رفع مستندات جديدة",
            },
            readMessages: {
              label: "قراءة الرسائل",
              description: "يمكنه عرض سلاسل الرسائل",
            },
            sendMessages: {
              label: "إرسال الرسائل",
              description: "يمكنه إرسال رسائل إليك وإلى فريقك",
            },
            viewTasks: {
              label: "عرض المهام",
              description: "يمكنه رؤية قائمة المهام والواجبات",
            },
            manageTasks: {
              label: "إدارة المهام",
              description: "يمكنه إنشاء المهام وتعديلها وإكمالها",
            },
          },
        },
        revokeButton: "إلغاء الوصول",
        sendingInvitation: "جارٍ الإرسال…",
        pending: "بانتظار القبول",
        status: {
          pending: "معلق",
          accepted: "نشط",
          revoked: "ملغى",
        },
      },
      toasts: {
        inviteSent: "تم إرسال الدعوة بنجاح",
        accessRevoked: "تم إلغاء الوصول",
        permissionsUpdated: "تم تحديث الصلاحيات",
      },
    },
    patients: {
      breadcrumb: "قائمة المرضى",
      pageTitle: "المرضى الذين أدعمهم",
      pageDescriptionTemplate:
        "{name}، إليك قائمة الأشخاص الذين منحوك ثقتهم. يمكنك متابعة حالتهم الصحية والتواصل معهم بشكل آمن من هنا.",
      empty: {
        title: "القائمة فارغة حاليًا",
        description:
          "عندما يرسل لك مريض دعوة للانضمام لفريق دعمه، ستظهر بطاقته هنا.",
      },
      active: {
        title: "الحالات النشطة ({count})",
        description: "يمكنك الآن متابعة ملفاتهم والتواصل معهم.",
      },
      pending: {
        title: "دعوات جديدة ({count})",
        description: "طلبات انضمام بانتظار موافقتك.",
      },
      card: {
        relationshipPrefix: "صلة القرابة: {relationship}",
        status: {
          pending: "بانتظار ردك",
          accepted: "نشط",
          revoked: "غير نشط",
        },
        meta: {
          invited: "تاريخ الدعوة: {time}",
          accepted: "تاريخ الانضمام: {time}",
        },
        actions: {
          message: "تواصل",
          acceptInvitation: "قبول الانضمام",
          viewWorkspace: "عرض مساحة العمل",
        },
        pending: "معلق",
      },
      toasts: {
        invitationAccepted: "تم قبول الدعوة",
      },
    },
    timeline: {
      breadcrumb: "الخط الزمني",
      pageTitle: "رحلتك الصحية",
      pageDescription:
        "قصتك الصحية مرتبة زمنيًا. نحول كل مستند ترفعه إلى حدث مؤرخ، ويمكنك دائمًا إضافة أحداثك الخاصة لتكتمل الصورة.",
      dateRange: {
        all: "منذ البداية",
        last3m: "آخر 3 أشهر",
        last6m: "آخر 6 أشهر",
        last1y: "آخر سنة",
      },
      dateAgo: {
        today: "اليوم",
        daysAgoTemplate: "منذ {count} يومًا",
      },
      moreEventsTemplate: "+{count} أحداث أخرى",
      eventTypes: {
        milestone: "حدث رئيسي",
        document: "مستند جديد",
        biomarker: "نتيجة فحص",
        appointment: "موعد طبي",
        treatment: "جلسة علاج",
        alert: "تنبيه هام",
        medication: "دواء جديد",
        diagnosis: "تشخيص",
        test: "تحليل",
        scan: "أشعة/تصوير",
        consultation: "استشارة طبية",
        surgery: "إجراء جراحي",
      },
      status: {
        completed: "تم",
        pending: "قيد الانتظار",
        cancelled: "ملغى",
        upcoming: "قادم",
      },
      severity: {
        low: "عادي",
        medium: "متوسط",
        high: "هام",
      },
      filters: {
        label: "تصفية الأحداث",
        placeholder: "اختر نوع الحدث",
        allEvents: "عرض الكل",
      },
      views: {
        enhanced: "عرض تفاعلي",
        classic: "قائمة بسيطة",
      },
      showingCount: "عرض {filtered} من إجمالي {total} حدث.",
      actions: {
        print: "طباعة التقرير",
        exportCsv: "تحميل ملف CSV",
      },
      dateUnknown: "تاريخ غير معروف",
      uploadedDateDetailTemplate: "تم التحميل {date}",
      empty:
        "لا توجد أحداث مطابقة لاختيارك. سنقوم بإضافة المزيد تلقائياً مع كل مستند جديد ترفعه.",
      group: {
        unscheduled: "بدون تاريخ محدد",
      },
      event: {
        sourceLinked: "المصدر: مستند مرفق",
      },
      csv: {
        headers: {
          date: "التاريخ",
          type: "النوع",
          title: "العنوان",
          description: "التفاصيل",
          documentId: "رقم المستند",
          status: "الحالة",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "استشارة أولية",
          description: "اللقاء الأول لمناقشة الأعراض والتاريخ الطبي",
        },
        bloodWorkResults: {
          title: "نتائج فحوصات الدم",
          description: "تم الانتهاء من تعداد الدم الكامل ولوحة الأيض",
        },
        mriScan: {
          title: "فحص MRI",
          description: "إجراء تصوير بالرنين المغناطيسي لتقييم تلف المفاصل",
        },
        treatmentPlanStarted: {
          title: "بدء خطة العلاج",
          description: "بدء العلاج الطبيعي ونظام الأدوية",
        },
        progressReview: {
          title: "مراجعة التقدم",
          description: "فحص شهري لمتابعة تقدم العلاج",
        },
        biomarkerUpdate: {
          title: "تحديث المؤشرات الحيوية",
          description: "مؤشرات الالتهاب تُظهر تحسناً",
        },
        medicalDocumentUpload: {
          title: "رفع مستند طبي",
          description: "تم رفع تقرير إحالة من طبيب مختص",
        },
        medicationInteractionAlert: {
          title: "تنبيه: تفاعل دوائي",
          description: "تم اكتشاف تفاعل محتمل بين الأدوية الحالية",
        },
        followUpAppointment: {
          title: "موعد متابعة",
          description: "مراجعة ربع سنوية مع طبيب الرعاية الأولية",
        },
        newPrescription: {
          title: "وصفة جديدة",
          description: "تم تحديث وصفة الدواء",
        },
      },
      mobileSummary: {
        text: "جدول زمني منظم لرحلتك الصحية، يتم تعبئته تلقائياً من سجلاتك.",
        nextStep: "عرض الأحداث الأخيرة",
      },
    },
    selfReports: {
      breadcrumb: "ملاحظاتي",
      pageTitle: "سجلي اليومي",
      pageDescription:
        "مساحتك الخاصة لتدوين ما تشعر به يوميًا من أعراض، تغيرات في المزاج، أو ملاحظات عامة.",
      assistantSummary: {
        empty:
          "لم يتم تسجيل أي تقارير ذاتية بعد. أضف ملاحظة قصيرة ليتمكن المساعد من اكتشاف الأنماط لفريق رعايتك.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " حول {symptom}",
        dateLabelTemplate: " تم تسجيله {date}",
        summaryOneTemplate:
          "آخر تقرير: {category}{severityLabel}{symptomLabel}{dateLabel}. تم تسجيل ملاحظة واحدة إجمالًا.",
        summaryManyTemplate:
          "آخر تقرير: {category}{severityLabel}{symptomLabel}{dateLabel}. تم تسجيل {count} ملاحظات إجمالًا.",
      },
      filter: {
        label: "تصفية الملاحظات",
        placeholder: "اختر الفئة",
        all: "عرض الكل",
      },
      empty:
        "لم تدون أي ملاحظات بعد. ابدأ الآن، فكل معلومة صغيرة تساعدنا ومساعدك الذكي على فهم حالتك بشكل أفضل.",
      list: {
        symptom: "العَرَض: {value}",
        severity: "الشدة: {value}",
      },
      dialog: {
        trigger: "إضافة ملاحظة جديدة",
        title: "تسجيل ملاحظة يومية",
        description:
          "سجل كيف تشعر الآن. هذه التحديثات الصغيرة تساعد فريقك الطبي على متابعة حالتك بين المواعيد.",
        form: {
          categoryLabel: "نوع الملاحظة",
          categoryPlaceholder: "مثال: ألم، تحسن، قلق…",
          categorySuggestionsLabel: "اقتراحات شائعة",
          categorySuggestions: {
            symptom: "عَرَض جسدي",
            mood: "الحالة المزاجية",
            medication: "أخذ الدواء",
            treatment: "جلسة علاج",
            sleep: "جودة النوم",
            energy: "مستوى النشاط",
          },
          recordedLabel: "تاريخ التسجيل",
          symptomLabel: "تفاصيل العَرَض (اختياري)",
          symptomPlaceholder: "صف ما تشعر به…",
          severityLabel: "شدة العَرَض",
          severityPlaceholder: "اختر المستوى",
          severityOptions: {
            none: "لا يوجد",
            mild: "خفيف",
            moderate: "متوسط",
            severe: "شديد",
            critical: "حرج",
          },
          notesLabel: "تفاصيل إضافية",
          notesPlaceholder: "اكتب أي شيء آخر تود مشاركته أو تذكره لاحقًا.",
          saveButton: "حفظ",
          saving: "جارٍ الحفظ…",
          cancel: "تراجع",
        },
        dictation: {
          start: "استخدام الميكروفون",
          startAria: "استخدام الميكروفون لإملاء تقرير ذاتي",
          disclosureTitle: "قبل الوصول إلى الميكروفون",
          disclosureDescription:
            "إذا تابعت، فسيتم بث صوت الميكروفون إلى Google للنسخ المباشر حتى توقف التسجيل أو تغادر هذه الصفحة. لا يخزن Polaris التسجيل الصوتي. لن تتم إضافة أي شيء إلى سجلك الصحي حتى تراجع التقرير الذاتي وتحفظه.",
          disclosureContinue: "المتابعة باستخدام الميكروفون",
          disclosureCancel: "ليس الآن",
          stop: "إيقاف",
          cancel: "إلغاء الإملاء",
          listening:
            "جارٍ الاستماع... تحدث بشكل طبيعي، ثم أوقف التسجيل للمراجعة.",
          useTranscript: "استخدام النص المفرغ",
          drafting: "جارٍ إنشاء مسودة...",
          generated: "تم إنشاؤه من الصوت. راجعه قبل الحفظ.",
          safetyReminder:
            "تشير هذه الملاحظة إلى أعراض عاجلة. اتصل بخدمات الطوارئ أو فريق الرعاية إذا كان الأمر قد يكون حالة طارئة.",
          draftError:
            "تعذر تنظيم الكلام تلقائيًا. تم وضع النص المفرغ في الملاحظات للمراجعة.",
          errors: {
            "microphone-unavailable":
              "تم حظر الوصول إلى الميكروفون أو أنه غير متاح. لا يزال بإمكانك كتابة الملاحظة.",
            "token-unavailable":
              "الإملاء الصوتي غير متاح الآن. لا يزال بإمكانك كتابة الملاحظة.",
            "connection-failed":
              "انقطع اتصال الإملاء الصوتي. يمكنك إعادة المحاولة أو كتابة الملاحظة.",
            "not-supported":
              "هذا المتصفح لا يدعم الإملاء بالميكروفون. لا يزال بإمكانك كتابة الملاحظة.",
          },
        },
      },
      toasts: {
        saved: "تم حفظ ملاحظتك بنجاح.",
        saveError: "واجهنا مشكلة في الحفظ. يرجى المحاولة مجددًا.",
        invalid: "تأكد من ملء الحقول المطلوبة.",
      },
      page: {
        cardTitle: "التقارير الذاتية للمريض",
        cardDescription:
          "عرض الأعراض والحالة المزاجية والتجارب التي أبلغ عنها المريض.",
        viewOnlyTitle: "وصول للعرض فقط",
        viewOnlyDescription:
          "لديك وصول للقراءة فقط لتقارير هذا المريض الذاتية. لا يمكنك إضافة إدخالات جديدة.",
        filterLabel: "الفئة:",
        filterPlaceholder: "تصفية حسب الفئة",
        filterAll: "جميع الفئات",
        countTemplate: "تم العثور على {count} تقرير{s}",
        fallbackTitle: "تقرير ذاتي",
        severityLabel: "شدة {value}",
      },
    },
    trials: {
      resultsExperience: clinicalTrialResultsExperienceFallback,
      breadcrumb: "التجارب السريرية",
      pageTitle: "استكشاف التجارب السريرية",
      pageDescriptionTemplate:
        "استكشف التجارب السريرية التي قد تناسب تشخيصك وتاريخك. استخدمه لإعداد قائمة قصيرة لمناقشتها مع طبيبك.",
      matching: {
        title: "محرك البحث والمطابقة",
        statusLabels: {
          pending: "في الانتظار",
          queued: "في الطابور",
          processing: "جارٍ البحث",
          completed: "مكتمل",
          failed: "فشل",
          idle: "جاهز للبدء",
        },
        descriptions: {
          recently: "مؤخرًا",
          completed: "تم التحديث {time}.",
          failed: "تعذر الإكمال {time}.",
          failedWithError: "حدث خطأ {time}: {error}",
          processing: "نبحث الآن عن أفضل الخيارات، قد يستغرق ذلك دقائق.",
          queued: "طلبك في قائمة الانتظار.",
          idle: "ابدأ البحث للعثور على تجارب تناسب حالتك.",
        },
        progressPhases: {
          waiting: "جارٍ تجهيز طلب المطابقة…",
          searching: "جارٍ البحث في ClinicalTrials.gov عن الدراسات المناسبة…",
          analyzing: "جارٍ تحليل {count} تجربة مقارنةً بملفك…",
          saving: "جارٍ إنهاء النتائج…",
          done: "اكتملت المطابقة.",
          error: "حدث خطأ أثناء المطابقة.",
        },
        matches: {
          singular: "{count} تجربة محفوظة.",
          plural: "{count} تجربة محفوظة.",
          none: "لم يتم حفظ أي تجارب بعد.",
        },
        updatedLabel: "تحديث: {time}",
        assessment: {
          label: "مستوى التحليل",
          descriptionTemplate:
            "سنراجع بعمق أول {limit} تجربة (الحد الأقصى {max}). {hint}",
          selectAria: "مستوى التحليل",
          placeholder: "اختر المستوى",
          optionTemplate: "تحليل {count} تجارب",
          hints: {
            fastest: "فحص سريع (~15 ث).",
            balanced: "فحص متوازن (~45 ث).",
            deeper: "فحص معمق (~دقيقة).",
            thorough: "فحص شامل ودقيق (~دقيقتين).",
          },
        },
        buttons: {
          running: "جارٍ العمل…",
          rerun: "تحديث النتائج",
          start: "بدء البحث",
        },
        advancedSearch: {
          toggleSimple: "بسيط",
          toggleAdvanced: "متقدم",
          title: "بحث متقدم",
          fields: {
            conditionLabel: "الحالة",
            conditionPlaceholder: "مثل: ميلانوما منتشرة",
            locationLabel: "الموقع",
            locationPlaceholder: "المدينة/الولاية/الدولة",
            biomarkersLabel: "المؤشرات الحيوية",
            biomarkersPlaceholder: "مثل: PD-L1 إيجابي، TMB مرتفع، MSI-H",
            mutationsLabel: "الطفرات",
            mutationsPlaceholder: "مثل: KRAS G12C، BRAF V600E",
            keywordsLabel: "الكلمات المفتاحية",
            keywordsPlaceholder: "مصطلحات إضافية، مرادفات، معلومات المرحلة…",
            commaSeparatedHint: "قيم مفصولة بفواصل",
          },
          therapyFocus: {
            label: "تركيز العلاج",
            placeholder: "تلقائي",
            autoRecommended: "تلقائي (موصى به)",
            targeted: "علاج موجه",
            immunotherapy: "العلاج المناعي",
            cell: "العلاج الخلوي",
          },
          strictLocation: {
            ariaLabel: "موقع صارم",
            label: "مطابقة موقع صارمة",
          },
        },
        paymentRequiredToast: "يرجى شحن رصيدك لاستخدام خدمة المطابقة.",
        progressLabel: "تقدم المطابقة",
      },
      empty: {
        title: "نبحث عن الأمل المناسب لك",
        description:
          "بينما يقوم Polaris بفهم ملفك الصحي، سنظهر لك هنا التجارب السريرية التي تتوافق بدقة مع حالتك الفريدة.",
        ctaLabel: "مراجعة المستندات أولاً",
      },
      wizard: {
        eligibility: {
          title: "فحص الأهلية",
          description: "نراجع معايير القبول لكل تجربة مقارنة بملفك الصحي.",
        },
        filters: {
          title: "التصفية والاختيار",
          description: "حدد النتائج حسب الموقع، المرحلة، أو نوع العلاج.",
        },
        share: {
          title: "مشاركة النتائج",
          description: "جهز تقريرًا ملخصًا لتناقشه مع طبيبك المعالج.",
        },
      },
      hero: {
        title: "مكتشف التجارب السريرية",
        descriptionTemplate:
          "{name}، ترتّب هذه النتائج الدراسات حسب الصلة التقريبية بملفك. راجع أسباب الترتيب والمعلومات غير المعروفة وناقش القائمة مع فريقك الطبي.",
      },
      eligibility: {
        headerTitle: "دراسات مرتبة حسب الصلة",
        headerDescriptionTemplate:
          "حلّل Polaris عدد {total} من التجارب ورتّبها باستخدام المعلومات الصحية المتاحة.",
        continueToFilters: "تصفية النتائج",
        labels: {
          location: "الموقع",
          score: "درجة صلة تقريبية",
          matchedCriteria: "تفاصيل الملف المستخدمة",
          noCriteria: "لا توجد شروط محددة",
          nextSteps: "معايير غير معروفة أو معلومات ناقصة",
          nothingOutstanding:
            "لم تُسجّل معايير مجهولة؛ الأهلية لا تزال غير مؤكدة",
          matchedOn: "تاريخ المطابقة: {time}",
        },
        infoTitle: "لا يحدد Polaris أهلية المشاركة في التجربة",
        infoDescription:
          "درجة الصلة مؤشر تقريبي لترتيب الدراسات وفق المعلومات المتاحة، وليست احتمالًا للأهلية. لا يمكن تأكيد الأهلية إلا من موقع التجربة وبالتعاون مع طبيبك بعد مراجعة جميع معايير الإدراج والاستبعاد.",
        badge: {
          recommendation: "توصية Polaris",
          research: "بحث موسع",
        },
        statusUnknown: "غير محدد",
      },
      csvHeaders: {
        nctId: "معرّف NCT",
        title: "العنوان",
        phase: "المرحلة",
        location: "الموقع",
        decision: "القرار",
        rationale: "السبب",
        score: "الدرجة",
      },
      filterBar: {
        country: "البلد",
        decision: "حالة القبول",
        phase: "المرحلة",
        exportSelected: "تصدير ({count})",
        exportCsv: "تصدير CSV",
        exportPdf: "تصدير PDF",
        copySelected: "نسخ ({count})",
        showingTemplate: "{count} تجربة",
        all: "الكل",
        preparing: "جارٍ التجهيز…",
      },
      grouping: {
        targeted: "العلاج الموجه",
        immunotherapy: "العلاج المناعي",
        cell: "العلاج الخلوي",
        other: "تجارب أخرى",
        trialCount: "{count} تجربة",
      },
      card: {
        selectAria: "اختر {title}",
        score: "التوافق {score}",
        recruiting: "تقبل مرضى",
        analysis: "تحليل",
        nctPrefix: "NCT",
        assessNow: "قيّم الآن",
        assessing: "جارٍ التقييم…",
        matchedCriteria: "معايير متطابقة",
        missingInfo: "معلومات ناقصة",
        moreTemplate: "+{count} أخرى",
      },
      actions: {
        shareSummaryError: "يجب اختيار تجربة واحدة على الأقل لإنشاء الملخص.",
        shareSummaryMismatch:
          "التجارب المختارة لم تعد متاحة. يرجى تحديث الصفحة والمحاولة مرة أخرى.",
        shareSummaryBuildError: "تعذر إنشاء الملخص. يرجى المحاولة مرة أخرى.",
        insufficientData:
          "نحتاج إلى مستند واحد على الأقل أو تقرير ذاتي لتشغيل مطابقة التجارب السريرية.",
        cloudflareError: "بيئة العمل غير متاحة حالياً.",
        startMatchingError: "تعذر بدء عملية المطابقة. يرجى المحاولة مرة أخرى.",
        trialIdRequired: "معرف التجربة مطلوب",
        nctIdRequired: "معرف NCT مطلوب",
        trialNotFound: "التجربة غير موجودة",
        assessError: "تعذر تقييم التجربة. يرجى المحاولة مرة أخرى.",
        unsupportedAction: "إجراء غير مدعوم.",
      },
      shareSummary: {
        titleTemplate: "قائمة مختصرة للتجارب السريرية لـ {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "درجة الصلة التقريبية {score}/100",
        statusTemplate: "الحالة: {status}.",
        locationTemplate: "الموقع: {location}.",
        sponsorTemplate: "الجهة الراعية: {sponsor}.",
        matchedTemplate: "تفاصيل الملف المستخدمة: {criteria}.",
        missingTemplate: "معايير غير معروفة أو معلومات ناقصة: {items}.",
        footer:
          "يستخدم Polaris مؤشرًا تقريبيًا لترتيب الدراسات؛ والدرجة ليست احتمالًا للأهلية. يجب أن يؤكد موقع التجربة وطبيبك الأهلية بعد مراجعة جميع المعايير.",
      },
      toasts: {
        assessmentStarted: "بدأ التقييم. ستظهر النتائج قريبًا.",
        matchingStarted:
          "بدأت عملية المطابقة. سنقوم بتحديث النتائج بمجرد جاهزيتها.",
      },
      payment: {
        creditsRequiredTitle: "رصيد غير كافٍ",
        creditsRequiredDesc:
          "لا تملك رصيدًا كافيًا لإجراء المطابقة. تكلفة التحليل {credits} نقطة.",
        availableCredits: "{count} نقطة متاحة",
        freeRunsLeft: "متبقي {runs} محاولة مجانية ({credits} نقاط تجريبية)",
        purchaseButton: "شراء رصيد",
      },
      filters: {
        headerTitle: "تخصيص القائمة",
        subtextTemplate:
          "نعرض {shown} من {total}. حدد ما يهمك لتضمينه في التقرير النهائي.",
        recruitingFocus: "التركيز على {count} تجربة تقبل مرضى جدد حاليًا.",
        recruitingDisabled: "عرض كل الحالات (بما فيها المغلقة).",
        actions: {
          selectAllFiltered: "تحديد الكل",
          clearSelection: "إلغاء التحديد",
          continueToShare: "إنشاء الملخص",
        },
        groups: {
          location: "الموقع الجغرافي",
          decision: "القرار",
          status: "حالة التسجيل",
          all: "الكل",
          recruiting: "تقبل مرضى",
          statusHint: "الأولوية للتجارب المفتوحة للتسجيل.",
        },
        card: {
          sourceRecommendation: "توصية",
          sourceResearch: "بحث",
          statusUnknown: "غير معروف",
          phasePrefix: "مرحلة {phase}",
          remote: "عن بُعد",
          scoreLabel: "توافق {score}",
          lastAssessed: "قُيمت {time}",
          origin: "عبر: {origin}",
          includeInSummary: "إضافة للتقرير",
          selected: "تمت الإضافة",
          addToSummary: "إضافة",
        },
        empty: "لا توجد نتائج بهذا التصنيف. حاول توسيع نطاق البحث.",
      },
      share: {
        headerTitle: "الملخص جاهز",
        headerDescription:
          "قائمة مختصرة بأفضل الخيارات، جاهزة للمشاركة مع طبيبك.",
        actions: {
          back: "عودة",
          preparing: "جارٍ التجهيز…",
          copySummary: "نسخ الملخص ({count})",
        },
        info: {
          title: "أهمية هذا الملخص",
          description:
            "يختصر هذا التقرير ساعات من البحث، ويقدم لطبيبك أهم نقاط التوافق ومعايير الأهلية ليتخذ القرار المناسب بسرعة. يمكنك أيضًا مناقشته مع مساعدك الذكي.",
          openAssistant: "ناقش مع المساعد",
        },
        selectedTrials: "التجارب المختارة",
        adjustFilters: "عدل الفلاتر لإضافة المزيد من الخيارات.",
        summaryPreview: "معاينة",
        readyBadge: "جاهز",
        placeholder: "اختر تجربة واحدة على الأقل لإنشاء الملخص.",
        toasts: {
          copied: "تم نسخ الملخص بنجاح.",
          readyTitle: "الملخص جاهز",
          readyDescription: "يمكنك نسخه الآن.",
          selectAtLeastOne: "يجب اختيار تجربة واحدة على الأقل.",
        },
      },
      detailModal: {
        title: "بطاقة التجربة",
        viewOnCtGov: "عرض المصدر (ClinicalTrials.gov)",
        close: "إغلاق",
        sections: {
          overview: "نظرة عامة",
          eligibility: "شروط الأهلية",
          criteria: "نقاط التطابق",
          missingInfo: "معلومات نحتاجها",
          whyFit: "لماذا قد تناسبك هذه التجربة",
          doubleCheck: "ما يجب التحقق منه",
          participation: "أساسيات المشاركة",
          nextSteps: "الخطوات التالية",
        },
        labels: {
          nctId: "رقم NCT",
          title: "اسم الدراسة",
          status: "الحالة",
          phase: "المرحلة",
          location: "المكان",
          sponsor: "الراعي",
          decision: "تصنيف أنشأه النموذج",
          rationale: "السبب",
          matchLevel: "مستوى التطابق",
          score: "الدرجة",
          scoreValueTemplate: "{score}/100",
          matchedOn: "تاريخ المطابقة",
          source: "المصدر",
          origin: "طريقة البحث",
          none: "-",
          notSpecified: "غير محدد",
          matchedCriteria: "المعايير المطابقة",
          therapyFocus: "محور العلاج",
          therapyFocusUnknown: "لم يتم تحديد محور العلاج",
          needsClarification: "يحتاج توضيحاً",
          matchStrength: "قوة المطابقة",
          matchedUnknown: "توقيت المطابقة غير متاح",
          criteriaMet: "مستوفى",
          criteriaNotMet: "غير مستوفى",
          criteriaUnclear: "غير واضح",
          registryUpdated: "تم تحديث السجل في {date}",
          scoreBreakdown: "تفاصيل الدرجة",
        },
        summary: {
          title: "الملخص",
          description: "حقائق رئيسية لمشاركتها مع مقدمي الرعاية أو الأطباء.",
        },
        buttons: {
          rerun: "إعادة التقييم",
          assessing: "جارٍ التقييم…",
        },
        notes: {
          safety:
            "هذه المعلومات إرشادية. تأكد من الأهلية والتفاصيل اللوجستية مع فريق الرعاية ومنسق التجربة السريرية.",
          focus:
            "نركز على تجارب العلاج الموجّه والعلاج المناعي والعلاج الخلوي أولاً. أعد المطابقة عند توفر سجلات أو مؤشرات حيوية جديدة.",
        },
        fallbacks: {
          rationale: "سيظهر ملخص الأهلية هنا بعد التقييم.",
          noMissing:
            "لم يتم الإبلاغ عن أي ثغرات. يمكن لفريق الرعاية تأكيد الأهلية النهائية.",
        },
        therapyFocus: {
          targeted: "محور العلاج الموجّه",
          immunotherapy: "محور العلاج المناعي",
          cell: "محور العلاج الخلوي",
        },
      },
      mobileSummary: {
        text: "مطابقة متقدمة لتشخيصك وتاريخك الطبي مع التجارب السريرية المفتوحة للتسجيل حالياً.",
        nextStep: "بدء المطابقة",
      },
      printHeader: {
        title: "تصدير التجارب السريرية من Polaris",
        subtitle: "قائمة مختصرة بالتجارب المختارة",
      },
    },
    guidelines: {
      versionTemplate: "الإصدار {version}",
      versionWithDateTemplate: "الإصدار {version} ({date})",
      markdown: {
        executiveSummary: "ملخص تنفيذي",
        diagnosis: "التشخيص",
        oneLineSummary: "ملخص في سطر واحد",
        tnmStaging: "تصنيف مراحل الورم (TNM)",
        molecularProfile: "الملف الجزيئي",
        criticalDataGaps: "فجوات البيانات الحرجة",
        treatmentStrategy: "إستراتيجية العلاج",
        treatmentPaths: "مسارات العلاج",
        suggestedTimeline: "الجدول الزمني المقترح",
        clinicalTrialKeywords: "الكلمات المفتاحية للتجارب السريرية",
        toxicitySafety: "إدارة السمية والسلامة",
        sideEffectMatrix: "مصفوفة الآثار الجانبية",
        prehabilitationPlan: "خطة التأهيل المسبق",
        holisticCare: "الرعاية الشاملة",
        nutritionStrategy: "إستراتيجية التغذية",
        supplementInteractions: "تفاعلات المكملات الغذائية",
        psychosocial: "الدعم النفسي والاجتماعي",
        labels: {
          tumor: "الورم",
          nodes: "العقد",
          metastasis: "النقائل",
          clinicalStage: "المرحلة السريرية",
          stageExplanation: "شرح المرحلة",
          visualImplication: "الدلالة البصرية",
          prognosticImplication: "الدلالة الإنذارية",
          urgency: "الاستعجال",
          mechanism: "الآلية",
          protocol: "البروتوكول",
          contraindications: "تحذيرات موانع الاستعمال",
          estimatedDuration: "المدة المقدرة",
          description: "الوصف",
          phase: "المرحلة",
          keywords: "كلمات مفتاحية",
          acute: "حاد",
          cumulative: "تراكمي",
          longTerm: "طويل الأمد",
          timing: "التوقيت",
          rationale: "الأساس المنطقي",
          dietaryApproach: "النهج الغذائي",
          recommendations: "التوصيات",
          biomarker: "واسم حيوي",
          result: "النتيجة",
          type: "النوع",
          significance: "الأهمية",
          interaction: "التفاعل",
          missingTest: "فحص مفقود",
          heritableRiskAnalysis: "تحليل المخاطر الوراثية",
          familialPattern: "النمط العائلي",
          caregiverGuidance: "توجيهات لمقدم الرعاية",
          context: "السياق",
          doctorDiscussionGuide: "دليل النقاش مع الطبيب",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "ملخص التشخيص",
          },
          tnm: {
            title: "تفصيل تصنيف TNM",
            tumor: "T - الورم",
            visualImplication: "الدلالة البصرية:",
            nodes: "N - العقد اللمفاوية",
            prognosticImplication: "الدلالة الإنذارية:",
            metastasis: "M - النقائل",
            clinicalStage: "مجموعة المرحلة السريرية",
            notAvailable: "معلومات تصنيف TNM غير متوفرة",
            notAvailableDesc:
              "لم يتم العثور على تفاصيل المرحلة في سجلاتك الطبية. يرجى مناقشة ذلك مع طبيب الأورام للحصول على معلومات كاملة عن المرحلة.",
          },
          molecular: {
            title: 'الملف الجزيئي والبيولوجي ("البصمة")',
            understanding: "فهم الواسمات الحيوية:",
            prognosticLabel: "الواسمات الإنذارية:",
            prognosticDesc: "تشير إلى مدى شراسة المرض",
            predictiveLabel: "الواسمات التنبؤية:",
            predictiveDesc: "تشير إلى الأدوية الأكثر فعالية",
            bothLabel: "كلاهما:",
            bothDesc: "واسمات لها قيمة إنذارية وتنبؤية معًا",
          },
          gaps: {
            title: "فجوات بيانات حرجة (يتطلب إجراء)",
            nextSteps: "الخطوات التالية:",
            requestTests:
              "اطلب هذه الفحوصات فورًا من طبيب الأورام. هذه الفحوصات مطلوبة وفق إرشادات NCCN للتخطيط الأمثل للعلاج.",
          },
        },
        doctorQuestions: {
          title: "دليل النقاش مع الطبيب",
          howToUse: {
            title: "كيفية استخدام هذا الدليل:",
            description:
              "هذه الأسئلة مُصمّمة وفقًا لحالتك الطبية لمساعدتك على إجراء نقاش مثمر مع طبيب الأورام. يمكنك نسخها إلى ملاحظاتك أو طباعة هذه الصفحة وإحضارها إلى موعدك.",
          },
          copyAll: "نسخ جميع الأسئلة",
          critical: {
            title: "أسئلة حرجة",
            description:
              "تتناول هذه الأسئلة جوانب عاجلة أو محورية في رعايتك ويجب مناقشتها في أقرب وقت ممكن.",
          },
          important: {
            title: "أسئلة مهمة",
            description:
              "ستساعدك هذه الأسئلة على توضيح قرارات علاجية مهمة وتحسين خطة الرعاية الخاصة بك.",
          },
          helpful: {
            title: "أسئلة مفيدة",
            description:
              "قد تمنحك هذه الأسئلة رؤى إضافية وتساعدك على فهم حالتك وعلاجك بشكل أفضل.",
          },
          noQuestions:
            "لم يتم تحديد أسئلة محددة. يرجى مناقشة خطة علاجك وأي مخاوف مع طبيب الأورام.",
          whyMatters: "لماذا هذا مهم:",
          copied: "تم النسخ!",
          copy: "نسخ",
          toasts: {
            questionCopied: "تم نسخ السؤال إلى الحافظة",
            allCopied: "تم نسخ جميع الأسئلة إلى الحافظة",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "متوافق",
            partiallyCompliant: "متوافق جزئيًا",
            needsOptimization: "يحتاج إلى تحسين",
            criticalGaps: "فجوات حرجة",
          },
          overallAssessment: {
            title: "التقييم العام",
            statusLabel: "حالة التوافق مع NCCN:",
            scoreLabel: "درجة التوافق:",
            scoreVisualization: "تمثيل الدرجة:",
          },
          summary: {
            title: "الملخص التنفيذي",
          },
          insights: {
            title: "محتوى هذا التقرير",
            diagnosis: {
              title: "تشخيص دقيق",
              description: "تصنيف TNM، والملف الجزيئي، وفجوات البيانات المحددة",
            },
            treatment: {
              title: "استراتيجية العلاج",
              description:
                "خيارات علاجية قائمة على الأدلة، وجدول زمني، وتجارب سريرية",
            },
            toxicity: {
              title: "إدارة السمية",
              description:
                "ملفات الآثار الجانبية وخطوات التحضير قبل بدء العلاج",
            },
            holistic: {
              title: "رعاية شاملة",
              description:
                "استراتيجيات التغذية، وتداخلات المكملات، واعتبارات الأسرة",
            },
            questions: {
              title: "أسئلة للطبيب",
              description: "أسئلة مرتبة حسب الأولوية لحالتك",
            },
            trials: {
              title: "التجارب السريرية",
              keyword: "كلمة مفتاحية لمطابقة التجارب",
              keywordSingular: "كلمة مفتاحية لمطابقة التجارب",
              keywordPlural: "كلمات مفتاحية لمطابقة التجارب",
              identified: "تم تحديدها",
            },
          },
          disclaimer: {
            title: "📋 هذا التقرير مُعد لتمكينك",
            description:
              "يهدف هذا التحليل الشامل إلى مساعدتك على فهم تشخيصك وخيارات علاجك بعمق. وهو ليس بديلاً عن المشورة الطبية المتخصصة. ناقش دائمًا محتوى هذا التقرير مع فريق الأورام قبل اتخاذ أي قرارات علاجية.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "مرجح عائلي (وراثي)",
            possiblyFamilial: "محتمل عائلي",
            likelySporadic: "مرجح متفرق (غير وراثي)",
          },
          nutritional: {
            title: "دقة غذائية",
            dietaryApproach: "الاستراتيجية الغذائية:",
            specificRecommendations: "توصيات محددة:",
            supplementInteractions: "تداخلات المكملات:",
            important: "مهم:",
            supplementWarning:
              "قد تتداخل بعض المكملات مع علاجك. راجع هذه القائمة مع طبيب الأورام قبل تناول أي مكملات أو أعشاب أو فيتامينات.",
            notAvailable: "معلومات الاستراتيجية الغذائية غير متوفرة",
            table: {
              supplement: "مكمل",
              interaction: "تداخل",
              recommendation: "توصية",
            },
          },
          psychosocial: {
            title: "اعتبارات نفسية اجتماعية وأسرية",
            heritableRisk: "تحليل الخطر الوراثي:",
            geneticCounseling: "يوصى بالاستشارة الوراثية:",
            geneticCounselingDesc:
              "بناءً على التحليل، قد تستفيد من الاستشارة والفحوصات الوراثية. يساعد ذلك في تحديد متلازمات السرطان الوراثية (مثل متلازمة لينش أو طفرات BRCA) التي قد تؤثر على قرارات العلاج وتوصيات الفحص لأفراد الأسرة.",
            caregiver: "لفريق مقدمي الرعاية الخاص بك:",
          },
        },
        toxicity: {
          matrix: {
            title: "مصفوفة الآثار الجانبية المخصصة",
            understanding: "فهم الآثار الجانبية:",
            acuteLabel: "حادة/فورية:",
            acuteDesc:
              "آثار جانبية تحدث أثناء العلاج أو بعده مباشرة (مثل الغثيان أو تفاعلات التسريب)",
            cumulativeLabel: "تراكمية:",
            cumulativeDesc:
              "آثار جانبية تزداد أو تتراكم مع الوقت مع الجرعات المتكررة (مثل الاعتلال العصبي أو الإرهاق أو فقر الدم)",
            longTermLabel: "طويلة الأمد/كامنة:",
            longTermDesc:
              "آثار جانبية قد تظهر بعد أشهر أو سنوات من العلاج (مثل سمية القلب أو أورام ثانوية)",
            importantNote: "ملاحظة مهمة:",
            importantNoteDesc:
              "تم ربط هذه الآثار الجانبية بالأدوية المحددة في خطة العلاج المقترحة. لا يختبر جميع المرضى جميع الآثار الجانبية. سيراقبك فريقك الطبي عن كثب ويوفر رعاية داعمة لإدارة أي آثار جانبية قد تظهر.",
          },
          prehab: {
            title: "خطة التأهيل المسبق",
            preparing: "الاستعداد للعلاج:",
            preparingDesc:
              "ينبغي اتخاذ هذه الإجراءات قبل بدء العلاج لتقليل المخاطر وتحسين جاهزية جسمك للعلاج. ناقش كل بند مع فريق الرعاية الخاص بك.",
            notAvailable:
              "لم يتم تحديد توصيات تأهيل مسبق محددة في الوقت الحالي.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "شجرة قرار العلاج",
            understanding: "فهم مسارات العلاج:",
            understandingDesc:
              "تقدم إرشادات NCCN عدة أساليب علاجية. كل مسار أدناه يمثل استراتيجية علاجية صحيحة مع اعتبارات مختلفة. ناقش مع طبيب الأورام أي مسار هو الأفضل لحالتك.",
            notAvailable:
              "شجرة قرار العلاج غير متوفرة. يرجى مناقشة خيارات العلاج مع طبيب الأورام.",
          },
          timeline: {
            title: "الجدول الزمني للعلاج",
            phases: "مراحل العلاج:",
            phasesDesc:
              "يعرض هذا الجدول التسلسل المتوقع للرعاية والمدة التقديرية لكل مرحلة. قد تختلف الجداول الفعلية بناءً على استجابتك للعلاج والآثار الجانبية.",
            notAvailable: "الجدول الزمني للعلاج غير متوفر",
          },
          trials: {
            title: "مطابقة التجارب السريرية",
            howToFind: "كيفية العثور على تجارب مناسبة:",
            howToFindDescPrefix: "استخدم هذه الكلمات المفتاحية للبحث في ",
            howToFindDescSuffix:
              "أو اسأل طبيب الأورام عن تجارب تناسب طفراتك المحددة.",
            keywords: "كلمات البحث:",
          },
        },
        utils: {
          priority: {
            critical: "حرج",
            important: "مهم",
            helpful: "مفيد",
            unknown: "أولوية غير معروفة",
          },
          urgency: {
            immediate: "فوري",
            high: "عالي",
            moderate: "متوسط",
            unknown: "إلحاح غير معروف",
          },
          markerType: {
            prognostic: "إنذاري",
            predictive: "تنبؤي",
            both: "كلاهما",
            unknown: "واسم غير معروف",
          },
          biomarkerTable: {
            empty: "لم يتم تحديد واسمات جزيئية",
            biomarker: "واسم حيوي",
            result: "النتيجة",
            significance: "الدلالة السريرية",
          },
          timeline: {
            notAvailable: "الجدول الزمني للعلاج غير متوفر",
          },
          treatmentPath: {
            protocol: "البروتوكول:",
            mechanism: "الآلية:",
            evidence: "مستوى الدليل:",
            contraindications: "تحذيرات موانع الاستعمال",
          },
          sideEffectMatrix: {
            empty: "لا تتوفر معلومات عن الآثار الجانبية",
            drug: "الدواء",
            acute: "حادة (فورية)",
            cumulative: "تراكمية (مع الوقت)",
            longTerm: "طويلة الأمد/كامنة",
          },
          prehab: {
            empty: "لا تتوفر توصيات للتأهيل المسبق",
            timing: "التوقيت:",
          },
        },
      },
      common: {
        unknown: "غير معروف",
      },
      breadcrumb: "الإرشادات السريرية",
      pageTitle: "تحليل الإرشادات السريرية",
      pageDescription:
        "قارن سجلاتك بإرشادات الرعاية القياسية (مثل NCCN) واحصل على أسئلة لطرحها على طبيبك. استخدمه عند التحضير لزيارة أو مراجعة خطتك.",
      empty: {
        title: "مستعدون للبدء",
        description:
          "كلما أضفت المزيد من السجلات الطبية، سيقوم Polaris بمقارنة خطتك العلاجية مع المعايير العالمية المعتمدة ليعطيك صورة أوضح.",
        cta: "رفع مستندات جديدة",
      },
      header: {
        badgePending: "قيد التحليل",
        updated: "آخر تحديث {time}",
        ringAverageLabel: "نسبة التوافق",
        ringAverageCaption: "متوسط التوافق: {avg}/100",
        aligned: "متطابق",
        partial: "تطابق جزئي",
        needsAttention: "يحتاج انتباه",
      },
      howItWorks: {
        title: "كيف يعمل هذا التحليل؟",
        description:
          "نقارن علاجاتك، نتائج فحوصاتك، وخطط المتابعة الموثقة مع المسار السريري المعتمد عالميًا لحالتك. توضح النتائج ما يسير في المسار الصحيح، وما هو غير مكتمل، وما قد يتطلب نقاشًا إضافيًا.",
        badges: {
          nccn: "مرجعية NCCN",
          sourced: "موثق بالمصادر",
          readyToShare: "جاهز للمشاركة",
        },
        actions: {
          askAssistant: "اسأل المساعد",
          askAssistantToastTitle: "المساعد جاهز",
          askAssistantToastDesc:
            "أخبر المساعد عن الإرشاد الذي تريد تفصيله وسيقوم بصياغة نقاط للنقاش.",
          reviewDocuments: "مراجعة المصادر",
          restart: "تحديث التحليل",
          restartPending: "جارٍ التحديث…",
          restartToastTitle: "تم طلب التحديث",
          restartToastDescription:
            "نقوم بإعادة بناء بطاقات التقييم وفقًا لأحدث البيانات. يرجى التحديث بعد قليل.",
          restartToastErrorTitle: "فشل التحديث",
          restartToastErrorDescription:
            "واجهنا مشكلة في تحديث التحليل. حاول مرة أخرى لاحقًا.",
          analyzeToastTitle: "بدأ تحليل تفسير الإرشادات العلاجية",
          analyzeToastDescription:
            "جارٍ إعادة بناء التوافق مع NCCN. قم بالتحديث قريباً للاطلاع على النتائج.",
          analyzeToastErrorTitle: "تعذر بدء التحليل",
          analyzeToastErrorDescription:
            "يرجى المحاولة مرة أخرى أو التواصل مع الدعم.",
        },
      },
      card: {
        alignmentLabel: "مدى التوافق",
        updated: "تحديث: {time}",
        sections: {
          summary: "الخلاصة",
          recommendations: "التوصيات",
          gaps: "نواقص للمعالجة",
          education: "تثقيف صحي",
        },
        statusPending: "قيد الانتظار",
        status: {
          analysisFailed: "تعذر إكمال التحليل",
          initializing: "تجهيز البيانات…",
          loadingContext: "قراءة الملف الصحي…",
          analyzingCompliance: "مقارنة المعايير…",
          pending: "في الانتظار…",
        },
        alignmentScore: "درجة التوافق: {score} / 100",
        noSummary: "لا يوجد ملخص متاح.",
      },
      selection: {
        step1Title: "خطوة 1: اختيار المرجعية",
        step1Description:
          "حدد الإرشاد السريري (NCCN) الذي تريد استخدامه كمعيار للمقارنة.",
        getSuggestions: "اقتراحات ذكية",
        getSuggestionsLoading: "نبحث عن الأنسب…",
        dividerLabel: "أو",
        browseAllLabelTemplate: "تصفح الكل ({count})",
        previousAnalysesTitle: "تحليلات سابقة",
        previousAnalysesAnalyzedTemplate: "أجريت في {time}",
        selectedGuidelineTitle: "الإرشاد المختار",
        changeButtonLabel: "تغيير",
        step2Title: "خطوة 2: بدء التحليل",
        step2DescriptionTemplate:
          "مقارنة خطة الرعاية الحالية مع إرشادات {guideline}.",
        runAnalysis: "▶ ابدأ التحليل",
        runAnalysisLoading: "جارٍ البدء…",
        dialog: {
          title: "اقتراحات بناءً على ملفك",
          description: "اخترنا هذه الإرشادات لأنها تتوافق مع تشخيصك ومستنداتك.",
          analyzing: "نحلل بياناتك…",
          errorHint:
            "تأكد من وجود مستندات طبية واضحة في ملفك ثم حاول مرة أخرى.",
          confidenceLabel: "دقة المطابقة:",
          select: "اعتماد",
          cancel: "إلغاء",
          browseAll: "عرض كل الإرشادات",
          emptyLoading: "تجهيز الاقتراحات…",
          emptyNoSuggestions:
            "لم نجد اقتراحات دقيقة حاليًا. يرجى رفع المزيد من التقارير الطبية.",
          paymentRequiredToast: "يرجى شحن الرصيد لاستخدام الميزة الذكية.",
          paymentRequiredMessage:
            "تحتاج لرصيد إضافي للحصول على الاقتراحات التلقائية.",
          snapshotMissingError:
            "لم نعثر بعد على أي مستندات تمت معالجتها. يرجى رفع سجل طبي والانتظار حتى يكتمل التحليل.",
          genericError:
            "تعذر الحصول على اقتراحات الذكاء الاصطناعي. يرجى المحاولة مرة أخرى.",
        },
        toasts: {
          guidelineSelectedTemplate: "تم اختيار: {guideline}",
        },
        languageMismatch: {
          title: "لغة التحليلات السابقة لم تعد تطابق لغة حسابك",
          description:
            "لغة الحساب هي المصدر الوحيد المعتمد. تم إنشاء بعض تحليلات/مهام الإرشادات القديمة بلغة مختلفة، لذلك تم إخفاؤها هنا.",
          regenerateButton: "إعادة الإنشاء بلغة الحساب",
          selectHint:
            "اختر إرشادًا، ثم شغّل تحليلًا جديدًا لتحديث النتائج بلغة حسابك الحالية.",
        },
        creditsRequired: {
          title: "رصيد مطلوب",
          descriptionTemplate:
            "ليس لديك رصيد كافٍ لتشغيل هذا التحليل. كل تحليل يتطلب {credits} من الرصيد.",
          button: "شراء رصيد",
        },
        allGuidelines: {
          title: "جميع إرشادات NCCN",
          description: "اختر الإرشاد الأنسب لحالتك",
        },
      },
      analysis: {
        inProgressTitle: "التحليل جارٍ",
        inProgressDescriptionFallback:
          "يقوم النظام الآن بمقارنة بياناتك مع الإرشادات الطبية…",
        reportTitle: "تقرير استراتيجي شامل",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "ليس نصيحة طبية",
          disclaimerDescription:
            "هذا للمعلومات فقط. قد يكون غير مكتمل إذا كانت السجلات ناقصة، ولا يمكنه أن يحل محل الرعاية الطبية.",
          summaryTitle: "ماذا يقول هذا",
          summaryDescription:
            "نظرة عامة قصيرة استنادًا إلى السجلات التي رفعتها.",
          nextStepsTitle: "ما الذي ينبغي فعله بعد ذلك",
          nextStepsDescription:
            "بعض نقاط النقاش لمساعدتك على الاستعداد لزيارتك القادمة.",
          nextStepsBringToVisit:
            "اصطحب هذا معك إلى موعدك القادم وراجعه مع طبيبك.",
          nextStepsUseQuestions: "استخدم الأسئلة أدناه لتوجيه الحوار.",
          missingInfoTitle: "معلومات مفقودة قد تكون مهمة",
          missingInfoNone:
            "لم يتم الإشارة إلى أي فحوصات مفقودة في هذا التقرير.",
          openClinicalDetails: "افتح التفاصيل السريرية",
          showClinicalDetails: "إظهار التفاصيل السريرية",
          hideClinicalDetails: "إخفاء التفاصيل السريرية",
          clinicalDetailsTitle: "التفاصيل السريرية (اختياري)",
          clinicalDetailsDescription:
            "أقسام مفصلة يمكنك مراجعتها مع فريق الرعاية.",
          questionsTitle: "أسئلة لتطرحها على طبيبك",
          questionsDescription: "أهم الأسئلة المستخرجة من هذا التقرير.",
          questionsEmpty:
            "لم يتم إنشاء أسئلة محددة. أضف المزيد من السجلات وحاول مرة أخرى، أو اسأل طبيبك عمّا يجب التركيز عليه بعد ذلك.",
          viewAllQuestions: "عرض جميع الأسئلة",
        },
        actions: {
          copyFullReport: "نسخ التقرير بالكامل",
          printReport: "طباعة التقرير",
        },
        toasts: {
          copied: "تم نسخ التقرير إلى الحافظة.",
          copyFailed: "تعذر نسخ التقرير.",
        },
        rerunButton: "🔄 تحديث التحليل",
        tabs: {
          overview: "نظرة عامة",
          diagnosis: "التشخيص",
          treatment: "العلاج",
          toxicity: "السلامة والأعراض",
          holistic: "نمط الحياة",
          questions: "أسئلة للطبيب",
        },
        legacyBannerTitle: "تنسيق قديم",
        legacyBannerDescription:
          'هذا التقرير بصيغة قديمة. اضغط "تحديث التحليل" للحصول على النسخة الجديدة الشاملة.',
        legacyBannerUpgradeButton: "ترقية التقرير",
      },
      progress: {
        title: "تحليل الإرشادات",
        stageLabel: "المرحلة الحالية",
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "يستغرق الأمر عادةً 30-60 ثانية.",
        takingLonger: "يستغرق وقتًا أطول من المعتاد، شكرًا لصبرك…",
        canLeave: "يمكنك مغادرة الصفحة، سنخطرك عند الانتهاء.",
        retryAttemptTemplate: "محاولة {current} من {max}",
        stages: {
          queued: {
            title: "في الطابور",
            description: "سيبدأ التحليل قريبًا…",
          },
          preparing: {
            title: "التحضير",
            description: "جمع البيانات والسياق الطبي…",
          },
          analyzing: {
            title: "التحليل والمقارنة",
            description: "تطبيق قواعد NCCN على حالتك…",
          },
          completed: {
            title: "اكتمل",
            description: "التقرير جاهز للعرض.",
          },
          failed: {
            title: "توقف",
            description: "حدث خطأ غير متوقع. يرجى المحاولة مجددًا.",
          },
        },
        errors: {
          generic:
            "تعذر إكمال العملية. يرجى إعادة المحاولة أو التواصل مع الدعم.",
        },
        progressAriaLabel: "تقدم التحليل",
      },
      printHeader: {
        title: "تقرير تحليل الإرشادات العلاجية من Polaris",
        subtitle: "تحليل الامتثال للإرشادات العلاجية وفق معايير NCCN",
      },
      mobileSummary: {
        text: "تحليل مدعوم بالذكاء الاصطناعي لسجلاتك مقارنة بإرشادات الرعاية المعيارية لتحديد مسارات التحسين.",
        nextStep: "تشغيل التحليل",
      },
      secondOpinion: {
        title: "رأي ثانٍ بالذكاء الاصطناعي",
        form: {
          placeholder: "هل لديك أسئلة أو مخاوف محددة؟",
          generate: "إنشاء التقرير",
          generating: "جارٍ إنشاء التقرير…",
        },
        toasts: {
          draftedTitle: "تمت صياغة التقرير",
          draftedDescription: "تمت إضافة منظور سريري.",
          errorTitle: "خطأ",
          errorDescription: "يرجى المحاولة مرة أخرى.",
        },
        display: {
          draftedAtTemplate: "تمت الصياغة {time}",
          recently: "الآن",
          clinicianOverview: "نظرة عامة سريرية",
          keyFindings: "النتائج الرئيسية",
          concerns: "المخاوف",
          recommendedActions: "الإجراءات الموصى بها",
          questionsForOncologist: "أسئلة لطبيب الأورام",
          promptedWithPrefix: "سؤالك:",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "رأي ثانٍ",
      metaTitle: "رأي ثانٍ مستقل",
      title: "رأي ثانٍ مستقل",
      description:
        "احصل على مراجعة منظمة لسجلاتك تُبرز أسئلة لطرحها ونقاطًا للتحقق منها. استخدمه عندما تريد نظرة ثانية قبل زيارتك القادمة.",
      languageMismatch: {
        title: "لغة التحليلات السابقة لم تعد تطابق لغة حسابك",
        description:
          "لغة الحساب هي المصدر الوحيد المعتمد. تم إنشاء بعض تحليلات الإرشادات/الآراء الثانية القديمة بلغة مختلفة، لذلك تم إخفاؤها هنا.",
        regenerateButton: "الانتقال إلى الإرشادات لإعادة الإنشاء",
      },
      reportActions: {
        copyFullReport: "نسخ التقرير بالكامل",
        printReport: "طباعة التقرير",
      },
      emptyTitle: "يجب إجراء تحليل الإرشادات أولاً",
      emptyDescription:
        "نحتاج لتحليل خطتك العلاجية الحالية قبل أن نتمكن من تقديم رأي ثانٍ.",
      section: {
        latestAnalysisTemplate: "آخر تحديث للتحليل: {time}",
        generatedTemplate: "تم إنشاؤه {time}",
        unknownTime: "غير معروف",
        carePlanLabel: "خطة رعايتك",
        currentPlanDescription:
          "نستخدم تلقائيًا أحدث سياق رعاية خاص بك — لا يلزم تحديد إرشادات.",
        latestRecordsTitle: "استخدام أحدث سجلاتك — لا يلزم إجراء تحليل مسبق.",
        latestRecordsSubtitle: "مرتبط تلقائيًا بأحدث سجلاتك.",
        viewDefaultQuestions: "عرض الأسئلة الافتراضية",
        cardTitle: "رأي ثانٍ مستقل",
        noReportData: "بيانات التقرير غير متوفرة.",
        inProgressTitle: "جارٍ إعداد التقرير",
        inProgressDescriptionFallback:
          "فريقنا الذكي يعمل الآن على صياغة الرأي الثاني…",
        summaryHeading: "النقاط الرئيسية",
        defaultQuestionsHeading: "ماذا يغطي تقرير الرأي الثاني؟",
        defaultQuestionsIntro:
          "نقوم تلقائيًا بالإجابة على هذه الأسئلة المحورية:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "دقة التشخيص:",
            description:
              "هل هناك أي فحوصات ناقصة أو تشخيصات بديلة يجب النظر فيها؟",
          },
          treatment: {
            title: "كفاءة العلاج:",
            description:
              "هل يتماشى بروتوكول العلاج الحالي مع أحدث التوصيات العالمية؟",
          },
          alternatives: {
            title: "خيارات إضافية:",
            description:
              "هل توجد بدائل علاجية أو تجارب سريرية قد تكون أنسب لحالتك؟",
          },
          biomarkers: {
            title: "الطب الدقيق:",
            description:
              "بناءً على مؤشراتك الحيوية، هل هناك علاجات موجهة يمكن الاستفادة منها؟",
          },
          gaps: {
            title: "نواقص هامة:",
            description:
              "ما هي المعلومات أو الخطوات المفقودة التي يجب استكمالها فورًا؟",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "ليس نصيحة طبية",
        disclaimerDescription:
          "هذا للمعلومات فقط. قد يكون غير مكتمل إذا كانت السجلات ناقصة، ولا يمكنه أن يحل محل الرعاية الطبية.",
        summaryTitle: "ماذا يقول هذا",
        summaryDescription: "نظرة عامة قصيرة استنادًا إلى سجلاتك.",
        keyTakeawaysTitle: "النقاط الرئيسية",
        nextStepsTitle: "ما الذي ينبغي فعله بعد ذلك",
        nextStepsDescription:
          "بعض الخطوات التالية المقترحة التي يمكنك مراجعتها مع طبيبك.",
        actionsEmpty: "لم يتم ذكر خطوات تالية محددة في هذا التقرير.",
        viewActionPlan: "عرض خطة العمل الكاملة",
        questionsTitle: "أسئلة لتطرحها على طبيبك",
        questionsDescription: "أهم الأسئلة المستخرجة من هذا التقرير.",
        questionsEmpty:
          "لم يتم إنشاء أسئلة محددة. أضف المزيد من السجلات وحاول مرة أخرى، أو اسأل طبيبك عمّا يجب التركيز عليه بعد ذلك.",
        viewAllQuestions: "عرض جميع الأسئلة",
        showClinicalDetails: "إظهار التفاصيل السريرية",
        hideClinicalDetails: "إخفاء التفاصيل السريرية",
        clinicalDetailsTitle: "التفاصيل السريرية (اختياري)",
        clinicalDetailsDescription:
          "أقسام مفصلة يمكنك مراجعتها مع فريق الرعاية.",
      },
      tabs: {
        overview: "نظرة عامة",
        diagnosis: "التشخيص",
        treatment: "العلاج",
        critical: "حرج",
        actions: "إجراءات",
        candid: "صريح",
      },
      report: {
        fallback: {
          executiveSummary:
            "تعذر تحميل التفاصيل الكاملة لهذا الرأي الثاني. يُرجى إعادة تشغيل التحليل إذا كنت بحاجة إلى رؤى مُحدّثة.",
          diagnosticCertaintyExplanation:
            "لم تكن تفاصيل اليقين التشخيصي متاحة في هذا التقرير.",
          diagnosticQuality: "لم يتم تقديم ملاحظات حول جودة التشخيص.",
          treatmentAssessment:
            "كانت تفاصيل تقييم العلاج مفقودة من هذا التقرير.",
          alignmentWithStandards: "لم يتم تقديم مدى التوافق مع المعايير.",
          candidAssessment: "التقييم الصريح غير متاح.",
        },
        badges: {
          severity: {
            critical: "حرج",
            high: "عالٍ",
            moderate: "متوسط",
          },
          priority: {
            critical: "حرج",
            important: "هام",
            helpful: "مفيد",
          },
          urgency: {
            immediate: "فوري",
            high: "عالٍ",
            moderate: "متوسط",
            routine: "روتيني",
          },
          confidence: {
            high: "ثقة عالية",
            moderate: "ثقة متوسطة",
            low: "ثقة منخفضة",
          },
        },
        likelihood: {
          unknown: "غير معروف",
        },
        executiveSummary: {
          headerTitle: "رأي ثانٍ مستقل",
          labels: {
            overallConfidence: "الثقة الإجمالية:",
            diagnosticCertainty: "اليقين التشخيصي:",
          },
          sections: {
            executiveSummaryTitle: "الملخص التنفيذي",
            keyTakeawaysTitle: "أهم النقاط المستخلصة",
            reportContainsTitle: "محتويات هذا التقرير",
            diagnosticReviewTitle: "المراجعة التشخيصية",
            treatmentOptionsTitle: "خيارات العلاج",
            criticalIssuesTitle: "القضايا الحرجة",
            actionableGuidanceTitle: "توجيهات قابلة للتنفيذ",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} تشخيصات تفريقية، {tests} فحوصات موصى بها",
            treatmentTemplate:
              "{alternatives} علاجات بديلة، {trials} مطابقات للتجارب السريرية",
            criticalTemplate:
              "{redFlags} علامات تحذيرية تم تحديدها، {gaps} فجوات في الرعاية تم ملاحظتها",
            actionableTemplate:
              "{questions} أسئلة لطبيب الأورام، {actions} إجراءات للمريض",
          },
          disclaimer: {
            title: "📋 هذا رأي ثانٍ مستقل",
            description:
              "يوفر هذا التحليل منظوراً سريرياً جديداً ومستقلاً لحالتك. تم تصميمه لمساعدتك في طرح أسئلة أفضل واتخاذ قرارات أكثر استنارة مع فريق علاج الأورام الخاص بك. ناقش دائماً محتويات هذا التقرير مع أطبائك قبل إجراء أي تغييرات في العلاج.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "يقين عالٍ",
            moderate: "يقين متوسط",
            needsVerification: "يحتاج إلى تحقق",
            unavailable: "التقييم غير متوفر",
          },
          titles: {
            certaintyAssessment: "تقييم اليقين التشخيصي",
            differentialDiagnoses: "التشخيصات التفريقية",
            recommendedTests: "فحوصات إضافية موصى بها",
            summary: "ملخص التقييم التشخيصي",
          },
          labels: {
            assessment: "التقييم:",
            confidence: "مستوى الثقة:",
            explanation: "التفسير:",
            diagnosticDataQuality: "جودة البيانات التشخيصية:",
          },
          differentialDiagnoses: {
            calloutTitle: "فهم التشخيصات التفريقية:",
            calloutDescription:
              "هذه هي حالات بديلة يمكن أن تفسر أعراضك أو نتائج فحوصاتك. يشير الاحتمال إلى مدى ترجيح كل بديل بناءً على البيانات المتاحة. ناقش هذه الأمور مع طبيب الأورام إذا كانت لديك أي مخاوف.",
            empty: "لم يتم تحديد تشخيصات بديلة",
            columns: {
              condition: "الحالة",
              clinicalReasoning: "التعليل السريري",
            },
          },
          recommendedTests: {
            calloutTitle: "لماذا تهم الفحوصات الإضافية:",
            calloutDescription:
              "يمكن أن توفر هذه الفحوصات يقيناً تشخيصياً إضافياً، أو توجه اختيار العلاج، أو تستبعد التشخيصات البديلة. يتم ترتيب الفحوصات حسب الأولوية بناءً على الاستعجال. ناقش مع طبيب الأورام الفحوصات المناسبة لحالتك.",
            empty: "لا توجد فحوصات إضافية موصى بها في الوقت الحالي",
            columns: {
              test: "الفحص",
              whyItHelps: "كيف يساعد",
            },
          },
          summary: {
            goodTitle: "✓ أساس تشخيصي قوي",
            goodDescription:
              "يبدو أن التشخيص راسخ بيقين عالٍ بناءً على البيانات المتاحة. لم يتم تحديد أي تشخيصات بديلة مهمة أو فجوات إضافية في الفحوصات.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "تقييم نهج العلاج الحالي",
            alternativeOptions: "خيارات العلاج البديلة",
            clinicalTrials: "فرص التجارب السريرية",
            emergingTherapies: "العلاجات الناشئة",
            summary: "ملخص تقييم العلاج",
          },
          labels: {
            assessment: "التقييم:",
            alignmentWithStandards: "التوافق مع المعايير:",
            evidence: "الأدلة:",
            rationale: "الأساس المنطقي:",
            tradeoffs: "المقايضات (المزايا والعيوب):",
            relevantBiomarkers: "المؤشرات الحيوية ذات الصلة:",
            searchKeywords: "كلمات البحث في ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "فهم بدائل العلاج:",
            calloutDescription:
              "هذه خيارات علاجية قائمة على الأدلة وتستحق الدراسة بناءً على حالتك المحددة. يتضمن كل منها مستوى الدليل (قوة البيانات الداعمة) وفئة NCCN حيثما ينطبق ذلك. ناقش هذه البدائل مع طبيب الأورام لفهم أي منها قد يكون مناسباً لك.",
          },
          clinicalTrials: {
            calloutTitle: "كيفية العثور على التجارب ذات الصلة:",
            calloutBeforeLink: "استخدم كلمات البحث المقدمة للبحث في",
            calloutAfterLink:
              "أو ناقش مع طبيب الأورام التجارب التي تتطابق مع ملف المؤشرات الحيوية الخاص بك. يمكن أن توفر التجارب السريرية وصولاً إلى علاجات متطورة غير متوفرة على نطاق واسع بعد.",
          },
          emergingTherapies: {
            calloutTitle: "حول العلاجات الناشئة:",
            calloutDescription:
              "هذه علاجات جديدة قيد التطوير حالياً وتظهر نتائج واعدة لحالتك. على الرغم من أنها ليست المعيار القياسي للرعاية بعد، إلا أنها قد تصبح متاحة من خلال التجارب السريرية أو برامج الاستخدام الرحيم. ناقش مع طبيب الأورام ما إذا كانت هذه قد تكون ذات صلة بحالتك.",
          },
          summary: {
            goodTitle: "✓ النهج الحالي يبدو مثالياً",
            goodDescription:
              "بناءً على الأدلة الحالية وحالتك المحددة، لم يتم تحديد أي خيارات علاج بديلة مهمة أو فرص تجارب سريرية من شأنها أن تحسن النهج الحالي بشكل واضح. هذا يشير إلى أن خطة العلاج متوافقة جيداً مع أفضل الممارسات.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "تم النسخ إلى الحافظة",
            questionCopiedDescription: "تم نسخ السؤال",
            allCopiedDescription: "تم نسخ جميع الأسئلة",
          },
          clipboard: {
            headerTitle: "أسئلة لطبيب الأورام الخاص بي (من تقرير الرأي الثاني)",
            contextLabel: "السياق:",
            priorityLabels: {
              critical: "حرج",
              important: "هام",
              helpful: "مفيد",
            },
          },
          questions: {
            title: "أسئلة لطبيب الأورام الخاص بك",
            calloutTitle: "كيفية استخدام هذه الأسئلة:",
            calloutDescription:
              "تم تصميم هذه الأسئلة لتناسب حالتك المحددة وهي مرتبة حسب الأهمية السريرية. الأسئلة الحرجة يمكن أن تؤثر على قرارات العلاج فوراً، بينما توضح الأسئلة الهامة الاستراتيجية، والأسئلة المفيدة تحسن الفهم. انسخ الأسئلة الفردية أو القائمة الكاملة لإحضارها إلى موعدك القادم.",
            copyAll: "نسخ جميع الأسئلة",
            whyThisMatters: "لماذا يهم هذا:",
            copyQuestion: "نسخ السؤال",
          },
          patientActions: {
            title: "إجراءات المريض الموصى بها",
            calloutTitle: "اتخاذ إجراء:",
            calloutDescription:
              "هذه خطوات ملموسة يمكنك اتخاذها لتحسين رعايتك. يتم ترتيب الإجراءات حسب الاستعجال (فوري = في غضون أيام، عالٍ = في غضون 1-2 أسبوع، متوسط = الموعد القادم، روتيني = على المدى الطويل). ضع علامة صح على الإجراءات عند إكمالها.",
          },
          prep: {
            title: "الاستعداد لموعدك القادم",
            tipsTitle: "نصائح لنقاش مثمر:",
            items: {
              shareTitle: "شارك هذا التقرير:",
              shareDescription:
                "أحضر نسخة من هذا الرأي الثاني (أو شاركه رقمياً) مع طبيب الأورام قبل أو أثناء الموعد.",
              startTitle: "ابدأ بالأسئلة الحرجة:",
              startDescription:
                "تطرق للأسئلة ذات الأولوية العالية أولاً في حال ضيق الوقت.",
              notesTitle: "دون ملاحظات:",
              notesDescription:
                "دون (أو سجل بإذن) إجابات طبيبك لمراجعتها لاحقاً.",
              clarifyTitle: "اطلب توضيحاً:",
              clarifyDescription:
                "إذا كانت الإجابات غير واضحة، اطلب من طبيبك الشرح بمصطلحات أبسط أو توفير موارد إضافية.",
              timeTitle: "اطلب وقتاً لاتخاذ القرار:",
              timeDescription:
                "إذا تمت مناقشة تغييرات رئيسية في العلاج، فمن المقبول طلب وقت للتفكير أو الحصول على آراء إضافية.",
            },
          },
          whyLabel: "لماذا: ",
        },
        criticalIssues: {
          noIssues: {
            title: "تقييم الرعاية",
            goodTitle: "✓ لم يتم تحديد قضايا حرجة",
            goodDescription:
              "لم يتم تحديد أي علامات تحذيرية مهمة أو فجوات حرجة في نهج الرعاية الحالي. هذا يشير إلى أن الرعاية تتم إدارتها بشكل مناسب بناءً على المعلومات المتاحة.",
          },
          redFlags: {
            title: "العلامات التحذيرية (Red Flags)",
            calloutTitle: "فهم العلامات التحذيرية:",
            calloutDescription:
              "هذه أنماط أو قضايا مثيرة للقلق تستدعي الانتباه الفوري. يتم ترتيب العلامات التحذيرية حسب الخطورة (حرج ← عالٍ ← متوسط). ناقش هذه النتائج مع طبيب الأورام في أقرب وقت ممكن.",
          },
          gaps: {
            title: "فجوات في الرعاية",
            calloutTitle: "حول فجوات الرعاية:",
            calloutDescription:
              "هذه عناصر من الرعاية المعيارية التي تبدو مفقودة أو غير مكتملة بناءً على المعلومات المتاحة. يتم ترتيب الفجوات حسب الاستعجال (فوري ← عالٍ ← متوسط ← روتيني). معالجة هذه الفجوات يمكن أن تحسن النتائج أو جودة الرعاية.",
            potentialImpactLabel: "التأثير المحتمل:",
          },
          guidance: {
            title: "كيفية معالجة هذه القضايا",
            recommendedNextSteps: "الخطوات التالية الموصى بها:",
            steps: {
              reviewTitle: "المراجعة مع طبيب الأورام:",
              reviewDescription:
                "شارك تقرير الرأي الثاني هذا مع فريق الرعاية الخاص بك. اطلب منهم معالجة كل علامة تحذيرية وفجوة تم تحديدها.",
              prioritizeTitle: "الترتيب حسب الخطورة/الاستعجال:",
              prioritizeDescription:
                "ركز أولاً على القضايا الحرجة/الفورية، ثم انتقل إلى العناصر ذات الأولوية العالية.",
              documentTitle: "توثيق الإجابات:",
              documentDescription:
                "احتفظ بملاحظات حول كيفية معالجة طبيب الأورام لكل شاغل. إذا كانت التفسيرات غير واضحة، اطلب التوضيح.",
              considerTitle: "فكر في رأي طبي ثانٍ حضورياً:",
              considerDescription:
                "إذا كانت لديك مخاوف بشأن كيفية معالجة القضايا، فقد ترغب في استشارة طبيب أورام آخر شخصياً.",
            },
          },
        },
        candidAssessment: {
          title: "تقييم صريح",
          calloutTitle: "ماذا يوفر هذا القسم:",
          calloutDescription:
            "هذا تقييم مباشر وصادق لحالتك كما لو كنت فرداً من عائلة طبيب الأورام الذي يقدم هذا الرأي الثاني. فهو يلخص جميع النتائج في توجيهات عملية ومباشرة حول نقاط القوة في نهجك الحالي والمجالات المثيرة للقلق.",
          quickReference: {
            title: "مرجع سريع: أين تركز",
            items: {
              onlyOne: {
                title: "إذا كان لديك وقت لمراجعة قسم واحد فقط:",
                prefix: "ابدأ بتبويب",
                suffix:
                  "لتحديد أي علامات تحذيرية أو فجوات تحتاج إلى اهتمام فوري.",
              },
              doctorVisit: {
                title: "إذا كنت تستعد لزيارة الطبيب:",
                prefix: "ركز على تبويب",
                suffix:
                  "الذي يحتوي على أسئلة مرتبة حسب الأولوية وميزة النسخ إلى الحافظة لسهولة الاستعداد.",
              },
              treatmentOptions: {
                title: "إذا كنت ترغب في استكشاف خيارات العلاج:",
                prefix: "راجع تبويب",
                suffix:
                  "للحصول على بدائل قائمة على الأدلة، وتجارب سريرية، وعلاجات ناشئة ذات صلة بحالتك.",
              },
              diagnosisConcerns: {
                title: "إذا كانت لديك مخاوف بشأن التشخيص:",
                prefix: "تحقق من تبويب",
                suffix:
                  "لتقييم اليقين التشخيصي، والتشخيصات التفريقية، والفحوصات الإضافية الموصى بها.",
              },
            },
          },
          reminders: {
            title: "تذكيرات هامة",
            disclaimerTitle: "هذا رأي ثانٍ وليس بديلاً لفريق الرعاية الخاص بك",
            disclaimerDescription:
              "يعتمد هذا التحليل على الوثائق المتاحة والمبادئ التوجيهية السريرية القياسية. لدى طبيب الأورام الخاص بك سياق إضافي حول حالتك (الحالة الوظيفية، الأمراض المصاحبة، التفضيلات الشخصية، العوامل اللوجستية) والتي تؤثر على قرارات العلاج. استخدم هذا التقرير كأداة للنقاش، وليس كنصيحة طبية نهائية.",
            nextSteps: "الخطوات التالية:",
            items: {
              share: "شارك هذا التقرير مع طبيب الأورام وفريق الرعاية الخاص بك",
              discuss: "ناقش أي اختلافات بين هذا التقييم وخطتك الحالية",
              ask: "اطلب من طبيبك معالجة مخاوف أو فجوات محددة تم تحديدها",
              consider:
                "إذا كنت لا تزال غير متأكد، ففكر في رأي ثانٍ شخصياً مع طبيب أورام آخر",
              remember: "تذكر: من حقك فهم علاجك وطرح الأسئلة",
            },
          },
        },
      },
      credits: {
        reserveError:
          "يرجى إضافة رصيد للمتابعة. لم نتمكن من حجز رصيد لهذا الطلب.",
        creditsRequiredTitle: "الرصيد مطلوب",
        notEnoughCredits: "الرصيد غير كافٍ. كل تحليل يكلف {credits} رصيد.",
        couldNotReserve:
          "لم نتمكن من حجز رصيد لهذا الطلب. يرجى إضافة رصيد والمحاولة مرة أخرى.",
        availableBalance: "{balance} رصيد متاح",
        freeTrialRemaining:
          "تبقى {remaining} محاولة مجانية ({total} رصيد تجريبي مجاني)",
        purchaseButton: "شراء رصيد",
      },
      form: {
        summaryToggleLabel: "لديك سؤال محدد؟ (اختياري)",
        questionLabel: "سؤالك",
        counterTemplate: "{count} / 500 حرف",
        placeholder:
          "مثال: هل الانتقال لعلاج مركب سيكون مفيدًا بعد نتائج الأشعة الأخيرة؟",
        helper:
          "سنجيب على هذا السؤال بالإضافة إلى الأسئلة الأساسية الموضحة أعلاه.",
        refreshingHelper: "جارٍ تحديث الرأي الثاني — عادةً 2–5 دقائق.",
        submitLabel: "طلب الرأي الثاني",
        submitQueuedLabel: "تم الطلب",
        queuedHelper:
          "سنقوم بإعلامك فور جاهزية التقرير (يستغرق عادةً 2-5 دقائق).",
      },
      list: {
        noOpinionYet: "لم يتم إنشاء رأي ثانٍ لهذا التحليل بعد.",
      },
      toasts: {
        queuedTitle: "تم استلام طلبك",
        queuedDescriptionTemplate: "سيتم تحديث تقرير {guideline} قريبًا.",
        errorTitle: "تعذر إرسال الطلب",
        alreadyLatest: "التقرير الأخير يطابق المدخلات الحالية بالفعل.",
        paymentRequired: "يرجى شحن الرصيد لطلب رأي ثانٍ.",
        copied: "تم نسخ التقرير إلى الحافظة.",
        copyFailed: "تعذر نسخ التقرير.",
      },
      statuses: {
        queued: "في الانتظار",
        processing: "قيد المعالجة",
        completed: "مكتمل",
        failed: "فشل",
        unknown: "غير معروف",
      },
      errors: {
        unknownIntent: "طلب غير صالح.",
        missingGuideline: "لم يتم تحديد الإرشادات.",
        serverConfiguration: "خطأ في إعدادات الخادم. يرجى المحاولة مرة أخرى.",
        unexpected: "حدث خطأ. يرجى المحاولة مرة أخرى.",
      },
      jobs: {
        title: "الطلبات السابقة",
        description: "سجل بآخر 10 عمليات مراجعة",
        columns: {
          guideline: "الإرشاد الطبي",
          status: "الحالة",
          attempts: "محاولات",
          queued: "وقت الطلب",
          completed: "وقت الإنجاز",
          error: "ملاحظات",
        },
      },
      progress: {
        title: "جاري التحليل",
        stageLabel: "المرحلة الحالية",
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "الوقت المتوقع: 1-2 دقيقة.",
        takingLonger: "يستغرق وقتًا أطول قليلًا من المعتاد…",
        canLeave: "يمكنك متابعة التصفح، سننبهك عند الانتهاء.",
        retryAttemptTemplate: "إعادة المحاولة {current} من {max}",
        unknownGuideline: "تحليل عام",
        stages: {
          queued: {
            title: "في الطابور",
            description: "سيتم البدء قريبًا…",
          },
          loadingAnalysis: {
            title: "جمع البيانات",
            description: "مراجعة السياق الطبي والتقارير السابقة…",
          },
          generatingOpinion: {
            title: "صياغة الرأي",
            description: "تقييم الخطة العلاجية وكتابة التوصيات المستقلة…",
          },
          completed: {
            title: "اكتمل",
            description: "التقرير جاهز.",
          },
          failed: {
            title: "توقف",
            description: "حدث خطأ. يرجى المحاولة مرة أخرى.",
          },
        },
        errors: {
          generic:
            "فشلت العملية. يرجى إعادة المحاولة أو التواصل مع الدعم الفني.",
        },
        progressAriaLabel: "تقدم تحليل الرأي الثاني",
      },
      printHeader: {
        title: "تقرير الرأي الثاني من Polaris",
        subtitle: "مراجعة مستقلة بالذكاء الاصطناعي للتشخيص وخطة العلاج",
      },
    },
    marketplace: {
      breadcrumb: "المساهمة البحثية",
      pageTitle: "برامج المساهمة بالبيانات",
      pageDescriptionTemplate:
        "{name}، يمكنك دعم الأبحاث الطبية من خلال مشاركة بياناتك بشروطك الخاصة. راجع الحملات، وافق على المشاركة، وتابع مكافآتك بكل شفافية.",
      nameFallback: "المريض",
      empty: {
        title: "لا توجد حملات متاحة حاليًا",
        description:
          "سنعرض هنا الدراسات البحثية التي تتوافق مع ملفك الصحي بمجرد توفرها.",
        cta: "تحديث الملف الطبي",
      },
      header: {
        matches: "{count} دراسة مطابقة",
      },
      safety: {
        title: "حماية وشفافية تامة",
        bullets: {
          consent: "لوحة تحكم للموافقة تمنحك السيطرة الكاملة.",
          payout: "نظام دفع واضح ومباشر.",
          exports: "سجل مفصل لكل عملية مشاركة للبيانات.",
        },
      },
      protection: {
        title: "كيف نحمي حقوقك؟",
        description:
          "كل حملة توضح بوضوح الجهة المنظمة، المكافأة، والبيانات المطلوبة. يمكنك إلغاء موافقتك في أي وقت، ونضمن لك تحديثًا فوريًا لحالة الدفعات.",
        badges: {
          consentLogged: "موافقة موثقة",
          payoutTracked: "تتبع المكافآت",
          exportAudited: "رقابة على التصدير",
        },
        assistant: {
          button: "اطلب من المساعد مراجعة الشروط",
          toastTitle: "المساعد في خدمتك",
          toastDescription:
            "يمكن للمساعد صياغة أسئلة لتوجيهها لمنظمي الدراسة حول شروط المشاركة.",
        },
        rules: {
          title: "قواعد البرنامج",
          items: {
            rndOnly: "للبحث والتطوير المعتمد فقط — وليس للتسويق أبداً.",
            internalTraining:
              "لا يُسمح بتدريب ذكاء اصطناعي لجهات خارجية. يُسمح بتدريب نماذج Polaris الداخلية.",
            compensation:
              "التعويض ممول من الراعي لكل تصدير، ويتم تتبعه بمراجع.",
            revocation:
              "يمكنك الإلغاء في أي وقت؛ يؤدي الإلغاء إلى إيقاف عمليات التصدير المُعلَّقة فوراً.",
          },
        },
      },
      cohortMatches: {
        title: "دراسات تناسب حالتك",
        description:
          "نقوم بمطابقة ملفك مع معايير الدراسات تلقائيًا. راجع الفرص أدناه قبل اتخاذ قرار المشاركة.",
        empty:
          "لا توجد مطابقات جديدة. يمكنك رفع تقارير حديثة لزيادة فرص المطابقة.",
        table: {
          campaign: "الدراسة",
          reason: "سبب الترشيح",
          matchedAt: "تاريخ الترشيح",
        },
        unknownCampaign: "دراسة غير معرفة",
        reasonFallback: "مطابق للمعايير الأولية",
      },
      campaigns: {
        title: "الحملات المتاحة",
        description: "استعرض البرامج واشترك أو انسحب حسب رغبتك.",
        organizationFallback: "جهة بحثية مستقلة",
        badge: {
          consented: "مشترك",
          review: "مراجعة",
        },
        rewardLabel: "مكافأة {amount}",
        descriptionFallback: "لا يوجد وصف متاح.",
      },
      consent: {
        title: "إدارة الموافقات",
        description: "تحكم بصلاحيات الوصول لكل دراسة. أي تغيير يطبق فورًا.",
        receipt: {
          title: "إيصال الموافقة",
          description:
            "لأغراض التدقيق، تخزن Polaris تجزئة إيصال مشفرة لكل تحديث موافقة (محتفظ بها إلى أجل غير مسمى).",
          hashLabel: "تجزئة الإيصال",
          jsonTitle: "JSON للإيصال",
          integrity: {
            verified: "تم التحقق",
            unverified: "غير مُتحقق",
          },
          readOnlyDescriptionTemplate: "إيصال للقراءة فقط لـ {name}",
          copy: "نسخ التجزئة",
          copied: "تم النسخ",
          copyError: "لم نتمكن من نسخ تلك التجزئة. حاول مرة أخرى.",
          unavailable: "غير متاح بعد",
        },
        status: {
          pending: "قيد المراجعة",
          active: "موافقة سارية",
          revoked: "تم الإلغاء",
        },
        rewardLedger: {
          title: "سجل المكافآت",
          empty: "لم يتم تسجيل أي مكافآت بعد. ستظهر هنا بمجرد استحقاقها.",
          table: {
            amount: "القيمة",
            type: "النوع",
            status: "الحالة",
            notes: "ملاحظات",
          },
        },
        exports: {
          title: "سجل مشاركة البيانات",
          empty: "لم تتم مشاركة أي بيانات حتى الآن.",
          table: {
            exported: "تاريخ المشاركة",
            dataTypes: "نوع البيانات",
            records: "عدد السجلات",
            paymentStatus: "حالة الدفع",
            reference: "المرجع",
            download: "تنزيل",
          },
          caption: "سجل التصدير للحملة المحددة",
          actions: {
            generate: "إنشاء تصدير",
            generating: "جارٍ الإنشاء…",
            download: "تنزيل",
            downloadAria: "تنزيل تصدير {format}",
            expired: "انتهت صلاحية الرابط",
            unavailable: "غير متاح بعد",
            expiresLabel: "تنتهي صلاحية الرابط {date}",
          },
        },
        batches: {
          title: "دفعات التحويل",
          empty: "لا توجد دفعات دفع مسجلة بعد.",
          caption: "آخر التحويلات المالية المرسلة لك",
          table: {
            batch: "رقم الدفعة",
            processor: "المعالج",
            items: "العناصر",
            submitted: "تاريخ الإرسال",
            status: "الحالة",
          },
          description:
            "تمر المدفوعات عبر قائمة انتظار مدفوعات Polaris. يمكنك مراجعة أحدث الدفعات أدناه.",
        },
        toggleLabel:
          "السماح لـ Polaris بمشاركة البيانات مجهولة الهوية لهذه الحملة.",
        toggleHelper:
          "يمكنك إلغاء الموافقة فوراً. يؤدي الإلغاء إلى إيقاف عمليات التصدير المستقبلية وإلغاء المهام المُعلَّقة.",
        emptyState: "اختر حملة لإدارة الموافقة ومراجعة المدفوعات.",
        revocationDialog: {
          title: "إلغاء الموافقة",
          description:
            "أخبرنا لماذا تلغي الموافقة. نسجل هذا مع سجل المدفوعات والتصدير للامتثال.",
          reasonLabel: "السبب (اختياري)",
          reasonPlaceholder: "شارك سبب إلغاء الموافقة…",
          recentReferences: "مراجع المدفوعات الأخيرة",
          noReferences:
            "لا توجد مراجع مدفوعات بعد. يمكنك الإلغاء فوراً — تُطبَّق التغييرات على الفور.",
          cancel: "إلغاء",
          submit: "إلغاء الموافقة",
          submitting: "جارٍ الإلغاء…",
        },
        payoutReferences: {
          title: "مراجع المدفوعات الأخيرة",
          description: "تظهر إيصالات التصدير مع المراجع هنا بعد تسوية الدفعات.",
          copied: "تم نسخ المرجع إلى الحافظة.",
          copiedBadge: "تم النسخ",
          copyLabel: "نسخ مرجع الدفع {reference}",
          copyError: "تعذر نسخ هذا المرجع. حاول مرة أخرى.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "تم منح الموافقة",
          grantedDescription:
            "ستضم Polaris بياناتك المجهولة الهوية في التصدير القادم.",
          revokedTitle: "تم سحب الموافقة",
          revokedDescription: "ستتوقف عمليات التصدير المستقبلية فورًا.",
          updateFailedTitle: "تعذّر تحديث الموافقة",
        },
        exports: {
          queuedTitle: "تمت جدولة التصدير",
          queuedDescriptionTemplate: "تمت جدولة {count} سجل(سجلات) للتصدير.",
          queuedDescriptionFallback:
            "تمت جدولة مهمة التصدير. راقب أدناه للاكتمال.",
          failedTitle: "فشل تصدير البيانات",
          queueNotConfigured: "لم يتم تكوين قائمة انتظار التصدير.",
          sectionRequired: "يرجى تحديد قسم تصدير واحد على الأقل.",
          startFailed: "تعذر بدء التصدير. يرجى المحاولة مرة أخرى قريبًا.",
        },
      },
      apiErrors: {
        campaignNotFound: "لم يتم العثور على الحملة.",
        campaignNotAcceptingResponses: "هذه الحملة لا تقبل الردود حاليًا.",
        consentChangeNotConfirmed: "تعذر تأكيد تغيير الموافقة.",
      },
      tips: {
        title: "نصائح للمشاركين",
        description: "معلومات تهمك لتبقى مسيطرًا على بياناتك.",
        entries: {
          reviewConsent: {
            title: "راجع وثيقة الموافقة",
            description:
              "كل دراسة لها وثيقة شروط خاصة. نحتفظ بنسخة من جميع الموافقات لضمان حقك.",
          },
          trackPayouts: {
            title: "تابع مستحقاتك",
            description:
              'عند وضع دفعة جديدة في قائمة الانتظار، تتغير الحالة من "قيد الانتظار" إلى "تم الإرسال". سنقوم بتنبيهك في الصفحة الرئيسية للمساعد.',
          },
          controlExports: {
            title: "التحكم في المشاركة",
            description:
              "يمكنك تحميل سجل مشاركاتك أو إيقاف المشاركة فورًا. سنقوم بإبلاغ الشركاء بالتحديث تلقائيًا.",
          },
        },
      },
      summaryCards: {
        earnings: {
          title: "الأرباح الإجمالية",
          helper:
            "إجمالي التعويضات من المدفوعات المُسوَّاة والممولة من الشركاء عبر جميع الحملات.",
        },
        consents: {
          title: "الموافقات النشطة",
          valueTemplate: "{active} / {total}",
          helper: "تتبع عدد الحملات التي يمكنها استلام بياناتك مجهولة الهوية.",
          activeLabel: "نشط",
        },
        privacy: {
          title: "ضمانات الخصوصية",
          helper:
            "تظل مسيطرًا من خلال موافقة مستقلة لكل حملة وإمكانية السحب وسجل التصدير. يظل الإصدار معطّلًا حتى اعتماد التحقق من الخصوصية.",
          bullets: {
            encrypt: "التصديرات مشفرة مع روابط تنزيل محدودة المدة.",
            audit: "يتم تسجيل الموافقة والمدفوعات وسجل التصدير لكل حملة.",
            revoke: "إلغاء الموافقة يوقف المشاركة المستقبلية فوراً.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "تتبع المؤشرات الحيوية",
      breadcrumb: "المؤشرات الحيوية",
      pageTitle: "لوحة المؤشرات الحيوية",
      pageDescription:
        "راقب تطور نتائج تحاليلك عبر الزمن. سنساعدك في مقارنتها بالمعدلات الطبيعية وننبهك لأي تغييرات تستدعي الاهتمام.",
      header: {
        showingTemplate:
          "إجماليات: {biomarkers} مؤشر · {readings} قراءة · {flagged} قيمة غير طبيعية",
        toggleAll: "الكل",
        toggleFlaggedOnly: "القيم الحرجة فقط",
      },
      empty:
        "لا توجد بيانات للعرض. أضف نتيجة تحليل جديدة لنبدأ في بناء الرسم البياني.",
      table: {
        biomarker: "اسم الفحص",
        trend: "المسار",
        latestValue: "آخر نتيجة",
        referenceRange: "المعدل الطبيعي",
        date: "التاريخ",
        status: "التصنيف",
      },
      card: {
        readingsCount: "عدد القراءات: {count}",
        trendAria: "رسم بياني لاتجاه {biomarker}",
        viewDescriptionAria: "عرض وصف {biomarker}",
        latestValue: "آخر نتيجة",
        referenceRange: "المعدل الطبيعي",
        date: "التاريخ",
        status: "التصنيف",
      },
      dateUnknown: "تاريخ غير معروف",
      uploadedDateDetailTemplate: "تم التحميل {date}",
      assistantSummary: {
        emptyNoNumeric:
          "لا توجد اتجاهات رقمية للمؤشرات الحيوية لعرضها. أضف قيمة مخبرية رقمية لرؤية الاتجاهات.",
        emptyNoReadings:
          "لم يتم تسجيل أي قراءات للمؤشرات الحيوية بعد. أضف أول نتيجة مخبرية ليعرض المساعد الاتجاهات والتنبيهات.",
        dateLabelTemplate: " بتاريخ {date}",
        flaggedOneTemplate:
          "قام Polaris بتمييز مؤشر حيوي واحد. تم قياس {biomarker} بقيمة {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "قام Polaris بتمييز {count} مؤشرات حيوية. تم قياس {biomarker} بقيمة {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "هذا المؤشر الحيوي ضمن النطاق. أحدث قراءة لـ {biomarker} هي {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "جميع {count} المؤشرات الحيوية الرقمية ضمن النطاق. أحدث قراءة لـ {biomarker} هي {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "التصنيف يقارن آخر نتيجة بالنطاق المرجعي. اللون الأحمر يعني خارج النطاق.",
      status: {
        noRange: "نطاق غير محدد",
        noRangeHelper: "لا يوجد مرجع قياسي لهذا الفحص",
        above: "مرتفع",
        aboveHelper: "الحد الأقصى {max}",
        below: "منخفض",
        belowHelper: "الحد الأدنى {min}",
        within: "طبيعي",
        withinHelper: "ضمن المعدل السليم",
        qualitative: "وصفي",
        qualitativeHelper: "نتيجة نصية (غير رقمية)",
      },
      dialog: {
        trigger: "تسجيل قراءة",
        title: "إضافة نتيجة جديدة",
        description:
          "أدخل بيانات الفحص المخبري. سنقوم فورًا بتحديث المخطط البياني ومقارنة النتيجة بالمعدلات الطبيعية.",
        form: {
          biomarkerLabel: "اسم الفحص",
          biomarkerPlaceholder: "مثال: Hemoglobin, Vitamin D",
          valueLabel: "النتيجة",
          unitLabel: "وحدة القياس",
          unitPlaceholder: "مثال: g/dL",
          refMinLabel: "الحد الأدنى للطبيعي",
          refMaxLabel: "الحد الأقصى للطبيعي",
          optionalPlaceholder: "اختياري",
          observedLabel: "تاريخ الفحص",
          saveButton: "حفظ",
          saving: "جارٍ الحفظ…",
          cancel: "إلغاء",
        },
      },
      toasts: {
        saved: "تم حفظ النتيجة بنجاح.",
        saveError: "تعذّر الحفظ. يرجى المحاولة مرة أخرى.",
        invalid: "تأكد من صحة البيانات المدخلة.",
      },
      categories: {
        trendable: {
          title: "فحوصات رقمية وتتبعية",
          description: "نتائج يمكن رسم مسارها الزمني ومقارنتها بنطاق مرجعي.",
        },
        molecular: {
          title: "نتائج جزيئية وجينية",
          description: "بيانات وصفية مثل الطفرات الجينية أو واسمات الأورام.",
        },
        other: {
          title: "قياسات أخرى",
          description: "أي قراءات لا تندرج تحت التصنيفات السابقة.",
        },
      },
      historyDialog: {
        titleTemplate: "سجل قراءات {biomarker}",
        descriptionTemplate: "استعراض {count} قراءة تاريخية",
        empty: "لا يوجد سجل سابق",
        close: "إغلاق",
      },
      mobileSummary: {
        text: "تتبع نتائج فحوصاتك المخبرية بمرور الوقت مع تحليل الاتجاهات ومقارنات النطاق المرجعي.",
        nextStep: "إضافة قراءة جديدة",
      },
    },
    settings: {
      menu: {
        title: "الإعدادات",
        account: "الحساب الشخصي",
        credits: "الأرصدة",
        appearance: "المظهر",
        language: "اللغة",
        connections: "حسابات مرتبطة",
        notifications: "تنبيهات التطبيق",
        email: "إعدادات البريد",
        sessions: "الجلسات النشطة",
        password: "كلمة المرور",
      },
      pages: {
        account: {
          title: "الملف الشخصي",
          avatar: "الصورة الرمزية",
          clickToChange: "انقر على الصورة لتغيير صورة الملف الشخصي.",
          nameEmail: "الاسم والبريد الإلكتروني",
          nameEmailTemplate: "{name}، {email}",
          currentSignIn: "تسجيل الدخول الحالي",
          signedInAs: "مسجل الدخول كـ {email}",
          deleteAccount: "حذف الحساب نهائيًا",
          deleteDescription:
            "تحذير: هذا الإجراء سيحذف جميع بياناتك ولا يمكن التراجع عنه.",
          deleteDialog: {
            title: "التأكيد النهائي",
            descriptionTemplate:
              "لا يمكن التراجع عن هذا الإجراء. للتأكيد، الرجاء إدخال عنوان البريد الإلكتروني {email}.",
            placeholderTemplate: "اكتب {email} للتأكيد",
          },
          errors: {
            invalidFormData: "بيانات النموذج غير صالحة.",
            adminAccountCannotDelete: "لا يمكن حذف حساب المسؤول.",
            accountDeleted: "تم حذف الحساب.",
            noAvatarToDelete: "لا توجد صورة رمزية لحذفها.",
            avatarDeleted: "تم حذف الصورة الرمزية.",
            avatarUpdated: "تم تحديث الصورة الرمزية.",
            invalidIntent: "إجراء غير صالح.",
            unexpectedError: "حدث خطأ غير متوقع.",
          },
        },
        credits: {
          title: "الأرصدة",
          description: "عرض رصيدك، إضافة أرصدة، ورؤية الاستخدام الأخير.",
          addCredits: {
            title: "إضافة أرصدة",
            description: "الدفع يتم بأمان عبر {provider}.",
            helper:
              "الأرصدة لا تنتهي صلاحيتها ويمكن استخدامها للتحليلات بالذكاء الاصطناعي.",
            cta: "إضافة أرصدة عبر Stripe",
          },
          history: {
            title: "أحدث العمليات",
            description: "آخر 10 تحديثات رصيد.",
            empty: "لا توجد عمليات مسجلة بعد.",
            headers: {
              date: "التاريخ",
              type: "النوع",
              description: "الوصف",
              amount: "القيمة",
            },
          },
        },
        appearance: {
          title: "المظهر",
          description:
            "اختر ما يريح عينك. يمكنك التبديل بين الوضع الفاتح والداكن أو تركه تلقائيًا.",
          largeText: {
            title: "نص كبير",
            description: "زيادة حجم الخط والمسافات في التطبيق.",
          },
        },
        language: {
          title: "لغة العرض",
          description:
            "اختر اللغة التي تفضل أن يتحدث بها Polaris معك في التقارير والملخصات.",
          hint: "سيتم إنشاء جميع التقارير الجديدة باللغة المختارة.",
          save: "حفظ التغييرات",
          saving: "جارٍ الحفظ…",
          toasts: {
            invalidSelection: "اختيار اللغة غير صالح.",
            updated: "تم تحديث تفضيل اللغة.",
          },
        },
        connections: {
          title: "الحسابات المرتبطة",
          description: "قم بربط حسابك بمنصات خارجية لتسهيل الدخول.",
          status: {
            connectedOnTemplate: "تم الاتصال في {date}",
            notConnected: "غير متصل",
          },
          actions: {
            connect: "اتصل",
            disconnect: "قطع الاتصال",
            connecting: "جارٍ الاتصال…",
            disconnecting: "جارٍ قطع الاتصال…",
          },
          toasts: {
            connectFailed: "فشل الاتصال.",
            disconnectFailed: "فشل قطع الاتصال.",
          },
        },
        notifications: {
          title: "التنبيهات",
          description: "تحكم في كيفية ووقت استلامك للتحديثات الهامة حول صحتك.",
          toasts: {
            unsupportedAction: "إجراء غير مدعوم",
            channelsRequired: "اختر قناة تسليم واحدة على الأقل.",
            updateFailed: "تعذر تحديث تفضيلات التذكير.",
            updated: "تم تحديث تفضيلات التذكير.",
          },
          form: {
            cardTitle: "جدولة التذكيرات",
            cardDescription: "حدد التوقيت المناسب لك لاستلام ملخصاتنا.",
            enableLabel: "تفعيل التذكيرات الذكية",
            enableDescription:
              "سنرسل لك ملخصات دورية عن مستنداتك، نتائج التحاليل، والفرص العلاجية الجديدة.",
            cadenceLabel: "التكرار",
            sendTimeLabel: "الوقت المفضل (بتوقيت UTC)",
            timezoneLabel: "المنطقة الزمنية",
            timezoneFootnote: "سنعتمد هذا التوقيت لجميع مراسلاتنا المستقبلية.",
            channelsLabel: "طريقة الاستلام",
            cadenceOptions: {
              daily: "يوميًا",
              weekly: "أسبوعيًا",
              monthly: "شهريًا",
            },
            channelNames: {
              email: "البريد الإلكتروني",
              sms: "الرسائل النصية (SMS)",
              push: "إشعارات التطبيق",
            },
            save: "حفظ التفضيلات",
            saving: "جارٍ الحفظ…",
          },
          upcoming: {
            title: "الجدول القادم",
            description: "تعرف على موعد التذكير القادم وما أرسلناه لك مؤخرًا.",
            nextReminder: "التذكير القادم",
            disabled: "التذكيرات متوقفة حاليًا.",
            recentTitle: "السجل الأخير",
            recentEmpty: "لم نرسل أي تذكيرات بعد.",
            table: {
              headers: {
                scheduled: "المجدول",
                channel: "القناة",
                status: "الحالة",
                sent: "تم الإرسال",
              },
              statuses: {
                sent: "تم الإرسال",
                failed: "فشل",
                pending: "قيد الانتظار",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              cards: {
                totalTitle: "إجمالي المُرسَل",
                totalSubtitle: "جميع إشعارات البريد الإلكتروني",
                deliveredTitle: "تم التسليم",
                deliveredSubtitle: "معدل نجاح {rate}%",
                failedTitle: "فشل",
                failedSubtitle: "معدل فشل {rate}%",
                pendingTitle: "قيد الانتظار",
                pendingSubtitle: "في انتظار التسليم",
              },
              activity: {
                title: "النشاط الأخير",
                description: "نشاط إشعارات البريد الإلكتروني خلال آخر 7 أيام",
                legendDaily: "النشاط اليومي",
                legendSent: "مُرسَل",
                legendFailed: "فشل",
                emptyTitle: "لا يوجد نشاط حديث",
                emptySubtitle: "سيظهر نشاط الإشعارات هنا",
              },
              quick: {
                title: "مقاييس الأداء",
                description: "مؤشرات أداء تسليم البريد الإلكتروني",
                successRate: "معدل نجاح التسليم",
                avgDaily: "متوسط الرسائل اليومية",
                perDaySuffix: "/يوم",
                systemHealth: "صحة النظام",
                healthGood: "جيد",
                healthNeedsAttention: "يحتاج اهتماماً",
              },
              errorTitle: "خطأ",
              errorDescription: "فشل تحميل إحصائيات الإشعارات.",
            },
            history: {
              errorTitle: "خطأ",
              errorDescription: "فشل تحميل سجل الإشعارات.",
              headerTitle: "سجل البريد الإلكتروني",
              headerDescription:
                "عرض سجل إشعارات البريد الإلكتروني وحالة التسليم",
              totalTemplate: "{count} إشعار إجمالاً",
              searchPlaceholder: "البحث في الإشعارات…",
              statusPlaceholder: "تصفية حسب الحالة",
              filterAll: "جميع الحالات",
              filterSent: "مُرسَل",
              filterFailed: "فشل",
              filterPending: "قيد الانتظار",
              filterCancelled: "ملغى",
              emptyTitle: "لم يتم العثور على إشعارات",
              emptyAdjustFilters: "حاول تعديل عوامل التصفية",
              emptyWillAppear:
                "ستظهر إشعارات البريد الإلكتروني هنا بمجرد إرسالها",
              loadMore: "تحميل المزيد (قريباً)",
              item: {
                toPrefix: "إلى: ",
                sentTemplate: "أُرسل {date}",
                createdTemplate: "أُنشئ {date}",
                showMore: "عرض المزيد",
                showLess: "عرض أقل",
                idLabel: "معرّف الإشعار:",
                errorLabel: "خطأ:",
                templateLabel: "القالب:",
              },
            },
          },
        },
        email: {
          title: "تفضيلات البريد الإلكتروني",
          description: "حدد بدقة ما تود استلامه في صندوق بريدك.",
          cardTitle: "إدارة الاشتراكات",
          cardDescription: "خصص نوعية الرسائل وتوقيتها.",
          save: "حفظ الإعدادات",
          saving: "جارٍ الحفظ…",
          unsavedChanges: "لديك تغييرات غير محفوظة",
          toasts: {
            saveSuccess: "تم تحديث تفضيلات الإشعارات بنجاح.",
            saveError: "فشل تحديث التفضيلات.",
          },
          enableLabel: "استلام رسائل البريد",
          enableDescription: "السماح لPolaris بمراسلتك عبر البريد.",
          enableDescriptionTemplate:
            "تلقي إشعارات البريد الإلكتروني على {email}",
          frequencyLabel: "وتيرة الإرسال",
          frequencyHelp: "كم مرة تود أن تسمع منا؟",
          digestTimeLabel: "وقت الملخص",
          digestTimeHelp: "متى تفضل قراءة ملخصك اليومي؟",
          categoriesLabel: "أنواع الرسائل",
          categoriesDescription: "اختر المواضيع التي تهمك فقط.",
          testEmail: {
            button: "بريد تجريبي",
            sendingLabel: "جارٍ الإرسال…",
            firstNameFallback: "مستخدم تجريبي",
            successToast: "تم إرسال البريد التجريبي بنجاح.",
            errorToast: "فشل إرسال البريد التجريبي.",
          },
          frequencyOptions: {
            instant: "فوري (وقت الحدث)",
            daily: "ملخص يومي",
            weekly: "ملخص أسبوعي",
            never: "إيقاف مؤقت",
          },
          categories: {
            appointments: {
              name: "تذكير المواعيد",
              description: "تنبيهات قبل مواعيدك الطبية.",
            },
            documents: {
              name: "تحديثات الملفات",
              description: "عند اكتمال تحليل مستند جديد.",
            },
            messages: {
              name: "الرسائل الشخصية",
              description: "إشعار عند استلام رسالة من فريق مقدمي الرعاية.",
            },
            biomarkers: {
              name: "نتائج التحاليل",
              description: "تنبيهات حول المؤشرات الحيوية والقيم غير الطبيعية.",
            },
            tasks: {
              name: "المهام اليومية",
              description: "تذكير بالأدوية والمهام المجدولة.",
            },
            system: {
              name: "تنبيهات النظام",
              description: "إشعارات الأمان وتحديثات الحساب الهامة.",
            },
            marketing: {
              name: "نشرة Polaris",
              description: "نصائح صحية وميزات جديدة في المنصة.",
            },
          },
        },
        password: {
          title: "الأمان وكلمة المرور",
          changeTitle: "تغيير كلمة المرور",
          changeDescription:
            "قم بتحديث كلمة المرور الخاصة بك بشكل دوري للحفاظ على أمان حسابك.",
          resetTitle: "هل نسيتها؟",
          resetDescription:
            "لا تقلق، يمكنك إعادة تعيينها بسهولة. حتى لو سجلت الدخول عبر جوجل أو غيره، يمكنك تعيين كلمة مرور مستقلة هنا.",
          resetCta: "إعادة تعيين كلمة المرور ↗",
          dialog: {
            trigger: "تغيير كلمة المرور",
            title: "تغيير كلمة المرور",
            description:
              "قم بتغيير كلمة المرور هنا. يمكنك تغيير كلمة المرور الحالية وتعيين كلمة مرور جديدة.",
            fields: {
              currentPassword: "كلمة المرور الحالية",
              newPassword: "كلمة المرور الجديدة",
              confirmNewPassword: "تأكيد كلمة المرور الجديدة",
            },
            actions: {
              save: "حفظ التغييرات",
              saving: "جارٍ الحفظ…",
            },
            toasts: {
              success: "تم تغيير كلمة المرور بنجاح! تم إلغاء الجلسات الأخرى.",
              error: "حدث خطأ غير متوقع.",
            },
          },
        },
        sessions: {
          title: "الجلسات النشطة",
          description:
            "للأمان، يمكنك رؤية الأجهزة التي تستخدم حسابك حاليًا وتسجيل الخروج منها عن بُعد إذا لاحظت أي نشاط غير مألوف.",
          errorLoading: "حدث خطأ أثناء تحميل الجلسات.",
          refresh: "تحديث",
          empty: "لا توجد جلسات.",
          toastSuccess: "تم تسجيل الخروج من الجلسات الأخرى بنجاح.",
          toastError: "حدث خطأ غير متوقع.",
          revoke: {
            trigger: "تسجيل الخروج من الجلسات الأخرى",
            title: "هل أنت متأكد؟",
            description:
              "هل تريد تسجيل الخروج من جميع الجلسات الأخرى؟ سيؤدي ذلك إلى تسجيل الخروج من كل الجلسات باستثناء الجلسة الحالية.",
            cancel: "إلغاء",
            confirm: "تسجيل الخروج",
            confirming: "جارٍ تسجيل الخروج…",
          },
          labels: {
            currentDevice: "الجهاز الحالي",
            ipAddress: "عنوان IP: {address}",
            unknownIp: "عنوان IP غير معروف",
            unknownSystem: "نظام غير معروف",
            unknownBrowser: "متصفح غير معروف",
            lastActive: "آخر نشاط: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "إضافة مهمة",
        addTaskDisabled: "يمكن للمديرين فقط إضافة مهام جديدة.",
        adding: "جارٍ الإضافة…",
        add: "إضافة مهمة",
        addPlaceholder: "أضف إلى {column}",
        viewDetails: "عرض التفاصيل",
        moveUp: "نقل للأعلى",
        moveDown: "نقل للأسفل",
        toPreviousColumn: "إلى العمود السابق",
        toNextColumn: "إلى العمود التالي",
        dragHandleDescription: "مقبض السحب",
        caregiver: "عضو فريق مقدمي الرعاية",
        unassigned: "غير معين",
        noDueDate: "لا يوجد تاريخ استحقاق",
        due: "مستحقة {date}",
        empty: {
          manage: "لا توجد مهام بعد. أضف واحدة لإبقاء العمل واضحًا.",
          view: "لا توجد مهام في هذا المسار.",
        },
        reorderAriaLabel: "إعادة ترتيب المهمة {title}",
        normal: "عادية",
        priority: {
          low: "منخفضة",
          normal: "عادية",
          high: "عالية",
          urgent: "عاجلة",
        },
        keyboardInstructions: {
          grab: "ركز على مقبض السحب واضغط Enter أو Space لالتقاط هذه المهمة، ثم استخدم مفاتيح الأسهم لتحريكها. اضغط Escape للإلغاء.",
          grabbed:
            "تم التقاط المهمة. استخدم مفاتيح الأسهم للتحريك داخل العمود أو عبر الأعمدة. اضغط Enter للإفلات أو Escape للإلغاء.",
        },
        form: {
          title: "تفاصيل المهمة",
          currentlyIn: "حاليًا في {column}",
          titleLabel: "العنوان",
          priorityLabel: "الأولوية",
          dueDateLabel: "تاريخ الاستحقاق",
          descriptionLabel: "الوصف",
          selectPriorityPlaceholder: "اختر الأولوية",
          saveChanges: "حفظ التغييرات",
          saving: "جارٍ الحفظ…",
          saveDueDate: "حفظ تاريخ الاستحقاق",
          savingDueDate: "جارٍ الحفظ…",
          clearDueDate: "مسح التاريخ",
          descriptionPlaceholder:
            "أضف مزيدًا من السياق أو الخطوات التالية لهذه المهمة.",
        },
        lanes: {
          tasks: "المهام",
          todo: "للقيام به",
          inProgress: "قيد التنفيذ",
          review: "مراجعة",
          done: "مكتمل",
          notSet: "غير محدد",
        },
        laneDescriptions: {
          todo: "عمل دعم جديد أو غير مُسند.",
          inProgress: "أعضاء فريق الرعاية يعملون بنشاط على هذه المهام.",
          done: "أعمال ومتابعات أُنجزت مؤخرًا.",
        },
        summary: {
          lane: "المسار",
          assignee: "المُكلَّف",
          dueDate: "تاريخ الاستحقاق",
          priority: "الأولوية",
          notSet: "غير محدد",
        },
        activity: {
          title: "سجل النشاط",
          loading: "جارٍ تحميل النشاط…",
          empty: "لا يوجد نشاط مسجل بعد.",
        },
        assignSelf: "تعيين لي",
        clearAssignee: "إزالة التعيين",
        readOnly: {
          titleLabel: "العنوان",
          descriptionLabel: "الوصف",
          noDetails: "لا توجد تفاصيل إضافية بعد.",
          notice:
            "يمكنك عرض هذه المهمة ولكن يمكن فقط لأعضاء فريق مقدمي الرعاية الذين لديهم صلاحية الإدارة تعديلها.",
        },
        errors: {
          "patient-id-required": "معرّف المريض مطلوب.",
          "permission-denied": "ليست لديك صلاحية إدارة المهام.",
          "title-required": "عنوان المهمة مطلوب.",
          "invalid-column": "عمود غير صالح.",
          "invalid-due-date": "تاريخ استحقاق غير صالح.",
          "invalid-assignment": "تغيير التعيين غير صالح.",
          "task-id-required": "معرّف المهمة مطلوب.",
          "invalid-description": "وصف غير صالح.",
          "invalid-priority": "أولوية غير صالحة.",
          "no-changes": "لم يتم إرسال أي تغييرات.",
          "unsupported-action": "إجراء غير مدعوم.",
        },
        relativeFallback: "قريبًا",
      },
    },
    access: {
      audit: {
        title: "النشاط الأخير",
        timeframeLabel: "الفترة الزمنية",
        timeframePlaceholder: "الفترة الزمنية",
        filterLabel: "تصفية",
        filterPlaceholder: "جميع الأنشطة",
        timeframes: {
          all: "كل الأوقات",
          "24h": "آخر 24 ساعة",
          "7d": "آخر 7 أيام",
          "30d": "آخر 30 يوماً",
        },
        filters: {
          all: "جميع الأنشطة",
        },
        empty: {
          none: "لم يتم تسجيل أي نشاط في مساحة العمل بعد.",
          filtered: "لا يوجد نشاط يطابق عامل التصفية.",
        },
        actorFallback: "النظام",
        actions: {
          showMore: "عرض المزيد",
          showLess: "عرض أقل",
        },
        resourceTypes: {
          patient_workspace: "مساحة عمل المريض",
          document: "مستند",
          message: "رسالة",
          message_thread: "سلسلة رسائل",
          task: "مهمة",
          caregiver_access: "وصول مقدم الرعاية",
          audit_log: "سجل التدقيق",
          data_campaign: "حملة بيانات",
          credits: "أرصدة",
        },
        roles: {
          admin: "مسؤول",
          patient: "مريض",
          supportTeam: "مقدمو الرعاية",
          unknown: "غير معروف",
        },
      },
      relativeFallback: "مؤخراً",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "من نحن | {app}",
        description:
          "تعرّف على Polaris ومهمتنا في تمكين المرضى ومقدمي الرعاية بأدوات إدارة صحية مدعومة بالذكاء الاصطناعي.",
      },
      hero: {
        title: "عن Polaris",
        description:
          "تمكين المرضى ومقدمي الرعاية للتنقل في رحلة الرعاية الصحية بثقة.",
      },
      mission: {
        title: "مهمتنا",
        content:
          "تأسست Polaris بمهمة بسيطة لكنها قوية: مساعدة المرضى وأحبائهم على التحكم في رحلتهم الصحية. نؤمن بأن الجميع يستحق الوصول إلى أدوات تجعل إدارة المعلومات الصحية أسهل وأكثر تنظيماً وأقل إرهاقاً.",
      },
      story: {
        title: "قصتنا",
        content:
          "وُلدت Polaris من تجارب شخصية في التعامل مع أنظمة الرعاية الصحية المعقدة، وأُنشئت لسد الفجوة بين المرضى ومقدمي الرعاية والمتخصصين الطبيين. نحن نتفهم تحديات إدارة السجلات الطبية وتنسيق الرعاية واتخاذ قرارات مستنيرة في الأوقات الصعبة.",
      },
      values: {
        title: "قيمنا",
        items: [
          {
            title: "محورنا المريض",
            description:
              "كل ما نبنيه يبدأ بالمريض. احتياجاتك وخصوصيتك ورفاهيتك هي في صميم كل قرار نتخذه.",
          },
          {
            title: "الخصوصية أولاً",
            description:
              "بياناتك الصحية مقدسة. نحن نستخدم تدابير أمنية رائدة في الصناعة ولا نبيع أو نشارك معلوماتك الشخصية أبداً.",
          },
          {
            title: "ابتكار متاح للجميع",
            description:
              "نحن نستفيد من تقنية الذكاء الاصطناعي المتطورة لجعل المعلومات الصحية المعقدة مفهومة وقابلة للتنفيذ للجميع.",
          },
          {
            title: "دعم متعاطف",
            description:
              "نحن نعلم أن الرعاية الصحية يمكن أن تكون مرهقة. تم تصميم منصتنا لتقليل التوتر وتوفير الوضوح عندما تكون في أمس الحاجة إليه.",
          },
        ],
      },
      team: {
        title: "فريقنا",
        content:
          "يتم بناء Polaris بواسطة فريق متخصص من المتخصصين في الرعاية الصحية والمهندسين والمصممين الذين يشتركون في شغف تحسين نتائج المرضى من خلال التكنولوجيا.",
      },
      cta: {
        title: "انضم إلينا في الرحلة",
        description: "ابدأ إدارة معلوماتك الصحية بثقة اليوم.",
        button: "ابدأ مجاناً",
      },
    },
    contact: {
      meta: {
        title: "اتصل بنا | {app}",
        description:
          "تواصل مع فريق Polaris. نحن هنا للمساعدة في الأسئلة والملاحظات والدعم.",
      },
      hero: {
        title: "اتصل بنا",
        description: "لديك أسئلة أو ملاحظات؟ يسعدنا سماعك.",
      },
      email: {
        title: "الدعم عبر البريد الإلكتروني",
        description: "للاستفسارات العامة والدعم",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "المخاوف الأمنية",
        description: "الإبلاغ عن الثغرات الأمنية",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "وقت الاستجابة",
        description:
          "نرد عادةً على الاستفسارات خلال 24-48 ساعة عمل. للأمور العاجلة، يرجى الإشارة إلى ذلك في سطر الموضوع.",
      },
      company: {
        title: "معلومات الشركة",
        name: "DPATH PTE. LTD.",
        location: "سنغافورة",
      },
    },
    help: {
      meta: {
        title: "مركز المساعدة | {app}",
        description:
          "اعثر على إجابات للأسئلة الشائعة حول استخدام Polaris لإدارة السجلات الصحية وتنسيق الرعاية.",
      },
      hero: {
        title: "مركز المساعدة",
        description:
          "اعثر على إجابات للأسئلة الشائعة وتعلّم كيفية الاستفادة القصوى من Polaris.",
      },
      categories: {
        all: "الكل",
        gettingStarted: "البدء",
        documents: "المستندات والسجلات",
        caregivers: "مقدمو الرعاية",
        aiFeatures: "ميزات الذكاء الاصطناعي",
        privacy: "الخصوصية والأمان",
        account: "إدارة الحساب",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "ما هو Polaris؟",
          answer:
            "Polaris هو منصة لإدارة الرعاية الصحية تساعد المرضى ومقدمي الرعاية على تنظيم السجلات الطبية وتنسيق الرعاية والحصول على رؤى من المستندات الصحية باستخدام تقنية الذكاء الاصطناعي.",
        },
        {
          category: "gettingStarted",
          question: "كيف أنشئ حساباً؟",
          answer:
            "انقر فوق 'البدء مجانًا' في صفحتنا الرئيسية، ثم اشترك باستخدام عنوان بريدك الإلكتروني أو حساب Google. ستحتاج إلى التحقق من بريدك الإلكتروني وإكمال ملفك الشخصي للبدء.",
        },
        {
          category: "gettingStarted",
          question: "هل استخدام Polaris مجاني؟",
          answer:
            "يوفر Polaris مستوى مجانياً يتضمن الميزات الأساسية. تتوفر الميزات المتميزة وائتمانات تحليل الذكاء الاصطناعي الإضافية من خلال خططنا المدفوعة.",
        },
        {
          category: "documents",
          question: "ما هي أنواع المستندات التي يمكنني تحميلها؟",
          answer:
            "يمكنك تحميل مستندات طبية متنوعة بما في ذلك نتائج المختبر وتقارير التصوير وتقارير علم الأمراض والملاحظات السريرية والمزيد. نحن ندعم ملفات PDF والصور (JPG وPNG) وتنسيقات المستندات الشائعة.",
        },
        {
          category: "documents",
          question: "كيف يعالج Polaris مستنداتي؟",
          answer:
            "يحلل الذكاء الاصطناعي لدينا المستندات التي تم تحميلها لاستخراج المعلومات الأساسية مثل المؤشرات الحيوية والتشخيصات وتفاصيل العلاج. يتم تنظيم هذه المعلومات في جدول زمني صحي ليسهل الرجوع إليها.",
        },
        {
          category: "caregivers",
          question: "كيف أدعو مقدمي الرعاية إلى حسابي؟",
          answer:
            "انتقل إلى لوحة التحكم الخاصة بك، وانتقل إلى قسم مقدمي الرعاية، وانقر فوق 'دعوة مقدم رعاية'. أدخل عنوان بريدهم الإلكتروني وحدد مستوى الأذونات الخاص بهم. سيتلقون دعوة للانضمام إلى فريق الرعاية الخاص بك.",
        },
        {
          category: "caregivers",
          question: "ما هي الأذونات التي يمكنني منحها لمقدمي الرعاية؟",
          answer:
            "يمكنك منح حق الوصول للعرض فقط (لرؤية سجلاتك) أو حق الوصول للإدارة (لتحميل المستندات وإدارة المهام). أنت تتحكم تماماً في ما يمكن لكل مقدم رعاية رؤيته والقيام به.",
        },
        {
          category: "aiFeatures",
          question: "ما هي ميزات الذكاء الاصطناعي التي يقدمها Polaris؟",
          answer:
            "يستخدم Polaris الذكاء الاصطناعي لاستخراج المعلومات من المستندات، ومطابقة الإرشادات السريرية، والعثور على التجارب السريرية ذات الصلة، وتقديم آراء ثانية، والإجابة على الأسئلة حول سجلاتك الصحية من خلال مساعد الذكاء الاصطناعي الخاص بنا.",
        },
        {
          category: "aiFeatures",
          question: "ما مدى دقة تحليل الذكاء الاصطناعي؟",
          answer:
            "على الرغم من أن الذكاء الاصطناعي لدينا يتمتع بقدرات عالية، إلا أنه مصمم للمساعدة وليس ليحل محل المتخصصين الطبيين. تحقق دائماً من الرؤى التي تم إنشاؤها بواسطة الذكاء الاصطناعي مع مقدم الرعاية الصحية الخاص بك والسجلات الطبية الأصلية.",
        },
        {
          category: "privacy",
          question: "كيف تتم حماية بياناتي الصحية؟",
          answer:
            "نحن نستخدم تدابير أمنية رائدة في الصناعة بما في ذلك التشفير أثناء التخزين والنقل، وضوابط الوصول المستندة إلى الأدوار، وتسجيل التدقيق الشامل. لا يتم بيع بياناتك أو مشاركتها لأغراض التسويق أبداً.",
        },
        {
          category: "privacy",
          question: "من يمكنه رؤية معلوماتي الصحية؟",
          answer:
            "يمكنك أنت ومقدمو الرعاية الذين تدعوهم صراحةً فقط الوصول إلى معلوماتك الصحية. لديك سيطرة كاملة على الأذونات ويمكنك إلغاء الوصول في أي وقت.",
        },
        {
          category: "account",
          question: "كيف أحذف حسابي؟",
          answer:
            "يمكنك حذف حسابك من صفحة الإعدادات. سيؤدي هذا إلى حذف بياناتك نهائياً من أنظمتنا، مع مراعاة أي متطلبات قانونية للاحتفاظ بالبيانات.",
        },
        {
          category: "account",
          question: "هل يمكنني تصدير بياناتي؟",
          answer:
            "نعم، يمكنك تصدير سجلاتك وبياناتك الصحية من صفحة الإعدادات. نحن ندعم تنسيقات تصدير متنوعة لضمان وصولك دائماً إلى معلوماتك.",
        },
      ],
      contact: {
        title: "هل ما زلت بحاجة للمساعدة؟",
        description:
          "إذا لم تجد الإجابة التي تبحث عنها، فريق الدعم لدينا هنا للمساعدة.",
        button: "تواصل مع الدعم",
      },
    },
    features: {
      meta: {
        title: "مزايا المنصة | {app}",
        description:
          "استكشف ميزات إدارة الرعاية الصحية المتقدمة في Polaris، من استخراج السجلات المدعوم بالذكاء الاصطناعي إلى مطابقة التجارب السريرية.",
      },
      hero: {
        title: "أدوات قوية لصحة أفضل",
        description:
          "تجمع Polaris بين الذكاء الاصطناعي المتطور والتصميم البديهي لمساعدتك ومساعدة مقدمي الرعاية في إدارة كل جانب من جوانب رحلتك الصحية.",
      },
      sections: [
        {
          id: "health-records",
          title: "سجلات صحية ذكية",
          description:
            "حول المستندات الطبية المبعثرة إلى تاريخ صحي منظم وقابل للبحث.",
          items: [
            {
              title: "استخراج ذكي بالذكاء الاصطناعي",
              description:
                "استخرج التشخيصات والعلاجات وتواريخ التقارير تلقائياً من ملفات PDF والصور بدقة عالية.",
            },
            {
              title: "تتبع المؤشرات الحيوية",
              description:
                "تصور نتائج المختبر بمرور الوقت مع توحيد الوحدات تلقائياً وتمييز النطاقات المرجعية.",
            },
            {
              title: "جدول زمني موحد",
              description:
                "شاهد تاريخك الطبي الكامل في عرض زمني واحد أعيد بناؤه من سجلاتك.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "دعم القرار السريري",
          description:
            "استفد من الذكاء الاصطناعي المتقدم لفهم تشخيصك واستكشاف خيارات العلاج.",
          items: [
            {
              title: "مطابقة إرشادات NCCN",
              description:
                "تعرف على مدى توافق ملفك الشخصي مع بروتوكولات معايير الرعاية من الشبكة الوطنية الشاملة للسرطان.",
            },
            {
              title: "مجلس الأورام الجزيئي",
              description:
                "تحليل عميق لتقارير علم الأمراض وعلم الجينوم مع الاستناد إلى بحث Google للحصول على أحدث الأبحاث.",
            },
            {
              title: "رأي ثانٍ بالذكاء الاصطناعي",
              description:
                "احصل على مراجعة شاملة لسجلاتك لتحديد الرؤى التي تم التغاضي عنها أو الخيارات البديلة.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "تعاون فريق الرعاية",
          description: "ابق على اتصال مع الأشخاص الأكثر أهمية في رحلتك الصحية.",
          items: [
            {
              title: "رسائل آمنة",
              description:
                "محادثات متسلسلة داخل البوابة مع دائرة الرعاية المصرّح لها؛ ولا تتضمن إشعارات البريد الإلكتروني محتوى الرسائل.",
            },
            {
              title: "دائرة الرعاية",
              description:
                "ادعُ العائلة والأصدقاء لعرض السجلات وإدارة المهام وتنسيق الرعاية في الوقت الفعلي.",
            },
            {
              title: "تنسيق المهام",
              description:
                "تذكيرات مشتركة بالأدوية، وتتبع المواعيد، وخطط رعاية منسقة.",
            },
          ],
        },
        {
          id: "research",
          title: "الأبحاث والتجارب",
          description: "الوصول إلى أحدث التطورات الطبية وفرص الأبحاث السريرية.",
          items: [
            {
              title: "مطابقة التجارب",
              description:
                "فحص تلقائي مقابل ClinicalTrials.gov للعثور على الأبحاث ذات الصلة بملفك الشخصي.",
            },
            {
              title: "بحث عميق",
              description:
                "سير عمل بحثي يقوم بتوليف الأدبيات الطبية للإجابة على الأسئلة الصحية المعقدة.",
            },
            {
              title: "برامج المكافآت",
              description:
                "ساهم ببيانات مجهولة الهوية في الأبحاث واحصل على مكافآت مع المساعدة في تطوير العلوم الطبية.",
            },
          ],
        },
      ],
      security: {
        title: "أمان يمكنك الوثوق به",
        description:
          "بياناتك الصحية حساسة، ونحن نتعامل معها بأعلى معايير الحماية.",
        items: [
          {
            title: "إخفاء الهوية (PHI)",
            description:
              "إخفاء تلقائي للمعرفات الشخصية أثناء معالجة الذكاء الاصطناعي لحماية خصوصيتك.",
          },
          {
            title: "التشفير",
            description:
              "يحمي TLS نقل البيانات عبر الشبكة؛ وتعتمد حماية التخزين على البنية التحتية المُهيأة ويجب التحقق منها لكل عملية نشر.",
          },
          {
            title: "سجلات تدقيق كاملة",
            description: "تتبع شفاف لكل وصول وتعديل على سجلاتك الصحية.",
          },
        ],
      },
      cta: {
        title: "هل أنت مستعد لتولي زمام الأمور؟",
        description:
          "انضم إلى آلاف المرضى ومقدمي الرعاية الذين يستخدمون Polaris للتنقل في الرعاية الصحية بثقة.",
        button: "ابدأ الآن",
      },
    },
    pricing: {
      meta: {
        title: "الأسعار | {app}",
        description:
          "اطلع على عدد الرصيد الذي تفرضه Polaris بالضبط مقابل ميزات الذكاء الاصطناعي الأساسية والمتقدمة.",
      },
      hero: {
        badge: "تسعير الرصيد",
        title: "تكاليف رصيد واضحة لكل ميزة",
        description:
          "اعرف ما سيتم تحصيله منك قبل تشغيل سير عمل الذكاء الاصطناعي الأساسي أو المتقدم.",
      },
      summary: {
        title: "قيمة الرصيد",
        pricePerCreditTemplate: "1 رصيد = {price}",
        advancedRunTemplate: "{credits} رصيد (تشغيل متقدم) = {price}",
        bullets: {
          cached: "عرض النتائج المخزنة مؤقتًا مجاني دائمًا",
          refund: "استرداد كامل المبلغ في حالة فشل التحليل",
          neverExpire: "الرصيد المشترى لا ينتهي صلاحيته أبدًا",
        },
      },
      labels: {
        credits: {
          singular: "1 رصيد",
          pluralTemplate: "{count} رصيد",
        },
        estimatedCostTemplate: "التكلفة التقديرية: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "الميزات الأساسية",
          description: "سير عمل الإدخال الأساسي الذي ينظم سجلاتك للتحليل.",
          items: {
            documentUpload: {
              title: "تحميل المستندات ومعالجتها",
              description:
                "يتم احتسابه مرة واحدة لكل مستند تم تحميله يدخل في استخراج الذكاء الاصطناعي.",
              unit: "لكل مستند",
            },
          },
        },
        advanced: {
          title: "الميزات المتقدمة",
          description:
            "خدمات ذكاء اصطناعي ذات سياق عالٍ لتخطيط الرعاية وقرارات البحث.",
          items: {
            guidelineAnalysis: {
              title: "تحليل المبادئ التوجيهية",
              description:
                "يقوم بتشغيل تفسير للمبادئ التوجيهية من أحدث سجلاتك.",
              unit: "لكل تشغيل",
            },
            guidelineSuggestions: {
              title: "اقتراحات المبادئ التوجيهية",
              description:
                "يولد اقتراحات للخطوات التالية مدعومة بالذكاء الاصطناعي من ملفك الشخصي.",
              unit: "لكل تشغيل",
            },
            secondOpinion: {
              title: "رأي ثانٍ",
              description: "ينشئ ملخصًا للرأي الثاني لخطة رعايتك الحالية.",
              unit: "لكل تقرير",
            },
            trialMatching: {
              title: "مطابقة أو تقييم التجارب السريرية",
              description: "يطابق التجارب ويقيم الملاءمة لتجربة مختارة.",
              unit: "لكل تشغيل",
            },
            deepSearch: {
              title: "البحث العميق (Deep Search)",
              description:
                "يقوم بإجراء بحث طبي متعدد الخطوات عبر السجلات والأدلة.",
              unit: "لكل تقرير",
            },
            molecularTumorBoard: {
              title: "مجلس الأورام الجزيئي",
              description: "ينشئ تقرير تفسير علم الأمراض الجزيئي.",
              unit: "لكل تقرير",
            },
          },
        },
      },
      cta: {
        title: "جاهز للبدء؟",
        description:
          "أنشئ حسابًا لاستخدام الرصيد التجريبي أولاً، ثم أضف المزيد في أي وقت.",
        primary: "ابدأ الآن",
        secondary: "اتصل بالدعم",
      },
    },
  },
};

// Lab result document intelligence copy.
Object.assign(ar.common!.patientContextSnapshot!.headings!, {
  labResults: "## نتائج المختبر",
  cancerBiomarkers: "## المؤشرات الحيوية للسرطان",
});

ar.common!.patientContextSnapshot!.tables!.labResults = {
  headers: {
    test: "الفحص",
    value: "القيمة",
    range: "النطاق",
    category: "الفئة",
    relevance: "الأهمية",
    flagged: "معلّم",
    observed: "تاريخ القياس",
  },
};

Object.assign(ar.dashboard!.biomarkers!.header!, {
  showingTemplate:
    "إجماليات: {results} نتيجة · {readings} قراءة · {flagged} قيمة غير طبيعية",
});

Object.assign(ar.dashboard!.biomarkers!.table!, {
  test: "الفحص",
});

Object.assign(ar.dashboard!.biomarkers!.assistantSummary!, {
  emptyNoNumeric:
    "لا توجد اتجاهات رقمية لنتائج المختبر لعرضها. أضف نتيجة مختبرية تحتوي على رقم لرؤية الاتجاهات.",
  emptyNoReadings:
    "لم تُسجّل أي نتائج مختبرية بعد. أضف أول نتيجة مختبرية ليعرض المساعد الاتجاهات والتنبيهات.",
  flaggedOneTemplate:
    "وضع Polaris علامة على نتيجة مختبرية واحدة. تم قياس {biomarker} بقيمة {value}{unit}{dateLabel}.",
  flaggedManyTemplate:
    "وضع Polaris علامة على {count} نتائج مختبرية. تم قياس {biomarker} بقيمة {value}{unit}{dateLabel}.",
  inRangeOneTemplate:
    "هذه النتيجة المختبرية تتجه ضمن النطاق. آخر {biomarker} سُجّل بقيمة {value}{unit}{dateLabel}.",
  inRangeManyTemplate:
    "كل {count} من نتائج المختبر الرقمية تتجه ضمن النطاق. آخر {biomarker} سُجّل بقيمة {value}{unit}{dateLabel}.",
});

Object.assign(ar.dashboard!.biomarkers!.dialog!, {
  title: "إضافة نتيجة مختبرية",
  description:
    "سجّل نتيجة مختبرية لإبقاء الاتجاهات محدّثة ومقارنتها بالنطاقات المرجعية.",
});

Object.assign(ar.dashboard!.biomarkers!.dialog!.form!, {
  biomarkerLabel: "الفحص",
  biomarkerPlaceholder: "مثال: الهيموغلوبين أو CA 125",
});

Object.assign(ar.dashboard!.biomarkers!.toasts!, {
  saved: "تم حفظ نتيجة المختبر.",
  saveError: "تعذر حفظ نتيجة المختبر هذه. حاول مرة أخرى.",
});

Object.assign(ar.dashboard!.biomarkers!.categories!, {
  needsAttention: {
    title: "تحتاج إلى متابعة",
    description: "نتائج مختبرية خارج النطاق المرجعي أو معلّمة كغير طبيعية.",
  },
  cancerBiomarkers: {
    title: "المؤشرات الحيوية للسرطان",
    description:
      "مؤشرات الأورام والاختبارات الجزيئية ونتائج أخرى مرتبطة بالسرطان.",
  },
  treatmentMonitoring: {
    title: "مراقبة العلاج",
    description: "فحوصات تُستخدم لمراقبة السلامة والاستجابة أثناء علاج السرطان.",
  },
  otherRelevant: {
    title: "نتائج أخرى ذات صلة",
    description: "نتائج مختبرية أخرى قد تؤثر في خطة الرعاية أو المتابعة.",
  },
});

ar.common!.accessibility = {
  skipToMainContent: "انتقل إلى المحتوى الرئيسي",
};
ar.validation!.patientInsights!.unitRequired = "الوحدة مطلوبة للنتائج الرقمية.";
Object.assign(ar.supportWorkspace!.biomarkers!.table!.status!, {
  notAssessed: "لم يُقيَّم",
  qualitative: "وصفي",
});
ar.dashboard!.explore!.hisExportUnavailable =
  "غير متاح حتى تتوفر ضوابط التحقق من المصادر ومراجعة طبيب مرخّص.";
ar.dashboard!.assistant!.reliability = {
  inputLabel: "أرسل رسالة إلى مساعد الصحة بالذكاء الاصطناعي",
  retry: "إعادة المحاولة",
  stop: "إيقاف",
  incompleteResponse:
    "توقفت الإجابة وقد تكون غير مكتملة. راجعها بعناية أو أعد المحاولة.",
  safetyNotice:
    "Polaris مساعد ذكاء اصطناعي وليس طبيبًا، وهذه المحادثة غير مراقبة. لا تستخدمها للطوارئ. إذا كانت الحالة طارئة، فاتصل بخدمات الطوارئ المحلية الآن.",
};
ar.dashboard!.selfReports!.safetyNotice =
  "لا يراقب Polaris أو فريق الرعاية هذه الملاحظات باستمرار. لا تستخدمها للطوارئ. إذا كانت الأعراض عاجلة، فاتصل بخدمات الطوارئ المحلية أو بفريق الأورام المناوب الآن.";
ar.dashboard!.selfReports!.dialog!.urgent = {
  title: "اطلب مساعدة عاجلة الآن",
  acknowledge: "أفهم ذلك",
};
ar.dashboard!.marketplace!.toasts!.exports!.releaseNotApproved =
  "تم إيقاف تصدير البحث مؤقتًا حتى اكتمال تحقق مستقل من إزالة الهوية ومراجعة الإصدار.";
Object.assign(ar.dashboard!.biomarkers!.assistantSummary!, {
  notAssessedOneTemplate:
    "لم يقدّم المصدر نطاقًا مرجعيًا، لذلك لم يقيّم Polaris ما إذا كان {biomarker} ضمن النطاق. أحدث قيمة: {value}{unit}{dateLabel}.",
  notAssessedManyTemplate:
    "لم يقدّم المصدر نطاقات مرجعية لعدد {count} من النتائج، لذلك لم يقيّم Polaris ما إذا كانت ضمن النطاق. أحدث {biomarker}: {value}{unit}{dateLabel}.",
});
Object.assign(ar.dashboard!.biomarkers!.status!, {
  notAssessed: "لم يُقيَّم",
  notAssessedHelper: "لم يقدّم المصدر نطاقًا مرجعيًا",
  flagged: "علّمه المصدر",
  flaggedHelper: "وصف المصدر هذه النتيجة بأنها غير طبيعية",
});
Object.assign(ar.dashboard!.explore!.runAll!, {
  verificationReminder: {
    title: "تحقّق من المعلومات المستخرجة",
    description:
      "قد تكون التفاصيل المستخرجة بالذكاء الاصطناعي غير مكتملة أو غير دقيقة. قارنها بالسجل الأصلي قبل استخدام هذه التحليلات.",
  },
});
