import { documentExclusionCopy } from "../document-exclusion-copy";
import { operationsCopy } from "../operations-copy";
import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { koAccountErrors, koAttention, koUserNav } from "../workspace-copy/ko";
import { mtbResultCopy } from "./mtb-result/ko";

export const ko: TranslationDictionary = {
  attention: koAttention,
  languageName: "한국어",
  common: {
    home: "홈",
    accessibility: {
      skipToMainContent: "본문으로 건너뛰기",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "환자 요약 키워드 일치에 기반한 대체 권장사항입니다.",
      guidelineRelevanceUnknown: "환자 요약에서 관련성을 확인할 수 없습니다.",
      manualReviewRequired: "수동 검토가 필요합니다.",
      manualReviewRequiredTemplate: "수동 검토 필요: {reasons}",
      eligibilityUnavailable: "적격성을 자동으로 평가할 수 없습니다.",
      rationaleUnavailable: "근거가 제공되지 않았습니다.",
      trialSiteVerificationTemplate: "임상시험 기관 확인 필요: {criterion}",
    },
    labels: {
      patient: "환자",
      you: "귀하",
      features: "기능",
      security: "보안",
    },
    reports: {
      tagline: "기밀 • AI 생성 • 의료 조언이 아님",
      anonymousPatient: "익명",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "환자",
        generated: "생성",
        reference: "참조",
        guideline: "가이드라인",
        language: "언어",
        model: "모델",
        citations: "출처",
        trials: "임상시험",
        status: "상태",
        agent: "에이전트",
        assessment: "평가",
        complianceScore: "준수 점수",
        overallConfidence: "전체 신뢰도",
      },
      markdown: {
        disclaimer:
          "**면책 조항:** 이 보고서는 Polaris AI가 생성했습니다. 정보 제공 목적이며 의료 조언, 진단 또는 치료가 아닙니다. 항상 자격을 갖춘 의료 제공자와 상담하십시오.",
      },
      medicalDisclaimer: {
        label: "의료 면책 조항:",
        text: "이 보고서는 인공지능 시스템(Polaris)이 생성했으며 정보 제공 및 교육 목적에 한합니다. 이는 의료 조언, 진단 또는 치료가 아닙니다. 여기에 제공된 내용은 전문적인 의료 조언, 진단 또는 치료를 대체해서는 안 됩니다. 의료 상태와 관련하여 궁금한 점이 있으면 반드시 담당 의사 또는 자격을 갖춘 의료 제공자에게 상담하십시오. 이 보고서에 적힌 내용을 이유로 전문적인 의료 조언을 무시하거나 진료를 미루지 마십시오.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "환자 또는 가족 구성원",
      caregiver_support: "돌봄팀",
      caregiver_family_doctor: "가정의",
      caregiver_oncologist: "종양 전문의",
      apply_as_clinician: "임상의로 신청",
      admin: "관리자",
    },
    recommendations: {
      avoid: "피할 것",
      use_with_caution: "주의해서 사용",
      acceptable: "허용 가능",
    },
    actions: {
      contactSupport: "고객지원 문의",
      signIn: "로그인",
      signUp: "회원가입",
      getStarted: "무료로 시작하기",
      startFreeToday: "오늘 무료로 시작하세요",
      seeHowItWorks: "이용 방법 알아보기",
      signOut: "로그아웃",
      save: "저장",
      cancel: "취소",
      delete: "삭제",
      deleteConfirmation: "정말로 삭제하시겠습니까?",
      edit: "편집",
      view: "보기",
      download: "다운로드",
      upload: "업로드",
      search: "검색",
      filter: "필터",
      sort: "정렬",
      addFilter: "필터 추가",
      export: "내보내기",
      remove: "제거",
      clear: "지우기",
      more: "더보기",
      close: "닫기",
      confirm: "확인",
      submit: "제출",
      continue: "계속",
      back: "뒤로",
      backToHome: "홈으로 돌아가기",
      goHome: "홈으로 이동",
      reloadPage: "페이지 새로고침",
      scrollToTop: "맨 위로 스크롤",
      scrollToBottom: "맨 아래로 스크롤",
    },
    reportPdfActions: {
      downloadPdf: "PDF 다운로드",
      emailReport: "보고서 이메일 전송",
      printFallback: "인쇄",
      generatingPdf: "PDF 생성 중...",
      pdfUnavailable: "PDF를 사용할 수 없음",
      menuAriaLabel: "보고서 작업",
      emailDialog: {
        title: "보고서 PDF 이메일 전송",
        description: "이 보고서 PDF의 보안 사본을 이메일 주소로 전송합니다.",
        emailLabel: "수신자 이메일",
        emailPlaceholder: "doctor@example.com",
        cancel: "취소",
        send: "이메일 전송",
        sending: "전송 중...",
        success: "보고서 이메일이 성공적으로 대기열에 추가되었습니다.",
        errors: {
          invalidEmail: "유효한 이메일 주소를 입력해 주세요.",
          rateLimited:
            "이 보고서에 대한 이메일 요청이 너무 많습니다. 나중에 다시 시도해 주세요.",
          reportNotFound: "보고서를 찾을 수 없습니다.",
          pdfGenerating:
            "PDF가 아직 생성 중입니다. 잠시 후 다시 시도해 주세요.",
          pdfUnavailable: "이 보고서에 대한 PDF를 사용할 수 없습니다.",
          queueUnavailable:
            "이메일 전송을 일시적으로 사용할 수 없습니다. 나중에 다시 시도해 주세요.",
          generic: "지금은 보고서 이메일을 보낼 수 없습니다.",
        },
      },
    },
    a11y: {
      breadcrumb: "탐색 경로",
      analysisProgress: "분석 진행률",
      secondOpinionAnalysisProgress: "세컨드 오피니언 분석 진행률",
    },
    languageSwitcher: {
      label: "언어",
      placeholder: "언어 선택",
    },
    localeAvailability: {
      title: "언어 지원 현황",
      unavailableTemplate:
        "{language}(이)가 기본 설정으로 저장되어 있으나 아직 지원되지 않습니다. 번역 검토가 완료될 때까지 Polaris에서 전체 영문 환경이 표시됩니다.",
      unsupportedTemplate:
        '요청하신 언어 "{language}"(은)는 지원되지 않습니다. Polaris에서 전체 영문 환경이 표시됩니다.',
      dictionaryLoadFailed:
        "선택한 언어를 불러올 수 없습니다. Polaris에서 전체 영문 환경이 표시되며 오류가 기록되었습니다.",
      emailNoticeTemplate:
        "저장된 기본 언어는 {language}입니다. 해당 로캘이 아직 지원되지 않아 본 메시지는 영어로 표시됩니다.",
      pdfOriginalArtifactNoticeTemplate:
        "{language}(으)로 요청되었으나 해당 로캘이 아직 지원되지 않습니다. 래퍼 라벨은 영어로 표시됩니다. 아래 보고서 본문은 저장된 원본 문서이며 번역되지 않았습니다.",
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
      tagline: "환자 역량 강화",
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
    fileUpload: {
      errors: {
        invalidTypeTemplate:
          '파일 "{file}"은(는) 허용되지 않는 파일 형식입니다.',
        maxFilesTemplate: "최대 {maxFiles}개의 파일만 업로드할 수 있습니다.",
        someFilesTooLargeTemplate:
          "일부 파일이 최대 크기({maxSize})를 초과합니다.",
        fileTooLargeTemplateSingle: "파일이 최대 크기({maxSize})를 초과합니다.",
      },
    },
    aiTipBadge: {
      label: "Polaris 팁",
    },
    status: {
      loading: "로딩 중…",
      loadingIndicator: "로딩 중…",
      saving: "저장 중…",
      deleting: "삭제 중…",
      signingOut: "로그아웃 중…",
      processing: "처리 중…",
      reprocessing: "재처리 중…",
      updating: "업데이트 중…",
      creating: "생성 중…",
      success: "성공",
      error: "오류",
      warning: "경고",
      info: "정보",
      pending: "대기 중",
      ready: "준비됨",
      failed: "실패함",
      archived: "보관됨",
      open: "열림",
      snoozed: "다시 알림",
      cleared: "해제됨",
    },
    priorities: {
      low: "낮음",
      normal: "보통",
      standard: "표준",
      medium: "중간",
      high: "높음",
      urgent: "긴급",
      critical: "치명적",
    },
    messages: {
      pleaseTryAgain: "다시 시도해 주세요",
      noResultsFound: "결과를 찾을 수 없습니다",
      invalidRequest: "잘못된 요청입니다",
      failedToLoadImage: "이미지를 불러오지 못했습니다",
      unknown: "알 수 없음",
      unauthorized: "인증되지 않음",
      forbidden: "접근 금지",
      profileIncomplete: "프로필이 완전하지 않습니다",
      tooManyRequests: "요청이 너무 많습니다",
      internalServerError: "내부 서버 오류",
      methodNotAllowed: "허용되지 않는 메서드",
      invalidJsonPayload: "잘못된 JSON 페이로드",
      invalidJsonBody: "잘못된 JSON 본문",
      templateRequired: "템플릿이 필요합니다",
      patientIdRequired: "환자 ID가 필요합니다.",
      validationFailed: "유효성 검사 실패",
      invalidIntent: "잘못된 인텐트입니다",
      invalidAction: "잘못된 작업입니다.",
      invalidColorScheme: "잘못된 색상 테마",
      invalidTextSize: "잘못된 텍스트 크기 설정입니다",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "환자 식별자가 필요합니다",
      assessmentIdentifierRequired: "평가 식별자가 필요합니다",
      methodNotAllowed: "허용되지 않는 메소드입니다",
      applicationJsonRequired: "application/json 요청이 필요합니다",
      invalidGenerationInput: "유효하지 않은 평가 생성 입력값입니다",
      assessmentAlreadyExists: "평가가 이미 존재합니다",
      clinicianAuthorizationRequired: "임상의 권한 승인이 필요합니다",
      dispositionFieldsRequired: "처리 결과, 사유 및 멱등성 키가 필요합니다",
      validCorrectionRequired: "유효한 수정 페이로드가 필요합니다",
    },
    pageFeedback: {
      ariaLabel: "페이지 피드백",
      title: "도움이 되었나요?",
      description:
        "피드백은 Polaris를 더 쉽게 만드는 데 도움이 됩니다. 개인 의료 정보는 공유하지 마세요.",
      thanks: "감사합니다 — 개선에 도움이 됩니다.",
      reasonPrompt: "어떤 점이 문제였나요?",
      actions: {
        yes: "예",
        no: "아니요",
        skip: "건너뛰기",
      },
      reasons: {
        notSureNext: "다음에 무엇을 해야 할지 모르겠음",
        tooConfusing: "헷갈림",
        tooTechnical: "너무 전문적임",
        missingInfo: "정보가 부족함",
        bug: "작동하지 않았음",
        other: "기타",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "환자 작업공간 조회",
        viewedSummary: "환자 요약 조회",
        viewedDocumentsTab: "문서 탭 조회",
        viewedMessagesTab: "메시지 탭 조회",
        viewedTasksTab: "작업 탭 조회",
        viewedAccessTab: "접근 권한 탭 조회",
        viewedDocument: "문서 조회",
        viewedDocumentWithTitle: "문서 조회: {title}",
        uploadedDocument: "문서 업로드",
        uploadedDocumentWithTitle: "문서 업로드: {title}",
        markedDocumentReady: "문서를 준비 완료로 표시했습니다.",
        reviewedSummary: "요약 검토 완료",
        approvedExtraction: "AI 추출 승인",
        approvedExtractionWithTitle: "AI 추출 승인: {title}",
        sentMessage: "메시지 전송",
        markedMessagesRead: "메시지를 읽음으로 표시",
        markedMessagesReadWithCount: "{count}개의 메시지를 읽음으로 표시",
        createdTask: "작업 생성",
        createdTaskWithTitle: "작업 생성: {title}",
        updatedTask: "작업 업데이트",
        updatedTaskWithTitle: "작업 업데이트: {title}",
        updatedTaskFieldWithTitle: '작업 "{title}"의 {field} 업데이트',
        movedTask: "작업 이동",
        movedTaskWithDetails: '작업 "{title}"을(를) {from}에서 {to}(으)로 이동',
        changedAccessWithLevels: "접근 권한을 {prev}에서 {newLevel}(으)로 변경",
        updatedPermissions: "권한 업데이트",
        requestedManageAccess: "관리 접근 권한 요청",
        approvedManageAccessRequest: "관리 접근 권한 요청 승인",
        deniedManageAccessRequest: "관리 접근 권한 요청 거부",
        adjustedCredits: "크레딧 조정됨",
        adjustedCreditsWithAmount: "크레딧 {amount}만큼 조정됨",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "타임스탬프",
        actorName: "행위자 이름",
        actorEmail: "행위자 이메일",
        actorRole: "행위자 역할",
        patientName: "환자 이름",
        patientEmail: "환자 이메일",
        action: "액션",
        resourceType: "리소스 유형",
        resourceId: "리소스 ID",
        description: "설명",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# 환자 컨텍스트 스냅샷",
        patientDemographics: "## 환자 인구통계",
        clinicalEntities: "## 임상 엔터티(문서 기반)",
        documentSummaries: "## 문서 요약",
        selfReports: "## 자가 보고",
        labResults: "## 검사 결과",
        cancerBiomarkers: "## 암 생체 지표",
        biomarkers: "## 바이오마커",
        timeline: "## 타임라인",
        careTasks: "## 케어 작업",
        patientQuestions: "## 환자 질문",
      },
      tables: {
        selfReports: {
          headers: {
            date: "날짜",
            category: "카테고리",
            symptom: "증상",
            severity: "중증도",
            notes: "메모",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "바이오마커",
            value: "값",
            range: "범위",
            flagged: "표시됨",
            observed: "측정일",
          },
        },
        labResults: {
          headers: {
            test: "검사",
            value: "값",
            range: "기준 범위",
            category: "분류",
            relevance: "관련성",
            flagged: "표시됨",
            observed: "측정일",
          },
        },
        timeline: {
          headers: {
            date: "날짜",
            type: "유형",
            title: "제목",
            description: "설명",
          },
        },
        careTasks: {
          headers: {
            status: "상태",
            category: "카테고리",
            priority: "우선순위",
            title: "제목",
            due: "기한",
          },
        },
      },
      defaults: {
        notReported: "보고되지 않음",
        unknown: "알 수 없음",
        unknownDate: "알 수 없는 날짜",
        symptomCategory: "증상",
        unknownBiomarker: "알 수 없는 바이오마커",
        yes: "예",
        no: "아니요",
        eventType: "이벤트",
        untitledEvent: "제목 없는 이벤트",
        done: "완료",
        open: "미완료",
        other: "기타",
        normalPriority: "보통",
        untitledTask: "제목 없는 작업",
        dash: "—",
        recent: "최근",
        sourceChat: "어시스턴트 채팅",
        sourceDeepSearch: "심층 검색",
        lowConfidenceUploadDateTemplate:
          "날짜 알 수 없음(검토를 위해 업로드 날짜 {date}로 저장됨)",
      },
      profile: {
        primaryDiagnosis: "주 진단",
        stage: "병기",
        dateOfBirth: "생년월일",
        careFacility: "진료 기관",
        oncologyLead: "주치 종양 전문의",
      },
      entities: {
        diagnoses: "진단",
        treatments: "치료",
        medications: "약물",
      },
      labels: {
        clinicalImplications: "임상적 함의",
      },
      documentSummaryUnavailableTemplate:
        "문서 {id}의 요약을 아직 사용할 수 없습니다",
      updatedTemplate: " _(업데이트 {date})_",
    },
    tables: {
      defaults: {
        notReported: "보고되지 않음",
        untitledSource: "제목 없는 출처",
      },
      biomarkers: {
        headers: {
          observed: "측정일",
        },
      },
    },
    shortcuts: {
      heading: "키보드 단축키",
      descriptions: {
        goToDashboard: "홈으로 이동",
        goToDocuments: "문서로 이동",
        goToMessages: "메시지로 이동",
        goToSettings: "설정으로 이동",
        search: "검색",
        newDocument: "새 문서",
        toggleTheme: "테마 전환",
        showHelp: "도움말 보기",
        formSubmit: "폼 제출",
        formCancel: "취소",
        formReset: "폼 초기화",
        table: {
          next: "다음 행",
          previous: "이전 행",
          first: "첫 행",
          last: "마지막 행",
          select: "행 선택",
          open: "행 열기",
        },
      },
    },
    pagination: {
      ariaLabel: "페이지 이동",
      pageOfTemplate: "{total}페이지 중 {page}페이지",
      previous: "이전",
      next: "다음",
      goToPrevious: "이전 페이지로 이동",
      goToNext: "다음 페이지로 이동",
      morePages: "더 많은 페이지",
    },
    sidebar: {
      title: "사이드바",
      mobileDescription: "모바일 사이드바를 표시합니다.",
      toggleLabel: "사이드바 전환",
    },
    workspace: {
      viewModeLegend: "워크스페이스 보기 모드",
    },
    reportViewMode: {
      legend: "보고서 보기 모드",
      modes: {
        simple: {
          label: "쉽게 보기",
          description: "요약과 다음 단계",
        },
        clinical: {
          label: "임상 상세",
          description: "전체 보고서와 기술적 세부사항",
        },
      },
    },
    analysisReportWorkspace: {
      clinicianReviewWarning:
        "검증되지 않은 AI 초안 — 임상의 검토가 필요합니다.",
      interpretation: {
        urgent: "긴급",
        high: "높음",
        standard: "표준",
        low: "낮음",
        moderate: "보통",
        unknown: "알 수 없음",
        assessed: "평가됨",
        partial: "부분 평가됨",
        insufficient_evidence: "근거 불충분",
        not_assessed: "평가되지 않음",
      },
      simpleView: "쉬운 보기",
      clinicalView: "임상 세부 정보",
      overview: "개요",
      bottomLine: "핵심 결론",
      keyFindings: "주요 결과",
      priority: "우선순위",
      certainty: "확실성",
      urgentDiscussion: "긴급 논의 항목",
      dataCompleteness: "데이터 완전성",
      limitations: "한계",
      evidence: "근거 및 출처",
      gaps: "데이터 공백",
      discussionItems: "질문 및 조치",
      provenance: "출처 이력",
      generated: "생성일",
      engine: "분석 엔진",
      promptVersion: "프롬프트 버전",
      schemaVersion: "스키마 버전",
      inputSnapshot: "입력 스냅샷",
      current: "현재 보고서",
      outdated: "오래된 보고서",
      unsupported: "지원되지 않는 보고서 버전",
      newerData: "더 최신의 환자 데이터가 있습니다",
      upgradeTitle: "이 보고서는 이전 분석 형식을 사용합니다",
      upgradeDescription:
        "이전 결과는 여기에서 표시, 복사, 이메일 전송 또는 내보내기되지 않습니다. 최신 승인 스냅샷으로 현재 보고서를 만드는 감사 가능한 일회성 무료 업그레이드를 실행하세요.",
      upgradeAction: "무료 업그레이드 실행",
      upgradeError:
        "업그레이드가 아직 준비되지 않았습니다. 잠시 후 다시 시도하거나 지원팀에 문의하세요.",
      unsupportedTitle: "이 보고서는 더 새로운 형식으로 생성되었습니다",
      unsupportedDescription:
        "현재 뷰어에서 이 버전을 안전하게 표시할 수 없습니다.",
      sectionSelector: "보고서 섹션",
      openSource: "출처 세부 정보 열기",
      insufficientEvidence: "검증된 근거가 부족합니다",
    },
    aiDataQuality: {
      title: "이 결과에 대해",
      description:
        "이 보고서를 만드는 데 사용된 정보에 대한 간단한 확인입니다.",
      fields: {
        updated: "업데이트",
        records: "사용된 기록",
        sources: "연구 출처",
        missing: "누락된 정보",
        confidence: "신뢰도",
      },
      values: {
        unknown: "알 수 없음",
        recordsTemplate: "{count}개 기록",
        sourcesTemplate: "{count}개 출처",
        missingNone: "표시된 항목 없음",
        missingTemplate: "{count}개 항목",
      },
      warnings: {
        newerDataTitle: "새 정보가 있습니다",
        newerDataDescription:
          "이 보고서가 만들어진 이후 더 최신 기록이 있습니다. 다시 실행해 보세요.",
      },
      actions: {
        addRecords: "기록 추가",
      },
      caveat:
        "의료 조언이 아닙니다. AI는 실수할 수 있습니다. 시작점으로만 사용하고 의료진과 확인하세요.",
    },
    brand: {
      polarisIconAlt: "Polaris 아이콘",
      polarisWordmarkAlt: "Polaris 워드마크",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "이름",
      email: "이메일",
      password: "비밀번호",
      confirmPassword: "비밀번호 확인",
      description: "설명",
    },
    search: {
      quickPlaceholder: "빠른 검색…",
      recent: "최근",
    },
    commandPalette: {
      title: "명령 팔레트",
      description: "실행할 명령을 검색…",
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
      conversation: {
        emptyState: {
          title: "아직 메시지가 없습니다",
          description: "대화를 시작하면 여기에 메시지가 표시됩니다",
        },
      },
      input: {
        placeholder: "요약 요청, 다음 단계, 또는 궁금한 점을 물어보세요…",
        placeholderGeneric: "무엇을 알고 싶으신가요?",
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
          "문서에 대해 질문하거나 예정된 진료를 준비하고, 보호자를 위한 요약본을 요청해 보세요. AI 어시스턴트가 모든 과정에서 도움을 드립니다.",
        features: {
          documentAnalysis: "문서 분석",
          visitPreparation: "진료 준비",
          healthSummaries: "건강 요약",
          biomarkerInsights: "수치 변화 분석",
        },
      },
      summaryCard: {
        title: "어시스턴트 요약",
        online: "온라인",
        idle: "대기",
        updated: "{relative} 업데이트",
        updatedFallback: "방금 업데이트됨",
      },
      ui: {
        quickPrompts: "빠른 프롬프트",
        thinking: "생각 중…",
        thoughtShort: "몇 초 동안 생각했습니다",
        thoughtDuration: "{seconds}초 동안 생각했습니다",
        usedSourcesTemplate: "출처 {count}개 사용",
        send: "메시지 보내기",
        previousBranch: "이전 분기",
        nextBranch: "다음 분기",
        branchPageTemplate: "{total} 중 {current}",
      },
      attachments: {
        addPhotosOrFiles: "사진 또는 파일 추가",
        uploadFiles: "파일 업로드",
        imageLabel: "이미지",
        fileLabel: "첨부파일",
        altFallback: "첨부파일",
        removeAttachmentAria: "첨부파일 제거",
        errors: {
          accept: "허용된 형식에 맞는 파일이 없습니다.",
          maxFileSize: "모든 파일이 최대 크기를 초과합니다.",
          maxFiles: "파일이 너무 많습니다. 일부 파일이 추가되지 않았습니다.",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "건강 기록 업로드",
    title: "건강 기록 업로드",
    subtitle:
      "{caregiverName}님이 Polaris 케어 워크스페이스에 기록을 업로드하도록 초대했습니다. 이 보안 링크는 24시간 이내에 만료되며 한 번만 제출할 수 있습니다.",
    acceptedNotice: "업로드 동의는 이번 제출에만 적용됩니다.",
    paymentRequired:
      "이 기록을 처리하려면 돌봄 담당자가 크레딧을 추가해야 합니다. 담당자에게 문의한 후 나중에 다시 시도하세요.",
    unavailable: {
      title: "이 업로드 링크를 사용할 수 없습니다",
      message:
        "링크가 만료되었거나 이미 사용되었거나 취소되었거나 잘못 입력되었을 수 있습니다. 돌봄 담당자에게 새 업로드 링크를 요청하세요.",
    },
    agreement: {
      title: "업로드 동의",
      description:
        "이 링크로 문서를 업로드하기 전에 내용을 검토하고 동의하세요.",
      checkboxLabel:
        "본인은 이 문서를 제출할 권한이 있음을 확인하며, Polaris가 이 환자의 케어 워크스페이스에 필요한 범위에서만 문서를 저장하고 분석하는 데 동의합니다. 이 동의는 이번 제출에만 적용되며 연구 또는 모델 개선 목적으로의 사용을 허용하지 않습니다.",
      requiredMessage: "파일을 추가하기 전에 업로드 동의를 수락하세요.",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | 환자 및 보호자를 위한 AI 헬스케어 어시스턴트",
      description:
        "{app}와 함께 건강 여정을 더 주도적으로 이끌어 보세요. 케어 가이던스, 임상시험 매칭, 보호자 주도 세컨드 오피니언, 심층 리서치, 분자 종양 보드 지원을 제공합니다.",
      keywords:
        "AI 의료, 케어 가이던스, 임상시험, 세컨드 오피니언, 심층 리서치, 분자 종양 보드, 의료 기록 정리, 보호자 지원, Polaris Health",
    },
    hero: {
      badge: "알아야 할 모든 정보",
      title: "AI 기반의 개인화된 임상 분석",
      highlight: "당신의 결정, 우리의 지원으로 힘을 얻습니다.",
      description:
        "Polaris는 환자와 가족이 기록을 정리하고, 케어 가이던스를 이해하고, 임상시험을 찾으며, 세컨드 오피니언, 심층 리서치, 분자 종양 보드 같은 고급 검토를 실행할 수 있는 보호자와 협력하도록 돕습니다.",
      primaryCta: "시작하기",
      secondaryCta: "서비스 소개",
      trustBadges: [
        "무료 시작",
        "가입 시 무료 크레딧",
        "투명한 데이터 사용 선택권을 제공하는 개인정보 보호 및 보안 제어",
        "선택형 R&D 기여 (보상 가능)",
      ],
    },
    patients: {
      badge: "환자 및 가족",
      heading: "환자가 직접 사용할 수 있는 도구부터 시작하세요.",
      description:
        "환자는 케어 가이던스, 임상시험 매칭, 선택형 연구 기여 프로그램을 통해 더 명확한 길을 찾을 수 있습니다. 고급 임상 검토 도구는 초대된 보호자를 통해 계속 이용할 수 있습니다.",
      cta: "환자 여정 시작하기",
      features: {
        aiCompanion: {
          title: "케어 가이던스",
          description:
            "의료 기록을 근거 기반 가이드라인 경로와 대조하고, 어떤 정보가 사용되었는지 확인한 뒤, 결과를 진료팀에 물어볼 질문으로 바꿔 보세요.",
        },
        supportTeam: {
          title: "임상시험",
          description:
            "진단, 바이오마커, 위치, 치료 이력과 관련될 수 있는 모집 중인 연구를 찾아보고, 의료진과 선별 전망 및 시험 기관의 확인이 필요한 기준을 검토하세요.",
        },
        documentHub: {
          title: "연구 기여",
          description:
            "승인된 연구 프로그램에 비식별화 데이터를 공유하도록 선택하고, 동의를 관리하며, 캠페인이 있을 때 보상을 추적할 수 있습니다.",
        },
      },
    },
    caregivers: {
      badge: "보호자 전용 임상 도구",
      heading: "돌봄 제공자 분석은 종양 치료 계획과 일상 지원을 연결합니다.",
      description:
        "가족, 지원자, 전문 돌봄 제공자는 NCCN 종양 가이드라인 맥락과 돌봄 제공자 지원 케어 지침을 함께 검토한 뒤, 환자와 함께 더 안전한 질문과 돌봄 행동을 준비할 수 있습니다.",
      cta: "돌봄팀에 참여하기",
      features: {
        guidelineAnalysis: {
          title: "돌봄 제공자 가이드라인 분석",
          description:
            "진단, 병기, 바이오마커, 치료 경로, 일정과 케어가이드 기반 관찰 목록, 준비 단계, 돌봄 제공자 질문을 함께 확인합니다.",
        },
        monitor: {
          title: "세컨드 오피니언",
          description:
            "환자 기록, 가이드라인 맥락, 현재 치료 계획을 검토해 대안, 놓쳤을 수 있는 세부 사항, 치료팀과 논의할 지점을 확인합니다.",
        },
        coordinate: {
          title: "심층 리서치",
          description:
            "임상 질문에 초점을 맞춘 리서치를 실행하고, 보호자가 진료 예약이나 전문의 상담을 준비하는 데 활용할 수 있는 출처 기반 종합 요약을 받습니다.",
        },
        assistant: {
          title: "분자 종양 보드",
          description:
            "병리 및 유전체 소견을 결합해 해당 사례에 중요할 수 있는 바이오마커, 치료법, 임상시험, 근거를 구조화해 검토합니다.",
        },
        clinicalTrialMatching: {
          title: "임상시험 매칭",
          description:
            "환자의 진단, 바이오마커, 위치, 치료 이력을 모집 중인 연구와 비교한 후 임상적 관련성, 선별 전망 및 시험 기관의 확인이 필요한 기준을 의료진과 검토합니다.",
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
            "환자로 가입하거나 돌봄팀에 참여하는 것은 빠르고 간편합니다. 2분도 채 걸리지 않습니다.",
        },
        connect: {
          step: "2",
          title: "케어 서클 연결하기",
          description:
            "환자는 가족, 친구 또는 돌봄팀 멤버를 자신의 서클에 초대할 수 있습니다. 돌봄팀 멤버는 초대를 수락하여 연결하면 됩니다.",
        },
        manage: {
          step: "3",
          title: "함께 관리하는 건강 여정",
          description:
            "문서를 업로드하고 증상을 기록하며, 안전하게 메시지를 주고받고 유용한 AI 인사이트를 받아보세요.",
        },
      },
    },
    cta: {
      heading: "오늘부터 진료 여정을 정리해 보세요.",
      description:
        "Polaris로 기록을 정리하고 질문을 준비하며, 진료팀과 시험 기관에서 확인할 임상 시험 정보를 살펴보세요.",
      primaryCta: "무료로 시작하기",
      secondaryCta: "로그인",
      footnote: "무료 시작 • 신용카드 불필요 • 직접 관리 가능",
    },
    footer: {
      description:
        "환자와 가족이 건강 정보를 정리하고 질문을 준비하며 진료팀과 후속 조치를 조율하도록 돕습니다.",
      product: {
        title: "제품",
        links: {
          patients: "환자 및 가족",
          support: "보호자 및 돌봄팀",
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
          help: "고객센터",
          contact: "문의하기",
        },
      },
      legal:
        "© {year} {app}. Polaris는 싱가포르 기업 DPATH PTE. LTD.의 제품입니다. 모든 권리 보유. 본 서비스는 정보 제공을 목적으로 하며, 전문적인 의학적 조언, 진단 또는 치료를 대체할 수 없습니다. 건강 관련 문제는 반드시 전문 의료진과 상의하십시오.",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "소개 | {app}",
        description:
          "AI 기반 건강 관리 도구로 환자와 보호자를 지원하는 Polaris의 미션을 알아보세요.",
      },
      hero: {
        title: "Polaris 소개",
        description:
          "환자와 보호자가 자신감을 가지고 의료 여정을 탐색할 수 있도록 지원합니다.",
      },
      mission: {
        title: "우리의 미션",
        content:
          "Polaris는 간단하지만 강력한 미션을 가지고 설립되었습니다: 환자와 그 가족이 의료 여정을 주도적으로 관리할 수 있도록 돕는 것입니다. 우리는 모든 사람이 건강 정보를 더 쉽고 체계적으로, 부담 없이 관리할 수 있는 도구에 접근할 수 있어야 한다고 믿습니다.",
      },
      story: {
        title: "우리의 이야기",
        content:
          "복잡한 의료 시스템을 직접 경험한 것에서 출발한 Polaris는 환자, 보호자, 의료 전문가 사이의 간극을 해소하기 위해 만들어졌습니다. 우리는 의료 기록 관리, 진료 조율, 어려운 시기에 올바른 결정을 내리는 것이 얼마나 힘든지 잘 알고 있습니다.",
      },
      values: {
        title: "우리의 가치",
        items: [
          {
            title: "환자 중심",
            description:
              "우리가 만드는 모든 것은 환자로부터 시작됩니다. 귀하의 필요, 개인 정보 및 웰빙은 우리가 내리는 모든 결정의 중심에 있습니다.",
          },
          {
            title: "개인 정보 우선",
            description:
              "귀하의 건강 데이터는 신성합니다. 당사는 업계 최고의 보안 조치를 채택하고 있으며 귀하의 개인 정보를 판매하거나 공유하지 않습니다.",
          },
          {
            title: "접근 가능한 혁신",
            description:
              "당사는 최첨단 AI 기술을 활용하여 복잡한 건강 정보를 누구나 이해하고 실행할 수 있도록 만듭니다.",
          },
          {
            title: "따뜻한 지원",
            description:
              "의료 과정이 힘들 수 있다는 것을 잘 알고 있습니다. 당사의 플랫폼은 가장 필요할 때 스트레스를 줄이고 명확성을 제공하도록 설계되었습니다.",
          },
        ],
      },
      team: {
        title: "우리 팀",
        content:
          "Polaris는 기술을 통해 환자 치료 결과를 개선하겠다는 열정을 공유하는 의료 전문가, 엔지니어, 디자이너로 구성된 팀이 만들어가고 있습니다.",
      },
      cta: {
        title: "함께 여정을 시작하세요",
        description: "오늘부터 자신감을 가지고 건강 정보를 관리하세요.",
        button: "무료로 시작하기",
      },
    },
    contact: {
      meta: {
        title: "문의하기 | {app}",
        description:
          "Polaris 팀에 문의하세요. 질문, 피드백, 지원에 대해 도움을 드리겠습니다.",
      },
      hero: {
        title: "문의하기",
        description: "질문이나 피드백이 있으신가요? 언제든지 연락해 주세요.",
      },
      email: {
        title: "이메일 지원",
        description: "일반 문의 및 지원",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "보안 관련 문의",
        description: "보안 취약점 신고",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "응답 시간",
        description:
          "일반적으로 영업일 기준 24~48시간 이내에 답변드립니다. 긴급한 사안의 경우 제목에 표시해 주세요.",
      },
      company: {
        title: "회사 정보",
        name: "DPATH PTE. LTD.",
        location: "싱가포르",
      },
    },
    help: {
      meta: {
        title: "도움말 센터 | {app}",
        description:
          "Polaris를 사용한 건강 기록 관리 및 진료 조율에 대한 자주 묻는 질문의 답변을 확인하세요.",
      },
      hero: {
        title: "도움말 센터",
        description:
          "자주 묻는 질문의 답변을 확인하고 Polaris를 최대한 활용하는 방법을 알아보세요.",
      },
      categories: {
        all: "전체",
        gettingStarted: "시작하기",
        documents: "문서 및 기록",
        caregivers: "보호자",
        aiFeatures: "AI 기능",
        privacy: "개인정보 보호 및 보안",
        account: "계정 관리",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Polaris란 무엇인가요?",
          answer:
            "Polaris는 환자와 보호자가 의료 기록을 정리하고, 치료를 조율하며, AI 기술을 사용하여 건강 문서에서 통찰력을 얻을 수 있도록 돕는 건강 관리 플랫폼입니다.",
        },
        {
          category: "gettingStarted",
          question: "계정을 어떻게 만드나요?",
          answer:
            "홈페이지에서 '무료로 시작하기'를 클릭한 다음, 이메일 주소나 Google 계정을 사용하여 가입하세요. 시작하려면 이메일을 인증하고 프로필을 작성해야 합니다.",
        },
        {
          category: "gettingStarted",
          question: "Polaris는 무료로 사용할 수 있나요?",
          answer:
            "Polaris는 필수 기능을 포함한 무료 버전을 제공합니다. 유료 플랜을 통해 프리미엄 기능과 추가 AI 분석 크레딧을 이용할 수 있습니다.",
        },
        {
          category: "documents",
          question: "어떤 종류의 문서를 업로드할 수 있나요?",
          answer:
            "검사 결과, 영상 판독 보고서, 병리 보고서, 진료 메모 등 다양한 의료 문서를 업로드할 수 있습니다. PDF, 이미지(JPG, PNG) 및 일반적인 문서 형식을 지원합니다.",
        },
        {
          category: "documents",
          question: "Polaris는 문서를 어떻게 처리하나요?",
          answer:
            "당사의 AI는 업로드된 문서를 분석하여 바이오마커, 진단 및 치료 세부 사항과 같은 주요 정보를 추출합니다. 이 정보는 쉽게 참조할 수 있도록 건강 타임라인으로 정리됩니다.",
        },
        {
          category: "caregivers",
          question: "보호자를 내 계정에 어떻게 초대하나요?",
          answer:
            "대시보드에서 보호자 섹션으로 이동하여 '보호자 초대'를 클릭하세요. 이메일 주소를 입력하고 권한 수준을 선택하세요. 보호자는 케어 팀에 합류하라는 초대장을 받게 됩니다.",
        },
        {
          category: "caregivers",
          question: "보호자에게 어떤 권한을 줄 수 있나요?",
          answer:
            "조회 전용 권한(기록 보기) 또는 관리 권한(문서 업로드 및 작업 관리)을 부여할 수 있습니다. 각 보호자가 보고 수행할 수 있는 작업을 정확하게 제어할 수 있습니다.",
        },
        {
          category: "aiFeatures",
          question: "Polaris는 어떤 AI 기능을 제공하나요?",
          answer:
            "Polaris는 AI를 사용하여 문서에서 정보를 추출하고, 임상 가이드라인을 일치시키고, 관련 임상 시험을 찾고, 2차 소견을 제공하며, AI 도우미를 통해 건강 기록에 대한 질문에 답변합니다.",
        },
        {
          category: "aiFeatures",
          question: "AI 분석은 얼마나 정확한가요?",
          answer:
            "당사의 AI는 매우 유능하지만, 의료 전문가를 대신하는 것이 아니라 지원하도록 설계되었습니다. AI가 생성한 통찰력은 항상 의료 제공자 및 원본 의료 기록을 통해 확인하십시오.",
        },
        {
          category: "privacy",
          question: "내 건강 데이터는 어떻게 보호되나요?",
          answer:
            "당사는 저장 및 전송 중 암호화, 역할 기반 액세스 제어 및 포괄적인 감사 로깅을 포함한 업계 최고의 보안 조치를 사용합니다. 귀하의 데이터는 마케팅 목적으로 판매되거나 공유되지 않습니다.",
        },
        {
          category: "privacy",
          question: "누가 내 건강 정보를 볼 수 있나요?",
          answer:
            "귀하와 귀하가 명시적으로 초대한 보호자만이 귀하의 건강 정보에 액세스할 수 있습니다. 귀하는 권한을 완전히 제어할 수 있으며 언제든지 액세스 권한을 철회할 수 있습니다.",
        },
        {
          category: "account",
          question: "계정을 어떻게 삭제하나요?",
          answer:
            "설정 페이지에서 계정을 삭제할 수 있습니다. 이렇게 하면 법적 보존 요건에 따라 당사 시스템에서 귀하의 데이터가 영구적으로 삭제됩니다.",
        },
        {
          category: "account",
          question: "데이터를 내보낼 수 있나요?",
          answer:
            "예, 설정 페이지에서 건강 기록과 데이터를 내보낼 수 있습니다. 항상 귀하의 정보에 액세스할 수 있도록 다양한 내보내기 형식을 지원합니다.",
        },
      ],
      contact: {
        title: "아직 도움이 필요하신가요?",
        description:
          "원하는 답변을 찾지 못하셨다면, 지원팀이 도와드리겠습니다.",
        button: "지원팀에 문의하기",
      },
    },
    features: {
      meta: {
        title: "플랫폼 기능 | {app}",
        description:
          "AI 기반 기록 추출부터 임상시험 매칭까지 Polaris의 고급 건강 관리 기능을 살펴보세요.",
      },
      hero: {
        title: "더 나은 건강을 위한 강력한 도구",
        description:
          "Polaris는 최첨단 AI와 직관적인 디자인을 결합하여 귀하와 보호자가 건강 관리 여정의 모든 측면을 관리할 수 있도록 돕습니다.",
      },
      sections: [
        {
          id: "health-records",
          title: "지능형 건강 기록",
          description:
            "흩어져 있는 의료 문서를 구조화되고 검색 가능한 건강 이력으로 변환합니다.",
          items: [
            {
              title: "스마트 AI 추출",
              description:
                "PDF 및 이미지에서 진단, 치료 및 보고서 날짜를 검토 가능한 구조화된 필드로 자동 추출합니다.",
            },
            {
              title: "생체표지자(Biomarker) 추적",
              description:
                "자동 단위 표준화 및 기준 범위 표시를 통해 시간 경과에 따른 검사 결과를 시각화합니다.",
            },
            {
              title: "통합 타임라인",
              description:
                "귀하의 기록에서 재구성된 단일 시계열 뷰로 전체 의료 이력을 확인하세요.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "임상 의사 결정 지원",
          description:
            "고급 AI를 활용하여 진단을 이해하고 치료 옵션을 탐색하세요.",
          items: [
            {
              title: "NCCN 가이드라인 매칭",
              description:
                "귀하의 프로필이 National Comprehensive Cancer Network의 표준 치료 프로토콜과 어떻게 부합하는지 확인해 보세요.",
            },
            {
              title: "분자 종양 위원회(Molecular Tumor Board)",
              description:
                "최신 연구를 위한 Google Search 그라운딩(검색 연계)을 통해 병리 및 유전체 보고서를 심층 분석합니다.",
            },
            {
              title: "AI 세컨드 오피니언",
              description:
                "귀하의 기록을 포괄적으로 검토하여 간과된 통찰이나 대안적 옵션을 식별합니다.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "케어팀 협업",
          description:
            "건강 관리 여정에서 가장 중요한 사람들과 연결을 유지하세요.",
          items: [
            {
              title: "보안 메시징",
              description:
                "권한을 부여한 돌봄 네트워크와 포털에서 대화를 나눌 수 있으며, 이메일 알림에는 메시지 내용이 포함되지 않습니다.",
            },
            {
              title: "케어 서클",
              description:
                "가족과 친구를 초대하여 기록을 확인하고, 작업을 관리하며, 실시간으로 치료를 조정하세요.",
            },
            {
              title: "작업 조정",
              description:
                "복약 알림, 진료 예약 추적 및 조정된 케어 플랜을 공유하세요.",
            },
          ],
        },
        {
          id: "research",
          title: "연구 및 임상시험",
          description: "최신 의료 기술 발전과 임상 연구 기회에 접근하세요.",
          items: [
            {
              title: "임상시험 매칭",
              description:
                "ClinicalTrials.gov 자동 스크리닝을 통해 귀하의 프로필에 적합한 연구를 찾습니다.",
            },
            {
              title: "심층 검색(Deep Search)",
              description:
                "의학 문헌을 종합하여 복잡한 건강 관련 질문에 답하는 에이전트형 연구 워크플로우입니다.",
            },
            {
              title: "리워드 프로그램",
              description:
                "비식별화된 데이터를 연구에 기여하고 의학 발전을 도우며 리워드를 받으세요.",
            },
          ],
        },
      ],
      security: {
        title: "신뢰할 수 있는 보안",
        description:
          "귀하의 건강 데이터는 매우 민감하며, 당사는 이를 최고 수준의 표준으로 보호합니다.",
        items: [
          {
            title: "AI 처리 제어",
            description:
              "배포 환경에서 개인정보 보호 및 제공업체 제어 설정을 명시적으로 승인하지 않는 한 외부 문서 AI 처리는 비활성화됩니다.",
          },
          {
            title: "암호화",
            description:
              "TLS가 네트워크 전송을 보호합니다. 저장소 보호는 구성된 인프라에 따라 달라지며 각 배포에서 검증해야 합니다.",
          },
          {
            title: "전체 감사 로그",
            description:
              "보안에 민감한 작업 및 지원되는 임상 작업이 기록되며, 배포된 각 워크플로우에 대해 감사 범위를 확인해야 합니다.",
          },
        ],
      },
      cta: {
        title: "스스로 건강을 관리할 준비가 되셨나요?",
        description:
          "Polaris를 사용하여 기록을 정리하고 진료팀을 위한 출처 연결 질문을 준비해 보세요.",
        button: "지금 시작하기",
      },
    },
    pricing: {
      meta: {
        title: "요금 | {app}",
        description:
          "Polaris의 기본/고급 기능에 필요한 크레딧을 명확하게 확인하세요.",
      },
      hero: {
        badge: "크레딧 요금",
        title: "기능별 크레딧 비용을 명확하게",
        description:
          "기본 및 고급 AI 워크플로우 실행 전에 차감량을 미리 확인할 수 있습니다.",
      },
      summary: {
        title: "크레딧 가치",
        pricePerCreditTemplate: "크레딧 1개 = {price}",
        advancedRunTemplate: "{credits}크레딧(고급 실행) = {price}",
        bullets: {
          cached: "캐시된 결과 조회는 항상 무료입니다",
          refund: "분석 실패 시 전액 환불됩니다",
          neverExpire: "구매한 크레딧은 만료되지 않습니다",
        },
      },
      labels: {
        credits: {
          singular: "크레딧 1개",
          pluralTemplate: "크레딧 {count}개",
        },
        estimatedCostTemplate: "예상 비용: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "기본 기능",
          description: "의료 기록을 정리하는 핵심 수집 워크플로우입니다.",
          items: {
            documentUpload: {
              title: "문서 업로드 및 처리",
              description:
                "AI 추출 단계로 들어가는 업로드 문서당 1회 차감됩니다.",
              unit: "문서당",
            },
          },
        },
        advanced: {
          title: "고급 기능",
          description: "진료 계획과 리서치를 위한 고컨텍스트 AI 서비스입니다.",
          items: {
            guidelineAnalysis: {
              title: "가이드라인 분석",
              description: "최신 기록을 기반으로 가이드라인 해석을 실행합니다.",
              unit: "실행당",
            },
            guidelineSuggestions: {
              title: "가이드라인 제안",
              description: "프로필 기반으로 AI가 다음 단계를 제안합니다.",
              unit: "실행당",
            },
            secondOpinion: {
              title: "세컨드 오피니언",
              description:
                "현재 치료 계획에 대한 세컨드 오피니언 요약을 생성합니다.",
              unit: "보고서당",
            },
            trialMatching: {
              title: "임상시험 매칭/평가",
              description:
                "임상시험 매칭과 선택 시험의 적합성 평가를 수행합니다.",
              unit: "실행당",
            },
            deepSearch: {
              title: "딥 서치",
              description:
                "기록과 근거를 기반으로 다단계 의료 리서치를 수행합니다.",
              unit: "보고서당",
            },
            molecularTumorBoard: {
              title: "분자 종양 보드",
              description: "분자 병리 해석 보고서를 생성합니다.",
              unit: "보고서당",
            },
          },
        },
      },
      cta: {
        title: "시작할 준비가 되셨나요?",
        description:
          "먼저 체험 크레딧을 사용하고, 필요할 때 언제든 추가하세요.",
        primary: "시작하기",
        secondary: "지원팀 문의",
      },
    },
  },
  emails: {
    testSubjectTemplate: "테스트: {subject}",
    testPlaceholder: "샘플",
    footerCopyright: "© 2025 Polaris. 모든 권리 보유.",
    verification: {
      subject: "Polaris 계정 인증",
      heroTitle: "Polaris에 오신 것을 환영합니다",
      heroSubtitle: "당신의 건강 여정이 여기에서 시작됩니다",
      heading: "이메일 주소 인증",
      greeting: "{name}님, 안녕하세요.",
      intro:
        "Polaris에 가입해 주셔서 감사합니다! 가입을 완료하고 건강 정보 관리를 시작하려면 아래 버튼을 클릭하여 이메일 주소를 인증해 주세요.",
      action: "이메일 주소 인증하기",
      copyInstruction: "또는 이 링크를 복사하여 브라우저에 붙여넣으세요:",
      expiryLabel: "중요:",
      expiryDetail: "이 인증 링크는 보안을 위해 24시간 후에 만료됩니다.",
      ignore: "Polaris 계정을 만들지 않으셨다면 이 이메일을 무시해 주세요.",
    },
    passwordReset: {
      subject: "Polaris 비밀번호 재설정",
      heroTitle: "비밀번호 재설정",
      heroSubtitle: "계정 보호",
      heading: "비밀번호 재설정",
      greeting: "{name}님, 안녕하세요.",
      intro:
        "Polaris 계정 비밀번호 재설정 요청을 받았습니다. 비밀번호 재설정을 요청하셨다면 아래 버튼을 클릭하여 새 비밀번호를 만들어 주세요.",
      action: "비밀번호 재설정하기",
      copyInstruction: "또는 이 링크를 복사하여 브라우저에 붙여넣으세요:",
      expiryLabel: "보안 알림:",
      expiryDetail:
        "이 비밀번호 재설정 링크는 보호를 위해 1시간 후에 만료됩니다.",
      ignore:
        "비밀번호 재설정을 요청하지 않으셨다면 이 이메일을 무시해 주세요. 계정은 안전하게 유지됩니다.",
      supportNote: "추가 도움이 필요하시면 돌봄팀에 문의해 주세요.",
    },
    taskReminder: {
      common: {
        greeting: "{name}님, 안녕하세요.",
        labels: {
          task: "할 일",
          due: "기한",
          priority: "우선순위",
          category: "카테고리",
          notes: "메모",
          createdBy: "생성자",
        },
        cta: "할 일 보기",
        signature: "감사합니다.\nPolaris 팀 드림",
      },
      created: {
        subject: "새로운 할 일: {title}",
        heading: "새로운 할 일 추가됨",
        intro: "새로운 할 일이 추가되었습니다:",
        introWithCreator: "{creator}님이 새로운 할 일을 추가했습니다:",
        closing: "이 할 일은 언제든지 확인하고 관리할 수 있습니다.",
      },
      dueSoon: {
        subject: "알림: {title} 기한 24시간 전입니다",
        heading: "할 일 기한 임박",
        intro: "다음 할 일의 기한이 24시간 남았음을 알려드립니다:",
        closing: "마감 시간 전에 이 할 일을 완료하는 것을 잊지 마세요!",
      },
      dueUrgent: {
        subject: "긴급: {title} 기한 1시간 전입니다",
        heading: "긴급 할 일 알림",
        intro: "이 할 일의 기한이 1시간 남았습니다:",
        closing: "가능한 한 빨리 이 할 일을 완료해 주세요!",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "예약 알림: {{date}} {{title}}",
        html: "<div><h2>예약 알림</h2><p>안녕하세요 {{firstName}} 님,</p><p>예정된 진료 예약에 대한 안내입니다.</p><p><strong>{{title}}</strong></p><p>날짜: {{date}}</p><p>시간: {{time}}</p><p>위치: {{location}}</p><p>의료진: {{provider}}</p></div>",
        text: "예약 알림\n\n안녕하세요 {{firstName}} 님,\n\n{{title}}\n날짜: {{date}}\n시간: {{time}}\n위치: {{location}}\n의료진: {{provider}}",
      },
      document_uploaded: {
        subject: "새 문서 등록 알림: {{documentTitle}}",
        html: '<div><h2>새 문서 등록 알림</h2><p>안녕하세요 {{firstName}} 님,</p><p>건강 기록에 {{documentTitle}} 문서가 추가되었습니다.</p><p>유형: {{documentType}}</p><p>업로드 일시: {{uploadDate}}</p><p>업로드한 사용자: {{uploadedBy}}</p><p><a href="{{loginUrl}}">문서 보기</a></p></div>',
        text: "새 문서 등록 알림\n\n안녕하세요 {{firstName}} 님,\n\n{{documentTitle}}\n유형: {{documentType}}\n업로드 일시: {{uploadDate}}\n업로드한 사용자: {{uploadedBy}}\n보기: {{loginUrl}}",
      },
      biomarker_alert: {
        subject: "바이오마커 알림: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>바이오마커 알림</h2><p>안녕하세요 {{firstName}} 님,</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>참고 범위: {{normalRange}}</p><p>검사일: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">결과 보기</a></p></div>',
        text: "바이오마커 알림\n\n안녕하세요 {{firstName}} 님,\n\n{{biomarkerName}}: {{value}} {{unit}}\n참고 범위: {{normalRange}}\n검사일: {{testDate}}\n{{recommendation}}\n보기: {{loginUrl}}",
      },
      weekly_digest: {
        subject: "주간 건강 다이제스트 - {{weekOf}} 주간",
        html: '<div><h2>주간 건강 다이제스트</h2><p>안녕하세요 {{firstName}} 님,</p><p>{{weekOf}} 주간의 건강 활동을 확인해 보세요.</p><p><a href="{{dashboardUrl}}">대시보드 전체 보기</a></p></div>',
        text: "주간 건강 다이제스트\n\n안녕하세요 {{firstName}} 님,\n\n{{weekOf}} 주간의 건강 활동을 확인해 보세요.\n대시보드: {{dashboardUrl}}",
      },
      message_received: {
        subject: "Polaris에 새 보안 메시지가 있습니다",
        html: '<div><p>Polaris에서 새 보안 메시지를 확인할 수 있습니다.</p><p><strong>보낸 시간:</strong> {{sentTime}}</p><p>개인정보 보호를 위해 메시지 내용은 로그인한 후에만 제공됩니다.</p><p><a href="{{messageUrl}}">보안 메시지 보기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "Polaris에서 새 보안 메시지를 확인할 수 있습니다 (보낸 시간: {{sentTime}}).\n개인정보 보호를 위해 메시지 내용은 로그인한 후에만 제공됩니다.\n보안 메시지 보기: {{messageUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}}님이 돌봄팀에 초대했습니다",
        html: '<div><p>{{caregiverName}}님, 안녕하세요.</p><p>{{patientName}}님이 Polaris의 돌봄팀에 참여하도록 초대했습니다.</p><p>역할: {{relationship}}</p><p>초대 만료: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">초대 수락하기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{caregiverName}}님, 안녕하세요.\n{{patientName}}님이 돌봄팀에 참여하도록 초대했습니다.\n역할: {{relationship}}\n초대 만료: {{expirationDate}}\n수락: {{acceptInvitationUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}}님이 초대를 수락했습니다",
        html: '<div><p>{{patientName}}님, 안녕하세요.</p><p>{{caregiverName}}님이 초대를 수락했습니다.</p><p>이메일: {{caregiverEmail}}</p><p>관계: {{relationship}}</p><p><a href="{{caregiversUrl}}">돌봄팀 관리하기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{patientName}}님, 안녕하세요.\n{{caregiverName}}님이 초대를 수락했습니다.\n이메일: {{caregiverEmail}}\n관계: {{relationship}}\n관리: {{caregiversUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}}님이 초대를 취소했습니다",
        html: "<div><p>{{caregiverName}}님, 안녕하세요.</p><p>{{patientName}}님이 돌봄팀 참여 초대를 취소했습니다.</p><p>예상치 못한 일이라면 해당 분께 직접 문의해 주세요.</p><p>감사합니다.<br/>Polaris 팀 드림</p></div>",
        text: "{{caregiverName}}님, 안녕하세요.\n{{patientName}}님이 돌봄팀 참여 초대를 취소했습니다.\n예상치 못한 일이라면 해당 분께 직접 문의해 주세요.\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_invitation_resent: {
        subject: "알림: {{patientName}}님이 돌봄팀에 초대했습니다",
        html: '<div><p>{{caregiverName}}님, 안녕하세요.</p><p>이것은 {{patientName}}님이 돌봄팀에 참여하도록 초대했다는 알림입니다.</p><p>역할: {{relationship}}</p><p>초대 만료: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">초대 수락하기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{caregiverName}}님, 안녕하세요.\n알림: {{patientName}}님이 돌봄팀에 참여하도록 초대했습니다.\n역할: {{relationship}}\n초대 만료: {{newExpirationDate}}\n수락: {{acceptInvitationUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_permission_updated: {
        subject: "{{patientName}}님에 대한 권한이 업데이트되었습니다",
        html: '<div><p>{{caregiverName}}님, 안녕하세요.</p><p>{{patientName}}님이 귀하의 권한을 업데이트했습니다.</p><p>이전: {{previousPermission}}</p><p>새 권한: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">지원 워크스페이스 열기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{caregiverName}}님, 안녕하세요.\n{{patientName}}님이 귀하의 권한을 업데이트했습니다.\n이전: {{previousPermission}}\n새 권한: {{newPermission}}\n워크스페이스 열기: {{supportWorkspaceUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_access_revoked: {
        subject: "{{patientName}}님에 대한 액세스 권한이 취소되었습니다",
        html: "<div><p>{{caregiverName}}님, 안녕하세요.</p><p>{{patientName}}님이 자신의 건강 정보에 대한 귀하의 액세스 권한을 취소했습니다.</p><p>예상치 못한 일이라면 해당 분께 직접 문의해 주세요.</p><p>감사합니다.<br/>Polaris 팀 드림</p></div>",
        text: "{{caregiverName}}님, 안녕하세요.\n{{patientName}}님이 자신의 건강 정보에 대한 귀하의 액세스 권한을 취소했습니다.\n예상치 못한 일이라면 해당 분께 직접 문의해 주세요.\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}}님이 관리 액세스 요청을 승인했습니다",
        html: '<div><p>{{caregiverName}}님, 안녕하세요.</p><p>{{patientName}}님이 관리 액세스 요청을 승인했습니다. 이제 문서, 메시지 및 할 일을 관리할 수 있습니다.</p><p><a href="{{supportWorkspaceUrl}}">지원 워크스페이스 열기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{caregiverName}}님, 안녕하세요.\n{{patientName}}님이 관리 액세스 요청을 승인했습니다. 이제 문서, 메시지 및 할 일을 관리할 수 있습니다.\n워크스페이스 열기: {{supportWorkspaceUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}}님이 관리 액세스 요청을 거절했습니다",
        html: '<div><p>{{caregiverName}}님, 안녕하세요.</p><p>{{patientName}}님이 관리 액세스 요청을 거절했습니다. 여전히 보기 전용 액세스 권한을 유지합니다.</p><p><a href="{{supportWorkspaceUrl}}">지원 워크스페이스 열기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{caregiverName}}님, 안녕하세요.\n{{patientName}}님이 관리 액세스 요청을 거절했습니다. 여전히 보기 전용 액세스 권한을 유지합니다.\n워크스페이스 열기: {{supportWorkspaceUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}}님이 관리 액세스를 요청했습니다",
        html: '<div><p>{{patientName}}님, 안녕하세요.</p><p>{{caregiverName}}님({{caregiverEmail}})이 문서와 할 일 정리를 돕기 위해 관리 수준 액세스 권한을 요청했습니다.</p><p><a href="{{dashboardUrl}}">요청 검토하기</a></p><p>이미 응답하셨다면 이 이메일을 무시하셔도 됩니다.</p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{patientName}}님, 안녕하세요.\n{{caregiverName}}님({{caregiverEmail}})이 문서와 할 일 정리를 돕기 위해 관리 수준 액세스 권한을 요청했습니다.\n요청 검토: {{dashboardUrl}}\n이미 응답하셨다면 이 이메일을 무시하셔도 됩니다.\n\n감사합니다.\nPolaris 팀 드림",
      },
      manage_access_request_decision: {
        subject: "관리 액세스 요청이 {{decision}}되었습니다",
        html: '<div><p>{{caregiverName}}님, 안녕하세요.</p><p>{{patientName}}님에 대한 관리 액세스 요청이 {{decision}}되었습니다.</p><p><a href="{{dashboardUrl}}">워크스페이스 열기</a></p><p>감사합니다.<br/>Polaris 팀 드림</p></div>',
        text: "{{caregiverName}}님, 안녕하세요.\n{{patientName}}님에 대한 관리 액세스 요청이 {{decision}}되었습니다.\n워크스페이스 열기: {{dashboardUrl}}\n\n감사합니다.\nPolaris 팀 드림",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "이메일",
      passwordLabel: "비밀번호",
      nameLabel: "이름",
      newPasswordLabel: "새 비밀번호",
      confirmPasswordLabel: "새 비밀번호 확인",
      emailPlaceholder: "your.email@example.com",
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
      buttonLoading: "로그인 중…",
      noAccount: "계정이 없으신가요?",
      noAccountCta: "지금 만들기",
    },
    signUp: {
      title: "계정 만들기",
      description:
        "커뮤니티에 가입하여 맞춤형 건강 인사이트와 지원을 받으세요. 시작은 무료입니다.",
      roleLegend: "어떻게 참여하시나요?",
      roleHelper:
        "경험을 맞춤화하는 데 도움이 됩니다. '돌봄팀'에는 가족, 친구 및 돌봄을 돕는 모든 분이 포함됩니다.",
      roles: {
        patient: {
          label: "저는 환자이거나 가족입니다",
          description:
            "나 자신 혹은 사랑하는 사람을 위한 건강 여정을 걷고 있습니다.",
        },
        caregiver_support: {
          label: "저는 돌봄팀의 일원입니다",
          description: "누군가에게 돌봄과 지원을 제공하여 돕고 있습니다.",
        },
      },
      button: "계정 만들기",
      buttonLoading: "계정 생성 중…",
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
      buttonLoading: "전송 중…",
      successToast: "비밀번호 재설정 링크를 이메일로 보냈습니다!",
    },
    resetPassword: {
      title: "새 비밀번호 설정",
      description:
        "계정을 위한 강력한 새 비밀번호를 만드세요. 8자 이상이어야 합니다.",
      emailLabel: "이메일 주소",
      button: "비밀번호 재설정",
      buttonLoading: "재설정 중…",
      successToast: "비밀번호가 재설정되었습니다! 다시 로그인해 주세요.",
    },
    betterError: {
      metaTitle: "인증 오류",
      title: "인증 오류",
      descriptionFallback:
        "요청을 처리하는 중 문제가 발생했습니다. 다시 시도하거나 문제가 계속되면 앱 소유자에게 문의하세요.",
      actions: {
        signIn: "로그인으로 이동",
        goHome: "홈으로",
      },
      errorCodeTemplate: "오류 코드: {code}",
    },
    completeProfile: {
      titleTemplate: "{name}님, 환영합니다! 프로필을 설정해 봅시다.",
      title: "환영합니다! 프로필을 설정해 볼까요?",
      description:
        "몇 가지 세부 정보를 더 알려주시면 맞춤형 경험을 제공하고 적절한 리소스와 연결해 드릴 수 있습니다.",
      roleLegend: "주요 역할이 무엇인가요?",
      roleHelper:
        "Polaris를 어떻게 활용하실지 이해하는 데 도움이 됩니다. 나중에 언제든 변경할 수 있습니다.",
      button: "프로필 완료",
      buttonLoading: "저장 중…",
      errors: {
        agreementRequired: "약관에 동의해야 합니다.",
        saveFailed: "역할을 저장할 수 없습니다. 잠시 후 다시 시도해 주세요.",
      },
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
      title: "인증 이메일 재전송",
      description: "이메일 주소를 입력하면 새 인증 링크를 보내드립니다.",
      emailLabel: "이메일 주소",
      emailPlaceholder: "email@example.com",
      submit: "인증 이메일 보내기",
      submitting: "전송 중…",
      tipsTitle: "이메일을 받지 못하셨나요?",
      tips: [
        "스팸(정크) 메일함을 확인해 주세요",
        "이메일 주소가 올바른지 확인해 주세요",
        "몇 분 정도 기다린 뒤 다시 확인해 주세요",
      ],
      alreadyVerified: "이미 인증하셨나요?",
      signInCta: "로그인",
      success:
        "인증 이메일을 보냈습니다. 받은편지함과 스팸 메일함을 확인해 주세요.",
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
    operationFailed: "작업에 실패했습니다",
    serverConfiguration: "서버 구성 오류입니다. 다시 시도해 주세요.",
    boundary: {
      title: "문제가 발생했습니다",
      notFoundTitle: "페이지를 찾을 수 없습니다.",
      unexpectedDetail: "예기치 않은 오류가 발생했습니다. 다시 시도해 주세요.",
      stackTrace: "스택 트레이스",
    },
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
    email: {
      required: "이메일이 필요합니다.",
      tooLong: "이메일은 190자 이하여야 합니다.",
      invalid: "유효하지 않은 이메일 주소입니다.",
    },
    token: {
      required: "토큰이 필요합니다.",
    },
    agreement: {
      required: "약관에 동의해야 합니다.",
    },
    auth: {
      invalidProvider: "유효하지 않은 로그인 제공자가 지정되었습니다.",
      passwordConfirmationMismatch:
        "새 비밀번호와 확인 비밀번호가 일치하지 않습니다.",
    },
    todos: {
      titleRequired: "할 일 제목이 필요합니다.",
      titleMinLength: "할 일 제목은 최소 10자여야 합니다.",
      titleMaxLength: "할 일 제목은 255자 미만이어야 합니다.",
      patientIdRequired: "유효한 환자 ID가 필요합니다.",
      dueDateFuture: "마감일은 미래여야 합니다.",
    },
    patientInsights: {
      numberInvalid: "유효한 숫자를 입력하세요.",
      valueRequired: "값이 필요합니다.",
      unitRequired: "수치 결과에는 단위가 필요합니다.",
      valueTooLong: "값이 너무 깁니다(최대 500자).",
      observationDateRequired: "관찰 날짜가 필요합니다.",
      dateInvalid: "유효한 날짜를 입력하세요.",
      biomarkerNameRequired: "바이오마커 이름을 입력하세요.",
      biomarkerNameTooLong: "바이오마커 이름이 너무 깁니다.",
      unitTooLong: "단위는 24자 이하여야 합니다.",
      minCannotExceedMax: "최소값은 최대값을 초과할 수 없습니다.",
      categoryRequired: "카테고리를 선택하세요.",
      categoryTooLong: "카테고리가 너무 깁니다.",
      symptomTooLong: "증상 이름을 짧게 입력하세요.",
      severityInvalid: "중증도를 선택하세요.",
      noteTooLong: "메모는 2000자 이하여야 합니다.",
      noteOrSymptomRequired: "기록하려면 메모 또는 증상을 입력하세요.",
      idRequired: "ID는 필수입니다.",
      eventTypeInvalid: "유효한 이벤트 유형을 선택해 주세요.",
      titleRequired: "제목은 필수입니다.",
      titleTooLong: "제목이 너무 깁니다(최대 200자).",
      descriptionTooLong: "설명이 너무 깁니다(최대 1000자).",
    },
    adminPatients: {
      patientNameRequired: "환자 이름이 필요합니다.",
      patientRequired: "환자가 필요합니다.",
      patientIdRequired: "환자 ID가 필요합니다.",
      supportConnectionRequired: "지원 연결이 필요합니다.",
      relationshipIdRequired: "관계 ID가 필요합니다.",
      keepUnder190: "190자 이하로 입력하세요.",
      languageTooLong: "언어는 80자 이하여야 합니다.",
      dateFormatYyyyMmDd: "YYYY-MM-DD 형식을 사용하세요.",
      permissionLevelRequired: "권한 수준을 선택하세요.",
      relationshipTooLong: "관계는 120자 이하여야 합니다.",
    },
    adminCaregivers: {
      caregiverNameRequired: "보호자 이름은 필수입니다.",
      caregiverRequired: "보호자는 필수입니다.",
      caregiverIdRequired: "보호자 ID는 필수입니다.",
      connectionRequired: "연결은 필수입니다.",
      relationshipIdRequired: "연결 ID는 필수입니다.",
      roleRequired: "역할을 선택해 주세요.",
      permissionLevelRequired: "권한 수준을 선택해 주세요.",
      relationshipTooLong: "관계는 120자 이내로 입력해 주세요.",
    },
    adminUsers: {
      userIdRequired: "사용자 ID는 필수입니다.",
      amountRequired: "금액은 필수입니다.",
      amountInvalid: "정수를 입력해 주세요.",
      amountCannotBeZero: "금액은 0이 될 수 없습니다.",
      amountTooLarge: "금액이 너무 큽니다.",
      reasonRequired: "사유는 필수입니다.",
      reasonTooLong: "사유는 190자 이내로 입력해 주세요.",
    },
    file: {
      required: "파일이 필요합니다.",
    },
  },
  todos: {
    title: "할 일",
    addTask: "할 일 추가",
    viewAllTasks: "모든 할 일 보기",
    createTaskTitle: "새 할 일 추가",
    createTaskDescription:
      "세부 내용, 우선순위, 마감일을 설정하여 새로운 할 일을 만드세요.",
    assignedPatientRequired: "작업을 만들려면 할당된 환자가 필요합니다.",
    summary: {
      caughtUp: "모든 작업을 완료했습니다.",
      pendingTemplate: "진행 중인 작업: {pending}",
      pendingOverdueTemplate: "진행 중: {pending} · 기한 초과: {overdue}",
    },
    emptyState: {
      title: "아직 작업이 없습니다",
      description: "작업을 추가해 치료 계획을 추적해 보세요.",
    },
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
      patient: "환자",
      selectPatient: "환자 선택",
      taskTitle: "제목",
      taskTitlePlaceholder: "할 일 설명을 입력하세요",
      priority: "우선순위",
      selectPriority: "우선순위 선택",
      category: "카테고리",
      selectCategory: "카테고리 선택",
      dueDate: "마감일 (선택)",
      notes: "메모 (선택)",
      notesPlaceholder: "상세 내용이나 참고 사항을 입력하세요",
      addTask: "할 일 추가",
      addingTask: "추가 중…",
    },
    item: {
      overdueBy: "지연:",
      due: "기한:",
      overdueByTemplate: "{distance}만큼 기한 초과",
      dueToday: "오늘 마감",
      dueTemplate: "마감 {distance}",
    },
    errors: {
      patientRequired: "환자가 필요합니다.",
      todoNotFound: "작업을 찾을 수 없습니다.",
      accessDenied: "접근이 거부되었습니다.",
    },
    apiErrors: {
      todoIdRequired: "작업 ID가 필요합니다.",
    },
  },
  userNav: koUserNav,
  admin: {
    nav: {
      dashboard: "홈",
      auditLog: "감사 로그",
      users: "사용자",
      patients: "환자",
      caregivers: "보호자",
      systemSettings: "시스템 설정",
      operations: "운영",
      roles: "역할",
      permissions: "권한",
      settings: "설정",
      cache: "캐시 관리",
    },
    operations: operationsCopy["ko"],
    userMenu: {
      accountSettings: "계정 설정",
      logout: "로그아웃",
      avatarAlt: "사용자 아바타",
    },
    cache: {
      description: "LLM 캐시 성능과 저장소를 관리하고 모니터링합니다",
      actions: {
        refresh: "새로고침",
        clearExpired: "만료 삭제",
        clearAll: "전체 삭제",
      },
      dialogs: {
        clearExpired: {
          title: "만료된 항목을 삭제할까요?",
          description: "만료 시간이 지난 캐시 행을 삭제합니다.",
        },
        clearAll: {
          title: "모든 캐시 항목을 삭제할까요?",
          description:
            "모든 LLM 캐시 항목을 제거합니다. 캐시가 다시 워밍업될 때까지 지연과 비용이 증가할 수 있습니다.",
        },
        clearNamespace: {
          title: "네임스페이스를 삭제할까요?",
          descriptionTemplate: "{namespace}의 모든 캐시 항목을 삭제합니다.",
        },
      },
      metrics: {
        namespaces: "네임스페이스",
        totalEntries: "총 항목",
        expiredEntries: "만료된 항목",
        totalSize: "총 크기",
      },
      table: {
        title: "캐시 네임스페이스",
        headers: {
          namespace: "네임스페이스",
          entries: "항목",
          expired: "만료",
          size: "크기",
          lastUpdated: "마지막 업데이트",
          nextExpiry: "다음 만료",
          actions: "작업",
        },
        empty: "캐시 항목을 찾을 수 없습니다.",
      },
    },
    patients: {
      pageTitle: "환자",
      activeRecordsTemplate: {
        singular: "활성 레코드 1개.",
        pluralTemplate: "활성 레코드 {count}개.",
      },
      toasts: {
        deleted: "환자가 제거되었습니다.",
        deleteFailed: "환자를 삭제할 수 없습니다.",
      },
      apiErrors: {
        "email-already-exists": "해당 이메일의 사용자가 이미 존재합니다.",
        "email-already-in-use":
          "다른 사용자가 이미 해당 이메일을 사용하고 있습니다.",
        "patient-delete-failed":
          "환자 삭제에 실패했습니다. 다시 시도하거나 지원팀에 문의하세요.",
        "patient-load-failed":
          "환자 정보를 불러올 수 없습니다. 다시 시도해 주세요.",
        "patient-not-found": "환자를 찾을 수 없습니다.",
        "support-email-required": "보호자 이메일이 필요합니다.",
        "support-email-not-caregiver": "해당 이메일은 보호자 계정이 아닙니다.",
        "support-member-create-failed": "보호자를 생성할 수 없습니다.",
        "support-connection-already-exists":
          "이 보호자는 이미 연결되어 있습니다.",
        "support-connection-load-failed": "지원 연결을 불러올 수 없습니다.",
        "support-connection-not-found": "지원 연결을 찾을 수 없습니다.",
      },
      detail: {
        joinedTemplate: "{relative} 가입",
        lastUpdatedTemplate: "최근 업데이트 {relative}",
        supportTeamDescription: "보호자 액세스 및 초대를 관리합니다.",
        supportTeamEmpty: "아직 지원 멤버가 없습니다.",
        deleteRecord: "환자 기록 삭제",
      },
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
        creating: "환자 생성 중…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "선택사항",
        },
        toasts: {
          added: "환자가 추가되었습니다.",
          saveFailed: "환자를 저장할 수 없습니다.",
        },
      },
      edit: {
        trigger: "프로필 수정",
        title: "환자 수정",
        description:
          "환자 정보를 업데이트합니다. 변경 사항은 보호자에게 즉시 표시됩니다.",
        save: "변경 사항 저장",
        saving: "저장 중…",
        toasts: {
          updated: "환자 정보가 업데이트되었습니다.",
          updateFailed: "환자 정보를 업데이트할 수 없습니다.",
        },
      },
      table: {
        emptyMessage: "아직 환자가 없습니다.",
        notAvailable: "—",
        search: {
          placeholder: "이름 또는 이메일로 검색",
          ariaLabel: "환자 검색",
          clearFilterAriaLabel: "필터 지우기",
        },
        columns: {
          patient: "환자",
          diagnosis: "진단",
          supportTeam: "보호자",
          createdAt: "생성일",
          preferredTemplate: "선호: {name}",
        },
        supportTeam: {
          activeTemplate: "활성: {count}",
          pendingTemplate: "대기 중: {count}",
        },
        actions: {
          open: "열기",
          remove: "삭제",
        },
        deleteDialog: {
          title: "환자 기록을 삭제하시겠습니까?",
          description:
            "환자, 관련 문서 및 지원 연결이 모두 삭제됩니다. 이 작업은 되돌릴 수 없습니다.",
          cancel: "취소",
          confirm: "삭제",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "지원 멤버",
            relationship: "관계",
            permissions: "권한",
            status: "상태",
            invited: "초대됨",
            actions: "작업",
          },
          fallbackSupportMember: "지원 멤버",
        },
        removeDialog: {
          title: "지원 멤버를 제거할까요?",
          description: "즉시 이 환자에 대한 접근 권한을 잃게 됩니다.",
        },
        toasts: {
          removed: "지원 멤버가 제거되었습니다.",
          removeFailed: "멤버를 제거할 수 없습니다.",
        },
        add: {
          trigger: "지원 구성원 추가",
          title: "보호자 초대",
          description: "보호자, 가족 또는 의료진을 이 환자에 연결합니다.",
          fields: {
            relationship: "관계 (선택사항)",
            permissions: "권한",
            status: "상태",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "예: 자매, 종양내과 전문의",
            accessLevel: "수준 선택",
            status: "상태 선택",
          },
          accessLevels: {
            view: "보기 전용",
            edit: "관리 가능",
          },
          statuses: {
            pending: "대기 중",
            accepted: "수락됨",
            revoked: "철회됨",
          },
          actions: {
            invite: "지원 구성원 초대",
            inviting: "초대 중…",
          },
          toasts: {
            added: "지원 구성원이 추가되었습니다.",
            addFailed: "지원 구성원을 추가할 수 없습니다.",
          },
        },
        edit: {
          title: "접근 권한 수정",
          descriptionTemplate: "{name}의 권한 또는 상태를 조정합니다.",
          supportMemberFallback: "지원 구성원",
          fields: {
            relationship: "관계 (선택사항)",
            permissions: "권한",
            status: "상태",
          },
          placeholders: {
            relationship: "예: 자매",
            accessLevel: "수준 선택",
            status: "상태 선택",
          },
          accessLevels: {
            view: "보기 전용",
            edit: "관리 가능",
          },
          statuses: {
            pending: "대기 중",
            accepted: "수락됨",
            revoked: "철회됨",
          },
          actions: {
            save: "저장",
            saving: "저장 중…",
          },
          toasts: {
            updated: "지원 구성원이 업데이트되었습니다.",
            updateFailed: "지원 구성원을 업데이트할 수 없습니다.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "보호자",
      professional: "전문가",
      professionalBadge: "프로",
      notProfessional: "일반",
      activeRecordsTemplate: {
        singular: "보호자 1명.",
        pluralTemplate: "보호자 {count}명.",
      },
      toasts: {
        deleted: "보호자가 삭제되었습니다.",
        deleteFailed: "보호자를 삭제할 수 없습니다.",
      },
      apiErrors: {
        "email-already-exists": "해당 이메일의 사용자가 이미 존재합니다.",
        "email-already-in-use":
          "다른 사용자가 이미 해당 이메일을 사용하고 있습니다.",
        "invalid-role": "유효한 보호자 역할을 선택해 주세요.",
        "caregiver-delete-failed":
          "보호자 삭제에 실패했습니다. 다시 시도하거나 지원팀에 문의하세요.",
        "caregiver-load-failed":
          "보호자 정보를 불러올 수 없습니다. 다시 시도해 주세요.",
        "caregiver-not-found": "보호자를 찾을 수 없습니다.",
        "patient-email-required": "환자 이메일은 필수입니다.",
        "patient-not-found": "환자를 찾을 수 없습니다.",
        "patient-email-not-patient":
          "해당 이메일은 환자가 아닌 계정에 속해 있습니다.",
        "connection-already-exists":
          "이 보호자는 이미 해당 환자에 연결되어 있습니다.",
        "connection-load-failed": "환자 연결을 불러올 수 없습니다.",
        "connection-not-found": "환자 연결을 찾을 수 없습니다.",
      },
      detail: {
        joinedTemplate: "{relative}에 가입",
        lastUpdatedTemplate: "{relative}에 마지막 업데이트",
        roleLabel: "역할",
        professionalLabel: "멤버십",
        professionalGrantedByTemplate: "{date}에 {name}님이 부여함",
        statusLabel: "상태",
        statusActive: "활성",
        statusBanned: "차단됨",
        patientsDescription: "이 보호자가 접근할 수 있는 환자를 관리합니다.",
        patientsEmpty: "아직 연결된 환자가 없습니다.",
        deleteAccount: "보호자 계정 삭제",
      },
      create: {
        title: "새 보호자",
        description: "새 보호자 계정을 생성합니다",
        addCaregiver: "보호자 추가",
        fullName: "이름",
        email: "이메일",
        role: "역할",
        create: "보호자 생성",
        creating: "보호자 생성 중…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "역할 선택",
        },
        toasts: {
          added: "보호자가 추가되었습니다.",
          saveFailed: "보호자를 저장할 수 없습니다.",
        },
      },
      edit: {
        trigger: "프로필 수정",
        title: "보호자 수정",
        description:
          "보호자 정보를 업데이트합니다. 변경 사항은 연결된 모든 환자에 적용됩니다.",
        professionalMembership: "전문가 멤버십",
        professionalMembershipDescription:
          "전용 전문가 도구(HIS/EMR 내보내기 및 환자 교육 보고서)에 대한 접근 권한을 부여합니다.",
        save: "변경 사항 저장",
        saving: "저장 중…",
        toasts: {
          updated: "보호자가 업데이트되었습니다.",
          updateFailed: "보호자를 업데이트할 수 없습니다.",
        },
      },
      table: {
        emptyMessage: "아직 보호자가 없습니다.",
        notAvailable: "—",
        search: {
          placeholder: "이름 또는 이메일로 검색",
          ariaLabel: "보호자 검색",
          clearFilterAriaLabel: "필터 지우기",
        },
        columns: {
          caregiver: "보호자",
          professional: "전문가",
          patients: "환자",
          createdAt: "생성일",
        },
        filters: {
          professional: "전문가",
          professionalBadge: "프로",
          notProfessional: "일반",
        },
        patients: {
          activeTemplate: "활성: {count}",
          pendingTemplate: "대기 중: {count}",
        },
        actions: {
          open: "열기",
          remove: "삭제",
        },
        membershipDialog: {
          title: "전문가 멤버십을 해지할까요?",
          description:
            "이 보호자는 전문가 전용 도구에 대한 접근 권한을 잃게 됩니다. 기존 환자 데이터는 그대로 유지됩니다.",
          confirm: "멤버십 해지",
        },
        deleteDialog: {
          title: "보호자 계정을 삭제하시겠습니까?",
          description:
            "보호자와 환자 연결이 모두 삭제됩니다. 이 작업은 되돌릴 수 없습니다.",
          cancel: "취소",
          confirm: "삭제",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "환자",
            relationship: "관계",
            permissions: "권한",
            status: "상태",
            invited: "초대일",
            actions: "작업",
          },
        },
        removeDialog: {
          title: "환자 연결을 해제하시겠습니까?",
          description: "즉시 이 환자에 대한 접근 권한이 해제됩니다.",
        },
        toasts: {
          removed: "환자 연결이 해제되었습니다.",
          removeFailed: "연결을 해제할 수 없습니다.",
        },
        add: {
          trigger: "환자 추가",
          title: "환자 연결",
          description:
            "이 보호자에게 환자 워크스페이스에 대한 접근 권한을 부여합니다.",
          fields: {
            relationship: "관계 (선택사항)",
            permissions: "권한",
            status: "상태",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "예: 주 보호자",
            accessLevel: "수준 선택",
            status: "상태 선택",
          },
          accessLevels: {
            view: "보기 전용",
            edit: "관리 가능",
          },
          statuses: {
            pending: "대기 중",
            accepted: "수락됨",
            revoked: "철회됨",
          },
          actions: {
            connect: "환자 연결",
            connecting: "연결 중…",
          },
          toasts: {
            added: "환자가 연결되었습니다.",
            addFailed: "환자를 연결할 수 없습니다.",
          },
        },
        edit: {
          title: "접근 권한 수정",
          descriptionTemplate: "{name}의 권한 또는 상태를 조정합니다.",
          fields: {
            relationship: "관계 (선택사항)",
            permissions: "권한",
            status: "상태",
          },
          placeholders: {
            relationship: "예: 주 보호자",
            accessLevel: "수준 선택",
            status: "상태 선택",
          },
          accessLevels: {
            view: "보기 전용",
            edit: "관리 가능",
          },
          statuses: {
            pending: "대기 중",
            accepted: "수락됨",
            revoked: "철회됨",
          },
          actions: {
            save: "저장",
            saving: "저장 중…",
          },
          toasts: {
            updated: "연결이 업데이트되었습니다.",
            updateFailed: "연결을 업데이트할 수 없습니다.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "사용자를 찾을 수 없습니다.",
        selection: {
          selectAllAria: "전체 선택",
          selectRowAria: "행 선택",
        },
        search: {
          placeholder: "이름으로 검색",
          ariaLabel: "이름으로 검색",
          clearFilterAriaLabel: "필터 지우기",
        },
        actions: {
          adjustCredits: "크레딧 조정",
        },
        columns: {
          user: "사용자",
          id: "ID",
          role: "역할",
          proxyOwner: "대리인 소유자",
          proxyStatus: "대리 상태",
          status: "상태",
          emailVerified: "이메일 인증",
          createdAt: "생성일",
          credits: "크레딧",
          rowActions: "작업",
        },
        roles: {
          admin: "관리자",
          user: "사용자",
        },
        status: {
          active: "활성",
          banned: "차단됨",
        },
        proxy: {
          badge: "대리",
          ownerLabel: "소유자",
          noOwner: "소유자 없음",
          status: {
            proxy: "대리",
            regular: "일반",
          },
        },
        emailVerified: {
          verified: "인증됨",
          notVerified: "미인증",
        },
        reservedTemplate: "{count} 예약됨",
        deleteDialog: {
          title: "정말로 삭제하시겠습니까?",
          descriptionTemplate:
            "이 작업은 되돌릴 수 없습니다. 선택한 사용자 {count}명{suffix}이 영구적으로 삭제됩니다.",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "{name}의 크레딧 조정",
          description:
            "구매 크레딧을 추가하거나 차감합니다. 무료 체험 크레딧에는 영향을 주지 않습니다.",
          currentBalance: "현재 잔액",
          reservedTemplate: "{count} 예약됨",
          amountLabel: "조정 금액",
          amountHelper:
            "양수를 입력하면 크레딧이 추가되고, 음수를 입력하면 차감됩니다.",
          reasonLabel: "사유",
          reasonPlaceholder: "예: 서비스 장애에 대한 보상 크레딧",
          submit: "조정 적용",
          submitting: "적용 중…",
        },
        toasts: {
          updated: "크레딧이 업데이트되었습니다.",
          updateFailed: "크레딧을 업데이트할 수 없습니다.",
        },
        apiErrors: {
          forbidden: "접근 권한 없음",
          userNotFound: "사용자를 찾을 수 없습니다.",
          insufficientBalance: "차감할 크레딧이 부족합니다.",
          unknown: "문제가 발생했습니다.",
        },
      },
    },
    dashboard: {
      metaTitle: "홈",
      breadcrumb: "홈",
      greetingTemplate: "👋 안녕하세요, {name}",
      description:
        "하나의 워크스페이스에서 플랫폼 액세스 및 관리되는 R&D 운영을 모니터링합니다.",
      sectionNavigationLabel: "대시보드 섹션",
      platformOverview: {
        title: "플랫폼 개요",
        description: "Polaris 전반의 계정 및 액세스 상태입니다.",
        totalAccounts: {
          title: "총 계정 수",
          helper: "등록된 모든 Polaris 계정",
        },
        patientAccounts: {
          title: "환자 계정",
          helper: "환자 및 관리 대상 환자 계정",
        },
        caregiverAccounts: {
          title: "보호자 계정",
          helper: "지원 및 임상 보호자 계정",
        },
        restrictedAccounts: {
          title: "제한된 계정",
          helper: "액세스 검토가 필요한 계정",
        },
      },
      researchOperations: {
        title: "연구 운영",
        description: "캠페인, 동의, 내보내기 및 지급 업무입니다.",
      },
      metrics: {
        totalCampaigns: {
          title: "전체 캠페인",
          helper: "추적 중인 R&D 기여 프로그램",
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
        statuses: {
          draft: "초안",
          active: "활성",
          paused: "일시 중지",
          archived: "보관됨",
          completed: "완료됨",
        },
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
        description: "최신 R&D 기여 이벤트",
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
        statuses: {
          pending: "대기 중",
          processing: "처리 중",
          completed: "완료됨",
          failed: "실패함",
        },
        errors: {
          export_section_required: "내보낼 섹션을 하나 이상 선택해야 합니다.",
          consent_required:
            "캠페인 데이터를 내보내기 전에 환자의 동의가 필요합니다.",
          unexpected_error: "예기치 않은 오류가 발생했습니다.",
        },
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
        statuses: {
          pending: "대기 중",
          processing: "처리 중",
          completed: "완료됨",
          failed: "실패함",
        },
      },
      confirmations: {
        cancel: "취소",
        status: {
          title: "캠페인 상태를 변경하시겠습니까?",
          description:
            "{campaign}의 상태를 {status}(으)로 변경합니다. 이로 인해 등록 및 후속 작업이 변경될 수 있습니다.",
          confirm: "상태 변경",
        },
        payout: {
          title: "캠페인 지급을 대기열에 추가하시겠습니까?",
          description:
            "대기 중인 리워드 {count}개가 포함된 {campaign}의 지급 배치를 생성합니다.",
          confirm: "지급 대기열 추가",
        },
        export: {
          title: "환자 데이터 내보내기를 요청하시겠습니까?",
          description:
            "{campaign}에서 {patient}의 동의된 문서, 바이오마커 및 타임라인 데이터를 내보냅니다.",
          confirm: "내보내기 요청",
        },
      },
      toasts: {
        statusUpdated: "캠페인 상태가 업데이트되었습니다",
        statusUpdateFailed: "상태를 업데이트할 수 없습니다",
        payoutQueued: "지급 배치가 대기열에 추가되었습니다",
        payoutQueueFailed: "지급 대기열 추가에 실패했습니다",
        exportRequested: "내보내기 요청을 제출했습니다",
        exportRequestFailed: "내보내기 요청에 실패했습니다",
      },
      apiErrors: {
        forbidden: "접근 권한 없음",
        missingIntent: "인텐트가 없습니다.",
        campaignReferenceMissing: "캠페인 참조가 없습니다.",
        invalidCampaignStatus: "잘못된 캠페인 상태입니다.",
        campaignNotFound: "캠페인을 찾을 수 없습니다.",
        statusRequired: "상태가 필요합니다.",
        patientReferenceMissing: "환자 참조가 없습니다.",
        patientConsentRequired: "이 캠페인에 대해 환자의 활성 동의가 없습니다.",
        noPendingRewards:
          "이 캠페인에 사용할 수 있는 대기 중인 리워드가 없습니다.",
        unsupportedIntent: "지원되지 않는 관리자 인텐트입니다.",
        internalServerError: "내부 서버 오류입니다.",
      },
    },
    auditLog: {
      metaTitle: "감사 로그",
      breadcrumb: "감사 로그",
      title: "감사 로그",
      description: "규정 준수 및 보안 모니터링을 위한 포괄적인 감사 추적",
      stats: {
        totalEntries: "총 항목",
        last24Hours: "지난 24시간",
        uniqueActors: "고유 행위자",
        uniquePatients: "고유 환자",
      },
      export: {
        title: "내보내기",
        fields: {
          format: "형식",
          actor: "행위자",
          action: "작업",
          resourceType: "리소스 유형",
          startDate: "시작일",
          endDate: "종료일",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "내보내기 다운로드",
      },
      common: {
        allActors: "전체 행위자",
        allActions: "전체 작업",
        allResourceTypes: "전체 유형",
      },
      filters: {
        title: "필터",
        actor: "행위자",
        action: "작업",
        resourceType: "리소스 유형",
        patientId: "환자 ID",
        patientIdPlaceholder: "환자 ID 입력",
        clear: "필터 지우기",
      },
      entries: {
        titleTemplate: "감사 항목 (총 {total}개)",
        empty: "필터와 일치하는 감사 항목이 없습니다.",
        actorSystem: "시스템",
        patientTemplate: "환자: {name} ({email})",
        resourceTemplate: "리소스: {resourceId}",
        headers: {
          action: "작업",
          actor: "행위자",
          patient: "환자",
          resource: "리소스",
          date: "날짜",
        },
      },
      relativeFallback: "최근",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "지원 워크스페이스",
      subtitle: {
        caughtUp: "모두 확인했습니다.",
        trackingTemplate: "주의가 필요한 환자 {count}명을 추적 중입니다.",
      },
      welcomeTemplate: "다시 오신 것을 환영합니다, {name}님",
      welcomeFallbackName: "돌봄팀",
      severities: {
        critical: "긴급",
        high: "높은 우선순위",
        medium: "중간 우선순위",
        low: "낮은 우선순위",
      },
      sla: {
        overdue: "SLA 지연",
        due: "SLA 마감 {time}",
        remaining: "{time} 남음",
      },
      stats: {
        patientsInView: {
          label: "표시 중인 환자",
          help: "필터와 일치",
        },
        highPriority: {
          label: "높은 우선순위",
          help: "높음 또는 치명적 알림",
        },
        unreadMessages: {
          label: "읽지 않은 메시지",
          help: "답변을 기다리는 스레드",
        },
        pendingInvites: {
          label: "대기 중인 초대",
          help: "후속 조치가 필요한 접근 변경",
        },
      },
      controls: {
        title: "대기열 컨트롤",
        description: "필터를 조정하고 환자를 검색한 뒤 화면을 새로고침합니다.",
        searchPlaceholder: "환자 검색",
        searchAriaLabel: "환자 검색",
        searchButton: "검색",
        sortAriaLabel: "대기열 정렬",
        sortPlaceholder: "대기열 정렬",
        sortOptions: {
          attention: "기본 순서",
          severity: "중증도 높은 순",
          unread: "미확인 항목 많은 순",
          name: "이름 A–Z",
        },
        refresh: "대기열 새로고침",
        refreshing: "새로고침 중…",
        configureAlerts: "알림 설정",
      },
      filters: {
        labels: {
          all: "전체",
          unread: "미확인",
          high: "높은 우선순위",
          "pending-invite": "대기 중인 초대",
        },
        descriptions: {
          all: "현재 주의 신호가 열려 있는 모든 환자입니다.",
          unread: "지원 메시지에 읽지 않은 항목이 있는 환자입니다.",
          high: "높음/치명적 중증도 알림만 표시합니다.",
          "pending-invite":
            "수락되지 않은 초대 또는 후속 조치가 필요한 접근 변경입니다.",
        },
      },
      empty: {
        title: "주의가 필요한 환자가 없습니다",
        description:
          "새 메시지, 작업, 문서가 도착하면 자동으로 여기에 표시됩니다.",
      },
      pagination: {
        template: "페이지 {page}/{totalPages} · {total} {unit}",
        unitSingular: "명",
        unitPlural: "명",
        previous: "이전",
        next: "다음",
      },
      patientCard: {
        needsAttention: "주의 필요",
        counts: {
          messages: "메시지",
          tasks: "작업",
          documents: "문서",
        },
        openWorkspace: "워크스페이스 열기",
        openWorkspaceAria: "{name}의 워크스페이스 열기",
      },
      attentionSummary: {
        unread_message: {
          label: "읽지 않은 메시지",
          singular: "읽지 않은 메시지 1건",
          pluralTemplate: "읽지 않은 메시지 {count}건",
        },
        overdue_todo: {
          label: "기한이 지난 작업",
          singular: "기한이 지난 작업 1건",
          pluralTemplate: "기한이 지난 작업 {count}건",
        },
        due_soon_todo: {
          label: "곧 기한인 작업",
          singular: "곧 기한인 작업 1건",
          pluralTemplate: "곧 기한인 작업 {count}건",
        },
        new_document: {
          label: "새 문서",
          singular: "새 문서 1건",
          pluralTemplate: "새 문서 {count}건",
        },
        manual_review: {
          label: "수동 검토",
        },
        pending_invite: {
          label: "대기 중인 초대",
        },
        guideline_alert: {
          label: "가이드라인 해석 알림",
        },
        compliance_audit: {
          label: "컴플라이언스 감사",
        },
      },
      attentionReasons: {
        unread_message: "읽지 않은 메시지",
        overdue_todo: "기한이 지난 작업",
        due_soon_todo: "곧 기한인 작업",
        new_document: "새 문서",
        manual_review: "수동 검토",
        pending_invite: "대기 중인 초대",
        guideline_alert: "가이드라인 해석 알림",
        compliance_audit: "컴플라이언스 감사",
      },
      attentionReasonDescriptions: {
        unread_message:
          "환자 또는 보호자가 보낸 새 메시지가 아직 확인되지 않았습니다.",
        overdue_todo: "이 환자에게 할당된 지원 작업의 기한이 지났습니다.",
        due_soon_todo: "작업의 마감일이 48시간 이내로 다가왔습니다.",
        new_document:
          "최근 업로드된 문서는 검토 또는 추출 승인에 대한 확인이 필요합니다.",
        manual_review:
          "관리자 또는 자동 프로세스가 이 환자를 수동 검토 대상으로 표시했습니다.",
        pending_invite: "초대가 아직 수락되지 않았고 만료가 임박했습니다.",
        guideline_alert: "가이드라인 또는 2차 소견 결과에 주의가 필요합니다.",
        compliance_audit:
          "컴플라이언스 또는 보안에서 조사해야 할 비정상 활동을 감지했습니다.",
      },
    },
    layout: {
      metaTitle: "환자 워크스페이스",
      backToPatients: "환자 목록으로",
      overviewDescription: "이 환자의 워크스페이스 개요 및 협업 허브입니다.",
      fallbackPatientName: "환자",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "선호 이름",
      preferredNameFallback: "미설정",
      signedInAsLabel: "로그인 계정",
      signedInAsFallback: "돌봄팀",
      primaryDiagnosisLabel: "주요 진단",
      primaryDiagnosisFallback: "기록되지 않음",
      contextPrompt: "추가 정보가 필요하신가요?",
      manageSupportTeam: "돌봄팀 관리",
      shortcuts: {
        title: "워크스페이스 바로가기",
        description: "자주 사용하는 탭과 도구로 바로 이동합니다.",
      },
      categories: {
        overview: "개요",
        care: "케어 코디네이션",
        clinical: "임상 분석",
        aiTools: "AI 인텔리전스",
        settings: "설정",
        navigation: "워크스페이스 메뉴",
        patientWorkspace: "환자 워크스페이스",
      },
      tabs: {
        summary: "요약",
        documents: "문서",
        messages: "메시지",
        tasks: "작업",
        access: "접근 권한",
        "research-contribution": "R&D 기여",
        guidelines: "가이드라인 해석",
        trials: "임상시험",
        biomarkers: "바이오마커",
        timeline: "타임라인",
        assistant: "AI 어시스턴트",
        "self-reports": "자기 보고",
        "deep-search": "심층 검색",
        "second-opinion": "2차 소견",
        "molecular-tumor-board": "분자 병리학적 해석",
      },
    },
    molecularTumorBoard: {
      cardTitle: "분자 병리학적 해석",
      cardDescription: "환자의 분자 병리학적 해석을 검토합니다.",
      viewOnlyTitle: "읽기 전용 액세스",
      viewOnlyDescription:
        "이 환자의 분자 병리학적 해석에 대해 읽기 전용 액세스 권한이 있습니다. 보고서를 생성하거나 새로 고칠 수 없습니다.",
      sourcesTitle: "필수 보고서",
      sourcesDescription:
        "해석을 생성하려면 이러한 보고서를 사용할 수 있어야 하며 데이터가 추출되어야 합니다.",
      historyTitle: "기록",
      historyDescription: "이전 분자 병리학적 해석.",
      empty: "아직 분자 병리학적 해석이 없습니다.",
      reportTitle: "보고서",
      reportDescription:
        "최신 분자 병리 분석의 상태와 생성된 해석을 확인합니다.",
    },
    assistant: {
      bannerTitle: "환자 AI 어시스턴트 대화(읽기 전용)",
      bannerDescription:
        "환자의 AI 어시스턴트 대화 기록을 보고 있습니다. 돌봄팀은 환자를 대신하여 메시지를 보낼 수 없습니다.",
      cardTitle: "AI 어시스턴트",
      cardDescription: "환자의 AI 어시스턴트 대화를 확인하세요.",
      empty: "환자가 아직 AI 어시스턴트 대화를 시작하지 않았습니다.",
      sidebarTitle: "대화",
      threadFallbackTitle: "제목 없는 대화",
      startedTemplate: "{distance} 시작",
      selectThread: "메시지를 보려면 대화를 선택하세요",
      noMessages: "이 대화에는 메시지가 없습니다.",
      readOnlyNote:
        "환자 대화의 읽기 전용 보기입니다. 돌봄팀은 이 스레드에 메시지를 보낼 수 없습니다.",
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
        sending: "전송 중",
        read: "읽음",
        sent: "전송됨",
        delivered: "전달됨",
      },
      statusAriaTemplate: "메시지 {status}",
      errors: {
        "patient-id-required": "환자 ID가 필요합니다.",
        "invalid-request": "잘못된 요청입니다",
        "content-required": "메시지는 비워둘 수 없습니다",
        "send-failed": "메시지 전송에 실패했습니다",
        "invalid-action": "잘못된 작업입니다",
        "manage-required": "권한이 부족합니다. 관리 권한이 필요합니다.",
      },
      selectThreadPrompt: "메시지를 보려면 대화를 선택하세요",
      quickRepliesLabel: "빠른 답장:",
      quickRepliesPlaceholder: "템플릿 선택",
      textareaPlaceholder: "메시지를 입력하세요…",
      send: "보내기",
      sending: "전송 중…",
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
    guidelines: {
      viewOnlyTitle: "보기 전용 접근",
      viewOnlyDescription:
        "이 환자의 가이드라인 해석에 대해 읽기 전용 권한이 있습니다. 새 분석을 실행하거나 가이드라인 해석을 선택할 수 없습니다.",
      cardTitle: "NCCN 가이드라인 해석 분석",
      cardDescription:
        "NCCN 임상 가이드라인에 기반한 환자의 가이드라인 해석 분석을 확인하세요.",
      languageToggle: {
        legend: "표시 언어",
        modes: {
          patient: "환자 언어",
          my: "내 언어",
        },
        translating: "번역 중…",
        automatedNotice:
          "자동 번역됨 — 미검증. 결정을 내리기 전에 환자 언어로 된 원본 보고서와 비교하십시오.",
        errors: {
          translationFailed: "보고서를 번역할 수 없습니다. 다시 시도해 주세요.",
        },
      },
      noReport: "종합 보고서 데이터가 없습니다.",
      generatedTemplate: "{time} 생성됨",
      unknownTime: "알 수 없음",
      caregiverReport: {
        summaryTitle: "돌봄 제공자 지원 요약",
        readinessTemplate: "준비도 {score}%",
        tumorGuidelineTitle: "NCCN 종양 가이드라인 분석",
        tumorGuidelineDescription:
          "진단, 병기, 바이오마커, 치료 경로, 일정을 확인하여 돌봄 지원이 종양 치료 계획과 연결되도록 하세요.",
        clarifyTitle: "돌봄이 더 어려워지기 전에 확인할 사항",
        clarifyWithCareTeam: "진료팀에 확인",
        watchlistTitle: "관찰 목록과 긴급 연락 기준",
        watchNow: "지금 관찰",
        trackOverTime: "시간에 따라 추적",
        longerTermConcern: "장기적인 우려",
        watchlistEmpty:
          "구체적인 관찰 목록이 생성되지 않았습니다. 모니터링이 필요 없다고 판단하기 전에 종양팀과 치료 계획을 확인하세요.",
        careCadenceTitle: "돌봄 주기와 치료 일정",
        cadenceEmpty:
          "돌봄 주기가 생성되지 않았습니다. 방문 전, 치료 후, 증상 변화 시 무엇을 관찰해야 하는지 진료팀에 문의하세요.",
        coordinationTitle: "준비 및 조정 계획",
        coordinationEmpty:
          "준비 단계가 생성되지 않았습니다. 다음 방문 또는 치료 전 무엇을 준비해야 하는지 종양팀에 문의하세요.",
        tasks: "작업",
        cautions: "주의사항",
        whyItMatters: "중요한 이유",
        preparationSteps: "준비 단계",
        questionsTitle: "진료팀에 물어볼 질문",
        supportTitle: "돌봄 제공자 지원",
        nutritionTitle: "영양과 편안함",
        supportActions: "지원 행동",
        stressTitle: "스트레스와 예비 지원",
      },
      toasts: {
        analysisStarted: "가이드라인 해석 분석을 시작했습니다.",
      },
      emptyState: {
        noGuidelineSelected: "아직 가이드라인 해석이 선택되지 않았습니다.",
        selectGuidelineButton: "가이드라인 해석 선택",
        noAnalysisYet: "이 가이드라인 해석에 대한 분석이 아직 없습니다.",
        runAnalysisButton: "분석 실행",
      },
      selectorDialog: {
        title: "가이드라인 해석 선택",
        description: "분석을 실행할 가이드라인 해석을 선택하세요.",
      },
    },
    timeline: {
      cardTitle: "환자 건강 타임라인",
      cardDescription: "시간에 따른 건강 이벤트와 마일스톤을 확인하세요.",
      viewOnly: {
        title: "보기 전용 접근",
        description:
          "타임라인은 읽기 전용입니다. 이벤트를 추가하거나 수정할 수 없습니다.",
      },
      filters: {
        eventTypeLabel: "이벤트 유형",
        viewLabel: "보기",
      },
      empty: "이 환자의 타임라인 이벤트가 없습니다.",
      mockEvents: {
        initialConsultation: {
          title: "초기 진료",
          description: "증상과 병력을 논의하기 위한 첫 상담",
        },
        bloodWorkResults: {
          title: "혈액 검사 결과",
          description: "전체 혈구 검사와 대사 패널 검사를 완료",
        },
        mriScan: {
          title: "MRI 검사",
          description: "관절 손상을 평가하기 위한 MRI 시행",
        },
        treatmentPlanStarted: {
          title: "치료 계획 시작",
          description: "물리치료와 약물 치료 계획을 시작",
        },
        progressReview: {
          title: "경과 점검",
          description: "치료 진행 상황을 모니터링하기 위한 월간 검진",
        },
        biomarkerUpdate: {
          title: "바이오마커 업데이트",
          description: "염증 지표가 호전되고 있음",
        },
        medicalDocumentUpload: {
          title: "의료 문서 업로드",
          description: "전문의 의뢰서 보고서를 업로드",
        },
        medicationInteractionAlert: {
          title: "알림: 약물 상호작용",
          description: "현재 복용 중인 약물 간 잠재적 상호작용이 감지됨",
        },
        followUpAppointment: {
          title: "추적 진료 예약",
          description: "1차 진료 의사와의 분기별 검토",
        },
        newPrescription: {
          title: "새 처방",
          description: "업데이트된 약 처방",
        },
      },
    },
    biomarkers: {
      cardTitle: "환자 바이오마커",
      cardDescription: "시간에 따른 검사 결과와 바이오마커를 추적합니다.",
      viewOnlyTitle: "보기 전용 접근",
      viewOnlyDescription:
        "바이오마커는 읽기 전용입니다. 새 측정치를 추가할 수 없습니다.",
      empty: "이 환자의 바이오마커 기록이 없습니다.",
      recentReadings: "최근 측정",
      trends: "추세",
      trendsPanel: {
        empty: "아직 바이오마커 추세가 없습니다.",
        descriptionFallback: "설명이 없습니다.",
      },
      metrics: {
        trackedSingular: "추적 중인 바이오마커",
        trackedPlural: "추적 중인 바이오마커",
        flaggedSingular: "표시된 값",
        flaggedPlural: "표시된 값",
      },
      table: {
        empty: "표시할 측정치가 없습니다.",
        headers: {
          biomarker: "바이오마커",
          value: "값",
          referenceRange: "참고 범위",
          date: "날짜",
          status: "상태",
        },
        status: {
          outOfRange: "범위 밖",
          normal: "정상",
          notAssessed: "평가되지 않음",
          qualitative: "정성",
        },
        referenceRangeNa: "해당 없음",
      },
    },
    selfReports: {
      addReport: {
        trigger: "기록 추가",
        title: "자기 보고 항목 추가",
        description: "이 환자에 대한 새로운 자기 보고 항목을 기록합니다.",
        fieldLabels: {
          category: "카테고리",
          categoryPlaceholder: "카테고리 선택",
          symptom: "증상",
          symptomPlaceholder: "예: 가벼운 두통",
          notes: "메모(선택)",
          notesPlaceholder: "추가 정보",
          severity: "중증도",
          severityPlaceholder: "중증도 선택",
          recordedAt: "기록 날짜",
        },
        actions: {
          cancel: "취소",
          submit: "추가",
          submitting: "추가 중…",
        },
      },
      toasts: {
        success: "기록이 추가되었습니다",
        error: "기록을 추가하지 못했습니다",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "보기 전용 접근",
        description:
          "이 환자의 심층 검색은 읽기 전용입니다. 새 검색을 실행할 수 없습니다.",
      },
      cardTitle: "심층 문헌 검색",
      cardDescription: "환자 맞춤 인사이트를 위해 의학 문헌을 검색합니다.",
      actions: {
        newSearch: "새 검색",
      },
      history: {
        title: "검색 기록",
      },
      newSearch: {
        heading: "새 검색 시작",
      },
      messages: {
        manageRequired: "새 검색을 실행하려면 관리 권한이 필요합니다.",
        empty: "검색 기록이 없습니다. 새 검색을 시작해 보세요.",
        selectFromHistory: "기록에서 검색을 선택해 결과를 확인하세요.",
      },
      toasts: {
        started: "심층 검색을 시작했습니다",
        failed: "검색을 시작하지 못했습니다",
        permission: "검색을 실행하려면 관리 권한이 필요합니다",
      },
      errors: {
        "query-required": "질문(쿼리)이 필요합니다.",
        "start-failed": "검색 시작에 실패했습니다.",
      },
      failed: {
        title: "검색 실패",
        description: "검색 중 오류가 발생했습니다. 다시 시도해 주세요.",
      },
    },
    marketplace: {
      overview: {
        title: "R&D 기여 관리",
        descriptionTemplate:
          "{name}의 캠페인 초대, 동의 상태, 내보내기 기록을 확인하세요.",
        stats: {
          eligibleCampaigns: "적격 캠페인",
          eligibleHint: "코호트 필터 기준",
          activeConsents: "활성 동의",
          activeHint: "대기/철회 동의 제외",
          exportsRecorded: "기록된 내보내기",
          exportsHint: "대기 및 완료 포함",
        },
      },
      matches: {
        title: "코호트 매칭",
        description:
          "Polaris 자동화는 매일 밤 매칭을 새로 고칩니다. 이 목록을 사용하여 내보내기를 시작하기 전에 돌봄팀 상담을 안내하세요.",
        empty: "아직 코호트 매칭이 없습니다.",
        headers: {
          campaign: "캠페인",
          reason: "사유",
          matched: "매칭",
        },
        reasonFallback: "코호트 조건을 충족합니다",
      },
      campaigns: {
        title: "캠페인 초대",
        description:
          "동의는 환자 홈에서 전환합니다. 동의가 활성화된 경우 돌봄팀이 내보내기를 새로 실행할 수 있습니다.",
        empty: "이 환자에게 발급된 캠페인이 없습니다.",
        headers: {
          campaign: "캠페인",
          organization: "기관",
          consent: "동의",
          reward: "보상",
          updated: "업데이트",
          actions: "작업",
        },
        invitePending: "초대 진행 중",
        independent: "독립",
      },
      consentStatus: {
        pending: "대기",
        active: "활성",
        revoked: "철회",
      },
      exports: {
        title: "내보내기 로그",
        description: "캠페인별 익명 내보내기와 지급 상태를 추적합니다.",
        empty: "생성된 내보내기가 없습니다.",
        headers: {
          campaign: "캠페인",
          exported: "내보냄",
          sections: "섹션",
          records: "레코드",
          payment: "지급",
          reference: "참조",
          download: "다운로드",
        },
        paymentStatus: {
          pending: "대기",
          processing: "처리 중",
          paid: "지급 완료",
          failed: "실패",
        },
        copyReference: "지급 참조 복사",
        copied: "복사됨",
        download: "다운로드",
        expiresLabel: "{datetime} 만료",
        linkExpired: "링크 만료",
      },
      actions: {
        export: "내보내기 생성",
        exporting: "내보내는 중…",
      },
      toasts: {
        exportCreated: "내보내기를 생성했습니다",
        exportQueued:
          "내보내기 작업이 대기열에 추가되었습니다. 아래에서 완료 여부를 확인하세요.",
        exportQueuedWithCount:
          "전송을 위해 {count}건의 레코드를 대기열에 추가했습니다. 아래에서 완료 여부를 확인하세요.",
        exportFailed: "데이터 내보내기에 실패했습니다",
        referenceCopied: "참조를 복사했습니다",
        referenceCopyFailed: "참조를 복사할 수 없습니다",
        clipboardUnavailable: "클립보드 접근을 사용할 수 없습니다",
      },
      common: {
        na: "해당 없음",
        notAvailable: "이용 불가",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "문서 컨텍스트가 없습니다.",
        permission: "이 작업은 편집자만 수행할 수 있습니다.",
        "note-required": "메모는 비워둘 수 없습니다.",
        "note-failed": "메모를 추가할 수 없습니다.",
        "invalid-action": "잘못된 빠른 작업입니다.",
        "status-failed": "문서 상태를 업데이트할 수 없습니다.",
        "job-required": "작업 ID가 필요합니다.",
        "summary-review-failed": "요약 검토를 저장할 수 없습니다.",
        "unsupported-action": "지원되지 않는 작업입니다.",
      },
      success: {
        "note-added": "메모를 추가했습니다.",
        "status-ready": "문서를 준비 완료로 표시했습니다.",
        "status-flagged": "문서를 후속 조치로 표시했습니다.",
        "summary-reviewed": "요약 검토 완료",
      },
    },
    documents: {
      title: "문서 라이브러리",
      empty: "문서가 없습니다. 환자에게 업로드를 안내해 주세요.",
      goToWorkspace: "전체 문서 워크스페이스로 이동",
      untitled: "제목 없는 문서",
      mobileSummary: {
        text: "안전한 의료 기록 라이브러리입니다. AI가 업로드된 문서에서 핵심 데이터를 추출하고 자동으로 요약합니다.",
        nextStep: "최신 요약 확인",
      },
      header: {
        uploadedTemplate: "{relative} 업로드 · {type}",
      },
      metadata: {
        title: "메타데이터",
        type: "유형",
        source: "출처",
        priority: "우선순위",
        uploaded: "업로드",
        uncategorized: "미분류",
      },
      loading: "문서 인사이트를 불러오는 중…",
      summary: {
        title: "AI 요약",
        pending: "요약 대기 중입니다.",
        review: "요약 검토 완료로 표시",
        helper:
          "요약과 주요 내용의 검토만 기록합니다. 개별 임상 정보의 검증을 의미하지 않습니다.",
        reviewed: "요약 검토 완료",
        reviewedTemplate: "{team}이(가) {relative}에 검토",
        reviewedByTeam: "돌봄팀",
      },
      processing: {
        title: "처리 상태",
        jobStatus: "작업 상태",
        stage: "단계",
        queuedAt: "대기",
        completedAt: "완료",
        queued: "대기 중",
        inProgress: "처리 중",
        lastError: "마지막 오류: {error}",
      },
      notes: {
        title: "내부 메모",
        placeholder: "내부 메모 추가…",
        save: "메모 저장",
        empty: "메모가 없습니다.",
        authorTemplate: "작성자: {author}",
        supportAuthor: "돌봄팀",
      },
      footer: {
        openDetails: "전체 상세 열기",
        markReady: "준비 완료로 표시",
        flagFollowUp: "후속 조치 표시",
        readOnly:
          "문서를 확인할 수 있지만, AI 추출 승인 및 메타데이터 업데이트는 편집자만 가능합니다.",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "보기 전용 접근",
        description:
          "이 환자의 2차 소견은 읽기 전용입니다. 새 보고서를 생성할 수 없습니다.",
      },
      cardTitle: "AI 2차 소견",
      cardDescription:
        "환자의 가이드라인 해석 분석을 기반으로 생성된 AI 2차 소견 보고서를 확인하세요.",
      languageToggle: {
        legend: "표시 언어",
        modes: {
          patient: "환자 언어",
          my: "내 언어",
        },
        translating: "번역 중…",
        automatedNotice:
          "자동 번역됨 — 미검증. 결정을 내리기 전에 환자 언어로 된 원본 보고서와 비교하십시오.",
        errors: {
          translationFailed: "보고서를 번역할 수 없습니다. 다시 시도해 주세요.",
        },
      },
      toasts: {
        started: "2차 소견 보고서 생성을 시작했습니다",
        alreadyLatest: "최신 보고서가 이미 현재 입력 내용과 일치합니다.",
        failed: "보고서 생성에 실패했습니다",
      },
      errors: {
        server_config: "서버 설정 오류입니다. 다시 시도해 주세요.",
        unexpected_error: "예기치 않은 오류가 발생했습니다.",
        unknown_intent: "알 수 없는 요청입니다.",
        missing_guideline:
          "2차 소견을 요청하려면 진료 기록에서 원발 종양의 유형을 확인하세요.",
        missing_analysis_context: "분석 컨텍스트가 없습니다.",
      },
      messages: {
        noAnalyses:
          "가이드라인 해석 분석을 찾을 수 없습니다. 2차 소견을 요청하기 전에 먼저 가이드라인 해석 분석을 실행하세요.",
        manageRequired:
          "새 2차 소견 보고서를 생성하려면 관리 권한이 필요합니다.",
      },
      form: {
        analysisLabel: "가이드라인 해석 분석 선택",
        notAvailable: "해당 없음",
        questionLabel: "질문(선택)",
        questionPlaceholder: "2차 소견에 대한 구체적인 질문을 입력하세요…",
      },
      actions: {
        generate: "2차 소견 생성",
      },
      report: {
        title: "2차 소견 보고서",
        subtitleTemplate: "{guideline} 분석 기반",
        badge: "생성됨",
      },
    },
    access: {
      permission: {
        title: "내 권한 수준",
        labels: {
          limitedManage: "제한된 관리 권한",
          admin: "관리자",
          edit: "관리 가능",
          view: "보기 전용",
          none: "직접 접근 없음",
        },
        status: {
          fullAccess: "전체 접근",
          waiting: "초대 수락 대기",
        },
        request: {
          title: "문서나 작업을 관리해야 하나요?",
          description: "권한 상향을 요청하면 환자가 승인할 수 있습니다.",
          buttons: {
            default: "관리 권한 요청",
            requesting: "요청 중…",
            sent: "요청 전송됨",
          },
          success: "요청을 전송했습니다. 환자가 확인하도록 알림이 전송됩니다.",
          errorFallback: "요청을 전송할 수 없습니다.",
          errors: {
            "patient-id-required": "환자 ID가 필요합니다.",
            "only-caregiver": "돌봄팀 멤버만 관리 권한을 요청할 수 있습니다.",
            "relationship-not-found": "돌봄팀 관계를 찾을 수 없습니다.",
            "caregiver-not-active":
              "활성 돌봄팀 멤버만 관리 권한을 요청할 수 있습니다.",
            "already-has-manage-access": "이미 관리 권한이 있습니다.",
            "request-failed": "요청을 전송할 수 없습니다.",
            "unsupported-action": "지원되지 않는 작업입니다.",
          },
        },
      },
      caregivers: {
        title: "돌봄팀 액세스",
        empty: "현재 이 환자에게 연결된 돌봄팀 멤버가 없습니다.",
        pendingName: "대기 중인 지원 멤버",
        pendingEmail: "초대 수락 대기 중",
        acceptedAtTemplate: "{relative} 수락",
        invitedAtTemplate: "{relative} 초대",
      },
      audit: {
        title: "최근 활동",
        timeframeLabel: "기간",
        timeframePlaceholder: "기간",
        filterLabel: "필터",
        filterPlaceholder: "전체 활동",
        timeframes: {
          all: "전체",
          "24h": "최근 24시간",
          "7d": "최근 7일",
          "30d": "최근 30일",
        },
        filters: {
          all: "전체 활동",
        },
        empty: {
          none: "워크스페이스 활동이 아직 기록되지 않았습니다.",
          filtered: "필터와 일치하는 활동이 없습니다.",
        },
        actorFallback: "시스템",
        resourceIdLabel: "리소스 ID: {id}",
        actions: {
          showMore: "더 보기",
          showLess: "접기",
        },
        roles: {
          admin: "관리자",
          patient: "환자",
          supportTeam: "보호자",
          unknown: "알 수 없음",
        },
        resourceTypes: {
          patient_workspace: "환자 워크스페이스",
          document: "문서",
          message: "메시지",
          message_thread: "메시지 스레드",
          task: "작업",
          caregiver_access: "보호자 접근 권한",
          audit_log: "감사 로그",
          data_campaign: "데이터 캠페인",
          credits: "크레딧",
        },
      },
      relationshipStatus: {
        accepted: "활성",
        pending: "대기",
        revoked: "철회",
        unknown: "알 수 없음",
      },
      relativeFallback: "최근",
    },
    summary: {
      overview: {
        label: "환자 개요",
        diagnosisLabel: "주 진단: {diagnosis}",
        buttons: {
          documents: "문서",
          tasks: "작업",
          messages: "메시지",
        },
      },
      clinicalSummary: {
        title: "임상 요약",
        regenerate: "다시 생성",
        regeneratingToast: "임상 요약을 다시 생성 중…",
        generating: "생성 중…",
        delayed: "지연됨—자동으로 다시 시도 중…",
        failed: "임상 요약을 생성할 수 없습니다.",
        queueFailed: "임상 요약 작업을 대기열에 추가할 수 없습니다.",
        regenerateFailed: "임상 요약을 다시 생성할 수 없습니다.",
        empty: "임상 요약이 아직 제공되지 않습니다.",
        noSnapshot: "환자 스냅샷 컨텍스트를 사용할 수 없습니다.",
      },
      insights: {
        guideline: {
          title: "가이드라인 해석 인사이트",
          empty:
            "이 환자에 대한 가이드라인 해석 분석이 아직 생성되지 않았습니다.",
          cta: "가이드라인 해석 보기",
        },
        secondOpinion: {
          title: "2차 소견",
          empty: "이 환자에 대해 생성된 2차 소견 보고서가 아직 없습니다.",
          cta: "보고서 확인",
        },
      },
      documents: {
        title: "최근 문서",
        empty: "아직 업로드된 문서가 없습니다.",
        metaTemplate: "{status} • {relative}",
        viewAll: "모든 문서 보기",
      },
      tasks: {
        title: "열려 있는 작업",
        empty: "열려 있는 지원 작업이 없습니다.",
        dueTemplate: "{relative} 마감",
        noDueDate: "마감일 없음",
        viewAll: "모든 작업 검토",
        openMessages: "메시지 열기",
      },
      messages: {
        title: "메시지",
        unreadTemplate:
          "응답을 기다리는 읽지 않은 메시지{suffix}가 {count}건 있습니다.",
        unreadSuffixPlural: "",
        caughtUp: "모두 확인 완료 — 미확인 메시지가 없습니다.",
        recentEmpty: "아직 대화가 없습니다. 메시지 탭에서 스레드를 시작하세요.",
        viewAll: "모든 메시지 보기",
      },
      insightCard: {
        updatedTemplate: "{relative} 업데이트",
        noActivity: "활동 없음",
      },
      relativeFallbacks: {
        unknown: "알 수 없음",
        recently: "최근",
      },
    },
    trials: {
      viewOnlyTitle: "보기 전용 권한",
      viewOnlyDescription:
        "이 환자의 임상시험에 대한 읽기 전용 권한이 있습니다. 새 매칭을 실행할 수 없습니다.",
      cardTitle: "임상시험 매칭",
      toasts: {
        started: "임상시험 매칭을 시작했습니다",
        failed: "매칭 시작에 실패했습니다",
      },
      status: {
        running: "매칭 진행 중",
        lastRun: "마지막 매칭 실행",
        completedTemplate: "{distance} 완료",
        failed: "마지막 시도가 실패했습니다",
        processing: "임상시험 처리 중…",
      },
      matches: {
        none: "아직 찾은 임상시험이 없습니다.",
        singular: "마지막 실행에서 1건의 임상시험을 저장했습니다.",
        plural: "마지막 실행에서 {count}건의 임상시험을 저장했습니다.",
      },
      assessment: {
        label: "평가 깊이",
        optionTemplate: "상위 {count}개 임상시험{s}",
        description: "처음 {limit}개의 임상시험을 심층 검토합니다.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "모든 암 여정에 더 차분한 동반자.",
          subtitle:
            "Polaris는 기록을 모으고, 주의가 필요한 부분을 강조하며, 지원 팀을 한 방향으로 맞춰 결정이 급하지 않고 근거 있게 이루어지도록 돕습니다.",
          primaryCta: {
            label: "로그인",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "여정 살펴보기",
            to: "#journey",
          },
          reassurance:
            "환자가 제어하는 접근 권한 • 출처가 연결된 워크플로 • 의료진 검토 권장",
        },
        promises: [
          {
            title: "모든 문서를 이해하세요",
            body: "쉬운 언어로 된 인사이트와 임상적 맥락을 통해 퇴원 요약, 병리 보고서, 검사 결과를 바로 실행할 수 있는 다음 단계로 바꿉니다.",
          },
          {
            title: "함께 한발 앞서가세요",
            body: "다가오는 예약, 할 일, 바이오마커 변화를 한눈에 보고, 당신을 돕는 사람들과 브리핑을 공유하세요.",
          },
          {
            title: "자신 있게 질문하세요",
            body: "Polaris 어시스턴트가 결과를 설명하고 대화 포인트를 작성해 주며, 팀이 나눈 내용을 기억해 다시 처음부터 시작하지 않아도 됩니다.",
          },
        ],
        journey: {
          heading: "Polaris가 함께 걷는 방법",
          lead: "첫 업로드부터 모든 후속 방문까지, 불필요한 소음을 줄여 숨 쉴 여유를 드립니다.",
          steps: [
            {
              stage: "01",
              title: "모으고 정리하기",
              description:
                "이메일의 PDF, 스캔, 스냅샷을 업로드하세요. Polaris는 원본을 안전하게 보관하고 구조화된 기록을 자동으로 만듭니다.",
              helper:
                "이미 가지고 있는 것만 가져오면 됩니다—수동 입력은 필요 없습니다.",
            },
            {
              stage: "02",
              title: "중요한 것만 보기",
              description:
                "핵심 검사 수치, 치료 이정표, AI 요약을 나란히 보여줘 최신 상태를 항상 알 수 있습니다.",
              helper:
                "타임라인, 바이오마커 추세, 문서가 당신과 의료팀을 위해 동기화됩니다.",
            },
            {
              stage: "03",
              title: "진료 준비하기",
              description:
                "질문 목록, 공유할 변화, NCCN 기준 가이드를 포함한 진료 브리핑을 생성합니다.",
              helper:
                "브리핑을 다운로드하거나 진료에 동행하는 사람과 안전하게 공유할 수 있습니다.",
            },
            {
              stage: "04",
              title: "함께 공유하고 결정하기",
              description:
                "통제된 워크스페이스로 지원 팀을 초대하거나, 조건에 맞게 익명화 데이터를 연구에 기여할 수 있습니다.",
              helper:
                "누가 무엇을 보는지는 당신이 선택합니다—동의는 세분화되고, 철회 가능하며, 기록됩니다.",
            },
          ],
        },
        careNetwork: {
          heading: "당신의 팀을 위한 지원도",
          lead: "암은 한 사람에게만 일어나는 일이 아닙니다. Polaris는 더 많은 일을 만들지 않으면서 모두를 같은 방향으로 맞춥니다.",
          points: [
            {
              title: "공유 브리핑",
              body: "가족이나 친구에게 맞춘 요약을 보내, 모두가 정보를 갖춘 상태로 함께 도울 수 있게 합니다.",
            },
            {
              title: "비공개 노트",
              body: "느낌을 기록하고 질문을 추가하거나 의사의 조언을 남기세요—지원 팀은 당신이 공유한 내용만 볼 수 있습니다.",
            },
            {
              title: "응급 상황 시 명확한 정보",
              body: "응급 방문이나 새로운 전문의 진료를 위해 1페이지 치료 개요를 인쇄하거나 내보내세요.",
            },
          ],
          note: "언제든 환자 모드와 지원 팀 모드를 전환할 수 있습니다. Polaris는 역할에 맞게 언어, 제안, 알림을 조정합니다.",
        },
        metrics: [
          {
            label: "진료 전 절약된 시간(분)",
            value: "36",
          },
          {
            label: "쉬운 언어로 번역된 문서",
            value: "1,200+",
          },
          {
            label: "Polaris 워크스페이스에 초대된 지원 팀 구성원",
            value: "900+",
          },
        ],
        trust: {
          heading: "신뢰를 얻기 위해 설계",
          lead: "현대적인 AI와 임상 안전장치를 결합해, 인사이트가 어디에서 왔는지 항상 알 수 있도록 합니다.",
          badges: [
            {
              label: "데이터는 당신의 것",
              body: "명확한 동의 제어가 있는 환자 소유 저장소로, 저장/전송 모두 암호화됩니다.",
            },
            {
              label: "설명 가능한 AI",
              body: "모든 추천은 근거 문서, NCCN 가이드, 또는 시험 기준을 인용합니다.",
            },
            {
              label: "전문가 기준에 부합",
              body: "종양학 전문가와 함께 개발하고 NCCN 기준에 맞춰, 대화가 근거 중심으로 유지되도록 합니다.",
            },
          ],
        },
        dataTransparency: {
          heading: "당신의 데이터는 당신의 통제하에",
          description:
            "Polaris는 정보가 어떻게 사용되는지 정확히 볼 수 있고, 언제든 마음을 바꿀 수 있도록 설계했습니다.",
          points: [
            {
              title: "동의 관리 대시보드",
              body: "모든 연구 요청을 검토하고, 즉시 접근을 철회하며, 결제 상태를 실시간으로 확인하세요.",
            },
            {
              title: "감사 가능한 기록",
              body: "문서 다운로드, AI 실행, 지원 팀 공유가 모두 기록되어 나중에 확인하거나 내보낼 수 있습니다.",
            },
            {
              title: "투명한 AI 비용",
              body: "토큰 사용량과 처리 세부 정보를 제공해 자동화의 도움과 비용을 이해할 수 있게 합니다.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris는 파일로 가득한 폴더를 제 치료의 명확한 이야기로 바꿔 주었습니다. 저와 제 여동생은 이제 매 진료에 들어갈 때 준비가 되었다고 느낍니다.",
          attribution: "Maya & Lina, 2기 유방암 여정을 함께",
        },
        outro: {
          heading: "다음이 무엇이든, 더 차분하게 맞이할 준비가 되셨나요?",
          body: "안전한 워크스페이스를 만들고, 당신을 돕는 사람들을 초대하고, 정리는 Polaris에게 맡기세요.",
          primaryCta: {
            label: "계정 만들기",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "로그인",
            to: "/auth/sign-in",
          },
          note: "결제는 필요 없습니다. 이미 가지고 있는 기록을 가져오세요—그 자리에서 시작합니다.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "오늘의 Polaris 개요",
        todaysBriefLead:
          "문서, 예약, 건강 신호에 대한 최신 정보입니다. 필요한 만큼만 가져가고 언제든 다시 돌아오세요.",
        assistantTagline:
          "Polaris 어시스턴트는 문서를 요약하고 검사 변화를 설명하며 다음 진료를 위한 대화 포인트를 작성할 수 있습니다.",
        metricLabels: {
          pendingDocuments: "검토 대기 항목",
          upcomingEvents: "예정된 예약",
          assistantStatus: "가이드라인 분석 상태",
          totalDocuments: "정리된 문서",
          careTeam: "케어 서클 구성원",
          biomarkers: "추적 중인 건강 신호",
          assistantResponses: "이번 주 AI 답변",
        },
        aiSummaryCallToActions: [
          "최근 문서 검토",
          "건강 신호 확인",
          "현재 느낌 기록",
        ],
        encouragement:
          "진전은 직선이 아닙니다. Polaris가 정리를 맡아, 필요할 때 충분히 쉬는 데 집중할 수 있습니다.",
      },
      reminderContent: {
        title: "부드럽게 페이스 유지하기",
        description:
          "당신에게 맞는 주기와 채널을 설정하세요—이메일 요약, SMS 알림, 또는 앱 내 체크인.",
        cadenceLabels: {
          daily: "매일 체크인",
          weekly: "주간 요약",
          monthly: "월간 개요",
        },
        channelDescriptions: {
          email:
            "이메일 알림은 새 문서, 다가오는 예약, 검사 하이라이트를 모아 전달합니다.",
          sms: "SMS 알림은 컴퓨터에서 멀리 있을 때도 부드럽게 도착합니다.",
          push: "푸시 알림은 웹 앱에 로그인해 있을 때 표시됩니다.",
        },
        previewHeading: "샘플 알림",
        previewBody:
          "좋은 아침입니다! 새로운 검사 결과 1건이 검토 준비되었습니다. 내일 오후 2:30: North Clinic에서 종양과 추적 진료. 탭하여 Polaris에서 문서를 여세요.",
      },
    },
  },
  dashboard: {
    title: "홈",
    uploadDocument: "기록 업로드",
    reviewTimeline: "타임라인 보기",
    inviteSupportTeam: "사람 초대",
    getSecondOpinion: "세컨드 오피니언",
    greeting: "안녕하세요, {preferredName}님!",
    greetingFallback: "안녕하세요!",
    header: {
      assistant: {
        ready: "AI 어시스턴트 준비됨",
        inactive: "AI 어시스턴트 비활성",
        lastSessionTemplate: "마지막 세션 {timestamp}",
        promptsTemplate: "질문 {count}",
        promptsThisWeekLabel: "이번 주 질문",
        repliesTemplate: "답변 {count}",
      },
      careCircle: {
        label: "케어 서클",
        membersSingular: "케어 서클 {count}명",
        membersPlural: "케어 서클 {count}명",
      },
      quickActions: "빠른 작업",
    },
    sidebar: {
      patientHub: "환자 허브",
      carePlanVersionTemplate: "케어 플랜 v{version}",
      items: {
        overview: "홈",
        supportTeam: "케어 서클",
        documents: "내 기록",
        selfReports: "증상 메모",
        todos: "할 일",
        messages: "메시지",
        timeline: "타임라인",
        biomarkers: "검사 결과",
        guidelines: "케어 가이드",
        deepSearch: "연구",
        molecularTumorBoard: "유전체 보고서 도움",
        trials: "임상시험",
        assistant: "어시스턴트",
        marketplace: "연구 기여",
        explore: "도구",
      },
    },
    bottomNav: {
      ariaLabel: "모바일 하단 내비게이션",
      items: {
        home: "홈",
        assistant: "어시스턴트",
        documents: "기록",
        todos: "할 일",
        timeline: "타임라인",
        explore: "도구",
        messages: "메시지",
        patients: "환자",
        more: "더보기",
      },
    },
    explore: {
      breadcrumb: "도구",
      pageTitle: "도구 둘러보기",
      pageDescription: "더 자세히 보고 싶을 때 사용할 수 있는 추가 도구입니다.",
      hisExport: "EMR용 임상 입력",
      hisExportDescription:
        "HIS/EMR에 사용하기 전 면허가 있는 의료진의 검토를 위한 출처 기반 임상 초안을 생성합니다.",
      hisExportRequiresGuideline:
        "이 기능을 사용하려면 먼저 가이드라인 분석을 실행해 주세요.",
      hisExportUnavailable:
        "출처 검증과 면허가 있는 의료진의 검토 제어가 마련될 때까지 사용할 수 없습니다.",
      hisExportGuidelineDate: "{date}의 가이드라인 분석 기준",
      patientEducation: "환자 교육 보고서",
      patientEducationDescription:
        "환자가 집에 가져갈 수 있는 쉬운 설명의 보고서를 생성합니다.",
      proFeatureCost: "{credits} 크레딧",
      hisExportFields: {
        diagnosis: "진단",
        staging: "병기",
        treatmentPlan: "치료 계획",
        medications: "약물",
        biomarkers: "바이오마커",
        narrative: "서술",
      },
      copyToClipboard: "클립보드에 복사",
      copiedToClipboard: "복사됨!",
      downloadPdf: "PDF 다운로드",
      openTool: "열기",
      runAll: {
        title: "모든 분석 실행",
        description:
          "가이드라인, 세컨드 오피니언, 임상 시험, 유전자 분석을 한꺼번에 시작합니다.",
        button: "모두 실행",
        running: "시작 중...",
        earlierSnapshot:
          "이 결과는 이전 환자 스냅샷을 기준으로 합니다. 최신 기록을 포함하려면 새 분석을 시작하세요.",
        noGuidelineNotice:
          "이 환자 스냅샷에 지원되는 가이드라인을 찾지 못했습니다.",
        statuses: {
          notApplicable: "해당 없음",
          guidelineUnavailable: "사용 불가 — 지원되는 가이드라인이 필요합니다",
        },
        secondOpinionErrors: {
          incomplete: "보고서가 완료되기 전에 종료되어 게시되지 않았습니다.",
          missingSections: "보고서에 필수 섹션이 없어 게시되지 않았습니다.",
          diagnosticReview: "진단 검토를 안전하게 검증할 수 없었습니다.",
          treatmentReview: "치료 검토를 안전하게 검증할 수 없었습니다.",
          actionSections: "조치 섹션을 안전하게 검증할 수 없었습니다.",
          invalid: "보고서를 안전하게 검증할 수 없었습니다.",
          retry: "다시 시도",
        },
        conditionTieDescription:
          "기록에 가능한 원발 진단이 여러 개 있습니다. 분석을 실행하기 전에 의료진이 확인한 진단을 선택하세요.",
        verificationReminder: {
          title: "추출된 정보를 확인하세요",
          description:
            "AI가 추출한 정보는 불완전하거나 부정확할 수 있습니다. 이 분석을 사용하기 전에 원본 기록과 비교하세요.",
        },
        toasts: {
          started: "분석이 진행 중입니다.",
          partialFailureTemplate:
            "일부 문제가 발생하여 시작되었습니다. 시작 실패: {tools}.",
          allFailedTemplate: "분석을 시작할 수 없습니다. 시작 실패: {tools}.",
          noRecommendations:
            "아직 가이드라인 권장 사항이 준비되지 않았습니다. 다시 시도해 주세요.",
          paymentRequired: "모든 분석을 실행하기 위한 크레딧이 부족합니다.",
          failed: "지금은 모든 분석을 실행할 수 없습니다.",
        },
      },
      tools: {
        guidelines: {
          description:
            "기록을 진료 가이드와 비교하고, 의사에게 물어볼 질문을 얻어보세요.",
        },
        secondOpinion: {
          description: "의사와 상의할 내용을 정리해 주는 구조화된 리뷰입니다.",
        },
        deepSearch: {
          description: "출처와 함께 의학 연구를 검색하고 요약합니다.",
        },
        trials: {
          description: "진단과 병력에 맞을 수 있는 임상시험을 찾아보세요.",
        },
        molecularTumorBoard: {
          description:
            "유전체·병리 보고서를 더 쉬운 말로 이해할 수 있게 도와줍니다.",
        },
        selfReports: {
          description: "증상, 부작용, 몸 상태를 시간에 따라 기록하세요.",
        },
        messages: {
          description: "케어 서클과 안전하게 메시지를 주고받습니다.",
        },
        marketplace: {
          description: "동의하에 연구 프로그램에 데이터를 기여할 수 있습니다.",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "지원 팀",
      recentPatients: "최근 환자",
      supportHub: "지원 허브",
      proxyPatients: "대리 환자",
      proxyPatientsCountTemplate: "대리 환자 ({count})",
      patientsCountTemplate: "내가 지원하는 사람 ({count})",
      items: {
        overview: "홈",
        myPatients: "내가 지원하는 사람",
        todos: "할 일",
        messages: "메시지",
      },
      roleCard: {
        title: "지원 역할",
        description:
          "각 사용자가 부여한 접근 권한에 따라 공유된 건강 기록을 확인하고 안전하게 메시지를 주고받을 수 있습니다.",
      },
    },
    access: {
      audit: {
        title: "최근 활동",
        timeframeLabel: "기간",
        timeframePlaceholder: "기간",
        filterLabel: "필터",
        filterPlaceholder: "모든 활동",
        timeframes: {
          all: "전체 기간",
          "24h": "최근 24시간",
          "7d": "최근 7일",
          "30d": "최근 30일",
        },
        filters: {
          all: "모든 활동",
        },
        empty: {
          none: "아직 워크스페이스 활동이 기록되지 않았습니다.",
          filtered: "필터 조건에 맞는 활동이 없습니다.",
        },
        actorFallback: "시스템",
        actions: {
          showMore: "더 보기",
          showLess: "접기",
        },
        roles: {
          admin: "관리자",
          patient: "환자",
          supportTeam: "보호자",
          unknown: "알 수 없음",
        },
        resourceTypes: {
          patient_workspace: "환자 워크스페이스",
          document: "문서",
          message: "메시지",
          message_thread: "메시지 스레드",
          task: "작업",
          caregiver_access: "보호자 접근 권한",
          audit_log: "감사 로그",
          data_campaign: "데이터 캠페인",
          credits: "크레딧",
        },
      },
      relativeFallback: "최근",
    },
    overview: {
      title: "홈",
      breadcrumb: "홈",
      welcomeBack: "환영합니다",
      healthSummary: "현재 건강 요약입니다.",
      mobileSummary: {
        withFlaggedBiomarkers:
          "검사 결과 확인이 필요합니다: 주의 항목 {count}건.",
        withTasks: "검토해야 할 미처리 작업이 {count}개 있습니다.",
        withDocuments: "최신 기록을 처리 중입니다.",
        allClear: "문제가 없어 보입니다. 타임라인에서 업데이트를 확인하세요.",
        nextStep: "자세히 보기",
      },
      nextSteps: {
        firstTimeTitle: "여기서 시작하세요",
        firstTimeDescription:
          "첫 기록을 업로드하면 핵심 정보를 정리해 드립니다.",
        title: "다음 단계",
        description:
          "더 정리된 느낌을 받는 데 도움이 되는 짧은 체크리스트입니다.",
        allSetTitle: "설정 완료",
        allSetDescription: "다음에 하고 싶은 일을 선택하세요.",
        progressTemplate: "{total}개 중 {completed}개 완료",
        addTask: "할 일 추가",
        steps: {
          upload: "기록 업로드",
          reviewProcessed: "처리된 기록 내용을 기다렸다가 검토하기",
          invite: "케어 서클에 구성원 초대하기",
          tasksOrNotes: "할 일 또는 증상 메모 추가",
        },
      },
      pendingReviews: "다가오는 작업",
      document: "문서",
      documents: "문서",
      upcomingEvents: "예정된 일정",
      none: "없음",
      assistantStatus: "가이드라인 해석 분석 상태",
      ready: "준비 완료",
      wakingUp: "준비 중",
      totalDocuments: "총 문서",
      timelineEventsTracked: "타임라인 이벤트",
      biomarkersTracked: "추적 중인 바이오마커",
      selfReportsThisWeek: "이번 주 기록",
      latestDocuments: "최근 문서",
      latestDocumentsDescription: "가장 최근에 추가된 기록과 그 상태입니다.",
      buildYourHealthRecord: "건강 기록 시작하기",
      buildYourHealthRecordDescription:
        "첫 번째 기록을 업로드하여 시작해 보세요. Polaris가 이를 정리하고 요약 및 타임라인 항목을 자동으로 생성해 드립니다.",
      uploadDocumentAction: "기록 업로드",
      autoExtractTip:
        "Polaris는 진단명, 약물, 바이오마커를 자동으로 추출하여 몇 초 만에 허브 전체에 표시합니다.",
      untitledDocument: "제목 없는 문서",
      uploaded: "업로드됨",
      recentTimelineEvents: "최근 타임라인 이벤트",
      recentTimelineEventsDescription:
        "건강 여정의 주요 마일스톤과 활동입니다.",
      timelineStartsHere: "건강 타임라인이 여기서 시작됩니다",
      timelineStartsHereDescription:
        "문서를 추가하면 주요 마일스톤이 자동으로 나타납니다. 진료 예약이나 치료 같은 일정을 직접 추가할 수도 있습니다.",
      openTimeline: "타임라인 열기",
      visitBrief: "진료 요약이 필요하신가요?",
      visitBriefDescription:
        "타임라인 항목을 추가하여 다음 진료를 위한 인쇄 가능한 요약본을 생성해 보세요.",
      createTimelineEntry: "타임라인 항목 생성",
      biomarkerHighlights: "검사 하이라이트",
      biomarkerHighlightsDescription: "최신 검사 결과와 AI 분석 내용입니다.",
      trackedBiomarker: "추적 중인 바이오마커",
      trackedBiomarkers: "추적 중인 바이오마커",
      flaggedValue: "주의 필요 값",
      flaggedValues: "주의 필요 값",
      trackFirstBiomarker: "첫 번째 검사 결과 추적하기",
      trackFirstBiomarkerDescription:
        "지금 기록을 추가하면 이곳에 검사 결과가 자동으로 채워집니다. 아직 차트에 없는 항목을 기록하려면 직접 수치를 입력하세요.",
      logBiomarker: "검사 결과 기록하기",
      baselineLabsTip:
        "지난 90일간의 기본 검사 결과를 가져오세요—Polaris가 정상 범위를 벗어난 수치를 즉시 강조 표시해 드립니다.",
      observed: "측정값",
      range: "정상 범위",
      selfReportedNotes: "증상 메모",
      selfReportedNotesDescription: "최근 기록한 증상과 메모입니다.",
      entryLogged: "기록됨",
      entriesLogged: "기록됨",
      categoryTracked: "추적 카테고리",
      categoriesTracked: "추적 카테고리",
      highSeverityNote: "심각도 높음",
      highSeverityNotes: "심각도 높음",
      captureHowYouFeel: "오늘의 상태 기록하기",
      captureHowYouFeelDescription:
        "매일 작성하는 짧은 메모는 케어 팀이 치료 효과를 파악하는 데 도움이 됩니다. 증상, 기분 또는 약물 반응부터 기록해 보세요.",
      addSelfReport: "기록 추가",
      sharingPatternTip:
        "돌봄팀과 변화 패턴을 공유하시나요? 메모에 태그를 달아 브리핑에서 업데이트를 확인할 수 있게 하세요.",
      symptom: "증상:",
      unableToLoadDashboard: "홈을 불러올 수 없습니다",
      unableToLoadDashboardDescription:
        "새로고침하거나 잠시 후 다시 시도해 주세요.",
      workflowIllustrations: {
        title: "당신의 Polaris 여정",
        description:
          "세 단계로 원시 의료 기록을 구조화된 타임라인, 바이오마커 홈, 명확한 임상 가이드로 전환하세요.",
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
            title: "가이드라인 검토",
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
              highlights: ["진료 브리핑", "전문의 질문"],
            },
            deepSearch: {
              title: "심층 검색 작업공간",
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
              highlights: ["적격성 필터", "원클릭 후속 조치"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "돌봄팀 홈",
      metaTitle: "돌봄팀 홈",
      nameFallback: "돌봄팀 멤버",
      breadcrumb: "홈",
      goToQueue: "대기열로 이동",
      myPatients: "내 환자",
      welcomeBack: "환영합니다, {name}님!",
      supportingPatient: "{count}명의 환자를 지원하고 있습니다.",
      supportingPatients: "{count}명의 환자를 지원하고 있습니다.",
      description:
        "초대를 관리하고 업데이트를 확인하며 안전하게 소통할 수 있는 공간입니다.",
      professionalMembership: {
        title: "멤버십",
        enabledBadge: "전문가",
        disabledBadge: "표준",
        enabledDescription:
          "전문가 멤버십이 활성화되어 있습니다. 이 대시보드에서 HIS/EMR 임상 입력 생성기와 환자 교육 도구를 사용할 수 있습니다.",
        disabledDescription:
          "이 계정에서는 아직 전문가 멤버십이 활성화되어 있지 않습니다.",
      },
      uploadLinks: {
        title: "환자 업로드 링크",
        description:
          "이 환자가 로그인 없이 기록을 업로드할 수 있도록 일회용 링크를 공유하세요. 링크는 24시간 이내에 만료됩니다.",
        createButton: "업로드 링크 생성",
        creating: "생성 중…",
        activeBadge: "활성",
        revokedBadge: "사용 불가",
        copyButton: "링크 복사",
        revokeButton: "링크 무효화",
        revoking: "무효화 중…",
        empty: "이 환자를 위해 생성된 업로드 링크가 없습니다.",
        activeDescription:
          "이 URL이 있는 사람은 누구나 링크가 만료되기 전에 관리 대상 환자를 위한 기록을 1회 업로드하여 제출할 수 있습니다.",
        revokedDescription:
          "이 링크는 만료되었거나, 이미 사용되었거나, 무효화되었습니다. 업로드가 다시 필요할 때 새 링크를 생성하세요.",
        agreementAcceptedTemplate: "동의 수락일: {date}",
        lastUsedTemplate: "마지막 사용일: {date}",
        neverUsed: "아직 사용되지 않음",
        toasts: {
          created: "업로드 링크가 준비되었습니다.",
          revoked: "업로드 링크가 무효화되었습니다.",
          copied: "업로드 링크가 복사되었습니다.",
          copyFailed:
            "링크를 복사하지 못했습니다. 직접 선택하여 복사해 주세요.",
          failed: "업로드 링크 작업에 실패했습니다.",
        },
      },
      professionalTools: {
        title: "전문가 도구",
        badge: "전문가",
        description:
          "대시보드에서 대리 환자용 임상의 보고서를 바로 실행할 수 있습니다.",
        hisExportTitle: "HIS/EMR 임상 입력 생성기",
        hisExportDescription:
          "의료 시스템에 적합한 구조화된 임상 입력과 서술형 노트를 생성합니다.",
        patientEducationTitle: "환자 교육 보고서",
        patientEducationDescription:
          "환자와 가족을 위한 쉬운 언어의 교육 자료를 작성합니다.",
        launchTitle: "대리 환자용으로 실행",
        launchLabel: "{name} 도구 열기",
        patientNameFallback: "대리 환자",
        noProxyPatients:
          "대리 환자를 생성하면 환자별 워크스페이스에서 이 도구를 사용할 수 있습니다.",
      },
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
      readyToSupportDescription:
        "환자가 케어 팀 참여 초대를 수락하면 여기에 표시됩니다.",
      pendingInvitationsCount: "대기 중인 초대 ({count})",
      acceptInvitations:
        "이 초대를 수락하여 환자의 건강 여정에 함께 협력해 보세요.",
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
      priorityInbox: {
        title: "우선순위 인박스",
        description: "즉각적인 주의가 필요한 긴급 항목입니다.",
        viewAll: "전체 대기열 보기",
      },
      upcomingTasks: {
        title: "예정된 작업",
        description: "환자를 위해 예약된 작업 및 마감일입니다.",
        empty: "예정된 작업이 없습니다.",
        dueToday: "오늘 마감",
        overdueLabel: "지연된 작업",
      },
      quickActions: {
        openQueue: "대기열 열기",
        newMessage: "새 메시지",
        viewPatients: "환자 보기",
      },
      creditsCard: {
        title: "크레딧",
        unavailable: "크레딧을 사용할 수 없습니다",
        cta: "크레딧 구매",
        analysesRemaining: {
          singular: "분석 남음",
          pluralTemplate: "분석 남음",
        },
        balance: "잔액",
        freeTrial: "무료 체험",
        used: "사용됨",
        freeTrialProgress: "{total}개 무료 크레딧 중 {remaining}개 남음",
      },
      proxy: {
        sectionTitle: "대리 환자",
        createButton: "대리 환자 생성",
        createTitle: "대리 환자 생성",
        createDescription: "귀하가 대신 관리하는 환자 계정을 만듭니다.",
        creating: "생성 중…",
        nameLabel: "성함",
        dateOfBirthLabel: "생년월일",
        primaryDiagnosisLabel: "주요 진단",
        diagnosisStageLabel: "진단 단계",
        namePlaceholder: "성함",
        diagnosisPlaceholder: "예: 유방암",
        stagePlaceholder: "예: II기",
        emptyState:
          "대리 환자가 아직 없습니다. 환자의 기록을 대신 관리하려면 계정을 생성하세요.",
        managingBanner: "{patientName} 환자 대리 관리 중",
        scopeDescription:
          "기록, 작업 및 승인된 워크플로를 사용할 수 있습니다. 메시지와 연구 동의는 사용할 수 없습니다.",
        backToOverview: "개요로 돌아가기",
        deleteConfirm:
          "이 대리 환자를 삭제하시겠습니까? 해당 데이터에 더 이상 액세스할 수 없습니다.",
        deleteButton: "대리 환자 삭제",
        settings: "대시보드 열기",
        settingsTitle: "환자 설정",
        maxReached: "대리 환자 최대 인원({max}명)에 도달했습니다.",
      },
      recentActivity: "최근 활동",
    },
    billing: {
      breadcrumb: "청구",
      pageTitle: "청구 및 크레딧",
      pageDescription: "크레딧을 관리하고 거래 내역을 확인하세요",
      stripeProduct: {
        name: "분석 크레딧",
        descriptionTemplate:
          "AI 기반 분석 서비스용 크레딧입니다. {creditsPerAnalysis} 크레딧 = 1회 분석.",
      },
      apiErrors: {
        paymentNotConfigured: "결제 처리가 설정되어 있지 않습니다",
        invalidJsonBody: "잘못된 JSON 본문",
        invalidCreditsTemplate: "크레딧은 {minCredits} 이상인 정수여야 합니다",
        checkoutFailed: "결제 생성에 실패했습니다",
      },
      balance: {
        title: "크레딧 잔액",
        subtitle: "AI 기반 분석 실행에 크레딧을 사용합니다",
        availableLabel: "사용 가능한 크레딧",
        readyToUseTemplate: {
          singular: "사용 가능한 크레딧 1개",
          pluralTemplate: "사용 가능한 크레딧 {count}개",
        },
        reservedSuffixTemplate: " (진행 중인 작업에 {count}개 예약됨)",
        freeTrialRunsTemplate: {
          singular: "무료 체험 1회 남음",
          pluralTemplate: "무료 체험 {count}회 남음",
        },
        freeTrialCreditsTemplate: {
          singular: "무료 체험 크레딧 1개 사용 가능",
          pluralTemplate: "무료 체험 크레딧 {count}개 사용 가능",
        },
        lifetimePurchased: "총 구매",
        lifetimeUsed: "총 사용",
        purchaseCta: "크레딧 구매",
        compactLabel: {
          singular: "1 크레딧",
          pluralTemplate: "{count} 크레딧",
        },
        freeTrialBadge: {
          singular: "무료 1회",
          pluralTemplate: "무료 {count}회",
        },
        creditDeductedToastTitle: "크레딧 사용됨",
        creditDeductedToastMessage: {
          singular: "크레딧 1개가 차감되었습니다",
          pluralTemplate: "크레딧 {count}개가 차감되었습니다",
        },
      },
      paymentRequired: {
        titles: {
          expired: "무료 체험이 종료되었습니다",
          insufficient: "크레딧이 필요합니다",
        },
        descriptions: {
          expired:
            "무료 체험 크레딧을 모두 사용했습니다. {serviceName}을(를) 계속 사용하려면 크레딧을 구매하세요.",
          insufficient:
            "{serviceName}을(를) 실행할 크레딧이 부족합니다. 분석 1회당 {credits} 크레딧이 필요합니다.",
        },
        serviceNameFallback: "이 서비스",
        balanceLabel: {
          singular: "사용 가능: 1 크레딧",
          pluralTemplate: "사용 가능: {count} 크레딧",
        },
        freeTrialRunsLabel: {
          singular: "무료 1회 남음",
          pluralTemplate: "무료 {count}회 남음",
        },
        freeTrialCreditsLabel: {
          singular: "무료 체험 크레딧 1개",
          pluralTemplate: "무료 체험 크레딧 {count}개",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "크레딧 구매",
          viewBilling: "청구 보기",
        },
        banner: {
          title: "분석을 실행하려면 크레딧이 필요합니다",
          purchase: "구매",
        },
      },
      purchaseDialog: {
        title: "크레딧 구매",
        descriptionTemplate:
          "{creditsPerAnalysis} 크레딧 = 1회 분석. 크레딧당 ${pricePerCredit} (${pricePerAnalysis} / 분석).",
        quickSelectLabel: "빠른 선택",
        popularBadge: "인기",
        analysisCount: {
          singular: "1회 분석",
          pluralTemplate: "{count}회 분석",
        },
        customAmountLabel: "또는 직접 입력",
        customAmountPlaceholder: "최소 {minCredits} 크레딧",
        customAmountError: "최소 구매는 {minCredits} 크레딧(1회 분석)입니다",
        summaryLabel: "{count} 크레딧",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "{credits} 크레딧을 ${price}에 구매",
          processing: "처리 중…",
        },
        stripeNote: "Stripe 기반의 안전한 결제",
      },
      pricing: {
        title: "요금",
        description: "AI 서비스에 대한 간단하고 투명한 요금",
        perCredit: "크레딧당",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} 크레딧 = 1회 분석 (${pricePerAnalysis} / 분석)",
        bullets: {
          cached: "캐시된 결과 조회는 항상 무료",
          refund: "분석 실패 시 전액 환불",
          neverExpire: "크레딧은 만료되지 않습니다",
        },
        purchaseCta: "크레딧 구매",
      },
      transactions: {
        title: "거래 내역",
        description: "최근 크레딧 거래 내역",
        empty: "거래 내역이 없습니다",
        headers: {
          date: "날짜",
          type: "유형",
          service: "서비스",
          description: "설명",
          amount: "수량",
        },
        badgeLabels: {
          purchase: "구매",
          usage: "사용",
          freeTrial: "무료 체험",
          refund: "환불",
          reservation: "예약",
          release: "해제",
        },
        serviceLabels: {
          document_ingestion: "문서 업로드 및 처리",
          guideline_analysis: "가이드라인 해석 분석",
          guideline_recommendation: "가이드라인 해석 추천",
          second_opinion: "2차 소견",
          deep_search: "심층 검색",
          trial_matcher: "임상시험 매칭",
          molecular_tumor_board: "분자병리 해석",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "문서 관리",
      breadcrumb: "문서",
      pageTitle: "내 문서함",
      pageDescription:
        "건강 기록을 업로드하고 정리하세요. Polaris가 문서를 처리하면서 주요 세부 정보를 요약하고 강조 표시해 드립니다.",
      mobileSummary: {
        text: "건강 기록을 업로드하고 정리하면 AI 요약을 빠르게 확인할 수 있어요.",
        nextStep: "문서 업로드",
      },
      untitledDocument: "제목 없음",
      upload: {
        dragDrop: "여기에 문서를 끌어다 놓거나 ",
        browse: "파일 선택",
        acceptsTemplate: "PDF, JPEG, PNG 지원 · 파일당 최대 {size}MB",
        modes: {
          single: "단일 문서",
          multipage: "여러 페이지 보고서",
        },
        recoveredReport: {
          title: "여러 페이지 보고서",
          description: "페이지 사진을 순서대로 추가하세요.",
          addPages: "페이지 추가",
          fallbackName: "복구된 보고서",
          pageCountError: "다중 페이지 보고서는 2~15페이지 사이여야 합니다.",
          upload: "복구된 보고서 업로드",
          pageLabelTemplate: "{page}페이지",
          removePage: "페이지 제거",
          moveEarlier: "앞으로 이동",
          moveLater: "뒤로 이동",
          minPagesMessage: "최소 2페이지를 추가하세요.",
          maxPagesMessage: "복구 보고서당 최대 15페이지까지 가능합니다.",
          successTemplate:
            "{file}이(가) 하나의 복구 보고서로 업로드되었습니다.",
        },
        features: {
          triage: {
            title: "스마트 분류",
            description: "업로드가 완료되면 즉시 AI 추출 대기열에 등록됩니다.",
          },
          storage: {
            title: "안전한 보관",
            description:
              "파일은 구성된 Cloudflare 버킷에 저장됩니다. 선택적 AI 처리는 명시적으로 활성화된 경우에만 고지된 제공업체를 사용할 수 있습니다.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file}은(는) 지원되지 않는 파일 형식입니다.",
          tooLargeTemplate: "{file}은(는) {size}MB 용량 제한을 초과했습니다.",
          successTemplate: "{file} 업로드가 완료되었습니다.",
          unexpectedResponse: "서버에서 예기치 않은 응답을 반환했습니다.",
          unsupportedFileSignature: "지원되지 않는 파일 시그니처입니다.",
          signatureNotRecognised:
            "파일 시그니처를 인식할 수 없습니다. PDF, JPEG 또는 PNG 파일을 업로드하세요.",
          mimeMismatchWarningTemplate:
            "파일은 {declaredMime}(으)로 선언되었지만 {detectedMime} 콘텐츠가 감지되었습니다.",
          uploadFailed: "업로드에 실패했습니다. 다시 시도해 주세요.",
          uploadQueuedForRetry:
            "문서가 업로드되었지만 아직 처리를 시작할 수 없습니다. 자동으로 다시 시도합니다.",
          paymentRequiredToast:
            "문서를 업로드하고 처리하려면 크레딧을 추가해 주세요.",
          onlyPatientsCanUploadDocuments: "환자만 문서를 업로드할 수 있습니다.",
          documentFileRequired: "문서 파일이 필요합니다.",
          processingStarted: "문서가 업로드되었습니다. 처리가 시작되었습니다.",
          unreachable: "서버에 연결할 수 없습니다.",
          duplicate: {
            alreadyUploadedToast: "이 파일은 이미 업로드되었습니다.",
            alreadyUploadedInline: "이미 업로드됨.",
            viewDocument: "문서 보기",
          },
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
        updatedTemplate: "{relative} 업데이트",
        source: "출처",
        notSummarized:
          "이 문서는 아직 처리 중입니다. 완료되면 AI 요약이 여기에 표시됩니다.",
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
          summary: "요약",
          fullText: "전체 텍스트",
          original: "원본",
          review: "검토",
        },
        validation: {
          addMarkdownBeforeSave: "저장하기 전에 Markdown 내용을 추가해 주세요.",
          addMarkdownBeforeReview:
            "검토 완료로 표시하기 전에 Markdown 내용을 추가해 주세요.",
        },
        actionMessages: {
          missingDocumentReference: "문서 참조가 없습니다.",
          retryQueued: "재시도가 대기열에 추가되었습니다.",
          invalidPriority: "잘못된 우선순위입니다.",
          priorityUpdatedTemplate:
            "우선순위가 {priority}(으)로 업데이트되었습니다.",
          priorityAlreadySetTemplate:
            "문서는 이미 {priority} 우선순위로 설정되어 있습니다.",
          noteRequired: "메모가 필요합니다.",
          annotationAdded: "메모가 추가되었습니다.",
          invalidAnnotationPayload: "주석 페이로드가 유효하지 않습니다.",
          unsupportedAction: "지원되지 않는 작업입니다.",
          requestFailed: "요청에 실패했습니다. 다시 시도해 주세요.",
          onlyPatientsCanManageDocuments: "환자만 문서를 관리할 수 있습니다.",
          documentDetailsUpdated: "문서 상세 정보가 업데이트되었습니다.",
          documentRemoved: documentExclusionCopy.ko.toastDeleted,
          onlyPatientsCanEditDocuments: "환자만 문서를 편집할 수 있습니다.",
          markdownContentRequired: "Markdown 내용이 필요합니다.",
          documentMarkdownUpdated: "문서 Markdown이 업데이트되었습니다.",
          onlyPatientsCanReprocessDocuments:
            "환자만 문서를 재처리할 수 있습니다.",
          documentReprocessingRequested: "문서 재처리를 요청했습니다.",
          documentNotFound: "문서를 찾을 수 없습니다.",
          documentDataUnavailable: "문서 데이터를 사용할 수 없습니다.",
          documentQueueNotConfigured:
            "문서 대기열이 구성되어 있지 않습니다. 지원팀에 문의하세요.",
          documentTypeCannotBeReprocessedAutomatically:
            "이 문서 유형은 자동으로 재처리할 수 없습니다.",
          noMetadataChangesDetected:
            "메타데이터 변경 사항이 감지되지 않았습니다.",
          documentNotProcessedYet:
            "문서가 아직 처리되지 않았습니다. 잠시 후 다시 시도하세요.",
          structuredDataUpdateFailed:
            "Markdown을 저장했지만 구조화된 데이터를 업데이트할 수 없습니다. 다시 시도하세요.",
          unsupportedExportFormat: "지원되지 않는 내보내기 형식입니다.",
        },
        status: {
          saving: "저장 중…",
          notReviewed: "미검토",
          reviewedByCareTeam: " · 케어 팀이 검토함",
          reviewedTemplate: "{relative}에 검토됨{reviewer}",
        },
        processing: {
          completed: "완료",
          failed: "실패",
          canceled: "취소됨",
          manualReview: "수동 검토",
          queued: "대기 중",
          steps: {
            contentIngestion: "콘텐츠 수집…",
            geminiExtraction: "AI 추출…",
            structuredExtraction: "구조화 추출…",
            entityPersistence: "엔티티 저장…",
            processing: "처리 중…",
          },
        },
        markAsReviewed: "검토 완료로 표시",
        saveChanges: "변경사항 저장",
        reviewOptionalLabel: "선택 사항",
        notReviewedYet: "검토되지 않음",
        reviewStatusNotReviewed: "미검토",
        reviewedByCareTeam: "케어 팀이 검토함",
        reprocessWithGemini: "AI로 다시 분석",
        reprocessing: "재처리 중…",
        extractionDetails: "추출 정보",
        extractionModelLabel: "모델",
        extractionLatencyLabel: "처리 시간",
        extractionFileSizeLabel: "파일 크기",
        extractionStrategyLabel: "전략",
        extractionReviewedLabel: "검토됨",
        manualReviewLabel: "수동 검토 필요",
        geminiPdfLabel: "AI PDF",
        geminiImageLabel: "AI 이미지",
        downloadOriginal: "원본 파일 다운로드",
        addNotePlaceholder: "메모나 의견 추가…",
        contextOptional: "상황(선택 사항)",
        useSelectedText: "선택한 텍스트 사용",
        pasteExcerptPlaceholder:
          "관련 발췌 내용을 붙여넣거나 Polaris가 하이라이트를 캡처하도록 하세요.",
        maxCharacters: "최대 500자. 선택 내용은 메모와 함께 저장됩니다.",
        saving: "저장 중…",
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
        retryIngestion: "재처리",
        jobStatus: {
          completed: "완료",
          failed: "실패",
          canceled: "취소됨",
          needsManualReview: "검토 필요",
          queued: "대기 중",
          processing: "처리 중…",
          waitingCapacity: "처리 용량 대기 중",
          readingDocument: "문서 읽는 중",
          extractingFindings: "소견 추출 중",
          checkingDates: "날짜 확인 중",
          retryProcessing: "처리 재시도",
          reviewDates: "날짜 검토",
          contentIngestion: "콘텐츠 수집 중…",
          geminiExtraction: "AI 추출 중…",
          structuredExtraction: "구조화된 데이터 추출 중…",
          entityPersistence: "엔터티 저장 중…",
        },
        requeuing: "재대기열에 추가 중…",
        retryIngestionDescription:
          "문서를 다시 처리 대기열에 등록합니다. 처리가 중단되거나 최근 실패한 경우 사용하세요.",
        returnToStandardPriority: "표준 우선순위로 변경",
        escalateToHighPriority: "높은 우선순위로 상향",
        standardPriorityDescription:
          "표준 우선순위는 일반 배치 대기열을 통해 문서를 라우팅합니다.",
        highPriorityDescription:
          "높은 우선순위는 문서를 신속 처리 대기열로 이동합니다.",
        updating: "업데이트 중…",
        dangerZone: "위험 구역",
        dangerZoneDescription: documentExclusionCopy.ko.confirmDescription,
        deleteDocument: documentExclusionCopy.ko.delete,
        deleteDocumentTitle: documentExclusionCopy.ko.confirmTitle,
        deleteDocumentDescription: documentExclusionCopy.ko.confirmDescription,
        cancel: "취소",
        delete: documentExclusionCopy.ko.delete,
        deleting: documentExclusionCopy.ko.confirmDeleting,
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
        exportAudit: "감사 로그 내보내기 (CSV)",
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
          documentDate: "날짜",
          documentDateMissing: "날짜 설정",
          documentDateAwaitingExtraction: "추출 예정",
          documentDateTooltip: "클릭하여 문서 날짜 수정",
          documentDateUpdated: "문서 날짜가 업데이트되었습니다.",
          queueStatus: "대기열 상태",
          summary: "요약",
          viewSummaryAriaTemplate: "{title} 요약 보기",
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
        recoveredReport: {
          pageCountTemplate: "{count}페이지 복구됨",
        },
        rowActions: documentExclusionCopy.ko,
        actions: {
          loadMore: "문서 더 불러오기",
          loadingMore: "불러오는 중…",
        },
      },
    },
    assistant: {
      metaTitle: "어시스턴트 작업 공간",
      threadFallbackTitle: "제목 없는 대화",
      sessionFromTemplate: "세션({started})",
      actions: {
        missingSessionId: "세션 ID가 없습니다",
        unsupportedAction: "지원되지 않는 작업",
      },
      apiErrors: {
        invalidRequestBody: "잘못된 요청 본문",
        missingMessages: "메시지가 없습니다",
        missingSessionId: "세션 ID가 없습니다",
        sessionNotFoundOrArchived: "세션을 찾을 수 없거나 보관되었습니다",
        emptyPrompt: "입력 내용이 비어 있습니다",
        failedToProcessRequest: "채팅 요청 처리에 실패했습니다",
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
        placeholder: "요약 요청, 다음 단계, 또는 궁금한 점을 물어보세요…",
      },
      reliability: {
        inputLabel: "AI 건강 도우미에게 메시지 보내기",
        retry: "다시 시도",
        stop: "중지",
        incompleteResponse:
          "응답이 중단되어 불완전할 수 있습니다. 주의 깊게 검토하거나 다시 시도하세요.",
        safetyNotice:
          "Polaris는 의료진이 아닌 AI 도우미이며 이 채팅은 모니터링되지 않습니다. 응급 상황에는 사용하지 마세요. 응급 상황일 수 있다면 지금 지역 응급 서비스에 연락하세요.",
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
          "문서에 대해 질문하거나 예정된 진료를 준비하고, 보호자를 위한 요약본을 요청해 보세요. AI 어시스턴트가 모든 과정에서 도움을 드립니다.",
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
      pageDescriptionPatient: "돌봄팀과 안전하게 소통하세요.",
      pageDescriptionCaregiver: "환자와 안전하게 소통하세요.",
      threadsTitle: "대화 목록",
      tabs: {
        all: "전체",
        archived: "보관됨",
      },
      search: {
        placeholder: "대화 검색…",
        noMatches: "일치하는 결과가 없습니다",
        noConversations: "대화가 없습니다",
      },
      dateSeparator: {
        today: "오늘",
        yesterday: "어제",
      },
      newMessagesDivider: "새 메시지",
      actions: {
        messageActions: "메시지 작업",
        copy: "텍스트 복사",
        delete: "메시지 삭제",
        deleteConfirm: "이 메시지를 삭제하시겠습니까?",
      },
      dropdown: {
        viewProfile: "프로필 보기",
        archiveThread: "대화 보관",
        blockUser: "사용자 차단",
      },
      archive: {
        button: "보관",
        unarchive: "보관 해제",
        showArchived: "보관된 항목 표시",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "글자 수 제한에 가까워지고 있습니다",
        attachFile: "파일 첨부",
        attachFileComingSoon: "파일 첨부 (출시 예정)",
      },
      emptyThreads: {
        title: "대화가 없습니다",
        descriptionPatient:
          "가족이나 친구를 돌봄팀에 초대하여 대화를 시작해 보세요.",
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
      threadEmptyState: {
        title: "대화를 시작하세요",
        description: "첫 메시지를 보내 대화를 시작하세요.",
      },
      statusLabels: {
        sending: "전송 중",
        sent: "전송됨",
        delivered: "전달됨",
        read: "읽음",
      },
      statusAriaTemplate: "메시지 {status}",
      input: {
        label: "메시지 입력",
        placeholder: "메시지를 입력하세요… (Cmd/Ctrl + Enter로 전송)",
        shortcutHint: "Cmd/Ctrl + Enter로 전송",
        sendAria: "메시지 전송",
      },
      toasts: {
        sent: "메시지가 전송되었습니다.",
        sentLive: "메시지가 성공적으로 전송되었습니다.",
        sendFailed: "메시지 전송 실패",
        deleted: "메시지가 삭제되었습니다",
        archived: "대화가 보관되었습니다",
        unarchived: "대화 보관이 해제되었습니다",
        copied: "메시지가 복사되었습니다",
      },
      apiErrors: {
        failedToGetThread: "대화를 가져오지 못했습니다.",
        failedToGetMessages: "메시지를 가져오지 못했습니다.",
        failedToGetThreads: "대화 목록을 가져오지 못했습니다.",
        threadIdAndContentRequired: "스레드 ID와 내용이 필요합니다.",
        contentRequired: "메시지는 비어 있을 수 없습니다.",
        contentTooLong: "메시지가 너무 깁니다(최대 10,000자).",
        threadIdRequired: "스레드 ID가 필요합니다.",
        messageIdRequired: "메시지 ID가 필요합니다.",
        invalidAction: "잘못된 작업입니다.",
        failedToSendMessage: "메시지 전송에 실패했습니다.",
        failedToMarkRead: "메시지를 읽음으로 표시하지 못했습니다.",
        failedToArchiveThread: "대화를 보관하지 못했습니다.",
        failedToDeleteMessage: "메시지를 삭제하지 못했습니다.",
      },
    },
    caregivers: {
      metaTitle: "내 돌봄팀",
      breadcrumb: "돌봄팀",
      patientNameFallback: "환자",
      actions: {
        inviteErrorRole: "환자만 돌봄팀 멤버를 초대할 수 있습니다.",
        emailRequired: "이메일은 필수입니다.",
        maxInvitesError:
          "대기 중인 초대가 최대 수(10개)에 도달했습니다. 추가 초대를 보내려면 기존 초대가 수락되거나 취소될 때까지 기다려 주세요.",
        inviteErrorGeneric: "초대장을 보낼 수 없습니다.",
        invalidRequest: "잘못된 요청입니다.",
        updateError: "돌봄팀 권한을 업데이트할 수 없습니다.",
        revokeError: "접근 권한을 취소할 수 없습니다.",
        respondErrorRole: "환자만 접근 관리 요청을 처리할 수 있습니다.",
        respondErrorGeneric: "이 접근 요청을 업데이트할 수 없습니다.",
        resendErrorRole: "환자만 초대장을 다시 보낼 수 있습니다.",
        resendErrorGeneric: "초대장을 다시 보낼 수 없습니다.",
        unsupportedAction: "지원되지 않는 작업입니다.",
        successInvite: "초대장 발송됨",
        successAccessRevoked: "접근 권한 취소됨",
        successPermissionsUpdated: "돌봄팀 권한 업데이트됨",
        successRequestUpdated: "접근 요청이 업데이트되었습니다.",
        successResend: "초대장이 성공적으로 다시 전송되었습니다",
        newRequestToast: "관리 권한 요청을 받았습니다",
        newRequestDesc: "아래에서 검토하고 응답하세요.",
      },
      apiErrors: {
        acceptRoleRequired: "돌봄팀 멤버만 초대를 수락할 수 있습니다.",
        relationshipIdRequired: "관계 ID가 필요합니다.",
        acceptFailed: "초대 수락에 실패했습니다.",
        revokeFailed: "접근 권한 취소에 실패했습니다.",
      },
      pageTitle: "내 돌봄팀",
      pageDescriptionTemplate:
        "{name}님, 가족이나 친구를 초대하여 건강 정보를 안전하게 공유하세요. 언제든지 접근 권한을 제어하거나 취소할 수 있습니다.",
      invite: {
        title: "돌봄팀 초대",
        description:
          "초대 이메일을 발송합니다. 상대방이 계정을 생성하거나 로그인하여 수락해야 합니다.",
        form: {
          emailLabel: "이메일",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "관계 (선택)",
          relationshipPlaceholder: "어머니, 배우자, 친구 등",
          sendButton: "초대하기",
        },
        validation: {
          alreadyInvited: "이 사람은 이미 대기 중인 초대가 있습니다.",
          alreadyMember: "이 사람은 이미 돌봄팀 멤버입니다.",
        },
      },
      empty: {
        title: "아직 돌봄팀 멤버가 없습니다",
        description: "건강 정보를 안전하게 공유할 사람을 초대해 보세요.",
      },
      active: {
        title: "활성 돌봄팀 ({count})",
        description: "정보 접근이 허용된 돌봄팀 멤버입니다.",
      },
      pending: {
        title: "대기 중인 초대 ({count})",
        description: "초대 수락을 기다리는 중입니다.",
      },
      revoked: {
        title: "취소된 접근 권한 ({count})",
        description: "더 이상 접근할 수 없는 멤버입니다.",
      },
      activity: {
        title: "돌봄팀 활동",
        emptyMessage: "돌봄팀이 아직 워크스페이스에 접근하지 않았습니다.",
      },
      manageRequests: {
        title: "관리 권한 요청",
        description:
          "돌봄팀 멤버는 지원 워크스페이스에서 관리 수준의 권한을 요청할 수 있습니다. 아래에서 해당 요청을 승인하거나 거부하세요.",
        caregiverNameFallback: "돌봄팀 멤버",
        emailPending: "이메일 대기 중",
        requestedTemplate: "{time}에 요청",
        pendingReview: "검토 대기",
        actions: {
          grant: "관리 권한 부여",
          deny: "요청 거절",
        },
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
        invitationExpiry: {
          expiredTemplate: "초대가 {time}에 만료됨",
          expiresTemplate: "초대가 {time}에 만료됩니다",
        },
        actions: {
          resendInvitation: "초대 다시 보내기",
          cancelInvitation: "초대 취소",
        },
        dialogs: {
          cancelInvitation: {
            title: "초대를 취소할까요?",
            descriptionTemplate:
              "{name}님의 초대를 취소하시겠습니까? 더 이상 이 초대를 수락할 수 없습니다.",
            cancel: "초대 유지",
            confirm: "예, 초대 취소",
          },
          revokeAccess: {
            title: "접근 권한을 취소할까요?",
            descriptionTemplate:
              "{name}님의 접근 권한을 취소하시겠습니까? 즉시 건강 정보에 접근할 수 없게 됩니다.",
            cancel: "접근 유지",
            confirm: "예, 접근 취소",
          },
        },
        permissionsSheet: {
          title: "권한",
          viewDetailsAria: "권한 상세 보기",
          descriptionTemplate: "접근 수준: {level}",
          whatTheyCanDo: "할 수 있는 작업",
          levels: {
            manage: "관리",
            view: "보기 전용",
          },
          items: {
            viewDocuments: {
              label: "문서 보기",
              description: "업로드된 문서를 볼 수 있습니다",
            },
            uploadDocuments: {
              label: "문서 업로드",
              description: "새 문서를 업로드할 수 있습니다",
            },
            readMessages: {
              label: "메시지 읽기",
              description: "메시지 스레드를 볼 수 있습니다",
            },
            sendMessages: {
              label: "메시지 보내기",
              description: "사용자 및 팀에 메시지를 보낼 수 있습니다",
            },
            viewTasks: {
              label: "작업 보기",
              description: "할 일 목록과 작업을 볼 수 있습니다",
            },
            manageTasks: {
              label: "작업 관리",
              description: "작업을 추가, 편집 또는 완료할 수 있습니다",
            },
          },
        },
        revokeButton: "권한 취소",
        sendingInvitation: "초대장 보내는 중…",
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
        permissionsUpdated: "돌봄팀 권한이 업데이트되었습니다.",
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
          "환자가 돌봄팀에 초대할 때까지 기다려 주세요. 수락하면 여기에 표시됩니다.",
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
        meta: {
          invited: "{time}에 초대됨",
          accepted: "{time}에 수락됨",
        },
        actions: {
          viewWorkspace: "워크스페이스 보기",
          message: "메시지",
          acceptInvitation: "초대 수락",
        },
        pending: "대기 중",
      },
      toasts: {
        invitationAccepted: "초대가 수락되었습니다",
      },
    },
    timeline: {
      breadcrumb: "타임라인",
      pageTitle: "건강 타임라인",
      mobileSummary: {
        text: "의료 기록에서 자동으로 생성되는 건강 여정의 체계적인 타임라인입니다.",
        nextStep: "최근 이벤트 보기",
      },
      pageDescription:
        "처리된 모든 문서는 자동으로 날짜가 지정된 마일스톤이 됩니다. 더 자세한 정보가 필요할 때마다 필터링하거나 내보내고, 직접 이벤트를 추가할 수 있습니다.",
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
      views: {
        enhanced: "상세 보기",
        classic: "기본 보기",
      },
      showingCount: "총 {total}개 중 {filtered}개 표시",
      actions: {
        print: "타임라인 인쇄",
        exportCsv: "CSV 내보내기",
      },
      dateUnknown: "날짜 알 수 없음",
      uploadedDateDetailTemplate: "{date}에 업로드됨",
      empty:
        "이 필터와 일치하는 이벤트가 없습니다. 새 문서의 처리가 완료되는 즉시 Polaris가 항목을 계속 추가합니다.",
      group: {
        unscheduled: "일정 미정",
      },
      event: {
        sourceLinked: "출처: 연결된 문서",
      },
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
      mockEvents: {
        initialConsultation: {
          title: "초기 진료",
          description: "증상과 병력을 논의하기 위한 첫 상담",
        },
        bloodWorkResults: {
          title: "혈액 검사 결과",
          description: "전체 혈구 검사와 대사 패널 검사를 완료",
        },
        mriScan: {
          title: "MRI 검사",
          description: "관절 손상을 평가하기 위한 MRI 시행",
        },
        treatmentPlanStarted: {
          title: "치료 계획 시작",
          description: "물리치료와 약물 치료 계획을 시작",
        },
        progressReview: {
          title: "경과 점검",
          description: "치료 진행 상황을 모니터링하기 위한 월간 검진",
        },
        biomarkerUpdate: {
          title: "바이오마커 업데이트",
          description: "염증 지표가 호전되고 있음",
        },
        medicalDocumentUpload: {
          title: "의료 문서 업로드",
          description: "전문의 의뢰서 보고서를 업로드",
        },
        medicationInteractionAlert: {
          title: "알림: 약물 상호작용",
          description: "현재 복용 중인 약물 간 잠재적 상호작용이 감지됨",
        },
        followUpAppointment: {
          title: "추적 진료 예약",
          description: "1차 진료 의사와의 분기별 검토",
        },
        newPrescription: {
          title: "새 처방",
          description: "업데이트된 약 처방",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "환자 자가 보고",
        cardDescription: "환자가 보고한 증상, 기분 및 경험을 확인합니다.",
        viewOnlyTitle: "읽기 전용 접근",
        viewOnlyDescription:
          "이 환자의 자가 보고에 대한 읽기 전용 접근 권한이 있습니다. 새 항목을 추가할 수 없습니다.",
        filterLabel: "카테고리:",
        filterPlaceholder: "카테고리별 필터",
        filterAll: "전체 카테고리",
        countTemplate: "{count}건의 보고{s} 발견",
        fallbackTitle: "자가 보고",
        severityLabel: "심각도 {value}",
      },
      breadcrumb: "자가 보고",
      pageTitle: "자가 보고 노트",
      pageDescription: "매일의 증상, 컨디션, 특이사항을 기록하세요.",
      safetyNotice:
        "이 메모는 Polaris나 의료팀이 지속적으로 모니터링하지 않습니다. 응급 상황에는 사용하지 마세요. 증상이 긴급할 수 있다면 지금 지역 응급 서비스나 종양내과 당직팀에 연락하세요.",
      assistantSummary: {
        empty:
          "아직 자가 보고가 없습니다. 간단한 메모를 남기면 어시스턴트가 의료팀을 위한 패턴을 파악할 수 있습니다.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " - {symptom}",
        dateLabelTemplate: " ({date})",
        summaryOneTemplate:
          "최근 {category}{severityLabel}{symptomLabel}{dateLabel}. 전체 1건의 노트가 기록되었습니다.",
        summaryManyTemplate:
          "최근 {category}{severityLabel}{symptomLabel}{dateLabel}. 전체 {count}건의 노트가 기록되었습니다.",
      },
      filter: {
        label: "필터",
        placeholder: "카테고리 선택",
        all: "모든 카테고리",
      },
      empty:
        "이 필터에 해당하는 자가 보고가 없습니다. 새 노트를 추가하여 어시스턴트가 상태를 계속 파악할 수 있도록 하세요.",
      list: {
        symptom: "증상: {value}",
        severity: "심각도: {value}",
      },
      dialog: {
        trigger: "노트 추가",
        title: "자가 보고 추가",
        description:
          "기록을 위한 비공개 건강 노트를 저장하세요. 이 노트는 Polaris 또는 의료팀이 지속적으로 모니터링하지 않습니다.",
        urgent: {
          title: "지금 긴급 도움 받기",
          acknowledge: "이해했습니다",
        },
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
          severityOptions: {
            none: "없음",
            mild: "경미함",
            moderate: "보통",
            severe: "심각함",
            critical: "매우 심각함",
          },
          notesLabel: "메모",
          notesPlaceholder: "느낀 점이나 특이사항을 자세히 적어주세요.",
          saveButton: "저장하기",
          saving: "저장 중…",
          cancel: "취소",
        },
        dictation: {
          start: "마이크 사용",
          startAria: "마이크로 자가 보고를 받아쓰기",
          disclosureTitle: "마이크 접근 전 안내",
          disclosureDescription:
            "계속하면 중지하거나 이 페이지를 떠날 때까지 실시간 전사를 위해 마이크 오디오가 Google로 스트리밍됩니다. Polaris는 오디오 녹음을 저장하지 않습니다. 자가 보고를 검토하고 저장하기 전에는 건강 기록에 아무 내용도 추가되지 않습니다.",
          disclosureContinue: "마이크로 계속",
          disclosureCancel: "나중에",
          stop: "중지",
          cancel: "받아쓰기 취소",
          listening: "듣는 중... 자연스럽게 말한 뒤 멈추고 검토하세요.",
          useTranscript: "전사 내용 사용",
          drafting: "초안 생성 중...",
          generated: "음성에서 생성되었습니다. 저장하기 전에 검토하세요.",
          safetyReminder:
            "이 노트에는 긴급 증상이 언급되어 있습니다. 응급 상황일 수 있으면 응급 서비스 또는 의료팀에 연락하세요.",
          draftError:
            "음성을 자동으로 정리하지 못했습니다. 전사 내용을 검토할 수 있도록 노트에 넣었습니다.",
          apiErrors: {
            patientOnlyDraft:
              "환자 본인만 자가 보고서 초안을 작성할 수 있습니다.",
            patientOnlyVoice: "환자 본인만 음성 받아쓰기를 사용할 수 있습니다.",
            methodNotAllowed: "허용되지 않는 메소드입니다.",
            transcriptRequired: "음성 기록 텍스트가 필요합니다.",
            draftUnavailable: "음성 초안 작성이 설정되지 않았습니다.",
            voiceUnavailable: "음성 받아쓰기가 설정되지 않았습니다.",
            tokenUnavailable: "음성 받아쓰기 토큰이 발급되지 않았습니다.",
          },
          errors: {
            "microphone-unavailable":
              "마이크 접근이 차단되었거나 사용할 수 없습니다. 노트는 계속 입력할 수 있습니다.",
            "token-unavailable":
              "현재 음성 받아쓰기를 사용할 수 없습니다. 노트는 계속 입력할 수 있습니다.",
            "connection-failed":
              "음성 받아쓰기 연결이 끊어졌습니다. 다시 시도하거나 노트를 입력할 수 있습니다.",
            "not-supported":
              "이 브라우저는 마이크 받아쓰기를 지원하지 않습니다. 노트는 계속 입력할 수 있습니다.",
          },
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
      resultsExperience: {
        patientContextTemplate: "{patient} 님의 결과",
        eyebrow: "임상시험 결과",
        title: "후보 임상시험",
        conditionTitleTemplate: "{condition} 후보 임상시험",
        snapshotTemplate: "환자 스냅샷 {id} · {date}",
        noCompletedSnapshot: "아직 완료된 환자 스냅샷이 없습니다",
        reassess: "후보 임상시험 재평가",
        refreshTrialResults: "임상시험 결과 새로고침",
        runCurrentAssessment: "최신 평가 실행",
        runAssessment: "후보 임상시험 찾기",
        execution: {
          ...trialProgressCopy["ko"],
          waiting: "대기 중",
          running: "진행 중",
          retrying: "재시도 중",
          complete: "완료",
          needsAttention: "확인 필요",
          attemptTemplate: "시도 {attempt}",
          priorSnapshotTemplate:
            "아래의 완료된 결과는 최신 기록을 평가하는 동안 {date}의 이전 환자 스냅샷을 사용합니다.",
          failedWithPrior:
            "최신 실행을 완료하지 못했습니다. 마지막 유효한 결과를 계속 확인할 수 있습니다.",
          failedWithoutPrior:
            "이 실행을 완료하지 못하여 후보 임상시험을 확인할 수 없습니다. 다시 시도할 수 있습니다.",
        },
        legacyWarning:
          "이전 레거시 평가입니다. 이 결과는 최신 평가와 비교할 수 없습니다.",
        filters: {
          regionLabel: "후보 임상시험 필터",
          search: "제목 또는 NCT 식별자 검색",
          recruitment: "모집 상태",
          country: "국가 또는 위치",
          phase: "임상시험 단계",
          criterionState: "기준 상태",
          all: "전체",
          allCriterionStates: "모든 기준 상태",
          noKnownConflicts: "알려진 상충 없음",
          unresolved: "미해결 기준",
          verifiedConflicts: "확인된 상충",
          countTemplate:
            "{total}개 중 {filtered}개 후보 임상시험 · {shortlisted}개 최종 후보",
          reset: "필터 재설정",
          empty: "적용된 필터와 일치하는 후보 임상시험이 없습니다.",
          noCandidates:
            "이 평가는 완료되었지만 유지된 후보 임상시험이 없습니다.",
          noResults: "아직 완료된 후보 임상시험 결과가 없습니다.",
        },
        exports: {
          label: "결과 내보내기",
          print: "인쇄",
          pdf: "PDF",
          csv: "CSV",
          email: "최종 후보 목록 이메일 전송",
          copyShortlist: "최종 후보 목록 복사 ({count})",
          copied: "최종 후보 목록이 안전하게 복사되었습니다.",
          copyFailed: "최종 후보 목록을 복사하지 못했습니다.",
        },
        threeAnswer: {
          portfolioHeading: "우선 검토 목록",
          portfolioDescription:
            "실행 가능하며 의미 있게 서로 다른 선택지를 한정하여 우선 검토할 수 있도록 한 목록입니다.",
          completeHeading: "유지된 전체 후보군",
          whyHeading: "적합할 수 있는 이유",
          outlookHeading: "선별 전망",
          siteHeading: "가장 가까운 모집 기관",
          confirmationHeading: "추가 확인이 필요한 사항",
          reviewDetails: "선별 세부정보 검토",
          noConfirmation:
            "이 정책에서는 중요한 확인 필요 사항이 기록되지 않았습니다.",
          straightLine: "직선거리",
          siteUnavailable: "신뢰할 수 있는 근접 정보를 이용할 수 없음",
          sourceUpdated: "등록정보 출처 업데이트",
          locationPrecision: "위치 정확도",
          remoteParticipation: "원격 참여",
          orderingHeading: "이 순서로 정렬된 이유",
          candidateLabelTemplate: "순위 {rank}: {title} ({identifier})",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "모든 선별 전망",
          strongApparentFit: "겉보기 적합도가 높음",
          possibleFit: "적합 가능성 있음—확인 필요",
          knownConflict: "알려진 불일치",
          maximumDistance: "시험기관까지의 최대 거리(km)",
          freshness: "등록정보 최신성",
          allFreshness: "모든 최신성 상태",
          loadFailed:
            "후보 페이지를 불러올 수 없습니다. 후보 목록을 변경하지 말고 다시 시도하세요.",
          loading: "후보를 불러오는 중…",
          loadMore: "더 불러오기",
          englishFallbackNotice:
            "세 가지 핵심 답변 및 자동 검토 라벨은 스테이징 평가를 위해 기계 번역되었으며 아직 임상 번역 전문가의 검토를 거치지 않았습니다.",
        },
        rankedTitle: "순위별 후보 임상시험",
        rankTemplate: "{rank}위",
        score: {
          label: "관련성 점수",
          valueTemplate: "관련성 점수 {score}/100",
          unavailable: "이 평가 형식에서는 제공되지 않음",
          explanation: "적격성 확률이 아닌 휴리스틱 순서 지정 값입니다.",
        },
        metadata: {
          recruitmentUnavailable: "모집 상태 보고되지 않음",
          phaseUnavailable: "임상 단계 보고되지 않음",
          locationUnavailable: "위치 보고되지 않음",
          reviewTierTemplate: "검토 등급: {tier}",
          freshnessTemplate: "등록정보 최신성: {freshness}",
          registryVersionTemplate: "등록정보 버전: {version}",
        },
        evidence: {
          why: "임상의 검토가 필요한 이유",
          concern: "중요 우려 사항",
          confirmation: "추가 확인이 필요한 사항",
          noConflict:
            "확인된 상충은 기록되지 않았으나, 적격성은 아직 확인되지 않았습니다.",
          noneRecorded:
            "기록된 항목이 없으나, 이것이 적격성을 보장하지는 않습니다.",
          inclusion: "선정 기준",
          exclusion: "제외 기준",
          unspecified: "레거시 기준 (종류 미기록)",
          inclusionCountsTemplate:
            "{met} 부합 · {notMet} 미부합 · {unknown} 검토 필요",
          exclusionCountsTemplate:
            "{met} 제외 가능성 있음 · {notMet} 제외 사유 없음 · {unknown} 검토 필요",
          unspecifiedCountsTemplate:
            "{met} 일치 · {notMet} 불일치 · {unknown} 검토 필요",
          inclusionNone: "이 후보 임상시험에 대해 평가된 선정 기준이 없습니다.",
          exclusionNone: "이 후보 임상시험에 대해 평가된 제외 기준이 없습니다.",
          inclusionKindUnavailable:
            "이 이전 결과에는 어떤 소견이 선정 기준인지 기록되지 않았습니다. 이를 분류하려면 최신 평가를 실행하세요.",
          exclusionKindUnavailable:
            "이 이전 결과에는 어떤 소견이 제외 기준인지 기록되지 않았습니다. 이를 분류하려면 최신 평가를 실행하세요.",
          unspecifiedNone:
            "이 후보 임상시험에 대해 평가된 레거시 기준이 없습니다.",
          inclusionMet: "부합",
          inclusionNotMet: "미부합",
          exclusionMet: "제외 가능성 있음",
          exclusionNotMet: "제외 사유 없음",
          needsReview: "검토 필요",
          reviewAllTemplate: "모든 {kind} 소견 검토 ({count})",
          met: "충족",
          notMet: "미충족",
          unknown: "알 수 없음",
          missingTemplate: "누락: {items}",
          exclusionConcern:
            "중요 우려 사항: 이 제외 기준에 해당하는 것으로 보이며 자격을 갖춘 전문가의 검토가 필요합니다.",
          inclusionConcern:
            "중요 우려 사항: 이 선정 기준을 충족하지 않는 것으로 보이며 자격을 갖춘 전문가의 검토가 필요합니다.",
          exclusionConcernSummaryOne:
            "1개의 제외 기준이 해당될 수 있습니다. 임상시험 팀과 세부사항을 검토하세요.",
          exclusionConcernSummaryMany:
            "{count}개의 제외 기준이 해당될 수 있습니다. 임상시험 팀과 세부사항을 검토하세요.",
          inclusionConcernSummaryOne:
            "1개의 필수 선정 기준을 충족하지 못할 수 있습니다. 임상시험 팀과 세부사항을 검토하세요.",
          inclusionConcernSummaryMany:
            "{count}개의 필수 선정 기준을 충족하지 못할 수 있습니다. 임상시험 팀과 세부사항을 검토하세요.",
          exactCriterionTemplate: "정확한 레지스트리 기준 · {criterion}",
          noPatientEvidence:
            "환자 근거: 이 소견에 대해 기록된 내용이 없습니다.",
          patientEvidenceTemplate:
            "환자 근거: {value} · {verification} · {date}",
          restrictedEvidence:
            "환자 근거: 이 대상자에게는 열람이 제한되었습니다.",
        },
        shortlist: "후보 목록",
        details: {
          open: "연구 및 운영 세부사항",
          close: "연구 세부정보 닫기",
          description: "연구 설명",
          descriptionUnavailable:
            "이 평가에는 연구 설명이 기록되지 않았습니다.",
          sponsor: "의뢰자",
          sponsorUnavailable: "보고되지 않음",
          travel: "이동 정보",
          travelUnavailable:
            "이동 거리 및 원격 참여 여부가 보고되지 않았습니다.",
          interventions: "중재",
          sites: "실시기관 및 연락처",
          registry: "레지스트리 메타데이터",
          contactFallback: "레지스트리 연락처",
        },
        latestAssessmentCard: {
          title: "임상시험 후보 평가",
          description:
            "검토 등급, 기준 소견, 미확인 항목, 상충 항목, 실시기관, 연락처 및 논의 내보내기를 포함한 최신 근거 기반 평가를 엽니다. 스크리닝 지원용일 뿐이며 적격성 판정이 아닙니다.",
          action: "최신 평가 열기",
        },
      },
      assessmentPdf: {
        title: "임상시험 후보 평가",
        lifecycle: "라이프사이클:",
        snapshotDate: "환자 스냅샷 일자:",
        coverage: "출처 적용 범위",
        retainedFailures: "유지됨; 실패:",
        candidates: "후보군",
        relevanceScore: "관련성 점수:",
        scoreUnavailable: "이 평가 형식에서는 제공되지 않음",
        scoreTemplate: "{score}/100 (휴리스틱 추정치; 적격성 확률 아님)",
        freshness: "최신성:",
        source: "출처:",
        unknowns: "불명 항목:",
        conflicts: "확인된 상충 항목:",
        criteria: "기준 근거 및 출처:",
        interventions: "중재:",
        sites: "시험 기관:",
        history: "임상의 검토 이력",
        noDispositions: "기록된 검토 판정 결과가 없습니다.",
        rank: "순위",
        whyRelevant: "이 임상시험이 관련될 수 있는 이유:",
        correctionProposed:
          "수정 사항이 제안되었으며, 변경 불가능한 시스템 분석 결과는 변경되지 않았습니다.",
        noneRecorded: "기록 없음",
        noneReported: "보고된 바 없음",
        cityUnavailable: "도시 정보 없음",
        regionUnavailable: "지역 정보 없음",
        countryUnavailable: "국가 정보 없음",
        unavailable: "제공되지 않음",
        roleUnavailable: "역할 정보 없음",
        nameUnavailable: "이름 정보 없음",
        detailsUnavailable: "세부 정보 없음",
        retrieved: "조회됨",
        checked: "확인됨",
        notIndependentlyChecked: "독립적으로 확인되지 않음",
        screeningNotice:
          "Polaris는 선별 및 상담을 지원합니다. 적격성, 등록 여부, 시험 기관 참여 가능 여부 또는 전 세계 임상시험의 완전한 포함을 보장하지 않습니다. 등록 가능 여부는 해당 임상시험 기관 및 자격을 갖춘 의료진이 확인해야 합니다.",
        legacyNotice:
          "과거 레거시 평가입니다. 현재 평가와 비교할 수 없으며 재평가하거나 현재 선별 결과로 사용할 수 없습니다.",
      },
      mobileSummary: {
        text: "진단 및 병력과의 휴리스틱 관련성에 따라 현재 임상시험의 순위를 매깁니다.",
        nextStep: "매칭 시작",
      },
      pageDescriptionTemplate:
        "진단 및 병력과의 관련성에 따라 순위가 매겨진 임상시험을 살펴보세요. 이를 활용해 담당 의료진과 상의할 후보 목록을 작성할 수 있습니다.",
      printHeader: {
        title: "Polaris 임상시험 내보내기",
        subtitle: "선별된 임상시험 목록",
      },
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
        progressPhases: {
          waiting: "매칭 요청을 준비하고 있습니다…",
          searching: "관련 연구를 ClinicalTrials.gov에서 검색하고 있습니다…",
          analyzing:
            "{count}건의 임상시험을 프로필과 대조해 분석하고 있습니다…",
          saving: "결과를 마무리하고 있습니다…",
          done: "매칭이 완료되었습니다.",
          error: "매칭 중 오류가 발생했습니다.",
        },
        matches: {
          singular: "가장 최근 실행에서 {count}건의 임상시험이 저장되었습니다.",
          plural: "가장 최근 실행에서 {count}건의 임상시험이 저장되었습니다.",
          none: "아직 저장된 임상시험이 없습니다.",
        },
        updatedLabel: "{time} 업데이트",
        assessment: {
          label: "평가 깊이",
          descriptionTemplate:
            "최대 {max}건까지 상위 {limit}건의 임상시험을 집중 검토합니다. {hint}",
          selectAria: "평가 깊이 선택기",
          placeholder: "깊이 선택",
          optionTemplate: "상위 {count}건의 임상시험",
          hints: {
            fastest: "가장 빠른 실행 (~15초).",
            balanced: "균형 잡힌 깊이 (~30~45초).",
            deeper: "좀 더 심층 검토 (~1분).",
            thorough: "철저한 검토 (~2분 이상).",
          },
        },
        buttons: {
          running: "매칭 진행 중…",
          rerun: "매칭 다시 실행",
          start: "매칭 시작",
        },
        advancedSearch: {
          toggleSimple: "간단",
          toggleAdvanced: "고급",
          title: "고급 검색",
          fields: {
            conditionLabel: "질환",
            conditionPlaceholder: "예: 전이성 흑색종",
            locationLabel: "지역",
            locationPlaceholder: "도시/주/국가",
            biomarkersLabel: "바이오마커",
            biomarkersPlaceholder: "예: PD-L1 양성, TMB-high, MSI-H",
            mutationsLabel: "돌연변이",
            mutationsPlaceholder: "예: KRAS G12C, BRAF V600E",
            keywordsLabel: "키워드",
            keywordsPlaceholder: "추가 용어, 동의어, 병기 정보…",
            commaSeparatedHint: "쉼표로 구분",
          },
          therapyFocus: {
            label: "치료 초점",
            placeholder: "자동",
            autoRecommended: "자동(권장)",
            targeted: "표적 치료",
            immunotherapy: "면역 치료",
            cell: "세포 치료",
          },
          strictLocation: {
            ariaLabel: "엄격한 위치",
            label: "엄격한 위치 일치",
          },
        },
        progressLabel: "매칭 진행률",
        paymentRequiredToast:
          "임상시험 매칭 또는 평가를 실행하려면 크레딧을 추가하세요.",
      },
      actions: {
        shareSummaryError:
          "요약본을 생성하려면 최소 하나의 임상 시험을 선택하세요.",
        shareSummaryMismatch:
          "선택한 임상 시험을 더 이상 사용할 수 없습니다. 새로고침 후 다시 시도해 주세요.",
        shareSummaryBuildError:
          "요약본을 생성할 수 없습니다. 다시 시도해 주세요.",
        insufficientData:
          "임상시험 매칭을 실행하려면 문서 또는 자가 보고가 최소 1개 필요합니다.",
        cloudflareError: "Cloudflare 환경을 사용할 수 없습니다.",
        startMatchingError:
          "임상 시험 매칭을 시작할 수 없습니다. 다시 시도해 주세요.",
        currentAssessmentUnavailable:
          "현재 평가는 일시적으로 사용할 수 없습니다. 나중에 다시 시도해 주세요.",
        trialIdRequired: "임상 시험 ID가 필요합니다",
        nctIdRequired: "NCT ID가 필요합니다",
        trialNotFound: "임상 시험을 찾을 수 없습니다",
        assessError: "임상 시험을 평가할 수 없습니다. 다시 시도해 주세요.",
        unsupportedAction: "지원되지 않는 작업입니다.",
      },
      shareSummary: {
        titleTemplate: "{name}용 임상시험 후보 목록",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "휴리스틱 관련성 점수 {score}/100",
        statusTemplate: "상태: {status}.",
        locationTemplate: "위치: {location}.",
        sponsorTemplate: "의뢰자: {sponsor}.",
        matchedTemplate: "순위에 반영된 프로필 정보: {criteria}.",
        missingTemplate: "확인되지 않았거나 누락된 기준: {items}.",
        footer:
          "Polaris는 휴리스틱으로 시험 순위를 정하며 점수는 자격 확률이 아닙니다. 시험 기관과 담당 의료진이 모든 기준을 검토해 참여 자격을 확인해야 합니다.",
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
        availableCredits: "{count} 크레딧{s} 사용 가능",
        freeRunsLeft:
          "{runs}개의 무료 크레딧{s_runs} 남음 ({credits}개의 무료 체험 크레딧{s})",
        purchaseButton: "크레딧 구매",
      },
      empty: {
        title: "맞춤 임상시험 찾는 중",
        description:
          "Polaris가 건강 기록을 분석하면 귀하의 프로필에 맞는 임상시험이 여기에 표시됩니다.",
        ctaLabel: "문서 목록으로 돌아가기",
      },
      wizard: {
        eligibility: {
          title: "관련성 검토",
          description:
            "순위가 매겨진 임상시험과 순서 지정에 사용된 프로필 세부 정보를 검토하세요.",
        },
        filters: {
          title: "필터 및 선택",
          description:
            "위치나 임상 단계 등의 필터를 사용하여 목록을 좁혀보세요.",
        },
        share: {
          title: "요약 공유",
          description: "의사나 돌봄팀과 공유할 수 있는 요약본을 생성합니다.",
        },
      },
      hero: {
        title: "임상 시험 탐색 마법사",
        descriptionTemplate:
          "{name}님, 이 결과는 Polaris 추천과 심층 연구를 결합한 것입니다. 임상시험의 순위 산정 이유를 검토하고, 미확인 기준을 확인하며, 필터를 적용하여 진료팀을 위한 요약본을 만들어 보세요.",
      },
      eligibility: {
        headerTitle: "관련성 순으로 정렬된 임상 시험",
        headerDescriptionTemplate:
          "Polaris가 {total}개의 임상 시험을 분석하고 사용 가능한 건강 프로필 정보를 바탕으로 순위를 매겼습니다.",
        continueToFilters: "필터 단계로 이동",
        labels: {
          location: "위치",
          score: "휴리스틱 관련성 점수",
          matchedCriteria: "순위에 반영된 프로필 정보",
          noCriteria: "기록된 프로필 정보 없음",
          nextSteps: "확인되지 않았거나 누락된 기준",
          nothingOutstanding:
            "확인되지 않은 기준이 기록되지 않았지만 자격은 아직 확정되지 않았습니다",
          matchedOn: "매칭 일시: {time}",
        },
        infoTitle: "Polaris는 임상 시험 참여 자격을 결정하지 않습니다",
        infoDescription:
          "관련성 점수는 사용 가능한 프로필 정보로 시험의 순위를 정하는 휴리스틱이며 자격 확률이 아닙니다. 모든 포함 및 제외 기준을 검토한 뒤 시험 기관과 담당 의료진만 참여 자격을 확인할 수 있습니다.",
        badge: {
          recommendation: "Polaris 추천",
          research: "심층 분석",
        },
        statusUnknown: "상태 알 수 없음",
      },
      csvHeaders: {
        nctId: "NCT ID",
        title: "제목",
        phase: "단계",
        location: "위치",
        decision: "모델 생성 라벨",
        rationale: "근거",
        score: "휴리스틱 관련성 점수 (/100)",
      },
      filterBar: {
        country: "국가",
        decision: "결정",
        phase: "단계",
        exportSelected: "내보내기 ({count})",
        exportCsv: "CSV 내보내기",
        exportPdf: "PDF 내보내기",
        copySelected: "선택 항목 복사 ({count})",
        preparing: "준비 중…",
        showingTemplate: "{count}건의 임상시험",
        all: "전체",
      },
      grouping: {
        targeted: "표적 치료",
        immunotherapy: "면역치료",
        cell: "세포치료",
        other: "기타 임상시험",
        trialCount: "{count}건의 임상시험{s}",
      },
      card: {
        selectAria: "{title} 선택",
        nctPrefix: "NCT",
        score: "휴리스틱 관련성 {score}/100",
        recruiting: "모집 중",
        analysis: "순위 산정 이유",
        assessNow: "지금 평가",
        assessing: "평가 중…",
        matchedCriteria: "순위에 반영된 프로필 정보",
        missingInfo: "확인되지 않았거나 누락된 기준",
        moreTemplate: "외 +{count}건",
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
          scoreLabel: "휴리스틱 관련성 {score}/100",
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
          "강조하고 싶은 임상 시험을 선택하여 돌봄팀이나 의료진에게 보여줄 요약본을 생성하세요.",
        actions: {
          back: "뒤로",
          preparing: "준비 중…",
          copySummary: "요약 복사 ({count}개)",
        },
        info: {
          title: "요약본을 공유하는 이유",
          description:
            "이 요약본은 진료팀 검토를 위해 임상시험 주요 내용, 휴리스틱 관련성 점수, 미확인 기준 및 핵심 세부 정보를 담고 있습니다. 또한 Polaris AI 어시스턴트에 전달하여 질문 준비에 도움을 받을 수도 있습니다.",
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
        title: "임상시험 상세 정보",
        viewOnCtGov: "ClinicalTrials.gov에서 보기",
        close: "닫기",
        sections: {
          overview: "개요",
          eligibility: "관련성 검토",
          criteria: "순위에 반영된 프로필 정보",
          missingInfo: "확인되지 않았거나 누락된 기준",
          whyFit: "순위 산정 이유",
          doubleCheck: "확인해야 할 참여 자격 기준",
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
          decision: "모델 생성 라벨",
          rationale: "근거",
          matchLevel: "휴리스틱 관련성",
          score: "휴리스틱 관련성 점수",
          scoreValueTemplate: "{score}/100",
          matchedOn: "매칭 일시",
          source: "출처",
          origin: "매칭 경로",
          none: "없음",
          notSpecified: "명시되지 않음",
          matchedCriteria: "순위에 반영된 프로필 정보",
          therapyFocus: "치료 유형",
          therapyFocusUnknown: "치료 유형 확인 안 됨",
          needsClarification: "확인되지 않았거나 누락된 기준",
          matchStrength: "휴리스틱 관련성 점수",
          matchedUnknown: "매칭 시점 알 수 없음",
          criteriaMet: "충족",
          criteriaNotMet: "미충족",
          criteriaUnclear: "불명확",
          registryUpdated: "등록 정보 업데이트: {date}",
          scoreBreakdown: "점수 세부 정보",
        },
        summary: {
          title: "요약",
          description: "보호자나 의료진과 공유할 핵심 정보.",
        },
        buttons: {
          rerun: "재평가 실행",
          assessing: "평가 중…",
        },
        notes: {
          safety:
            "Polaris는 참여 자격을 결정하지 않습니다. 관련성 점수는 자격 확률이 아니며, 임상시험 기관과 담당 의사가 전체 기준에 따라 참여 자격 및 일정을 확인해야 합니다.",
          focus:
            "표적치료, 면역치료, 세포치료 임상을 우선 표시합니다. 새 기록이나 바이오마커가 있으면 다시 실행하세요.",
        },
        fallbacks: {
          rationale:
            "Polaris가 사용 가능한 프로필 정보를 검토한 후 관련성 근거가 여기에 표시됩니다.",
          noMissing:
            "확인되지 않았거나 누락된 기준이 기록되지 않았습니다. 이것이 모든 기준을 충족함을 의미하지는 않으며, 임상시험 기관과 담당 의사가 전체 포함 및 제외 기준을 검토해야 합니다.",
        },
        therapyFocus: {
          targeted: "표적치료 중점",
          immunotherapy: "면역치료 중점",
          cell: "세포치료 중점",
        },
      },
    },
    deepSearch: {
      breadcrumb: "심층 검색",
      pageTitle: "심층 검색",
      mobileSummary: {
        text: "의료 연구를 검색하고 건강 기록을 기반으로 출처가 명시된 요약을 받아보세요.",
        nextStep: "새 연구 시작",
      },
      pageDescription:
        "의학 연구를 검색하고 질문 및 기록을 바탕으로 출처가 뒷받침된 요약을 받아보세요. 진료팀과 논의할 인용 출처가 필요할 때 사용하세요.",
      reportModal: {
        userQuestionLabel: "사용자 질문",
        reportTitle: "Polaris 심층 검색 보고서",
        reportSubtitle: "출처가 포함된 심층 문헌 검색",
        clinicalQuestionTitle: "임상 질문",
      },
      newSearch: {
        label: "어떤 주제를 조사할까요?",
        title: "새 검색 시작",
        description:
          "알고 싶은 임상적 질문이나 치료 결정에 대해 설명해 주세요.",
        placeholder:
          "예: CDK4/6 억제제 내성 후 전이성 유방암(ER+/HER2-)에 대한 표적 치료 및 병용 요법 조사",
        button: "심층 검색 시작",
        buttonLoading: "시작하는 중…",
        helper:
          "AI와 Google 검색을 활용하여 3단계 심층 조사를 수행합니다. 광범위한 검색으로 시작하여, 유망한 단서를 깊이 파고들고, 사례 연구와 임상 시험으로 검증합니다.",
        suggestionsLabel: "영감이 필요하신가요?",
        suggestions: [
          "제 암 유형과 단계에 대한 최신 치료 옵션은 무엇인가요?",
          "현재 치료 대안의 부작용과 효과를 비교해 주세요.",
          "제 바이오마커 결과가 치료 옵션에 어떤 의미가 있나요?",
          "제 상태에서 가능한 면역 요법 옵션을 찾아주세요.",
        ],
        placeholderTitle: "첫 번째 심층 검색 시작하기",
        placeholderDescription:
          "연구하고 싶은 내용을 알려주시면 AI와 Google 검색을 이용한 3단계 워크플로우를 실행해 드립니다.",
        badges: {
          geminiWithSearch: "AI + Google 검색",
          rounds: "3단계 조사",
          references: "참고 문헌: 본문 내 출처 + 선별된 출처",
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
        filterPlaceholder: "진단명, 바이오마커 또는 치료법으로 필터링",
        clearFilter: "지우기",
        noMatches: "필터와 일치하는 검색 결과가 없습니다.",
        placeholderTitle: "결과를 보려면 보고서를 선택하세요",
        placeholderDescription:
          "왼쪽 패널을 사용하여 보고서를 다시 열거나 새 쿼리를 작성하세요.",
        viewLatest: "최신 보고서 보기",
      },
      errors: {
        queryTooShort: "연구하고 싶은 내용을 알려주세요(최소 8자).",
        insufficientData:
          "심층 검색을 실행하려면 문서 또는 자가 보고가 하나 이상 필요합니다.",
        unknownAction: "알 수 없는 작업",
        roundSummaryFallback: "이 라운드의 요약을 생성할 수 없습니다.",
      },
      apiErrors: {
        reportIdRequired: "보고서 ID가 필요합니다",
        patientIdRequired: "환자 ID가 필요합니다",
        reportNotFound: "보고서를 찾을 수 없습니다",
      },
      credits: {
        title: "크레딧 필요",
        description:
          "심층 검색을 실행할 크레딧이 부족합니다. 분석 1회당 {credits} 크레딧이 소요됩니다.",
        available: "{count} 크레딧{s} 사용 가능",
        freeTrial:
          "{runs}개의 무료 크레딧{s_runs} 남음 ({credits}개의 무료 체험 크레딧{s_credits})",
        purchase: "크레딧 구매",
      },
      reportViewer: {
        disclaimer:
          "심층 검색은 3단계 자동화 프로세스로 진행됩니다. 결과는 전문적인 의학적 조언을 대체할 수 없습니다.",
        tabs: {
          answer: "답변",
          sources: "출처",
          details: "세부 정보",
        },
        actions: {
          copy: "복사",
          print: "인쇄",
        },
        toasts: {
          copied: "보고서가 클립보드에 복사되었습니다.",
          copyFailed: "보고서를 복사하지 못했습니다.",
        },
        helpers: {
          queued: "심층 검색이 대기열에 있으며 곧 시작됩니다…",
          processing:
            "출처를 조사하고 분석하는 중입니다. 몇 분 정도 소요될 수 있습니다…",
          failed: "검색 중 문제가 발생했습니다. 다시 시도해 주세요.",
          groundingUnavailable:
            "여러 번 시도했지만 연구 출처를 확인할 수 없습니다. 크레딧은 사용되지 않았습니다. 새 검색을 시작하여 다시 시도해 주세요.",
          evidenceValidationFailed:
            "여러 번 시도했지만 연구 근거를 안전하게 검증할 수 없습니다. 크레딧은 사용되지 않았습니다. 새 검색을 시작하여 다시 시도해 주세요.",
        },
        emptyTitle: "심층 검색 보고서",
        emptyDescription: "결과를 보려면 이전 검색을 선택하세요.",
        emptyHelper:
          "새로운 심층 검색을 시작하여 출처가 포함된 맞춤형 보고서를 받아보세요.",
        headerTitle: "AI 심층 검색",
        answer: {
          keySourcesTitle: "주요 출처",
          keySourcesDescription: "이 요약을 뒷받침하는 몇 가지 출처입니다.",
          viewAllSources: "모든 출처 보기",
        },
        status: {
          completed: "완료",
          failed: "실패",
          researching: "조사 중",
          queued: "대기 중",
          round1: "1단계: 전체 탐색 (광범위)",
          round2: "2단계: 심층 분석",
          round3: "3단계: 검증 및 확인",
          generating: "최종 보고서 생성 중…",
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
          awaitingFirst: "1단계 결과를 기다리는 중…",
          queuedTemplate: "{count}단계 대기 중…",
          badgeTemplate: "{n}단계",
          inProgress: "진행 중",
          toggleDetails: "상세 내용 보기/숨기기",
          queryPrefix: "질문:",
          keyFindings: "주요 발견",
          recommendationsTitle: "추천 다음 단계",
        },
        details: {
          technicalTitle: "기술적 세부 정보",
          technicalDescription: "각 연구 단계의 원본 출력(길 수 있음).",
          showTechnicalDetails: "기술적 세부 정보 표시",
          hideTechnicalDetails: "기술적 세부 정보 숨기기",
        },
        mainReport: {
          title: "메인 보고서",
          description: "",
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
        citationsLabel: "출처",
        readyLabel: "보고서 준비됨",
        roundProgressTemplate: "진행률: {done} / {total} 단계",
      },
      citations: {
        empty: "최소 한 단계가 완료되면 출처 목록이 여기에 표시됩니다.",
        viewSource: "원문 보기",
        publishedPrefix: "발행: ",
        accessedPrefix: "접속: ",
      },
    },
    molecularTumorBoard: {
      result: mtbResultCopy,
      breadcrumb: "유전체 보고서 도움말",
      pageTitle: "유전체 보고서 도움말",
      mobileSummary: {
        text: "다음 진료를 준비하는 데 도움이 되도록 병리 및 유전체 보고서의 명확한 요약본을 받아보세요.",
        nextStep: "보고서 생성",
      },
      title: "유전체 보고서 도움말",
      description:
        "병리 및 유전체 보고서를 더 쉽게 요약해 드립니다. 결과를 확인하거나 진료팀에 물어볼 질문을 준비할 때 사용하세요.",
      printHeader: {
        title: "Polaris 분자 종양 보드 보고서",
        subtitle: "병리 및 유전체의 정밀 종양학 해석",
      },
      actions: {
        generate: "보고서 생성",
        refresh: "상태 새로고침",
        openDocuments: "문서 열기",
        recheckSources: "보고서 다시 확인",
        creditCost: "보고서당 {credits} 크레딧 사용.",
        copy: "보고서 복사",
        retry: "생성 재시도",
        print: "보고서 인쇄",
      },
      requirements: {
        pathology: "병리 보고서",
        genomics: "유전/돌연변이 보고서",
        found: "확인됨",
        missing: "없음",
        updatedLabel: "업데이트됨",
        missingPathology:
          "병리 보고서를 업로드하세요(또는 문서 유형에 “pathology”라고 표시).",
        missingGenomics:
          "유전체/돌연변이 보고서를 업로드하세요(또는 문서 유형에 “genomic”, “mutation”, “NGS”라고 표시).",
        hint: "팁: 보고서를 업로드했는데 감지되지 않으면 문서 상세(문서 → 작업 → 자세히 보기)에서 제목 또는 문서 유형에 “pathology”와 “genomic”을 포함하도록 업데이트하세요.",
      },
      sections: {
        executive: "핵심 임상 요약",
        variants: "변이 분석 및 생물학적 의의",
        pathway: "경로 분석",
        therapeutic: "치료적 함의",
        immunotherapy: "면역요법 평가",
        cellTherapy: "세포 치료 평가",
        hereditary: "유전성 암 위험",
        references: "참고 문헌",
        patientBottomLine: "환자용 핵심 요약",
        caseFacts: "보고서에서 읽은 내용(사실만)",
        keyTakeaways: "핵심 포인트(지금 가장 중요한 것)",
        variantInterpretation: "변이별 해석(변화별)",
        trials: "임상시험",
        nextSteps: "다음 단계 + 진료팀에 물어볼 질문",
        uncertainty: "누락 데이터 / 불확실성",
      },
      sectionsShort: {
        executive: "요약",
        variants: "변이",
        pathway: "경로",
        therapeutic: "치료",
        immunotherapy: "면역요법",
        cellTherapy: "세포치료",
        hereditary: "유전",
        references: "참고",
        patientBottomLine: "요약",
        caseFacts: "사실",
        keyTakeaways: "핵심",
        variantInterpretation: "변이 상세",
        trials: "시험",
        nextSteps: "다음",
        uncertainty: "불확실",
      },
      patientOverview: {
        backToOverview: "개요로 돌아가기",
        disclaimerTitle: "중요",
        disclaimerDescription:
          "이 보고서는 정보 제공용이며 불완전할 수 있습니다. 원본 보고서에서 세부 사항을 확인하고 진료팀과 상의하세요.",
        summaryTitle: "쉬운 말로",
        summaryDescription:
          "병리 및 유전체 보고서를 바탕으로 한 간단한 요약입니다.",
        summaryEmpty:
          "이 보고서에서 짧은 요약 섹션을 찾지 못했습니다. 자세한 내용은 전체 보고서를 열어 확인하세요.",
        factsTitle: "보고서에서 읽은 내용",
        factsDescription:
          "업로드한 병리/유전체 텍스트에서 직접 추출한 결과입니다.",
        factsEmpty:
          "명시적인 '사실만' 섹션을 찾지 못했습니다. 자세한 내용은 전체 보고서를 확인하세요.",
        keyTakeawaysTitle: "지금 가장 중요한 것",
        keyTakeawaysDescription:
          "다음 종양내과 진료에서 논의할 주요 소견입니다.",
        keyTakeawaysEmpty:
          "핵심 포인트 섹션을 찾지 못했습니다. 자세한 내용은 전체 보고서를 확인하세요.",
        variantsTitle: "언급된 주요 유전자 변화",
        variantsDescription:
          "이상해 보이는 부분이 있으면 원본 유전체 보고서를 참고하세요(OCR에 오류가 있을 수 있습니다).",
        variantsEmpty:
          "전체 유전자/변이 분석을 확인하려면 전체 보고서를 여세요.",
        openVariantDetails: "유전자/변이 세부 정보 열기",
        nextStepsTitle: "다음에 할 일",
        nextStepsDescription:
          "이 보고서를 안전하게 활용하기 위한 몇 가지 제안입니다.",
        nextSteps: [
          "다음 진료 때 이 보고서를 가져가세요(또는 가족 및 보호자와 공유하세요).",
          "지금 가장 중요한 유전자 변화가 무엇인지, 불확실한 것이 있는지 물어보세요.",
          "상황에 적용될 수 있는 표적치료, 면역치료, 임상시험에 대해 물어보세요.",
          "본인 또는 가족에게 유전 상담이 권장되는지 물어보세요.",
        ],
        uncertaintyTitle: "불확실하거나 누락된 점",
        uncertaintyDescription:
          "해석을 바꿀 수 있는 데이터 공백이나 모호함입니다.",
        uncertaintyEmpty:
          "명시적인 불확실성 섹션을 찾지 못했습니다. 자세한 내용은 전체 보고서를 확인하세요.",
        openReferences: "참고 문헌 보기",
        openClinicalDetails: "전체 보고서 보기",
        questionsTitle: "질문",
        questionsDescription: "진료팀과의 대화를 안내하는 데 활용하세요.",
        questions: [
          "치료 결정을 위해 가장 중요한 소견은 무엇인가요?",
          "보고서에 근거했을 때 불확실하거나 누락된 결과가 있나요?",
          "표적치료나 임상시험을 물어봐야 할 소견이 있나요?",
          "제 경우 면역치료가 도움이 될 가능성이 있나요? 그 이유는 무엇인가요?",
          "유전성 암 위험에 대해 유전 상담을 고려해야 하나요?",
        ],
      },
      history: {
        title: "기록",
        description: "이전 종양 보드 보고서를 다시 엽니다.",
        empty: "아직 종양 보드 보고서가 없습니다.",
        runLabel: "실행",
        reportReadyLabel: "보고서 준비 완료",
        runNumberTemplate: "실행 #{id}",
      },
      viewer: {
        title: "보고서",
        description: "최신 분자 분석 상태를 가져오려면 새로고침하세요.",
        documentsLabel: "문서",
        empty: "상태와 결과를 보려면 실행을 선택하세요.",
        emptyDescription:
          "기록에서 실행을 선택하거나 새 분석을 시작해 여기에서 결과를 확인하세요.",
        runCreated: "생성일",
        deepResearchAgent: "AI 분자 종양 보드",
        processingHint:
          "분자 분석이 진행 중입니다. 잠시 후 새로고침하여 보고서를 가져오세요.",
        queuedHint:
          "대기열에 있습니다. 곧 새로고침하여 진행 상황을 확인하세요.",
        failedHint:
          "분석 작업이 실패했습니다. 보고서를 확인한 후 다시 실행할 수 있습니다.",
        emptyReportHint:
          "아직 보고서가 없습니다. 완료 여부를 확인하려면 새로고침하세요.",
        references: {
          openSource: "출처 열기",
          empty:
            "번호가 매겨진 참고 문헌을 자동으로 파싱하지 못했습니다. 아래에 참고 문헌 원문 마크다운을 표시합니다.",
        },
      },
      status: {
        queued: "대기 중",
        processing: "연구 중",
        completed: "완료",
        failed: "실패",
      },
      errors: {
        unknown_intent: "알 수 없는 작업입니다.",
        missing_sources:
          "병리 보고서와 유전체/돌연변이 보고서를 모두 업로드하세요.",
        task_id_required: "작업 ID가 필요합니다.",
        payment_required: "보고서를 생성하려면 크레딧을 추가하세요.",
        unknown_error: "알 수 없는 오류가 발생했습니다.",
      },
      toasts: {
        started: "분자병리 해석을 시작했습니다.",
        refreshed: "상태가 새로고침되었습니다.",
        alreadyLatest: "최신 보고서가 이미 현재 입력 내용과 일치합니다.",
        failed: "문제가 발생했습니다. 다시 시도해주세요.",
        paymentRequired:
          "보고서를 생성하려면 크레딧을 추가하세요. 이번 분석에는 {credits} 크레딧이 사용됩니다.",
        copied: "보고서가 클립보드에 복사되었습니다.",
      },
    },
    guidelines: {
      versionTemplate: "버전 {version}",
      versionWithDateTemplate: "버전 {version} ({date})",
      printHeader: {
        title: "Polaris 가이드라인 분석 보고서",
        subtitle: "NCCN 기반 치료 가이드라인 준수 분석",
      },
      markdown: {
        executiveSummary: "요약",
        diagnosis: "진단",
        oneLineSummary: "한 줄 요약",
        tnmStaging: "TNM 병기",
        molecularProfile: "분자 프로필",
        criticalDataGaps: "핵심 데이터 공백",
        treatmentStrategy: "치료 전략",
        treatmentPaths: "치료 경로",
        suggestedTimeline: "권장 일정",
        clinicalTrialKeywords: "임상시험 키워드",
        toxicitySafety: "독성 및 안전 관리",
        sideEffectMatrix: "부작용 매트릭스",
        prehabilitationPlan: "사전 재활 계획",
        holisticCare: "전인적 관리",
        nutritionStrategy: "영양 전략",
        supplementInteractions: "보조제 상호작용",
        psychosocial: "사회심리적 지원",
        labels: {
          tumor: "종양",
          nodes: "림프절",
          metastasis: "전이",
          clinicalStage: "임상 병기",
          stageExplanation: "병기 설명",
          visualImplication: "영상학적 의미",
          prognosticImplication: "예후적 의미",
          urgency: "긴급도",
          mechanism: "기전",
          protocol: "프로토콜",
          contraindications: "금기 사항 주의",
          estimatedDuration: "예상 기간",
          description: "설명",
          phase: "단계",
          keywords: "키워드",
          acute: "급성",
          cumulative: "누적",
          longTerm: "장기",
          timing: "시기",
          rationale: "근거",
          dietaryApproach: "식이 요법",
          recommendations: "권장 사항",
          biomarker: "바이오마커",
          result: "결과",
          type: "유형",
          significance: "임상적 유의성",
          interaction: "상호작용",
          missingTest: "누락된 검사",
          heritableRiskAnalysis: "유전적 위험 분석",
          familialPattern: "가족력 패턴",
          caregiverGuidance: "보호자 가이드",
          context: "맥락",
          doctorDiscussionGuide: "의사 상담 가이드",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "진단 요약",
          },
          tnm: {
            title: "TNM 병기 심층 분석",
            tumor: "T - 종양",
            visualImplication: "영상학적 의미:",
            nodes: "N - 림프절",
            prognosticImplication: "예후적 의미:",
            metastasis: "M - 전이",
            clinicalStage: "임상 병기 그룹",
            notAvailable: "TNM 병기 정보가 없습니다",
            notAvailableDesc:
              "병기 관련 세부 정보가 의료 기록에서 확인되지 않았습니다. 정확한 병기 정보를 위해 담당 종양 전문의와 상의해 주세요.",
          },
          molecular: {
            title: "분자 및 생물학적 프로필(‘지문’)",
            understanding: "바이오마커 이해:",
            prognosticLabel: "예후 마커:",
            prognosticDesc: "질환의 공격성을 나타냅니다",
            predictiveLabel: "예측 마커:",
            predictiveDesc: "어떤 약물이 가장 효과적인지 나타냅니다",
            bothLabel: "둘 다:",
            bothDesc: "예후 및 예측 가치가 모두 있는 마커",
          },
          gaps: {
            title: "중요 데이터 공백(조치 필요)",
            nextSteps: "다음 단계:",
            requestTests:
              "이 검사를 즉시 담당 종양 전문의에게 요청하세요. 최적의 치료 계획을 위해 NCCN 가이드라인에서 요구하는 검사입니다.",
          },
        },
        doctorQuestions: {
          title: "의사 상담 가이드",
          howToUse: {
            title: "이 가이드 사용 방법:",
            description:
              "이 질문들은 귀하의 의료 상황에 맞춰 구성되어 있으며, 담당 종양 전문의와 생산적인 대화를 나누는 데 도움이 되도록 설계되었습니다. 메모로 복사하거나 이 페이지를 인쇄해 진료 시 가져가셔도 됩니다.",
          },
          copyAll: "모든 질문 복사",
          critical: {
            title: "핵심 질문",
            description:
              "빠르게 확인해야 하거나 치료에 매우 중요한 사항을 다루는 질문들입니다.",
          },
          important: {
            title: "중요 질문",
            description:
              "중요한 치료 결정을 명확히 하고 치료 계획을 최적화하는 데 도움이 되는 질문들입니다.",
          },
          helpful: {
            title: "도움 되는 질문",
            description:
              "추가적인 통찰을 제공하고 상태와 치료를 더 잘 이해하는 데 도움이 되는 질문들입니다.",
          },
          noQuestions:
            "특정 질문이 확인되지 않았습니다. 치료 계획과 우려 사항은 담당 종양 전문의와 상의해 주세요.",
          whyMatters: "왜 중요한가:",
          copied: "복사됨!",
          copy: "복사",
          toasts: {
            questionCopied: "질문이 클립보드에 복사되었습니다",
            allCopied: "모든 질문이 클립보드에 복사되었습니다",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "준수",
            partiallyCompliant: "부분 준수",
            needsOptimization: "최적화 필요",
            criticalGaps: "중대한 공백",
          },
          overallAssessment: {
            title: "종합 평가",
            statusLabel: "NCCN 준수 상태:",
            scoreLabel: "준수 점수:",
            scoreVisualization: "점수 시각화:",
          },
          summary: {
            title: "요약",
          },
          insights: {
            title: "이 보고서 구성",
            diagnosis: {
              title: "정밀 진단",
              description: "TNM 병기, 분자 프로필, 데이터 공백",
            },
            treatment: {
              title: "치료 전략",
              description: "근거 기반 치료 옵션, 일정, 임상 시험",
            },
            toxicity: {
              title: "독성 관리",
              description: "부작용 프로필과 치료 전 준비 단계",
            },
            holistic: {
              title: "전인적 케어",
              description: "영양 전략, 보충제 상호작용, 가족 고려사항",
            },
            questions: {
              title: "의사 상담 질문",
              description: "상황에 맞춘 우선순위 질문",
            },
            trials: {
              title: "임상 시험",
              keyword: "임상 시험 매칭 키워드",
              keywordSingular: "임상 시험 매칭 키워드",
              keywordPlural: "임상 시험 매칭 키워드",
              identified: "확인됨",
            },
          },
          disclaimer: {
            title: "📋 이 보고서는 이해를 돕기 위한 자료입니다",
            description:
              "이 종합 분석은 진단과 치료 옵션을 깊이 이해하도록 돕기 위한 것입니다. 전문적인 의료 조언을 대체하지 않습니다. 치료 결정을 내리기 전에 반드시 이 보고서 내용을 의료진과 상의해 주세요.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "가족력 가능성 높음(유전)",
            possiblyFamilial: "가족력 가능성 있음",
            likelySporadic: "산발적 가능성 높음(비유전)",
          },
          nutritional: {
            title: "영양 정밀화",
            dietaryApproach: "식이 전략:",
            specificRecommendations: "구체적 권장 사항:",
            supplementInteractions: "보충제 상호작용:",
            important: "중요:",
            supplementWarning:
              "일부 보충제는 치료에 영향을 줄 수 있습니다. 어떤 보충제, 허브, 비타민이든 복용하기 전에 이 목록을 담당 종양 전문의와 함께 검토하세요.",
            notAvailable: "영양 전략 정보가 없습니다",
            table: {
              supplement: "보충제",
              interaction: "상호작용",
              recommendation: "권장",
            },
          },
          psychosocial: {
            title: "심리사회적 및 가족 고려사항",
            heritableRisk: "유전 위험 분석:",
            geneticCounseling: "유전 상담 권장:",
            geneticCounselingDesc:
              "분석 결과에 따라 유전 상담 및 유전자 검사가 도움이 될 수 있습니다. 이는 치료 결정과 가족 구성원의 검진 권고에 영향을 줄 수 있는 유전성 암 증후군(예: 린치 증후군, BRCA 변이)을 확인하는 데 도움이 됩니다.",
            caregiver: "보호자에게:",
          },
        },
        toxicity: {
          matrix: {
            title: "개인 맞춤 부작용 매트릭스",
            understanding: "부작용 이해:",
            acuteLabel: "급성/즉시:",
            acuteDesc:
              "치료 중 또는 치료 직후 발생하는 부작용(예: 오심, 주입 반응)",
            cumulativeLabel: "누적:",
            cumulativeDesc:
              "반복 투여로 시간이 지날수록 악화되거나 누적되는 부작용(예: 신경병증, 피로, 빈혈)",
            longTermLabel: "장기/잠복:",
            longTermDesc:
              "치료 후 수개월~수년 뒤 나타날 수 있는 부작용(예: 심장 독성, 2차 악성종양)",
            importantNote: "중요 안내:",
            importantNoteDesc:
              "이 부작용들은 제안된 치료 계획의 특정 약물에 매핑되어 있습니다. 모든 환자가 모든 부작용을 겪는 것은 아닙니다. 의료진이 면밀히 모니터링하며 발생하는 부작용을 관리하기 위한 지지 치료를 제공합니다.",
          },
          prehab: {
            title: "사전 준비(프리해빌리테이션) 계획",
            preparing: "치료 준비:",
            preparingDesc:
              "치료 시작 전에 시행하여 위험을 줄이고 치료에 대한 신체 준비를 최적화하기 위한 항목입니다. 각 항목을 의료진과 상의하세요.",
            notAvailable:
              "현재 확인된 구체적인 프리해빌리테이션 권장 사항이 없습니다.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "치료 결정 트리",
            understanding: "치료 경로 이해:",
            understandingDesc:
              "NCCN 가이드라인은 여러 치료 접근법을 제시합니다. 아래의 각 경로는 서로 다른 고려 사항을 가진 유효한 치료 전략입니다. 귀하의 상황에 가장 적합한 경로를 담당 종양 전문의와 상의하세요.",
            notAvailable:
              "치료 결정 트리를 사용할 수 없습니다. 치료 옵션은 담당 종양 전문의와 상의해 주세요.",
          },
          timeline: {
            title: "치료 일정",
            phases: "치료 단계:",
            phasesDesc:
              "이 일정은 예상되는 치료 순서와 각 단계의 추정 기간을 보여줍니다. 실제 일정은 치료 반응과 부작용에 따라 달라질 수 있습니다.",
            notAvailable: "치료 일정이 없습니다",
          },
          trials: {
            title: "임상 시험 매칭",
            howToFind: "관련 임상 시험 찾는 방법:",
            howToFindDescPrefix: "이 키워드로 ",
            howToFindDescSuffix:
              "에서 검색하거나, 특정 변이에 맞는 임상 시험이 있는지 담당 종양 전문의에게 문의하세요.",
            keywords: "검색 키워드:",
          },
        },
        utils: {
          priority: {
            critical: "매우 중요",
            important: "중요",
            helpful: "유용",
            unknown: "알 수 없는 우선순위",
          },
          urgency: {
            immediate: "즉시",
            high: "높음",
            moderate: "보통",
            unknown: "알 수 없는 긴급도",
          },
          markerType: {
            prognostic: "예후",
            predictive: "예측",
            both: "둘 다",
            unknown: "알 수 없는 마커",
          },
          biomarkerTable: {
            empty: "확인된 분자 마커가 없습니다",
            biomarker: "바이오마커",
            result: "결과",
            significance: "임상적 의미",
          },
          timeline: {
            notAvailable: "치료 일정이 없습니다",
          },
          treatmentPath: {
            protocol: "프로토콜:",
            mechanism: "작용 기전:",
            evidence: "근거 수준:",
            contraindications: "금기 경고",
          },
          sideEffectMatrix: {
            empty: "부작용 정보가 없습니다",
            drug: "약물",
            acute: "급성(즉시)",
            cumulative: "누적(시간 경과)",
            longTerm: "장기/잠복",
          },
          prehab: {
            empty: "프리해빌리테이션 권장 사항이 없습니다",
            timing: "시기:",
          },
        },
      },
      common: {
        unknown: "알 수 없음",
      },
      breadcrumb: "가이드라인",
      pageTitle: "가이드라인 분석",
      mobileSummary: {
        text: "표준 진료 가이드라인에 대한 AI 기반 기록 분석으로 최적화 경로를 파악합니다.",
        nextStep: "분석 실행",
      },
      pageDescription:
        "기록을 표준 치료 지침(예: NCCN)과 비교하고 담당 의사에게 질문할 내용을 확인해 보세요. 진료를 준비하거나 치료 계획을 검토할 때 활용하세요.",
      empty: {
        title: "가이드라인 분석 진행 중",
        description:
          "새 문서 처리가 완료되는 즉시 기록된 치료 내용을 NCCN 경로와 자동으로 비교합니다. 추가 기록을 업로드하면 스코어카드가 더욱 정밀해집니다.",
        cta: "문서 열기",
      },
      secondOpinion: {
        title: "AI 2차 소견",
        form: {
          placeholder: "선택 사항: 구체적인 질문이나 우려 사항을 적어주세요",
          generate: "2차 소견 생성",
          generating: "생성 중…",
        },
        toasts: {
          draftedTitle: "2차 소견 초안 생성됨",
          draftedDescription: "이 가이드라인에 대한 임상 요약을 추가했습니다.",
          errorTitle: "생성 실패",
          errorDescription: "잠시 후 다시 시도해 주세요.",
        },
        display: {
          draftedAtTemplate: "작성 일시: {time}",
          recently: "방금 전",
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
          restartPending: "다시 시작 중…",
          restartToastTitle: "재시작 요청됨",
          restartToastDescription:
            "NCCN 스코어카드를 다시 생성하고 있습니다. 잠시 후 이 페이지를 새로고침하여 업데이트된 결과를 확인하세요.",
          restartToastErrorTitle: "재시작 실패",
          restartToastErrorDescription:
            "분석을 다시 시작할 수 없습니다. 잠시 후 다시 시도하거나 돌봄팀에 문의하세요.",
          analyzeToastTitle: "분석 시작됨",
          analyzeToastDescription:
            "NCCN 일치도를 다시 계산하고 있습니다. 곧 확인하실 수 있습니다.",
          analyzeToastErrorTitle: "분석 시작 실패",
          analyzeToastErrorDescription:
            "다시 시도하거나 돌봄팀에 문의해 주세요.",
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
          initializing: "초기화 중…",
          loadingContext: "환자 컨텍스트 로드 중…",
          analyzingCompliance: "일치도 분석 중…",
          pending: "대기 중…",
        },
        alignmentScore: "일치 점수: {score} / 100",
      },
      selection: {
        step1Title: "1단계: 가이드라인 선택",
        step1Description:
          "치료 계획을 분석할 NCCN 임상 가이드라인을 선택하세요.",
        getSuggestions: "AI 추천 받기",
        getSuggestionsLoading: "AI 추천을 불러오는 중…",
        dividerLabel: "또는",
        browseAllLabelTemplate: "모든 가이드라인 보기 ({count})",
        previousAnalysesTitle: "이전 분석",
        previousAnalysesAnalyzedTemplate: "{time}에 분석됨",
        selectedGuidelineTitle: "선택된 가이드라인",
        changeButtonLabel: "변경",
        analysisReportTitle: "분석 보고서",
        step2DescriptionTemplate:
          "치료 계획을 NCCN {guideline} 가이드라인과 비교해 분석합니다.",
        runAnalysis: "▶ 분석 실행",
        runAnalysisLoading: "분석을 시작하는 중…",
        dialog: {
          title: "AI 추천 가이드라인",
          description: "의료 문서와 건강 프로필을 기반으로 합니다",
          analyzing: "건강 데이터를 분석하는 중…",
          errorHint:
            "의료 문서를 업로드하거나 처리가 끝날 때까지 기다린 후 다시 시도해 주세요.",
          confidenceLabel: "신뢰도:",
          select: "선택",
          cancel: "취소",
          browseAll: "모든 가이드라인 보기",
          emptyLoading: "AI 추천을 생성하는 중…",
          emptyNoSuggestions:
            "추천 항목이 없습니다. 먼저 의료 문서를 업로드해 주세요.",
          paymentRequiredToast:
            "AI 제안을 계속 사용하려면 크레딧을 추가하세요.",
          paymentRequiredMessage: "AI 제안을 받으려면 크레딧이 필요합니다.",
          snapshotMissingError:
            "아직 처리된 문서를 찾을 수 없습니다. 의료 기록을 업로드하고 처리가 완료될 때까지 기다려 주세요.",
          genericError: "AI 제안을 가져오지 못했습니다. 다시 시도해 주세요.",
        },
        toasts: {
          guidelineSelectedTemplate: "선택됨: {guideline}",
        },
        languageMismatch: {
          title: "이전 분석 언어가 계정 언어와 더 이상 일치하지 않습니다",
          description:
            "계정 언어가 유일한 기준입니다. 일부 이전 가이드라인 분석/작업이 다른 언어로 생성되어 여기서는 숨겨집니다.",
          regenerateButton: "계정 언어로 다시 생성",
          selectHint:
            "가이드라인을 선택한 뒤 새 분석을 실행해 현재 계정 언어로 결과를 새로 고치세요.",
        },
        creditsRequired: {
          title: "크레딧 필요",
          descriptionTemplate:
            "이 분석을 실행할 크레딧이 부족합니다. 분석 1회당 {credits} 크레딧이 소요됩니다.",
          button: "크레딧 구매",
        },
        allGuidelines: {
          title: "모든 NCCN 가이드라인",
          description: "상태와 가장 잘 일치하는 가이드라인을 선택하세요",
        },
      },
      analysis: {
        inProgressTitle: "분석 진행 중",
        inProgressDescriptionFallback: "가이드라인 분석을 처리하는 중입니다…",
        reportTitle: "360도 전략 보고서",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "의료 조언 아님",
          disclaimerDescription:
            "정보 제공용입니다. 기록이 누락되면 불완전할 수 있으며, 의료 서비스를 대신할 수 없습니다.",
          summaryTitle: "이 내용의 핵심",
          summaryDescription: "업로드한 기록을 바탕으로 한 간단한 개요입니다.",
          nextStepsTitle: "다음에 할 일",
          nextStepsDescription:
            "다음 진료를 준비하는 데 도움이 되는 몇 가지 대화 포인트입니다.",
          nextStepsBringToVisit:
            "다음 진료 때 이 내용을 가져가서 의사와 함께 검토하세요.",
          nextStepsUseQuestions: "아래 질문을 참고해 대화를 이어가세요.",
          missingInfoTitle: "중요할 수 있는 누락 정보",
          missingInfoNone: "이 보고서에서는 누락된 검사가 표시되지 않았습니다.",
          openClinicalDetails: "임상 세부 정보 열기",
          showClinicalDetails: "임상 세부 정보 보기",
          hideClinicalDetails: "임상 세부 정보 숨기기",
          clinicalDetailsTitle: "임상 세부 정보(선택)",
          clinicalDetailsDescription:
            "진료팀과 함께 확인할 수 있는 자세한 섹션입니다.",
          questionsTitle: "의사에게 물어볼 질문",
          questionsDescription: "이 보고서에서 뽑은 핵심 질문입니다.",
          questionsEmpty:
            "특정 질문이 생성되지 않았습니다. 기록을 더 추가한 뒤 다시 시도하거나, 다음에 무엇에 집중해야 하는지 의사에게 물어보세요.",
          viewAllQuestions: "모든 질문 보기",
        },
        toasts: {
          copied: "보고서가 클립보드에 복사되었습니다.",
          copyFailed: "보고서를 복사하지 못했습니다.",
        },
        actions: {
          copyFullReport: "전체 보고서 복사",
          printReport: "보고서 인쇄",
        },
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
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "분석 진행률",
        estimatedTime: "일반적으로 30-60초가 소요됩니다.",
        takingLonger: "평소보다 오래 걸리고 있습니다. 기다려 주세요…",
        canLeave: "아직 처리 중입니다. 이 페이지를 안전하게 나가셔도 됩니다.",
        retryAttemptTemplate: "재시도 {current}/{max}",
        stages: {
          queued: {
            title: "대기 중",
            description: "분석이 곧 시작됩니다…",
          },
          preparing: {
            title: "준비 중",
            description: "환자 상황과 의료 기록을 불러오는 중…",
          },
          analyzing: {
            title: "분석 중",
            description: "치료 계획을 NCCN 가이드라인과 비교 중…",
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
            "분석에 실패했습니다. 다시 시도하거나 문제가 계속되면 돌봄팀에 문의하세요.",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "2차 소견",
      metaTitle: "독립적인 2차 소견",
      title: "독립적인 2차 소견",
      description:
        "진료 기록에 기재된 진단과 치료 계획을 최근 연구 결과와 함께 검토합니다.",
      studyEvidenceUnavailable:
        "최근 연구를 검증할 수 없어 업로드한 진료 기록만으로 검토했습니다.",
      languageMismatch: {
        title: "이전 분석 언어가 계정 언어와 더 이상 일치하지 않습니다",
        description:
          "다른 언어로 작성된 이전 2차 소견은 여기에 표시되지 않습니다.",
        regenerateButton: "가이드라인으로 이동해 다시 생성",
      },
      printHeader: {
        title: "Polaris 세컨드 오피니언 보고서",
        subtitle: "진단 및 치료 계획에 대한 독립적 AI 검토",
      },
      reportActions: {
        copyFullReport: "전체 보고서 복사",
        printReport: "보고서 인쇄",
      },
      emptyTitle: "아직 가이드라인 분석 내역이 없습니다",
      emptyDescription:
        "2차 소견을 이용하려면 먼저 가이드라인 분석을 실행해 주세요.",
      section: {
        latestAnalysisTemplate: "최근 분석 {time}",
        generatedTemplate: "{time} 생성됨",
        unknownTime: "알 수 없음",
        carePlanLabel: "내 치료 계획",
        currentPlanDescription:
          "최신 진료 기록을 자동으로 사용합니다—가이드라인 선택이 필요 없습니다.",
        latestRecordsTitle: "최신 의료 기록 사용—사전 분석 불필요.",
        latestRecordsSubtitle: "최신 기록에 자동으로 연결됩니다.",
        viewDefaultQuestions: "기본 질문 보기",
        cardTitle: "독립적인 2차 소견",
        noReportData: "보고서 데이터가 없습니다.",
        inProgressTitle: "2차 소견 생성 중",
        inProgressDescriptionFallback: "2차 소견을 처리하고 있습니다…",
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
            title: "치료 방침 부합도:",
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
      patientOverview: {
        disclaimerTitle: "의료 조언 아님",
        disclaimerDescription:
          "정보 제공용입니다. 기록이 누락되면 불완전할 수 있으며, 의료 서비스를 대신할 수 없습니다.",
        summaryTitle: "이 내용의 핵심",
        summaryDescription: "귀하의 기록을 바탕으로 한 간단한 개요입니다.",
        keyTakeawaysTitle: "핵심 요점",
        nextStepsTitle: "다음에 할 일",
        nextStepsDescription:
          "의사와 함께 확인할 수 있는 몇 가지 권장 다음 단계입니다.",
        actionsEmpty: "이 보고서에는 구체적인 다음 단계가 나열되지 않았습니다.",
        viewActionPlan: "전체 실행 계획 보기",
        questionsTitle: "의사에게 물어볼 질문",
        questionsDescription: "이 보고서에서 뽑은 핵심 질문입니다.",
        questionsEmpty:
          "특정 질문이 생성되지 않았습니다. 기록을 더 추가한 뒤 다시 시도하거나, 다음에 무엇에 집중해야 하는지 의사에게 물어보세요.",
        viewAllQuestions: "모든 질문 보기",
        showClinicalDetails: "임상 세부 정보 보기",
        hideClinicalDetails: "임상 세부 정보 숨기기",
        clinicalDetailsTitle: "임상 세부 정보(선택)",
        clinicalDetailsDescription:
          "진료팀과 함께 확인할 수 있는 자세한 섹션입니다.",
      },
      tabs: {
        overview: "요약",
        diagnosis: "진단",
        treatment: "치료",
        critical: "주요 이슈",
        actions: "실행",
        candid: "솔직한 평가",
      },
      report: {
        fallback: {
          executiveSummary:
            "이 2차 소견은 전체 세부 정보를 불러올 수 없습니다. 최신 인사이트가 필요하면 분석을 다시 실행해 주세요.",
          diagnosticCertaintyExplanation:
            "진단 확실성에 대한 세부 정보는 이 보고서에서 사용할 수 없습니다.",
          diagnosticQuality: "진단 품질에 대한 메모가 제공되지 않았습니다.",
          treatmentAssessment: "치료 평가 세부 정보가 이 보고서에 없습니다.",
          alignmentWithStandards: "표준과의 일치 여부가 제공되지 않았습니다.",
          candidAssessment: "솔직한 평가는 사용할 수 없습니다.",
        },
        badges: {
          severity: {
            critical: "심각",
            high: "높음",
            moderate: "보통",
          },
          priority: {
            critical: "최우선",
            important: "중요",
            helpful: "도움됨",
          },
          urgency: {
            immediate: "즉시",
            high: "높음",
            moderate: "보통",
            routine: "정기",
          },
          confidence: {
            high: "높은 신뢰도",
            moderate: "보통 신뢰도",
            low: "낮은 신뢰도",
          },
        },
        likelihood: {
          unknown: "알 수 없음",
        },
        executiveSummary: {
          headerTitle: "독립적 세컨드 오피니언",
          labels: {
            overallConfidence: "전체 신뢰도:",
            diagnosticCertainty: "진단 확실성:",
          },
          sections: {
            executiveSummaryTitle: "요약 보고서",
            keyTakeawaysTitle: "핵심 요약",
            reportContainsTitle: "보고서 포함 내용",
            diagnosticReviewTitle: "진단 검토",
            treatmentOptionsTitle: "치료 옵션",
            criticalIssuesTitle: "주요 이슈",
            actionableGuidanceTitle: "실행 가이드",
          },
          stats: {
            diagnosticTemplate:
              "{differentials}개의 감별 진단, {tests}개의 권장 검사",
            treatmentTemplate:
              "{alternatives}개의 대체 치료법, {trials}개의 임상 시험 매칭",
            criticalTemplate:
              "{redFlags}개의 주의 신호 확인, {gaps}개의 치료 공백 발견",
            actionableTemplate:
              "{questions}개의 의료진 질문, {actions}개의 환자 실행 지침",
          },
          disclaimer: {
            title: "📋 본 보고서는 독립적 세컨드 오피니언입니다",
            description:
              "이 분석은 귀하의 사례에 대해 새롭고 독립적인 임상적 관점을 제공합니다. 이는 귀하가 의료진에게 더 나은 질문을 하고 더 정보에 입각한 결정을 내릴 수 있도록 돕기 위해 설계되었습니다. 치료법을 변경하기 전에 반드시 담당 의사와 본 보고서의 내용을 상담하십시오.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "높은 확실성",
            moderate: "보통 확실성",
            needsVerification: "확인 필요",
            unavailable: "평가 불가",
          },
          titles: {
            certaintyAssessment: "진단 확실성 평가",
            differentialDiagnoses: "감별 진단",
            recommendedTests: "권장 추가 검사",
            summary: "진단 평가 요약",
          },
          labels: {
            assessment: "평가:",
            confidence: "신뢰 수준:",
            explanation: "설명:",
            diagnosticDataQuality: "진단 데이터 품질:",
          },
          differentialDiagnoses: {
            calloutTitle: "감별 진단 이해하기:",
            calloutDescription:
              "이는 현재의 증상이나 소견을 설명할 수 있는 다른 잠재적 질환들입니다. 가능성은 가용 데이터를 바탕으로 각 대안이 얼마나 타당한지를 나타냅니다. 우려 사항이 있다면 담당 의사와 상담하십시오.",
            empty: "확인된 대체 진단 없음",
            columns: {
              condition: "질환",
              clinicalReasoning: "임상적 근거",
            },
          },
          recommendedTests: {
            calloutTitle: "추가 검사가 중요한 이유:",
            calloutDescription:
              "이 검사들은 진단 확실성을 높이거나, 치료법 선택을 돕거나, 다른 진단을 배제하는 데 도움이 될 수 있습니다. 검사는 시급성에 따라 우선순위가 정해집니다. 귀하의 상황에 적합한 검사가 무엇인지 담당 의사와 상의하십시오.",
            empty: "현재 권장되는 추가 검사 없음",
            columns: {
              test: "검사명",
              whyItHelps: "도움이 되는 이유",
            },
          },
          summary: {
            goodTitle: "✓ 견고한 진단 토대",
            goodDescription:
              "가용 데이터를 바탕으로 진단이 높은 확실성으로 확립된 것으로 보입니다. 중요한 대체 진단이나 추가 검사 공백은 발견되지 않았습니다.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "현재 치료 접근법 평가",
            alternativeOptions: "대체 치료 옵션",
            clinicalTrials: "임상 시험 기회",
            emergingTherapies: "최신 요법",
            summary: "치료 평가 요약",
          },
          labels: {
            assessment: "평가:",
            alignmentWithStandards: "표준 지침 부합 여부:",
            evidence: "근거:",
            rationale: "근거 및 이유:",
            tradeoffs: "장단점 고려:",
            relevantBiomarkers: "관련 바이오마커:",
            searchKeywords: "ClinicalTrials.gov 검색 키워드:",
          },
          alternativeOptions: {
            calloutTitle: "대체 치료법 이해하기:",
            calloutDescription:
              "이는 귀하의 특정 사례를 바탕으로 고려해 볼 가치가 있는 근거 중심 치료 옵션들입니다. 각각의 근거 수준(지원 데이터의 강도)과 해당되는 경우 NCCN 카테고리가 포함되어 있습니다. 담당 의사와 상담하여 어떤 옵션이 적합한지 파악하십시오.",
          },
          clinicalTrials: {
            calloutTitle: "관련 임상 시험 찾는 법:",
            calloutBeforeLink: "제공된 키워드를 사용하여",
            calloutAfterLink:
              "에서 검색하거나, 귀하의 바이오마커 프로필에 맞는 시험에 대해 담당 의사와 상의하십시오. 임상 시험은 아직 널리 보급되지 않은 최첨단 치료를 받을 수 있는 기회를 제공할 수 있습니다.",
          },
          emergingTherapies: {
            calloutTitle: "최신 요법에 대하여:",
            calloutDescription:
              "이는 현재 개발 중이며 귀하의 상태에 희망적인 결과를 보여주는 새로운 치료법들입니다. 아직 표준 치료는 아니지만, 임상 시험이나 인도적 차원의 사용 프로그램을 통해 이용 가능할 수 있습니다. 귀하의 상황과 관련이 있는지 의사와 상의하십시오.",
          },
          summary: {
            goodTitle: "✓ 현재 접근법이 최적으로 보임",
            goodDescription:
              "현재의 근거와 귀하의 특정 사례를 바탕으로, 현재의 접근법보다 명확하게 개선된 결과를 낼 수 있는 중요한 대체 치료 옵션이나 임상 시험 기회는 발견되지 않았습니다. 이는 치료 계획이 최선의 사례와 잘 부합함을 시사합니다.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "클립보드에 복사됨",
            questionCopiedDescription: "질문 복사됨",
            allCopiedDescription: "모든 질문 복사됨",
          },
          clipboard: {
            headerTitle:
              "담당 의사를 위한 질문 리스트 (세컨드 오피니언 보고서 발췌)",
            contextLabel: "배경:",
            priorityLabels: {
              critical: "심각",
              important: "중요",
              helpful: "도움됨",
            },
          },
          questions: {
            title: "담당 의사에게 물어볼 질문",
            calloutTitle: "이 질문들을 활용하는 법:",
            calloutDescription:
              "이 질문들은 귀하의 상황에 맞게 작성되었으며 임상적 중요도에 따라 우선순위가 정해져 있습니다. 심각 단계의 질문은 즉시 치료 결정에 영향을 줄 수 있으며, 중요 단계의 질문은 전략을 명확히 하고, 도움됨 단계의 질문은 이해를 높이는 데 도움이 됩니다. 개별 질문이나 전체 리스트를 복사하여 다음 진료 시 활용하십시오.",
            copyAll: "모든 질문 복사",
            whyThisMatters: "이 질문이 중요한 이유:",
            copyQuestion: "질문 복사",
          },
          patientActions: {
            title: "권장 환자 행동 지침",
            calloutTitle: "행동 지침:",
            calloutDescription:
              "이는 치료를 최적화하기 위해 귀하가 취할 수 있는 구체적인 단계들입니다. 지침은 시급성에 따라 우선순위가 정해집니다 (즉시 = 수일 내, 높음 = 1-2주 내, 보통 = 다음 진료 시, 정기 = 장기적). 완료한 지침은 체크 표시를 하십시오.",
          },
          prep: {
            title: "다음 진료 준비하기",
            tipsTitle: "생산적인 상담을 위한 팁:",
            items: {
              shareTitle: "보고서 공유하기:",
              shareDescription:
                "진료 전이나 진료 중에 이 세컨드 오피니언 보고서의 사본(또는 디지털 파일)을 담당 의사에게 전달하십시오.",
              startTitle: "심각 단계 질문부터 시작하기:",
              startDescription:
                "시간이 부족할 경우를 대비해 우선순위가 높은 질문부터 먼저 해결하십시오.",
              notesTitle: "메모하기:",
              notesDescription:
                "나중에 검토할 수 있도록 의사의 답변을 적거나(허가된 경우 녹음) 하십시오.",
              clarifyTitle: "명확한 설명 요구하기:",
              clarifyDescription:
                "답변이 명확하지 않다면 의사에게 더 쉬운 용어로 설명해 달라고 하거나 추가 자료를 요청하십시오.",
              timeTitle: "결정을 위한 시간 요청하기:",
              timeDescription:
                "중요한 치료법 변경에 대해 논의하는 경우, 생각할 시간이나 추가 의견을 구할 시간을 요청해도 괜찮습니다.",
            },
          },
          whyLabel: "이유: ",
        },
        criticalIssues: {
          noIssues: {
            title: "치료 평가",
            goodTitle: "✓ 확인된 주요 이슈 없음",
            goodDescription:
              "현재의 치료 접근법에서 중요한 주의 신호나 치료 공백이 발견되지 않았습니다. 이는 치료가 가용 정보를 바탕으로 적절하게 관리되고 있음을 시사합니다.",
          },
          redFlags: {
            title: "주의 신호 (Red Flags)",
            calloutTitle: "주의 신호 이해하기:",
            calloutDescription:
              "이는 즉각적인 주의가 필요한 우려되는 패턴이나 이슈들입니다. 주의 신호는 심각도(심각 → 높음 → 보통)에 따라 우선순위가 정해집니다. 이 발견 사항에 대해 가능한 한 빨리 담당 의사와 상의하십시오.",
          },
          gaps: {
            title: "치료 공백",
            calloutTitle: "치료 공백에 대하여:",
            calloutDescription:
              "이는 가용 정보를 바탕으로 볼 때 표준 치료에서 누락되었거나 불완전해 보이는 요소들입니다. 공백은 시급성(즉시 → 높음 → 보통 → 정기)에 따라 우선순위가 정해집니다. 이 공백을 메우면 결과나 치료의 질이 향상될 수 있습니다.",
            potentialImpactLabel: "잠재적 영향:",
          },
          guidance: {
            title: "이러한 이슈를 해결하는 법",
            recommendedNextSteps: "권장되는 다음 단계:",
            steps: {
              reviewTitle: "담당 의사와 함께 검토하기:",
              reviewDescription:
                "이 세컨드 오피니언 보고서를 의료진과 공유하십시오. 확인된 각 주의 신호와 공백을 해결해 달라고 요청하십시오.",
              prioritizeTitle: "심각도/시급성에 따라 우선순위 정하기:",
              prioritizeDescription:
                "심각/즉시 이슈에 먼저 집중한 다음, 우선순위가 높은 항목들을 해결해 나가십시오.",
              documentTitle: "답변 기록하기:",
              documentDescription:
                "담당 의사가 각 우려 사항을 어떻게 해결하는지 기록하십시오. 설명이 명확하지 않다면 명확한 설명을 요청하십시오.",
              considerTitle: "대면 세컨드 오피니언 고려하기:",
              considerDescription:
                "이슈들이 해결되는 방식에 대해 여전히 우려가 있다면, 다른 의사에게 직접 대면 상담을 받는 것을 고려해 볼 수 있습니다.",
            },
          },
        },
        candidAssessment: {
          title: "솔직한 평가",
          calloutTitle: "이 섹션에서 제공하는 것:",
          calloutDescription:
            "이 섹션은 이 세컨드 오피니언을 제공하는 의사의 가족인 것처럼 귀하의 상황을 직접적이고 정직하게 평가한 내용입니다. 모든 발견 사항을 현재 접근법의 장점과 우려되는 부분에 대한 실질적이고 직설적인 가이드로 종합합니다.",
          quickReference: {
            title: "빠른 참조: 집중할 부분",
            items: {
              onlyOne: {
                title: "한 섹션만 볼 시간이 있다면:",
                prefix: "즉각적인 주의가 필요한 주의 신호나 공백을 확인하려면",
                suffix: "탭부터 시작하십시오.",
              },
              doctorVisit: {
                title: "의료진 진료를 준비 중이라면:",
                prefix: "우선순위 질문과 간편한 복사 기능이 있는",
                suffix: "탭에 집중하십시오.",
              },
              treatmentOptions: {
                title: "치료 옵션을 탐색하고 싶다면:",
                prefix:
                  "귀하의 사례와 관련된 근거 중심 대체 요법, 임상 시험 등이 있는",
                suffix: "탭을 검토하십시오.",
              },
              diagnosisConcerns: {
                title: "진단에 대해 우려가 있다면:",
                prefix: "진단 확실성 평가, 감별 진단, 권장 추가 검사가 있는",
                suffix: "탭을 확인하십시오.",
              },
            },
          },
          reminders: {
            title: "중요 리마인더",
            disclaimerTitle:
              "본 보고서는 의료진을 대신하는 것이 아닌 세컨드 오피니언입니다",
            disclaimerDescription:
              "이 분석은 가용 문서와 표준 임상 지침을 바탕으로 합니다. 담당 의사는 치료 결정에 영향을 주는 귀하의 사례에 대한 추가적인 배경 정보(활동 상태, 동반 질환, 개인적 선호도 등)를 가지고 있습니다. 이 보고서를 확정적인 의학적 조언이 아닌 상담을 위한 도구로 활용하십시오.",
            nextSteps: "다음 단계:",
            items: {
              share: "이 보고서를 담당 의사 및 의료진과 공유하기",
              discuss: "이 평가와 현재 계획 사이의 차이점에 대해 논의하기",
              ask: "확인된 특정 우려 사항이나 공백을 해결해 달라고 의사에게 요청하기",
              consider:
                "여전히 불확실하다면 다른 전문의에게 대면 세컨드 오피니언을 받는 것을 고려하기",
              remember:
                "기억하십시오: 귀하의 치료법을 이해하고 질문하는 것은 귀하의 권리입니다",
            },
          },
        },
      },
      credits: {
        reserveError:
          "계속하려면 크레딧을 추가하세요. 이 요청에 대한 크레딧을 예약할 수 없습니다.",
        creditsRequiredTitle: "크레딧 필요",
        notEnoughCredits:
          "크레딧이 부족합니다. 분석 비용은 {credits} 크레딧입니다.",
        couldNotReserve:
          "이 요청에 대한 크레딧을 예약할 수 없습니다. 크레딧을 추가하고 다시 시도하세요.",
        availableBalance: "{balance} 크레딧{s} 사용 가능",
        freeTrialRemaining:
          "{remaining}개의 무료 크레딧{s_runs} 남음 ({total}개의 무료 체험 크레딧{s_credits})",
        purchaseButton: "크레딧 구매",
      },
      form: {
        summaryToggleLabel: "집중해서 다루고 싶은 질문 추가 (선택 사항)",
        questionLabel: "구체적인 질문",
        counterTemplate: "{count} / 500자",
        placeholder:
          "예: 최근 영상 검사 결과를 고려했을 때, 병합 요법으로 변경해야 할까요?",
        helper: "이 질문은 위의 기본 임상 질문에 더해 추가로 다뤄집니다.",
        refreshingHelper: "2차 소견을 새로 고치는 중 — 보통 2~5분.",
        submitLabel: "2차 소견 요청",
        submitQueuedLabel: "대기열에 추가됨",
        queuedHelper: "보고서가 준비되면 알려드립니다 (보통 2~5분 소요).",
      },
      list: {
        noOpinionYet: "아직 생성된 2차 소견이 없습니다.",
      },
      toasts: {
        queuedTitle: "2차 소견을 요청했습니다",
        queuedDescriptionTemplate:
          "{guideline} 결과가 수 분 내에 업데이트됩니다.",
        errorTitle: "2차 소견을 대기열에 추가하지 못했습니다",
        alreadyLatest: "최신 보고서가 이미 현재 입력 내용과 일치합니다.",
        paymentRequired: "2차 소견을 요청하려면 크레딧을 추가하세요.",
        copied: "보고서가 클립보드에 복사되었습니다.",
        copyFailed: "보고서를 복사하지 못했습니다.",
      },
      statuses: {
        queued: "대기 중",
        processing: "처리 중",
        completed: "완료",
        failed: "실패",
        unknown: "알 수 없음",
      },
      errors: {
        unknownIntent: "유효하지 않은 요청입니다.",
        missingGuideline:
          "2차 소견을 요청하려면 진료 기록에서 원발 종양의 유형을 확인하세요.",
        serverConfiguration: "서버 설정 오류입니다. 다시 시도해 주세요.",
        unexpected: "문제가 발생했습니다. 다시 시도해 주세요.",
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
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "세컨드 오피니언 분석 진행률",
        estimatedTime: "일반적으로 1~2분 정도 소요됩니다.",
        takingLonger: "예상보다 오래 걸리고 있습니다. 잠시만 기다려주세요…",
        canLeave: "처리 중입니다. 이 페이지를 안전하게 나갈 수 있습니다.",
        retryAttemptTemplate: "재시도 {current} / {max}",
        unknownGuideline: "가이드라인 해석 분석",
        stages: {
          queued: {
            title: "대기 중",
            description: "귀하의 2차 소견 분석이 곧 시작될 예정입니다…",
          },
          loadingAnalysis: {
            title: "분석 로드 중",
            description:
              "가이드라인 해석 분석 및 환자 컨텍스트를 로드 중입니다…",
          },
          generatingOpinion: {
            title: "소견 생성 중",
            description:
              "치료 계획을 분석하고 독립적인 임상 평가를 생성 중입니다…",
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
            "분석에 실패했습니다. 다시 시도하거나 문제가 계속되면 고객지원팀에 문의하세요.",
        },
      },
    },
    marketplace: {
      breadcrumb: "연구 기여",
      pageTitle: "연구 기여",
      pageDescriptionTemplate:
        "{name}님, 원하는 조건에 맞춰 승인된 연구에 기여하세요. 캠페인별로 참여를 선택하고 언제든지 철회할 수 있으며 보상을 한곳에서 추적하세요.",
      nameFallback: "환자",
      summaryCards: {
        earnings: {
          title: "누적 수익",
          helper:
            "모든 캠페인에서 정산 완료된 파트너 지원 보상금의 총액입니다.",
        },
        consents: {
          title: "활성 동의",
          valueTemplate: "{active} / {total}",
          helper: "비식별 데이터를 수신할 수 있는 캠페인 수를 추적합니다.",
          activeLabel: "활성",
        },
        privacy: {
          title: "개인정보 보호 보장",
          helper:
            "캠페인별 동의, 철회 제어, 내보내기 기록을 통해 통제권을 유지할 수 있습니다. 개인정보 검증이 승인될 때까지 공개는 비활성화됩니다.",
          bullets: {
            encrypt:
              "내보낸 데이터는 암호화되며 만료 기한이 있는 다운로드 링크로 제공됩니다.",
            audit: "동의, 보상금, 내보내기 이력이 캠페인별로 기록됩니다.",
            revoke: "동의를 철회하면 향후 데이터 공유가 즉시 중단됩니다.",
          },
        },
      },
      empty: {
        title: "참여 가능한 기여 캠페인 없음",
        description:
          "Polaris가 귀하를 매칭하기에 충분한 정형 데이터를 확보하면 참여 가능한 연구 캠페인이 여기에 표시됩니다.",
        cta: "문서 검토",
      },
      header: {
        matches: "{count}개의 활성 매칭",
      },
      safety: {
        title: "3단계 안전 장치",
        bullets: {
          consent: "사전 동의(옵트인)로 모든 공유를 제어합니다.",
          payout: "내보내기 건당 투명한 파트너 지원 보상.",
          exports: "전체 내보내기 기록 및 감사 추적.",
        },
      },
      protection: {
        title: "데이터 보호 방식",
        description:
          "모든 캠페인은 주최 기관과 보상 조건을 사전에 공개합니다. 언제든지 즉시 동의를 철회할 수 있으며, 캠페인별 내보내기 기록과 지급 상태를 항상 확인할 수 있습니다.",
        rules: {
          title: "프로그램 규칙",
          items: {
            rndOnly:
              "승인된 연구개발 목적으로만 사용되며, 마케팅에는 절대 사용되지 않습니다.",
            internalTraining:
              "제3자 AI 학습에 사용되지 않습니다. Polaris 내부 모델 학습은 허용됩니다.",
            compensation:
              "보상금은 내보내기 건별로 스폰서가 지원하며, 참조 번호로 추적됩니다.",
            revocation:
              "언제든지 철회할 수 있으며, 철회 시 대기 중인 내보내기가 즉시 취소됩니다.",
          },
        },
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
        badge: {
          consented: "동의됨",
          review: "검토",
        },
        rewardLabel: "보상 {amount}",
        descriptionFallback: "설명이 없습니다.",
      },
      consent: {
        title: "동의 제어판",
        description:
          "선택한 캠페인에 대한 접근 권한을 부여, 검토 또는 철회합니다. 변경 사항은 즉시 적용됩니다.",
        toggleLabel:
          "이 캠페인에 대해 Polaris가 비식별 데이터를 공유하도록 허용합니다.",
        toggleHelper:
          "동의는 즉시 철회할 수 있습니다. 철회하면 향후 내보내기가 중단되고 대기 중인 내보내기 작업이 취소됩니다.",
        receipt: {
          title: "동의 영수증",
          description:
            "감사를 위해 Polaris는 각 동의 업데이트에 대한 암호학적 영수증 해시를 저장합니다(무기한 보관).",
          hashLabel: "영수증 해시",
          jsonTitle: "영수증 JSON",
          integrity: {
            verified: "검증됨",
            unverified: "검증되지 않음",
          },
          readOnlyDescriptionTemplate: "{name}에 대한 읽기 전용 영수증",
          copy: "해시 복사",
          copied: "복사됨",
          copyError: "해시를 복사할 수 없습니다. 다시 시도하세요.",
          unavailable: "아직 사용할 수 없습니다",
        },
        emptyState: "캠페인을 선택하여 동의를 관리하고 보상금을 확인하세요.",
        status: {
          pending: "검토 대기 중",
          active: "동의 활성",
          revoked: "철회됨",
        },
        revocationDialog: {
          title: "동의 철회",
          description:
            "동의를 철회하는 이유를 알려주세요. 규정 준수를 위해 보상금 및 내보내기 이력과 함께 기록됩니다.",
          reasonLabel: "사유 (선택사항)",
          reasonPlaceholder: "동의 철회 사유를 입력해 주세요…",
          recentReferences: "최근 보상금 참조 번호",
          noReferences:
            "아직 보상금 참조 번호가 없습니다. 즉시 철회할 수 있으며, 변경 사항은 바로 적용됩니다.",
          cancel: "취소",
          submit: "동의 철회",
          submitting: "철회 중…",
        },
        rewardLedger: {
          title: "보상 원장",
          empty:
            "아직 기록된 지급 내역이 없습니다. 배치가 정산되면 여기에 항목이 표시됩니다.",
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
          caption: "선택한 캠페인의 내보내기 이력",
          table: {
            exported: "내보낸 날짜",
            dataTypes: "데이터 유형",
            records: "기록",
            paymentStatus: "지급 상태",
            reference: "참조 번호",
            download: "다운로드",
          },
          actions: {
            generate: "내보내기 생성",
            generating: "생성 중…",
            download: "다운로드",
            downloadAria: "{format} 내보내기 다운로드",
            expired: "링크 만료됨",
            unavailable: "아직 사용할 수 없습니다",
            expiresLabel: "링크 만료일 {date}",
          },
        },
        batches: {
          title: "지급 배치",
          description:
            "지급 건은 Polaris 지급 대기열을 통해 처리됩니다. 아래에서 최근 배치를 확인할 수 있습니다.",
          empty: "아직 기록된 지급 배치가 없습니다.",
          caption: "연구 기여 보상금 지급을 위해 제출된 최근 지급 배치",
          table: {
            batch: "배치",
            processor: "처리자",
            items: "항목",
            submitted: "제출됨",
            status: "상태",
          },
        },
        payoutReferences: {
          title: "최근 보상금 참조 번호",
          description:
            "배치 정산 후 참조 번호가 포함된 내보내기 영수증이 여기에 표시됩니다.",
          copied: "참조 번호가 클립보드에 복사되었습니다.",
          copiedBadge: "복사됨",
          copyLabel: "보상금 참조 번호 {reference} 복사",
          copyError: "참조 번호를 복사할 수 없습니다. 다시 시도해 주세요.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "동의가 부여되었습니다",
          grantedDescription:
            "Polaris의 다음 내보내기에 익명화된 데이터가 포함됩니다.",
          revokedTitle: "동의가 철회되었습니다",
          revokedDescription: "향후 내보내기가 즉시 중지됩니다.",
          updateFailedTitle: "동의를 업데이트할 수 없습니다",
        },
        exports: {
          queuedTitle: "내보내기가 대기열에 추가되었습니다",
          queuedDescriptionTemplate:
            "내보내기를 위해 {count}개의 레코드를 대기열에 추가했습니다.",
          queuedDescriptionFallback:
            "내보내기 작업이 대기열에 추가되었습니다. 아래에서 완료 여부를 확인하세요.",
          failedTitle: "데이터 내보내기에 실패했습니다",
          queueNotConfigured: "내보내기 대기열이 구성되어 있지 않습니다.",
          releaseNotApproved:
            "독립적인 비식별화 검증과 공개 검토가 완료될 때까지 연구 내보내기가 일시 중지됩니다.",
          sectionRequired: "내보낼 섹션을 하나 이상 선택하세요.",
          startFailed:
            "내보내기를 시작할 수 없습니다. 잠시 후 다시 시도해 주세요.",
        },
      },
      apiErrors: {
        campaignNotFound: "캠페인을 찾을 수 없습니다.",
        campaignNotAcceptingResponses: "이 캠페인은 현재 응답을 받지 않습니다.",
        consentChangeNotConfirmed: "동의 변경을 확인할 수 없습니다.",
      },
      tips: {
        title: "기여 팁",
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
              "지급 보류 상태는 처리자가 배치를 대기열에 넣으면 제출됨으로 변경됩니다. 어시스턴트 홈에서 알림을 보내드립니다.",
          },
          controlExports: {
            title: "내보내기 제어",
            description:
              "언제든지 자신의 내보내기 기록을 다운로드하거나 공유를 철회할 수 있습니다. Polaris가 모든 파트너에게 변경 사항을 자동으로 업데이트합니다.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "검사 결과",
      breadcrumb: "검사 결과",
      pageTitle: "검사 결과",
      mobileSummary: {
        text: "추세 분석 및 참고 범위 비교를 통해 검사 결과를 시간별로 추적합니다.",
        nextStep: "새 수치 추가",
      },
      pageDescription:
        "의무기록에서 가져온 검사 결과가 이곳에 자동으로 표시되어 추세를 추적하고 참고 범위와 비교할 수 있습니다. 언제든지 직접 수치를 추가할 수도 있습니다.",
      header: {
        showingTemplate:
          "{results}개의 결과 · 총 {readings}회 측정 · {flagged}건 범위 벗어남",
        toggleAll: "전체 보기",
        toggleFlaggedOnly: "범위 벗어난 항목만",
      },
      empty:
        "이 필터에 일치하는 결과가 없습니다. 최근 문서를 통해 이 표가 자동으로 채워지며, 더 빠르게 확인해야 하는 경우 직접 수치를 기록할 수 있습니다.",
      table: {
        test: "검사",
        biomarker: "생체 지표",
        trend: "추세",
        latestValue: "최근 값",
        referenceRange: "참고 범위",
        date: "날짜",
        status: "상태",
      },
      dateUnknown: "날짜 알 수 없음",
      uploadedDateDetailTemplate: "업로드됨 {date}",
      card: {
        readingsCount: "{count}회 측정",
        trendAria: "{biomarker} 추세 차트",
        viewDescriptionAria: "{biomarker} 설명 보기",
        latestValue: "최근 값",
        referenceRange: "참고 범위",
        date: "날짜",
        status: "상태",
      },
      assistantSummary: {
        emptyNoNumeric:
          "표시할 숫자 검사 결과 추세가 없습니다. 숫자가 포함된 검사값을 추가하면 추세를 볼 수 있습니다.",
        emptyNoReadings:
          "아직 기록된 검사 결과가 없습니다. 첫 검사값을 추가하면 어시스턴트가 추세와 알림을 표시할 수 있습니다.",
        dateLabelTemplate: " ({date})",
        flaggedOneTemplate:
          "Polaris가 검사 결과 1건을 주의 항목으로 표시했습니다. {biomarker}는 {value}{unit}{dateLabel}로 측정되었습니다.",
        flaggedManyTemplate:
          "Polaris가 검사 결과 {count}건을 주의 항목으로 표시했습니다. {biomarker}는 {value}{unit}{dateLabel}로 측정되었습니다.",
        inRangeOneTemplate:
          "이 검사 결과는 범위 내에서 추세를 보입니다. 최신 {biomarker}는 {value}{unit}{dateLabel}로 기록되었습니다.",
        inRangeManyTemplate:
          "숫자 검사 결과 {count}건 모두 범위 내에서 추세를 보입니다. 최신 {biomarker}는 {value}{unit}{dateLabel}로 기록되었습니다.",
        notAssessedOneTemplate:
          "출처에 참고 범위가 없어 Polaris가 {biomarker}의 범위 내 여부를 평가하지 않았습니다. 최신 값: {value}{unit}{dateLabel}.",
        notAssessedManyTemplate:
          "{count}개 결과에 출처 참고 범위가 없어 Polaris가 범위 내 여부를 평가하지 않았습니다. 최신 {biomarker}: {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "상태는 최신 수치를 출처에 기록된 참고 범위와만 비교합니다. 빨간색은 범위를 벗어났거나 출처에서 이상으로 표시되었음을 의미합니다.",
      status: {
        noRange: "범위 미설정",
        noRangeHelper: "참고 범위 정보 없음",
        notAssessed: "평가되지 않음",
        notAssessedHelper: "출처에 참고 범위가 제공되지 않음",
        flagged: "출처에서 이상 표시",
        flaggedHelper: "출처가 이 결과를 비정상으로 표시함",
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
        title: "검사 결과 추가",
        description:
          "검사 결과를 기록해 추세를 최신 상태로 유지하고 참고 범위와 비교하세요.",
        form: {
          biomarkerLabel: "검사",
          biomarkerPlaceholder: "예: 헤모글로빈 또는 CA 125",
          valueLabel: "수치",
          unitLabel: "단위",
          unitPlaceholder: "mg/dL",
          refMinLabel: "참고 범위 (최소)",
          refMaxLabel: "참고 범위 (최대)",
          optionalPlaceholder: "선택 사항",
          observedLabel: "측정일",
          saveButton: "저장",
          saving: "저장 중…",
          cancel: "취소",
        },
      },
      toasts: {
        saved: "검사 결과가 저장되었습니다.",
        saveError: "이 검사 결과를 저장할 수 없습니다. 다시 시도하세요.",
        invalid: "강조 표시된 항목을 확인해 주세요.",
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
        needsAttention: {
          title: "주의 필요",
          description:
            "참고 범위를 벗어났거나 출처 보고서에서 이상으로 표시된 검사 결과입니다.",
        },
        cancerBiomarkers: {
          title: "암 생체 지표",
          description:
            "종양 표지자, 분자 소견, 면역조직화학(IHC), MSI/MMR/TMB, PD-L1, 생식세포계열 또는 체세포 암 검사 결과입니다.",
        },
        treatmentMonitoring: {
          title: "치료 모니터링",
          description:
            "혈구 수, 신장, 간, 전해질, 갑상선, 혈액 응고 등 암 치료 중 일반적으로 추적 관찰하는 검사 항목입니다.",
        },
        otherRelevant: {
          title: "기타 관련 결과",
          description:
            "주요 섹션에 해당하지 않는 비정상 수치 또는 치료 관련 검사 결과입니다.",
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
        title: "설정",
        account: "계정",
        credits: "크레딧",
        appearance: "화면 설정",
        language: "언어",
        connections: "연동 관리",
        notifications: "알림",
        email: "이메일",
        sessions: "세션",
        password: "비밀번호",
      },
      pages: {
        account: {
          title: "계정",
          avatar: "아바타",
          clickToChange: "아바타를 클릭하여 프로필 사진을 변경하세요.",
          nameEmail: "이름 및 이메일",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "현재 로그인",
          signedInAs: "현재 로그인된 계정: {email}",
          deleteAccount: "계정 삭제",
          deleteDescription: "계정을 영구적으로 삭제합니다.",
          deleteDialog: {
            title: "최종 확인",
            descriptionTemplate:
              "이 작업은 되돌릴 수 없습니다. 확인하려면 이메일 주소 {email}을(를) 입력하세요.",
            placeholderTemplate: "확인을 위해 {email} 입력",
          },
          errors: koAccountErrors,
        },
        credits: {
          title: "크레딧",
          description:
            "잔액 확인, 크레딧 추가, 최근 사용 내역을 볼 수 있습니다.",
          addCredits: {
            title: "크레딧 추가",
            description: "{provider}를 통해 안전하게 결제됩니다.",
            helper: "크레딧은 만료되지 않으며 AI 분석 실행에 사용됩니다.",
            cta: "Stripe로 크레딧 추가",
          },
          history: {
            title: "최근 거래",
            description: "최근 10건의 크레딧 변동 내역입니다.",
            empty: "아직 거래 내역이 없습니다.",
            headers: {
              date: "날짜",
              type: "유형",
              description: "설명",
              amount: "수량",
            },
          },
        },
        appearance: {
          title: "화면 설정",
          description:
            "앱의 화면 스타일을 설정합니다. 라이트 모드와 다크 모드를 자동으로 전환할 수 있습니다.",
          largeText: {
            title: "큰 글씨",
            description: "앱 전체의 글자 크기와 여백을 늘립니다.",
          },
        },
        language: {
          title: "언어",
          description: "AI 생성 콘텐츠 및 요약의 언어를 설정합니다.",
          hint: "이 설정은 AI 생성 콘텐츠와 요약의 언어를 결정합니다.",
          save: "설정 저장",
          saving: "저장 중…",
          toasts: {
            invalidSelection: "유효한 언어를 선택해 주세요.",
            updated: "언어 설정이 업데이트되었습니다.",
          },
        },
        connections: {
          title: "연동 관리",
          description: "타사 서비스와 계정을 연결할 수 있습니다.",
          status: {
            connectedOnTemplate: "{date}에 연결됨",
            notConnected: "연결되지 않음",
          },
          actions: {
            connect: "연결",
            disconnect: "연결 해제",
            connecting: "연결 중…",
            disconnecting: "연결 해제 중…",
          },
          toasts: {
            connectFailed: "연결에 실패했습니다.",
            disconnectFailed: "연결 해제에 실패했습니다.",
          },
        },
        notifications: {
          title: "알림",
          description: "Polaris가 보내는 알림을 어떻게 받을지 설정하세요.",
          toasts: {
            unsupportedAction: "지원되지 않는 작업입니다.",
            channelsRequired: "전송 채널을 하나 이상 선택해 주세요.",
            updateFailed: "알림 설정을 업데이트하지 못했습니다.",
            updated: "알림 설정이 업데이트되었습니다.",
          },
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
            channelNames: {
              email: "이메일",
              sms: "문자",
              push: "푸시",
            },
            save: "설정 저장",
            saving: "저장 중…",
          },
          upcoming: {
            title: "예정된 알림",
            description: "다음 발송 일정과 최근 전송 내역입니다.",
            nextReminder: "다음 알림",
            disabled: "알림이 꺼져 있습니다.",
            recentTitle: "최근 전송",
            recentEmpty: "최근 전송 내역이 없습니다.",
            table: {
              headers: {
                scheduled: "예약",
                channel: "채널",
                status: "상태",
                sent: "전송",
              },
              statuses: {
                sent: "전송됨",
                failed: "실패",
                pending: "대기",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "오류",
              errorDescription: "알림 통계를 불러오지 못했습니다.",
              cards: {
                totalTitle: "총 발송",
                totalSubtitle: "전체 기간 이메일 알림",
                deliveredTitle: "전송됨",
                deliveredSubtitle: "성공률 {rate}%",
                failedTitle: "실패",
                failedSubtitle: "실패율 {rate}%",
                pendingTitle: "대기 중",
                pendingSubtitle: "전송 대기 중",
              },
              activity: {
                title: "최근 활동",
                description: "지난 7일간의 이메일 알림 활동",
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
                avgDaily: "일일 평균 이메일 수",
                perDaySuffix: "건/일",
                systemHealth: "시스템 상태",
                healthGood: "정상",
                healthNeedsAttention: "확인 필요",
              },
            },
            history: {
              errorTitle: "오류",
              errorDescription: "알림 내역을 불러오지 못했습니다.",
              headerTitle: "이메일 기록",
              headerDescription: "이메일 알림 내역 및 전송 상태를 확인합니다.",
              totalTemplate: "총 {count}건",
              searchPlaceholder: "알림 검색…",
              statusPlaceholder: "상태 필터",
              filterAll: "전체",
              filterSent: "전송됨",
              filterFailed: "실패",
              filterPending: "대기 중",
              filterCancelled: "취소됨",
              emptyTitle: "알림 없음",
              emptyAdjustFilters: "필터를 변경해 보세요.",
              emptyWillAppear: "알림이 전송되면 여기에 표시됩니다.",
              loadMore: "더 보기 (준비 중)",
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
          saving: "저장 중…",
          unsavedChanges: "저장되지 않은 변경 사항이 있습니다",
          toasts: {
            saveSuccess: "알림 설정이 업데이트되었습니다.",
            saveError: "설정을 업데이트하지 못했습니다.",
          },
          enableLabel: "이메일 알림 켜기",
          enableDescription: "Polaris의 이메일 알림을 받습니다.",
          enableDescriptionTemplate: "{email}로 이메일 알림 받기",
          frequencyLabel: "알림 빈도",
          frequencyHelp: "얼마나 자주 알림을 받을지 선택하세요.",
          digestTimeLabel: "요약 시간",
          digestTimeHelp: "언제 요약 메일을 받으시겠습니까?",
          categoriesLabel: "알림 카테고리",
          categoriesDescription: "수신할 알림 유형을 선택하세요.",
          testEmail: {
            button: "테스트 이메일",
            sendingLabel: "전송 중…",
            firstNameFallback: "테스트 사용자",
            successToast: "테스트 이메일을 전송했습니다.",
            errorToast: "테스트 이메일 전송에 실패했습니다.",
          },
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
              description: "돌봄팀의 새 메시지 알림",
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
            "비밀번호를 잊으셨다면 여기에서 재설정할 수 있습니다. GitHub, Google 등을 통해 가입하신 경우에도 여기에서 비밀번호를 설정하실 수 있습니다.",
          resetCta: "비밀번호 재설정 ↗",
          dialog: {
            trigger: "비밀번호 변경",
            title: "비밀번호 변경",
            description:
              "비밀번호를 변경할 수 있습니다. 현재 비밀번호를 확인한 후 새 비밀번호를 설정하세요.",
            fields: {
              currentPassword: "현재 비밀번호",
              newPassword: "새 비밀번호",
              confirmNewPassword: "새 비밀번호 확인",
            },
            actions: {
              save: "변경 사항 저장",
              saving: "저장 중…",
            },
            toasts: {
              success: "비밀번호가 변경되었습니다. 다른 세션이 해제되었습니다.",
              error: "예기치 않은 오류가 발생했습니다.",
            },
          },
        },
        sessions: {
          title: "세션",
          description:
            "필요한 경우 다른 모든 브라우저 세션에서 로그아웃할 수 있습니다. 최근 세션 목록이 아래에 표시되지만 완전하지 않을 수 있습니다. 계정이 도용된 것 같다면 비밀번호도 변경하세요.",
          errorLoading: "세션을 불러오는 중 오류가 발생했습니다.",
          refresh: "새로고침",
          empty: "세션이 없습니다.",
          toastSuccess: "다른 세션에서 성공적으로 로그아웃했습니다.",
          toastError: "예기치 않은 오류가 발생했습니다.",
          revoke: {
            trigger: "다른 세션에서 로그아웃",
            title: "정말 진행하시겠습니까?",
            description:
              "다른 세션에서 로그아웃하시겠습니까? 현재 세션을 제외한 모든 세션에서 로그아웃됩니다.",
            cancel: "취소",
            confirm: "로그아웃",
            confirming: "로그아웃 중…",
          },
          labels: {
            currentDevice: "현재 장치",
            ipAddress: "IP 주소: {address}",
            unknownIp: "알 수 없는 IP",
            unknownSystem: "알 수 없는 시스템",
            unknownBrowser: "알 수 없는 브라우저",
            lastActive: "최근 활동: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "작업 추가",
        addTaskDisabled: "관리자만 새 작업을 추가할 수 있습니다.",
        adding: "추가 중…",
        add: "추가",
        addPlaceholder: "{column}에 추가",
        viewDetails: "세부 정보 보기",
        moveUp: "위로 이동",
        moveDown: "아래로 이동",
        toPreviousColumn: "이전 열로",
        toNextColumn: "다음 열로",
        dragHandleDescription: "드래그 핸들",
        caregiver: "돌봄팀 멤버",
        unassigned: "미지정",
        noDueDate: "마감일 없음",
        due: "{date}까지",
        empty: {
          manage: "작업이 없습니다. 추가하여 진행 상황을 공유하세요.",
          view: "이 레인에 작업이 없습니다.",
        },
        reorderAriaLabel: "작업 {title} 순서 변경",
        normal: "보통",
        priority: {
          low: "낮음",
          normal: "보통",
          high: "높음",
          urgent: "긴급",
        },
        keyboardInstructions: {
          grab: "드래그 핸들에 포커스를 두고 Enter 또는 Space를 눌러 작업을 잡은 뒤, 화살표 키로 이동합니다. Escape를 누르면 취소됩니다.",
          grabbed:
            "작업을 잡았습니다. 화살표 키로 열 안/열 간 이동하고, Enter로 놓거나 Escape로 취소합니다.",
        },
        form: {
          title: "작업 상세",
          currentlyIn: "현재 위치: {column}",
          titleLabel: "제목",
          priorityLabel: "우선순위",
          dueDateLabel: "마감일",
          descriptionLabel: "설명",
          selectPriorityPlaceholder: "우선순위 선택",
          saveChanges: "변경사항 저장",
          saving: "저장 중…",
          saveDueDate: "마감일 저장",
          savingDueDate: "저장 중…",
          clearDueDate: "마감일 제거",
          descriptionPlaceholder:
            "이 작업에 대한 맥락이나 다음 단계를 추가해 주세요.",
        },
        lanes: {
          tasks: "작업",
          todo: "할 일",
          inProgress: "진행 중",
          review: "검토",
          done: "완료",
          notSet: "미설정",
        },
        laneDescriptions: {
          todo: "신규 또는 미할당 지원 작업입니다.",
          inProgress: "케어 팀이 이 작업들을 적극적으로 진행 중입니다.",
          done: "최근 완료된 작업과 후속 조치입니다.",
        },
        summary: {
          lane: "레인",
          assignee: "담당자",
          dueDate: "마감일",
          priority: "우선순위",
          notSet: "미설정",
        },
        activity: {
          title: "활동 기록",
          loading: "활동을 불러오는 중…",
          empty: "기록된 활동이 없습니다.",
        },
        assignSelf: "나에게 할당",
        clearAssignee: "할당 해제",
        readOnly: {
          titleLabel: "제목",
          descriptionLabel: "설명",
          noDetails: "아직 추가 세부 정보가 없습니다.",
          notice:
            "이 작업을 볼 수 있지만 관리 권한이 있는 돌봄 제공자만 편집할 수 있습니다.",
        },
        errors: {
          "patient-id-required": "환자 ID가 필요합니다.",
          "permission-denied": "작업을 관리할 권한이 없습니다.",
          "title-required": "작업 제목이 필요합니다.",
          "invalid-column": "잘못된 열입니다.",
          "invalid-due-date": "잘못된 마감일입니다.",
          "invalid-assignment": "잘못된 담당자 변경입니다.",
          "task-id-required": "작업 ID가 필요합니다.",
          "invalid-description": "잘못된 설명입니다.",
          "invalid-priority": "잘못된 우선순위입니다.",
          "no-changes": "제출된 변경사항이 없습니다.",
          "unsupported-action": "지원되지 않는 작업입니다.",
        },
        relativeFallback: "곧",
      },
    },
  },
};
