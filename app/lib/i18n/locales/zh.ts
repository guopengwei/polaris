import { documentExclusionCopy } from "../document-exclusion-copy";
import { operationsCopy } from "../operations-copy";
import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { zhAccountErrors, zhAttention, zhUserNav } from "../workspace-copy/zh";
import { mtbResultCopy } from "./mtb-result/zh";

export const zh: TranslationDictionary = {
  attention: zhAttention,
  languageName: "简体中文",
  common: {
    home: "首页",
    accessibility: {
      skipToMainContent: "跳到主要内容",
    },
    aiFallbacks: {
      guidelineKeywordOverlap: "基于患者摘要关键词重叠的备选建议。",
      guidelineRelevanceUnknown: "无法根据患者摘要确定相关性。",
      manualReviewRequired: "需要人工审核。",
      manualReviewRequiredTemplate: "需要人工审核：{reasons}",
      eligibilityUnavailable: "无法自动评估资格。",
      rationaleUnavailable: "未提供理由。",
      trialSiteVerificationTemplate: "试验中心必须核实：{criterion}",
    },
    labels: {
      patient: "患者",
      you: "您",
      features: "功能",
      security: "安全",
    },
    reports: {
      tagline: "保密 • AI 生成 • 非医疗建议",
      anonymousPatient: "匿名",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "患者",
        generated: "生成时间",
        reference: "参考",
        guideline: "指南",
        language: "语言",
        model: "模型",
        citations: "引用",
        trials: "临床试验",
        status: "状态",
        agent: "智能体",
        assessment: "评估",
        complianceScore: "合规评分",
        overallConfidence: "总体置信度",
      },
      markdown: {
        disclaimer:
          "**免责声明：** 本报告由 Polaris AI 生成，仅供信息参考，不构成医疗建议、诊断或治疗。请务必咨询合格的医疗专业人士。",
      },
      medicalDisclaimer: {
        label: "医疗免责声明：",
        text: "本报告由人工智能系统（Polaris）生成，仅用于信息与教育参考。不构成医疗建议、诊断或治疗。此处提供的内容不能替代专业医疗建议、诊断或治疗。如有任何医疗疑问，请务必咨询您的医生或其他合格的医疗服务提供者。切勿因为阅读了本报告中的内容而忽视专业医疗建议或延迟就医。",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "患者或家庭成员",
      caregiver_support: "照护团队",
      caregiver_family_doctor: "家庭医生",
      caregiver_oncologist: "肿瘤医生",
      apply_as_clinician: "申请成为临床医生",
      admin: "管理员",
    },
    recommendations: {
      avoid: "避免",
      use_with_caution: "谨慎使用",
      acceptable: "可接受",
    },
    actions: {
      contactSupport: "联系支持",
      signIn: "登录",
      signUp: "注册",
      getStarted: "免费使用",
      startFreeToday: "立即免费开始",
      seeHowItWorks: "了解使用方法",
      signOut: "退出登录",
      save: "保存",
      cancel: "取消",
      delete: "删除",
      deleteConfirmation: "您确定要删除吗？",
      edit: "编辑",
      view: "查看",
      download: "下载",
      upload: "上传",
      search: "搜索",
      filter: "筛选",
      sort: "排序",
      addFilter: "添加筛选",
      export: "导出",
      remove: "移除",
      clear: "清除",
      more: "更多",
      close: "关闭",
      confirm: "确认",
      submit: "提交",
      continue: "继续",
      back: "返回",
      backToHome: "返回主页",
      goHome: "返回首页",
      reloadPage: "刷新页面",
      scrollToTop: "回到顶部",
      scrollToBottom: "回到底部",
    },
    reportPdfActions: {
      downloadPdf: "下载 PDF",
      emailReport: "发送报告邮件",
      printFallback: "打印",
      generatingPdf: "正在生成 PDF…",
      pdfUnavailable: "PDF 不可用",
      menuAriaLabel: "报告操作",
      emailDialog: {
        title: "通过邮件发送报告 PDF",
        description: "将此报告 PDF 安全副本发送到指定电子邮件地址。",
        emailLabel: "收件人邮箱",
        emailPlaceholder: "doctor@example.com",
        cancel: "取消",
        send: "发送邮件",
        sending: "正在发送…",
        success: "报告邮件已成功加入队列。",
        errors: {
          invalidEmail: "请输入有效的电子邮件地址。",
          rateLimited: "此报告的邮件请求过多。请稍后再试。",
          reportNotFound: "未找到报告。",
          pdfGenerating: "PDF 仍在生成中。请稍等片刻后再试。",
          pdfUnavailable: "此报告无法生成 PDF。",
          queueUnavailable: "邮件发送服务暂时不可用。请稍后再试。",
          generic: "目前无法发送报告邮件。",
        },
      },
    },
    a11y: {
      breadcrumb: "面包屑导航",
      analysisProgress: "分析进度",
      secondOpinionAnalysisProgress: "第二意见分析进度",
    },
    languageSwitcher: {
      label: "语言",
      placeholder: "选择语言",
    },
    localeAvailability: {
      title: "语言可用性",
      unavailableTemplate:
        "{language} 已保存为您的首选语言，但目前尚不可用。在翻译审核完成之前，Polaris 将显示完整的英文界面。",
      unsupportedTemplate:
        "请求的语言“{language}”不受支持。Polaris 将显示完整的英文界面。",
      dictionaryLoadFailed:
        "无法加载所选语言。Polaris 将显示完整的英文界面并已记录该错误。",
      emailNoticeTemplate:
        "您保存的首选语言为 {language}。由于该语言区域版本目前尚不可用，此消息以英文显示。",
      pdfOriginalArtifactNoticeTemplate:
        "已请求 {language}，但该语言区域版本目前尚不可用。外层标签以英文显示。下方的报告正文为原始存储的文件，尚未进行翻译。",
    },
    passwordField: {
      show: "显示密码",
      hide: "隐藏密码",
    },
    colorSchemeToggle: {
      toggleLabel: "切换配色方案",
      lightTheme: "亮色",
      darkTheme: "暗色",
      systemTheme: "系统",
    },
    appLogo: {
      tagline: "助力患者",
    },
    avatarCropper: {
      changeImage: "更改图片",
      uploadImage: "上传图片",
      userAvatar: "用户头像",
      defaultAvatar: "默认头像",
      removeImage: "删除图片",
      uploadImageFile: "上传图片文件",
      avatarCropperTitle: "头像裁切",
      avatarCropperDescription: "头像裁切对话框",
      zoomSlider: "缩放滑块",
      cancel: "取消",
      setAvatar: "设置头像",
    },
    avatarSelector: {
      currentAvatarAlt: "当前头像",
      fileSizeError: "文件大小必须小于 {maxSize}。",
      fileTypeError: "仅支持 .jpg、.jpeg、.png 和 .webp 格式。",
      changeAvatar: "更换头像",
      deleteAvatar: "删除头像",
      addAvatar: "添加头像",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: "文件“{file}”不是可接受的文件类型。",
        maxFilesTemplate: "最多只能上传 {maxFiles} 个文件。",
        someFilesTooLargeTemplate: "部分文件超过了最大大小 {maxSize}。",
        fileTooLargeTemplateSingle: "文件超过了最大大小 {maxSize}。",
      },
    },
    aiTipBadge: {
      label: "Polaris 小贴士",
    },
    status: {
      loading: "加载中…",
      loadingIndicator: "加载中…",
      saving: "保存中…",
      deleting: "删除中…",
      signingOut: "正在退出…",
      processing: "处理中…",
      reprocessing: "重新处理中…",
      updating: "更新中…",
      creating: "创建中…",
      success: "成功",
      error: "错误",
      warning: "警告",
      info: "信息",
      pending: "待处理",
      ready: "就绪",
      failed: "失败",
      archived: "已归档",
      open: "未处理",
      snoozed: "稍后处理",
      cleared: "已清除",
    },
    priorities: {
      low: "低",
      normal: "普通",
      standard: "标准",
      medium: "中",
      high: "高",
      urgent: "紧急",
      critical: "严重",
    },
    messages: {
      pleaseTryAgain: "请重试",
      noResultsFound: "未找到结果",
      invalidRequest: "请求无效",
      failedToLoadImage: "图片加载失败",
      unknown: "未知",
      unauthorized: "未授权",
      forbidden: "禁止访问",
      profileIncomplete: "个人资料不完整",
      tooManyRequests: "请求过多",
      internalServerError: "服务器内部错误",
      methodNotAllowed: "方法不允许",
      invalidJsonPayload: "JSON 负载无效",
      invalidJsonBody: "JSON 请求体无效",
      templateRequired: "需要提供模板",
      patientIdRequired: "需要患者 ID。",
      validationFailed: "验证失败",
      invalidIntent: "意图无效",
      invalidAction: "操作无效。",
      invalidColorScheme: "配色方案无效",
      invalidTextSize: "文本大小偏好无效",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "需要患者标识符",
      assessmentIdentifierRequired: "需要评估标识符",
      methodNotAllowed: "方法不允许",
      applicationJsonRequired: "需要 application/json 请求",
      invalidGenerationInput: "评估生成输入无效",
      assessmentAlreadyExists: "评估已存在",
      clinicianAuthorizationRequired: "需要临床医生授权",
      dispositionFieldsRequired: "处置决定、原因和幂等键为必填项",
      validCorrectionRequired: "需要有效的更正有效载荷",
    },
    pageFeedback: {
      ariaLabel: "页面反馈",
      title: "有帮助吗？",
      description: "您的反馈能帮助我们改进 Polaris。请避免分享个人医疗信息。",
      thanks: "谢谢 — 这能帮助我们改进。",
      reasonPrompt: "问题是什么？",
      actions: {
        yes: "是",
        no: "否",
        skip: "跳过",
      },
      reasons: {
        notSureNext: "不确定下一步该做什么",
        tooConfusing: "令人困惑",
        tooTechnical: "太专业/太技术化",
        missingInfo: "信息不完整",
        bug: "有些功能无法正常工作",
        other: "其他",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "查看了患者工作区",
        viewedSummary: "查看了患者摘要",
        viewedDocumentsTab: "查看了文档标签页",
        viewedMessagesTab: "查看了消息标签页",
        viewedTasksTab: "查看了任务标签页",
        viewedAccessTab: "查看了访问权限标签页",
        viewedDocument: "查看了文档",
        viewedDocumentWithTitle: "查看了文档：{title}",
        uploadedDocument: "上传了文档",
        uploadedDocumentWithTitle: "上传了文档：{title}",
        markedDocumentReady: "文档已标记为就绪。",
        reviewedSummary: "摘要已审阅",
        approvedExtraction: "批准了 AI 提取",
        approvedExtractionWithTitle: "批准了 AI 提取：{title}",
        sentMessage: "发送了消息",
        markedMessagesRead: "将消息标记为已读",
        markedMessagesReadWithCount: "将 {count} 条消息标记为已读",
        createdTask: "创建了任务",
        createdTaskWithTitle: "创建了任务：{title}",
        updatedTask: "更新了任务",
        updatedTaskWithTitle: "更新了任务：{title}",
        updatedTaskFieldWithTitle: "更新了任务“{title}”的{field}",
        movedTask: "移动了任务",
        movedTaskWithDetails: "将任务“{title}”从 {from} 移动到 {to}",
        changedAccessWithLevels: "将访问权限从 {prev} 更改为 {newLevel}",
        updatedPermissions: "更新了权限",
        requestedManageAccess: "请求了管理权限",
        approvedManageAccessRequest: "批准了管理权限请求",
        deniedManageAccessRequest: "拒绝了管理权限请求",
        adjustedCredits: "调整了积分",
        adjustedCreditsWithAmount: "调整了 {amount} 积分",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "时间戳",
        actorName: "操作者姓名",
        actorEmail: "操作者邮箱",
        actorRole: "操作者角色",
        patientName: "患者姓名",
        patientEmail: "患者邮箱",
        action: "操作",
        resourceType: "资源类型",
        resourceId: "资源ID",
        description: "描述",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# 患者上下文快照",
        patientDemographics: "## 患者人口学信息",
        clinicalEntities: "## 临床实体（来自文档）",
        documentSummaries: "## 文档摘要",
        selfReports: "## 自我报告",
        labResults: "## 实验室结果",
        cancerBiomarkers: "## 癌症生物标志物",
        biomarkers: "## 生物标志物",
        timeline: "## 时间线",
        careTasks: "## 护理任务",
        patientQuestions: "## 患者问题",
      },
      tables: {
        selfReports: {
          headers: {
            date: "日期",
            category: "类别",
            symptom: "症状",
            severity: "严重程度",
            notes: "备注",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "生物标志物",
            value: "数值",
            range: "范围",
            flagged: "标记",
            observed: "观察日期",
          },
        },
        labResults: {
          headers: {
            test: "检测项目",
            value: "结果",
            range: "参考范围",
            category: "类别",
            relevance: "相关性",
            flagged: "异常",
            observed: "检测日期",
          },
        },
        timeline: {
          headers: {
            date: "日期",
            type: "类型",
            title: "标题",
            description: "描述",
          },
        },
        careTasks: {
          headers: {
            status: "状态",
            category: "类别",
            priority: "优先级",
            title: "标题",
            due: "截止日期",
          },
        },
      },
      defaults: {
        notReported: "未报告",
        unknown: "未知",
        unknownDate: "未知日期",
        symptomCategory: "症状",
        unknownBiomarker: "未知生物标志物",
        yes: "是",
        no: "否",
        eventType: "事件",
        untitledEvent: "无标题事件",
        done: "已完成",
        open: "未完成",
        other: "其他",
        normalPriority: "普通",
        untitledTask: "无标题任务",
        dash: "—",
        recent: "最近",
        sourceChat: "助手聊天",
        sourceDeepSearch: "深度搜索",
        lowConfidenceUploadDateTemplate:
          "日期未知（按上传日期 {date} 暂存以供复核）",
      },
      profile: {
        primaryDiagnosis: "主要诊断",
        stage: "分期",
        dateOfBirth: "出生日期",
        careFacility: "就诊机构",
        oncologyLead: "肿瘤科主治医生",
      },
      entities: {
        diagnoses: "诊断",
        treatments: "治疗",
        medications: "用药",
      },
      labels: {
        clinicalImplications: "临床意义",
      },
      documentSummaryUnavailableTemplate: "文档 {id} 的摘要尚不可用",
      updatedTemplate: " _(更新于 {date})_",
    },
    tables: {
      defaults: {
        notReported: "未报告",
        untitledSource: "未命名来源",
      },
      biomarkers: {
        headers: {
          observed: "观察日期",
        },
      },
    },
    shortcuts: {
      heading: "键盘快捷键",
      descriptions: {
        goToDashboard: "前往主页",
        goToDocuments: "前往文档",
        goToMessages: "前往消息",
        goToSettings: "前往设置",
        search: "搜索",
        newDocument: "新建文档",
        toggleTheme: "切换主题",
        showHelp: "显示帮助",
        formSubmit: "提交表单",
        formCancel: "取消",
        formReset: "重置表单",
        table: {
          next: "下一行",
          previous: "上一行",
          first: "第一行",
          last: "最后一行",
          select: "选择行",
          open: "打开行",
        },
      },
    },
    pagination: {
      ariaLabel: "分页",
      pageOfTemplate: "第 {page} 页，共 {total} 页",
      previous: "上一页",
      next: "下一页",
      goToPrevious: "前往上一页",
      goToNext: "前往下一页",
      morePages: "更多页面",
    },
    sidebar: {
      title: "侧边栏",
      mobileDescription: "显示移动端侧边栏。",
      toggleLabel: "切换侧边栏",
    },
    workspace: {
      viewModeLegend: "工作区视图模式",
    },
    reportViewMode: {
      legend: "报告查看模式",
      modes: {
        simple: {
          label: "通俗说明",
          description: "摘要和下一步",
        },
        clinical: {
          label: "临床细节",
          description: "完整报告与技术细节",
        },
      },
    },
    analysisReportWorkspace: {
      clinicianReviewWarning: "未经核实的人工智能草稿 — 须由临床医生审核。",
      interpretation: {
        urgent: "紧急",
        high: "高",
        standard: "常规",
        low: "低",
        moderate: "中等",
        unknown: "未知",
        assessed: "已评估",
        partial: "部分评估",
        insufficient_evidence: "证据不足",
        not_assessed: "未评估",
      },
      simpleView: "简明视图",
      clinicalView: "临床详情",
      overview: "概览",
      bottomLine: "核心结论",
      keyFindings: "关键发现",
      priority: "优先级",
      certainty: "确定性",
      urgentDiscussion: "需尽快讨论的事项",
      dataCompleteness: "数据完整性",
      limitations: "局限性",
      evidence: "证据与来源",
      gaps: "数据缺口",
      discussionItems: "问题与行动",
      provenance: "来源记录",
      generated: "生成时间",
      engine: "分析引擎",
      promptVersion: "提示词版本",
      schemaVersion: "架构版本",
      inputSnapshot: "输入快照",
      current: "当前报告",
      outdated: "过时报告",
      unsupported: "不支持的报告版本",
      newerData: "已有更新的患者数据",
      upgradeTitle: "此报告使用旧版分析格式",
      upgradeDescription:
        "此处不会显示、复制、发送或导出旧版内容。可执行一次免费且可审计的升级，使用最新获授权快照生成当前报告。",
      upgradeAction: "免费升级",
      upgradeError: "升级尚未就绪。请稍后重试或联系支持人员。",
      unsupportedTitle: "此报告由更新的格式生成",
      unsupportedDescription: "当前查看器无法安全显示此版本。",
      sectionSelector: "报告章节",
      openSource: "打开来源详情",
      insufficientEvidence: "经核实的证据不足",
    },
    aiDataQuality: {
      title: "关于这些结果",
      description: "快速查看生成此报告所用信息。",
      fields: {
        updated: "更新时间",
        records: "使用的资料",
        sources: "研究来源",
        missing: "缺失信息",
        confidence: "可信度",
      },
      values: {
        unknown: "未知",
        recordsTemplate: "{count} 份资料",
        sourcesTemplate: "{count} 个来源",
        missingNone: "未标记",
        missingTemplate: "{count} 项",
      },
      warnings: {
        newerDataTitle: "有更新的信息",
        newerDataDescription:
          "自生成此报告以来，您添加了更新的资料。建议重新运行。",
      },
      actions: {
        addRecords: "添加更多资料",
      },
      caveat: "非医疗建议。AI 可能出错。请将其作为起点，并与医疗团队确认。",
    },
    brand: {
      polarisIconAlt: "Polaris 图标",
      polarisWordmarkAlt: "Polaris 文字标识",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "姓名",
      email: "邮箱",
      password: "密码",
      confirmPassword: "确认密码",
      description: "描述",
    },
    search: {
      quickPlaceholder: "快速搜索…",
      recent: "最近",
    },
    commandPalette: {
      title: "命令面板",
      description: "搜索要运行的命令…",
    },
    assistant: {
      breadcrumb: "AI助手",
      heroTitle: "AI助手工作区",
      heroDescription:
        "延续之前的对话，利用快捷提示，即时获得基于上下文的智能回复。",
      sidebar: {
        title: "对话列表",
        description: "返回之前的对话或开启新的话题。",
        newChatAria: "开始新对话",
        empty: "暂无对话。开启新对话，开始您的 AI 之旅。",
      },
      header: {
        newConversation: "新对话",
        updatedAgo: "{distance}前更新",
        readyFirstMessage: "准备好接收您的第一条消息",
        messagesCount: "{count} 条消息",
      },
      conversation: {
        emptyState: {
          title: "暂无消息",
          description: "开始对话以在此查看消息",
        },
      },
      input: {
        placeholder: "向AI助手询问摘要、后续步骤或跟进问题…",
        placeholderGeneric: "您想了解什么？",
      },
      toasts: {
        sendFailed: "消息发送失败，请重试。",
        selectConversation: "请先选择一个对话再发送消息。",
        waitStreaming: "请等待当前回复生成完毕。",
      },
      stats: {
        online: "在线",
        idle: "空闲",
        prompts: "提问",
        responses: "回复",
        thisWeek: "本周",
        flagged: "已标记",
        biomarkers: "生物标志物",
        latestDoc: "最新文档：",
        untitled: "无标题",
        nextEvent: "下一事件：",
        onDate: "于",
      },
      empty: {
        title: "开启您的对话",
        description:
          "您可以询问病历相关的问题，为复诊做准备，或获取简明扼要的病情摘要。您的 AI助手随时在此为您提供支持。",
        features: {
          documentAnalysis: "文档分析",
          visitPreparation: "就诊准备",
          healthSummaries: "健康摘要",
          biomarkerInsights: "指标解读",
        },
      },
      summaryCard: {
        title: "AI助手摘要",
        online: "在线",
        idle: "空闲",
        updated: "更新于 {relative}",
        updatedFallback: "刚刚更新",
      },
      ui: {
        quickPrompts: "快捷提示",
        thinking: "思考中…",
        thoughtShort: "思考了几秒",
        thoughtDuration: "思考了 {seconds} 秒",
        usedSourcesTemplate: "使用了 {count} 个来源",
        send: "发送消息",
        previousBranch: "上一分支",
        nextBranch: "下一分支",
        branchPageTemplate: "{current} / {total}",
      },
      attachments: {
        addPhotosOrFiles: "添加照片或文件",
        uploadFiles: "上传文件",
        imageLabel: "图片",
        fileLabel: "附件",
        altFallback: "附件",
        removeAttachmentAria: "移除附件",
        errors: {
          accept: "没有文件符合允许的类型。",
          maxFileSize: "所有文件均超过最大大小限制。",
          maxFiles: "文件过多，部分文件未添加。",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "上传健康记录",
    title: "上传健康记录",
    subtitle:
      "{caregiverName} 邀请您将记录上传到您的 Polaris 照护工作区。此安全链接将在 24 小时内到期，且仅允许提交一次。",
    acceptedNotice: "上传协议仅适用于本次提交。",
    paymentRequired:
      "照护者需要先添加额度，才能处理这些记录。请联系照护者并稍后重试。",
    unavailable: {
      title: "此上传链接不可用",
      message:
        "该链接可能已过期、已使用、已被撤销或输入有误。请向照护者索取新的上传链接。",
    },
    agreement: {
      title: "上传协议",
      description: "请先查看并接受协议，然后通过此链接上传文件。",
      checkboxLabel:
        "我确认我有权提交这些文件，并同意 Polaris 仅在此患者照护工作区所需范围内存储和分析这些文件。本协议仅适用于本次提交，不授权将其用于研究或模型改进。",
      requiredMessage: "请先接受上传协议，然后再添加文件。",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | AI 健康助手 - 助力患者与照护者",
      description:
        "通过 {app} 让您的医疗之旅更加从容。提供照护指导、临床试验匹配、由照护者发起的第二诊疗意见、深度研究和分子肿瘤委员会支持。",
      keywords:
        "AI 医疗, 照护指导, 临床试验, 第二诊疗意见, 深度研究, 分子肿瘤委员会, 医疗记录管理, 照护者支持, Polaris Health",
    },
    hero: {
      badge: "获取您需要了解的一切",
      title: "AI驱动的个体化诊疗分析",
      highlight: "您的决策，我们全力支持。",
      description:
        "Polaris 帮助患者和家属整理记录、理解照护指导、寻找临床试验，并与能够开展第二诊疗意见、深度研究和分子肿瘤委员会等高级评审的照护者协作。",
      primaryCta: "开启您的旅程",
      secondaryCta: "了解我们如何协助",
      trustBadges: [
        "免费开始使用",
        "注册即送免费积分",
        "提供透明数据使用选择的隐私与安全控制",
        "可选研发贡献（可获补偿）",
      ],
    },
    patients: {
      badge: "患者与家庭",
      heading: "从患者可以直接使用的工具开始。",
      description:
        "患者可通过照护指导、临床试验匹配和可选的研究贡献计划获得更清晰的路径。高级临床评审工具仍可通过受邀照护者使用。",
      cta: "开始您的健康之旅",
      features: {
        aiCompanion: {
          title: "照护指导",
          description:
            "将您的记录与循证指南路径匹配，查看使用了哪些信息，并把输出转化为可向照护团队提出的问题。",
        },
        supportTeam: {
          title: "临床试验",
          description:
            "发现可能与您的诊断、生物标志物、所在地和治疗史相关的招募中研究，然后与临床医生查看筛选展望以及需要试验中心核实的标准。",
        },
        documentHub: {
          title: "研究贡献",
          description:
            "选择与获批研究项目分享去标识化数据，控制同意授权，并在有活动时跟踪补偿。",
        },
      },
    },
    caregivers: {
      badge: "仅供照护者使用的临床工具",
      heading: "照护者分析将肿瘤治疗计划与日常支持整合起来。",
      description:
        "家属、支持人员和专业照护者可以同时查看 NCCN 肿瘤指南背景和照护者支持性护理指南，并与患者一起准备更安全的问题和照护行动。",
      cta: "加入照护团队",
      features: {
        guidelineAnalysis: {
          title: "照护者指南分析",
          description:
            "查看诊断、分期、生物标志物、治疗路径和时间线，并结合基于照护指南的观察清单、准备步骤和照护者问题。",
        },
        monitor: {
          title: "第二意见",
          description:
            "查看患者记录、指南背景和当前治疗计划，以识别替代方案、可能遗漏的细节，以及与治疗团队讨论的要点。",
        },
        coordinate: {
          title: "深度研究",
          description:
            "围绕临床问题开展聚焦研究，并获得带来源的综合摘要，照护者可用于准备就诊或与专科医生沟通。",
        },
        assistant: {
          title: "分子肿瘤委员会",
          description:
            "将病理和基因组发现整合为结构化评审，梳理可能与该病例相关的生物标志物、疗法、试验和证据。",
        },
        clinicalTrialMatching: {
          title: "临床试验匹配",
          description:
            "将患者的诊断、生物标志物、所在地和治疗史与招募中研究进行比较，再与临床团队审查临床相关性、筛选展望以及需要试验中心核实的标准。",
        },
      },
    },
    howItWorks: {
      heading: "开始使用非常简单",
      description: "无需复杂的设置或培训，只需几个简单的步骤即可开始协作护理。",
      steps: {
        create: {
          step: "1",
          title: "创建您的账户",
          description:
            "注册成为患者或照护团队成员非常快捷，不到两分钟即可完成。",
        },
        connect: {
          step: "2",
          title: "连接您的护理圈",
          description:
            "患者可以邀请家属、朋友或照护团队成员加入他们的圈子。照护团队成员只需接受邀请即可建立连接。",
        },
        manage: {
          step: "3",
          title: "共同管理健康旅程",
          description:
            "开始上传文档、追踪症状、安全发送消息，并接收有用的 AI 驱动洞察。",
        },
      },
    },
    cta: {
      heading: "今天就开始整理您的照护历程。",
      description:
        "使用 Polaris 整理病历、准备问题并查看临床试验信息，再与照护团队和试验机构核实。",
      primaryCta: "免费开始您的旅程",
      secondaryCta: "登录您的账户",
      footnote: "免费开始 • 无需信用卡 • 您掌控一切",
    },
    footer: {
      description:
        "帮助您和亲人整理健康信息、准备问题，并与照护团队协调后续事项。",
      product: {
        title: "产品",
        links: {
          patients: "患者与家庭",
          support: "照护团队",
          features: "功能",
          pricing: "定价",
        },
      },
      company: {
        title: "公司",
        links: {
          about: "关于我们",
          privacy: "隐私政策",
          terms: "服务条款",
          security: "安全",
        },
      },
      support: {
        title: "支持",
        links: {
          help: "帮助中心",
          contact: "联系我们",
        },
      },
      legal:
        "© {year} {app}。Polaris 是新加坡公司 DPATH PTE. LTD. 的产品。保留所有权利。本服务仅供参考，不能替代专业医疗建议、诊断或治疗。如果您对医疗状况有任何疑问，请务必咨询您的医生或其他合格医疗服务提供者。",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "关于我们 | {app}",
        description:
          "了解 Polaris 以及我们利用 AI 驱动的健康管理工具赋能患者和照护者的使命。",
      },
      hero: {
        title: "关于 Polaris",
        description: "帮助患者和照护者自信地应对医疗旅程。",
      },
      mission: {
        title: "我们的使命",
        content:
          "Polaris 的创立源于一个简单而有力的使命：帮助患者及其亲人掌控自己的医疗旅程。我们相信每个人都应该拥有让健康信息管理更轻松、更有条理、更从容的工具。",
      },
      story: {
        title: "我们的故事",
        content:
          "Polaris 诞生于在复杂医疗体系中亲身经历的感悟，旨在弥合患者、照护者和医疗专业人员之间的鸿沟。我们深知在困难时期管理医疗记录、协调护理和做出明智决策的挑战。",
      },
      values: {
        title: "我们的价值观",
        items: [
          {
            title: "以患者为中心",
            description:
              "我们构建的一切都以患者为核心。您的需求、您的隐私和您的福祉是我们做出每一个决定的核心。",
          },
          {
            title: "隐私第一",
            description:
              "您的健康数据受到严格保护。我们采用行业领先的安全措施，绝不出售或共享您的个人信息。",
          },
          {
            title: "触手可及的创新",
            description:
              "我们利用尖端的 AI 技术，让复杂的健康信息对每个人来说都易于理解且可操作。",
          },
          {
            title: "富有同情心的支持",
            description:
              "我们深知医疗过程可能会让人不堪重负。我们的平台旨在减轻压力，并在您最需要的时候提供清晰的指引。",
          },
        ],
      },
      team: {
        title: "我们的团队",
        content:
          "Polaris 由医疗专业人员、工程师和设计师组成的专注团队开发，他们共同致力于通过技术改善患者预后。",
      },
      cta: {
        title: "加入我们的旅程",
        description: "今天就开始自信地管理您的健康信息。",
        button: "免费开始",
      },
    },
    contact: {
      meta: {
        title: "联系我们 | {app}",
        description:
          "联系 Polaris 团队。我们随时为您解答问题、接收反馈并提供支持。",
      },
      hero: {
        title: "联系我们",
        description: "有问题或反馈？我们很乐意听取您的意见。",
      },
      email: {
        title: "邮件支持",
        description: "用于一般咨询和支持",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "安全问题",
        description: "报告安全漏洞",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "响应时间",
        description:
          "我们通常会在 24-48 个工作小时内回复咨询。如有紧急事项，请在邮件主题中注明。",
      },
      company: {
        title: "公司信息",
        name: "DPATH PTE. LTD.",
        location: "新加坡",
      },
    },
    help: {
      meta: {
        title: "帮助中心 | {app}",
        description:
          "查找有关使用 Polaris 管理健康记录和协调护理的常见问题解答。",
      },
      hero: {
        title: "帮助中心",
        description: "查找常见问题的解答，了解如何充分利用 Polaris。",
      },
      categories: {
        all: "全部",
        gettingStarted: "入门指南",
        documents: "文档与记录",
        caregivers: "照护者",
        aiFeatures: "AI 功能",
        privacy: "隐私与安全",
        account: "账户管理",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "什么是 Polaris？",
          answer:
            "Polaris 是一个医疗管理平台，利用 AI 技术帮助患者和照护者整理医疗记录、协调护理并从健康文档中获取洞察。",
        },
        {
          category: "gettingStarted",
          question: "如何创建账户？",
          answer:
            "点击首页的“免费开始”，然后使用您的电子邮箱或 Google 账号进行注册。您需要验证邮箱并完善个人资料后即可开始使用。",
        },
        {
          category: "gettingStarted",
          question: "Polaris 是免费使用的吗？",
          answer:
            "Polaris 提供包含核心功能的免费版本。高级功能和额外的 AI 分析积分可通过我们的付费计划获得。",
        },
        {
          category: "documents",
          question: "我可以上传哪些类型的文档？",
          answer:
            "您可以上传各种医疗文档，包括化验结果、影像报告、病理报告、临床记录等。我们支持 PDF、图片（JPG、PNG）和常见的文档格式。",
        },
        {
          category: "documents",
          question: "Polaris 如何处理我的文档？",
          answer:
            "我们的 AI 会分析您上传的文档，提取生物标志物、诊断和治疗详情等关键信息。这些信息会被整理到您的健康时间线中，方便查阅。",
        },
        {
          category: "caregivers",
          question: "如何邀请照护者加入我的账户？",
          answer:
            "进入您的控制面板，导航到“照护者”部分，点击“邀请照护者”。输入他们的邮箱地址并选择权限级别。他们将收到加入您的护理团队的邀请。",
        },
        {
          category: "caregivers",
          question: "我可以给照护者哪些权限？",
          answer:
            "您可以授予“仅查看”权限（查看您的记录）或“管理”权限（上传文档和管理任务）。您可以精确控制每位照护者的查看和操作权限。",
        },
        {
          category: "aiFeatures",
          question: "Polaris 提供哪些 AI 功能？",
          answer:
            "Polaris 利用 AI 从文档中提取信息、匹配临床指南、寻找相关的临床试验、提供第二诊疗意见，并通过我们的 AI 助手回答有关您健康记录的问题。",
        },
        {
          category: "aiFeatures",
          question: "AI 分析的准确性如何？",
          answer:
            "虽然我们的 AI 能力强大，但它的设计初衷是辅助而非替代医疗专业人员。请务必与您的医疗服务提供者核实 AI 生成的见解，并参考原始医疗记录。",
        },
        {
          category: "privacy",
          question: "我的健康数据如何受到保护？",
          answer:
            "我们采用行业领先的安全措施，包括静态和传输中数据的加密、基于角色的访问控制以及完善的审计日志。您的数据绝不会被出售或用于营销目的。",
        },
        {
          category: "privacy",
          question: "谁可以看到我的健康信息？",
          answer:
            "只有您本人以及您明确邀请的照护者可以访问您的健康信息。您拥有对权限的完全控制权，并可以随时撤销访问权限。",
        },
        {
          category: "account",
          question: "如何删除我的账户？",
          answer:
            "您可以在“设置”页面删除您的账户。这将从我们的系统中永久删除您的数据，但需符合法律规定的保留要求。",
        },
        {
          category: "account",
          question: "我可以导出我的数据吗？",
          answer:
            "是的，您可以从“设置”页面导出您的健康记录和数据。我们支持多种导出格式，确保您始终可以访问自己的信息。",
        },
      ],
      contact: {
        title: "仍需帮助？",
        description:
          "如果您没有找到所需的答案，我们的支持团队随时为您提供帮助。",
        button: "联系支持",
      },
    },
    features: {
      meta: {
        title: "平台功能 | {app}",
        description:
          "探索 Polaris 的先进医疗管理功能，从 AI 驱动的病历提取到临床试验匹配。",
      },
      hero: {
        title: "助力健康管理的强大工具",
        description:
          "Polaris 融合尖端 AI 与直观设计，帮助您和您的照护者管理医疗旅程的方方面面。",
      },
      sections: [
        {
          id: "health-records",
          title: "智能健康档案",
          description: "将零散医疗文件转化为结构化、可搜索的健康历史。",
          items: [
            {
              title: "智能 AI 提取",
              description:
                "以高准确度自动从 PDF 和图像中提取诊断、治疗和报告日期。",
            },
            {
              title: "生物标志物追踪",
              description:
                "通过自动化的单位标准化和参考范围标记，可视化实验室结果随时间的变化。",
            },
            {
              title: "统一时间线",
              description:
                "从您的记录中重建单一、按时间顺序排列的完整医疗历史视图。",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "临床决策支持",
          description: "利用先进的 AI 了解您的诊断并探索治疗方案。",
          items: [
            {
              title: "NCCN 指南匹配",
              description:
                "查看您的档案如何与美国国家综合癌症网络的标准治疗方案保持一致。",
            },
            {
              title: "分子肿瘤委员会",
              description:
                "结合 Google 搜索溯源，对病理和基因组报告进行深度分析，获取最新研究成果。",
            },
            {
              title: "AI 第二意见",
              description:
                "对您的记录进行全面审查，以识别可能遗漏的见解或替代方案。",
            },
          ],
        },
        {
          id: "collaboration",
          title: "护理团队协作",
          description: "在您的医疗旅程中，与最关心您的人保持联系。",
          items: [
            {
              title: "权限受控的消息传递",
              description:
                "在门户内与您授权的照护团队进行对话；电子邮件通知不包含消息内容。",
            },
            {
              title: "护理圈",
              description: "邀请家人和朋友实时查看记录、管理任务并协调护理。",
            },
            {
              title: "任务协调",
              description: "共享用药提醒、预约追踪和协调一致的护理计划。",
            },
          ],
        },
        {
          id: "research",
          title: "研究与试验",
          description: "获取最新的医疗进展和临床研究机会。",
          items: [
            {
              title: "试验匹配",
              description:
                "自动筛查 ClinicalTrials.gov，为您找到相关的研究匹配方案。",
            },
            {
              title: "深度搜索",
              description:
                "利用智能体研究工作流综合分析医学文献，解答复杂的健康问题。",
            },
            {
              title: "奖励计划",
              description:
                "向研究贡献去标识化的数据，在助力医学进步的同时赚取奖励。",
            },
          ],
        },
      ],
      security: {
        title: "值得信赖的安全保障",
        description: "您的健康数据非常敏感，我们以最高标准加以保护。",
        items: [
          {
            title: "AI 处理管控",
            description:
              "外部文档 AI 处理默认处于禁用状态，除非部署环境已明确批准其隐私和服务商控制设置。",
          },
          {
            title: "加密技术",
            description:
              "TLS 保护网络传输；存储保护取决于配置的基础设施，且必须针对每个部署进行验证。",
          },
          {
            title: "完整审计日志",
            description:
              "系统会记录涉及安全的操作及受支持的临床操作；每个已部署工作流的审计覆盖范围均应单独验证。",
          },
        ],
      },
      cta: {
        title: "准备好掌控全局了吗？",
        description:
          "使用 Polaris 整理病历，并为您的照护团队准备带有来源链接的问题。",
        button: "立即开始",
      },
    },
    pricing: {
      meta: {
        title: "定价 | {app}",
        description: "清晰查看 Polaris 在基础功能和高级功能中的积分收费标准。",
      },
      hero: {
        badge: "积分定价",
        title: "每项功能的积分成本一目了然",
        description: "在运行基础或高级 AI 功能前，先知道会扣除多少积分。",
      },
      summary: {
        title: "积分价值",
        pricePerCreditTemplate: "1 点积分 = {price}",
        advancedRunTemplate: "{credits} 点积分（高级运行）= {price}",
        bullets: {
          cached: "查看缓存结果始终免费",
          refund: "分析失败可全额返还积分",
          neverExpire: "购买积分不过期",
        },
      },
      labels: {
        credits: {
          singular: "1 点积分",
          pluralTemplate: "{count} 点积分",
        },
        estimatedCostTemplate: "预计费用：{price}（{unit}）",
      },
      tiers: {
        basic: {
          title: "基础功能",
          description: "用于整理病历的核心数据摄取流程。",
          items: {
            documentUpload: {
              title: "文档上传与处理",
              description: "每份进入 AI 提取流程的文档收取一次积分。",
              unit: "每份文档",
            },
          },
        },
        advanced: {
          title: "高级功能",
          description: "用于治疗规划与医学研究的高上下文 AI 服务。",
          items: {
            guidelineAnalysis: {
              title: "指南分析",
              description: "基于您的最新病历运行指南解读。",
              unit: "每次运行",
            },
            guidelineSuggestions: {
              title: "指南建议",
              description: "基于您的资料生成 AI 下一步建议。",
              unit: "每次运行",
            },
            secondOpinion: {
              title: "第二意见",
              description: "为当前治疗方案生成第二意见摘要。",
              unit: "每份报告",
            },
            trialMatching: {
              title: "临床试验匹配/评估",
              description: "匹配试验并评估所选试验的适配度。",
              unit: "每次运行",
            },
            deepSearch: {
              title: "深度搜索",
              description: "基于病历与证据执行多阶段医学研究。",
              unit: "每份报告",
            },
            molecularTumorBoard: {
              title: "分子肿瘤委员会",
              description: "生成分子/病理解读报告。",
              unit: "每份报告",
            },
          },
        },
      },
      cta: {
        title: "准备开始了吗？",
        description: "创建账户即可先使用试用积分，之后可随时充值。",
        primary: "立即开始",
        secondary: "联系支持",
      },
    },
  },
  emails: {
    testSubjectTemplate: "测试：{subject}",
    testPlaceholder: "示例",
    footerCopyright: "© 2025 Polaris。保留所有权利。",
    verification: {
      subject: "验证您的 Polaris 账户",
      heroTitle: "欢迎来到 Polaris",
      heroSubtitle: "您的健康旅程从这里开始",
      heading: "验证您的邮箱地址",
      greeting: "您好，{name}",
      intro:
        "感谢注册 Polaris！请点击下方按钮验证邮箱，完成注册并开始管理您的健康信息。",
      action: "验证邮箱",
      copyInstruction: "或者将以下链接复制到浏览器：",
      expiryLabel: "重要提示：",
      expiryDetail: "为了您的安全，此验证链接将在 24 小时后失效。",
      ignore: "如果您未在 Polaris 创建账户，请忽略此邮件。",
    },
    passwordReset: {
      subject: "重置您的 Polaris 密码",
      heroTitle: "重置密码",
      heroSubtitle: "保护您的账户安全",
      heading: "重置您的密码",
      greeting: "您好，{name}",
      intro:
        "我们收到了重置 Polaris 账户密码的请求。如果是您本人操作，请点击下方按钮设置新密码。",
      action: "重置密码",
      copyInstruction: "或者将以下链接复制到浏览器：",
      expiryLabel: "安全提醒：",
      expiryDetail: "为了保护安全，该链接将在 1 小时后失效。",
      ignore: "如果不是您本人请求，请忽略此邮件，您的账户仍然安全。",
      supportNote: "如果需要更多帮助，请联系照护团队。",
    },
    taskReminder: {
      common: {
        greeting: "您好，{name}",
        labels: {
          task: "任务",
          due: "截止时间",
          priority: "优先级",
          category: "类别",
          notes: "备注",
          createdBy: "创建人",
        },
        cta: "查看任务",
        signature: "此致，\nPolaris 团队",
      },
      created: {
        subject: "新任务：{title}",
        heading: "已添加新任务",
        intro: "已添加一个新任务：",
        introWithCreator: "由 {creator} 添加了一个新任务：",
        closing: "您可以随时查看和管理此任务。",
      },
      dueSoon: {
        subject: "提醒：{title} 将在 24 小时后到期",
        heading: "任务即将到期",
        intro: "以下任务将在 24 小时后到期，请及时处理：",
        closing: "别忘了在截止时间前完成任务！",
      },
      dueUrgent: {
        subject: "紧急：{title} 将在 1 小时后到期",
        heading: "紧急任务提醒",
        intro: "该任务将在 1 小时后到期：",
        closing: "请尽快完成此任务！",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "预约提醒：{{title}} - {{date}}",
        html: "<div><h2>预约提醒</h2><p>{{firstName}}，您好：</p><p>这是关于您即将到来的预约的提醒。</p><p><strong>{{title}}</strong></p><p>日期：{{date}}</p><p>时间：{{time}}</p><p>地点：{{location}}</p><p>医疗服务提供者：{{provider}}</p></div>",
        text: "预约提醒\n\n{{firstName}}，您好：\n\n{{title}}\n日期：{{date}}\n时间：{{time}}\n地点：{{location}}\n医疗服务提供者：{{provider}}",
      },
      document_uploaded: {
        subject: "新文档可用：{{documentTitle}}",
        html: '<div><h2>新文档可用</h2><p>{{firstName}}，您好：</p><p>{{documentTitle}} 已添加到您的健康档案中。</p><p>类型：{{documentType}}</p><p>上传时间：{{uploadDate}}</p><p>上传者：{{uploadedBy}}</p><p><a href="{{loginUrl}}">查看文档</a></p></div>',
        text: "新文档可用\n\n{{firstName}}，您好：\n\n{{documentTitle}}\n类型：{{documentType}}\n上传时间：{{uploadDate}}\n上传者：{{uploadedBy}}\n查看：{{loginUrl}}",
      },
      biomarker_alert: {
        subject: "生物标志物提醒：{{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>生物标志物提醒</h2><p>{{firstName}}，您好：</p><p>{{biomarkerName}}：{{value}} {{unit}}</p><p>参考范围：{{normalRange}}</p><p>检测日期：{{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">查看结果</a></p></div>',
        text: "生物标志物提醒\n\n{{firstName}}，您好：\n\n{{biomarkerName}}：{{value}} {{unit}}\n参考范围：{{normalRange}}\n检测日期：{{testDate}}\n{{recommendation}}\n查看：{{loginUrl}}",
      },
      weekly_digest: {
        subject: "您的每周健康摘要 - {{weekOf}} 当周",
        html: '<div><h2>您的每周健康摘要</h2><p>{{firstName}}，您好：</p><p>查看您在 {{weekOf}} 当周的健康活动。</p><p><a href="{{dashboardUrl}}">查看完整控制台</a></p></div>',
        text: "您的每周健康摘要\n\n{{firstName}}，您好：\n\n查看您在 {{weekOf}} 当周的健康活动。\n控制台：{{dashboardUrl}}",
      },
      message_received: {
        subject: "Polaris 中有新的安全消息",
        html: '<div><p>Polaris 中有一条新的安全消息等待查看。</p><p><strong>发送时间：</strong> {{sentTime}}</p><p>为保护隐私，请登录后查看消息内容。</p><p><a href="{{messageUrl}}">查看安全消息</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "Polaris 中有一条新的安全消息等待查看（发送时间：{{sentTime}}）。\n为保护隐私，请登录后查看消息内容。\n查看安全消息：{{messageUrl}}\n\n致敬，\nPolaris 团队",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}} 邀请您加入他们的照护团队",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 邀请您加入 Polaris 的照护团队。</p><p>角色：{{relationship}}</p><p>邀请截止：{{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">接受邀请</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 邀请您加入他们的照护团队。\n角色：{{relationship}}\n邀请截止：{{expirationDate}}\n接受邀请：{{acceptInvitationUrl}}\n\n致敬，\nPolaris 团队",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} 已接受您的邀请",
        html: '<div><p>您好，{{patientName}}，</p><p>{{caregiverName}} 已接受您的邀请。</p><p>邮箱：{{caregiverEmail}}</p><p>关系：{{relationship}}</p><p><a href="{{caregiversUrl}}">管理照护团队</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{patientName}}，\n{{caregiverName}} 已接受您的邀请。\n邮箱：{{caregiverEmail}}\n关系：{{relationship}}\n管理：{{caregiversUrl}}\n\n致敬，\nPolaris 团队",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} 已取消邀请",
        html: "<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 已取消邀请您加入他们的照护团队。</p><p>如有疑问，请直接联系对方。</p><p>致敬，<br/>Polaris 团队</p></div>",
        text: "您好，{{caregiverName}}，\n{{patientName}} 已取消邀请您加入他们的照护团队。如有疑问，请直接联系对方。\n\n致敬，\nPolaris 团队",
      },
      caregiver_invitation_resent: {
        subject: "提醒：{{patientName}} 邀请您加入照护团队",
        html: '<div><p>您好，{{caregiverName}}，</p><p>提醒：{{patientName}} 邀请您加入他们的照护团队。</p><p>角色：{{relationship}}</p><p>邀请截止：{{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">接受邀请</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{caregiverName}}，\n提醒：{{patientName}} 邀请您加入他们的照护团队。\n角色：{{relationship}}\n邀请截止：{{newExpirationDate}}\n接受邀请：{{acceptInvitationUrl}}\n\n致敬，\nPolaris 团队",
      },
      caregiver_permission_updated: {
        subject: "您在 {{patientName}} 的权限已更新",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 更新了您在其账户中的权限。</p><p>之前：{{previousPermission}}</p><p>现在：{{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">打开支持工作区</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 更新了您在其账户中的权限。\n之前：{{previousPermission}}\n现在：{{newPermission}}\n工作区：{{supportWorkspaceUrl}}\n\n致敬，\nPolaris 团队",
      },
      caregiver_access_revoked: {
        subject: "您对 {{patientName}} 的访问权限已被撤销",
        html: "<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 已撤销您对其健康信息的访问权限。</p><p>如有疑问，请直接联系对方。</p><p>致敬，<br/>Polaris 团队</p></div>",
        text: "您好，{{caregiverName}}，\n{{patientName}} 已撤销您对其健康信息的访问权限。如有疑问，请直接联系对方。\n\n致敬，\nPolaris 团队",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} 已批准您的管理权限请求",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 已批准您的管理权限请求，您现在可以管理文档、消息和任务。</p><p><a href="{{supportWorkspaceUrl}}">打开支持工作区</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 已批准您的管理权限请求，您现在可以管理文档、消息和任务。\n工作区：{{supportWorkspaceUrl}}\n\n致敬，\nPolaris 团队",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} 拒绝了您的管理权限请求",
        html: '<div><p>您好，{{caregiverName}}，</p><p>{{patientName}} 拒绝了您的管理权限请求。您仍保留只读权限。</p><p><a href="{{supportWorkspaceUrl}}">打开支持工作区</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{caregiverName}}，\n{{patientName}} 拒绝了您的管理权限请求，您仍保留只读权限。\n工作区：{{supportWorkspaceUrl}}\n\n致敬，\nPolaris 团队",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} 请求管理权限",
        html: '<div><p>您好，{{patientName}}，</p><p>{{caregiverName}}（{{caregiverEmail}}）请求获得管理级权限，以便协助处理文档和任务。</p><p><a href="{{dashboardUrl}}">查看并处理请求</a></p><p>如果您已处理，可忽略此邮件。</p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{patientName}}，\n{{caregiverName}}（{{caregiverEmail}}）请求获得管理级权限，以便协助处理文档和任务。\n查看请求：{{dashboardUrl}}\n如果您已处理，可忽略此邮件。\n\n致敬，\nPolaris 团队",
      },
      manage_access_request_decision: {
        subject: "您的管理权限请求已{{decision}}",
        html: '<div><p>您好，{{caregiverName}}，</p><p>您为 {{patientName}} 提交的管理权限请求已 {{decision}}。</p><p><a href="{{dashboardUrl}}">打开工作区</a></p><p>致敬，<br/>Polaris 团队</p></div>',
        text: "您好，{{caregiverName}}，\n您为 {{patientName}} 提交的管理权限请求已 {{decision}}。\n工作区：{{dashboardUrl}}\n\n致敬，\nPolaris 团队",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "电子邮箱",
      passwordLabel: "密码",
      nameLabel: "姓名",
      newPasswordLabel: "新密码",
      confirmPasswordLabel: "确认新密码",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "请输入密码",
      namePlaceholder: "请输入姓名",
      forgotPasswordLink: "忘记密码？",
      backToSignIn: "返回登录",
      orContinue: "或继续使用",
      socialLoginWith: "使用 {provider} 继续",
      sessionExpired: "为了保障您的账户安全，当前会话已过期，请重新登录。",
    },
    signIn: {
      title: "欢迎回来",
      description: "登录账户，继续您的健康旅程。",
      button: "登录",
      buttonLoading: "登录中…",
      noAccount: "还没有账户？",
      noAccountCta: "立即创建",
    },
    signUp: {
      title: "创建您的账户",
      description: "加入我们的社区，获取个性化健康洞察与支持。免费开启。",
      roleLegend: "您希望如何加入我们？",
      roleHelper:
        "这有助于我们为您量身定制体验。“照护团队”包括家人、朋友及所有协助护理的人员。",
      roles: {
        patient: {
          label: "我是患者或其家属",
          description: "我正在为自己或亲人寻求更好的健康管理方案。",
        },
        caregiver_support: {
          label: "我是照护团队成员",
          description: "我协助他人护理和提供支持。",
        },
      },
      button: "创建账户",
      buttonLoading: "正在创建账户…",
      terms: {
        template: "继续即表示您同意我们的{terms}和{privacy}。",
        agreement:
          "我已阅读并同意{terms}和{privacy}，并确认{medicalDisclaimer}。",
        termsLabel: "服务条款",
        privacyLabel: "隐私政策",
        medicalDisclaimerLabel: "医疗免责声明",
      },
      hasAccount: "已有账户？",
      hasAccountCta: "在此登录",
    },
    forgotPassword: {
      title: "忘记密码？",
      description: "别担心。请输入电子邮箱，我们将发送重置链接给您。",
      placeholder: "请输入电子邮箱",
      button: "发送重置链接",
      buttonLoading: "正在发送…",
      successToast: "重置密码链接已发送至您的邮箱！",
    },
    resetPassword: {
      title: "设置新密码",
      description: "请为您的账户设置一个新的安全密码。长度至少为 8 个字符。",
      emailLabel: "邮箱地址",
      button: "重置密码",
      buttonLoading: "正在重置…",
      successToast: "密码重置成功！请重新登录。",
    },
    betterError: {
      metaTitle: "认证错误",
      title: "认证错误",
      descriptionFallback:
        "处理您的请求时遇到问题。请重试；若问题仍然存在，请联系应用所有者。",
      actions: {
        signIn: "前往登录",
        goHome: "返回首页",
      },
      errorCodeTemplate: "错误代码：{code}",
    },
    completeProfile: {
      titleTemplate: "欢迎您，{name}！请完善您的个人资料。",
      title: "欢迎！请完善您的个人资料。",
      description:
        "完善信息有助于我们为您提供更精准的服务，并链接到合适的资源。",
      roleLegend: "您的主要角色是什么？",
      roleHelper: "这有助于我们理解您将如何使用 Polaris。您之后可以随时更改。",
      button: "完成个人资料",
      buttonLoading: "正在保存…",
      errors: {
        agreementRequired: "您必须同意条款与条件。",
        saveFailed: "暂时无法保存您的角色。请重试。",
      },
    },
    errors: {
      invalidFormData: "表单数据无效。",
      verifyEmailBeforeSignIn: "登录前请先验证您的邮箱地址。",
      resendEmail: "重新发送邮件",
      signInFailed: "登录失败。",
      invalidLoginMethod: "登录方式无效。",
      unexpectedError: "发生了意外错误。",
      signUpSuccessful: "注册成功！请检查邮箱中的验证链接。",
      didntReceiveIt: "没收到？",
    },
    pageTitles: {
      signIn: "登录",
      signUp: "注册",
    },
    resendVerification: {
      title: "重新发送验证邮件",
      description: "输入邮箱地址以获取新的验证链接",
      emailLabel: "邮箱地址",
      emailPlaceholder: "email@example.com",
      submit: "发送验证邮件",
      submitting: "发送中…",
      tipsTitle: "没有收到邮件？",
      tips: [
        "检查垃圾邮件或广告邮件",
        "确认您输入的邮箱地址正确无误",
        "等待几分钟让邮件送达",
      ],
      alreadyVerified: "已经验证？",
      signInCta: "登录",
      success: "验证邮件已发送！请检查收件箱和垃圾邮件。",
      invalidEmail: "请输入有效的邮箱地址",
      failedToSend: "验证邮件发送失败。请重试。",
    },
  },
  notFound: {
    title: "未找到",
    message: "哎呀！我们找不到那个页面。",
    content: "未找到",
    detail: "看起来您要找的页面不存在或可能已被移动。让我们帮您回到正轨。",
    pageNotFoundDetail: "找不到请求的页面。",
  },
  errors: {
    unexpected: "发生了意外错误。",
    notFound404: "404 未找到",
    error: "错误",
    generic: "发生错误",
    operationFailed: "操作失败",
    serverConfiguration: "服务器配置错误。请重试。",
    boundary: {
      title: "糟糕！出了点问题",
      notFoundTitle: "页面未找到。",
      unexpectedDetail: "发生了意外错误，请重试。",
      stackTrace: "堆栈跟踪",
    },
  },
  validation: {
    password: {
      required: "密码为必填项。",
      minLength: "密码至少需要 8 个字符。",
      maxLength: "密码必须少于 32 个字符。",
    },
    name: {
      required: "姓名为必填项。",
      minLength: "姓名至少需要 3 个字符。",
    },
    adminName: {
      minLength: "姓名至少需要 2 个字符。",
      maxLength: "姓名长度需小于 120 个字符。",
    },
    email: {
      required: "需要填写邮箱。",
      tooLong: "邮箱地址长度必须少于 190 个字符。",
      invalid: "邮箱地址无效。",
    },
    token: {
      required: "需要填写令牌。",
    },
    agreement: {
      required: "您必须同意条款和条件。",
    },
    auth: {
      invalidProvider: "指定的登录提供方无效。",
      passwordConfirmationMismatch: "新密码与确认密码不一致。",
    },
    todos: {
      titleRequired: "待办标题为必填。",
      titleMinLength: "待办标题至少需要 10 个字符。",
      titleMaxLength: "待办标题必须少于 255 个字符。",
      patientIdRequired: "需要有效的患者 ID。",
      dueDateFuture: "截止日期必须在未来。",
    },
    patientInsights: {
      numberInvalid: "请输入有效数字。",
      valueRequired: "数值为必填。",
      unitRequired: "数值结果必须填写单位。",
      valueTooLong: "数值过长（最多 500 个字符）。",
      observationDateRequired: "观察日期为必填。",
      dateInvalid: "请输入有效日期。",
      biomarkerNameRequired: "请输入生物标志物名称。",
      biomarkerNameTooLong: "生物标志物名称过长。",
      unitTooLong: "单位长度不能超过 24 个字符。",
      minCannotExceedMax: "最小值不能大于最大值。",
      categoryRequired: "请选择类别。",
      categoryTooLong: "类别过长。",
      symptomTooLong: "症状名称请尽量简短。",
      severityInvalid: "请选择严重程度。",
      noteTooLong: "备注请控制在 2000 个字符以内。",
      noteOrSymptomRequired: "请填写备注或症状以便记录。",
      idRequired: "ID 为必填项。",
      eventTypeInvalid: "请选择有效的事件类型。",
      titleRequired: "标题为必填项。",
      titleTooLong: "标题过长（最多 200 个字符）。",
      descriptionTooLong: "描述过长（最多 1000 个字符）。",
    },
    adminPatients: {
      patientNameRequired: "患者姓名为必填。",
      patientRequired: "患者为必填。",
      patientIdRequired: "患者 ID 为必填。",
      supportConnectionRequired: "支持关系为必填。",
      relationshipIdRequired: "关系 ID 为必填。",
      keepUnder190: "请控制在 190 个字符以内。",
      languageTooLong: "语言不得超过 80 个字符。",
      dateFormatYyyyMmDd: "请使用 YYYY-MM-DD 格式。",
      permissionLevelRequired: "请选择权限级别。",
      relationshipTooLong: "关系不得超过 120 个字符。",
    },
    adminCaregivers: {
      caregiverNameRequired: "照护者姓名为必填项。",
      caregiverRequired: "照护者为必填项。",
      caregiverIdRequired: "照护者 ID 为必填项。",
      connectionRequired: "关联关系为必填项。",
      relationshipIdRequired: "关联关系 ID 为必填项。",
      roleRequired: "请选择一个角色。",
      permissionLevelRequired: "请选择权限级别。",
      relationshipTooLong: "关系描述不能超过 120 个字符。",
    },
    adminUsers: {
      userIdRequired: "用户 ID 为必填项。",
      amountRequired: "金额为必填项。",
      amountInvalid: "请输入整数。",
      amountCannotBeZero: "金额不能为零。",
      amountTooLarge: "金额过大。",
      reasonRequired: "原因为必填项。",
      reasonTooLong: "原因不能超过 190 个字符。",
    },
    file: {
      required: "文件为必填项。",
    },
  },
  todos: {
    title: "任务",
    addTask: "添加任务",
    viewAllTasks: "查看所有任务",
    createTaskTitle: "创建新任务",
    createTaskDescription: "添加具有详细信息、优先级和截止日期的新任务。",
    assignedPatientRequired: "您需要先分配患者才能创建任务。",
    summary: {
      caughtUp: "已全部处理完。",
      pendingTemplate: "未完成任务：{pending}",
      pendingOverdueTemplate: "未完成：{pending} · 逾期：{overdue}",
    },
    emptyState: {
      title: "暂无任务",
      description: "添加一个任务以开始追踪您的护理计划。",
    },
    noTasksFound: "未找到任务",
    noTasksFoundDetail: "尝试调整筛选条件或创建新任务。",
    filters: {
      allTasks: "所有任务",
      overdue: "已逾期",
      dueToday: "今天到期",
      thisWeek: "本周",
      completed: "已完成",
      allPriorities: "所有优先级",
      urgent: "紧急",
      high: "高",
      normal: "正常",
      low: "低",
      allCategories: "所有类别",
      medication: "药物",
      appointment: "预约",
      exercise: "运动",
      diet: "饮食",
      labWork: "实验室检查",
      other: "其他",
    },
    form: {
      patient: "患者",
      selectPatient: "选择患者",
      taskTitle: "任务标题",
      taskTitlePlaceholder: "输入任务描述",
      priority: "优先级",
      selectPriority: "选择优先级",
      category: "类别",
      selectCategory: "选择类别",
      dueDate: "截止日期（可选）",
      notes: "备注（可选）",
      notesPlaceholder: "添加额外的详情或说明",
      addTask: "添加任务",
      addingTask: "添加中…",
    },
    item: {
      overdueBy: "逾期",
      due: "到期",
      overdueByTemplate: "逾期 {distance}",
      dueToday: "今日到期",
      dueTemplate: "到期 {distance}",
    },
    errors: {
      patientRequired: "需要选择患者。",
      todoNotFound: "未找到任务。",
      accessDenied: "拒绝访问。",
    },
    apiErrors: {
      todoIdRequired: "需要任务 ID。",
    },
  },
  userNav: zhUserNav,
  admin: {
    nav: {
      dashboard: "主页",
      auditLog: "审计日志",
      users: "用户",
      patients: "患者",
      caregivers: "照护者",
      systemSettings: "系统设置",
      operations: "运营",
      roles: "角色",
      permissions: "权限",
      settings: "设置",
      cache: "缓存管理",
    },
    operations: operationsCopy["zh"],
    userMenu: {
      accountSettings: "账户设置",
      logout: "退出登录",
      avatarAlt: "用户头像",
    },
    cache: {
      description: "管理和监控 LLM 缓存性能与存储",
      actions: {
        refresh: "刷新",
        clearExpired: "清除过期",
        clearAll: "全部清除",
      },
      dialogs: {
        clearExpired: {
          title: "清除过期条目？",
          description: "删除已超过过期时间的缓存行。",
        },
        clearAll: {
          title: "清除所有缓存条目？",
          description:
            "移除所有 LLM 缓存条目。在缓存重新预热前，这可能会增加延迟和成本。",
        },
        clearNamespace: {
          title: "清除命名空间？",
          descriptionTemplate: "删除 {namespace} 中的所有缓存条目。",
        },
      },
      metrics: {
        namespaces: "命名空间",
        totalEntries: "总条目数",
        expiredEntries: "过期条目数",
        totalSize: "总大小",
      },
      table: {
        title: "缓存命名空间",
        headers: {
          namespace: "命名空间",
          entries: "条目",
          expired: "过期",
          size: "大小",
          lastUpdated: "最后更新",
          nextExpiry: "下次过期",
          actions: "操作",
        },
        empty: "未找到缓存条目。",
      },
    },
    patients: {
      pageTitle: "患者",
      activeRecordsTemplate: {
        singular: "1 条活跃记录。",
        pluralTemplate: "{count} 条活跃记录。",
      },
      toasts: {
        deleted: "患者已移除。",
        deleteFailed: "无法删除患者。",
      },
      apiErrors: {
        "email-already-exists": "使用该邮箱的用户已存在。",
        "email-already-in-use": "该邮箱已被其他用户使用。",
        "patient-delete-failed": "删除患者失败。请重试或联系支持团队。",
        "patient-load-failed": "无法加载患者详情。请重试。",
        "patient-not-found": "未找到患者。",
        "support-email-required": "需要照护者邮箱。",
        "support-email-not-caregiver": "该邮箱属于非照护者账号。",
        "support-member-create-failed": "无法创建照护者。",
        "support-connection-already-exists": "该照护者已存在关联。",
        "support-connection-load-failed": "无法加载支持关联。",
        "support-connection-not-found": "未找到支持关联。",
      },
      detail: {
        joinedTemplate: "加入于 {relative}",
        lastUpdatedTemplate: "最后更新于 {relative}",
        supportTeamDescription: "管理照护者访问权限和邀请。",
        supportTeamEmpty: "暂无支持成员。",
        deleteRecord: "删除患者记录",
      },
      create: {
        title: "新患者",
        description: "创建新的患者记录",
        addPatient: "添加患者",
        fullName: "姓名",
        email: "邮箱",
        preferredName: "首选称呼",
        preferredLanguage: "首选语言",
        primaryDiagnosis: "主要诊断",
        diagnosisStage: "诊断阶段",
        careFacility: "医疗机构",
        oncologyLead: "主治肿瘤科医生",
        dateOfBirth: "出生日期",
        cancel: "取消",
        create: "创建患者",
        creating: "正在创建患者…",
        placeholders: {
          name: "张明",
          email: "patient@example.com",
          optional: "选填",
        },
        toasts: {
          added: "患者已添加。",
          saveFailed: "无法保存患者信息。",
        },
      },
      edit: {
        trigger: "编辑资料",
        title: "编辑患者",
        description: "更新患者信息。更改将立即对患者的照护者可见。",
        save: "保存更改",
        saving: "正在保存…",
        toasts: {
          updated: "患者信息已更新。",
          updateFailed: "无法更新患者信息。",
        },
      },
      table: {
        emptyMessage: "暂无患者。",
        notAvailable: "—",
        search: {
          placeholder: "按姓名或邮箱搜索",
          ariaLabel: "搜索患者",
          clearFilterAriaLabel: "清除筛选",
        },
        columns: {
          patient: "患者",
          diagnosis: "诊断",
          supportTeam: "照护者",
          createdAt: "创建时间",
          preferredTemplate: "首选：{name}",
        },
        supportTeam: {
          activeTemplate: "活跃：{count}",
          pendingTemplate: "待处理：{count}",
        },
        actions: {
          open: "打开",
          remove: "移除",
        },
        deleteDialog: {
          title: "删除患者记录？",
          description: "这将移除该患者、其文档和支持关联。此操作无法撤销。",
          cancel: "取消",
          confirm: "删除",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "支持成员",
            relationship: "关系",
            permissions: "权限",
            status: "状态",
            invited: "邀请时间",
            actions: "操作",
          },
          fallbackSupportMember: "支持成员",
        },
        removeDialog: {
          title: "移除支持成员？",
          description: "他们将立即失去对此患者的访问权限。",
        },
        toasts: {
          removed: "支持成员已移除。",
          removeFailed: "无法移除成员。",
        },
        add: {
          trigger: "添加支持成员",
          title: "邀请照护者",
          description: "将照护者、家属或临床医生关联到此患者。",
          fields: {
            relationship: "关系（选填）",
            permissions: "权限",
            status: "状态",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "例如：姐妹、肿瘤科医生",
            accessLevel: "选择级别",
            status: "选择状态",
          },
          accessLevels: {
            view: "仅查看",
            edit: "可管理",
          },
          statuses: {
            pending: "待处理",
            accepted: "已接受",
            revoked: "已撤销",
          },
          actions: {
            invite: "邀请支持成员",
            inviting: "邀请中…",
          },
          toasts: {
            added: "支持成员已添加。",
            addFailed: "无法添加支持成员。",
          },
        },
        edit: {
          title: "编辑权限",
          descriptionTemplate: "调整 {name} 的权限或状态。",
          supportMemberFallback: "该支持成员",
          fields: {
            relationship: "关系（选填）",
            permissions: "权限",
            status: "状态",
          },
          placeholders: {
            relationship: "例如：姐妹",
            accessLevel: "选择级别",
            status: "选择状态",
          },
          accessLevels: {
            view: "仅查看",
            edit: "可管理",
          },
          statuses: {
            pending: "待处理",
            accepted: "已接受",
            revoked: "已撤销",
          },
          actions: {
            save: "保存",
            saving: "保存中…",
          },
          toasts: {
            updated: "支持成员已更新。",
            updateFailed: "无法更新支持成员。",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "照护者",
      professional: "专业",
      professionalBadge: "专业版",
      notProfessional: "非专业",
      activeRecordsTemplate: {
        singular: "1 位照护者。",
        pluralTemplate: "{count} 位照护者。",
      },
      toasts: {
        deleted: "照护者已移除。",
        deleteFailed: "无法删除照护者。",
      },
      apiErrors: {
        "email-already-exists": "该邮箱已被注册。",
        "email-already-in-use": "该邮箱已被其他用户使用。",
        "invalid-role": "请选择有效的照护者角色。",
        "caregiver-delete-failed": "删除照护者失败。请重试或联系支持团队。",
        "caregiver-load-failed": "无法加载照护者详情，请重试。",
        "caregiver-not-found": "未找到照护者。",
        "patient-email-required": "患者邮箱为必填项。",
        "patient-not-found": "未找到患者。",
        "patient-email-not-patient": "该邮箱属于非患者账户。",
        "connection-already-exists": "该照护者已与此患者关联。",
        "connection-load-failed": "无法加载患者关联信息。",
        "connection-not-found": "未找到患者关联。",
      },
      detail: {
        joinedTemplate: "加入于 {relative}",
        lastUpdatedTemplate: "最后更新于 {relative}",
        roleLabel: "角色",
        professionalLabel: "会员资格",
        professionalGrantedByTemplate: "{date} 由 {name} 授予",
        statusLabel: "状态",
        statusActive: "活跃",
        statusBanned: "已封禁",
        patientsDescription: "管理此照护者可访问的患者。",
        patientsEmpty: "暂无关联患者。",
        deleteAccount: "删除照护者账户",
      },
      create: {
        title: "新建照护者",
        description: "创建新的照护者账户",
        addCaregiver: "添加照护者",
        fullName: "姓名",
        email: "邮箱",
        role: "角色",
        create: "创建照护者",
        creating: "正在创建照护者…",
        placeholders: {
          name: "陈明",
          email: "caregiver@example.com",
          role: "选择角色",
        },
        toasts: {
          added: "照护者已添加。",
          saveFailed: "无法保存照护者。",
        },
      },
      edit: {
        trigger: "编辑资料",
        title: "编辑照护者",
        description: "更新照护者信息。更改将应用于所有关联患者。",
        professionalMembership: "专业会员资格",
        professionalMembershipDescription:
          "授予专属专业工具的访问权限（HIS/EMR 导出和患者教育报告）。",
        save: "保存更改",
        saving: "保存中…",
        toasts: {
          updated: "照护者已更新。",
          updateFailed: "无法更新照护者。",
        },
      },
      table: {
        emptyMessage: "暂无照护者。",
        notAvailable: "—",
        search: {
          placeholder: "按姓名或邮箱搜索",
          ariaLabel: "搜索照护者",
          clearFilterAriaLabel: "清除筛选",
        },
        columns: {
          caregiver: "照护者",
          professional: "专业",
          patients: "患者",
          createdAt: "创建时间",
        },
        filters: {
          professional: "专业",
          professionalBadge: "专业版",
          notProfessional: "非专业",
        },
        patients: {
          activeTemplate: "活跃：{count}",
          pendingTemplate: "待处理：{count}",
        },
        actions: {
          open: "打开",
          remove: "移除",
        },
        membershipDialog: {
          title: "撤销专业会员资格？",
          description:
            "该照护者将失去专业专属工具的访问权限。现有患者数据不会发生变化。",
          confirm: "撤销会员资格",
        },
        deleteDialog: {
          title: "删除照护者账户？",
          description: "这将移除该照护者及其患者关联。此操作无法撤销。",
          cancel: "取消",
          confirm: "删除",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "患者",
            relationship: "关系",
            permissions: "权限",
            status: "状态",
            invited: "邀请时间",
            actions: "操作",
          },
        },
        removeDialog: {
          title: "移除患者关联？",
          description: "该照护者将立即失去对此患者的访问权限。",
        },
        toasts: {
          removed: "患者关联已移除。",
          removeFailed: "无法移除关联。",
        },
        add: {
          trigger: "添加患者",
          title: "关联患者",
          description: "授予此照护者访问患者工作区的权限。",
          fields: {
            relationship: "关系（选填）",
            permissions: "权限",
            status: "状态",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "例如：主要照护者",
            accessLevel: "选择级别",
            status: "选择状态",
          },
          accessLevels: {
            view: "仅查看",
            edit: "可管理",
          },
          statuses: {
            pending: "待处理",
            accepted: "已接受",
            revoked: "已撤销",
          },
          actions: {
            connect: "关联患者",
            connecting: "关联中…",
          },
          toasts: {
            added: "患者已关联。",
            addFailed: "无法关联患者。",
          },
        },
        edit: {
          title: "编辑权限",
          descriptionTemplate: "调整 {name} 的权限或状态。",
          fields: {
            relationship: "关系（选填）",
            permissions: "权限",
            status: "状态",
          },
          placeholders: {
            relationship: "例如：主要照护者",
            accessLevel: "选择级别",
            status: "选择状态",
          },
          accessLevels: {
            view: "仅查看",
            edit: "可管理",
          },
          statuses: {
            pending: "待处理",
            accepted: "已接受",
            revoked: "已撤销",
          },
          actions: {
            save: "保存",
            saving: "保存中…",
          },
          toasts: {
            updated: "关联已更新。",
            updateFailed: "无法更新关联。",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "未找到用户。",
        selection: {
          selectAllAria: "全选",
          selectRowAria: "选择行",
        },
        search: {
          placeholder: "按姓名搜索",
          ariaLabel: "按姓名搜索",
          clearFilterAriaLabel: "清除筛选",
        },
        actions: {
          adjustCredits: "调整积分",
        },
        columns: {
          user: "用户",
          id: "ID",
          role: "角色",
          proxyOwner: "代理所有者",
          proxyStatus: "代理状态",
          status: "状态",
          emailVerified: "邮箱验证",
          createdAt: "创建时间",
          credits: "积分",
          rowActions: "操作",
        },
        roles: {
          admin: "管理员",
          user: "用户",
        },
        status: {
          active: "活跃",
          banned: "已封禁",
        },
        proxy: {
          badge: "代理",
          ownerLabel: "所有者",
          noOwner: "无所有者",
          status: {
            proxy: "代理",
            regular: "常规",
          },
        },
        emailVerified: {
          verified: "已验证",
          notVerified: "未验证",
        },
        reservedTemplate: "{count} 已预留",
        deleteDialog: {
          title: "您确定要执行此操作吗？",
          descriptionTemplate:
            "此操作无法撤销。将永久删除 {count} 个所选用户{suffix}。",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "调整 {name} 的积分",
          description: "添加或扣除已购积分。此操作不影响免费试用积分。",
          currentBalance: "当前余额",
          reservedTemplate: "{count} 已预留",
          amountLabel: "调整数额",
          amountHelper: "正数添加积分，负数扣除积分。",
          reasonLabel: "原因",
          reasonPlaceholder: "例如：服务中断补偿积分",
          submit: "应用调整",
          submitting: "应用中…",
        },
        toasts: {
          updated: "积分已更新。",
          updateFailed: "无法更新积分。",
        },
        apiErrors: {
          forbidden: "禁止访问",
          userNotFound: "未找到用户。",
          insufficientBalance: "积分余额不足，无法扣除。",
          unknown: "出了点问题。",
        },
      },
    },
    dashboard: {
      metaTitle: "主页",
      breadcrumb: "主页",
      greetingTemplate: "👋 你好，{name}",
      description: "在一个工作区中监控平台访问和受监管的研发运营。",
      sectionNavigationLabel: "控制台分区",
      platformOverview: {
        title: "平台概览",
        description: "Polaris 全平台的账户与访问健康状况。",
        totalAccounts: {
          title: "账户总数",
          helper: "所有已注册的 Polaris 身份",
        },
        patientAccounts: {
          title: "患者账户",
          helper: "患者及托管患者身份",
        },
        caregiverAccounts: {
          title: "照护者账户",
          helper: "支持人员与临床照护者身份",
        },
        restrictedAccounts: {
          title: "受限账户",
          helper: "需要访问权限审核的账户",
        },
      },
      researchOperations: {
        title: "研究运营",
        description: "研究招募、知情同意、数据导出和款项发放工作量。",
      },
      metrics: {
        totalCampaigns: {
          title: "活动总数",
          helper: "已追踪的研发贡献项目",
        },
        activeConsents: {
          title: "有效同意",
          helper: "跨活动的患者授权",
        },
        pendingExports: {
          title: "待处理导出",
          helper: "排队或进行中的任务",
        },
        pendingPayouts: {
          title: "待处理付款",
          helper: "等待处理的账目",
        },
      },
      campaignManagement: {
        title: "活动管理",
        description: "查看状态、同意情况，并按活动触发付款。",
        headers: {
          campaign: "活动",
          reward: "奖励",
          consents: "同意",
          pending: "待处理",
          lastExport: "上次导出",
          status: "状态",
          actions: "操作",
        },
        rewardTypeFallback: "礼品卡",
        consentsActive: "有效",
        consentsRevoked: "已撤回",
        pendingExportsLabel: "导出",
        pendingRewardsLabel: "奖励",
        lastExportEmpty: "暂无导出",
        statusSelectLabel: "选择活动状态",
        statuses: {
          draft: "草稿",
          active: "活跃",
          paused: "暂停",
          archived: "已归档",
          completed: "已完成",
        },
        queuePayouts: {
          idle: "加入发放队列",
          pending: "正在加入队列…",
        },
      },
      recentConsents: {
        title: "最新同意",
        description: "查看患者授权并触发手动导出。",
        headers: {
          patient: "患者",
          campaign: "活动",
          status: "状态",
          updated: "更新于",
          export: "导出",
        },
        statusActive: "有效",
        statusRevoked: "已撤回",
        patientUnknown: "未知",
        emailUnknown: "无邮箱",
        exportButtons: {
          idle: "请求导出",
          pending: "请求中…",
        },
      },
      audit: {
        title: "审计活动",
        description: "最新的研发贡献事件",
        realtime: "实时",
        empty: "暂无审计记录。",
        actorSystem: "系统",
        viewFullLog: "查看完整审计日志",
      },
      exportJobs: {
        title: "导出任务",
        description: "排队或进行中的活动导出",
        empty: "未找到导出任务。",
        requestedByTemplate: "由 {name} 提交",
        created: "创建时间",
        completed: "完成时间",
        notAvailable: "—",
        statuses: {
          pending: "待处理",
          processing: "处理中",
          completed: "已完成",
          failed: "失败",
        },
        errors: {
          export_section_required: "必须选择至少一个导出部分。",
          consent_required: "导出活动数据前需要患者同意。",
          unexpected_error: "发生意外错误。",
        },
      },
      paymentBatches: {
        title: "付款批次",
        description: "最近的付款提交",
        empty: "尚未创建付款批次。",
        batchLabelTemplate: "批次 {id}",
        itemCountTemplate: "{count} 项",
        submitted: "提交时间",
        notes: "备注",
        noNotes: "—",
        statuses: {
          pending: "待处理",
          processing: "处理中",
          completed: "已完成",
          failed: "失败",
        },
      },
      confirmations: {
        cancel: "取消",
        status: {
          title: "更改活动状态？",
          description:
            "将 {campaign} 更改为 {status}。这可能会影响招募及后续操作。",
          confirm: "更改状态",
        },
        payout: {
          title: "将活动款项加入发放队列？",
          description:
            "为 {campaign} 创建包含 {count} 个待处理奖励的付款批次。",
          confirm: "加入发放队列",
        },
        export: {
          title: "请求导出患者数据？",
          description:
            "导出 {campaign} 中 {patient} 已同意的文档、生物标志物和时间线数据。",
          confirm: "请求导出",
        },
      },
      toasts: {
        statusUpdated: "活动状态已更新",
        statusUpdateFailed: "无法更新状态",
        payoutQueued: "付款批次已排队",
        payoutQueueFailed: "无法将款项加入发放队列",
        exportRequested: "导出请求已提交",
        exportRequestFailed: "无法请求导出",
      },
      apiErrors: {
        forbidden: "禁止访问",
        missingIntent: "缺少意图。",
        campaignReferenceMissing: "缺少活动引用。",
        invalidCampaignStatus: "活动状态无效。",
        campaignNotFound: "未找到活动。",
        statusRequired: "状态为必填项。",
        patientReferenceMissing: "缺少患者引用。",
        patientConsentRequired: "该活动没有患者的有效同意。",
        noPendingRewards: "该活动没有待处理的奖励。",
        unsupportedIntent: "不支持的管理端意图。",
        internalServerError: "服务器内部错误。",
      },
    },
    auditLog: {
      metaTitle: "审计日志",
      breadcrumb: "审计日志",
      title: "审计日志",
      description: "用于合规与安全监控的完整审计记录",
      stats: {
        totalEntries: "总条目",
        last24Hours: "过去 24 小时",
        uniqueActors: "唯一操作方",
        uniquePatients: "唯一患者",
      },
      export: {
        title: "导出",
        fields: {
          format: "格式",
          actor: "操作方",
          action: "动作",
          resourceType: "资源类型",
          startDate: "开始日期",
          endDate: "结束日期",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "下载导出文件",
      },
      common: {
        allActors: "全部操作方",
        allActions: "全部动作",
        allResourceTypes: "全部类型",
      },
      filters: {
        title: "筛选",
        actor: "操作方",
        action: "动作",
        resourceType: "资源类型",
        patientId: "患者 ID",
        patientIdPlaceholder: "输入患者 ID",
        clear: "清除筛选",
      },
      entries: {
        titleTemplate: "审计条目（共 {total} 条）",
        empty: "没有与筛选条件匹配的审计条目。",
        actorSystem: "系统",
        patientTemplate: "患者：{name}（{email}）",
        resourceTemplate: "资源：{resourceId}",
        headers: {
          action: "操作",
          actor: "操作者",
          patient: "患者",
          resource: "资源",
          date: "日期",
        },
      },
      relativeFallback: "最近",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "支持工作区",
      subtitle: {
        caughtUp: "您已全部处理完毕。",
        trackingTemplate: "正在跟踪 {count} 位需要关注的患者。",
      },
      welcomeTemplate: "欢迎回来，{name}",
      welcomeFallbackName: "照护团队",
      severities: {
        critical: "紧急",
        high: "高优先级",
        medium: "中优先级",
        low: "低优先级",
      },
      sla: {
        overdue: "SLA 已逾期",
        due: "SLA 将在 {time} 到期",
        remaining: "剩余 {time}",
      },
      stats: {
        patientsInView: {
          label: "当前列表患者",
          help: "匹配您的筛选条件",
        },
        highPriority: {
          label: "高优先级",
          help: "高或严重警报",
        },
        unreadMessages: {
          label: "未读消息",
          help: "等待您处理的会话",
        },
        pendingInvites: {
          label: "待处理邀请",
          help: "需要跟进的访问权限变更",
        },
      },
      controls: {
        title: "队列控制",
        description: "调整筛选、搜索患者并刷新视图。",
        searchPlaceholder: "搜索患者",
        searchAriaLabel: "搜索患者",
        searchButton: "搜索",
        sortAriaLabel: "排序队列",
        sortPlaceholder: "排序队列",
        sortOptions: {
          attention: "默认排序",
          severity: "最高严重程度",
          unread: "最多未读项",
          name: "姓名 A–Z",
        },
        refresh: "刷新队列",
        refreshing: "刷新中…",
        configureAlerts: "配置提醒",
      },
      filters: {
        labels: {
          all: "全部",
          unread: "未读",
          high: "高优先级",
          "pending-invite": "待处理邀请",
        },
        descriptions: {
          all: "所有当前存在关注信号的患者。",
          unread: "有未读支持消息的患者。",
          high: "仅显示高/严重级别警报。",
          "pending-invite": "未接受的邀请或需要跟进的访问权限变更。",
        },
      },
      empty: {
        title: "暂无需要关注的患者",
        description: "当有新消息、任务或文档到达时，它们会自动出现在这里。",
      },
      pagination: {
        template: "第 {page}/{totalPages} 页 · 共 {total}{unit}",
        unitSingular: " 位患者",
        unitPlural: " 位患者",
        previous: "上一页",
        next: "下一页",
      },
      patientCard: {
        needsAttention: "需要关注",
        counts: {
          messages: "消息",
          tasks: "任务",
          documents: "文档",
        },
        openWorkspace: "打开工作区",
        openWorkspaceAria: "打开 {name} 的工作区",
      },
      attentionSummary: {
        unread_message: {
          label: "未读消息",
          singular: "1 条未读消息",
          pluralTemplate: "{count} 条未读消息",
        },
        overdue_todo: {
          label: "逾期任务",
          singular: "1 个逾期任务",
          pluralTemplate: "{count} 个逾期任务",
        },
        due_soon_todo: {
          label: "即将到期任务",
          singular: "1 个即将到期任务",
          pluralTemplate: "{count} 个即将到期任务",
        },
        new_document: {
          label: "新文档",
          singular: "1 份新文档",
          pluralTemplate: "{count} 份新文档",
        },
        manual_review: {
          label: "人工复核",
        },
        pending_invite: {
          label: "待处理邀请",
        },
        guideline_alert: {
          label: "指南解读提醒",
        },
        compliance_audit: {
          label: "合规审计",
        },
      },
      attentionReasons: {
        unread_message: "未读消息",
        overdue_todo: "逾期任务",
        due_soon_todo: "即将到期任务",
        new_document: "新文档",
        manual_review: "人工复核",
        pending_invite: "待处理邀请",
        guideline_alert: "指南解读提醒",
        compliance_audit: "合规审计",
      },
      attentionReasonDescriptions: {
        unread_message: "患者或照护团队成员发送了尚未确认的新消息。",
        overdue_todo: "分配给该患者的支持任务已逾期。",
        due_soon_todo: "任务将在48小时内到期。",
        new_document: "最近上传的文档需要审核或批准提取。",
        manual_review: "管理员或自动流程将该患者标记为需要人工审核。",
        pending_invite: "邀请尚未接受且即将到期。",
        guideline_alert: "指南或第二诊疗意见的结果需要关注。",
        compliance_audit: "合规或安全部门标记了需要调查的异常活动。",
      },
    },
    layout: {
      metaTitle: "患者工作区",
      backToPatients: "返回患者列表",
      overviewDescription: "此患者的工作区概览与协作中心。",
      fallbackPatientName: "患者",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "偏好姓名",
      preferredNameFallback: "未设置",
      signedInAsLabel: "当前账号",
      signedInAsFallback: "照护团队",
      primaryDiagnosisLabel: "主要诊断",
      primaryDiagnosisFallback: "未记录",
      contextPrompt: "需要更多背景信息吗？",
      manageSupportTeam: "管理照护团队",
      shortcuts: {
        title: "工作区快捷入口",
        description: "快速跳转到常用标签页与工具。",
      },
      categories: {
        overview: "概览",
        care: "护理协调",
        clinical: "临床分析",
        aiTools: "AI 智能",
        settings: "设置",
        navigation: "工作区菜单",
        patientWorkspace: "患者工作区",
      },
      tabs: {
        summary: "摘要",
        documents: "文档",
        messages: "消息",
        tasks: "任务",
        access: "访问权限",
        "research-contribution": "研发贡献",
        guidelines: "指南解读",
        trials: "临床试验",
        biomarkers: "生物标志物",
        timeline: "时间线",
        assistant: "AI助手",
        "self-reports": "自主报告",
        "deep-search": "深度搜索",
        "second-opinion": "第二诊疗意见",
        "molecular-tumor-board": "分子病理学解读",
      },
    },
    molecularTumorBoard: {
      cardTitle: "分子病理学解读",
      cardDescription: "查看患者的分子病理学解读报告。",
      viewOnlyTitle: "仅限查看权限",
      viewOnlyDescription:
        "您对该患者的分子病理学解读报告具有只读权限。您无法生成或刷新报告。",
      sourcesTitle: "所需报告",
      sourcesDescription: "在生成解读之前，必须提供（并已提取）这些报告。",
      historyTitle: "历史记录",
      historyDescription: "之前的分子病理学解读报告。",
      empty: "暂无分子病理学解读报告。",
      reportTitle: "报告",
      reportDescription: "查看最新分子病理学分析的状态和生成的解读。",
    },
    assistant: {
      bannerTitle: "患者 AI助手对话记录（只读）",
      bannerDescription:
        "您正在查看患者的AI助手对话历史。照护团队无法代表患者发送消息。",
      cardTitle: "AI助手",
      cardDescription: "查看患者与 AI助手的对话。",
      empty: "患者尚未开始任何AI助手对话。",
      sidebarTitle: "会话列表",
      threadFallbackTitle: "未命名会话",
      startedTemplate: "开始于 {distance}",
      selectThread: "选择会话以查看消息",
      noMessages: "此会话暂无消息。",
      readOnlyNote: "这是患者会话的只读视图。照护团队无法在此会话中发送消息。",
    },
    messages: {
      noThreadTitle: "消息会话",
      noThreadDescription: "尚未与该患者建立对话。发送第一条消息以开启会话。",
      conversationTitleTemplate: "与 {name} 的对话",
      unreadBadgeTemplate: "{count} 条未读",
      emptyState: "暂无消息。请在下方开始对话。",
      senderLabels: {
        patient: "患者",
        you: "我",
      },
      statusLabels: {
        sending: "发送中",
        read: "已读",
        sent: "已发送",
        delivered: "已送达",
      },
      statusAriaTemplate: "消息 {status}",
      errors: {
        "patient-id-required": "需要患者 ID。",
        "invalid-request": "请求无效",
        "content-required": "消息内容不能为空",
        "send-failed": "发送消息失败",
        "invalid-action": "操作无效",
        "manage-required": "权限不足。需要管理权限。",
      },
      selectThreadPrompt: "选择会话查看消息",
      quickRepliesLabel: "快捷回复：",
      quickRepliesPlaceholder: "选择模板",
      textareaPlaceholder: "输入消息…",
      send: "发送",
      sending: "正在发送…",
      cannedResponses: {
        followUp: {
          label: "需要跟进",
          content: "您好，关于这一点需要跟进。方便提供更多细节吗？",
        },
        documentsReviewed: {
          label: "文件已查看",
          content: "文件已查阅，一切正常。如有疑问请随时告知。",
        },
        appointmentReminder: {
          label: "预约提醒",
          content: "温馨提醒您即将到来的预约，请确认是否能够参加。",
        },
        thankYou: {
          label: "谢谢",
          content: "感谢您分享的信息。我会尽快查看并回复。",
        },
      },
      formatRelativeFallbacks: {
        unknown: "未知",
        recently: "最近",
      },
      threadStartedTemplate: "开始于 {distance}",
      noConversationSelected: "选择会话查看消息",
    },
    guidelines: {
      viewOnlyTitle: "仅查看权限",
      viewOnlyDescription:
        "您对该患者的指南解读内容只有只读权限，无法触发新的分析或选择指南解读。",
      cardTitle: "NCCN 指南解读分析",
      cardDescription: "查看基于 NCCN 临床实践指南解读的分析结果。",
      languageToggle: {
        legend: "显示语言",
        modes: {
          patient: "患者语言",
          my: "我的语言",
        },
        translating: "正在翻译…",
        automatedNotice:
          "自动翻译 — 未经人工验证。在做出决策前，请与患者原始语言报告进行比对。",
        errors: {
          translationFailed: "无法翻译报告。请重试。",
        },
      },
      noReport: "暂无完整报告数据。",
      generatedTemplate: "生成于 {time}",
      unknownTime: "未知",
      caregiverReport: {
        summaryTitle: "照护者支持简报",
        readinessTemplate: "准备度 {score}%",
        tumorGuidelineTitle: "NCCN 肿瘤指南解读分析",
        tumorGuidelineDescription:
          "查看诊断、分期、生物标志物、治疗路径和时间线，确保照护支持始终与肿瘤治疗计划保持一致。",
        clarifyTitle: "在照护变得更困难前先澄清",
        clarifyWithCareTeam: "与照护团队澄清",
        watchlistTitle: "观察清单和升级处理",
        watchNow: "重点观察",
        trackOverTime: "持续跟踪",
        longerTermConcern: "较长期关注",
        watchlistEmpty:
          "未生成具体观察清单。在假设无需监测之前，请先与肿瘤团队核对照护计划。",
        careCadenceTitle: "照护节奏和治疗时间线",
        cadenceEmpty:
          "未生成照护节奏。请询问照护团队在就诊前、治疗后以及症状变化时应监测什么。",
        coordinationTitle: "准备和协调计划",
        coordinationEmpty:
          "未生成准备步骤。请询问肿瘤团队在下次就诊或治疗前需要安排什么。",
        tasks: "任务",
        cautions: "注意事项",
        whyItMatters: "为什么重要",
        preparationSteps: "准备步骤",
        questionsTitle: "给照护团队的问题",
        supportTitle: "照护者支持",
        nutritionTitle: "营养和舒适",
        supportActions: "支持行动",
        stressTitle: "压力和备用支持",
      },
      toasts: {
        analysisStarted: "已开始指南解读分析。",
      },
      emptyState: {
        noGuidelineSelected: "尚未选择指南解读。",
        selectGuidelineButton: "选择指南解读",
        noAnalysisYet: "该指南解读暂无分析结果。",
        runAnalysisButton: "运行分析",
      },
      selectorDialog: {
        title: "选择指南解读",
        description: "选择要运行分析的指南解读。",
      },
    },
    timeline: {
      cardTitle: "患者健康时间线",
      cardDescription: "按时间查看患者的健康事件与里程碑。",
      viewOnly: {
        title: "仅查看权限",
        description:
          "您对该患者的时间线只有只读权限，无法新增或修改时间线事件。",
      },
      filters: {
        eventTypeLabel: "事件类型",
        viewLabel: "视图",
      },
      empty: "未找到该患者的时间线事件。",
      mockEvents: {
        initialConsultation: {
          title: "初次就诊",
          description: "首次会面讨论症状和病史",
        },
        bloodWorkResults: {
          title: "血液检查结果",
          description: "已完成全血细胞计数和代谢生化检查",
        },
        mriScan: {
          title: "MRI 扫描",
          description: "进行 MRI 检查以评估关节损伤",
        },
        treatmentPlanStarted: {
          title: "开始治疗计划",
          description: "已启动物理治疗和用药方案",
        },
        progressReview: {
          title: "进展复查",
          description: "每月复查以监测治疗进展",
        },
        biomarkerUpdate: {
          title: "生物标志物更新",
          description: "炎症指标显示改善",
        },
        medicalDocumentUpload: {
          title: "上传医疗文件",
          description: "已上传专科转诊报告",
        },
        medicationInteractionAlert: {
          title: "警报：药物相互作用",
          description: "检测到当前用药之间可能存在相互作用",
        },
        followUpAppointment: {
          title: "复诊预约",
          description: "与初级保健医生做季度复查",
        },
        newPrescription: {
          title: "新处方",
          description: "已更新药物处方",
        },
      },
    },
    biomarkers: {
      cardTitle: "患者生物标志物",
      cardDescription: "跟踪并监测患者的检验结果与生物标志物趋势。",
      viewOnlyTitle: "仅查看权限",
      viewOnlyDescription:
        "您对该患者的生物标志物只有只读权限，无法添加新读数。",
      empty: "未找到该患者的生物标志物读数。",
      recentReadings: "近期读数",
      trends: "趋势",
      trendsPanel: {
        empty: "暂无生物标志物趋势。",
        descriptionFallback: "暂无描述。",
      },
      metrics: {
        trackedSingular: "已跟踪指标",
        trackedPlural: "已跟踪指标",
        flaggedSingular: "异常值",
        flaggedPlural: "异常值",
      },
      table: {
        empty: "暂无读数。",
        headers: {
          biomarker: "生物标志物",
          value: "数值",
          referenceRange: "参考范围",
          date: "日期",
          status: "状态",
        },
        status: {
          outOfRange: "超出范围",
          normal: "正常",
          notAssessed: "尚未评估",
          qualitative: "定性",
        },
        referenceRangeNa: "不适用",
      },
    },
    selfReports: {
      addReport: {
        trigger: "添加记录",
        title: "添加自主报告",
        description: "为该患者记录一条新的自主报告。",
        fieldLabels: {
          category: "类别",
          categoryPlaceholder: "选择类别",
          symptom: "症状",
          symptomPlaceholder: "例如：轻微头痛",
          notes: "备注（可选）",
          notesPlaceholder: "补充说明",
          severity: "严重程度",
          severityPlaceholder: "选择严重程度",
          recordedAt: "记录日期",
        },
        actions: {
          cancel: "取消",
          submit: "添加",
          submitting: "添加中…",
        },
      },
      toasts: {
        success: "自主报告已添加",
        error: "添加自主报告失败",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "仅查看权限",
        description: "您对该患者的深度搜索只有只读权限，无法发起新搜索。",
      },
      cardTitle: "深度文献检索",
      cardDescription: "检索医学文献，获取与患者相关的洞察。",
      actions: {
        newSearch: "新建搜索",
      },
      history: {
        title: "搜索历史",
      },
      newSearch: {
        heading: "开始新搜索",
      },
      messages: {
        manageRequired: "需要管理权限才能发起新搜索。",
        empty: "暂无搜索记录。创建新搜索以开始。",
        selectFromHistory: "从历史记录中选择一项以查看结果。",
      },
      toasts: {
        started: "深度搜索已开始",
        failed: "启动搜索失败",
        permission: "需要管理权限才能运行搜索",
      },
      errors: {
        "query-required": "查询内容不能为空。",
        "start-failed": "启动搜索失败。",
      },
      failed: {
        title: "搜索失败",
        description: "搜索发生错误，请重试。",
      },
    },
    marketplace: {
      overview: {
        title: "研发贡献监管",
        descriptionTemplate: "查看 {name} 的活动邀请、同意状态与导出历史。",
        stats: {
          eligibleCampaigns: "符合条件的活动",
          eligibleHint: "基于队列/人群过滤条件",
          activeConsents: "有效同意",
          activeHint: "不包含待处理或已撤回的同意",
          exportsRecorded: "导出记录",
          exportsHint: "包含排队与完成的导出",
        },
      },
      matches: {
        title: "入组匹配",
        description:
          "Polaris 自动化系统每晚刷新匹配项。在启动导出前，请使用此列表指导照护团队沟通。",
        empty: "暂无入组匹配。",
        headers: {
          campaign: "活动",
          reason: "原因",
          matched: "匹配时间",
        },
        reasonFallback: "符合筛选条件",
      },
      campaigns: {
        title: "活动邀请",
        description:
          "可在患者主页中切换同意状态。同意有效时，支持团队可在下方触发更新导出。",
        empty: "该患者暂无活动邀请。",
        headers: {
          campaign: "活动",
          organization: "机构",
          consent: "同意",
          reward: "奖励",
          updated: "更新",
          actions: "操作",
        },
        invitePending: "邀请处理中",
        independent: "独立",
      },
      consentStatus: {
        pending: "待处理",
        active: "有效",
        revoked: "已撤回",
      },
      exports: {
        title: "导出日志",
        description: "跟踪各个活动的匿名化导出与付款状态。",
        empty: "暂无导出记录。",
        headers: {
          campaign: "活动",
          exported: "导出时间",
          sections: "范围",
          records: "记录数",
          payment: "付款",
          reference: "参考号",
          download: "下载",
        },
        paymentStatus: {
          pending: "待处理",
          processing: "处理中",
          paid: "已支付",
          failed: "失败",
        },
        copyReference: "复制付款参考号",
        copied: "已复制",
        download: "下载",
        expiresLabel: "{datetime} 过期",
        linkExpired: "链接已过期",
      },
      actions: {
        export: "生成导出",
        exporting: "正在导出…",
      },
      toasts: {
        exportCreated: "导出已创建",
        exportQueued: "导出任务已排队，请在下方查看进度。",
        exportQueuedWithCount:
          "已将 {count} 条记录加入交付队列。请在下方查看完成进度。",
        exportFailed: "导出数据失败",
        referenceCopied: "参考号已复制",
        referenceCopyFailed: "无法复制参考号",
        clipboardUnavailable: "无法访问剪贴板",
      },
      common: {
        na: "不适用",
        notAvailable: "不可用",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "缺少文档上下文。",
        permission: "只有编辑者可以执行此操作。",
        "note-required": "备注不能为空。",
        "note-failed": "无法添加备注。",
        "invalid-action": "快捷操作无效。",
        "status-failed": "无法更新文档状态。",
        "job-required": "需要任务 ID。",
        "summary-review-failed": "无法保存摘要审阅记录。",
        "unsupported-action": "不支持的操作。",
      },
      success: {
        "note-added": "备注已添加。",
        "status-ready": "文档已标记为就绪。",
        "status-flagged": "文档已标记需跟进。",
        "summary-reviewed": "摘要已审阅",
      },
    },
    documents: {
      title: "文档库",
      empty: "暂无文档。建议患者上传相关记录。",
      goToWorkspace: "前往完整文档工作区",
      untitled: "无标题文档",
      mobileSummary: {
        text: "您的安全医疗记录库。AI 自动提取关键数据并为每次上传生成摘要。",
        nextStep: "查看最新摘要",
      },
      header: {
        uploadedTemplate: "{relative} 上传 · {type}",
      },
      metadata: {
        title: "元数据",
        type: "类型",
        source: "来源",
        priority: "优先级",
        uploaded: "上传时间",
        uncategorized: "未分类",
      },
      loading: "正在加载文档洞察…",
      summary: {
        title: "AI 摘要",
        pending: "摘要待生成。",
        review: "标记摘要已审阅",
        helper: "仅记录对摘要和要点的审阅，不代表逐项核实临床事实。",
        reviewed: "摘要已审阅",
        reviewedTemplate: "{team} 于 {relative} 审核",
        reviewedByTeam: "照护团队",
      },
      processing: {
        title: "处理状态",
        jobStatus: "任务状态",
        stage: "阶段",
        queuedAt: "排队时间",
        completedAt: "完成时间",
        queued: "已排队",
        inProgress: "处理中",
        lastError: "最近错误：{error}",
      },
      notes: {
        title: "内部备注",
        placeholder: "添加内部备注…",
        save: "保存备注",
        empty: "暂无备注。",
        authorTemplate: "作者：{author}",
        supportAuthor: "照护团队",
      },
      footer: {
        openDetails: "打开完整详情",
        markReady: "标记为就绪",
        flagFollowUp: "标记需跟进",
        readOnly:
          "您可以查看该文档，但只有编辑者可以批准 AI 提取或更新元数据。",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "仅查看权限",
        description: "您对该患者的第二诊疗意见只有只读权限，无法生成新报告。",
      },
      cardTitle: "AI 第二诊疗意见",
      cardDescription: "查看基于患者指南解读分析生成的 AI 第二诊疗意见报告。",
      languageToggle: {
        legend: "显示语言",
        modes: {
          patient: "患者语言",
          my: "我的语言",
        },
        translating: "正在翻译…",
        automatedNotice:
          "自动翻译 — 未经人工验证。在做出决策前，请与患者原始语言报告进行比对。",
        errors: {
          translationFailed: "无法翻译报告。请重试。",
        },
      },
      toasts: {
        started: "第二诊疗意见报告生成已开始",
        alreadyLatest: "最新报告已与当前输入匹配。",
        failed: "生成报告失败",
      },
      errors: {
        server_config: "服务器配置错误，请重试。",
        unexpected_error: "发生意外错误。",
        unknown_intent: "未知请求。",
        missing_guideline: "请先确认病历中的原发肿瘤类型，再申请第二诊疗意见。",
        missing_analysis_context: "缺少分析上下文。",
      },
      messages: {
        noAnalyses:
          "未找到指南解读分析。请先运行指南解读分析，再请求第二诊疗意见。",
        manageRequired: "需要管理权限才能生成新的第二诊疗意见报告。",
      },
      form: {
        analysisLabel: "选择指南解读分析",
        notAvailable: "不适用",
        questionLabel: "可选问题",
        questionPlaceholder: "为第二诊疗意见提出一个具体问题…",
      },
      actions: {
        generate: "生成第二诊疗意见",
      },
      report: {
        title: "第二诊疗意见报告",
        subtitleTemplate: "基于 {guideline} 分析",
        badge: "已生成",
      },
    },
    access: {
      permission: {
        title: "您的权限级别",
        labels: {
          limitedManage: "部分管理权限",
          admin: "管理员",
          edit: "可管理",
          view: "仅查看",
          none: "无直接访问",
        },
        status: {
          fullAccess: "完全访问",
          waiting: "等待邀请被接受",
        },
        request: {
          title: "需要管理文档或任务？",
          description: "申请更高权限，由患者审批。",
          buttons: {
            default: "申请管理权限",
            requesting: "申请中…",
            sent: "已发送申请",
          },
          success: "申请已提交，系统将通知患者进行审核。",
          errorFallback: "无法提交申请。",
          errors: {
            "patient-id-required": "需要患者 ID。",
            "only-caregiver": "只有照护团队成员可以申请管理权限。",
            "relationship-not-found": "未找到照护团队关系。",
            "caregiver-not-active":
              "只有处于有效状态的照护团队成员才能申请管理权限。",
            "already-has-manage-access": "您已拥有管理权限。",
            "request-failed": "无法提交申请。",
            "unsupported-action": "不支持的操作。",
          },
        },
      },
      caregivers: {
        title: "照护团队访问权限",
        empty: "目前没有与此患者相关联的照护团队成员。",
        pendingName: "待处理的支持成员",
        pendingEmail: "等待接受邀请",
        acceptedAtTemplate: "{relative} 已接受",
        invitedAtTemplate: "{relative} 已邀请",
      },
      audit: {
        title: "近期活动",
        timeframeLabel: "时间范围",
        timeframePlaceholder: "时间范围",
        filterLabel: "筛选",
        filterPlaceholder: "全部活动",
        timeframes: {
          all: "全部时间",
          "24h": "最近 24 小时",
          "7d": "最近 7 天",
          "30d": "最近 30 天",
        },
        filters: {
          all: "全部活动",
        },
        empty: {
          none: "尚未记录任何工作区活动。",
          filtered: "没有符合筛选条件的活动。",
        },
        actorFallback: "系统",
        resourceIdLabel: "资源 ID：{id}",
        actions: {
          showMore: "显示更多",
          showLess: "收起",
        },
        roles: {
          admin: "管理员",
          patient: "患者",
          supportTeam: "照护者",
          unknown: "未知",
        },
        resourceTypes: {
          patient_workspace: "患者工作区",
          document: "文档",
          message: "消息",
          message_thread: "消息会话",
          task: "任务",
          caregiver_access: "照护者访问权限",
          audit_log: "审计日志",
          data_campaign: "数据活动",
          credits: "积分",
        },
      },
      relationshipStatus: {
        accepted: "已关联",
        pending: "待处理",
        revoked: "已撤销",
        unknown: "未知",
      },
      relativeFallback: "最近",
    },
    summary: {
      overview: {
        label: "患者概览",
        diagnosisLabel: "主要诊断：{diagnosis}",
        buttons: {
          documents: "文档",
          tasks: "任务",
          messages: "消息",
        },
      },
      clinicalSummary: {
        title: "临床摘要",
        regenerate: "重新生成",
        regeneratingToast: "正在重新生成临床摘要…",
        generating: "正在生成…",
        delayed: "处理延迟，正在自动重试…",
        failed: "无法生成临床摘要。",
        queueFailed: "无法将临床摘要任务加入队列。",
        regenerateFailed: "无法重新生成临床摘要。",
        empty: "临床摘要尚不可用。",
        noSnapshot: "没有可用的患者快照上下文。",
      },
      insights: {
        guideline: {
          title: "指南解读洞察",
          empty: "该患者尚未生成指南解读分析。",
          cta: "查看指南解读",
        },
        secondOpinion: {
          title: "第二意见",
          empty: "该患者尚未生成第二诊疗意见报告。",
          cta: "查看报告",
        },
      },
      documents: {
        title: "近期文档",
        empty: "尚未上传文档。",
        metaTemplate: "{status} • {relative}",
        viewAll: "查看所有文档",
      },
      tasks: {
        title: "未完成任务",
        empty: "暂无未完成支持任务。",
        dueTemplate: "{relative} 到期",
        noDueDate: "无到期日",
        viewAll: "查看所有任务",
        openMessages: "打开消息",
      },
      messages: {
        title: "消息",
        unreadTemplate: "有 {count} 条未读消息{suffix}等待您回复。",
        unreadSuffixPlural: "",
        caughtUp: "已全部处理—没有未读消息。",
        recentEmpty: "暂无对话。请在“消息”标签页开启会话。",
        viewAll: "查看所有消息",
      },
      insightCard: {
        updatedTemplate: "{relative} 更新",
        noActivity: "无活动",
      },
      relativeFallbacks: {
        unknown: "未知",
        recently: "最近",
      },
    },
    trials: {
      viewOnlyTitle: "仅查看权限",
      viewOnlyDescription:
        "您对该患者的临床试验只有只读权限，无法发起新的匹配。",
      cardTitle: "临床试验匹配",
      toasts: {
        started: "临床试验匹配已开始",
        failed: "启动匹配失败",
      },
      status: {
        running: "匹配进行中",
        lastRun: "上次匹配",
        completedTemplate: "{distance} 完成",
        failed: "上次尝试失败",
        processing: "正在处理临床试验…",
      },
      matches: {
        none: "暂无临床试验结果。",
        singular: "上次运行保存了 1 个临床试验。",
        plural: "上次运行保存了 {count} 个临床试验。",
      },
      assessment: {
        label: "评估深度",
        optionTemplate: "前 {count} 个临床试验{s}",
        description: "我们将深入评估前 {limit} 个临床试验。",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "每段癌症旅程的温柔陪伴。",
          subtitle:
            "Polaris 汇集你的资料，标出需要关注的要点，并让你的照护团队保持一致，让决策更踏实——不再仓促。",
          primaryCta: {
            label: "登录",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "探索旅程",
            to: "#journey",
          },
          reassurance:
            "患者控制访问权限 • 工作流程链接来源 • 建议由临床医生复核",
        },
        promises: [
          {
            title: "读懂每一份文档",
            body: "用通俗易懂的解读与临床背景，把出院小结、病理报告和化验单变成你可以采取的下一步。",
          },
          {
            title: "一起提前一步",
            body: "一眼看到即将到来的预约、任务与生物标志物变化，然后把简报分享给支持你的人。",
          },
          {
            title: "自信提问",
            body: "Polaris 助手解释结果、起草沟通要点，并记住团队讨论内容，让你不必从零开始。",
          },
        ],
        journey: {
          heading: "Polaris 如何陪你同行",
          lead: "从第一次上传到每一次随访，我们为你降低噪音，让你更从容地呼吸。",
          steps: [
            {
              stage: "01",
              title: "收集与整理",
              description:
                "上传 PDF、扫描件或邮件截图。Polaris 安全保存原件，并自动构建结构化档案。",
              helper: "把你已有的资料带来就行——无需手动录入。",
            },
            {
              stage: "02",
              title: "看见重点",
              description:
                "关键化验值、治疗里程碑与 AI 摘要并排呈现，让你始终掌握最新进展。",
              helper: "时间线、生物标志物趋势与文档会为你和医疗团队保持同步。",
            },
            {
              stage: "03",
              title: "为就诊做准备",
              description:
                "生成就诊简报，包含要问的问题、需要提及的变化，以及可参考的 NCCN 对齐指南。",
              helper: "可安全下载或分享给将参加就诊的任何人。",
            },
            {
              stage: "04",
              title: "共享并共同决策",
              description:
                "邀请照护团队进入受控工作区，或按你的意愿向研究贡献匿名数据。",
              helper: "你决定谁能看到什么——同意可细分、可撤回，并会记录在案。",
            },
          ],
        },
        careNetwork: {
          heading: "也为你的团队提供支持",
          lead: "癌症并不只发生在一个人身上。Polaris 让每个人保持同步，而不增加你的负担。",
          points: [
            {
              title: "共享简报",
              body: "把定制化摘要发送给家人或朋友，让他们带着信息来、带着准备去帮忙。",
            },
            {
              title: "私密笔记",
              body: "记录感受、添加问题或记录医生建议——照护团队只会看到你分享的部分。",
            },
            {
              title: "紧急时刻更清晰",
              body: "为急诊或新专科就诊打印或导出一页式治疗概览。",
            },
          ],
          note: "随时在患者模式与照护团队模式之间切换。Polaris 会根据你的角色调整语言、建议与提醒。",
        },
        metrics: [
          {
            label: "就诊前节省的分钟数",
            value: "36",
          },
          {
            label: "已转为通俗语言的文档",
            value: "1,200+",
          },
          {
            label: "受邀加入 Polaris 工作区的照护团队成员",
            value: "900+",
          },
        ],
        trust: {
          heading: "为赢得信任而设计",
          lead: "我们将现代 AI 与临床防护结合，让你始终知道洞察来自哪里。",
          badges: [
            {
              label: "数据仍归你所有",
              body: "患者自有存储，具备明确的同意控制；静态与传输全程加密。",
            },
            {
              label: "可解释的 AI",
              body: "每条建议都会引用来源文档、NCCN 指南或试验标准作为依据。",
            },
            {
              label: "专家对齐",
              body: "与肿瘤学专家共同开发，并与 NCCN 标准对齐，让交流始终基于证据。",
            },
          ],
        },
        dataTransparency: {
          heading: "你的数据，由你掌控",
          description:
            "我们设计 Polaris 让你清晰看到信息如何使用，并可随时改变决定。",
          points: [
            {
              title: "一个同意控制台",
              body: "查看每一次研究请求、即时撤回访问，并实时查看付款状态。",
            },
            {
              title: "审计就绪的历史记录",
              body: "每次文档下载、AI 运行与照护团队共享都会记录，便于你日后查看或导出。",
            },
            {
              title: "透明的 AI 成本",
              body: "我们展示 token 使用与处理细节，帮助你理解自动化带来的价值与成本。",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris 把一整文件夹的资料变成了清晰的就医故事。我和妹妹终于能更有准备地走进每一次复诊。",
          attribution: "Maya 与 Lina：共同面对 II 期乳腺癌",
        },
        outro: {
          heading: "准备好更从容地面对接下来了吗？",
          body: "创建安全的工作区，邀请支持你的人，让 Polaris 帮你把一切整理好。",
          primaryCta: {
            label: "创建账号",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "登录",
            to: "/auth/sign-in",
          },
          note: "无需付款。带上你已有的资料——我们从那里开始。",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "今日 Polaris 概览",
        todaysBriefLead:
          "这是关于你的文档、预约与生物标志物的最新情况。按需取用，随时查看。",
        assistantTagline:
          "Polaris 助手可以总结文档、解释化验变化，并为下次就诊起草沟通要点。",
        metricLabels: {
          pendingDocuments: "待审核项目",
          upcomingEvents: "已安排的预约",
          assistantStatus: "指南分析状态",
          totalDocuments: "已整理的文档",
          careTeam: "护理圈成员",
          biomarkers: "追踪的生物标志物",
          assistantResponses: "本周 AI 回复",
        },
        aiSummaryCallToActions: [
          "查看近期文档",
          "检查生物标志物",
          "记录你的感受",
        ],
        encouragement:
          "进展并非一条直线。Polaris 帮你把事情整理好，让你在需要时专注于休息。",
      },
      reminderContent: {
        title: "温柔地保持节奏",
        description:
          "设置让你感受到支持的频率与渠道——邮件摘要、短信提醒或应用内打卡。",
        cadenceLabels: {
          daily: "每日打卡",
          weekly: "每周回顾",
          monthly: "每月概览",
        },
        channelDescriptions: {
          email: "邮件提醒会汇总新文档、即将到来的预约与化验亮点。",
          sms: "短信提醒会在你离开电脑时轻柔送达。",
          push: "当你登录网页应用时会出现推送通知。",
        },
        previewHeading: "提醒示例",
        previewBody:
          "早上好！一份新的化验结果已可查看。明天 14:30：North Clinic 肿瘤科复诊。点按就能在 Polaris 打开你的文档。",
      },
    },
  },
  dashboard: {
    title: "主页",
    uploadDocument: "上传记录",
    reviewTimeline: "查看时间线",
    inviteSupportTeam: "邀请他人",
    getSecondOpinion: "第二意见",
    greeting: "您好，{preferredName}！",
    greetingFallback: "你好！",
    header: {
      assistant: {
        ready: "AI助手已就绪",
        inactive: "AI助手未激活",
        lastSessionTemplate: "上次会话 {timestamp}",
        promptsTemplate: "提问 {count}",
        promptsThisWeekLabel: "本周提问",
        repliesTemplate: "回复 {count}",
      },
      careCircle: {
        label: "护理圈",
        membersSingular: "{count} 位护理圈成员",
        membersPlural: "{count} 位护理圈成员",
      },
      quickActions: "快捷操作",
    },
    sidebar: {
      patientHub: "患者中心",
      carePlanVersionTemplate: "护理计划 v{version}",
      items: {
        overview: "主页",
        supportTeam: "护理圈",
        documents: "我的记录",
        selfReports: "症状笔记",
        todos: "任务",
        messages: "消息",
        timeline: "时间线",
        biomarkers: "化验结果",
        guidelines: "护理指引",
        deepSearch: "研究",
        molecularTumorBoard: "基因报告解读",
        trials: "临床试验",
        assistant: "助手",
        marketplace: "研究贡献",
        explore: "探索",
      },
    },
    bottomNav: {
      ariaLabel: "移动端底部导航",
      items: {
        home: "主页",
        assistant: "助手",
        documents: "记录",
        todos: "任务",
        timeline: "时间线",
        explore: "探索",
        messages: "消息",
        patients: "患者",
        more: "更多",
      },
    },
    explore: {
      breadcrumb: "探索",
      pageTitle: "探索工具",
      pageDescription: "当您准备了解更多细节时，可以使用这些额外工具。",
      hisExport: "EMR 临床输入",
      hisExportDescription:
        "生成有源可溯的临床草案，供持照临床医生在用于 HIS/EMR 之前进行审查。",
      hisExportRequiresGuideline: "请先运行指南分析以启用此功能。",
      hisExportUnavailable: "在来源验证和持照临床医生审查控制到位前不可用。",
      hisExportGuidelineDate: "基于 {date} 的指南分析",
      patientEducation: "患者教育报告",
      patientEducationDescription: "生成便于患者带回家的通俗报告。",
      proFeatureCost: "{credits} 积分",
      hisExportFields: {
        diagnosis: "诊断",
        staging: "分期",
        treatmentPlan: "治疗计划",
        medications: "用药",
        biomarkers: "生物标志物",
        narrative: "叙述",
      },
      copyToClipboard: "复制到剪贴板",
      copiedToClipboard: "已复制！",
      downloadPdf: "下载 PDF",
      openTool: "打开",
      runAll: {
        title: "运行所有分析",
        description: "同时启动指南、第二诊疗意见、临床试验及分子分析。",
        button: "运行全部",
        running: "启动中…",
        earlierSnapshot:
          "这些结果基于较早的患者快照。请开始新的运行以包含更新的记录。",
        noGuidelineNotice: "未找到适用于此患者快照的受支持指南。",
        statuses: {
          notApplicable: "不适用",
          guidelineUnavailable: "不可用 — 需要受支持的指南",
        },
        secondOpinionErrors: {
          incomplete: "报告在完成前中断，因此未发布。",
          missingSections: "报告缺少必需部分，因此未发布。",
          diagnosticReview: "诊断复核未能通过安全验证。",
          treatmentReview: "治疗复核未能通过安全验证。",
          actionSections: "行动建议部分未能通过安全验证。",
          invalid: "报告未能通过安全验证。",
          retry: "重试",
        },
        conditionTieDescription:
          "记录中包含多个可能的原发诊断。运行分析前，请选择由医疗团队确认的诊断。",
        verificationReminder: {
          title: "核对提取的信息",
          description:
            "AI 提取的信息可能不完整或不准确。使用这些分析前，请与原始记录进行核对。",
        },
        toasts: {
          started: "分析已启动，正在运行。",
          partialFailureTemplate: "部分启动成功。以下分析启动失败：{tools}。",
          allFailedTemplate: "无法启动分析。启动失败：{tools}。",
          noRecommendations: "指南建议尚未准备就绪，请稍后再试。",
          paymentRequired: "积分不足，无法运行所有分析。",
          failed: "目前无法运行所有分析。",
        },
      },
      tools: {
        guidelines: {
          description:
            "将您的记录与标准护理指引对照，并获得可向医生提问的问题。",
        },
        secondOpinion: {
          description: "结构化的回顾，帮助您找出值得与医生讨论的重点。",
        },
        deepSearch: {
          description: "搜索并总结医学研究，并附带引用来源。",
        },
        trials: {
          description: "探索可能与您的诊断和病史匹配的临床试验。",
        },
        molecularTumorBoard: {
          description: "用更清晰、易懂的语言理解基因与病理报告。",
        },
        selfReports: {
          description: "记录症状、副作用以及您的感受变化。",
        },
        messages: {
          description: "与您的照护团队安全发送消息。",
        },
        marketplace: {
          description: "可选地在同意后将数据贡献给研究项目。",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "支持团队",
      recentPatients: "最近患者",
      supportHub: "支持中心",
      proxyPatients: "代理患者",
      proxyPatientsCountTemplate: "代理患者 ({count})",
      patientsCountTemplate: "我支持的人（{count}）",
      items: {
        overview: "主页",
        myPatients: "我支持的人",
        todos: "任务",
        messages: "消息",
      },
      roleCard: {
        title: "支持角色",
        description:
          "您可以查看共享记录并安全发送消息，具体取决于每个人授予的访问权限。",
      },
    },
    access: {
      audit: {
        title: "近期活动",
        timeframeLabel: "时间范围",
        timeframePlaceholder: "时间范围",
        filterLabel: "筛选",
        filterPlaceholder: "所有活动",
        timeframes: {
          all: "全部时间",
          "24h": "最近 24 小时",
          "7d": "最近 7 天",
          "30d": "最近 30 天",
        },
        filters: {
          all: "所有活动",
        },
        empty: {
          none: "暂无工作区活动记录。",
          filtered: "没有符合筛选条件的活动。",
        },
        actorFallback: "系统",
        actions: {
          showMore: "显示更多",
          showLess: "收起",
        },
        roles: {
          admin: "管理员",
          patient: "患者",
          supportTeam: "照护者",
          unknown: "未知",
        },
        resourceTypes: {
          patient_workspace: "患者工作区",
          document: "文档",
          message: "消息",
          message_thread: "消息会话",
          task: "任务",
          caregiver_access: "照护者访问权限",
          audit_log: "审计日志",
          data_campaign: "数据活动",
          credits: "积分",
        },
      },
      relativeFallback: "最近",
    },
    overview: {
      title: "您的主页",
      breadcrumb: "主页",
      welcomeBack: "欢迎回来",
      healthSummary: "以下是您的健康状况概览。",
      mobileSummary: {
        withFlaggedBiomarkers: "您的化验结果需要关注：已标记 {count} 项。",
        withTasks: "您有 {count} 个待处理任务需要查看。",
        withDocuments: "您的最新记录正在处理中。",
        allClear: "一切看起来都很好。请到时间线查看更新。",
        nextStep: "查看详情",
      },
      nextSteps: {
        firstTimeTitle: "从这里开始",
        firstTimeDescription: "上传您的第一份记录，我们会帮您整理关键信息。",
        title: "下一步",
        description: "一份简短清单，帮您更有条理。",
        allSetTitle: "已设置完成",
        allSetDescription: "选择您接下来想做的事。",
        progressTemplate: "已完成 {completed}/{total}",
        addTask: "添加任务",
        steps: {
          upload: "上传记录",
          reviewProcessed: "等待并查看已处理的记录内容",
          invite: "邀请他人加入您的护理圈",
          tasksOrNotes: "添加任务或症状笔记",
        },
      },
      pendingReviews: "待办事项",
      document: "文档",
      documents: "文档",
      upcomingEvents: "即将到来的事件",
      none: "无",
      assistantStatus: "指南解读分析状态",
      ready: "就绪",
      wakingUp: "唤醒中",
      totalDocuments: "文档总数",
      timelineEventsTracked: "已追踪的时间线事件",
      biomarkersTracked: "已追踪的生物标志物",
      selfReportsThisWeek: "本周自主报告",
      latestDocuments: "最新文档",
      latestDocumentsDescription: "您最近上传的文档及其状态。",
      buildYourHealthRecord: "建立您的健康档案",
      buildYourHealthRecordDescription:
        "从上传您的第一份医疗记录开始。Polaris 将自动整理并为您生成摘要和时间线条目。",
      uploadDocumentAction: "上传文档",
      autoExtractTip:
        "Polaris 自动提取诊断、药物和生物标志物，使它们在几秒钟内出现在中心。",
      untitledDocument: "无标题文档",
      uploaded: "已上传",
      recentTimelineEvents: "最近的时间线事件",
      recentTimelineEventsDescription: "您健康旅程中的关键里程碑和活动。",
      timelineStartsHere: "您的健康时间线由此开启",
      timelineStartsHereDescription:
        "当您添加文档时，关键里程碑将自动出现。您也可以添加自己的事件，如预约或治疗。",
      openTimeline: "打开时间线",
      visitBrief: "需要复诊摘要？",
      visitBriefDescription: "创建时间线条目即可为您的下次就诊生成可打印摘要。",
      createTimelineEntry: "创建时间线条目",
      biomarkerHighlights: "化验亮点",
      biomarkerHighlightsDescription: "您最新的实验室结果和 AI 驱动的洞察。",
      trackedBiomarker: "跟踪的生物标志物",
      trackedBiomarkers: "跟踪的生物标志物",
      flaggedValue: "异常值",
      flaggedValues: "异常值",
      trackFirstBiomarker: "开始追踪您的第一项化验结果",
      trackFirstBiomarkerDescription:
        "您现在添加的记录将自动填充此处的化验数据。如果您想记录尚未包含在病历中的内容，请手动添加读数。",
      logBiomarker: "记录化验结果",
      baselineLabsTip:
        "上传过去 90 天的基线实验室数据——Polaris 将立即突出显示超出范围的数值。",
      observed: "检测值",
      range: "参考范围",
      selfReportedNotes: "症状笔记",
      selfReportedNotesDescription: "您最近的症状记录和笔记。",
      entryLogged: "条记录",
      entriesLogged: "条记录",
      categoryTracked: "跟踪的类别",
      categoriesTracked: "跟踪的类别",
      highSeverityNote: "高严重性笔记",
      highSeverityNotes: "高严重性笔记",
      captureHowYouFeel: "记录今日感受",
      captureHowYouFeelDescription:
        "简短的每日笔记有助于您的照护团队了解什么有效。从症状、情绪或药物反应开始记录。",
      addSelfReport: "添加自主报告",
      sharingPatternTip:
        "想与照护团队分享某种模式？标记您的笔记，他们将在摘要中收到更新。",
      symptom: "症状：",
      unableToLoadDashboard: "无法加载主页",
      unableToLoadDashboardDescription: "请刷新页面或稍后重试。",
      workflowIllustrations: {
        title: "您的 Polaris 之旅",
        description:
          "只需三步，即可将原始病历转化为结构化的时间线、生物标志物主页以及清晰的临床指南解读。",
        cta: "开始使用",
        steps: {
          uploadRecords: {
            title: "上传您的资料",
            description:
              "拖入影像、笔记和化验报告。Polaris 会整理每一页并自动提取生物标志物、药物以及就诊背景。",
            badge: "文档",
          },
          seeTimeline: {
            title: "查看时间线",
            description:
              "每份文档都会进入 Polaris 时间线，突出关键里程碑和生物标志物，让您无需电子表格也能追踪趋势。",
            badge: "时间线",
          },
          reviewGuidelines: {
            title: "审阅指南解读",
            description:
              "NCCN/ESMO 风格的综合指南解读提炼出与您相关的重点，标记缺失的检查，并帮助您为充分的对话做好准备。",
            badge: "指南解读",
          },
        },
        advanced: {
          title: "高级工具",
          badge: "专业功能",
          description: "为深入研究与护理规划设计的副驾驶。",
          tools: {
            secondOpinion: {
              title: "第二诊疗意见摘要",
              description:
                "把 Polaris 记录打包成面向临床的摘要，突出关键生物标志物、问题以及建议的后续步骤。",
              tag: "护理评估",
              highlights: ["就诊摘要", "专科提问"],
            },
            deepSearch: {
              title: "深度搜索工作区",
              description:
                "围绕文档、最新研究和参考数据集提出复杂问题—Polaris 会为每一个答案提供引用。",
              tag: "研究",
              highlights: ["跨文档回答", "已保存洞察"],
            },
            trialMatching: {
              title: "临床试验匹配",
              description:
                "即时筛选符合您生物标志物、诊断、地区和治疗线别的精准医疗临床试验。",
              tag: "新选项",
              highlights: ["入组筛选", "一键跟进"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "照护团队中心",
      metaTitle: "照护团队中心",
      nameFallback: "照护团队成员",
      breadcrumb: "首页",
      goToQueue: "前往队列",
      myPatients: "我的患者",
      welcomeBack: "欢迎回来，{name}！",
      supportingPatient: "您正在支持 {count} 位患者。",
      supportingPatients: "您正在支持 {count} 位患者。",
      description: "在这里，您可以管理邀请、查看更新并安全沟通。",
      professionalMembership: {
        title: "会员资格",
        enabledBadge: "专业版",
        disabledBadge: "标准版",
        enabledDescription:
          "专业会员资格已启用。您可以从此仪表板访问 HIS/EMR 临床输入生成器和患者教育工具。",
        disabledDescription: "此账号尚未启用专业会员资格。",
      },
      uploadLinks: {
        title: "患者上传链接",
        description:
          "共享一次性链接，患者无需登录即可上传记录。此链接将在 24 小时内到期。",
        createButton: "创建上传链接",
        creating: "创建中…",
        activeBadge: "有效",
        revokedBadge: "不可用",
        copyButton: "复制链接",
        revokeButton: "撤销链接",
        revoking: "撤销中…",
        empty: "尚未为此患者创建上传链接。",
        activeDescription:
          "任何持有此 URL 的人都可在链接到期前为该代理患者提交一次上传。",
        revokedDescription:
          "此链接已过期、已使用或已被撤销。如需再次上传，请创建新链接。",
        agreementAcceptedTemplate: "协议已接受 {date}",
        lastUsedTemplate: "上次使用 {date}",
        neverUsed: "尚未使用",
        toasts: {
          created: "上传链接已就绪。",
          revoked: "上传链接已撤销。",
          copied: "上传链接已复制。",
          copyFailed: "无法复制链接，请手动选中并复制。",
          failed: "上传链接操作失败。",
        },
      },
      professionalTools: {
        title: "专业工具",
        badge: "专业版",
        description: "可直接从仪表板为代理患者启动面向临床人员的报告。",
        hisExportTitle: "HIS/EMR 临床输入生成器",
        hisExportDescription:
          "生成适用于医疗系统的结构化临床输入和叙述性备注。",
        patientEducationTitle: "患者教育报告",
        patientEducationDescription:
          "为患者及家属创建通俗易懂、可带回家的教育材料。",
        launchTitle: "为代理患者启动",
        launchLabel: "打开 {name} 的探索",
        patientNameFallback: "代理患者",
        noProxyPatients: "创建代理患者后，即可在患者专属工作区中使用这些工具。",
      },
      activePatients: "活跃患者",
      secureAccess: "您拥有安全访问权限",
      pendingInvitations: "待处理邀请",
      waitingResponse: "等待您的回复",
      unreadThreads: "未读对话",
      newMessages: "待查看的新消息",
      activePatientsCount: "活跃患者（{count}）",
      secureAccessDescription: "您拥有以下患者数据的安全访问权限。",
      readyToSupport: "准备好提供支持",
      readyToSupportDescription:
        "一旦患者接受您加入其照护团队的邀请，他们就会出现在这里。",
      pendingInvitationsCount: "待处理邀请（{count}）",
      acceptInvitations: "接受邀请，开始协作支持他们的健康旅程。",
      allCaughtUp: "全部处理完毕",
      noPendingInvitations: "您目前没有待处理的邀请。",
      relationship: "关系：",
      unreadMessages: "未读消息",
      upToDate: "已是最新",
      joined: "加入于",
      invited: "邀请于",
      viewMessages: "查看消息",
      manageAccess: "管理访问权限",
      invitationPending: "邀请待处理",
      reviewInvitation: "查看邀请",
      justNow: "刚刚",
      priorityInbox: {
        title: "优先收件箱",
        description: "需要您立即处理的紧急事项。",
        viewAll: "查看完整队列",
      },
      upcomingTasks: {
        title: "即将进行的任务",
        description: "为您的患者安排的任务和截止日期。",
        empty: "暂无即将进行的任务。",
        dueToday: "今日到期",
        overdueLabel: "逾期任务",
      },
      quickActions: {
        openQueue: "打开队列",
        newMessage: "新消息",
        viewPatients: "查看患者",
      },
      creditsCard: {
        title: "积分",
        unavailable: "积分暂时不可用",
        cta: "购买积分",
        analysesRemaining: {
          singular: "次分析剩余",
          pluralTemplate: "次分析剩余",
        },
        balance: "余额",
        freeTrial: "免费试用",
        used: "已使用",
        freeTrialProgress: "{total} 个免费积分中剩余 {remaining} 个",
      },
      proxy: {
        sectionTitle: "代理患者",
        createButton: "创建代理患者",
        createTitle: "创建代理患者",
        createDescription: "创建一个由您代为管理的患者账户。",
        creating: "正在创建…",
        nameLabel: "全名",
        dateOfBirthLabel: "出生日期",
        primaryDiagnosisLabel: "主要诊断",
        diagnosisStageLabel: "诊断分期",
        namePlaceholder: "全名",
        diagnosisPlaceholder: "例如：乳腺癌",
        stagePlaceholder: "例如：II 期",
        emptyState: "尚无代理患者。请创建一个以代为管理患者记录。",
        managingBanner: "正在代 {patientName} 管理",
        scopeDescription:
          "可以使用记录、任务和已批准的工作流。消息和研究同意不可用。",
        backToOverview: "返回总览",
        deleteConfirm: "您确定要删除此代理患者吗？其数据将无法再访问。",
        deleteButton: "删除代理患者",
        settings: "打开控制面板",
        settingsTitle: "患者设置",
        maxReached: "您已达到 {max} 位代理患者的上限。",
      },
      recentActivity: "近期活动",
    },
    billing: {
      breadcrumb: "账单",
      pageTitle: "账单与积分",
      pageDescription: "管理积分并查看交易记录",
      stripeProduct: {
        name: "分析积分",
        descriptionTemplate:
          "AI 驱动分析服务的积分。{creditsPerAnalysis} 积分 = 1 次分析。",
      },
      apiErrors: {
        paymentNotConfigured: "未配置支付处理",
        invalidJsonBody: "JSON 请求体无效",
        invalidCreditsTemplate: "积分必须是大于等于 {minCredits} 的整数",
        checkoutFailed: "创建结账失败",
      },
      balance: {
        title: "积分余额",
        subtitle: "使用积分运行 AI 分析",
        availableLabel: "可用积分",
        readyToUseTemplate: {
          singular: "1 积分可用",
          pluralTemplate: "{count} 积分可用",
        },
        reservedSuffixTemplate: "，另有 {count} 积分用于进行中的任务",
        freeTrialRunsTemplate: {
          singular: "剩余 1 免费积分",
          pluralTemplate: "剩余 {count} 免费积分",
        },
        freeTrialCreditsTemplate: {
          singular: "可用 1 个免费试用积分",
          pluralTemplate: "可用 {count} 个免费试用积分",
        },
        lifetimePurchased: "累计购买",
        lifetimeUsed: "累计使用",
        purchaseCta: "购买积分",
        compactLabel: {
          singular: "1 积分",
          pluralTemplate: "{count} 积分",
        },
        freeTrialBadge: {
          singular: "1 免费积分",
          pluralTemplate: "{count} 免费积分",
        },
        creditDeductedToastTitle: "已使用积分",
        creditDeductedToastMessage: {
          singular: "已扣除 1 点积分",
          pluralTemplate: "已扣除 {count} 点积分",
        },
      },
      paymentRequired: {
        titles: {
          expired: "免费试用已结束",
          insufficient: "需要积分",
        },
        descriptions: {
          expired: "您已用完免费试用积分。购买积分以继续使用 {serviceName}。",
          insufficient:
            "您的积分不足以运行 {serviceName}。每次分析需要 {credits} 积分。",
        },
        serviceNameFallback: "该服务",
        balanceLabel: {
          singular: "可用 1 积分",
          pluralTemplate: "可用 {count} 积分",
        },
        freeTrialRunsLabel: {
          singular: "剩余 1 次免费运行",
          pluralTemplate: "剩余 {count} 次免费运行",
        },
        freeTrialCreditsLabel: {
          singular: "1 个免费试用积分",
          pluralTemplate: "{count} 个免费试用积分",
        },
        freeTrialLabel: "{runsLabel}（{creditsLabel}）",
        actions: {
          purchase: "购买积分",
          viewBilling: "查看账单",
        },
        banner: {
          title: "运行分析需要积分",
          purchase: "购买",
        },
      },
      purchaseDialog: {
        title: "购买积分",
        descriptionTemplate:
          "{creditsPerAnalysis} 积分 = 1 次分析。每积分 ${pricePerCredit}（每次分析 ${pricePerAnalysis}）。",
        quickSelectLabel: "快速选择",
        popularBadge: "热门",
        analysisCount: {
          singular: "1 次分析",
          pluralTemplate: "{count} 次分析",
        },
        customAmountLabel: "或输入自定义数量",
        customAmountPlaceholder: "至少 {minCredits} 积分",
        customAmountError: "最低购买 {minCredits} 积分（1 次分析）",
        summaryLabel: "{count} 积分",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "购买 {credits} 积分，支付 ${price}",
          processing: "处理中…",
        },
        stripeNote: "由 Stripe 提供安全支付",
      },
      pricing: {
        title: "价格",
        description: "面向 AI 服务的简单透明定价",
        perCredit: "每积分",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} 积分 = 1 次分析（每次分析 ${pricePerAnalysis}）",
        bullets: {
          cached: "查看缓存结果始终免费",
          refund: "分析失败可全额退款",
          neverExpire: "积分永不过期",
        },
        purchaseCta: "购买积分",
      },
      transactions: {
        title: "交易记录",
        description: "您的近期积分交易",
        empty: "暂无交易记录",
        headers: {
          date: "日期",
          type: "类型",
          service: "服务",
          description: "说明",
          amount: "数量",
        },
        badgeLabels: {
          purchase: "购买",
          usage: "使用",
          freeTrial: "免费试用",
          refund: "退款",
          reservation: "预留",
          release: "释放",
        },
        serviceLabels: {
          document_ingestion: "文档上传与处理",
          guideline_analysis: "指南解读分析",
          guideline_recommendation: "指南解读推荐",
          second_opinion: "第二意见",
          deep_search: "深度搜索",
          trial_matcher: "临床试验匹配",
          molecular_tumor_board: "分子病理解读",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "文档中心",
      breadcrumb: "文档",
      pageTitle: "您的文档中心",
      pageDescription:
        "上传并整理您的健康记录。Polaris 将在处理记录时生成摘要并突出显示关键信息。",
      mobileSummary: {
        text: "上传并整理您的健康记录，快速获取 AI 摘要。",
        nextStep: "上传文件",
      },
      untitledDocument: "无标题文档",
      upload: {
        dragDrop: "拖放文件至此，或",
        browse: "浏览文件",
        acceptsTemplate: "支持 PDF、JPEG、PNG · 单个文件最大 {size}MB",
        modes: {
          single: "单个文档",
          multipage: "多页报告",
        },
        recoveredReport: {
          title: "多页报告",
          description: "按顺序添加页面照片。",
          addPages: "添加页面",
          fallbackName: "已恢复的报告",
          pageCountError: "多页报告必须包含 2 至 15 页。",
          upload: "上传恢复后的报告",
          pageLabelTemplate: "第 {page} 页",
          removePage: "移除页面",
          moveEarlier: "前移",
          moveLater: "后移",
          minPagesMessage: "请至少添加 2 页。",
          maxPagesMessage: "每份恢复报告最多 15 页。",
          successTemplate: "{file} 已作为一份恢复报告上传。",
        },
        features: {
          triage: {
            title: "智能分类",
            description: "上传后文档将立即进入智能分析队列。",
          },
          storage: {
            title: "安全存储",
            description:
              "文件存储在已配置的 Cloudflare bucket 中。只有在明确启用时，可选 AI 处理才会使用已披露的服务商。",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} 文件类型不支持。",
          tooLargeTemplate: "{file} 大小超过 {size}MB 限制。",
          successTemplate: "{file} 上传成功。",
          unexpectedResponse: "服务器响应异常。",
          unsupportedFileSignature: "不支持的文件签名。",
          signatureNotRecognised:
            "无法识别文件签名。请上传 PDF、JPEG 或 PNG 文件。",
          mimeMismatchWarningTemplate:
            "检测到 {detectedMime} 内容，但文件声明为 {declaredMime}。",
          uploadFailed: "上传失败，请重试。",
          uploadQueuedForRetry:
            "文档已上传，但处理暂时无法开始。我们会自动重试。",
          paymentRequiredToast: "请充值积分以上传和处理文档。",
          onlyPatientsCanUploadDocuments: "仅患者可以上传文档。",
          documentFileRequired: "需要上传文档文件。",
          processingStarted: "文档已上传，处理已开始。",
          unreachable: "无法连接到服务器。",
          duplicate: {
            alreadyUploadedToast: "该文件已上传过。",
            alreadyUploadedInline: "已上传。",
            viewDocument: "查看文档",
          },
        },
      },
      detail: {
        metaTitle: "文档",
        metaTitleDocument: "文档",
        breadcrumb: "文档",
        breadcrumbDocument: "文档详情",
        backToDocuments: "返回文档",
        document: "文档",
        documentDetail: "文档详情",
        uploaded: "已上传",
        updatedTemplate: "更新于 {relative}",
        source: "来源",
        notSummarized: "此文档仍在处理中。AI 摘要准备就绪后将在此显示。",
        tokensProcessed: "已处理 {count} 个 token",
        highlightedFindings: "关键发现",
        fullText: "全文",
        clinicalNotes: "临床笔记",
        original: "原始文件",
        inlineViewer: "在线预览",
        structuredTextNotAvailable:
          "此文档的结构化文本暂不可用。请在 OCR 完成后重试摄入。",
        reviewTab: "审核",
        reviewInstructions:
          "请在下方编辑 Markdown 摘要。保存后将替换全文选项卡中显示的 AI 输出。",
        reviewPlaceholder: "添加您希望患者和AI助手看到的清晰摘要。",
        tabs: {
          summary: "摘要",
          fullText: "全文",
          original: "原文",
          review: "审核",
        },
        validation: {
          addMarkdownBeforeSave: "保存前请添加 Markdown 内容。",
          addMarkdownBeforeReview: "标记为已审核前请添加 Markdown 内容。",
        },
        actionMessages: {
          missingDocumentReference: "缺少文档引用。",
          retryQueued: "已排队重试。",
          invalidPriority: "优先级无效。",
          priorityUpdatedTemplate: "优先级已更新为 {priority}。",
          priorityAlreadySetTemplate: "该文档已设置为 {priority} 优先级。",
          noteRequired: "请填写备注。",
          annotationAdded: "备注已添加。",
          invalidAnnotationPayload: "注释数据无效。",
          unsupportedAction: "不支持的操作。",
          requestFailed: "请求失败，请重试。",
          onlyPatientsCanManageDocuments: "仅患者可以管理文档。",
          documentDetailsUpdated: "文档详情已更新。",
          documentRemoved: documentExclusionCopy.zh.toastDeleted,
          onlyPatientsCanEditDocuments: "仅患者可以编辑文档。",
          markdownContentRequired: "需要提供 Markdown 内容。",
          documentMarkdownUpdated: "文档 Markdown 已更新。",
          onlyPatientsCanReprocessDocuments: "仅患者可以重新处理文档。",
          documentReprocessingRequested: "已发起文档重新处理。",
          documentNotFound: "未找到文档。",
          documentDataUnavailable: "文档数据不可用。",
          documentQueueNotConfigured: "文档队列未配置。请联系支持。",
          documentTypeCannotBeReprocessedAutomatically:
            "此类文档无法自动重新处理。",
          noMetadataChangesDetected: "未检测到元数据更改。",
          documentNotProcessedYet: "文档尚未处理完成。请稍后重试。",
          structuredDataUpdateFailed:
            "已保存您的 Markdown，但无法更新结构化数据。请重试。",
          unsupportedExportFormat: "不支持的导出格式。",
        },
        status: {
          saving: "保存中…",
          notReviewed: "未审核",
          reviewedByCareTeam: " · 已由照护团队审核",
          reviewedTemplate: "已审核 {relative}{reviewer}",
        },
        processing: {
          completed: "已完成",
          failed: "失败",
          canceled: "已取消",
          manualReview: "人工审核",
          queued: "排队中",
          steps: {
            contentIngestion: "内容摄入…",
            geminiExtraction: "AI 提取…",
            structuredExtraction: "结构化提取…",
            entityPersistence: "实体入库…",
            processing: "处理中…",
          },
        },
        markAsReviewed: "标记为已审核",
        saveChanges: "保存更改",
        reviewOptionalLabel: "可选步骤",
        notReviewedYet: "尚未审核。",
        reviewStatusNotReviewed: "未审核",
        reviewedByCareTeam: "已由照护团队审核",
        reprocessWithGemini: "使用 AI 重新处理",
        reprocessing: "正在重新处理…",
        extractionDetails: "提取详情",
        extractionModelLabel: "模型",
        extractionLatencyLabel: "耗时",
        extractionFileSizeLabel: "文件大小",
        extractionStrategyLabel: "策略",
        extractionReviewedLabel: "已审核",
        manualReviewLabel: "人工审核",
        geminiPdfLabel: "AI PDF",
        geminiImageLabel: "AI 图像",
        downloadOriginal: "下载原件",
        addNotePlaceholder: "添加笔记或观察…",
        contextOptional: "上下文（可选）",
        useSelectedText: "引用选中文本",
        pasteExcerptPlaceholder: "粘贴相关摘录或让 Polaris 自动捕获高亮部分。",
        maxCharacters: "最多 500 个字符。所选内容将与您的笔记一起保存。",
        saving: "正在保存…",
        saveNote: "保存笔记",
        notesAndHighlights: "笔记与高亮",
        noAnnotations: "暂无注释。您可以记录结论或问题，以便与照护团队讨论。",
        added: "已添加",
        documentMetadata: "文档元数据",
        operationalDetails: "操作详情与追踪。",
        priority: "优先级",
        version: "v{version}",
        uploadedLabel: "已上传",
        checksum: "校验和",
        lastUpdate: "最后更新",
        archived: "已归档",
        downloadOriginalButton: "下载原件",
        openInNewTab: "在新标签页中打开",
        documentDetails: "文档详情",
        titleLabel: "标题",
        titlePlaceholder: "例如：MRI 报告",
        documentTypeLabel: "文档类型",
        documentTypePlaceholder: "实验室结果、影像、转诊…",
        retryIngestion: "重试摄入",
        jobStatus: {
          completed: "已完成",
          failed: "失败",
          canceled: "已取消",
          needsManualReview: "需要人工审核",
          queued: "排队中",
          processing: "处理中…",
          waitingCapacity: "等待处理资源",
          readingDocument: "正在读取文档",
          extractingFindings: "正在提取检查结果",
          checkingDates: "正在核对日期",
          retryProcessing: "重试处理",
          reviewDates: "核对日期",
          contentIngestion: "内容摄入中…",
          geminiExtraction: "AI 提取中…",
          structuredExtraction: "结构化提取中…",
          entityPersistence: "实体持久化中…",
        },
        requeuing: "正在重新排队…",
        retryIngestionDescription:
          "将此文档重新发送到摄入队列。如果文档处理卡住或近期失败，请使用此选项。",
        returnToStandardPriority: "恢复标准优先级",
        escalateToHighPriority: "升级为高优先级",
        standardPriorityDescription: "标准优先级文档将进入正常批处理队列。",
        highPriorityDescription: "高优先级文档将进入快速处理队列。",
        updating: "正在更新…",
        dangerZone: "危险区域",
        dangerZoneDescription: documentExclusionCopy.zh.confirmDescription,
        deleteDocument: documentExclusionCopy.zh.delete,
        deleteDocumentTitle: documentExclusionCopy.zh.confirmTitle,
        deleteDocumentDescription: documentExclusionCopy.zh.confirmDescription,
        cancel: "取消",
        delete: documentExclusionCopy.zh.delete,
        deleting: documentExclusionCopy.zh.confirmDeleting,
        aiInsight: "AI 洞察",
        summariesGenerated: "基于文档内容生成的摘要。",
        notProcessed: "AI助手尚未处理此文档。",
        tokensProcessedLabel: "已处理 token：{count}",
        processingHistory: "处理历史",
        queueAttempts: "队列尝试、重试与错误日志。",
        noJobs: "此文档尚未记录任何任务。",
        queued: "排队时间",
        statusLabel: "状态",
        attempts: "尝试次数",
        completed: "完成时间",
        error: "错误",
        extractedEntities: "提取实体",
        structuredValues: "分析过程中捕获的结构化数据。",
        noEntities: "未提取到结构化实体。",
        type: "类型",
        value: "数值",
        confidence: "置信度",
        revisionHistory: "修订历史",
        loggedActions: "此文档的操作记录与版本变更。",
        exportAudit: "导出审计日志（CSV）",
        noRevisions: "暂无修订记录。",
      },
      list: {
        error: {
          title: "加载文档时出现问题。",
          retryLabel: "重试",
        },
        filters: {
          all: "全部",
          pending: "待处理",
          processing: "处理中",
          manual_review: "人工审核",
          ready: "已完成",
          failed: "失败",
          archived: "已归档",
        },
        table: {
          document: "文档",
          status: "状态",
          priority: "优先级",
          uploaded: "上传时间",
          documentDate: "日期",
          documentDateMissing: "设置日期",
          documentDateAwaitingExtraction: "待提取",
          documentDateTooltip: "点击以编辑文档日期",
          documentDateUpdated: "文档日期已更新。",
          queueStatus: "队列状态",
          summary: "摘要",
          viewSummaryAriaTemplate: "查看“{title}”的摘要",
          aiStatus: "AI 状态",
          queueStatusNoJobs: "当前没有待处理任务",
          queueStatusWaitingTemplate: "自 {time} 起等待分析",
          queueStatusNotAvailable: "不适用",
          summaryAwaiting: "等待 AI 洞察",
          aiInsight: "AI 洞察",
          documentUntitled: "未命名文档",
          documentUnknownType: "未知类型",
          mobileViewDetails: "查看详情",
          mobileDownload: "下载",
          mobileShowingTemplate: "正在显示 {count} 个文档",
        },
        empty: {
          message: "暂无符合筛选条件的文档。请尝试更改筛选状态。",
        },
        recoveredReport: {
          pageCountTemplate: "已恢复 {count} 页",
        },
        rowActions: documentExclusionCopy.zh,
        actions: {
          loadMore: "加载更多文档",
          loadingMore: "加载中…",
        },
      },
    },
    assistant: {
      metaTitle: "AI助手工作区",
      threadFallbackTitle: "未命名对话",
      sessionFromTemplate: "会话（{started}）",
      actions: {
        missingSessionId: "缺少会话 ID",
        unsupportedAction: "不支持的操作",
      },
      apiErrors: {
        invalidRequestBody: "请求体无效",
        missingMessages: "缺少消息",
        missingSessionId: "缺少会话 ID",
        sessionNotFoundOrArchived: "会话不存在或已归档",
        emptyPrompt: "输入内容为空",
        failedToProcessRequest: "无法处理聊天请求",
      },
      breadcrumb: "AI助手",
      heroTitle: "AI助手工作区",
      heroDescription:
        "延续之前的对话，利用快捷提示，即时获得基于上下文的智能回复。",
      sidebar: {
        title: "对话列表",
        description: "返回之前的对话或开启新的话题。",
        newChatAria: "开始新对话",
        empty: "暂无对话。开启新对话，开始您的 AI 之旅。",
      },
      header: {
        newConversation: "新对话",
        updatedAgo: "{distance}前更新",
        readyFirstMessage: "准备好接收您的第一条消息",
        messagesCount: "{count} 条消息",
      },
      input: {
        placeholder: "向AI助手询问摘要、后续步骤或跟进问题…",
      },
      reliability: {
        inputLabel: "向 AI 健康助手发送消息",
        retry: "重试",
        stop: "停止",
        incompleteResponse: "回复已中断，内容可能不完整。请仔细查看或重试。",
        safetyNotice:
          "Polaris 是 AI 助手，不是临床医生，且此聊天无人监看。请勿用于紧急情况。如可能为紧急情况，请立即联系当地急救服务。",
      },
      toasts: {
        sendFailed: "消息发送失败，请重试。",
        selectConversation: "请先选择一个对话再发送消息。",
        waitStreaming: "请等待当前回复生成完毕。",
      },
      stats: {
        online: "在线",
        idle: "空闲",
        prompts: "提问",
        responses: "回复",
        thisWeek: "本周",
        flagged: "已标记",
        biomarkers: "生物标志物",
        latestDoc: "最新文档：",
        untitled: "无标题",
        nextEvent: "下一事件：",
        onDate: "于",
      },
      empty: {
        title: "开启您的对话",
        description:
          "您可以询问病历相关的问题，为复诊做准备，或获取简明扼要的病情摘要。您的 AI助手随时在此为您提供支持。",
        features: {
          documentAnalysis: "文档分析",
          visitPreparation: "就诊准备",
          healthSummaries: "健康摘要",
          biomarkerInsights: "生物标志物洞察",
        },
      },
    },
    messages: {
      breadcrumb: "消息",
      pageTitle: "安全消息",
      pageDescriptionPatient: "与您的照护团队安全沟通。",
      pageDescriptionCaregiver: "与您的患者安全沟通。",
      threadsTitle: "对话",
      tabs: {
        all: "全部",
        archived: "已归档",
      },
      search: {
        placeholder: "搜索对话…",
        noMatches: "未找到匹配项",
        noConversations: "暂无对话",
      },
      dateSeparator: {
        today: "今天",
        yesterday: "昨天",
      },
      newMessagesDivider: "新消息",
      actions: {
        messageActions: "消息操作",
        copy: "复制文本",
        delete: "删除消息",
        deleteConfirm: "确定要删除这条消息吗？",
      },
      dropdown: {
        viewProfile: "查看个人资料",
        archiveThread: "归档对话",
        blockUser: "屏蔽用户",
      },
      archive: {
        button: "归档",
        unarchive: "取消归档",
        showArchived: "显示已归档",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "接近字数限制",
        attachFile: "添加附件",
        attachFileComingSoon: "添加附件（即将推出）",
      },
      emptyThreads: {
        title: "暂无对话",
        descriptionPatient: "邀请照护成员加入您的照护圈，开始沟通。",
        descriptionCaregiver: "等待患者邀请您加入他们的照护团队。",
      },
      selectThread: {
        title: "选择一个对话",
        description: "从列表中选择一个对话以查看消息。",
      },
      threadItem: {
        noMessages: "暂无消息",
      },
      threadEmptyState: {
        title: "开始对话",
        description: "发送第一条消息开始。",
      },
      statusLabels: {
        sending: "发送中",
        sent: "已发送",
        delivered: "已送达",
        read: "已读",
      },
      statusAriaTemplate: "消息 {status}",
      input: {
        label: "输入消息",
        placeholder: "输入消息…（Cmd/Ctrl + Enter 发送）",
        shortcutHint: "按 Cmd/Ctrl + Enter 发送",
        sendAria: "发送消息",
      },
      toasts: {
        sent: "消息已发送",
        sentLive: "消息发送成功",
        sendFailed: "发送消息失败",
        deleted: "消息已删除",
        archived: "对话已归档",
        unarchived: "对话已取消归档",
        copied: "消息已复制",
      },
      apiErrors: {
        failedToGetThread: "无法获取对话。",
        failedToGetMessages: "无法获取消息。",
        failedToGetThreads: "无法获取对话列表。",
        threadIdAndContentRequired: "需要对话 ID 和内容。",
        contentRequired: "消息不能为空。",
        contentTooLong: "消息过长（最多 10,000 个字符）。",
        threadIdRequired: "需要对话 ID。",
        messageIdRequired: "需要消息 ID。",
        invalidAction: "操作无效。",
        failedToSendMessage: "发送消息失败。",
        failedToMarkRead: "无法将消息标记为已读。",
        failedToArchiveThread: "无法归档对话。",
        failedToDeleteMessage: "无法删除消息。",
      },
    },
    caregivers: {
      metaTitle: "我的照护团队",
      breadcrumb: "照护团队",
      patientNameFallback: "患者",
      actions: {
        inviteErrorRole: "仅患者可邀请照护团队成员。",
        emailRequired: "电子邮箱为必填项。",
        maxInvitesError:
          "您已达到待处理邀请的上限（10 个）。请等待现有邀请被接受或取消后再发送更多邀请。",
        inviteErrorGeneric: "无法发送邀请。",
        invalidRequest: "无效的请求。",
        updateError: "无法更新照护团队权限。",
        revokeError: "无法撤销访问权限。",
        respondErrorRole: "仅患者可处理访问管理请求。",
        respondErrorGeneric: "无法更新此访问请求。",
        resendErrorRole: "仅患者可重新发送邀请。",
        resendErrorGeneric: "无法重新发送邀请。",
        unsupportedAction: "不支持的操作。",
        successInvite: "邀请已发送",
        successAccessRevoked: "访问权限已撤销",
        successPermissionsUpdated: "照护团队权限已更新",
        successRequestUpdated: "访问请求已更新。",
        successResend: "邀请已成功重新发送",
        newRequestToast: "收到访问管理请求",
        newRequestDesc: "请在下方查看并回应。",
      },
      apiErrors: {
        acceptRoleRequired: "仅照护团队成员可接受邀请。",
        relationshipIdRequired: "需要关系 ID。",
        acceptFailed: "接受邀请失败。",
        revokeFailed: "撤销访问权限失败。",
      },
      pageTitle: "我的照护团队",
      pageDescriptionTemplate:
        "{name}，邀请家人或朋友来协助您管理健康事务。您可以控制他们能查看的内容，并可随时撤销访问权限。",
      invite: {
        title: "邀请照护团队成员",
        description: "发送邀请邮件。他们需要创建账户或登录后才能接受。",
        form: {
          emailLabel: "电子邮箱",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "关系（可选）",
          relationshipPlaceholder: "母亲、配偶、朋友…",
          sendButton: "发送邀请",
        },
        validation: {
          alreadyInvited: "此人已存在待处理邀请。",
          alreadyMember: "此人已是您的照护团队成员。",
        },
      },
      empty: {
        title: "暂无照护团队成员",
        description: "邀请亲友共享您的健康数据，让他们为您提供支持。",
      },
      active: {
        title: "活跃照护团队（{count}）",
        description: "以下照护团队成员已接受邀请，并可以访问您的数据。",
      },
      pending: {
        title: "待处理邀请（{count}）",
        description: "等待照护团队成员接受您的邀请。",
      },
      revoked: {
        title: "已撤销访问（{count}）",
        description: "以下成员的访问权限已被撤销。",
      },
      activity: {
        title: "照护团队活动",
        emptyMessage: "您的照护团队尚未访问过您的工作区。",
      },
      manageRequests: {
        title: "管理访问请求",
        description:
          "照护团队成员可以从支持工作区申请管理级权限。请在下方批准或拒绝这些请求。",
        caregiverNameFallback: "照护团队成员",
        emailPending: "邮箱待定",
        requestedTemplate: "请求于 {time}",
        pendingReview: "待审核",
        actions: {
          grant: "授予管理权限",
          deny: "拒绝请求",
        },
      },
      card: {
        access: {
          canEditTitle: "可编辑数据",
          canEditDescription: "此成员有权添加或修改您的数据。",
          viewOnlyTitle: "仅查看权限",
          viewOnlyDescription: "此成员可以查看更新，但无法编辑。",
          editToggleLabel: "编辑权限",
          editToggleAriaEnable: "为 {name} 启用编辑权限",
          editToggleAriaDisable: "为 {name} 禁用编辑权限",
        },
        meta: {
          invited: "邀请于 {time}",
          accepted: "接受于 {time}",
          revoked: "撤销于 {time}",
        },
        invitationExpiry: {
          expiredTemplate: "邀请已于 {time} 过期",
          expiresTemplate: "邀请将于 {time} 过期",
        },
        actions: {
          resendInvitation: "重新发送邀请",
          cancelInvitation: "取消邀请",
        },
        dialogs: {
          cancelInvitation: {
            title: "取消邀请？",
            descriptionTemplate:
              "确定要取消对 {name} 的邀请吗？他们将无法再接受此邀请。",
            cancel: "保留邀请",
            confirm: "确认取消邀请",
          },
          revokeAccess: {
            title: "撤销访问权限？",
            descriptionTemplate:
              "确定要撤销 {name} 的访问权限吗？他们将立即失去对您健康信息的访问权限。",
            cancel: "保留访问权限",
            confirm: "确认撤销访问权限",
          },
        },
        permissionsSheet: {
          title: "权限",
          viewDetailsAria: "查看权限详情",
          descriptionTemplate: "访问级别：{level}",
          whatTheyCanDo: "他们可以做什么",
          levels: {
            manage: "管理",
            view: "仅查看",
          },
          items: {
            viewDocuments: {
              label: "查看文档",
              description: "可查看已上传的文档",
            },
            uploadDocuments: {
              label: "上传文档",
              description: "可上传新文档",
            },
            readMessages: {
              label: "阅读消息",
              description: "可查看消息会话",
            },
            sendMessages: {
              label: "发送消息",
              description: "可向您及团队发送消息",
            },
            viewTasks: {
              label: "查看任务",
              description: "可查看待办清单与任务",
            },
            manageTasks: {
              label: "管理任务",
              description: "可添加、编辑或完成任务",
            },
          },
        },
        revokeButton: "撤销访问",
        sendingInvitation: "正在发送邀请…",
        pending: "待处理",
        status: {
          pending: "待处理",
          accepted: "已接受",
          revoked: "已撤销",
        },
      },
      toasts: {
        inviteSent: "邀请已发送",
        accessRevoked: "访问权限已撤销",
        permissionsUpdated: "照护团队权限已更新",
      },
    },
    patients: {
      breadcrumb: "我的患者",
      pageTitle: "我的患者",
      pageDescriptionTemplate:
        "{name}，您可以安全访问向您发出邀请的患者的健康数据。您可以查看他们的健康记录，并通过安全消息进行沟通。",
      empty: {
        title: "暂无患者",
        description:
          "等待患者邀请您加入他们的照护团队。一旦接受邀请，他们就会出现在这里。",
      },
      active: {
        title: "活跃患者（{count}）",
        description: "您拥有这些患者的健康数据和消息访问权限。",
      },
      pending: {
        title: "待处理邀请（{count}）",
        description: "这些患者已向您发出邀请，等待您接受。",
      },
      card: {
        relationshipPrefix: "关系：{relationship}",
        status: {
          pending: "待处理",
          accepted: "已接受",
          revoked: "已撤销",
        },
        meta: {
          invited: "邀请于 {time}",
          accepted: "接受于 {time}",
        },
        actions: {
          viewWorkspace: "查看工作区",
          message: "消息",
          acceptInvitation: "接受邀请",
        },
        pending: "待处理",
      },
      toasts: {
        invitationAccepted: "邀请已接受",
      },
    },
    timeline: {
      breadcrumb: "时间线",
      pageTitle: "您的健康时间线",
      mobileSummary: {
        text: "基于您的医疗记录自动生成的健康旅程结构化时间线。",
        nextStep: "查看近期事件",
      },
      pageDescription:
        "每份处理过的文档都会自动生成一个带日期的里程碑。您可以筛选、导出，或在需要补充细节时手动添加事件。",
      dateRange: {
        all: "所有时间",
        last3m: "近 3 个月",
        last6m: "近 6 个月",
        last1y: "近 1 年",
      },
      dateAgo: {
        today: "今天",
        daysAgoTemplate: "{count} 天前",
      },
      moreEventsTemplate: "+{count} 个事件",
      eventTypes: {
        milestone: "里程碑",
        document: "文档",
        biomarker: "生物标志物",
        appointment: "预约",
        treatment: "治疗",
        alert: "警报",
        medication: "药物",
        diagnosis: "诊断",
        test: "检测",
        scan: "扫描",
        consultation: "咨询",
        surgery: "手术",
      },
      status: {
        completed: "已完成",
        pending: "待处理",
        cancelled: "已取消",
        upcoming: "即将到来",
      },
      severity: {
        low: "低",
        medium: "中",
        high: "高",
      },
      filters: {
        label: "筛选时间线事件",
        placeholder: "按事件类型筛选",
        allEvents: "所有事件",
      },
      views: {
        enhanced: "增强视图",
        classic: "经典视图",
      },
      showingCount: "显示 {filtered}/{total} 个事件。",
      actions: {
        print: "打印时间线",
        exportCsv: "导出 CSV",
      },
      dateUnknown: "日期未知",
      uploadedDateDetailTemplate: "上传于 {date}",
      empty: "没有匹配的事件。Polaris 会在处理新文档时自动添加条目。",
      group: {
        unscheduled: "未计划",
      },
      event: {
        sourceLinked: "来源：已链接文档",
      },
      csv: {
        headers: {
          date: "日期",
          type: "类型",
          title: "标题",
          description: "描述",
          documentId: "文档 ID",
          status: "状态",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "初次就诊",
          description: "首次会面讨论症状和病史",
        },
        bloodWorkResults: {
          title: "血液检查结果",
          description: "已完成全血细胞计数和代谢面板检查",
        },
        mriScan: {
          title: "MRI 扫描",
          description: "做 MRI 以评估关节损伤",
        },
        treatmentPlanStarted: {
          title: "开始治疗计划",
          description: "已启动物理治疗和用药方案",
        },
        progressReview: {
          title: "进展复查",
          description: "每月复查以监测治疗进展",
        },
        biomarkerUpdate: {
          title: "生物标志物更新",
          description: "炎症指标显示改善",
        },
        medicalDocumentUpload: {
          title: "上传医疗文件",
          description: "已上传专科转诊报告",
        },
        medicationInteractionAlert: {
          title: "警报：药物相互作用",
          description: "检测到当前用药之间可能存在相互作用",
        },
        followUpAppointment: {
          title: "复诊预约",
          description: "与初级保健医生做季度复查",
        },
        newPrescription: {
          title: "新处方",
          description: "已更新药物处方",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "患者自我报告",
        cardDescription: "查看患者报告的症状、情绪和体验。",
        viewOnlyTitle: "仅查看权限",
        viewOnlyDescription:
          "您对此患者的自我报告拥有只读权限，无法添加新条目。",
        filterLabel: "分类：",
        filterPlaceholder: "按分类筛选",
        filterAll: "所有分类",
        countTemplate: "找到 {count} 条报告{s}",
        fallbackTitle: "自我报告",
        severityLabel: "{value} 严重程度",
      },
      breadcrumb: "自主报告",
      pageTitle: "自主报告笔记",
      pageDescription: "记录每日症状、健康状况更新以及个人笔记。",
      safetyNotice:
        "Polaris 或您的照护团队不会持续监看这些笔记。请勿用于紧急情况。如果症状可能紧急，请立即联系当地急救服务或肿瘤科值班团队。",
      assistantSummary: {
        empty:
          "还没有记录自主报告。写一条简短备注，AI助手就能为您的照护团队发现模式。",
        severityLabelTemplate: "（{severity}）",
        symptomLabelTemplate: "，症状：{symptom}",
        dateLabelTemplate: "，记录于{date}",
        summaryOneTemplate:
          "最新 {category}{severityLabel}{symptomLabel}{dateLabel}。共记录 1 条。",
        summaryManyTemplate:
          "最新 {category}{severityLabel}{symptomLabel}{dateLabel}。共记录 {count} 条。",
      },
      filter: {
        label: "筛选自主报告",
        placeholder: "按类别筛选",
        all: "所有类别",
      },
      empty:
        "在此筛选条件下没有自主报告。添加新笔记，帮助AI助手更好地了解您的状况。",
      list: {
        symptom: "症状：{value}",
        severity: "严重程度：{value}",
      },
      dialog: {
        trigger: "添加笔记",
        title: "添加自主报告",
        description:
          "为您的记录保存一份私密健康笔记。Polaris 或您的照护团队不会对其进行持续监看。",
        urgent: {
          title: "立即获取紧急帮助",
          acknowledge: "我明白",
        },
        form: {
          categoryLabel: "类别",
          categoryPlaceholder: "例如：症状、情绪",
          categorySuggestionsLabel: "建议类别",
          categorySuggestions: {
            symptom: "症状",
            mood: "情绪",
            medication: "药物",
            treatment: "治疗",
            sleep: "睡眠",
            energy: "精力",
          },
          recordedLabel: "记录于",
          symptomLabel: "症状（可选）",
          symptomPlaceholder: "有什么变化？",
          severityLabel: "严重程度",
          severityPlaceholder: "选择严重程度",
          severityOptions: {
            none: "无",
            mild: "轻微",
            moderate: "中度",
            severe: "严重",
            critical: "极重",
          },
          notesLabel: "笔记",
          notesPlaceholder: "分享您的观察、感受或任何值得注意的细节。",
          saveButton: "保存笔记",
          saving: "正在保存…",
          cancel: "取消",
        },
        dictation: {
          start: "使用麦克风",
          startAria: "使用麦克风口述自我报告",
          disclosureTitle: "访问麦克风之前",
          disclosureDescription:
            "如果继续，麦克风音频将流式传输到 Google 进行实时转写，直到您停止或离开此页面。Polaris 不会存储录音。在您查看并保存自我报告之前，不会向您的健康记录添加任何内容。",
          disclosureContinue: "继续使用麦克风",
          disclosureCancel: "暂不",
          stop: "停止",
          cancel: "取消听写",
          listening: "正在聆听... 自然说话，然后停止并查看。",
          useTranscript: "使用转写",
          drafting: "正在创建草稿...",
          generated: "已根据语音生成。保存前请先查看。",
          safetyReminder:
            "此笔记提到了紧急症状。如果可能是紧急情况，请立即联系急救服务或您的照护团队。",
          draftError:
            "我们无法自动整理这段语音。转写内容已放入笔记，供您查看。",
          apiErrors: {
            patientOnlyDraft: "仅患者可起草自我报告。",
            patientOnlyVoice: "仅患者可使用语音听写。",
            methodNotAllowed: "方法不允许。",
            transcriptRequired: "文字记录为必填项。",
            draftUnavailable: "未配置语音草稿。",
            voiceUnavailable: "未配置语音听写。",
            tokenUnavailable: "未签发语音听写令牌。",
          },
          errors: {
            "microphone-unavailable":
              "麦克风访问被阻止或不可用。您仍可输入笔记。",
            "token-unavailable": "语音听写目前不可用。您仍可输入笔记。",
            "connection-failed": "语音听写已断开连接。您可以重试或输入笔记。",
            "not-supported": "此浏览器不支持麦克风听写。您仍可输入笔记。",
          },
        },
      },
      toasts: {
        saved: "自主报告已保存。",
        saveError: "无法保存该笔记。请重试。",
        invalid: "请检查高亮显示的字段并重试。",
      },
    },
    trials: {
      breadcrumb: "临床试验",
      pageTitle: "查找临床试验",
      resultsExperience: {
        patientContextTemplate: "{patient} 的结果",
        eyebrow: "临床试验结果",
        title: "候选临床试验",
        conditionTitleTemplate: "{condition} 候选临床试验",
        snapshotTemplate: "患者快照 {id} · {date}",
        noCompletedSnapshot: "暂无已完成的患者快照",
        reassess: "重新评估候选临床试验",
        refreshTrialResults: "刷新临床试验结果",
        runCurrentAssessment: "运行当前评估",
        runAssessment: "查找候选临床试验",
        execution: {
          ...trialProgressCopy["zh"],
          waiting: "等待中",
          running: "运行中",
          retrying: "重试中",
          complete: "已完成",
          needsAttention: "需要关注",
          attemptTemplate: "第 {attempt} 次尝试",
          priorSnapshotTemplate:
            "下方已完成的结果使用的是 {date} 的早期患者快照，同时系统正在评估较新的记录。",
          failedWithPrior: "最新运行未能完成。上一次有效结果仍然可用。",
          failedWithoutPrior:
            "由于本次运行未能完成，无法提供候选临床试验。您可以重试。",
        },
        legacyWarning: "历史旧版评估。此结果无法与当前评估进行对比。",
        filters: {
          regionLabel: "筛选候选临床试验",
          search: "搜索标题或 NCT 编号",
          recruitment: "招募状态",
          country: "国家或地点",
          phase: "试验分期",
          criterionState: "标准状态",
          all: "全部",
          allCriterionStates: "所有标准状态",
          noKnownConflicts: "无已知冲突",
          unresolved: "待确认标准",
          verifiedConflicts: "已确认的冲突",
          countTemplate:
            "{total} 项候选临床试验中的 {filtered} 项 · 已入选 {shortlisted} 项",
          reset: "重置筛选条件",
          empty: "没有符合当前筛选条件的候选临床试验。",
          noCandidates: "此评估已完成，但未保留任何候选临床试验。",
          noResults: "暂无已完成的候选临床试验结果。",
        },
        exports: {
          label: "结果导出",
          print: "打印",
          pdf: "PDF",
          csv: "CSV",
          email: "通过邮件发送候选清单",
          copyShortlist: "复制候选清单 ({count})",
          copied: "已安全复制候选清单。",
          copyFailed: "无法复制候选清单。",
        },
        threeAnswer: {
          portfolioHeading: "优先审查组合",
          portfolioDescription:
            "一组范围明确、切实可行且差异显著的选项，供您优先审查。",
          completeHeading: "完整保留候选集",
          whyHeading: "可能适合的原因",
          outlookHeading: "筛选前景",
          siteHeading: "最近的招募中心",
          confirmationHeading: "仍需确认的事项",
          reviewDetails: "查看筛选详情",
          noConfirmation: "此政策未记录需要确认的重要事项。",
          straightLine: "直线距离",
          siteUnavailable: "无法获得可靠的邻近信息",
          sourceUpdated: "注册库来源更新时间",
          locationPrecision: "位置精度",
          remoteParticipation: "远程参与",
          orderingHeading: "如此排序的原因",
          candidateLabelTemplate: "第 {rank} 名：{title}（{identifier}）",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "所有筛选前景",
          strongApparentFit: "表面上高度匹配",
          possibleFit: "可能匹配——需要确认",
          knownConflict: "已知冲突",
          maximumDistance: "距试验中心的最大距离（km）",
          freshness: "注册库时效性",
          allFreshness: "所有时效状态",
          loadFailed: "无法加载候选页面。请在不更改候选清单的情况下重试。",
          loading: "正在加载候选项…",
          loadMore: "加载更多",
          englishFallbackNotice:
            "三项核心结论和自动审核标签已为测试阶段评估进行机器翻译，尚未经临床翻译专家审核。",
        },
        rankedTitle: "排序后的候选临床试验",
        rankTemplate: "排名 {rank}",
        score: {
          label: "相关性评分",
          valueTemplate: "相关性评分 {score}/100",
          unavailable: "此评估格式下不可用",
          explanation: "启发式排序数值，并非入组资格概率。",
        },
        metadata: {
          recruitmentUnavailable: "未报告招募状态",
          phaseUnavailable: "未报告试验分期",
          locationUnavailable: "未报告地点",
          reviewTierTemplate: "审核层级：{tier}",
          freshnessTemplate: "注册库更新时效：{freshness}",
          registryVersionTemplate: "注册库版本：{version}",
        },
        evidence: {
          why: "为何需要临床医生审核",
          concern: "重要疑虑",
          confirmation: "仍需确认的事项",
          noConflict: "未记录已确认的冲突；入组资格仍待确认。",
          noneRecorded: "无记录；这并不代表确认符合入组资格。",
          inclusion: "纳入标准",
          exclusion: "排除标准",
          unspecified: "旧版标准（未记录类别）",
          inclusionCountsTemplate:
            "{met} 符合 · {notMet} 不符合 · {unknown} 需审核",
          exclusionCountsTemplate:
            "{met} 可能排除 · {notMet} 已排除 · {unknown} 需审核",
          unspecifiedCountsTemplate:
            "{met} 匹配 · {notMet} 不匹配 · {unknown} 需审核",
          inclusionNone: "未针对此候选临床试验评估纳入标准。",
          exclusionNone: "未针对此候选临床试验评估排除标准。",
          inclusionKindUnavailable:
            "此历史结果未记录哪些发现属于纳入标准。请运行当前评估以对其进行分类。",
          exclusionKindUnavailable:
            "此历史结果未记录哪些发现属于排除标准。请运行当前评估以对其进行分类。",
          unspecifiedNone: "未针对此候选临床试验评估旧版标准。",
          inclusionMet: "符合",
          inclusionNotMet: "不符合",
          exclusionMet: "可能排除",
          exclusionNotMet: "已排除",
          needsReview: "需审核",
          reviewAllTemplate: "查看全部 {kind} 结果 ({count})",
          met: "符合",
          notMet: "不符合",
          unknown: "未知",
          missingTemplate: "缺失：{items}",
          exclusionConcern: "重要疑虑：该排除标准似乎符合，需要专业人员审核。",
          inclusionConcern:
            "重要疑虑：该纳入标准似乎不符合，需要专业人员审核。",
          exclusionConcernSummaryOne:
            "可能适用 1 项排除标准。请与试验团队核对详细信息。",
          exclusionConcernSummaryMany:
            "可能适用 {count} 项排除标准。请与试验团队核对详细信息。",
          inclusionConcernSummaryOne:
            "可能未满足 1 项必要的纳入标准。请与试验团队核对详细信息。",
          inclusionConcernSummaryMany:
            "可能未满足 {count} 项必要的纳入标准。请与试验团队核对详细信息。",
          exactCriterionTemplate: "注册库确切标准 · {criterion}",
          noPatientEvidence: "患者证据：未针对此项记录任何证据。",
          patientEvidenceTemplate:
            "患者证据：{value} · {verification} · {date}",
          restrictedEvidence: "患者证据：对此受众受限。",
        },
        shortlist: "候选清单",
        details: {
          open: "研究与后勤详情",
          close: "关闭研究详情",
          description: "研究描述",
          descriptionUnavailable: "本次评估未记录研究描述。",
          sponsor: "申办方",
          sponsorUnavailable: "未报告",
          travel: "出行信息",
          travelUnavailable: "未报告出行距离和远程参与情况。",
          interventions: "干预措施",
          sites: "试验中心与联系人",
          registry: "注册库元数据",
          contactFallback: "注册库联系人",
        },
        latestAssessmentCard: {
          title: "候选临床试验评估",
          description:
            "打开最新的循证评估，包含审核层级、标准判定结果、未知项、冲突项、试验中心、联系人以及讨论导出内容。仅供筛查支持，不构成入组资格裁定。",
          action: "打开最新评估",
        },
      },
      assessmentPdf: {
        title: "候选临床试验评估",
        lifecycle: "生命周期：",
        snapshotDate: "患者快照日期：",
        coverage: "来源覆盖范围",
        retainedFailures: "已保留；失败：",
        candidates: "候选试验",
        relevanceScore: "相关性评分：",
        scoreUnavailable: "在此评估格式中不可用",
        scoreTemplate: "{score}/100（启发式评分；非入组概率）",
        freshness: "时效性：",
        source: "来源：",
        unknowns: "未知项：",
        conflicts: "已核实冲突：",
        criteria: "标准证据与溯源：",
        interventions: "干预措施：",
        sites: "试验中心：",
        history: "临床医生审核历史",
        noDispositions: "未记录任何审核处置决定。",
        rank: "排名",
        whyRelevant: "该试验可能相关的理由：",
        correctionProposed: "已提出更正建议；不可变的机器分析结果未被修改。",
        noneRecorded: "无记录",
        noneReported: "无报告",
        cityUnavailable: "城市不可用",
        regionUnavailable: "地区不可用",
        countryUnavailable: "国家不可用",
        unavailable: "不可用",
        roleUnavailable: "角色不可用",
        nameUnavailable: "姓名不可用",
        detailsUnavailable: "详情不可用",
        retrieved: "已检索",
        checked: "已核对",
        notIndependentlyChecked: "未经独立核对",
        screeningNotice:
          "Polaris 仅用于支持筛选和讨论。它不确认入组资格、正式入组、试验中心名额或全球完整覆盖。相关试验中心和具备资质的医疗团队必须核实入组条件。",
        legacyNotice:
          "历史遗留评估。此评估与当前评估不具可比性，不能重新评估或用作当前的筛选结果。",
      },
      mobileSummary: {
        text: "根据您的诊断和病史，智能匹配当前正在招募的临床试验。",
        nextStep: "开始匹配",
      },
      pageDescriptionTemplate:
        "探索按与您的诊断和病史相关性排序的临床试验。以此建立候选清单，以便与您的临床医生进行讨论。",
      printHeader: {
        title: "Polaris 临床试验导出",
        subtitle: "精选试验候选列表",
      },
      matching: {
        title: "临床试验匹配引擎",
        statusLabels: {
          pending: "待处理",
          queued: "排队中",
          processing: "处理中",
          completed: "已完成",
          failed: "失败",
          idle: "尚未开始匹配",
        },
        descriptions: {
          recently: "最近",
          completed: "最近一次运行于 {time} 完成。",
          failed: "最近一次尝试（{time}）失败。",
          failedWithError: "最近一次尝试（{time}）失败：{error}",
          processing: "正在匹配，这可能需要几分钟时间。",
          queued: "正在排队等待执行最新的匹配请求。",
          idle: "启动临床试验匹配以生成推荐结果。",
        },
        progressPhases: {
          waiting: "正在准备您的匹配请求…",
          searching: "正在 ClinicalTrials.gov 上搜索相关研究…",
          analyzing: "正在根据您的资料分析 {count} 项试验…",
          saving: "正在完成结果整理…",
          done: "匹配已完成。",
          error: "匹配时遇到错误。",
        },
        matches: {
          singular: "最近一次运行保存了 {count} 项临床试验。",
          plural: "最近一次运行保存了 {count} 项临床试验。",
          none: "尚未保存任何临床试验。",
        },
        updatedLabel: "更新于 {time}",
        assessment: {
          label: "评估深度",
          descriptionTemplate:
            "我们将重点评估前 {limit} 项临床试验（最多 {max} 项）。{hint}",
          selectAria: "评估深度选择器",
          placeholder: "选择深度",
          optionTemplate: "前 {count} 项临床试验",
          hints: {
            fastest: "最快（约 15 秒）。",
            balanced: "平衡（约 30-45 秒）。",
            deeper: "深入审查（约 1 分钟）。",
            thorough: "全面审查（2 分钟以上）。",
          },
        },
        buttons: {
          running: "正在匹配…",
          rerun: "重新运行匹配",
          start: "开始匹配",
        },
        advancedSearch: {
          toggleSimple: "简洁",
          toggleAdvanced: "高级",
          title: "高级搜索",
          fields: {
            conditionLabel: "病情",
            conditionPlaceholder: "例如：转移性黑色素瘤",
            locationLabel: "地点",
            locationPlaceholder: "城市/州/国家",
            biomarkersLabel: "生物标志物",
            biomarkersPlaceholder: "例如：PD-L1 阳性，TMB 高，MSI-H",
            mutationsLabel: "突变",
            mutationsPlaceholder: "例如：KRAS G12C，BRAF V600E",
            keywordsLabel: "关键词",
            keywordsPlaceholder: "其他术语、同义词、分期信息…",
            commaSeparatedHint: "用逗号分隔",
          },
          therapyFocus: {
            label: "治疗方向",
            placeholder: "自动",
            autoRecommended: "自动（推荐）",
            targeted: "靶向治疗",
            immunotherapy: "免疫治疗",
            cell: "细胞治疗",
          },
          strictLocation: {
            ariaLabel: "严格地点",
            label: "严格地点匹配",
          },
        },
        progressLabel: "匹配进度",
        paymentRequiredToast: "请充值积分以运行临床试验匹配或评估。",
      },
      actions: {
        shareSummaryError: "请至少选择一项临床试验以生成摘要。",
        shareSummaryMismatch: "所选临床试验已不再可用。请刷新并重试。",
        shareSummaryBuildError: "无法生成摘要。请重试。",
        insufficientData: "运行临床试验匹配需要至少一份文档或自我报告。",
        cloudflareError: "Cloudflare 环境不可用。",
        startMatchingError: "无法启动临床试验匹配。请重试。",
        currentAssessmentUnavailable: "当前评估暂时不可用。请稍后重试。",
        trialIdRequired: "需要临床试验 ID",
        nctIdRequired: "需要 NCT ID",
        trialNotFound: "未找到临床试验",
        assessError: "无法评估临床试验。请重试。",
        unsupportedAction: "不支持的操作。",
      },
      shareSummary: {
        titleTemplate: "{name} 的临床试验候选清单",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "启发式相关性评分 {score}/100",
        statusTemplate: "状态：{status}。",
        locationTemplate: "地点：{location}。",
        sponsorTemplate: "申办方：{sponsor}。",
        matchedTemplate: "排序时参考的档案信息：{criteria}。",
        missingTemplate: "未知或缺失的条件：{items}。",
        footer:
          "Polaris 使用启发式方法排列试验；评分不是符合资格的概率。试验机构与您的临床医生必须依据全部条件确认资格。",
      },
      toasts: {
        assessmentStarted: "评估已开始。结果将很快显示。",
        matchingStarted: "临床试验匹配已开始。结果准备就绪后将自动刷新。",
      },
      payment: {
        creditsRequiredTitle: "需要积分",
        creditsRequiredDesc:
          "您的积分不足以运行临床试验匹配。每次分析需要 {credits} 积分。",
        availableCredits: "可用积分：{count} 积分{s}",
        freeRunsLeft:
          "剩余 {runs} 个免费积分{s_runs}（{credits} 个试用积分{s}）",
        purchaseButton: "购买积分",
      },
      empty: {
        title: "正在寻找适合您的临床试验",
        description:
          "当 Polaris 分析您的健康记录后，与您独特档案匹配的潜在临床试验将显示在这里。",
        ctaLabel: "返回文档",
      },
      wizard: {
        eligibility: {
          title: "查看相关性",
          description: "查看排序后的试验研究以及用于排序的个人档案详情。",
        },
        filters: {
          title: "筛选和入围",
          description: "使用位置和临床试验阶段等筛选器来缩小列表范围。",
        },
        share: {
          title: "分享摘要",
          description: "为您的医生或照护团队生成一份可分享的摘要。",
        },
      },
      hero: {
        title: "临床试验发现向导",
        descriptionTemplate:
          "{name}，这些结果融合了 Polaris 推荐与深度研究。您可以查看各项研究的排序原因、检查未知条件、应用筛选器，并为您的照护团队生成一份摘要。",
      },
      eligibility: {
        headerTitle: "按相关性排序的试验",
        headerDescriptionTemplate:
          "Polaris 分析了 {total} 项临床试验，并使用现有健康档案信息进行排序。",
        continueToFilters: "继续筛选",
        labels: {
          location: "位置",
          score: "启发式相关性评分",
          matchedCriteria: "排序时参考的档案信息",
          noCriteria: "未记录档案详情",
          nextSteps: "未知或缺失的条件",
          nothingOutstanding: "未记录未知条件，但资格仍未确认",
          matchedOn: "匹配于 {time}",
        },
        infoTitle: "Polaris 不判定试验资格",
        infoDescription:
          "相关性评分是根据现有档案信息排列试验的启发式指标，不是符合资格的概率。只有试验机构与您的临床医生在查看全部纳入和排除条件后，才能确认资格。",
        badge: {
          recommendation: "Polaris 推荐",
          research: "深度研究",
        },
        statusUnknown: "状态未知",
      },
      csvHeaders: {
        nctId: "NCT 编号",
        title: "标题",
        phase: "阶段",
        location: "地点",
        decision: "模型生成的标签",
        rationale: "理由",
        score: "启发式相关性评分 (/100)",
      },
      filterBar: {
        country: "国家",
        decision: "决定",
        phase: "阶段",
        exportSelected: "导出（{count}）",
        exportCsv: "导出 CSV",
        exportPdf: "导出 PDF",
        copySelected: "复制所选 ({count})",
        preparing: "准备中…",
        showingTemplate: "{count} 项临床试验",
        all: "全部",
      },
      grouping: {
        targeted: "靶向治疗",
        immunotherapy: "免疫治疗",
        cell: "细胞治疗",
        other: "其他临床试验",
        trialCount: "{count} 项临床试验{s}",
      },
      card: {
        selectAria: "选择 {title}",
        nctPrefix: "NCT",
        score: "启发式相关性 {score}/100",
        recruiting: "正在招募",
        analysis: "此研究的排序原因",
        assessNow: "立即评估",
        assessing: "评估中…",
        matchedCriteria: "已参考的档案信息",
        missingInfo: "未知或缺失的条件",
        moreTemplate: "还有 +{count} 项",
      },
      filters: {
        headerTitle: "筛选和入围",
        subtextTemplate:
          "显示 {shown}/{total} 个匹配。选择要包含在可分享摘要中的临床试验。",
        recruitingFocus: "仅显示 {count} 个正在招募受试者的临床试验。",
        recruitingDisabled: "显示所有状态，包括已关闭的临床试验。",
        actions: {
          selectAllFiltered: "全选筛选结果",
          clearSelection: "清除选择",
          continueToShare: "继续分享",
        },
        groups: {
          location: "位置",
          decision: "决定",
          status: "状态",
          all: "全部",
          recruiting: "正在招募",
          statusHint: "“招募中”筛选器优先显示仍在接受新受试者的临床试验。",
        },
        card: {
          sourceRecommendation: "推荐",
          sourceResearch: "深度研究",
          statusUnknown: "状态未知",
          phasePrefix: "第 {phase} 期",
          remote: "远程",
          scoreLabel: "启发式相关性 {score}/100",
          lastAssessed: "最近评估于 {time}",
          origin: "来源：{origin}",
          includeInSummary: "包含在摘要中",
          selected: "已选择",
          addToSummary: "添加到摘要",
        },
        empty: "没有临床试验匹配当前的筛选条件。请尝试放宽标准。",
      },
      share: {
        headerTitle: "可分享摘要",
        headerDescription:
          "选择需要重点关注的临床试验，并生成一份可复制的摘要，供照护团队成员或医生参考。",
        actions: {
          back: "返回",
          preparing: "准备中…",
          copySummary: "复制摘要（{count}）",
        },
        info: {
          title: "为什么要分享此摘要？",
          description:
            "此摘要汇总了临床试验亮点、启发式相关性评分、未知条件以及供照护团队审阅的关键细节。您也可以将其提供给 Polaris AI 助手，以帮助准备咨询问题。",
          openAssistant: "打开AI助手工作区",
        },
        selectedTrials: "已选临床试验",
        adjustFilters: "调整筛选器以查看更多可包含的临床试验。",
        summaryPreview: "摘要预览",
        readyBadge: "准备分享",
        placeholder: "选择临床试验并点击“复制摘要”以生成可分享的简报。",
        toasts: {
          copied: "摘要已复制到剪贴板。",
          readyTitle: "摘要已就绪",
          readyDescription: "您可以从下方预览手动复制。",
          selectAtLeastOne: "请至少选择一项临床试验。",
        },
      },
      detailModal: {
        title: "临床试验详情",
        viewOnCtGov: "在 ClinicalTrials.gov 上查看",
        close: "关闭",
        sections: {
          overview: "概览",
          eligibility: "相关性审查",
          criteria: "已参考的档案信息",
          missingInfo: "未知或缺失的条件",
          whyFit: "此研究的排序原因",
          doubleCheck: "需确认的入选资格条件",
          participation: "参与须知",
          nextSteps: "下一步",
        },
        labels: {
          nctId: "NCT 编号",
          title: "标题",
          status: "状态",
          phase: "阶段",
          location: "位置",
          sponsor: "赞助方",
          decision: "模型生成的标签",
          rationale: "理由",
          matchLevel: "启发式相关性",
          score: "启发式相关性评分",
          scoreValueTemplate: "{score}/100",
          matchedOn: "匹配时间",
          source: "来源",
          origin: "匹配来源",
          none: "无",
          notSpecified: "未指定",
          matchedCriteria: "已参考的档案信息",
          therapyFocus: "治疗类型",
          therapyFocusUnknown: "治疗类型未确定",
          needsClarification: "未知或缺失的条件",
          matchStrength: "启发式相关性评分",
          matchedUnknown: "匹配时间未知",
          criteriaMet: "符合",
          criteriaNotMet: "不符合",
          criteriaUnclear: "不明确",
          registryUpdated: "注册信息更新于 {date}",
          scoreBreakdown: "评分明细",
        },
        summary: {
          title: "摘要",
          description: "与家属或临床医生分享的关键信息。",
        },
        buttons: {
          rerun: "重新评估",
          assessing: "评估中…",
        },
        notes: {
          safety:
            "Polaris 不判定试验资格。相关性评分不是符合资格的概率；试验机构和您的临床医生必须根据完整的入选标准确认资格与具体安排。",
          focus:
            "我们优先展示靶向治疗、免疫治疗和细胞治疗的临床试验。如有新的病历或生物标志物，请重新运行匹配。",
        },
        fallbacks: {
          rationale:
            "在 Polaris 查看可用的档案信息后，相关性理由将显示在此处。",
          noMissing:
            "未记录未知或缺失的条件。这并不意味着符合所有条件；试验机构和您的临床医生必须审查全部纳入和排除条件。",
        },
        therapyFocus: {
          targeted: "靶向治疗优先",
          immunotherapy: "免疫治疗优先",
          cell: "细胞治疗优先",
        },
      },
    },
    deepSearch: {
      breadcrumb: "深度搜索",
      pageTitle: "深度搜索",
      mobileSummary: {
        text: "搜索医学研究文献，基于您的健康记录获取有来源支持的摘要。",
        nextStep: "开始新研究",
      },
      pageDescription:
        "基于您的问题和健康记录搜索医学研究，并获取有来源支持的摘要。当您需要文献引用与照护团队进行讨论时，可以使用此功能。",
      reportModal: {
        userQuestionLabel: "用户问题",
        reportTitle: "Polaris 深度搜索报告",
        reportSubtitle: "带引用的深度文献检索",
        clinicalQuestionTitle: "临床问题",
      },
      newSearch: {
        label: "我们应该研究什么？",
        title: "开始新搜索",
        description: "描述您正在探索的临床问题或决策。",
        placeholder:
          "例如：研究 CDK4/6 抑制剂进展后，ER+/HER2- 转移性乳腺癌的靶向治疗和联合策略。",
        button: "开始深度搜索",
        buttonLoading: "正在启动深度搜索…",
        helper:
          "我们将使用 AI 和 Google 搜索开展 3 轮深度搜索：从广泛扫描开始，深入挖掘有希望的线索，最后通过案例研究和临床试验验证。",
        suggestionsLabel: "需要灵感？",
        suggestions: [
          "我的癌症类型和分期有哪些最新治疗方案？",
          "比较我当前治疗方案替代选择的副作用和疗效。",
          "我的生物标志物结果对我的治疗方案意味着什么？",
          "探索适用于我病情的免疫疗法选项。",
        ],
        placeholderTitle: "开启您的第一次深度搜索",
        placeholderDescription:
          "告诉我们要研究什么，我们将为您运行 3 轮 AI + Google 搜索工作流。",
        badges: {
          geminiWithSearch: "AI + Google 搜索",
          rounds: "轮次：3",
          references: "参考：内联引用 + 精选来源",
        },
        toastSuccess: "深度搜索已加入队列。完成后我们会通知您。",
        toastError: "无法启动深度搜索，请重试。",
        paymentRequiredToast: "请充值积分以启动深度搜索。",
      },
      previousSearches: {
        title: "历史搜索",
        description: "选择一份报告以查看完整结果、各轮次详情及参考文献。",
        empty: "暂无搜索记录。请在上方开始您的第一次深度搜索。",
        filterPlaceholder: "按诊断、生物标志物或治疗筛选",
        clearFilter: "清除",
        noMatches: "没有符合筛选条件的搜索。",
        placeholderTitle: "选择一份报告以查看结果",
        placeholderDescription: "使用左侧面板重新打开报告或创建新查询。",
        viewLatest: "查看最新报告",
      },
      errors: {
        queryTooShort: "告诉我们要研究什么（至少 8 个字符）。",
        insufficientData: "运行深度检索需要至少一份文档或自我报告。",
        unknownAction: "未知操作",
        roundSummaryFallback: "无法生成此轮摘要。",
      },
      apiErrors: {
        reportIdRequired: "需要报告 ID",
        patientIdRequired: "需要患者 ID",
        reportNotFound: "未找到报告",
      },
      credits: {
        title: "需要积分",
        description:
          "您的积分不足以运行深度搜索。每次分析消耗 {credits} 积分。",
        available: "可用 {count} 积分{s}",
        freeTrial:
          "剩余 {runs} 个免费积分{s_runs}（{credits} 个免费试用积分{s_credits}）",
        purchase: "购买积分",
      },
      reportViewer: {
        disclaimer:
          "深度搜索目前运行三轮自动化研究。结果不能替代专业医疗建议。",
        tabs: {
          answer: "答案",
          sources: "来源",
          details: "详情",
        },
        actions: {
          copy: "复制",
          print: "打印",
        },
        toasts: {
          copied: "报告已复制到剪贴板。",
          copyFailed: "无法复制报告。",
        },
        helpers: {
          queued: "深度搜索已排队，稍后将开始…",
          processing: "正在检索并分析来源，可能需要几分钟…",
          failed: "搜索过程中出现问题，请重试。",
          groundingUnavailable:
            "多次尝试后仍无法验证研究来源。未使用任何积分。请开始新的搜索以重试。",
          evidenceValidationFailed:
            "多次尝试后仍无法安全验证研究证据。未使用任何积分。请开始新的搜索以重试。",
        },
        emptyTitle: "深度搜索报告",
        emptyDescription: "选择之前的搜索以查看结果。",
        emptyHelper: "开始新的深度搜索以生成包含内联引用的个性化研究报告。",
        headerTitle: "AI 深度搜索",
        answer: {
          keySourcesTitle: "关键来源",
          keySourcesDescription: "支持此摘要的部分来源。",
          viewAllSources: "查看所有来源",
        },
        status: {
          completed: "已完成",
          failed: "失败",
          researching: "研究中",
          queued: "排队中",
          round1: "第 1 轮：全景扫描（广泛）",
          round2: "第 2 轮：深度挖掘",
          round3: "第 3 轮：验证",
          generating: "正在生成最终报告…",
        },
        progressLabel: "轮次进度",
        patientContext: {
          title: "患者背景",
          description: "与研究人员共享的快照 + 生物标志物。",
          contextTitle: "背景快照",
          contextEmpty: "暂无可用背景快照。",
          biomarkerTitle: "生物标志物摘要",
          biomarkerEmpty: "未提供生物标志物数据。",
        },
        rounds: {
          title: "研究轮次",
          description: "每一轮都建立在上一轮的基础上，以寻找更高质量的证据。",
          awaitingFirst: "等待第一轮结果…",
          queuedTemplate: "{count} 轮仍在排队中。",
          badgeTemplate: "第 {n} 轮",
          inProgress: "进行中",
          toggleDetails: "切换轮次详情",
          queryPrefix: "查询：",
          keyFindings: "关键发现",
          recommendationsTitle: "建议后续步骤",
        },
        details: {
          technicalTitle: "技术细节",
          technicalDescription: "每轮研究的原始输出（可能很长）。",
          showTechnicalDetails: "显示技术细节",
          hideTechnicalDetails: "隐藏技术细节",
        },
        mainReport: {
          title: "主报告",
          description: "",
          pending: "最终报告将在所有轮次完成后显示。",
        },
        references: {
          title: "参考文献",
          description: "对应下方来源列表的内联引用。",
        },
      },
      reportCard: {
        status: {
          queued: "排队中",
          processing: "处理中",
          completed: "已完成",
          failed: "失败",
        },
        inProgress: "进行中",
        citationsLabel: "引用",
        readyLabel: "报告就绪",
        roundProgressTemplate: "轮次进度 {done} / {total}",
      },
      citations: {
        empty: "引用将在至少完成一轮研究后显示。",
        viewSource: "查看来源",
        publishedPrefix: "发布于 ",
        accessedPrefix: "访问于 ",
      },
    },
    molecularTumorBoard: {
      result: mtbResultCopy,
      breadcrumb: "基因报告解读",
      pageTitle: "基因报告解读",
      mobileSummary: {
        text: "获取更清晰的病理和基因组报告摘要，帮助您为下一次就诊做好准备。",
        nextStep: "生成报告",
      },
      title: "基因报告解读",
      description:
        "获取病理和基因组报告的清晰摘要。当您查看检测结果或为照护团队准备讨论问题时可以使用此功能。",
      printHeader: {
        title: "Polaris 分子肿瘤委员会报告",
        subtitle: "病理与基因组精准肿瘤学解读",
      },
      actions: {
        generate: "生成报告",
        refresh: "刷新状态",
        openDocuments: "打开文档",
        recheckSources: "重新检查报告",
        creditCost: "每份报告需 {credits} 个积分。",
        copy: "复制报告",
        retry: "重试生成",
        print: "打印报告",
      },
      requirements: {
        pathology: "病理报告",
        genomics: "基因/突变报告",
        found: "已找到",
        missing: "缺失",
        updatedLabel: "已更新",
        missingPathology: "上传病理报告（或将文档类型标记为“pathology”）。",
        missingGenomics:
          "上传基因/突变报告（或将文档类型标记为“genomic”、“mutation”或“NGS”）。",
        hint: "提示：如果已上传但未检测到，请在文档中心打开文档详情（操作 → 查看详情），将标题或“文档类型”更新为包含“pathology”和“genomic”。",
      },
      sections: {
        executive: "执行临床摘要",
        variants: "变异分析与生物学意义",
        pathway: "通路分析",
        therapeutic: "治疗意义",
        immunotherapy: "免疫治疗评估",
        cellTherapy: "细胞治疗评估",
        hereditary: "遗传性癌症风险",
        references: "参考文献",
        patientBottomLine: "通俗结论",
        caseFacts: "我们从您的报告中读取的内容（仅事实）",
        keyTakeaways: "关键要点（目前最重要的）",
        variantInterpretation: "逐个变异解读（按每项变异）",
        trials: "临床试验",
        nextSteps: "建议的下一步 + 供向照护团队咨询的问题",
        uncertainty: "缺失数据 / 不确定性",
      },
      sectionsShort: {
        executive: "摘要",
        variants: "变异",
        pathway: "通路",
        therapeutic: "治疗",
        immunotherapy: "免疫",
        cellTherapy: "细胞",
        hereditary: "遗传",
        references: "参考",
        patientBottomLine: "结论",
        caseFacts: "事实",
        keyTakeaways: "要点",
        variantInterpretation: "变异细节",
        trials: "试验",
        nextSteps: "下一步",
        uncertainty: "不确定",
      },
      patientOverview: {
        backToOverview: "返回概览",
        disclaimerTitle: "重要",
        disclaimerDescription:
          "本报告仅供参考，可能不完整。请核对原始报告中的细节，并与照护团队进行讨论。",
        summaryTitle: "通俗解释",
        summaryDescription: "基于您的病理和基因组报告的简要总结。",
        summaryEmpty: "本报告中未找到简短总结部分。请打开完整报告查看细节。",
        factsTitle: "我们从您的报告中读取的内容",
        factsDescription: "从您上传的病理/基因组文本中直接提取的发现。",
        factsEmpty: "本报告中未找到仅事实部分。请打开完整报告查看细节。",
        keyTakeawaysTitle: "目前最重要的内容",
        keyTakeawaysDescription: "建议下次肿瘤科就诊重点讨论的发现。",
        keyTakeawaysEmpty:
          "本报告中未找到关键要点部分。请打开完整报告查看细节。",
        variantsTitle: "提到的关键基因变化",
        variantsDescription:
          "如有任何出入，请以原始基因组报告为准（OCR 识别可能存在误差）。",
        variantsEmpty: "打开完整报告查看完整的基因/变异明细。",
        openVariantDetails: "打开基因/变异详情",
        nextStepsTitle: "接下来做什么",
        nextStepsDescription: "一些建议，帮助您更安全地使用本报告。",
        nextSteps: [
          "下次就诊时带上本报告（或分享给您的支持圈）。",
          "询问哪些基因变化目前最重要，以及是否有不确定的结果。",
          "询问可能适用于您情况的靶向治疗、免疫治疗和临床试验。",
          "询问您或您的家人是否建议进行遗传咨询。",
        ],
        uncertaintyTitle: "不确定或缺失的内容",
        uncertaintyDescription: "可能影响解读的数据缺口或模糊之处。",
        uncertaintyEmpty:
          "本报告中未找到明确的不确定性部分。请打开完整报告查看细节。",
        openReferences: "查看参考文献",
        openClinicalDetails: "查看完整报告",
        questionsTitle: "要问的问题",
        questionsDescription: "使用这些问题来引导与您的医疗团队的讨论。",
        questions: [
          "哪些发现对我的治疗决策最重要？",
          "根据我的报告，是否有不确定或缺失的结果？",
          "是否有发现提示我应询问靶向治疗或临床试验？",
          "免疫治疗在我的情况下有可能有帮助吗？为什么？",
          "我是否应考虑遗传咨询以评估遗传性癌症风险？",
        ],
      },
      history: {
        title: "历史记录",
        description: "重新打开之前的分子病理解读报告。",
        empty: "暂无分子病理解读记录。",
        runLabel: "运行",
        reportReadyLabel: "报告已准备好",
        runNumberTemplate: "运行 #{id}",
      },
      viewer: {
        title: "报告",
        description: "刷新以获取最新的分子分析状态。",
        documentsLabel: "文件",
        empty: "选择一次运行以查看状态和结果。",
        emptyDescription:
          "从历史记录中选择一次运行，或开始新的分析以在此查看结果。",
        runCreated: "创建时间",
        deepResearchAgent: "AI 分子肿瘤委员会",
        processingHint: "分子分析正在运行。稍后刷新获取报告。",
        queuedHint: "已排队。稍后刷新查看进度。",
        failedHint: "分析任务失败。验证报告后可重新运行。",
        emptyReportHint: "尚无报告。刷新以查看是否完成。",
        references: {
          openSource: "打开来源",
          empty: "无法自动解析编号参考文献。下方将显示原始参考文献 Markdown。",
        },
      },
      status: {
        queued: "排队中",
        processing: "研究中",
        completed: "已完成",
        failed: "失败",
      },
      errors: {
        unknown_intent: "未知操作。",
        missing_sources: "请上传病理报告和基因/突变报告。",
        task_id_required: "需要任务 ID。",
        payment_required: "请充值积分以生成报告。",
        unknown_error: "发生未知错误。",
      },
      toasts: {
        started: "分子病理解读已启动。",
        refreshed: "状态已刷新。",
        alreadyLatest: "最新报告已与当前输入匹配。",
        failed: "出现问题，请重试。",
        paymentRequired:
          "请充值积分以生成报告。本次分析将使用 {credits} 个积分。",
        copied: "报告已复制到剪贴板。",
      },
    },
    guidelines: {
      versionTemplate: "版本 {version}",
      versionWithDateTemplate: "版本 {version} ({date})",
      printHeader: {
        title: "Polaris 指南分析报告",
        subtitle: "基于 NCCN 的治疗指南合规性分析",
      },
      markdown: {
        executiveSummary: "执行摘要",
        diagnosis: "诊断",
        oneLineSummary: "一句话摘要",
        tnmStaging: "TNM 分期",
        molecularProfile: "分子谱",
        criticalDataGaps: "关键数据缺口",
        treatmentStrategy: "治疗策略",
        treatmentPaths: "治疗路径",
        suggestedTimeline: "建议时间表",
        clinicalTrialKeywords: "临床试验关键词",
        toxicitySafety: "毒性与安全管理",
        sideEffectMatrix: "副作用矩阵",
        prehabilitationPlan: "预康复计划",
        holisticCare: "整体护理",
        nutritionStrategy: "营养策略",
        supplementInteractions: "补充剂相互作用",
        psychosocial: "心理社会支持",
        labels: {
          tumor: "肿瘤",
          nodes: "淋巴结",
          metastasis: "转移",
          clinicalStage: "临床分期",
          stageExplanation: "分期说明",
          visualImplication: "影像含义",
          prognosticImplication: "预后含义",
          urgency: "紧急程度",
          mechanism: "机制",
          protocol: "方案",
          contraindications: "禁忌症警告",
          estimatedDuration: "预计持续时间",
          description: "描述",
          phase: "阶段",
          keywords: "关键词",
          acute: "急性",
          cumulative: "累积",
          longTerm: "长期",
          timing: "时机",
          rationale: "理由",
          dietaryApproach: "饮食方法",
          recommendations: "建议",
          biomarker: "生物标志物",
          result: "结果",
          type: "类型",
          significance: "临床意义",
          interaction: "相互作用",
          missingTest: "缺失检测",
          heritableRiskAnalysis: "遗传风险分析",
          familialPattern: "家族模式",
          caregiverGuidance: "照护者指导",
          context: "背景",
          doctorDiscussionGuide: "医生沟通指南",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "诊断摘要",
          },
          tnm: {
            title: "TNM 分期深度解析",
            tumor: "T - 肿瘤",
            visualImplication: "影像含义：",
            nodes: "N - 淋巴结",
            prognosticImplication: "预后含义：",
            metastasis: "M - 转移",
            clinicalStage: "临床分期分组",
            notAvailable: "暂无 TNM 分期信息",
            notAvailableDesc:
              "在您的医疗记录中未找到分期细节。请与您的肿瘤科医生沟通以获取完整的分期信息。",
          },
          molecular: {
            title: "分子与生物学特征（“指纹”）",
            understanding: "理解生物标志物：",
            prognosticLabel: "预后标志物：",
            prognosticDesc: "提示疾病的侵袭性程度",
            predictiveLabel: "预测标志物：",
            predictiveDesc: "提示哪些药物更可能有效",
            bothLabel: "两者：",
            bothDesc: "同时具有预后与预测价值的标志物",
          },
          gaps: {
            title: "关键数据缺口（需处理）",
            nextSteps: "下一步：",
            requestTests:
              "请尽快向肿瘤科医生申请这些检测。这些检测是 NCCN 指南制定最佳治疗规划所要求的。",
          },
        },
        doctorQuestions: {
          title: "医生沟通指南",
          howToUse: {
            title: "如何使用本指南：",
            description:
              "这些问题已根据您的具体医疗情况定制，旨在帮助您与肿瘤科医生更高效地沟通。您可以将其复制到笔记中，或打印本页带去就诊。",
          },
          copyAll: "复制全部问题",
          critical: {
            title: "关键问题",
            description: "这些问题涉及需要尽快讨论的紧急或关键护理事项。",
          },
          important: {
            title: "重要问题",
            description: "这些问题有助于澄清重要治疗决策并优化您的护理计划。",
          },
          helpful: {
            title: "有帮助的问题",
            description:
              "这些问题可以提供额外洞见，帮助您更好地理解病情与治疗。",
          },
          noQuestions:
            "未识别到具体问题。请与您的肿瘤科医生讨论治疗方案及任何疑虑。",
          whyMatters: "为什么重要：",
          copied: "已复制！",
          copy: "复制",
          toasts: {
            questionCopied: "问题已复制到剪贴板",
            allCopied: "所有问题已复制到剪贴板",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "符合",
            partiallyCompliant: "部分符合",
            needsOptimization: "需要优化",
            criticalGaps: "关键缺口",
          },
          overallAssessment: {
            title: "总体评估",
            statusLabel: "NCCN 符合状态：",
            scoreLabel: "符合评分：",
            scoreVisualization: "评分可视化：",
          },
          summary: {
            title: "执行摘要",
          },
          insights: {
            title: "本报告包含",
            diagnosis: {
              title: "精准诊断",
              description: "TNM 分期、分子特征及已识别的数据缺口",
            },
            treatment: {
              title: "治疗策略",
              description: "循证治疗选项、时间线与临床试验",
            },
            toxicity: {
              title: "毒性管理",
              description: "副作用特征与治疗前准备步骤",
            },
            holistic: {
              title: "整体照护",
              description: "营养策略、补充剂相互作用与家庭考量",
            },
            questions: {
              title: "向医生咨询的问题",
              description: "针对您的具体情况按优先级排序的问题",
            },
            trials: {
              title: "临床试验",
              keyword: "临床试验匹配关键词",
              keywordSingular: "临床试验匹配关键词",
              keywordPlural: "临床试验匹配关键词",
              identified: "已识别",
            },
          },
          disclaimer: {
            title: "📋 本报告旨在帮助您更好地做出决策",
            description:
              "本综合分析旨在帮助您深入理解诊断与治疗选择，并不替代专业医疗建议。在做出任何治疗决定之前，请务必与您的肿瘤科团队讨论本报告内容。",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "可能为家族性（遗传）",
            possiblyFamilial: "可能与家族相关",
            likelySporadic: "可能为散发性（非遗传）",
          },
          nutritional: {
            title: "营养精准策略",
            dietaryApproach: "饮食策略：",
            specificRecommendations: "具体建议：",
            supplementInteractions: "补充剂相互作用：",
            important: "重要：",
            supplementWarning:
              "部分补充剂可能影响治疗。在服用任何补充剂、草药或维生素前，请与肿瘤科医生共同核对此列表。",
            notAvailable: "暂无营养策略信息",
            table: {
              supplement: "补充剂",
              interaction: "相互作用",
              recommendation: "建议",
            },
          },
          psychosocial: {
            title: "心理社会与家庭考量",
            heritableRisk: "遗传风险分析：",
            geneticCounseling: "建议做遗传咨询：",
            geneticCounselingDesc:
              "根据分析结果，您可能会从遗传咨询与检测中获益。这有助于识别可能影响治疗决策与家属筛查建议的遗传性癌症综合征（如 Lynch 综合征或 BRCA 突变）。",
            caregiver: "致您的照护者：",
          },
        },
        toxicity: {
          matrix: {
            title: "个性化副作用矩阵",
            understanding: "理解副作用：",
            acuteLabel: "急性/即时：",
            acuteDesc:
              "在治疗期间或治疗后不久出现的副作用（例如：恶心、输注反应）",
            cumulativeLabel: "累积性：",
            cumulativeDesc:
              "随反复给药逐渐加重或累积的副作用（例如：神经病变、乏力、贫血）",
            longTermLabel: "长期/潜伏：",
            longTermDesc:
              "可能在数月或数年后出现的副作用（例如：心脏毒性、继发恶性肿瘤）",
            importantNote: "重要提示：",
            importantNoteDesc:
              "这些副作用已映射到您拟定治疗方案中的具体药物。并非所有患者都会经历所有副作用。您的医疗团队将密切监测并提供支持治疗以管理发生的副作用。",
          },
          prehab: {
            title: "治疗前准备计划",
            preparing: "治疗前准备：",
            preparingDesc:
              "这些措施应在治疗开始前完成，以降低风险并优化身体对治疗的准备度。请与您的医疗团队逐项讨论。",
            notAvailable: "目前未识别到具体的治疗前准备建议。",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "治疗决策树",
            understanding: "理解治疗路径：",
            understandingDesc:
              "NCCN 指南提供多种治疗路径。下方每条路径都代表一种可行的治疗策略，侧重点不同。请与肿瘤科医生讨论哪条路径最适合您的情况。",
            notAvailable: "暂无治疗决策树。请与肿瘤科医生讨论治疗选项。",
          },
          timeline: {
            title: "治疗时间线",
            phases: "治疗阶段：",
            phasesDesc:
              "此时间线展示预期的治疗顺序及各阶段的估计持续时间。实际时间可能因治疗反应与副作用而变化。",
            notAvailable: "暂无治疗时间线",
          },
          trials: {
            title: "临床试验匹配",
            howToFind: "如何查找相关临床试验：",
            howToFindDescPrefix: "使用这些关键词搜索 ",
            howToFindDescSuffix:
              "，或向肿瘤科医生咨询与您特定突变匹配的临床试验。",
            keywords: "搜索关键词：",
          },
        },
        utils: {
          priority: {
            critical: "关键",
            important: "重要",
            helpful: "有帮助",
            unknown: "未知优先级",
          },
          urgency: {
            immediate: "立即",
            high: "高",
            moderate: "中等",
            unknown: "未知紧急程度",
          },
          markerType: {
            prognostic: "预后",
            predictive: "预测",
            both: "两者",
            unknown: "未知标志物",
          },
          biomarkerTable: {
            empty: "未识别到分子标志物",
            biomarker: "生物标志物",
            result: "结果",
            significance: "临床意义",
          },
          timeline: {
            notAvailable: "暂无治疗时间线",
          },
          treatmentPath: {
            protocol: "方案：",
            mechanism: "机制：",
            evidence: "证据等级：",
            contraindications: "禁忌警示",
          },
          sideEffectMatrix: {
            empty: "暂无副作用信息",
            drug: "药物",
            acute: "急性（即时）",
            cumulative: "累积（随时间）",
            longTerm: "长期/潜伏",
          },
          prehab: {
            empty: "暂无治疗前准备建议",
            timing: "时间：",
          },
        },
      },
      common: {
        unknown: "未知",
      },
      breadcrumb: "指南解读",
      pageTitle: "指南解读分析",
      mobileSummary: {
        text: "AI 驱动的记录分析，对照标准诊疗指南识别优化路径。",
        nextStep: "运行分析",
      },
      pageDescription:
        "将您的病历记录与标准诊疗指南（如 NCCN）进行比对，并获取向医生咨询的问题。在准备就诊或评估治疗方案时可使用此功能。",
      empty: {
        title: "指南解读分析进行中",
        description:
          "当新文档处理完成后，我们将自动对比您的治疗记录与 NCCN 临床路径。上传更多病历记录可以完善评分卡的准确性。",
        cta: "打开文档",
      },
      secondOpinion: {
        title: "AI 第二意见",
        form: {
          placeholder: "有什么具体问题或疑虑吗？",
          generate: "生成报告",
          generating: "正在生成报告…",
        },
        toasts: {
          draftedTitle: "报告已起草",
          draftedDescription: "已添加临床观点。",
          errorTitle: "错误",
          errorDescription: "请重试。",
        },
        display: {
          draftedAtTemplate: "起草于 {time}",
          recently: "刚刚",
          clinicianOverview: "临床医生概述",
          keyFindings: "关键发现",
          concerns: "关注事项",
          recommendedActions: "建议措施",
          questionsForOncologist: "向肿瘤科医生提出的问题",
          promptedWithPrefix: "您的提问：",
        },
      },
      header: {
        badgePending: "洞察分析中",
        updated: "更新于 {time}",
        ringAverageLabel: "平均匹配度",
        ringAverageCaption: "综合评分：{avg}/100",
        aligned: "已匹配",
        partial: "部分进行",
        needsAttention: "需关注",
      },
      howItWorks: {
        title: "分析原理解读",
        description:
          "我们将您的治疗方案、生物标志物和随访计划与针对您病情的权威临床路径进行比对。评分卡将清晰呈现哪些步骤已按指南执行、哪些部分仅部分完成，以及指南中的哪些部分可能需要与您的医生进一步探讨。",
        badges: {
          nccn: "NCCN 参考",
          sourced: "基于文档",
          readyToShare: "可分享",
        },
        actions: {
          askAssistant: "咨询AI助手",
          askAssistantToastTitle: "AI助手已就绪",
          askAssistantToastDesc:
            "告诉AI助手您想深入了解哪条指南解读，它将为您起草沟通要点。",
          reviewDocuments: "查看源文档",
          restart: "重新运行指南解读分析",
          restartPending: "正在重新开始…",
          restartToastTitle: "已请求重新分析",
          restartToastDescription:
            "我们正在重建 NCCN 评分卡。请稍后刷新页面查看更新结果。",
          restartToastErrorTitle: "重新分析失败",
          restartToastErrorDescription:
            "无法重新启动指南解读分析。请稍后重试或联系客服支持。",
          analyzeToastTitle: "指南解读分析已启动",
          analyzeToastDescription:
            "正在重建 NCCN 匹配度评分。请稍后刷新查看结果。",
          analyzeToastErrorTitle: "启动分析失败",
          analyzeToastErrorDescription: "请重试或联系客服支持。",
        },
      },
      card: {
        alignmentLabel: "指南解读匹配度",
        updated: "更新于 {time}",
        noSummary: "暂无摘要。",
        sections: {
          summary: "摘要",
          recommendations: "建议",
          gaps: "待解决差距",
          education: "患教信息",
        },
        statusPending: "状态待定",
        status: {
          analysisFailed: "分析失败",
          initializing: "初始化中…",
          loadingContext: "加载患者背景中…",
          analyzingCompliance: "分析合规性中…",
          pending: "待处理…",
        },
        alignmentScore: "匹配度评分：{score} / 100",
      },
      selection: {
        step1Title: "第一步：选择指南解读",
        step1Description: "选择一条 NCCN 临床指南解读，用于分析您的治疗方案。",
        getSuggestions: "获取 AI 建议",
        getSuggestionsLoading: "正在获取 AI 建议…",
        dividerLabel: "或",
        browseAllLabelTemplate: "浏览所有指南解读 ({count})",
        previousAnalysesTitle: "历史分析",
        previousAnalysesAnalyzedTemplate: "分析于 {time}",
        selectedGuidelineTitle: "已选指南解读",
        changeButtonLabel: "更改",
        analysisReportTitle: "分析报告",
        step2DescriptionTemplate:
          "将您的治疗方案与 NCCN {guideline} 指南解读比对分析。",
        runAnalysis: "▶ 运行分析",
        runAnalysisLoading: "正在启动分析…",
        dialog: {
          title: "AI 推荐指南解读",
          description: "基于您的医疗文档和健康档案推荐",
          analyzing: "正在分析您的健康数据…",
          errorHint: "请先上传一份医疗文档，或等待处理完成后再试。",
          confidenceLabel: "置信度：",
          select: "选择",
          cancel: "取消",
          browseAll: "浏览所有指南解读",
          emptyLoading: "正在生成 AI 建议…",
          emptyNoSuggestions: "当前暂无可用建议。请先上传医疗文档。",
          paymentRequiredToast: "请充值积分以继续使用 AI 建议。",
          paymentRequiredMessage: "您需要积分才能获取 AI 建议。",
          snapshotMissingError:
            "尚未找到已处理的文档。请上传医疗记录并等待处理完成。",
          genericError: "获取 AI 建议失败。请重试。",
        },
        toasts: {
          guidelineSelectedTemplate: "已选择：{guideline}",
        },
        languageMismatch: {
          title: "历史分析语言已不再与您的账户语言一致",
          description:
            "账户语言是唯一可信来源。部分旧的指南分析/任务是用其他语言生成的，因此这里会隐藏。",
          regenerateButton: "按账户语言重新生成",
          selectHint:
            "请选择一个指南，然后运行新的分析，以按您当前的账户语言刷新结果。",
        },
        creditsRequired: {
          title: "积分不足",
          descriptionTemplate:
            "您的积分不足以运行此分析。每次分析需消耗 {credits} 积分。",
          button: "购买积分",
        },
        allGuidelines: {
          title: "所有 NCCN 指南",
          description: "选择最符合您病情的指南",
        },
      },
      analysis: {
        inProgressTitle: "分析进行中",
        inProgressDescriptionFallback: "正在处理您的指南分析结果…",
        reportTitle: "360 度策略报告",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "非医疗建议",
          disclaimerDescription:
            "仅供参考。如果记录缺失可能不完整，且不能替代医疗护理。",
          summaryTitle: "这份报告在说什么",
          summaryDescription: "基于您上传的记录生成的简要概览。",
          nextStepsTitle: "接下来做什么",
          nextStepsDescription: "一些讨论要点，帮助您为下次就诊做准备。",
          nextStepsBringToVisit: "下次就诊时带上这份内容，并与医生一起查看。",
          nextStepsUseQuestions: "使用下面的问题来引导对话。",
          missingInfoTitle: "可能重要的缺失信息",
          missingInfoNone: "本报告未标记缺失的检查。",
          openClinicalDetails: "打开临床细节",
          showClinicalDetails: "显示临床细节",
          hideClinicalDetails: "隐藏临床细节",
          clinicalDetailsTitle: "临床细节（可选）",
          clinicalDetailsDescription: "可与护理团队一起查看的详细章节。",
          questionsTitle: "要问医生的问题",
          questionsDescription: "从本报告提取的重点问题。",
          questionsEmpty:
            "未生成具体问题。请添加更多记录后再试，或询问医生接下来应重点关注什么。",
          viewAllQuestions: "查看所有问题",
        },
        toasts: {
          copied: "报告已复制到剪贴板。",
          copyFailed: "无法复制报告。",
        },
        actions: {
          copyFullReport: "复制完整报告",
          printReport: "打印报告",
        },
        rerunButton: "🔄 重新运行分析",
        tabs: {
          overview: "总览",
          diagnosis: "诊断",
          treatment: "治疗",
          toxicity: "安全性",
          holistic: "生活方式",
          questions: "关键问题",
        },
        legacyBannerTitle: "检测到旧版分析格式",
        legacyBannerDescription:
          "此分析基于较旧的格式生成。点击上方“重新运行分析”，即可生成一份完整的 360 度策略报告，涵盖诊断、治疗、安全性等详细维度。",
        legacyBannerUpgradeButton: "升级为完整报告",
      },
      progress: {
        title: "指南分析",
        stageLabel: "阶段进度",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "分析进度",
        estimatedTime: "通常需要 30-60 秒。",
        takingLonger: "处理时间较长，请耐心等待…",
        canLeave: "仍在处理中。您可以安全离开此页面。",
        retryAttemptTemplate: "重试第 {current} 次，共 {max} 次",
        stages: {
          queued: {
            title: "已加入队列",
            description: "您的分析即将开始…",
          },
          preparing: {
            title: "准备中",
            description: "正在加载患者背景与医疗记录…",
          },
          analyzing: {
            title: "分析中",
            description: "正在比对治疗方案与 NCCN 指南…",
          },
          completed: {
            title: "完成",
            description: "您的 360 度策略报告已准备就绪。",
          },
          failed: {
            title: "失败",
            description: "无法完成分析。请重试。",
          },
        },
        errors: {
          generic: "分析失败。请重试；若问题持续存在，请联系客服支持。",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "第二诊疗意见",
      metaTitle: "独立第二诊疗意见",
      title: "独立第二诊疗意见",
      description: "结合近期研究结果，评估病历中记录的诊断和治疗方案。",
      studyEvidenceUnavailable: "未能核实近期研究。本次评估仅依据上传的病历。",
      languageMismatch: {
        title: "历史分析语言已不再与您的账户语言一致",
        description: "此处不显示以其他语言生成的既往第二诊疗意见。",
        regenerateButton: "前往指南页重新生成",
      },
      printHeader: {
        title: "Polaris 第二诊疗意见报告",
        subtitle: "对诊断和治疗方案的独立 AI 审查",
      },
      reportActions: {
        copyFullReport: "复制完整报告",
        printReport: "打印报告",
      },
      emptyTitle: "尚未产生指南分析",
      emptyDescription: "请先运行一次指南分析以解锁第二诊疗意见功能。",
      section: {
        latestAnalysisTemplate: "最近一次分析 {time}",
        generatedTemplate: "生成于 {time}",
        unknownTime: "未知",
        carePlanLabel: "您的治疗计划",
        currentPlanDescription:
          "我们会自动使用您最新的诊疗背景信息——无需选择指南。",
        latestRecordsTitle: "使用您最新的病历记录——无需事先分析。",
        latestRecordsSubtitle: "自动链接至您最新的病历记录。",
        viewDefaultQuestions: "查看预设问题",
        cardTitle: "独立第二诊疗意见",
        noReportData: "报告数据不可用。",
        inProgressTitle: "正在生成第二诊疗意见",
        inProgressDescriptionFallback: "正在处理您的第二诊疗意见…",
        summaryHeading: "指南摘要",
        defaultQuestionsHeading: "默认临床问题",
        defaultQuestionsIntro: "我们的完整第二诊疗意见将自动涵盖以下维度：",
        defaultQuestionsItems: {
          diagnostic: {
            title: "诊断确定性：",
            description: "目前的诊断评估是否存在缺口？是否需要考虑补充检查？",
          },
          treatment: {
            title: "治疗方案匹配度：",
            description: "当前治疗方案是否符合最新的 NCCN 指南和临床证据？",
          },
          alternatives: {
            title: "替代治疗选项：",
            description: "是否存在其他指南推荐的治疗方案或值得考虑的临床试验？",
          },
          biomarkers: {
            title: "基于生物标志物的机会：",
            description:
              "基于已有的生物标志物，是否有值得考虑的靶向治疗或精准医疗方案？",
          },
          gaps: {
            title: "关键缺口：",
            description:
              "接下来的关键步骤是什么？还存在哪些必须填补的信息空白？",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "非医疗建议",
        disclaimerDescription:
          "仅供参考。如果记录缺失可能不完整，且不能替代医疗护理。",
        summaryTitle: "这份报告在说什么",
        summaryDescription: "基于您的记录生成的简要概览。",
        keyTakeawaysTitle: "要点",
        nextStepsTitle: "接下来做什么",
        nextStepsDescription: "一些建议的下一步，可与医生一起查看。",
        actionsEmpty: "本报告未列出具体的下一步。",
        viewActionPlan: "查看完整行动计划",
        questionsTitle: "要问医生的问题",
        questionsDescription: "从本报告提取的重点问题。",
        questionsEmpty:
          "未生成具体问题。请添加更多记录后再试，或询问医生接下来应重点关注什么。",
        viewAllQuestions: "查看所有问题",
        showClinicalDetails: "显示临床细节",
        hideClinicalDetails: "隐藏临床细节",
        clinicalDetailsTitle: "临床细节（可选）",
        clinicalDetailsDescription: "可与护理团队一起查看的详细章节。",
      },
      tabs: {
        overview: "总览",
        diagnosis: "诊断",
        treatment: "治疗",
        critical: "关键",
        actions: "行动",
        candid: "坦诚意见",
      },
      report: {
        fallback: {
          executiveSummary:
            "此第二诊疗意见无法加载完整细节。如需更新的洞见，请重新运行分析。",
          diagnosticCertaintyExplanation:
            "本报告中缺少关于诊断确定性的详细信息。",
          diagnosticQuality: "未提供诊断质量说明。",
          treatmentAssessment: "本报告中缺少治疗评估的详细信息。",
          alignmentWithStandards: "未提供与标准的一致性说明。",
          candidAssessment: "未提供坦诚评估。",
        },
        badges: {
          severity: {
            critical: "紧急",
            high: "高",
            moderate: "中",
          },
          priority: {
            critical: "极重要",
            important: "重要",
            helpful: "有帮助",
          },
          urgency: {
            immediate: "立即",
            high: "高",
            moderate: "中",
            routine: "常规",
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
          headerTitle: "独立第二诊疗意见",
          labels: {
            overallConfidence: "总体可信度：",
            diagnosticCertainty: "诊断确定性：",
          },
          sections: {
            executiveSummaryTitle: "执行摘要",
            keyTakeawaysTitle: "关键要点",
            reportContainsTitle: "本报告包含内容",
            diagnosticReviewTitle: "诊断评估",
            treatmentOptionsTitle: "治疗方案",
            criticalIssuesTitle: "关键问题",
            actionableGuidanceTitle: "行动建议",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} 个鉴别诊断，{tests} 项建议检查",
            treatmentTemplate:
              "{alternatives} 种替代疗法，{trials} 项临床试验匹配",
            criticalTemplate: "发现 {redFlags} 个红旗指标，{gaps} 处诊疗缺口",
            actionableTemplate:
              "{questions} 个待咨询问题，{actions} 项患者行动",
          },
          disclaimer: {
            title: "📋 这是一份独立的第二诊疗意见",
            description:
              "本分析为您的情况提供了一个全新的、独立的临床视角。它旨在帮助您向肿瘤团队提出更好的问题，并做出更明智的决定。在更改治疗方案前，请务必与您的医生讨论本报告的内容。",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "高确定性",
            moderate: "中等确定性",
            needsVerification: "需要核实",
            unavailable: "评估不可用",
          },
          titles: {
            certaintyAssessment: "诊断确定性评估",
            differentialDiagnoses: "鉴别诊断",
            recommendedTests: "建议补充检查",
            summary: "诊断评估摘要",
          },
          labels: {
            assessment: "评估：",
            confidence: "置信水平：",
            explanation: "解释：",
            diagnosticDataQuality: "诊断数据质量：",
          },
          differentialDiagnoses: {
            calloutTitle: "了解鉴别诊断：",
            calloutDescription:
              "这些是可能解释您症状或发现的其他潜在情况。可能性表示根据现有数据，每种替代方案的概率。如果您有疑虑，请与您的肿瘤医生讨论这些内容。",
            empty: "未发现替代诊断",
            columns: {
              condition: "病症",
              clinicalReasoning: "临床推理",
            },
          },
          recommendedTests: {
            calloutTitle: "为什么补充检查很重要：",
            calloutDescription:
              "这些检查可以提供额外的诊断确定性，指导治疗选择，或排除其他诊断。检查按紧急程度排序。请与您的肿瘤医生讨论哪些检查适合您的情况。",
            empty: "目前没有建议的补充检查",
            columns: {
              test: "检查项目",
              whyItHelps: "帮助原因",
            },
          },
          summary: {
            goodTitle: "✓ 诊断基础扎实",
            goodDescription:
              "根据现有数据，诊断似乎已明确建立，确定性高。未发现显著的替代诊断或额外的检查缺口。",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "当前治疗方案评估",
            alternativeOptions: "替代治疗选项",
            clinicalTrials: "临床试验机会",
            emergingTherapies: "新兴疗法",
            summary: "治疗评估摘要",
          },
          labels: {
            assessment: "评估：",
            alignmentWithStandards: "符合标准程度：",
            evidence: "证据：",
            rationale: "依据：",
            tradeoffs: "权衡：",
            relevantBiomarkers: "相关生物标志物：",
            searchKeywords: "ClinicalTrials.gov 搜索关键词：",
          },
          alternativeOptions: {
            calloutTitle: "了解治疗替代方案：",
            calloutDescription:
              "这些是根据您的具体情况值得考虑的循证治疗选项。每个选项都包含了证据级别（支持数据的强度）以及适用的 NCCN 类别。请与您的肿瘤医生讨论这些替代方案，以了解哪些可能适合您。",
          },
          clinicalTrials: {
            calloutTitle: "如何寻找相关临床试验：",
            calloutBeforeLink: "使用提供的关键词在",
            calloutAfterLink:
              "上搜索，或与您的肿瘤医生讨论符合您生物标志物特征的临床试验。临床试验可以提供尚未广泛使用的前沿治疗机会。",
          },
          emergingTherapies: {
            calloutTitle: "关于新兴疗法：",
            calloutDescription:
              "这些是目前正在研发中的、对您的病情显示出前景的新型疗法。虽然尚未成为标准治疗，但可能通过临床试验或同情用药计划获得。请与您的肿瘤医生讨论这些是否适合您的情况。",
          },
          summary: {
            goodTitle: "✓ 当前方案似乎是最佳的",
            goodDescription:
              "根据现有证据和您的具体情况，未发现能够明显改善当前方案的显著替代治疗选项或临床试验机会。这表明目前的治疗计划与最佳实践保持良好一致。",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "已复制到剪贴板",
            questionCopiedDescription: "问题已复制",
            allCopiedDescription: "所有问题已复制",
          },
          clipboard: {
            headerTitle: "向我的肿瘤医生咨询的问题（源自第二诊疗意见报告）",
            contextLabel: "背景：",
            priorityLabels: {
              critical: "【紧急】",
              important: "【重要】",
              helpful: "【有帮助】",
            },
          },
          questions: {
            title: "向您的医生咨询的问题",
            calloutTitle: "如何使用这些问题：",
            calloutDescription:
              "这些问题是根据您的具体情况量身定制的，并按临床重要性排序。紧急问题可能会立即影响治疗决策，而重要问题有助于明确策略，有帮助的问题则能增进理解。您可以复制单个问题或完整列表，在下次就诊时携带。",
            copyAll: "复制所有问题",
            whyThisMatters: "重要性说明：",
            copyQuestion: "复制问题",
          },
          patientActions: {
            title: "建议的患者行动",
            calloutTitle: "采取行动：",
            calloutDescription:
              "这些是您可以采取的优化诊疗的具体步骤。行动按紧急程度排序（立即 = 几天内，高 = 1-2 周内，中 = 下次就诊，常规 = 长期）。完成每项行动后请勾选。",
          },
          prep: {
            title: "为下次就诊做准备",
            tipsTitle: "高效讨论技巧：",
            items: {
              shareTitle: "分享报告：",
              shareDescription:
                "在就诊前或就诊期间，向您的肿瘤医生提供本报告的副本（或数字版）。",
              startTitle: "从紧急问题开始：",
              startDescription: "优先处理高优先级的问题，以防时间不够。",
              notesTitle: "做笔记：",
              notesDescription:
                "记下（或在允许的情况下录音）医生的回答，以便日后查阅。",
              clarifyTitle: "寻求澄清：",
              clarifyDescription:
                "如果回答不清楚，请医生用更简单的术语解释或提供额外资源。",
              timeTitle: "预留决定时间：",
              timeDescription:
                "如果讨论了重大的治疗变更，可以要求时间思考或征求其他意见。",
            },
          },
          whyLabel: "原因：",
        },
        criticalIssues: {
          noIssues: {
            title: "诊疗评估",
            goodTitle: "✓ 未发现关键问题",
            goodDescription:
              "在当前的诊疗方案中未发现显著的红旗指标或关键缺口。这表明根据现有信息，目前的诊疗管理是恰当的。",
          },
          redFlags: {
            title: "红旗指标",
            calloutTitle: "了解红旗指标：",
            calloutDescription:
              "这些是需要立即关注的令人担忧的情况或问题。红旗指标按严重程度（紧急 → 高 → 中）排序。请尽快与您的肿瘤医生讨论这些发现。",
          },
          gaps: {
            title: "诊疗缺口",
            calloutTitle: "关于诊疗缺口：",
            calloutDescription:
              "根据现有信息，这些是标准诊疗中疑似缺失或不完整的要素。缺口按紧急程度（立即 → 高 → 中 → 常规）排序。解决这些缺口可能会改善治疗结局或诊疗质量。",
            potentialImpactLabel: "潜在影响：",
          },
          guidance: {
            title: "如何处理这些问题",
            recommendedNextSteps: "建议的下一步操作：",
            steps: {
              reviewTitle: "与您的肿瘤医生一起审查：",
              reviewDescription:
                "与您的医疗团队分享此第二诊疗意见报告。请他们解答并处理已识别的各项风险指标与诊疗缺口。",
              prioritizeTitle: "按严重程度/紧急程度排序：",
              prioritizeDescription:
                "首先关注紧急/立即的问题，然后逐步处理高优先级项目。",
              documentTitle: "记录回答：",
              documentDescription:
                "记录医生如何处理每个担忧。如果解释不清楚，请要求澄清。",
              considerTitle: "考虑寻求面对面的第二诊疗意见：",
              considerDescription:
                "如果您对问题的处理方式仍有疑虑，可能需要亲自咨询另一位肿瘤医生。",
            },
          },
        },
        candidAssessment: {
          title: "坦诚评估",
          calloutTitle: "本节提供的内容：",
          calloutDescription:
            "这是一份直接、诚实的评估，就好像您是提供此第二诊疗意见的肿瘤医生的家人一样。它将所有发现综合为切实、直接的指导，涵盖当前方案的优势和令人担忧的领域。",
          quickReference: {
            title: "快速参考：重点关注何处",
            items: {
              onlyOne: {
                title: "如果您只有时间阅读一个章节：",
                prefix: "从",
                suffix: "选项卡开始，以识别任何需要立即关注的红旗指标或缺口。",
              },
              doctorVisit: {
                title: "如果您正在为医生就诊做准备：",
                prefix: "关注",
                suffix:
                  "选项卡，其中包含优先排序的问题和方便准备的复制到剪贴板功能。",
              },
              treatmentOptions: {
                title: "如果您想探索治疗方案：",
                prefix: "查看",
                suffix:
                  "选项卡，了解与您的情况相关的循证替代方案、临床试验和新兴疗法。",
              },
              diagnosisConcerns: {
                title: "如果您对诊断有疑虑：",
                prefix: "检查",
                suffix:
                  "选项卡，了解对诊断确定性的评估、鉴别诊断和建议的补充检查。",
              },
            },
          },
          reminders: {
            title: "重要提示",
            disclaimerTitle: "这是第二诊疗意见，不能替代您的医疗团队",
            disclaimerDescription:
              "本分析基于现有文档和标准临床指南。您的肿瘤医生掌握更多关于您病情的背景信息（体力状态、合并症、个人偏好、就医实际条件等），这些都会影响治疗决策。请将本报告作为讨论工具，而非确定的医疗建议。",
            nextSteps: "下一步：",
            items: {
              share: "与您的肿瘤医生和医疗团队分享此报告",
              discuss: "讨论本评估与您当前计划之间的任何差异",
              ask: "请您的医生解答已指出的具体疑虑或诊疗缺口",
              consider:
                "如果您仍不确定，请考虑亲自向另一位肿瘤医生寻求第二诊疗意见",
              remember: "请记住：了解您的治疗方案并提出问题是您的权利",
            },
          },
        },
      },
      credits: {
        reserveError: "请充值积分以继续。我们无法为此请求预留积分。",
        creditsRequiredTitle: "需要积分",
        notEnoughCredits: "积分不足。每次分析需要 {credits} 积分。",
        couldNotReserve: "我们无法为此请求预留积分。请充值积分后再试一次。",
        availableBalance: "可用 {balance} 积分{s}",
        freeTrialRemaining:
          "剩余 {remaining} 个免费积分{s_runs}（{total} 个免费试用积分{s_credits}）",
        purchaseButton: "购买积分",
      },
      form: {
        summaryToggleLabel: "添加一个您特别关注的具体问题（可选）",
        questionLabel: "您的具体问题",
        counterTemplate: "{count} / 500 字",
        placeholder: "例如：结合最近的影像结果，我们是否应该考虑改用联合治疗？",
        helper: "此问题将在上述默认临床问题的基础上补充解答。",
        refreshingHelper: "正在刷新您的第二诊疗意见——通常需要 2–5 分钟。",
        submitLabel: "申请第二诊疗意见",
        submitQueuedLabel: "已排队",
        queuedHelper: "报告准备好后我们会通知您（通常需要 2–5 分钟）。",
      },
      list: {
        noOpinionYet: "尚未生成第二诊疗意见。",
      },
      toasts: {
        queuedTitle: "已提交第二诊疗意见申请",
        queuedDescriptionTemplate: "{guideline} 结果将在几分钟内刷新。",
        errorTitle: "无法提交第二诊疗意见请求",
        alreadyLatest: "最新报告已与当前输入匹配。",
        paymentRequired: "请充值积分以申请第二诊疗意见。",
        copied: "报告已复制到剪贴板。",
        copyFailed: "无法复制报告。",
      },
      statuses: {
        queued: "已排队",
        processing: "处理中",
        completed: "已完成",
        failed: "失败",
        unknown: "未知",
      },
      errors: {
        unknownIntent: "请求无效。",
        missingGuideline: "请先确认病历中的原发肿瘤类型，再申请第二诊疗意见。",
        serverConfiguration: "服务器配置错误，请稍后再试。",
        unexpected: "发生错误，请稍后再试。",
      },
      jobs: {
        title: "最近的第二诊疗意见任务",
        description: "最近 10 次请求的处理记录",
        columns: {
          guideline: "指南",
          status: "状态",
          attempts: "重试次数",
          queued: "排队时间",
          completed: "完成时间",
          error: "错误信息",
        },
      },
      progress: {
        title: "第二诊疗意见分析",
        stageLabel: "阶段进度",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "第二诊疗意见分析进度",
        estimatedTime: "通常需要 1-2 分钟。",
        takingLonger: "耗时比预期稍长。请耐心等待…",
        canLeave: "仍在处理中。您可以安全地离开此页面。",
        retryAttemptTemplate: "重试 {current} / {max}",
        unknownGuideline: "指南解读分析",
        stages: {
          queued: {
            title: "排队中",
            description: "您的第二诊疗意见分析即将开始…",
          },
          loadingAnalysis: {
            title: "加载分析",
            description: "正在加载指南解读分析和患者病历背景…",
          },
          generatingOpinion: {
            title: "生成诊疗意见",
            description: "正在分析治疗方案并生成独立的临床评估…",
          },
          completed: {
            title: "完成",
            description: "您的第二诊疗意见报告已准备就绪。",
          },
          failed: {
            title: "失败",
            description: "无法完成分析。请重试。",
          },
        },
        errors: {
          generic: "分析失败。请重试，若问题持续存在，请联系支持团队。",
        },
      },
    },
    marketplace: {
      breadcrumb: "研发贡献",
      pageTitle: "研发贡献",
      pageDescriptionTemplate:
        "{name}，按您的意愿参与经批准的研究贡献。按活动逐项加入，随时撤销，并在同一处追踪补偿。",
      nameFallback: "患者",
      summaryCards: {
        earnings: {
          title: "总收益",
          helper: "所有活动中已对账结算的合作伙伴资助补偿总额。",
        },
        consents: {
          title: "活跃授权",
          valueTemplate: "{active} / {total}",
          helper: "追踪有多少个活动可以接收您的去标识化数据。",
          activeLabel: "活跃",
        },
        privacy: {
          title: "隐私承诺",
          helper:
            "您可通过逐项活动同意、撤销控制和导出历史掌控数据。在隐私验证获批前，数据发布保持禁用。",
          bullets: {
            encrypt: "导出数据均已加密，并提供具有时效性的下载链接。",
            audit: "授权、支付和导出记录按活动完整存档。",
            revoke: "撤销授权将立即停止未来的数据共享。",
          },
        },
      },
      empty: {
        title: "暂无适合的贡献活动",
        description:
          "当 Polaris 有足够的结构化数据来匹配您的档案时，符合条件的研究活动将显示在这里。",
        cta: "查看文档",
      },
      header: {
        matches: "{count} 个活跃匹配",
      },
      safety: {
        title: "三重安全保障",
        bullets: {
          consent: "主动加入授权控制每一次数据共享。",
          payout: "每次导出均提供由合作伙伴资助的透明补偿。",
          exports: "完整的导出历史与审计追踪。",
        },
      },
      protection: {
        title: "我们如何保护您的数据",
        description:
          "每个活动都会预先公布赞助机构和补偿条款。您可以随时撤销授权，并能随时按活动查看导出历史和支付状态。",
        rules: {
          title: "项目规则",
          items: {
            rndOnly: "仅限经批准的研发用途，不得用于营销。",
            internalTraining: "禁止第三方 AI 训练。允许 Polaris 内部模型训练。",
            compensation: "补偿由赞助方按导出次数资助，并附有参考记录。",
            revocation: "可随时撤销；撤销后将立即取消排队中的导出。",
          },
        },
        badges: {
          consentLogged: "授权已记录",
          payoutTracked: "支付已追踪",
          exportAudited: "导出已审计",
        },
        assistant: {
          button: "让 Polaris AI助手审查授权文本",
          toastTitle: "需要帮助？",
          toastDescription: "AI助手可以为您起草向研究协调员咨询的问题。",
        },
      },
      cohortMatches: {
        title: "队列匹配",
        description:
          "系统会在夜间自动将您的最新记录与队列筛选条件比对。请在授权前审查下方的匹配项。",
        empty: "暂无队列匹配。请上传新记录或在下次更新后查看。",
        table: {
          campaign: "活动",
          reason: "匹配原因",
          matchedAt: "匹配时间",
        },
        unknownCampaign: "未知活动",
        reasonFallback: "符合队列标准",
      },
      campaigns: {
        title: "活动列表",
        description: "浏览符合条件的项目，并根据需要随时开启或撤销授权。",
        organizationFallback: "独立研究",
        badge: {
          consented: "已授权",
          review: "审查",
        },
        rewardLabel: "奖励 {amount}",
        descriptionFallback: "暂无描述。",
      },
      consent: {
        title: "授权管理面板",
        description: "授予、审查或撤销所选活动的访问权限。更改将立即生效。",
        toggleLabel: "允许 Polaris 为此活动共享去标识化数据。",
        toggleHelper:
          "您可以随时撤销授权。撤销后将停止未来的数据导出并取消排队中的导出。",
        receipt: {
          title: "授权收据",
          description:
            "为便于审计，Polaris 会为每次授权更新存储加密收据哈希（永久保留）。",
          hashLabel: "收据哈希",
          jsonTitle: "收据 JSON",
          integrity: {
            verified: "已验证",
            unverified: "未验证",
          },
          readOnlyDescriptionTemplate: "{name} 的只读收据",
          copy: "复制哈希",
          copied: "已复制",
          copyError: "无法复制该哈希。请重试。",
          unavailable: "暂不可用",
        },
        emptyState: "请选择一个活动来管理授权及查看支付详情。",
        status: {
          pending: "待审查",
          active: "授权生效中",
          revoked: "已撤销",
        },
        revocationDialog: {
          title: "撤销授权",
          description:
            "请告知我们您撤销授权的原因。我们将记录此原因以及支付和导出历史，以满足合规要求。",
          reasonLabel: "原因（可选）",
          reasonPlaceholder: "分享撤销授权的原因…",
          recentReferences: "最近的支付参考",
          noReferences: "暂无支付参考。您可以立即撤销——更改将即时生效。",
          cancel: "取消",
          submit: "确认撤销",
          submitting: "正在撤销…",
        },
        rewardLedger: {
          title: "奖励账本",
          empty: "暂无支付记录。随着批次结算，条目将显示在这里。",
          table: {
            amount: "金额",
            type: "类型",
            status: "状态",
            notes: "备注",
          },
        },
        exports: {
          title: "透明度时间线",
          empty:
            "暂无导出记录。一旦数据被分享，您将在此看到带有支付参考的记录。",
          caption: "所选活动的导出历史",
          table: {
            exported: "导出时间",
            dataTypes: "数据类型",
            records: "记录数",
            paymentStatus: "支付状态",
            reference: "参考号",
            download: "下载",
          },
          actions: {
            generate: "生成导出",
            generating: "正在生成…",
            download: "下载",
            downloadAria: "下载 {format} 导出文件",
            expired: "链接已过期",
            unavailable: "暂不可用",
            expiresLabel: "链接将于 {date} 过期",
          },
        },
        batches: {
          title: "支付批次",
          description:
            "支付通过 Polaris 支付队列流转。您可以在下方审查最近的批次。",
          empty: "尚未记录任何付款批次。",
          caption: "最近提交的研发贡献付款批次",
          table: {
            batch: "批次号",
            processor: "处理器",
            items: "项目数",
            submitted: "提交时间",
            status: "状态",
          },
        },
        payoutReferences: {
          title: "最近支付参考",
          description: "批次结算后，带有参考号的导出收据将显示在这里。",
          copied: "参考号已复制到剪贴板。",
          copiedBadge: "已复制",
          copyLabel: "复制支付参考号 {reference}",
          copyError: "无法复制参考号，请重试。",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "已授予授权",
          grantedDescription: "Polaris 将在下一次导出中包含您的匿名化数据。",
          revokedTitle: "已撤销授权",
          revokedDescription: "后续导出将立即停止。",
          updateFailedTitle: "无法更新授权",
        },
        exports: {
          queuedTitle: "导出已排队",
          queuedDescriptionTemplate: "已将 {count} 条记录加入导出队列。",
          queuedDescriptionFallback: "导出任务已排队。请在下方查看完成情况。",
          failedTitle: "导出数据失败",
          queueNotConfigured: "导出队列未配置。",
          releaseNotApproved:
            "研究导出已暂停，直到独立去标识化验证和发布审查完成。",
          sectionRequired: "请至少选择一个导出部分。",
          startFailed: "无法开始导出。请稍后再试。",
        },
      },
      apiErrors: {
        campaignNotFound: "未找到活动。",
        campaignNotAcceptingResponses: "该活动当前不接受回应。",
        consentChangeNotConfirmed: "无法确认授权变更。",
      },
      tips: {
        title: "研发贡献小贴士",
        description: "通过这些快速提醒，轻松掌控一切。",
        entries: {
          reviewConsent: {
            title: "审查授权 PDF",
            description:
              "每个活动都链接到其具有法律约束力的授权文本。Polaris 会存储每个版本以备审计。",
          },
          trackPayouts: {
            title: "追踪支付",
            description:
              "一旦支付工作流将批次排队，待处理支付即变为已提交。我们会在AI助手主页中通知您。",
          },
          controlExports: {
            title: "掌控导出",
            description:
              "您可以随时下载自己的导出历史或撤销分享。Polaris 会自动更新所有合作伙伴。",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "实验室检查结果",
      breadcrumb: "实验室检查结果",
      pageTitle: "实验室检查结果",
      mobileSummary: {
        text: "通过趋势分析和参考范围对比，追踪您的实验室检查结果。",
        nextStep: "添加新读数",
      },
      pageDescription:
        "从您的记录中提取的化验数据会自动汇总在此，以便您追踪趋势并与参考范围进行对比。您也可以随时手动添加读数。",
      header: {
        showingTemplate:
          "显示 {results} 个结果 · 共 {readings} 个读数 · {flagged} 个异常",
        toggleAll: "显示全部",
        toggleFlaggedOnly: "仅显示异常项",
      },
      empty:
        "当前筛选条件下无结果。新上传的文档将自动填充此表——如果您需要即时数据，请手动记录读数。",
      table: {
        test: "检测项目",
        biomarker: "生物标志物",
        trend: "趋势",
        latestValue: "最新值",
        referenceRange: "参考范围",
        date: "日期",
        status: "状态",
      },
      dateUnknown: "日期未知",
      uploadedDateDetailTemplate: "上传于 {date}",
      card: {
        readingsCount: "{count} 个读数",
        trendAria: "{biomarker} 趋势图",
        viewDescriptionAria: "查看 {biomarker} 的描述",
        latestValue: "最新值",
        referenceRange: "参考范围",
        date: "日期",
        status: "状态",
      },
      assistantSummary: {
        emptyNoNumeric:
          "暂无可显示的数值型实验室结果趋势。添加一个带数字的检验值即可查看趋势。",
        emptyNoReadings:
          "尚未记录任何实验室结果。添加第一个检验值后，助手就能显示趋势和警报。",
        dateLabelTemplate: " 于{date}",
        flaggedOneTemplate:
          "Polaris 已标记 1 个实验室结果。{biomarker} 测得 {value}{unit}{dateLabel}。",
        flaggedManyTemplate:
          "Polaris 已标记 {count} 个实验室结果。{biomarker} 测得 {value}{unit}{dateLabel}。",
        inRangeOneTemplate:
          "该实验室结果趋势处于范围内。最新 {biomarker} 记录为 {value}{unit}{dateLabel}。",
        inRangeManyTemplate:
          "所有 {count} 个数值型实验室结果趋势均处于范围内。最新 {biomarker} 记录为 {value}{unit}{dateLabel}。",
        notAssessedOneTemplate:
          "来源未提供参考范围，因此 Polaris 未评估 {biomarker} 是否在范围内。最新值：{value}{unit}{dateLabel}。",
        notAssessedManyTemplate:
          "{count} 项结果的来源未提供参考范围，因此 Polaris 未评估它们是否在范围内。最新 {biomarker}：{value}{unit}{dateLabel}。",
      },
      statusLegend:
        "状态仅将最新值与来源记录的参考范围进行对比。红色表示超出范围或被来源标记为异常。",
      status: {
        noRange: "未设置范围",
        noRangeHelper: "无参考范围",
        notAssessed: "尚未评估",
        notAssessedHelper: "来源未提供参考范围",
        flagged: "来源标记",
        flaggedHelper: "来源将此结果标记为异常",
        above: "高于范围",
        aboveHelper: "目标 ≤ {max}",
        below: "低于范围",
        belowHelper: "目标 ≥ {min}",
        within: "正常",
        withinHelper: "达标",
        qualitative: "定性",
        qualitativeHelper: "非数值结果",
      },
      dialog: {
        trigger: "添加读数",
        title: "添加实验室结果",
        description: "记录实验室结果以保持趋势更新，并与参考范围进行比较。",
        form: {
          biomarkerLabel: "检测项目",
          biomarkerPlaceholder: "例如：血红蛋白或 CA 125",
          valueLabel: "数值",
          unitLabel: "单位",
          unitPlaceholder: "mg/dL",
          refMinLabel: "参考范围（最小值）",
          refMaxLabel: "参考范围（最大值）",
          optionalPlaceholder: "可选",
          observedLabel: "检测日期",
          saveButton: "保存读数",
          saving: "正在保存…",
          cancel: "取消",
        },
      },
      toasts: {
        saved: "实验室结果已保存。",
        saveError: "无法保存该实验室结果，请重试。",
        invalid: "请检查高亮显示的字段。",
      },
      categories: {
        trendable: {
          title: "肿瘤标志物与实验室检查",
          description: "可随时间追踪并与参考范围进行对比的数值型指标。",
        },
        molecular: {
          title: "分子与基因检测结果",
          description: "如突变、融合或 IHC 标志物等定性结果。",
        },
        other: {
          title: "其他生物标志物",
          description: "不属于上述类别的其他读数。",
        },
        needsAttention: {
          title: "需要关注",
          description: "超出参考范围或被标记异常的实验室结果。",
        },
        cancerBiomarkers: {
          title: "癌症生物标志物",
          description:
            "肿瘤标志物、分子检测结果、IHC、MSI/MMR/TMB、PD-L1 以及胚系或体细胞癌症检测结果。",
        },
        treatmentMonitoring: {
          title: "治疗监测",
          description:
            "血常规、肾功能、肝功能、电解质、甲状腺功能、凝血功能以及癌症治疗期间常随访的其他化验项目。",
        },
        otherRelevant: {
          title: "其他相关结果",
          description: "不属于主要分类的异常或与照护相关的检查结果。",
        },
      },
      historyDialog: {
        titleTemplate: "{biomarker} 历史记录",
        descriptionTemplate: "查看 {count} 条读数的历史趋势",
        empty: "暂无可用数据",
        close: "关闭",
      },
    },
    settings: {
      menu: {
        title: "设置",
        account: "账户",
        credits: "积分",
        appearance: "外观",
        language: "语言",
        connections: "连接",
        notifications: "通知",
        email: "邮箱",
        sessions: "会话",
        password: "密码",
      },
      pages: {
        account: {
          title: "账户",
          avatar: "头像",
          clickToChange: "点击头像以更改个人头像。",
          nameEmail: "姓名与邮箱",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "当前登录",
          signedInAs: "当前登录账号：{email}",
          deleteAccount: "删除账户",
          deleteDescription: "永久删除您的账户。",
          deleteDialog: {
            title: "最终确认",
            descriptionTemplate:
              "此操作无法撤销。为确认，请输入邮箱地址 {email}。",
            placeholderTemplate: "输入 {email} 以确认",
          },
          errors: zhAccountErrors,
        },
        credits: {
          title: "积分",
          description: "查看余额、添加积分并查看近期使用情况。",
          addCredits: {
            title: "添加积分",
            description: "通过 {provider} 安全结账。",
            helper: "积分不过期，可用于 AI 驱动的分析。",
            cta: "通过 Stripe 添加积分",
          },
          history: {
            title: "最近交易",
            description: "最近 10 条积分更新记录。",
            empty: "暂无交易记录。",
            headers: {
              date: "日期",
              type: "类型",
              description: "描述",
              amount: "数量",
            },
          },
        },
        appearance: {
          title: "外观",
          description: "自定义应用程序的外观。支持自动切换日间和夜间主题。",
          largeText: {
            title: "大号文字",
            description: "增大应用内的字体和间距。",
          },
        },
        language: {
          title: "语言",
          description: "设置 AI 生成内容和摘要的首选语言。",
          hint: "此设置决定了 AI 生成内容和摘要所使用的语言。",
          save: "保存偏好",
          saving: "正在保存…",
          toasts: {
            invalidSelection: "请选择有效的语言。",
            updated: "语言偏好已更新。",
          },
        },
        connections: {
          title: "连接",
          description: "您可以在下方将账户关联至第三方服务。",
          status: {
            connectedOnTemplate: "连接时间：{date}",
            notConnected: "未连接",
          },
          actions: {
            connect: "连接",
            disconnect: "断开连接",
            connecting: "连接中…",
            disconnecting: "断开连接中…",
          },
          toasts: {
            connectFailed: "连接失败。",
            disconnectFailed: "断开连接失败。",
          },
        },
        notifications: {
          title: "通知",
          description: "选择 Polaris 提醒您照护更新的方式。",
          toasts: {
            unsupportedAction: "不支持的操作",
            channelsRequired: "请至少选择一个推送渠道。",
            updateFailed: "无法更新提醒偏好。",
            updated: "提醒偏好已更新。",
          },
          form: {
            cardTitle: "提醒偏好",
            cardDescription: "设置提醒频率、推送渠道和时间。",
            enableLabel: "启用提醒",
            enableDescription:
              "提醒内容包括每日文档摘要、AI 摘要和临床试验匹配。",
            cadenceLabel: "频率",
            sendTimeLabel: "提醒时间 (UTC)",
            timezoneLabel: "时区",
            timezoneFootnote: "所选时区已保存，用于后续本地化。",
            channelsLabel: "推送渠道",
            cadenceOptions: {
              daily: "每日",
              weekly: "每周",
              monthly: "每月",
            },
            channelNames: {
              email: "电子邮件",
              sms: "短信",
              push: "推送",
            },
            save: "保存偏好",
            saving: "正在保存…",
          },
          upcoming: {
            title: "即将到来的日程",
            description: "追踪下一次计划发送和最近的推送记录。",
            nextReminder: "下一次提醒",
            disabled: "提醒功能当前已禁用。",
            recentTitle: "最近推送",
            recentEmpty: "暂无推送记录。",
            table: {
              headers: {
                scheduled: "计划时间",
                channel: "渠道",
                status: "状态",
                sent: "发送时间",
              },
              statuses: {
                sent: "已发送",
                failed: "失败",
                pending: "待处理",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "错误",
              errorDescription: "加载通知统计数据失败。",
              cards: {
                totalTitle: "发送总量",
                totalSubtitle: "历史电子邮件通知总数",
                deliveredTitle: "已送达",
                deliveredSubtitle: "{rate}% 成功率",
                failedTitle: "失败",
                failedSubtitle: "{rate}% 失败率",
                pendingTitle: "待处理",
                pendingSubtitle: "等待发送",
              },
              activity: {
                title: "最近活动",
                description: "过去 7 天的电子邮件通知活动",
                legendDaily: "每日活动",
                legendSent: "已发送",
                legendFailed: "失败",
                emptyTitle: "无最近活动",
                emptySubtitle: "您的通知活动将显示在这里",
              },
              quick: {
                title: "性能指标",
                description: "电子邮件推送性能指标",
                successRate: "推送成功率",
                avgDaily: "日均邮件数",
                perDaySuffix: "/天",
                systemHealth: "系统健康度",
                healthGood: "良好",
                healthNeedsAttention: "需关注",
              },
            },
            history: {
              errorTitle: "错误",
              errorDescription: "加载通知历史失败。",
              headerTitle: "电子邮件历史",
              headerDescription: "查看您的电子邮件通知历史及推送状态",
              totalTemplate: "共 {count} 条通知",
              searchPlaceholder: "搜索通知…",
              statusPlaceholder: "按状态筛选",
              filterAll: "所有状态",
              filterSent: "已发送",
              filterFailed: "失败",
              filterPending: "待处理",
              filterCancelled: "已取消",
              emptyTitle: "未找到通知",
              emptyAdjustFilters: "请尝试调整筛选条件",
              emptyWillAppear: "电子邮件通知发送后将显示在这里",
              loadMore: "加载更多（即将推出）",
              item: {
                toPrefix: "收件人：",
                sentTemplate: "发送于 {date}",
                createdTemplate: "创建于 {date}",
                showMore: "展开更多",
                showLess: "收起",
                idLabel: "通知 ID：",
                errorLabel: "错误：",
                templateLabel: "模板：",
              },
            },
          },
        },
        email: {
          title: "电子邮件通知",
          description: "管理您的电子邮件通知偏好和订阅。",
          cardTitle: "电子邮件设置",
          cardDescription: "配置接收电子邮件通知的方式和时间。",
          save: "保存偏好",
          saving: "正在保存…",
          unsavedChanges: "您有未保存的更改",
          toasts: {
            saveSuccess: "通知偏好已成功更新。",
            saveError: "更新偏好失败。",
          },
          enableLabel: "启用电子邮件通知",
          enableDescription: "接收来自 Polaris 的电子邮件通知",
          enableDescriptionTemplate: "在 {email} 接收邮件通知",
          frequencyLabel: "通知频率",
          frequencyHelp: "选择您希望接收通知的频率",
          digestTimeLabel: "摘要时间",
          digestTimeHelp: "您希望何时收到摘要？",
          categoriesLabel: "通知类别",
          categoriesDescription: "选择您希望接收的通知类型。",
          testEmail: {
            button: "测试邮件",
            sendingLabel: "发送中…",
            firstNameFallback: "测试用户",
            successToast: "测试邮件发送成功。",
            errorToast: "测试邮件发送失败。",
          },
          frequencyOptions: {
            instant: "即时",
            daily: "每日",
            weekly: "每周",
            never: "从不",
          },
          categories: {
            appointments: {
              name: "预约",
              description: "接收即将到来的预约通知",
            },
            documents: {
              name: "文档",
              description: "新文档上传时接收通知",
            },
            messages: {
              name: "消息",
              description: "来自照护团队的新消息提醒",
            },
            biomarkers: {
              name: "生物标志物",
              description: "生物标志物结果和警报通知",
            },
            tasks: {
              name: "任务与提醒",
              description: "任务和截止日期提醒",
            },
            system: {
              name: "系统通知",
              description: "重要的系统更新和账户通知",
            },
            marketing: {
              name: "营销与动态",
              description: "产品更新、小贴士和新闻通讯",
            },
          },
        },
        password: {
          title: "密码",
          changeTitle: "更改密码",
          changeDescription:
            "如果您已设置密码，可在此更新。如果您忘记了密码，请在下方重置。",
          resetTitle: "重置密码",
          resetDescription:
            "如果您忘记了密码，可在此重置。如果您是通过 Github/Google 等第三方注册的，也可以在此设置密码。",
          resetCta: "重置密码 ↗",
          dialog: {
            trigger: "修改密码",
            title: "修改密码",
            description: "在此修改您的密码。您可以更改当前密码并设置新密码。",
            fields: {
              currentPassword: "当前密码",
              newPassword: "新密码",
              confirmNewPassword: "确认新密码",
            },
            actions: {
              save: "保存更改",
              saving: "保存中…",
            },
            toasts: {
              success: "密码修改成功！其他会话已注销。",
              error: "发生了意外错误。",
            },
          },
        },
        sessions: {
          title: "会话",
          description:
            "如有必要，您可以退出所有其他浏览器会话。下方列出了您最近的部分会话，但这可能不完整。如果您认为账户已被盗用，请务必更新密码。",
          errorLoading: "加载会话时出错。",
          refresh: "刷新",
          empty: "未找到会话。",
          toastSuccess: "已成功退出其他会话。",
          toastError: "发生意外错误。",
          revoke: {
            trigger: "退出其他会话",
            title: "确定吗？",
            description:
              "确定要退出其他会话吗？这将退出除当前会话外的所有会话。",
            cancel: "取消",
            confirm: "退出",
            confirming: "正在退出…",
          },
          labels: {
            currentDevice: "当前设备",
            ipAddress: "IP 地址：{address}",
            unknownIp: "未知 IP",
            unknownSystem: "未知系统",
            unknownBrowser: "未知浏览器",
            lastActive: "最后活跃时间：{timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "添加任务",
        addTaskDisabled: "仅管理者可以添加新任务。",
        adding: "添加中…",
        add: "添加任务",
        addPlaceholder: "添加到 {column}",
        viewDetails: "查看详情",
        moveUp: "上移",
        moveDown: "下移",
        toPreviousColumn: "移到上一列",
        toNextColumn: "移至下一列",
        dragHandleDescription: "拖动手柄",
        caregiver: "照护者",
        unassigned: "未分配",
        noDueDate: "无截止日期",
        due: "截止 {date}",
        empty: {
          manage: "暂无任务。添加一条以便跟踪工作进展。",
          view: "此列暂无任务。",
        },
        reorderAriaLabel: "重新排序任务 {title}",
        normal: "普通",
        priority: {
          low: "低",
          normal: "普通",
          high: "高",
          urgent: "紧急",
        },
        keyboardInstructions: {
          grab: "聚焦拖拽手柄并按 Enter 或空格键抓取任务，然后使用方向键移动。按 Escape 取消。",
          grabbed:
            "任务已抓取。使用方向键在列内或跨列移动。按 Enter 放下或按 Escape 取消。",
        },
        form: {
          title: "任务详情",
          currentlyIn: "当前位于 {column}",
          titleLabel: "标题",
          priorityLabel: "优先级",
          dueDateLabel: "截止日期",
          descriptionLabel: "描述",
          selectPriorityPlaceholder: "选择优先级",
          saveChanges: "保存更改",
          saving: "保存中…",
          saveDueDate: "保存截止日期",
          savingDueDate: "保存中…",
          clearDueDate: "清除日期",
          descriptionPlaceholder: "为该任务添加更多背景或下一步行动。",
        },
        lanes: {
          tasks: "任务",
          todo: "待办",
          inProgress: "进行中",
          review: "复核",
          done: "完成",
          notSet: "未设置",
        },
        laneDescriptions: {
          todo: "新的或未分配的支持工作。",
          inProgress: "照护团队成员正在积极处理这些任务。",
          done: "最近完成的工作和跟进。",
        },
        summary: {
          lane: "列",
          assignee: "负责人",
          dueDate: "截止日期",
          priority: "优先级",
          notSet: "未设置",
        },
        activity: {
          title: "活动记录",
          loading: "正在加载活动…",
          empty: "暂无活动记录。",
        },
        assignSelf: "分配给我",
        clearAssignee: "清除负责人",
        readOnly: {
          titleLabel: "标题",
          descriptionLabel: "描述",
          noDetails: "暂无更多详情。",
          notice:
            "您可以查看此任务，但只有具有管理权限的照护团队成员可以编辑它。",
        },
        errors: {
          "patient-id-required": "需要患者 ID。",
          "permission-denied": "您没有管理任务的权限。",
          "title-required": "任务标题不能为空。",
          "invalid-column": "列无效。",
          "invalid-due-date": "截止日期无效。",
          "invalid-assignment": "负责人变更无效。",
          "task-id-required": "需要任务 ID。",
          "invalid-description": "描述无效。",
          "invalid-priority": "优先级无效。",
          "no-changes": "未提交任何更改。",
          "unsupported-action": "不支持的操作。",
        },
        relativeFallback: "很快",
      },
    },
  },
};
