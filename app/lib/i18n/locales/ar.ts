import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

const deepSearchAr = {
  breadcrumb: "البحث المتعمّق",
  pageTitle: "بحوث متعمّقة",
  pageDescription:
    "تشغيل سير عمل تكراري عبر Gemini وإسناده إلى بحث Google لاستخلاص خيارات علاج حديثة وأدلة سريرية واستشهادات متوافقة مع ملفك.",
  newSearch: {
    label: "ما الذي تريد منا البحث عنه؟",
    title: "ابدأ بحثًا جديدًا",
    description: "صِف السؤال السريري أو قرار العلاج الذي تستكشفه.",
    placeholder:
      "مثال: استكشاف العلاجات الموجّهة واستراتيجيات المزج لسرطان الثدي النقيلي ER+/HER2- بعد التقدّم على مثبّطات CDK4/6.",
    button: "ابدأ البحث المتعمّق",
    buttonLoading: "جارٍ بدء البحث…",
    helper:
      "سنُشغّل 3 جولات بحث متعمّق باستخدام Gemini مع إسناد إلى بحث Google: نبدأ على نطاق واسع، ثم نتعمّق في المسارات الواعدة، ثم نتحقق بدراسات حالات وتجارب سريرية.",
    badges: {
      geminiWithSearch: "Gemini 3.0 + بحث Google",
      rounds: "الجولات: 3",
      references: "المراجع: استشهادات داخل النص + مصادر مُنتقاة",
    },
    toastSuccess: "تم وضع البحث المتعمّق في قائمة الانتظار. سنبلغك عند اكتماله.",
    toastError: "تعذّر بدء البحث المتعمّق. حاول مرة أخرى.",
    paymentRequiredToast: "أضف أرصدة لبدء بحث متعمّق.",
  },
  previousSearches: {
    title: "عمليات البحث السابقة",
    description: "اختر تقريرًا لعرض النتائج الكاملة وتفصيل الجولات والمراجع.",
    empty: "لا توجد عمليات بحث بعد. ابدأ أول بحث متعمّق أعلاه.",
  },
  reportViewer: {
    disclaimer:
      "يعمل البحث المتعمّق حاليًا عبر ثلاث جولات آلية. النتائج ليست بديلًا عن المشورة الطبية.",
    emptyTitle: "تقرير البحث المتعمّق",
    emptyDescription: "اختر عملية بحث سابقة لمراجعة النتائج.",
    emptyHelper: "ابدأ بحثًا جديدًا لإنتاج تقرير مُخصص يتضمن استشهادات داخل النص.",
    headerTitle: "Gemini البحث المتعمّق",
    status: {
      completed: "مكتمل",
      failed: "فشل",
      researching: "جارٍ البحث",
      queued: "قيد الانتظار",
      round1: "الجولة 1: مسح المشهد (واسع)",
      round2: "الجولة 2: تعمّق",
      round3: "الجولة 3: تحقّق",
      generating: "جارٍ إنشاء التقرير النهائي…",
    },
    progressLabel: "تقدّم الجولات",
    patientContext: {
      title: "سياق المريض",
      description: "لقطة + مؤشرات حيوية تمت مشاركتها مع خدمة البحث.",
      contextTitle: "لقطة السياق",
      contextEmpty: "لا تتوفر لقطة سياق.",
      biomarkerTitle: "ملخّص المؤشرات الحيوية",
      biomarkerEmpty: "لا توجد بيانات مؤشرات حيوية.",
    },
    rounds: {
      title: "جولات البحث",
      description: "كل جولة تبني على سابقتها لإبراز أدلة أعلى جودة.",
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
      description:
        "تصدير بصيغة Markdown يُنشأ بعد اكتمال جميع الجولات، مع استشهادات داخل النص.",
      pending: "سيظهر التقرير النهائي عند اكتمال جميع الجولات.",
    },
    references: {
      title: "المراجع",
      description: "تتطابق الاستشهادات داخل النص مع قائمة المصادر أدناه.",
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
    empty: "ستظهر الاستشهادات هنا عند اكتمال جولة واحدة على الأقل.",
    viewSource: "عرض المصدر",
    publishedPrefix: "نُشر: ",
    accessedPrefix: "تم الاطلاع: ",
  },
} as const;

export const ar: TranslationDictionary = {
  languageName: "العربية",
  common: {
    home: "الرئيسية",
    actions: {
      signIn: "تسجيل الدخول",
      signUp: "إنشاء حساب",
      getStarted: "ابدأ مجانًا",
      startFreeToday: "ابدأ مجانًا اليوم",
      seeHowItWorks: "كيف يعمل",
    },
    languageSwitcher: {
      label: "اللغة",
      placeholder: "اختر لغة",
    },
    passwordField: {
      show: "إظهار كلمة المرور",
      hide: "إخفاء كلمة المرور",
    },
  },
  landing: {
    hero: {
      badge: "إرشادات من خلال الأبحاث والتجارب السريرية",
      title: "تنقل في رحلتك الصحية بثقة",
      highlight: "رحلتك، قراراتك، دعمنا",
      description:
        "بولاريس هنا لدعمك أنت وأحبائك. تقدم منظومة الذكاء الاصطناعي المتعاطفة لدينا رؤى واضحة وشخصية، مما يمكّنك من اتخاذ قرارات مستنيرة وواثقة بشأن صحتك، في كل خطوة على الطريق.",
      primaryCta: "ابدأ رحلتk",
      secondaryCta: "تعرف على كيفية مساعدتنا",
      trustBadges: [
        "البدء مجاني دائمًا",
        "لا حاجة لبطاقة ائتمان",
        "خصوصيتك هي أولويتنا القصوى",
      ],
    },
    patients: {
      badge: "للمرضى والعائلات",
      heading: "اكتشاف خيارات علاج أفضل معًا.",
      description:
        "من خلال الجمع بين تحليل الذكاء الاصطناعي المتقدم ودفء شبكة الدعم الخاصة بك، فإن بولاريس هو شريكك من فهم التشخيص إلى استكشاف التجارب السريرية التي تجلب أملًا جديدًا.",
      cta: "ابدأ رحلة المريض الخاصة بك",
      features: {
        aiCompanion: {
          title: "رفيقك الصحي الشخصي بالذكاء الاصطناعي",
          description:
            "رفيقك في الذكاء الاصطناعي موجود هنا للاستماع وفهم قصة صحتك الكاملة. يساعد في توضيح الأبحاث وشرح نتائج الاختبارات وإعدادك للمواعيد وإرشادك بلطف نحو خيارات العلاج الشخصية والتجارب السريرية.",
        },
        supportTeam: {
          title: "دائرة دعمك، قريبة دائمًا",
          description:
            "أنت لست وحدك أبدًا في هذه الرحلة. قم بدعوة العائلة والأصدقاء بسهولة لمساعدتك في إدارة المواعيد وتتبع تقدمك واتخاذ القرارات المهمة معك معًا.",
        },
        documentHub: {
          title: "مركز المستندات الآمن الخاص بك",
          description:
            "مكان آمن وبسيط لتحميل وتنظيم ومشاركة مستنداتك الطبية. من نتائج المختبر إلى تقارير التصوير، يتم تنظيم كل شيء ويمكن الوصول إليه متى احتجت إليه.",
        },
      },
    },
    caregivers: {
      badge: "لفريق الدعم الخاص بك",
      heading: "ادعم من تحب بوضوح وثقة.",
      description:
        "سواء كنت فردًا من العائلة أو صديقًا أو مقدم رعاية محترفًا، يوفر بولاريس الأدوات والرؤى التي تحتاجها لتقديم أفضل دعم ممكن.",
      cta: "انضم إلى فريق الدعم",
      features: {
        monitor: {
          title: "نظرة واضحة على رحلتهم",
          description:
            "تُظهر لك لوحة معلومات واحدة مشتركة حالة كل مريض دعاك، حتى تتمكن من البقاء على اطلاع في لمحة دون الحاجة إلى الاتصال أو إرسال رسالة نصية.",
        },
        coordinate: {
          title: "تنسيق رعاية سلس",
          description:
            "تواصل بشكل مباشر وآمن مع المرضى. احصل على تحديثات في الوقت الفعلي حول الأعراض والأدوية والمواعيد، كل ذلك في مكان واحد.",
        },
        assistant: {
          title: "مساعد ذكاء اصطناعي لفريقك",
          description:
            "احصل على رؤى تعتمد على البيانات وتحليل الاتجاهات للتحضير لزيارات الطبيب. اشعر بالثقة مع العلم بالأسئلة التي يجب طرحها وكيفية دعمهم على أفضل وجه.",
        },
      },
    },
    howItWorks: {
      heading: "البدء بسيط",
      description:
        "لا حاجة إلى إعداد أو تدريب معقد. فقط بضع خطوات سهلة لبدء تنسيق الرعاية.",
      steps: {
        create: {
          step: "1",
          title: "أنشئ حسابك",
          description:
            "التسجيل كمريض أو عضو في فريق الدعم سريع وسهل - يستغرق أقل من دقيقتين.",
        },
        connect: {
          step: "2",
          title: "Connect Your Care Circle",
          description:
            "يمكن للمرضى دعوة العائلة أو الأصدقاء أو مقدمي الرعاية للانضمام إلى دائرتهم. يقبل أعضاء فريق الدعم ببساطة الدعوة للاتصال.",
        },
        manage: {
          step: "3",
          title: "إدارة رحلتك الصحية معًا",
          description:
            "ابدأ في تحميل المستندات وتتبع الأعراض والمراسلة الآمنة وتلقي رؤى مفيدة مدعومة بالذكاء الاصطناعي.",
        },
      },
    },
    testimonials: {
      heading: "قصص حقيقية عن الأمل والتمكين",
      description:
        "استمع إلى المرضى والعائلات الذين وجدوا مسارات جديدة للمضي قدمًا مع بولاريس.",
      list: {
        sarah: {
          quote:
            "وجد بولاريس تجربة سريرية لم أكن لأكتشفها بمفردي أبدًا. ساعدني الذكاء الاصطناعي على فهم كيف يمكن أن يساعد وضعي المحدد، وكانت عائلتي هناك لدعم قراري. لقد جلب لنا الكثير من الأمل.",
          author: "سارة م.",
          role: "مريض",
        },
        david: {
          quote:
            "كشف تحليل الذكاء الاصطناعي عن نهج علاجي جديد لم يفكر فيه طبيب والدتي. أحضرنا المعلومات إلى موعدها التالي، وأدى ذلك إلى تغيير إيجابي في خطة علاجها.",
          author: "ديفيد ل.",
          role: "ابن وداعم",
        },
        jennifer: {
          quote:
            "يقدم بولاريس كل أسبوع أحدث الأبحاث ذات الصلة بحالة والدي. نشعر بمزيد من القوة مع العلم أننا لا نفوت الخيارات التي قد تغير حياتنا. تبقينا لوحة المعلومات جميعًا على نفس الصفحة.",
          author: "جينيفر ك.",
          role: "ابنة ومنسقة رعاية",
        },
      },
    },
    cta: {
      heading: "ابدأ رحلتك نحو خيارات علاج أفضل اليوم.",
      description:
        "انضم إلى مجتمع من المرضى يجدون أملًا جديدًا من خلال الأبحاث المدعومة بالذكاء الاصطناعي ومطابقة التجارب السريرية، كل ذلك بينما تكون محاطًا بحب ودعم العائلة والأصدقاء.",
      primaryCta: "ابدأ رحلتك مجانًا",
      secondaryCta: "تسجيل الدخول إلى حسابك",
      footnote: "البدء مجاني • لا حاجة لبطاقة ائتمان • أنت المتحكم",
    },
    footer: {
      description:
        "مساعدتك أنت وأحبائك على التنقل في طريق نحو صحة أفضل مع الذكاء الاصطناعي الرحيم ودعم المجتمع.",
      product: {
        title: "المنتج",
        links: {
          patients: "للمرضى والعائلات",
          support: "لفرق الدعم",
          features: "الميزات",
          pricing: "التسعير",
        },
      },
      company: {
        title: "الشركة",
        links: {
          about: "معلومات عنا",
          privacy: "سياسة الخصوصية",
          terms: "شروط الخدمة",
          security: "الأمان",
        },
      },
      support: {
        title: "الدعم",
        links: {
          docs: "التوثيق",
          help: "مركز المساعدة",
          contact: "اتصل بنا",
        },
      },
      legal:
        "© {year} {app}. كل الحقوق محفوظة. هذه الخدمة مخصصة لأغراض إعلامية فقط وليست بديلاً عن المشورة الطبية المتخصصة أو التشخيص أو العلاج. اطلب دائمًا مشورة طبيبك أو غيره من مقدمي الرعاية الصحية المؤهلين بشأن أي أسئلة قد تكون لديك بشأن حالة طبية.",
    },
  },
  legal: {
    documents: legalDocuments.ar,
  },
  auth: {
    common: {
      emailLabel: "البريد الإلكتروني",
      passwordLabel: "كلمة المرور",
      nameLabel: "الاسم الكامل",
      newPasswordLabel: "كلمة المرور الجديدة",
      confirmPasswordLabel: "تأكيد كلمة المرور الجديدة",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "أدخل كلمة المرور الخاصة بك",
      namePlaceholder: "أدخل اسمك الكامل",
      forgotPasswordLink: "هل نسيت كلمة المرور؟",
      backToSignIn: "العودة إلى تسجيل الدخول",
      orContinue: "أو المتابعة عبر",
      socialLoginWith: "متابعة باستخدام {provider}",
      sessionExpired:
        "لأمانك، انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى للمتابعة.",
    },
    signIn: {
      title: "مرحبًا بعودتك",
      description: "سجل الدخول إلى حسابك لمواصلة رحلتك.",
      button: "تسجيل الدخول",
      buttonLoading: "جارٍ تسجيل الدخول...",
      noAccount: "ليس لديك حساب؟",
      noAccountCta: "أنشئ واحدًا الآن",
    },
    signUp: {
      title: "أنشئ حسابك",
      description:
        "انضم إلى مجتمعنا للحصول على رؤى صحية ودعم شخصي. البدء مجاني.",
      roleLegend: "كيف تنضم إلينا اليوم؟",
      roleHelper:
        "يساعدنا هذا في تخصيص تجربتك. يشمل 'فريق الدعم' العائلة والأصدقاء وأي شخص يساعد في الرعاية.",
      roles: {
        patient: {
          label: "أنا مريض أو فرد من العائلة",
          description: "أنا أتصفح رحلة صحية لنفسي أو لأحد أفراد أسرتي.",
        },
        caregiver_support: {
          label: "أنا عضو في فريق دعم",
          description: "أنا أساعد شخصًا ما من خلال تقديم الرعاية والدعم.",
        },
      },
      button: "إنشاء حساب",
      buttonLoading: "جارٍ إنشاء الحساب...",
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
      hasAccountCta: "تسجيل الدخول هنا",
    },
    forgotPassword: {
      title: "هل نسيت كلمة المرور؟",
      description:
        "لا مشكلة. أدخل عنوان بريدك الإلكتروني أدناه وسنرسل لك رابطًا لإعادة تعيينه.",
      placeholder: "أدخل عنوان بريدك الإلكتروني",
      button: "إرسال رابط إعادة التعيين",
      buttonLoading: "جارٍ الإرسال...",
    },
    resetPassword: {
      title: "تعيين كلمة مرور جديدة",
      description:
        "أنشئ كلمة مرور جديدة وقوية لحسابك. يجب أن تتكون من 8 أحرف على الأقل.",
      button: "إعادة تعيين كلمة المرور",
      buttonLoading: "جارٍ إعادة التعيين...",
    },
    completeProfile: {
      titleTemplate: "مرحبًا بك، {name}! لنقم بإعداد ملفك الشخصي.",
      description:
        "ستساعدنا بعض التفاصيل الإضافية على تخصيص تجربتك وربطك بالموارد المناسبة.",
      roleLegend: "ما هو دورك الأساسي؟",
      roleHelper:
        "يساعدنا هذا على فهم كيفية استخدامك لـ Polaris. يمكنك دائمًا تغيير هذا لاحقًا.",
      button: "إكمال الملف الشخصي",
      buttonLoading: "جارٍ الحفظ...",
    },
  },
  notFound: {
    message: "عفوًا! لا يمكننا العثور على تلك الصفحة.",
    detail:
      "يبدو أن الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها. دعنا نعيدك إلى المسار الصحيح.",
  },
  todos: {
    title: "المهام",
    addTask: "إضافة مهمة",
    createTaskTitle: "إنشاء مهمة جديدة",
    createTaskDescription:
      "أضف مهمة جديدة مع التفاصيل والأولوية وتاريخ الاستحقاق.",
    noTasksFound: "لم يتم العثور على مهام",
    noTasksFoundDetail: "حاول تعديل عوامل التصفية أو إنشاء مهمة جديدة.",
    filters: {
      allTasks: "كل المهام",
      overdue: "متأخرة",
      dueToday: "تستحق اليوم",
      thisWeek: "هذا الاسبوع",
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
      addingTask: "جارٍ الإضافة...",
    },
    item: {
      overdueBy: "متأخرة بـ",
      due: "تستحق",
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
      dashboard: "لوحة التحكم",
      users: "المستخدمون",
      patients: "المرضى",
      systemSettings: "إعدادات النظام",
      roles: "الأدوار",
      permissions: "الصلاحيات",
      settings: "الإعدادات",
      cache: "إدارة الذاكرة المؤقتة",
    },
    userMenu: {
      accountSettings: "إعدادات الحساب",
      logout: "تسجيل الخروج",
      avatarAlt: "صورة المستخدم",
    },
    dashboard: {
      metaTitle: "لوحة التحكم",
      breadcrumb: "لوحة التحكم",
      greetingTemplate: "👋 أهلاً، {name}",
      description: "راقب عمليات السوق، الحملات، التصدير والمدفوعات.",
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
      },
      toasts: {
        statusUpdated: "تم تحديث حالة الحملة",
        statusUpdateFailed: "تعذر تحديث الحالة",
        payoutQueued: "تم إدراج دفعة المدفوعات في الطابور",
        payoutQueueFailed: "تعذر إدراج المدفوعات في الطابور",
        exportRequested: "تم إرسال طلب التصدير",
        exportRequestFailed: "تعذر طلب التصدير",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "محادثات المساعد الذكي (قراءة فقط)",
      bannerDescription:
        "أنت تعرض سجل محادثات المريض مع المساعد. لا يمكن لفريق الدعم الإرسال نيابة عن المريض.",
      cardTitle: "المساعد الذكي",
      cardDescription: "اطلع على محادثات المريض مع المساعد.",
      empty: "لم يبدأ المريض أي محادثات مع المساعد بعد.",
      sidebarTitle: "المحادثات",
      threadFallbackTitle: "محادثة بلا عنوان",
      startedTemplate: "بدأت قبل {distance}",
      selectThread: "اختر محادثة لعرض الرسائل",
      noMessages: "لا توجد رسائل في هذه المحادثة.",
      readOnlyNote:
        "عرض للقراءة فقط. لا يمكن لفريق الدعم الإرسال في هذا المسار.",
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
      },
      selectThreadPrompt: "اختر محادثة لعرض الرسائل",
      quickRepliesLabel: "ردود سريعة:",
      quickRepliesPlaceholder: "اختر القالب",
      textareaPlaceholder: "اكتب رسالتك...",
      send: "إرسال",
      sending: "جارٍ الإرسال...",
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
    },
  },
  dashboard: {
    title: "لوحة التحكم",
    uploadDocument: "تحميل مستند",
    reviewTimeline: "مراجعة الخط الزمني",
    inviteSupportTeam: "دعوة عضو فريق الدعم",
    getSecondOpinion: "رأي ثان",
    greeting: "مرحباً، {preferredName}!",
    deepSearch: deepSearchAr,
    overview: {
      title: "لوحة التحكم الخاصة بك",
      breadcrumb: "نظرة عامة",
      welcomeBack: "مرحباً بعودتك",
      healthSummary: "إليك ملخص صحتك الحالي.",
      pendingReviews: "المهام القادمة",
      document: "مستند",
      documents: "مستندات",
      upcomingEvents: "الأحداث القادمة",
      none: "لا يوجد",
      assistantStatus: "حالة تحليل الإرشادات",
      ready: "جاهز",
      wakingUp: "يستيقظ",
      totalDocuments: "إجمالي المستندات",
      timelineEventsTracked: "أحداث الخط الزمني المتعقبة",
      biomarkersTracked: "المؤشرات الحيوية المتعقبة",
      selfReportsThisWeek: "التقارير الذاتية هذا الأسبوع",
      latestDocuments: "أحدث المستندات",
      latestDocumentsDescription: "المستندات التي أضفتها مؤخراً وحالتها.",
      buildYourHealthRecord: "أنشئ سجلك الصحي",
      buildYourHealthRecordDescription:
        "ابدأ بتحميل سجلك الطبي الأول. سيقوم Polaris بتنظيمه تلقائياً وإنشاء ملخصات وإدخالات للخط الزمني لك.",
      uploadDocumentAction: "تحميل مستند",
      autoExtractTip:
        "يقوم Polaris باستخراج التشخيصات والأدوية والمؤشرات الحيوية تلقائياً بحيث تظهر عبر المحور في غضون ثوانٍ.",
      untitledDocument: "مستند بدون عنوان",
      uploaded: "تم التحميل",
      recentTimelineEvents: "أحداث الخط الزمني الأخيرة",
      recentTimelineEventsDescription:
        "المعالم والأنشطة الرئيسية من رحلتك الصحية.",
      timelineStartsHere: "يبدأ خطك الزمني الصحي من هنا",
      timelineStartsHereDescription:
        "عند إضافة المستندات، ستظهر المعالم الرئيسية تلقائياً. يمكنك أيضاً إضافة الأحداث الخاصة بك، مثل المواعيد أو العلاجات.",
      openTimeline: "افتح الخط الزمني",
      visitBrief: "هل تحتاج إلى ملخص زيارة؟",
      visitBriefDescription:
        "ابدأ إدخالاً في الخط الزمني لإنشاء ملخص قابل للطباعة لموعدك التالي.",
      createTimelineEntry: "إنشاء إدخال في الخط الزمني",
      biomarkerHighlights: "أبرز المؤشرات الحيوية",
      biomarkerHighlightsDescription:
        "أحدث نتائج المختبر الخاصة بك والرؤى المدعومة بالذكاء الاصطناعي.",
      trackedBiomarker: "مؤشر حيوي متعقب",
      trackedBiomarkers: "مؤشرات حيوية متعقبة",
      flaggedValue: "قيمة معلمة",
      flaggedValues: "قيم معلمة",
      trackFirstBiomarker: "تتبع أول مؤشر حيوي لك",
      trackFirstBiomarkerDescription:
        "سجل نتيجة مختبر حديثة لتتبع الاتجاهات والحصول على تنبيهات مدعومة بالذكاء الاصطناعي بشأن التغييرات المهمة.",
      logBiomarker: "تسجيل مؤشر حيوي",
      baselineLabsTip:
        "أحضر نتائج المختبر الأساسية من آخر 90 يوماً - سيسلط Polaris الضوء على القيم خارج النطاق على الفور.",
      observed: "لوحظ",
      range: "نطاق",
      selfReportedNotes: "ملاحظات مبلغ عنها ذاتياً",
      selfReportedNotesDescription: "إدخالات الأعراض والملاحظات الأخيرة.",
      entryLogged: "تم تسجيل الإدخال",
      entriesLogged: "تم تسجيل الإدخالات",
      categoryTracked: "فئة متعقبة",
      categoriesTracked: "فئات متعقبة",
      highSeverityNote: "ملاحظة ذات أهمية عالية",
      highSeverityNotes: "ملاحظات ذات أهمية عالية",
      captureHowYouFeel: "سجل شعورك",
      captureHowYouFeelDescription:
        "تساعد الملاحظات اليومية القصيرة فريق الرعاية الخاص بك على معرفة ما ينجح. ابدأ بالأعراض أو الحالة المزاجية أو آثار الأدوية.",
      addSelfReport: "إضافة تقرير ذاتي",
      sharingPatternTip:
        "هل تشارك نمطاً مع فريق الدعم الخاص بك؟ ضع علامة على ملاحظتك حتى يتلقوا التحديث في إحاطتهم.",
      symptom: "عرض:",
      unableToLoadDashboard: "تعذر تحميل لوحة التحكم",
      unableToLoadDashboardDescription:
        "يرجى تحديث الصفحة أو المحاولة مرة أخرى في غضون لحظات قليلة.",
      workflowIllustrations: {
        title: "رحلتك مع بولاريس",
        description:
          "حوّل السجلات الطبية الخام إلى خط زمني منظم ولوحة مؤشرات حيوية وإرشادات سريرية واضحة في ثلاث خطوات.",
        cta: "ابدأ الآن",
        steps: {
          uploadRecords: {
            title: "حمّل سجلاتك",
            description:
              "أسقط صور الأشعة والملاحظات وتقارير المختبر. يعيد بولاريس تنظيم كل صفحة ويستخرج تلقائيًا الواسمات الحيوية والأدوية وسياق الزيارة.",
            badge: "المستندات",
          },
          seeTimeline: {
            title: "اطّلع على خطك الزمني",
            description:
              "كل مستند يغذّي خط بولاريس الزمني، يبرز المحطات والواسمات الحيوية لتتابع الاتجاهات من دون جداول بيانات.",
            badge: "الخط الزمني",
          },
          reviewGuidelines: {
            title: "راجع الإرشادات",
            description:
              "إرشادات شاملة بأسلوب NCCN/ESMO تلخص ما ينطبق عليك وتبرز الفحوصات الناقصة وتجهزك لنقاشات واعية.",
            badge: "الإرشادات",
          },
        },
        advanced: {
          title: "أدوات متقدمة",
          badge: "ميزات احترافية",
          description: "مساعدون لأبحاث أعمق والتخطيط للرعاية.",
          tools: {
            secondOpinion: {
              title: "موجز الرأي الثاني",
              description:
                "حوّل سجل بولاريس إلى ملخص جاهز للطبيب يبرز المؤشرات الحيوية الأساسية والأسئلة والمتابعات المقترحة.",
              tag: "مراجعة الرعاية",
              highlights: ["موجزات الزيارة", "أسئلة المختصين"],
            },
            deepSearch: {
              title: "مساحة عمل البحث العميق",
              description:
                "اطرح أسئلة معقدة عبر مستنداتك وآخر الأبحاث ومجموعات البيانات المرجعية—يذكر بولاريس مصدر كل إجابة.",
              tag: "بحث",
              highlights: ["إجابات عبر المستندات", "أفكار محفوظة"],
            },
            trialMatching: {
              title: "مطابقة التجارب",
              description:
                "امسح فورًا تجارب الطب الدقيق المطابقة لمؤشراتك الحيوية وتشخيصك وموقعك وخط العلاج.",
              tag: "خيارات جديدة",
              highlights: ["مرشحات الأهلية", "متابعة بنقرة واحدة"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "لوحة تحكم فريق الدعم",
      breadcrumb: "نظرة عامة",
      welcomeBack: "مرحباً بعودتك، {name}!",
      supportingPatient: "أنت تدعم {count} مريض.",
      supportingPatients: "أنت تدعم {count} مرضى.",
      description:
        "هذا هو مكانك لإدارة الدعوات ومراجعة التحديثات والتواصل بأمان.",
      activePatients: "المرضى النشطون",
      secureAccess: "لديك وصول آمن",
      pendingInvitations: "الدعوات المعلقة",
      waitingResponse: "في انتظار ردك",
      unreadThreads: "المواضيع غير المقروءة",
      newMessages: "رسائل جديدة للمراجعة",
      activePatientsCount: "المرضى النشطون ({count})",
      secureAccessDescription: "لديك وصول آمن إلى المرضى التاليين.",
      readyToSupport: "جاهز للدعم",
      readyToSupportDescription:
        "بمجرد قبول المريض لدعوتك للانضمام إلى فريق الرعاية الخاص به، سيظهر هنا.",
      pendingInvitationsCount: "الدعوات المعلقة ({count})",
      acceptInvitations: "اقبل هذه الدعوات لبدء التعاون في رحلتهم الصحية.",
      allCaughtUp: "تمت المتابعة بالكامل",
      noPendingInvitations: "ليس لديك دعوات معلقة في الوقت الحالي.",
      relationship: "العلاقة:",
      unreadMessages: "رسائل غير مقروءة",
      upToDate: "محدث",
      joined: "انضم",
      invited: "مدعو",
      viewMessages: "عرض الرسائل",
      manageAccess: "إدارة الوصول",
      invitationPending: "الدعوة معلقة",
      reviewInvitation: "مراجعة الدعوة",
      justNow: "الآن",
    },
    documents: {
      title: "مركز المستندات",
      breadcrumb: "المستندات",
      pageTitle: "مركز المستندات الخاص بك",
      pageDescription:
        "هذا هو مكانك المركزي لجميع السجلات الصحية. تتبع حالتها واطلع على الرؤى المدعومة بالذكاء الاصطناعي عند إنشائها.",
      upload: {
        dragDrop: "اسحب وأسقط المستندات هنا، أو ",
        browse: "استعرض الملفات",
        acceptsTemplate: "يدعم ملفات PDF وJPEG وPNG · حتى {size}MB لكل ملف",
        features: {
          triage: {
            title: "فرز ذكي",
            description:
              "يتم وضع المستندات في قائمة انتظار الاستخراج بالذكاء الاصطناعي فور تحميلها.",
          },
          storage: {
            title: "تخزين آمن",
            description:
              "تُشفَّر الملفات أثناء التخزين ولا تغادر منطقة Cloudflare الخاصة بك مطلقًا.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} ليس نوع ملف مقبولاً.",
          tooLargeTemplate: "{file} يتجاوز الحد {size}MB.",
          successTemplate: "تم تحميل {file} بنجاح.",
          unexpectedResponse: "استجابة غير متوقعة من الخادم.",
          uploadFailed: "فشل تحميل الملف. يرجى المحاولة مرة أخرى.",
          unreachable: "تعذر الوصول إلى الخادم.",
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
        uploaded: "تم التحميل",
        source: "المصدر",
        assistantQuickTake: "نظرة سريعة من المساعد",
        notSummarized:
          "لم يتم تلخيص هذا المستند بعد. أعد محاولة الاستيعاب لإنشاء عرض سردي.",
        tokensProcessed: "تمت معالجة {count} رمز",
        highlightedFindings: "النتائج المميزة",
        fullText: "النص الكامل",
        clinicalNotes: "ملاحظات سريرية",
        original: "الأصلي",
        inlineViewer: "عارض مضمن",
        structuredTextNotAvailable:
          "النص المهيكل غير متوفر لهذا المستند بعد. أعد محاولة الاستيعاب بمجرد اكتمال التعرف الضوئي على الحروف.",
        reviewTab: "مراجعة",
        reviewInstructions:
          "حرّر ملخص Markdown أدناه. ستستبدل التغييرات مخرجات Gemini الظاهرة في تبويب النص الكامل.",
        reviewPlaceholder:
          "أضف نسخة Markdown المنسقة التي تريد أن يقرأها المرضى والمساعد.",
        markAsReviewed: "وضع علامة تمت المراجعة",
        reviewOptionalLabel: "خطوة اختيارية",
        notReviewedYet: "لم تتم المراجعة بعد.",
        reviewStatusNotReviewed: "غير مُراجع",
        reviewedByCareTeam: "مراجع من فريق الرعاية",
        reprocessWithGemini: "إعادة المعالجة عبر Gemini",
        reprocessing: "جارٍ إعادة المعالجة…",
        extractionDetails: "تفاصيل الاستخراج",
        extractionModelLabel: "النموذج",
        extractionLatencyLabel: "زمن الاستجابة",
        extractionFileSizeLabel: "حجم الملف",
        extractionStrategyLabel: "الاستراتيجية",
        extractionReviewedLabel: "المراجعة",
        manualReviewLabel: "مراجعة يدوية",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "صورة Gemini",
        downloadOriginal: "تنزيل الأصلي",
        addNotePlaceholder: "أضف ملاحظة أو ملاحظة...",
        contextOptional: "السياق (اختياري)",
        useSelectedText: "استخدام النص المحدد",
        pasteExcerptPlaceholder:
          "الصق مقتطفًا ذا صلة أو دع Polaris يلتقط تمييزًا.",
        maxCharacters: "500 حرف كحد أقصى. يتم حفظ التحديد مع ملاحظتك.",
        saving: "جارٍ الحفظ...",
        saveNote: "حفظ الملاحظة",
        notesAndHighlights: "الملاحظات والإبرازات",
        noAnnotations:
          "لا توجد تعليقات توضيحية حتى الآن. التقط الوجبات السريعة أو الأسئلة لمناقشتها مع فريق الرعاية الخاص بك.",
        added: "تمت الإضافة",
        documentMetadata: "البيانات الوصفية للمستند",
        operationalDetails: "التفاصيل التشغيلية والتتبع.",
        priority: "أولوية",
        version: "v{version}",
        uploadedLabel: "تم التحميل",
        checksum: "المجموع الاختباري",
        lastUpdate: "آخر تحديث",
        archived: "مؤرشف",
        downloadOriginalButton: "تنزيل الأصلي",
        openInNewTab: "فتح في علامة تبويب جديدة",
        documentDetails: "تفاصيل المستند",
        titleLabel: "العنوان",
        titlePlaceholder: "على سبيل المثال تقرير التصوير بالرنين المغناطيسي",
        documentTypeLabel: "نوع المستند",
        documentTypePlaceholder: "نتيجة مختبر، تصوير، إحالة...",
        saveChanges: "حفظ التغييرات",
        retryIngestion: "إعادة محاولة الاستيعاب",
        jobStatus: {
          completed: "مكتمل",
          failed: "فشل",
          canceled: "ملغى",
          needsManualReview: "يحتاج إلى مراجعة يدوية",
          queued: "في قائمة الانتظار",
          processing: "جارٍ المعالجة...",
          contentIngestion: "جارٍ استيعاب المحتوى...",
          geminiExtraction: "جارٍ استخراج Gemini...",
          structuredExtraction: "جارٍ الاستخراج المهيكل...",
          entityPersistence: "جارٍ استمرار الكيان...",
        },
        requeuing: "إعادة الانتظار...",
        retryIngestionDescription:
          "يعيد إرسال هذا المستند إلى قائمة انتظار الاستيعاب. استخدمه إذا كان عالقًا في المعالجة أو فشل مؤخرًا.",
        returnToStandardPriority: "العودة إلى الأولوية القياسية",
        escalateToHighPriority: "تصعيد إلى أولوية عالية",
        standardPriorityDescription:
          "الأولوية القياسية توجه المستند عبر قائمة انتظار الدُفعات المعتادة.",
        highPriorityDescription:
          "الأولوية العالية تنقل المستند إلى قائمة الانتظar المعجلة.",
        updating: "جارٍ التحديث...",
        dangerZone: "منطقة الخطر",
        dangerZoneDescription:
          "يؤدي الحذف إلى إزالة هذا المستند والرؤى المرتبطة به.",
        deleteDocument: "حذف المستند",
        deleteDocumentTitle: "هل تريد حذف هذا المستند؟",
        deleteDocumentDescription:
          "لا يمكن التراجع عن هذا الإجراء. سيتم حذف الملف الأصلي والتعليقات التوضيحية ورؤى الذكاء الاصطناعي.",
        cancel: "إلغاء",
        delete: "حذف",
        deleting: "جارٍ الحذف...",
        aiInsight: "رؤية الذكاء الاصطناعي",
        summariesGenerated: "ملخصات تم إنشاؤها من محتويات المستند المخصبة.",
        notProcessed: "لم تتم معالجة هذا المستند بواسطة المساعد بعد.",
        tokensProcessedLabel: "الرموز المميزة التي تمت معالجتها: {count}",
        processingHistory: "سجل المعالجة",
        queueAttempts: "محاولات قائمة الانتظار وإعادة المحاولة ومعلومات الخطأ.",
        noJobs: "لم يتم تسجيل أي وظائف لهذا المستند بعد.",
        queued: "في قائمة الانتظار",
        status: "الحالة",
        attempts: "المحاولات",
        completed: "مكتمل",
        error: "خطأ",
        extractedEntities: "الكيانات المستخرجة",
        structuredValues: "القيم المهيكلة التي تم التقاطها أثناء التحليل.",
        noEntities: "لم يتم استخراج أي كيانات مهيكلة.",
        type: "النوع",
        value: "القيمة",
        confidence: "الثقة",
        revisionHistory: "سجل المراجعة",
        loggedActions: "الإجراءات المسجلة وأحداث الإصدار لهذا المستند.",
        exportAudit: "تصدير التدقيق (CSV)",
        noRevisions: "لم يتم تسجيل أي أحداث مراجعة بعد.",
      },
      list: {
        error: {
          title: "حدثت مشكلة أثناء تحميل المستندات الخاصة بك.",
          retryLabel: "حاول مرة أخرى",
        },
        filters: {
          all: "الكل",
          pending: "قيد الانتظار",
          processing: "قيد المعالجة",
          manual_review: "مراجعة يدوية",
          ready: "جاهز",
          failed: "فشل",
          archived: "مؤرشف",
        },
        table: {
          document: "المستند",
          status: "الحالة",
          priority: "الأولوية",
          uploaded: "تاريخ التحميل",
          queueStatus: "حالة قائمة الانتظار",
          summary: "الملخص",
          aiStatus: "حالة الذكاء الاصطناعي",
          queueStatusNoJobs: "لا توجد مهام قيد الانتظار",
          queueStatusWaitingTemplate: "في انتظار التحليل منذ {time}",
          queueStatusNotAvailable: "غير متوفر",
          summaryAwaiting: "في انتظار ملخص الذكاء الاصطناعي",
          aiInsight: "رؤية الذكاء الاصطناعي",
          documentUntitled: "مستند بدون عنوان",
          documentUnknownType: "نوع غير معروف",
          mobileViewDetails: "عرض التفاصيل",
          mobileDownload: "تنزيل",
          mobileShowingTemplate: "عرض {count} مستند",
        },
        empty: {
          message:
            "لا توجد مستندات تطابق عامل التصفية الحالي. جرّب اختيار حالة أخرى.",
        },
        rowActions: {
          ariaLabel: "فتح إجراءات المستند",
          viewDetails: "عرض التفاصيل",
          downloadOriginal: "تنزيل الملف الأصلي",
          delete: "حذف",
          confirmTitle: "حذف المستند؟",
          confirmDescription:
            "سيؤدي ذلك إلى إزالة المستند وجميع البيانات المرتبطة به، بما في ذلك أحداث الخط الزمني والمؤشرات الحيوية والرؤى وملاحظاتك والملخصات المخزّنة مؤقتًا. لا يمكن التراجع عن هذا الإجراء.",
          confirmCancel: "إلغاء",
          confirmDelete: "حذف",
          confirmDeleting: "جارٍ الحذف…",
          toastDeleted: "تم حذف المستند.",
        },
      },
    },
    assistant: {
      breadcrumb: "المساعد",
      heroTitle: "مساحة عمل المساعد الذكي",
      heroDescription:
        "تابع محادثاتك، استخدم الأسئلة السريعة، وتلقَّ ردودًا من الذكاء الاصطناعي في الوقت الفعلي تراعي سياق حالتك.",
      sidebar: {
        title: "المحادثات",
        description:
          "ارجع إلى محادثة سابقة أو ابدأ محادثة جديدة من نقطة مريحة لك.",
        newChatAria: "بدء محادثة جديدة",
        empty:
          "لا توجد محادثات بعد. ابدأ محادثة جديدة لبدء رحلتك مع المساعد الذكي.",
      },
      header: {
        newConversation: "محادثة جديدة",
        updatedAgo: "تم التحديث منذ {distance}",
        readyFirstMessage: "جاهزون لتلقّي رسالتك الأولى",
        messagesCount: "{count} رسالة",
      },
      input: {
        placeholder:
          "اطلب من المساعد تلخيصات، خطوات تالية، أو متابعة لما يشغلك…",
      },
      toasts: {
        sendFailed: "تعذّر إرسال الرسالة. يرجى المحاولة مرة أخرى.",
        selectConversation: "يرجى اختيار محادثة قبل إرسال رسالة.",
        waitStreaming: "يرجى الانتظار حتى تكتمل الاستجابة الحالية.",
      },
      stats: {
        online: "متصل وجاهز",
        idle: "غير نشط حاليًا",
        prompts: "الطلبات",
        responses: "الردود",
        thisWeek: "هذا الأسبوع",
        flagged: "معلَّمة",
        biomarkers: "المؤشرات الحيوية",
        latestDoc: "أحدث مستند:",
        untitled: "بدون عنوان",
        nextEvent: "الحدث التالي:",
        onDate: "في",
      },
      empty: {
        title: "ابدأ محادثتك",
        description:
          "اسأل عن مستنداتك، استعد للمواعيد القادمة، أو اطلب ملخصات جاهزة للمشاركة مع فريق الدعم. المساعد بالذكاء الاصطناعي هنا ليدعمك في كل خطوة.",
        features: {
          documentAnalysis: "تحليل المستندات",
          visitPreparation: "الاستعداد للزيارة",
          healthSummaries: "ملخصات الحالة الصحية",
          biomarkerInsights: "رؤى حول المؤشرات الحيوية",
        },
      },
    },
    messages: {
      breadcrumb: "الرسائل",
      pageTitle: "الرسائل الآمنة",
      pageDescriptionPatient: "تواصل بأمان مع فريق الدعم الخاص بك.",
      pageDescriptionCaregiver: "تواصل بأمان مع مرضاك.",
      threadsTitle: "المحادثات",
      emptyThreads: {
        title: "لا توجد محادثات بعد",
        descriptionPatient: "ابدأ بدعوة أحد أفراد فريق الدعم إلى دائرة رعايتك.",
        descriptionCaregiver:
          "انتظر حتى يدعوك أحد المرضى للانضمام إلى فريق دعمه.",
      },
      selectThread: {
        title: "اختر محادثة",
        description: "اختر محادثة من القائمة لعرض الرسائل.",
      },
      threadItem: {
        noMessages: "لا توجد رسائل بعد",
      },
      input: {
        label: "اكتب رسالتك",
        placeholder: "اكتب رسالتك... (Cmd/Ctrl + Enter للإرسال)",
        shortcutHint: "اضغط Cmd/Ctrl + Enter للإرسال",
        sendAria: "إرسال الرسالة",
      },
      toasts: {
        sent: "تم إرسال الرسالة",
        sentLive: "تم إرسال الرسالة بنجاح",
        sendFailed: "تعذّر إرسال الرسالة",
      },
    },
    caregivers: {
      breadcrumb: "فريق الدعم",
      pageTitle: "فريق الدعم الخاص بي",
      pageDescriptionTemplate:
        "{name}، يمكنك دعوة أفراد العائلة أو الأصدقاء للوصول إلى بياناتك الصحية بأمان. يمكنك التحكم بمن يرى ماذا، ويمكنك إلغاء الوصول في أي وقت.",
      invite: {
        title: "دعوة عضو في فريق الدعم",
        description:
          "أرسل دعوة عبر البريد الإلكتروني. سيحتاج المدعو إلى إنشاء حساب أو تسجيل الدخول لقبولها.",
        form: {
          emailLabel: "البريد الإلكتروني",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "العلاقة (اختياري)",
          relationshipPlaceholder: "الأم، الزوج/الزوجة، صديق…",
          sendButton: "إرسال الدعوة",
        },
      },
      empty: {
        title: "لا يوجد أعضاء في فريق الدعم بعد",
        description:
          "ادعُ شخصًا موثوقًا لدعمك من خلال مشاركة بياناتك الصحية بأمان.",
      },
      active: {
        title: "فريق الدعم النشط ({count})",
        description: "هؤلاء الأعضاء قبلوا الدعوة ويمكنهم الوصول إلى بياناتك.",
      },
      pending: {
        title: "دعوات قيد الانتظار ({count})",
        description: "ننتظر أن يقبل أعضاء فريق الدعم دعواتهم.",
      },
      revoked: {
        title: "وصول تم إلغاؤه ({count})",
        description: "لم يعد لهؤلاء الأعضاء أي وصول إلى بياناتك.",
      },
      card: {
        access: {
          canEditTitle: "يمكنه تعديل البيانات",
          canEditDescription: "يمكن لهذا العضو إضافة بياناتك أو تعديلها.",
          viewOnlyTitle: "وصول للعرض فقط",
          viewOnlyDescription:
            "يمكن لهذا العضو رؤية التحديثات دون القدرة على تعديلها.",
          editToggleLabel: "صلاحيات التعديل",
          editToggleAriaEnable: "تفعيل صلاحيات التعديل لـ {name}",
          editToggleAriaDisable: "إيقاف صلاحيات التعديل لـ {name}",
        },
        meta: {
          invited: "تمت الدعوة في {time}",
          accepted: "تم القبول في {time}",
          revoked: "تم إلغاء الوصول في {time}",
        },
        revokeButton: "إلغاء الوصول",
        sendingInvitation: "جارٍ إرسال الدعوة...",
        pending: "قيد الانتظار",
        status: {
          pending: "قيد الانتظار",
          accepted: "تم القبول",
          revoked: "تم الإلغاء",
        },
      },
      toasts: {
        inviteSent: "تم إرسال الدعوة",
        accessRevoked: "تم إلغاء الوصول",
        permissionsUpdated: "تم تحديث صلاحيات فريق الدعم",
      },
    },
    patients: {
      breadcrumb: "مرضاي",
      pageTitle: "مرضاي",
      pageDescriptionTemplate:
        "{name}، لديك وصول آمن إلى بيانات المرضى الذين قاموا بدعوتك. يمكنك الاطلاع على سجلاتهم الصحية والتواصل معهم عبر الرسائل الآمنة.",
      empty: {
        title: "لا يوجد مرضى بعد",
        description:
          "انتظر حتى يدعوك أحد المرضى إلى فريق دعمه. بعد قبولك ستراهم هنا.",
      },
      active: {
        title: "مرضى نشطون ({count})",
        description: "لديك وصول إلى بيانات هؤلاء المرضى ورسائلهم.",
      },
      pending: {
        title: "دعوات قيد الانتظار ({count})",
        description: "هؤلاء المرضى دعوك، لكنك لم تقبل الدعوة بعد.",
      },
      card: {
        relationshipPrefix: "العلاقة: {relationship}",
        status: {
          pending: "قيد الانتظار",
          accepted: "تم القبول",
          revoked: "تم الإلغاء",
        },
        meta: {
          invited: "تمت الدعوة في {time}",
          accepted: "تم القبول في {time}",
        },
        actions: {
          message: "إرسال رسالة",
          acceptInvitation: "قبول الدعوة",
        },
        pending: "قيد الانتظار",
      },
    },
    timeline: {
      breadcrumb: "الخط الزمني",
      pageTitle: "الخط الزمني لصحتك",
      pageDescription:
        "يصبح كل مستند تتم معالجته تلقائيًا محطة مؤرخة في رحلتك الصحية. يمكنك تصفية الأحداث أو تصديرها أو إضافة أحداثك الخاصة متى احتجت إلى مزيد من التفاصيل.",
      dateRange: {
        all: "كل الفترات",
        last3m: "آخر 3 أشهر",
        last6m: "آخر 6 أشهر",
        last1y: "آخر سنة",
      },
      dateAgo: {
        today: "اليوم",
        daysAgoTemplate: "قبل {count} يومًا",
      },
      moreEventsTemplate: "+{count} أحداث أخرى",
      eventTypes: {
        milestone: "محطة مهمة",
        document: "مستند",
        biomarker: "مؤشر حيوي",
        appointment: "موعد",
        treatment: "علاج",
        alert: "تنبيه",
        medication: "دواء",
        diagnosis: "تشخيص",
        test: "فحص",
        scan: "تصوير",
        consultation: "استشارة",
        surgery: "عملية جراحية",
      },
      status: {
        completed: "مكتمل",
        pending: "قيد التنفيذ",
        cancelled: "أُلغي",
        upcoming: "قادِم",
      },
      severity: {
        low: "منخفض",
        medium: "متوسط",
        high: "مرتفع",
      },
      filters: {
        label: "تصفية أحداث الخط الزمني",
        placeholder: "تصفية حسب نوع الحدث",
        allEvents: "كل الأحداث",
      },
      views: { enhanced: "عرض محسّن", classic: "عرض تقليدي" },
      showingCount: "يتم عرض {filtered} من أصل {total} من الأحداث.",
      actions: { print: "طباعة الخط الزمني", exportCsv: "تصدير CSV" },
      empty:
        "لا توجد أحداث مطابقة لهذا الفلتر. سيواصل Polaris إضافة أحداث جديدة بمجرد اكتمال معالجة مستندات جديدة.",
      group: { unscheduled: "غير مجدول" },
      event: { sourceLinked: "المصدر: مستند مرتبط" },
      csv: {
        headers: {
          date: "التاريخ",
          type: "النوع",
          title: "العنوان",
          description: "الوصف",
          documentId: "معرّف المستند",
        },
      },
    },
    selfReports: {
      breadcrumb: "تقارير ذاتية",
      pageTitle: "ملاحظات مُدوَّنة ذاتيًا",
      pageDescription: "أعراض يومية، وتحديثات عن شعورك، وملاحظات تكتبها بنفسك.",
      filter: {
        label: "تصفية التقارير الذاتية",
        placeholder: "تصفية حسب الفئة",
        all: "كل الفئات",
      },
      empty:
        "لا توجد تقارير ذاتية لهذا الفلتر بعد. أضف ملاحظة جديدة ليبقى المساعد على اطّلاع بما يحدث معك.",
      list: {
        symptom: "العَرَض: {value}",
        severity: "الحدة: {value}",
      },
      dialog: {
        trigger: "إضافة ملاحظة",
        title: "إضافة تقرير ذاتي",
        description:
          "سجّل تحديثًا سريعًا حتى يتمكن المساعد وفريق رعايتك من متابعة التغيّرات بين الزيارات.",
        form: {
          categoryLabel: "الفئة",
          categoryPlaceholder: "مثلًا: عرض، مزاج",
          categorySuggestionsLabel: "فئات مقترحة",
          categorySuggestions: {
            symptom: "عرض",
            mood: "مزاج",
            medication: "دواء",
            treatment: "علاج",
            sleep: "نوم",
            energy: "طاقة",
          },
          recordedLabel: "تم التسجيل في",
          symptomLabel: "العَرَض (اختياري)",
          symptomPlaceholder: "ما الذي تغيّر؟",
          severityLabel: "الحدة",
          severityPlaceholder: "اختر مستوى الحدة",
          notesLabel: "ملاحظات",
          notesPlaceholder:
            "شارك ما تلاحظه، وكيف تشعر، وأي شيء تعتقد أنه مهم لفريقك.",
          saveButton: "حفظ الملاحظة",
          saving: "جارٍ الحفظ...",
          cancel: "إلغاء",
        },
      },
      toasts: {
        saved: "تم حفظ التقرير الذاتي.",
        saveError: "تعذّر حفظ هذه الملاحظة. يرجى المحاولة مرة أخرى.",
        invalid: "يرجى مراجعة الحقول المعلَّمة ثم المحاولة من جديد.",
      },
    },
    trials: {
      breadcrumb: "التجارب السريرية",
      pageTitle: "اكتشاف التجارب السريرية",
      pageDescriptionTemplate:
        "{name}، تجمع هذه النتائج بين توصيات Polaris وبحث سريري متعمّق. مرَّ على معايير الأهلية، طبّق عوامل التصفية، وأنشئ ملخصًا يمكنك مشاركته بثقة.",
      matching: {
        title: "محرك مطابقة التجارب السريرية",
        statusLabels: {
          pending: "قيد الانتظار",
          queued: "في قائمة الانتظار",
          processing: "قيد المعالجة",
          completed: "مكتمل",
          failed: "فشل",
          idle: "لم تبدأ المطابقة بعد",
        },
        descriptions: {
          recently: "مؤخرًا",
          completed: "اكتملت آخر عملية في {time}.",
          failed: "فشلت آخر محاولة في {time}.",
          failedWithError: "فشلت آخر محاولة في {time}: {error}",
          processing: "تجري عملية المطابقة الآن وقد تستغرق بضع دقائق.",
          queued: "ننتظر أن تعالج قائمة الانتظار طلب المطابقة الأحدث.",
          idle: "ابدأ مطابقة التجارب السريرية للحصول على توصيات.",
        },
        matches: {
          singular: "{count} تجربة محفوظة من آخر عملية.",
          plural: "{count} تجربة محفوظة من آخر عملية.",
          none: "لا توجد تجارب محفوظة بعد.",
        },
        updatedLabel: "تم التحديث في {time}",
        assessment: {
          label: "عمق التقييم",
          descriptionTemplate:
            "سنراجع بعمق أول {limit} تجربة (حتى {max}). {hint}",
          selectAria: "مُحدد عمق التقييم",
          placeholder: "اختر العمق",
          optionTemplate: "أفضل {count} تجربة",
          hints: {
            fastest: "أسرع تشغيل (~15 ثانية).",
            balanced: "عمق متوازن (~30-45 ثانية).",
            deeper: "مراجعة أعمق (~دقيقة واحدة).",
            thorough: "مراجعة شاملة (~أكثر من دقيقتين).",
          },
        },
        buttons: {
          running: "المطابقة قيد التنفيذ...",
          rerun: "إعادة تشغيل المطابقة",
          start: "ابدأ المطابقة",
        },
        paymentRequiredToast: "أضف أرصدة لتشغيل مطابقة التجارب أو التقييمات.",
      },
      empty: {
        title: "نجِد التجارب المناسبة لحالتك",
        description:
          "بينما يحلّل Polaris سجلاتك الصحية، ستظهر هنا التجارب السريرية التي قد تناسب ملفك الصحي الفريد.",
        ctaLabel: "العودة إلى المستندات",
      },
      wizard: {
        eligibility: {
          title: "تقييم الأهلية",
          description:
            "راجع أفضل النتائج وتعرّف كيف يتوافق ملفك الصحي مع معايير كل تجربة.",
        },
        filters: {
          title: "تصفية وإنشاء قائمة مختصرة",
          description:
            "استخدم عوامل تصفية مثل الموقع ومرحلة التجربة لتقليص قائمة الخيارات.",
        },
        share: {
          title: "مشاركة الملخص",
          description:
            "أنشئ ملخصًا واضحًا يمكنك مشاركته مع طبيبك أو فريق الدعم الخاص بك.",
        },
      },
      hero: {
        title: "مساعد اكتشاف التجارب السريرية",
        descriptionTemplate:
          "{name}، تجمع هذه النتائج بين توصيات Polaris وبحث سريري متعمّق. مرَّ على الأهلية، طبّق عوامل التصفية، وأنشئ ملخصًا يمكنك مشاركته بثقة.",
      },
      eligibility: {
        headerTitle: "أفضل التجارب الملائمة لك",
        headerDescriptionTemplate:
          "حلّل Polaris {total} تجربة وبرزت هذه النتائج باعتبارها الأقرب إلى ملفك الصحي.",
        continueToFilters: "المتابعة إلى عوامل التصفية",
        labels: {
          location: "الموقع",
          score: "الدرجة",
          matchedCriteria: "المعايير المتطابقة",
          noCriteria: "لا توجد معايير مذكورة",
          nextSteps: "الخطوات التالية / معلومات ناقصة",
          nothingOutstanding: "لا شيء بحاجة إلى متابعة",
          matchedOn: "تمت المطابقة في {time}",
        },
        infoTitle: "كيف يحسب Polaris درجة التوافق",
        infoDescription:
          "تأخذ طريقة التقييم في الاعتبار المؤشرات الحيوية ومرحلة المرض والعلاجات السابقة وموقعك. التجارب ذات الدرجات العالية غالبًا ما تكون مناسبة بشكل قوي وقد تحتاج فقط إلى بعض التفاصيل الإضافية لتأكيد الأهلية.",
        badge: {
          recommendation: "توصية من Polaris",
          research: "بحث متعمّق",
        },
        statusUnknown: "حالة غير معروفة",
      },
      filterBar: {
        country: "الدولة",
        decision: "القرار",
        phase: "المرحلة",
        copySelected: "انسخ المحدد ({count})",
        showingTemplate: "{count} من التجارب",
      },
      filters: {
        headerTitle: "تصفية وإنشاء قائمة مختصرة",
        subtextTemplate:
          "عرض {shown} من أصل {total} نتيجة. اختر التجارب التي تريد تضمينها في الملخص القابل للمشاركة.",
        recruitingFocus:
          "التركيز على {count} من التجارب التي تستقبل مشاركين حاليًا.",
        recruitingDisabled: "عرض جميع الحالات، بما في ذلك التجارب المغلقة.",
        actions: {
          selectAllFiltered: "تحديد جميع النتائج المُصفّاة",
          clearSelection: "مسح التحديد",
          continueToShare: "المتابعة إلى الملخص",
        },
        groups: {
          location: "الموقع",
          decision: "القرار",
          status: "الحالة",
          all: "الكل",
          recruiting: "يستقبل مشاركين الآن",
          statusHint:
            "يعرض مرشح الاستقطاب التجارب التي تستقبل مشاركين جددًا أولًا.",
        },
        card: {
          sourceRecommendation: "توصية",
          sourceResearch: "بحث",
          statusUnknown: "حالة غير معروفة",
          phasePrefix: "المرحلة {phase}",
          remote: "عن بُعد",
          scoreLabel: "الدرجة {score}",
          lastAssessed: "آخر تقييم {time}",
          origin: "المصدر: {origin}",
          includeInSummary: "تضمين في الملخص",
          selected: "مُختارة",
          addToSummary: "إضافة إلى الملخص",
        },
        empty:
          "لا توجد تجارب مطابقة لعوامل التصفية الحالية. جرّب توسيع المعايير قليلاً.",
      },
      share: {
        headerTitle: "ملخص جاهز للمشاركة",
        headerDescription:
          "اختر التجارب التي تريد إبرازها وأنشئ ملخصًا يمكن نسخه بسهولة ومشاركته مع فريق الدعم أو الأطباء.",
        actions: {
          back: "رجوع",
          preparing: "جارٍ التحضير…",
          copySummary: "نسخ الملخص ({count})",
        },
        info: {
          title: "لماذا تشارك هذا الملخص؟",
          description:
            "يجمع هذا الملخص أبرز المعلومات حول التجارب، ودرجات الأهلية، والتفاصيل الأساسية، حتى يتمكن فريق رعايتك من اتخاذ قرارات سريعة. يمكنك أيضًا مشاركته مع مساعد Polaris للحصول على دعم في الخطوات التالية.",
          openAssistant: "فتح مساحة عمل المساعد",
        },
        selectedTrials: "التجارب المحددة",
        adjustFilters:
          "عدّل عوامل التصفية لرؤية التجارب التي يمكن تضمينها في الملخص.",
        summaryPreview: "معاينة الملخص",
        readyBadge: "جاهز للمشاركة",
        placeholder:
          'اختر التجارب ثم اضغط على "نسخ الملخص" لإنشاء ملخص قابل للمشاركة.',
        toasts: {
          copied: "تم نسخ الملخص إلى الحافظة.",
          readyTitle: "الملخص جاهز",
          readyDescription: "يمكنك نسخه يدويًا من المعاينة أدناه.",
          selectAtLeastOne: "يرجى اختيار تجربة واحدة على الأقل لتضمينها.",
        },
      },
      detailModal: {
        title: "تفاصيل التجربة",
        viewOnCtGov: "عرض على ClinicalTrials.gov",
        close: "إغلاق",
        sections: {
          overview: "نظرة عامة",
          eligibility: "تقييم الأهلية",
          criteria: "المعايير المتطابقة",
          missingInfo: "معلومات ناقصة",
        },
        labels: {
          nctId: "NCT ID",
          title: "العنوان",
          status: "الحالة",
          phase: "المرحلة",
          location: "الموقع",
          sponsor: "الجهة الراعية",
          decision: "القرار",
          rationale: "سبب القرار",
          matchLevel: "درجة التوافق",
          score: "الدرجة",
          matchedOn: "تاريخ المطابقة",
          source: "المصدر",
          origin: "تمت المطابقة عبر",
          none: "لا يوجد",
          notSpecified: "غير محدد",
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
        status: {
          analysisFailed: "فشل التحليل",
          initializing: "جاري التهيئة...",
          loadingContext: "جاري تحميل سياق المريض...",
          analyzingCompliance: "جاري تحليل الامتثال...",
          pending: "قيد الانتظار...",
        },
        alignmentScore: "Alignment Score: {score} / 100",
      },
      selection: {
        step1Title: "الخطوة 1: اختيار الدليل الإرشادي",
        step1Description:
          "اختر دليلاً إرشاديًا سريريًا من NCCN لتحليل خطة رعايتك.",
        getSuggestions: "الحصول على اقتراحات من الذكاء الاصطناعي",
        getSuggestionsLoading: "جارٍ جلب اقتراحات الذكاء الاصطناعي...",
        dividerLabel: "أو",
        browseAllLabelTemplate: "استعراض كل الأدلة الإرشادية ({count})",
        previousAnalysesTitle: "التحليلات السابقة",
        previousAnalysesAnalyzedTemplate: "تم التحليل في {time}",
        selectedGuidelineTitle: "الدليل الإرشادي المحدَّد",
        changeButtonLabel: "تغيير",
        step2Title: "الخطوة 2: تشغيل التحليل",
        step2DescriptionTemplate:
          "حلّل خطة رعايتك مقارنةً بإرشادات NCCN {guideline}.",
        runAnalysis: "▶ تشغيل التحليل",
        runAnalysisLoading: "جارٍ بدء التحليل...",
        dialog: {
          title: "إرشادات مقترحة من الذكاء الاصطناعي",
          description: "استنادًا إلى مستنداتك الطبية وملفك الصحي",
          analyzing: "جارٍ تحليل بياناتك الصحية...",
          errorHint:
            "قم برفع مستند طبي أو انتظر حتى تكتمل المعالجة ثم أعد المحاولة.",
          confidenceLabel: "مستوى الثقة:",
          select: "اختيار",
          cancel: "إلغاء",
          browseAll: "استعراض كل الإرشادات",
          emptyLoading: "جارٍ إنشاء اقتراحات الذكاء الاصطناعي...",
          emptyNoSuggestions:
            "لا توجد اقتراحات متاحة. يرجى رفع مستندات طبية أولاً.",
          paymentRequiredToast:
            "أضف أرصدة لمتابعة استخدام اقتراحات الذكاء الاصطناعي.",
          paymentRequiredMessage:
            "تحتاج إلى أرصدة للحصول على اقتراحات الذكاء الاصطناعي.",
        },
        toasts: {
          guidelineSelectedTemplate: "تم الاختيار: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "التحليل قيد التنفيذ",
        inProgressDescriptionFallback: "جارٍ معالجة تحليل الإرشادات الخاص بك...",
        reportTitle: "تقرير إستراتيجي بزاوية 360 درجة",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 إعادة تشغيل التحليل",
        tabs: {
          overview: "نظرة عامة",
          diagnosis: "التشخيص",
          treatment: "العلاج",
          toxicity: "السلامة",
          holistic: "نمط الحياة",
          questions: "الأسئلة",
        },
        legacyBannerTitle: "تم اكتشاف تنسيق تحليل قديم",
        legacyBannerDescription:
          'تم إنشاء هذا التحليل باستخدام تنسيق أقدم. انقر على "إعادة تشغيل التحليل" أعلاه لإنشاء تقرير إستراتيجي شامل بزاوية 360 درجة مع أقسام مفصلة للتشخيص والعلاج والسلامة والمزيد.',
        legacyBannerUpgradeButton: "الترقية إلى تقرير شامل",
      },
      progress: {
        title: "تحليل الإرشادات",
        stageLabel: "تقدم المرحلة",
        estimatedTime: "يستغرق هذا عادةً 30-60 ثانية.",
        takingLonger: "يستغرق هذا وقتًا أطول من المعتاد. يرجى الانتظار...",
        canLeave: "لا يزال قيد المعالجة. يمكنك مغادرة هذه الصفحة بأمان.",
        retryAttemptTemplate: "محاولة إعادة {current} من {max}",
        stages: {
          queued: {
            title: "في قائمة الانتظار",
            description: "سيبدأ تحليلك قريبًا...",
          },
          preparing: {
            title: "جارٍ التحضير",
            description: "جارٍ تحميل سياق المريض والسجلات الطبية...",
          },
          analyzing: {
            title: "جارٍ التحليل",
            description: "جارٍ مقارنة خطة الرعاية مع إرشادات NCCN...",
          },
          completed: {
            title: "مكتمل",
            description: "تقرير الاستراتيجية الشاملة جاهز.",
          },
          failed: {
            title: "فشل",
            description: "تعذر إكمال التحليل. يرجى المحاولة مرة أخرى.",
          },
        },
        errors: {
          generic:
            "فشل التحليل. يرجى المحاولة مرة أخرى أو الاتصال بالدعم إذا استمر هذا.",
        },
      },
    },
    secondOpinionPage: {
      title: "رأي ثانٍ مستقل",
      description:
        "اطلب رأيًا ثانيًا صريحًا يستند إلى إرشادات NCCN لمراجعة دقة التشخيص، واكتشاف ثغرات العلاج، وتحديد الخطوات التالية المناسبة لحالتك.",
      emptyTitle: "لا توجد تحليلات للإرشادات بعد",
      emptyDescription:
        "قم بتشغيل تحليل للإرشادات أولاً لتفعيل ميزة الرأي الثاني.",
      section: {
        latestAnalysisTemplate: "أحدث تحليل {time}",
        inProgressTitle: "الرأي الثاني قيد التوليد",
        inProgressDescriptionFallback: "جارٍ معالجة رأيك الثاني...",
        summaryHeading: "ملخص الإرشاد",
        defaultQuestionsHeading: "الأسئلة السريرية الافتراضية",
        defaultQuestionsIntro: "يتناول رأينا الثاني الشامل تلقائيًا ما يلي:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "يقين التشخيص:",
            description:
              "هل توجد ثغرات في الفحوصات التشخيصية أو فحوصات إضافية ينبغي التفكير فيها؟",
          },
          treatment: {
            title: "مواءمة العلاج:",
            description:
              "هل يتماشى مخطط العلاج الحالي مع أحدث إرشادات NCCN والأدلة السريرية؟",
          },
          alternatives: {
            title: "الخيارات البديلة:",
            description:
              "هل توجد علاجات أخرى موصى بها في الإرشادات أو تجارب سريرية يجب استكشافها؟",
          },
          biomarkers: {
            title: "الفرص المعتمدة على المؤشرات الحيوية:",
            description:
              "استنادًا إلى المؤشرات الحيوية المتاحة، هل هناك علاجات موجَّهة أو مقاربات طب دقيق ينبغي أخذها في الاعتبار؟",
          },
          gaps: {
            title: "الفجوات الحرجة:",
            description:
              "ما أهم الخطوات التالية أو فجوات المعلومات التي يجب معالجتها؟",
          },
        },
      },
      form: {
        summaryToggleLabel: "إضافة سؤال محدد للتركيز (اختياري)",
        questionLabel: "سؤالك المحدد",
        counterTemplate: "{count} / 500 حرفًا",
        placeholder:
          "مثال: هل ينبغي التفكير في الانتقال إلى علاج مركّب بعد نتائج التصوير الأخيرة؟",
        helper:
          "سيُؤخذ هذا السؤال بالإضافة إلى الأسئلة السريرية الافتراضية أعلاه.",
        submitLabel: "طلب رأي ثانٍ",
        submitQueuedLabel: "قيد الانتظار",
        queuedHelper:
          "سنرسل إشعارًا عندما يكون التقرير جاهزًا (عادةً خلال 2–5 دقائق).",
      },
      list: {
        noOpinionYet: "لم يتم توليد رأي ثانٍ بعد لهذا الإرشاد.",
      },
      toasts: {
        queuedTitle: "تم طلب رأي ثانٍ",
        queuedDescriptionTemplate: "سيتم تحديث {guideline} خلال بضع دقائق.",
        errorTitle: "تعذر وضع الرأي الثاني في قائمة الانتظار",
        paymentRequired: "أضف أرصدة لطلب رأي ثانٍ.",
      },
      jobs: {
        title: "طلبات الرأي الثاني الأخيرة",
        description: "سجل المعالجة لآخر 10 طلبات",
        columns: {
          guideline: "الإرشاد",
          status: "الحالة",
          attempts: "المحاولات",
          queued: "في الانتظار",
          completed: "مكتمل",
          error: "خطأ",
        },
      },
      progress: {
        title: "تحليل الرأي الثاني",
        stageLabel: "تقدم المرحلة",
        estimatedTime: "هذا يستغرق عادةً 1–2 دقيقة.",
        takingLonger: "هذا يستغرق وقتًا أطول من المعتاد. يرجى الانتظار...",
        canLeave: "جارٍ المعالجة. يمكنك ترك هذه الصفحة بأمان.",
        retryAttemptTemplate: "محاولة إعادة محاولة {current} من {max}",
        unknownGuideline: "تحليل الإرشادات",
        stages: {
          queued: {
            title: "في الانتظار",
            description: "سيبدأ تحليل رأيك الثاني قريبًا جدًا...",
          },
          loadingAnalysis: {
            title: "تحميل التحليل",
            description: "جارٍ تحميل تحليل الإرشاد وسياق المريض...",
          },
          generatingOpinion: {
            title: "توليد الرأي",
            description: "جارٍ تحليل مخطط العلاج وتوليد تقييم سريري مستقل...",
          },
          completed: {
            title: "مكتمل",
            description: "تقرير رأيك الثاني جاهز.",
          },
          failed: {
            title: "فشل",
            description: "تعذر إكمال التحليل. يرجى المحاولة مرة أخرى.",
          },
        },
        errors: {
          generic:
            "فشل التحليل. يرجى المحاولة مرة أخرى أو التواصل مع الدعم إذا استمرت المشكلة.",
        },
      },
    },
    marketplace: {
      breadcrumb: "سوق البيانات",
      pageTitle: "سوق المساهمة بالبيانات",
      pageDescriptionTemplate:
        "{name}، يتيح لك Polaris المشاركة في الأبحاث وفقًا لشروطك. راجع الحملات، تحكّم في الموافقات، وتابع الدفعات في مكان واحد.",
      empty: {
        title: "لا توجد حملات مساهمة متاحة حاليًا",
        description:
          "ستظهر هنا الحملات البحثية المناسبة عندما يتوفر لدى Polaris بيانات منظمة كافية تطابق ملفك.",
        cta: "مراجعة المستندات",
      },
      header: { matches: "{count} active matches" },
      safety: {
        title: "السلامة في ثلاث خطوات",
        bullets: {
          consent: "لوحة تحكّم الموافقة تراقب كل عملية مشاركة.",
          payout: "حالات الدفع واضحة وشفافة.",
          exports: "سجل تصدير كامل ومسار تدقيق واضح.",
        },
      },
      protection: {
        title: "كيف نحمي بياناتك",
        description:
          "كل حملة توضّح الجهة المنظِّمة، والمكافأة، وأنواع البيانات المطلوبة، والجدول الزمني للمعالجة. يمكنك إلغاء الموافقة فورًا، كما نقوم بتحديث حالة الدفعات تلقائيًا عند تسوية الدفعات.",
        badges: {
          consentLogged: "تم تسجيل الموافقة",
          payoutTracked: "الدفعات قيد التتبع",
          exportAudited: "التصدير تحت المراجعة",
        },
        assistant: {
          button: "اطلب من مساعد Polaris مراجعة نص الموافقة",
          toastTitle: "تحتاج مساعدة؟",
          toastDescription:
            "يمكن للمساعد صياغة أسئلة لتطرحها على منسق الدراسة البحثية.",
        },
      },
      cohortMatches: {
        title: "تطابق مجموعات البحث",
        description:
          "تعمل الأتمتة الليلية على مقارنة معايير المجموعات مع أحدث سجلاتك. راجع التطابقات أدناه قبل منح الموافقة.",
        empty:
          "لا توجد تطابقات حتى الآن. يمكنك تحميل سجلات جديدة أو العودة لاحقًا بعد التحديث التالي.",
        table: {
          campaign: "الحملة",
          reason: "سبب التطابق",
          matchedAt: "تاريخ التطابق",
        },
        unknownCampaign: "حملة غير معروفة",
        reasonFallback: "يستوفي معايير المجموعة",
      },
      campaigns: {
        title: "الحملات",
        description:
          "اطلع على البرامج المتاحة، ثم فعّل أو أوقف الموافقة متى شئت.",
        organizationFallback: "دراسة مستقلة",
        badge: { consented: "موافقة مفعّلة", review: "مراجعة" },
        rewardLabel: "مكافأة {amount}",
      },
      consent: {
        title: "لوحة تحكّم الموافقة",
        description:
          "امنح أو راجع أو ألغِ الوصول للحملة المحددة. تسري التغييرات فورًا.",
        status: {
          pending: "قيد المراجعة",
          active: "موافقة مفعّلة",
          revoked: "موافقة ملغاة",
        },
        rewardLedger: {
          title: "سجل المكافآت",
          empty:
            "لا توجد دفعات مسجّلة حتى الآن. ستظهر القيود هنا عندما تُسوّى دفعات جديدة.",
          table: {
            amount: "المبلغ",
            type: "النوع",
            status: "الحالة",
            notes: "ملاحظات",
          },
        },
        exports: {
          title: "الشفافية في التصدير",
          empty:
            "لم يتم تنفيذ أي عمليات تصدير بعد. بمجرد مشاركة بياناتك، ستظهر السجلات مع مراجع الدفع هنا.",
          table: {
            exported: "تاريخ التصدير",
            dataTypes: "أنواع البيانات",
            records: "عدد السجلات",
            paymentStatus: "حالة الدفع",
          },
        },
        batches: {
          title: "دفعات الدفع",
          caption: "أحدث دفعات الدفع التي أُرسلت لسوق المساهمات",
          table: {
            batch: "دفعة",
            processor: "المعالج",
            items: "العناصر",
            submitted: "تاريخ الإرسال",
            status: "الحالة",
          },
        },
      },
      tips: {
        title: "نصائح لاستخدام السوق",
        description: "حافظ على السيطرة من خلال هذه التذكيرات السريعة.",
        entries: {
          reviewConsent: {
            title: "مراجعة ملفات الموافقة",
            description:
              "كل حملة تحتوي على رابط لنص الموافقة الرسمي الملزِم. يحتفظ Polaris بجميع الإصدارات لأغراض التدقيق.",
          },
          trackPayouts: {
            title: "متابعة الدفعات",
            description:
              "تنتقل الدفعات المعلَّقة إلى حالة «مُرسَلة» عندما يقوم نظام المدفوعات بإرسال الدفعة. سنخطرك عبر لوحة المساعد.",
          },
          controlExports: {
            title: "التحكم في عمليات التصدير",
            description:
              "يمكنك تنزيل سجل التصدير الخاص بك أو إيقاف المشاركة في أي وقت. يقوم Polaris بتحديث جميع الشركاء تلقائيًا.",
          },
        },
      },
    },
    biomarkers: {
      breadcrumb: "المؤشرات الحيوية",
      pageTitle: "متابعة المؤشرات الحيوية",
      pageDescription:
        "تابع نتائج التحاليل المخبرية مع مرور الوقت، قارِنها بقيم المراجع، واحصل على تنبيهات مدعومة بالذكاء الاصطناعي عند حدوث تغييرات مهمة.",
      header: {
        showingTemplate:
          "عرض {biomarkers} مؤشرًا حيويًا · {readings} قراءة إجمالية · {flagged} قراءة خارج النطاق",
        toggleAll: "عرض الكل",
        toggleFlaggedOnly: "فقط القيم خارج النطاق",
      },
      empty:
        "لا توجد نتائج لهذا الفلتر بعد. أضف أول نتيجة تحليل لبدء تتبع الاتجاهات.",
      table: {
        biomarker: "المؤشر الحيوي",
        trend: "الاتجاه",
        latestValue: "أحدث قيمة",
        referenceRange: "نطاق القيم المرجعية",
        date: "التاريخ",
        status: "الحالة",
      },
      card: {
        readingsCount: "{count} قراءة",
        trendAria: "اتجاه المؤشر الحيوي {biomarker}",
        latestValue: "أحدث قيمة",
        referenceRange: "نطاق القيم المرجعية",
        date: "التاريخ",
        status: "الحالة",
      },
      status: {
        noRange: "لم يتم تعيين نطاق مرجعي",
        noRangeHelper: "لم يتم توفير نطاق مرجعي لهذا المؤشر",
        above: "أعلى من النطاق",
        aboveHelper: "القيمة المستهدفة ≤ {max}",
        below: "أقل من النطاق",
        belowHelper: "القيمة المستهدفة ≥ {min}",
        within: "داخل النطاق",
        withinHelper: "ضمن النطاق المستهدف",
        qualitative: "نوعي",
        qualitativeHelper: "نتيجة غير رقمية",
      },
      dialog: {
        trigger: "إضافة قراءة",
        title: "إضافة قراءة مؤشر حيوي",
        description:
          "سجّل نتيجة مخبرية جديدة للحفاظ على تحديث الاتجاهات والحصول على ملاحظات فورية حول موقعها من النطاق المرجعي.",
        form: {
          biomarkerLabel: "المؤشر الحيوي",
          biomarkerPlaceholder: "مثال: CA‑125",
          valueLabel: "القيمة",
          unitLabel: "الوحدة",
          unitPlaceholder: "mg/dL",
          refMinLabel: "النطاق المرجعي (الحد الأدنى)",
          refMaxLabel: "النطاق المرجعي (الحد الأقصى)",
          optionalPlaceholder: "اختياري",
          observedLabel: "تاريخ القياس",
          saveButton: "حفظ القراءة",
          saving: "جارٍ الحفظ...",
          cancel: "إلغاء",
        },
      },
      toasts: {
        saved: "تم حفظ قراءة المؤشر الحيوي.",
        saveError: "تعذّر حفظ قراءة المؤشر الحيوي. يرجى المحاولة مرة أخرى.",
        invalid: "يرجى مراجعة الحقول المظللة ثم المحاولة من جديد.",
      },
      categories: {
        trendable: {
          title: "الواسمات الورمية والاختبارات المخبرية",
          description:
            "قيم رقمية يمكننا تتبّعها مع مرور الوقت مقابل النطاق المرجعي.",
        },
        molecular: {
          title: "النتائج الجزيئية والوراثية",
          description: "نتائج نوعية مثل الطفرات، الاندماجات أو واسمات IHC.",
        },
        other: {
          title: "مؤشرات حيوية أخرى",
          description: "قراءات لا تنتمي إلى الفئات السابقة.",
        },
      },
      historyDialog: {
        titleTemplate: "سجل {biomarker}",
        descriptionTemplate: "عرض {count} قراءة بمرور الوقت",
        empty: "لا توجد بيانات متاحة",
        close: "إغلاق",
      },
    },

    settings: {
      menu: {
        account: "الحساب",
        appearance: "المظهر",
        language: "اللغة",
        connections: "الاتصالات",
        notifications: "الإشعارات",
        sessions: "الجلسات",
        password: "كلمة المرور",
      },
      pages: {
        account: {
          title: "الحساب",
          avatar: "الصورة الرمزية",
          clickToChange: "انقر على الصورة الرمزية لتغيير صورة الملف الشخصي.",
          nameEmail: "الاسم وعنوان البريد الإلكتروني",
          currentSignIn: "تسجيل الدخول الحالي",
          signedInAs: "تم تسجيل دخولك باسم {email}",
          deleteAccount: "حذف الحساب",
          deleteDescription: "سيتم حذف حسابك نهائيًا ولا يمكن التراجع عن ذلك.",
        },
        appearance: {
          title: "المظهر",
          description:
            "خصص مظهر التطبيق. يمكنك التبديل تلقائيًا بين الوضع النهاري والليلي.",
        },
        language: {
          title: "اللغة",
          description:
            "حدد لغتك المفضلة للمحتوى الذي ينشئه الذكاء الاصطناعي والملخصات.",
          hint: "يحدد هذا الإعداد لغة المحتوى الذي ينشئه الذكاء الاصطناعي والملخصات.",
          save: "حفظ التفضيل",
          saving: "جارٍ الحفظ...",
        },
        connections: {
          title: "الاتصالات",
          description: "يمكنك ربط حسابك بالخدمات الخارجية المدرجة أدناه.",
        },
        notifications: {
          title: "الإشعارات",
          description:
            "اختر كيف ومتى يرشدك Polaris إلى التحديثات المتعلقة برعايتك.",
          form: {
            cardTitle: "تفضيلات التذكير",
            cardDescription: "اضبط وتيرة التذكير وقنوات الإرسال ووقت الإرسال.",
            enableLabel: "تفعيل التذكيرات",
            enableDescription:
              "تشمل التذكيرات ملخصات يومية للوثائق وملخصات الذكاء الاصطناعي والتجارب السريرية المتطابقة.",
            cadenceLabel: "التكرار",
            sendTimeLabel: "وقت التذكير (UTC)",
            timezoneLabel: "المنطقة الزمنية",
            timezoneFootnote:
              "سيُحفظ اختيار المنطقة الزمنية لاستخدامه في عمليات الإرسال المستقبلية.",
            channelsLabel: "قنوات الإرسال",
            cadenceOptions: {
              daily: "يوميًا",
              weekly: "أسبوعيًا",
              monthly: "شهريًا",
            },
            channelNames: {
              email: "البريد الإلكتروني",
              sms: "رسالة نصية SMS",
              push: "إشعار دفع",
            },
            save: "حفظ التفضيلات",
            saving: "جارٍ الحفظ...",
          },
          upcoming: {
            title: "الجدول القادم",
            description:
              "تتبع موعد الإرسال التالي والتذكيرات التي أُرسلت مؤخرًا.",
            nextReminder: "التذكير التالي",
            disabled: "التذكيرات معطلة حاليًا.",
            recentTitle: "التذكيرات الأخيرة",
            recentEmpty: "لم يتم إرسال أي تذكيرات بعد.",
          },
        },
        email: {
          title: "إشعارات البريد الإلكتروني",
          description:
            "إدارة تفضيلات إشعارات البريد الإلكتروني والاشتراك فيها.",
          cardTitle: "إعدادات البريد الإلكتروني",
          cardDescription:
            "اضبط كيفية ووقت استلامك لإشعارات البريد الإلكتروني.",
          save: "حفظ الإعدادات",
          saving: "جارٍ الحفظ...",
          enableLabel: "تفعيل إشعارات البريد الإلكتروني",
          enableDescription: "استقبال إشعارات Polaris عبر البريد الإلكتروني.",
          frequencyLabel: "تكرار الإشعارات",
          frequencyHelp: "اختر عدد المرات التي تودّ فيها استلام الإشعارات.",
          digestTimeLabel: "وقت الملخص اليومي",
          digestTimeHelp: "ما هو الوقت المناسب لاستلام الملخص اليومي الخاص بك؟",
          categoriesLabel: "فئات الإشعارات",
          categoriesDescription: "اختر أنواع الإشعارات التي ترغب في استلامها.",
          frequencyOptions: {
            instant: "فوري",
            daily: "يوميًا",
            weekly: "أسبوعيًا",
            never: "أبدًا",
          },
          categories: {
            appointments: {
              name: "المواعيد",
              description: "استقبال تذكيرات بالمواعيد القادمة.",
            },
            documents: {
              name: "المستندات",
              description: "إعلامك عند إضافة مستندات أو تقارير طبية جديدة.",
            },
            messages: {
              name: "الرسائل",
              description: "تنبيهات عندما يرسل فريق الرعاية رسائل جديدة.",
            },
            biomarkers: {
              name: "المؤشرات الحيوية",
              description:
                "إشعارات بنتائج المؤشرات الحيوية والتنبيهات المرتبطة بها.",
            },
            tasks: {
              name: "المهام والتذكيرات",
              description: "تذكيرات بالمهام اليومية ومواعيد الاستحقاق.",
            },
            system: {
              name: "إشعارات النظام",
              description: "تحديثات مهمة للنظام وإشعارات تتعلق بحسابك.",
            },
            marketing: {
              name: "المستجدات والنشرات",
              description: "تحديثات المنتج ونصائح للاستخدام ورسائل إخبارية.",
            },
          },
        },
        password: {
          title: "كلمة المرور",
          changeTitle: "تغيير كلمة المرور",
          changeDescription:
            "إذا كنت قد أعددت كلمة مرور مسبقًا، يمكنك تحديثها من هنا. إذا نسيتها، يمكنك إعادة تعيينها من خلال الرابط أدناه.",
          resetTitle: "إعادة تعيين كلمة المرور",
          resetDescription:
            "إذا نسيت كلمة المرور، يمكنك إعادة تعيينها هنا. وإذا كنت قد سجلت عبر Github أو Google أو غيرها، يمكنك أيضًا تعيين كلمة مرور من خلال هذه الصفحة.",
          resetCta: "إعادة تعيين كلمة المرور ↗",
        },
        sessions: {
          title: "الجلسات",
          description:
            "عند الحاجة، يمكنك تسجيل الخروج من جميع جلسات المتصفح الأخرى. تظهر أدناه بعض الجلسات الأخيرة، وقد لا تكون القائمة كاملة. إذا كنت تشك في اختراق حسابك، فمن الأفضل أيضًا تحديث كلمة المرور.",
        },
      },
    },
  },
};
