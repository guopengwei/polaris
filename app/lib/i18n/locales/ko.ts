import { legalDocuments } from "../legal-documents";
import type { TranslationDictionaryOverride } from "../types";

export const ko: TranslationDictionaryOverride = {
  languageName: "한국어",
  common: {
    home: "홈",
    actions: {
      signIn: "로그인",
      signUp: "회원가입",
      getStarted: "무료로 시작하기",
      startFreeToday: "오늘 무료로 시작하세요",
      seeHowItWorks: "이용 방법 알아보기",
      save: "저장",
      cancel: "취소",
      delete: "삭제",
      edit: "편집",
      view: "보기",
      download: "다운로드",
      upload: "업로드",
      search: "검색",
      filter: "필터",
      export: "내보내기",
      close: "닫기",
      confirm: "확인",
      submit: "제출",
      continue: "계속",
      back: "뒤로",
      backToHome: "홈으로 돌아가기",
    },
    languageSwitcher: {
      label: "언어",
      placeholder: "언어 선택",
    },
    passwordField: {
      show: "비밀번호 표시",
      hide: "비밀번호 숨기기",
    },
    colorSchemeToggle: {
      toggleLabel: "색상 테마 전환",
      lightTheme: "밝게",
      darkTheme: "어둡게",
      systemTheme: "시스템",
    },
    appLogo: {
      tagline: "환자 주도",
    },
    avatarCropper: {
      changeImage: "이미지 변경",
      uploadImage: "이미지 업로드",
      userAvatar: "사용자 아바타",
      defaultAvatar: "기본 아바타",
      removeImage: "이미지 제거",
      uploadImageFile: "이미지 파일 업로드",
      avatarCropperTitle: "아바타 자르기",
      avatarCropperDescription: "아바타 자르기 대화 상자",
      zoomSlider: "확대/축소 슬라이더",
      cancel: "취소",
      setAvatar: "아바타 설정",
    },
    avatarSelector: {
      currentAvatarAlt: "현재 아바타",
      fileSizeError: "파일 크기는 {maxSize} 미만이어야 합니다.",
      fileTypeError: ".jpg, .jpeg, .png, .webp 형식만 지원됩니다.",
      changeAvatar: "아바타 변경",
      deleteAvatar: "아바타 삭제",
      addAvatar: "아바타 추가",
    },
    status: {
      loading: "로딩 중…",
      saving: "저장 중…",
      deleting: "삭제 중…",
      processing: "처리 중…",
      reprocessing: "재처리 중…",
      updating: "업데이트 중…",
      creating: "생성 중…",
      success: "성공",
      error: "오류",
      warning: "경고",
      info: "정보",
    },
    messages: {
      pleaseTryAgain: "다시 시도해 주세요",
      noResultsFound: "결과를 찾을 수 없습니다",
      invalidRequest: "잘못된 요청입니다",
    },
    form: {
      name: "이름",
      email: "이메일",
      password: "비밀번호",
      confirmPassword: "비밀번호 확인",
      description: "설명",
    },
    assistant: {
      breadcrumb: "어시스턴트",
      heroTitle: "AI 어시스턴트 워크스페이스",
      heroDescription:
        "맥락을 이해하는 AI와 대화하며 건강 궁금증을 해결하고, 필요한 정보를 바로 확인하세요.",
      sidebar: {
        title: "대화 목록",
        description: "이전 대화를 이어가거나 새로운 대화를 시작하세요.",
        newChatAria: "새 대화 시작",
        empty: "대화 내역이 없습니다. AI와 새로운 대화를 시작해 보세요.",
      },
      header: {
        newConversation: "새로운 대화",
        updatedAgo: "{distance} 전 업데이트",
        readyFirstMessage: "대화를 시작할 준비가 되었습니다.",
        messagesCount: "메시지 {count}개",
      },
      input: {
        placeholder: "요약 요청, 다음 단계, 또는 궁금한 점을 물어보세요...",
      },
      toasts: {
        sendFailed: "메시지 전송에 실패했습니다. 다시 시도해 주세요.",
        selectConversation: "메시지를 보내려면 대화를 선택하세요.",
        waitStreaming: "답변이 완료될 때까지 기다려 주세요.",
      },
      stats: {
        online: "대화 가능",
        idle: "대기 중",
        prompts: "질문",
        responses: "답변",
        thisWeek: "이번 주",
        flagged: "중요 표시",
        biomarkers: "생체 지표",
        latestDoc: "최근 문서:",
        untitled: "제목 없음",
        nextEvent: "다음 일정:",
        onDate: "일시:",
      },
      empty: {
        title: "무엇을 도와드릴까요?",
        description:
          "건강 기록에 대해 질문하거나, 진료를 준비하고, 요약 정보를 요청해 보세요. Polaris AI가 언제나 곁에서 도와드립니다.",
        features: {
          documentAnalysis: "문서 분석",
          visitPreparation: "진료 준비",
          healthSummaries: "건강 요약",
          biomarkerInsights: "수치 변화 분석",
        },
      },
    },
  },
  landing: {
    hero: {
      badge: "최신 연구 및 임상 시험 가이드",
      title: "확신과 함께하는 건강 여정",
      highlight: "나의 여정, 나의 결정, 그리고 든든한 지원",
      description:
        "Polaris는 환자와 가족을 위한 든든한 동반자입니다. 따뜻한 AI가 제공하는 명확하고 개인화된 분석을 통해, 치료 과정의 매 순간 확신을 가지고 올바른 결정을 내릴 수 있도록 돕습니다.",
      primaryCta: "시작하기",
      secondaryCta: "서비스 소개",
      trustBadges: ["무료 시작", "신용카드 필요 없음", "철저한 개인정보 보호"],
    },
    patients: {
      badge: "환자 및 가족",
      heading: "더 나은 치료의 길, 함께 찾습니다.",
      description:
        "첨단 AI 분석과 따뜻한 커뮤니티 지원을 통해, 진단을 이해하는 순간부터 새로운 희망이 될 임상 시험을 찾는 과정까지 Polaris가 함께합니다.",
      cta: "환자 여정 시작하기",
      features: {
        aiCompanion: {
          title: "나만의 AI 건강 파트너",
          description:
            "AI 파트너는 환자의 모든 건강 기록을 이해하고 분석합니다. 어려운 의학 정보를 쉽게 설명하고, 진료를 준비하며, 개인에게 맞는 치료 옵션과 임상 시험 정보를 안내해 드립니다.",
        },
        supportTeam: {
          title: "언제나 곁에 있는 지원팀",
          description:
            "투병 과정은 결코 혼자가 아닙니다. 가족과 친구를 초대하여 병원 일정을 관리하고, 치료 경과를 공유하며, 중요한 결정을 함께 상의하세요.",
        },
        documentHub: {
          title: "안전한 문서 보관함",
          description:
            "의료 기록을 안전하게 업로드하고 관리하세요. 검사 결과부터 영상 판독지까지 모든 문서를 체계적으로 정리하여 필요할 때 언제든 찾아볼 수 있습니다.",
        },
      },
    },
    caregivers: {
      badge: "보호자 및 지원팀",
      heading: "사랑하는 이를 위한 더 정확하고 든든한 지원.",
      description:
        "가족, 친구, 혹은 전문 간병인으로서 환자를 돕는 데 필요한 모든 도구와 정보를 제공합니다.",
      cta: "지원팀으로 시작하기",
      features: {
        monitor: {
          title: "한눈에 보는 환자 상태",
          description:
            "공유된 대시보드를 통해 환자의 상태를 실시간으로 확인할 수 있습니다. 일일이 연락하지 않아도 환자가 어떻게 지내는지 바로 알 수 있습니다.",
        },
        coordinate: {
          title: "원활한 소통과 케어",
          description:
            "환자와 안전하게 소통하며 증상 변화, 투약 일정, 병원 방문 계획을 실시간으로 공유받을 수 있습니다.",
        },
        assistant: {
          title: "지원팀을 위한 AI 어시스턴트",
          description:
            "데이터 기반의 분석을 통해 진료 시 어떤 질문을 해야 할지, 환자를 어떻게 도우면 좋을지 미리 준비하세요.",
        },
      },
    },
    howItWorks: {
      heading: "간편한 시작",
      description:
        "복잡한 설정이나 교육이 필요하지 않습니다. 몇 단계만 거치면 바로 케어 팀과 연결될 수 있습니다.",
      steps: {
        create: {
          step: "1",
          title: "계정 생성",
          description:
            "환자 또는 지원팀으로 가입하세요. 이메일만 있으면 2분이면 충분합니다.",
        },
        connect: {
          step: "2",
          title: "케어 팀 연결",
          description:
            "환자는 가족이나 친구를 초대하고, 초대받은 사람은 수락만 하면 바로 연결됩니다.",
        },
        manage: {
          step: "3",
          title: "함께 관리하는 건강 여정",
          description:
            "의료 기록을 올리고, 증상을 기록하고, AI의 분석을 받으며 체계적인 관리를 시작하세요.",
        },
      },
    },
    testimonials: {
      heading: "희망과 용기를 얻은 이야기",
      description:
        "Polaris와 함께 새로운 길을 찾은 환자와 가족들의 실제 후기입니다.",
      list: {
        sarah: {
          quote:
            "혼자였다면 절대 찾지 못했을 임상 시험 정보를 Polaris 덕분에 알게 되었습니다. AI가 제 상황에 딱 맞는 정보를 줬고, 가족들과 상의 끝에 희망을 가지고 도전할 수 있었습니다.",
          author: "Sarah M.",
          role: "환자",
        },
        david: {
          quote:
            "어머니의 주치의 선생님도 미처 생각지 못한 치료법을 AI가 제안해 줬습니다. 다음 진료 때 그 정보를 가져가서 상의했고, 덕분에 치료 계획을 긍정적으로 바꿀 수 있었습니다.",
          author: "David L.",
          role: "아들 & 보호자",
        },
        jennifer: {
          quote:
            "매주 아빠의 병세와 관련된 최신 연구 자료를 받아보고 있어요. 중요한 정보를 놓치지 않고 있다는 생각에 안심이 됩니다. 대시보드 덕분에 가족 모두가 아빠의 상태를 잘 알 수 있어요.",
          author: "Jennifer K.",
          role: "딸 & 케어 코디네이터",
        },
      },
    },
    cta: {
      heading: "더 나은 치료를 향한 여정, 오늘 시작하세요.",
      description:
        "AI 기반의 최신 연구 분석과 임상 시험 매칭을 통해 새로운 희망을 찾으세요. 가족과 친구들의 응원 속에서 함께 나아갈 수 있습니다.",
      primaryCta: "무료로 시작하기",
      secondaryCta: "로그인",
      footnote: "무료 시작 • 신용카드 불필요 • 언제든 해지 가능",
    },
    footer: {
      description:
        "따뜻한 AI 기술과 커뮤니티의 힘으로 환자와 가족이 최선의 건강 여정을 만들어가도록 돕습니다.",
      product: {
        title: "제품",
        links: {
          patients: "환자 및 가족",
          support: "보호자 및 지원팀",
          features: "주요 기능",
          pricing: "요금제",
        },
      },
      company: {
        title: "회사",
        links: {
          about: "회사 소개",
          privacy: "개인정보 처리방침",
          terms: "이용 약관",
          security: "보안",
        },
      },
      support: {
        title: "고객 지원",
        links: {
          docs: "문서",
          help: "고객센터",
          contact: "문의하기",
        },
      },
      legal:
        "© {year} {app}. All Rights Reserved. 본 서비스는 정보 제공을 목적으로 하며, 전문적인 의학적 조언, 진단 또는 치료를 대체할 수 없습니다. 건강 관련 문제는 반드시 전문 의료진과 상의하십시오.",
    },
  },
  legal: {
    documents: legalDocuments.ko,
  },
  auth: {
    common: {
      emailLabel: "이메일",
      passwordLabel: "비밀번호",
      nameLabel: "이름",
      newPasswordLabel: "새 비밀번호",
      confirmPasswordLabel: "새 비밀번호 확인",
      emailPlaceholder: "name@example.com",
      passwordPlaceholder: "비밀번호를 입력하세요",
      namePlaceholder: "이름을 입력하세요",
      forgotPasswordLink: "비밀번호를 잊으셨나요?",
      backToSignIn: "로그인으로 돌아가기",
      orContinue: "또는",
      socialLoginWith: "{provider}로 계속하기",
      sessionExpired:
        "보안을 위해 세션이 만료되었습니다. 다시 로그인해 주세요.",
    },
    signIn: {
      title: "다시 만나서 반가워요",
      description: "계정에 로그인하여 여정을 계속하세요.",
      button: "로그인",
      buttonLoading: "로그인 중...",
      noAccount: "계정이 없으신가요?",
      noAccountCta: "지금 만들기",
    },
    signUp: {
      title: "계정 만들기",
      description:
        "커뮤니티에 가입하여 맞춤형 건강 인사이트와 지원을 받으세요. 시작은 무료입니다.",
      roleLegend: "어떻게 참여하시나요?",
      roleHelper:
        "경험을 맞춤화하는 데 도움이 됩니다. '지원팀'에는 가족, 친구 및 돌봄을 돕는 모든 분이 포함됩니다.",
      roles: {
        patient: {
          label: "저는 환자이거나 가족입니다",
          description:
            "나 자신 혹은 사랑하는 사람을 위한 건강 여정을 걷고 있습니다.",
        },
        caregiver_support: {
          label: "저는 지원팀의 일원입니다",
          description: "누군가에게 돌봄과 지원을 제공하여 돕고 있습니다.",
        },
      },
      button: "계정 만들기",
      buttonLoading: "계정 생성 중...",
      terms: {
        template:
          "계속 진행하면 {terms} 및 {privacy}에 동의하는 것으로 간주됩니다.",
        agreement:
          "본인은 {terms} 및 {privacy}을(를) 읽고 동의하며, {medicalDisclaimer}을(를) 확인했습니다.",
        termsLabel: "서비스 약관",
        privacyLabel: "개인정보 처리방침",
        medicalDisclaimerLabel: "의료 면책 조항",
      },
      hasAccount: "이미 계정이 있으신가요?",
      hasAccountCta: "여기서 로그인",
    },
    forgotPassword: {
      title: "비밀번호를 잊으셨나요?",
      description:
        "문제없습니다. 아래에 이메일 주소를 입력하시면 재설정 링크를 보내드립니다.",
      placeholder: "이메일 주소를 입력하세요",
      button: "재설정 링크 보내기",
      buttonLoading: "전송 중...",
    },
    resetPassword: {
      title: "새 비밀번호 설정",
      description:
        "계정을 위한 강력한 새 비밀번호를 만드세요. 8자 이상이어야 합니다.",
      emailLabel: "이메일 주소",
      button: "비밀번호 재설정",
      buttonLoading: "재설정 중...",
    },
    completeProfile: {
      titleTemplate: "{name}님, 환영합니다! 프로필을 설정해 봅시다.",
      description:
        "몇 가지 세부 정보를 더 알려주시면 맞춤형 경험을 제공하고 적절한 리소스와 연결해 드릴 수 있습니다.",
      roleLegend: "주요 역할이 무엇인가요?",
      roleHelper:
        "Polaris를 어떻게 활용하실지 이해하는 데 도움이 됩니다. 나중에 언제든 변경할 수 있습니다.",
      button: "프로필 완료",
      buttonLoading: "저장 중...",
    },
    errors: {
      invalidFormData: "유효하지 않은 폼 데이터입니다.",
      verifyEmailBeforeSignIn: "로그인하기 전에 이메일을 인증해 주세요.",
      resendEmail: "이메일 다시 보내기",
      signInFailed: "로그인에 실패했습니다.",
      invalidLoginMethod: "잘못된 로그인 방법입니다.",
      unexpectedError: "예기치 않은 오류가 발생했습니다.",
      signUpSuccessful:
        "회원가입이 완료되었습니다! 이메일에서 인증 링크를 확인해 주세요.",
      didntReceiveIt: "받지 못하셨나요?",
    },
    pageTitles: {
      signIn: "로그인",
      signUp: "회원가입",
    },
    resendVerification: {
      invalidEmail: "유효한 이메일 주소를 입력해 주세요",
      failedToSend: "인증 이메일을 보내지 못했습니다. 다시 시도해 주세요.",
    },
  },
  notFound: {
    title: "찾을 수 없음",
    message: "페이지를 찾을 수 없습니다.",
    content: "찾을 수 없음",
    detail:
      "요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다. URL을 다시 확인해 주세요.",
    pageNotFoundDetail: "요청한 페이지를 찾을 수 없습니다.",
  },
  errors: {
    unexpected: "예기치 않은 오류가 발생했습니다.",
    notFound404: "404 찾을 수 없음",
    error: "오류",
    generic: "오류가 발생했습니다",
  },
  validation: {
    password: {
      required: "비밀번호는 필수입니다.",
      minLength: "비밀번호는 8자 이상이어야 합니다.",
      maxLength: "비밀번호는 32자 미만이어야 합니다.",
    },
    name: {
      required: "이름은 필수입니다.",
      minLength: "이름은 3자 이상이어야 합니다.",
    },
    adminName: {
      minLength: "이름은 2자 이상이어야 합니다.",
      maxLength: "이름은 120자 이하여야 합니다.",
    },
  },
  todos: {
    title: "할 일",
    addTask: "할 일 추가",
    createTaskTitle: "새 할 일 추가",
    createTaskDescription:
      "세부 내용, 우선순위, 마감일을 설정하여 새로운 할 일을 만드세요.",
    noTasksFound: "할 일이 없습니다",
    noTasksFoundDetail: "필터를 조정하거나 새로운 할 일을 만들어보세요.",
    filters: {
      allTasks: "모든 할 일",
      overdue: "기한 초과",
      dueToday: "오늘 마감",
      thisWeek: "이번 주",
      completed: "완료됨",
      allPriorities: "모든 우선순위",
      urgent: "긴급",
      high: "높음",
      normal: "보통",
      low: "낮음",
      allCategories: "모든 카테고리",
      medication: "복약",
      appointment: "진료/예약",
      exercise: "운동",
      diet: "식단",
      labWork: "검사",
      other: "기타",
    },
    form: {
      taskTitle: "제목",
      taskTitlePlaceholder: "할 일 제목을 입력하세요",
      priority: "우선순위",
      selectPriority: "우선순위 선택",
      category: "카테고리",
      selectCategory: "카테고리 선택",
      dueDate: "마감일 (선택)",
      notes: "메모 (선택)",
      notesPlaceholder: "상세 내용이나 참고 사항을 입력하세요",
      addTask: "할 일 추가",
      addingTask: "추가 중...",
    },
    item: {
      overdueBy: "지연:",
      due: "기한:",
    },
  },
  userNav: {
    homePage: "홈",
    accountSettings: "계정 설정",
    adminPanel: "관리자 패널",
    logout: "로그아웃",
    avatarAlt: "사용자 아바타",
  },
  admin: {
    nav: {
      dashboard: "대시보드",
      users: "사용자",
      patients: "환자",
      systemSettings: "시스템 설정",
      roles: "역할",
      permissions: "권한",
      settings: "설정",
      cache: "캐시 관리",
    },
    userMenu: {
      accountSettings: "계정 설정",
      logout: "로그아웃",
      avatarAlt: "사용자 아바타",
    },
    patients: {
      create: {
        title: "새 환자",
        description: "새 환자 기록을 생성합니다",
        addPatient: "환자 추가",
        fullName: "이름",
        email: "이메일",
        preferredName: "선호 이름",
        preferredLanguage: "선호 언어",
        primaryDiagnosis: "주 진단",
        diagnosisStage: "진단 단계",
        careFacility: "진료 기관",
        oncologyLead: "담당 종양 전문의",
        dateOfBirth: "생년월일",
        cancel: "취소",
        create: "환자 생성",
        creating: "환자 생성 중...",
      },
      edit: {
        title: "환자 수정",
        description: "환자 정보를 업데이트합니다",
        save: "변경 사항 저장",
        saving: "저장 중...",
      },
    },
    dashboard: {
      metaTitle: "대시보드",
      breadcrumb: "대시보드",
      greetingTemplate: "👋 안녕하세요, {name}",
      description:
        "마켓플레이스 운영, 캠페인, 내보내기, 지급을 모니터링합니다.",
      metrics: {
        totalCampaigns: {
          title: "전체 캠페인",
          helper: "추적 중인 마켓플레이스 프로그램",
        },
        activeConsents: {
          title: "활성 동의",
          helper: "캠페인 전반의 환자 동의",
        },
        pendingExports: {
          title: "대기 중인 내보내기",
          helper: "대기 또는 처리 중인 작업",
        },
        pendingPayouts: {
          title: "대기 중인 지급",
          helper: "처리 대기 중인 항목",
        },
      },
      campaignManagement: {
        title: "캠페인 관리",
        description: "상태, 동의 현황을 확인하고 캠페인별 지급을 실행하세요.",
        headers: {
          campaign: "캠페인",
          reward: "리워드",
          consents: "동의",
          pending: "대기",
          lastExport: "마지막 내보내기",
          status: "상태",
          actions: "작업",
        },
        rewardTypeFallback: "기프트 카드",
        consentsActive: "활성",
        consentsRevoked: "철회",
        pendingExportsLabel: "내보내기",
        pendingRewardsLabel: "리워드",
        lastExportEmpty: "내보내기 없음",
        statusSelectLabel: "캠페인 상태 선택",
        queuePayouts: {
          idle: "지급 대기열 추가",
          pending: "대기열 추가 중…",
        },
      },
      recentConsents: {
        title: "최근 동의",
        description: "환자 동의를 확인하고 수동 내보내기를 실행합니다.",
        headers: {
          patient: "환자",
          campaign: "캠페인",
          status: "상태",
          updated: "업데이트",
          export: "내보내기",
        },
        statusActive: "활성",
        statusRevoked: "철회",
        patientUnknown: "알 수 없음",
        emailUnknown: "이메일 없음",
        exportButtons: {
          idle: "내보내기 요청",
          pending: "요청 중…",
        },
      },
      audit: {
        title: "감사 활동",
        description: "최신 마켓플레이스 이벤트",
        realtime: "실시간",
        empty: "아직 감사 기록이 없습니다.",
        actorSystem: "시스템",
        viewFullLog: "전체 감사 로그 보기",
      },
      exportJobs: {
        title: "내보내기 작업",
        description: "대기열 또는 처리 중인 캠페인 내보내기",
        empty: "내보내기 작업이 없습니다.",
        requestedByTemplate: "{name} 요청",
        created: "생성",
        completed: "완료",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "지급 배치",
        description: "최근 지급 제출 내역",
        empty: "지급 배치가 아직 없습니다.",
        batchLabelTemplate: "배치 {id}",
        itemCountTemplate: "{count}건",
        submitted: "제출",
        notes: "메모",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "캠페인 상태가 업데이트되었습니다",
        statusUpdateFailed: "상태를 업데이트할 수 없습니다",
        payoutQueued: "지급 배치가 대기열에 추가되었습니다",
        payoutQueueFailed: "지급 대기열 추가에 실패했습니다",
        exportRequested: "내보내기 요청을 제출했습니다",
        exportRequestFailed: "내보내기 요청에 실패했습니다",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "AI 어시스턴트 대화(읽기 전용)",
      bannerDescription:
        "환자의 어시스턴트 대화 기록을 보고 있습니다. 지원 팀은 대신 메시지를 보낼 수 없습니다.",
      cardTitle: "AI 어시스턴트",
      cardDescription: "환자의 AI 어시스턴트 대화를 확인하세요.",
      empty: "환자가 아직 어시스턴트 대화를 시작하지 않았습니다.",
      sidebarTitle: "대화",
      threadFallbackTitle: "제목 없는 대화",
      startedTemplate: "{distance} 시작",
      selectThread: "메시지를 보려면 대화를 선택하세요",
      noMessages: "이 대화에는 메시지가 없습니다.",
      readOnlyNote:
        "읽기 전용 보기입니다. 지원 팀은 이 스레드에 메시지를 보낼 수 없습니다.",
    },
    messages: {
      noThreadTitle: "메시지 스레드",
      noThreadDescription:
        "이 환자와의 스레드가 아직 없습니다. 첫 메시지를 보내면 생성됩니다.",
      conversationTitleTemplate: "{name}와의 대화",
      unreadBadgeTemplate: "{count}건 읽지 않음",
      emptyState: "메시지가 없습니다. 아래에서 대화를 시작하세요.",
      senderLabels: {
        patient: "환자",
        you: "나",
      },
      statusLabels: {
        read: "읽음",
        sent: "전송됨",
      },
      selectThreadPrompt: "메시지를 보려면 대화를 선택하세요",
      quickRepliesLabel: "빠른 답장:",
      quickRepliesPlaceholder: "템플릿 선택",
      textareaPlaceholder: "메시지를 입력하세요...",
      send: "보내기",
      sending: "전송 중...",
      cannedResponses: {
        followUp: {
          label: "추가 확인 필요",
          content:
            "안녕하세요, 추가 확인이 필요한 것 같습니다. 자세한 내용을 알려주실 수 있나요?",
        },
        documentsReviewed: {
          label: "문서 검토 완료",
          content:
            "문서를 검토했고 이상 없습니다. 궁금한 점이 있으면 알려주세요.",
        },
        appointmentReminder: {
          label: "예약 알림",
          content:
            "다가오는 예약에 대한 알림입니다. 참석 가능 여부를 알려주세요.",
        },
        thankYou: {
          label: "감사합니다",
          content:
            "정보를 공유해주셔서 감사합니다. 확인 후 곧 답변드리겠습니다.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "알 수 없음",
        recently: "최근",
      },
      threadStartedTemplate: "{distance} 시작",
      noConversationSelected: "메시지를 보려면 대화를 선택하세요",
    },
  },
  dashboard: {
    title: "대시보드",
    uploadDocument: "문서 업로드",
    reviewTimeline: "타임라인 확인",
    inviteSupportTeam: "지원팀 초대",
    getSecondOpinion: "2차 소견",
    greeting: "안녕하세요, {preferredName}님!",
    sidebar: {
      patientHub: "환자 허브",
      carePlanVersionTemplate: "케어 플랜 v{version}",
      items: {
        overview: "개요",
        supportTeam: "지원팀",
        documents: "문서 허브",
        selfReports: "나의 기록",
        todos: "할 일 목록",
        timeline: "타임라인",
        biomarkers: "바이오마커",
        guidelines: "가이드라인",
        deepSearch: "딥 서치",
        trials: "임상 시험",
        assistant: "어시스턴트",
        marketplace: "R&D 기여",
      },
    },
    sidebarCaregiver: {
      supportHub: "지원팀 허브",
      patientsCountTemplate: "환자 ({count}명)",
      items: {
        overview: "개요",
        myPatients: "내 환자",
        todos: "할 일 목록",
        messages: "메시지",
      },
      roleCard: {
        title: "지원팀 역할",
        description:
          "환자의 건강 데이터에 접근할 수 있으며 보안 메시지로 소통할 수 있습니다.",
      },
    },
    overview: {
      title: "대시보드",
      breadcrumb: "개요",
      welcomeBack: "환영합니다",
      healthSummary: "나의 건강 요약",
      pendingReviews: "다가오는 작업",
      document: "문서",
      documents: "문서",
      upcomingEvents: "예정된 일정",
      none: "없음",
      assistantStatus: "가이드라인 분석 상태",
      ready: "준비 완료",
      wakingUp: "준비 중",
      totalDocuments: "총 문서",
      timelineEventsTracked: "타임라인 이벤트",
      biomarkersTracked: "추적 중인 바이오마커",
      selfReportsThisWeek: "이번 주 기록",
      latestDocuments: "최근 문서",
      latestDocumentsDescription: "최근 추가된 문서와 처리 상태를 확인하세요.",
      buildYourHealthRecord: "건강 기록 시작하기",
      buildYourHealthRecordDescription:
        "첫 번째 의료 기록을 업로드해 보세요. Polaris가 자동으로 정리하고 요약해 드립니다.",
      uploadDocumentAction: "문서 업로드",
      autoExtractTip:
        "Polaris는 진단명, 약물, 바이오마커를 문서에서 자동으로 추출합니다.",
      untitledDocument: "제목 없음",
      uploaded: "업로드됨",
      recentTimelineEvents: "최근 타임라인",
      recentTimelineEventsDescription:
        "건강 여정의 주요 마일스톤과 활동입니다.",
      timelineStartsHere: "건강 타임라인의 시작",
      timelineStartsHereDescription:
        "문서를 추가하면 주요 마일스톤이 자동으로 생성됩니다. 직접 이벤트를 추가할 수도 있습니다.",
      openTimeline: "타임라인 열기",
      visitBrief: "진료 요약이 필요하신가요?",
      visitBriefDescription:
        "다음 진료를 위해 인쇄 가능한 요약본을 생성해 보세요.",
      createTimelineEntry: "이벤트 추가",
      biomarkerHighlights: "바이오마커 분석",
      biomarkerHighlightsDescription: "최신 검사 결과와 AI 분석 내용입니다.",
      trackedBiomarker: "추적 중인 바이오마커",
      trackedBiomarkers: "추적 중인 바이오마커",
      flaggedValue: "주의 필요 값",
      flaggedValues: "주의 필요 값",
      trackFirstBiomarker: "바이오마커 추적 시작",
      trackFirstBiomarkerDescription:
        "검사 결과를 기록하여 변화 추이를 확인하고, 중요한 변화에 대한 AI 알림을 받아보세요.",
      logBiomarker: "수치 기록하기",
      baselineLabsTip:
        "지난 90일간의 검사 결과를 입력하세요. 정상 범위를 벗어난 수치를 즉시 알려드립니다.",
      observed: "측정값",
      range: "정상 범위",
      selfReportedNotes: "나의 기록",
      selfReportedNotesDescription: "최근 기록한 증상과 메모입니다.",
      entryLogged: "기록됨",
      entriesLogged: "기록됨",
      categoryTracked: "추적 카테고리",
      categoriesTracked: "추적 카테고리",
      highSeverityNote: "심각도 높음",
      highSeverityNotes: "심각도 높음",
      captureHowYouFeel: "오늘의 상태 기록하기",
      captureHowYouFeelDescription:
        "증상, 기분, 약물 반응 등을 자유롭게 기록해 보세요. 치료 팀에 큰 도움이 됩니다.",
      addSelfReport: "기록 추가",
      sharingPatternTip:
        "지원팀과 공유하고 있나요? 태그를 활용하여 중요 업데이트를 알릴 수 있습니다.",
      symptom: "증상:",
      unableToLoadDashboard: "대시보드를 불러올 수 없습니다",
      unableToLoadDashboardDescription:
        "새로고침하거나 잠시 후 다시 시도해 주세요.",
      workflowIllustrations: {
        title: "당신의 Polaris 여정",
        description:
          "세 단계로 원시 의료 기록을 구조화된 타임라인, 바이오마커 대시보드, 명확한 임상 가이드로 전환하세요.",
        cta: "시작하기",
        steps: {
          uploadRecords: {
            title: "기록 업로드",
            description:
              "영상, 메모, 검사 보고서를 올리면 Polaris가 모든 페이지를 구조화하고 바이오마커·약물·내원 맥락을 자동 추출합니다.",
            badge: "문서",
          },
          seeTimeline: {
            title: "타임라인 확인",
            description:
              "각 문서는 Polaris 타임라인을 채우고 주요 이정표와 바이오마커를 강조해 스프레드시트 없이도 추세를 추적할 수 있습니다.",
            badge: "타임라인",
          },
          reviewGuidelines: {
            title: "가이드 검토",
            description:
              "NCCN/ESMO 스타일의 종합 가이던스가 당신에게 해당되는 내용을 정리하고, 빠진 검사와 준비해야 할 대화를 안내합니다.",
            badge: "가이드라인",
          },
        },
        advanced: {
          title: "고급 도구",
          badge: "프로 기능",
          description: "심층 리서치와 케어 플래닝을 돕는 코파일럿입니다.",
          tools: {
            secondOpinion: {
              title: "세컨드 오피니언 브리프",
              description:
                "Polaris 기록을 임상의가 바로 활용할 수 있는 요약으로 묶어 핵심 바이오마커, 질문, 제안된 후속 조치를 보여 줍니다.",
              tag: "케어 리뷰",
              highlights: ["방문 브리프", "전문의 질문"],
            },
            deepSearch: {
              title: "Deep Search 작업공간",
              description:
                "문서와 최신 연구, 참조 데이터셋 전반에 걸쳐 복잡한 질문을 던지면 Polaris가 모든 답변에 출처를 남깁니다.",
              tag: "리서치",
              highlights: ["문서 간 답변", "저장된 인사이트"],
            },
            trialMatching: {
              title: "임상시험 매칭",
              description:
                "바이오마커, 진단, 지역, 치료 라인에 맞는 정밀의학 임상시험을 즉시 찾아봅니다.",
              tag: "새 옵션",
              highlights: ["적격 필터", "원클릭 후속 조치"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "지원팀 대시보드",
      metaTitle: "지원팀 대시보드",
      breadcrumb: "개요",
      welcomeBack: "환영합니다, {name}님!",
      supportingPatient: "{count}명의 환자를 지원하고 있습니다.",
      supportingPatients: "{count}명의 환자를 지원하고 있습니다.",
      description:
        "초대 관리, 환자 상태 확인, 소통을 한 곳에서 편리하게 진행하세요.",
      activePatients: "현재 지원 중인 환자",
      secureAccess: "보안 접근 권한 보유",
      pendingInvitations: "대기 중인 초대",
      waitingResponse: "응답을 기다리는 중",
      unreadThreads: "읽지 않은 대화",
      newMessages: "새로운 메시지",
      activePatientsCount: "현재 지원 중인 환자 ({count}명)",
      secureAccessDescription:
        "다음 환자의 데이터에 보안 접근 권한을 가지고 있습니다.",
      readyToSupport: "지원 준비 완료",
      readyToSupportDescription: "환자가 초대를 수락하면 이 목록에 표시됩니다.",
      pendingInvitationsCount: "대기 중인 초대 ({count})",
      acceptInvitations: "초대를 수락하여 건강 관리에 함께 참여하세요.",
      allCaughtUp: "모두 확인 완료",
      noPendingInvitations: "현재 대기 중인 초대가 없습니다.",
      relationship: "관계:",
      unreadMessages: "읽지 않은 메시지",
      upToDate: "최신 정보",
      joined: "참여 완료",
      invited: "초대 보냄",
      viewMessages: "메시지 확인",
      manageAccess: "접근 권한 관리",
      invitationPending: "초대 수락 대기 중",
      reviewInvitation: "초대 검토",
      justNow: "방금 전",
    },
    documents: {
      title: "문서 관리",
      breadcrumb: "문서",
      pageTitle: "내 문서함",
      pageDescription:
        "모든 의료 기록을 한곳에서 안전하게 관리하고, AI가 분석 및 정리해 드립니다.",
      untitledDocument: "제목 없음",
      upload: {
        dragDrop: "여기에 문서를 끌어다 놓거나 ",
        browse: "파일 선택",
        acceptsTemplate: "PDF, JPEG, PNG 지원 · 파일당 최대 {size}MB",
        features: {
          triage: {
            title: "스마트 분류",
            description: "업로드가 완료되면 즉시 AI 추출 대기열에 등록됩니다.",
          },
          storage: {
            title: "안전한 보관",
            description:
              "파일은 저장 시 암호화되며, Cloudflare 리전을 벗어나지 않습니다.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} 은(는) 지원되지 않는 파일 형식입니다.",
          tooLargeTemplate: "{file} 은(는) {size}MB 용량 제한을 초과했습니다.",
          successTemplate: "{file} 업로드가 완료되었습니다.",
          unexpectedResponse: "서버에서 예기치 않은 응답을 반환했습니다.",
          uploadFailed: "업로드에 실패했습니다. 다시 시도해 주세요.",
          unreachable: "서버에 연결할 수 없습니다.",
        },
      },
      detail: {
        metaTitle: "문서",
        metaTitleDocument: "문서 보기",
        breadcrumb: "문서",
        breadcrumbDocument: "문서 상세 정보",
        backToDocuments: "문서 목록으로 돌아가기",
        document: "문서",
        documentDetail: "문서 상세 정보",
        uploaded: "업로드 일시",
        source: "출처",
        assistantQuickTake: "AI 요약본",
        notSummarized:
          "아직 요약되지 않은 문서입니다. 요약을 생성하려면 '재처리'를 시도해 주세요.",
        tokensProcessed: "처리된 토큰: {count}개",
        highlightedFindings: "주요 발견 사항",
        fullText: "전체 텍스트",
        clinicalNotes: "임상 노트",
        original: "원본 파일",
        inlineViewer: "미리보기",
        structuredTextNotAvailable:
          "구조화된 텍스트를 아직 이용할 수 없습니다. OCR 처리가 완료된 후 다시 시도해 주세요.",
        reviewTab: "검토",
        reviewInstructions:
          "아래 Markdown 형식의 요약을 수정할 수 있습니다. 수정된 내용은 AI 결과 대신 표시됩니다.",
        reviewPlaceholder:
          "환자와 어시스턴트에게 표시할 정리된 Markdown 내용을 입력하세요.",
        tabs: {
          quickTake: "요약",
          fullText: "전체 텍스트",
          original: "원본",
          review: "검토",
        },
        validation: {
          addMarkdownBeforeSave: "저장하기 전에 markdown 내용을 추가해 주세요.",
          addMarkdownBeforeReview:
            "검토 완료로 표시하기 전에 markdown 내용을 추가해 주세요.",
        },
        status: {
          saving: "저장 중…",
          notReviewed: "미검토",
          reviewedByCareTeam: " · 케어 팀이 검토함",
        },
        processing: {
          completed: "완료",
          failed: "실패",
          canceled: "취소됨",
          manualReview: "수동 검토",
          queued: "대기 중",
          steps: {
            contentIngestion: "콘텐츠 수집...",
            geminiExtraction: "Gemini 추출...",
            structuredExtraction: "구조화 추출...",
            entityPersistence: "엔티티 저장...",
            processing: "처리 중...",
          },
        },
        markAsReviewed: "검토 완료로 표시",
        reviewOptionalLabel: "선택 사항",
        notReviewedYet: "검토되지 않음",
        reviewStatusNotReviewed: "미검토",
        reviewedByCareTeam: "케어 팀이 검토함",
        reprocessWithGemini: "Gemini로 다시 분석",
        reprocessing: "재처리 중...",
        extractionDetails: "추출 정보",
        extractionModelLabel: "모델",
        extractionLatencyLabel: "처리 시간",
        extractionFileSizeLabel: "파일 크기",
        extractionStrategyLabel: "전략",
        extractionReviewedLabel: "검토됨",
        manualReviewLabel: "수동 검토 필요",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Gemini 이미지",
        downloadOriginal: "원본 파일 다운로드",
        addNotePlaceholder: "메모나 의견 추가...",
        contextOptional: "상황(선택 사항)",
        useSelectedText: "선택한 텍스트 사용",
        pasteExcerptPlaceholder:
          "관련된 내용을 붙여넣거나 문서에서 중요한 부분을 선택하세요.",
        maxCharacters: "최대 500자. 선택 내용은 메모와 함께 저장됩니다.",
        saving: "저장 중...",
        saveNote: "메모 저장",
        notesAndHighlights: "메모 및 강조 표시",
        noAnnotations:
          "작성된 메모가 없습니다. 치료팀과 상의할 내용이나 질문을 기록해 보세요.",
        added: "추가됨",
        documentMetadata: "문서 메타데이터",
        operationalDetails: "운영 세부 정보 및 추적입니다.",
        priority: "처리 우선순위",
        version: "v{version}",
        uploadedLabel: "업로드 날짜",
        checksum: "체크섬",
        lastUpdate: "최종 업데이트",
        archived: "보관됨",
        downloadOriginalButton: "원본 파일 다운로드",
        openInNewTab: "새 탭에서 열기",
        documentDetails: "상세 정보",
        titleLabel: "제목",
        titlePlaceholder: "예: MRI 판독 결과, 혈액 검사 결과",
        documentTypeLabel: "문서 유형",
        documentTypePlaceholder: "예: 검사 결과, 소견서, 처방전",
        saveChanges: "변경사항 저장",
        retryIngestion: "재처리",
        jobStatus: {
          completed: "완료",
          failed: "실패",
          canceled: "취소됨",
          needsManualReview: "검토 필요",
          queued: "대기 중",
          processing: "처리 중...",
          contentIngestion: "콘텐츠 수집 중...",
          geminiExtraction: "Gemini 추출 중...",
          structuredExtraction: "구조화된 데이터 추출 중...",
          entityPersistence: "엔터티 저장 중...",
        },
        requeuing: "재대기열에 추가 중...",
        retryIngestionDescription:
          "문서를 다시 처리 대기열에 등록합니다. 처리가 중단되거나 최근 실패한 경우 사용하세요.",
        returnToStandardPriority: "표준 우선순위로 변경",
        escalateToHighPriority: "높은 우선순위로 상향",
        standardPriorityDescription:
          "표준 우선순위는 일반 배치 대기열을 통해 문서를 라우팅합니다.",
        highPriorityDescription:
          "높은 우선순위는 문서를 신속 처리 대기열로 이동합니다.",
        updating: "업데이트 중...",
        dangerZone: "위험 구역",
        dangerZoneDescription:
          "삭제 시 이 문서와 관련된 모든 인사이트가 제거됩니다.",
        deleteDocument: "문서 삭제",
        deleteDocumentTitle: "이 문서를 삭제하시겠습니까?",
        deleteDocumentDescription:
          "이 작업은 되돌릴 수 없습니다. 원본 파일, 주석, AI 인사이트가 제거됩니다.",
        cancel: "취소",
        delete: "삭제",
        deleting: "삭제 중...",
        aiInsight: "AI 인사이트",
        summariesGenerated: "문서 내용을 바탕으로 생성된 요약입니다.",
        notProcessed: "이 문서는 아직 어시스턴트가 처리하지 않았습니다.",
        tokensProcessedLabel: "처리된 토큰: {count}개",
        processingHistory: "처리 이력",
        queueAttempts: "대기열 시도, 재시도 및 오류 정보입니다.",
        noJobs: "처리 기록이 없습니다.",
        queued: "대기 중",
        statusLabel: "상태",
        attempts: "시도 횟수",
        completed: "완료",
        error: "오류",
        extractedEntities: "추출된 엔터티",
        structuredValues: "분석 중 캡처된 구조화된 값입니다.",
        noEntities: "구조화된 엔터티가 추출되지 않았습니다.",
        type: "유형",
        value: "값",
        confidence: "신뢰도",
        revisionHistory: "개정 기록",
        loggedActions: "이 문서에 대한 기록된 작업 및 버전 이벤트입니다.",
        exportAudit: "내보내기 감사 (CSV)",
        noRevisions: "아직 개정 이벤트가 기록되지 않았습니다.",
      },
      list: {
        error: {
          title: "문서를 불러오는 동안 문제가 발생했습니다.",
          retryLabel: "다시 시도",
        },
        filters: {
          all: "전체",
          pending: "대기 중",
          processing: "처리 중",
          manual_review: "수동 검토",
          ready: "완료",
          failed: "실패",
          archived: "보관됨",
        },
        table: {
          document: "문서",
          status: "상태",
          priority: "우선순위",
          uploaded: "업로드 시각",
          queueStatus: "대기열 상태",
          summary: "요약",
          aiStatus: "AI 상태",
          queueStatusNoJobs: "대기 중인 작업이 없습니다",
          queueStatusWaitingTemplate: "{time}부터 분석 대기 중",
          queueStatusNotAvailable: "해당 없음",
          summaryAwaiting: "AI 요약을 준비 중입니다",
          aiInsight: "AI 인사이트",
          documentUntitled: "제목 없는 문서",
          documentUnknownType: "알 수 없는 형식",
          mobileViewDetails: "자세히 보기",
          mobileDownload: "다운로드",
          mobileShowingTemplate: "{count}개의 문서를 표시 중",
        },
        empty: {
          message:
            "현재 필터에 해당하는 문서가 없습니다. 다른 상태를 선택해 보세요.",
        },
        rowActions: {
          ariaLabel: "문서 작업 메뉴 열기",
          viewDetails: "자세히 보기",
          downloadOriginal: "원본 다운로드",
          delete: "삭제",
          confirmTitle: "문서를 삭제하시겠습니까?",
          confirmDescription:
            "이 문서와 관련된 모든 데이터(타임라인 이벤트, 바이오마커, AI 인사이트, 메모, 캐시된 요약)가 영구적으로 삭제됩니다. 이 작업은 취소할 수 없습니다.",
          confirmCancel: "취소",
          confirmDelete: "삭제",
          confirmDeleting: "삭제 중…",
          toastDeleted: "문서가 삭제되었습니다.",
        },
      },
    },
    assistant: {
      metaTitle: "어시스턴트 작업 공간",
      actions: {
        missingSessionId: "세션 ID가 없습니다",
        unsupportedAction: "지원되지 않는 작업",
      },
      breadcrumb: "어시스턴트",
      heroTitle: "AI 어시스턴트 워크스페이스",
      heroDescription:
        "맥락을 이해하는 AI와 대화하며 건강 궁금증을 해결하고, 필요한 정보를 바로 확인하세요.",
      sidebar: {
        title: "대화 목록",
        description: "이전 대화를 이어가거나 새로운 대화를 시작하세요.",
        newChatAria: "새 대화 시작",
        empty: "대화 내역이 없습니다. AI와 새로운 대화를 시작해 보세요.",
      },
      header: {
        newConversation: "새로운 대화",
        updatedAgo: "{distance} 전 업데이트",
        readyFirstMessage: "대화를 시작할 준비가 되었습니다.",
        messagesCount: "메시지 {count}개",
      },
      input: {
        placeholder: "요약 요청, 다음 단계, 또는 궁금한 점을 물어보세요...",
      },
      toasts: {
        sendFailed: "메시지 전송에 실패했습니다. 다시 시도해 주세요.",
        selectConversation: "메시지를 보내려면 대화를 선택하세요.",
        waitStreaming: "답변이 완료될 때까지 기다려 주세요.",
      },
      stats: {
        online: "대화 가능",
        idle: "대기 중",
        prompts: "질문",
        responses: "답변",
        thisWeek: "이번 주",
        flagged: "중요 표시",
        biomarkers: "생체 지표",
        latestDoc: "최근 문서:",
        untitled: "제목 없음",
        nextEvent: "다음 일정:",
        onDate: "일시:",
      },
      empty: {
        title: "무엇을 도와드릴까요?",
        description:
          "건강 기록에 대해 질문하거나, 진료를 준비하고, 요약 정보를 요청해 보세요. Polaris AI가 언제나 곁에서 도와드립니다.",
        features: {
          documentAnalysis: "문서 분석",
          visitPreparation: "진료 준비",
          healthSummaries: "건강 요약",
          biomarkerInsights: "수치 변화 분석",
        },
      },
    },
    messages: {
      breadcrumb: "메시지",
      pageTitle: "보안 메시지함",
      pageDescriptionPatient: "지원팀과 안전하게 소통하세요.",
      pageDescriptionCaregiver: "환자와 안전하게 소통하세요.",
      threadsTitle: "대화 목록",
      emptyThreads: {
        title: "대화가 없습니다",
        descriptionPatient:
          "가족이나 친구를 지원팀에 초대하여 대화를 시작해 보세요.",
        descriptionCaregiver:
          "환자가 귀하를 초대하면 여기서 대화를 나눌 수 있습니다.",
      },
      selectThread: {
        title: "대화를 선택하세요",
        description: "목록에서 대화 상대를 선택하여 메시지를 확인하세요.",
      },
      threadItem: {
        noMessages: "메시지 없음",
      },
      input: {
        label: "메시지 입력",
        placeholder: "메시지를 입력하세요... (Cmd/Ctrl + Enter로 전송)",
        shortcutHint: "Cmd/Ctrl + Enter로 전송",
        sendAria: "메시지 전송",
      },
      toasts: {
        sent: "메시지가 전송되었습니다.",
        sentLive: "메시지가 성공적으로 전송되었습니다.",
        sendFailed: "메시지 전송 실패",
      },
    },
    caregivers: {
      metaTitle: "내 지원팀",
      breadcrumb: "지원팀",
      actions: {
        inviteErrorRole: "환자만 지원팀 멤버를 초대할 수 있습니다.",
        emailRequired: "이메일은 필수입니다.",
        maxInvitesError:
          "대기 중인 초대가 최대 수(10개)에 도달했습니다. 추가 초대를 보내려면 기존 초대가 수락되거나 취소될 때까지 기다려 주세요.",
        inviteErrorGeneric: "초대장을 보낼 수 없습니다.",
        invalidRequest: "잘못된 요청입니다.",
        updateError: "지원팀 권한을 업데이트할 수 없습니다.",
        revokeError: "접근 권한을 취소할 수 없습니다.",
        respondErrorRole: "환자만 접근 관리 요청을 처리할 수 있습니다.",
        respondErrorGeneric: "이 접근 요청을 업데이트할 수 없습니다.",
        resendErrorRole: "환자만 초대장을 다시 보낼 수 있습니다.",
        resendErrorGeneric: "초대장을 다시 보낼 수 없습니다.",
        unsupportedAction: "지원되지 않는 작업입니다.",
        successInvite: "초대장 발송됨",
        successAccessRevoked: "접근 권한 취소됨",
        successPermissionsUpdated: "지원팀 권한 업데이트됨",
        successRequestUpdated: "접근 요청이 업데이트되었습니다.",
        successResend: "초대장이 성공적으로 다시 전송되었습니다",
        newRequestToast: "접근 관리 요청을 받았습니다",
        newRequestDesc: "아래에서 검토하고 응답하세요.",
      },
      pageTitle: "내 지원팀",
      pageDescriptionTemplate:
        "{name}님, 가족이나 친구를 초대하여 건강 정보를 안전하게 공유하세요. 언제든지 접근 권한을 제어하거나 취소할 수 있습니다.",
      invite: {
        title: "지원팀 초대",
        description:
          "초대 이메일을 발송합니다. 상대방이 계정을 생성하거나 로그인하여 수락해야 합니다.",
        form: {
          emailLabel: "이메일",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "관계 (선택)",
          relationshipPlaceholder: "어머니, 배우자, 친구 등",
          sendButton: "초대하기",
        },
      },
      empty: {
        title: "아직 지원팀 멤버가 없습니다",
        description: "건강 정보를 안전하게 공유할 사람을 초대해 보세요.",
      },
      active: {
        title: "활성 지원팀 ({count})",
        description: "정보 접근이 허용된 지원팀 멤버입니다.",
      },
      pending: {
        title: "대기 중인 초대 ({count})",
        description: "초대 수락을 기다리는 중입니다.",
      },
      revoked: {
        title: "취소된 접근 권한 ({count})",
        description: "더 이상 접근할 수 없는 멤버입니다.",
      },
      card: {
        access: {
          canEditTitle: "편집 가능",
          canEditDescription: "데이터를 추가하거나 수정할 수 있습니다.",
          viewOnlyTitle: "보기 전용",
          viewOnlyDescription: "업데이트를 볼 수 있지만 수정할 수는 없습니다.",
          editToggleLabel: "편집 권한",
          editToggleAriaEnable: "{name}님의 편집 권한 켜기",
          editToggleAriaDisable: "{name}님의 편집 권한 끄기",
        },
        meta: {
          invited: "{time}에 초대됨",
          accepted: "{time}에 수락됨",
          revoked: "{time}에 취소됨",
        },
        revokeButton: "권한 취소",
        sendingInvitation: "초대장 보내는 중...",
        pending: "대기 중",
        status: {
          pending: "대기 중",
          accepted: "수락됨",
          revoked: "취소됨",
        },
      },
      toasts: {
        inviteSent: "초대장이 발송되었습니다.",
        accessRevoked: "접근 권한이 취소되었습니다.",
        permissionsUpdated: "지원팀 권한이 업데이트되었습니다.",
      },
    },
    patients: {
      breadcrumb: "담당 환자",
      pageTitle: "담당 환자",
      pageDescriptionTemplate:
        "{name}님, 귀하를 초대한 환자의 건강 데이터에 안전하게 접근할 수 있습니다. 건강 기록을 확인하고 보안 메시지를 통해 소통하세요.",
      empty: {
        title: "아직 환자가 없습니다",
        description:
          "환자가 지원팀에 초대할 때까지 기다려 주세요. 수락하면 여기에 표시됩니다.",
      },
      active: {
        title: "관리 중인 환자 ({count})",
        description: "건강 데이터 및 메시지 접근이 가능합니다.",
      },
      pending: {
        title: "대기 중인 초대 ({count})",
        description: "초대를 받았으나 아직 수락하지 않았습니다.",
      },
      card: {
        relationshipPrefix: "관계: {relationship}",
        status: {
          pending: "대기 중",
          accepted: "수락됨",
          revoked: "취소됨",
        },
        meta: { invited: "{time}에 초대됨", accepted: "{time}에 수락됨" },
        actions: {
          message: "메시지",
          acceptInvitation: "초대 수락",
        },
        pending: "대기 중",
      },
    },
    timeline: {
      breadcrumb: "타임라인",
      pageTitle: "건강 타임라인",
      pageDescription: "주요 이벤트, 문서, 마일스톤을 시간순으로 확인하세요.",
      dateRange: {
        all: "전체 기간",
        last3m: "최근 3개월",
        last6m: "최근 6개월",
        last1y: "최근 1년",
      },
      dateAgo: {
        today: "오늘",
        daysAgoTemplate: "{count}일 전",
      },
      moreEventsTemplate: "+{count}개 더보기",
      eventTypes: {
        milestone: "중요 시점",
        document: "문서",
        biomarker: "생체 지표",
        appointment: "진료/예약",
        treatment: "치료",
        alert: "알림",
        medication: "약물",
        diagnosis: "진단",
        test: "검사",
        scan: "영상 검사",
        consultation: "상담",
        surgery: "수술",
      },
      status: {
        completed: "완료",
        pending: "대기 중",
        cancelled: "취소됨",
        upcoming: "예정",
      },
      severity: {
        low: "낮음",
        medium: "보통",
        high: "높음",
      },
      filters: {
        label: "타임라인 필터",
        placeholder: "이벤트 유형 선택",
        allEvents: "모든 이벤트",
      },
      views: { enhanced: "상세 보기", classic: "기본 보기" },
      showingCount: "총 {total}개 중 {filtered}개 표시",
      actions: { print: "타임라인 인쇄", exportCsv: "CSV 내보내기" },
      empty:
        "조건에 맞는 이벤트가 없습니다. 문서나 건강 정보를 추가하면 타임라인이 자동으로 생성됩니다.",
      group: { unscheduled: "일정 미정" },
      event: { sourceLinked: "출처: 연결된 문서" },
      csv: {
        headers: {
          date: "날짜",
          type: "유형",
          title: "제목",
          description: "설명",
          documentId: "문서 ID",
          status: "상태",
        },
      },
    },
    selfReports: {
      breadcrumb: "자가 보고",
      pageTitle: "자가 보고 노트",
      pageDescription: "매일의 증상, 컨디션, 특이사항을 기록하세요.",
      filter: {
        label: "필터",
        placeholder: "카테고리 선택",
        all: "모든 카테고리",
      },
      empty:
        "기록된 노트가 없습니다. 새로운 노트를 추가하여 AI에게 상태를 알려주세요.",
      list: { symptom: "증상: {value}", severity: "심각도: {value}" },
      dialog: {
        trigger: "노트 추가",
        title: "자가 보고 추가",
        description:
          "진료 사이에 변화를 추적할 수 있도록 간단한 업데이트를 기록하세요.",
        form: {
          categoryLabel: "카테고리",
          categoryPlaceholder: "예: 증상, 기분",
          categorySuggestionsLabel: "추천 카테고리",
          categorySuggestions: {
            symptom: "증상",
            mood: "기분",
            medication: "약물",
            treatment: "치료",
            sleep: "수면",
            energy: "활력",
          },
          recordedLabel: "기록 일시",
          symptomLabel: "증상 (선택)",
          symptomPlaceholder: "어떤 변화가 있었나요?",
          severityLabel: "심각도",
          severityPlaceholder: "심각도 선택",
          notesLabel: "메모",
          notesPlaceholder: "느낀 점이나 특이사항을 자세히 적어주세요.",
          saveButton: "저장하기",
          saving: "저장 중...",
          cancel: "취소",
        },
      },
      toasts: {
        saved: "자가 보고가 저장되었습니다.",
        saveError: "저장하지 못했습니다. 다시 시도해 주세요.",
        invalid: "입력 내용을 확인해 주세요.",
      },
    },
    trials: {
      breadcrumb: "임상 시험",
      pageTitle: "임상 시험 탐색",
      pageDescriptionTemplate:
        "{name}님, Polaris의 추천과 심층 분석이 결합된 맞춤형 임상 시험입니다. 적합성을 확인하고 필터를 적용하여, 의료진과 상의할 수 있는 요약본을 만들어보세요.",
      matching: {
        title: "임상시험 매칭 엔진",
        statusLabels: {
          pending: "대기 중",
          queued: "대기열 대기",
          processing: "처리 중",
          completed: "완료",
          failed: "실패",
          idle: "매칭 미시작",
        },
        descriptions: {
          recently: "최근",
          completed: "가장 최근 실행이 {time}에 완료되었습니다.",
          failed: "가장 최근 시도({time})가 실패했습니다.",
          failedWithError: "가장 최근 시도({time})가 실패했습니다: {error}",
          processing:
            "매칭을 수행하는 중입니다. 완료까지 몇 분이 걸릴 수 있습니다.",
          queued:
            "대기열에서 최신 매칭 요청을 실행할 때까지 기다리고 있습니다.",
          idle: "임상시험 매칭을 실행해 추천 결과를 생성하세요.",
        },
        matches: {
          singular: "가장 최근 실행에서 {count}건의 시험이 저장되었습니다.",
          plural: "가장 최근 실행에서 {count}건의 시험이 저장되었습니다.",
          none: "아직 저장된 시험이 없습니다.",
        },
        updatedLabel: "{time} 업데이트",
        assessment: {
          label: "평가 깊이",
          descriptionTemplate:
            "최대 {max}건까지 상위 {limit}건의 시험을 집중 검토합니다. {hint}",
          selectAria: "평가 깊이 선택기",
          placeholder: "깊이 선택",
          optionTemplate: "상위 {count}건의 시험",
          hints: {
            fastest: "가장 빠른 실행 (~15초).",
            balanced: "균형 잡힌 깊이 (~30~45초).",
            deeper: "좀 더 심층 검토 (~1분).",
            thorough: "철저한 검토 (~2분 이상).",
          },
        },
        buttons: {
          running: "매칭 진행 중...",
          rerun: "매칭 다시 실행",
          start: "매칭 시작",
        },
        paymentRequiredToast:
          "임상시험 매칭 또는 평가를 실행하려면 크레딧을 추가하세요.",
      },
      empty: {
        title: "임상 시험 찾는 중",
        description:
          "Polaris가 건강 기록을 분석하여 귀하에게 적합한 임상 시험을 찾고 있습니다.",
        ctaLabel: "문서 목록으로 돌아가기",
      },
      wizard: {
        eligibility: {
          title: "적합성 확인",
          description: "추천된 임상 시험이 귀하의 조건에 맞는지 확인해 보세요.",
        },
        filters: {
          title: "필터 및 선택",
          description:
            "위치나 임상 단계 등의 필터를 사용하여 목록을 좁혀보세요.",
        },
        share: {
          title: "요약 공유",
          description: "의사나 지원팀과 공유할 수 있는 요약본을 생성합니다.",
        },
      },
      hero: {
        title: "임상 시험 탐색 마법사",
        descriptionTemplate:
          "{name}님, Polaris의 추천과 심층 분석이 결합된 맞춤형 임상 시험입니다. 적합성을 확인하고 필터를 적용하여, 의료진과 상의할 수 있는 요약본을 만들어보세요.",
      },
      eligibility: {
        headerTitle: "추천 임상 시험",
        headerDescriptionTemplate:
          "Polaris가 {total}개의 임상 시험을 분석하여 귀하의 건강 프로필에 가장 적합한 결과를 선정했습니다.",
        continueToFilters: "필터 단계로 이동",
        labels: {
          location: "위치",
          score: "점수",
          matchedCriteria: "일치하는 조건",
          noCriteria: "조건 정보 없음",
          nextSteps: "다음 단계 / 필요 정보",
          nothingOutstanding: "특이사항 없음",
          matchedOn: "매칭 일시: {time}",
        },
        infoTitle: "Polaris 매칭 점수 산정 방식",
        infoDescription:
          "바이오마커, 병기, 이전 치료 이력, 위치 등을 종합적으로 고려하여 점수를 매깁니다. 점수가 높을수록 귀하에게 적합할 가능성이 높으며, 몇 가지 정보만 더 확인하면 참여 가능성을 알 수 있습니다.",
        badge: {
          recommendation: "Polaris 추천",
          research: "심층 분석",
        },
        statusUnknown: "상태 알 수 없음",
      },
      filterBar: {
        country: "국가",
        decision: "결정",
        phase: "단계",
        copySelected: "선택 항목 복사 ({count})",
        showingTemplate: "{count}건의 임상시험",
        all: "전체",
        preparing: "준비 중...",
      },
      grouping: {
        targeted: "표적 치료",
        immunotherapy: "면역치료",
        cell: "세포치료",
        other: "기타 임상시험",
        trialCount: "{count}건의 임상시험",
      },
      card: {
        selectAria: "{title} 선택",
        score: "점수 {score}",
        recruiting: "모집 중",
        assessNow: "지금 평가",
        assessing: "평가 중...",
        matchedCriteria: "일치하는 조건",
        missingInfo: "누락된 정보",
        moreTemplate: "외 +{count}건",
      },
      actions: {
        shareSummaryError:
          "요약본을 생성하려면 최소 하나의 임상 시험을 선택하세요.",
        shareSummaryMismatch:
          "선택한 임상 시험을 더 이상 사용할 수 없습니다. 새로고침 후 다시 시도해 주세요.",
        shareSummaryBuildError:
          "요약본을 생성할 수 없습니다. 다시 시도해 주세요.",
        cloudflareError: "Cloudflare 환경을 사용할 수 없습니다.",
        startMatchingError:
          "임상 시험 매칭을 시작할 수 없습니다. 다시 시도해 주세요.",
        trialIdRequired: "임상 시험 ID가 필요합니다",
        nctIdRequired: "NCT ID가 필요합니다",
        trialNotFound: "임상 시험을 찾을 수 없습니다",
        assessError: "임상 시험을 평가할 수 없습니다. 다시 시도해 주세요.",
        unsupportedAction: "지원되지 않는 작업입니다.",
      },
      toasts: {
        assessmentStarted: "평가가 시작되었습니다. 결과는 곧 표시됩니다.",
        matchingStarted:
          "임상 시험 매칭이 시작되었습니다. 결과가 준비되는 대로 갱신됩니다.",
      },
      payment: {
        creditsRequiredTitle: "크레딧 필요",
        creditsRequiredDesc:
          "매칭을 실행할 크레딧이 부족합니다. 분석 1회당 {credits} 크레딧이 소요됩니다.",
        availableCredits: "{count} 크레딧 사용 가능",
        freeRunsLeft: "무료 실행 {runs}회 남음 ({credits} 체험 크레딧)",
        purchaseButton: "크레딧 구매",
      },
      filters: {
        headerTitle: "필터 및 선택",
        subtextTemplate:
          "총 {total}개 중 {shown}개 표시. 요약본에 포함할 임상 시험을 선택하세요.",
        recruitingFocus:
          "현재 모집 중인 {count}개의 임상시험에 집중하고 있습니다.",
        recruitingDisabled: "종료된 시험을 포함하여 모든 상태를 표시합니다.",
        actions: {
          selectAllFiltered: "필터된 항목 전체 선택",
          clearSelection: "선택 해제",
          continueToShare: "공유 단계로 이동",
        },
        groups: {
          location: "위치",
          decision: "결정",
          status: "상태",
          all: "전체",
          recruiting: "모집 중",
          statusHint:
            "모집 필터는 새 참가자를 받고 있는 시험을 우선 보여줍니다.",
        },
        card: {
          sourceRecommendation: "추천",
          sourceResearch: "심층 분석",
          statusUnknown: "상태 알 수 없음",
          phasePrefix: "{phase}상",
          remote: "원격",
          scoreLabel: "점수 {score}",
          lastAssessed: "마지막 평가 {time}",
          origin: "출처: {origin}",
          includeInSummary: "요약에 포함",
          selected: "선택됨",
          addToSummary: "요약에 추가",
        },
        empty: "조건에 맞는 임상 시험이 없습니다. 필터 조건을 변경해 보세요.",
      },
      share: {
        headerTitle: "공유용 요약본",
        headerDescription:
          "강조하고 싶은 임상 시험을 선택하여 지원팀이나 의료진에게 보여줄 요약본을 생성하세요.",
        actions: {
          back: "뒤로",
          preparing: "준비 중...",
          copySummary: "요약 복사 ({count}개)",
        },
        info: {
          title: "요약본 활용 팁",
          description:
            "이 요약본에는 임상 시험의 핵심 내용, 적합성 점수, 중요 세부 사항이 포함되어 있어 의료진과 빠르게 상의할 수 있습니다. Polaris 어시스턴트에게 이 요약을 전달하여 다음 단계에 대한 도움을 받을 수도 있습니다.",
          openAssistant: "AI 어시스턴트 열기",
        },
        selectedTrials: "선택된 임상 시험",
        adjustFilters:
          "필터를 조정하여 요약에 포함할 다른 임상 시험을 찾아보세요.",
        summaryPreview: "요약 미리보기",
        readyBadge: "공유 준비 완료",
        placeholder:
          "임상 시험을 선택하고 '요약 복사'를 클릭하여 공유 가능한 내용을 생성하세요.",
        toasts: {
          copied: "요약본이 클립보드에 복사되었습니다.",
          readyTitle: "요약 준비 완료",
          readyDescription: "아래 미리보기에서 내용을 확인하고 복사하세요.",
          selectAtLeastOne: "최소 하나의 임상 시험을 선택해야 합니다.",
        },
      },
      detailModal: {
        title: "상세 정보",
        viewOnCtGov: "ClinicalTrials.gov에서 보기",
        close: "닫기",
        sections: {
          overview: "개요",
          eligibility: "적합성 평가",
          criteria: "일치 조건",
          missingInfo: "누락된 정보",
          whyFit: "적합할 수 있는 이유",
          doubleCheck: "다시 확인할 점",
          participation: "참여 기본사항",
          nextSteps: "다음 단계",
        },
        labels: {
          nctId: "NCT ID",
          title: "제목",
          status: "상태",
          phase: "단계",
          location: "위치",
          sponsor: "의뢰자",
          decision: "결정",
          rationale: "근거",
          matchLevel: "일치 수준",
          score: "점수",
          matchedOn: "매칭 일시",
          source: "출처",
          origin: "매칭 경로",
          none: "없음",
          notSpecified: "명시되지 않음",
          matchedCriteria: "일치하는 기준",
          therapyFocus: "치료 유형",
          therapyFocusUnknown: "치료 유형 확인 안 됨",
          needsClarification: "추가 확인 필요",
          matchStrength: "매칭 강도",
          matchedUnknown: "매칭 시점 알 수 없음",
        },
        summary: {
          title: "요약",
          description: "보호자나 의료진과 공유할 핵심 정보.",
        },
        buttons: {
          rerun: "재평가 실행",
          assessing: "평가 중...",
        },
        notes: {
          safety:
            "본 정보는 참고용입니다. 최종 적합성과 일정은 의료진 및 시험 코디네이터에게 확인하세요.",
          focus:
            "표적치료, 면역치료, 세포치료 임상을 우선 표시합니다. 새 기록이나 바이오마커가 있으면 다시 실행하세요.",
        },
        fallbacks: {
          rationale: "평가가 완료되면 적합성 요약이 표시됩니다.",
          noMissing:
            "추가로 확인할 사항이 없습니다. 최종 적합성은 의료진이 확인할 수 있습니다.",
        },
        therapyFocus: {
          targeted: "표적 치료 포커스",
          immunotherapy: "면역치료 포커스",
          cell: "세포치료 포커스",
        },
      },
    },
    guidelines: {
      breadcrumb: "가이드라인",
      pageTitle: "가이드라인 분석",
      pageDescription:
        "Polaris는 NCCN과 같은 공신력 있는 임상 가이드라인을 바탕으로 귀하의 치료 계획을 분석합니다. 표준 치료와 얼마나 일치하는지, 의사와 상의해야 할 부분은 무엇인지 확인해 보세요.",
      empty: {
        title: "가이드라인 분석 준비 중",
        description:
          "건강 기록을 추가하면 Polaris가 표준 임상 가이드라인과 비교하여 치료 계획의 적합성을 분석해 드립니다.",
        cta: "문서 업로드",
      },
      secondOpinion: {
        title: "AI 2차 소견",
        form: {
          placeholder: "선택 사항: 구체적인 질문이나 우려 사항을 적어주세요",
          generate: "2차 소견 생성",
          generating: "생성 중...",
        },
        toasts: {
          draftedTitle: "2차 소견 초안 생성됨",
          draftedDescription: "이 가이드라인에 대한 임상 요약을 추가했습니다.",
          errorTitle: "생성 실패",
          errorDescription: "잠시 후 다시 시도해 주세요.",
        },
        display: {
          draftedAtTemplate: "작성 일시: {time}",
          recently: "최근",
          clinicianOverview: "임상 개요",
          keyFindings: "주요 소견",
          concerns: "우려 사항",
          recommendedActions: "권장 조치",
          questionsForOncologist: "주치의에게 물어볼 질문",
          promptedWithPrefix: "사용자 입력:",
        },
      },
      header: {
        badgePending: "분석 대기 중",
        updated: "{time} 업데이트",
        ringAverageLabel: "평균 일치도",
        ringAverageCaption: "전체 평균 점수: {avg}/100",
        aligned: "일치",
        partial: "부분 일치",
        needsAttention: "주의 필요",
      },
      howItWorks: {
        title: "분석 원리",
        description:
          "기록된 치료법, 바이오마커, 추적 관찰 계획을 표준 임상 경로와 비교합니다. 점수표를 통해 잘 진행되고 있는 부분, 부분적으로 완료된 부분, 그리고 의사와 상의가 필요한 부분을 한눈에 파악할 수 있습니다.",
        badges: {
          nccn: "NCCN 기반",
          sourced: "문서 근거",
          readyToShare: "공유 가능",
        },
        actions: {
          askAssistant: "AI 어시스턴트에게 질문",
          askAssistantToastTitle: "어시스턴트 준비 완료",
          askAssistantToastDesc:
            "어떤 가이드라인을 자세히 볼지 말해주시면 대화 주제를 준비해 드립니다.",
          reviewDocuments: "근거 문서 검토",
          restart: "분석 다시 시작",
          restartPending: "다시 시작 중...",
          restartToastTitle: "재시작 요청됨",
          restartToastDescription:
            "점수표를 다시 생성하고 있습니다. 잠시 후 페이지를 새로고침해 주세요.",
          restartToastErrorTitle: "재시작 실패",
          restartToastErrorDescription:
            "분석을 다시 시작할 수 없습니다. 잠시 후 다시 시도하거나 지원팀에 문의하세요.",
          analyzeToastTitle: "분석 시작됨",
          analyzeToastDescription:
            "NCCN 일치도를 다시 계산하고 있습니다. 곧 확인하실 수 있습니다.",
          analyzeToastErrorTitle: "분석 시작 실패",
          analyzeToastErrorDescription:
            "다시 시도하거나 지원팀에 문의해 주세요.",
        },
      },
      card: {
        alignmentLabel: "가이드라인 일치도",
        updated: "{time} 업데이트",
        noSummary: "요약 없음",
        sections: {
          summary: "요약",
          recommendations: "권장 사항",
          gaps: "보완할 점",
          education: "교육 자료",
        },
        statusPending: "상태 대기 중",
        status: {
          analysisFailed: "분석 실패",
          initializing: "초기화 중...",
          loadingContext: "환자 컨텍스트 로드 중...",
          analyzingCompliance: "일치도 분석 중...",
          pending: "대기 중...",
        },
        alignmentScore: "일치 점수: {score} / 100",
      },
      selection: {
        step1Title: "1단계: 가이드라인 선택",
        step1Description:
          "치료 계획을 분석할 NCCN 임상 가이드라인을 선택하세요.",
        getSuggestions: "AI 추천 받기",
        getSuggestionsLoading: "AI 추천을 불러오는 중...",
        dividerLabel: "또는",
        browseAllLabelTemplate: "모든 가이드라인 보기 ({count})",
        previousAnalysesTitle: "이전 분석",
        previousAnalysesAnalyzedTemplate: "{time}에 분석됨",
        selectedGuidelineTitle: "선택된 가이드라인",
        changeButtonLabel: "변경",
        step2Title: "2단계: 분석 실행",
        step2DescriptionTemplate:
          "치료 계획을 NCCN {guideline} 가이드라인과 비교해 분석합니다.",
        runAnalysis: "▶ 분석 실행",
        runAnalysisLoading: "분석을 시작하는 중...",
        dialog: {
          title: "AI 추천 가이드라인",
          description: "의료 문서와 건강 프로필을 기반으로 합니다",
          analyzing: "건강 데이터를 분석하는 중...",
          errorHint:
            "의료 문서를 업로드하거나 처리가 끝날 때까지 기다린 후 다시 시도해 주세요.",
          confidenceLabel: "신뢰도:",
          select: "선택",
          cancel: "취소",
          browseAll: "모든 가이드라인 보기",
          emptyLoading: "AI 추천을 생성하는 중...",
          emptyNoSuggestions:
            "추천 항목이 없습니다. 먼저 의료 문서를 업로드해 주세요.",
          paymentRequiredToast:
            "AI 제안을 계속 사용하려면 크레딧을 추가하세요.",
          paymentRequiredMessage: "AI 제안을 받으려면 크레딧이 필요합니다.",

          snapshotMissingError:
            "We couldn't find any processed documents yet. Please upload a medical record and wait for it to finish processing.",
          genericError: "Failed to get AI suggestions. Please try again.",
        },
        toasts: {
          guidelineSelectedTemplate: "선택됨: {guideline}",
        },

        creditsRequired: {
          title: "Credits Required",
          descriptionTemplate:
            "You don't have enough credits to run this analysis. Each analysis costs {credits} credits.",
          button: "Purchase Credits",
        },
        allGuidelines: {
          title: "All NCCN Guidelines",
          description: "Select the guideline that best matches your condition",
        },
      },
      analysis: {
        inProgressTitle: "분석 진행 중",
        inProgressDescriptionFallback: "가이드라인 분석을 처리하는 중입니다...",
        reportTitle: "360도 전략 보고서",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 분석 다시 실행",
        tabs: {
          overview: "요약",
          diagnosis: "진단",
          treatment: "치료",
          toxicity: "안전성",
          holistic: "생활/전인적 측면",
          questions: "질문",
        },
        legacyBannerTitle: "이전 형식의 분석이 감지되었습니다",
        legacyBannerDescription:
          '이 분석은 이전 형식으로 생성되었습니다. 위의 "분석 다시 실행"을 클릭하여 진단, 치료, 안전성 등 세부 섹션을 포함한 360도 종합 전략 보고서를 새로 생성하세요.',
        legacyBannerUpgradeButton: "종합 보고서로 업그레이드",
      },
      progress: {
        title: "가이드라인 분석",
        stageLabel: "단계 진행률",
        estimatedTime: "일반적으로 30-60초가 소요됩니다.",
        takingLonger: "평소보다 오래 걸리고 있습니다. 기다려 주세요...",
        canLeave: "아직 처리 중입니다. 이 페이지를 안전하게 나가셔도 됩니다.",
        retryAttemptTemplate: "재시도 {current}/{max}",
        stages: {
          queued: {
            title: "대기 중",
            description: "분석이 곧 시작됩니다...",
          },
          preparing: {
            title: "준비 중",
            description: "환자 상황과 의료 기록을 불러오는 중...",
          },
          analyzing: {
            title: "분석 중",
            description: "치료 계획을 NCCN 가이드라인과 비교 중...",
          },
          completed: {
            title: "완료",
            description: "360도 전략 보고서가 준비되었습니다.",
          },
          failed: {
            title: "실패",
            description: "분석을 완료할 수 없습니다. 다시 시도해 주세요.",
          },
        },
        errors: {
          generic:
            "분석에 실패했습니다. 다시 시도하거나 문제가 계속되면 지원팀에 문의하세요.",
        },
      },
    },
    secondOpinionPage: {
      title: "독립적인 2차 소견",
      description:
        "NCCN 가이드라인을 기반으로 진단의 확실성을 검토하고, 치료의 빈틈을 찾아내며, 사례에 맞는 다음 단계까지 제시하는 솔직한 2차 소견을 요청할 수 있습니다.",
      emptyTitle: "가이드라인 분석이 아직 없습니다",
      emptyDescription:
        "먼저 가이드라인 분석을 실행하면 2차 소견 기능을 사용할 수 있습니다.",
      section: {
        latestAnalysisTemplate: "최근 분석 {time}",
        currentPlanDescription:
          "최신 진료 기록을 자동으로 사용합니다—가이드라인 선택이 필요 없습니다.",
        latestRecordsTitle: "최신 의료 기록 사용—사전 분석 불필요.",
        latestRecordsSubtitle: "최신 기록에 자동으로 연결됩니다.",
        viewDefaultQuestions: "기본 질문 보기",
        cardTitle: "독립적인 2차 소견",
        noReportData: "보고서 데이터가 없습니다.",
        inProgressTitle: "2차 소견 생성 중",
        inProgressDescriptionFallback: "2차 소견을 처리하고 있습니다...",
        summaryHeading: "가이드라인 요약",
        defaultQuestionsHeading: "기본 임상 질문",
        defaultQuestionsIntro:
          "포괄적인 2차 소견은 다음 항목을 자동으로 다룹니다:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "진단의 확실성:",
            description:
              "진단 평가에 빠진 부분은 없는지, 추가로 진행해야 할 검사가 있는지 확인합니다.",
          },
          treatment: {
            title: "치료 방침의 정렬:",
            description:
              "현재 치료 계획이 최신 NCCN 가이드라인과 임상 근거에 부합하는지 살펴봅니다.",
          },
          alternatives: {
            title: "대체 옵션:",
            description:
              "가이드라인에서 권장하는 다른 치료나 검토해야 할 임상 시험이 있는지 확인합니다.",
          },
          biomarkers: {
            title: "바이오마커 기반 기회:",
            description:
              "사용 가능한 바이오마커를 바탕으로 고려해야 할 표적 치료나 정밀의학 옵션이 있는지 확인합니다.",
          },
          gaps: {
            title: "중요한 공백:",
            description:
              "우선적으로 해결해야 할 다음 단계와 정보 공백이 무엇인지 정리합니다.",
          },
        },
      },
      tabs: {
        overview: "개요",
        diagnosis: "진단",
        treatment: "치료",
        critical: "중요",
        actions: "조치",
        candid: "솔직한 의견",
      },
      credits: {
        reserveError:
          "계속하려면 크레딧을 추가하세요. 이 요청에 대한 크레딧을 예약할 수 없습니다.",
        creditsRequiredTitle: "크레딧 필요",
        notEnoughCredits:
          "크레딧이 부족합니다. 분석 비용은 {credits} 크레딧입니다.",
        couldNotReserve:
          "이 요청에 대한 크레딧을 예약할 수 없습니다. 크레딧을 추가하고 다시 시도하세요.",
        availableBalance: "{balance} 크레딧 사용 가능",
        freeTrialRemaining:
          "{remaining}회 무료 실행 남음 ({total} 무료 체험 크레딧)",
        purchaseButton: "크레딧 구매",
      },
      form: {
        summaryToggleLabel: "집중해서 다루고 싶은 질문 추가 (선택 사항)",
        questionLabel: "구체적인 질문",
        counterTemplate: "{count} / 500자",
        placeholder:
          "예: 최근 영상 검사 결과를 고려했을 때, 병합 요법으로 변경해야 할까요?",
        helper: "이 질문은 위의 기본 임상 질문에 더해 추가로 다뤄집니다.",
        submitLabel: "2차 소견 요청",
        submitQueuedLabel: "대기열에 추가됨",
        queuedHelper: "보고서가 준비되면 알려드립니다 (보통 2~5분 소요).",
      },
      list: {
        noOpinionYet:
          "이 가이드라인에 대한 2차 소견은 아직 생성되지 않았습니다.",
      },
      toasts: {
        queuedTitle: "2차 소견을 요청했습니다",
        queuedDescriptionTemplate:
          "{guideline} 결과가 수 분 내에 업데이트됩니다.",
        errorTitle: "2차 소견을 대기열에 추가하지 못했습니다",
        paymentRequired: "2차 소견을 요청하려면 크레딧을 추가하세요.",
      },
      jobs: {
        title: "최근 2차 소견 작업",
        description: "최근 10개 요청의 처리 이력",
        columns: {
          guideline: "가이드라인",
          status: "상태",
          attempts: "시도 횟수",
          queued: "대기 중",
          completed: "완료",
          error: "오류",
        },
      },
      progress: {
        title: "2차 소견 분석",
        stageLabel: "단계 진행률",
        estimatedTime: "일반적으로 1~2분 정도 소요됩니다.",
        takingLonger: "예상보다 오래 걸리고 있습니다. 잠시만 기다려주세요...",
        canLeave: "처리 중입니다. 이 페이지를 안전하게 나갈 수 있습니다.",
        retryAttemptTemplate: "재시도 {current} / {max}",
        unknownGuideline: "가이드라인 분석",
        stages: {
          queued: {
            title: "대기 중",
            description: "귀하의 2차 소견 분석이 곧 시작될 예정입니다...",
          },
          loadingAnalysis: {
            title: "분석 로드 중",
            description: "가이드라인 분석 및 환자 컨텍스트를 로드 중입니다...",
          },
          generatingOpinion: {
            title: "소견 생성 중",
            description:
              "치료 계획을 분석하고 독립적인 임상 평가를 생성 중입니다...",
          },
          completed: {
            title: "완료",
            description: "2차 소견 보고서가 준비되었습니다.",
          },
          failed: {
            title: "실패",
            description: "분석을 완료할 수 없습니다. 다시 시도해주세요.",
          },
        },
        errors: {
          generic:
            "분석이 실패했습니다. 다시 시도하거나 문제가 계속되면 지원팀에 문의하세요.",
        },
      },
    },
    deepSearch: {
      breadcrumb: "심층 검색",
      pageTitle: "심층 검색 연구",
      pageDescription:
        "Gemini와 Google 검색을 연동하여 최신 치료 옵션, 임상 근거, 관련 문헌을 귀하의 프로필에 맞춰 심층적으로 조사합니다.",
      newSearch: {
        label: "어떤 주제를 조사할까요?",
        title: "새 검색 시작",
        description:
          "알고 싶은 임상적 질문이나 치료 결정에 대해 설명해 주세요.",
        placeholder:
          "예: CDK4/6 억제제 내성 후 전이성 유방암(ER+/HER2-)에 대한 표적 치료 및 병용 요법 조사",
        button: "심층 검색 시작",
        buttonLoading: "시작하는 중...",
        helper:
          "Gemini와 Google 검색을 활용하여 3단계 심층 조사를 수행합니다. 광범위한 검색으로 시작하여, 유망한 단서를 깊이 파고들고, 사례 연구와 임상 시험으로 검증합니다.",
        suggestionsLabel: "Need inspiration?",
        suggestions: [
          "What are the latest treatment options for my cancer type and stage?",
          "Compare side effects and effectiveness of my current treatment alternatives.",
          "What do my biomarker results mean for my treatment options?",
          "Explore immunotherapy options available for my condition.",
        ],
        placeholderTitle: "Kick off your first Deep Search",
        placeholderDescription:
          "Tell us what to research and we will run a 3-round Gemini + Google Search workflow for you.",
        badges: {
          geminiWithSearch: "Gemini 3.0 + Google 검색",
          rounds: "3단계 조사",
          references: "참고 문헌: 인용 + 선별된 출처",
        },
        toastSuccess:
          "심층 검색이 대기열에 추가되었습니다. 완료되면 알려드리겠습니다.",
        toastError: "심층 검색을 시작할 수 없습니다. 다시 시도해 주세요.",
        paymentRequiredToast: "심층 검색을 시작하려면 크레딧을 추가하세요.",
      },
      previousSearches: {
        title: "이전 검색 기록",
        description:
          "보고서를 선택하여 전체 결과, 단계별 상세 내용, 참고 문헌을 확인하세요.",
        empty:
          "검색 기록이 없습니다. 위에서 첫 번째 심층 검색을 시작해 보세요.",
        filterPlaceholder: "Filter by diagnosis, biomarker, or treatment",
        clearFilter: "Clear",
        noMatches: "No searches match your filter.",
        placeholderTitle: "Select a report to view results",
        placeholderDescription:
          "Use the panel on the left to reopen a report or create a fresh query.",
        viewLatest: "View latest report",
      },
      errors: {
        queryTooShort: "Tell us what to research (at least 8 characters).",
        unknownAction: "Unknown action",
        roundSummaryFallback: "Unable to generate summary for this round.",
      },
      credits: {
        title: "Credits Required",
        description:
          "You don't have enough credits to run a deep search. Each analysis costs {credits} credits.",
        available: "{count} credit{s} available",
        freeTrial:
          "{runs} free run{s_runs} left ({credits} free trial credit{s_credits})",
        purchase: "Purchase Credits",
      },
      reportViewer: {
        disclaimer:
          "심층 검색은 3단계 자동화 프로세스로 진행됩니다. 결과는 전문적인 의학적 조언을 대체할 수 없습니다.",
        emptyTitle: "심층 검색 보고서",
        emptyDescription: "결과를 보려면 이전 검색을 선택하세요.",
        emptyHelper:
          "새로운 심층 검색을 시작하여 인용 문헌이 포함된 맞춤형 보고서를 받아보세요.",
        headerTitle: "Gemini 심층 검색",
        status: {
          completed: "완료",
          failed: "실패",
          researching: "조사 중",
          queued: "대기 중",
          round1: "1단계: 전체 탐색 (광범위)",
          round2: "2단계: 심층 분석",
          round3: "3단계: 검증 및 확인",
          generating: "최종 보고서 생성 중...",
        },
        progressLabel: "진행 상황",
        patientContext: {
          title: "환자 컨텍스트",
          description: "조사 과정에 공유된 요약 정보 및 바이오마커입니다.",
          contextTitle: "컨텍스트 요약",
          contextEmpty: "컨텍스트 정보가 없습니다.",
          biomarkerTitle: "바이오마커 요약",
          biomarkerEmpty: "바이오마커 데이터가 없습니다.",
        },
        rounds: {
          title: "조사 단계",
          description:
            "각 단계는 이전 단계의 결과를 바탕으로 더 높은 품질의 근거를 찾아냅니다.",
          awaitingFirst: "1단계 결과를 기다리는 중...",
          queuedTemplate: "{count}단계 대기 중...",
          badgeTemplate: "{n}단계",
          inProgress: "진행 중",
          toggleDetails: "상세 내용 보기/숨기기",
          queryPrefix: "질문:",
          keyFindings: "주요 발견",
          recommendationsTitle: "추천 다음 단계",
        },
        mainReport: {
          title: "메인 보고서",
          description:
            "모든 단계가 완료된 후 생성되는 최종 Markdown 보고서입니다. 인용 문헌이 포함됩니다.",
          pending: "모든 단계가 완료되면 최종 보고서가 여기에 표시됩니다.",
        },
        references: {
          title: "참고 문헌",
          description: "본문 내 인용은 아래 출처 목록과 연결됩니다.",
        },
      },
      reportCard: {
        status: {
          queued: "대기 중",
          processing: "처리 중",
          completed: "완료",
          failed: "실패",
        },
        inProgress: "진행 중",
        citationsLabel: "인용",
        readyLabel: "보고서 준비됨",
        roundProgressTemplate: "진행률: {done} / {total} 단계",
      },
      citations: {
        empty: "최소 한 단계가 완료되면 인용 문헌이 여기에 표시됩니다.",
        viewSource: "원문 보기",
        publishedPrefix: "발행: ",
        accessedPrefix: "접속: ",
      },
    },
    marketplace: {
      breadcrumb: "데이터 마켓플레이스",
      pageTitle: "데이터 기여 마켓플레이스",
      pageDescriptionTemplate:
        "{name}님, Polaris에서는 귀하가 원할 때 연구에 참여할 수 있습니다. 한곳에서 캠페인을 검토하고, 동의를 관리하고, 보상을 확인하세요.",
      empty: {
        title: "참여 가능한 기여 캠페인 없음",
        description:
          "Polaris가 귀하에게 적합한 연구 캠페인을 찾을 수 있도록 더 많은 데이터가 필요합니다. 문서가 업로드되고 분석되면 여기에 표시됩니다.",
        cta: "문서 검토",
      },
      header: { matches: "{count}개의 활성 매칭" },
      safety: {
        title: "3단계 안전 장치",
        bullets: {
          consent: "동의 제어판에서 모든 공유를 직접 관리합니다.",
          payout: "투명한 보상 지급 상태.",
          exports: "전체 내보내기 기록 및 감사 추적.",
        },
      },
      protection: {
        title: "데이터 보호 방식",
        description:
          "모든 캠페인은 주최 기관, 보상, 요청 데이터 유형, 처리 일정을 공개합니다. 언제든지 즉시 동의를 철회할 수 있으며, 데이터가 처리되면 지급 대기열에 업데이트됩니다.",
        badges: {
          consentLogged: "동의 기록됨",
          payoutTracked: "지급 추적됨",
          exportAudited: "내보내기 감사됨",
        },
        assistant: {
          button: "Polaris 어시스턴트에게 동의서 검토 요청",
          toastTitle: "도움이 필요하신가요?",
          toastDescription:
            "어시스턴트가 연구 코디네이터에게 물어볼 질문을 작성해 드립니다.",
        },
      },
      cohortMatches: {
        title: "코호트 매칭",
        description:
          "매일 밤 자동화 시스템이 코호트 필터와 귀하의 최신 기록을 비교합니다. 동의하기 전에 아래 매칭 내용을 검토하세요.",
        empty:
          "아직 코호트 매칭이 없습니다. 새 기록을 업로드하거나 다음 갱신 후 다시 확인해 주세요.",
        table: {
          campaign: "캠페인",
          reason: "사유",
          matchedAt: "매칭 일시",
        },
        unknownCampaign: "알 수 없는 캠페인",
        reasonFallback: "코호트 기준 충족",
      },
      campaigns: {
        title: "캠페인",
        description:
          "참여 가능한 프로그램을 둘러보고, 원할 때 동의를 켜거나 끌 수 있습니다.",
        organizationFallback: "독립 연구",
        badge: { consented: "동의됨", review: "검토" },
        rewardLabel: "보상 {amount}",
      },
      consent: {
        title: "동의 제어판",
        description:
          "선택한 캠페인에 대한 접근 권한을 부여, 검토 또는 철회합니다. 변경 사항은 즉시 적용됩니다.",
        status: {
          pending: "검토 대기 중",
          active: "동의 활성",
          revoked: "철회됨",
        },
        rewardLedger: {
          title: "보상 원장",
          empty:
            "아직 기록된 보상이 없습니다. 데이터가 처리되면 여기에 항목이 나타납니다.",
          table: {
            amount: "금액",
            type: "유형",
            status: "상태",
            notes: "비고",
          },
        },
        exports: {
          title: "투명성 타임라인",
          empty:
            "아직 내보내기가 수행되지 않았습니다. 데이터가 공유되면 지급 참조와 함께 기록이 표시됩니다.",
          table: {
            exported: "내보내짐",
            dataTypes: "데이터 유형",
            records: "기록",
            paymentStatus: "지급 상태",
          },
        },
        batches: {
          title: "지급 배치",
          caption: "마켓플레이스 지급을 위해 제출된 최근 지급 배치",
          table: {
            batch: "배치",
            processor: "처리자",
            items: "항목",
            submitted: "제출됨",
            status: "상태",
          },
        },
      },
      tips: {
        title: "마켓플레이스 팁",
        description: "다음 사항을 기억하여 주도권을 유지하세요.",
        entries: {
          reviewConsent: {
            title: "동의서 PDF 검토",
            description:
              "각 캠페인은 법적 구속력이 있는 동의서 전문과 연결됩니다. Polaris는 감사를 위해 모든 버전을 저장합니다.",
          },
          trackPayouts: {
            title: "지급 추적",
            description:
              "지급 보류 상태는 처리자가 배치를 대기열에 넣으면 제출됨으로 변경됩니다. 비서 패널에서 알림을 보내드립니다.",
          },
          controlExports: {
            title: "내보내기 제어",
            description:
              "언제든지 자신의 내보내기 기록을 다운로드하거나 공유를 철회할 수 있습니다. Polaris는 모든 파트너에게 자동으로 업데이트를 알립니다.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "생체 지표 추적",
      breadcrumb: "생체 지표",
      pageTitle: "생체 지표 추적",
      pageDescription:
        "검사 결과를 기록하여 시간 경과에 따른 변화를 추적하고, 참고 범위와 비교하며, 중요한 변화에 대한 AI 알림을 받아보세요.",
      header: {
        showingTemplate:
          "{biomarkers}개의 생체 지표 · 총 {readings}회 측정 · {flagged}건 범위 벗어남",
        toggleAll: "전체 보기",
        toggleFlaggedOnly: "범위 벗어난 항목만",
      },
      empty:
        "필터 결과가 없습니다. 첫 번째 검사 결과를 추가하여 추적을 시작해 보세요.",
      table: {
        biomarker: "생체 지표",
        trend: "추세",
        latestValue: "최근 값",
        referenceRange: "참고 범위",
        date: "날짜",
        status: "상태",
      },
      card: {
        readingsCount: "{count}회 측정",
        trendAria: "{biomarker}의 추세",
        latestValue: "최근 값",
        referenceRange: "참고 범위",
        date: "날짜",
        status: "상태",
      },
      status: {
        noRange: "범위 미설정",
        noRangeHelper: "참고 범위 정보 없음",
        above: "범위 초과",
        aboveHelper: "목표 ≤ {max}",
        below: "범위 미만",
        belowHelper: "목표 ≥ {min}",
        within: "정상 범위",
        withinHelper: "목표 달성",
        qualitative: "정성적",
        qualitativeHelper: "비수치 결과",
      },
      dialog: {
        trigger: "수치 추가",
        title: "생체 지표 수치 추가",
        description:
          "새로운 검사 결과를 기록하여 추세를 업데이트하고 참고 범위와 비교한 피드백을 즉시 확인하세요.",
        form: {
          biomarkerLabel: "생체 지표",
          biomarkerPlaceholder: "예: CA-125",
          valueLabel: "수치",
          unitLabel: "단위",
          unitPlaceholder: "mg/dL",
          refMinLabel: "참고 범위 (최소)",
          refMaxLabel: "참고 범위 (최대)",
          optionalPlaceholder: "선택 사항",
          observedLabel: "측정일",
          saveButton: "저장",
          saving: "저장 중...",
          cancel: "취소",
        },
      },
      toasts: {
        saved: "생체 지표가 저장되었습니다.",
        saveError: "저장에 실패했습니다. 다시 시도해 주세요.",
        invalid: "입력 내용을 확인해 주세요.",
      },
      categories: {
        trendable: {
          title: "종양 표지자 및 검사 수치",
          description:
            "참고 범위와 비교하며 시간 경과에 따라 추적할 수 있는 수치형 값입니다.",
        },
        molecular: {
          title: "분자·유전체 소견",
          description: "변이, 융합, IHC 마커 등과 같은 정성적 소견입니다.",
        },
        other: {
          title: "기타 생체 지표",
          description: "위 범주에 속하지 않는 기타 측정값입니다.",
        },
      },
      historyDialog: {
        titleTemplate: "{biomarker} 기록",
        descriptionTemplate: "시간 경과에 따른 {count}개의 측정값을 표시합니다",
        empty: "사용 가능한 데이터가 없습니다",
        close: "닫기",
      },
    },

    settings: {
      menu: {
        account: "계정",
        appearance: "화면 설정",
        language: "언어",
        connections: "연동 관리",
        notifications: "알림",
        sessions: "세션",
        password: "비밀번호",
      },
      pages: {
        account: {
          title: "계정",
          avatar: "프로필 사진",
          clickToChange: "사진을 변경하려면 클릭하세요.",
          nameEmail: "이름 & 이메일",
          currentSignIn: "현재 로그인",
          signedInAs: "현재 로그인된 계정: {email}",
          deleteAccount: "계정 삭제",
          deleteDescription: "계정을 영구적으로 삭제합니다.",
        },
        appearance: {
          title: "화면 설정",
          description:
            "앱의 화면 스타일을 설정합니다. 라이트 모드와 다크 모드를 자동으로 전환할 수 있습니다.",
        },
        language: {
          title: "언어",
          description: "AI 생성 콘텐츠 및 요약의 언어를 설정합니다.",
          hint: "이 설정은 AI 생성 콘텐츠와 요약의 언어를 결정합니다.",
          save: "설정 저장",
          saving: "저장 중...",
        },
        connections: {
          title: "연동 관리",
          description: "타사 서비스와 계정을 연결할 수 있습니다.",
        },
        notifications: {
          title: "알림",
          description: "Polaris가 보내는 알림을 어떻게 받을지 설정하세요.",
          form: {
            cardTitle: "알림 환경설정",
            cardDescription: "알림 주기, 전송 채널, 시간을 설정합니다.",
            enableLabel: "알림 켜기",
            enableDescription:
              "문서 요약, AI 분석, 임상 시험 매칭 등의 일일 요약을 받습니다.",
            cadenceLabel: "알림 주기",
            sendTimeLabel: "알림 시간 (UTC)",
            timezoneLabel: "시간대",
            timezoneFootnote: "선택한 시간대는 향후 현지화에 사용됩니다.",
            channelsLabel: "전송 채널",
            cadenceOptions: {
              daily: "매일",
              weekly: "매주",
              monthly: "매월",
            },
            channelNames: { email: "이메일", sms: "문자", push: "푸시" },
            save: "설정 저장",
            saving: "저장 중...",
          },
          upcoming: {
            title: "예정된 알림",
            description: "다음 발송 일정과 최근 전송 내역입니다.",
            nextReminder: "다음 알림",
            disabled: "알림이 꺼져 있습니다.",
            recentTitle: "최근 전송",
            recentEmpty: "최근 전송 내역이 없습니다.",
          },
          components: {
            stats: {
              errorTitle: "오류",
              errorDescription: "통계를 불러올 수 없습니다.",
              cards: {
                totalTitle: "총 발송",
                totalSubtitle: "총 이메일 알림",
                deliveredTitle: "전송됨",
                deliveredSubtitle: "전송률 {rate}%",
                failedTitle: "실패",
                failedSubtitle: "실패율 {rate}%",
                pendingTitle: "대기 중",
                pendingSubtitle: "전송 대기 중",
              },
              activity: {
                title: "최근 활동",
                description: "지난 7일간의 이메일 알림",
                legendDaily: "일일 활동",
                legendSent: "전송됨",
                legendFailed: "실패",
                emptyTitle: "최근 활동 없음",
                emptySubtitle: "알림 활동이 여기에 표시됩니다.",
              },
              quick: {
                title: "성능 지표",
                description: "이메일 전송 지표",
                successRate: "전송 성공률",
                avgDaily: "일일 평균",
                perDaySuffix: "건/일",
                systemHealth: "시스템 상태",
                healthGood: "정상",
                healthNeedsAttention: "확인 필요",
              },
            },
            history: {
              errorTitle: "오류",
              errorDescription: "기록을 불러올 수 없습니다.",
              headerTitle: "이메일 기록",
              headerDescription: "이메일 알림 기록 및 상태",
              totalTemplate: "총 {count}건",
              searchPlaceholder: "검색...",
              statusPlaceholder: "상태 필터",
              filterAll: "전체",
              filterSent: "전송됨",
              filterFailed: "실패",
              filterPending: "대기 중",
              filterCancelled: "취소됨",
              emptyTitle: "알림 없음",
              emptyAdjustFilters: "필터를 변경해 보세요.",
              emptyWillAppear: "알림이 전송되면 여기에 표시됩니다.",
              loadMore: "더 보기",
              item: {
                toPrefix: "수신: ",
                sentTemplate: "전송: {date}",
                createdTemplate: "생성: {date}",
                showMore: "더 보기",
                showLess: "접기",
                idLabel: "알림 ID:",
                errorLabel: "오류:",
                templateLabel: "템플릿:",
              },
            },
          },
        },
        email: {
          title: "이메일 알림",
          description: "이메일 알림 수신 설정 및 구독을 관리합니다.",
          cardTitle: "이메일 설정",
          cardDescription: "어떤 이메일을 언제 받을지 설정하세요.",
          save: "설정 저장",
          saving: "저장 중...",
          enableLabel: "이메일 알림 켜기",
          enableDescription: "Polaris의 이메일 알림을 받습니다.",
          frequencyLabel: "알림 빈도",
          frequencyHelp: "얼마나 자주 알림을 받을지 선택하세요.",
          digestTimeLabel: "요약 시간",
          digestTimeHelp: "언제 요약 메일을 받으시겠습니까?",
          categoriesLabel: "알림 카테고리",
          categoriesDescription: "수신할 알림 유형을 선택하세요.",
          frequencyOptions: {
            instant: "즉시",
            daily: "매일",
            weekly: "매주",
            never: "받지 않음",
          },
          categories: {
            appointments: {
              name: "진료/예약",
              description: "예정된 진료 및 예약에 대한 알림",
            },
            documents: {
              name: "문서",
              description: "새 문서가 업로드될 때 알림",
            },
            messages: {
              name: "메시지",
              description: "치료 팀의 새 메시지 알림",
            },
            biomarkers: {
              name: "생체 지표",
              description: "생체 지표 결과 및 경고 알림",
            },
            tasks: {
              name: "할 일 & 리마인더",
              description: "할 일 및 마감일 알림",
            },
            system: {
              name: "시스템 알림",
              description: "중요한 시스템 업데이트 및 계정 알림",
            },
            marketing: {
              name: "마케팅 & 소식",
              description: "제품 업데이트, 팁, 뉴스레터",
            },
          },
        },
        password: {
          title: "비밀번호",
          changeTitle: "비밀번호 변경",
          changeDescription:
            "비밀번호를 설정했다면 여기서 변경할 수 있습니다. 잊어버린 경우 아래에서 재설정하세요.",
          resetTitle: "비밀번호 재설정",
          resetDescription:
            "비밀번호를 잊으셨나요? 여기서 재설정할 수 있습니다. 소셜 로그인으로 가입한 경우에도 여기서 비밀번호를 설정할 수 있습니다.",
          resetCta: "비밀번호 재설정 ↗",
        },
        sessions: {
          title: "세션",
          description:
            "필요한 경우 다른 모든 브라우저 세션에서 로그아웃할 수 있습니다. 최근 세션 목록이 아래에 표시되지만 완전하지 않을 수 있습니다. 계정이 도용된 것 같다면 비밀번호도 변경하세요.",
        },
      },
    },
  },
};
