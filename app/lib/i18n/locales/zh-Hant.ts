import { documentExclusionCopy } from "../document-exclusion-copy";
import { operationsCopy } from "../operations-copy";
import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import {
  zhHantAccountErrors,
  zhHantAttention,
  zhHantUserNav,
} from "../workspace-copy/zh-Hant";
import { mtbResultCopy } from "./mtb-result/zh-Hant";

export const zh_Hant: TranslationDictionary = {
  attention: zhHantAttention,
  languageName: "繁體中文",
  common: {
    home: "首頁",
    accessibility: {
      skipToMainContent: "跳至主要內容",
    },
    aiFallbacks: {
      guidelineKeywordOverlap: "根據病患摘要關鍵字重疊產生的備用建議。",
      guidelineRelevanceUnknown: "無法從病患摘要中判定相關性。",
      manualReviewRequired: "需要人工審查。",
      manualReviewRequiredTemplate: "需要人工審查：{reasons}",
      eligibilityUnavailable: "無法自動評估資格。",
      rationaleUnavailable: "未提供理由。",
      trialSiteVerificationTemplate: "試驗機構必須核實：{criterion}",
    },
    labels: {
      patient: "患者",
      you: "您",
      features: "功能",
      security: "安全",
    },
    reports: {
      tagline: "機密 • AI 生成 • 非醫療建議",
      anonymousPatient: "匿名",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "患者",
        generated: "生成時間",
        reference: "參考",
        guideline: "指引",
        language: "語言",
        model: "模型",
        citations: "引用",
        trials: "臨床試驗",
        status: "狀態",
        agent: "代理",
        assessment: "評估",
        complianceScore: "合規評分",
        overallConfidence: "整體可信度",
      },
      markdown: {
        disclaimer:
          "**免責聲明：** 本報告由 Polaris AI 生成，僅供資訊參考，不構成醫療建議、診斷或治療。請務必諮詢合格的醫療專業人員。",
      },
      medicalDisclaimer: {
        label: "醫療免責聲明：",
        text: "本報告由人工智慧系統（Polaris）生成，僅供資訊與教育目的使用。不構成醫療建議、診斷或治療。此處提供的內容不應作為專業醫療建議、診斷或治療的替代。若您對任何醫療狀況有疑問，請務必諮詢您的醫師或其他合格的醫療服務提供者。切勿因為閱讀了本報告中的內容而忽視專業醫療建議或延遲就醫。",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "患者或家庭成員",
      caregiver_support: "照護團隊",
      caregiver_family_doctor: "家庭醫師",
      caregiver_oncologist: "腫瘤科醫師",
      apply_as_clinician: "申請成為臨床醫師",
      admin: "管理員",
    },
    recommendations: {
      avoid: "避免",
      use_with_caution: "謹慎使用",
      acceptable: "可接受",
    },
    actions: {
      contactSupport: "聯絡支援",
      signIn: "登入",
      signUp: "註冊",
      getStarted: "免費體驗",
      startFreeToday: "立即免費體驗",
      seeHowItWorks: "了解運作方式",
      signOut: "登出",
      save: "儲存",
      cancel: "取消",
      delete: "刪除",
      deleteConfirmation: "您確定要刪除嗎？",
      edit: "編輯",
      view: "查看",
      download: "下載",
      upload: "上傳",
      search: "搜尋",
      filter: "篩選",
      sort: "排序",
      addFilter: "新增篩選條件",
      export: "匯出",
      remove: "移除",
      clear: "清除",
      more: "更多",
      close: "關閉",
      confirm: "確認",
      submit: "提交",
      continue: "繼續",
      back: "返回",
      backToHome: "返回首頁",
      goHome: "返回首頁",
      reloadPage: "重新載入頁面",
      scrollToTop: "捲動至頂部",
      scrollToBottom: "捲動至底部",
    },
    reportPdfActions: {
      downloadPdf: "下載 PDF",
      emailReport: "發送報告郵件",
      printFallback: "列印",
      generatingPdf: "正在生成 PDF...",
      pdfUnavailable: "PDF 不可用",
      menuAriaLabel: "報告操作",
      emailDialog: {
        title: "透過郵件發送報告 PDF",
        description: "將此報告 PDF 的安全副本發送到指定的電子郵件地址。",
        emailLabel: "收件人信箱",
        emailPlaceholder: "doctor@example.com",
        cancel: "取消",
        send: "發送郵件",
        sending: "正在發送...",
        success: "報告郵件已成功加入佇列。",
        errors: {
          invalidEmail: "請輸入有效的電子郵件地址。",
          rateLimited: "此報告的郵件請求過多。請稍後再試。",
          reportNotFound: "未找到報告。",
          pdfGenerating: "PDF 仍在生成中。請稍等片刻後再試。",
          pdfUnavailable: "此報告無法生成 PDF。",
          queueUnavailable: "郵件發送服務暫時不可用。請稍後再試。",
          generic: "目前無法發送報告郵件。",
        },
      },
    },
    a11y: {
      breadcrumb: "導覽路徑",
      analysisProgress: "分析進度",
      secondOpinionAnalysisProgress: "第二意見分析進度",
    },
    languageSwitcher: {
      label: "語言",
      placeholder: "選擇語言",
    },
    localeAvailability: {
      title: "語言可用性",
      unavailableTemplate:
        "{language} 已儲存為您的偏好語言，但目前尚無法使用。在翻譯審查完成之前，Polaris 將顯示完整英文介面。",
      unsupportedTemplate:
        "不支援所請求的語言「{language}」。Polaris 將顯示完整英文介面。",
      dictionaryLoadFailed:
        "無法載入所選語言。Polaris 將顯示完整英文介面並已記錄此錯誤。",
      emailNoticeTemplate:
        "您儲存的偏好語言為 {language}。由於該語言地區版本尚無法使用，此訊息以英文顯示。",
      pdfOriginalArtifactNoticeTemplate:
        "已請求 {language}，但該語言地區版本尚無法使用。外層標籤為英文。下方的報告本文為原始儲存檔案，尚未翻譯。",
    },
    passwordField: {
      show: "顯示密碼",
      hide: "隱藏密碼",
    },
    colorSchemeToggle: {
      toggleLabel: "切換顏色主題",
      lightTheme: "淺色",
      darkTheme: "深色",
      systemTheme: "系統",
    },
    appLogo: {
      tagline: "賦能患者",
    },
    avatarCropper: {
      changeImage: "更改圖片",
      uploadImage: "上傳圖片",
      userAvatar: "用戶頭像",
      defaultAvatar: "預設頭像",
      removeImage: "刪除圖片",
      uploadImageFile: "上傳圖片檔案",
      avatarCropperTitle: "頭像裁切器",
      avatarCropperDescription: "頭像裁切對話框",
      zoomSlider: "縮放滑桿",
      cancel: "取消",
      setAvatar: "設定頭像",
    },
    avatarSelector: {
      currentAvatarAlt: "目前頭像",
      fileSizeError: "檔案大小必須小於 {maxSize}。",
      fileTypeError: "僅支援 .jpg、.jpeg、.png 和 .webp 格式。",
      changeAvatar: "更改頭像",
      deleteAvatar: "刪除頭像",
      addAvatar: "新增頭像",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: "檔案「{file}」不是可接受的檔案類型。",
        maxFilesTemplate: "最多只能上傳 {maxFiles} 個檔案。",
        someFilesTooLargeTemplate: "部分檔案超過了最大大小 {maxSize}。",
        fileTooLargeTemplateSingle: "檔案超過了最大大小 {maxSize}。",
      },
    },
    aiTipBadge: {
      label: "Polaris 小貼士",
    },
    status: {
      loading: "載入中…",
      loadingIndicator: "載入中…",
      saving: "儲存中…",
      deleting: "刪除中…",
      signingOut: "正在登出…",
      processing: "處理中…",
      reprocessing: "重新處理中…",
      updating: "更新中…",
      creating: "建立中…",
      success: "成功",
      error: "錯誤",
      warning: "警告",
      info: "資訊",
      pending: "待處理",
      ready: "就緒",
      failed: "失敗",
      archived: "已歸檔",
      open: "未處理",
      snoozed: "已延後",
      cleared: "已清除",
    },
    priorities: {
      low: "低",
      normal: "普通",
      standard: "標準",
      medium: "中",
      high: "高",
      urgent: "緊急",
      critical: "嚴重",
    },
    messages: {
      pleaseTryAgain: "請再試一次",
      noResultsFound: "找不到結果",
      invalidRequest: "無效的請求",
      failedToLoadImage: "無法載入圖片",
      unknown: "未知",
      unauthorized: "未授權",
      forbidden: "禁止存取",
      profileIncomplete: "個人資料未完善",
      tooManyRequests: "請求過多",
      internalServerError: "伺服器內部錯誤",
      methodNotAllowed: "方法不允許",
      invalidJsonPayload: "無效的 JSON 酬載",
      invalidJsonBody: "無效的 JSON 請求本文",
      templateRequired: "必須提供模板",
      patientIdRequired: "需要患者 ID。",
      validationFailed: "驗證失敗",
      invalidIntent: "無效的意圖",
      invalidAction: "無效的操作。",
      invalidColorScheme: "無效的配色方案",
      invalidTextSize: "文字大小偏好無效",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "需要病患識別碼",
      assessmentIdentifierRequired: "需要評估識別碼",
      methodNotAllowed: "方法不允許",
      applicationJsonRequired: "需要 application/json 請求",
      invalidGenerationInput: "評估生成輸入無效",
      assessmentAlreadyExists: "評估已存在",
      clinicianAuthorizationRequired: "需要臨床醫師授權",
      dispositionFieldsRequired: "處置、原因及等冪金鑰為必填",
      validCorrectionRequired: "需要有效的修正酬載",
    },
    pageFeedback: {
      ariaLabel: "頁面回饋",
      title: "有幫助嗎？",
      description: "您的回饋能幫助我們改進 Polaris。請避免分享個人醫療資訊。",
      thanks: "謝謝 — 這能幫助我們改進。",
      reasonPrompt: "問題是什麼？",
      actions: {
        yes: "是",
        no: "否",
        skip: "跳過",
      },
      reasons: {
        notSureNext: "不確定下一步該做什麼",
        tooConfusing: "令人困惑",
        tooTechnical: "太專業/太技術化",
        missingInfo: "資訊不完整",
        bug: "有些功能無法正常運作",
        other: "其他",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "查看了病患工作區",
        viewedSummary: "查看了病患摘要",
        viewedDocumentsTab: "查看了文件分頁",
        viewedMessagesTab: "查看了訊息分頁",
        viewedTasksTab: "查看了任務分頁",
        viewedAccessTab: "查看了存取權限分頁",
        viewedDocument: "查看了文件",
        viewedDocumentWithTitle: "查看了文件：{title}",
        uploadedDocument: "上傳了文件",
        uploadedDocumentWithTitle: "上傳了文件：{title}",
        markedDocumentReady: "文件已標記為就緒。",
        reviewedSummary: "摘要已審閱",
        approvedExtraction: "核准了 AI 擷取",
        approvedExtractionWithTitle: "核准了 AI 擷取：{title}",
        sentMessage: "傳送了訊息",
        markedMessagesRead: "將訊息標記為已讀",
        markedMessagesReadWithCount: "將 {count} 則訊息標記為已讀",
        createdTask: "建立了任務",
        createdTaskWithTitle: "建立了任務：{title}",
        updatedTask: "更新了任務",
        updatedTaskWithTitle: "更新了任務：{title}",
        updatedTaskFieldWithTitle: "更新了任務「{title}」的{field}",
        movedTask: "移動了任務",
        movedTaskWithDetails: "將任務「{title}」從 {from} 移動到 {to}",
        changedAccessWithLevels: "將存取權限從 {prev} 變更為 {newLevel}",
        updatedPermissions: "更新了權限",
        requestedManageAccess: "請求管理權限",
        approvedManageAccessRequest: "核准管理權限請求",
        deniedManageAccessRequest: "拒絕管理權限請求",
        adjustedCredits: "已調整點數",
        adjustedCreditsWithAmount: "已調整點數 {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "時間戳記",
        actorName: "操作者姓名",
        actorEmail: "操作者電子郵件",
        actorRole: "操作者角色",
        patientName: "病患姓名",
        patientEmail: "病患電子郵件",
        action: "操作",
        resourceType: "資源類型",
        resourceId: "資源 ID",
        description: "描述",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# 病患情境快照",
        patientDemographics: "## 病患人口統計",
        clinicalEntities: "## 臨床實體（來自文件）",
        documentSummaries: "## 文件摘要",
        selfReports: "## 自我回報",
        labResults: "## 實驗室結果",
        cancerBiomarkers: "## 癌症生物標記",
        biomarkers: "## 生物標記",
        timeline: "## 時間軸",
        careTasks: "## 照護任務",
        patientQuestions: "## 病患問題",
      },
      tables: {
        selfReports: {
          headers: {
            date: "日期",
            category: "類別",
            symptom: "症狀",
            severity: "嚴重程度",
            notes: "備註",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "生物標記",
            value: "數值",
            range: "範圍",
            flagged: "標記",
            observed: "觀察日期",
          },
        },
        labResults: {
          headers: {
            test: "檢測項目",
            value: "結果",
            range: "參考範圍",
            category: "類別",
            relevance: "相關性",
            flagged: "異常",
            observed: "檢測日期",
          },
        },
        timeline: {
          headers: {
            date: "日期",
            type: "類型",
            title: "標題",
            description: "描述",
          },
        },
        careTasks: {
          headers: {
            status: "狀態",
            category: "類別",
            priority: "優先順序",
            title: "標題",
            due: "截止",
          },
        },
      },
      defaults: {
        notReported: "未回報",
        unknown: "未知",
        unknownDate: "未知日期",
        symptomCategory: "症狀",
        unknownBiomarker: "未知生物標記",
        yes: "是",
        no: "否",
        eventType: "事件",
        untitledEvent: "無標題事件",
        done: "已完成",
        open: "未完成",
        other: "其他",
        normalPriority: "普通",
        untitledTask: "無標題任務",
        dash: "—",
        recent: "最近",
        sourceChat: "助手聊天",
        sourceDeepSearch: "深度搜尋",
        lowConfidenceUploadDateTemplate:
          "日期未知（依上傳日期 {date} 暫存以供複核）",
      },
      profile: {
        primaryDiagnosis: "主要診斷",
        stage: "分期",
        dateOfBirth: "出生日期",
        careFacility: "醫療機構",
        oncologyLead: "主治腫瘤科醫師",
      },
      entities: {
        diagnoses: "診斷",
        treatments: "治療",
        medications: "用藥",
      },
      labels: {
        clinicalImplications: "臨床意義",
      },
      documentSummaryUnavailableTemplate: "文件 {id} 的摘要尚不可用",
      updatedTemplate: " _(更新於 {date})_",
    },
    tables: {
      defaults: {
        notReported: "未回報",
        untitledSource: "未命名來源",
      },
      biomarkers: {
        headers: {
          observed: "觀察日期",
        },
      },
    },
    shortcuts: {
      heading: "鍵盤快捷鍵",
      descriptions: {
        goToDashboard: "前往主頁",
        goToDocuments: "前往文件",
        goToMessages: "前往訊息",
        goToSettings: "前往設定",
        search: "搜尋",
        newDocument: "新文件",
        toggleTheme: "切換主題",
        showHelp: "顯示說明",
        formSubmit: "送出表單",
        formCancel: "取消",
        formReset: "重設表單",
        table: {
          next: "下一列",
          previous: "上一列",
          first: "第一列",
          last: "最後一列",
          select: "選取列",
          open: "開啟列",
        },
      },
    },
    pagination: {
      ariaLabel: "分頁",
      pageOfTemplate: "第 {page} 頁，共 {total} 頁",
      previous: "上一頁",
      next: "下一頁",
      goToPrevious: "前往上一頁",
      goToNext: "前往下一頁",
      morePages: "更多頁面",
    },
    sidebar: {
      title: "側邊欄",
      mobileDescription: "顯示行動版側邊欄。",
      toggleLabel: "切換側邊欄",
    },
    workspace: {
      viewModeLegend: "工作區檢視模式",
    },
    reportViewMode: {
      legend: "報告檢視模式",
      modes: {
        simple: {
          label: "白話說明",
          description: "摘要與下一步",
        },
        clinical: {
          label: "臨床細節",
          description: "完整報告與技術細節",
        },
      },
    },
    analysisReportWorkspace: {
      clinicianReviewWarning: "未經核實的人工智慧草稿 — 須由臨床醫師審核。",
      interpretation: {
        urgent: "緊急",
        high: "高",
        standard: "一般",
        low: "低",
        moderate: "中等",
        unknown: "未知",
        assessed: "已評估",
        partial: "部分評估",
        insufficient_evidence: "證據不足",
        not_assessed: "未評估",
      },
      simpleView: "簡明檢視",
      clinicalView: "臨床詳情",
      overview: "概覽",
      bottomLine: "核心結論",
      keyFindings: "關鍵發現",
      priority: "優先順序",
      certainty: "確定性",
      urgentDiscussion: "需儘快討論的事項",
      dataCompleteness: "資料完整性",
      limitations: "限制",
      evidence: "證據與來源",
      gaps: "資料缺口",
      discussionItems: "問題與行動",
      provenance: "來源紀錄",
      generated: "產生時間",
      engine: "分析引擎",
      promptVersion: "提示詞版本",
      schemaVersion: "結構版本",
      inputSnapshot: "輸入快照",
      current: "目前報告",
      outdated: "過時報告",
      unsupported: "不支援的報告版本",
      newerData: "已有更新的病人資料",
      upgradeTitle: "此報告使用舊版分析格式",
      upgradeDescription:
        "此處不會顯示、複製、寄送或匯出舊版內容。可執行一次免費且可稽核的升級，以最新授權快照產生目前報告。",
      upgradeAction: "免費升級",
      upgradeError: "升級尚未就緒。請稍後再試或聯絡支援人員。",
      unsupportedTitle: "此報告由較新的格式產生",
      unsupportedDescription: "目前檢視器無法安全顯示此版本。",
      sectionSelector: "報告章節",
      openSource: "開啟來源詳情",
      insufficientEvidence: "經核實的證據不足",
    },
    aiDataQuality: {
      title: "關於這些結果",
      description: "快速檢視生成此報告所使用的資訊。",
      fields: {
        updated: "更新時間",
        records: "使用的資料",
        sources: "研究來源",
        missing: "缺少資訊",
        confidence: "可信度",
      },
      values: {
        unknown: "未知",
        recordsTemplate: "{count} 份資料",
        sourcesTemplate: "{count} 個來源",
        missingNone: "未標記",
        missingTemplate: "{count} 項",
      },
      warnings: {
        newerDataTitle: "有更新資訊",
        newerDataDescription:
          "自生成此報告以來，您新增了較新的資料。建議重新執行。",
      },
      actions: {
        addRecords: "新增更多資料",
      },
      caveat: "非醫療建議。AI 可能出錯。請將其作為起點，並與醫療團隊確認。",
    },
    brand: {
      polarisIconAlt: "Polaris 圖示",
      polarisWordmarkAlt: "Polaris 文字標誌",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "姓名",
      email: "電子郵件",
      password: "密碼",
      confirmPassword: "確認密碼",
      description: "描述",
    },
    search: {
      quickPlaceholder: "快速搜尋…",
      recent: "最近搜尋",
    },
    commandPalette: {
      title: "命令面板",
      description: "搜尋要執行的命令…",
    },
    assistant: {
      breadcrumb: "助手",
      heroTitle: "AI 助手工作空間",
      heroDescription:
        "延續對話、使用快速提示，並在了解情境的前提下即時串流 AI 回覆。",
      sidebar: {
        title: "對話",
        description: "回到先前的對話，或是開啟一個全新的討論。",
        newChatAria: "開始新的對話",
        empty: "目前尚無對話，從新的對話開始您的 AI 助手旅程吧。",
      },
      header: {
        newConversation: "新對話",
        updatedAgo: "{distance}前更新",
        readyFirstMessage: "已準備好接收您的第一則訊息",
        messagesCount: "{count} 則訊息",
      },
      conversation: {
        emptyState: {
          title: "尚無訊息",
          description: "開始對話以在此查看訊息",
        },
      },
      input: {
        placeholder: "向助手詢問摘要、下一步建議或後續追蹤…",
        placeholderGeneric: "您想了解什麼？",
      },
      toasts: {
        sendFailed: "傳送訊息失敗，請再試一次。",
        selectConversation: "請先選擇一個對話再傳送訊息。",
        waitStreaming: "請稍候，讓目前的回覆傳送完成。",
      },
      stats: {
        online: "線上並準備就緒",
        idle: "暫無活動",
        prompts: "提問次數",
        responses: "回覆次數",
        thisWeek: "本週",
        flagged: "已標記",
        biomarkers: "生物標記",
        latestDoc: "最新文件：",
        untitled: "未命名",
        nextEvent: "下一個事件：",
        onDate: "於",
      },
      empty: {
        title: "開始您的對話",
        description:
          "可以詢問與醫療文件相關的問題、為即將到來的門診預做準備，或請助手產出適合與照護團隊分享的摘要。AI 助手會在每一個步驟陪伴您。",
        features: {
          documentAnalysis: "文件分析",
          visitPreparation: "門診前準備",
          healthSummaries: "健康摘要",
          biomarkerInsights: "生物標記洞察",
        },
      },
      summaryCard: {
        title: "助手摘要",
        online: "線上",
        idle: "閒置",
        updated: "更新於 {relative}",
        updatedFallback: "剛剛更新",
      },
      ui: {
        quickPrompts: "快速提示",
        thinking: "思考中…",
        thoughtShort: "思考了幾秒",
        thoughtDuration: "思考了 {seconds} 秒",
        usedSourcesTemplate: "使用了 {count} 個來源",
        send: "發送訊息",
        previousBranch: "上一個分支",
        nextBranch: "下一個分支",
        branchPageTemplate: "{current} / {total}",
      },
      attachments: {
        addPhotosOrFiles: "新增相片或檔案",
        uploadFiles: "上傳檔案",
        imageLabel: "圖片",
        fileLabel: "附件",
        altFallback: "附件",
        removeAttachmentAria: "移除附件",
        errors: {
          accept: "沒有檔案符合允許的類型。",
          maxFileSize: "所有檔案均超過大小上限。",
          maxFiles: "檔案數量過多，部分檔案未加入。",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "上傳健康紀錄",
    title: "上傳健康紀錄",
    subtitle:
      "{caregiverName} 邀請您將紀錄上傳到您的 Polaris 照護工作區。此安全連結將在 24 小時內到期，且僅允許提交一次。",
    acceptedNotice: "上傳協議僅適用於本次提交。",
    paymentRequired:
      "照護者需要先新增點數，才能處理這些紀錄。請聯絡照護者並稍後再試。",
    unavailable: {
      title: "此上傳連結無法使用",
      message:
        "此連結可能已到期、已使用、已被撤銷或輸入錯誤。請向照護者索取新的上傳連結。",
    },
    agreement: {
      title: "上傳協議",
      description: "請先檢閱並接受協議，再透過此連結上傳文件。",
      checkboxLabel:
        "我確認我有權提交這些文件，並同意 Polaris 僅在此患者照護工作區所需範圍內儲存及分析這些文件。本協議僅適用於本次提交，不授權將其用於研究或模型改進。",
      requiredMessage: "請先接受上傳協議，再新增檔案。",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | 患者與照護者的 AI 醫療助手",
      description:
        "透過 {app} 賦能您的醫療旅程。提供照護指引、臨床試驗配對、由照護者主導的第二意見、深度研究，以及分子腫瘤委員會支援。",
      keywords:
        "AI 醫療, 照護指引, 臨床試驗, 第二意見, 深度研究, 分子腫瘤委員會, 醫療記錄管理, 照護者支援, Polaris Health",
    },
    hero: {
      badge: "獲取您想知道的一切",
      title: "AI 驅動的個體化診療分析",
      highlight: "您的決策，由我們賦能。",
      description:
        "Polaris 協助患者與家屬整理記錄、理解照護指引、尋找臨床試驗，並與能執行第二意見、深度研究、分子腫瘤委員會等進階審查的照護者協作。",
      primaryCta: "開啟您的旅程",
      secondaryCta: "了解我們如何協助您",
      trustBadges: [
        "免費開始使用",
        "註冊即享免費點數",
        "提供透明資料使用選擇的隱私與安全控制",
        "可選研發貢獻（可獲補償）",
      ],
    },
    patients: {
      badge: "患者與家屬專區",
      heading: "先從患者可直接使用的工具開始。",
      description:
        "患者可透過照護指引、臨床試驗配對，以及可選的研究貢獻計畫，獲得更清楚的路徑。進階臨床審查工具仍可透過受邀照護者使用。",
      cta: "開啟您的患者旅程",
      features: {
        aiCompanion: {
          title: "照護指引",
          description:
            "將您的記錄與實證指引路徑進行比對，查看使用了哪些資訊，並將輸出轉化為可向照護團隊提出的問題。",
        },
        supportTeam: {
          title: "臨床試驗",
          description:
            "找出可能與您的診斷、生物標記、所在地與治療史相關的招募中研究，並與臨床醫師查看篩選展望及需要試驗中心核實的標準。",
        },
        documentHub: {
          title: "研究貢獻",
          description:
            "選擇與核准的研究計畫分享去識別化資料，控制同意授權，並在有活動時追蹤補償。",
        },
      },
    },
    caregivers: {
      badge: "僅供照護者使用的臨床工具",
      heading: "照護者分析會將腫瘤治療計畫與日常支持連結起來。",
      description:
        "家屬、支援者與專業照護者可以同時查看 NCCN 腫瘤指引背景和照護者支持性照護指引，並與患者一起準備更安全的問題和照護行動。",
      cta: "加入照護團隊",
      features: {
        guidelineAnalysis: {
          title: "照護者指引分析",
          description:
            "查看診斷、分期、生物標記、治療路徑和時間軸，並結合基於照護指引的觀察清單、準備步驟和照護者問題。",
        },
        monitor: {
          title: "第二意見",
          description:
            "檢視患者紀錄、指引背景和目前治療計畫，以找出替代選項、可能被忽略的細節，以及可與治療團隊討論的重點。",
        },
        coordinate: {
          title: "深度研究",
          description:
            "針對臨床問題進行聚焦研究，並取得附來源的綜合摘要，供照護者準備就診或與專科醫師討論時使用。",
        },
        assistant: {
          title: "分子腫瘤委員會",
          description:
            "整合病理與基因組發現，形成對生物標記、療法、試驗與證據的結構化審查，協助判斷其對病例的可能意義。",
        },
        clinicalTrialMatching: {
          title: "臨床試驗配對",
          description:
            "將患者的診斷、生物標記、所在地與治療史和招募中研究比較，再與臨床團隊檢視臨床相關性、篩選展望及需要試驗中心核實的標準。",
        },
      },
    },
    howItWorks: {
      heading: "輕鬆上手",
      description: "無需複雜的設定或訓練。只需簡單幾個步驟，即可開始協調照護。",
      steps: {
        create: {
          step: "1",
          title: "建立帳戶",
          description:
            "無論是患者還是照護團隊成員，註冊過程都快速便捷，只需不到兩分鐘。",
        },
        connect: {
          step: "2",
          title: "連結您的照護圈",
          description:
            "患者可以邀請家屬、朋友或照護團隊成員加入他們的圈子。照護團隊成員只需接受邀請即可建立連結。",
        },
        manage: {
          step: "3",
          title: "共同管理健康旅程",
          description:
            "開始上傳病歷、記錄症狀、傳送安全訊息，並取得有價值的 AI 驅動見解。",
        },
      },
    },
    cta: {
      heading: "今天就開始整理您的照護歷程。",
      description:
        "使用 Polaris 整理病歷、準備問題並查看臨床試驗資訊，再與照護團隊和試驗機構核實。",
      primaryCta: "免費開啟您的旅程",
      secondaryCta: "登入您的帳戶",
      footnote: "免費開始 • 無需信用卡 • 盡在掌控",
    },
    footer: {
      description:
        "協助您和摯愛整理健康資訊、準備問題，並與照護團隊協調後續事項。",
      product: {
        title: "產品",
        links: {
          patients: "患者與家屬",
          support: "照護團隊",
          features: "功能特色",
          pricing: "價格方案",
        },
      },
      company: {
        title: "公司",
        links: {
          about: "關於我們",
          privacy: "隱私政策",
          terms: "服務條款",
          security: "安全中心",
        },
      },
      support: {
        title: "支援",
        links: {
          help: "幫助中心",
          contact: "聯絡我們",
        },
      },
      legal:
        "© {year} {app}。Polaris 是新加坡公司 DPATH PTE. LTD. 的產品。版權所有。本服務僅供參考，不可替代專業的醫療建議、診斷或治療。如有任何醫療疑問，請務必諮詢醫師或其他具備相關資格的醫療服務提供者。",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "關於我們 | {app}",
        description:
          "了解 Polaris 以及我們透過 AI 健康管理工具賦能患者與照護者的使命。",
      },
      hero: {
        title: "關於 Polaris",
        description: "幫助患者與照護者自信地面對醫療旅程。",
      },
      mission: {
        title: "我們的使命",
        content:
          "Polaris 的創立源於一個簡單而有力的使命：幫助患者及其親友掌控自己的醫療旅程。我們相信每個人都應該擁有讓健康資訊管理更輕鬆、更有條理、更不令人焦慮的工具。",
      },
      story: {
        title: "我們的故事",
        content:
          "Polaris 誕生於親身經歷複雜醫療體系的過程中，旨在彌合患者、照護者與醫療專業人員之間的鴻溝。我們深知在困難時期管理病歷、協調照護及做出明智決策的挑戰。",
      },
      values: {
        title: "我們的價值觀",
        items: [
          {
            title: "以患者為中心",
            description:
              "我們構建的一切都以患者為核心。您的需求、您的隱私和您的福祉是我們做出每一個決定的核心。",
          },
          {
            title: "隱私第一",
            description:
              "您的健康資料神聖不可侵犯。我們採用業界領先的安全措施，絕不出售或分享您的個人資訊。",
          },
          {
            title: "觸手可及的創新",
            description:
              "我們利用尖端的 AI 技術，讓複雜的健康資訊對每個人來說都易於理解且可付諸行動。",
          },
          {
            title: "充滿同理心的支援",
            description:
              "我們深知醫療過程可能會讓人不堪重負。我們的平台旨在減輕壓力，並在您最需要的時候提供清晰的指引。",
          },
        ],
      },
      team: {
        title: "我們的團隊",
        content:
          "Polaris 由一群充滿熱忱的醫療專業人員、工程師和設計師共同打造，致力於透過科技改善患者的治療成效。",
      },
      cta: {
        title: "加入我們的旅程",
        description: "立即開始自信地管理您的健康資訊。",
        button: "免費開始使用",
      },
    },
    contact: {
      meta: {
        title: "聯絡我們 | {app}",
        description:
          "與 Polaris 團隊聯繫。我們隨時為您解答問題、接收回饋並提供支援。",
      },
      hero: {
        title: "聯絡我們",
        description: "有任何問題或建議？我們很樂意聽取您的意見。",
      },
      email: {
        title: "電子郵件支援",
        description: "一般諮詢與支援",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "安全問題",
        description: "回報安全漏洞",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "回覆時間",
        description:
          "我們通常會在 24 至 48 個工作小時內回覆。如有緊急事項，請在主旨中註明。",
      },
      company: {
        title: "公司資訊",
        name: "DPATH PTE. LTD.",
        location: "新加坡",
      },
    },
    help: {
      meta: {
        title: "幫助中心 | {app}",
        description:
          "尋找有關使用 Polaris 進行健康紀錄管理與照護協調的常見問題解答。",
      },
      hero: {
        title: "幫助中心",
        description: "尋找常見問題的解答，了解如何充分利用 Polaris。",
      },
      categories: {
        all: "全部",
        gettingStarted: "入門指南",
        documents: "文件與紀錄",
        caregivers: "照護者",
        aiFeatures: "AI 功能",
        privacy: "隱私與安全",
        account: "帳戶管理",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "什麼是 Polaris？",
          answer:
            "Polaris 是一個醫療管理平台，利用 AI 技術幫助患者和照護者整理醫療紀錄、協調照護並從健康文件中獲取洞見。",
        },
        {
          category: "gettingStarted",
          question: "如何建立帳戶？",
          answer:
            "點擊首頁的「免費開始使用」，然後使用您的電子郵件地址或 Google 帳戶進行註冊。您需要驗證郵件並完善個人資料後即可開始使用。",
        },
        {
          category: "gettingStarted",
          question: "Polaris 是免費使用的嗎？",
          answer:
            "Polaris 提供包含核心功能的免費版本。進階功能和額外的 AI 分析點數可透過我們的付費方案取得。",
        },
        {
          category: "documents",
          question: "我可以上傳哪些類型的文件？",
          answer:
            "您可以上傳各種醫療文件，包括檢驗結果、影像報告、病理報告、臨床筆記等。我們支援 PDF、圖片（JPG、PNG）及常見的文件格式。",
        },
        {
          category: "documents",
          question: "Polaris 如何處理我的文件？",
          answer:
            "我們的 AI 會分析您上傳的文件，擷取生物標記、診斷和治療詳情等關鍵資訊。這些資訊會被整理到您的健康時間軸中，方便查閱。",
        },
        {
          category: "caregivers",
          question: "如何邀請照護者加入我的帳戶？",
          answer:
            "進入您的儀表板，前往「照護者」區塊，點擊「邀請照護者」。輸入他們的電子郵件地址並選擇權限等級。他們將收到加入您的照護團隊的邀請。",
        },
        {
          category: "caregivers",
          question: "我可以給照護者哪些權限？",
          answer:
            "您可以授予「僅查看」權限（查看您的紀錄）或「管理」權限（上傳文件和管理任務）。您可以精確控制每位照護者的查看和操作權限。",
        },
        {
          category: "aiFeatures",
          question: "Polaris 提供哪些 AI 功能？",
          answer:
            "Polaris 利用 AI 從文件中擷取資訊、比對臨床指引、尋找相關的臨床試驗、提供第二意見，並透過我們的 AI 助理回答有關您健康紀錄的問題。",
        },
        {
          category: "aiFeatures",
          question: "AI 分析的準確性如何？",
          answer:
            "雖然我們的 AI 能力強大，但它的設計初衷是輔助而非替代醫療專業人員。請務必與您的醫療服務提供者核實 AI 生成的見解，並參考原始醫療紀錄。",
        },
        {
          category: "privacy",
          question: "我的健康資料如何受到保護？",
          answer:
            "我們採用業界領先的安全措施，包括靜態與傳輸中資料的加密、基於角色的存取控制以及完善的稽核日誌。您的資料絕不會被出售或用於行銷目的。",
        },
        {
          category: "privacy",
          question: "誰可以看到我的健康資訊？",
          answer:
            "只有您本人以及您明確邀請的照護者可以存取您的健康資訊。您擁有對權限的完全控制權，並可以隨時撤銷存取權限。",
        },
        {
          category: "account",
          question: "如何刪除我的帳戶？",
          answer:
            "您可以在「設定」頁面刪除您的帳戶。這將從我們的系統中永久刪除您的資料，但需符合法律規定的保留要求。",
        },
        {
          category: "account",
          question: "我可以匯出我的資料嗎？",
          answer:
            "是的，您可以從「設定」頁面匯出您的健康紀錄和資料。我們支援多種匯出格式，確保您隨時可以存取自己的資訊。",
        },
      ],
      contact: {
        title: "仍需要幫助？",
        description: "如果您找不到所需的答案，我們的支援團隊隨時為您服務。",
        button: "聯絡支援",
      },
    },
    features: {
      meta: {
        title: "平台功能 | {app}",
        description:
          "探索 Polaris 的先進醫療管理功能，從 AI 驅動的病歷擷取到臨床試驗配對。",
      },
      hero: {
        title: "助力健康管理的強大工具",
        description:
          "Polaris 將尖端 AI 與直觀設計相結合，幫助您和您的照護者管理醫療旅程的方方面面。",
      },
      sections: [
        {
          id: "health-records",
          title: "智慧健康紀錄",
          description: "將零散的醫療文件轉化為結構化、可搜尋的健康歷程。",
          items: [
            {
              title: "智慧 AI 擷取",
              description:
                "以高準確度自動從 PDF 和影像中擷取診斷、治療和報告日期。",
            },
            {
              title: "生物標記追蹤",
              description:
                "透過自動化單位標準化與參考值範圍標示，將檢驗結果隨時間的變化視覺化呈現。",
            },
            {
              title: "統一時間軸",
              description:
                "從您的記錄中重建單一、按時間順序排列的完整醫療歷史視圖。",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "臨床決策支援",
          description: "利用先進的 AI 了解您的診斷並探索治療方案。",
          items: [
            {
              title: "NCCN 指引配對",
              description:
                "了解您的個人資料如何與 National Comprehensive Cancer Network 的標準照護指引相符。",
            },
            {
              title: "分子腫瘤委員會",
              description:
                "結合 Google 搜尋資訊佐證最新研究，對病理與基因組報告進行深度分析。",
            },
            {
              title: "AI 第二意見",
              description:
                "對您的記錄進行全面審查，以識別被忽視的見解或替代方案。",
            },
          ],
        },
        {
          id: "collaboration",
          title: "照護團隊協作",
          description: "在您的醫療旅程中，與最關心您的人保持聯繫。",
          items: [
            {
              title: "具權限控管的訊息傳遞",
              description:
                "在入口網站內與您授權的照護團隊進行對話；電子郵件通知不包含訊息內容。",
            },
            {
              title: "照護圈",
              description: "邀請親友即時查看紀錄、管理任務並協調照護。",
            },
            {
              title: "任務協調",
              description: "共享用藥提醒、預約追蹤和協調一致的照護計劃。",
            },
          ],
        },
        {
          id: "research",
          title: "研究與試驗",
          description: "獲取最新的醫療進展和臨床研究機會。",
          items: [
            {
              title: "試驗配對",
              description:
                "自動篩檢 ClinicalTrials.gov，為您的個人資料尋找相符的臨床研究。",
            },
            {
              title: "深度搜尋",
              description:
                "利用代理式研究工作流程彙整醫學文獻，解答複雜的健康問題。",
            },
            {
              title: "獎勵計劃",
              description:
                "向研究貢獻去識別化資料，在推動醫學進步的同時賺取獎勵。",
            },
          ],
        },
      ],
      security: {
        title: "值得信賴的安全保障",
        description: "您的健康資料非常敏感，我們以最高標準進行保護。",
        items: [
          {
            title: "AI 處理控管",
            description:
              "除非部署環境已明確核准其隱私與提供者控管機制，否則停用外部文件 AI 處理功能。",
          },
          {
            title: "加密技術",
            description:
              "TLS 保護網路傳輸；儲存保護取決於設定的基礎架構，且必須針對每個部署進行驗證。",
          },
          {
            title: "稽核日誌",
            description:
              "系統會記錄具安全性敏感度與受支援的臨床操作；應針對每個已部署的工作流程驗證稽核涵蓋範圍。",
          },
        ],
      },
      cta: {
        title: "準備好掌控全局了嗎？",
        description:
          "使用 Polaris 整理病歷紀錄，並為您的照護團隊準備附有來源連結的問題。",
        button: "立即開始",
      },
    },
    pricing: {
      meta: {
        title: "價格 | {app}",
        description: "清楚查看 Polaris 在基礎與進階功能中的點數收費方式。",
      },
      hero: {
        badge: "點數定價",
        title: "每項功能的點數成本一目了然",
        description: "在執行基礎或進階 AI 流程前，先知道會扣除多少點數。",
      },
      summary: {
        title: "點數價值",
        pricePerCreditTemplate: "1 點 = {price}",
        advancedRunTemplate: "{credits} 點（進階執行）= {price}",
        bullets: {
          cached: "檢視快取結果永遠免費",
          refund: "分析失敗可全額退還",
          neverExpire: "購買的點數不會過期",
        },
      },
      labels: {
        credits: {
          singular: "1 點",
          pluralTemplate: "{count} 點",
        },
        estimatedCostTemplate: "預估費用：{price}（{unit}）",
      },
      tiers: {
        basic: {
          title: "基礎功能",
          description: "用於整理病歷的核心資料匯入流程。",
          items: {
            documentUpload: {
              title: "文件上傳與處理",
              description: "每份進入 AI 擷取流程的文件收取一次點數。",
              unit: "每份文件",
            },
          },
        },
        advanced: {
          title: "進階功能",
          description: "用於照護規劃與醫學研究的高上下文 AI 服務。",
          items: {
            guidelineAnalysis: {
              title: "指引分析",
              description: "根據最新病歷執行指引解讀。",
              unit: "每次執行",
            },
            guidelineSuggestions: {
              title: "指引建議",
              description: "依照您的資料產生 AI 下一步建議。",
              unit: "每次執行",
            },
            secondOpinion: {
              title: "第二意見",
              description: "為目前治療計畫產生第二意見摘要。",
              unit: "每份報告",
            },
            trialMatching: {
              title: "臨床試驗配對／評估",
              description: "配對試驗並評估所選試驗的適配性。",
              unit: "每次執行",
            },
            deepSearch: {
              title: "深度搜尋",
              description: "根據病歷與證據執行多階段醫學研究。",
              unit: "每份報告",
            },
            molecularTumorBoard: {
              title: "分子腫瘤委員會",
              description: "產生分子／病理解析報告。",
              unit: "每份報告",
            },
          },
        },
      },
      cta: {
        title: "準備開始了嗎？",
        description: "建立帳戶即可先使用試用點數，之後可隨時加值。",
        primary: "立即開始",
        secondary: "聯絡支援",
      },
    },
  },
  emails: {
    testSubjectTemplate: "測試：{subject}",
    testPlaceholder: "範例",
    footerCopyright: "© 2025 Polaris。版權所有。",
    verification: {
      subject: "驗證您的 Polaris 帳戶",
      heroTitle: "歡迎來到 Polaris",
      heroSubtitle: "您的健康之旅從這裡開始",
      heading: "驗證您的電子郵件地址",
      greeting: "您好，{name}",
      intro:
        "感謝註冊 Polaris！請點擊下方按鈕驗證電子郵件，完成註冊並開始管理您的健康資訊。",
      action: "驗證電子郵件",
      copyInstruction: "或者將以下連結複製到瀏覽器：",
      expiryLabel: "重要提示：",
      expiryDetail: "為了您的安全，此驗證連結將在 24 小時後失效。",
      ignore: "如果您並未建立 Polaris 帳戶，請忽略此郵件。",
    },
    passwordReset: {
      subject: "重設您的 Polaris 密碼",
      heroTitle: "重設密碼",
      heroSubtitle: "保護您的帳戶安全",
      heading: "重設您的密碼",
      greeting: "您好，{name}",
      intro:
        "我們收到了重設 Polaris 帳戶密碼的請求。如果是您本人提出的請求，請點擊下方按鈕設定新密碼。",
      action: "重設密碼",
      copyInstruction: "或者將以下連結複製到瀏覽器：",
      expiryLabel: "安全提醒：",
      expiryDetail: "為了保護您的安全，此密碼重設連結將在 1 小時後失效。",
      ignore: "如果不是您本人請求，請忽略此郵件，您的帳戶仍然安全。",
      supportNote: "如果需要進一步協助，請聯絡我們的照護團隊。",
    },
    taskReminder: {
      common: {
        greeting: "您好，{name}",
        labels: {
          task: "任務",
          due: "截止時間",
          priority: "優先程度",
          category: "類別",
          notes: "備註",
          createdBy: "建立者",
        },
        cta: "查看任務",
        signature: "此致，\nPolaris 團隊",
      },
      created: {
        subject: "新任務：{title}",
        heading: "已新增任務",
        intro: "已新增一項任務：",
        introWithCreator: "{creator} 已新增一項任務：",
        closing: "您可以隨時查看和管理此任務。",
      },
      dueSoon: {
        subject: "提醒：{title} 將在 24 小時後到期",
        heading: "任務即將到期",
        intro: "以下任務將在 24 小時後到期，請及時處理：",
        closing: "別忘了在截止時間前完成任務！",
      },
      dueUrgent: {
        subject: "緊急：{title} 將在 1 小時後到期",
        heading: "緊急任務提醒",
        intro: "該任務將在 1 小時後到期：",
        closing: "請盡快完成此任務！",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "預約提醒：{{date}} 的 {{title}}",
        html: "<div><h2>預約提醒</h2><p>{{firstName}} 您好，</p><p>這是您即將到來的預約提醒。</p><p><strong>{{title}}</strong></p><p>日期：{{date}}</p><p>時間：{{time}}</p><p>地點：{{location}}</p><p>醫療提供者：{{provider}}</p></div>",
        text: "預約提醒\n\n{{firstName}} 您好，\n\n{{title}}\n日期：{{date}}\n時間：{{time}}\n地點：{{location}}\n醫療提供者：{{provider}}",
      },
      document_uploaded: {
        subject: "新文件已提供：{{documentTitle}}",
        html: '<div><h2>新文件已提供</h2><p>{{firstName}} 您好，</p><p>{{documentTitle}} 已新增至您的健康記錄。</p><p>類型：{{documentType}}</p><p>上傳日期：{{uploadDate}}</p><p>上傳者：{{uploadedBy}}</p><p><a href="{{loginUrl}}">檢視文件</a></p></div>',
        text: "新文件已提供\n\n{{firstName}} 您好，\n\n{{documentTitle}}\n類型：{{documentType}}\n上傳日期：{{uploadDate}}\n上傳者：{{uploadedBy}}\n檢視：{{loginUrl}}",
      },
      biomarker_alert: {
        subject: "生物標記警示：{{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>生物標記警示</h2><p>{{firstName}} 您好，</p><p>{{biomarkerName}}：{{value}} {{unit}}</p><p>參考值範圍：{{normalRange}}</p><p>檢驗日期：{{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">檢視結果</a></p></div>',
        text: "生物標記警示\n\n{{firstName}} 您好，\n\n{{biomarkerName}}：{{value}} {{unit}}\n參考值範圍：{{normalRange}}\n檢驗日期：{{testDate}}\n{{recommendation}}\n檢視：{{loginUrl}}",
      },
      weekly_digest: {
        subject: "您的每週健康摘要 - {{weekOf}} 當週",
        html: '<div><h2>您的每週健康摘要</h2><p>{{firstName}} 您好，</p><p>查看您在 {{weekOf}} 當週的健康活動記錄。</p><p><a href="{{dashboardUrl}}">檢視完整儀表板</a></p></div>',
        text: "您的每週健康摘要\n\n{{firstName}} 您好，\n\n查看您在 {{weekOf}} 當週的健康活動記錄。\n儀表板：{{dashboardUrl}}",
      },
      message_received: {
        subject: "Polaris 中有新的安全訊息",
        html: '<div><p>Polaris 中有一則新的安全訊息等待查看。</p><p><strong>發送時間：</strong> {{sentTime}}</p><p>為保護隱私，請登入後查看訊息內容。</p><p><a href="{{messageUrl}}">查看安全訊息</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "Polaris 中有一則新的安全訊息等待查看（發送時間：{{sentTime}}）。\n為保護隱私，請登入後查看訊息內容。\n查看安全訊息：{{messageUrl}}\n\n此致，\nPolaris 團隊",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}} 邀請您加入他們的照護團隊",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 邀請您加入 Polaris 的照護團隊。</p><p>角色：{{relationship}}</p><p>邀請截止：{{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">接受邀請</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 邀請您加入他們的照護團隊。\n角色：{{relationship}}\n邀請截止：{{expirationDate}}\n接受邀請：{{acceptInvitationUrl}}\n\n此致，\nPolaris 團隊",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} 已接受您的邀請",
        html: '<div><p>您好，{{patientName}}，</p><p>{{caregiverName}} 已接受您的邀請。</p><p>電子郵件：{{caregiverEmail}}</p><p>關係：{{relationship}}</p><p><a href="{{caregiversUrl}}">管理照護團隊</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{patientName}}，\n{{caregiverName}} 已接受您的邀請。\n電子郵件：{{caregiverEmail}}\n關係：{{relationship}}\n管理：{{caregiversUrl}}\n\n此致，\nPolaris 團隊",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} 已取消對您的邀請",
        html: "<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 已取消邀請您加入他們的照護團隊。</p><p>如有疑問，請直接聯繫對方。</p><p>此致，<br/>Polaris 團隊</p></div>",
        text: "您好，{{caregiverName}}，\n{{patientName}} 已取消邀請您加入他們的照護團隊。\n如有疑問，請直接聯繫對方。\n\n此致，\nPolaris 團隊",
      },
      caregiver_invitation_resent: {
        subject: "提醒：{{patientName}} 邀請您加入照護團隊",
        html: '<div><p>您好，{{caregiverName}}，</p><p>提醒：{{patientName}} 邀請您加入他們的照護團隊。</p><p>角色：{{relationship}}</p><p>邀請截止：{{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">接受邀請</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{caregiverName}}，\n提醒：{{patientName}} 邀請您加入他們的照護團隊。\n角色：{{relationship}}\n邀請截止：{{newExpirationDate}}\n接受邀請：{{acceptInvitationUrl}}\n\n此致，\nPolaris 團隊",
      },
      caregiver_permission_updated: {
        subject: "您在 {{patientName}} 的權限已更新",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 更新了您在其帳戶中的權限。</p><p>之前：{{previousPermission}}</p><p>現在：{{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">開啟支援工作區</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 更新了您在其帳戶中的權限。\n之前：{{previousPermission}}\n現在：{{newPermission}}\n開啟工作區：{{supportWorkspaceUrl}}\n\n此致，\nPolaris 團隊",
      },
      caregiver_access_revoked: {
        subject: "您對 {{patientName}} 的存取權限已被撤銷",
        html: "<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 已撤銷您對其健康資訊的存取權限。</p><p>如有疑問，請直接聯繫對方。</p><p>此致，<br/>Polaris 團隊</p></div>",
        text: "您好，{{caregiverName}}，\n{{patientName}} 已撤銷您對其健康資訊的存取權限。\n如有疑問，請直接聯繫對方。\n\n此致，\nPolaris 團隊",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} 已核准您的管理權限請求",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 已核准您的管理權限請求，您現在可以管理文件、訊息和任務。</p><p><a href="{{supportWorkspaceUrl}}">開啟支援工作區</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 已核准您的管理權限請求，您現在可以管理文件、訊息和任務。\n開啟工作區：{{supportWorkspaceUrl}}\n\n此致，\nPolaris 團隊",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} 拒絕了您的管理權限請求",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 拒絕了您的管理權限請求。您仍保留唯讀權限。</p><p><a href="{{supportWorkspaceUrl}}">開啟支援工作區</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 拒絕了您的管理權限請求。您仍保留唯讀權限。\n開啟工作區：{{supportWorkspaceUrl}}\n\n此致，\nPolaris 團隊",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} 請求管理權限",
        html: '<div><p>您好，{{patientName}}，</p><p>{{caregiverName}}（{{caregiverEmail}}）請求獲得管理級權限，以便協助處理文件和任務。</p><p><a href="{{dashboardUrl}}">查看並處理請求</a></p><p>如果您已處理，可忽略此郵件。</p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{patientName}}，\n{{caregiverName}}（{{caregiverEmail}}）請求獲得管理級權限，以便協助處理文件和任務。\n查看請求：{{dashboardUrl}}\n如果您已處理，可忽略此郵件。\n\n此致，\nPolaris 團隊",
      },
      manage_access_request_decision: {
        subject: "您的管理權限請求已{{decision}}",
        html: '<div><p>您好，{{caregiverName}}，</p><p>您為 {{patientName}} 提交的管理權限請求已 {{decision}}。</p><p><a href="{{dashboardUrl}}">開啟工作區</a></p><p>此致，<br/>Polaris 團隊</p></div>',
        text: "您好，{{caregiverName}}，\n您為 {{patientName}} 提交的管理權限請求已 {{decision}}。\n開啟工作區：{{dashboardUrl}}\n\n此致，\nPolaris 團隊",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "電子信箱",
      passwordLabel: "密碼",
      nameLabel: "全名",
      newPasswordLabel: "新密碼",
      confirmPasswordLabel: "確認新密碼",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "請輸入密碼",
      namePlaceholder: "請輸入您的全名",
      forgotPasswordLink: "忘記密碼？",
      backToSignIn: "返回登入頁",
      orContinue: "或透過以下方式繼續",
      socialLoginWith: "使用 {provider} 登入",
      sessionExpired: "為了您的帳戶安全，連線階段已逾期。請重新登入以繼續。",
    },
    signIn: {
      title: "歡迎回來",
      description: "登入帳戶，繼續您的健康旅程。",
      button: "登入",
      buttonLoading: "正在登入…",
      noAccount: "還沒有帳號？",
      noAccountCta: "立即註冊",
    },
    signUp: {
      title: "建立帳戶",
      description: "加入我們，獲取個人化的健康見解與支援。免費註冊，即刻開始。",
      roleLegend: "請選擇您的角色",
      roleHelper:
        "這有助於我們為您提供個人化的體驗。「照護團隊」包括家人、朋友及任何協助照護的人員。",
      roles: {
        patient: {
          label: "我是患者或家屬",
          description: "我正在為自己或親人尋求健康支援。",
        },
        caregiver_support: {
          label: "我是照護團隊成員",
          description: "我正在為他人提供照護與支援。",
        },
      },
      button: "建立帳戶",
      buttonLoading: "正在建立帳戶…",
      terms: {
        template: "繼續操作即代表您同意{terms}和{privacy}。",
        agreement:
          "我已閱讀並同意{terms}和{privacy}，並確認{medicalDisclaimer}。",
        termsLabel: "服務條款",
        privacyLabel: "隱私政策",
        medicalDisclaimerLabel: "醫療免責聲明",
      },
      hasAccount: "已有帳號？",
      hasAccountCta: "直接登入",
    },
    forgotPassword: {
      title: "忘記密碼？",
      description:
        "沒問題。請在下方輸入您的電子信箱，我們將寄送重設連結至您的信箱。",
      placeholder: "輸入您的電子信箱",
      button: "寄送重設連結",
      buttonLoading: "正在寄送…",
      successToast: "重設密碼連結已寄送至您的電子郵件！",
    },
    resetPassword: {
      title: "設定新密碼",
      description: "請為您的帳戶設定高強度的新密碼。長度至少需 8 個字元。",
      emailLabel: "電子郵件地址",
      button: "重設密碼",
      buttonLoading: "正在重設…",
      successToast: "密碼重設成功！請重新登入。",
    },
    betterError: {
      metaTitle: "身份驗證錯誤",
      title: "身份驗證錯誤",
      descriptionFallback:
        "處理您的請求時遇到問題。請再試一次；若問題仍然存在，請聯絡應用程式擁有者。",
      actions: {
        signIn: "前往登入",
        goHome: "帶我回首頁",
      },
      errorCodeTemplate: "錯誤代碼：{code}",
    },
    completeProfile: {
      titleTemplate: "歡迎，{name}！讓我們開始設定您的個人資料。",
      title: "歡迎！讓我們設定您的資料。",
      description:
        "填寫更多詳細資訊有助於我們為您量身打造專屬體驗，並為您連結合適的資源。",
      roleLegend: "您的主要角色是？",
      roleHelper:
        "這有助於我們瞭解您將如何使用 Polaris。您可以隨時更改此設定。",
      button: "完成設定",
      buttonLoading: "正在儲存…",
      errors: {
        agreementRequired: "您必須同意條款與條件。",
        saveFailed: "暫時無法儲存您的角色。請再試一次。",
      },
    },
    errors: {
      invalidFormData: "表單資料無效。",
      verifyEmailBeforeSignIn: "登入前請先驗證您的電子郵件地址。",
      resendEmail: "重新寄送郵件",
      signInFailed: "登入失敗。",
      invalidLoginMethod: "登入方式無效。",
      unexpectedError: "發生未預期的錯誤。",
      signUpSuccessful: "註冊成功！請查看電子郵件中的驗證連結。",
      didntReceiveIt: "沒收到嗎？",
    },
    pageTitles: {
      signIn: "登入",
      signUp: "註冊",
    },
    resendVerification: {
      title: "重新寄送驗證信",
      description: "輸入您的電子郵件地址以取得新的驗證連結。",
      emailLabel: "電子郵件地址",
      emailPlaceholder: "email@example.com",
      submit: "寄送驗證信",
      submitting: "寄送中…",
      tipsTitle: "沒收到信嗎？",
      tips: [
        "檢查垃圾郵件（Spam）資料夾",
        "確認輸入的電子郵件地址正確",
        "等待幾分鐘讓郵件送達",
      ],
      alreadyVerified: "已經驗證了？",
      signInCta: "登入",
      success: "驗證信已寄出！請查看收件匣與垃圾郵件匣。",
      invalidEmail: "請輸入有效的電子郵件地址",
      failedToSend: "驗證郵件寄送失敗。請再試一次。",
    },
  },
  notFound: {
    title: "找不到",
    message: "抱歉，找不到該頁面。",
    content: "找不到",
    detail: "您欲瀏覽的頁面不存在或已被移動。讓我們帶您回到正軌。",
    pageNotFoundDetail: "找不到請求的頁面。",
  },
  errors: {
    unexpected: "發生未預期的錯誤。",
    notFound404: "404 找不到",
    error: "錯誤",
    generic: "發生錯誤",
    operationFailed: "操作失敗",
    serverConfiguration: "伺服器設定錯誤。請再試一次。",
    boundary: {
      title: "糟糕！發生了錯誤",
      notFoundTitle: "找不到頁面。",
      unexpectedDetail: "發生了意外錯誤，請重試。",
      stackTrace: "堆疊追蹤",
    },
  },
  validation: {
    password: {
      required: "密碼為必填項。",
      minLength: "密碼至少需要 8 個字元。",
      maxLength: "密碼必須少於 32 個字元。",
    },
    name: {
      required: "姓名為必填項。",
      minLength: "姓名至少需要 3 個字元。",
    },
    adminName: {
      minLength: "姓名至少需要 2 個字元。",
      maxLength: "姓名長度需小於 120 個字元。",
    },
    email: {
      required: "電子郵件為必填。",
      tooLong: "電子郵件地址長度必須少於 190 個字元。",
      invalid: "電子郵件地址無效。",
    },
    token: {
      required: "權杖為必填。",
    },
    agreement: {
      required: "您必須同意條款與條件。",
    },
    auth: {
      invalidProvider: "指定的登入提供者無效。",
      passwordConfirmationMismatch: "新密碼與確認密碼不一致。",
    },
    todos: {
      titleRequired: "待辦標題為必填。",
      titleMinLength: "待辦標題至少需要 10 個字元。",
      titleMaxLength: "待辦標題必須少於 255 個字元。",
      patientIdRequired: "必須提供有效的病患 ID。",
      dueDateFuture: "到期日必須在未來。",
    },
    patientInsights: {
      numberInvalid: "請輸入有效數字。",
      valueRequired: "數值為必填。",
      unitRequired: "數值結果必須填寫單位。",
      valueTooLong: "數值過長（最多 500 個字元）。",
      observationDateRequired: "觀察日期為必填。",
      dateInvalid: "請輸入有效日期。",
      biomarkerNameRequired: "請輸入生物標記名稱。",
      biomarkerNameTooLong: "生物標記名稱過長。",
      unitTooLong: "單位長度不能超過 24 個字元。",
      minCannotExceedMax: "最小值不能大於最大值。",
      categoryRequired: "請選擇類別。",
      categoryTooLong: "類別過長。",
      symptomTooLong: "症狀名稱請盡量簡短。",
      severityInvalid: "請選擇嚴重程度。",
      noteTooLong: "備註請控制在 2000 個字元以內。",
      noteOrSymptomRequired: "請填寫備註或症狀以便記錄。",
      idRequired: "ID 為必填項。",
      eventTypeInvalid: "請選擇有效的事件類型。",
      titleRequired: "標題為必填項。",
      titleTooLong: "標題過長（最多 200 個字元）。",
      descriptionTooLong: "描述過長（最多 1000 個字元）。",
    },
    adminPatients: {
      patientNameRequired: "病患姓名為必填。",
      patientRequired: "病患為必填。",
      patientIdRequired: "病患 ID 為必填。",
      supportConnectionRequired: "支援關係為必填。",
      relationshipIdRequired: "關係 ID 為必填。",
      keepUnder190: "請控制在 190 個字元以內。",
      languageTooLong: "語言不得超過 80 個字元。",
      dateFormatYyyyMmDd: "請使用 YYYY-MM-DD 格式。",
      permissionLevelRequired: "請選擇權限等級。",
      relationshipTooLong: "關係不得超過 120 個字元。",
    },
    adminCaregivers: {
      caregiverNameRequired: "照護者姓名為必填。",
      caregiverRequired: "照護者為必填。",
      caregiverIdRequired: "照護者 ID 為必填。",
      connectionRequired: "關聯為必填。",
      relationshipIdRequired: "關聯 ID 為必填。",
      roleRequired: "請選擇角色。",
      permissionLevelRequired: "請選擇權限等級。",
      relationshipTooLong: "關係描述須少於 120 個字元。",
    },
    adminUsers: {
      userIdRequired: "使用者 ID 為必填。",
      amountRequired: "金額為必填。",
      amountInvalid: "請輸入整數。",
      amountCannotBeZero: "金額不可為零。",
      amountTooLarge: "金額過大。",
      reasonRequired: "原因為必填。",
      reasonTooLong: "原因請控制在 190 個字元以內。",
    },
    file: {
      required: "檔案為必填。",
    },
  },
  todos: {
    title: "任務",
    addTask: "新增任務",
    viewAllTasks: "查看所有任務",
    createTaskTitle: "建立新任務",
    createTaskDescription: "新增任務並填寫詳細資訊、優先程度與到期日。",
    assignedPatientRequired: "您需要有指派的患者才能建立任務。",
    summary: {
      caughtUp: "您已全部完成。",
      pendingTemplate: "未完成任務：{pending}",
      pendingOverdueTemplate: "未完成：{pending} · 逾期：{overdue}",
    },
    emptyState: {
      title: "尚無任務",
      description: "新增任務以開始追蹤您的照護計畫。",
    },
    noTasksFound: "找不到任務",
    noTasksFoundDetail: "請嘗試調整篩選條件或建立新任務。",
    filters: {
      allTasks: "所有任務",
      overdue: "已逾期",
      dueToday: "今日到期",
      thisWeek: "本週",
      completed: "已完成",
      allPriorities: "所有優先權",
      urgent: "緊急",
      high: "高",
      normal: "普通",
      low: "低",
      allCategories: "所有類別",
      medication: "用藥",
      appointment: "預約",
      exercise: "運動",
      diet: "飲食控制",
      labWork: "檢驗",
      other: "其他",
    },
    form: {
      patient: "患者",
      selectPatient: "選擇患者",
      taskTitle: "任務名稱",
      taskTitlePlaceholder: "輸入任務說明",
      priority: "優先權",
      selectPriority: "選擇優先權",
      category: "類別",
      selectCategory: "選擇類別",
      dueDate: "截止日期 (選填)",
      notes: "備註 (選填)",
      notesPlaceholder: "新增更多詳情或說明",
      addTask: "新增任務",
      addingTask: "正在新增…",
    },
    item: {
      overdueBy: "逾期",
      due: "截止於",
      overdueByTemplate: "逾期 {distance}",
      dueToday: "今日到期",
      dueTemplate: "到期 {distance}",
    },
    errors: {
      patientRequired: "必須選擇患者。",
      todoNotFound: "找不到任務。",
      accessDenied: "存取被拒絕。",
    },
    apiErrors: {
      todoIdRequired: "需要任務 ID。",
    },
  },
  userNav: zhHantUserNav,
  admin: {
    nav: {
      dashboard: "主頁",
      auditLog: "稽核日誌",
      users: "使用者",
      patients: "病患",
      caregivers: "照護者",
      systemSettings: "系統設定",
      operations: "營運",
      roles: "角色",
      permissions: "權限",
      settings: "設定",
      cache: "快取管理",
    },
    operations: operationsCopy["zh-Hant"],
    userMenu: {
      accountSettings: "帳戶設定",
      logout: "登出",
      avatarAlt: "使用者頭像",
    },
    cache: {
      description: "管理並監控 LLM 快取效能與儲存",
      actions: {
        refresh: "重新整理",
        clearExpired: "清除過期",
        clearAll: "全部清除",
      },
      dialogs: {
        clearExpired: {
          title: "清除過期項目？",
          description: "刪除已超過過期時間的快取列。",
        },
        clearAll: {
          title: "清除所有快取項目？",
          description:
            "移除所有 LLM 快取項目。在快取重新預熱前，這可能會增加延遲與成本。",
        },
        clearNamespace: {
          title: "清除命名空間？",
          descriptionTemplate: "這將刪除 {namespace} 中的所有快取項目。",
        },
      },
      metrics: {
        namespaces: "命名空間",
        totalEntries: "總項目數",
        expiredEntries: "過期項目數",
        totalSize: "總大小",
      },
      table: {
        title: "快取命名空間",
        headers: {
          namespace: "命名空間",
          entries: "項目",
          expired: "過期",
          size: "大小",
          lastUpdated: "最後更新",
          nextExpiry: "下次過期",
          actions: "操作",
        },
        empty: "找不到快取項目。",
      },
    },
    patients: {
      pageTitle: "患者",
      activeRecordsTemplate: {
        singular: "1 筆有效紀錄。",
        pluralTemplate: "{count} 筆有效紀錄。",
      },
      toasts: {
        deleted: "已移除患者。",
        deleteFailed: "無法刪除患者。",
      },
      apiErrors: {
        "email-already-exists": "已有使用該電子郵件的使用者。",
        "email-already-in-use": "該電子郵件已被其他使用者使用。",
        "patient-delete-failed": "刪除患者失敗。請重試或聯繫支援團隊。",
        "patient-load-failed": "無法載入患者詳細資料。請重試。",
        "patient-not-found": "找不到患者。",
        "support-email-required": "需要照護者電子郵件。",
        "support-email-not-caregiver": "該電子郵件屬於非照護者帳戶。",
        "support-member-create-failed": "無法建立照護者。",
        "support-connection-already-exists": "此照護者已存在關聯。",
        "support-connection-load-failed": "無法載入支援關聯。",
        "support-connection-not-found": "找不到支援關聯。",
      },
      detail: {
        joinedTemplate: "已加入 {relative}",
        lastUpdatedTemplate: "最後更新於 {relative}",
        supportTeamDescription: "管理照護者的存取權限與邀請。",
        supportTeamEmpty: "暫無支援成員。",
        deleteRecord: "刪除患者紀錄",
      },
      create: {
        title: "新患者",
        description: "建立新的患者紀錄",
        addPatient: "新增患者",
        fullName: "姓名",
        email: "電子郵件",
        preferredName: "偏好稱呼",
        preferredLanguage: "偏好語言",
        primaryDiagnosis: "主要診斷",
        diagnosisStage: "診斷階段",
        careFacility: "醫療機構",
        oncologyLead: "主治腫瘤科醫師",
        dateOfBirth: "出生日期",
        cancel: "取消",
        create: "建立患者",
        creating: "正在建立患者…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "選填",
        },
        toasts: {
          added: "已新增患者。",
          saveFailed: "無法儲存患者資料。",
        },
      },
      edit: {
        trigger: "編輯個人資料",
        title: "編輯患者",
        description: "更新患者詳細資料。變更將立即對其照護者顯示。",
        save: "儲存變更",
        saving: "正在儲存…",
        toasts: {
          updated: "已更新患者資料。",
          updateFailed: "無法更新患者資料。",
        },
      },
      table: {
        emptyMessage: "尚無患者。",
        notAvailable: "—",
        search: {
          placeholder: "依姓名或電子郵件搜尋",
          ariaLabel: "搜尋患者",
          clearFilterAriaLabel: "清除篩選條件",
        },
        columns: {
          patient: "患者",
          diagnosis: "診斷",
          supportTeam: "照護者",
          createdAt: "建立時間",
          preferredTemplate: "偏好：{name}",
        },
        supportTeam: {
          activeTemplate: "啟用中：{count}",
          pendingTemplate: "待處理：{count}",
        },
        actions: {
          open: "開啟",
          remove: "移除",
        },
        deleteDialog: {
          title: "確定要刪除患者紀錄？",
          description: "此操作將移除該患者、其文件及支援關聯。此操作無法復原。",
          cancel: "取消",
          confirm: "刪除",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "支援成員",
            relationship: "關係",
            permissions: "權限",
            status: "狀態",
            invited: "已邀請",
            actions: "操作",
          },
          fallbackSupportMember: "支援成員",
        },
        removeDialog: {
          title: "移除支援成員？",
          description: "他們將立即失去對此患者的存取權限。",
        },
        toasts: {
          removed: "已移除支援成員。",
          removeFailed: "無法移除成員。",
        },
        add: {
          trigger: "新增支援成員",
          title: "邀請照護者",
          description: "將照護者、家屬或臨床醫師與此患者建立關聯。",
          fields: {
            relationship: "關係（選填）",
            permissions: "權限",
            status: "狀態",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "例如：姊妹、腫瘤科醫師",
            accessLevel: "選擇等級",
            status: "選擇狀態",
          },
          accessLevels: {
            view: "僅檢視",
            edit: "可管理",
          },
          statuses: {
            pending: "待處理",
            accepted: "已接受",
            revoked: "已撤銷",
          },
          actions: {
            invite: "邀請支援",
            inviting: "邀請中…",
          },
          toasts: {
            added: "已新增支援成員。",
            addFailed: "無法新增支援成員。",
          },
        },
        edit: {
          title: "編輯存取權限",
          descriptionTemplate: "調整 {name} 的權限或狀態。",
          supportMemberFallback: "該支援成員",
          fields: {
            relationship: "關係（選填）",
            permissions: "權限",
            status: "狀態",
          },
          placeholders: {
            relationship: "例如：姊妹",
            accessLevel: "選擇等級",
            status: "選擇狀態",
          },
          accessLevels: {
            view: "僅檢視",
            edit: "可管理",
          },
          statuses: {
            pending: "待處理",
            accepted: "已接受",
            revoked: "已撤銷",
          },
          actions: {
            save: "儲存",
            saving: "儲存中…",
          },
          toasts: {
            updated: "已更新支援成員。",
            updateFailed: "無法更新支援成員。",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "照護者",
      professional: "專業版",
      professionalBadge: "專業版",
      notProfessional: "非專業版",
      activeRecordsTemplate: {
        singular: "1 位照護者。",
        pluralTemplate: "{count} 位照護者。",
      },
      toasts: {
        deleted: "已移除照護者。",
        deleteFailed: "無法刪除照護者。",
      },
      apiErrors: {
        "email-already-exists": "該電子郵件已有使用者註冊。",
        "email-already-in-use": "該電子郵件已被其他使用者使用。",
        "invalid-role": "請選擇有效的照護者角色。",
        "caregiver-delete-failed": "刪除照護者失敗。請重試或聯繫支援團隊。",
        "caregiver-load-failed": "無法載入照護者詳細資料。請重試。",
        "caregiver-not-found": "找不到照護者。",
        "patient-email-required": "患者電子郵件為必填。",
        "patient-not-found": "找不到患者。",
        "patient-email-not-patient": "該電子郵件屬於非患者帳戶。",
        "connection-already-exists": "此照護者已與該患者建立關聯。",
        "connection-load-failed": "無法載入患者關聯。",
        "connection-not-found": "找不到患者關聯。",
      },
      detail: {
        joinedTemplate: "加入於 {relative}",
        lastUpdatedTemplate: "最後更新於 {relative}",
        roleLabel: "角色",
        professionalLabel: "會員資格",
        professionalGrantedByTemplate: "{date} 由 {name} 授予",
        statusLabel: "狀態",
        statusActive: "啟用中",
        statusBanned: "已停權",
        patientsDescription: "管理此照護者可存取的患者。",
        patientsEmpty: "尚無關聯的患者。",
        deleteAccount: "刪除照護者帳戶",
      },
      create: {
        title: "新增照護者",
        description: "建立新的照護者帳戶",
        addCaregiver: "新增照護者",
        fullName: "全名",
        email: "電子郵件",
        role: "角色",
        create: "建立照護者",
        creating: "建立照護者中…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "選擇角色",
        },
        toasts: {
          added: "已新增照護者。",
          saveFailed: "無法儲存照護者。",
        },
      },
      edit: {
        trigger: "編輯個人資料",
        title: "編輯照護者",
        description: "更新照護者資料。變更將套用至所有關聯的患者。",
        professionalMembership: "專業會員資格",
        professionalMembershipDescription:
          "授予專業專屬工具的存取權限（HIS/EMR 匯出與患者教育報告）。",
        save: "儲存變更",
        saving: "儲存中…",
        toasts: {
          updated: "已更新照護者。",
          updateFailed: "無法更新照護者。",
        },
      },
      table: {
        emptyMessage: "尚無照護者。",
        notAvailable: "—",
        search: {
          placeholder: "依姓名或電子郵件搜尋",
          ariaLabel: "搜尋照護者",
          clearFilterAriaLabel: "清除篩選條件",
        },
        columns: {
          caregiver: "照護者",
          professional: "專業版",
          patients: "患者",
          createdAt: "建立時間",
        },
        filters: {
          professional: "專業版",
          professionalBadge: "專業版",
          notProfessional: "非專業版",
        },
        patients: {
          activeTemplate: "啟用中：{count}",
          pendingTemplate: "待處理：{count}",
        },
        actions: {
          open: "開啟",
          remove: "移除",
        },
        membershipDialog: {
          title: "撤銷專業會員資格？",
          description:
            "此照護者將失去專業專屬工具的存取權限。現有患者資料不會變更。",
          confirm: "撤銷會員資格",
        },
        deleteDialog: {
          title: "確定要刪除照護者帳戶？",
          description: "此操作將移除該照護者及其患者關聯。此操作無法復原。",
          cancel: "取消",
          confirm: "刪除",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "患者",
            relationship: "關係",
            permissions: "權限",
            status: "狀態",
            invited: "邀請時間",
            actions: "操作",
          },
        },
        removeDialog: {
          title: "確定要移除患者關聯？",
          description: "該照護者將立即失去對此患者的存取權限。",
        },
        toasts: {
          removed: "已移除患者關聯。",
          removeFailed: "無法移除關聯。",
        },
        add: {
          trigger: "新增患者",
          title: "關聯患者",
          description: "授予此照護者存取患者工作區的權限。",
          fields: {
            relationship: "關係（選填）",
            permissions: "權限",
            status: "狀態",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "例如：主要照護者",
            accessLevel: "選擇等級",
            status: "選擇狀態",
          },
          accessLevels: {
            view: "僅檢視",
            edit: "可管理",
          },
          statuses: {
            pending: "待處理",
            accepted: "已接受",
            revoked: "已撤銷",
          },
          actions: {
            connect: "關聯患者",
            connecting: "關聯中…",
          },
          toasts: {
            added: "已關聯患者。",
            addFailed: "無法關聯患者。",
          },
        },
        edit: {
          title: "編輯存取權限",
          descriptionTemplate: "調整 {name} 的權限或狀態。",
          fields: {
            relationship: "關係（選填）",
            permissions: "權限",
            status: "狀態",
          },
          placeholders: {
            relationship: "例如：主要照護者",
            accessLevel: "選擇等級",
            status: "選擇狀態",
          },
          accessLevels: {
            view: "僅檢視",
            edit: "可管理",
          },
          statuses: {
            pending: "待處理",
            accepted: "已接受",
            revoked: "已撤銷",
          },
          actions: {
            save: "儲存",
            saving: "儲存中…",
          },
          toasts: {
            updated: "已更新關聯。",
            updateFailed: "無法更新關聯。",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "找不到使用者。",
        selection: {
          selectAllAria: "全選",
          selectRowAria: "選取此列",
        },
        search: {
          placeholder: "依姓名搜尋",
          ariaLabel: "依姓名搜尋",
          clearFilterAriaLabel: "清除篩選條件",
        },
        actions: {
          adjustCredits: "調整點數",
        },
        columns: {
          user: "使用者",
          id: "ID",
          role: "角色",
          proxyOwner: "代理所有者",
          proxyStatus: "代理狀態",
          status: "狀態",
          emailVerified: "電子郵件驗證",
          createdAt: "建立時間",
          credits: "點數",
          rowActions: "操作",
        },
        roles: {
          admin: "管理員",
          user: "使用者",
        },
        status: {
          active: "啟用中",
          banned: "已停權",
        },
        proxy: {
          badge: "代理",
          ownerLabel: "所有者",
          noOwner: "無所有者",
          status: {
            proxy: "代理",
            regular: "一般",
          },
        },
        emailVerified: {
          verified: "已驗證",
          notVerified: "未驗證",
        },
        reservedTemplate: "{count} 已預留",
        deleteDialog: {
          title: "您確定嗎？",
          descriptionTemplate:
            "此操作無法復原。這將永久刪除 {count} 位已選取的使用者{suffix}。",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "調整 {name} 的點數",
          description: "新增或扣除已購買的點數。此操作不影響免費試用點數。",
          currentBalance: "目前餘額",
          reservedTemplate: "{count} 已預留",
          amountLabel: "調整額度",
          amountHelper: "輸入正數以新增點數，或輸入負數以扣除點數。",
          reasonLabel: "原因",
          reasonPlaceholder: "例如：因服務中斷補償點數",
          submit: "套用調整",
          submitting: "套用中…",
        },
        toasts: {
          updated: "已更新點數。",
          updateFailed: "無法更新點數。",
        },
        apiErrors: {
          forbidden: "禁止存取",
          userNotFound: "找不到使用者。",
          insufficientBalance: "點數餘額不足，無法扣除。",
          unknown: "發生了錯誤。",
        },
      },
    },
    dashboard: {
      metaTitle: "主頁",
      breadcrumb: "主頁",
      greetingTemplate: "👋 您好，{name}",
      description: "在單一工作區中監控平台存取與受管轄的研發營運。",
      sectionNavigationLabel: "儀表板區段",
      platformOverview: {
        title: "平台總覽",
        description: "Polaris 全平台的帳戶與存取健康狀態。",
        totalAccounts: {
          title: "帳戶總數",
          helper: "所有已註冊的 Polaris 身分",
        },
        patientAccounts: {
          title: "病患帳戶",
          helper: "病患及受託管病患身分",
        },
        caregiverAccounts: {
          title: "照護者帳戶",
          helper: "支援與臨床照護者身分",
        },
        restrictedAccounts: {
          title: "受限帳戶",
          helper: "需要存取權限審查的帳戶",
        },
      },
      researchOperations: {
        title: "研究營運",
        description: "專案活動、知情同意、匯出及款項發放工作量。",
      },
      metrics: {
        totalCampaigns: {
          title: "活動總數",
          helper: "已追蹤的研發貢獻方案",
        },
        activeConsents: {
          title: "有效同意",
          helper: "跨活動的病患授權",
        },
        pendingExports: {
          title: "待處理匯出",
          helper: "佇列中或處理中的工作",
        },
        pendingPayouts: {
          title: "待處理付款",
          helper: "等待處理的帳目",
        },
      },
      campaignManagement: {
        title: "活動管理",
        description: "檢視各活動狀態、同意狀況並觸發款項發放。",
        headers: {
          campaign: "活動",
          reward: "獎勵",
          consents: "同意",
          pending: "待處理",
          lastExport: "上次匯出",
          status: "狀態",
          actions: "操作",
        },
        rewardTypeFallback: "禮品卡",
        consentsActive: "有效",
        consentsRevoked: "已撤回",
        pendingExportsLabel: "匯出",
        pendingRewardsLabel: "獎勵",
        lastExportEmpty: "尚無匯出",
        statusSelectLabel: "選擇活動狀態",
        statuses: {
          draft: "草稿",
          active: "進行中",
          paused: "暫停",
          archived: "已歸檔",
          completed: "已完成",
        },
        queuePayouts: {
          idle: "排入付款佇列",
          pending: "排入佇列中…",
        },
      },
      recentConsents: {
        title: "最新同意",
        description: "檢視病患授權並觸發手動匯出。",
        headers: {
          patient: "病患",
          campaign: "活動",
          status: "狀態",
          updated: "更新時間",
          export: "匯出",
        },
        statusActive: "有效",
        statusRevoked: "已撤回",
        patientUnknown: "未知",
        emailUnknown: "無電子郵件",
        exportButtons: {
          idle: "請求匯出",
          pending: "請求中…",
        },
      },
      audit: {
        title: "稽核活動",
        description: "最新研發貢獻事件",
        realtime: "即時",
        empty: "尚無稽核紀錄。",
        actorSystem: "系統",
        viewFullLog: "查看完整稽核日誌",
      },
      exportJobs: {
        title: "匯出工作",
        description: "佇列中或處理中的活動匯出",
        empty: "未找到匯出工作。",
        requestedByTemplate: "由 {name} 提出",
        created: "建立時間",
        completed: "完成時間",
        notAvailable: "—",
        statuses: {
          pending: "待處理",
          processing: "處理中",
          completed: "已完成",
          failed: "失敗",
        },
        errors: {
          export_section_required: "必須選擇至少一個匯出區段。",
          consent_required: "匯出活動資料前需要病患同意。",
          unexpected_error: "發生非預期錯誤。",
        },
      },
      paymentBatches: {
        title: "付款批次",
        description: "最近的付款提交",
        empty: "尚未建立付款批次。",
        batchLabelTemplate: "批次 {id}",
        itemCountTemplate: "{count} 項",
        submitted: "提交時間",
        notes: "備註",
        noNotes: "—",
        statuses: {
          pending: "待處理",
          processing: "處理中",
          completed: "已完成",
          failed: "失敗",
        },
      },
      confirmations: {
        cancel: "取消",
        status: {
          title: "要變更活動狀態嗎？",
          description:
            "將 {campaign} 變更為 {status}。這可能會影響收案與後續作業。",
          confirm: "變更狀態",
        },
        payout: {
          title: "要將活動款項發放排入佇列嗎？",
          description:
            "為 {campaign} 建立包含 {count} 筆待處理獎勵的付款批次。",
          confirm: "排入款項發放佇列",
        },
        export: {
          title: "申請病患資料匯出？",
          description:
            "匯出 {campaign} 中 {patient} 已同意的文件、生物標記與時間軸資料。",
          confirm: "申請匯出",
        },
      },
      toasts: {
        statusUpdated: "活動狀態已更新",
        statusUpdateFailed: "無法更新狀態",
        payoutQueued: "付款批次已排入佇列",
        payoutQueueFailed: "無法將付款排入佇列",
        exportRequested: "匯出請求已提交",
        exportRequestFailed: "無法請求匯出",
      },
      apiErrors: {
        forbidden: "禁止存取",
        missingIntent: "缺少意圖。",
        campaignReferenceMissing: "缺少活動參考。",
        invalidCampaignStatus: "活動狀態無效。",
        campaignNotFound: "找不到活動。",
        statusRequired: "狀態為必填。",
        patientReferenceMissing: "缺少患者參考。",
        patientConsentRequired: "此活動沒有病患的有效同意。",
        noPendingRewards: "此活動沒有待處理的獎勵。",
        unsupportedIntent: "不支援的管理端意圖。",
        internalServerError: "伺服器內部錯誤。",
      },
    },
    auditLog: {
      metaTitle: "稽核日誌",
      breadcrumb: "稽核日誌",
      title: "稽核日誌",
      description: "用於合規與安全監控的完整稽核追蹤",
      stats: {
        totalEntries: "總項目數",
        last24Hours: "過去 24 小時",
        uniqueActors: "不重複操作者",
        uniquePatients: "不重複患者",
      },
      export: {
        title: "匯出",
        fields: {
          format: "格式",
          actor: "執行者",
          action: "操作",
          resourceType: "資源類型",
          startDate: "開始日期",
          endDate: "結束日期",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "下載匯出檔案",
      },
      common: {
        allActors: "所有執行者",
        allActions: "所有操作",
        allResourceTypes: "所有類型",
      },
      filters: {
        title: "篩選",
        actor: "執行者",
        action: "操作",
        resourceType: "資源類型",
        patientId: "患者 ID",
        patientIdPlaceholder: "輸入患者 ID",
        clear: "清除篩選條件",
      },
      entries: {
        titleTemplate: "稽核紀錄（共 {total} 筆）",
        empty: "沒有符合篩選條件的稽核紀錄。",
        actorSystem: "系統",
        patientTemplate: "患者：{name}（{email}）",
        resourceTemplate: "資源：{resourceId}",
        headers: {
          action: "操作",
          actor: "執行者",
          patient: "患者",
          resource: "資源",
          date: "日期",
        },
      },
      relativeFallback: "最近",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "支援工作空間",
      subtitle: {
        caughtUp: "你已全部處理完畢。",
        trackingTemplate: "正在追蹤 {count} 位需要關注的患者。",
      },
      welcomeTemplate: "歡迎回來，{name}",
      welcomeFallbackName: "照護團隊",
      severities: {
        critical: "緊急",
        high: "高優先權",
        medium: "中優先權",
        low: "低優先權",
      },
      sla: {
        overdue: "SLA 已逾期",
        due: "SLA 將在 {time} 到期",
        remaining: "剩餘 {time}",
      },
      stats: {
        patientsInView: {
          label: "目前顯示的患者",
          help: "符合你的篩選條件",
        },
        highPriority: {
          label: "高優先權",
          help: "高或嚴重警示",
        },
        unreadMessages: {
          label: "未讀訊息",
          help: "等待你處理的對話",
        },
        pendingInvites: {
          label: "待處理邀請",
          help: "需要跟進的權限變更",
        },
      },
      controls: {
        title: "佇列控制",
        description: "調整篩選條件、搜尋患者並重新整理檢視。",
        searchPlaceholder: "搜尋患者",
        searchAriaLabel: "搜尋患者",
        searchButton: "搜尋",
        sortAriaLabel: "排序佇列",
        sortPlaceholder: "排序佇列",
        sortOptions: {
          attention: "預設排序",
          severity: "嚴重度最高",
          unread: "未讀最多",
          name: "姓名 A–Z",
        },
        refresh: "重新整理佇列",
        refreshing: "重新整理中…",
        configureAlerts: "設定警示",
      },
      filters: {
        labels: {
          all: "全部",
          unread: "未讀",
          high: "高優先權",
          "pending-invite": "待處理邀請",
        },
        descriptions: {
          all: "目前所有有待關注訊號的患者。",
          unread: "有未讀支援訊息的患者。",
          high: "僅顯示高/嚴重等級警示。",
          "pending-invite": "未接受邀請或需要跟進的權限變更。",
        },
      },
      empty: {
        title: "沒有患者需要關注",
        description: "當有新訊息、任務或文件時，將自動顯示在這裡。",
      },
      pagination: {
        template: "第 {page} / {totalPages} 頁 · {total} {unit}",
        unitSingular: "位患者",
        unitPlural: "位患者",
        previous: "上一頁",
        next: "下一頁",
      },
      patientCard: {
        needsAttention: "需要關注",
        counts: {
          messages: "訊息",
          tasks: "任務",
          documents: "文件",
        },
        openWorkspace: "開啟工作空間",
        openWorkspaceAria: "開啟 {name} 的工作空間",
      },
      attentionSummary: {
        unread_message: {
          label: "未讀訊息",
          singular: "1 則未讀訊息",
          pluralTemplate: "{count} 則未讀訊息",
        },
        overdue_todo: {
          label: "逾期任務",
          singular: "1 個逾期任務",
          pluralTemplate: "{count} 個逾期任務",
        },
        due_soon_todo: {
          label: "即將到期任務",
          singular: "1 個即將到期任務",
          pluralTemplate: "{count} 個即將到期任務",
        },
        new_document: {
          label: "新文件",
          singular: "1 份新文件",
          pluralTemplate: "{count} 份新文件",
        },
        manual_review: {
          label: "人工審核",
        },
        pending_invite: {
          label: "待處理邀請",
        },
        guideline_alert: {
          label: "指南解讀警示",
        },
        compliance_audit: {
          label: "合規稽核",
        },
      },
      attentionReasons: {
        unread_message: "未讀訊息",
        overdue_todo: "逾期任務",
        due_soon_todo: "即將到期任務",
        new_document: "新文件",
        manual_review: "人工審核",
        pending_invite: "待處理邀請",
        guideline_alert: "指南解讀警示",
        compliance_audit: "合規稽核",
      },
      attentionReasonDescriptions: {
        unread_message: "病患或照護團隊成員傳送了尚未確認的新訊息。",
        overdue_todo: "指派給該病患的支援任務已逾期。",
        due_soon_todo: "任務將在 48 小時內到期。",
        new_document: "最近上傳的文件需要審查或核准擷取。",
        manual_review: "管理員或自動流程將此病患標記為需要人工審查。",
        pending_invite: "邀請尚未接受且即將到期。",
        guideline_alert: "指南或第二意見的結果需要關注。",
        compliance_audit: "合規或安全部門標記了需要調查的異常活動。",
      },
    },
    layout: {
      metaTitle: "患者工作空間",
      backToPatients: "返回患者列表",
      overviewDescription: "此患者的工作概覽與協作中心。",
      fallbackPatientName: "患者",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "偏好名稱",
      preferredNameFallback: "未設定",
      signedInAsLabel: "登入身分",
      signedInAsFallback: "照護團隊",
      primaryDiagnosisLabel: "主要診斷",
      primaryDiagnosisFallback: "尚未記錄",
      contextPrompt: "需要更多背景嗎？",
      manageSupportTeam: "管理照護團隊",
      shortcuts: {
        title: "工作空間快捷鍵",
        description: "快速前往常用的分頁與工具。",
      },
      categories: {
        overview: "概覽",
        care: "護理協調",
        clinical: "臨床分析",
        aiTools: "AI 智能",
        settings: "設定",
        navigation: "工作空間選單",
        patientWorkspace: "患者工作空間",
      },
      tabs: {
        summary: "摘要",
        documents: "文件",
        messages: "訊息",
        tasks: "任務",
        access: "權限",
        "research-contribution": "研發貢獻",
        guidelines: "指南解讀",
        trials: "臨床試驗",
        biomarkers: "生物標記",
        timeline: "時間軸",
        assistant: "AI 助手",
        "self-reports": "自我記錄",
        "deep-search": "深度搜尋",
        "second-opinion": "第二診療意見",
        "molecular-tumor-board": "分子病理學解讀",
      },
    },
    molecularTumorBoard: {
      cardTitle: "分子病理學解讀",
      cardDescription: "查看患者的分子病理學解讀報告。",
      viewOnlyTitle: "僅限查看權限",
      viewOnlyDescription:
        "您對該患者的分子病理學解讀報告具有唯讀權限。您無法生成或重新整理報告。",
      sourcesTitle: "所需報告",
      sourcesDescription: "在產生解讀之前，必須提供（並已擷取）這些報告。",
      historyTitle: "歷史記錄",
      historyDescription: "之前的分子病理學解讀報告。",
      empty: "暫無分子病理學解讀報告。",
      reportTitle: "報告",
      reportDescription: "查看最新分子病理學分析的狀態與產生的解讀。",
    },
    assistant: {
      bannerTitle: "患者 AI 助手對話（唯讀）",
      bannerDescription:
        "你正在查看患者的 AI 助手對話紀錄。照護團隊無法代替患者發送訊息。",
      cardTitle: "AI 助手",
      cardDescription: "查看患者與 AI 助手的對話。",
      empty: "患者尚未開始任何 AI 助手對話。",
      sidebarTitle: "對話",
      threadFallbackTitle: "未命名對話",
      startedTemplate: "{distance} 開始",
      selectThread: "選擇對話以查看訊息",
      noMessages: "此對話尚無訊息。",
      readOnlyNote:
        "這是患者對話的唯讀檢視。照護團隊無法在此對話串中傳送訊息。",
    },
    messages: {
      noThreadTitle: "訊息對話串",
      noThreadDescription:
        "尚未建立與該患者的訊息對話串。傳送第一則訊息後將會自動建立。",
      conversationTitleTemplate: "與 {name} 的對話",
      unreadBadgeTemplate: "{count} 則未讀",
      emptyState: "尚無訊息。請在下方開始對話。",
      senderLabels: {
        patient: "患者",
        you: "你",
      },
      statusLabels: {
        sending: "傳送中",
        read: "已讀",
        sent: "已送出",
        delivered: "已送達",
      },
      statusAriaTemplate: "訊息 {status}",
      errors: {
        "patient-id-required": "需要患者 ID。",
        "invalid-request": "無效的請求",
        "content-required": "訊息不可為空",
        "send-failed": "傳送訊息失敗",
        "invalid-action": "無效的操作",
        "manage-required": "權限不足。需要管理權限。",
      },
      selectThreadPrompt: "選擇對話以查看訊息",
      quickRepliesLabel: "快速回覆：",
      quickRepliesPlaceholder: "選擇範本",
      textareaPlaceholder: "輸入你的訊息…",
      send: "發送",
      sending: "發送中…",
      cannedResponses: {
        followUp: {
          label: "需要跟進",
          content: "嗨，這裡需要跟進。可以提供更多細節嗎？",
        },
        documentsReviewed: {
          label: "文件已檢視",
          content: "我已檢視你的文件，一切正常。如有疑問請告知。",
        },
        appointmentReminder: {
          label: "預約提醒",
          content: "提醒你即將到來的預約，請確認能否出席。",
        },
        thankYou: {
          label: "謝謝",
          content: "感謝分享資訊。我會查看並儘快回覆你。",
        },
      },
      formatRelativeFallbacks: {
        unknown: "未知",
        recently: "最近",
      },
      threadStartedTemplate: "{distance} 開始",
      noConversationSelected: "選擇對話以查看訊息",
    },
    guidelines: {
      viewOnlyTitle: "僅限查看",
      viewOnlyDescription:
        "你僅能查看此患者的指南內容，無法執行新的分析或選擇指南。",
      cardTitle: "NCCN 指南分析",
      cardDescription: "查看基於 NCCN 臨床實務指南的分析結果。",
      languageToggle: {
        legend: "顯示語言",
        modes: {
          patient: "患者語言",
          my: "我的語言",
        },
        translating: "正在翻譯…",
        automatedNotice:
          "自動翻譯 — 尚未核實。在做出決策之前，請與病患原始語言報告進行比對。",
        errors: {
          translationFailed: "無法翻譯報告。請再試一次。",
        },
      },
      noReport: "沒有可用的完整報告資料。",
      generatedTemplate: "產生時間 {time}",
      unknownTime: "未知",
      caregiverReport: {
        summaryTitle: "照護者支持簡報",
        readinessTemplate: "準備度 {score}%",
        tumorGuidelineTitle: "NCCN 腫瘤指南解讀分析",
        tumorGuidelineDescription:
          "查看診斷、分期、生物標記、治療路徑和時間軸，確保照護支持始終與腫瘤治療計畫保持一致。",
        clarifyTitle: "在照護變得更困難前先釐清",
        clarifyWithCareTeam: "與照護團隊釐清",
        watchlistTitle: "觀察清單和升級處理",
        watchNow: "現在觀察",
        trackOverTime: "持續追蹤",
        longerTermConcern: "較長期關注",
        watchlistEmpty:
          "未產生具體觀察清單。在假設無需監測之前，請先與腫瘤團隊核對照護計畫。",
        careCadenceTitle: "照護節奏和治療時間軸",
        cadenceEmpty:
          "未產生照護節奏。請詢問照護團隊在就診前、治療後以及症狀變化時應監測什麼。",
        coordinationTitle: "準備和協調計畫",
        coordinationEmpty:
          "未產生準備步驟。請詢問腫瘤團隊在下次就診或治療前需要安排什麼。",
        tasks: "任務",
        cautions: "注意事項",
        whyItMatters: "為什麼重要",
        preparationSteps: "準備步驟",
        questionsTitle: "給照護團隊的問題",
        supportTitle: "照護者支持",
        nutritionTitle: "營養和舒適",
        supportActions: "支持行動",
        stressTitle: "壓力和備用支持",
      },
      toasts: {
        analysisStarted: "已開始指南分析。",
      },
      emptyState: {
        noGuidelineSelected: "尚未選擇指南。",
        selectGuidelineButton: "選擇指南",
        noAnalysisYet: "此指南尚無分析結果。",
        runAnalysisButton: "執行分析",
      },
      selectorDialog: {
        title: "選擇指南",
        description: "選擇要執行分析的指南。",
      },
    },
    timeline: {
      cardTitle: "患者健康時間軸",
      cardDescription: "查看患者的健康事件與里程碑。",
      viewOnly: {
        title: "僅限查看",
        description: "你僅能查看時間軸，無法新增或修改事件。",
      },
      filters: {
        eventTypeLabel: "事件類型",
        viewLabel: "顯示",
      },
      empty: "找不到此患者的時間軸事件。",
      mockEvents: {
        initialConsultation: {
          title: "初次就診",
          description: "首次會面討論症狀與病史",
        },
        bloodWorkResults: {
          title: "血液檢查結果",
          description: "已完成全血球計數與代謝生化套組檢查",
        },
        mriScan: {
          title: "MRI 掃描",
          description: "進行 MRI 以評估關節損傷",
        },
        treatmentPlanStarted: {
          title: "開始治療計畫",
          description: "已啟動物理治療與用藥方案",
        },
        progressReview: {
          title: "進度回顧",
          description: "每月回診以監測治療進展",
        },
        biomarkerUpdate: {
          title: "生物標記更新",
          description: "發炎指標顯示改善",
        },
        medicalDocumentUpload: {
          title: "上傳醫療文件",
          description: "已上傳專科轉診報告",
        },
        medicationInteractionAlert: {
          title: "警示：藥物交互作用",
          description: "偵測到目前用藥之間可能存在交互作用",
        },
        followUpAppointment: {
          title: "追蹤門診",
          description: "與初級照護醫師進行每季回診",
        },
        newPrescription: {
          title: "新處方",
          description: "已更新藥物處方",
        },
      },
    },
    biomarkers: {
      cardTitle: "患者生物標記",
      cardDescription: "追蹤並監測患者的檢驗結果與生物標記趨勢。",
      viewOnlyTitle: "僅限查看",
      viewOnlyDescription: "你僅能查看此患者的生物標記，無法新增新讀數。",
      empty: "找不到此患者的生物標記資料。",
      recentReadings: "近期讀數",
      trends: "趨勢",
      trendsPanel: {
        empty: "目前尚無生物標記趨勢。",
        descriptionFallback: "沒有提供描述。",
      },
      metrics: {
        trackedSingular: "已追蹤生物標記",
        trackedPlural: "已追蹤生物標記",
        flaggedSingular: "異常值",
        flaggedPlural: "異常值",
      },
      table: {
        empty: "沒有可用的讀數。",
        headers: {
          biomarker: "生物標記",
          value: "數值",
          referenceRange: "參考範圍",
          date: "日期",
          status: "狀態",
        },
        status: {
          outOfRange: "超出範圍",
          normal: "正常",
          notAssessed: "尚未評估",
          qualitative: "定性",
        },
        referenceRangeNa: "不適用",
      },
    },
    selfReports: {
      addReport: {
        trigger: "新增記錄",
        title: "新增自我記錄",
        description: "為此患者新增一筆自我記錄。",
        fieldLabels: {
          category: "類別",
          categoryPlaceholder: "選擇類別",
          symptom: "症狀",
          symptomPlaceholder: "例如：輕微頭痛",
          notes: "備註（選填）",
          notesPlaceholder: "補充說明",
          severity: "嚴重程度",
          severityPlaceholder: "選擇嚴重程度",
          recordedAt: "記錄日期",
        },
        actions: {
          cancel: "取消",
          submit: "新增",
          submitting: "新增中…",
        },
      },
      toasts: {
        success: "自我記錄已新增",
        error: "新增自我記錄失敗",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "僅限查看",
        description: "你僅能查看此患者的深度搜尋，無法執行新的搜尋。",
      },
      cardTitle: "深度文獻搜尋",
      cardDescription: "搜尋醫學文獻以獲得患者專屬洞察。",
      actions: {
        newSearch: "新搜尋",
      },
      history: {
        title: "搜尋歷史",
      },
      newSearch: {
        heading: "開始新搜尋",
      },
      messages: {
        manageRequired: "需要管理權限才能執行新搜尋。",
        empty: "沒有搜尋紀錄。開始新搜尋以建立第一筆結果。",
        selectFromHistory: "從歷史中選擇一筆搜尋以查看結果。",
      },
      toasts: {
        started: "深度搜尋已開始",
        failed: "無法開始搜尋",
        permission: "需要管理權限才能執行搜尋",
      },
      errors: {
        "query-required": "需要輸入查詢內容。",
        "start-failed": "無法開始搜尋。",
      },
      failed: {
        title: "搜尋失敗",
        description: "搜尋時發生錯誤，請再試一次。",
      },
    },
    marketplace: {
      overview: {
        title: "研發貢獻管理",
        descriptionTemplate: "檢視 {name} 的活動邀請、同意狀態及匯出紀錄。",
        stats: {
          eligibleCampaigns: "符合資格的活動",
          eligibleHint: "依據群組篩選條件",
          activeConsents: "有效同意書",
          activeHint: "不含待處理或已撤銷的同意書",
          exportsRecorded: "已記錄的匯出",
          exportsHint: "包含排隊中及已完成的匯出",
        },
      },
      matches: {
        title: "群組配對",
        description:
          "Polaris 自動化系統每晚更新配對結果。請在啟動匯出前，利用此清單引導照護者對話。",
        empty: "尚無群組配對。",
        headers: {
          campaign: "活動",
          reason: "原因",
          matched: "配對時間",
        },
        reasonFallback: "符合群組篩選條件",
      },
      campaigns: {
        title: "活動邀請",
        description:
          "從患者首頁切換同意狀態。當同意有效時，支援人員可在下方觸發更新的匯出。",
        empty: "尚未向此患者發出任何活動邀請。",
        headers: {
          campaign: "活動",
          organization: "機構",
          consent: "同意",
          reward: "獎勵",
          updated: "更新時間",
          actions: "操作",
        },
        invitePending: "邀請進行中",
        independent: "獨立",
      },
      consentStatus: {
        pending: "待處理",
        active: "有效",
        revoked: "已撤回",
      },
      exports: {
        title: "匯出日誌",
        description: "追蹤每個活動的匿名匯出及付款狀態。",
        empty: "尚未產生任何匯出。",
        headers: {
          campaign: "活動",
          exported: "匯出時間",
          sections: "區段",
          records: "紀錄",
          payment: "付款",
          reference: "參考編號",
          download: "下載",
        },
        paymentStatus: {
          pending: "待處理",
          processing: "處理中",
          paid: "已付款",
          failed: "失敗",
        },
        copyReference: "複製付款參考編號",
        copied: "已複製",
        download: "下載",
        expiresLabel: "到期時間 {datetime}",
        linkExpired: "連結已過期",
      },
      actions: {
        export: "產生匯出",
        exporting: "匯出中…",
      },
      toasts: {
        exportCreated: "已建立匯出",
        exportQueued: "匯出工作已排入佇列。請在下方監控完成狀態。",
        exportQueuedWithCount:
          "已將 {count} 筆紀錄排入佇列等待交付。請在下方監控完成狀態。",
        exportFailed: "匯出資料失敗",
        referenceCopied: "已複製參考編號",
        referenceCopyFailed: "無法複製參考編號",
        clipboardUnavailable: "無法存取剪貼簿",
      },
      common: {
        na: "不適用",
        notAvailable: "無法取得",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "缺少文件內容資訊。",
        permission: "只有編輯者可以執行此操作。",
        "note-required": "備註不可為空。",
        "note-failed": "無法新增備註。",
        "invalid-action": "無效的快速操作。",
        "status-failed": "無法更新文件狀態。",
        "job-required": "需要工作 ID。",
        "summary-review-failed": "無法儲存摘要審閱紀錄。",
        "unsupported-action": "不支援的操作。",
      },
      success: {
        "note-added": "已新增備註。",
        "status-ready": "文件已標記為就緒。",
        "status-flagged": "文件已標記為需跟進。",
        "summary-reviewed": "摘要已審閱",
      },
    },
    documents: {
      title: "文件庫",
      empty: "沒有可用文件。建議患者上傳醫療記錄。",
      goToWorkspace: "前往完整文件工作空間",
      untitled: "無標題文件",
      mobileSummary: {
        text: "您的安全醫療紀錄庫。AI 會自動擷取關鍵資料並摘要每份上傳的文件。",
        nextStep: "檢視最新摘要",
      },
      header: {
        uploadedTemplate: "{relative} 上傳 · {type}",
      },
      metadata: {
        title: "中繼資料",
        type: "類型",
        source: "來源",
        priority: "優先權",
        uploaded: "上傳時間",
        uncategorized: "未分類",
      },
      loading: "載入文件洞察中…",
      summary: {
        title: "AI 摘要",
        pending: "摘要待生成。",
        review: "標記摘要已審閱",
        helper: "僅記錄對摘要和重點的審閱，不代表逐項核實臨床事實。",
        reviewed: "摘要已審閱",
        reviewedTemplate: "{team} 於 {relative} 審核",
        reviewedByTeam: "照護團隊",
      },
      processing: {
        title: "處理狀態",
        jobStatus: "工作狀態",
        stage: "階段",
        queuedAt: "排隊時間",
        completedAt: "完成時間",
        queued: "排隊中",
        inProgress: "處理中",
        lastError: "最後錯誤：{error}",
      },
      notes: {
        title: "內部備註",
        placeholder: "新增內部備註…",
        save: "儲存備註",
        empty: "尚無備註。",
        authorTemplate: "作者：{author}",
        supportAuthor: "照護團隊",
      },
      footer: {
        openDetails: "開啟完整細節",
        markReady: "標記就緒",
        flagFollowUp: "標記需跟進",
        readOnly: "你可以查看文件，但只有編輯者能核准 AI 擷取或更新中繼資料。",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "僅限查看",
        description: "你僅能查看此患者的第二診療意見，無法生成新報告。",
      },
      cardTitle: "AI 第二診療意見",
      cardDescription: "查看基於患者指南分析生成的第二診療意見報告。",
      languageToggle: {
        legend: "顯示語言",
        modes: {
          patient: "患者語言",
          my: "我的語言",
        },
        translating: "正在翻譯…",
        automatedNotice:
          "自動翻譯 — 尚未核實。在做出決策之前，請與病患原始語言報告進行比對。",
        errors: {
          translationFailed: "無法翻譯報告。請再試一次。",
        },
      },
      toasts: {
        started: "第二診療意見報告生成已開始",
        alreadyLatest: "最新的報告已經符合目前的輸入內容。",
        failed: "無法生成報告",
      },
      errors: {
        server_config: "伺服器設定錯誤，請再試一次。",
        unexpected_error: "發生未預期的錯誤。",
        unknown_intent: "未知的請求。",
        missing_guideline: "請先確認病歷中的原發腫瘤類型，再申請第二意見。",
        missing_analysis_context: "缺少分析內容。",
      },
      messages: {
        noAnalyses: "找不到指南分析。請先執行指南分析再請求第二診療意見。",
        manageRequired: "需要管理權限才能生成新的第二診療意見報告。",
      },
      form: {
        analysisLabel: "選擇指南分析",
        notAvailable: "不適用",
        questionLabel: "問題（選填）",
        questionPlaceholder: "輸入你想問第二診療意見的具體問題…",
      },
      actions: {
        generate: "生成第二診療意見",
      },
      report: {
        title: "第二診療意見報告",
        subtitleTemplate: "基於 {guideline} 分析",
        badge: "已生成",
      },
    },
    access: {
      permission: {
        title: "你的權限等級",
        labels: {
          limitedManage: "部分管理權限",
          admin: "管理員",
          edit: "可管理",
          view: "僅查看",
          none: "無直接權限",
        },
        status: {
          fullAccess: "完整權限",
          waiting: "等待接受邀請",
        },
        request: {
          title: "需要管理文件或任務？",
          description: "申請提升權限，讓患者審核並核准。",
          buttons: {
            default: "申請可管理權限",
            requesting: "申請中…",
            sent: "已送出申請",
          },
          success: "申請已送出，患者將收到通知以供審核。",
          errorFallback: "無法送出申請。",
          errors: {
            "patient-id-required": "需要患者 ID。",
            "only-caregiver": "只有照護團隊成員可以申請可管理權限。",
            "relationship-not-found": "找不到照護團隊成員關係。",
            "caregiver-not-active":
              "只有處於有效狀態的照護者才能申請管理權限。",
            "already-has-manage-access": "您已擁有管理權限。",
            "request-failed": "無法送出申請。",
            "unsupported-action": "不支援的操作。",
          },
        },
      },
      caregivers: {
        title: "照護者存取權限",
        empty: "目前沒有照護者連結到此患者。",
        pendingName: "待處理的支援成員",
        pendingEmail: "等待接受邀請",
        acceptedAtTemplate: "{relative} 已接受",
        invitedAtTemplate: "{relative} 已邀請",
      },
      audit: {
        title: "近期活動",
        timeframeLabel: "時間範圍",
        timeframePlaceholder: "時間範圍",
        filterLabel: "篩選",
        filterPlaceholder: "所有活動",
        timeframes: {
          all: "所有時間",
          "24h": "最近 24 小時",
          "7d": "最近 7 天",
          "30d": "最近 30 天",
        },
        filters: {
          all: "所有活動",
        },
        empty: {
          none: "尚未記錄任何工作區活動。",
          filtered: "沒有符合篩選條件的活動。",
        },
        actorFallback: "系統",
        resourceIdLabel: "資源 ID：{id}",
        actions: {
          showMore: "顯示更多",
          showLess: "顯示較少",
        },
        roles: {
          admin: "管理員",
          patient: "患者",
          supportTeam: "照護者",
          unknown: "未知",
        },
        resourceTypes: {
          patient_workspace: "患者工作區",
          document: "文件",
          message: "訊息",
          message_thread: "訊息對話串",
          task: "任務",
          caregiver_access: "照護者存取權限",
          audit_log: "稽核日誌",
          data_campaign: "資料活動",
          credits: "點數",
        },
      },
      relationshipStatus: {
        accepted: "已啟用",
        pending: "待處理",
        revoked: "已撤銷",
        unknown: "未知",
      },
      relativeFallback: "最近",
    },
    summary: {
      overview: {
        label: "患者概覽",
        diagnosisLabel: "主要診斷：{diagnosis}",
        buttons: {
          documents: "文件",
          tasks: "任務",
          messages: "訊息",
        },
      },
      clinicalSummary: {
        title: "臨床摘要",
        regenerate: "重新產生",
        regeneratingToast: "正在重新產生臨床摘要…",
        generating: "正在產生…",
        delayed: "處理延遲，正在自動重試…",
        failed: "無法產生臨床摘要。",
        queueFailed: "無法將臨床摘要任務加入佇列。",
        regenerateFailed: "無法重新產生臨床摘要。",
        empty: "臨床摘要尚不可用。",
        noSnapshot: "沒有可用的患者快照內容。",
      },
      insights: {
        guideline: {
          title: "指引解讀分析",
          empty: "此患者尚未產生任何指引解讀分析。",
          cta: "查看指引解讀",
        },
        secondOpinion: {
          title: "第二意見",
          empty: "此患者尚未產生第二意見報告。",
          cta: "查看報告",
        },
      },
      documents: {
        title: "近期文件",
        empty: "尚未上傳任何文件。",
        metaTemplate: "{status} • {relative}",
        viewAll: "查看所有文件",
      },
      tasks: {
        title: "未完成任務",
        empty: "沒有未完成的支援任務。",
        dueTemplate: "{relative} 到期",
        noDueDate: "無到期日",
        viewAll: "查看所有任務",
        openMessages: "開啟訊息",
      },
      messages: {
        title: "訊息",
        unreadTemplate: "有 {count} 則未讀訊息{suffix}等待您回覆。",
        unreadSuffixPlural: "",
        caughtUp: "全部處理完畢—沒有未讀訊息。",
        recentEmpty: "尚無對話，請從「訊息」分頁開始。",
        viewAll: "查看所有訊息",
      },
      insightCard: {
        updatedTemplate: "{relative} 更新",
        noActivity: "沒有活動",
      },
      relativeFallbacks: {
        unknown: "未知",
        recently: "最近",
      },
    },
    trials: {
      viewOnlyTitle: "僅限查看",
      viewOnlyDescription: "您僅能查看此患者的臨床試驗，無法執行新的配對。",
      cardTitle: "臨床試驗配對",
      toasts: {
        started: "臨床試驗配對已開始",
        failed: "無法開始配對",
      },
      status: {
        running: "配對進行中",
        lastRun: "最近一次配對",
        completedTemplate: "{distance} 已完成",
        failed: "最近一次失敗",
        processing: "處理臨床試驗中…",
      },
      matches: {
        none: "尚未找到臨床試驗。",
        singular: "已從最近一次執行儲存 1 項臨床試驗。",
        plural: "已從最近一次執行儲存 {count} 項臨床試驗。",
      },
      assessment: {
        label: "評估深度",
        optionTemplate: "前 {count} 項臨床試驗{s}",
        description: "我們將深入評估前 {limit} 項臨床試驗。",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "每段癌症旅程的溫柔陪伴。",
          subtitle:
            "Polaris 彙整你的資料，標示需要關注的重點，並讓你的照護團隊保持一致，讓決策更踏實——不再倉促。",
          primaryCta: {
            label: "登入",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "探索旅程",
            to: "#journey",
          },
          reassurance:
            "病患控制存取權限 • 工作流程連結來源 • 建議由臨床醫師複核",
        },
        promises: [
          {
            title: "讀懂每一份文件",
            body: "用淺白易懂的解讀與臨床背景，把出院摘要、病理報告與檢驗單變成你可以採取的下一步。",
          },
          {
            title: "一起提前一步",
            body: "一眼看到即將到來的預約、任務與生物標記變化，並把簡報分享給支持你的人。",
          },
          {
            title: "自信提問",
            body: "Polaris 助手解釋結果、起草溝通要點，並記住團隊討論內容，讓你不必從零開始。",
          },
        ],
        journey: {
          heading: "Polaris 如何陪你同行",
          lead: "從第一次上傳到每一次追蹤，我們為你降低噪音，讓你更從容地呼吸。",
          steps: [
            {
              stage: "01",
              title: "收集與整理",
              description:
                "上傳 PDF、掃描檔或電子郵件截圖。Polaris 安全保存原始檔案，並自動建立結構化紀錄。",
              helper: "把你已有的資料帶來即可——無需手動輸入。",
            },
            {
              stage: "02",
              title: "看見重點",
              description:
                "關鍵檢驗值、治療里程碑與 AI 摘要並排呈現，讓你始終掌握最新進展。",
              helper: "時間軸、生物標記趨勢與文件會為你和醫療團隊保持同步。",
            },
            {
              stage: "03",
              title: "為就診做準備",
              description:
                "生成就診簡報，包含要問的問題、需要提及的變化，以及可參考且符合 NCCN 標準的指引。",
              helper: "可安全下載或分享給將參加就診的任何人。",
            },
            {
              stage: "04",
              title: "共享並共同決策",
              description:
                "邀請照護團隊進入受控工作區，或依你的意願向研究貢獻匿名資料。",
              helper: "你決定誰能看到什麼——同意可細分、可撤回，並會記錄在案。",
            },
          ],
        },
        careNetwork: {
          heading: "也為你的團隊提供支援",
          lead: "癌症並不只發生在一個人身上。Polaris 讓每個人保持同步，而不增加你的負擔。",
          points: [
            {
              title: "共享簡報",
              body: "把客製化摘要發送給家人或朋友，讓他們帶著資訊來、帶著準備去幫忙。",
            },
            {
              title: "私密筆記",
              body: "記錄感受、加入問題或記下醫師建議——照護團隊只會看到你分享的部分。",
            },
            {
              title: "緊急時刻更清晰",
              body: "為急診或新專科就診列印或匯出一頁式治療概覽。",
            },
          ],
          note: "隨時在病患模式與照護團隊模式之間切換。Polaris 會依你的角色調整語言、建議與提醒。",
        },
        metrics: [
          {
            label: "就診前節省的分鐘數",
            value: "36",
          },
          {
            label: "已轉為淺白語言的文件",
            value: "1,200+",
          },
          {
            label: "受邀加入 Polaris 工作區的照護團隊成員",
            value: "900+",
          },
        ],
        trust: {
          heading: "為贏得信任而打造",
          lead: "我們將現代 AI 與臨床防護結合，讓你始終知道洞察來自哪裡。",
          badges: [
            {
              label: "資料仍歸你所有",
              body: "病患自有儲存，具備明確的同意控制；靜態與傳輸全程加密。",
            },
            {
              label: "可解釋的 AI",
              body: "每條建議都會引用來源文件、NCCN 指引或試驗標準作為依據。",
            },
            {
              label: "專家對齊",
              body: "與腫瘤學專家共同開發，並與 NCCN 標準對齊，讓交流始終基於證據。",
            },
          ],
        },
        dataTransparency: {
          heading: "你的資料，由你掌控",
          description:
            "我們設計 Polaris 讓你清楚看到資訊如何被使用，並可隨時改變決定。",
          points: [
            {
              title: "統一同意控制台",
              body: "查看每一次研究請求、即時撤回存取，並即時查看付款狀態。",
            },
            {
              title: "隨時可供稽核的歷史紀錄",
              body: "每次文件下載、AI 執行與照護團隊共享都會記錄，方便你日後查看或匯出。",
            },
            {
              title: "透明的 AI 成本",
              body: "我們展示 token 使用與處理細節，協助你理解自動化帶來的價值與成本。",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris 把一整資料夾的文件變成了清晰的就醫故事。我和妹妹終於能更有準備地走進每一次回診。",
          attribution: "Maya 與 Lina，共同面對第 II 期乳癌",
        },
        outro: {
          heading: "準備好更從容地面對接下來的一切了嗎？",
          body: "建立安全的工作區，邀請支持你的人，讓 Polaris 幫你把一切整理好。",
          primaryCta: {
            label: "建立帳號",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "登入",
            to: "/auth/sign-in",
          },
          note: "無需付款。帶上你已有的資料——我們從那裡開始。",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "今日 Polaris 概覽",
        todaysBriefLead:
          "這是關於你的文件、預約與健康訊號的最新情況。拿走你需要的部分，隨時回來查看。",
        assistantTagline:
          "Polaris 助手可以摘要文件、解釋檢驗數值變化，並為下次就診起草溝通要點。",
        metricLabels: {
          pendingDocuments: "待審核項目",
          upcomingEvents: "已安排的預約",
          assistantStatus: "指引分析狀態",
          totalDocuments: "已整理的文件",
          careTeam: "照護圈成員",
          biomarkers: "追蹤的健康訊號",
          assistantResponses: "本週 AI 回覆",
        },
        aiSummaryCallToActions: [
          "查看近期文件",
          "檢查健康訊號",
          "記錄你的感受",
        ],
        encouragement:
          "進展並非一條直線。Polaris 幫你把事情整理好，讓你在需要時專注於休息。",
      },
      reminderContent: {
        title: "溫柔地保持節奏",
        description:
          "設定讓你感到安心的頻率與管道——電子郵件摘要、簡訊提醒或應用程式內簽到。",
        cadenceLabels: {
          daily: "每日簽到",
          weekly: "每週回顧",
          monthly: "每月概覽",
        },
        channelDescriptions: {
          email: "電子郵件提醒會彙整新文件、即將到來的預約與檢驗重點。",
          sms: "簡訊提醒會在你離開電腦時輕柔送達。",
          push: "當你登入網頁應用時會出現推送通知。",
        },
        previewHeading: "提醒示例",
        previewBody:
          "早安！一份新的檢驗結果已可查看。明天 14:30：North Clinic 腫瘤科回診。點按即可在 Polaris 開啟你的文件。",
      },
    },
  },
  dashboard: {
    title: "主頁",
    uploadDocument: "上傳記錄",
    reviewTimeline: "查看時間軸",
    inviteSupportTeam: "邀請他人",
    getSecondOpinion: "第二意見",
    greeting: "你好，{preferredName}！",
    greetingFallback: "你好！",
    header: {
      assistant: {
        ready: "AI 助手已就緒",
        inactive: "AI 助手未啟用",
        lastSessionTemplate: "上次對話 {timestamp}",
        promptsTemplate: "提問 {count}",
        promptsThisWeekLabel: "本週提問",
        repliesTemplate: "回覆 {count}",
      },
      careCircle: {
        label: "照護圈",
        membersSingular: "{count} 位照護圈成員",
        membersPlural: "{count} 位照護圈成員",
      },
      quickActions: "快速操作",
    },
    sidebar: {
      patientHub: "患者中心",
      carePlanVersionTemplate: "照護計畫 v{version}",
      items: {
        overview: "主頁",
        supportTeam: "照護圈",
        documents: "我的記錄",
        selfReports: "症狀筆記",
        todos: "任務",
        messages: "訊息",
        timeline: "時間軸",
        biomarkers: "檢驗結果",
        guidelines: "照護指引",
        deepSearch: "研究",
        molecularTumorBoard: "基因報告解讀",
        trials: "臨床試驗",
        assistant: "助手",
        marketplace: "研究貢獻",
        explore: "探索",
      },
    },
    bottomNav: {
      ariaLabel: "行動版底部導覽",
      items: {
        home: "主頁",
        assistant: "助手",
        documents: "記錄",
        todos: "任務",
        timeline: "時間軸",
        explore: "探索",
        messages: "訊息",
        patients: "病患",
        more: "更多",
      },
    },
    explore: {
      breadcrumb: "探索",
      pageTitle: "探索工具",
      pageDescription: "當您準備查看更多細節時，可使用這些額外工具。",
      hisExport: "EMR 臨床輸入",
      hisExportDescription:
        "產生具來源依據的臨床草稿，供合格臨床醫師在匯入 HIS/EMR 前進行審查。",
      hisExportRequiresGuideline: "請先執行指引分析以啟用此功能。",
      hisExportUnavailable: "在來源驗證與合格臨床醫師審查機制就緒前無法使用。",
      hisExportGuidelineDate: "根據 {date} 的指引分析",
      patientEducation: "患者教育報告",
      patientEducationDescription: "產生患者可帶回家的淺白報告。",
      proFeatureCost: "{credits} 點數",
      hisExportFields: {
        diagnosis: "診斷",
        staging: "分期",
        treatmentPlan: "治療計畫",
        medications: "用藥",
        biomarkers: "生物標記",
        narrative: "敘述",
      },
      copyToClipboard: "複製到剪貼簿",
      copiedToClipboard: "已複製！",
      downloadPdf: "下載 PDF",
      openTool: "開啟",
      runAll: {
        title: "執行所有分析",
        description: "同時啟動指引、第二意見、臨床試驗及分子分析。",
        button: "執行全部",
        running: "啟動中...",
        earlierSnapshot:
          "這些結果使用較早的患者快照。請開始新的分析以納入較新的紀錄。",
        noGuidelineNotice: "未找到適用於此患者快照的受支援指引。",
        statuses: {
          notApplicable: "不適用",
          guidelineUnavailable: "無法使用 — 需要受支援的指引",
        },
        secondOpinionErrors: {
          incomplete: "報告在完成前中斷，因此未發布。",
          missingSections: "報告缺少必要部分，因此未發布。",
          diagnosticReview: "診斷檢視未能通過安全驗證。",
          treatmentReview: "治療檢視未能通過安全驗證。",
          actionSections: "行動建議部分未能通過安全驗證。",
          invalid: "報告未能通過安全驗證。",
          retry: "重試",
        },
        conditionTieDescription:
          "記錄中包含多個可能的原發診斷。執行分析前，請選擇由照護團隊確認的診斷。",
        verificationReminder: {
          title: "核對擷取的資訊",
          description:
            "AI 擷取的資訊可能不完整或不準確。使用這些分析前，請與原始紀錄核對。",
        },
        toasts: {
          started: "分析已啟動，正在執行。",
          partialFailureTemplate: "部分啟動成功。以下分析啟動失敗：{tools}。",
          allFailedTemplate: "無法啟動分析。啟動失敗：{tools}。",
          noRecommendations: "指引建議尚未準備就緒，請稍後再試。",
          paymentRequired: "點數不足，無法執行所有分析。",
          failed: "目前無法執行所有分析。",
        },
      },
      tools: {
        guidelines: {
          description:
            "將您的記錄與標準照護指引對照，並取得可向醫師提問的問題。",
        },
        secondOpinion: {
          description: "結構化的回顧，協助您整理值得與醫師討論的重點。",
        },
        deepSearch: {
          description: "以引用來源搜尋並摘要醫學研究。",
        },
        trials: {
          description: "探索可能與您的診斷與病史相符的臨床試驗。",
        },
        molecularTumorBoard: {
          description: "用更清楚、易懂的語言理解基因與病理報告。",
        },
        selfReports: {
          description: "記錄症狀、副作用，以及您隨時間的感受變化。",
        },
        messages: {
          description: "安全地傳送訊息給您的照護者。",
        },
        marketplace: {
          description: "可選擇在同意後，將資料貢獻給研究計畫。",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "支援團隊",
      recentPatients: "最近患者",
      supportHub: "支援中心",
      proxyPatients: "代理患者",
      proxyPatientsCountTemplate: "代理患者 ({count})",
      patientsCountTemplate: "我支援的人 ({count})",
      items: {
        overview: "主頁",
        myPatients: "我支援的人",
        todos: "任務",
        messages: "訊息",
      },
      roleCard: {
        title: "支援角色",
        description: "您可檢視共享記錄並安全傳訊，取決於每位使用者授予的權限。",
      },
    },
    access: {
      audit: {
        title: "近期活動",
        timeframeLabel: "時間範圍",
        timeframePlaceholder: "時間範圍",
        filterLabel: "篩選",
        filterPlaceholder: "所有活動",
        timeframes: {
          all: "所有時間",
          "24h": "過去 24 小時",
          "7d": "過去 7 天",
          "30d": "過去 30 天",
        },
        filters: {
          all: "所有活動",
        },
        empty: {
          none: "尚未記錄任何工作區活動。",
          filtered: "沒有符合篩選條件的活動。",
        },
        actorFallback: "系統",
        actions: {
          showMore: "顯示更多",
          showLess: "顯示較少",
        },
        roles: {
          admin: "管理員",
          patient: "患者",
          supportTeam: "照護者",
          unknown: "未知",
        },
        resourceTypes: {
          patient_workspace: "患者工作區",
          document: "文件",
          message: "訊息",
          message_thread: "訊息對話串",
          task: "任務",
          caregiver_access: "照護者存取權限",
          audit_log: "稽核日誌",
          data_campaign: "資料活動",
          credits: "點數",
        },
      },
      relativeFallback: "最近",
    },
    overview: {
      title: "主頁",
      breadcrumb: "首頁",
      welcomeBack: "歡迎回來",
      healthSummary: "這是您目前的健康摘要。",
      mobileSummary: {
        withFlaggedBiomarkers: "您的檢驗結果需要注意：有 {count} 項異常標記。",
        withTasks: "你有 {count} 個待處理任務需要查看。",
        withDocuments: "你的最新紀錄正在處理中。",
        allClear: "一切看起來都很好。請到時間軸查看更新。",
        nextStep: "查看詳情",
      },
      nextSteps: {
        firstTimeTitle: "從這裡開始",
        firstTimeDescription: "上傳你的第一份記錄，我們會幫你整理關鍵資訊。",
        title: "下一步",
        description: "一份簡短清單，幫你更有條理。",
        allSetTitle: "已完成設定",
        allSetDescription: "選擇你接下來想做的事。",
        progressTemplate: "已完成 {completed}/{total}",
        addTask: "新增任務",
        steps: {
          upload: "上傳記錄",
          reviewProcessed: "等待並查看已處理的記錄內容",
          invite: "邀請他人加入你的照護圈",
          tasksOrNotes: "新增任務或症狀筆記",
        },
      },
      pendingReviews: "即將進行的任務",
      document: "份文件",
      documents: "份文件",
      upcomingEvents: "近期日程",
      none: "無",
      assistantStatus: "指引解讀分析狀態",
      ready: "準備就緒",
      wakingUp: "正在啟動",
      totalDocuments: "文件總數",
      timelineEventsTracked: "已記錄的時間軸事件",
      biomarkersTracked: "已追蹤的生物標記",
      selfReportsThisWeek: "本週自我記錄",
      latestDocuments: "最新文件",
      latestDocumentsDescription: "您最近新增的文件及其狀態。",
      buildYourHealthRecord: "建立您的健康檔案",
      buildYourHealthRecordDescription:
        "上傳首份醫療記錄，Polaris 將自動整理並生成摘要及時間軸條目。",
      uploadDocumentAction: "上傳記錄",
      autoExtractTip:
        "Polaris 會自動擷取診斷、藥物與生物標記，數秒內即可在中心各處顯示。",
      untitledDocument: "無標題文件",
      uploaded: "已上傳",
      recentTimelineEvents: "近期時間軸事件",
      recentTimelineEventsDescription: "您健康旅程中的關鍵里程碑和活動。",
      timelineStartsHere: "您的健康時間軸由此開始",
      timelineStartsHereDescription:
        "上傳文件後，關鍵里程碑將自動顯示。您也可以自行新增就診或治療等事件。",
      openTimeline: "開啟時間軸",
      visitBrief: "需要就診摘要？",
      visitBriefDescription: "建立時間軸條目，為您的下次就診生成可列印的摘要。",
      createTimelineEntry: "建立時間軸條目",
      biomarkerHighlights: "檢驗重點",
      biomarkerHighlightsDescription: "您最新的檢驗結果和 AI 智慧見解。",
      trackedBiomarker: "已追蹤的生物標記",
      trackedBiomarkers: "已追蹤的生物標記",
      flaggedValue: "異常值",
      flaggedValues: "異常值",
      trackFirstBiomarker: "追蹤首項檢驗結果",
      trackFirstBiomarkerDescription:
        "您現在新增的紀錄會自動在此填入檢驗數據。若您想記錄病歷中尚未包含的數值，也可以手動記錄讀數。",
      logBiomarker: "記錄檢驗結果",
      baselineLabsTip:
        "匯入過去 90 天的基準檢驗資料—Polaris 將立即標示異常值。",
      observed: "檢測值",
      range: "參考範圍",
      selfReportedNotes: "症狀筆記",
      selfReportedNotesDescription: "您最近的症狀記錄和筆記。",
      entryLogged: "條目已記錄",
      entriesLogged: "條目已記錄",
      categoryTracked: "類別已追蹤",
      categoriesTracked: "類別已追蹤",
      highSeverityNote: "高嚴重程度筆記",
      highSeverityNotes: "高嚴重程度筆記",
      captureHowYouFeel: "記錄您的感受",
      captureHowYouFeelDescription:
        "簡短的每日記錄有助於照護團隊評估治療效果。可從症狀、情緒或藥物反應開始。",
      addSelfReport: "新增自我報告",
      sharingPatternTip:
        "想與照護團隊共享趨勢？標記您的筆記，他們將在簡報中收到更新。",
      symptom: "症狀：",
      unableToLoadDashboard: "無法載入主頁",
      unableToLoadDashboardDescription: "請重新整理頁面或稍後再試。",
      workflowIllustrations: {
        title: "你的 Polaris 旅程",
        description:
          "用三個步驟把原始病歷轉換成結構化時間軸、生物標記主頁與清晰的臨床指引。",
        cta: "開始使用",
        steps: {
          uploadRecords: {
            title: "上傳你的紀錄",
            description:
              "拖曳影像、筆記與檢驗報告。Polaris 會整理每一頁並自動擷取生物標記、藥物與就診背景。",
            badge: "文件",
          },
          seeTimeline: {
            title: "查看時間軸",
            description:
              "每份文件都會送進 Polaris 時間軸，凸顯關鍵里程碑與生物標記，讓你不必用試算表也能追蹤趨勢。",
            badge: "時間軸",
          },
          reviewGuidelines: {
            title: "檢視臨床指引",
            description:
              "NCCN/ESMO 風格的完整指引會萃取出與你相關的重點、標記缺少的檢查，並協助你準備充分的討論。",
            badge: "指引",
          },
        },
        advanced: {
          title: "進階工具",
          badge: "專業功能",
          description: "協助進行深度研究與照護規劃的副駕駛。",
          tools: {
            secondOpinion: {
              title: "第二意見摘要",
              description:
                "把 Polaris 記錄打包成臨床可用的摘要，凸顯關鍵生物標記、問題與建議的後續動作。",
              tag: "照護檢視",
              highlights: ["就診摘要", "專科提問"],
            },
            deepSearch: {
              title: "深度搜尋工作區",
              description:
                "針對文件、最新研究與參考資料集提出複雜問題—Polaris 會為每個答案提供引註。",
              tag: "研究",
              highlights: ["跨文件回答", "已儲存洞察"],
            },
            trialMatching: {
              title: "臨床試驗配對",
              description:
                "即時掃描符合你生物標記、診斷、所在地與治療線別的精準醫療試驗。",
              tag: "新選項",
              highlights: ["條件篩選", "一鍵追蹤"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "照護者首頁",
      metaTitle: "照護者首頁",
      nameFallback: "照護團隊成員",
      breadcrumb: "首頁",
      goToQueue: "前往佇列",
      myPatients: "我的患者",
      welcomeBack: "歡迎回來，{name}！",
      supportingPatient: "您正在支援 {count} 位患者。",
      supportingPatients: "您正在支援 {count} 位患者。",
      description: "您可在此管理邀請、查看更新並進行安全溝通。",
      professionalMembership: {
        title: "會員資格",
        enabledBadge: "專業版",
        disabledBadge: "標準版",
        enabledDescription:
          "專業會員資格已啟用。您可以從此儀表板使用 HIS/EMR 臨床輸入產生器與患者教育工具。",
        disabledDescription: "此帳號尚未啟用專業會員資格。",
      },
      uploadLinks: {
        title: "患者上傳連結",
        description:
          "分享一次性連結，讓患者無需登入即可上傳紀錄。此連結將在 24 小時內到期。",
        createButton: "建立上傳連結",
        creating: "建立中…",
        activeBadge: "啟用中",
        revokedBadge: "無法使用",
        copyButton: "複製連結",
        revokeButton: "撤銷連結",
        revoking: "撤銷中…",
        empty: "尚未為此患者建立上傳連結。",
        activeDescription:
          "擁有此 URL 的任何人都可在連結到期前為此代理患者提交一次上傳。",
        revokedDescription:
          "此連結已到期、已使用或已撤銷。再次需要上傳時請建立新連結。",
        agreementAcceptedTemplate: "{date} 已接受協議",
        lastUsedTemplate: "上次使用：{date}",
        neverUsed: "尚未使用",
        toasts: {
          created: "上傳連結已準備就緒。",
          revoked: "上傳連結已撤銷。",
          copied: "上傳連結已複製。",
          copyFailed: "無法複製連結。請手動選取並複製。",
          failed: "上傳連結操作失敗。",
        },
      },
      professionalTools: {
        title: "專業工具",
        badge: "專業版",
        description: "可直接從儀表板為代理患者啟動面向臨床人員的報告。",
        hisExportTitle: "HIS/EMR 臨床輸入產生器",
        hisExportDescription:
          "產生適用於醫療系統的結構化臨床輸入與敘述式備註。",
        patientEducationTitle: "患者教育報告",
        patientEducationDescription:
          "為患者與家屬建立淺白易懂、可帶回家的教育資料。",
        launchTitle: "為代理患者啟動",
        launchLabel: "開啟 {name} 的探索",
        patientNameFallback: "代理患者",
        noProxyPatients: "建立代理患者後，即可在患者專屬工作區中使用這些工具。",
      },
      activePatients: "活躍患者",
      secureAccess: "您擁有安全存取權限",
      pendingInvitations: "待處理邀請",
      waitingResponse: "等待您的回覆",
      unreadThreads: "未讀對話",
      newMessages: "有待查閱的新訊息",
      activePatientsCount: "活躍患者 ({count})",
      secureAccessDescription: "您可以安全存取以下患者的資訊。",
      readyToSupport: "準備好提供支援",
      readyToSupportDescription:
        "一旦患者接受您的加入邀請，其資訊將顯示在此處。",
      pendingInvitationsCount: "待處理邀請 ({count})",
      acceptInvitations: "接受邀請，開始在他們的健康旅程中提供協作支援。",
      allCaughtUp: "全部處理完畢",
      noPendingInvitations: "您目前沒有待處理的邀請。",
      relationship: "關係：",
      unreadMessages: "未讀訊息",
      upToDate: "最新",
      joined: "已加入",
      invited: "已邀請",
      viewMessages: "查看訊息",
      manageAccess: "管理權限",
      invitationPending: "邀請待處理",
      reviewInvitation: "查看邀請",
      justNow: "剛剛",
      priorityInbox: {
        title: "優先收件匣",
        description: "需要您立即處理的緊急事項。",
        viewAll: "查看完整佇列",
      },
      upcomingTasks: {
        title: "即將進行的任務",
        description: "為您的患者安排的任務和截止日期。",
        empty: "暫無即將進行的任務。",
        dueToday: "今日到期",
        overdueLabel: "逾期任務",
      },
      quickActions: {
        openQueue: "開啟佇列",
        newMessage: "新訊息",
        viewPatients: "查看患者",
      },
      creditsCard: {
        title: "點數",
        unavailable: "點數暫時無法使用",
        cta: "購買點數",
        analysesRemaining: {
          singular: "項分析剩餘",
          pluralTemplate: "項分析剩餘",
        },
        balance: "餘額",
        freeTrial: "免費試用",
        used: "已使用",
        freeTrialProgress: "{total} 個免費點數中剩餘 {remaining} 個",
      },
      proxy: {
        sectionTitle: "代理患者",
        createButton: "建立代理患者",
        createTitle: "建立代理患者",
        createDescription: "建立一個由您代為管理的患者帳戶。",
        creating: "正在建立…",
        nameLabel: "全名",
        dateOfBirthLabel: "出生日期",
        primaryDiagnosisLabel: "主要診斷",
        diagnosisStageLabel: "診斷分期",
        namePlaceholder: "全名",
        diagnosisPlaceholder: "例如：乳癌",
        stagePlaceholder: "例如：第二期",
        emptyState: "尚無代理患者。請建立一個以代為管理患者記錄。",
        managingBanner: "正在代 {patientName} 管理",
        scopeDescription:
          "可以使用記錄、任務和已核准的工作流程。訊息和研究同意不可用。",
        backToOverview: "返回總覽",
        deleteConfirm: "您確定要刪除此代理患者嗎？其資料將無法再存取。",
        deleteButton: "刪除代理患者",
        settings: "開啟儀表板",
        settingsTitle: "患者設定",
        maxReached: "您已達到 {max} 位代理患者的上限。",
      },
      recentActivity: "近期活動",
    },
    billing: {
      breadcrumb: "帳務",
      pageTitle: "帳務與點數",
      pageDescription: "管理點數並查看交易紀錄",
      stripeProduct: {
        name: "分析點數",
        descriptionTemplate:
          "用於 AI 驅動的分析服務的點數。{creditsPerAnalysis} 點數 = 1 次分析。",
      },
      apiErrors: {
        paymentNotConfigured: "尚未設定付款處理",
        invalidJsonBody: "無效的 JSON 請求本文",
        invalidCreditsTemplate: "點數必須是大於等於 {minCredits} 的整數",
        checkoutFailed: "建立結帳失敗",
      },
      balance: {
        title: "點數餘額",
        subtitle: "使用點數執行 AI 分析",
        availableLabel: "可用點數",
        readyToUseTemplate: {
          singular: "1 點數可用",
          pluralTemplate: "{count} 點數可用",
        },
        reservedSuffixTemplate: "，另有 {count} 點數保留給進行中的任務",
        freeTrialRunsTemplate: {
          singular: "免費試用剩餘 1 點",
          pluralTemplate: "免費試用剩餘 {count} 點",
        },
        freeTrialCreditsTemplate: {
          singular: "免費試用點數 1 點可用",
          pluralTemplate: "免費試用點數 {count} 點可用",
        },
        lifetimePurchased: "累計購買",
        lifetimeUsed: "累計使用",
        purchaseCta: "購買點數",
        compactLabel: {
          singular: "1 點",
          pluralTemplate: "{count} 點",
        },
        freeTrialBadge: {
          singular: "1 點免費點數",
          pluralTemplate: "{count} 點免費點數",
        },
        creditDeductedToastTitle: "已使用點數",
        creditDeductedToastMessage: {
          singular: "已扣除 1 點",
          pluralTemplate: "已扣除 {count} 點",
        },
      },
      paymentRequired: {
        titles: {
          expired: "免費試用已到期",
          insufficient: "需要點數",
        },
        descriptions: {
          expired: "您已用完免費試用點數。購買點數以繼續使用 {serviceName}。",
          insufficient:
            "點數不足以執行 {serviceName}。每次分析需要 {credits} 點數。",
        },
        serviceNameFallback: "此服務",
        balanceLabel: {
          singular: "1 點可用",
          pluralTemplate: "{count} 點可用",
        },
        freeTrialRunsLabel: {
          singular: "剩餘 1 次免費額度",
          pluralTemplate: "剩餘 {count} 次免費額度",
        },
        freeTrialCreditsLabel: {
          singular: "免費試用點數 1 點",
          pluralTemplate: "免費試用點數 {count} 點",
        },
        freeTrialLabel: "{runsLabel}（{creditsLabel}）",
        actions: {
          purchase: "購買點數",
          viewBilling: "查看帳務",
        },
        banner: {
          title: "執行分析需要點數",
          purchase: "購買",
        },
      },
      purchaseDialog: {
        title: "購買點數",
        descriptionTemplate:
          "{creditsPerAnalysis} 點數 = 1 次分析。每點 ${pricePerCredit}（每次分析 ${pricePerAnalysis}）。",
        quickSelectLabel: "快速選擇",
        popularBadge: "熱門",
        analysisCount: {
          singular: "1 次分析",
          pluralTemplate: "{count} 次分析",
        },
        customAmountLabel: "或輸入自訂數量",
        customAmountPlaceholder: "最低 {minCredits} 點",
        customAmountError: "最低購買為 {minCredits} 點（1 次分析）",
        summaryLabel: "{count} 點",
        summaryAnalysisTemplate: "＝ {analysisLabel}",
        submit: {
          defaultTemplate: "以 ${price} 購買 {credits} 點數",
          processing: "處理中…",
        },
        stripeNote: "由 Stripe 提供安全付款",
      },
      pricing: {
        title: "價格",
        description: "透明簡單的 AI 服務定價",
        perCredit: "每點",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} 點數 = 1 次分析（每次分析 ${pricePerAnalysis}）",
        bullets: {
          cached: "查看已快取結果永遠免費",
          refund: "分析失敗全額退款",
          neverExpire: "點數不會過期",
        },
        purchaseCta: "購買點數",
      },
      transactions: {
        title: "交易紀錄",
        description: "最近的點數交易",
        empty: "尚無交易",
        headers: {
          date: "日期",
          type: "類型",
          service: "服務",
          description: "描述",
          amount: "數量",
        },
        badgeLabels: {
          purchase: "購買",
          usage: "使用",
          freeTrial: "免費試用",
          refund: "退款",
          reservation: "保留",
          release: "釋放",
        },
        serviceLabels: {
          document_ingestion: "文件上傳與處理",
          guideline_analysis: "指引解讀分析",
          guideline_recommendation: "指引解讀建議",
          second_opinion: "第二醫療意見",
          deep_search: "深度搜尋",
          trial_matcher: "臨床試驗配對",
          molecular_tumor_board: "分子病理解讀",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "文件中心",
      breadcrumb: "文件",
      pageTitle: "我的文件中心",
      pageDescription:
        "上傳並整理您的健康紀錄。Polaris 將在處理過程中為您摘要並標記重點細節。",
      mobileSummary: {
        text: "上傳並整理您的健康紀錄，快速取得 AI 摘要。",
        nextStep: "上傳文件",
      },
      untitledDocument: "無標題文件",
      upload: {
        dragDrop: "將檔案拖放至此，或",
        browse: "選擇檔案",
        acceptsTemplate: "支援 PDF、JPEG、PNG 格式 · 單個檔案最大 {size}MB",
        modes: {
          single: "單一文件",
          multipage: "多頁報告",
        },
        recoveredReport: {
          title: "多頁報告",
          description: "依照順序加入頁面照片。",
          addPages: "加入頁面",
          fallbackName: "已復原的報告",
          pageCountError: "多頁報告必須包含 2 至 15 頁。",
          upload: "上傳復原報告",
          pageLabelTemplate: "第 {page} 頁",
          removePage: "移除頁面",
          moveEarlier: "往前移",
          moveLater: "往後移",
          minPagesMessage: "請至少加入 2 頁。",
          maxPagesMessage: "每份復原報告最多 15 頁。",
          successTemplate: "{file} 已作為一份復原報告上傳。",
        },
        features: {
          triage: {
            title: "智慧分類",
            description: "上傳後將自動進入 AI 擷取排程。",
          },
          storage: {
            title: "安全儲存",
            description:
              "檔案儲存在已設定的 Cloudflare bucket。只有在明確啟用時，選用的 AI 處理才會使用已揭露的服務商。",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} 並非支援的檔案格式。",
          tooLargeTemplate: "{file} 超過 {size}MB 的大小上限。",
          successTemplate: "{file} 上傳成功。",
          unexpectedResponse: "伺服器回傳了非預期的回應。",
          unsupportedFileSignature: "不支援的檔案簽名。",
          signatureNotRecognised:
            "無法辨識檔案簽名。請上傳 PDF、JPEG 或 PNG 檔案。",
          mimeMismatchWarningTemplate:
            "偵測到 {detectedMime} 內容，但檔案宣告為 {declaredMime}。",
          uploadFailed: "上傳失敗，請再試一次。",
          uploadQueuedForRetry:
            "文件已上傳，但暫時無法開始處理。我們會自動重試。",
          paymentRequiredToast: "請先加值點數以上傳及處理文件。",
          onlyPatientsCanUploadDocuments: "僅患者可上傳文件。",
          documentFileRequired: "需要文件檔案。",
          processingStarted: "文件已上傳，處理已開始。",
          unreachable: "無法連線至伺服器。",
          duplicate: {
            alreadyUploadedToast: "此檔案已上傳過。",
            alreadyUploadedInline: "已上傳。",
            viewDocument: "檢視文件",
          },
        },
      },
      detail: {
        metaTitle: "文件",
        metaTitleDocument: "文件詳情",
        breadcrumb: "文件",
        breadcrumbDocument: "文件詳情",
        backToDocuments: "返回文件列表",
        document: "文件",
        documentDetail: "文件詳情",
        uploaded: "上傳時間",
        updatedTemplate: "更新於 {relative}",
        source: "文件來源",
        notSummarized: "此文件仍在處理中。AI 摘要將在完成後顯示於此。",
        tokensProcessed: "已處理詞元數：{count}",
        highlightedFindings: "重點發現",
        fullText: "全文",
        clinicalNotes: "臨床筆記",
        original: "原始文件",
        inlineViewer: "內嵌檢視器",
        structuredTextNotAvailable:
          "此文件的結構化文字目前無法使用。OCR 完成後請重試擷取。",
        reviewTab: "審閱",
        reviewInstructions:
          "在下方編輯 Markdown 格式的摘要。您的修改將替代「全文」分頁中顯示的 AI 輸出。",
        reviewPlaceholder: "新增整理後的 Markdown 內容，供患者和 AI 助手參考。",
        tabs: {
          summary: "摘要",
          fullText: "全文",
          original: "原始文件",
          review: "審閱",
        },
        validation: {
          addMarkdownBeforeSave: "儲存前請先新增 Markdown 內容。",
          addMarkdownBeforeReview: "標記為已審閱前請先新增 Markdown 內容。",
        },
        actionMessages: {
          missingDocumentReference: "缺少文件參考。",
          retryQueued: "已加入重試佇列。",
          invalidPriority: "無效的優先權。",
          priorityUpdatedTemplate: "優先權已更新為 {priority}。",
          priorityAlreadySetTemplate: "該文件已設定為 {priority} 優先權。",
          noteRequired: "需要備註。",
          annotationAdded: "備註已新增。",
          invalidAnnotationPayload: "註解資料無效。",
          unsupportedAction: "不支援的操作。",
          requestFailed: "請求失敗。請再試一次。",
          onlyPatientsCanManageDocuments: "僅患者可管理文件。",
          documentDetailsUpdated: "文件詳細資訊已更新。",
          documentRemoved: documentExclusionCopy["zh-Hant"].toastDeleted,
          onlyPatientsCanEditDocuments: "僅患者可編輯文件。",
          markdownContentRequired: "需要 Markdown 內容。",
          documentMarkdownUpdated: "文件 Markdown 已更新。",
          onlyPatientsCanReprocessDocuments: "僅患者可重新處理文件。",
          documentReprocessingRequested: "已提交重新處理文件的請求。",
          documentNotFound: "找不到文件。",
          documentDataUnavailable: "文件資料不可用。",
          documentQueueNotConfigured: "文件佇列未設定。請聯絡支援。",
          documentTypeCannotBeReprocessedAutomatically:
            "此類文件無法自動重新處理。",
          noMetadataChangesDetected: "未偵測到中繼資料變更。",
          documentNotProcessedYet: "文件尚未處理完成。請稍後再試。",
          structuredDataUpdateFailed:
            "已儲存您的 Markdown，但無法更新結構化資料。請再試一次。",
          unsupportedExportFormat: "不支援的匯出格式。",
        },
        status: {
          saving: "正在儲存…",
          notReviewed: "未審閱",
          reviewedByCareTeam: " · 照護團隊已審閱",
          reviewedTemplate: "已審閱 {relative}{reviewer}",
        },
        processing: {
          completed: "已完成",
          failed: "失敗",
          canceled: "已取消",
          manualReview: "手動審閱",
          queued: "排程中",
          steps: {
            contentIngestion: "內容擷取…",
            geminiExtraction: "AI 擷取…",
            structuredExtraction: "結構化擷取…",
            entityPersistence: "實體寫入…",
            processing: "處理中…",
          },
        },
        markAsReviewed: "標記為已審閱",
        saveChanges: "儲存變更",
        reviewOptionalLabel: "可選步驟",
        notReviewedYet: "尚未審閱。",
        reviewStatusNotReviewed: "未審閱",
        reviewedByCareTeam: "照護團隊已審閱",
        reprocessWithGemini: "透過 AI 重新處理",
        reprocessing: "正在重新處理…",
        extractionDetails: "擷取詳情",
        extractionModelLabel: "擷取模型",
        extractionLatencyLabel: "擷取延遲",
        extractionFileSizeLabel: "檔案大小",
        extractionStrategyLabel: "擷取策略",
        extractionReviewedLabel: "審閱狀態",
        manualReviewLabel: "手動審閱",
        geminiPdfLabel: "AI PDF",
        geminiImageLabel: "AI 影像",
        downloadOriginal: "下載原始文件",
        addNotePlaceholder: "新增備註或觀察結果…",
        contextOptional: "前後文 (選填)",
        useSelectedText: "使用選定的文字",
        pasteExcerptPlaceholder: "貼上相關摘錄或讓 Polaris 擷取要點。",
        maxCharacters: "最多 500 個字元。所選文字將隨備註一同儲存。",
        saving: "正在儲存…",
        saveNote: "儲存備註",
        notesAndHighlights: "備註與重點",
        noAnnotations: "暫無註記。您可以記錄要點或疑問，以便與照護團隊討論。",
        added: "已新增",
        documentMetadata: "文件詳細資料",
        operationalDetails: "操作詳情及追蹤紀錄。",
        priority: "處理優先權",
        version: "版本 v{version}",
        uploadedLabel: "上傳時間",
        checksum: "校驗和",
        lastUpdate: "最後更新時間",
        archived: "已歸檔",
        downloadOriginalButton: "下載原始文件",
        openInNewTab: "在新分頁開啟",
        documentDetails: "文件詳情",
        titleLabel: "標題",
        titlePlaceholder: "例如：MRI 報告",
        documentTypeLabel: "文件類型",
        documentTypePlaceholder: "例如：檢驗結果、影像報告、轉診單…",
        retryIngestion: "重新擷取",
        jobStatus: {
          completed: "已完成",
          failed: "失敗",
          canceled: "已取消",
          needsManualReview: "需要人工審閱",
          queued: "排程中",
          processing: "處理中…",
          waitingCapacity: "等待處理資源",
          readingDocument: "正在讀取文件",
          extractingFindings: "正在擷取檢查結果",
          checkingDates: "正在核對日期",
          retryProcessing: "重試處理",
          reviewDates: "核對日期",
          contentIngestion: "內容擷取中…",
          geminiExtraction: "AI 擷取中…",
          structuredExtraction: "結構化擷取中…",
          entityPersistence: "實體儲存中…",
        },
        requeuing: "正在重新排程…",
        retryIngestionDescription:
          "將此文件重新加入擷取排程。適用於處理停滯或近期失敗的情況。",
        returnToStandardPriority: "降為標準優先權",
        escalateToHighPriority: "升為高優先權",
        standardPriorityDescription:
          "標準優先權文件將透過常規批次處理排程進行處理。",
        highPriorityDescription: "高優先權文件將進入加速排程優先處理。",
        updating: "正在更新…",
        dangerZone: "危險區域",
        dangerZoneDescription:
          documentExclusionCopy["zh-Hant"].confirmDescription,
        deleteDocument: documentExclusionCopy["zh-Hant"].delete,
        deleteDocumentTitle: documentExclusionCopy["zh-Hant"].confirmTitle,
        deleteDocumentDescription:
          documentExclusionCopy["zh-Hant"].confirmDescription,
        cancel: "取消",
        delete: documentExclusionCopy["zh-Hant"].delete,
        deleting: documentExclusionCopy["zh-Hant"].confirmDeleting,
        aiInsight: "AI 洞察",
        summariesGenerated: "根據文件豐富內容生成的摘要。",
        notProcessed: "此文件尚未經過 AI 助手處理。",
        tokensProcessedLabel: "已處理 Token 數：{count}",
        processingHistory: "處理紀錄",
        queueAttempts: "排程嘗試、重試及錯誤資訊。",
        noJobs: "此文件暫無處理紀錄。",
        queued: "已排程",
        statusLabel: "處理狀態",
        attempts: "嘗試次數",
        completed: "已完成",
        error: "錯誤",
        extractedEntities: "擷取實體",
        structuredValues: "分析過程中擷取的結構化資料。",
        noEntities: "未擷取到結構化實體。",
        type: "實體類型",
        value: "實體值",
        confidence: "信心分數",
        revisionHistory: "修訂紀錄",
        loggedActions: "此文件的操作紀錄及版本事件。",
        exportAudit: "匯出稽核紀錄 (CSV)",
        noRevisions: "暫無修訂事件紀錄。",
      },
      list: {
        error: {
          title: "載入您的文件時發生問題。",
          retryLabel: "重試",
        },
        filters: {
          all: "全部",
          pending: "待處理",
          processing: "處理中",
          manual_review: "人工審查",
          ready: "已完成",
          failed: "失敗",
          archived: "已封存",
        },
        table: {
          document: "文件",
          status: "狀態",
          priority: "優先權",
          uploaded: "上傳時間",
          documentDate: "日期",
          documentDateMissing: "設定日期",
          documentDateAwaitingExtraction: "待擷取",
          documentDateTooltip: "點擊以編輯文件日期",
          documentDateUpdated: "文件日期已更新。",
          queueStatus: "佇列狀態",
          summary: "摘要",
          viewSummaryAriaTemplate: "檢視「{title}」的摘要",
          aiStatus: "AI 狀態",
          queueStatusNoJobs: "目前沒有待處理的工作",
          queueStatusWaitingTemplate: "自 {time} 起等待分析",
          queueStatusNotAvailable: "不適用",
          summaryAwaiting: "等待 AI 洞察",
          aiInsight: "AI 洞察",
          documentUntitled: "未命名文件",
          documentUnknownType: "未知類型",
          mobileViewDetails: "查看詳情",
          mobileDownload: "下載",
          mobileShowingTemplate: "顯示 {count} 個文件",
        },
        empty: {
          message: "目前的篩選條件沒有對應的文件。請嘗試選擇其他狀態。",
        },
        recoveredReport: {
          pageCountTemplate: "已復原 {count} 頁",
        },
        rowActions: documentExclusionCopy["zh-Hant"],
        actions: {
          loadMore: "載入更多文件",
          loadingMore: "載入中…",
        },
      },
    },
    assistant: {
      metaTitle: "助手工作區",
      threadFallbackTitle: "未命名對話",
      sessionFromTemplate: "對話（{started}）",
      actions: {
        missingSessionId: "缺少對話 ID",
        unsupportedAction: "不支援的操作",
      },
      apiErrors: {
        invalidRequestBody: "無效的請求本文",
        missingMessages: "缺少訊息",
        missingSessionId: "缺少對話 ID",
        sessionNotFoundOrArchived: "找不到對話或已封存",
        emptyPrompt: "輸入內容為空",
        failedToProcessRequest: "無法處理聊天請求",
      },
      breadcrumb: "AI 助手",
      heroTitle: "AI 助手工作區",
      heroDescription:
        "繼續對話，快速啟動指令，並取得具備智慧前後文感知的即時 AI 回覆。",
      sidebar: {
        title: "對話列表",
        description: "回顧歷史對話或開啟全新對話。",
        newChatAria: "開始新對話",
        empty: "暫無對話。開啟新對話，體驗 AI 智慧之旅。",
      },
      header: {
        newConversation: "新對話",
        updatedAgo: "{distance}前更新",
        readyFirstMessage: "準備好發送您的第一則訊息",
        messagesCount: "{count} 則訊息",
      },
      input: {
        placeholder: "詢問助手摘要、下一步行動或後續事宜…",
      },
      reliability: {
        inputLabel: "傳送訊息給 AI 健康助理",
        retry: "重試",
        stop: "停止",
        incompleteResponse: "回覆已中斷，內容可能不完整。請仔細檢視或重試。",
        safetyNotice:
          "Polaris 是 AI 助理，不是臨床醫師，且此聊天沒有專人監看。請勿用於緊急情況。如可能為緊急情況，請立即聯絡當地緊急服務。",
      },
      toasts: {
        sendFailed: "訊息傳送失敗，請重試。",
        selectConversation: "傳送訊息前請先選擇一個對話。",
        waitStreaming: "請等待目前回覆完成。",
      },
      stats: {
        online: "線上並準備就緒",
        idle: "閒置",
        prompts: "提問",
        responses: "回覆",
        thisWeek: "本週",
        flagged: "已標記",
        biomarkers: "生物標記",
        latestDoc: "最新文件：",
        untitled: "無標題",
        nextEvent: "下個事件：",
        onDate: "在",
      },
      empty: {
        title: "開始您的對話",
        description:
          "您可以詢問有關文件的問題，為即將到來的就診做準備，或請求生成供照護團隊參考的摘要。您的 AI 助手將全程為您提供幫助。",
        features: {
          documentAnalysis: "文件分析",
          visitPreparation: "就診準備",
          healthSummaries: "健康摘要",
          biomarkerInsights: "生物標記洞察",
        },
      },
    },
    messages: {
      breadcrumb: "訊息",
      pageTitle: "安全訊息",
      pageDescriptionPatient: "與您的照護團隊安全溝通。",
      pageDescriptionCaregiver: "與您的患者安全溝通。",
      threadsTitle: "對話",
      tabs: {
        all: "全部",
        archived: "已封存",
      },
      search: {
        placeholder: "搜尋對話…",
        noMatches: "找不到相符項目",
        noConversations: "暫無對話",
      },
      dateSeparator: {
        today: "今天",
        yesterday: "昨天",
      },
      newMessagesDivider: "新訊息",
      actions: {
        messageActions: "訊息操作",
        copy: "複製文字",
        delete: "刪除訊息",
        deleteConfirm: "確定要刪除這則訊息嗎？",
      },
      dropdown: {
        viewProfile: "查看個人資料",
        archiveThread: "封存對話",
        blockUser: "封鎖使用者",
      },
      archive: {
        button: "封存",
        unarchive: "取消封存",
        showArchived: "顯示已封存",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "接近字元限制",
        attachFile: "新增附件",
        attachFileComingSoon: "新增附件（即將推出）",
      },
      emptyThreads: {
        title: "暫無對話",
        descriptionPatient: "首先邀請照護人員加入您的照護團隊。",
        descriptionCaregiver: "等待患者邀請您加入他們的照護團隊。",
      },
      selectThread: {
        title: "選擇一個對話",
        description: "從列表中選擇一個對話以查看訊息。",
      },
      threadItem: {
        noMessages: "暫無訊息",
      },
      threadEmptyState: {
        title: "開始對話",
        description: "傳送第一則訊息以開始。",
      },
      statusLabels: {
        sending: "傳送中",
        sent: "已傳送",
        delivered: "已送達",
        read: "已讀",
      },
      statusAriaTemplate: "訊息 {status}",
      input: {
        label: "輸入您的訊息",
        placeholder: "輸入您的訊息… (Cmd/Ctrl + Enter 傳送)",
        shortcutHint: "按 Cmd/Ctrl + Enter 傳送",
        sendAria: "傳送訊息",
      },
      toasts: {
        sent: "訊息已傳送",
        sentLive: "訊息傳送成功",
        sendFailed: "訊息傳送失敗",
        deleted: "訊息已刪除",
        archived: "對話已封存",
        unarchived: "對話已取消封存",
        copied: "訊息已複製",
      },
      apiErrors: {
        failedToGetThread: "無法取得對話。",
        failedToGetMessages: "無法取得訊息。",
        failedToGetThreads: "無法取得對話列表。",
        threadIdAndContentRequired: "需要對話 ID 與內容。",
        contentRequired: "訊息不能為空。",
        contentTooLong: "訊息太長（最多 10,000 個字元）。",
        threadIdRequired: "需要對話 ID。",
        messageIdRequired: "需要訊息 ID。",
        invalidAction: "無效的操作。",
        failedToSendMessage: "傳送訊息失敗。",
        failedToMarkRead: "無法將訊息標記為已讀。",
        failedToArchiveThread: "無法封存對話。",
        failedToDeleteMessage: "無法刪除訊息。",
      },
    },
    caregivers: {
      metaTitle: "我的照護團隊",
      breadcrumb: "照護團隊",
      patientNameFallback: "患者",
      actions: {
        inviteErrorRole: "僅患者可邀請照護團隊成員。",
        emailRequired: "電子信箱為必填項。",
        maxInvitesError:
          "您已達到待處理邀請的上限（10 個）。請等待現有邀請被接受或取消後再發送更多邀請。",
        inviteErrorGeneric: "無法發送邀請。",
        invalidRequest: "無效的請求。",
        updateError: "無法更新照護團隊權限。",
        revokeError: "無法撤銷存取權限。",
        respondErrorRole: "僅患者可處理管理存取權限請求。",
        respondErrorGeneric: "無法更新此存取請求。",
        resendErrorRole: "僅患者可重新發送邀請。",
        resendErrorGeneric: "無法重新發送邀請。",
        unsupportedAction: "不支援的操作。",
        successInvite: "邀請已發送",
        successAccessRevoked: "存取權限已撤銷",
        successPermissionsUpdated: "照護團隊權限已更新",
        successRequestUpdated: "存取請求已更新。",
        successResend: "邀請已成功重新發送",
        newRequestToast: "收到存取管理請求",
        newRequestDesc: "請在下方查看並回應。",
      },
      apiErrors: {
        acceptRoleRequired: "僅照護團隊成員可接受邀請。",
        relationshipIdRequired: "需要關係 ID。",
        acceptFailed: "接受邀請失敗。",
        revokeFailed: "撤銷存取失敗。",
      },
      pageTitle: "我的照護團隊",
      pageDescriptionTemplate:
        "{name}，邀請家人或朋友協助您管理各項事務。您可以控制他們能查看的內容，並可隨時撤銷存取權限。",
      invite: {
        title: "邀請照護團隊成員",
        description: "寄送邀請信件。他們需要建立帳戶或登入才能接受邀請。",
        form: {
          emailLabel: "電子信箱",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "關係 (選填)",
          relationshipPlaceholder: "例如：媽媽、配偶、朋友…",
          sendButton: "傳送邀請",
        },
        validation: {
          alreadyInvited: "此人已有待處理邀請。",
          alreadyMember: "此人已是您的照護團隊成員。",
        },
      },
      empty: {
        title: "暫無照護團隊成員",
        description: "邀請他人加入您的照護團隊，安全共享您的健康資料。",
      },
      active: {
        title: "活躍照護團隊 ({count})",
        description: "這些照護團隊成員已接受邀請並可存取您的資料。",
      },
      pending: {
        title: "待處理邀請 ({count})",
        description: "等待照護團隊成員接受邀請。",
      },
      revoked: {
        title: "已撤銷存取權限 ({count})",
        description: "這些照護團隊成員已不再擁有存取權限。",
      },
      activity: {
        title: "照護團隊活動",
        emptyMessage: "您的照護團隊尚未存取過您的工作區。",
      },
      manageRequests: {
        title: "管理存取請求",
        description:
          "照護團隊成員可以從支援工作區申請管理級權限。請在下方批准或拒絕這些請求。",
        caregiverNameFallback: "照護團隊成員",
        emailPending: "電子郵件待定",
        requestedTemplate: "於 {time} 申請",
        pendingReview: "待審核",
        actions: {
          grant: "授予管理權限",
          deny: "拒絕請求",
        },
      },
      card: {
        access: {
          canEditTitle: "可編輯資料",
          canEditDescription: "該成員可以新增或修改您的資料。",
          viewOnlyTitle: "唯讀存取",
          viewOnlyDescription: "該成員可以查看更新，但無法編輯。",
          editToggleLabel: "編輯權限",
          editToggleAriaEnable: "啟用 {name} 的編輯權限",
          editToggleAriaDisable: "停用 {name} 的編輯權限",
        },
        meta: {
          invited: "{time} 邀請",
          accepted: "{time} 接受",
          revoked: "{time} 撤銷",
        },
        invitationExpiry: {
          expiredTemplate: "邀請已於 {time} 過期",
          expiresTemplate: "邀請將於 {time} 過期",
        },
        actions: {
          resendInvitation: "重新發送邀請",
          cancelInvitation: "取消邀請",
        },
        dialogs: {
          cancelInvitation: {
            title: "取消邀請？",
            descriptionTemplate:
              "確定要取消對 {name} 的邀請嗎？他們將無法再接受此邀請。",
            cancel: "保留邀請",
            confirm: "確認取消邀請",
          },
          revokeAccess: {
            title: "撤銷存取？",
            descriptionTemplate:
              "確定要撤銷 {name} 的存取權限嗎？他們將立即失去對您健康資訊的存取權限。",
            cancel: "保留存取",
            confirm: "確認撤銷存取",
          },
        },
        permissionsSheet: {
          title: "權限",
          viewDetailsAria: "查看權限詳情",
          descriptionTemplate: "存取級別：{level}",
          whatTheyCanDo: "他們可以做什麼",
          levels: {
            manage: "管理",
            view: "僅查看",
          },
          items: {
            viewDocuments: {
              label: "查看文件",
              description: "可查看已上傳的文件",
            },
            uploadDocuments: {
              label: "上傳文件",
              description: "可上傳新文件",
            },
            readMessages: {
              label: "閱讀訊息",
              description: "可查看訊息對話",
            },
            sendMessages: {
              label: "傳送訊息",
              description: "可向您及團隊傳送訊息",
            },
            viewTasks: {
              label: "查看任務",
              description: "可查看待辦清單與任務",
            },
            manageTasks: {
              label: "管理任務",
              description: "可新增、編輯或完成任務",
            },
          },
        },
        revokeButton: "撤銷存取權限",
        sendingInvitation: "正在傳送邀請…",
        pending: "待處理",
        status: {
          pending: "待處理",
          accepted: "已接受",
          revoked: "已撤銷",
        },
      },
      toasts: {
        inviteSent: "邀請已傳送",
        accessRevoked: "存取權限已撤銷",
        permissionsUpdated: "照護團隊權限已更新",
      },
    },
    patients: {
      breadcrumb: "我的患者",
      pageTitle: "我的患者",
      pageDescriptionTemplate:
        "{name}，您可以安全存取已邀請您的患者的健康資料。您可以查看他們的健康記錄並透過安全訊息進行溝通。",
      empty: {
        title: "暫無患者",
        description:
          "等待患者邀請您加入他們的照護團隊。一旦他們接受，您將在此處看到他們。",
      },
      active: {
        title: "活躍患者 ({count})",
        description: "您可以存取這些患者的健康資料和訊息。",
      },
      pending: {
        title: "待處理邀請 ({count})",
        description: "這些患者已邀請您，但您尚未接受。",
      },
      card: {
        relationshipPrefix: "關係：{relationship}",
        status: {
          pending: "待處理",
          accepted: "已接受",
          revoked: "已撤銷",
        },
        meta: {
          invited: "{time} 邀請",
          accepted: "{time} 接受",
        },
        actions: {
          viewWorkspace: "查看工作區",
          message: "傳送訊息",
          acceptInvitation: "接受邀請",
        },
        pending: "待處理",
      },
      toasts: {
        invitationAccepted: "邀請已接受",
      },
    },
    timeline: {
      breadcrumb: "時間軸",
      pageTitle: "您的健康時間軸",
      mobileSummary: {
        text: "根據您的紀錄自動建立的結構化健康歷程時間軸。",
        nextStep: "檢視近期事件",
      },
      pageDescription:
        "每份已處理的文件都會自動成為帶有日期的里程碑。每當您需要更多詳細資訊時，都可以進行篩選、匯出或新增您自己的事件。",
      dateRange: {
        all: "所有時間",
        last3m: "近 3 個月",
        last6m: "近 6 個月",
        last1y: "近 1 年",
      },
      dateAgo: {
        today: "今天",
        daysAgoTemplate: "{count}天前",
      },
      moreEventsTemplate: "+{count} 項事件",
      eventTypes: {
        milestone: "重要里程碑",
        document: "文件紀錄",
        biomarker: "生物標記",
        appointment: "就診預約",
        treatment: "治療方案",
        alert: "警示",
        medication: "用藥紀錄",
        diagnosis: "醫學診斷",
        test: "醫學檢查",
        scan: "影像檢查",
        consultation: "專家會診",
        surgery: "外科手術",
      },
      status: {
        completed: "已完成",
        pending: "待處理",
        cancelled: "已取消",
        upcoming: "即將到來",
      },
      severity: {
        low: "低",
        medium: "中",
        high: "高",
      },
      filters: {
        label: "篩選時間軸事件",
        placeholder: "按事件類型篩選",
        allEvents: "所有事件",
      },
      views: {
        enhanced: "增強檢視",
        classic: "經典檢視",
      },
      showingCount: "顯示 {filtered} / {total} 條事件。",
      actions: {
        print: "列印時間軸",
        exportCsv: "匯出 CSV",
      },
      dateUnknown: "日期未知",
      uploadedDateDetailTemplate: "上傳於 {date}",
      empty:
        "沒有事件符合此篩選條件。在新文件完成處理時，Polaris 會立即持續新增項目。",
      group: {
        unscheduled: "未安排",
      },
      event: {
        sourceLinked: "來源：關聯文件",
      },
      csv: {
        headers: {
          date: "日期",
          type: "類型",
          title: "標題",
          description: "描述",
          documentId: "文件 ID",
          status: "狀態",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "初次就診",
          description: "首次會面討論症狀與病史",
        },
        bloodWorkResults: {
          title: "血液檢查結果",
          description: "已完成全血球計數與代謝功能檢查",
        },
        mriScan: {
          title: "MRI 掃描",
          description: "進行 MRI 以評估關節損傷",
        },
        treatmentPlanStarted: {
          title: "開始治療計畫",
          description: "已啟動物理治療與用藥方案",
        },
        progressReview: {
          title: "進度回顧",
          description: "每月回診以監測治療進展",
        },
        biomarkerUpdate: {
          title: "生物標記更新",
          description: "發炎指標顯示改善",
        },
        medicalDocumentUpload: {
          title: "上傳醫療文件",
          description: "已上傳專科轉診報告",
        },
        medicationInteractionAlert: {
          title: "警示：藥物交互作用",
          description: "偵測到目前用藥之間可能存在交互作用",
        },
        followUpAppointment: {
          title: "追蹤門診",
          description: "與初級照護醫師進行每季回診",
        },
        newPrescription: {
          title: "新處方",
          description: "已更新藥物處方",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "患者自我報告",
        cardDescription: "檢視患者回報的症狀、情緒及經歷。",
        viewOnlyTitle: "僅供檢視",
        viewOnlyDescription: "您對此患者的自我報告僅有唯讀權限，無法新增項目。",
        filterLabel: "類別：",
        filterPlaceholder: "依類別篩選",
        filterAll: "所有類別",
        countTemplate: "找到 {count} 份報告{s}",
        fallbackTitle: "自我報告",
        severityLabel: "{value} 嚴重程度",
      },
      breadcrumb: "症狀筆記",
      pageTitle: "症狀筆記",
      pageDescription: "每日症狀、健康狀況更新以及患者自行記錄的筆記。",
      safetyNotice:
        "Polaris 或您的照護團隊不會持續監看這些筆記。請勿用於緊急情況。如果症狀可能緊急，請立即聯絡當地緊急服務或腫瘤科值班團隊。",
      assistantSummary: {
        empty:
          "尚未記錄任何自我報告。新增一則簡短筆記，讓助手為您的照護團隊找出重要模式。",
        severityLabelTemplate: "（{severity}）",
        symptomLabelTemplate: "，症狀：{symptom}",
        dateLabelTemplate: "，記錄於{date}",
        summaryOneTemplate:
          "最新 {category}{severityLabel}{symptomLabel}{dateLabel}。總共記錄 1 則。",
        summaryManyTemplate:
          "最新 {category}{severityLabel}{symptomLabel}{dateLabel}。總共記錄 {count} 則。",
      },
      filter: {
        label: "篩選自我報告",
        placeholder: "按類別篩選",
        all: "所有類別",
      },
      empty: "沒有符合此篩選條件的自我報告。新增新筆記以讓助手瞭解情況。",
      list: {
        symptom: "症狀：{value}",
        severity: "嚴重程度：{value}",
      },
      dialog: {
        trigger: "新增筆記",
        title: "新增自我報告",
        description:
          "為您的記錄儲存私人健康筆記。Polaris 或您的照護團隊不會對此進行持續監測。",
        urgent: {
          title: "立即取得緊急協助",
          acknowledge: "我了解",
        },
        form: {
          categoryLabel: "類別",
          categoryPlaceholder: "例如：症狀、情緒",
          categorySuggestionsLabel: "建議類別",
          categorySuggestions: {
            symptom: "症狀",
            mood: "情緒",
            medication: "藥物",
            treatment: "治療",
            sleep: "睡眠",
            energy: "精力",
          },
          recordedLabel: "記錄於",
          symptomLabel: "症狀 (選填)",
          symptomPlaceholder: "有什麼變化？",
          severityLabel: "嚴重程度",
          severityPlaceholder: "選擇嚴重程度",
          severityOptions: {
            none: "無",
            mild: "輕微",
            moderate: "中度",
            severe: "嚴重",
            critical: "極重",
          },
          notesLabel: "筆記",
          notesPlaceholder: "分享您的觀察、感受或任何值得注意的事項。",
          saveButton: "儲存筆記",
          saving: "正在儲存…",
          cancel: "取消",
        },
        dictation: {
          start: "使用麥克風",
          startAria: "使用麥克風口述自我報告",
          disclosureTitle: "存取麥克風之前",
          disclosureDescription:
            "如果繼續，麥克風音訊將串流至 Google 進行即時轉寫，直到您停止或離開此頁面。Polaris 不會儲存錄音。在您查看並儲存自我報告之前，不會在您的健康記錄中新增任何內容。",
          disclosureContinue: "繼續使用麥克風",
          disclosureCancel: "暫時不要",
          stop: "停止",
          cancel: "取消聽寫",
          listening: "正在聆聽... 自然說話，然後停止並查看。",
          useTranscript: "使用轉寫",
          drafting: "正在建立草稿...",
          generated: "已根據語音產生。儲存前請先查看。",
          safetyReminder:
            "這則筆記提到了緊急症狀。如果可能是緊急情況，請聯絡急救服務或您的照護團隊。",
          draftError:
            "我們無法自動整理這段語音。轉寫內容已放入備註，供您查看。",
          apiErrors: {
            patientOnlyDraft: "僅病患可起草自我報告。",
            patientOnlyVoice: "僅病患可使用語音聽寫。",
            methodNotAllowed: "方法不允許。",
            transcriptRequired: "需要逐字稿。",
            draftUnavailable: "未設定語音起草功能。",
            voiceUnavailable: "未設定語音聽寫功能。",
            tokenUnavailable: "未核發語音聽寫權杖。",
          },
          errors: {
            "microphone-unavailable":
              "麥克風存取遭封鎖或無法使用。您仍可輸入筆記。",
            "token-unavailable": "語音聽寫目前無法使用。您仍可輸入筆記。",
            "connection-failed": "語音聽寫已中斷連線。您可以重試或輸入筆記。",
            "not-supported": "此瀏覽器不支援麥克風聽寫。您仍可輸入筆記。",
          },
        },
      },
      toasts: {
        saved: "自我報告已記錄。",
        saveError: "無法儲存該筆記。請重試。",
        invalid: "請檢查標示的欄位並重試。",
      },
    },
    trials: {
      breadcrumb: "臨床試驗",
      pageTitle: "尋找臨床試驗",
      resultsExperience: {
        patientContextTemplate: "{patient} 的結果",
        eyebrow: "臨床試驗結果",
        title: "候選試驗",
        conditionTitleTemplate: "{condition} 候選試驗",
        snapshotTemplate: "病患快照 {id} · {date}",
        noCompletedSnapshot: "尚無已完成的病患快照",
        reassess: "重新評估候選試驗",
        refreshTrialResults: "重新整理臨床試驗結果",
        runCurrentAssessment: "執行當前評估",
        runAssessment: "尋找候選試驗",
        execution: {
          ...trialProgressCopy["zh-Hant"],
          waiting: "等候中",
          running: "執行中",
          retrying: "重試中",
          complete: "已完成",
          needsAttention: "需要注意",
          attemptTemplate: "第 {attempt} 次嘗試",
          priorSnapshotTemplate:
            "下方已完成的結果使用的是 {date} 的較早病患快照，同時系統正在評估較新的記錄。",
          failedWithPrior: "最新一次執行未能完成。最後一筆有效結果仍可供查看。",
          failedWithoutPrior:
            "由於本次執行未能完成，無法提供候選試驗。您可以再試一次。",
        },
        legacyWarning: "歷史舊版評估。此結果無法與當前評估進行比較。",
        filters: {
          regionLabel: "篩選候選試驗",
          search: "搜尋標題或 NCT 編號",
          recruitment: "招募狀態",
          country: "國家或地點",
          phase: "試驗期別",
          criterionState: "條件狀態",
          all: "全部",
          allCriterionStates: "所有條件狀態",
          noKnownConflicts: "無已知衝突",
          unresolved: "待釐清條件",
          verifiedConflicts: "已確認衝突",
          countTemplate:
            "共 {total} 個候選試驗中的 {filtered} 個 · 已列入候選名單 {shortlisted} 個",
          reset: "重設篩選條件",
          empty: "沒有符合目前篩選條件的候選試驗。",
          noCandidates: "此評估已完成，但未保留任何候選試驗。",
          noResults: "尚無已完成的候選試驗結果。",
        },
        exports: {
          label: "結果匯出",
          print: "列印",
          pdf: "PDF",
          csv: "CSV",
          email: "透過電子郵件寄送候選名單",
          copyShortlist: "複製候選名單 ({count})",
          copied: "已安全複製候選名單。",
          copyFailed: "無法複製候選名單。",
        },
        threeAnswer: {
          portfolioHeading: "優先審查組合",
          portfolioDescription:
            "一組範圍明確、切實可行且具有實質差異的選項，供您優先審查。",
          completeHeading: "完整保留候選項目集",
          whyHeading: "可能適合的原因",
          outlookHeading: "篩選前景",
          siteHeading: "最近的招募中心",
          confirmationHeading: "仍需確認的事項",
          reviewDetails: "檢視篩選詳情",
          noConfirmation: "此政策未記錄需要確認的重要事項。",
          straightLine: "直線距離",
          siteUnavailable: "無法取得可靠的鄰近資訊",
          sourceUpdated: "註冊資料來源更新時間",
          locationPrecision: "位置精確度",
          remoteParticipation: "遠端參與",
          orderingHeading: "如此排序的原因",
          candidateLabelTemplate: "第 {rank} 名：{title}（{identifier}）",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "所有篩選前景",
          strongApparentFit: "表面上高度符合",
          possibleFit: "可能符合——需要確認",
          knownConflict: "已知衝突",
          maximumDistance: "距試驗中心的最遠距離（km）",
          freshness: "註冊資料時效性",
          allFreshness: "所有時效狀態",
          loadFailed: "無法載入候選項目頁面。請在不變更候選清單的情況下重試。",
          loading: "正在載入候選項目…",
          loadMore: "載入更多",
          englishFallbackNotice:
            "三項核心結論與自動審查標籤已為測試階段評估進行機器翻譯，尚未經臨床翻譯專家審查。",
        },
        rankedTitle: "候選試驗排名",
        rankTemplate: "第 {rank} 名",
        score: {
          label: "相關性評分",
          valueTemplate: "相關性評分 {score}/100",
          unavailable: "此評估格式不提供",
          explanation: "啟發式排序數值，非符合資格機率。",
        },
        metadata: {
          recruitmentUnavailable: "未回報招募狀態",
          phaseUnavailable: "未回報期別",
          locationUnavailable: "未回報地點",
          reviewTierTemplate: "審查層級：{tier}",
          freshnessTemplate: "註冊資料時效性：{freshness}",
          registryVersionTemplate: "註冊版本：{version}",
        },
        evidence: {
          why: "為何需要臨床醫師審查",
          concern: "重要注意事項",
          confirmation: "仍需確認之事項",
          noConflict: "未記錄已確認衝突；資格仍待確認。",
          noneRecorded: "無記錄；這並不代表已確認符合資格。",
          inclusion: "納入條件",
          exclusion: "排除條件",
          unspecified: "舊版條件（未記錄類型）",
          inclusionCountsTemplate:
            "{met} 項支持 · {notMet} 項不支持 · {unknown} 項需審查",
          exclusionCountsTemplate:
            "{met} 項可能排除 · {notMet} 項已排除 · {unknown} 項需審查",
          unspecifiedCountsTemplate:
            "{met} 項符合 · {notMet} 項不符合 · {unknown} 項需審查",
          inclusionNone: "未針對此候選試驗評估任何納入條件。",
          exclusionNone: "未針對此候選試驗評估任何排除條件。",
          inclusionKindUnavailable:
            "此歷史結果未記錄哪些發現屬於納入條件。請執行當前評估以進行分類。",
          exclusionKindUnavailable:
            "此歷史結果未記錄哪些發現屬於排除條件。請執行當前評估以進行分類。",
          unspecifiedNone: "未針對此候選試驗評估任何舊版條件。",
          inclusionMet: "支持",
          inclusionNotMet: "不支持",
          exclusionMet: "可能排除",
          exclusionNotMet: "已排除",
          needsReview: "需審查",
          reviewAllTemplate: "審查所有 {kind} 發現 ({count})",
          met: "符合",
          notMet: "不符合",
          unknown: "未知",
          missingTemplate: "缺少：{items}",
          exclusionConcern:
            "重要注意事項：此排除條件似乎已符合，需要合格專業人員進行審查。",
          inclusionConcern:
            "重要注意事項：此納入條件似乎未符合，需要合格專業人員進行審查。",
          exclusionConcernSummaryOne:
            "可能適用 1 項排除條件。請與試驗團隊討論詳細資訊。",
          exclusionConcernSummaryMany:
            "可能適用 {count} 項排除條件。請與試驗團隊討論詳細資訊。",
          inclusionConcernSummaryOne:
            "可能未符合 1 項必備納入條件。請與試驗團隊討論詳細資訊。",
          inclusionConcernSummaryMany:
            "可能未符合 {count} 項必備納入條件。請與試驗團隊討論詳細資訊。",
          exactCriterionTemplate: "註冊庫確切條件 · {criterion}",
          noPatientEvidence: "病患證據：此發現無記錄。",
          patientEvidenceTemplate:
            "病患證據：{value} · {verification} · {date}",
          restrictedEvidence: "病患證據：對此檢視對象受限。",
        },
        shortlist: "候選名單",
        details: {
          open: "研究與後勤詳細資訊",
          close: "關閉研究詳細資訊",
          description: "研究描述",
          descriptionUnavailable: "本次評估未記錄研究描述。",
          sponsor: "試驗委託者",
          sponsorUnavailable: "未回報",
          travel: "交通資訊",
          travelUnavailable: "未回報交通距離與遠端參與資訊。",
          interventions: "介入措施",
          sites: "試驗機構與聯絡資訊",
          registry: "註冊中繼資料",
          contactFallback: "註冊聯絡人",
        },
        latestAssessmentCard: {
          title: "候選試驗評估",
          description:
            "開啟最新具實證支持的評估，包含審查層級、條件評估結果、未知項目、衝突、試驗機構、聯絡人及討論匯出資料。僅供篩選輔助—非資格判定。",
          action: "開啟最新評估",
        },
      },
      assessmentPdf: {
        title: "候選臨床試驗評估",
        lifecycle: "生命週期：",
        snapshotDate: "病患快照日期：",
        coverage: "來源涵蓋範圍",
        retainedFailures: "已保留；失敗：",
        candidates: "候選項目",
        relevanceScore: "相關性評分：",
        scoreUnavailable: "此評估格式未提供",
        scoreTemplate: "{score}/100（啟發式評估；非符合資格之機率）",
        freshness: "即時性：",
        source: "來源：",
        unknowns: "未知項目：",
        conflicts: "已核實衝突：",
        criteria: "標準依據與出處：",
        interventions: "介入措施：",
        sites: "試驗機構：",
        history: "臨床醫師審查歷程",
        noDispositions: "尚未記錄任何審查處置。",
        rank: "排名",
        whyRelevant: "為何此試驗可能具相關性：",
        correctionProposed: "已提出修正；不可變動的機器判定結果未作修改。",
        noneRecorded: "無記錄",
        noneReported: "無回報",
        cityUnavailable: "未提供城市",
        regionUnavailable: "未提供地區",
        countryUnavailable: "未提供國家",
        unavailable: "未提供",
        roleUnavailable: "未提供角色",
        nameUnavailable: "未提供姓名",
        detailsUnavailable: "未提供詳細資訊",
        retrieved: "已擷取",
        checked: "已查核",
        notIndependentlyChecked: "未經獨立查核",
        screeningNotice:
          "Polaris 僅用於篩選與討論支援。本系統不確認參與資格、納入許可、試驗機構名額或完整的全球涵蓋範圍。必須由負責的試驗機構與合格醫療團隊核實入組資格。",
        legacyNotice:
          "歷史舊版評估。此結果與目前的評估不具可比性，無法重新評估，亦不可作為當前的篩選輸出依據。",
      },
      mobileSummary: {
        text: "依據與您的診斷及病史的啟發式相關性，為當前的臨床試驗進行排序。",
        nextStep: "開始配對",
      },
      pageDescriptionTemplate:
        "探索依據與您的診斷及病史相關性排名的臨床試驗。利用此清單建立候選名單，以便與您的臨床醫師討論。",
      printHeader: {
        title: "Polaris 臨床試驗匯出",
        subtitle: "精選試驗候選清單",
      },
      matching: {
        title: "臨床試驗配對引擎",
        statusLabels: {
          pending: "待處理",
          queued: "排隊中",
          processing: "處理中",
          completed: "已完成",
          failed: "失敗",
          idle: "尚未開始配對",
        },
        descriptions: {
          recently: "最近",
          completed: "最近一次執行已於 {time} 完成。",
          failed: "最近一次嘗試（{time}）失敗。",
          failedWithError: "最近一次嘗試（{time}）失敗：{error}",
          processing: "正在執行配對，可能需要幾分鐘。",
          queued: "正等待佇列處理最新的配對請求。",
          idle: "啟動臨床試驗配對以產生推薦結果。",
        },
        progressPhases: {
          waiting: "正在準備您的配對請求…",
          searching: "正在 ClinicalTrials.gov 搜尋相關研究…",
          analyzing: "正在根據您的資料分析 {count} 個試驗…",
          saving: "正在完成結果整理…",
          done: "配對完成。",
          error: "配對時發生錯誤。",
        },
        matches: {
          singular: "最近一次執行儲存了 {count} 個試驗。",
          plural: "最近一次執行儲存了 {count} 個試驗。",
          none: "尚未儲存任何試驗。",
        },
        updatedLabel: "更新於 {time}",
        assessment: {
          label: "評估深度",
          descriptionTemplate:
            "我們會優先評估前 {limit} 個試驗（最多 {max} 個）。{hint}",
          selectAria: "評估深度選擇器",
          placeholder: "選擇深度",
          optionTemplate: "前 {count} 個試驗",
          hints: {
            fastest: "最快執行（約 15 秒）。",
            balanced: "平衡深度（約 30-45 秒）。",
            deeper: "更深入的檢視（約 1 分鐘）。",
            thorough: "完整檢視（約 2 分鐘以上）。",
          },
        },
        buttons: {
          running: "正在配對…",
          rerun: "重新執行配對",
          start: "開始配對",
        },
        advancedSearch: {
          toggleSimple: "簡易",
          toggleAdvanced: "進階",
          title: "進階搜尋",
          fields: {
            conditionLabel: "病況",
            conditionPlaceholder: "例如：轉移性黑色素瘤",
            locationLabel: "地點",
            locationPlaceholder: "城市/州/國家",
            biomarkersLabel: "生物標記",
            biomarkersPlaceholder: "例如：PD-L1 陽性、TMB 高、MSI-H",
            mutationsLabel: "突變",
            mutationsPlaceholder: "例如：KRAS G12C、BRAF V600E",
            keywordsLabel: "關鍵字",
            keywordsPlaceholder: "其他術語、同義詞、分期資訊…",
            commaSeparatedHint: "以逗號分隔",
          },
          therapyFocus: {
            label: "治療方向",
            placeholder: "自動",
            autoRecommended: "自動（建議）",
            targeted: "標靶治療",
            immunotherapy: "免疫治療",
            cell: "細胞治療",
          },
          strictLocation: {
            ariaLabel: "嚴格地點",
            label: "嚴格地點比對",
          },
        },
        progressLabel: "配對進度",
        paymentRequiredToast: "請加值點數以執行試驗配對或評估。",
      },
      actions: {
        shareSummaryError: "請選擇至少一項試驗以建立摘要。",
        shareSummaryMismatch: "所選試驗已不再可用。請重新整理並重試。",
        shareSummaryBuildError: "無法建立摘要。請重試。",
        insufficientData: "要執行試驗配對，至少需要一份文件或自我報告。",
        cloudflareError: "Cloudflare 環境不可用。",
        startMatchingError: "無法開始試驗配對。請重試。",
        currentAssessmentUnavailable: "目前的評估暫時無法使用。請稍後再試。",
        trialIdRequired: "需要試驗 ID",
        nctIdRequired: "需要 NCT ID",
        trialNotFound: "找不到試驗",
        assessError: "無法評估試驗。請重試。",
        unsupportedAction: "不支援的操作。",
      },
      shareSummary: {
        titleTemplate: "{name} 的臨床試驗候選清單",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "啟發式相關性分數 {score}/100",
        statusTemplate: "狀態：{status}。",
        locationTemplate: "地點：{location}。",
        sponsorTemplate: "贊助方：{sponsor}。",
        matchedTemplate: "排序時參考的檔案資料：{criteria}。",
        missingTemplate: "未知或缺失的條件：{items}。",
        footer:
          "Polaris 使用啟發式方法排序試驗；分數不是符合資格的機率。試驗機構與您的臨床醫師必須依全部條件確認資格。",
      },
      toasts: {
        assessmentStarted: "評估已開始。結果將稍後顯示。",
        matchingStarted: "試驗配對已開始。結果準備就緒後將自動更新。",
      },
      payment: {
        creditsRequiredTitle: "需要點數",
        creditsRequiredDesc:
          "您的點數不足以執行配對。每次分析需要 {credits} 點。",
        availableCredits: "可用點數：{count} 點{s}",
        freeRunsLeft:
          "剩餘 {runs} 個免費點數{s_runs}（{credits} 個試用點數{s}）",
        purchaseButton: "購買點數",
      },
      empty: {
        title: "正在為您尋找符合的臨床試驗",
        description:
          "隨著 Polaris 對您健康檔案的分析，符合您獨特健康狀況的潛在臨床試驗將顯示在這裡。",
        ctaLabel: "返回文件中心",
      },
      wizard: {
        eligibility: {
          title: "檢視相關性",
          description: "檢視已排序的試驗，以及用於排序的檔案詳細資料。",
        },
        filters: {
          title: "篩選與入圍",
          description: "使用地點和試驗階段等篩選條件來縮小清單範圍。",
        },
        share: {
          title: "分享摘要",
          description: "生成一份可供醫生或照護團隊參考的摘要。",
        },
      },
      hero: {
        title: "臨床試驗發現嚮導",
        descriptionTemplate:
          "{name}，這些結果結合了 Polaris 推薦與深度研究。請檢視各項試驗在此排序的原因、確認未知條件、套用篩選條件，並為您的照護團隊建立摘要。",
      },
      eligibility: {
        headerTitle: "依相關性排序的試驗",
        headerDescriptionTemplate:
          "Polaris 分析了 {total} 項試驗，並使用現有的健康檔案資料進行排序。",
        continueToFilters: "繼續篩選",
        labels: {
          location: "地點",
          score: "啟發式相關性分數",
          matchedCriteria: "排序時參考的檔案資料",
          noCriteria: "未記錄個人檔案資料",
          nextSteps: "未知或缺失的條件",
          nothingOutstanding: "未記錄未知條件，但資格仍未確認",
          matchedOn: "配對時間 {time}",
        },
        infoTitle: "Polaris 不判定試驗資格",
        infoDescription:
          "相關性分數是根據現有檔案資料排序試驗的啟發式指標，不是符合資格的機率。只有試驗機構與您的臨床醫師在檢視全部納入及排除條件後，才能確認資格。",
        badge: {
          recommendation: "Polaris 推薦",
          research: "深度研究",
        },
        statusUnknown: "狀態未知",
      },
      csvHeaders: {
        nctId: "NCT ID",
        title: "標題",
        phase: "階段",
        location: "地點",
        decision: "模型產生的標籤",
        rationale: "理由",
        score: "啟發式相關性分數 (/100)",
      },
      filterBar: {
        country: "國家",
        decision: "決策",
        phase: "階段",
        exportSelected: "匯出（{count}）",
        exportCsv: "匯出 CSV",
        exportPdf: "匯出 PDF",
        copySelected: "複製所選項目 ({count})",
        preparing: "準備中…",
        showingTemplate: "{count} 項試驗",
        all: "全部",
      },
      grouping: {
        targeted: "標靶治療",
        immunotherapy: "免疫治療",
        cell: "細胞治療",
        other: "其他試驗",
        trialCount: "{count} 項臨床試驗{s}",
      },
      card: {
        selectAria: "選擇 {title}",
        nctPrefix: "NCT",
        score: "啟發式相關性 {score}/100",
        recruiting: "招募中",
        analysis: "為何此試驗排序在此",
        assessNow: "立即評估",
        assessing: "評估中…",
        matchedCriteria: "排序時參考的檔案資料",
        missingInfo: "未知或缺失的條件",
        moreTemplate: "還有 +{count} 項",
      },
      filters: {
        headerTitle: "篩選與入圍",
        subtextTemplate:
          "顯示 {total} 項配對中的 {shown} 項。選擇您希望包含在可分享摘要中的試驗。",
        recruitingFocus: "聚焦於目前招募中的 {count} 個試驗。",
        recruitingDisabled: "顯示所有狀態，包括已結束的試驗。",
        actions: {
          selectAllFiltered: "全選當前結果",
          clearSelection: "清除選擇",
          continueToShare: "繼續分享",
        },
        groups: {
          location: "地點",
          decision: "決策",
          status: "狀態",
          all: "全部",
          recruiting: "招募中",
          statusHint: "「招募中」篩選器會優先顯示仍接受新受試者的試驗。",
        },
        card: {
          sourceRecommendation: "智慧推薦",
          sourceResearch: "深度研究",
          statusUnknown: "狀態未知",
          phasePrefix: "{phase}期",
          remote: "遠端",
          scoreLabel: "啟發式相關性 {score}/100",
          lastAssessed: "最近評估 {time}",
          origin: "來源：{origin}",
          includeInSummary: "加入摘要",
          selected: "已選擇",
          addToSummary: "加入摘要",
        },
        empty: "當前篩選條件下無符合試驗。請嘗試放寬篩選標準。",
      },
      share: {
        headerTitle: "可分享摘要",
        headerDescription:
          "選擇需要重點關注的試驗，並生成一份可直接複製的摘要，供照護團隊成員或臨床醫生參考。",
        actions: {
          back: "返回",
          preparing: "正在準備…",
          copySummary: "複製摘要 ({count})",
        },
        info: {
          title: "為何分享此摘要？",
          description:
            "此摘要彙集了臨床試驗重點、啟發式相關性分數、未知條件以及供照護團隊審閱的關鍵細節。您也可以將其提供給 Polaris AI 助手，以協助準備要提問的問題。",
          openAssistant: "開啟 AI 助手工作區",
        },
        selectedTrials: "已選試驗",
        adjustFilters: "調整篩選條件以查看更多可包含在摘要中的試驗。",
        summaryPreview: "摘要預覽",
        readyBadge: "準備分享",
        placeholder: "選擇試驗並點選「複製摘要」以生成可分享的摘要。",
        toasts: {
          copied: "摘要已複製到剪貼簿。",
          readyTitle: "摘要已就緒",
          readyDescription: "請從下方預覽區域手動複製。",
          selectAtLeastOne: "請至少選擇一項試驗。",
        },
      },
      detailModal: {
        title: "試驗詳情",
        viewOnCtGov: "在 ClinicalTrials.gov 上查看",
        close: "關閉",
        sections: {
          overview: "概覽",
          eligibility: "相關性審閱",
          criteria: "排序時參考的檔案資料",
          missingInfo: "未知或缺失的條件",
          whyFit: "為何此試驗排序在此",
          doubleCheck: "待確認的資格條件",
          participation: "參與重點",
          nextSteps: "下一步",
        },
        labels: {
          nctId: "NCT 編號",
          title: "標題",
          status: "狀態",
          phase: "階段",
          location: "地點",
          sponsor: "申辦方",
          decision: "模型產生的標籤",
          rationale: "推薦理由",
          matchLevel: "啟發式相關性",
          score: "啟發式相關性分數",
          scoreValueTemplate: "{score}/100",
          matchedOn: "配對時間",
          source: "來源",
          origin: "配對來源",
          none: "無",
          notSpecified: "未指定",
          matchedCriteria: "排序時參考的檔案資料",
          therapyFocus: "治療類型",
          therapyFocusUnknown: "治療類型未確認",
          needsClarification: "未知或缺失的條件",
          matchStrength: "啟發式相關性分數",
          matchedUnknown: "配對時間未知",
          criteriaMet: "符合",
          criteriaNotMet: "不符合",
          criteriaUnclear: "不明確",
          registryUpdated: "註冊資訊更新於 {date}",
          scoreBreakdown: "評分明細",
        },
        summary: {
          title: "摘要",
          description: "可與家屬或臨床醫師分享的重要資訊。",
        },
        buttons: {
          rerun: "重新評估",
          assessing: "評估中…",
        },
        notes: {
          safety:
            "Polaris 不判定試驗資格。相關性分數並非符合資格的機率；試驗機構與您的臨床醫師必須依據完整條件確認資格與執行細節。",
          focus:
            "我們優先呈現標靶治療、免疫治療與細胞治療的試驗。如有新紀錄或生物標記，請重新執行配對。",
        },
        fallbacks: {
          rationale:
            "Polaris 檢視現有的檔案詳細資料後，相關性理由將顯示在此處。",
          noMissing:
            "未記錄到未知或缺失的條件。這並不代表符合每一項條件；試驗機構與您的臨床醫師必須檢視完整的納入與排除條件。",
        },
        therapyFocus: {
          targeted: "標靶治療為主",
          immunotherapy: "免疫治療為主",
          cell: "細胞治療為主",
        },
      },
    },
    deepSearch: {
      breadcrumb: "深度搜尋",
      pageTitle: "深度搜尋",
      mobileSummary: {
        text: "搜尋醫學研究文獻，並根據您的健康紀錄取得有來源依據的摘要。",
        nextStep: "開始新研究",
      },
      pageDescription:
        "搜尋醫學研究文獻，並根據您的問題與病歷紀錄取得有來源依據的摘要。當您需要引用文獻以與照護團隊討論時，請使用此功能。",
      reportModal: {
        userQuestionLabel: "使用者問題",
        reportTitle: "Polaris 深度搜尋報告",
        reportSubtitle: "附引用文獻的深度文獻搜尋",
        clinicalQuestionTitle: "臨床問題",
      },
      newSearch: {
        label: "您想研究什麼主題？",
        title: "開始新搜尋",
        description: "描述您正在探索的臨床問題或治療決策。",
        placeholder:
          "範例：在 CDK4/6 抑制劑治療惡化後，針對 ER+/HER2- 轉移性乳癌，研究標靶治療及合併治療策略。",
        button: "啟動深度搜尋",
        buttonLoading: "正在啟動深度搜尋…",
        helper:
          "我們將執行 3 輪基於 Google 搜尋的 AI 深度搜尋：首先進行廣泛檢索，隨後深入挖掘有前景的線索，最後透過病例報告與臨床試驗進行驗證。",
        suggestionsLabel: "需要靈感？",
        suggestions: [
          "對於我的癌症類型和分期，最新的治療方案有哪些？",
          "比較我當前治療方案替代選擇的副作用和療效。",
          "我的生物標記結果對我的治療方案意味著什麼？",
          "探索適用於我病情的免疫療法選項。",
        ],
        placeholderTitle: "開啟您的第一次深度搜尋",
        placeholderDescription:
          "告訴我們要研究什麼，我們將為您執行 3 輪 AI + Google 搜尋流程。",
        badges: {
          geminiWithSearch: "AI + Google 搜尋",
          rounds: "輪次：3",
          references: "參考：內嵌引文 + 精選來源",
        },
        toastSuccess: "深度搜尋已加入排程，完成後將通知您。",
        toastError: "無法啟動深度搜尋，請重試。",
        paymentRequiredToast: "請加值點數以啟動深度搜尋。",
      },
      previousSearches: {
        title: "歷史搜尋",
        description: "選擇報告查看完整結果、輪次明細與參考文獻。",
        empty: "暫無搜尋。請先發起一次深度搜尋。",
        filterPlaceholder: "按診斷、生物標記或治療篩選",
        clearFilter: "清除",
        noMatches: "沒有符合篩選條件的搜尋。",
        placeholderTitle: "選擇一份報告以查看結果",
        placeholderDescription: "使用左側面板重新開啟報告或建立新查詢。",
        viewLatest: "查看最新報告",
      },
      errors: {
        queryTooShort: "告訴我們要研究什麼（至少 8 個字元）。",
        insufficientData: "執行深度搜尋需要至少一份文件或自我回報。",
        unknownAction: "未知操作",
        roundSummaryFallback: "無法生成此輪摘要。",
      },
      apiErrors: {
        reportIdRequired: "需要報告 ID",
        patientIdRequired: "需要患者 ID",
        reportNotFound: "找不到報告",
      },
      credits: {
        title: "需要點數",
        description:
          "您的點數不足以執行深度搜尋。每次分析需使用 {credits} 點數。",
        available: "可用 {count} 點數{s}",
        freeTrial:
          "剩餘 {runs} 個免費點數{s_runs}（{credits} 個免費試用點數{s_credits}）",
        purchase: "購買點數",
      },
      reportViewer: {
        disclaimer:
          "深度搜尋包含 3 個自動研究輪次。結果僅供參考，不構成醫療建議。",
        tabs: {
          answer: "答案",
          sources: "來源",
          details: "細節",
        },
        actions: {
          copy: "複製",
          print: "列印",
        },
        toasts: {
          copied: "報告已複製到剪貼簿。",
          copyFailed: "無法複製報告。",
        },
        helpers: {
          queued: "深度搜尋已排入佇列，將很快開始…",
          processing: "正在檢索並分析來源，可能需要幾分鐘…",
          failed: "搜尋過程中出現問題，請重試。",
          groundingUnavailable:
            "多次嘗試後仍無法驗證研究來源。未使用任何點數。請開始新的搜尋以重試。",
          evidenceValidationFailed:
            "多次嘗試後仍無法安全驗證研究證據。未使用任何點數。請開始新的搜尋以重試。",
        },
        emptyTitle: "深度搜尋報告",
        emptyDescription: "請選擇一個歷史搜尋以查看結果。",
        emptyHelper: "開始新的深度搜尋以生成帶有內嵌引文的研究報告。",
        headerTitle: "AI 深度搜尋",
        answer: {
          keySourcesTitle: "關鍵來源",
          keySourcesDescription: "支援此摘要的部分來源。",
          viewAllSources: "查看所有來源",
        },
        status: {
          completed: "已完成",
          failed: "失敗",
          researching: "研究中",
          queued: "排程中",
          round1: "第1輪：全面掃描（廣泛）",
          round2: "第2輪：深入分析",
          round3: "第3輪：驗證",
          generating: "正在生成最終報告…",
        },
        progressLabel: "輪次進度",
        patientContext: {
          title: "病患背景資訊",
          description: "傳遞給研究引擎的健康快照與生物標記。",
          contextTitle: "背景資訊快照",
          contextEmpty: "暫無背景資訊快照。",
          biomarkerTitle: "生物標記摘要",
          biomarkerEmpty: "無生物標記資料。",
        },
        rounds: {
          title: "研究輪次",
          description: "每一輪都基於上一輪的結果，逐步挖掘更高品質的證據。",
          awaitingFirst: "等待第一輪結果…",
          queuedTemplate: "剩餘 {count} 輪仍在排程中。",
          badgeTemplate: "第 {n} 輪",
          inProgress: "進行中",
          toggleDetails: "切換輪次詳情",
          queryPrefix: "搜尋字詞：",
          keyFindings: "關鍵發現",
          recommendationsTitle: "建議的下一步",
        },
        details: {
          technicalTitle: "技術細節",
          technicalDescription: "每輪研究的原始輸出（可能很長）。",
          showTechnicalDetails: "顯示技術細節",
          hideTechnicalDetails: "隱藏技術細節",
        },
        mainReport: {
          title: "主報告",
          description: "",
          pending: "所有輪次完成後將顯示最終報告。",
        },
        references: {
          title: "參考文獻",
          description: "內嵌引文對應下方來源清單。",
        },
      },
      reportCard: {
        status: {
          queued: "排程中",
          processing: "處理中",
          completed: "已完成",
          failed: "失敗",
        },
        inProgress: "進行中",
        citationsLabel: "條引用",
        readyLabel: "報告已就緒",
        roundProgressTemplate: "輪次進度 {done} / {total}",
      },
      citations: {
        empty: "至少完成一輪後將顯示引用。",
        viewSource: "查看來源",
        publishedPrefix: "發表：",
        accessedPrefix: "存取日期：",
      },
    },
    molecularTumorBoard: {
      result: mtbResultCopy,
      breadcrumb: "基因報告解讀",
      pageTitle: "基因報告解讀",
      mobileSummary: {
        text: "取得更清晰的病理與基因體報告摘要，幫助您為下一次就診做好準備。",
        nextStep: "生成報告",
      },
      title: "基因報告解讀",
      description:
        "更清楚地整理您的病理與基因/突變報告。適合在檢視結果或準備與照護團隊討論的問題時使用。",
      printHeader: {
        title: "Polaris 分子腫瘤委員會報告",
        subtitle: "病理與基因體的精準腫瘤學解讀",
      },
      actions: {
        generate: "生成報告",
        refresh: "更新狀態",
        openDocuments: "開啟文件",
        recheckSources: "重新檢查報告",
        creditCost: "每份報告需 {credits} 點數。",
        copy: "複製報告",
        retry: "重試生成",
        print: "列印報告",
      },
      requirements: {
        pathology: "病理報告",
        genomics: "基因/突變報告",
        found: "已找到",
        missing: "缺少",
        updatedLabel: "已更新",
        missingPathology: "上傳病理報告（或將文件類型標記為「pathology」）。",
        missingGenomics:
          "上傳基因/突變報告（或將文件類型標記為「genomic」、「mutation」或「NGS」）。",
        hint: "提示：若已上傳但未偵測到，請在文件中心開啟文件詳情（文件 → 操作 → 檢視詳情），將標題或「文件類型」更新為包含「pathology」與「genomic」。",
      },
      sections: {
        executive: "執行臨床摘要",
        variants: "變異分析與生物學意義",
        pathway: "路徑分析",
        therapeutic: "治療意義",
        immunotherapy: "免疫治療評估",
        cellTherapy: "細胞治療評估",
        hereditary: "遺傳性癌症風險",
        references: "參考文獻",
        patientBottomLine: "以白話說的結論",
        caseFacts: "我們從您的報告讀到的內容（僅事實）",
        keyTakeaways: "關鍵要點（現在最重要的）",
        variantInterpretation: "逐一變異解讀（依個別變異）",
        trials: "臨床試驗",
        nextSteps: "建議的下一步 + 給照護團隊的問題",
        uncertainty: "缺失資料 / 不確定性",
      },
      sectionsShort: {
        executive: "摘要",
        variants: "變異",
        pathway: "路徑",
        therapeutic: "治療",
        immunotherapy: "免疫",
        cellTherapy: "細胞",
        hereditary: "遺傳",
        references: "參考",
        patientBottomLine: "結論",
        caseFacts: "事實",
        keyTakeaways: "要點",
        variantInterpretation: "變異細節",
        trials: "試驗",
        nextSteps: "下一步",
        uncertainty: "不確定",
      },
      patientOverview: {
        backToOverview: "返回概覽",
        disclaimerTitle: "重要",
        disclaimerDescription:
          "本報告僅供參考，可能不完整。請在原始報告中確認細節，並與照護團隊討論。",
        summaryTitle: "用白話說",
        summaryDescription: "根據您的病理與基因體報告所做的簡短摘要。",
        summaryEmpty:
          "我們在此報告中找不到簡短摘要段落。請開啟完整報告檢視細節。",
        factsTitle: "我們從您的報告讀到的內容",
        factsDescription: "從您上傳的病理/基因體文本中直接提取的發現。",
        factsEmpty: "此報告中找不到僅事實段落。請開啟完整報告檢視細節。",
        keyTakeawaysTitle: "目前最重要的內容",
        keyTakeawaysDescription: "建議在下一次腫瘤科回診中優先討論的重點。",
        keyTakeawaysEmpty:
          "此報告中找不到關鍵要點段落。請開啟完整報告檢視細節。",
        variantsTitle: "提到的關鍵基因變化",
        variantsDescription:
          "若有任何不對勁，請以原始基因體報告為準（OCR 可能有錯誤）。",
        variantsEmpty: "開啟完整報告以查看完整的基因/變異明細。",
        openVariantDetails: "開啟基因/變異細節",
        nextStepsTitle: "接下來做什麼",
        nextStepsDescription: "一些建議，幫助您更安全地使用這份報告。",
        nextSteps: [
          "下次就診時帶上這份報告（或分享給您的支援圈）。",
          "詢問哪些基因變化目前最重要，以及是否有不確定的結果。",
          "詢問可能適用於您情況的標靶治療、免疫治療和臨床試驗。",
          "詢問您或家人是否建議接受遺傳諮詢。",
        ],
        uncertaintyTitle: "不確定或缺失的內容",
        uncertaintyDescription: "可能影響解讀的資料缺口或模糊之處。",
        uncertaintyEmpty:
          "此報告中找不到明確的不確定性段落。請開啟完整報告檢視細節。",
        openReferences: "查看參考文獻",
        openClinicalDetails: "查看完整報告",
        questionsTitle: "要問的問題",
        questionsDescription: "用這些問題來引導您與照護團隊的討論。",
        questions: [
          "哪些發現對我的治療決策最重要？",
          "根據我的報告，是否有不確定或缺失的結果？",
          "是否有發現提示我應詢問標靶治療或臨床試驗？",
          "免疫治療在我的情況下可能有幫助嗎？為什麼？",
          "我是否應考慮遺傳諮詢以評估遺傳性癌症風險？",
        ],
      },
      history: {
        title: "歷程",
        description: "重新開啟先前的腫瘤委員會報告。",
        empty: "尚無腫瘤委員會報告。",
        runLabel: "執行",
        reportReadyLabel: "報告已準備好",
        runNumberTemplate: "執行 #{id}",
      },
      viewer: {
        title: "報告",
        description: "重新整理以取得最新的分子分析狀態。",
        documentsLabel: "文件",
        empty: "選擇一次執行以查看狀態和結果。",
        emptyDescription: "從歷程中選擇一次執行或開始新的分析以在此查看結果。",
        runCreated: "建立時間",
        deepResearchAgent: "AI 分子腫瘤委員會",
        processingHint: "分子分析執行中。稍後重新整理以取得報告。",
        queuedHint: "已排隊。稍後重新整理查看進度。",
        failedHint: "研究任務失敗。確認報告後可重新執行。",
        emptyReportHint: "尚無可用報告。重新整理以檢查是否完成。",
        references: {
          openSource: "開啟來源",
          empty: "無法自動解析編號參考文獻。下方將顯示原始參考文獻 Markdown。",
        },
      },
      status: {
        queued: "排隊中",
        processing: "研究中",
        completed: "已完成",
        failed: "失敗",
      },
      errors: {
        unknown_intent: "未知的操作。",
        missing_sources: "請上傳病理報告和基因/突變報告。",
        task_id_required: "需要任務 ID。",
        payment_required: "請購買點數以產生報告。",
        unknown_error: "發生未知錯誤。",
      },
      toasts: {
        started: "已啟動基因報告解讀。",
        refreshed: "狀態已更新。",
        alreadyLatest: "最新的報告已經符合目前的輸入內容。",
        failed: "發生錯誤。請再試一次。",
        paymentRequired:
          "請購買點數以產生報告。本次分析會使用 {credits} 點數。",
        copied: "報告已複製到剪貼簿。",
      },
    },
    guidelines: {
      versionTemplate: "版本 {version}",
      versionWithDateTemplate: "版本 {version} ({date})",
      printHeader: {
        title: "Polaris 指引分析報告",
        subtitle: "符合 NCCN 標準的治療指引合規性分析",
      },
      markdown: {
        executiveSummary: "執行摘要",
        diagnosis: "診斷",
        oneLineSummary: "一句話摘要",
        tnmStaging: "TNM 分期",
        molecularProfile: "分子特徵",
        criticalDataGaps: "關鍵資料缺口",
        treatmentStrategy: "治療策略",
        treatmentPaths: "治療路徑",
        suggestedTimeline: "建議時間表",
        clinicalTrialKeywords: "臨床試驗關鍵字",
        toxicitySafety: "毒性與安全管理",
        sideEffectMatrix: "副作用矩陣",
        prehabilitationPlan: "預復健計畫",
        holisticCare: "全人照護",
        nutritionStrategy: "營養策略",
        supplementInteractions: "補充劑交互作用",
        psychosocial: "心理社會支持",
        labels: {
          tumor: "腫瘤",
          nodes: "淋巴結",
          metastasis: "轉移",
          clinicalStage: "臨床分期",
          stageExplanation: "分期說明",
          visualImplication: "影像意涵",
          prognosticImplication: "預後意涵",
          urgency: "緊急程度",
          mechanism: "機制",
          protocol: "方案",
          contraindications: "禁忌症警告",
          estimatedDuration: "預計持續時間",
          description: "描述",
          phase: "階段",
          keywords: "關鍵字",
          acute: "急性",
          cumulative: "累積",
          longTerm: "長期",
          timing: "時機",
          rationale: "理由",
          dietaryApproach: "飲食方法",
          recommendations: "建議",
          biomarker: "生物標記",
          result: "結果",
          type: "類型",
          significance: "意義",
          interaction: "交互作用",
          missingTest: "缺失檢測",
          heritableRiskAnalysis: "遺傳風險分析",
          familialPattern: "家族模式",
          caregiverGuidance: "照護者指導",
          context: "情境",
          doctorDiscussionGuide: "醫師溝通指南",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "診斷摘要",
          },
          tnm: {
            title: "TNM 分期深度解析",
            tumor: "T - 腫瘤",
            visualImplication: "影像意涵：",
            nodes: "N - 淋巴結",
            prognosticImplication: "預後意涵：",
            metastasis: "M - 轉移",
            clinicalStage: "臨床分期分組",
            notAvailable: "未提供 TNM 分期資訊",
            notAvailableDesc:
              "在您的醫療記錄中未找到分期細節。請與您的腫瘤科醫師討論以取得完整的分期資訊。",
          },
          molecular: {
            title: "分子與生物學特徵（「指紋」）",
            understanding: "理解生物標記：",
            prognosticLabel: "預後標記：",
            prognosticDesc: "提示疾病的侵襲性程度",
            predictiveLabel: "預測標記：",
            predictiveDesc: "提示哪些藥物更可能有效",
            bothLabel: "兩者：",
            bothDesc: "同時具有預後與預測價值的標記",
          },
          gaps: {
            title: "關鍵資料缺口（需處理）",
            nextSteps: "下一步：",
            requestTests:
              "請盡快向腫瘤科醫師申請這些檢測。這些檢測是 NCCN 指引進行最佳治療規劃所要求的。",
          },
        },
        doctorQuestions: {
          title: "醫師溝通指南",
          howToUse: {
            title: "如何使用本指南：",
            description:
              "這些問題已依您的醫療情況量身打造，旨在協助您與腫瘤科醫師進行更有效的討論。您可以複製到筆記或列印本頁，於就診時攜帶。",
          },
          copyAll: "複製全部問題",
          critical: {
            title: "關鍵問題",
            description: "這些問題涉及需要盡快討論的緊急或重要照護事項。",
          },
          important: {
            title: "重要問題",
            description: "這些問題將協助釐清重要治療決策，並優化您的照護計劃。",
          },
          helpful: {
            title: "有幫助的問題",
            description: "這些問題可提供額外洞見，幫助您更了解病情與治療。",
          },
          noQuestions:
            "未識別到特定問題。請與您的腫瘤科醫師討論治療計劃與任何疑慮。",
          whyMatters: "為什麼重要：",
          copied: "已複製！",
          copy: "複製",
          toasts: {
            questionCopied: "問題已複製到剪貼簿",
            allCopied: "所有問題已複製到剪貼簿",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "符合",
            partiallyCompliant: "部分符合",
            needsOptimization: "需要優化",
            criticalGaps: "關鍵缺口",
          },
          overallAssessment: {
            title: "整體評估",
            statusLabel: "NCCN 符合狀態：",
            scoreLabel: "符合分數：",
            scoreVisualization: "分數視覺化：",
          },
          summary: {
            title: "執行摘要",
          },
          insights: {
            title: "本報告包含",
            diagnosis: {
              title: "精準診斷",
              description: "TNM 分期、分子特徵與已識別的資料缺口",
            },
            treatment: {
              title: "治療策略",
              description: "實證治療選項、時間表與臨床試驗",
            },
            toxicity: {
              title: "毒性管理",
              description: "副作用特徵與治療前準備步驟",
            },
            holistic: {
              title: "全人照護",
              description: "營養策略、補充品交互作用與家庭考量",
            },
            questions: {
              title: "醫師問題",
              description: "依您的情況排序的優先問題",
            },
            trials: {
              title: "臨床試驗",
              keyword: "試驗配對關鍵字",
              keywordSingular: "試驗配對關鍵字",
              keywordPlural: "試驗配對關鍵字",
              identified: "已識別",
            },
          },
          disclaimer: {
            title: "📋 本報告旨在協助您更好地做出決策",
            description:
              "此綜合分析旨在協助您深入理解診斷與治療選擇，並不取代專業醫療建議。在做出任何治療決策前，請務必與您的腫瘤科團隊討論本報告內容。",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "可能為家族性（遺傳）",
            possiblyFamilial: "可能與家族相關",
            likelySporadic: "可能為散發性（非遺傳）",
          },
          nutritional: {
            title: "營養精準策略",
            dietaryApproach: "飲食策略：",
            specificRecommendations: "具體建議：",
            supplementInteractions: "補充品交互作用：",
            important: "重要：",
            supplementWarning:
              "部分補充品可能影響治療。在服用任何補充品、草藥或維生素前，請與腫瘤科醫師共同檢視此清單。",
            notAvailable: "未提供營養策略資訊",
            table: {
              supplement: "補充品",
              interaction: "交互作用",
              recommendation: "建議",
            },
          },
          psychosocial: {
            title: "心理社會與家庭考量",
            heritableRisk: "遺傳風險分析：",
            geneticCounseling: "建議遺傳諮詢：",
            geneticCounselingDesc:
              "根據分析結果，您可能會從遺傳諮詢與檢測中受益。這有助於識別可能影響治療決策與家屬篩檢建議的遺傳性癌症症候群（如 Lynch 症候群或 BRCA 變異）。",
            caregiver: "給您的照護者：",
          },
        },
        toxicity: {
          matrix: {
            title: "個人化副作用矩陣",
            understanding: "理解副作用：",
            acuteLabel: "急性／即時：",
            acuteDesc:
              "在治療期間或治療後不久出現的副作用（例如：噁心、輸注反應）",
            cumulativeLabel: "累積性：",
            cumulativeDesc:
              "隨重複劑量在時間上加重或累積的副作用（例如：神經病變、疲勞、貧血）",
            longTermLabel: "長期／潛伏：",
            longTermDesc:
              "可能在數月或數年後出現的副作用（例如：心臟毒性、繼發性惡性腫瘤）",
            importantNote: "重要提示：",
            importantNoteDesc:
              "這些副作用已對應到您擬定治療計劃中的特定藥物。並非所有患者都會經歷所有副作用。您的醫療團隊將密切監測，並提供支持性照護以管理發生的副作用。",
          },
          prehab: {
            title: "治療前準備計劃",
            preparing: "治療前準備：",
            preparingDesc:
              "這些措施應在治療開始前完成，以降低風險並提升身體對治療的準備度。請與您的醫療團隊逐項討論。",
            notAvailable: "目前未識別到具體的治療前準備建議。",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "治療決策樹",
            understanding: "理解治療路徑：",
            understandingDesc:
              "NCCN 指南提供多種治療路徑。下方每條路徑皆代表一種可行的治療策略，考量點各不相同。請與腫瘤科醫師討論哪條路徑最適合您的情況。",
            notAvailable: "未提供治療決策樹。請與腫瘤科醫師討論治療選項。",
          },
          timeline: {
            title: "治療時間線",
            phases: "治療階段：",
            phasesDesc:
              "此時間線展示預期的照護順序與各階段的估計時間。實際時間可能因治療反應與副作用而有所不同。",
            notAvailable: "未提供治療時間線",
          },
          trials: {
            title: "臨床試驗配對",
            howToFind: "如何尋找相關試驗：",
            howToFindDescPrefix: "使用這些關鍵字搜尋 ",
            howToFindDescSuffix:
              "，或詢問腫瘤科醫師是否有與您特定變異相符的試驗。",
            keywords: "搜尋關鍵字：",
          },
        },
        utils: {
          priority: {
            critical: "關鍵",
            important: "重要",
            helpful: "有幫助",
            unknown: "未知優先度",
          },
          urgency: {
            immediate: "立即",
            high: "高",
            moderate: "中等",
            unknown: "未知緊急程度",
          },
          markerType: {
            prognostic: "預後",
            predictive: "預測",
            both: "兩者",
            unknown: "未知標記",
          },
          biomarkerTable: {
            empty: "未識別到分子標記",
            biomarker: "生物標記",
            result: "結果",
            significance: "臨床意義",
          },
          timeline: {
            notAvailable: "未提供治療時間線",
          },
          treatmentPath: {
            protocol: "方案：",
            mechanism: "機制：",
            evidence: "證據等級：",
            contraindications: "禁忌警示",
          },
          sideEffectMatrix: {
            empty: "未提供副作用資訊",
            drug: "藥物",
            acute: "急性（即時）",
            cumulative: "累積（隨時間）",
            longTerm: "長期／潛伏",
          },
          prehab: {
            empty: "未提供治療前準備建議",
            timing: "時間：",
          },
        },
      },
      common: {
        unknown: "未知",
      },
      breadcrumb: "照護指引",
      pageTitle: "照護指引",
      mobileSummary: {
        text: "AI 驅動的紀錄分析，對照標準照護指引以找出最佳化路徑。",
        nextStep: "執行分析",
      },
      pageDescription:
        "將您的病歷記錄與標準照護指引（如 NCCN）進行比對，並取得可向醫師提出的問題。在準備就診或檢視治療計畫時可使用此功能。",
      empty: {
        title: "指南分析進行中",
        description:
          "當新的健康記錄處理完成時，我們會自動把您的治療與 NCCN 路徑對照。上傳更多資料可提升評分卡的準確度。",
        cta: "開啟文件",
      },
      secondOpinion: {
        title: "AI 第二診療意見",
        form: {
          placeholder: "有任何具體問題或疑慮嗎？",
          generate: "生成第二意見",
          generating: "正在生成第二意見…",
        },
        toasts: {
          draftedTitle: "已生成第二意見",
          draftedDescription: "已新增臨床觀點。",
          errorTitle: "錯誤",
          errorDescription: "請稍後再試。",
        },
        display: {
          draftedAtTemplate: "{time} 起草",
          recently: "剛剛",
          clinicianOverview: "臨床概覽",
          keyFindings: "關鍵發現",
          concerns: "關注點",
          recommendedActions: "建議行動",
          questionsForOncologist: "給腫瘤科醫生的問題",
          promptedWithPrefix: "提示內容：",
        },
      },
      header: {
        badgePending: "洞察準備中",
        updated: "更新於 {time}",
        ringAverageLabel: "平均符合度",
        ringAverageCaption: "所有指南平均分：{avg}/100",
        aligned: "符合",
        partial: "部分完成",
        needsAttention: "需關注",
      },
      howItWorks: {
        title: "分析如何進行",
        description:
          "我們將已記錄的治療、生物標記與追蹤計畫，和您病情的既定臨床路徑進行對照。評分卡會標示哪些項目已符合標準、哪些僅部分完成，以及指引中有哪些內容可能需要與您的醫師進一步討論。",
        badges: {
          nccn: "參考 NCCN",
          sourced: "來源於文件",
          readyToShare: "可分享",
        },
        actions: {
          askAssistant: "詢問 AI 助手",
          askAssistantToastTitle: "AI 助手已就緒",
          askAssistantToastDesc:
            "告訴 AI 助手要深入哪條指南，它會為您起草溝通要點。",
          reviewDocuments: "查看來源文件",
          restart: "重新開始指南分析",
          restartPending: "正在重新開始…",
          restartToastTitle: "已請求重新分析",
          restartToastDescription:
            "我們正在重建 NCCN 評分卡，請稍後重新整理查看結果。",
          restartToastErrorTitle: "重新分析失敗",
          restartToastErrorDescription:
            "無法重啟指南分析，請稍後重試或聯絡支援。",
          analyzeToastTitle: "已開始指南分析",
          analyzeToastDescription: "正在重建 NCCN 符合度，請稍後重新整理查看。",
          analyzeToastErrorTitle: "無法開始分析",
          analyzeToastErrorDescription: "請重試或聯絡支援。",
        },
      },
      card: {
        alignmentLabel: "指南符合度",
        updated: "更新於 {time}",
        noSummary: "暫無摘要",
        sections: {
          summary: "摘要",
          recommendations: "建議",
          gaps: "待改進",
          education: "衛教資訊",
        },
        statusPending: "狀態待定",
        status: {
          analysisFailed: "分析失敗",
          initializing: "初始化中…",
          loadingContext: "載入患者背景資料中…",
          analyzingCompliance: "分析符合度中…",
          pending: "待處理…",
        },
        alignmentScore: "符合度：{score} / 100",
      },
      selection: {
        step1Title: "步驟 1：選擇指南",
        step1Description: "選擇一條 NCCN 臨床指南，用來分析您的治療計畫。",
        getSuggestions: "取得 AI 推薦",
        getSuggestionsLoading: "正在取得 AI 推薦…",
        dividerLabel: "或",
        browseAllLabelTemplate: "瀏覽全部指南（{count}）",
        previousAnalysesTitle: "歷史分析",
        previousAnalysesAnalyzedTemplate: "分析時間 {time}",
        selectedGuidelineTitle: "已選擇的指南",
        changeButtonLabel: "變更",
        analysisReportTitle: "分析報告",
        step2DescriptionTemplate:
          "將您的治療計畫與 NCCN {guideline} 指南進行對照分析。",
        runAnalysis: "▶ 執行分析",
        runAnalysisLoading: "正在啟動分析…",
        dialog: {
          title: "AI 推薦的指南",
          description: "根據您的醫療文件與健康概況",
          analyzing: "正在分析您的健康資料…",
          errorHint: "請先上傳醫療文件，或等待處理完成後再試一次。",
          confidenceLabel: "信心指數：",
          select: "選擇",
          cancel: "取消",
          browseAll: "瀏覽全部指南",
          emptyLoading: "正在產生 AI 推薦…",
          emptyNoSuggestions: "目前沒有可用推薦。請先上傳醫療文件。",
          paymentRequiredToast: "請加值點數以繼續使用 AI 推薦。",
          paymentRequiredMessage: "您需要點數才能獲得 AI 推薦。",
          snapshotMissingError:
            "我們尚未找到任何已處理的文件。請上傳醫療記錄並等待處理完成。",
          genericError: "無法取得 AI 建議。請再試一次。",
        },
        toasts: {
          guidelineSelectedTemplate: "已選擇：{guideline}",
        },
        languageMismatch: {
          title: "先前分析語言已不再與您的帳戶語言一致",
          description:
            "帳戶語言是唯一可信來源。部分舊的指南分析/任務是以其他語言產生，因此這裡會隱藏。",
          regenerateButton: "以帳戶語言重新產生",
          selectHint:
            "請先選擇一個指南，再執行新的分析，以目前帳戶語言更新結果。",
        },
        creditsRequired: {
          title: "需要點數",
          descriptionTemplate:
            "您的點數不足以執行此分析。每次分析需要 {credits} 點數。",
          button: "購買點數",
        },
        allGuidelines: {
          title: "所有 NCCN 指南",
          description: "選擇最符合您狀況的指南",
        },
      },
      analysis: {
        inProgressTitle: "分析進行中",
        inProgressDescriptionFallback: "正在處理您的指南分析結果…",
        reportTitle: "360 度策略報告",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "非醫療建議",
          disclaimerDescription:
            "僅供參考。若記錄缺失可能不完整，且無法取代醫療照護。",
          summaryTitle: "這份報告在說什麼",
          summaryDescription: "根據您上傳的記錄所提供的簡要概覽。",
          nextStepsTitle: "接下來做什麼",
          nextStepsDescription: "提供數個討論要點，協助您準備下次就診。",
          nextStepsBringToVisit: "下次就診時帶上這份內容，並與醫師一起檢視。",
          nextStepsUseQuestions: "使用下方的問題引導對話。",
          missingInfoTitle: "可能重要的缺失資訊",
          missingInfoNone: "本報告未標記缺失的檢查。",
          openClinicalDetails: "開啟臨床細節",
          showClinicalDetails: "顯示臨床細節",
          hideClinicalDetails: "隱藏臨床細節",
          clinicalDetailsTitle: "臨床細節（可選）",
          clinicalDetailsDescription: "可與照護團隊一起檢視的詳細章節。",
          questionsTitle: "要問醫師的問題",
          questionsDescription: "從本報告整理出的重點問題。",
          questionsEmpty:
            "未生成具體問題。請新增更多記錄後再試，或詢問醫師接下來該聚焦什麼。",
          viewAllQuestions: "查看所有問題",
        },
        toasts: {
          copied: "報告已複製到剪貼簿。",
          copyFailed: "無法複製報告。",
        },
        actions: {
          copyFullReport: "複製完整報告",
          printReport: "列印報告",
        },
        rerunButton: "🔄 重新執行分析",
        tabs: {
          overview: "總覽",
          diagnosis: "診斷",
          treatment: "治療",
          toxicity: "安全性",
          holistic: "生活型態",
          questions: "問題",
        },
        legacyBannerTitle: "偵測到舊版分析格式",
        legacyBannerDescription:
          "此分析是以較舊的格式建立的。請點擊上方「重新執行分析」，產生一份完整的 360 度策略報告，內容包含診斷、治療、安全性等詳細段落。",
        legacyBannerUpgradeButton: "升級為完整報告",
      },
      progress: {
        title: "指南分析",
        stageLabel: "階段進度",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "分析進度",
        estimatedTime: "通常需要 30-60 秒。",
        takingLonger: "處理時間較長，請稍候…",
        canLeave: "仍在處理中。您可以安全離開此頁面。",
        retryAttemptTemplate: "重試第 {current} 次，共 {max} 次",
        stages: {
          queued: {
            title: "已排入佇列",
            description: "您的分析即將開始…",
          },
          preparing: {
            title: "準備中",
            description: "正在載入患者背景與醫療記錄…",
          },
          analyzing: {
            title: "分析中",
            description: "正在比對照護計畫與 NCCN 指南…",
          },
          completed: {
            title: "完成",
            description: "您的 360 度策略報告已準備就緒。",
          },
          failed: {
            title: "失敗",
            description: "無法完成分析。請重試。",
          },
        },
        errors: {
          generic: "分析失敗。請重試，若問題持續請聯絡支援。",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "第二診療意見",
      metaTitle: "獨立第二診療意見",
      title: "獨立第二診療意見",
      description: "結合近期研究結果，評估病歷中記錄的診斷與治療計畫。",
      studyEvidenceUnavailable:
        "無法核實近期研究。本次評估僅依據已上傳的病歷。",
      languageMismatch: {
        title: "先前分析語言已不再與您的帳戶語言一致",
        description: "此處不顯示以其他語言產生的既往第二意見。",
        regenerateButton: "前往指南頁重新產生",
      },
      printHeader: {
        title: "Polaris 第二意見報告",
        subtitle: "診斷與治療計畫的獨立 AI 審查",
      },
      reportActions: {
        copyFullReport: "複製完整報告",
        printReport: "列印報告",
      },
      emptyTitle: "尚未產生指南分析",
      emptyDescription: "請先執行一次指南分析以解鎖第二診療意見功能。",
      section: {
        latestAnalysisTemplate: "最近一次分析 {time}",
        generatedTemplate: "生成於 {time}",
        unknownTime: "未知",
        carePlanLabel: "您的照護計畫",
        currentPlanDescription:
          "我們會自動使用您最新的照護背景資訊——無需選擇指南。",
        latestRecordsTitle: "使用您最新的病歷記錄——無需事先分析。",
        latestRecordsSubtitle: "自動連結至您最新的病歷記錄。",
        viewDefaultQuestions: "查看預設問題",
        cardTitle: "獨立第二診療意見",
        noReportData: "報告資料無法使用。",
        inProgressTitle: "第二診療意見建立中",
        inProgressDescriptionFallback: "正在處理您的第二診療意見…",
        summaryHeading: "指南摘要",
        defaultQuestionsHeading: "預設臨床問題",
        defaultQuestionsIntro: "我們的完整第二診療意見會自動涵蓋以下幾點：",
        defaultQuestionsItems: {
          diagnostic: {
            title: "診斷確定性：",
            description: "目前的診斷流程是否仍有缺漏？是否需要考慮額外檢查？",
          },
          treatment: {
            title: "治療方案一致性：",
            description: "目前的治療方案是否符合最新 NCCN 指南與臨床證據？",
          },
          alternatives: {
            title: "替代治療選項：",
            description: "是否存在其他指南建議的治療，或值得考慮的臨床試驗？",
          },
          biomarkers: {
            title: "基於生物標記的機會：",
            description:
              "根據現有的生物標記，是否有需要考慮的標靶治療或精準醫療方案？",
          },
          gaps: {
            title: "關鍵缺口：",
            description:
              "接下來最重要的步驟是什麼？還有哪些關鍵資訊缺口需要補強？",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "非醫療建議",
        disclaimerDescription:
          "僅供參考。若記錄缺失可能不完整，且無法取代醫療照護。",
        summaryTitle: "這份報告在說什麼",
        summaryDescription: "根據您的記錄所提供的簡要概覽。",
        keyTakeawaysTitle: "重點",
        nextStepsTitle: "接下來做什麼",
        nextStepsDescription: "一些建議的下一步，可與醫師一起檢視。",
        actionsEmpty: "本報告未列出具體的下一步。",
        viewActionPlan: "查看完整行動計畫",
        questionsTitle: "要問醫師的問題",
        questionsDescription: "從本報告整理出的重點問題。",
        questionsEmpty:
          "未生成具體問題。請新增更多記錄後再試，或詢問醫師接下來該聚焦什麼。",
        viewAllQuestions: "查看所有問題",
        showClinicalDetails: "顯示臨床細節",
        hideClinicalDetails: "隱藏臨床細節",
        clinicalDetailsTitle: "臨床細節（可選）",
        clinicalDetailsDescription: "可與照護團隊一起檢視的詳細章節。",
      },
      tabs: {
        overview: "總覽",
        diagnosis: "診斷",
        treatment: "治療",
        critical: "關鍵",
        actions: "行動",
        candid: "坦誠意見",
      },
      report: {
        fallback: {
          executiveSummary:
            "此第二意見無法載入完整細節。如需更新的洞見，請重新執行分析。",
          diagnosticCertaintyExplanation:
            "本報告中缺少關於診斷確定性的詳細資訊。",
          diagnosticQuality: "未提供診斷品質說明。",
          treatmentAssessment: "本報告中缺少治療評估的詳細資訊。",
          alignmentWithStandards: "未提供與標準的一致性說明。",
          candidAssessment: "未提供坦率評估。",
        },
        badges: {
          severity: {
            critical: "緊急",
            high: "高",
            moderate: "中",
          },
          priority: {
            critical: "極重要",
            important: "重要",
            helpful: "有幫助",
          },
          urgency: {
            immediate: "立即",
            high: "高",
            moderate: "中",
            routine: "常規",
          },
          confidence: {
            high: "高可信度",
            moderate: "中等可信度",
            low: "低可信度",
          },
        },
        likelihood: {
          unknown: "未知",
        },
        executiveSummary: {
          headerTitle: "獨立第二診療意見",
          labels: {
            overallConfidence: "總體可信度：",
            diagnosticCertainty: "診斷確定性：",
          },
          sections: {
            executiveSummaryTitle: "執行摘要",
            keyTakeawaysTitle: "關鍵要點",
            reportContainsTitle: "本報告包含內容",
            diagnosticReviewTitle: "診斷評估",
            treatmentOptionsTitle: "治療方案",
            criticalIssuesTitle: "關鍵問題",
            actionableGuidanceTitle: "行動建議",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} 個鑑別診斷，{tests} 項建議檢查",
            treatmentTemplate:
              "{alternatives} 種替代療法，{trials} 項臨床試驗配對",
            criticalTemplate: "發現 {redFlags} 個紅旗指標，{gaps} 處照護缺口",
            actionableTemplate:
              "{questions} 個待諮詢問題，{actions} 項患者行動",
          },
          disclaimer: {
            title: "📋 這是一份獨立的第二診療意見",
            description:
              "本分析為您的情況提供全新且獨立的臨床視角，旨在協助您向腫瘤科團隊提出更好的問題並做出更明智的決定。在更改治療方案前，請務必與您的醫師討論本報告的內容。",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "高確定性",
            moderate: "中等確定性",
            needsVerification: "需要核實",
            unavailable: "評估不可用",
          },
          titles: {
            certaintyAssessment: "診斷確定性評估",
            differentialDiagnoses: "鑑別診斷",
            recommendedTests: "建議補充檢查",
            summary: "診斷評估摘要",
          },
          labels: {
            assessment: "評估：",
            confidence: "信心水準：",
            explanation: "解釋：",
            diagnosticDataQuality: "診斷資料品質：",
          },
          differentialDiagnoses: {
            calloutTitle: "瞭解鑑別診斷：",
            calloutDescription:
              "這些是可能解釋您症狀或檢查發現的其他潛在病況。可能性表示根據現有資料，每種替代診斷的機率。如果您有疑慮，請與您的腫瘤科醫師討論這些內容。",
            empty: "未發現替代診斷",
            columns: {
              condition: "病況",
              clinicalReasoning: "臨床推理",
            },
          },
          recommendedTests: {
            calloutTitle: "為什麼補充檢查很重要：",
            calloutDescription:
              "這些檢查可以提供額外的診斷確定性，指導治療選擇，或排除其他診斷。檢查按緊急程度排序。請與您的腫瘤科醫師討論哪些檢查適合您的情況。",
            empty: "目前沒有建議的補充檢查",
            columns: {
              test: "檢查項目",
              whyItHelps: "幫助原因",
            },
          },
          summary: {
            goodTitle: "✓ 診斷基礎紮實",
            goodDescription:
              "根據現有數據，診斷似乎已明確建立，確定性高。未發現顯著的替代診斷或額外的檢查缺口。",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "當前治療方案評估",
            alternativeOptions: "替代治療選項",
            clinicalTrials: "臨床試驗機會",
            emergingTherapies: "新興療法",
            summary: "治療評估摘要",
          },
          labels: {
            assessment: "評估：",
            alignmentWithStandards: "符合標準程度：",
            evidence: "證據：",
            rationale: "依據：",
            tradeoffs: "權衡：",
            relevantBiomarkers: "相關生物標記：",
            searchKeywords: "ClinicalTrials.gov 搜尋關鍵字：",
          },
          alternativeOptions: {
            calloutTitle: "瞭解治療替代方案：",
            calloutDescription:
              "這些是根據您的具體情況值得考慮的實證治療選項。每個選項都包含證據等級（支持資料的強度）以及適用的 NCCN 類別。請與您的腫瘤科醫師討論這些替代方案，以瞭解哪些可能適合您。",
          },
          clinicalTrials: {
            calloutTitle: "如何尋找相關試驗：",
            calloutBeforeLink: "使用提供的關鍵字在 ",
            calloutAfterLink:
              "上搜尋，或與您的腫瘤科醫師討論符合您生物標記特徵的試驗。臨床試驗可以提供獲得尚未廣泛應用的尖端治療機會。",
          },
          emergingTherapies: {
            calloutTitle: "關於新興療法：",
            calloutDescription:
              "這些是目前正在研發中、對您的病情具有潛力的新型療法。雖然尚未成為標準照護，但可能透過臨床試驗或恩慈使用計畫取得。請與您的腫瘤科醫師討論這些療法是否適合您的情況。",
          },
          summary: {
            goodTitle: "✓ 當前方案似乎是最佳的",
            goodDescription:
              "根據現有證據和您的具體情況，未發現能夠明顯優於當前方案的顯著替代治療選項或臨床試驗機會。這顯示目前的治療計畫與最佳實務指引高度一致。",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "已複製到剪貼簿",
            questionCopiedDescription: "問題已複製",
            allCopiedDescription: "所有問題已複製",
          },
          clipboard: {
            headerTitle: "向我的腫瘤科醫師諮詢的問題（源自第二意見報告）",
            contextLabel: "背景：",
            priorityLabels: {
              critical: "【關鍵】",
              important: "【重要】",
              helpful: "【有幫助】",
            },
          },
          questions: {
            title: "給您的腫瘤科醫師的問題",
            calloutTitle: "如何使用這些問題：",
            calloutDescription:
              "這些問題是根據您的具體情況量身打造，並依臨床重要性排序。關鍵問題可能會立即影響治療決策，重要問題有助於釐清策略，有幫助的問題則能增進理解。您可以複製個別問題或完整清單，以供下次就診時使用。",
            copyAll: "複製所有問題",
            whyThisMatters: "重要性說明：",
            copyQuestion: "複製問題",
          },
          patientActions: {
            title: "建議的患者行動",
            calloutTitle: "採取行動：",
            calloutDescription:
              "這些是您可以採取以最佳化照護的具體步驟。行動依緊急程度排序（立即 = 數天內，高 = 1-2 週內，中 = 下次就診，常規 = 長期）。完成每項行動後請勾選。",
          },
          prep: {
            title: "為下次就診做準備",
            tipsTitle: "高效討論技巧：",
            items: {
              shareTitle: "分享報告：",
              shareDescription:
                "在就診前或就診期間，向您的腫瘤科醫師提供本報告的副本（或數位版）。",
              startTitle: "從關鍵問題開始：",
              startDescription: "優先處理高優先級的問題，以防時間不夠。",
              notesTitle: "做筆記：",
              notesDescription:
                "記下（或在允許的情況下錄音）醫生的回答，以便日後查閱。",
              clarifyTitle: "尋求澄清：",
              clarifyDescription:
                "如果回答不清楚，請醫生用更簡單的術語解釋或提供額外資源。",
              timeTitle: "預留決定時間：",
              timeDescription:
                "如果討論了重大的治療變更，可以要求時間思考或徵求其他意見。",
            },
          },
          whyLabel: "原因：",
        },
        criticalIssues: {
          noIssues: {
            title: "照護評估",
            goodTitle: "✓ 未發現關鍵問題",
            goodDescription:
              "在當前的照護方案中未發現顯著的警訊或關鍵缺口。這顯示根據現有資訊，照護管理十分妥當。",
          },
          redFlags: {
            title: "紅旗指標",
            calloutTitle: "瞭解紅旗指標：",
            calloutDescription:
              "這些是需要立即關注的令人擔憂的情況或問題。紅旗指標按嚴重程度（緊急 → 高 → 中）排序。請儘快與您的腫瘤科醫師討論這些發現。",
          },
          gaps: {
            title: "照護缺口",
            calloutTitle: "關於照護缺口：",
            calloutDescription:
              "根據現有資訊，這些似乎是標準照護中缺失或不完整的要素。缺口依緊急程度（立即 → 高 → 中 → 常規）排序。解決這些缺口可能有助於改善預後或照護品質。",
            potentialImpactLabel: "潛在影響：",
          },
          guidance: {
            title: "如何處理這些問題",
            recommendedNextSteps: "建議的下一步操作：",
            steps: {
              reviewTitle: "與您的腫瘤科醫師共同檢視：",
              reviewDescription:
                "與您的照護團隊分享此第二意見報告。請他們討論並處理所指出的每項警訊與缺口。",
              prioritizeTitle: "按嚴重程度/緊急程度排序：",
              prioritizeDescription:
                "首先關注緊急/立即的問題，然後逐步處理高優先級項目。",
              documentTitle: "記錄回答：",
              documentDescription:
                "記錄醫師如何處理每項疑慮。如果解釋不夠清楚，請請求進一步說明。",
              considerTitle: "考慮尋求實體第二醫療意見：",
              considerDescription:
                "如果您對問題的處理方式仍有疑慮，可以考慮親自諮詢另一位腫瘤科醫師。",
            },
          },
        },
        candidAssessment: {
          title: "坦誠評估",
          calloutTitle: "本節提供的內容：",
          calloutDescription:
            "這是一份直接且坦誠的評估，如同提供此第二意見的腫瘤科醫師向家人說明一般。它將所有發現彙整為實用且明確的指引，涵蓋當前方案的優勢與需要關注的疑慮。",
          quickReference: {
            title: "快速參考：重點關注何處",
            items: {
              onlyOne: {
                title: "如果您只有時間閱讀一個章節：",
                prefix: "從",
                suffix: "分頁開始，以識別任何需要立即關注的警訊或缺口。",
              },
              doctorVisit: {
                title: "如果您正在為就診做準備：",
                prefix: "關注",
                suffix:
                  "分頁，其中包含依優先順序排列的問題，並提供複製到剪貼簿功能以方便準備。",
              },
              treatmentOptions: {
                title: "如果您想探索治療方案：",
                prefix: "查看",
                suffix:
                  "分頁，瞭解與您的病情相關的實證替代方案、臨床試驗和新興療法。",
              },
              diagnosisConcerns: {
                title: "如果您對診斷有疑慮：",
                prefix: "查看",
                suffix:
                  "分頁，以查看診斷確定性評估、鑑別診斷和建議的進一步檢查。",
              },
            },
          },
          reminders: {
            title: "重要提示",
            disclaimerTitle: "這是第二診療意見，而非替代您的照護團隊",
            disclaimerDescription:
              "本分析基於現有病歷文件與標準臨床指引。您的腫瘤科醫師掌握更多關於您病情的背景資訊（體能狀態、共病症、個人偏好、就醫後勤等實際考量），這些都會影響治療決策。請將本報告作為討論工具，而非確定的醫療建議。",
            nextSteps: "下一步：",
            items: {
              share: "與您的腫瘤科醫師和照護團隊分享此報告",
              discuss: "討論本評估與您當前計劃之間的任何差異",
              ask: "請醫師針對發現的具體疑慮或缺口進行說明與處理",
              consider:
                "如果您仍有疑慮，請考慮親自向另一位腫瘤科醫師尋求第二意見",
              remember: "請記住：瞭解您的治療方案並提出問題是您的權利",
            },
          },
        },
      },
      credits: {
        reserveError: "請加值點數以繼續。我們無法為此請求預留點數。",
        creditsRequiredTitle: "需要點數",
        notEnoughCredits: "點數不足。每次分析需要 {credits} 點。",
        couldNotReserve: "我們無法為此請求預留點數。請加值點數後再試一次。",
        availableBalance: "可用點數：{balance} 點{s}",
        freeTrialRemaining:
          "剩餘 {remaining} 個免費點數{s_runs}（{total} 個免費試用點數{s_credits}）",
        purchaseButton: "購買點數",
      },
      form: {
        summaryToggleLabel: "新增想特別聚焦的問題（選填）",
        questionLabel: "您的具體問題",
        counterTemplate: "{count} / 500 個字元",
        placeholder:
          "例如：根據最近的影像檢查結果，我們是否應考慮改用合併治療？",
        helper: "此問題會在上述預設臨床問題之外一併處理。",
        refreshingHelper: "正在更新您的第二診療意見——通常約 2–5 分鐘。",
        submitLabel: "申請第二診療意見",
        submitQueuedLabel: "已加入佇列",
        queuedHelper: "報告準備完成後我們會通知您（通常約 2–5 分鐘）。",
      },
      list: {
        noOpinionYet: "尚未產生第二意見。",
      },
      toasts: {
        queuedTitle: "已送出第二診療意見申請",
        queuedDescriptionTemplate: "{guideline} 將在幾分鐘內更新結果。",
        errorTitle: "無法將第二診療意見請求加入佇列",
        alreadyLatest: "最新的報告已經符合目前的輸入內容。",
        paymentRequired: "請加值點數以申請第二診療意見。",
        copied: "報告已複製到剪貼簿。",
        copyFailed: "無法複製報告。",
      },
      statuses: {
        queued: "已加入佇列",
        processing: "處理中",
        completed: "已完成",
        failed: "失敗",
        unknown: "未知",
      },
      errors: {
        unknownIntent: "請求無效。",
        missingGuideline: "請先確認病歷中的原發腫瘤類型，再申請第二意見。",
        serverConfiguration: "伺服器設定錯誤，請稍後再試。",
        unexpected: "發生錯誤，請稍後再試。",
      },
      jobs: {
        title: "近期第二意見任務",
        description: "最近 10 筆請求的處理紀錄",
        columns: {
          guideline: "指南",
          status: "狀態",
          attempts: "嘗試次數",
          queued: "排入佇列時間",
          completed: "完成時間",
          error: "錯誤",
        },
      },
      progress: {
        title: "第二診療意見分析",
        stageLabel: "階段進度",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "第二意見分析進度",
        estimatedTime: "通常需要 1-2 分鐘。",
        takingLonger: "耗時比預期長。請稍候…",
        canLeave: "仍在處理中。您可以安全地離開此頁面。",
        retryAttemptTemplate: "重試 {current} / {max}",
        unknownGuideline: "指引解讀分析",
        stages: {
          queued: {
            title: "排隊中",
            description: "您的第二意見分析即將開始…",
          },
          loadingAnalysis: {
            title: "載入分析",
            description: "正在載入指引解讀分析與病患背景資訊…",
          },
          generatingOpinion: {
            title: "產生第二意見",
            description: "正在分析治療計畫並產生獨立的臨床評估…",
          },
          completed: {
            title: "完成",
            description: "您的第二意見報告已準備就緒。",
          },
          failed: {
            title: "失敗",
            description: "無法完成分析。請重試。",
          },
        },
        errors: {
          generic: "分析失敗。請重試，或若問題持續，請聯絡支援。",
        },
      },
    },
    marketplace: {
      breadcrumb: "研發貢獻",
      pageTitle: "研發貢獻",
      pageDescriptionTemplate:
        "{name}，依您自己的條件為經核准的研究做出貢獻。按各專案選擇同意、隨時撤銷，並在一處集中追蹤報酬。",
      nameFallback: "病患",
      summaryCards: {
        earnings: {
          title: "總收益",
          helper: "來自所有專案中已對帳且由合作夥伴資助之發放款項的總報酬。",
        },
        consents: {
          title: "有效同意書",
          valueTemplate: "{active} / {total}",
          helper: "追蹤有多少專案可以接收您的去識別化資料。",
          activeLabel: "生效中",
        },
        privacy: {
          title: "隱私保護",
          helper:
            "您可透過逐項專案選擇性同意、撤銷控制項和匯出紀錄掌控資料。在隱私驗證獲准前，資料發布維持停用。",
          bullets: {
            encrypt: "匯出檔案皆經過加密，並附有具時效性的下載連結。",
            audit: "每個專案的同意、付款與匯出紀錄均會記錄留存。",
            revoke: "撤銷同意將立即停止未來的資料分享。",
          },
        },
      },
      empty: {
        title: "暫無可參與的研究專案",
        description:
          "當 Polaris 擁有足夠的結構化資料來進行配對時，您將在此處看到符合資格的研究專案。",
        cta: "查看文件",
      },
      header: {
        matches: "{count} 個有效配對",
      },
      safety: {
        title: "三步驟安全機制",
        bullets: {
          consent: "每次分享皆由選擇性同意機制掌控。",
          payout: "每次匯出均享有透明且由合作夥伴資助的報酬。",
          exports: "完整的匯出歷史與審計軌跡。",
        },
      },
      protection: {
        title: "我們如何保護您的資料",
        description:
          "每個專案都會預先公布贊助機構與報酬條款。您可以立即撤銷同意，並隨時查看每個專案的匯出紀錄與付款狀態。",
        rules: {
          title: "計畫規則",
          items: {
            rndOnly: "僅限經核准的研發用途，絕不用於行銷。",
            internalTraining:
              "不進行第三方 AI 訓練。允許 Polaris 內部模型訓練。",
            compensation: "報酬由贊助方按次匯出資助，並以參考編號追蹤。",
            revocation: "可隨時撤銷；撤銷後將立即取消排隊中的匯出。",
          },
        },
        badges: {
          consentLogged: "同意書已記錄",
          payoutTracked: "報酬已追蹤",
          exportAudited: "匯出已審計",
        },
        assistant: {
          button: "請 Polaris 助手審閱同意書內容",
          toastTitle: "需要協助？",
          toastDescription: "助手可以為您起草給研究協調員的問題。",
        },
      },
      cohortMatches: {
        title: "群組配對",
        description:
          "每晚自動化系統會比對群組篩選條件與您的最新紀錄。在授予同意之前，請先檢閱下方的配對結果。",
        empty: "暫無群組配對。請上傳新記錄或在下次更新後回來查看。",
        table: {
          campaign: "專案",
          reason: "原因",
          matchedAt: "配對時間",
        },
        unknownCampaign: "未知專案",
        reasonFallback: "符合群組標準",
      },
      campaigns: {
        title: "專案",
        description: "瀏覽符合資格的計畫，隨時切換同意狀態。",
        organizationFallback: "獨立研究",
        badge: {
          consented: "已同意",
          review: "審閱",
        },
        rewardLabel: "報酬 {amount}",
        descriptionFallback: "沒有提供描述。",
      },
      consent: {
        title: "同意書控制台",
        description: "授權、審閱或撤銷對選定專案的存取權限。更改將立即生效。",
        toggleLabel: "允許 Polaris 分享此專案的去識別化資料。",
        toggleHelper:
          "可隨時撤銷。撤銷後將立即停止未來匯出並取消佇列中的匯出。",
        receipt: {
          title: "同意收據",
          description:
            "為了便於稽核，Polaris 會為每次同意更新儲存加密收據雜湊（永久保留）。",
          hashLabel: "收據雜湊",
          jsonTitle: "收據 JSON",
          integrity: {
            verified: "已驗證",
            unverified: "未驗證",
          },
          readOnlyDescriptionTemplate: "{name} 的唯讀收據",
          copy: "複製雜湊",
          copied: "已複製",
          copyError: "無法複製該雜湊。請再試一次。",
          unavailable: "尚不可用",
        },
        emptyState: "選取專案以管理同意並查看報酬。",
        status: {
          pending: "待審閱",
          active: "已同意",
          revoked: "已撤銷",
        },
        revocationDialog: {
          title: "撤銷同意",
          description:
            "請告訴我們您撤銷同意的原因。為了合規，我們會將此紀錄與付款及匯出歷程一同保存。",
          reasonLabel: "撤銷原因 (選填)",
          reasonPlaceholder: "請說明撤銷同意的原因…",
          recentReferences: "近期付款參考編號",
          noReferences: "尚無付款參考編號。您仍可隨時撤銷——變更將立即生效。",
          cancel: "取消",
          submit: "確認撤銷",
          submitting: "正在撤銷…",
        },
        rewardLedger: {
          title: "報酬帳本",
          empty: "暫無報酬記錄。隨著批次對帳完成，條目將顯示在此處。",
          table: {
            amount: "金額",
            type: "類型",
            status: "狀態",
            notes: "備註",
          },
        },
        exports: {
          title: "透明度時間軸",
          empty: "尚未執行匯出。一旦資料被分享，您將看到帶有付款參考的記錄。",
          caption: "所選專案的匯出歷程",
          table: {
            exported: "已匯出",
            dataTypes: "資料類型",
            records: "記錄",
            paymentStatus: "付款狀態",
            reference: "參考編號",
            download: "下載",
          },
          actions: {
            generate: "產生匯出檔案",
            generating: "正在產生…",
            download: "下載",
            downloadAria: "下載 {format} 匯出檔",
            expired: "連結已過期",
            unavailable: "不可用",
            expiresLabel: "連結將於 {date} 到期",
          },
        },
        batches: {
          title: "付款批次",
          description:
            "款項透過 Polaris 付款佇列處理。您可以在下方查看最新的批次。",
          empty: "尚未記錄任何付款批次。",
          caption: "近期提交的研發貢獻付款批次",
          table: {
            batch: "批次",
            processor: "處理方",
            items: "項目",
            submitted: "已提交",
            status: "狀態",
          },
        },
        payoutReferences: {
          title: "近期付款參考編號",
          description: "批次對帳完成後，附有參考編號的匯出收據將顯示於此。",
          copied: "參考編號已複製至剪貼簿。",
          copiedBadge: "複製成功",
          copyLabel: "複製付款參考編號 {reference}",
          copyError: "無法複製該參考編號。請再試一次。",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "已授予同意",
          grantedDescription: "Polaris 將在下一次匯出中包含您的去識別化資料。",
          revokedTitle: "已撤銷同意",
          revokedDescription: "後續匯出將立即停止。",
          updateFailedTitle: "無法更新同意",
        },
        exports: {
          queuedTitle: "匯出已加入佇列",
          queuedDescriptionTemplate: "已將 {count} 筆資料加入匯出佇列。",
          queuedDescriptionFallback:
            "匯出工作已加入佇列。請在下方查看完成情況。",
          failedTitle: "匯出資料失敗",
          queueNotConfigured: "匯出佇列未設定。",
          releaseNotApproved:
            "研究匯出已暫停，直到獨立去識別化驗證與發布審查完成。",
          sectionRequired: "請至少選擇一個匯出區段。",
          startFailed: "無法開始匯出。請稍後再試。",
        },
      },
      apiErrors: {
        campaignNotFound: "找不到專案。",
        campaignNotAcceptingResponses: "此專案目前不接受回覆。",
        consentChangeNotConfirmed: "無法確認同意變更。",
      },
      tips: {
        title: "研發貢獻小撇步",
        description: "透過這些快速提醒保持掌控。",
        entries: {
          reviewConsent: {
            title: "審閱同意書 PDF",
            description:
              "每個專案都連結到具有法律效力的同意書文字。Polaris 會儲存每個版本以備審計。",
          },
          trackPayouts: {
            title: "追蹤報酬",
            description:
              "一旦付款工作程序將批次加入排程，待處理報酬將變更為已提交。我們會在助手主頁中通知您。",
          },
          controlExports: {
            title: "控制匯出",
            description:
              "您可以隨時下載自己的匯出歷史或撤銷分享。Polaris 會自動更新所有合作夥伴。",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "檢驗結果",
      breadcrumb: "檢驗結果",
      pageTitle: "檢驗結果",
      mobileSummary: {
        text: "透過趨勢分析與參考範圍比較，長期追蹤您的檢驗結果。",
        nextStep: "新增讀數",
      },
      pageDescription:
        "從您的病歷中擷取的檢驗數據會自動顯示於此，以便您追蹤趨勢並與參考範圍進行比較。您也可以隨時手動新增數值。",
      header: {
        showingTemplate:
          "顯示 {results} 個結果 · 共 {readings} 次讀數 · {flagged} 項異常",
        toggleAll: "顯示全部",
        toggleFlaggedOnly: "僅顯示異常值",
      },
      empty:
        "無符合此篩選條件的結果。近期文件會自動填入此表格——若您需要儘快查看，也可以手動記錄數值。",
      table: {
        test: "檢測項目",
        biomarker: "生物標記",
        trend: "趨勢",
        latestValue: "最新值",
        referenceRange: "參考範圍",
        date: "日期",
        status: "狀態",
      },
      dateUnknown: "日期未知",
      uploadedDateDetailTemplate: "上傳於 {date}",
      card: {
        readingsCount: "{count} 次讀數",
        trendAria: "{biomarker} 趨勢圖",
        viewDescriptionAria: "查看 {biomarker} 的描述",
        latestValue: "最新值",
        referenceRange: "參考範圍",
        date: "日期",
        status: "狀態",
      },
      assistantSummary: {
        emptyNoNumeric:
          "目前沒有可顯示的數值型實驗室結果趨勢。新增一筆含數字的檢驗值即可查看趨勢。",
        emptyNoReadings:
          "尚未記錄任何實驗室結果。新增第一筆檢驗值後，助理就能顯示趨勢與警示。",
        dateLabelTemplate: " 於 {date}",
        flaggedOneTemplate:
          "Polaris 已標記 1 筆實驗室結果。{biomarker} 測得 {value}{unit}{dateLabel}。",
        flaggedManyTemplate:
          "Polaris 已標記 {count} 筆實驗室結果。{biomarker} 測得 {value}{unit}{dateLabel}。",
        inRangeOneTemplate:
          "此實驗室結果目前在範圍內變化。最新 {biomarker} 記錄為 {value}{unit}{dateLabel}。",
        inRangeManyTemplate:
          "所有 {count} 筆數值型實驗室結果目前都在範圍內變化。最新 {biomarker} 記錄為 {value}{unit}{dateLabel}。",
        notAssessedOneTemplate:
          "來源未提供參考範圍，因此 Polaris 未評估 {biomarker} 是否在範圍內。最新值：{value}{unit}{dateLabel}。",
        notAssessedManyTemplate:
          "{count} 項結果的來源未提供參考範圍，因此 Polaris 未評估是否在範圍內。最新 {biomarker}：{value}{unit}{dateLabel}。",
      },
      statusLegend:
        "狀態僅將最新數值與來源記錄的參考範圍進行比較。紅色代表超出範圍或經來源標記為異常。",
      status: {
        noRange: "未設定範圍",
        noRangeHelper: "未提供參考範圍",
        notAssessed: "尚未評估",
        notAssessedHelper: "來源未提供參考範圍",
        flagged: "來源標記",
        flaggedHelper: "來源將此結果標記為異常",
        above: "高於範圍",
        aboveHelper: "目標 ≤ {max}",
        below: "低於範圍",
        belowHelper: "目標 ≥ {min}",
        within: "範圍內",
        withinHelper: "達標",
        qualitative: "定性",
        qualitativeHelper: "非數值結果",
      },
      dialog: {
        trigger: "新增讀數",
        title: "新增實驗室結果",
        description: "記錄實驗室結果，讓趨勢保持最新，並與參考範圍比較。",
        form: {
          biomarkerLabel: "檢測項目",
          biomarkerPlaceholder: "例如：血紅素或 CA 125",
          valueLabel: "數值",
          unitLabel: "單位",
          unitPlaceholder: "mg/dL",
          refMinLabel: "參考範圍 (最小值)",
          refMaxLabel: "參考範圍 (最大值)",
          optionalPlaceholder: "選填",
          observedLabel: "檢測日期",
          saveButton: "儲存讀數",
          saving: "正在儲存…",
          cancel: "取消",
        },
      },
      toasts: {
        saved: "實驗室結果已儲存。",
        saveError: "無法儲存此實驗室結果。請再試一次。",
        invalid: "請檢查標示的欄位。",
      },
      categories: {
        trendable: {
          title: "腫瘤標記與實驗室數值",
          description: "可隨時間追蹤，並與參考範圍比較的數值型指標。",
        },
        molecular: {
          title: "分子與基因檢測結果",
          description: "例如突變、融合或 IHC 標記等定性結果。",
        },
        other: {
          title: "其他生物標記",
          description: "不屬於上述類別的其他紀錄。",
        },
        needsAttention: {
          title: "需要關注",
          description: "超出參考範圍或被標記異常的實驗室結果。",
        },
        cancerBiomarkers: {
          title: "癌症生物標記",
          description:
            "腫瘤標記、分子檢測結果、IHC、MSI/MMR/TMB、PD-L1 以及生殖系或體細胞癌症檢測結果。",
        },
        treatmentMonitoring: {
          title: "治療監測",
          description:
            "血球計數、腎功能、肝功能、電解質、甲狀腺、凝血功能以及癌症照護期間常見的其他檢驗。",
        },
        otherRelevant: {
          title: "其他相關結果",
          description: "不屬於主要類別但異常或與照護相關的檢驗結果。",
        },
      },
      historyDialog: {
        titleTemplate: "{biomarker} 歷程",
        descriptionTemplate: "顯示 {count} 筆紀錄的時間序列變化",
        empty: "目前沒有可用資料",
        close: "關閉",
      },
    },
    settings: {
      menu: {
        title: "設定",
        account: "帳戶",
        credits: "點數",
        appearance: "外觀",
        language: "語言",
        connections: "連結",
        notifications: "通知",
        email: "電子郵件",
        sessions: "工作階段",
        password: "密碼",
      },
      pages: {
        account: {
          title: "帳戶",
          avatar: "頭像",
          clickToChange: "點擊頭像以更改個人照片。",
          nameEmail: "姓名與電子郵件",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "目前登入",
          signedInAs: "您目前以 {email} 身分登入",
          deleteAccount: "刪除帳戶",
          deleteDescription: "永久刪除您的帳戶。",
          deleteDialog: {
            title: "最終確認",
            descriptionTemplate:
              "此操作無法復原。為確認，請輸入電子郵件地址 {email}。",
            placeholderTemplate: "輸入 {email} 以確認",
          },
          errors: zhHantAccountErrors,
        },
        credits: {
          title: "點數",
          description: "查看點數餘額、加值，並檢視最近的使用紀錄。",
          addCredits: {
            title: "加值點數",
            description: "付款將透過 {provider} 安全處理。",
            helper: "點數不會過期，可用於 AI 驅動的分析。",
            cta: "使用 Stripe 加值",
          },
          history: {
            title: "近期交易",
            description: "最近 10 筆點數更新。",
            empty: "尚無交易紀錄。",
            headers: {
              date: "日期",
              type: "類型",
              description: "描述",
              amount: "數量",
            },
          },
        },
        appearance: {
          title: "外觀",
          description: "自訂應用程式的外觀。自動切換日/夜間主題。",
          largeText: {
            title: "大字體",
            description: "增加應用程式內的字體大小與間距。",
          },
        },
        language: {
          title: "語言",
          description: "設定 AI 生成內容及摘要的偏好語言。",
          hint: "此設定決定 AI 生成內容及摘要的語言。",
          save: "儲存偏好設定",
          saving: "儲存中…",
          toasts: {
            invalidSelection: "請選擇有效的語言。",
            updated: "語言偏好已更新。",
          },
        },
        connections: {
          title: "連結",
          description: "您可以在下方將您的帳戶連結至第三方服務。",
          status: {
            connectedOnTemplate: "連線日期：{date}",
            notConnected: "未連線",
          },
          actions: {
            connect: "連線",
            disconnect: "中斷連線",
            connecting: "連線中…",
            disconnecting: "中斷連線中…",
          },
          toasts: {
            connectFailed: "連線失敗。",
            disconnectFailed: "中斷連線失敗。",
          },
        },
        notifications: {
          title: "通知",
          description: "選擇 Polaris 該如何提醒您有關照護的更新。",
          toasts: {
            unsupportedAction: "不支援的操作",
            channelsRequired: "請至少選擇一個傳送管道。",
            updateFailed: "無法更新提醒偏好。",
            updated: "提醒偏好已更新。",
          },
          form: {
            cardTitle: "提醒偏好",
            cardDescription: "設定頻率、傳送管道與提醒時間。",
            enableLabel: "啟用提醒",
            enableDescription: "提醒包含每日文件摘要、AI 摘要與臨床試驗配對。",
            cadenceLabel: "頻率",
            sendTimeLabel: "提醒時間 (UTC)",
            timezoneLabel: "時區",
            timezoneFootnote: "所選時區將用於未來在地化顯示。",
            channelsLabel: "傳送管道",
            cadenceOptions: {
              daily: "每日",
              weekly: "每週",
              monthly: "每月",
            },
            channelNames: {
              email: "電子郵件",
              sms: "簡訊",
              push: "推播",
            },
            save: "儲存偏好",
            saving: "正在儲存…",
          },
          upcoming: {
            title: "即將到來的排程",
            description: "追蹤下次計畫傳送與近期送達的提醒。",
            nextReminder: "下次提醒",
            disabled: "目前已停用提醒。",
            recentTitle: "近期送達",
            recentEmpty: "暫無提醒送達記錄。",
            table: {
              headers: {
                scheduled: "排程",
                channel: "管道",
                status: "狀態",
                sent: "已送出",
              },
              statuses: {
                sent: "已送出",
                failed: "失敗",
                pending: "待處理",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "錯誤",
              errorDescription: "無法載入通知統計。",
              cards: {
                totalTitle: "傳送總數",
                totalSubtitle: "歷來電子郵件通知總數",
                deliveredTitle: "已送達",
                deliveredSubtitle: "{rate}% 成功率",
                failedTitle: "失敗",
                failedSubtitle: "{rate}% 失敗率",
                pendingTitle: "待處理",
                pendingSubtitle: "等待傳送",
              },
              activity: {
                title: "近期活動",
                description: "過去 7 天的電子郵件通知活動",
                legendDaily: "每日活動",
                legendSent: "已傳送",
                legendFailed: "失敗",
                emptyTitle: "暫無活動",
                emptySubtitle: "您的通知活動將顯示在此處",
              },
              quick: {
                title: "效能指標",
                description: "電子郵件傳送效能指標",
                successRate: "送達成功率",
                avgDaily: "每日平均電子郵件數",
                perDaySuffix: "/天",
                systemHealth: "系統健康",
                healthGood: "良好",
                healthNeedsAttention: "需要關注",
              },
            },
            history: {
              errorTitle: "錯誤",
              errorDescription: "無法載入通知歷史。",
              headerTitle: "電子郵件紀錄",
              headerDescription: "查看您的電子郵件通知歷程與傳送狀態",
              totalTemplate: "共 {count} 則通知",
              searchPlaceholder: "搜尋通知…",
              statusPlaceholder: "按狀態篩選",
              filterAll: "全部狀態",
              filterSent: "已傳送",
              filterFailed: "失敗",
              filterPending: "待處理",
              filterCancelled: "已取消",
              emptyTitle: "未找到通知",
              emptyAdjustFilters: "試著調整篩選條件",
              emptyWillAppear: "電子郵件通知傳送後，將會顯示於此",
              loadMore: "載入更多（即將推出）",
              item: {
                toPrefix: "收件人：",
                sentTemplate: "傳送於 {date}",
                createdTemplate: "建立於 {date}",
                showMore: "展開",
                showLess: "收起",
                idLabel: "通知 ID：",
                errorLabel: "錯誤：",
                templateLabel: "範本：",
              },
            },
          },
        },
        email: {
          title: "電子郵件通知",
          description: "管理您的電子郵件通知偏好與訂閱。",
          cardTitle: "電子郵件設定",
          cardDescription: "設定接收電子郵件通知的方式與時間。",
          save: "儲存偏好",
          saving: "正在儲存…",
          unsavedChanges: "您有未儲存的變更",
          toasts: {
            saveSuccess: "通知偏好已成功更新。",
            saveError: "更新偏好失敗。",
          },
          enableLabel: "啟用電子郵件通知",
          enableDescription: "接收來自 Polaris 的電子郵件通知",
          enableDescriptionTemplate: "在 {email} 接收電子郵件通知",
          frequencyLabel: "通知頻率",
          frequencyHelp: "選擇您希望收到通知的頻率",
          digestTimeLabel: "摘要時間",
          digestTimeHelp: "您希望在什麼時間收到摘要？",
          categoriesLabel: "通知類別",
          categoriesDescription: "選擇您希望接收的通知類型。",
          testEmail: {
            button: "測試郵件",
            sendingLabel: "傳送中…",
            firstNameFallback: "測試使用者",
            successToast: "測試郵件已成功傳送。",
            errorToast: "傳送測試郵件失敗。",
          },
          frequencyOptions: {
            instant: "即時",
            daily: "每日",
            weekly: "每週",
            never: "從不",
          },
          categories: {
            appointments: {
              name: "預約",
              description: "接收即將到來的預約通知",
            },
            documents: {
              name: "文件",
              description: "當有新文件上傳時接收通知",
            },
            messages: {
              name: "訊息",
              description: "來自您的照護團隊的新訊息通知",
            },
            biomarkers: {
              name: "生物標記",
              description: "生物標記結果與警示的通知",
            },
            tasks: {
              name: "任務與提醒",
              description: "任務與截止日期的提醒",
            },
            system: {
              name: "系統通知",
              description: "重要系統更新與帳戶通知",
            },
            marketing: {
              name: "行銷與更新",
              description: "產品更新、小撇步與電子報",
            },
          },
        },
        password: {
          title: "密碼",
          changeTitle: "更改您的密碼",
          changeDescription:
            "如果您已設定密碼，可以在此更新。如果您忘記密碼，請在下方重置。",
          resetTitle: "重置您的密碼",
          resetDescription:
            "如果您忘記密碼，可以在此重置。或者，如果您是透過 Github / Google 等方式註冊，也可以在此設定密碼。",
          resetCta: "重置密碼 ↗",
          dialog: {
            trigger: "變更密碼",
            title: "變更密碼",
            description: "在此變更您的密碼。您可以更改密碼並設定新密碼。",
            fields: {
              currentPassword: "目前密碼",
              newPassword: "新密碼",
              confirmNewPassword: "確認新密碼",
            },
            actions: {
              save: "儲存變更",
              saving: "儲存中…",
            },
            toasts: {
              success: "密碼已成功變更！其他工作階段已撤銷。",
              error: "發生了意外錯誤。",
            },
          },
        },
        sessions: {
          title: "工作階段",
          description:
            "如有必要，您可以登出所有其他瀏覽器工作階段。下方列出了您近期的一些工作階段，但此清單可能不完整。如果您認為您的帳戶已遭入侵，您也應該更新密碼。",
          errorLoading: "載入工作階段時發生錯誤。",
          refresh: "重新整理",
          empty: "找不到工作階段。",
          toastSuccess: "已成功登出其他工作階段。",
          toastError: "發生未預期的錯誤。",
          revoke: {
            trigger: "登出其他工作階段",
            title: "確定要繼續嗎？",
            description:
              "確定要登出其他工作階段嗎？此操作會登出除了目前工作階段以外的所有工作階段。",
            cancel: "取消",
            confirm: "登出",
            confirming: "登出中…",
          },
          labels: {
            currentDevice: "目前裝置",
            ipAddress: "IP 位址：{address}",
            unknownIp: "未知 IP",
            unknownSystem: "未知系統",
            unknownBrowser: "未知瀏覽器",
            lastActive: "最後活躍時間：{timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "新增任務",
        addTaskDisabled: "只有管理者可以新增任務。",
        adding: "新增中…",
        add: "新增任務",
        addPlaceholder: "新增到 {column}",
        viewDetails: "查看詳情",
        moveUp: "上移",
        moveDown: "下移",
        toPreviousColumn: "移至上一欄",
        toNextColumn: "移至下一欄",
        dragHandleDescription: "拖曳把手",
        caregiver: "照顧者",
        unassigned: "未分配",
        noDueDate: "無截止日期",
        due: "到期 {date}",
        empty: {
          manage: "尚無任務。新增一個以讓工作更清晰。",
          view: "此泳道尚無任務。",
        },
        reorderAriaLabel: "重新排序任務 {title}",
        normal: "普通",
        priority: {
          low: "低",
          normal: "普通",
          high: "高",
          urgent: "緊急",
        },
        keyboardInstructions: {
          grab: "將焦點放在拖曳把手上並按 Enter 或 Space 以抓取任務，然後使用方向鍵移動。按 Escape 取消。",
          grabbed:
            "已抓取任務。使用方向鍵在欄內或跨欄移動。按 Enter 放下或按 Escape 取消。",
        },
        form: {
          title: "任務詳情",
          currentlyIn: "目前位於 {column}",
          titleLabel: "標題",
          priorityLabel: "優先權",
          dueDateLabel: "到期日",
          descriptionLabel: "描述",
          selectPriorityPlaceholder: "選擇優先權",
          saveChanges: "儲存變更",
          saving: "儲存中…",
          saveDueDate: "儲存到期日",
          savingDueDate: "儲存中…",
          clearDueDate: "清除日期",
          descriptionPlaceholder: "補充更多背景或下一步行動。",
        },
        lanes: {
          tasks: "任務",
          todo: "待辦",
          inProgress: "進行中",
          review: "審核",
          done: "完成",
          notSet: "未設定",
        },
        laneDescriptions: {
          todo: "新的或未指派的支援工作。",
          inProgress: "照護團隊成員正在積極處理這些任務。",
          done: "最近完成的工作與後續追蹤。",
        },
        summary: {
          lane: "泳道",
          assignee: "負責人",
          dueDate: "到期日",
          priority: "優先權",
          notSet: "未設定",
        },
        activity: {
          title: "活動紀錄",
          loading: "載入活動中…",
          empty: "尚無活動紀錄。",
        },
        assignSelf: "指派給我",
        clearAssignee: "清除指派",
        readOnly: {
          titleLabel: "標題",
          descriptionLabel: "描述",
          noDetails: "尚無更多細節。",
          notice: "您可以查看此任務，但只有具有管理權限的照護者可以編輯。",
        },
        errors: {
          "patient-id-required": "病患 ID 為必填。",
          "permission-denied": "您沒有管理任務的權限。",
          "title-required": "任務標題為必填。",
          "invalid-column": "無效的欄位。",
          "invalid-due-date": "無效的到期日。",
          "invalid-assignment": "無效的指派變更。",
          "task-id-required": "任務 ID 為必填。",
          "invalid-description": "無效的描述。",
          "invalid-priority": "無效的優先權。",
          "no-changes": "未提交任何變更。",
          "unsupported-action": "不支援的操作。",
        },
        relativeFallback: "即將",
      },
    },
  },
};
