import { documentExclusionCopy } from "../document-exclusion-copy";
import { operationsCopy } from "../operations-copy";
import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { jaAccountErrors, jaAttention, jaUserNav } from "../workspace-copy/ja";
import { mtbResultCopy } from "./mtb-result/ja";

export const ja: TranslationDictionary = {
  attention: jaAttention,
  languageName: "日本語",
  common: {
    home: "ホーム",
    accessibility: {
      skipToMainContent: "メインコンテンツへ移動",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "患者サマリーのキーワード一致に基づく代替推奨事項。",
      guidelineRelevanceUnknown: "患者サマリーから関連性を判定できません。",
      manualReviewRequired: "手動での確認が必要です。",
      manualReviewRequiredTemplate: "手動での確認が必要です: {reasons}",
      eligibilityUnavailable: "適格性を自動で評価できません。",
      rationaleUnavailable: "根拠が提供されていません。",
      trialSiteVerificationTemplate:
        "治験実施施設による確認が必要です: {criterion}",
    },
    labels: {
      patient: "患者",
      you: "あなた",
      features: "機能",
      security: "セキュリティ",
    },
    reports: {
      tagline: "機密 • AI生成 • 医療助言ではありません",
      anonymousPatient: "匿名",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "患者",
        generated: "生成",
        reference: "参照",
        guideline: "ガイドライン",
        language: "言語",
        model: "モデル",
        citations: "引用",
        trials: "臨床試験",
        status: "ステータス",
        agent: "エージェント",
        assessment: "評価",
        complianceScore: "コンプライアンススコア",
        overallConfidence: "総合信頼度",
      },
      markdown: {
        disclaimer:
          "**免責事項:** このレポートはPolaris AIにより生成されました。情報提供のみを目的としており、医療上の助言、診断、治療を構成するものではありません。必ず資格を有する医療提供者に相談してください。",
      },
      medicalDisclaimer: {
        label: "医療免責事項:",
        text: "本レポートは人工知能システム（Polaris）によって生成され、情報提供および教育目的のみを意図しています。医療上の助言、診断、治療を構成するものではありません。ここで提供される内容は、専門的な医療上の助言、診断、治療の代替として使用しないでください。医学的な状態に関するご質問がある場合は、必ず主治医または資格を有する医療提供者に相談してください。本レポートに記載された内容を理由に、専門家の医療上の助言を無視したり受診を遅らせたりしないでください。",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "患者または家族",
      caregiver_support: "介護者",
      caregiver_family_doctor: "かかりつけ医",
      caregiver_oncologist: "腫瘍医",
      apply_as_clinician: "臨床医として申請",
      admin: "管理者",
    },
    recommendations: {
      avoid: "避ける",
      use_with_caution: "注意して使用",
      acceptable: "許容可能",
    },
    actions: {
      contactSupport: "サポートに連絡",
      signIn: "ログイン",
      signUp: "新規登録",
      getStarted: "無料で始める",
      startFreeToday: "今すぐ無料で始める",
      seeHowItWorks: "使い方を見る",
      signOut: "サインアウト",
      save: "保存",
      cancel: "キャンセル",
      delete: "削除",
      deleteConfirmation: "本当に削除してもよろしいですか？",
      edit: "編集",
      view: "表示",
      download: "ダウンロード",
      upload: "アップロード",
      search: "検索",
      filter: "フィルター",
      sort: "並べ替え",
      addFilter: "フィルターを追加",
      export: "エクスポート",
      remove: "削除",
      clear: "クリア",
      more: "その他",
      close: "閉じる",
      confirm: "確認",
      submit: "送信",
      continue: "続行",
      back: "戻る",
      backToHome: "ホームに戻る",
      goHome: "ホームに戻る",
      reloadPage: "ページを再読み込み",
      scrollToTop: "上にスクロール",
      scrollToBottom: "下にスクロール",
    },
    reportPdfActions: {
      downloadPdf: "PDFをダウンロード",
      emailReport: "レポートをメールで送信",
      printFallback: "印刷",
      generatingPdf: "PDFを生成中...",
      pdfUnavailable: "PDFは利用不可",
      menuAriaLabel: "レポートのアクション",
      emailDialog: {
        title: "レポートのPDFをメールで送信",
        description:
          "このレポートのPDFの安全なコピーを指定したメールアドレスに送信します。",
        emailLabel: "宛先メールアドレス",
        emailPlaceholder: "doctor@example.com",
        cancel: "キャンセル",
        send: "メールを送信",
        sending: "送信中...",
        success: "レポートのメール送信が正常にキューに追加されました。",
        errors: {
          invalidEmail: "有効なメールアドレスを入力してください。",
          rateLimited:
            "このレポートへのメール送信リクエストが多すぎます。しばらくしてからもう一度お試しください。",
          reportNotFound: "レポートが見つかりません。",
          pdfGenerating:
            "PDFはまだ生成中です。しばらく待ってからもう一度お試しください。",
          pdfUnavailable: "このレポートではPDFを利用できません。",
          queueUnavailable:
            "メール送信サービスは一時的に利用できません。しばらくしてからもう一度お試しください。",
          generic: "現在、レポートのメール送信ができません。",
        },
      },
    },
    a11y: {
      breadcrumb: "パンくずリスト",
      analysisProgress: "分析の進捗",
      secondOpinionAnalysisProgress: "セカンドオピニオン分析の進捗",
    },
    languageSwitcher: {
      label: "言語",
      placeholder: "言語を選択",
    },
    localeAvailability: {
      title: "言語の利用可否",
      unavailableTemplate:
        "{language} が優先言語として保存されていますが、まだ利用できません。翻訳の確認が完了するまで、Polaris は完全な英語表示で提供されます。",
      unsupportedTemplate:
        "リクエストされた言語「{language}」はサポートされていません。Polaris は完全な英語表示で提供されます。",
      dictionaryLoadFailed:
        "選択された言語を読み込めませんでした。Polaris は完全な英語表示で提供され、このエラーを記録しました。",
      emailNoticeTemplate:
        "保存されている希望言語は {language} です。この言語環境はまだ利用できないため、このメッセージは英語で送信されています。",
      pdfOriginalArtifactNoticeTemplate:
        "{language} がリクエストされましたが、その言語環境はまだ利用できません。外枠のラベルは英語で表示されています。以下のレポート本文は保存されている元の成果物であり、翻訳されていません。",
    },
    passwordField: {
      show: "パスワードを表示",
      hide: "パスワードを非表示",
    },
    colorSchemeToggle: {
      toggleLabel: "配色を切り替える",
      lightTheme: "ライト",
      darkTheme: "ダーク",
      systemTheme: "システム",
    },
    appLogo: {
      tagline: "患者に力を",
    },
    avatarCropper: {
      changeImage: "画像を変更",
      uploadImage: "画像をアップロード",
      userAvatar: "ユーザーアバター",
      defaultAvatar: "デフォルトアバター",
      removeImage: "画像を削除",
      uploadImageFile: "画像ファイルをアップロード",
      avatarCropperTitle: "アバター切り抜き",
      avatarCropperDescription: "アバター切り抜きダイアログ",
      zoomSlider: "ズームスライダー",
      cancel: "キャンセル",
      setAvatar: "アバターを設定",
    },
    avatarSelector: {
      currentAvatarAlt: "現在のアバター",
      fileSizeError: "ファイルサイズは{maxSize}未満である必要があります。",
      fileTypeError: ".jpg、.jpeg、.png、.webp形式のみがサポートされています。",
      changeAvatar: "アバターを変更",
      deleteAvatar: "アバターを削除",
      addAvatar: "アバターを追加",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate:
          "ファイル「{file}」は許可されていないファイル形式です。",
        maxFilesTemplate:
          "アップロードできるファイルは最大{maxFiles}件までです。",
        someFilesTooLargeTemplate:
          "一部のファイルが最大サイズ（{maxSize}）を超えています。",
        fileTooLargeTemplateSingle:
          "ファイルが最大サイズ（{maxSize}）を超えています。",
      },
    },
    aiTipBadge: {
      label: "Polarisのヒント",
    },
    status: {
      loading: "読み込み中…",
      loadingIndicator: "読み込み中…",
      saving: "保存中…",
      deleting: "削除中…",
      signingOut: "サインアウト中…",
      processing: "処理中…",
      reprocessing: "再処理中…",
      updating: "更新中…",
      creating: "作成中…",
      success: "成功",
      error: "エラー",
      warning: "警告",
      info: "情報",
      pending: "保留中",
      ready: "準備完了",
      failed: "失敗",
      archived: "アーカイブ済み",
      open: "オープン",
      snoozed: "スヌーズ済み",
      cleared: "クリア済み",
    },
    priorities: {
      low: "低",
      normal: "通常",
      standard: "標準",
      medium: "中",
      high: "高",
      urgent: "緊急",
      critical: "重大",
    },
    messages: {
      pleaseTryAgain: "もう一度お試しください",
      noResultsFound: "結果が見つかりません",
      invalidRequest: "無効なリクエストです",
      failedToLoadImage: "画像の読み込みに失敗しました",
      unknown: "不明",
      unauthorized: "未認証",
      forbidden: "アクセス拒否",
      profileIncomplete: "プロフィールが不完全です",
      tooManyRequests: "リクエストが多すぎます",
      internalServerError: "サーバー内部エラー",
      methodNotAllowed: "許可されていないメソッド",
      invalidJsonPayload: "無効なJSONペイロード",
      invalidJsonBody: "無効なJSONボディ",
      templateRequired: "テンプレートが必要です",
      patientIdRequired: "患者IDが必要です。",
      validationFailed: "検証に失敗しました",
      invalidIntent: "無効なインテント",
      invalidAction: "無効なアクション。",
      invalidColorScheme: "無効な配色",
      invalidTextSize: "無効な文字サイズの設定",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "患者識別子が必要です",
      assessmentIdentifierRequired: "評価識別子が必要です",
      methodNotAllowed: "許可されていないメソッドです",
      applicationJsonRequired: "application/json リクエストが必要です",
      invalidGenerationInput: "無効な評価生成入力です",
      assessmentAlreadyExists: "評価は既に存在します",
      clinicianAuthorizationRequired: "臨床医の認可が必要です",
      dispositionFieldsRequired: "判定、理由、および冪等性キーが必要です",
      validCorrectionRequired: "有効な修正ペイロードが必要です",
    },
    pageFeedback: {
      ariaLabel: "ページのフィードバック",
      title: "役に立ちましたか？",
      description:
        "フィードバックはPolarisを改善するのに役立ちます。個人の医療情報は共有しないでください。",
      thanks: "ありがとうございます。改善に役立ちます。",
      reasonPrompt: "どこが問題でしたか？",
      actions: {
        yes: "はい",
        no: "いいえ",
        skip: "スキップ",
      },
      reasons: {
        notSureNext: "次に何をすればよいか分からない",
        tooConfusing: "分かりにくい",
        tooTechnical: "専門的すぎる",
        missingInfo: "情報が足りない",
        bug: "うまく動かなかった",
        other: "その他",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "患者ワークスペースを閲覧",
        viewedSummary: "患者サマリーを閲覧",
        viewedDocumentsTab: "ドキュメントタブを閲覧",
        viewedMessagesTab: "メッセージタブを閲覧",
        viewedTasksTab: "タスクタブを閲覧",
        viewedAccessTab: "アクセス権タブを閲覧",
        viewedDocument: "ドキュメントを閲覧",
        viewedDocumentWithTitle: "ドキュメントを閲覧: {title}",
        uploadedDocument: "ドキュメントをアップロード",
        uploadedDocumentWithTitle: "ドキュメントをアップロード: {title}",
        markedDocumentReady: "ドキュメントを「準備完了」にしました。",
        reviewedSummary: "要約を確認済み",
        approvedExtraction: "AI抽出を承認",
        approvedExtractionWithTitle: "AI抽出を承認: {title}",
        sentMessage: "メッセージを送信",
        markedMessagesRead: "メッセージを既読にしました",
        markedMessagesReadWithCount: "{count} 件のメッセージを既読にしました",
        createdTask: "タスクを作成",
        createdTaskWithTitle: "タスクを作成: {title}",
        updatedTask: "タスクを更新",
        updatedTaskWithTitle: "タスクを更新: {title}",
        updatedTaskFieldWithTitle: "タスク「{title}」の{field}を更新",
        movedTask: "タスクを移動",
        movedTaskWithDetails: "タスク「{title}」を{from}から{to}へ移動",
        changedAccessWithLevels: "アクセス権を{prev}から{newLevel}に変更",
        updatedPermissions: "権限を更新",
        requestedManageAccess: "管理アクセスをリクエスト",
        approvedManageAccessRequest: "管理アクセスのリクエストを承認",
        deniedManageAccessRequest: "管理アクセスのリクエストを却下",
        adjustedCredits: "クレジットを調整しました",
        adjustedCreditsWithAmount: "クレジットを {amount} 調整しました",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "タイムスタンプ",
        actorName: "実行者名",
        actorEmail: "実行者メール",
        actorRole: "実行者ロール",
        patientName: "患者名",
        patientEmail: "患者メール",
        action: "アクション",
        resourceType: "リソース種別",
        resourceId: "リソースID",
        description: "説明",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# 患者コンテキストスナップショット",
        patientDemographics: "## 患者基本情報",
        clinicalEntities: "## 臨床エンティティ（文書から抽出）",
        documentSummaries: "## 文書の要約",
        selfReports: "## 自己申告",
        labResults: "## 検査結果",
        cancerBiomarkers: "## がんバイオマーカー",
        biomarkers: "## バイオマーカー",
        timeline: "## タイムライン",
        careTasks: "## ケアタスク",
        patientQuestions: "## 患者の質問",
      },
      tables: {
        selfReports: {
          headers: {
            date: "日付",
            category: "カテゴリ",
            symptom: "症状",
            severity: "重症度",
            notes: "メモ",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "バイオマーカー",
            value: "値",
            range: "範囲",
            flagged: "フラグ",
            observed: "観測日",
          },
        },
        labResults: {
          headers: {
            test: "検査",
            value: "値",
            range: "基準範囲",
            category: "カテゴリ",
            relevance: "関連性",
            flagged: "異常",
            observed: "測定日",
          },
        },
        timeline: {
          headers: {
            date: "日付",
            type: "種類",
            title: "タイトル",
            description: "説明",
          },
        },
        careTasks: {
          headers: {
            status: "状態",
            category: "カテゴリ",
            priority: "優先度",
            title: "タイトル",
            due: "期限",
          },
        },
      },
      defaults: {
        notReported: "未報告",
        unknown: "不明",
        unknownDate: "不明な日付",
        symptomCategory: "症状",
        unknownBiomarker: "不明なバイオマーカー",
        yes: "はい",
        no: "いいえ",
        eventType: "イベント",
        untitledEvent: "無題のイベント",
        done: "完了",
        open: "未完了",
        other: "その他",
        normalPriority: "通常",
        untitledTask: "無題のタスク",
        dash: "—",
        recent: "最近",
        sourceChat: "アシスタントチャット",
        sourceDeepSearch: "ディープサーチ",
        lowConfidenceUploadDateTemplate:
          "日付不明（確認用にアップロード日 {date} として保存）",
      },
      profile: {
        primaryDiagnosis: "主診断",
        stage: "病期",
        dateOfBirth: "生年月日",
        careFacility: "医療機関",
        oncologyLead: "主治腫瘍医",
      },
      entities: {
        diagnoses: "診断",
        treatments: "治療",
        medications: "薬剤",
      },
      labels: {
        clinicalImplications: "臨床的意義",
      },
      documentSummaryUnavailableTemplate:
        "文書 {id} の要約はまだ利用できません",
      updatedTemplate: " _(更新 {date})_",
    },
    tables: {
      defaults: {
        notReported: "未報告",
        untitledSource: "無題のソース",
      },
      biomarkers: {
        headers: {
          observed: "観測日",
        },
      },
    },
    shortcuts: {
      heading: "キーボードショートカット",
      descriptions: {
        goToDashboard: "ホームへ移動",
        goToDocuments: "ドキュメントへ移動",
        goToMessages: "メッセージへ移動",
        goToSettings: "設定へ移動",
        search: "検索",
        newDocument: "新しいドキュメント",
        toggleTheme: "テーマ切り替え",
        showHelp: "ヘルプを表示",
        formSubmit: "フォーム送信",
        formCancel: "キャンセル",
        formReset: "フォームをリセット",
        table: {
          next: "次の行",
          previous: "前の行",
          first: "先頭行",
          last: "最終行",
          select: "行を選択",
          open: "行を開く",
        },
      },
    },
    pagination: {
      ariaLabel: "ページネーション",
      pageOfTemplate: "{total} ページ中 {page} ページ目",
      previous: "前へ",
      next: "次へ",
      goToPrevious: "前のページへ",
      goToNext: "次のページへ",
      morePages: "他のページ",
    },
    sidebar: {
      title: "サイドバー",
      mobileDescription: "モバイルサイドバーを表示します。",
      toggleLabel: "サイドバーの切り替え",
    },
    workspace: {
      viewModeLegend: "ワークスペースの表示モード",
    },
    reportViewMode: {
      legend: "レポート表示モード",
      modes: {
        simple: {
          label: "わかりやすく",
          description: "要約と次のステップ",
        },
        clinical: {
          label: "臨床の詳細",
          description: "全文レポートと技術的な詳細",
        },
      },
    },
    analysisReportWorkspace: {
      clinicianReviewWarning: "未検証のAI草案 — 臨床医による確認が必要です。",
      interpretation: {
        urgent: "緊急",
        high: "高",
        standard: "標準",
        low: "低",
        moderate: "中程度",
        unknown: "不明",
        assessed: "評価済み",
        partial: "一部評価済み",
        insufficient_evidence: "エビデンス不十分",
        not_assessed: "未評価",
      },
      simpleView: "わかりやすい表示",
      clinicalView: "臨床詳細",
      overview: "概要",
      bottomLine: "要点",
      keyFindings: "主な所見",
      priority: "優先度",
      certainty: "確実性",
      urgentDiscussion: "早急に相談する項目",
      dataCompleteness: "データの完全性",
      limitations: "限界",
      evidence: "根拠と情報源",
      gaps: "不足データ",
      discussionItems: "質問と対応",
      provenance: "来歴",
      generated: "生成日時",
      engine: "分析エンジン",
      promptVersion: "プロンプト版",
      schemaVersion: "スキーマ版",
      inputSnapshot: "入力スナップショット",
      current: "現在のレポート",
      outdated: "旧形式のレポート",
      unsupported: "未対応のレポート版",
      newerData: "より新しい患者データがあります",
      upgradeTitle: "このレポートは旧形式の分析を使用しています",
      upgradeDescription:
        "旧形式の内容はここでは表示、コピー、メール送信、エクスポートされません。最新の承認済みスナップショットから現在のレポートを作成する、監査可能な1回限りの無料アップグレードを実行してください。",
      upgradeAction: "無料アップグレードを実行",
      upgradeError:
        "アップグレードはまだ準備できていません。しばらくしてから再試行するか、サポートにお問い合わせください。",
      unsupportedTitle: "このレポートは新しい形式で作成されています",
      unsupportedDescription:
        "現在のビューアーではこの版を安全に表示できません。",
      sectionSelector: "レポートのセクション",
      openSource: "情報源の詳細を開く",
      insufficientEvidence: "検証済みの根拠が不十分です",
    },
    aiDataQuality: {
      title: "この結果について",
      description: "このレポート作成に使われた情報の簡単な確認です。",
      fields: {
        updated: "更新",
        records: "使用した記録",
        sources: "参考文献",
        missing: "不足している情報",
        confidence: "信頼度",
      },
      values: {
        unknown: "不明",
        recordsTemplate: "{count} 件の記録",
        sourcesTemplate: "{count} 件の情報源",
        missingNone: "指摘なし",
        missingTemplate: "{count} 件",
      },
      warnings: {
        newerDataTitle: "新しい情報があります",
        newerDataDescription:
          "作成後に新しい記録が追加されています。もう一度実行することを検討してください。",
      },
      actions: {
        addRecords: "記録を追加",
      },
      caveat:
        "医療助言ではありません。AIは誤ることがあります。出発点として使い、医療チームと確認してください。",
    },
    brand: {
      polarisIconAlt: "Polaris アイコン",
      polarisWordmarkAlt: "Polaris ワードマーク",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "名前",
      email: "メール",
      password: "パスワード",
      confirmPassword: "パスワード確認",
      description: "説明",
    },
    search: {
      quickPlaceholder: "クイック検索…",
      recent: "最近の検索",
    },
    commandPalette: {
      title: "コマンドパレット",
      description: "実行するコマンドを検索…",
    },
    assistant: {
      breadcrumb: "アシスタント",
      heroTitle: "AIアシスタントワークスペース",
      heroDescription:
        "あなたの状況に寄り添いながら、AIがリアルタイムでお答えします。会話でじっくり相談したり、ワンタップで気軽に質問したり。いつでも遠慮なく頼ってください。",
      sidebar: {
        title: "会話履歴",
        description:
          "過去のやり取りを振り返ったり、新しい話題で相談を始めたりできます。",
        newChatAria: "新しいチャットを始める",
        empty:
          "まだ会話はありません。新しいチャットを始めて、気になることを聞いてみましょう。",
      },
      header: {
        newConversation: "新しい会話",
        updatedAgo: "最終更新: {distance}",
        readyFirstMessage: "どんなことでも、遠慮なくご相談ください",
        messagesCount: "{count}件のメッセージ",
      },
      conversation: {
        emptyState: {
          title: "まだメッセージはありません",
          description: "会話を開始すると、ここにメッセージが表示されます",
        },
      },
      input: {
        placeholder: "要約や次の一歩、不安なことなど、何でも聞いてください…",
        placeholderGeneric: "何についてお知りになりたいですか？",
      },
      toasts: {
        sendFailed:
          "メッセージを送信できませんでした。もう一度お試しください。",
        selectConversation: "メッセージを送る前に会話を選択してください。",
        waitStreaming: "AIが返信を作成しています。少しお待ちください。",
      },
      stats: {
        online: "オンライン（準備完了）",
        idle: "待機中",
        prompts: "質問",
        responses: "回答",
        thisWeek: "今週",
        flagged: "注意が必要",
        biomarkers: "バイオマーカー",
        latestDoc: "最新のドキュメント:",
        untitled: "タイトルなし",
        nextEvent: "次の予定:",
        onDate: "日時:",
      },
      empty: {
        title: "まずは気軽に話しかけてみましょう",
        description:
          "ドキュメントの疑問、次回の診察の準備、ご家族へ共有するサマリー作成など、AIアシスタントがいつでもそばでお手伝いします。",
        features: {
          documentAnalysis: "文書の分析・解説",
          visitPreparation: "診察の準備サポート",
          healthSummaries: "健康状態の要約",
          biomarkerInsights: "検査値の傾向分析",
        },
      },
      summaryCard: {
        title: "アシスタント要約",
        online: "オンライン",
        idle: "待機中",
        updated: "更新: {relative}",
        updatedFallback: "たった今更新",
      },
      ui: {
        quickPrompts: "クイックプロンプト",
        thinking: "考え中…",
        thoughtShort: "数秒考えました",
        thoughtDuration: "{seconds} 秒考えました",
        usedSourcesTemplate: "{count} 件のソースを使用",
        send: "メッセージを送信",
        previousBranch: "前のブランチ",
        nextBranch: "次のブランチ",
        branchPageTemplate: "{total} 件中 {current} 件目",
      },
      attachments: {
        addPhotosOrFiles: "写真またはファイルを追加",
        uploadFiles: "ファイルをアップロード",
        imageLabel: "画像",
        fileLabel: "添付ファイル",
        altFallback: "添付ファイル",
        removeAttachmentAria: "添付ファイルを削除",
        errors: {
          accept: "許可されたファイル形式に一致するファイルがありません。",
          maxFileSize: "すべてのファイルが最大サイズを超えています。",
          maxFiles:
            "ファイル数が多すぎます。一部のファイルは追加されませんでした。",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "健康記録をアップロード",
    title: "健康記録をアップロード",
    subtitle:
      "{caregiverName} さんが、Polaris のケアワークスペースに記録をアップロードするよう招待しました。この安全なリンクは24時間以内に有効期限が切れ、1回のみ送信できます。",
    acceptedNotice: "アップロード同意は今回の送信にのみ適用されます。",
    paymentRequired:
      "これらの記録を処理するには、ケア担当者がクレジットを追加する必要があります。ケア担当者に連絡してから、後でもう一度お試しください。",
    unavailable: {
      title: "このアップロードリンクは利用できません",
      message:
        "リンクの有効期限が切れた、すでに使用された、取り消された、または正しく入力されていない可能性があります。ケア担当者に新しいアップロードリンクを依頼してください。",
    },
    agreement: {
      title: "アップロード同意",
      description:
        "このリンクから書類をアップロードする前に、内容を確認して同意してください。",
      checkboxLabel:
        "私は、これらの書類を提出する権限があることを確認し、Polaris がこの患者のケアワークスペースに必要な範囲でのみ保存および分析することに同意します。この同意は今回の送信にのみ適用され、研究またはモデル改善への使用を許可するものではありません。",
      requiredMessage:
        "ファイルを追加する前にアップロード同意事項に同意してください。",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | 患者と介護者のためのAI医療アシスタント",
      description:
        "{app}で医療の道のりを支えます。ケア方針のガイダンス、臨床試験のマッチング、介護者主導のセカンドオピニオン、詳細リサーチ、分子腫瘍ボードのサポートを提供します。",
      keywords:
        "AI医療, ケア方針ガイダンス, 臨床試験, セカンドオピニオン, 詳細リサーチ, 分子腫瘍ボード, 医療記録管理, 介護者支援, Polaris Health",
    },
    hero: {
      badge: "知りたいことを、すべて",
      title: "AI主導の個別化された臨床分析",
      highlight: "あなたの決断を、私たちのサポートが後押しします。",
      description:
        "Polarisは、患者様とご家族が記録を整理し、ケア方針を理解し、臨床試験を見つけ、セカンドオピニオン、詳細リサーチ、分子腫瘍ボードなどの高度なレビューを実行できる介護者と連携できるよう支援します。",
      primaryCta: "無料で始める",
      secondaryCta: "サポート内容を見る",
      trustBadges: [
        "無料で開始",
        "登録で無料クレジット",
        "データ利用を透明に選べるプライバシーとセキュリティの管理機能",
        "任意の研究協力（謝礼あり）",
      ],
    },
    patients: {
      badge: "患者様・ご家族の皆様へ",
      heading: "まずは患者様が直接使えるツールから始められます。",
      description:
        "患者様は、ケア方針のガイダンス、臨床試験のマッチング、任意の研究協力プログラムを通じて、より見通しのよい道筋を得られます。高度な臨床レビュー機能は、招待された介護者を通じて利用できます。",
      cta: "今すぐ始める",
      features: {
        aiCompanion: {
          title: "ケア方針ガイダンス",
          description:
            "ご自身の記録をエビデンスに基づくガイドラインの流れと照合し、どの情報が使われたかを確認し、その結果をケアチームへの質問に変えられます。",
        },
        supportTeam: {
          title: "臨床試験",
          description:
            "診断、バイオマーカー、所在地、治療歴に関連する可能性のある募集中の試験を見つけ、スクリーニング見通しと実施施設による確認が必要な基準を医療者と確認できます。",
        },
        documentHub: {
          title: "研究協力",
          description:
            "承認済みの研究プログラムに非特定化データを共有することを選択し、同意を管理し、キャンペーンがある場合は謝礼を追跡できます。",
        },
      },
    },
    caregivers: {
      badge: "介護者専用の臨床ツール",
      heading: "介護者向け分析は、がん治療計画と日々の支援をつなぎます。",
      description:
        "ご家族、支援者、専門職の介護者は、NCCN腫瘍ガイドラインの背景と介護者向け支持ケアガイドをあわせて確認し、患者様と一緒により安全な質問や支援行動を準備できます。",
      cta: "介護チームに参加",
      features: {
        guidelineAnalysis: {
          title: "介護者向けガイドライン分析",
          description:
            "診断、病期、バイオマーカー、治療経路、タイムラインを、ケアガイドに基づく観察リスト、準備ステップ、介護者からの質問とあわせて確認できます。",
        },
        monitor: {
          title: "セカンドオピニオン",
          description:
            "患者記録、ガイドラインの背景、現在の治療計画を確認し、代替案、見落とされている可能性のある点、主治医チームと話し合うべき論点を整理します。",
        },
        coordinate: {
          title: "詳細リサーチ",
          description:
            "臨床上の質問に焦点を当てて調査を行い、介護者が診察や専門医との相談に備えるために使える、出典付きの要約を受け取れます。",
        },
        assistant: {
          title: "分子腫瘍ボード",
          description:
            "病理所見とゲノム所見を統合し、その症例に関係し得るバイオマーカー、治療法、臨床試験、エビデンスを構造化してレビューします。",
        },
        clinicalTrialMatching: {
          title: "臨床試験マッチング",
          description:
            "患者の診断、バイオマーカー、所在地、治療歴を募集中の試験と比較し、臨床的関連性、スクリーニング見通し、実施施設による確認が必要な基準を医療チームと確認します。",
        },
      },
    },
    howItWorks: {
      heading: "始めるのは簡単です",
      description:
        "難しい設定は必要ありません。いくつかのステップだけで、すぐにケアの連携を始められます。",
      steps: {
        create: {
          step: "1",
          title: "アカウント作成",
          description:
            "患者様として、または介護チームとして登録します。手続きは2分ほどで完了します。",
        },
        connect: {
          step: "2",
          title: "サポートサークルとつながる",
          description:
            "患者様は、ご家族、ご友人、または介護チームメンバーをサークルに招待できます。介護チームメンバーは、招待を承諾するだけでつながることができます。",
        },
        manage: {
          step: "3",
          title: "健康の歩みを一緒に進める",
          description:
            "ドキュメントのアップロード、体調の記録、安心して使えるメッセージ、AIのサポート。必要な機能を、すぐに使い始められます。",
        },
      },
    },
    cta: {
      heading: "今日からケアの歩みを整理しましょう。",
      description:
        "Polarisで記録を整理し、質問を準備し、医療チームや試験実施施設で確認するための臨床試験情報を調べられます。",
      primaryCta: "無料で始める",
      secondaryCta: "ログイン",
      footnote:
        "基本機能は無料 • クレジットカード不要 • データはあなたが管理できます",
    },
    footer: {
      description:
        "あなたと大切な方が健康情報を整理し、質問を準備し、医療チームとのフォローアップを調整できるよう支援します。",
      product: {
        title: "プロダクト",
        links: {
          patients: "患者様・ご家族",
          support: "介護チーム",
          features: "機能紹介",
          pricing: "料金プラン",
        },
      },
      company: {
        title: "運営会社",
        links: {
          about: "私たちについて",
          privacy: "プライバシーポリシー",
          terms: "利用規約",
          security: "セキュリティ",
        },
      },
      support: {
        title: "サポート",
        links: {
          help: "ヘルプセンター",
          contact: "お問い合わせ",
        },
      },
      legal:
        "© {year} {app}。Polaris はシンガポール法人 DPATH PTE. LTD. の製品です。無断転載を禁じます。本サービスは情報提供を目的としたもので、医療上の助言・診断・治療に代わるものではありません。ご自身の健康については、必ず医師または資格を持つ医療従事者にご相談ください。",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "私たちについて | {app}",
        description:
          "Polaris について、そして AI を活用した健康管理ツールで患者様と介護者の方々を支援する私たちの使命をご紹介します。",
      },
      hero: {
        title: "Polaris について",
        description:
          "患者様と介護者の方々が安心して医療の道のりを歩めるよう支援します。",
      },
      mission: {
        title: "私たちの使命",
        content:
          "Polaris は、患者様とそのご家族が医療の道のりを自ら管理できるよう支援するという、シンプルでありながら力強い使命のもとに設立されました。健康情報の管理をより簡単に、より整理された形で、そして負担の少ないものにするツールを、すべての方にお届けしたいと考えています。",
      },
      story: {
        title: "私たちのストーリー",
        content:
          "複雑な医療制度を利用した個人的な経験から生まれた Polaris は、患者様、介護者、医療専門家の間の橋渡しをするために作られました。医療記録の管理、ケアの調整、困難な時期における適切な判断の難しさを、私たちは理解しています。",
      },
      values: {
        title: "私たちの価値観",
        items: [
          {
            title: "患者中心",
            description:
              "私たちがつくるすべてのものは患者様から始まります。皆様のニーズ、プライバシー、そして健康と幸福が、私たちのすべての意思決定の中心にあります。",
          },
          {
            title: "プライバシー第一",
            description:
              "皆様の健康データは何よりも大切なものです。業界最高水準のセキュリティ対策を導入し、個人情報を販売または共有することは決してありません。",
          },
          {
            title: "アクセシブルなイノベーション",
            description:
              "最先端のAI技術を活用して、複雑な健康情報を誰もが理解でき、行動に移せるようにします。",
          },
          {
            title: "思いやりのあるサポート",
            description:
              "医療に向き合うことが時に大きな負担となることを、私たちは理解しています。私たちのプラットフォームは、ストレスを軽減し、最も必要なときに明確な見通しを提供できるように設計されています。",
          },
        ],
      },
      team: {
        title: "私たちのチーム",
        content:
          "Polaris は、テクノロジーを通じて患者様のアウトカム向上に情熱を注ぐ、医療専門家、エンジニア、デザイナーからなる専任チームによって構築されています。",
      },
      cta: {
        title: "一緒に歩みましょう",
        description: "今日から安心して健康情報を管理しましょう。",
        button: "無料で始める",
      },
    },
    contact: {
      meta: {
        title: "お問い合わせ | {app}",
        description:
          "Polaris チームにお問い合わせください。ご質問、ご意見、サポートについてお気軽にどうぞ。",
      },
      hero: {
        title: "お問い合わせ",
        description: "ご質問やご意見がございましたら、ぜひお聞かせください。",
      },
      email: {
        title: "メールサポート",
        description: "一般的なお問い合わせとサポート",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "セキュリティに関する懸念",
        description: "セキュリティ上の脆弱性を報告",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "回答までの時間",
        description:
          "通常、お問い合わせには24〜48営業時間以内にご回答いたします。お急ぎの場合は、件名にその旨をご記載ください。",
      },
      company: {
        title: "会社情報",
        name: "DPATH PTE. LTD.",
        location: "シンガポール",
      },
    },
    help: {
      meta: {
        title: "ヘルプセンター | {app}",
        description:
          "Polaris を使った健康記録管理とケアコーディネーションに関するよくある質問の回答をご覧ください。",
      },
      hero: {
        title: "ヘルプセンター",
        description:
          "よくある質問の回答を見つけて、Polaris を最大限に活用する方法をご確認ください。",
      },
      categories: {
        all: "すべて",
        gettingStarted: "はじめに",
        documents: "書類と記録",
        caregivers: "介護者",
        aiFeatures: "AI 機能",
        privacy: "プライバシーとセキュリティ",
        account: "アカウント管理",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Polaris とは何ですか？",
          answer:
            "Polaris は、患者様とその介護者が医療記録を整理し、ケアを調整し、AI技術を使用して健康に関する書類から洞察を得るのを支援するヘルスケア管理プラットフォームです。",
        },
        {
          category: "gettingStarted",
          question: "アカウントを作成するにはどうすればよいですか？",
          answer:
            "ホームページの「無料で開始」をクリックし、メールアドレスまたは Google アカウントを使用してサインアップしてください。メールを認証し、プロフィールを完成させると開始できます。",
        },
        {
          category: "gettingStarted",
          question: "Polaris は無料で使用できますか？",
          answer:
            "Polaris は主要な機能を備えた無料プランを提供しています。プレミアム機能や追加の AI 分析クレジットは、有料プランを通じて利用可能です。",
        },
        {
          category: "documents",
          question: "どのような種類の書類をアップロードできますか？",
          answer:
            "臨床検査結果、画像診断レポート、病理検査レポート、診療記録など、さまざまな医療文書をアップロードできます。PDF、画像（JPG、PNG）、および一般的な文書形式に対応しています。",
        },
        {
          category: "documents",
          question: "Polaris はどのように書類を処理しますか？",
          answer:
            "当社の AI は、アップロードされた書類を分析して、バイオマーカー、診断、治療の詳細などの主要な情報を抽出します。この情報は、簡単に参照できるように健康タイムラインに整理されます。",
        },
        {
          category: "caregivers",
          question: "アカウントに介護者を招待するにはどうすればよいですか？",
          answer:
            "ダッシュボードに移動し、介護者セクションに移動して「介護者を招待」をクリックします。メールアドレスを入力し、権限レベルを選択してください。介護者にケアチームへの招待が届きます。",
        },
        {
          category: "caregivers",
          question: "介護者にはどのような権限を付与できますか？",
          answer:
            "閲覧のみのアクセス（記録を表示するため）または管理アクセス（書類のアップロードとタスクの管理のため）を許可できます。各介護者が何を表示し、何を実行できるかを正確に制御できます。",
        },
        {
          category: "aiFeatures",
          question: "Polaris はどのような AI 機能を提供していますか？",
          answer:
            "Polaris は、書類からの情報抽出、臨床ガイドラインの照合、関連する臨床試験の検索、セカンドオピニオンの提供、および AI アシスタントを通じた健康記録に関する質問への回答に AI を使用します。",
        },
        {
          category: "aiFeatures",
          question: "AI 分析はどの程度正確ですか？",
          answer:
            "当社の AI は非常に有能ですが、医療専門家を支援するように設計されており、代わるものではありません。AI によって生成された洞察は、常に医療提供者および元の医療記録で確認してください。",
        },
        {
          category: "privacy",
          question: "健康データはどのように保護されますか？",
          answer:
            "保存時および転送時の暗号化、ロールベースのアクセス制御、包括的な監査ログなど、業界をリードするセキュリティ対策を使用しています。お客様のデータがマーケティング目的で販売または共有されることはありません。",
        },
        {
          category: "privacy",
          question: "誰が私の健康情報を閲覧できますか？",
          answer:
            "お客様と、お客様が明示的に招待した介護者のみがお客様の健康情報にアクセスできます。権限を完全に制御でき、いつでもアクセスを取り消すことができます。",
        },
        {
          category: "account",
          question: "アカウントを削除するにはどうすればよいですか？",
          answer:
            "設定ページからアカウントを削除できます。これにより、法的保持要件に従い、当社のシステムからデータが完全に削除されます。",
        },
        {
          category: "account",
          question: "データをエクスポートできますか？",
          answer:
            "はい。設定ページから健康記録とデータをエクスポートできます。いつでも情報にアクセスできるように、さまざまなエクスポート形式をサポートしています。",
        },
      ],
      contact: {
        title: "まだお困りですか？",
        description:
          "お探しの回答が見つからない場合は、サポートチームがお手伝いいたします。",
        button: "サポートに問い合わせる",
      },
    },
    features: {
      meta: {
        title: "プラットフォーム機能 | {app}",
        description:
          "AIによる記録抽出から治験マッチングまで、Polarisの高度なヘルスケア管理機能を探索してください。",
      },
      hero: {
        title: "より良い健康のための強力なツール",
        description:
          "Polarisは最先端のAIと直感的なデザインを組み合わせ、患者様とケアギバーが医療の道のりのあらゆる側面を管理できるようサポートします。",
      },
      sections: [
        {
          id: "health-records",
          title: "インテリジェントな健康記録",
          description:
            "散在する医療ドキュメントを、構造化され検索可能な健康履歴に変換します。",
          items: [
            {
              title: "スマートAI抽出",
              description:
                "PDFや画像から、診断、治療、レポート作成日を高い精度で自動的に抽出します。",
            },
            {
              title: "バイオマーカー追跡",
              description:
                "単位の標準化と基準値フラグ設定により、検査結果の経時変化を可視化します。",
            },
            {
              title: "統合タイムライン",
              description:
                "記録から再構成された、単一の時系列ビューで医療履歴全体を確認できます。",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "臨床意思決定支援",
          description:
            "高度なAIを活用して診断を理解し、治療の選択肢を探索します。",
          items: [
            {
              title: "NCCNガイドラインマッチング",
              description:
                "ご自身のプロフィールがNational Comprehensive Cancer Networkの標準治療プロトコルにどのように適合しているかをご確認いただけます。",
            },
            {
              title: "分子腫瘍ボード",
              description:
                "病理レポートとゲノムレポートをGoogle検索グラウンディングを組み合わせて深く分析し、最新の研究結果を提供します。",
            },
            {
              title: "AIセカンドオピニオン",
              description:
                "記録を包括的にレビューし、見落とされている洞察や代替案を特定します。",
            },
          ],
        },
        {
          id: "collaboration",
          title: "ケアチームの連携",
          description:
            "医療の道のりにおいて、最も大切な人々とつながりを保ちます。",
          items: [
            {
              title: "安全なメッセージング",
              description:
                "許可したケアサークルとポータル内でスレッド形式の会話ができます。メール通知にはメッセージ本文を含めません。",
            },
            {
              title: "ケアサークル",
              description:
                "家族や友人を招待して、記録の閲覧、タスクの管理、ケアの調整をリアルタイムで行えます。",
            },
            {
              title: "タスクの調整",
              description:
                "服薬リマインダー、通院予約の追跡、調整されたケアプランを共有できます。",
            },
          ],
        },
        {
          id: "research",
          title: "研究と治験",
          description: "最新の医療の進歩や臨床研究の機会にアクセスできます。",
          items: [
            {
              title: "治験マッチング",
              description:
                "ClinicalTrials.govとの自動照合により、あなたのプロフィールに関連する研究を見つけます。",
            },
            {
              title: "ディープサーチ",
              description:
                "医学文献を統合し、複雑な健康に関する質問に答えるエージェント型の調査ワークフローです。",
            },
            {
              title: "リワードプログラム",
              description:
                "匿名化されたデータを研究に提供することで、医学の進歩に貢献しながら特典を獲得できます。",
            },
          ],
        },
      ],
      security: {
        title: "信頼できるセキュリティ",
        description:
          "健康データは非常に機密性の高いものであり、最高水準の保護を提供します。",
        items: [
          {
            title: "AI処理コントロール",
            description:
              "外部ドキュメントのAI処理は、デプロイ環境でプライバシーおよびプロバイダー制御が明示的に承認されていない限り無効化されます。",
          },
          {
            title: "暗号化",
            description:
              "ネットワーク通信はTLSで保護されます。保存データの保護は構成された基盤に依存し、導入ごとの検証が必要です。",
          },
          {
            title: "監査ログ",
            description:
              "セキュリティ上重要な操作およびサポート対象の臨床アクションが記録されます。監査範囲は導入されたワークフローごとに検証する必要があります。",
          },
        ],
      },
      cta: {
        title: "健康管理を自分自身の手で始めませんか？",
        description:
          "Polarisを活用して記録を整理し、ケアチームに相談するための出典リンク付きの質問を準備しましょう。",
        button: "今すぐ始める",
      },
    },
    pricing: {
      meta: {
        title: "料金 | {app}",
        description:
          "Polaris の基本機能・高度機能で必要なクレジット数を明確に確認できます。",
      },
      hero: {
        badge: "クレジット料金",
        title: "機能ごとの料金をわかりやすく",
        description:
          "基本・高度いずれの AI ワークフローでも、実行前に請求額を確認できます。",
      },
      summary: {
        title: "クレジット価値",
        pricePerCreditTemplate: "1クレジット = {price}",
        advancedRunTemplate: "{credits}クレジット（高度実行）= {price}",
        bullets: {
          cached: "キャッシュ済み結果の閲覧は常に無料です",
          refund: "分析に失敗した場合は全額返金します",
          neverExpire: "購入したクレジットに有効期限はありません",
        },
      },
      labels: {
        credits: {
          singular: "1クレジット",
          pluralTemplate: "{count}クレジット",
        },
        estimatedCostTemplate: "想定費用: {price}（{unit}）",
      },
      tiers: {
        basic: {
          title: "基本機能",
          description: "記録を整理するための基本的な取り込みワークフローです。",
          items: {
            documentUpload: {
              title: "文書アップロードと処理",
              description:
                "AI 抽出処理の対象となるアップロード文書1件ごとに課金されます。",
              unit: "1文書ごと",
            },
          },
        },
        advanced: {
          title: "高度機能",
          description:
            "治療方針と調査に役立つ、より高コンテキストな AI サービスです。",
          items: {
            guidelineAnalysis: {
              title: "ガイドライン分析",
              description: "最新記録に基づくガイドライン解釈を実行します。",
              unit: "1回あたり",
            },
            guidelineSuggestions: {
              title: "ガイドライン提案",
              description:
                "あなたのプロフィールに基づく次のステップを AI が提案します。",
              unit: "1回あたり",
            },
            secondOpinion: {
              title: "セカンドオピニオン",
              description:
                "現在の治療計画向けにセカンドオピニオン要約を作成します。",
              unit: "1レポートあたり",
            },
            trialMatching: {
              title: "治験マッチング／評価",
              description:
                "候補治験の抽出と、選択した治験への適合評価を行います。",
              unit: "1回あたり",
            },
            deepSearch: {
              title: "ディープサーチ",
              description:
                "記録と根拠資料を横断した多段階の医療リサーチを実行します。",
              unit: "1レポートあたり",
            },
            molecularTumorBoard: {
              title: "分子腫瘍ボード",
              description: "分子病理の解釈レポートを生成します。",
              unit: "1レポートあたり",
            },
          },
        },
      },
      cta: {
        title: "始める準備はできましたか？",
        description:
          "まずは試用クレジットから開始し、必要に応じていつでも追加できます。",
        primary: "はじめる",
        secondary: "サポートに連絡",
      },
    },
  },
  emails: {
    testSubjectTemplate: "テスト: {subject}",
    testPlaceholder: "サンプル",
    footerCopyright: "© 2025 Polaris. 無断転載を禁じます。",
    verification: {
      subject: "Polaris アカウントの確認",
      heroTitle: "Polaris へようこそ",
      heroSubtitle: "あなたの健康への旅がここから始まります",
      heading: "メールアドレスを確認してください",
      greeting: "{name} 様、",
      intro:
        "Polaris へのご登録ありがとうございます。登録を完了し、健康情報の管理を開始するには、以下のボタンをクリックしてメールアドレスを確認してください。",
      action: "メールアドレスを確認する",
      copyInstruction:
        "または、以下のリンクをブラウザにコピー＆ペーストしてください：",
      expiryLabel: "重要：",
      expiryDetail:
        "セキュリティ保護のため、この確認リンクの有効期限は24時間です。",
      ignore:
        "Polaris のアカウントを作成した覚えがない場合は、このメールを破棄してください。",
    },
    passwordReset: {
      subject: "Polaris パスワードのリセット",
      heroTitle: "パスワードのリセット",
      heroSubtitle: "アカウントを保護する",
      heading: "パスワードをリセットする",
      greeting: "{name} 様、",
      intro:
        "Polaris アカウントのパスワードリセットのリクエストを承りました。リクエストに心当たりがある場合は、以下のボタンをクリックして新しいパスワードを作成してください。",
      action: "パスワードをリセットする",
      copyInstruction:
        "または、以下のリンクをブラウザにコピー＆ペーストしてください：",
      expiryLabel: "セキュリティ通知：",
      expiryDetail:
        "保護のため、このパスワードリセットリンクの有効期限は1時間です。",
      ignore:
        "パスワードのリセットをリクエストしていない場合は、このメールを無視してください。アカウントの安全性は保たれています。",
      supportNote:
        "さらにサポートが必要な場合は、介護チームまでお問い合わせください。",
    },
    taskReminder: {
      common: {
        greeting: "{name} 様、",
        labels: {
          task: "タスク",
          due: "期限",
          priority: "優先度",
          category: "カテゴリー",
          notes: "備考",
          createdBy: "作成者",
        },
        cta: "タスクを表示",
        signature: "敬具\nPolaris チーム",
      },
      created: {
        subject: "新しいタスク: {title}",
        heading: "新しいタスクが追加されました",
        intro: "新しいタスクが追加されました：",
        introWithCreator: "{creator} によって新しいタスクが追加されました：",
        closing: "このタスクはいつでも表示・管理できます。",
      },
      dueSoon: {
        subject: "リマインダー: {title} の期限まで24時間です",
        heading: "期限が近づいています",
        intro: "以下のタスクの期限まであと24時間であることをお知らせします：",
        closing: "期限までにタスクを完了するのをお忘れなく！",
      },
      dueUrgent: {
        subject: "至急: {title} の期限まで1時間です",
        heading: "至急タスクのリマインダー",
        intro: "このタスクの期限まであと1時間です：",
        closing: "至急、このタスクを完了させてください！",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "予約のリマインダー: {{date}} の {{title}}",
        html: "<div><h2>予約のリマインダー</h2><p>{{firstName}} 様</p><p>予定されている予約についてお知らせします。</p><p><strong>{{title}}</strong></p><p>日付: {{date}}</p><p>時間: {{time}}</p><p>場所: {{location}}</p><p>医療従事者: {{provider}}</p></div>",
        text: "予約のリマインダー\n\n{{firstName}} 様\n\n{{title}}\n日付: {{date}}\n時間: {{time}}\n場所: {{location}}\n医療従事者: {{provider}}",
      },
      document_uploaded: {
        subject: "新しいドキュメントが利用可能です: {{documentTitle}}",
        html: '<div><h2>新しいドキュメントが利用可能です</h2><p>{{firstName}} 様</p><p>健康記録に {{documentTitle}} が追加されました。</p><p>種類: {{documentType}}</p><p>アップロード日時: {{uploadDate}}</p><p>アップロード者: {{uploadedBy}}</p><p><a href="{{loginUrl}}">ドキュメントを表示</a></p></div>',
        text: "新しいドキュメントが利用可能です\n\n{{firstName}} 様\n\n{{documentTitle}}\n種類: {{documentType}}\nアップロード日時: {{uploadDate}}\nアップロード者: {{uploadedBy}}\n表示: {{loginUrl}}",
      },
      biomarker_alert: {
        subject:
          "バイオマーカーアラート: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>バイオマーカーアラート</h2><p>{{firstName}} 様</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>基準値範囲: {{normalRange}}</p><p>検査日: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">結果を表示</a></p></div>',
        text: "バイオマーカーアラート\n\n{{firstName}} 様\n\n{{biomarkerName}}: {{value}} {{unit}}\n基準値範囲: {{normalRange}}\n検査日: {{testDate}}\n{{recommendation}}\n表示: {{loginUrl}}",
      },
      weekly_digest: {
        subject: "週間健康ダイジェスト - {{weekOf}} の週",
        html: '<div><h2>週間健康ダイジェスト</h2><p>{{firstName}} 様</p><p>{{weekOf}} の週の健康アクティビティをご確認ください。</p><p><a href="{{dashboardUrl}}">ダッシュボード全体を表示</a></p></div>',
        text: "週間健康ダイジェスト\n\n{{firstName}} 様\n\n{{weekOf}} の週の健康アクティビティをご確認ください。\nダッシュボード: {{dashboardUrl}}",
      },
      message_received: {
        subject: "Polarisに新しい安全なメッセージが届いています",
        html: '<div><p>Polarisに新しい安全なメッセージが届いています。</p><p><strong>送信日時：</strong> {{sentTime}}</p><p>プライバシー保護のため、メッセージ本文はサインイン後にのみ表示されます。</p><p><a href="{{messageUrl}}">安全なメッセージを表示</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "Polarisに新しい安全なメッセージが届いています（送信日時：{{sentTime}}）。\nプライバシー保護のため、メッセージ本文はサインイン後にのみ表示されます。\n安全なメッセージを表示：{{messageUrl}}\n\n敬具\nPolaris チーム",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}} 様があなたを介護チームに招待しました",
        html: '<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様が Polaris の介護チームにあなたを招待しました。</p><p>役割：{{relationship}}</p><p>招待の有効期限：{{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">招待を承諾する</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{caregiverName}} 様、\n{{patientName}} 様が介護チームにあなたを招待しました。\n役割：{{relationship}}\n招待の有効期限：{{expirationDate}}\n承諾：{{acceptInvitationUrl}}\n\n敬具\nPolaris チーム",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} 様が招待を承諾しました",
        html: '<div><p>{{patientName}} 様、</p><p>{{caregiverName}} 様が招待を承諾しました。</p><p>メール：{{caregiverEmail}}</p><p>関係：{{relationship}}</p><p><a href="{{caregiversUrl}}">介護チームを管理</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{patientName}} 様、\n{{caregiverName}} 様が招待を承諾しました。\nメール：{{caregiverEmail}}\n関係：{{relationship}}\n管理：{{caregiversUrl}}\n\n敬具\nPolaris チーム",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} 様が招待をキャンセルしました",
        html: "<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様が介護チームへの招待をキャンセルしました。</p><p>心当たりがない場合は、直接ご本人にお問い合わせください。</p><p>敬具<br/>Polaris チーム</p></div>",
        text: "{{caregiverName}} 様、\n{{patientName}} 様が介護チームへの招待をキャンセルしました。\n心当たりがない場合は、直接ご本人にお問い合わせください。\n\n敬具\nPolaris チーム",
      },
      caregiver_invitation_resent: {
        subject:
          "リマインダー：{{patientName}} 様があなたを介護チームに招待しました",
        html: '<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様から介護チームへの招待が届いていることをお知らせします。</p><p>役割：{{relationship}}</p><p>招待の有効期限：{{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">招待を承諾する</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{caregiverName}} 様、\nリマインダー：{{patientName}} 様があなたを介護チームに招待しました。\n役割：{{relationship}}\n招待の有効期限：{{newExpirationDate}}\n承諾：{{acceptInvitationUrl}}\n\n敬具\nPolaris チーム",
      },
      caregiver_permission_updated: {
        subject: "{{patientName}} 様に関するあなたの権限が更新されました",
        html: '<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様があなたの権限を更新しました。</p><p>以前：{{previousPermission}}</p><p>現在：{{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">サポートワークスペースを開く</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{caregiverName}} 様、\n{{patientName}} 様があなたの権限を更新しました。\n以前：{{previousPermission}}\n現在：{{newPermission}}\nワークスペースを開く：{{supportWorkspaceUrl}}\n\n敬具\nPolaris チーム",
      },
      caregiver_access_revoked: {
        subject: "{{patientName}} 様へのアクセス権限が取り消されました",
        html: "<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様が、ご自身の健康情報へのアクセス権限を取り消しました。</p><p>心当たりがない場合は、直接ご本人にお問い合わせください。</p><p>敬具<br/>Polaris チーム</p></div>",
        text: "{{caregiverName}} 様、\n{{patientName}} 様が、ご自身の健康情報へのアクセス権限を取り消しました。\n心当たりがない場合は、直接ご本人にお問い合わせください。\n\n敬具\nPolaris チーム",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} 様が管理アクセスリクエストを承認しました",
        html: '<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様があなたの管理アクセスリクエストを承認しました。ドキュメント、メッセージ、タスクの管理ができるようになりました。</p><p><a href="{{supportWorkspaceUrl}}">サポートワークスペースを開く</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{caregiverName}} 様、\n{{patientName}} 様があなたの管理アクセスリクエストを承認しました。ドキュメント、メッセージ、タスクの管理ができるようになりました。\nワークスペースを開く：{{supportWorkspaceUrl}}\n\n敬具\nPolaris チーム",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} 様が管理アクセスリクエストを拒否しました",
        html: '<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様があなたの管理アクセスリクエストを拒否しました。引き続き閲覧のみのアクセスとなります。</p><p><a href="{{supportWorkspaceUrl}}">サポートワークスペースを開く</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{caregiverName}} 様、\n{{patientName}} 様があなたの管理アクセスリクエストを拒否しました。引き続き閲覧のみのアクセスとなります。\nワークスペースを開く：{{supportWorkspaceUrl}}\n\n敬具\nPolaris チーム",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} 様から管理アクセスのリクエストがありました",
        html: '<div><p>{{patientName}} 様、</p><p>{{caregiverName}} 様（{{caregiverEmail}}）から、ドキュメントやタスクの整理を支援するための管理レベルのアクセス権限のリクエストがありました。</p><p><a href="{{dashboardUrl}}">リクエストを確認する</a></p><p>すでに対応済みの場合は、このメールを無視してください。</p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{patientName}} 様、\n{{caregiverName}} 様（{{caregiverEmail}}）から、ドキュメントやタスクの整理を支援するための管理レベルのアクセス権限のリクエストがありました。\nリクエストを確認：{{dashboardUrl}}\nすでに対応済みの場合は、このメールを無視してください。\n\n敬具\nPolaris チーム",
      },
      manage_access_request_decision: {
        subject: "管理アクセスリクエストの結果：{{decision}}",
        html: '<div><p>{{caregiverName}} 様、</p><p>{{patientName}} 様への管理アクセスリクエストは {{decision}} されました。</p><p><a href="{{dashboardUrl}}">ワークスペースを開く</a></p><p>敬具<br/>Polaris チーム</p></div>',
        text: "{{caregiverName}} 様、\n{{patientName}} 様への管理アクセスリクエストは {{decision}} されました。\nワークスペースを開く：{{dashboardUrl}}\n\n敬具\nPolaris チーム",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "メールアドレス",
      passwordLabel: "パスワード",
      nameLabel: "お名前",
      newPasswordLabel: "新しいパスワード",
      confirmPasswordLabel: "新しいパスワード（確認）",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "パスワードを入力",
      namePlaceholder: "お名前を入力",
      forgotPasswordLink: "パスワードをお忘れですか？",
      backToSignIn: "ログイン画面に戻る",
      orContinue: "または",
      socialLoginWith: "{provider}でログイン",
      sessionExpired:
        "セキュリティのためセッションが切れました。お手数ですが、もう一度ログインしてください。",
    },
    signIn: {
      title: "おかえりなさい",
      description: "ログインして、続きを始めましょう。",
      button: "ログイン",
      buttonLoading: "ログイン中…",
      noAccount: "アカウントをお持ちでない方は",
      noAccountCta: "新規登録",
    },
    signUp: {
      title: "新規登録",
      description:
        "アカウントを作成して、あなたに合わせた健康分析とサポートを受け取りましょう。無料で始められます。",
      roleLegend: "どちらの立場で利用されますか？",
      roleHelper:
        "最適な機能をご案内するためにお聞きしています。「介護チーム」には、ご友人や医療・ケア関係の方も含まれます。",
      roles: {
        patient: {
          label: "患者様・ご家族",
          description: "ご自身やご家族の健康管理に。",
        },
        caregiver_support: {
          label: "医療・ケア関係者",
          description: "患者様のケアやサポートをされる方。",
        },
      },
      button: "アカウント作成",
      buttonLoading: "作成中…",
      terms: {
        template:
          "登録することで、当社の{terms}および{privacy}に同意したものとみなされます。",
        agreement:
          "{terms}と{privacy}を確認し、{medicalDisclaimer}に同意します。",
        termsLabel: "利用規約",
        privacyLabel: "プライバシーポリシー",
        medicalDisclaimerLabel: "医療免責事項",
      },
      hasAccount: "すでにアカウントをお持ちの方は",
      hasAccountCta: "ログイン",
    },
    forgotPassword: {
      title: "パスワードの再設定",
      description:
        "ご登録のメールアドレスを入力してください。再設定用のリンクをお送りします。",
      placeholder: "メールアドレス",
      button: "再設定リンクを送信",
      buttonLoading: "送信中…",
      successToast: "パスワード再設定リンクをメールに送信しました！",
    },
    resetPassword: {
      title: "新しいパスワードの設定",
      description:
        "8文字以上の新しいパスワードを入力してください。できるだけ強力なパスワードをおすすめします。",
      emailLabel: "メールアドレス",
      button: "パスワードを変更",
      buttonLoading: "変更中…",
      successToast:
        "パスワードを再設定しました。もう一度サインインしてください。",
    },
    betterError: {
      metaTitle: "認証エラー",
      title: "認証エラー",
      descriptionFallback:
        "リクエストの処理中に問題が発生しました。もう一度お試しいただくか、問題が続く場合はアプリの管理者にお問い合わせください。",
      actions: {
        signIn: "サインインへ",
        goHome: "ホームへ",
      },
      errorCodeTemplate: "エラーコード: {code}",
    },
    completeProfile: {
      titleTemplate: "ようこそ、{name}さん。プロフィールを完成させましょう。",
      title: "ようこそ！プロフィールを設定しましょう。",
      description:
        "あなたに合わせたサポートをお届けするため、いくつか質問にお答えください。",
      roleLegend: "あなたの役割について教えてください",
      roleHelper:
        "この情報は、Polarisの体験を最適化するために使用されます。あとから変更することも可能です。",
      button: "プロフィールを保存",
      buttonLoading: "保存中…",
      errors: {
        agreementRequired: "利用規約とプライバシーポリシーに同意してください。",
        saveFailed: "役割を保存できませんでした。もう一度お試しください。",
      },
    },
    errors: {
      invalidFormData: "フォームデータが無効です。",
      verifyEmailBeforeSignIn:
        "サインインする前にメールアドレスを確認してください。",
      resendEmail: "メールを再送信",
      signInFailed: "サインインに失敗しました。",
      invalidLoginMethod: "無効なログイン方法です。",
      unexpectedError: "予期しないエラーが発生しました。",
      signUpSuccessful:
        "登録が完了しました！確認リンクをメールでご確認ください。",
      didntReceiveIt: "届きませんでしたか？",
    },
    pageTitles: {
      signIn: "サインイン",
      signUp: "サインアップ",
    },
    resendVerification: {
      title: "確認メールの再送信",
      description:
        "メールアドレスを入力して、新しい確認リンクを受け取ってください。",
      emailLabel: "メールアドレス",
      emailPlaceholder: "email@example.com",
      submit: "確認メールを送信",
      submitting: "送信中…",
      tipsTitle: "メールが届きませんか？",
      tips: [
        "迷惑メール（Spam）フォルダをご確認ください",
        "入力したメールアドレスが正しいかご確認ください",
        "数分待ってからもう一度ご確認ください",
      ],
      alreadyVerified: "すでに確認済みですか？",
      signInCta: "ログイン",
      success:
        "確認メールを送信しました。受信トレイと迷惑メールをご確認ください。",
      invalidEmail: "有効なメールアドレスを入力してください",
      failedToSend: "確認メールの送信に失敗しました。もう一度お試しください。",
    },
  },
  notFound: {
    title: "見つかりません",
    message: "お探しのページが見つかりませんでした。",
    content: "見つかりません",
    detail:
      "お探しのページは存在しないか、移動された可能性があります。前のページに戻るか、ホームへお戻りください。",
    pageNotFoundDetail: "要求されたページは見つかりませんでした。",
  },
  errors: {
    unexpected: "予期しないエラーが発生しました。",
    notFound404: "404 見つかりません",
    error: "エラー",
    generic: "エラーが発生しました",
    operationFailed: "操作に失敗しました",
    serverConfiguration: "サーバー設定エラーです。もう一度お試しください。",
    boundary: {
      title: "問題が発生しました",
      notFoundTitle: "ページが見つかりません。",
      unexpectedDetail:
        "予期しないエラーが発生しました。もう一度お試しください。",
      stackTrace: "スタックトレース",
    },
  },
  validation: {
    password: {
      required: "パスワードは必須です。",
      minLength: "パスワードは8文字以上である必要があります。",
      maxLength: "パスワードは32文字未満である必要があります。",
    },
    name: {
      required: "名前は必須です。",
      minLength: "名前は3文字以上である必要があります。",
    },
    adminName: {
      minLength: "名前は2文字以上である必要があります。",
      maxLength: "名前は120文字以内である必要があります。",
    },
    email: {
      required: "メールアドレスは必須です。",
      tooLong: "メールアドレスは190文字以内で入力してください。",
      invalid: "メールアドレスが無効です。",
    },
    token: {
      required: "トークンは必須です。",
    },
    agreement: {
      required: "利用規約に同意する必要があります。",
    },
    auth: {
      invalidProvider: "無効なサインインプロバイダーが指定されました。",
      passwordConfirmationMismatch:
        "新しいパスワードと確認用パスワードが一致しません。",
    },
    todos: {
      titleRequired: "タスクのタイトルは必須です。",
      titleMinLength: "タスクのタイトルは10文字以上である必要があります。",
      titleMaxLength: "タスクのタイトルは255文字未満である必要があります。",
      patientIdRequired: "有効な患者IDが必要です。",
      dueDateFuture: "期限日は未来の日付を指定してください。",
    },
    patientInsights: {
      numberInvalid: "有効な数値を入力してください。",
      valueRequired: "値は必須です。",
      unitRequired: "数値結果には単位が必要です。",
      valueTooLong: "値が長すぎます（最大500文字）。",
      observationDateRequired: "観察日は必須です。",
      dateInvalid: "有効な日付を入力してください。",
      biomarkerNameRequired: "バイオマーカー名を入力してください。",
      biomarkerNameTooLong: "バイオマーカー名が長すぎます。",
      unitTooLong: "単位は24文字以内である必要があります。",
      minCannotExceedMax: "最小値は最大値を超えられません。",
      categoryRequired: "カテゴリを選択してください。",
      categoryTooLong: "カテゴリが長すぎます。",
      symptomTooLong: "症状名を短くしてください。",
      severityInvalid: "重症度を選択してください。",
      noteTooLong: "メモは2000文字以内にしてください。",
      noteOrSymptomRequired: "記録するにはメモまたは症状を入力してください。",
      idRequired: "IDは必須です。",
      eventTypeInvalid: "有効なイベント種別を選択してください。",
      titleRequired: "タイトルは必須です。",
      titleTooLong: "タイトルが長すぎます（最大200文字）。",
      descriptionTooLong: "説明が長すぎます（最大1000文字）。",
    },
    adminPatients: {
      patientNameRequired: "患者名は必須です。",
      patientRequired: "患者は必須です。",
      patientIdRequired: "患者IDは必須です。",
      supportConnectionRequired: "サポート接続は必須です。",
      relationshipIdRequired: "関係IDは必須です。",
      keepUnder190: "190文字以内にしてください。",
      languageTooLong: "言語は80文字以内である必要があります。",
      dateFormatYyyyMmDd: "YYYY-MM-DD 形式を使用してください。",
      permissionLevelRequired: "権限レベルを選択してください。",
      relationshipTooLong: "関係は120文字以内である必要があります。",
    },
    adminCaregivers: {
      caregiverNameRequired: "介護者名は必須です。",
      caregiverRequired: "介護者は必須です。",
      caregiverIdRequired: "介護者IDは必須です。",
      connectionRequired: "接続は必須です。",
      relationshipIdRequired: "接続IDは必須です。",
      roleRequired: "役割を選択してください。",
      permissionLevelRequired: "権限レベルを選択してください。",
      relationshipTooLong: "関係性は120文字以内で入力してください。",
    },
    adminUsers: {
      userIdRequired: "ユーザーIDは必須です。",
      amountRequired: "金額は必須です。",
      amountInvalid: "整数を入力してください。",
      amountCannotBeZero: "金額はゼロにできません。",
      amountTooLarge: "金額が大きすぎます。",
      reasonRequired: "理由は必須です。",
      reasonTooLong: "理由は190文字以内で入力してください。",
    },
    file: {
      required: "ファイルは必須です。",
    },
  },
  todos: {
    title: "タスク",
    addTask: "タスクを追加",
    viewAllTasks: "すべてのタスクを見る",
    createTaskTitle: "新しいタスクを作成",
    createTaskDescription: "詳細、優先度、期限を設定してタスクを作成します。",
    assignedPatientRequired: "タスクを作成するには担当患者が必要です。",
    summary: {
      caughtUp: "すべて完了しました。",
      pendingTemplate: "未完了タスク: {pending}",
      pendingOverdueTemplate: "未完了: {pending} · 期限超過: {overdue}",
    },
    emptyState: {
      title: "タスクはまだありません",
      description: "タスクを追加してケア計画を管理しましょう。",
    },
    noTasksFound: "タスクが見つかりません",
    noTasksFoundDetail: "条件を変更するか、新しくタスクを作成してください。",
    filters: {
      allTasks: "すべてのタスク",
      overdue: "期限切れ",
      dueToday: "今日が期限",
      thisWeek: "今週",
      completed: "完了済み",
      allPriorities: "すべての優先度",
      urgent: "緊急",
      high: "高",
      normal: "中",
      low: "低",
      allCategories: "すべてのカテゴリ",
      medication: "服薬",
      appointment: "予約",
      exercise: "運動",
      diet: "食事",
      labWork: "検査",
      other: "その他",
    },
    form: {
      patient: "患者",
      selectPatient: "患者を選択",
      taskTitle: "タスク名",
      taskTitlePlaceholder: "タスクの説明を入力",
      priority: "優先度",
      selectPriority: "優先度を選択",
      category: "カテゴリ",
      selectCategory: "カテゴリを選択",
      dueDate: "期限（任意）",
      notes: "メモ（任意）",
      notesPlaceholder: "詳細やメモを入力",
      addTask: "タスクを追加",
      addingTask: "追加中…",
    },
    item: {
      overdueBy: "期限切れ",
      due: "期限",
      overdueByTemplate: "期限超過 {distance}",
      dueToday: "今日が期限",
      dueTemplate: "期限 {distance}",
    },
    errors: {
      patientRequired: "患者は必須です。",
      todoNotFound: "タスクが見つかりません。",
      accessDenied: "アクセスが拒否されました。",
    },
    apiErrors: {
      todoIdRequired: "タスクIDが必要です。",
    },
  },
  userNav: jaUserNav,
  admin: {
    nav: {
      dashboard: "ホーム",
      auditLog: "監査ログ",
      users: "ユーザー",
      patients: "患者",
      caregivers: "介護者",
      systemSettings: "システム設定",
      operations: "運用",
      roles: "ロール",
      permissions: "権限",
      settings: "設定",
      cache: "キャッシュ管理",
    },
    operations: operationsCopy["ja"],
    userMenu: {
      accountSettings: "アカウント設定",
      logout: "ログアウト",
      avatarAlt: "ユーザーアバター",
    },
    cache: {
      description:
        "LLMキャッシュのパフォーマンスとストレージを管理・監視します",
      actions: {
        refresh: "更新",
        clearExpired: "期限切れを削除",
        clearAll: "すべて削除",
      },
      dialogs: {
        clearExpired: {
          title: "期限切れのエントリを削除しますか？",
          description: "有効期限を過ぎたキャッシュ行を削除します。",
        },
        clearAll: {
          title: "すべてのキャッシュエントリを削除しますか？",
          description:
            "すべてのLLMキャッシュエントリを削除します。キャッシュが再び温まるまで、レイテンシとコストが増加する可能性があります。",
        },
        clearNamespace: {
          title: "名前空間を削除しますか？",
          descriptionTemplate:
            "{namespace} 内のすべてのキャッシュエントリを削除します。",
        },
      },
      metrics: {
        namespaces: "名前空間",
        totalEntries: "総エントリ数",
        expiredEntries: "期限切れエントリ",
        totalSize: "総サイズ",
      },
      table: {
        title: "キャッシュ名前空間",
        headers: {
          namespace: "名前空間",
          entries: "エントリ",
          expired: "期限切れ",
          size: "サイズ",
          lastUpdated: "最終更新",
          nextExpiry: "次の有効期限",
          actions: "操作",
        },
        empty: "キャッシュエントリが見つかりません。",
      },
    },
    patients: {
      pageTitle: "患者",
      activeRecordsTemplate: {
        singular: "1 件の有効な記録。",
        pluralTemplate: "{count} 件の有効な記録。",
      },
      toasts: {
        deleted: "患者を削除しました。",
        deleteFailed: "患者を削除できませんでした。",
      },
      apiErrors: {
        "email-already-exists":
          "そのメールアドレスのユーザーはすでに存在します。",
        "email-already-in-use":
          "そのメールアドレスは別のユーザーが使用しています。",
        "patient-delete-failed":
          "患者の削除に失敗しました。もう一度お試しいただくか、サポートにお問い合わせください。",
        "patient-load-failed":
          "患者情報を読み込めませんでした。もう一度お試しください。",
        "patient-not-found": "患者が見つかりません。",
        "support-email-required":
          "サポートメンバーのメールアドレスが必要です。",
        "support-email-not-caregiver":
          "そのメールアドレスは介護者アカウントではありません。",
        "support-member-create-failed":
          "サポートメンバーを作成できませんでした。",
        "support-connection-already-exists":
          "このサポートメンバーはすでに接続されています。",
        "support-connection-load-failed":
          "サポート接続を読み込めませんでした。",
        "support-connection-not-found": "サポート接続が見つかりません。",
      },
      detail: {
        joinedTemplate: "{relative}に参加",
        lastUpdatedTemplate: "最終更新：{relative}",
        supportTeamDescription: "介護チームのアクセスと招待を管理します。",
        supportTeamEmpty: "サポートメンバーはまだいません。",
        deleteRecord: "患者記録を削除",
      },
      create: {
        title: "新規患者",
        description: "新しい患者記録を作成します",
        addPatient: "患者を追加",
        fullName: "氏名",
        email: "メール",
        preferredName: "呼び名",
        preferredLanguage: "希望言語",
        primaryDiagnosis: "主診断",
        diagnosisStage: "診断ステージ",
        careFacility: "医療機関",
        oncologyLead: "担当腫瘍内科医",
        dateOfBirth: "生年月日",
        cancel: "キャンセル",
        create: "患者を作成",
        creating: "患者を作成中…",
        placeholders: {
          name: "山田 太郎",
          email: "patient@example.com",
          optional: "任意",
        },
        toasts: {
          added: "患者を追加しました。",
          saveFailed: "患者を保存できませんでした。",
        },
      },
      edit: {
        trigger: "プロフィールを編集",
        title: "患者を編集",
        description: "患者情報を更新します。変更は介護者に直ちに反映されます。",
        save: "変更を保存",
        saving: "保存中…",
        toasts: {
          updated: "患者情報を更新しました。",
          updateFailed: "患者情報を更新できませんでした。",
        },
      },
      table: {
        emptyMessage: "患者はまだいません。",
        notAvailable: "—",
        search: {
          placeholder: "名前またはメールで検索",
          ariaLabel: "患者を検索",
          clearFilterAriaLabel: "フィルターをクリア",
        },
        columns: {
          patient: "患者",
          diagnosis: "診断",
          supportTeam: "介護者",
          createdAt: "作成日",
          preferredTemplate: "呼び名: {name}",
        },
        supportTeam: {
          activeTemplate: "有効: {count}",
          pendingTemplate: "保留中: {count}",
        },
        actions: {
          open: "開く",
          remove: "削除",
        },
        deleteDialog: {
          title: "患者記録を削除しますか？",
          description:
            "患者、関連書類、サポート接続がすべて削除されます。この操作は取り消せません。",
          cancel: "キャンセル",
          confirm: "削除",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "サポートメンバー",
            relationship: "関係",
            permissions: "権限",
            status: "ステータス",
            invited: "招待",
            actions: "操作",
          },
          fallbackSupportMember: "サポートメンバー",
        },
        removeDialog: {
          title: "サポートメンバーを削除しますか？",
          description: "この患者へのアクセスが直ちに失われます。",
        },
        toasts: {
          removed: "サポートメンバーを削除しました。",
          removeFailed: "メンバーを削除できませんでした。",
        },
        add: {
          trigger: "サポートメンバーを追加",
          title: "介護者を招待",
          description: "介護者、ご家族、または臨床医をこの患者に接続します。",
          fields: {
            relationship: "関係性（任意）",
            permissions: "権限",
            status: "ステータス",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "例: 姉妹、腫瘍内科医",
            accessLevel: "レベルを選択",
            status: "ステータスを選択",
          },
          accessLevels: {
            view: "閲覧のみ",
            edit: "管理可能",
          },
          statuses: {
            pending: "保留中",
            accepted: "承認済み",
            revoked: "取り消し済み",
          },
          actions: {
            invite: "サポートを招待",
            inviting: "招待中…",
          },
          toasts: {
            added: "サポートメンバーを追加しました。",
            addFailed: "サポートメンバーを追加できませんでした。",
          },
        },
        edit: {
          title: "アクセスを編集",
          descriptionTemplate: "{name} の権限またはステータスを調整します。",
          supportMemberFallback: "サポートメンバー",
          fields: {
            relationship: "関係性（任意）",
            permissions: "権限",
            status: "ステータス",
          },
          placeholders: {
            relationship: "例: 姉妹",
            accessLevel: "レベルを選択",
            status: "ステータスを選択",
          },
          accessLevels: {
            view: "閲覧のみ",
            edit: "管理可能",
          },
          statuses: {
            pending: "保留中",
            accepted: "承認済み",
            revoked: "取り消し済み",
          },
          actions: {
            save: "保存",
            saving: "保存中…",
          },
          toasts: {
            updated: "サポートメンバーを更新しました。",
            updateFailed: "サポートメンバーを更新できませんでした。",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "介護者",
      professional: "専門職",
      professionalBadge: "プロ",
      notProfessional: "一般",
      activeRecordsTemplate: {
        singular: "1 名の介護者。",
        pluralTemplate: "{count} 名の介護者。",
      },
      toasts: {
        deleted: "介護者を削除しました。",
        deleteFailed: "介護者を削除できませんでした。",
      },
      apiErrors: {
        "email-already-exists":
          "そのメールアドレスのユーザーは既に存在します。",
        "email-already-in-use":
          "そのメールアドレスは別のユーザーが使用しています。",
        "invalid-role": "有効な介護者の役割を選択してください。",
        "caregiver-delete-failed":
          "介護者の削除に失敗しました。もう一度お試しいただくか、サポートにお問い合わせください。",
        "caregiver-load-failed":
          "介護者の詳細を読み込めませんでした。もう一度お試しください。",
        "caregiver-not-found": "介護者が見つかりません。",
        "patient-email-required": "患者のメールアドレスは必須です。",
        "patient-not-found": "患者が見つかりません。",
        "patient-email-not-patient":
          "そのメールアドレスは患者以外のアカウントに属しています。",
        "connection-already-exists":
          "この介護者は既にその患者に接続されています。",
        "connection-load-failed": "患者接続を読み込めませんでした。",
        "connection-not-found": "患者接続が見つかりません。",
      },
      detail: {
        joinedTemplate: "{relative} に参加",
        lastUpdatedTemplate: "{relative} に最終更新",
        roleLabel: "役割",
        professionalLabel: "メンバーシップ",
        professionalGrantedByTemplate: "{date}に{name}によって付与",
        statusLabel: "ステータス",
        statusActive: "有効",
        statusBanned: "停止中",
        patientsDescription: "この介護者がアクセスできる患者を管理します。",
        patientsEmpty: "接続されている患者はまだいません。",
        deleteAccount: "介護者アカウントを削除",
      },
      create: {
        title: "新規介護者",
        description: "新しい介護者アカウントを作成",
        addCaregiver: "介護者を追加",
        fullName: "氏名",
        email: "メールアドレス",
        role: "役割",
        create: "介護者を作成",
        creating: "介護者を作成中…",
        placeholders: {
          name: "山田 花子",
          email: "caregiver@example.com",
          role: "役割を選択",
        },
        toasts: {
          added: "介護者を追加しました。",
          saveFailed: "介護者を保存できませんでした。",
        },
      },
      edit: {
        trigger: "プロフィールを編集",
        title: "介護者を編集",
        description:
          "介護者の詳細を更新します。変更はすべての接続患者に適用されます。",
        professionalMembership: "専門メンバーシップ",
        professionalMembershipDescription:
          "限定の専門ツール（HIS/EMRエクスポートと患者教育レポート）へのアクセスを付与します。",
        save: "変更を保存",
        saving: "保存中…",
        toasts: {
          updated: "介護者を更新しました。",
          updateFailed: "介護者を更新できませんでした。",
        },
      },
      table: {
        emptyMessage: "介護者はまだいません。",
        notAvailable: "—",
        search: {
          placeholder: "名前またはメールで検索",
          ariaLabel: "介護者を検索",
          clearFilterAriaLabel: "フィルターをクリア",
        },
        columns: {
          caregiver: "介護者",
          professional: "専門職",
          patients: "患者",
          createdAt: "作成日",
        },
        filters: {
          professional: "専門職",
          professionalBadge: "プロ",
          notProfessional: "一般",
        },
        patients: {
          activeTemplate: "有効: {count}",
          pendingTemplate: "保留中: {count}",
        },
        actions: {
          open: "開く",
          remove: "削除",
        },
        membershipDialog: {
          title: "プロフェッショナル会員資格を取り消しますか？",
          description:
            "この介護者はプロフェッショナル専用ツールにアクセスできなくなります。既存の患者データは変更されません。",
          confirm: "会員資格を取り消す",
        },
        deleteDialog: {
          title: "介護者アカウントを削除しますか？",
          description:
            "介護者と患者接続が削除されます。この操作は取り消せません。",
          cancel: "キャンセル",
          confirm: "削除",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "患者",
            relationship: "関係性",
            permissions: "権限",
            status: "ステータス",
            invited: "招待日",
            actions: "操作",
          },
        },
        removeDialog: {
          title: "患者接続を削除しますか？",
          description: "この患者へのアクセスが直ちに失われます。",
        },
        toasts: {
          removed: "患者接続を削除しました。",
          removeFailed: "接続を削除できませんでした。",
        },
        add: {
          trigger: "患者を追加",
          title: "患者を接続",
          description:
            "この介護者に患者のワークスペースへのアクセスを付与します。",
          fields: {
            relationship: "関係性（任意）",
            permissions: "権限",
            status: "ステータス",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "例: 主介護者",
            accessLevel: "レベルを選択",
            status: "ステータスを選択",
          },
          accessLevels: {
            view: "閲覧のみ",
            edit: "管理可能",
          },
          statuses: {
            pending: "保留中",
            accepted: "承認済み",
            revoked: "取り消し済み",
          },
          actions: {
            connect: "患者を接続",
            connecting: "接続中…",
          },
          toasts: {
            added: "患者を接続しました。",
            addFailed: "患者を接続できませんでした。",
          },
        },
        edit: {
          title: "アクセスを編集",
          descriptionTemplate: "{name} の権限またはステータスを調整します。",
          fields: {
            relationship: "関係性（任意）",
            permissions: "権限",
            status: "ステータス",
          },
          placeholders: {
            relationship: "例: 主介護者",
            accessLevel: "レベルを選択",
            status: "ステータスを選択",
          },
          accessLevels: {
            view: "閲覧のみ",
            edit: "管理可能",
          },
          statuses: {
            pending: "保留中",
            accepted: "承認済み",
            revoked: "取り消し済み",
          },
          actions: {
            save: "保存",
            saving: "保存中…",
          },
          toasts: {
            updated: "接続を更新しました。",
            updateFailed: "接続を更新できませんでした。",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "ユーザーが見つかりません。",
        selection: {
          selectAllAria: "すべて選択",
          selectRowAria: "行を選択",
        },
        search: {
          placeholder: "名前で検索",
          ariaLabel: "名前で検索",
          clearFilterAriaLabel: "フィルターをクリア",
        },
        actions: {
          adjustCredits: "クレジットを調整",
        },
        columns: {
          user: "ユーザー",
          id: "ID",
          role: "役割",
          proxyOwner: "代理オーナー",
          proxyStatus: "代理ステータス",
          status: "ステータス",
          emailVerified: "メール認証",
          createdAt: "作成日",
          credits: "クレジット",
          rowActions: "操作",
        },
        roles: {
          admin: "管理者",
          user: "ユーザー",
        },
        status: {
          active: "有効",
          banned: "停止中",
        },
        proxy: {
          badge: "代理",
          ownerLabel: "オーナー",
          noOwner: "オーナーなし",
          status: {
            proxy: "代理",
            regular: "通常",
          },
        },
        emailVerified: {
          verified: "認証済み",
          notVerified: "未認証",
        },
        reservedTemplate: "{count} 予約済み",
        deleteDialog: {
          title: "本当によろしいですか？",
          descriptionTemplate:
            "この操作は取り消せません。選択した {count} 名のユーザー{suffix}が完全に削除されます。",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "{name} のクレジットを調整",
          description:
            "購入済みクレジットを追加または差し引きます。無料トライアルクレジットには影響しません。",
          currentBalance: "現在の残高",
          reservedTemplate: "{count} 予約済み",
          amountLabel: "調整額",
          amountHelper:
            "クレジットを追加するには正の数、差し引くには負の数を入力してください。",
          reasonLabel: "理由",
          reasonPlaceholder: "例: ダウンタイムに対する補填クレジット",
          submit: "調整を適用",
          submitting: "適用中…",
        },
        toasts: {
          updated: "クレジットを更新しました。",
          updateFailed: "クレジットを更新できませんでした。",
        },
        apiErrors: {
          forbidden: "アクセスが拒否されました",
          userNotFound: "ユーザーが見つかりません。",
          insufficientBalance: "差し引くのに十分なクレジットがありません。",
          unknown: "問題が発生しました。",
        },
      },
    },
    dashboard: {
      metaTitle: "ホーム",
      breadcrumb: "ホーム",
      greetingTemplate: "👋 こんにちは、{name}さん",
      description:
        "プラットフォームへのアクセスと管理された研究開発運用を1つのワークスペースから監視します。",
      sectionNavigationLabel: "ダッシュボードのセクション",
      platformOverview: {
        title: "プラットフォームの概要",
        description: "Polaris 全体のアカウントおよびアクセスの健全性。",
        totalAccounts: {
          title: "総アカウント数",
          helper: "登録されているすべての Polaris ID",
        },
        patientAccounts: {
          title: "患者アカウント",
          helper: "患者および管理対象患者の ID",
        },
        caregiverAccounts: {
          title: "介護者アカウント",
          helper: "サポートおよび臨床介護者の ID",
        },
        restrictedAccounts: {
          title: "制限付きアカウント",
          helper: "アクセス権の確認が必要なアカウント",
        },
      },
      researchOperations: {
        title: "研究運用",
        description:
          "キャンペーン、同意、エクスポート、および支払いのワークロード。",
      },
      metrics: {
        totalCampaigns: {
          title: "総キャンペーン数",
          helper: "追跡中の研究協力プログラム",
        },
        activeConsents: {
          title: "有効な同意",
          helper: "キャンペーン全体の患者同意数",
        },
        pendingExports: {
          title: "エクスポート待ち",
          helper: "キュー/処理中のジョブ",
        },
        pendingPayouts: {
          title: "支払い待ち",
          helper: "バッチ処理待ちの台帳エントリ",
        },
      },
      campaignManagement: {
        title: "キャンペーン管理",
        description:
          "ステータスや同意状況を確認し、キャンペーン単位で支払いを実行します。",
        headers: {
          campaign: "キャンペーン",
          reward: "報酬",
          consents: "同意",
          pending: "保留",
          lastExport: "最終エクスポート",
          status: "ステータス",
          actions: "操作",
        },
        rewardTypeFallback: "ギフトカード",
        consentsActive: "有効",
        consentsRevoked: "取り消し",
        pendingExportsLabel: "エクスポート",
        pendingRewardsLabel: "報酬",
        lastExportEmpty: "なし",
        statusSelectLabel: "キャンペーンのステータスを選択",
        statuses: {
          draft: "下書き",
          active: "アクティブ",
          paused: "一時停止",
          archived: "アーカイブ",
          completed: "完了",
        },
        queuePayouts: {
          idle: "支払いキューに追加",
          pending: "追加中…",
        },
      },
      recentConsents: {
        title: "最近の同意",
        description: "患者の同意状況を確認し、手動エクスポートを実行します。",
        headers: {
          patient: "患者",
          campaign: "キャンペーン",
          status: "ステータス",
          updated: "更新",
          export: "エクスポート",
        },
        statusActive: "有効",
        statusRevoked: "取り消し",
        patientUnknown: "不明",
        emailUnknown: "メールなし",
        exportButtons: {
          idle: "エクスポートを依頼",
          pending: "依頼中…",
        },
      },
      audit: {
        title: "監査ログ",
        description: "最新の研究協力イベント",
        realtime: "リアルタイム",
        empty: "ログはまだありません。",
        actorSystem: "システム",
        viewFullLog: "全ログを表示",
      },
      exportJobs: {
        title: "エクスポートジョブ",
        description: "キュー/処理中のキャンペーンエクスポート",
        empty: "エクスポートジョブが見つかりません。",
        requestedByTemplate: "{name}による依頼",
        created: "作成",
        completed: "完了",
        notAvailable: "—",
        statuses: {
          pending: "保留中",
          processing: "処理中",
          completed: "完了",
          failed: "失敗",
        },
        errors: {
          export_section_required:
            "少なくとも1つのエクスポート項目を選択してください。",
          consent_required:
            "キャンペーンデータをエクスポートする前に患者の同意が必要です。",
          unexpected_error: "予期しないエラーが発生しました。",
        },
      },
      paymentBatches: {
        title: "支払いバッチ",
        description: "最近送信された支払い",
        empty: "支払いバッチはまだ作成されていません。",
        batchLabelTemplate: "バッチ {id}",
        itemCountTemplate: "{count} 件",
        submitted: "送信済み",
        notes: "メモ",
        noNotes: "—",
        statuses: {
          pending: "保留中",
          processing: "処理中",
          completed: "完了",
          failed: "失敗",
        },
      },
      confirmations: {
        cancel: "キャンセル",
        status: {
          title: "キャンペーンのステータスを変更しますか？",
          description:
            "{campaign} を {status} に変更します。これにより登録や後続の処理に影響が及ぶ可能性があります。",
          confirm: "ステータスを変更",
        },
        payout: {
          title: "キャンペーンの支払いをキューに追加しますか？",
          description:
            "{count} 件の保留中の報酬を含む {campaign} の支払いバッチを作成します。",
          confirm: "支払いをキューに追加",
        },
        export: {
          title: "患者データのエクスポートをリクエストしますか？",
          description:
            "{campaign} における {patient} の同意済み文書、バイオマーカー、およびタイムラインデータをエクスポートします。",
          confirm: "エクスポートをリクエスト",
        },
      },
      toasts: {
        statusUpdated: "ステータスを更新しました",
        statusUpdateFailed: "更新できませんでした",
        payoutQueued: "支払いバッチをキューに追加しました",
        payoutQueueFailed: "キューに追加できませんでした",
        exportRequested: "エクスポートを依頼しました",
        exportRequestFailed: "依頼できませんでした",
      },
      apiErrors: {
        forbidden: "アクセス拒否",
        missingIntent: "インテントがありません。",
        campaignReferenceMissing: "キャンペーン参照がありません。",
        invalidCampaignStatus: "キャンペーンのステータスが無効です。",
        campaignNotFound: "キャンペーンが見つかりません。",
        statusRequired: "ステータスが必要です。",
        patientReferenceMissing: "患者参照がありません。",
        patientConsentRequired:
          "このキャンペーンに対する患者の有効な同意がありません。",
        noPendingRewards:
          "このキャンペーンに利用可能な保留中の報酬はありません。",
        unsupportedIntent: "サポートされていない管理者インテントです。",
        internalServerError: "サーバー内部エラー。",
      },
    },
    auditLog: {
      metaTitle: "監査ログ",
      breadcrumb: "監査ログ",
      title: "監査ログ",
      description: "コンプライアンスとセキュリティ監視のための包括的な監査記録",
      stats: {
        totalEntries: "総エントリ数",
        last24Hours: "過去24時間",
        uniqueActors: "ユニークアクター数",
        uniquePatients: "ユニーク患者数",
      },
      export: {
        title: "エクスポート",
        fields: {
          format: "形式",
          actor: "アクター",
          action: "操作",
          resourceType: "リソース種別",
          startDate: "開始日",
          endDate: "終了日",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "エクスポートをダウンロード",
      },
      common: {
        allActors: "すべてのアクター",
        allActions: "すべての操作",
        allResourceTypes: "すべての種類",
      },
      filters: {
        title: "フィルター",
        actor: "アクター",
        action: "操作",
        resourceType: "リソース種別",
        patientId: "患者ID",
        patientIdPlaceholder: "患者IDを入力",
        clear: "フィルターをクリア",
      },
      entries: {
        titleTemplate: "監査エントリ（合計 {total} 件）",
        empty: "フィルターに一致する監査エントリがありません。",
        actorSystem: "システム",
        patientTemplate: "患者: {name} ({email})",
        resourceTemplate: "リソース: {resourceId}",
        headers: {
          action: "操作",
          actor: "実行者",
          patient: "患者",
          resource: "リソース",
          date: "日付",
        },
      },
      relativeFallback: "最近",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "サポートワークスペース",
      subtitle: {
        caughtUp: "すべて対応済みです。",
        trackingTemplate: "注意が必要な患者様を{count}人追跡しています。",
      },
      welcomeTemplate: "おかえりなさい、{name}さん",
      welcomeFallbackName: "介護チーム",
      severities: {
        critical: "緊急",
        high: "高優先度",
        medium: "中優先度",
        low: "低優先度",
      },
      sla: {
        overdue: "SLA期限切れ",
        due: "SLA期限: {time}",
        remaining: "残り {time}",
      },
      stats: {
        patientsInView: {
          label: "表示中の患者様",
          help: "フィルターに一致",
        },
        highPriority: {
          label: "高優先度",
          help: "高/重大アラート",
        },
        unreadMessages: {
          label: "未読メッセージ",
          help: "返信待ちのスレッド",
        },
        pendingInvites: {
          label: "保留中の招待",
          help: "フォローが必要なアクセス変更",
        },
      },
      controls: {
        title: "キューの操作",
        description: "フィルターを調整し、患者様を検索し、表示を更新します。",
        searchPlaceholder: "患者様を検索",
        searchAriaLabel: "患者様を検索",
        searchButton: "検索",
        sortAriaLabel: "キューを並び替え",
        sortPlaceholder: "キューを並び替え",
        sortOptions: {
          attention: "標準の順序",
          severity: "重症度が高い順",
          unread: "未読が多い順",
          name: "名前 A–Z",
        },
        refresh: "キューを更新",
        refreshing: "更新中…",
        configureAlerts: "アラートを設定",
      },
      filters: {
        labels: {
          all: "すべて",
          unread: "未読",
          high: "高優先度",
          "pending-invite": "保留中の招待",
        },
        descriptions: {
          all: "現在、対応が必要な注意シグナルがあるすべての患者様。",
          unread: "サポートメッセージに未読がある患者様。",
          high: "重症度が高い/重大なアラートのみ表示します。",
          "pending-invite":
            "未承諾の招待、またはフォローが必要なアクセス変更。",
        },
      },
      empty: {
        title: "注意が必要な患者様はいません",
        description:
          "新しいメッセージ、タスク、ドキュメントが届くと自動的にここに表示されます。",
      },
      pagination: {
        template: "ページ {page}/{totalPages} · {total} {unit}",
        unitSingular: "患者様",
        unitPlural: "患者様",
        previous: "前へ",
        next: "次へ",
      },
      patientCard: {
        needsAttention: "要対応",
        counts: {
          messages: "メッセージ",
          tasks: "タスク",
          documents: "ドキュメント",
        },
        openWorkspace: "ワークスペースを開く",
        openWorkspaceAria: "{name}さんのワークスペースを開く",
      },
      attentionSummary: {
        unread_message: {
          label: "未読メッセージ",
          singular: "未読メッセージ 1件",
          pluralTemplate: "未読メッセージ {count}件",
        },
        overdue_todo: {
          label: "期限切れタスク",
          singular: "期限切れタスク 1件",
          pluralTemplate: "期限切れタスク {count}件",
        },
        due_soon_todo: {
          label: "まもなく期限のタスク",
          singular: "まもなく期限のタスク 1件",
          pluralTemplate: "まもなく期限のタスク {count}件",
        },
        new_document: {
          label: "新しいドキュメント",
          singular: "新しいドキュメント 1件",
          pluralTemplate: "新しいドキュメント {count}件",
        },
        manual_review: {
          label: "手動レビュー",
        },
        pending_invite: {
          label: "保留中の招待",
        },
        guideline_alert: {
          label: "ガイドライン解釈の通知",
        },
        compliance_audit: {
          label: "コンプライアンス監査",
        },
      },
      attentionReasons: {
        unread_message: "未読メッセージ",
        overdue_todo: "期限切れタスク",
        due_soon_todo: "まもなく期限のタスク",
        new_document: "新しいドキュメント",
        manual_review: "手動レビュー",
        pending_invite: "保留中の招待",
        guideline_alert: "ガイドライン解釈の通知",
        compliance_audit: "コンプライアンス監査",
      },
      attentionReasonDescriptions: {
        unread_message:
          "患者またはサポートメンバーから新しいメッセージが届いています（未確認）。",
        overdue_todo:
          "この患者に割り当てられたサポートタスクの期限が過ぎています。",
        due_soon_todo: "タスクの期限が48時間以内に迫っています。",
        new_document:
          "最近アップロードされた文書の確認または抽出承認が必要です。",
        manual_review:
          "管理者または自動処理により、この患者が手動レビュー対象としてフラグされました。",
        pending_invite:
          "招待がまだ承認されておらず、期限切れが近づいています。",
        guideline_alert:
          "ガイドラインまたはセカンドオピニオンの所見に対応が必要です。",
        compliance_audit:
          "コンプライアンス／セキュリティが調査すべき異常な活動を検知しました。",
      },
    },
    layout: {
      metaTitle: "患者ワークスペース",
      backToPatients: "患者一覧へ戻る",
      overviewDescription:
        "この患者様の概要と、共同作業のためのワークスペースです。",
      fallbackPatientName: "患者様",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "表示名",
      preferredNameFallback: "未設定",
      signedInAsLabel: "ログイン中",
      signedInAsFallback: "介護チーム",
      primaryDiagnosisLabel: "主要診断",
      primaryDiagnosisFallback: "記録なし",
      contextPrompt: "追加のコンテキストが必要ですか？",
      manageSupportTeam: "介護チームを管理",
      shortcuts: {
        title: "ワークスペースのショートカット",
        description: "よく使うタブやツールにすぐ移動できます。",
      },
      categories: {
        overview: "概要",
        care: "ケアコーディネーション",
        clinical: "臨床分析",
        aiTools: "AIインテリジェンス",
        settings: "設定",
        navigation: "ワークスペースメニュー",
        patientWorkspace: "患者ワークスペース",
      },
      tabs: {
        summary: "サマリー",
        documents: "ドキュメント",
        messages: "メッセージ",
        tasks: "タスク",
        access: "アクセス",
        "research-contribution": "研究協力",
        guidelines: "ガイドライン解釈",
        trials: "臨床試験",
        biomarkers: "バイオマーカー",
        timeline: "タイムライン",
        assistant: "AIアシスタント",
        "self-reports": "体調メモ",
        "deep-search": "ディープサーチ",
        "second-opinion": "セカンドオピニオン",
        "molecular-tumor-board": "分子病理学的解釈",
      },
    },
    molecularTumorBoard: {
      cardTitle: "分子病理学的解釈",
      cardDescription: "患者の分子病理学的解釈を確認します。",
      viewOnlyTitle: "閲覧専用アクセス",
      viewOnlyDescription:
        "この患者の分子病理学的解釈に対しては閲覧専用のアクセス権があります。レポートの作成や更新はできません。",
      sourcesTitle: "必要なレポート",
      sourcesDescription:
        "解釈を生成するには、これらのレポートが利用可能（かつ抽出済み）である必要があります。",
      historyTitle: "履歴",
      historyDescription: "以前の分子病理学的解釈。",
      empty: "分子病理学的解釈はまだありません。",
      reportTitle: "レポート",
      reportDescription:
        "最新の分子病理分析のステータスと生成された解釈を表示します。",
    },
    assistant: {
      bannerTitle: "AIアシスタントとの会話（閲覧専用）",
      bannerDescription:
        "患者様とAIのやり取りを表示しています。サポートメンバーによる代理送信はできません。",
      cardTitle: "AIアシスタント",
      cardDescription: "患者様とAIアシスタントの会話履歴です。",
      empty: "まだ会話は開始されていません。",
      sidebarTitle: "会話リスト",
      threadFallbackTitle: "無題の会話",
      startedTemplate: "開始: {distance}",
      selectThread: "会話を選択して内容を表示",
      noMessages: "メッセージはありません。",
      readOnlyNote:
        "これは患者様の会話の閲覧専用ビューです。介護チームはこのスレッドでメッセージを送信できません。",
    },
    messages: {
      noThreadTitle: "メッセージスレッド",
      noThreadDescription:
        "まだスレッドがありません。最初のメッセージが送信されると作成されます。",
      conversationTitleTemplate: "{name}さんとの会話",
      unreadBadgeTemplate: "未読 {count}件",
      emptyState: "メッセージはまだありません。ここから会話を始めましょう。",
      senderLabels: {
        patient: "患者様",
        you: "あなた",
      },
      statusLabels: {
        sending: "送信中",
        read: "既読",
        sent: "送信済み",
        delivered: "配信済み",
      },
      statusAriaTemplate: "メッセージ {status}",
      errors: {
        "patient-id-required": "患者IDが必要です。",
        "invalid-request": "無効なリクエストです",
        "content-required": "メッセージは空にできません",
        "send-failed": "メッセージの送信に失敗しました",
        "invalid-action": "無効な操作です",
        "manage-required": "権限が不足しています。管理アクセスが必要です。",
      },
      selectThreadPrompt: "会話を選択してメッセージを表示",
      quickRepliesLabel: "定型文:",
      quickRepliesPlaceholder: "テンプレートを選択",
      textareaPlaceholder: "メッセージを入力してください…",
      send: "送信",
      sending: "送信中…",
      cannedResponses: {
        followUp: {
          label: "フォローアップ",
          content:
            "こんにちは。確認が必要な点がございます。詳細を教えていただけますでしょうか？",
        },
        documentsReviewed: {
          label: "書類確認済み",
          content:
            "書類を確認しました。特に問題は見当たりませんでした。ご不明な点があればいつでもお知らせください。",
        },
        appointmentReminder: {
          label: "予約リマインダー",
          content: "次回の予約のご案内です。ご都合はいかがでしょうか。",
        },
        thankYou: {
          label: "お礼",
          content:
            "情報の共有ありがとうございます。確認のうえ、できるだけ早くご連絡します。",
        },
      },
      formatRelativeFallbacks: {
        unknown: "不明",
        recently: "最近",
      },
      threadStartedTemplate: "開始: {distance}",
      noConversationSelected: "会話を選択してメッセージを表示",
    },
    guidelines: {
      viewOnlyTitle: "閲覧専用アクセス",
      viewOnlyDescription:
        "この患者様のガイドラインは閲覧専用です。新しい分析の実行やガイドラインの選択はできません。",
      cardTitle: "NCCN ガイドライン分析",
      cardDescription:
        "NCCNの臨床実践ガイドラインに基づく患者様の分析を表示します。",
      languageToggle: {
        legend: "表示言語",
        modes: {
          patient: "患者の言語",
          my: "自分の言語",
        },
        translating: "翻訳中…",
        automatedNotice:
          "自動翻訳 — 未検証。決定を下す前に、患者の言語で作成された元のレポートと比較・確認してください。",
        errors: {
          translationFailed:
            "レポートを翻訳できませんでした。もう一度お試しください。",
        },
      },
      noReport: "包括的レポートのデータはありません。",
      generatedTemplate: "{time}に生成",
      unknownTime: "不明",
      caregiverReport: {
        summaryTitle: "介護者向けサポート要約",
        readinessTemplate: "準備度 {score}%",
        tumorGuidelineTitle: "NCCN腫瘍ガイドライン分析",
        tumorGuidelineDescription:
          "診断、病期、バイオマーカー、治療方針、タイムラインを確認し、介護支援が腫瘍治療計画とつながるようにします。",
        clarifyTitle: "介護が難しくなる前に確認すること",
        clarifyWithCareTeam: "ケアチームに確認",
        watchlistTitle: "観察リストと緊急連絡の目安",
        watchNow: "今すぐ観察",
        trackOverTime: "経時的に記録",
        longerTermConcern: "長期的な懸念",
        watchlistEmpty:
          "具体的な観察リストは生成されませんでした。モニタリングが不要と判断する前に、腫瘍チームとケア計画を確認してください。",
        careCadenceTitle: "ケアの流れと治療タイムライン",
        cadenceEmpty:
          "ケアの流れは生成されませんでした。受診前、治療後、症状が変わった時に何を観察するかをケアチームに確認してください。",
        coordinationTitle: "準備と調整の計画",
        coordinationEmpty:
          "準備ステップは生成されませんでした。次回の受診または治療前に何を整理すべきかを腫瘍チームに確認してください。",
        tasks: "タスク",
        cautions: "注意点",
        whyItMatters: "重要な理由",
        preparationSteps: "準備ステップ",
        questionsTitle: "ケアチームへの質問",
        supportTitle: "介護者サポート",
        nutritionTitle: "栄養と快適さ",
        supportActions: "サポート行動",
        stressTitle: "ストレスと代替サポート",
      },
      toasts: {
        analysisStarted: "ガイドライン分析を開始しました。",
      },
      emptyState: {
        noGuidelineSelected: "まだガイドラインが選択されていません。",
        selectGuidelineButton: "ガイドラインを選択",
        noAnalysisYet: "このガイドラインの分析はまだありません。",
        runAnalysisButton: "分析を実行",
      },
      selectorDialog: {
        title: "ガイドラインを選択",
        description: "分析するガイドラインを選択してください。",
      },
    },
    timeline: {
      cardTitle: "患者様の健康タイムライン",
      cardDescription: "健康イベントやマイルストーンを時系列で確認します。",
      viewOnly: {
        title: "閲覧専用アクセス",
        description:
          "この患者様のタイムラインは閲覧専用です。イベントの追加・編集はできません。",
      },
      filters: {
        eventTypeLabel: "イベント種別",
        viewLabel: "表示",
      },
      empty: "この患者様のタイムラインイベントは見つかりませんでした。",
      mockEvents: {
        initialConsultation: {
          title: "初回相談",
          description: "症状と病歴について話し合う最初の面談",
        },
        bloodWorkResults: {
          title: "血液検査結果",
          description: "全血球計算と代謝パネルの検査を実施",
        },
        mriScan: {
          title: "MRI検査",
          description: "関節損傷を評価するためにMRIを実施",
        },
        treatmentPlanStarted: {
          title: "治療計画開始",
          description: "理学療法と投薬計画を開始",
        },
        progressReview: {
          title: "経過確認",
          description: "治療経過を確認するための月次チェック",
        },
        biomarkerUpdate: {
          title: "バイオマーカー更新",
          description: "炎症マーカーが改善傾向",
        },
        medicalDocumentUpload: {
          title: "医療文書のアップロード",
          description: "専門医紹介状レポートをアップロード",
        },
        medicationInteractionAlert: {
          title: "警告: 薬物相互作用",
          description: "現在の薬の間で潜在的な相互作用を検出",
        },
        followUpAppointment: {
          title: "フォローアップ予約",
          description: "かかりつけ医との四半期レビュー",
        },
        newPrescription: {
          title: "新しい処方",
          description: "更新された薬の処方",
        },
      },
    },
    biomarkers: {
      cardTitle: "患者様のバイオマーカー",
      cardDescription:
        "検査結果やバイオマーカーの推移を追跡し、モニタリングします。",
      viewOnlyTitle: "閲覧専用アクセス",
      viewOnlyDescription:
        "この患者様のバイオマーカーは閲覧専用です。新しい測定値の追加はできません。",
      empty: "この患者様のバイオマーカー記録は見つかりませんでした。",
      recentReadings: "最近の測定",
      trends: "推移",
      trendsPanel: {
        empty: "まだバイオマーカーの傾向はありません。",
        descriptionFallback: "説明はありません。",
      },
      metrics: {
        trackedSingular: "追跡中の項目",
        trackedPlural: "追跡中の項目",
        flaggedSingular: "範囲外の値",
        flaggedPlural: "範囲外の値",
      },
      table: {
        empty: "利用できる測定値がありません。",
        headers: {
          biomarker: "バイオマーカー",
          value: "値",
          referenceRange: "基準範囲",
          date: "日付",
          status: "ステータス",
        },
        status: {
          outOfRange: "範囲外",
          normal: "正常",
          notAssessed: "未評価",
          qualitative: "定性",
        },
        referenceRangeNa: "該当なし",
      },
    },
    selfReports: {
      addReport: {
        trigger: "メモを追加",
        title: "体調メモを追加",
        description: "この患者様の体調メモを新しく記録します。",
        fieldLabels: {
          category: "カテゴリ",
          categoryPlaceholder: "カテゴリを選択",
          symptom: "症状",
          symptomPlaceholder: "例: 軽い頭痛",
          notes: "メモ（任意）",
          notesPlaceholder: "追加の詳細",
          severity: "重症度",
          severityPlaceholder: "重症度を選択",
          recordedAt: "記録日",
        },
        actions: {
          cancel: "キャンセル",
          submit: "追加",
          submitting: "追加中…",
        },
      },
      toasts: {
        success: "体調メモを追加しました",
        error: "体調メモの追加に失敗しました",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "閲覧専用アクセス",
        description:
          "この患者様のディープサーチは閲覧専用です。新しい検索は実行できません。",
      },
      cardTitle: "文献ディープサーチ",
      cardDescription: "患者様に関連する医学文献を検索します。",
      actions: {
        newSearch: "新しい検索",
      },
      history: {
        title: "検索履歴",
      },
      newSearch: {
        heading: "新しい検索を開始",
      },
      messages: {
        manageRequired: "新しい検索を実行するには管理権限が必要です。",
        empty: "検索結果がありません。新しい検索を開始してください。",
        selectFromHistory: "履歴から検索を選択して結果を表示します。",
      },
      toasts: {
        started: "ディープサーチを開始しました",
        failed: "検索の開始に失敗しました",
        permission: "検索を実行するには管理権限が必要です",
      },
      errors: {
        "query-required": "検索クエリが必要です。",
        "start-failed": "検索の開始に失敗しました。",
      },
      failed: {
        title: "検索に失敗しました",
        description: "検索でエラーが発生しました。もう一度お試しください。",
      },
    },
    marketplace: {
      overview: {
        title: "データ提供の管理",
        descriptionTemplate:
          "{name}さんのキャンペーン招待、同意状況、エクスポート履歴を確認します。",
        stats: {
          eligibleCampaigns: "対象キャンペーン",
          eligibleHint: "コホート条件に基づく",
          activeConsents: "有効な同意",
          activeHint: "保留・取り消しは除外",
          exportsRecorded: "エクスポート記録",
          exportsHint: "キューと完了を含む",
        },
      },
      matches: {
        title: "コホート一致候補",
        description:
          "Polarisの自動処理により一致情報は毎晩更新されます。エクスポートを開始する前に、介護チームと相談する際の参考にしてください。",
        empty: "コホート一致候補はありません。",
        headers: {
          campaign: "キャンペーン",
          reason: "理由",
          matched: "一致",
        },
        reasonFallback: "コホート条件を満たしています",
      },
      campaigns: {
        title: "キャンペーンへの招待",
        description:
          "同意は患者ホームで切り替えできます。同意が有効な場合、サポート側でエクスポート更新を実行できます。",
        empty: "この患者様にはまだキャンペーンが発行されていません。",
        headers: {
          campaign: "キャンペーン",
          organization: "組織",
          consent: "同意",
          reward: "報酬",
          updated: "更新",
          actions: "操作",
        },
        invitePending: "招待中",
        independent: "独立",
      },
      consentStatus: {
        pending: "保留",
        active: "有効",
        revoked: "取り消し済み",
      },
      exports: {
        title: "エクスポートログ",
        description: "匿名化エクスポートと支払い状態を追跡します。",
        empty: "エクスポートはまだ生成されていません。",
        headers: {
          campaign: "キャンペーン",
          exported: "エクスポート",
          sections: "セクション",
          records: "レコード",
          payment: "支払い",
          reference: "参照",
          download: "ダウンロード",
        },
        paymentStatus: {
          pending: "保留",
          processing: "処理中",
          paid: "支払い済み",
          failed: "失敗",
        },
        copyReference: "支払い参照をコピー",
        copied: "コピーしました",
        download: "ダウンロード",
        expiresLabel: "有効期限 {datetime}",
        linkExpired: "リンク期限切れ",
      },
      actions: {
        export: "エクスポートを生成",
        exporting: "エクスポート中…",
      },
      toasts: {
        exportCreated: "エクスポートを作成しました",
        exportQueued:
          "エクスポートをキューに追加しました。完了を下で確認してください。",
        exportQueuedWithCount:
          "{count}件をキューに追加しました。完了を下で確認してください。",
        exportFailed: "データのエクスポートに失敗しました",
        referenceCopied: "参照をコピーしました",
        referenceCopyFailed: "参照をコピーできませんでした",
        clipboardUnavailable: "クリップボードが利用できません",
      },
      common: {
        na: "該当なし",
        notAvailable: "利用不可",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "ドキュメントのコンテキストが不足しています。",
        permission: "この操作は編集者のみ可能です。",
        "note-required": "メモは空にできません。",
        "note-failed": "メモを追加できませんでした。",
        "invalid-action": "無効なクイック操作です。",
        "status-failed": "ドキュメントの状態を更新できませんでした。",
        "job-required": "ジョブIDが必要です。",
        "summary-review-failed": "要約の確認を保存できませんでした。",
        "unsupported-action": "未対応の操作です。",
      },
      success: {
        "note-added": "メモを追加しました。",
        "status-ready": "ドキュメントを「準備完了」にしました。",
        "status-flagged": "ドキュメントを「要フォロー」にしました。",
        "summary-reviewed": "要約を確認済み",
      },
    },
    documents: {
      title: "ドキュメントライブラリ",
      empty:
        "利用可能なドキュメントがありません。患者様にアップロードを促してください。",
      goToWorkspace: "ドキュメントワークスペースへ",
      untitled: "無題のドキュメント",
      mobileSummary: {
        text: "安全な医療記録ライブラリです。AIが各アップロードから重要なデータを自動的に抽出し、要約します。",
        nextStep: "最新の要約を確認",
      },
      header: {
        uploadedTemplate: "{relative}にアップロード · {type}",
      },
      metadata: {
        title: "メタデータ",
        type: "種類",
        source: "ソース",
        priority: "優先度",
        uploaded: "アップロード",
        uncategorized: "未分類",
      },
      loading: "ドキュメントのインサイトを読み込み中…",
      summary: {
        title: "AI要約",
        pending: "要約を準備中です。",
        review: "要約を確認済みにする",
        helper:
          "要約と要点の確認のみを記録します。個々の臨床情報を検証したことにはなりません。",
        reviewed: "要約を確認済み",
        reviewedTemplate: "{team}が{relative}にレビュー",
        reviewedByTeam: "介護チーム",
      },
      processing: {
        title: "処理ステータス",
        jobStatus: "ジョブステータス",
        stage: "ステージ",
        queuedAt: "キュー投入",
        completedAt: "完了",
        queued: "待機中",
        inProgress: "処理中",
        lastError: "最後のエラー: {error}",
      },
      notes: {
        title: "内部メモ",
        placeholder: "内部メモを追加…",
        save: "メモを保存",
        empty: "メモはまだありません。",
        authorTemplate: "作成者: {author}",
        supportAuthor: "介護チーム",
      },
      footer: {
        openDetails: "詳細を開く",
        markReady: "準備完了にする",
        flagFollowUp: "要フォローにする",
        readOnly:
          "ドキュメントは閲覧できますが、AI抽出の承認やメタデータ更新は編集者のみ可能です。",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "閲覧専用アクセス",
        description:
          "この患者様のセカンドオピニオンは閲覧専用です。新しいレポートは生成できません。",
      },
      cardTitle: "AIセカンドオピニオン",
      cardDescription:
        "ガイドライン分析に基づくAIセカンドオピニオンレポートを表示します。",
      languageToggle: {
        legend: "表示言語",
        modes: {
          patient: "患者の言語",
          my: "自分の言語",
        },
        translating: "翻訳中…",
        automatedNotice:
          "自動翻訳 — 未検証。決定を下す前に、患者の言語で作成された元のレポートと比較・確認してください。",
        errors: {
          translationFailed:
            "レポートを翻訳できませんでした。もう一度お試しください。",
        },
      },
      toasts: {
        started: "セカンドオピニオンレポートの生成を開始しました",
        alreadyLatest: "最新のレポートは現在の入力内容と一致しています。",
        failed: "レポートの生成に失敗しました",
      },
      errors: {
        server_config: "サーバー設定エラーです。もう一度お試しください。",
        unexpected_error: "予期しないエラーが発生しました。",
        unknown_intent: "不明なリクエストです。",
        missing_guideline:
          "セカンドオピニオンを依頼するには、診療記録で原発腫瘍の種類を確認してください。",
        missing_analysis_context: "分析コンテキストが見つかりません。",
      },
      messages: {
        noAnalyses:
          "ガイドライン分析が見つかりません。セカンドオピニオンをリクエストする前に、まずガイドライン分析を実行してください。",
        manageRequired:
          "新しいセカンドオピニオンを生成するには管理権限が必要です。",
      },
      form: {
        analysisLabel: "ガイドライン分析を選択",
        notAvailable: "該当なし",
        questionLabel: "質問（任意）",
        questionPlaceholder: "セカンドオピニオンへの質問を入力…",
      },
      actions: {
        generate: "セカンドオピニオンを生成",
      },
      report: {
        title: "セカンドオピニオンレポート",
        subtitleTemplate: "{guideline}の分析に基づく",
        badge: "生成済み",
      },
    },
    access: {
      permission: {
        title: "あなたの権限レベル",
        labels: {
          limitedManage: "一部の管理操作が可能",
          admin: "管理者",
          edit: "管理可能",
          view: "閲覧のみ",
          none: "直接アクセスなし",
        },
        status: {
          fullAccess: "フルアクセス",
          waiting: "招待の承諾待ち",
        },
        request: {
          title: "ドキュメントやタスクを管理したいですか？",
          description: "権限の引き上げを申請し、患者様に承認してもらいます。",
          buttons: {
            default: "管理権限を申請",
            requesting: "申請中…",
            sent: "申請済み",
          },
          success: "申請を送信しました。患者様に通知され、確認されます。",
          errorFallback: "申請を送信できませんでした。",
          errors: {
            "patient-id-required": "患者IDが必要です。",
            "only-caregiver":
              "管理アクセスをリクエストできるのは介護チームメンバーのみです。",
            "relationship-not-found": "介護チームとの関係が見つかりません。",
            "caregiver-not-active":
              "有効な介護チームメンバーのみが管理権限を申請できます。",
            "already-has-manage-access": "すでに管理権限があります。",
            "request-failed": "申請を送信できませんでした。",
            "unsupported-action": "未対応の操作です。",
          },
        },
      },
      caregivers: {
        title: "介護チームのアクセス",
        empty: "現在、この患者様に接続されている介護チームメンバーはいません。",
        pendingName: "保留中のサポートメンバー",
        pendingEmail: "招待の承諾待ち",
        acceptedAtTemplate: "{relative}に承諾",
        invitedAtTemplate: "{relative}に招待",
      },
      audit: {
        title: "最近のアクティビティ",
        timeframeLabel: "期間",
        timeframePlaceholder: "期間",
        filterLabel: "フィルター",
        filterPlaceholder: "すべてのアクティビティ",
        timeframes: {
          all: "全期間",
          "24h": "過去24時間",
          "7d": "過去7日",
          "30d": "過去30日",
        },
        filters: {
          all: "すべてのアクティビティ",
        },
        empty: {
          none: "まだワークスペースのアクティビティは記録されていません。",
          filtered: "フィルターに一致するアクティビティがありません。",
        },
        actorFallback: "システム",
        resourceIdLabel: "リソースID: {id}",
        actions: {
          showMore: "もっと見る",
          showLess: "閉じる",
        },
        roles: {
          admin: "管理者",
          patient: "患者",
          supportTeam: "介護者",
          unknown: "不明",
        },
        resourceTypes: {
          patient_workspace: "患者ワークスペース",
          document: "ドキュメント",
          message: "メッセージ",
          message_thread: "メッセージスレッド",
          task: "タスク",
          caregiver_access: "介護アクセス",
          audit_log: "監査ログ",
          data_campaign: "データキャンペーン",
          credits: "クレジット",
        },
      },
      relationshipStatus: {
        accepted: "有効",
        pending: "保留",
        revoked: "取り消し",
        unknown: "不明",
      },
      relativeFallback: "最近",
    },
    summary: {
      overview: {
        label: "患者様の概要",
        diagnosisLabel: "主診断: {diagnosis}",
        buttons: {
          documents: "ドキュメント",
          tasks: "タスク",
          messages: "メッセージ",
        },
      },
      clinicalSummary: {
        title: "臨床サマリー",
        regenerate: "再生成",
        regeneratingToast: "臨床サマリーを再生成しています…",
        generating: "生成中…",
        delayed: "遅延しています—自動的に再試行中…",
        failed: "臨床サマリーを生成できませんでした。",
        queueFailed: "臨床サマリーのタスクをキューに追加できませんでした。",
        regenerateFailed: "臨床サマリーを再生成できませんでした。",
        empty: "臨床サマリーはまだ利用できません。",
        noSnapshot: "患者スナップショットのコンテキストがありません。",
      },
      insights: {
        guideline: {
          title: "ガイドライン解釈のインサイト",
          empty: "この患者様のガイドライン解釈分析はまだ生成されていません。",
          cta: "ガイドライン解釈を見る",
        },
        secondOpinion: {
          title: "セカンドオピニオン",
          empty: "この患者様のセカンドオピニオンレポートはまだありません。",
          cta: "レポートを確認",
        },
      },
      documents: {
        title: "最近のドキュメント",
        empty: "まだドキュメントはアップロードされていません。",
        metaTemplate: "{status} • {relative}",
        viewAll: "すべてのドキュメントを見る",
      },
      tasks: {
        title: "未完了タスク",
        empty: "未完了のサポートタスクはありません。",
        dueTemplate: "期限 {relative}",
        noDueDate: "期限なし",
        viewAll: "すべてのタスクを確認",
        openMessages: "メッセージを開く",
      },
      messages: {
        title: "メッセージ",
        unreadTemplate: "返信待ちの未読メッセージ{suffix}が{count}件あります。",
        unreadSuffixPlural: "",
        caughtUp: "未読メッセージはありません。",
        recentEmpty:
          "まだ会話はありません。「メッセージ」タブから開始してください。",
        viewAll: "すべてのメッセージを見る",
      },
      insightCard: {
        updatedTemplate: "{relative}に更新",
        noActivity: "アクティビティなし",
      },
      relativeFallbacks: {
        unknown: "不明",
        recently: "最近",
      },
    },
    trials: {
      viewOnlyTitle: "閲覧専用アクセス",
      viewOnlyDescription:
        "この患者様の治験は閲覧専用です。新しいマッチングは実行できません。",
      cardTitle: "治験マッチング",
      toasts: {
        started: "治験マッチングを開始しました",
        failed: "マッチングの開始に失敗しました",
      },
      status: {
        running: "マッチング実行中",
        lastRun: "前回のマッチング",
        completedTemplate: "{distance}に完了",
        failed: "前回の実行に失敗しました",
        processing: "治験を処理中…",
      },
      matches: {
        none: "まだ治験は見つかっていません。",
        singular: "前回の実行から治験を1件保存しました。",
        plural: "前回の実行から治験を{count}件保存しました。",
      },
      assessment: {
        label: "評価の深さ",
        optionTemplate: "上位 {count} 件の治験{s}",
        description: "最初の{limit}件を深掘りしてレビューします。",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "がんの旅路に、穏やかな伴走者を。",
          subtitle:
            "Polaris は記録をまとめ、注意が必要な点を見つけ、介護チームの足並みを揃えて、焦らず根拠ある意思決定を支えます。",
          primaryCta: {
            label: "サインイン",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "旅をたどる",
            to: "#journey",
          },
          reassurance:
            "患者が管理するアクセス • 出典に紐づくワークフロー • 医師による確認を推奨",
        },
        promises: [
          {
            title: "すべての書類を理解する",
            body: "退院サマリー、病理レポート、検査結果を、わかりやすい言葉と臨床的文脈で「次に取れる行動」へ変換します。",
          },
          {
            title: "みんなで先回りする",
            body: "次の予定、タスク、バイオマーカーの変化をひと目で把握し、支えてくれる人へブリーフィングを共有できます。",
          },
          {
            title: "自信を持って質問する",
            body: "Polaris アシスタントが結果を説明し、話すポイントを下書きし、これまでの会話も覚えているのでゼロから始める必要がありません。",
          },
        ],
        journey: {
          heading: "Polaris が寄り添う道のり",
          lead: "最初のアップロードからその後のフォローまで、ノイズを減らして呼吸できる余白を作ります。",
          steps: [
            {
              stage: "01",
              title: "集めて整理する",
              description:
                "PDF、スキャン、メールの画像をアップロード。Polaris は原本を安全に保管し、構造化された記録を自動で作成します。",
              helper:
                "すでにあるものをそのまま持ってきてください。手入力は不要です。",
            },
            {
              stage: "02",
              title: "重要点を見える化",
              description:
                "主要な検査値、治療の節目、AI サマリーを並べて表示し、常に最新の状況を把握できます。",
              helper:
                "タイムライン、バイオマーカーの推移、ドキュメントがあなたと医療チームのために同期されます。",
            },
            {
              stage: "03",
              title: "受診に備える",
              description:
                "質問リスト、伝えるべき変化、NCCN に沿った確認項目を含む受診ブリーフィングを生成します。",
              helper:
                "同席者にも安全に共有できるよう、ダウンロードや共有が可能です。",
            },
            {
              stage: "04",
              title: "共有して一緒に決める",
              description:
                "管理されたワークスペースにサポートメンバーを招待したり、条件に合わせて匿名化データを研究に提供したりできます。",
              helper:
                "誰に何を見せるかはあなた次第。同意は細かく設定でき、いつでも撤回でき、記録されます。",
            },
          ],
        },
        careNetwork: {
          heading: "チームのためのサポートも",
          lead: "がんは一人だけの出来事ではありません。Polaris はあなたの負担を増やさずに、みんなの足並みを揃えます。",
          points: [
            {
              title: "共有ブリーフィング",
              body: "家族や友人へ合わせた要約を送って、情報を揃えたうえで支え合えるようにします。",
            },
            {
              title: "プライベートノート",
              body: "気持ちの記録や質問、医師からの助言を残せます。サポートメンバーが見られるのはあなたが共有した分だけです。",
            },
            {
              title: "緊急時の明確さ",
              body: "救急受診や新しい専門医の受診に備え、1ページの治療概要を印刷・エクスポートできます。",
            },
          ],
          note: "患者モードと介護チームモードをいつでも切り替えられます。Polaris は役割に合わせて言葉遣い、提案、アラートを最適化します。",
        },
        metrics: [
          {
            label: "受診前に節約できた時間（分）",
            value: "36",
          },
          {
            label: "わかりやすい言葉に翻訳された書類",
            value: "1,200+",
          },
          {
            label: "Polaris のワークスペースに招待された支援メンバー",
            value: "900+",
          },
        ],
        trust: {
          heading: "信頼のために設計",
          lead: "最新の AI と臨床的な安全策を組み合わせ、洞察の根拠が常にわかるようにします。",
          badges: [
            {
              label: "データはあなたのもの",
              body: "患者さんが所有するストレージと明確な同意管理。保存時も通信時も暗号化されます。",
            },
            {
              label: "説明可能な AI",
              body: "あらゆる推奨は、根拠となる文書、NCCN ガイダンス、または治験基準を引用します。",
            },
            {
              label: "専門家と整合",
              body: "腫瘍学の専門家とともに開発し、NCCN 標準に合わせて、会話がエビデンスに基づくように設計しています。",
            },
          ],
        },
        dataTransparency: {
          heading: "データは、あなたの管理下に",
          description:
            "Polaris は、情報がどのように使われているかを明確にし、いつでも方針を変えられるように設計しています。",
          points: [
            {
              title: "同意を一元管理",
              body: "研究依頼を確認し、アクセスを即時に取り消し、支払い状況もリアルタイムで確認できます。",
            },
            {
              title: "監査に耐える履歴",
              body: "ドキュメントのダウンロード、AI 実行、サポート共有の履歴が記録され、後で参照・エクスポートできます。",
            },
            {
              title: "AI コストの透明性",
              body: "トークン使用量や処理の詳細を表示し、自動化の効果とコストを理解できるようにします。",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris はファイルの山を、私の治療の「わかる物語」に変えてくれました。姉妹で、毎回の受診に自信を持って臨めるようになりました。",
          attribution: "Maya と Lina（ステージII乳がんの治療をともに歩む）",
        },
        outro: {
          heading: "この先を、もう少し落ち着いて迎えませんか？",
          body: "安全なワークスペースを作成し、支えてくれる人を招待して、整理は Polaris に任せましょう。",
          primaryCta: {
            label: "アカウントを作成",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "サインイン",
            to: "/auth/sign-in",
          },
          note: "支払いは不要です。手元にある記録をそのままお持ちください。",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "今日の Polaris 概要",
        todaysBriefLead:
          "書類、予定、健康シグナルの最新状況です。必要なものだけ受け取って、いつでも戻ってきてください。",
        assistantTagline:
          "Polaris アシスタントは、書類の要約、検査値の変化の説明、次回受診のための話題メモ作成を支援します。",
        metricLabels: {
          pendingDocuments: "確認待ちの項目",
          upcomingEvents: "予定されている受診",
          assistantStatus: "ガイドライン解析状況",
          totalDocuments: "整理された書類",
          careTeam: "ケアサークルの人数",
          biomarkers: "追跡中の健康シグナル",
          assistantResponses: "今週の AI 回答",
        },
        aiSummaryCallToActions: [
          "最近の書類を確認する",
          "健康シグナルを確認する",
          "体調を記録する",
        ],
        encouragement:
          "進歩は一直線ではありません。Polaris が整理を担うことで、必要なときに休むことに集中できます。",
      },
      reminderContent: {
        title: "やさしくペースを保つ",
        description:
          "支えになる頻度とチャネルを設定できます。メール要約、SMS の軽い通知、アプリ内チェックインなど。",
        cadenceLabels: {
          daily: "毎日のチェックイン",
          weekly: "週次まとめ",
          monthly: "月次概要",
        },
        channelDescriptions: {
          email:
            "メールのリマインダーでは、新しい書類、近い予定、検査のハイライトをまとめてお知らせします。",
          sms: "SMS 通知は、PC から離れているときにやさしく届きます。",
          push: "プッシュ通知は Web アプリにサインインしているときに表示されます。",
        },
        previewHeading: "リマインダー例",
        previewBody:
          "おはようございます！新しい検査結果が1件、確認できる状態です。明日 14:30：North Clinic にて腫瘍科フォローアップ。タップして Polaris で書類を開きます。",
      },
    },
  },
  dashboard: {
    title: "ホーム",
    uploadDocument: "記録をアップロード",
    reviewTimeline: "タイムラインを見る",
    inviteSupportTeam: "招待する",
    getSecondOpinion: "セカンドオピニオン",
    greeting: "こんにちは、{preferredName}さん",
    greetingFallback: "こんにちは！",
    header: {
      assistant: {
        ready: "AIアシスタント利用可能",
        inactive: "AIアシスタント停止中",
        lastSessionTemplate: "前回のセッション {timestamp}",
        promptsTemplate: "質問 {count}",
        promptsThisWeekLabel: "今週の質問",
        repliesTemplate: "回答 {count}",
      },
      careCircle: {
        label: "ケアサークル",
        membersSingular: "ケアサークル {count}人",
        membersPlural: "ケアサークル {count}人",
      },
      quickActions: "クイックアクション",
    },
    sidebar: {
      patientHub: "患者ホーム",
      carePlanVersionTemplate: "ケアプラン v{version}",
      items: {
        overview: "ホーム",
        supportTeam: "ケアサークル",
        documents: "記録",
        selfReports: "症状メモ",
        todos: "タスク",
        messages: "メッセージ",
        timeline: "タイムライン",
        biomarkers: "検査結果",
        guidelines: "ケアの指針",
        deepSearch: "リサーチ",
        molecularTumorBoard: "ゲノムレポートの理解",
        trials: "臨床試験",
        assistant: "アシスタント",
        marketplace: "研究への協力",
        explore: "ツール",
      },
    },
    bottomNav: {
      ariaLabel: "モバイル下部ナビゲーション",
      items: {
        home: "ホーム",
        assistant: "アシスタント",
        documents: "記録",
        todos: "タスク",
        timeline: "タイムライン",
        explore: "ツール",
        messages: "メッセージ",
        patients: "患者",
        more: "その他",
      },
    },
    explore: {
      breadcrumb: "ツール",
      pageTitle: "ツールを探す",
      pageDescription: "詳しく見たいときに使える追加ツールです。",
      hisExport: "EMR向け臨床入力",
      hisExportDescription:
        "HIS/EMRでの利用前に有資格の臨床医が確認するための、出典に紐づく臨床ドラフトを生成します。",
      hisExportRequiresGuideline:
        "この機能を有効にするには、先にガイドライン分析を実行してください。",
      hisExportUnavailable:
        "出典確認と資格を持つ医療従事者によるレビュー管理が整うまで利用できません。",
      hisExportGuidelineDate: "{date}のガイドライン分析に基づく",
      patientEducation: "患者向け教育レポート",
      patientEducationDescription:
        "患者が持ち帰れる平易な言葉のレポートを生成します。",
      proFeatureCost: "{credits}クレジット",
      hisExportFields: {
        diagnosis: "診断",
        staging: "病期",
        treatmentPlan: "治療計画",
        medications: "薬剤",
        biomarkers: "バイオマーカー",
        narrative: "記述",
      },
      copyToClipboard: "クリップボードにコピー",
      copiedToClipboard: "コピーしました！",
      downloadPdf: "PDFをダウンロード",
      openTool: "開く",
      runAll: {
        title: "すべての分析を実行",
        description:
          "ガイドライン、セカンドオピニオン、治験、分子標的の分析を一括で開始します。",
        button: "すべて実行",
        running: "開始中...",
        earlierSnapshot:
          "これらの結果は以前の患者スナップショットに基づいています。新しい記録を含めるには、もう一度実行してください。",
        noGuidelineNotice:
          "この患者スナップショットに対応するガイドラインは見つかりませんでした。",
        statuses: {
          notApplicable: "該当なし",
          guidelineUnavailable: "利用不可 — 対応するガイドラインが必要です",
        },
        secondOpinionErrors: {
          incomplete: "レポートは完了前に終了したため、公開されませんでした。",
          missingSections:
            "必須セクションが不足していたため、レポートは公開されませんでした。",
          diagnosticReview: "診断レビューを安全に検証できませんでした。",
          treatmentReview: "治療レビューを安全に検証できませんでした。",
          actionSections: "対応項目を安全に検証できませんでした。",
          invalid: "レポートを安全に検証できませんでした。",
          retry: "再試行",
        },
        conditionTieDescription:
          "記録には原発診断の候補が複数あります。分析を実行する前に、医療チームが確認した診断を選択してください。",
        verificationReminder: {
          title: "抽出された情報を確認してください",
          description:
            "AIが抽出した情報は不完全または不正確な場合があります。分析を利用する前に、元の記録と照合してください。",
        },
        toasts: {
          started: "分析を実行中です。",
          partialFailureTemplate:
            "一部で問題が発生しました。開始に失敗: {tools}。",
          allFailedTemplate:
            "分析を開始できませんでした。開始に失敗: {tools}。",
          noRecommendations:
            "ガイドラインの推奨事項がまだ準備できていません。もう一度お試しください。",
          paymentRequired:
            "すべての分析を実行するためのクレジットが不足しています。",
          failed: "現在、すべての分析を実行できません。",
        },
      },
      tools: {
        guidelines: {
          description:
            "記録をケアの指針と照らし合わせ、医師に聞く質問のヒントを得られます。",
        },
        secondOpinion: {
          description:
            "医師と話し合うポイントを整理した、構造化されたレビューです。",
        },
        deepSearch: {
          description: "引用付きで医療研究を検索し、要点をまとめます。",
        },
        trials: {
          description: "診断や経過に合う可能性のある臨床試験を探せます。",
        },
        molecularTumorBoard: {
          description:
            "ゲノムや病理レポートを、よりわかりやすい言葉で理解できます。",
        },
        selfReports: {
          description: "症状や副作用、体調の変化を時間とともに記録できます。",
        },
        messages: {
          description: "ケアサークルと安全にメッセージできます。",
        },
        marketplace: {
          description: "同意のもと、研究プログラムへデータ提供に協力できます。",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "サポートチーム",
      recentPatients: "最近の患者",
      supportHub: "サポートハブ",
      proxyPatients: "代理患者",
      proxyPatientsCountTemplate: "代理患者 ({count})",
      patientsCountTemplate: "支援している人（{count}）",
      items: {
        overview: "ホーム",
        myPatients: "支援している人",
        todos: "タスク",
        messages: "メッセージ",
      },
      roleCard: {
        title: "サポートの役割",
        description:
          "共有された記録を閲覧し、安全にメッセージできます（相手が許可した範囲で）。",
      },
    },
    access: {
      audit: {
        title: "最近のアクティビティ",
        timeframeLabel: "期間",
        timeframePlaceholder: "期間",
        filterLabel: "フィルター",
        filterPlaceholder: "すべてのアクティビティ",
        timeframes: {
          all: "全期間",
          "24h": "過去24時間",
          "7d": "過去7日間",
          "30d": "過去30日間",
        },
        filters: {
          all: "すべてのアクティビティ",
        },
        empty: {
          none: "ワークスペースのアクティビティはまだ記録されていません。",
          filtered: "フィルターに一致するアクティビティはありません。",
        },
        actorFallback: "システム",
        actions: {
          showMore: "もっと見る",
          showLess: "閉じる",
        },
        roles: {
          admin: "管理者",
          patient: "患者",
          supportTeam: "介護者",
          unknown: "不明",
        },
        resourceTypes: {
          patient_workspace: "患者ワークスペース",
          document: "ドキュメント",
          message: "メッセージ",
          message_thread: "メッセージスレッド",
          task: "タスク",
          caregiver_access: "介護アクセス",
          audit_log: "監査ログ",
          data_campaign: "データキャンペーン",
          credits: "クレジット",
        },
      },
      relativeFallback: "最近",
    },
    overview: {
      title: "ホーム",
      breadcrumb: "ホーム",
      welcomeBack: "おかえりなさい",
      healthSummary: "現在の健康サマリーです。",
      mobileSummary: {
        withFlaggedBiomarkers:
          "検査結果に注意が必要です: {count}件にフラグが付けられています。",
        withTasks: "確認が必要な未処理のタスクが{count}件あります。",
        withDocuments: "最新の記録を処理しています。",
        allClear: "問題ありません。更新はタイムラインで確認してください。",
        nextStep: "詳細を見る",
      },
      nextSteps: {
        firstTimeTitle: "ここから始めましょう",
        firstTimeDescription:
          "最初の記録をアップロードすると、重要な情報を整理します。",
        title: "次のステップ",
        description: "整理に役立つ短いチェックリストです。",
        allSetTitle: "準備完了",
        allSetDescription: "次にやりたいことを選んでください。",
        progressTemplate: "{total}件中{completed}件完了",
        addTask: "タスクを追加",
        steps: {
          upload: "記録をアップロード",
          reviewProcessed: "処理済み記録の内容を待って確認する",
          invite: "ケアサークルに誰かを招待する",
          tasksOrNotes: "タスクまたは症状メモを追加",
        },
      },
      pendingReviews: "今後のタスク",
      document: "ドキュメント",
      documents: "ドキュメント",
      upcomingEvents: "今後のイベント",
      none: "なし",
      assistantStatus: "ガイドライン解釈分析ステータス",
      ready: "準備完了",
      wakingUp: "準備中",
      totalDocuments: "総ドキュメント数",
      timelineEventsTracked: "イベント数",
      biomarkersTracked: "追跡中の検査項目",
      selfReportsThisWeek: "今週の体調記録",
      latestDocuments: "最新のドキュメント",
      latestDocumentsDescription: "最近追加された記録とそのステータスです。",
      buildYourHealthRecord: "健康記録をはじめましょう",
      buildYourHealthRecordDescription:
        "まずは医療記録をアップロードしてみましょう。Polarisが整理・要約し、タイムラインを自動で作成します。",
      uploadDocumentAction: "ドキュメントをアップロード",
      autoExtractTip:
        "Polarisは診断名、薬剤、バイオマーカーを自動抽出し、数秒以内にハブ全体に反映します。",
      untitledDocument: "無題のドキュメント",
      uploaded: "アップロード済み",
      recentTimelineEvents: "最近の出来事",
      recentTimelineEventsDescription: "健康管理における主要なイベントです。",
      timelineStartsHere: "あなたの健康タイムラインはここから始まります",
      timelineStartsHereDescription:
        "ドキュメントを追加するだけで、重要な出来事が自動的に表示されます。ご自身でイベントを追加することも可能です。",
      openTimeline: "タイムラインを開く",
      visitBrief: "診察用サマリーが必要ですか？",
      visitBriefDescription:
        "タイムラインにイベントを追加して、次回の診察に向けた印刷可能なサマリーを生成できます。",
      createTimelineEntry: "イベントを追加",
      biomarkerHighlights: "注目すべきバイオマーカー",
      biomarkerHighlightsDescription: "最新の検査結果とAI分析。",
      trackedBiomarker: "追跡中の項目",
      trackedBiomarkers: "追跡中の項目",
      flaggedValue: "基準値外",
      flaggedValues: "基準値外",
      trackFirstBiomarker: "検査値を記録してみましょう",
      trackFirstBiomarkerDescription:
        "追加した記録から検査値がここに自動反映されます。カルテにまだ記載されていない数値を記録したい場合は、手動で入力してください。",
      logBiomarker: "検査値を追加",
      baselineLabsTip:
        "直近90日間のベースライン検査結果をご用意ください。Polarisが基準値外の数値を即座にハイライト表示します。",
      observed: "測定日",
      range: "基準範囲",
      selfReportedNotes: "体調メモ",
      selfReportedNotesDescription: "最近の症状や気分の記録。",
      entryLogged: "件の記録",
      entriesLogged: "件の記録",
      categoryTracked: "カテゴリ",
      categoriesTracked: "カテゴリ",
      highSeverityNote: "重要なメモ",
      highSeverityNotes: "重要なメモ",
      captureHowYouFeel: "今の体調を記録",
      captureHowYouFeelDescription:
        "日々の簡単なメモは、何が効果的かをケアチームが把握するのに役立ちます。症状や気分、薬の影響などから記録を始めてみましょう。",
      addSelfReport: "メモを追加",
      sharingPatternTip:
        "介護チームと共有しますか？タグ付けしておくと、更新情報が通知されます。",
      symptom: "症状：",
      unableToLoadDashboard: "ホームを読み込めませんでした",
      unableToLoadDashboardDescription:
        "ページを更新するか、しばらくしてからもう一度お試しください。",
      workflowIllustrations: {
        title: "Polarisの仕組み",
        description:
          "医療記録から、タイムライン、検査値の推移、ガイドライン分析までを3ステップで作成します。",
        cta: "はじめる",
        steps: {
          uploadRecords: {
            title: "記録をアップロード",
            description:
              "画像、診療記録、検査レポートをアップロード。Polarisが各ページを構造化し、バイオマーカー、薬剤、受診の背景情報を自動で抽出します。",
            badge: "ドキュメント",
          },
          seeTimeline: {
            title: "タイムラインを確認",
            description:
              "各ドキュメントがPolarisのタイムラインに反映され、マイルストーンを表示し、バイオマーカーを強調するため、表計算ソフトを使わずに推移を把握できます。",
            badge: "タイムライン",
          },
          reviewGuidelines: {
            title: "ガイドラインを参照",
            description:
              "NCCN/ESMO形式の包括的なガイダンスがあなたに該当する情報を抽出し、不足している検査を明示して、十分な情報に基づいた相談に備えられます。",
            badge: "ガイドライン",
          },
        },
        advanced: {
          title: "高度なツール",
          badge: "プロ機能",
          description: "より深いリサーチとケア計画を支える機能。",
          tools: {
            secondOpinion: {
              title: "AIセカンドオピニオン",
              description:
                "Polarisの記録を、主要なバイオマーカー、質問、推奨されるフォローアップを明示した臨床医向けのサマリーにまとめます。",
              tag: "ケアレビュー",
              highlights: ["診察サマリー", "医師への質問"],
            },
            deepSearch: {
              title: "ディープサーチ",
              description:
                "ドキュメント、最新の研究、参照データセットを横断して複雑な質問ができます。Polarisはすべての回答に出典を明記します。",
              tag: "リサーチ",
              highlights: ["横断的な回答", "情報の保存"],
            },
            trialMatching: {
              title: "治験マッチング",
              description:
                "バイオマーカー、診断、地域、治療ラインに一致するプレシジョン・メディシンの治験を即座に検索します。",
              tag: "新しい選択肢",
              highlights: ["条件フィルター", "ワンクリック追跡"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "介護チームホーム",
      metaTitle: "介護チームホーム",
      nameFallback: "介護チームメンバー",
      breadcrumb: "ホーム",
      goToQueue: "キューを開く",
      myPatients: "マイ患者",
      welcomeBack: "お帰りなさい、{name} 様！",
      supportingPatient: "{count}人の患者様をサポート中",
      supportingPatients: "{count}人の患者様をサポート中",
      description:
        "招待の管理、最新情報の確認、メッセージのやり取りができます。",
      professionalMembership: {
        title: "メンバーシップ",
        enabledBadge: "プロフェッショナル",
        disabledBadge: "標準",
        enabledDescription:
          "プロフェッショナル会員資格が有効です。このダッシュボードから HIS/EMR 臨床入力ジェネレーターと患者教育ツールを利用できます。",
        disabledDescription:
          "このアカウントではまだプロフェッショナル会員資格が有効ではありません。",
      },
      uploadLinks: {
        title: "患者用アップロードリンク",
        description:
          "この患者がサインインせずに記録をアップロードできるよう、1回限りのリンクを共有します。このリンクは24時間以内に失効します。",
        createButton: "アップロードリンクを作成",
        creating: "作成中…",
        activeBadge: "有効",
        revokedBadge: "利用不可",
        copyButton: "リンクをコピー",
        revokeButton: "リンクを無効化",
        revoking: "無効化中…",
        empty: "この患者のアップロードリンクは作成されていません。",
        activeDescription:
          "このURLをお持ちの方であれば、リンクが失効する前に、この管理対象患者のデータを1回アップロードできます。",
        revokedDescription:
          "このリンクは有効期限切れか、使用済み、または無効化されています。再度アップロードが必要な場合は、新しいリンクを作成してください。",
        agreementAcceptedTemplate: "同意受諾日: {date}",
        lastUsedTemplate: "最終使用日: {date}",
        neverUsed: "未使用",
        toasts: {
          created: "アップロードリンクの準備ができました。",
          revoked: "アップロードリンクを無効化しました。",
          copied: "アップロードリンクをコピーしました。",
          copyFailed:
            "リンクをコピーできませんでした。手動で選択してコピーしてください。",
          failed: "アップロードリンクの処理に失敗しました。",
        },
      },
      professionalTools: {
        title: "プロフェッショナルツール",
        badge: "プロフェッショナル",
        description:
          "代理患者向けの臨床医向けレポートをダッシュボードから直接開始できます。",
        hisExportTitle: "HIS/EMR 臨床入力ジェネレーター",
        hisExportDescription:
          "医療システム向けの構造化された臨床入力と記述メモを生成します。",
        patientEducationTitle: "患者向け教育レポート",
        patientEducationDescription:
          "患者さんやご家族向けの平易な持ち帰り用資料を作成します。",
        launchTitle: "代理患者向けに開始",
        launchLabel: "{name} の Explore を開く",
        patientNameFallback: "代理患者",
        noProxyPatients:
          "代理患者を作成すると、患者専用ワークスペースでこれらのツールを利用できます。",
      },
      activePatients: "アクセス可能な患者様",
      secureAccess: "アクセス権あり",
      pendingInvitations: "招待が届いています",
      waitingResponse: "返答待ち",
      unreadThreads: "未読スレッド",
      newMessages: "新着メッセージ",
      activePatientsCount: "アクセス可能な患者様（{count}人）",
      secureAccessDescription: "以下の患者様の情報にアクセスできます。",
      readyToSupport: "サポート準備完了",
      readyToSupportDescription:
        "患者様が招待を承諾すると、ここに表示されます。",
      pendingInvitationsCount: "招待（{count}件）",
      acceptInvitations: "招待を承諾して、サポートを開始しましょう。",
      allCaughtUp: "すべて対応済み",
      noPendingInvitations: "現在、保留中の招待はありません。",
      relationship: "関係：",
      unreadMessages: "未読メッセージ",
      upToDate: "最新",
      joined: "参加済み",
      invited: "招待済み",
      viewMessages: "メッセージを見る",
      manageAccess: "アクセス権を管理",
      invitationPending: "招待保留中",
      reviewInvitation: "招待を確認",
      justNow: "たった今",
      priorityInbox: {
        title: "優先インボックス",
        description: "すぐに対応が必要な緊急アイテムです。",
        viewAll: "全キューを表示",
      },
      upcomingTasks: {
        title: "今後のタスク",
        description: "患者のスケジュール済みタスクと期限です。",
        empty: "今後のタスクはありません。",
        dueToday: "本日期限",
        overdueLabel: "期限切れタスク",
      },
      quickActions: {
        openQueue: "キューを開く",
        newMessage: "新規メッセージ",
        viewPatients: "患者を表示",
      },
      creditsCard: {
        title: "クレジット",
        unavailable: "クレジットを利用できません",
        cta: "クレジットを購入",
        analysesRemaining: {
          singular: "件の解析が残っています",
          pluralTemplate: "件の解析が残っています",
        },
        balance: "残高",
        freeTrial: "無料トライアル",
        used: "使用済み",
        freeTrialProgress:
          "{total} 件の無料クレジットのうち {remaining} 件が残っています",
      },
      proxy: {
        sectionTitle: "代理患者",
        createButton: "代理患者を作成",
        createTitle: "代理患者を作成",
        createDescription: "代理で管理する患者アカウントを作成します。",
        creating: "作成中…",
        nameLabel: "氏名",
        dateOfBirthLabel: "生年月日",
        primaryDiagnosisLabel: "主な診断",
        diagnosisStageLabel: "診断ステージ",
        namePlaceholder: "氏名",
        diagnosisPlaceholder: "例：乳がん",
        stagePlaceholder: "例：ステージII",
        emptyState:
          "代理患者はまだいません。患者の記録を代理で管理するために作成してください。",
        managingBanner: "{patientName} の代理で管理中",
        scopeDescription:
          "記録、タスク、承認済みワークフローを利用できます。メッセージと研究同意は利用できません。",
        backToOverview: "概要に戻る",
        deleteConfirm:
          "この代理患者を削除してもよろしいですか？データにはアクセスできなくなります。",
        deleteButton: "代理患者を削除",
        settings: "ダッシュボードを開く",
        settingsTitle: "患者設定",
        maxReached: "代理患者の最大数 {max} に達しました。",
      },
      recentActivity: "最近のアクティビティ",
    },
    billing: {
      breadcrumb: "請求",
      pageTitle: "請求とクレジット",
      pageDescription: "クレジットの管理と取引履歴の確認",
      stripeProduct: {
        name: "解析クレジット",
        descriptionTemplate:
          "AIによる解析サービスのためのクレジットです。{creditsPerAnalysis}クレジット = 1回の解析。",
      },
      apiErrors: {
        paymentNotConfigured: "決済が設定されていません",
        invalidJsonBody: "無効なJSONボディ",
        invalidCreditsTemplate:
          "クレジットは {minCredits} 以上の整数である必要があります",
        checkoutFailed: "チェックアウトの作成に失敗しました",
      },
      balance: {
        title: "クレジット残高",
        subtitle: "AI分析の実行にクレジットを使用します",
        availableLabel: "利用可能なクレジット",
        readyToUseTemplate: {
          singular: "1 クレジット利用可能",
          pluralTemplate: "{count} クレジット利用可能",
        },
        reservedSuffixTemplate: "（進行中のジョブ用に{count}を予約済み）",
        freeTrialRunsTemplate: {
          singular: "無料トライアル 1回 残り",
          pluralTemplate: "無料トライアル {count}回 残り",
        },
        freeTrialCreditsTemplate: {
          singular: "無料トライアル 1 クレジット 利用可能",
          pluralTemplate: "無料トライアル {count} クレジット 利用可能",
        },
        lifetimePurchased: "累計購入",
        lifetimeUsed: "累計利用",
        purchaseCta: "クレジットを購入",
        compactLabel: {
          singular: "1 クレジット",
          pluralTemplate: "{count} クレジット",
        },
        freeTrialBadge: {
          singular: "無料 1回",
          pluralTemplate: "無料 {count}回",
        },
        creditDeductedToastTitle: "クレジットを使用しました",
        creditDeductedToastMessage: {
          singular: "1クレジットを差し引きました",
          pluralTemplate: "{count}クレジットを差し引きました",
        },
      },
      paymentRequired: {
        titles: {
          expired: "無料トライアルが終了しました",
          insufficient: "クレジットが必要です",
        },
        descriptions: {
          expired:
            "無料トライアルのクレジットを使い切りました。{serviceName}を続けて利用するにはクレジットを購入してください。",
          insufficient:
            "{serviceName}を実行するためのクレジットが不足しています。1回の分析には{credits}クレジットが必要です。",
        },
        serviceNameFallback: "このサービス",
        balanceLabel: {
          singular: "利用可能: 1 クレジット",
          pluralTemplate: "利用可能: {count} クレジット",
        },
        freeTrialRunsLabel: {
          singular: "無料 1回 残り",
          pluralTemplate: "無料 {count}回 残り",
        },
        freeTrialCreditsLabel: {
          singular: "無料 1 クレジット",
          pluralTemplate: "無料 {count} クレジット",
        },
        freeTrialLabel: "{runsLabel}（{creditsLabel}）",
        actions: {
          purchase: "クレジットを購入",
          viewBilling: "請求を表示",
        },
        banner: {
          title: "分析を実行するにはクレジットが必要です",
          purchase: "購入",
        },
      },
      purchaseDialog: {
        title: "クレジットを購入",
        descriptionTemplate:
          "{creditsPerAnalysis}クレジット = 1分析。1クレジット ${pricePerCredit}（1分析 ${pricePerAnalysis}）。",
        quickSelectLabel: "クイック選択",
        popularBadge: "人気",
        analysisCount: {
          singular: "1件の分析",
          pluralTemplate: "{count}件の分析",
        },
        customAmountLabel: "または任意の数量を入力",
        customAmountPlaceholder: "最小 {minCredits} クレジット",
        customAmountError: "最小購入は{minCredits}クレジット（1分析）です",
        summaryLabel: "{count} クレジット",
        summaryAnalysisTemplate: "＝ {analysisLabel}",
        submit: {
          defaultTemplate: "{credits} クレジットを ${price} で購入",
          processing: "処理中…",
        },
        stripeNote: "Stripeによる安全な決済",
      },
      pricing: {
        title: "料金",
        description: "AIサービスのシンプルで透明な料金体系",
        perCredit: "1クレジットあたり",
        perCreditHelperTemplate:
          "{creditsPerAnalysis}クレジット = 1分析（1分析 ${pricePerAnalysis}）",
        bullets: {
          cached: "キャッシュ結果の閲覧は常に無料",
          refund: "分析が失敗した場合は全額返金",
          neverExpire: "クレジットの有効期限なし",
        },
        purchaseCta: "クレジットを購入",
      },
      transactions: {
        title: "取引履歴",
        description: "最近のクレジット取引",
        empty: "取引はまだありません",
        headers: {
          date: "日付",
          type: "種別",
          service: "サービス",
          description: "内容",
          amount: "数量",
        },
        badgeLabels: {
          purchase: "購入",
          usage: "使用",
          freeTrial: "無料トライアル",
          refund: "返金",
          reservation: "予約",
          release: "解放",
        },
        serviceLabels: {
          document_ingestion: "書類のアップロードと処理",
          guideline_analysis: "ガイドライン解釈の分析",
          guideline_recommendation: "ガイドライン解釈の推奨",
          second_opinion: "セカンドオピニオン",
          deep_search: "ディープサーチ",
          trial_matcher: "臨床試験マッチング",
          molecular_tumor_board: "分子病理の解釈",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "ドキュメント",
      breadcrumb: "ドキュメント",
      pageTitle: "ドキュメント管理",
      pageDescription:
        "健康記録をアップロードして整理できます。Polarisは処理を行いながら、要約や重要な詳細のハイライトを作成します。",
      mobileSummary: {
        text: "医療記録をアップロードして整理し、AIの簡易サマリーをすばやく確認できます。",
        nextStep: "書類をアップロード",
      },
      untitledDocument: "無題のドキュメント",
      upload: {
        dragDrop: "ここにファイルをドラッグ＆ドロップ、または",
        browse: "ファイルを選択",
        acceptsTemplate: "PDF / JPEG / PNG 対応（最大 {size}MB）",
        modes: {
          single: "単一ドキュメント",
          multipage: "複数ページのレポート",
        },
        recoveredReport: {
          title: "複数ページのレポート",
          description: "ページ写真を順番に追加します。",
          addPages: "ページを追加",
          fallbackName: "復元されたレポート",
          pageCountError:
            "複数ページのレポートは2〜15ページである必要があります。",
          upload: "復元レポートをアップロード",
          pageLabelTemplate: "{page}ページ目",
          removePage: "ページを削除",
          moveEarlier: "前へ移動",
          moveLater: "後へ移動",
          minPagesMessage: "2ページ以上追加してください。",
          maxPagesMessage: "復元レポート1件につき最大15ページです。",
          successTemplate:
            "{file} を1件の復元レポートとしてアップロードしました。",
        },
        features: {
          triage: {
            title: "自動仕分け",
            description:
              "アップロード後、AIが直ちに内容を解析し、適切なカテゴリに分類します。",
          },
          storage: {
            title: "安全な保管",
            description:
              "ファイルは設定されたCloudflareバケットに保存されます。オプションのAI処理は、明示的に有効化されている場合にのみ開示されたプロバイダーを使用することがあります。",
          },
        },
        messages: {
          invalidTypeTemplate: "{file}は対応していないファイル形式です。",
          tooLargeTemplate: "{file}はサイズ上限（{size}MB）を超えています。",
          successTemplate: "{file}のアップロードが完了しました。",
          unexpectedResponse:
            "予期しないエラーが発生しました。お手数ですが、もう一度お試しください。",
          unsupportedFileSignature: "対応していないファイル署名です。",
          signatureNotRecognised:
            "ファイル署名を認識できませんでした。PDF、JPEG、または PNG ファイルをアップロードしてください。",
          mimeMismatchWarningTemplate:
            "{declaredMime} として宣言されていますが、{detectedMime} の内容が検出されました。",
          uploadFailed: "アップロードに失敗しました。もう一度お試しください。",
          uploadQueuedForRetry:
            "ドキュメントはアップロードされましたが、処理をまだ開始できませんでした。自動的に再試行します。",
          paymentRequiredToast:
            "書類のアップロードと処理にはクレジットを追加してください。",
          onlyPatientsCanUploadDocuments:
            "患者のみがドキュメントをアップロードできます。",
          documentFileRequired: "ドキュメントファイルが必要です。",
          processingStarted:
            "ドキュメントをアップロードしました。処理を開始しました。",
          unreachable: "サーバーに接続できませんでした。",
          duplicate: {
            alreadyUploadedToast:
              "このファイルはすでにアップロードされています。",
            alreadyUploadedInline: "アップロード済み。",
            viewDocument: "ドキュメントを表示",
          },
        },
      },
      detail: {
        metaTitle: "ドキュメント詳細",
        metaTitleDocument: "ドキュメント詳細",
        breadcrumb: "ドキュメント",
        breadcrumbDocument: "詳細",
        backToDocuments: "一覧に戻る",
        document: "ドキュメント",
        documentDetail: "ドキュメント詳細",
        uploaded: "アップロード日時",
        updatedTemplate: "更新 {relative}",
        source: "元ファイル",
        notSummarized:
          "このドキュメントは現在処理中です。準備ができ次第、AIによる要約がここに表示されます。",
        tokensProcessed: "{count}トークン処理済み",
        highlightedFindings: "重要なポイント",
        fullText: "全文",
        clinicalNotes: "臨床メモ",
        original: "原本",
        inlineViewer: "プレビュー",
        structuredTextNotAvailable:
          "このドキュメントの構造化テキストはまだ利用できません。OCR処理が完了したら、取り込みを再試行してください。",
        reviewTab: "レビュー",
        reviewInstructions:
          "以下のMarkdown要約を編集できます。変更内容は「全文」タブのAI出力に反映されます。",
        reviewPlaceholder:
          "患者様やアシスタント向けに、整形した内容を入力してください。",
        tabs: {
          summary: "要約",
          fullText: "全文",
          original: "原本",
          review: "レビュー",
        },
        validation: {
          addMarkdownBeforeSave: "保存する前にMarkdown内容を追加してください。",
          addMarkdownBeforeReview:
            "確認済みにする前にMarkdown内容を追加してください。",
        },
        actionMessages: {
          missingDocumentReference: "ドキュメント参照がありません。",
          retryQueued: "再試行をキューに追加しました。",
          invalidPriority: "無効な優先度です。",
          priorityUpdatedTemplate: "優先度を {priority} に更新しました。",
          priorityAlreadySetTemplate:
            "このドキュメントはすでに{priority}優先度に設定されています。",
          noteRequired: "メモが必要です。",
          annotationAdded: "メモを追加しました。",
          invalidAnnotationPayload: "注釈のペイロードが無効です。",
          unsupportedAction: "サポートされていない操作です。",
          requestFailed: "リクエストに失敗しました。もう一度お試しください。",
          onlyPatientsCanManageDocuments:
            "ドキュメントを管理できるのは患者のみです。",
          documentDetailsUpdated: "ドキュメントの詳細を更新しました。",
          documentRemoved: documentExclusionCopy.ja.toastDeleted,
          onlyPatientsCanEditDocuments:
            "ドキュメントを編集できるのは患者のみです。",
          markdownContentRequired: "Markdownコンテンツが必要です。",
          documentMarkdownUpdated: "ドキュメントのMarkdownを更新しました。",
          onlyPatientsCanReprocessDocuments:
            "ドキュメントを再処理できるのは患者のみです。",
          documentReprocessingRequested: "ドキュメントの再処理を依頼しました。",
          documentNotFound: "ドキュメントが見つかりません。",
          documentDataUnavailable: "ドキュメントデータを利用できません。",
          documentQueueNotConfigured:
            "ドキュメントキューが設定されていません。サポートに連絡してください。",
          documentTypeCannotBeReprocessedAutomatically:
            "この種類のドキュメントは自動で再処理できません。",
          noMetadataChangesDetected: "メタデータの変更は検出されませんでした。",
          documentNotProcessedYet:
            "ドキュメントはまだ処理されていません。後でもう一度お試しください。",
          structuredDataUpdateFailed:
            "Markdown は保存しましたが、構造化データを更新できませんでした。もう一度お試しください。",
          unsupportedExportFormat: "サポートされていないエクスポート形式です。",
        },
        status: {
          saving: "保存中…",
          notReviewed: "未確認",
          reviewedByCareTeam: " · 介護チーム確認済み",
          reviewedTemplate: "レビュー済み {relative}{reviewer}",
        },
        processing: {
          completed: "完了",
          failed: "失敗",
          canceled: "キャンセル",
          manualReview: "手動確認",
          queued: "待機中",
          steps: {
            contentIngestion: "コンテンツ取り込み…",
            geminiExtraction: "AI抽出…",
            structuredExtraction: "構造化抽出…",
            entityPersistence: "エンティティ保存…",
            processing: "処理中…",
          },
        },
        markAsReviewed: "確認済みにする",
        saveChanges: "変更を保存",
        reviewOptionalLabel: "任意",
        notReviewedYet: "未確認",
        reviewStatusNotReviewed: "未確認",
        reviewedByCareTeam: "介護チーム確認済み",
        reprocessWithGemini: "AIで再処理",
        reprocessing: "再処理中…",
        extractionDetails: "抽出データの詳細",
        extractionModelLabel: "モデル",
        extractionLatencyLabel: "処理時間",
        extractionFileSizeLabel: "ファイルサイズ",
        extractionStrategyLabel: "処理方法",
        extractionReviewedLabel: "確認状況",
        manualReviewLabel: "手動確認",
        geminiPdfLabel: "AI PDF",
        geminiImageLabel: "AI 画像",
        downloadOriginal: "原本をダウンロード",
        addNotePlaceholder: "メモや気づいた点を入力…",
        contextOptional: "コンテキスト（任意）",
        useSelectedText: "選択範囲を引用",
        pasteExcerptPlaceholder:
          "関連する抜粋を貼り付けるか、Polarisにハイライトを抽出させます。",
        maxCharacters: "最大500文字。選択した内容はメモと一緒に保存されます。",
        saving: "保存中…",
        saveNote: "メモを保存",
        notesAndHighlights: "メモとハイライト",
        noAnnotations:
          "まだメモはありません。気になった点や質問を記録して、介護チームと共有しましょう。",
        added: "追加",
        documentMetadata: "メタデータ",
        operationalDetails: "システム情報",
        priority: "優先度",
        version: "v{version}",
        uploadedLabel: "アップロード",
        checksum: "チェックサム",
        lastUpdate: "最終更新",
        archived: "アーカイブ済み",
        downloadOriginalButton: "ダウンロード",
        openInNewTab: "新しいタブで開く",
        documentDetails: "詳細情報",
        titleLabel: "タイトル",
        titlePlaceholder: "例：MRI検査報告書",
        documentTypeLabel: "種類",
        documentTypePlaceholder: "検査結果、紹介状など",
        retryIngestion: "処理を再試行",
        jobStatus: {
          completed: "完了",
          failed: "失敗",
          canceled: "キャンセル",
          needsManualReview: "要確認",
          queued: "待機中",
          processing: "処理中…",
          waitingCapacity: "処理待ち",
          readingDocument: "文書を読み込み中",
          extractingFindings: "所見を抽出中",
          checkingDates: "日付を確認中",
          retryProcessing: "処理を再試行",
          reviewDates: "日付を確認",
          contentIngestion: "読み込み中…",
          geminiExtraction: "AI解析中…",
          structuredExtraction: "データ抽出中…",
          entityPersistence: "保存中…",
        },
        requeuing: "再登録中…",
        retryIngestionDescription:
          "ドキュメントの処理を最初からやり直します。処理が止まっている場合などに使用してください。",
        returnToStandardPriority: "通常優先度に戻す",
        escalateToHighPriority: "優先度を上げる",
        standardPriorityDescription: "通常のキューで順次処理されます。",
        highPriorityDescription: "優先キューに移動し、早めに処理されます。",
        updating: "更新中…",
        dangerZone: "注意が必要な操作",
        dangerZoneDescription: documentExclusionCopy.ja.confirmDescription,
        deleteDocument: documentExclusionCopy.ja.delete,
        deleteDocumentTitle: documentExclusionCopy.ja.confirmTitle,
        deleteDocumentDescription: documentExclusionCopy.ja.confirmDescription,
        cancel: "キャンセル",
        delete: documentExclusionCopy.ja.delete,
        deleting: documentExclusionCopy.ja.confirmDeleting,
        aiInsight: "AIインサイト",
        summariesGenerated: "ドキュメントから生成された要約です。",
        notProcessed: "まだAIによる処理が行われていません。",
        tokensProcessedLabel: "処理トークン数：{count}",
        processingHistory: "処理履歴",
        queueAttempts: "処理の試行状況とエラーログです。",
        noJobs: "処理履歴はありません。",
        queued: "キューに追加済み",
        statusLabel: "ステータス",
        attempts: "試行回数",
        completed: "完了",
        error: "エラー",
        extractedEntities: "抽出データ",
        structuredValues: "分析により抽出された構造化データ。",
        noEntities: "抽出されたデータはありません。",
        type: "タイプ",
        value: "値",
        confidence: "信頼度",
        revisionHistory: "変更履歴",
        loggedActions: "このドキュメントに対する操作履歴。",
        exportAudit: "監査ログを出力（CSV）",
        noRevisions: "変更履歴はありません。",
      },
      list: {
        error: {
          title: "ドキュメントの読み込みに失敗しました。",
          retryLabel: "再試行",
        },
        filters: {
          all: "すべて",
          pending: "保留中",
          processing: "処理中",
          manual_review: "要確認",
          ready: "完了",
          failed: "失敗",
          archived: "アーカイブ",
        },
        table: {
          document: "ドキュメント名",
          status: "ステータス",
          priority: "優先度",
          uploaded: "アップロード日",
          documentDate: "日付",
          documentDateMissing: "日付を設定",
          documentDateAwaitingExtraction: "抽出待ち",
          documentDateTooltip: "クリックしてドキュメントの日付を編集",
          documentDateUpdated: "ドキュメントの日付を更新しました。",
          queueStatus: "処理状況",
          summary: "要約",
          viewSummaryAriaTemplate: "「{title}」の要約を表示",
          aiStatus: "AIステータス",
          queueStatusNoJobs: "待機中のジョブなし",
          queueStatusWaitingTemplate: "{time}から待機中",
          queueStatusNotAvailable: "-",
          summaryAwaiting: "要約を作成中…",
          aiInsight: "AIインサイト",
          documentUntitled: "無題のドキュメント",
          documentUnknownType: "種類不明",
          mobileViewDetails: "詳細を見る",
          mobileDownload: "ダウンロード",
          mobileShowingTemplate: "{count}件を表示中",
        },
        empty: {
          message:
            "現在のフィルターに一致するドキュメントはありません。別のステータスを選択してみてください。",
        },
        recoveredReport: {
          pageCountTemplate: "{count}ページを復元",
        },
        rowActions: documentExclusionCopy.ja,
        actions: {
          loadMore: "さらにドキュメントを読み込む",
          loadingMore: "読み込み中…",
        },
      },
    },
    assistant: {
      metaTitle: "アシスタントワークスペース",
      threadFallbackTitle: "無題の会話",
      sessionFromTemplate: "セッション（{started}）",
      actions: {
        missingSessionId: "セッションIDがありません",
        unsupportedAction: "サポートされていないアクション",
      },
      apiErrors: {
        invalidRequestBody: "無効なリクエストボディ",
        missingMessages: "メッセージがありません",
        missingSessionId: "セッションIDがありません",
        sessionNotFoundOrArchived:
          "セッションが見つからないかアーカイブされています",
        emptyPrompt: "プロンプトが空です",
        failedToProcessRequest: "チャットリクエストの処理に失敗しました",
      },
      breadcrumb: "アシスタント",
      heroTitle: "AIアシスタント",
      heroDescription:
        "あなたの状況に寄り添いながら、AIがリアルタイムでお答えします。会話でじっくり相談したり、ワンタップで気軽に質問したり。いつでも遠慮なく頼ってください。",
      sidebar: {
        title: "会話履歴",
        description:
          "過去のやり取りを振り返ったり、新しい話題で相談を始めたりできます。",
        newChatAria: "新しいチャットを始める",
        empty:
          "まだ会話はありません。新しいチャットを始めて、気になることを聞いてみましょう。",
      },
      header: {
        newConversation: "新しい会話",
        updatedAgo: "最終更新: {distance}",
        readyFirstMessage: "どんなことでも、遠慮なくご相談ください",
        messagesCount: "{count}件のメッセージ",
      },
      input: {
        placeholder: "要約や次の一歩、不安なことなど、何でも聞いてください…",
      },
      reliability: {
        inputLabel: "AI健康アシスタントにメッセージを送る",
        retry: "再試行",
        stop: "停止",
        incompleteResponse:
          "回答が中断され、不完全な可能性があります。注意して確認するか、再試行してください。",
        safetyNotice:
          "PolarisはAIアシスタントであり医療従事者ではなく、このチャットは監視されていません。緊急時には使用しないでください。緊急の可能性がある場合は、直ちに地域の救急サービスへ連絡してください。",
      },
      toasts: {
        sendFailed:
          "メッセージを送信できませんでした。もう一度お試しください。",
        selectConversation: "メッセージを送る前に会話を選択してください。",
        waitStreaming: "AIが返信を作成しています。少しお待ちください。",
      },
      stats: {
        online: "オンライン",
        idle: "待機中",
        prompts: "質問",
        responses: "回答",
        thisWeek: "今週",
        flagged: "注意が必要",
        biomarkers: "バイオマーカー",
        latestDoc: "最新のドキュメント:",
        untitled: "タイトルなし",
        nextEvent: "次の予定:",
        onDate: "日時:",
      },
      empty: {
        title: "まずは気軽に話しかけてみましょう",
        description:
          "ドキュメントの疑問、次回の診察の準備、ご家族へ共有するサマリー作成など、AIアシスタントがいつでもそばでお手伝いします。",
        features: {
          documentAnalysis: "文書の分析・解説",
          visitPreparation: "診察の準備サポート",
          healthSummaries: "健康状態の要約",
          biomarkerInsights: "検査値の傾向分析",
        },
      },
    },
    messages: {
      breadcrumb: "メッセージ",
      pageTitle: "メッセージ",
      pageDescriptionPatient:
        "介護チームのメンバーと、プライベートかつ安全に会話ができます。",
      pageDescriptionCaregiver:
        "担当の患者様と安全に連絡を取り合うことができます。",
      threadsTitle: "会話",
      tabs: {
        all: "すべて",
        archived: "アーカイブ済み",
      },
      search: {
        placeholder: "会話を検索…",
        noMatches: "一致する結果が見つかりません",
        noConversations: "会話はまだありません",
      },
      dateSeparator: {
        today: "今日",
        yesterday: "昨日",
      },
      newMessagesDivider: "新しいメッセージ",
      actions: {
        messageActions: "メッセージ操作",
        copy: "テキストをコピー",
        delete: "メッセージを削除",
        deleteConfirm: "このメッセージを削除してもよろしいですか？",
      },
      dropdown: {
        viewProfile: "プロフィールを表示",
        archiveThread: "会話をアーカイブ",
        blockUser: "ユーザーをブロック",
      },
      archive: {
        button: "アーカイブ",
        unarchive: "アーカイブ解除",
        showArchived: "アーカイブを表示",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "文字数制限に近づいています",
        attachFile: "ファイルを添付",
        attachFileComingSoon: "ファイルを添付（近日公開）",
      },
      emptyThreads: {
        title: "まだ会話がありません",
        descriptionPatient: "まずは介護チームにメンバーを招待しましょう。",
        descriptionCaregiver: "患者様からの招待をお待ちください。",
      },
      selectThread: {
        title: "会話を選択",
        description: "左のリストから会話を選んでください。",
      },
      threadItem: {
        noMessages: "メッセージはありません",
      },
      threadEmptyState: {
        title: "会話を始める",
        description: "最初のメッセージを送信してください。",
      },
      statusLabels: {
        sending: "送信中",
        sent: "送信済み",
        delivered: "配信済み",
        read: "既読",
      },
      statusAriaTemplate: "メッセージ {status}",
      input: {
        label: "メッセージを入力",
        placeholder: "メッセージを入力… (Cmd/Ctrl + Enter で送信)",
        shortcutHint: "Cmd/Ctrl + Enter で送信",
        sendAria: "送信",
      },
      toasts: {
        sent: "送信しました",
        sentLive: "送信されました",
        sendFailed: "送信できませんでした",
        deleted: "メッセージを削除しました",
        archived: "会話をアーカイブしました",
        unarchived: "会話のアーカイブを解除しました",
        copied: "メッセージをコピーしました",
      },
      apiErrors: {
        failedToGetThread: "スレッドの取得に失敗しました。",
        failedToGetMessages: "メッセージの取得に失敗しました。",
        failedToGetThreads: "スレッド一覧の取得に失敗しました。",
        threadIdAndContentRequired: "スレッドIDと内容が必要です。",
        contentRequired: "メッセージを空にすることはできません。",
        contentTooLong: "メッセージが長すぎます（最大10,000文字）。",
        threadIdRequired: "スレッドIDが必要です。",
        messageIdRequired: "メッセージIDが必要です。",
        invalidAction: "無効なアクション。",
        failedToSendMessage: "メッセージの送信に失敗しました。",
        failedToMarkRead: "既読にできませんでした。",
        failedToArchiveThread: "スレッドをアーカイブできませんでした。",
        failedToDeleteMessage: "メッセージを削除できませんでした。",
      },
    },
    caregivers: {
      metaTitle: "介護チーム管理",
      breadcrumb: "介護チーム",
      patientNameFallback: "患者",
      actions: {
        inviteErrorRole: "患者様のみが介護チームメンバーを招待できます。",
        emailRequired: "メールアドレスが必要です。",
        maxInvitesError:
          "保留中の招待が上限（10件）に達しました。既存の招待が承諾されるか、キャンセルしてから再試行してください。",
        inviteErrorGeneric: "招待を送信できませんでした。",
        invalidRequest: "無効なリクエストです。",
        updateError: "介護チームの権限を更新できませんでした。",
        revokeError: "アクセスを停止できませんでした。",
        respondErrorRole: "患者様のみがアクセス管理リクエストを解決できます。",
        respondErrorGeneric: "このアクセスリクエストを更新できませんでした。",
        resendErrorRole: "患者様のみが招待を再送信できます。",
        resendErrorGeneric: "招待を再送信できませんでした。",
        unsupportedAction: "サポートされていない操作です。",
        successInvite: "招待状を送信しました",
        successAccessRevoked: "アクセスを停止しました",
        successPermissionsUpdated: "介護チームの権限を更新しました",
        successRequestUpdated: "アクセスリクエストを更新しました。",
        successResend: "招待を正常に再送信しました",
        newRequestToast: "アクセス管理リクエストを受信しました",
        newRequestDesc: "以下で確認し、対応してください。",
      },
      apiErrors: {
        acceptRoleRequired: "招待を承諾できるのは介護チームメンバーのみです。",
        relationshipIdRequired: "関係IDが必要です。",
        acceptFailed: "招待の承諾に失敗しました。",
        revokeFailed: "アクセスの取り消しに失敗しました。",
      },
      pageTitle: "介護チーム管理",
      pageDescriptionTemplate:
        "{name}さん、ご家族やご友人を招待して、健康情報を共有しましょう。誰にどの情報を共有するかは、いつでも変更できます。",
      invite: {
        title: "メンバーを招待",
        description:
          "招待メールを送信します。承諾するには、アカウントの作成またはサインインが必要です。",
        form: {
          emailLabel: "メールアドレス",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "あなたとの関係（任意）",
          relationshipPlaceholder: "母、パートナー、友人など",
          sendButton: "招待を送る",
        },
        validation: {
          alreadyInvited: "この方にはすでに保留中の招待があります。",
          alreadyMember: "この方はすでに介護チームのメンバーです。",
        },
      },
      empty: {
        title: "チームメンバーがいません",
        description: "信頼できる方を招待して、一緒に健康管理を始めましょう。",
      },
      active: {
        title: "参加中のメンバー ({count})",
        description: "招待を承諾し、現在データにアクセスできるメンバーです。",
      },
      pending: {
        title: "招待中 ({count})",
        description: "招待を送りましたが、まだ承諾されていないメンバーです。",
      },
      revoked: {
        title: "アクセス停止中 ({count})",
        description: "現在、データへのアクセスを許可していないメンバーです。",
      },
      activity: {
        title: "介護チームのアクティビティ",
        emptyMessage:
          "介護チームはまだあなたのワークスペースにアクセスしていません。",
      },
      manageRequests: {
        title: "アクセス管理リクエスト",
        description:
          "介護チームメンバーは、サポートワークスペースから管理レベルの権限をリクエストできます。以下のリクエストを承認または拒否してください。",
        caregiverNameFallback: "介護チームメンバー",
        emailPending: "メール保留中",
        requestedTemplate: "申請 {time}",
        pendingReview: "審査待ち",
        actions: {
          grant: "管理権限を付与",
          deny: "申請を却下",
        },
      },
      card: {
        access: {
          canEditTitle: "編集可能",
          canEditDescription: "データの追加・編集が可能です。",
          viewOnlyTitle: "閲覧のみ",
          viewOnlyDescription: "データの閲覧のみ可能です（編集不可）。",
          editToggleLabel: "編集権限",
          editToggleAriaEnable: "{name}に編集権限を与える",
          editToggleAriaDisable: "{name}の編集権限を外す",
        },
        meta: {
          invited: "招待日: {time}",
          accepted: "参加日: {time}",
          revoked: "停止日: {time}",
        },
        invitationExpiry: {
          expiredTemplate: "招待の期限切れ {time}",
          expiresTemplate: "招待の有効期限 {time}",
        },
        actions: {
          resendInvitation: "招待を再送",
          cancelInvitation: "招待をキャンセル",
        },
        dialogs: {
          cancelInvitation: {
            title: "招待をキャンセルしますか？",
            descriptionTemplate:
              "{name}への招待をキャンセルしてもよろしいですか？この招待は承諾できなくなります。",
            cancel: "招待を保持",
            confirm: "はい、招待をキャンセル",
          },
          revokeAccess: {
            title: "アクセスを停止しますか？",
            descriptionTemplate:
              "{name}のアクセスを停止してもよろしいですか？直ちにあなたの健康情報へのアクセスが失われます。",
            cancel: "アクセスを維持",
            confirm: "はい、アクセスを停止",
          },
        },
        permissionsSheet: {
          title: "権限",
          viewDetailsAria: "権限の詳細を見る",
          descriptionTemplate: "アクセスレベル: {level}",
          whatTheyCanDo: "できること",
          levels: {
            manage: "管理",
            view: "閲覧のみ",
          },
          items: {
            viewDocuments: {
              label: "ドキュメントを閲覧",
              description: "アップロードされたドキュメントを閲覧できます",
            },
            uploadDocuments: {
              label: "ドキュメントをアップロード",
              description: "新しいドキュメントをアップロードできます",
            },
            readMessages: {
              label: "メッセージを閲覧",
              description: "メッセージスレッドを閲覧できます",
            },
            sendMessages: {
              label: "メッセージを送信",
              description: "あなたとあなたのチームにメッセージを送れます",
            },
            viewTasks: {
              label: "タスクを閲覧",
              description: "To-do とタスクを閲覧できます",
            },
            manageTasks: {
              label: "タスクを管理",
              description: "タスクの作成・編集・完了ができます",
            },
          },
        },
        revokeButton: "アクセスを停止",
        sendingInvitation: "送信中…",
        pending: "保留中",
        status: {
          pending: "保留中",
          accepted: "参加済み",
          revoked: "停止中",
        },
      },
      toasts: {
        inviteSent: "招待状を送信しました。",
        accessRevoked: "アクセスを停止しました。",
        permissionsUpdated: "権限を更新しました。",
      },
    },
    patients: {
      breadcrumb: "担当の患者様",
      pageTitle: "担当の患者様",
      pageDescriptionTemplate:
        "{name}さん、あなたを招待した患者様の健康情報にアクセスできます。診療記録を確認したり、メッセージでやり取りしたりできます。",
      empty: {
        title: "担当の患者様がいません",
        description:
          "患者様からの招待をお待ちください。承諾するとここに表示されます。",
      },
      active: {
        title: "担当中の患者様 ({count})",
        description: "現在サポートしている患者様です。",
      },
      pending: {
        title: "届いている招待 ({count})",
        description: "あなたへの招待です。承諾・辞退を選択してください。",
      },
      card: {
        relationshipPrefix: "関係: {relationship}",
        status: {
          pending: "保留中",
          accepted: "承諾済み",
          revoked: "取り消し済み",
        },
        meta: {
          invited: "招待日: {time}",
          accepted: "承諾日: {time}",
        },
        actions: {
          viewWorkspace: "ワークスペースを見る",
          message: "メッセージを送る",
          acceptInvitation: "招待を承諾",
        },
        pending: "保留中",
      },
      toasts: {
        invitationAccepted: "招待を承諾しました",
      },
    },
    timeline: {
      breadcrumb: "タイムライン",
      pageTitle: "健康タイムライン",
      mobileSummary: {
        text: "医療記録から自動的に作成される、健康の経過を時系列で整理したタイムラインです。",
        nextStep: "最近のイベントを表示",
      },
      pageDescription:
        "医療記録や出来事を時系列で整理します。AIがドキュメントから自動でイベントを作成し、必要に応じてご自身で追加することもできます。",
      dateRange: {
        all: "全期間",
        last3m: "直近3ヶ月",
        last6m: "直近6ヶ月",
        last1y: "過去1年",
      },
      dateAgo: {
        today: "今日",
        daysAgoTemplate: "{count}日前",
      },
      moreEventsTemplate: "ほか{count}件",
      eventTypes: {
        milestone: "マイルストーン",
        document: "ドキュメント",
        biomarker: "検査値",
        appointment: "予約",
        treatment: "治療",
        alert: "アラート",
        medication: "処方薬",
        diagnosis: "診断",
        test: "検査",
        scan: "画像検査",
        consultation: "診察",
        surgery: "手術",
      },
      status: {
        completed: "完了",
        pending: "予定",
        cancelled: "キャンセル",
        upcoming: "今後の予定",
      },
      severity: {
        low: "低",
        medium: "中",
        high: "高",
      },
      filters: {
        label: "フィルター",
        placeholder: "種類で絞り込み",
        allEvents: "すべて",
      },
      views: {
        enhanced: "詳細ビュー",
        classic: "リストビュー",
      },
      showingCount: "{total}件中{filtered}件を表示",
      actions: {
        print: "印刷",
        exportCsv: "CSV出力",
      },
      dateUnknown: "日付不明",
      uploadedDateDetailTemplate: "アップロード日 {date}",
      empty:
        "このフィルターに一致するイベントはありません。新しいドキュメントの処理が完了次第、Polarisがエントリーを追加します。",
      group: {
        unscheduled: "日付未定",
      },
      event: {
        sourceLinked: "参照ドキュメント",
      },
      csv: {
        headers: {
          date: "日付",
          type: "種類",
          title: "タイトル",
          description: "詳細",
          documentId: "ドキュメントID",
          status: "ステータス",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "初回相談",
          description: "症状と病歴について話し合う最初の面談",
        },
        bloodWorkResults: {
          title: "血液検査結果",
          description: "全血球計算と代謝パネルの検査を実施",
        },
        mriScan: {
          title: "MRI検査",
          description: "関節損傷を評価するためにMRIを実施",
        },
        treatmentPlanStarted: {
          title: "治療計画開始",
          description: "理学療法と投薬計画を開始",
        },
        progressReview: {
          title: "経過確認",
          description: "治療経過を確認するための月次チェック",
        },
        biomarkerUpdate: {
          title: "バイオマーカー更新",
          description: "炎症マーカーが改善傾向",
        },
        medicalDocumentUpload: {
          title: "医療文書のアップロード",
          description: "専門医紹介状レポートをアップロード",
        },
        medicationInteractionAlert: {
          title: "警告: 薬物相互作用",
          description: "現在の薬の間で潜在的な相互作用を検出",
        },
        followUpAppointment: {
          title: "フォローアップ予約",
          description: "かかりつけ医との四半期レビュー",
        },
        newPrescription: {
          title: "新しい処方",
          description: "更新された薬の処方",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "患者自己報告",
        cardDescription: "患者が報告した症状、気分、体験を確認します。",
        viewOnlyTitle: "閲覧のみ",
        viewOnlyDescription:
          "この患者の自己報告に対する読み取り専用アクセスです。新しいエントリーは追加できません。",
        filterLabel: "カテゴリ:",
        filterPlaceholder: "カテゴリで絞り込み",
        filterAll: "すべてのカテゴリ",
        countTemplate: "{count} 件のレポート{s}が見つかりました",
        fallbackTitle: "自己報告",
        severityLabel: "重症度 {value}",
      },
      breadcrumb: "体調メモ",
      pageTitle: "体調メモ",
      pageDescription:
        "日々の体調や気分の変化を記録し、介護チームと共有できます。",
      safetyNotice:
        "このメモはPolarisや医療チームが常時監視しているものではありません。緊急時には使用しないでください。症状が緊急の可能性がある場合は、直ちに地域の救急サービスまたは腫瘍科の当直チームへ連絡してください。",
      assistantSummary: {
        empty:
          "まだ体調メモはありません。短いメモを追加すると、アシスタントが傾向を把握しやすくなります。",
        severityLabelTemplate: "（{severity}）",
        symptomLabelTemplate: "：{symptom}",
        dateLabelTemplate: "（{date}）",
        summaryOneTemplate:
          "最新：{category}{severityLabel}{symptomLabel}{dateLabel}。合計 1 件のメモがあります。",
        summaryManyTemplate:
          "最新：{category}{severityLabel}{symptomLabel}{dateLabel}。合計 {count} 件のメモがあります。",
      },
      filter: {
        label: "フィルター",
        placeholder: "カテゴリで絞り込み",
        all: "すべて",
      },
      empty:
        "このフィルターに一致する体調メモはありません。新しいメモを追加して、アシスタントに最新情報を共有しましょう。",
      list: {
        symptom: "症状: {value}",
        severity: "程度: {value}",
      },
      dialog: {
        trigger: "メモを追加",
        title: "体調を記録",
        description:
          "個人の記録として健康メモを保存します。これはPolarisやケアチームによって常時監視されているものではありません。",
        urgent: {
          title: "今すぐ緊急の支援を受ける",
          acknowledge: "理解しました",
        },
        form: {
          categoryLabel: "カテゴリ",
          categoryPlaceholder: "例: 症状、気分",
          categorySuggestionsLabel: "おすすめ",
          categorySuggestions: {
            symptom: "症状",
            mood: "気分",
            medication: "薬",
            treatment: "治療",
            sleep: "睡眠",
            energy: "エネルギー",
          },
          recordedLabel: "日時",
          symptomLabel: "症状（任意）",
          symptomPlaceholder: "具体的な症状を入力",
          severityLabel: "程度",
          severityPlaceholder: "選択してください",
          severityOptions: {
            none: "なし",
            mild: "軽度",
            moderate: "中等度",
            severe: "重度",
            critical: "極めて重度",
          },
          notesLabel: "メモ",
          notesPlaceholder:
            "気になったこと、伝えたいことなどを自由に入力してください。",
          saveButton: "保存",
          saving: "保存中…",
          cancel: "キャンセル",
        },
        dictation: {
          start: "マイクを使用",
          startAria: "マイクを使ってセルフレポートを音声入力",
          disclosureTitle: "マイクへのアクセス前に",
          disclosureDescription:
            "続行すると、停止するかこのページを離れるまで、ライブ文字起こしのためにマイク音声が Google にストリーミングされます。Polaris は音声録音を保存しません。セルフレポートを確認して保存するまで、健康記録には何も追加されません。",
          disclosureContinue: "マイクを使用して続行",
          disclosureCancel: "今はしない",
          stop: "停止",
          cancel: "音声入力をキャンセル",
          listening:
            "聞き取り中... 自然に話し、終わったら停止して確認してください。",
          useTranscript: "文字起こしを使用",
          drafting: "下書きを作成中...",
          generated: "音声から生成しました。保存前に確認してください。",
          safetyReminder:
            "このメモには緊急性のある症状が含まれています。緊急の可能性がある場合は救急サービスまたはケアチームに連絡してください。",
          draftError:
            "音声を自動で構造化できませんでした。文字起こしを確認用にメモへ入力しました。",
          apiErrors: {
            patientOnlyDraft:
              "自己レポートの下書きを作成できるのは患者本人のみです。",
            patientOnlyVoice: "音声入力を使用できるのは患者本人のみです。",
            methodNotAllowed: "許可されていないメソッドです。",
            transcriptRequired: "文字起こしが必要です。",
            draftUnavailable: "音声下書きが設定されていません。",
            voiceUnavailable: "音声入力が設定されていません。",
            tokenUnavailable: "音声入力トークンが発行されませんでした。",
          },
          errors: {
            "microphone-unavailable":
              "マイクへのアクセスがブロックされたか、利用できません。メモは入力できます。",
            "token-unavailable":
              "音声入力は現在利用できません。メモは入力できます。",
            "connection-failed":
              "音声入力の接続が切れました。再試行するか、メモを入力してください。",
            "not-supported":
              "このブラウザーはマイクによる音声入力に対応していません。メモは入力できます。",
          },
        },
      },
      toasts: {
        saved: "保存しました。",
        saveError: "保存できませんでした。もう一度お試しください。",
        invalid: "入力内容を確認してください。",
      },
    },
    trials: {
      breadcrumb: "臨床試験",
      pageTitle: "臨床試験の探索",
      resultsExperience: {
        patientContextTemplate: "{patient} の結果",
        eyebrow: "臨床試験結果",
        title: "臨床試験候補",
        conditionTitleTemplate: "{condition}の臨床試験候補",
        snapshotTemplate: "患者スナップショット {id} · {date}",
        noCompletedSnapshot: "完了した患者スナップショットはまだありません",
        reassess: "臨床試験候補を再評価",
        refreshTrialResults: "治験結果を更新",
        runCurrentAssessment: "最新の評価を実行",
        runAssessment: "臨床試験候補を検索",
        execution: {
          ...trialProgressCopy["ja"],
          waiting: "待機中",
          running: "実行中",
          retrying: "再試行中",
          complete: "完了",
          needsAttention: "要対応",
          attemptTemplate: "試行 {attempt}",
          priorSnapshotTemplate:
            "以下の完了した結果は、新しい記録の評価中に{date}時点の以前の患者スナップショットを使用しています。",
          failedWithPrior:
            "最新の実行を完了できませんでした。前回の有効な結果は引き続き利用可能です。",
          failedWithoutPrior:
            "この実行を完了できなかったため、臨床試験候補を表示できません。再度お試しいただけます。",
        },
        legacyWarning:
          "過去のレガシー評価です。この結果は現在の評価と比較できません。",
        filters: {
          regionLabel: "臨床試験候補を絞り込む",
          search: "タイトルまたはNCT識別子で検索",
          recruitment: "募集状況",
          country: "国または実施場所",
          phase: "試験フェーズ",
          criterionState: "基準の状態",
          all: "すべて",
          allCriterionStates: "すべての基準状態",
          noKnownConflicts: "既知の不適合なし",
          unresolved: "未解決の基準",
          verifiedConflicts: "確認済みの不適合",
          countTemplate:
            "{total}件中{filtered}件の臨床試験候補 · {shortlisted}件を候補リストに追加済み",
          reset: "フィルターをリセット",
          empty: "適用中のフィルターに一致する臨床試験候補はありません。",
          noCandidates:
            "この評価は完了しましたが、保持された臨床試験候補はありませんでした。",
          noResults: "完了した臨床試験候補の結果はまだありません。",
        },
        exports: {
          label: "結果のエクスポート",
          print: "印刷",
          pdf: "PDF",
          csv: "CSV",
          email: "候補リストをメールで送信",
          copyShortlist: "候補リストをコピー ({count})",
          copied: "候補リストを安全にコピーしました。",
          copyFailed: "候補リストをコピーできませんでした。",
        },
        threeAnswer: {
          portfolioHeading: "優先レビュー候補",
          portfolioDescription:
            "実行可能で、意味のある違いを持つ選択肢を絞り込み、優先的に確認できるようにしたものです。",
          completeHeading: "保持された候補の全一覧",
          whyHeading: "適合する可能性がある理由",
          outlookHeading: "スクリーニングの見通し",
          siteHeading: "最寄りの募集中の実施施設",
          confirmationHeading: "確認が必要な項目",
          reviewDetails: "スクリーニングの詳細を確認",
          noConfirmation:
            "このポリシーでは、重要な確認事項は記録されていません。",
          straightLine: "直線距離",
          siteUnavailable: "信頼できる距離情報はありません",
          sourceUpdated: "レジストリ情報源の更新日",
          locationPrecision: "位置情報の精度",
          remoteParticipation: "遠隔参加",
          orderingHeading: "この順序になった理由",
          candidateLabelTemplate: "順位 {rank}：{title}（{identifier}）",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "すべてのスクリーニング見通し",
          strongApparentFit: "見かけ上の適合度が高い",
          possibleFit: "適合する可能性あり—確認が必要",
          knownConflict: "既知の不一致",
          maximumDistance: "実施施設までの最大距離（km）",
          freshness: "レジストリの鮮度",
          allFreshness: "すべての鮮度状態",
          loadFailed:
            "候補ページを読み込めませんでした。候補リストを変更せずに再試行してください。",
          loading: "候補を読み込んでいます…",
          loadMore: "さらに読み込む",
          englishFallbackNotice:
            "3つの主要回答と自動レビューのラベルはステージング評価用に機械翻訳されており、臨床翻訳の専門家によるレビューはまだ行われていません。",
        },
        rankedTitle: "順位付けされた臨床試験候補",
        rankTemplate: "ランク {rank}",
        score: {
          label: "関連性スコア",
          valueTemplate: "関連性スコア {score}/100",
          unavailable: "この評価形式では利用できません",
          explanation:
            "ヒューリスティックな順序付け値であり、適格性の確率ではありません。",
        },
        metadata: {
          recruitmentUnavailable: "募集状況の報告なし",
          phaseUnavailable: "フェーズの報告なし",
          locationUnavailable: "実施場所の報告なし",
          reviewTierTemplate: "レビューティア: {tier}",
          freshnessTemplate: "レジストリの鮮度: {freshness}",
          registryVersionTemplate: "レジストリバージョン: {version}",
        },
        evidence: {
          why: "臨床医によるレビューが必要な理由",
          concern: "重要な懸念事項",
          confirmation: "確認が必要な項目",
          noConflict:
            "確認済みの不適合は記録されていませんが、適格性はまだ確認されていません。",
          noneRecorded:
            "記録はありません。これにより適格性が確定するわけではありません。",
          inclusion: "選択基準",
          exclusion: "除外基準",
          unspecified: "以前の基準（種別の記録なし）",
          inclusionCountsTemplate:
            "{met} 適合 · {notMet} 不適合 · {unknown} 要確認",
          exclusionCountsTemplate:
            "{met} 除外の可能性 · {notMet} 除外該当なし · {unknown} 要確認",
          unspecifiedCountsTemplate:
            "{met} 一致 · {notMet} 不一致 · {unknown} 要確認",
          inclusionNone:
            "この臨床試験候補について評価された選択基準はありません。",
          exclusionNone:
            "この臨床試験候補について評価された除外基準はありません。",
          inclusionKindUnavailable:
            "この過去の結果では、どの所見が選択基準であるかが記録されていませんでした。分類するには最新の評価を実行してください。",
          exclusionKindUnavailable:
            "この過去の結果では、どの所見が除外基準であるかが記録されていませんでした。分類するには最新の評価を実行してください。",
          unspecifiedNone:
            "この臨床試験候補について評価された以前の基準はありません。",
          inclusionMet: "適合",
          inclusionNotMet: "不適合",
          exclusionMet: "除外の可能性あり",
          exclusionNotMet: "除外該当なし",
          needsReview: "要確認",
          reviewAllTemplate: "{kind}に関するすべての所見を確認 ({count})",
          met: "適合",
          notMet: "不適合",
          unknown: "不明",
          missingTemplate: "不足: {items}",
          exclusionConcern:
            "重要な懸念事項: この除外基準に該当している可能性があり、有資格者による確認が必要です。",
          inclusionConcern:
            "重要な懸念事項: この選択基準を満たしていない可能性があり、有資格者による確認が必要です。",
          exclusionConcernSummaryOne:
            "1件の除外基準に該当する可能性があります。詳細については試験チームと確認してください。",
          exclusionConcernSummaryMany:
            "{count}件の除外基準に該当する可能性があります。治験チームと詳細を確認してください。",
          inclusionConcernSummaryOne:
            "必須の選択基準のうち1件を満たしていない可能性があります。治験チームと詳細を確認してください。",
          inclusionConcernSummaryMany:
            "必須の選択基準のうち{count}件を満たしていない可能性があります。治験チームと詳細を確認してください。",
          exactCriterionTemplate: "レジストリの正確な基準 · {criterion}",
          noPatientEvidence:
            "患者エビデンス：この所見に関する記録はありません。",
          patientEvidenceTemplate:
            "患者エビデンス：{value} · {verification} · {date}",
          restrictedEvidence:
            "患者エビデンス：この対象者には閲覧が制限されています。",
        },
        shortlist: "ショートリスト",
        details: {
          open: "試験およびロジスティクスの詳細",
          close: "試験の詳細を閉じる",
          description: "試験の説明",
          descriptionUnavailable:
            "この評価には試験の説明が記録されていません。",
          sponsor: "スポンサー",
          sponsorUnavailable: "報告なし",
          travel: "移動・交通情報",
          travelUnavailable: "移動距離およびリモート参加は報告されていません。",
          interventions: "介入",
          sites: "実施施設と連絡先",
          registry: "レジストリメタデータ",
          contactFallback: "レジストリ連絡先",
        },
        latestAssessmentCard: {
          title: "治験候補評価",
          description:
            "審査ティア、基準の所見、不明点、不一致、実施施設、連絡先、ディスカッションのエクスポートなどを含む、最新のエビデンスに基づく評価を開きます。スクリーニング支援のみを目的としており、適格性の判定ではありません。",
          action: "最新の評価を開く",
        },
      },
      assessmentPdf: {
        title: "治験候補評価",
        lifecycle: "ライフサイクル:",
        snapshotDate: "患者スナップショットの日付:",
        coverage: "ソースのカバレッジ",
        retainedFailures: "保持済み; 不適合:",
        candidates: "候補",
        relevanceScore: "関連性スコア:",
        scoreUnavailable: "この評価フォーマットでは利用できません",
        scoreTemplate:
          "{score}/100（ヒューリスティック評価であり、適格性の確率ではありません）",
        freshness: "最新性:",
        source: "情報源:",
        unknowns: "不明事項:",
        conflicts: "確認済みの矛盾点:",
        criteria: "基準のエビデンスと出所:",
        interventions: "介入内容:",
        sites: "実施施設:",
        history: "臨床医のレビュー履歴",
        noDispositions: "レビュー判定は記録されていません。",
        rank: "順位",
        whyRelevant: "この治験が関連している可能性がある理由:",
        correctionProposed:
          "修正が提案されました。不変の機械判定結果は変更されていません。",
        noneRecorded: "記録なし",
        noneReported: "報告なし",
        cityUnavailable: "市区町村情報なし",
        regionUnavailable: "地域/都道府県情報なし",
        countryUnavailable: "国情報なし",
        unavailable: "利用不可",
        roleUnavailable: "役割情報なし",
        nameUnavailable: "氏名情報なし",
        detailsUnavailable: "詳細情報なし",
        retrieved: "取得済み",
        checked: "確認済み",
        notIndependentlyChecked: "個別の確認は未実施",
        screeningNotice:
          "Polaris はスクリーニングおよび検討を支援するものです。適格性、登録、施設の受け入れ状況、または世界全体の完全な網羅を確定するものではありません。登録の可否は、責任ある治験実施施設および有資格の医療チームが確認する必要があります。",
        legacyNotice:
          "過去のレガシー評価です。現在の評価と比較することはできず、再評価や現在のスクリーニング結果として使用することはできません。",
      },
      mobileSummary: {
        text: "診断と病歴に対するヒューリスティックな関連性に基づいて、現在の臨床試験を順位付けします。",
        nextStep: "マッチングを開始",
      },
      pageDescriptionTemplate:
        "診断や病歴への関連性に基づいて順位付けされた臨床試験を探索できます。これをもとに候補リストを作成し、担当医と相談しましょう。",
      printHeader: {
        title: "Polaris 臨床試験エクスポート",
        subtitle: "選定された臨床試験候補リスト",
      },
      matching: {
        title: "治験マッチングエンジン",
        statusLabels: {
          pending: "保留中",
          queued: "待機中",
          processing: "処理中",
          completed: "完了",
          failed: "失敗",
          idle: "マッチングは未開始",
        },
        descriptions: {
          recently: "最近",
          completed: "前回のマッチングは{time}に完了しました。",
          failed: "前回の試行（{time}）は失敗しました。",
          failedWithError: "前回の試行（{time}）は失敗しました: {error}",
          processing:
            "マッチングを実行しています。完了まで数分かかる場合があります。",
          queued:
            "最新のマッチング要求がキューで処理されるのを待機しています。",
          idle: "治験マッチングを実行して、推奨候補を作成しましょう。",
        },
        progressPhases: {
          waiting: "マッチング依頼を準備しています…",
          searching: "関連する試験をClinicalTrials.govで検索しています…",
          analyzing:
            "{count}件の試験をあなたのプロフィールと照合して分析しています…",
          saving: "結果を確定しています…",
          done: "マッチングが完了しました。",
          error: "マッチング中にエラーが発生しました。",
        },
        matches: {
          singular: "最新の実行で{count}件の試験を保存しました。",
          plural: "最新の実行で{count}件の試験を保存しました。",
          none: "まだ保存された試験はありません。",
        },
        updatedLabel: "更新: {time}",
        assessment: {
          label: "評価の深さ",
          descriptionTemplate:
            "上位 {limit} 件の試験（最大 {max} 件）を重点的に確認します。{hint}",
          selectAria: "評価の深さセレクター",
          placeholder: "深さを選択",
          optionTemplate: "上位 {count} 件の試験",
          hints: {
            fastest: "最速の実行（約15秒）。",
            balanced: "バランスの取れた深さ（約30〜45秒）。",
            deeper: "より詳しいレビュー（約1分）。",
            thorough: "徹底的なレビュー（約2分以上）。",
          },
        },
        buttons: {
          running: "マッチングを実行中…",
          rerun: "マッチングを再実行",
          start: "マッチングを開始",
        },
        advancedSearch: {
          toggleSimple: "シンプル",
          toggleAdvanced: "詳細",
          title: "詳細検索",
          fields: {
            conditionLabel: "病名",
            conditionPlaceholder: "例: 転移性メラノーマ",
            locationLabel: "場所",
            locationPlaceholder: "市/州/国",
            biomarkersLabel: "バイオマーカー",
            biomarkersPlaceholder: "例: PD-L1陽性、TMB高値、MSI-H",
            mutationsLabel: "遺伝子変異",
            mutationsPlaceholder: "例: KRAS G12C、BRAF V600E",
            keywordsLabel: "キーワード",
            keywordsPlaceholder: "追加の用語、同義語、病期情報…",
            commaSeparatedHint: "カンマ区切り",
          },
          therapyFocus: {
            label: "治療タイプ",
            placeholder: "自動",
            autoRecommended: "自動（推奨）",
            targeted: "標的療法",
            immunotherapy: "免疫療法",
            cell: "細胞療法",
          },
          strictLocation: {
            ariaLabel: "場所を厳密に",
            label: "場所の厳密な一致",
          },
        },
        progressLabel: "マッチングの進捗",
        paymentRequiredToast:
          "治験マッチングや評価を実行するには、クレジットを追加してください。",
      },
      actions: {
        shareSummaryError:
          "サマリーを作成するには、少なくとも1つの試験を選択してください。",
        shareSummaryMismatch:
          "選択された試験は利用できなくなりました。更新してもう一度お試しください。",
        shareSummaryBuildError:
          "サマリーを作成できませんでした。もう一度お試しください。",
        insufficientData:
          "治験マッチングを実行するには、少なくとも1つの文書または自己報告が必要です。",
        cloudflareError: "Cloudflare環境が利用できません。",
        startMatchingError:
          "治験マッチングを開始できませんでした。もう一度お試しください。",
        currentAssessmentUnavailable:
          "現在の評価は一時的に利用できません。後でもう一度お試しください。",
        trialIdRequired: "治験IDが必要です",
        nctIdRequired: "NCT IDが必要です",
        trialNotFound: "治験が見つかりません",
        assessError: "治験を評価できませんでした。もう一度お試しください。",
        unsupportedAction: "サポートされていない操作です。",
      },
      shareSummary: {
        titleTemplate: "{name} の臨床試験候補リスト",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "ヒューリスティック関連度スコア {score}/100",
        statusTemplate: "ステータス: {status}.",
        locationTemplate: "場所: {location}.",
        sponsorTemplate: "スポンサー: {sponsor}.",
        matchedTemplate: "順位付けに使用したプロフィール情報: {criteria}.",
        missingTemplate: "不明または不足している基準: {items}.",
        footer:
          "Polarisはヒューリスティックで試験を順位付けします。スコアは適格性の確率ではありません。試験実施施設と担当医が全基準を確認して適格性を確定する必要があります。",
      },
      toasts: {
        assessmentStarted: "評価を開始しました。結果はまもなく表示されます。",
        matchingStarted:
          "治験マッチングを開始しました。準備ができ次第、結果を更新します。",
      },
      payment: {
        creditsRequiredTitle: "クレジットが必要です",
        creditsRequiredDesc:
          "マッチングを実行するクレジットが不足しています。1回の分析に{credits}クレジットかかります。",
        availableCredits: "利用可能なクレジットは{count}クレジット{s}です",
        freeRunsLeft:
          "{runs}件の無料クレジット{s_runs}が残っています（{credits}件の無料トライアルクレジット{s}）",
        purchaseButton: "クレジットを購入",
      },
      empty: {
        title: "あなたに合う試験を探しています",
        description:
          "Polarisがあなたの診療記録を分析すると、あなたのプロフィールに合いそうな臨床試験がここに表示されます。",
        ctaLabel: "ドキュメントに戻る",
      },
      wizard: {
        eligibility: {
          title: "関連度を確認",
          description:
            "順位付けされた試験と、順位付けに使用されたプロフィール情報を確認します。",
        },
        filters: {
          title: "条件で絞り込む",
          description: "場所や試験フェーズなどの条件でリストを絞り込みます。",
        },
        share: {
          title: "サマリーを共有",
          description: "主治医や介護チームと共有できる要約を作成します。",
        },
      },
      hero: {
        title: "臨床試験探索ウィザード",
        descriptionTemplate:
          "{name}さん、これらの結果はPolarisの推奨とディープリサーチを組み合わせたものです。試験がこの順位になった理由や不明な基準を確認し、フィルターを適用してケアチーム向けのサマリーを作成してください。",
      },
      eligibility: {
        headerTitle: "関連度順の臨床試験",
        headerDescriptionTemplate:
          "Polarisは{total}件の試験を解析し、利用可能な健康プロフィール情報を用いて順位付けしました。",
        continueToFilters: "絞り込みに進む",
        labels: {
          location: "場所",
          score: "ヒューリスティック関連度スコア",
          matchedCriteria: "順位付けに使用したプロフィール情報",
          noCriteria: "プロフィール情報が記録されていません",
          nextSteps: "不明または不足している基準",
          nothingOutstanding:
            "不明な基準の記録はありませんが、適格性は未確認です",
          matchedOn: "{time}にマッチ",
        },
        infoTitle: "Polarisは試験参加資格を判定しません",
        infoDescription:
          "関連度スコアは、利用可能なプロフィール情報から試験を並べるためのヒューリスティックであり、適格性の確率ではありません。すべての選択・除外基準を確認したうえで、試験実施施設と担当医のみが適格性を確定できます。",
        badge: {
          recommendation: "Polarisの推奨",
          research: "リサーチ候補",
        },
        statusUnknown: "ステータス不明",
      },
      csvHeaders: {
        nctId: "NCT ID",
        title: "タイトル",
        phase: "フェーズ",
        location: "場所",
        decision: "モデル生成ラベル",
        rationale: "理由",
        score: "ヒューリスティック関連度スコア（/100）",
      },
      filterBar: {
        country: "国",
        decision: "判断",
        phase: "フェーズ",
        exportSelected: "エクスポート（{count}）",
        exportCsv: "CSVをエクスポート",
        exportPdf: "PDFをエクスポート",
        copySelected: "選択をコピー（{count}）",
        preparing: "準備中…",
        showingTemplate: "{count}件の治験",
        all: "すべて",
      },
      grouping: {
        targeted: "標的療法",
        immunotherapy: "免疫療法",
        cell: "細胞療法",
        other: "その他の治験",
        trialCount: "{count}件の臨床試験{s}",
      },
      card: {
        selectAria: "{title}を選択",
        nctPrefix: "NCT",
        score: "ヒューリスティック関連度 {score}/100",
        recruiting: "募集中",
        analysis: "この試験がこの順位になった理由",
        assessNow: "今すぐ評価",
        assessing: "評価中…",
        matchedCriteria: "考慮されたプロフィール情報",
        missingInfo: "不明または不足している基準",
        moreTemplate: "他 +{count} 件",
      },
      filters: {
        headerTitle: "条件で絞り込み・候補リスト作成",
        subtextTemplate:
          "{total}件中{shown}件を表示中。共有サマリーに入れたい試験を選択してください。",
        recruitingFocus: "{count}件の募集中の治験を優先表示しています。",
        recruitingDisabled:
          "募集終了の治験も含め、すべてのステータスを表示しています。",
        actions: {
          selectAllFiltered: "表示中の試験をすべて選択",
          clearSelection: "選択をクリア",
          continueToShare: "サマリー作成へ進む",
        },
        groups: {
          location: "場所",
          decision: "判定",
          status: "ステータス",
          all: "すべて",
          recruiting: "募集中",
          statusHint:
            "「募集中」フィルターは、参加者を受け付けている治験を優先して表示します。",
        },
        card: {
          sourceRecommendation: "推奨",
          sourceResearch: "リサーチ",
          statusUnknown: "ステータス不明",
          phasePrefix: "第{phase}相",
          remote: "遠隔参加可",
          scoreLabel: "ヒューリスティック関連度 {score}/100",
          lastAssessed: "最終評価: {time}",
          origin: "ソース: {origin}",
          includeInSummary: "サマリーに含める",
          selected: "選択済み",
          addToSummary: "サマリーに追加",
        },
        empty:
          "現在の条件に一致する試験はありません。条件を少し広げてみてください。",
      },
      share: {
        headerTitle: "共有用サマリー",
        headerDescription:
          "強調したい試験を選び、介護チームや医師と共有しやすい要約を生成します。",
        actions: {
          back: "戻る",
          preparing: "準備中…",
          copySummary: "サマリーをコピー（{count}件）",
        },
        info: {
          title: "サマリーを共有する理由",
          description:
            "このサマリーには、臨床試験のハイライト、ヒューリスティック関連度スコア、不明な基準、ケアチームでの検討に必要な重要事項がまとめられています。また、Polaris AIアシスタントに入力して質問の準備に役立てることもできます。",
          openAssistant: "AIアシスタントワークスペースを開く",
        },
        selectedTrials: "選択した試験",
        adjustFilters:
          "サマリーに含められる試験を確認するには、絞り込み条件を調整してください。",
        summaryPreview: "サマリーのプレビュー",
        readyBadge: "共有の準備完了",
        placeholder:
          "試験を選択し「サマリーをコピー」を押すと、共有用の要約が生成されます。",
        toasts: {
          copied: "サマリーをクリップボードにコピーしました。",
          readyTitle: "サマリーの準備ができました",
          readyDescription: "下のプレビューから手動でコピーできます。",
          selectAtLeastOne: "少なくとも1件の試験を選択してください。",
        },
      },
      detailModal: {
        title: "試験の詳細",
        viewOnCtGov: "ClinicalTrials.govで見る",
        close: "閉じる",
        sections: {
          overview: "概要",
          eligibility: "関連度の確認",
          criteria: "考慮されたプロフィール情報",
          missingInfo: "不明または不足している基準",
          whyFit: "この試験がこの順位になった理由",
          doubleCheck: "確認すべき適格性基準",
          participation: "参加の基本",
          nextSteps: "次のステップ",
        },
        labels: {
          nctId: "NCT ID",
          title: "タイトル",
          status: "ステータス",
          phase: "フェーズ",
          location: "場所",
          sponsor: "スポンサー",
          decision: "モデル生成ラベル",
          rationale: "理由",
          matchLevel: "ヒューリスティック関連度",
          score: "ヒューリスティック関連度スコア",
          scoreValueTemplate: "{score}/100",
          matchedOn: "マッチ日時",
          source: "情報源",
          origin: "照合方法",
          none: "なし",
          notSpecified: "記載なし",
          matchedCriteria: "考慮されたプロフィール情報",
          therapyFocus: "治療タイプ",
          therapyFocusUnknown: "治療タイプ不明",
          needsClarification: "不明または不足している基準",
          matchStrength: "ヒューリスティック関連度スコア",
          matchedUnknown: "一致時刻不明",
          criteriaMet: "満たす",
          criteriaNotMet: "満たさない",
          criteriaUnclear: "不明",
          registryUpdated: "レジストリ更新日: {date}",
          scoreBreakdown: "スコア内訳",
        },
        summary: {
          title: "サマリー",
          description: "介護チームや医師と共有したい重要ポイントです。",
        },
        buttons: {
          rerun: "再評価を実行",
          assessing: "評価中…",
        },
        notes: {
          safety:
            "Polarisは試験参加資格（適格性）を判定しません。関連度スコアは適格性の確率ではなく、すべての基準に照らした適格性および実施手順の確認は、試験実施施設と担当医が行う必要があります。",
          focus:
            "標的療法・免疫療法・細胞療法の治験を優先表示しています。新しい記録やバイオマーカーがあれば再実行してください。",
        },
        fallbacks: {
          rationale:
            "Polarisが利用可能なプロフィール情報を確認した後、関連度の根拠がここに表示されます。",
          noMissing:
            "不明または不足している基準は記録されていません。これはすべての基準を満たしていることを意味するものではありません。試験実施施設と担当医がすべての選択・除外基準を確認する必要があります。",
        },
        therapyFocus: {
          targeted: "標的療法フォーカス",
          immunotherapy: "免疫療法フォーカス",
          cell: "細胞療法フォーカス",
        },
      },
    },
    deepSearch: {
      breadcrumb: "ディープサーチ",
      pageTitle: "ディープサーチ",
      mobileSummary: {
        text: "医学文献を検索し、健康記録に基づいたエビデンス付きの要約を取得します。",
        nextStep: "新しいリサーチを開始",
      },
      pageDescription:
        "医学研究を検索し、ご質問や記録に基づいた出典付きの要約を取得できます。医療チームと相談するための引用文献が必要な場合にご活用ください。",
      reportModal: {
        userQuestionLabel: "ユーザーの質問",
        reportTitle: "Polaris ディープサーチレポート",
        reportSubtitle: "引用付き詳細文献検索",
        clinicalQuestionTitle: "臨床的質問",
      },
      newSearch: {
        label: "何を調査しますか？",
        title: "新しいディープサーチを始める",
        description:
          "気になっている臨床上の疑問や判断ポイントを入力してください。",
        placeholder:
          "例：CDK4/6 進行後の転移性 ER+/HER2- 乳がんに対する分子標的治療と併用戦略を検討。",
        button: "ディープサーチを開始",
        buttonLoading: "ディープサーチを開始中…",
        helper:
          "AIとGoogle検索を組み合わせた3ラウンドのディープサーチを実行します。まず広く調べ、次に有望な手がかりを深掘りし、最後に症例や臨床試験で検証します。",
        suggestionsLabel: "ヒントが必要ですか？",
        suggestions: [
          "私の癌の種類とステージにおける最新の治療選択肢は何ですか？",
          "現在の治療の代替案について、副作用と効果を比較してください。",
          "私のバイオマーカーの結果は、治療選択肢にとって何を意味しますか？",
          "私の状態に対して利用可能な免疫療法の選択肢を探してください。",
        ],
        placeholderTitle: "最初のディープサーチを開始",
        placeholderDescription:
          "調査したい内容を教えてください。AIとGoogle検索を使用して3ラウンドのワークフローを実行します。",
        badges: {
          geminiWithSearch: "AI + Google検索",
          rounds: "ラウンド: 3",
          references: "参考: インライン引用 + 精選ソース",
        },
        toastSuccess:
          "ディープサーチをキューに追加しました。完了次第お知らせします。",
        toastError:
          "ディープサーチを開始できませんでした。もう一度お試しください。",
        paymentRequiredToast:
          "ディープサーチを開始するには、クレジットを追加してください。",
      },
      previousSearches: {
        title: "過去の検索",
        description:
          "レポートを選択して、結果の全文・ラウンド別の内訳・参考文献を表示します。",
        empty: "まだ検索がありません。まずはディープサーチを開始してください。",
        filterPlaceholder: "診断、バイオマーカー、または治療法でフィルタリング",
        clearFilter: "クリア",
        noMatches: "条件に一致する検索はありません。",
        placeholderTitle: "レポートを選択して結果を表示",
        placeholderDescription:
          "左側のパネルを使用してレポートを再度開くか、新しいクエリを作成してください。",
        viewLatest: "最新のレポートを表示",
      },
      errors: {
        queryTooShort: "調査したい内容を教えてください（8文字以上）。",
        insufficientData:
          "ディープサーチを実行するには、少なくとも1つのドキュメントまたは自己報告が必要です。",
        unknownAction: "不明なアクション",
        roundSummaryFallback: "このラウンドの要約を生成できません。",
      },
      apiErrors: {
        reportIdRequired: "レポートIDが必要です",
        patientIdRequired: "患者IDが必要です",
        reportNotFound: "レポートが見つかりません",
      },
      credits: {
        title: "クレジットが必要です",
        description:
          "ディープサーチを実行するのに十分なクレジットがありません。各分析には {credits} クレジットが必要です。",
        available: "{count}クレジット{s}利用可能",
        freeTrial:
          "{runs}件の無料クレジット{s_runs}が残っています（{credits}件の無料トライアルクレジット{s_credits}）",
        purchase: "クレジットを購入",
      },
      reportViewer: {
        disclaimer:
          "ディープサーチは自動で3つのリサーチラウンドを実行します。結果は医療上の助言に代わるものではありません。参考情報としてご利用ください。",
        tabs: {
          answer: "回答",
          sources: "出典",
          details: "詳細",
        },
        actions: {
          copy: "コピー",
          print: "印刷",
        },
        toasts: {
          copied: "レポートをクリップボードにコピーしました。",
          copyFailed: "レポートをコピーできませんでした。",
        },
        helpers: {
          queued: "ディープサーチはキューに入り、まもなく開始します…",
          processing: "ソースを調査・分析しています。数分かかる場合があります…",
          failed: "検索中に問題が発生しました。もう一度お試しください。",
          groundingUnavailable:
            "複数回試行しましたが、調査ソースを検証できませんでした。クレジットは使用されていません。新しい検索を開始して再試行してください。",
          evidenceValidationFailed:
            "複数回試行しましたが、調査エビデンスを安全に検証できませんでした。クレジットは使用されていません。新しい検索を開始して再試行してください。",
        },
        emptyTitle: "ディープサーチレポート",
        emptyDescription: "過去の検索を選択すると結果を表示します。",
        emptyHelper:
          "インライン引用付きのカスタムレポートを生成するには、新しいディープサーチを開始してください。",
        headerTitle: "AIディープサーチ",
        answer: {
          keySourcesTitle: "主要な出典",
          keySourcesDescription: "この要約を支えるいくつかの出典です。",
          viewAllSources: "すべての出典を表示",
        },
        status: {
          completed: "完了",
          failed: "失敗",
          researching: "調査中",
          queued: "キュー待機中",
          round1: "ラウンド1: 全体スキャン（広範囲）",
          round2: "ラウンド2: 深掘り",
          round3: "ラウンド3: 検証",
          generating: "最終レポートを生成中…",
        },
        progressLabel: "ラウンド進捗",
        patientContext: {
          title: "患者情報",
          description:
            "リサーチに使われたスナップショットとバイオマーカーの概要です。",
          contextTitle: "コンテキストスナップショット",
          contextEmpty: "スナップショットはありません。",
          biomarkerTitle: "バイオマーカー概要",
          biomarkerEmpty: "バイオマーカーのデータはありません。",
        },
        rounds: {
          title: "リサーチラウンド",
          description:
            "各ラウンドは前の結果をもとに、より確かなエビデンスへと深めていきます。",
          awaitingFirst: "最初のラウンド結果を待機中…",
          queuedTemplate: "残り{count}ラウンドが待機中です。",
          badgeTemplate: "ラウンド{n}",
          inProgress: "進行中",
          toggleDetails: "ラウンド詳細を切り替え",
          queryPrefix: "クエリ：",
          keyFindings: "主な所見",
          recommendationsTitle: "推奨される次のステップ",
        },
        details: {
          technicalTitle: "技術的な詳細",
          technicalDescription:
            "各リサーチラウンドの生の出力（長くなる場合があります）。",
          showTechnicalDetails: "技術的な詳細を表示",
          hideTechnicalDetails: "技術的な詳細を非表示",
        },
        mainReport: {
          title: "メインレポート",
          description: "",
          pending: "すべてのラウンドが完了すると最終レポートが表示されます。",
        },
        references: {
          title: "参考文献",
          description: "インライン引用は以下の出典リストに対応します。",
        },
      },
      reportCard: {
        status: {
          queued: "キュー中",
          processing: "処理中",
          completed: "完了",
          failed: "失敗",
        },
        inProgress: "進行中",
        citationsLabel: "件の引用",
        readyLabel: "レポートの準備完了",
        roundProgressTemplate: "ラウンド進捗 {done}/{total}",
      },
      citations: {
        empty: "少なくとも1ラウンド完了すると引用が表示されます。",
        viewSource: "ソースを見る",
        publishedPrefix: "発行: ",
        accessedPrefix: "アクセス日: ",
      },
    },
    molecularTumorBoard: {
      result: mtbResultCopy,
      breadcrumb: "ゲノムレポートの理解",
      pageTitle: "ゲノムレポートの理解",
      mobileSummary: {
        text: "次回の診察の準備に役立つよう、病理報告書とゲノム報告書のより分かりやすい要約を入手してください。",
        nextStep: "レポートを作成",
      },
      title: "ゲノムレポートの理解",
      description:
        "病理レポートとゲノムレポートの要点を、より分かりやすく整理します。結果を確認するときや、ケアチームへの質問を準備するときにご利用ください。",
      printHeader: {
        title: "Polaris 分子腫瘍ボードレポート",
        subtitle: "病理とゲノムのプレシジョン腫瘍学的解釈",
      },
      actions: {
        generate: "レポートを生成",
        refresh: "ステータスを更新",
        openDocuments: "ドキュメントを開く",
        recheckSources: "レポートを再確認",
        creditCost: "1 レポートにつき {credits} クレジットを使用します。",
        copy: "レポートをコピー",
        retry: "生成を再試行",
        print: "レポートを印刷",
      },
      requirements: {
        pathology: "病理レポート",
        genomics: "遺伝子/変異レポート",
        found: "検出済み",
        missing: "未検出",
        updatedLabel: "更新済み",
        missingPathology:
          "病理レポートをアップロードしてください（または種類を「pathology」に設定してください）。",
        missingGenomics:
          "遺伝子/変異レポートをアップロードしてください（または種類を「genomic」「mutation」「NGS」に設定してください）。",
        hint: "ヒント: レポートをアップロードしているのに検出されない場合は、ドキュメントの詳細（ドキュメント → 操作 → 詳細を見る）を開き、タイトルまたは種類に「pathology」と「genomic」を含めてください。",
      },
      sections: {
        executive: "エグゼクティブ臨床サマリー",
        variants: "バリアント解析と生物学的意義",
        pathway: "パスウェイ解析",
        therapeutic: "治療への影響",
        immunotherapy: "免疫療法のアセスメント",
        cellTherapy: "細胞療法のアセスメント",
        hereditary: "遺伝性癌リスク",
        references: "参考文献",
        patientBottomLine: "患者向けの要点",
        caseFacts: "レポートで確認できた事実（事実のみ）",
        keyTakeaways: "重要ポイント（今いちばん大切なこと）",
        variantInterpretation: "変異ごとの解釈（各変化ごと）",
        trials: "臨床試験",
        nextSteps: "次のステップ＋医療チームへの質問",
        uncertainty: "不足情報／不確実性",
      },
      sectionsShort: {
        executive: "サマリー",
        variants: "バリアント",
        pathway: "パスウェイ",
        therapeutic: "治療",
        immunotherapy: "免疫療法",
        cellTherapy: "細胞療法",
        hereditary: "遺伝",
        references: "参考",
        patientBottomLine: "要点",
        caseFacts: "事実",
        keyTakeaways: "ポイント",
        variantInterpretation: "変異詳細",
        trials: "試験",
        nextSteps: "次のステップ",
        uncertainty: "不確実",
      },
      patientOverview: {
        backToOverview: "概要に戻る",
        disclaimerTitle: "重要",
        disclaimerDescription:
          "このレポートは情報提供を目的としており、不完全な場合があります。原本の報告書で詳細を確認し、ケアチームと相談してください。",
        summaryTitle: "平易な言葉で",
        summaryDescription: "病理およびゲノミクス報告書に基づく短い要約です。",
        summaryEmpty:
          "このレポートには短い要約セクションが見つかりませんでした。詳細を確認するには全レポートを開いてください。",
        factsTitle: "レポートで確認できた内容",
        factsDescription:
          "アップロードした病理／ゲノムテキストから直接抽出した所見です。",
        factsEmpty:
          "「事実のみ」セクションが見つかりませんでした。詳細は全レポートをご確認ください。",
        keyTakeawaysTitle: "今いちばん大切なこと",
        keyTakeawaysDescription: "次の診察で話し合うべき重要な所見です。",
        keyTakeawaysEmpty:
          "重要ポイントのセクションが見つかりませんでした。詳細は全レポートをご確認ください。",
        variantsTitle: "言及されている主な遺伝子変化",
        variantsDescription:
          "不自然に思える場合は、原本のゲノミクス報告書を参照してください（OCR には誤りが含まれることがあります）。",
        variantsEmpty:
          "遺伝子/バリアントの詳細な内訳を確認するには、全レポートを開いてください。",
        openVariantDetails: "遺伝子/バリアントの詳細を開く",
        nextStepsTitle: "次にすること",
        nextStepsDescription: "このレポートを安全に活用するためのヒントです。",
        nextSteps: [
          "次回の診察にこのレポートを持参する（またはサポートサークルと共有する）。",
          "今最も重要な遺伝子変化はどれか、また不確実なものがあるかを尋ねる。",
          "標的療法、免疫療法、臨床試験について、状況に当てはまりそうなものがあるかを尋ねる。",
          "自分や家族に遺伝カウンセリングが推奨されるかを尋ねる。",
        ],
        uncertaintyTitle: "不確実／不足している点",
        uncertaintyDescription: "解釈が変わり得る不足情報や曖昧さです。",
        uncertaintyEmpty:
          "不確実性のセクションが見つかりませんでした。詳細は全レポートをご確認ください。",
        openReferences: "参考文献を見る",
        openClinicalDetails: "全レポートを見る",
        questionsTitle: "質問",
        questionsDescription: "チームとの話し合いの参考にしてください。",
        questions: [
          "治療方針の決定に最も重要な所見はどれですか？",
          "報告書に基づく結果に不確実な点や不足はありますか？",
          "標的療法や試験について質問すべき所見はありますか？",
          "私の場合、免疫療法は効果が期待できますか？その理由は？",
          "遺伝性のがんリスクについて、遺伝カウンセリングを検討すべきですか？",
        ],
      },
      history: {
        title: "履歴",
        description: "これまでの腫瘍ボードレポートを再度開く。",
        empty: "腫瘍ボードのレポートはまだありません。",
        runLabel: "実行",
        reportReadyLabel: "レポート準備完了",
        runNumberTemplate: "実行 #{id}",
      },
      viewer: {
        title: "レポート",
        description: "最新の分子解析ステータスを取得するには更新してください。",
        documentsLabel: "ドキュメント",
        empty: "実行を選択してステータスと結果を表示してください。",
        emptyDescription:
          "履歴から実行を選択するか、新しい分析を開始してここで結果を確認してください。",
        runCreated: "作成日",
        deepResearchAgent: "AI 分子腫瘍ボード",
        processingHint:
          "分子解析を実行中です。少ししてから更新するとレポートを取得できます。",
        queuedHint:
          "キューに登録済みです。進捗を確認するには少し後に更新してください。",
        failedHint:
          "解析タスクが失敗しました。レポートを確認したあとで再実行できます。",
        emptyReportHint:
          "まだレポートがありません。完了しているか更新して確認してください。",
        references: {
          openSource: "ソースを開く",
          empty:
            "番号付き参考文献を自動的に解析できませんでした。参考文献の生の Markdown を下に表示しています。",
        },
      },
      status: {
        queued: "キュー済み",
        processing: "リサーチ中",
        completed: "完了",
        failed: "失敗",
      },
      errors: {
        unknown_intent: "不明な操作です。",
        missing_sources:
          "病理レポートとゲノム/変異レポートの両方をアップロードしてください。",
        task_id_required: "タスクIDが必要です。",
        payment_required:
          "レポートを生成するにはクレジットを追加してください。",
        unknown_error: "不明なエラーが発生しました。",
      },
      toasts: {
        started: "分子病理の解釈を開始しました。",
        refreshed: "ステータスを更新しました。",
        alreadyLatest: "最新のレポートは現在の入力内容と一致しています。",
        failed: "問題が発生しました。もう一度お試しください。",
        paymentRequired:
          "レポートを生成するにはクレジットを追加してください。この分析では {credits} クレジットを使用します。",
        copied: "レポートをクリップボードにコピーしました。",
      },
    },
    guidelines: {
      versionTemplate: "バージョン {version}",
      versionWithDateTemplate: "バージョン {version} ({date})",
      printHeader: {
        title: "Polaris ガイドライン分析レポート",
        subtitle: "NCCN準拠の治療ガイドライン適合性分析",
      },
      markdown: {
        executiveSummary: "エグゼクティブサマリー",
        diagnosis: "診断",
        oneLineSummary: "一行サマリー",
        tnmStaging: "TNMステージング",
        molecularProfile: "分子プロファイル",
        criticalDataGaps: "重要なデータの欠落",
        treatmentStrategy: "治療戦略",
        treatmentPaths: "治療パス",
        suggestedTimeline: "推奨されるタイムライン",
        clinicalTrialKeywords: "臨床試験キーワード",
        toxicitySafety: "毒性と安全性管理",
        sideEffectMatrix: "副作用マトリックス",
        prehabilitationPlan: "プレハビリテーション計画",
        holisticCare: "ホリスティックケア",
        nutritionStrategy: "栄養戦略",
        supplementInteractions: "サプリメントとの相互作用",
        psychosocial: "心理社会的サポート",
        labels: {
          tumor: "腫瘍 (T)",
          nodes: "リンパ節 (N)",
          metastasis: "転移 (M)",
          clinicalStage: "臨床病期",
          stageExplanation: "病期の説明",
          visualImplication: "画像診断上の意味",
          prognosticImplication: "予後への影響",
          urgency: "緊急度",
          mechanism: "メカニズム",
          protocol: "プロトコル",
          contraindications: "禁忌事項の警告",
          estimatedDuration: "推定期間",
          description: "説明",
          phase: "フェーズ",
          keywords: "キーワード",
          acute: "急性",
          cumulative: "累積的",
          longTerm: "長期的",
          timing: "タイミング",
          rationale: "根拠",
          dietaryApproach: "食事療法",
          recommendations: "推奨事項",
          biomarker: "バイオマーカー",
          result: "結果",
          type: "タイプ",
          significance: "臨床的意義",
          interaction: "相互作用",
          missingTest: "不足している検査",
          heritableRiskAnalysis: "遺伝性リスク分析",
          familialPattern: "家族性パターン",
          caregiverGuidance: "介護者へのガイダンス",
          context: "コンテキスト",
          doctorDiscussionGuide: "医師との相談ガイド",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "診断サマリー",
          },
          tnm: {
            title: "TNM病期の詳細",
            tumor: "T - 腫瘍",
            visualImplication: "画像診断上の意味:",
            nodes: "N - リンパ節",
            prognosticImplication: "予後への影響:",
            metastasis: "M - 遠隔転移",
            clinicalStage: "臨床病期グループ",
            notAvailable: "TNM病期の情報がありません",
            notAvailableDesc:
              "病期の詳細が医療記録に見つかりませんでした。完全な病期情報を得るために、主治医（腫瘍内科医）にご相談ください。",
          },
          molecular: {
            title: "分子・生物学的プロファイル（「指紋」）",
            understanding: "バイオマーカーの見方:",
            prognosticLabel: "予後マーカー:",
            prognosticDesc: "病気の進行の激しさを示します",
            predictiveLabel: "予測マーカー:",
            predictiveDesc: "どの薬が効きやすいかを示します",
            bothLabel: "両方:",
            bothDesc: "予後と予測の両方の価値を持つマーカー",
          },
          gaps: {
            title: "重要なデータ不足（要対応）",
            nextSteps: "次のステップ:",
            requestTests:
              "これらの検査を至急、主治医（腫瘍内科医）に依頼してください。最適な治療計画のため、NCCNガイドラインで求められている検査です。",
          },
        },
        doctorQuestions: {
          title: "医師との相談ガイド",
          howToUse: {
            title: "このガイドの使い方:",
            description:
              "これらの質問はあなたの状況に合わせて作成されており、主治医（腫瘍内科医）との会話を有意義にするためのものです。メモにコピーしたり、このページを印刷して受診時に持参してください。",
          },
          copyAll: "質問をすべてコピー",
          critical: {
            title: "最重要の質問",
            description:
              "早急に確認すべき、または非常に重要なケアのポイントに関する質問です。",
          },
          important: {
            title: "重要な質問",
            description:
              "重要な治療判断を明確にし、ケアプランを最適化するのに役立つ質問です。",
          },
          helpful: {
            title: "参考になる質問",
            description:
              "追加の理解を深め、状態や治療をよりよく把握するのに役立つ質問です。",
          },
          noQuestions:
            "特定の質問は見つかりませんでした。治療計画や不安な点は主治医（腫瘍内科医）にご相談ください。",
          whyMatters: "重要な理由:",
          copied: "コピーしました！",
          copy: "コピー",
          toasts: {
            questionCopied: "質問をクリップボードにコピーしました",
            allCopied: "すべての質問をクリップボードにコピーしました",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "適合",
            partiallyCompliant: "一部適合",
            needsOptimization: "改善が必要",
            criticalGaps: "重大な不足",
          },
          overallAssessment: {
            title: "全体評価",
            statusLabel: "NCCN適合状況:",
            scoreLabel: "適合スコア:",
            scoreVisualization: "スコアの表示:",
          },
          summary: {
            title: "エグゼクティブサマリー",
          },
          insights: {
            title: "このレポートの内容",
            diagnosis: {
              title: "精密診断",
              description: "TNM病期、分子プロファイル、特定されたデータ不足",
            },
            treatment: {
              title: "治療戦略",
              description:
                "エビデンスに基づく治療選択肢、タイムライン、臨床試験",
            },
            toxicity: {
              title: "毒性（副作用）管理",
              description: "副作用プロファイルと治療前に行う準備ステップ",
            },
            holistic: {
              title: "ホリスティックケア",
              description: "栄養戦略、サプリ相互作用、家族に関する考慮事項",
            },
            questions: {
              title: "医師への質問",
              description: "あなたの状況に合わせて優先順位付けされた質問",
            },
            trials: {
              title: "臨床試験",
              keyword: "臨床試験マッチング用キーワード",
              keywordSingular: "臨床試験マッチング用キーワード",
              keywordPlural: "臨床試験マッチング用キーワード",
              identified: "特定",
            },
          },
          disclaimer: {
            title: "📋 このレポートはあなたを支援するためのものです",
            description:
              "この包括的な分析は、診断と治療選択肢を深く理解する助けとなることを目的としています。専門的な医療助言の代わりではありません。治療に関する決定を行う前に、必ずこのレポートの内容を医療チームと相談してください。",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "家族性の可能性が高い（遺伝性）",
            possiblyFamilial: "家族性の可能性あり",
            likelySporadic: "散発性の可能性が高い（非遺伝性）",
          },
          nutritional: {
            title: "栄養の最適化",
            dietaryApproach: "食事戦略:",
            specificRecommendations: "具体的な推奨:",
            supplementInteractions: "サプリメントの相互作用:",
            important: "重要:",
            supplementWarning:
              "一部のサプリメントは治療に影響する可能性があります。サプリメント、ハーブ、ビタミンを摂取する前に、この一覧を主治医（腫瘍内科医）と確認してください。",
            notAvailable: "栄養戦略の情報がありません",
            table: {
              supplement: "サプリメント",
              interaction: "相互作用",
              recommendation: "推奨",
            },
          },
          psychosocial: {
            title: "心理社会的・家族の考慮事項",
            heritableRisk: "遺伝性リスク解析:",
            geneticCounseling: "遺伝カウンセリング推奨:",
            geneticCounselingDesc:
              "分析の結果、遺伝カウンセリングや遺伝学的検査が有用な場合があります。これにより、治療方針や家族のスクリーニング推奨に影響し得る遺伝性がん症候群（リンチ症候群やBRCA変異など）を特定できる可能性があります。",
            caregiver: "ご家族・介護者の方へ:",
          },
        },
        toxicity: {
          matrix: {
            title: "個別化された副作用マトリクス",
            understanding: "副作用の見方:",
            acuteLabel: "急性/即時:",
            acuteDesc:
              "治療中または治療直後に起こる副作用（例：吐き気、点滴反応）",
            cumulativeLabel: "累積:",
            cumulativeDesc:
              "反復投与により時間とともに悪化または蓄積する副作用（例：末梢神経障害、疲労、貧血）",
            longTermLabel: "長期/潜在:",
            longTermDesc:
              "治療後数か月〜数年経ってから現れる可能性のある副作用（例：心毒性、二次がん）",
            importantNote: "重要な注意:",
            importantNoteDesc:
              "これらの副作用は、提案された治療計画の薬剤に紐づけて整理しています。すべての患者がすべての副作用を経験するわけではありません。医療チームが継続的にモニタリングし、必要に応じて支持療法を提供します。",
          },
          prehab: {
            title: "プレハビリテーション計画",
            preparing: "治療前の準備:",
            preparingDesc:
              "治療開始前に行うことで、リスクを減らし、体の準備を整えるための項目です。各項目を医療チームと相談してください。",
            notAvailable:
              "現時点で、特定のプレハビリ推奨は見つかりませんでした。",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "治療方針の意思決定ツリー",
            understanding: "治療パスの理解:",
            understandingDesc:
              "NCCNガイドラインには複数の治療アプローチがあります。以下の各パスは、異なる考慮点を持つ有効な治療戦略です。どのパスが最適かは主治医（腫瘍内科医）と相談してください。",
            notAvailable:
              "治療方針の意思決定ツリーが利用できません。治療選択肢は主治医（腫瘍内科医）にご相談ください。",
          },
          timeline: {
            title: "治療タイムライン",
            phases: "治療フェーズ:",
            phasesDesc:
              "このタイムラインは、想定されるケアの流れと各フェーズの目安期間を示します。実際の期間は治療反応や副作用により変動します。",
            notAvailable: "治療タイムラインが利用できません",
          },
          trials: {
            title: "臨床試験マッチング",
            howToFind: "関連する試験の探し方:",
            howToFindDescPrefix: "これらのキーワードを使って ",
            howToFindDescSuffix:
              "を検索するか、あなたの変異に合う試験について主治医（腫瘍内科医）に相談してください。",
            keywords: "検索キーワード:",
          },
        },
        utils: {
          priority: {
            critical: "最重要",
            important: "重要",
            helpful: "参考",
            unknown: "不明な優先度",
          },
          urgency: {
            immediate: "至急",
            high: "高",
            moderate: "中",
            unknown: "不明な緊急度",
          },
          markerType: {
            prognostic: "予後",
            predictive: "予測",
            both: "両方",
            unknown: "不明なマーカー",
          },
          biomarkerTable: {
            empty: "分子マーカーが見つかりません",
            biomarker: "バイオマーカー",
            result: "結果",
            significance: "臨床的意義",
          },
          timeline: {
            notAvailable: "治療タイムラインが利用できません",
          },
          treatmentPath: {
            protocol: "プロトコル:",
            mechanism: "作用機序:",
            evidence: "エビデンスレベル:",
            contraindications: "禁忌に関する警告",
          },
          sideEffectMatrix: {
            empty: "副作用情報がありません",
            drug: "薬剤",
            acute: "急性（即時）",
            cumulative: "累積（時間経過）",
            longTerm: "長期/潜在",
          },
          prehab: {
            empty: "プレハビリ推奨がありません",
            timing: "タイミング:",
          },
        },
      },
      common: {
        unknown: "不明",
      },
      breadcrumb: "ガイドライン",
      pageTitle: "ガイドライン分析",
      mobileSummary: {
        text: "標準治療ガイドラインに対する記録のAI分析により、最適化の方向性を特定します。",
        nextStep: "分析を実行",
      },
      pageDescription:
        "診療記録を標準治療ガイドライン（NCCNなど）と照合し、医師への質問事項を確認できます。診察の準備や治療計画の見直しにご活用ください。",
      empty: {
        title: "ガイドライン分析の準備中",
        description:
          "新しい記録の処理が終わると、治療内容をNCCNの経路と自動で照合します。資料を追加すると、より正確に分析できます。",
        cta: "ドキュメントを開く",
      },
      secondOpinion: {
        title: "AIセカンドオピニオン",
        form: {
          placeholder:
            "任意：気になることや具体的な質問があれば入力してください",
          generate: "セカンドオピニオンを生成",
          generating: "セカンドオピニオンを生成中…",
        },
        toasts: {
          draftedTitle: "セカンドオピニオンを作成しました",
          draftedDescription:
            "このガイドラインに基づいた臨床的な要約を追加しました。",
          errorTitle: "セカンドオピニオンを作成できませんでした",
          errorDescription: "しばらくしてからもう一度お試しください。",
        },
        display: {
          draftedAtTemplate: "作成: {time}",
          recently: "たった今",
          clinicianOverview: "臨床サマリー",
          keyFindings: "主な所見",
          concerns: "懸念点",
          recommendedActions: "推奨アクション",
          questionsForOncologist: "主治医への質問",
          promptedWithPrefix: "プロンプト：",
        },
      },
      header: {
        badgePending: "分析待ち",
        updated: "更新: {time}",
        ringAverageLabel: "平均整合度",
        ringAverageCaption: "全体の平均スコア: {avg}/100",
        aligned: "整合",
        partial: "一部達成",
        needsAttention: "要対応",
      },
      howItWorks: {
        title: "分析の仕組み",
        description:
          "記録済みの治療・バイオマーカー・フォローアップ計画を、その疾患の臨床パスと照合します。スコアカードは、達成済み・一部達成・医師と相談が必要なポイントを示します。",
        badges: {
          nccn: "NCCN参照",
          sourced: "ドキュメント由来",
          readyToShare: "共有準備完了",
        },
        actions: {
          askAssistant: "アシスタントに相談",
          askAssistantToastTitle: "アシスタントの準備完了",
          askAssistantToastDesc:
            "どのガイドラインを深掘りしたいか伝えると、話し合いの要点をまとめます。",
          reviewDocuments: "ソースドキュメントを確認",
          restart: "ガイドライン分析を再実行",
          restartPending: "再実行中…",
          restartToastTitle: "再実行をリクエストしました",
          restartToastDescription:
            "NCCNスコアカードを再構築しています。しばらくしてから更新してください。",
          restartToastErrorTitle: "再実行に失敗しました",
          restartToastErrorDescription:
            "ガイドライン分析を再実行できませんでした。しばらくしてからもう一度お試しいただくか、サポートにお問い合わせください。",
          analyzeToastTitle: "ガイドライン分析を開始しました",
          analyzeToastDescription:
            "NCCNの整合性を再構築中です。少ししてから更新してください。",
          analyzeToastErrorTitle: "分析を開始できませんでした",
          analyzeToastErrorDescription:
            "再試行するか、サポートにご連絡ください。",
        },
      },
      card: {
        alignmentLabel: "ガイドライン整合度",
        updated: "更新: {time}",
        noSummary: "サマリーはまだありません。",
        sections: {
          summary: "サマリー",
          recommendations: "推奨事項",
          gaps: "改善点",
          education: "解説",
        },
        statusPending: "ステータス: 保留中",
        status: {
          analysisFailed: "分析に失敗",
          initializing: "初期化中…",
          loadingContext: "患者情報を読み込み中…",
          analyzingCompliance: "整合性を分析中…",
          pending: "保留中…",
        },
        alignmentScore: "整合度: {score}/100",
      },
      selection: {
        step1Title: "ステップ1：ガイドラインを選択",
        step1Description:
          "治療計画を分析するため、NCCNの臨床ガイドラインを選択してください。",
        getSuggestions: "AIから候補を取得",
        getSuggestionsLoading: "AIの候補を取得中…",
        dividerLabel: "または",
        browseAllLabelTemplate: "すべてのガイドラインを表示（{count}件）",
        previousAnalysesTitle: "過去の分析",
        previousAnalysesAnalyzedTemplate: "分析日時: {time}",
        selectedGuidelineTitle: "選択中のガイドライン",
        changeButtonLabel: "変更",
        analysisReportTitle: "分析レポート",
        step2DescriptionTemplate:
          "治療計画をNCCN {guideline}ガイドラインと比較して分析します。",
        runAnalysis: "▶ 分析を実行",
        runAnalysisLoading: "分析を開始しています…",
        dialog: {
          title: "AIが提案するガイドライン",
          description: "医療文書と健康プロフィールに基づいています",
          analyzing: "健康データを分析しています…",
          errorHint:
            "医療文書をアップロードするか、処理が完了してからもう一度お試しください。",
          confidenceLabel: "信頼度:",
          select: "選択",
          cancel: "キャンセル",
          browseAll: "すべてのガイドラインを表示",
          emptyLoading: "AIの提案を生成しています…",
          emptyNoSuggestions:
            "提案がありません。先に医療文書をアップロードしてください。",
          paymentRequiredToast:
            "AI提案を使い続けるには、クレジットを追加してください。",
          paymentRequiredMessage: "AI提案を取得するにはクレジットが必要です。",
          snapshotMissingError:
            "処理済みの文書がまだ見つかりません。医療記録をアップロードし、処理完了までお待ちください。",
          genericError:
            "AIの提案を取得できませんでした。もう一度お試しください。",
        },
        toasts: {
          guidelineSelectedTemplate: "選択しました: {guideline}",
        },
        languageMismatch: {
          title: "過去の分析言語がアカウント言語と一致しなくなりました",
          description:
            "アカウント言語が唯一の基準です。過去のガイドライン分析/ジョブの一部は別言語で作成されているため、ここでは非表示です。",
          regenerateButton: "アカウント言語で再生成",
          selectHint:
            "ガイドラインを選択してから新しい分析を実行し、現在のアカウント言語で結果を更新してください。",
        },
        creditsRequired: {
          title: "クレジットが必要です",
          descriptionTemplate:
            "この分析を実行するにはクレジットが不足しています。各分析には {credits} クレジットが必要です。",
          button: "クレジットを購入",
        },
        allGuidelines: {
          title: "すべてのNCCNガイドライン",
          description: "現在の状態に最も合うガイドラインを選択してください",
        },
      },
      analysis: {
        inProgressTitle: "分析を実行しています",
        inProgressDescriptionFallback: "ガイドライン分析を処理しています…",
        reportTitle: "360度戦略レポート",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "医療助言ではありません",
          disclaimerDescription:
            "これは情報提供のみを目的としています。記録が不足している場合は不完全な可能性があり、医療行為の代替にはなりません。",
          summaryTitle: "この内容の要点",
          summaryDescription: "アップロードされた記録に基づく短い概要です。",
          nextStepsTitle: "次のステップ",
          nextStepsDescription:
            "次回の診察に備えるための話し合いポイントです。",
          nextStepsBringToVisit:
            "次回の診察にこれを持参し、医師と一緒に確認してください。",
          nextStepsUseQuestions: "以下の質問を使って会話を進めてください。",
          missingInfoTitle: "重要かもしれない不足情報",
          missingInfoNone:
            "このレポートでは不足している検査は指摘されませんでした。",
          openClinicalDetails: "臨床詳細を開く",
          showClinicalDetails: "臨床詳細を表示",
          hideClinicalDetails: "臨床詳細を非表示",
          clinicalDetailsTitle: "臨床詳細（任意）",
          clinicalDetailsDescription:
            "ケアチームと確認できる詳細なセクションです。",
          questionsTitle: "医師への質問",
          questionsDescription: "このレポートから抽出した主な質問です。",
          questionsEmpty:
            "具体的な質問は生成されませんでした。記録を追加して再試行するか、次に何に注目すべきか医師に尋ねてください。",
          viewAllQuestions: "すべての質問を見る",
        },
        toasts: {
          copied: "レポートをクリップボードにコピーしました。",
          copyFailed: "レポートをコピーできませんでした。",
        },
        actions: {
          copyFullReport: "レポート全文をコピー",
          printReport: "レポートを印刷",
        },
        rerunButton: "🔄 分析を再実行",
        tabs: {
          overview: "概要",
          diagnosis: "診断",
          treatment: "治療",
          toxicity: "安全性",
          holistic: "生活・ケア",
          questions: "質問",
        },
        legacyBannerTitle: "旧形式の分析が検出されました",
        legacyBannerDescription:
          "この分析は旧バージョンのフォーマットで作成されています。「分析を再実行」をクリックして、診断・治療・安全性などを網羅した360度の包括的な戦略レポートを生成してください。",
        legacyBannerUpgradeButton: "包括的レポートに更新",
      },
      progress: {
        title: "ガイドライン分析",
        stageLabel: "段階の進捗",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "分析の進捗",
        estimatedTime: "通常は30〜60秒ほどかかります。",
        takingLonger: "通常より時間がかかっています。お待ちください…",
        canLeave: "処理は続いています。このページを閉じても大丈夫です。",
        retryAttemptTemplate: "再試行 {current}/{max}",
        stages: {
          queued: {
            title: "待機中",
            description: "分析はまもなく開始されます…",
          },
          preparing: {
            title: "準備中",
            description: "患者様の状況と医療記録を読み込んでいます…",
          },
          analyzing: {
            title: "分析中",
            description: "治療計画をNCCNガイドラインと比較しています…",
          },
          completed: {
            title: "完了",
            description: "360度戦略レポートの準備ができました。",
          },
          failed: {
            title: "失敗",
            description: "分析を完了できませんでした。もう一度お試しください。",
          },
        },
        errors: {
          generic:
            "分析に失敗しました。もう一度お試しいただくか、問題が続く場合はサポートにお問い合わせください。",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "セカンドオピニオン",
      metaTitle: "独立したセカンドオピニオン",
      title: "独立したセカンドオピニオン",
      description:
        "診療記録に記載された診断と治療計画を、最近の研究結果と照らし合わせて確認します。",
      studyEvidenceUnavailable:
        "最近の研究を検証できませんでした。この評価はアップロードされた診療記録のみに基づきます。",
      languageMismatch: {
        title: "過去の分析言語がアカウント言語と一致しなくなりました",
        description:
          "他の言語で作成された過去のセカンドオピニオンはここでは表示されません。",
        regenerateButton: "ガイドラインへ移動して再生成",
      },
      printHeader: {
        title: "Polaris セカンドオピニオンレポート",
        subtitle: "診断と治療計画の独立したAIレビュー",
      },
      reportActions: {
        copyFullReport: "レポート全文をコピー",
        printReport: "レポートを印刷",
      },
      emptyTitle: "ガイドライン分析がまだありません",
      emptyDescription:
        "まずガイドライン分析を実行すると、セカンドオピニオン機能が利用できます。",
      section: {
        latestAnalysisTemplate: "最新の分析: {time}",
        generatedTemplate: "{time}に生成",
        unknownTime: "不明",
        carePlanLabel: "あなたの治療計画",
        currentPlanDescription:
          "最新のケアコンテキストを自動的に使用します。ガイドラインの選択は不要です。",
        latestRecordsTitle:
          "最新の記録を使用しています。事前の分析は必要ありません。",
        latestRecordsSubtitle: "最新の記録に自動的にリンクされています。",
        viewDefaultQuestions: "デフォルトの質問を表示",
        cardTitle: "独立したセカンドオピニオン",
        noReportData: "レポートデータがありません。",
        inProgressTitle: "セカンドオピニオンを生成中",
        inProgressDescriptionFallback: "セカンドオピニオンを処理しています…",
        summaryHeading: "ガイドライン要約",
        defaultQuestionsHeading: "基本の臨床質問",
        defaultQuestionsIntro:
          "包括的なセカンドオピニオンでは、次の点を自動的に検討します。",
        defaultQuestionsItems: {
          diagnostic: {
            title: "診断の確実性:",
            description:
              "診断ワークアップに抜けはありませんか？追加すべき検査はありますか？",
          },
          treatment: {
            title: "治療方針との整合性:",
            description:
              "現在の治療計画は、最新のNCCNガイドラインと臨床エビデンスに沿っていますか？",
          },
          alternatives: {
            title: "代替オプション:",
            description:
              "ガイドラインで推奨される他の治療や、検討すべき臨床試験はありますか？",
          },
          biomarkers: {
            title: "バイオマーカーに基づく選択肢:",
            description:
              "利用可能なバイオマーカーに基づき、検討すべき分子標的治療や精密医療のアプローチはありますか？",
          },
          gaps: {
            title: "重要なギャップ:",
            description:
              "優先して解消すべき次のステップや情報ギャップは何でしょうか？",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "医療助言ではありません",
        disclaimerDescription:
          "これは情報提供のみを目的としています。記録が不足している場合は不完全な可能性があり、医療行為の代替にはなりません。",
        summaryTitle: "この内容の要点",
        summaryDescription: "あなたの記録に基づく短い概要です。",
        keyTakeawaysTitle: "重要なポイント",
        nextStepsTitle: "次のステップ",
        nextStepsDescription:
          "医師と一緒に確認できる、いくつかの推奨される次のステップです。",
        actionsEmpty:
          "このレポートには具体的な次のステップが記載されていません。",
        viewActionPlan: "完全なアクションプランを見る",
        questionsTitle: "医師への質問",
        questionsDescription: "このレポートから抽出した主な質問です。",
        questionsEmpty:
          "具体的な質問は生成されませんでした。記録を追加して再試行するか、次に何に注目すべきか医師に尋ねてください。",
        viewAllQuestions: "すべての質問を見る",
        showClinicalDetails: "臨床詳細を表示",
        hideClinicalDetails: "臨床詳細を非表示",
        clinicalDetailsTitle: "臨床詳細（任意）",
        clinicalDetailsDescription:
          "ケアチームと確認できる詳細なセクションです。",
      },
      tabs: {
        overview: "概要",
        diagnosis: "診断",
        treatment: "治療",
        critical: "重要",
        actions: "アクション",
        candid: "率直な意見",
      },
      report: {
        fallback: {
          executiveSummary:
            "このセカンドオピニオンは詳細を完全に読み込めませんでした。最新の内容が必要な場合は、分析を再実行してください。",
          diagnosticCertaintyExplanation:
            "診断の確実性に関する詳細は、このレポートでは利用できませんでした。",
          diagnosticQuality: "診断品質に関する注記は提供されていません。",
          treatmentAssessment:
            "治療評価の詳細がこのレポートにありませんでした。",
          alignmentWithStandards: "標準への整合性は提供されていません。",
          candidAssessment: "率直な評価は利用できません。",
        },
        badges: {
          severity: {
            critical: "緊急",
            high: "高",
            moderate: "中",
          },
          priority: {
            critical: "最優先",
            important: "重要",
            helpful: "有用",
          },
          urgency: {
            immediate: "即時",
            high: "高",
            moderate: "中",
            routine: "定期",
          },
          confidence: {
            high: "高い信頼度",
            moderate: "中程度の信頼度",
            low: "低い信頼度",
          },
        },
        likelihood: {
          unknown: "不明",
        },
        executiveSummary: {
          headerTitle: "独立したセカンドオピニオン",
          labels: {
            overallConfidence: "全体の信頼度:",
            diagnosticCertainty: "診断の確実性:",
          },
          sections: {
            executiveSummaryTitle: "エグゼクティブサマリー",
            keyTakeawaysTitle: "主なポイント",
            reportContainsTitle: "本レポートの内容",
            diagnosticReviewTitle: "診断レビュー",
            treatmentOptionsTitle: "治療オプション",
            criticalIssuesTitle: "重要な課題",
            actionableGuidanceTitle: "実行可能なガイダンス",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} 件の鑑別診断、{tests} 件の推奨検査",
            treatmentTemplate:
              "{alternatives} 件の代替治療、{trials} 件の臨床試験マッチング",
            criticalTemplate:
              "{redFlags} 件のレッドフラグ、{gaps} 件のケアのギャップ",
            actionableTemplate:
              "{questions} 件の医師への質問、{actions} 件の患者アクション",
          },
          disclaimer: {
            title: "📋 これは独立したセカンドオピニオンです",
            description:
              "この分析は、あなたのケースに対して新しい独立した臨床的視点を提供するものです。腫瘍専門医のチームとより良い質問を行い、より多くの情報に基づいて決定を下すのに役立つよう設計されています。治療を変更する前に、必ず本レポートの内容を医師と相談してください。",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "確実性が高い",
            moderate: "確実性が中程度",
            needsVerification: "検証が必要",
            unavailable: "評価不能",
          },
          titles: {
            certaintyAssessment: "診断の確実性評価",
            differentialDiagnoses: "鑑別診断",
            recommendedTests: "推奨される追加検査",
            summary: "診断評価サマリー",
          },
          labels: {
            assessment: "評価:",
            confidence: "信頼レベル:",
            explanation: "説明:",
            diagnosticDataQuality: "診断データの質:",
          },
          differentialDiagnoses: {
            calloutTitle: "鑑別診断について:",
            calloutDescription:
              "これらは、あなたの症状や所見を説明できる可能性のある他の疾患です。確率は、利用可能なデータに基づいて各代替案がどれほど妥当かを示しています。懸念がある場合は、腫瘍専門医と相談してください。",
            empty: "代替診断は特定されませんでした",
            columns: {
              condition: "疾患名",
              clinicalReasoning: "臨床的推論",
            },
          },
          recommendedTests: {
            calloutTitle: "追加検査が重要な理由:",
            calloutDescription:
              "これらの検査は、診断の確実性を高めたり、治療の選択を導いたり、他の診断を排除したりするのに役立ちます。検査は緊急度順に並べられています。どの検査が適切か、医師と相談してください。",
            empty: "現時点で推奨される追加検査はありません",
            columns: {
              test: "検査名",
              whyItHelps: "目的・理由",
            },
          },
          summary: {
            goodTitle: "✓ 診断基盤は強固です",
            goodDescription:
              "利用可能なデータに基づくと、診断は高い確実性を持って確立されているようです。重大な代替診断や追加検査の欠落は見当たりませんでした。",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "現在の治療アプローチの評価",
            alternativeOptions: "代替治療オプション",
            clinicalTrials: "臨床試験の機会",
            emergingTherapies: "新興療法",
            summary: "治療評価サマリー",
          },
          labels: {
            assessment: "評価:",
            alignmentWithStandards: "標準治療との整合性:",
            evidence: "エビデンス:",
            rationale: "根拠:",
            tradeoffs: "トレードオフ:",
            relevantBiomarkers: "関連バイオマーカー:",
            searchKeywords: "ClinicalTrials.gov 検索キーワード:",
          },
          alternativeOptions: {
            calloutTitle: "代替治療について:",
            calloutDescription:
              "これらはあなたのケースに基づいて検討に値するエビデンスに基づいた治療の選択肢です。それぞれにエビデンスレベル（データの強さ）と、該当する場合はNCCNカテゴリーが含まれています。これらが適切かどうか医師と相談してください。",
          },
          clinicalTrials: {
            calloutTitle: "関連する試験の見つけ方:",
            calloutBeforeLink: "提供されたキーワードを使用して",
            calloutAfterLink:
              "を検索するか、あなたのバイオマーカープロファイルに一致する試験について医師と相談してください。臨床試験は、まだ広く利用できない最先端の治療へのアクセスを提供します。",
          },
          emergingTherapies: {
            calloutTitle: "新興療法について:",
            calloutDescription:
              "これらは現在開発中の、あなたの病状に対して有望な新しい治療法です。まだ標準治療ではありませんが、臨床試験や人道的利用プログラムを通じて利用可能になる可能性があります。これらが関連するかどうか医師と相談してください。",
          },
          summary: {
            goodTitle: "✓ 現在のアプローチが最適と思われます",
            goodDescription:
              "現在のエビデンスとあなたのケースに基づくと、現在のアプローチを明らかに改善するような重大な代替治療や臨床試験の機会は見つかりませんでした。これは治療計画がベストプラクティスとよく一致していることを示唆しています。",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "クリップボードにコピーしました",
            questionCopiedDescription: "質問をコピーしました",
            allCopiedDescription: "すべての質問をコピーしました",
          },
          clipboard: {
            headerTitle: "医師への質問（セカンドオピニオンレポートより）",
            contextLabel: "背景:",
            priorityLabels: {
              critical: "【緊急】",
              important: "【重要】",
              helpful: "【参考】",
            },
          },
          questions: {
            title: "主治医への質問",
            calloutTitle: "質問の使い方:",
            calloutDescription:
              "これらの質問はあなたの状況に合わせて作成され、臨床的重要度順に並べられています。「緊急」の質問は治療の決定に即座に影響する可能性があり、「重要」な質問は戦略を明確にし、「参考」となる質問は理解を深めるのに役立ちます。個別の質問またはリスト全体をコピーして、次の診察にお持ちください。",
            copyAll: "すべての質問をコピー",
            whyThisMatters: "この質問が重要な理由:",
            copyQuestion: "質問をコピー",
          },
          patientActions: {
            title: "推奨される患者アクション",
            calloutTitle: "アクションを起こす:",
            calloutDescription:
              "これらはケアを最適化するためにあなたが取ることのできる具体的なステップです。アクションは緊急度順に並べられています（即時 = 数日以内、高 = 1〜2週間以内、中 = 次回の診察時、定期 = 長期的）。完了したらチェックを入れてください。",
          },
          prep: {
            title: "次回の診察に向けて",
            tipsTitle: "効果的に話し合うためのヒント:",
            items: {
              shareTitle: "レポートの共有:",
              shareDescription:
                "診察前または診察中に、このセカンドオピニオンレポートのコピー（またはデジタル版）を医師に渡してください。",
              startTitle: "緊急の質問から始める:",
              startDescription:
                "時間が足りなくなった場合に備えて、優先度の高い質問から先に対処してください。",
              notesTitle: "メモを取る:",
              notesDescription:
                "後で確認できるように、医師の回答をメモ（または許可を得て録音）してください。",
              clarifyTitle: "説明を求める:",
              clarifyDescription:
                "回答が不明確な場合は、より簡単な言葉で説明してもらうか、追加のリソースを求めてください。",
              timeTitle: "決定のための時間を求める:",
              timeDescription:
                "重大な治療の変更が議論された場合、じっくり考えたり他の意見を求めたりする時間を取っても構いません。",
            },
          },
          whyLabel: "理由: ",
        },
        criticalIssues: {
          noIssues: {
            title: "ケア評価",
            goodTitle: "✓ 重要な課題は見つかりませんでした",
            goodDescription:
              "現在のケアにおいて重大なレッドフラグやケアのギャップは見つかりませんでした。これは、ケアが適切に管理されていることを示唆しています。",
          },
          redFlags: {
            title: "レッドフラグ",
            calloutTitle: "レッドフラグについて:",
            calloutDescription:
              "これらは即時の注意を要する懸念事項です。レッドフラグは深刻度順（緊急 → 高 → 中）に並べられています。これらの所見について、できるだけ早く主治医と相談してください。",
          },
          gaps: {
            title: "ケアのギャップ",
            calloutTitle: "ケアのギャップについて:",
            calloutDescription:
              "これらは利用可能な情報に基づき、標準的なケアにおいて欠けている、あるいは不十分と思われる要素です。ギャップは緊急度順（即時 → 高 → 中 → 定期）に並べられています。これらを解消することで、結果やケアの質が向上する可能性があります。",
            potentialImpactLabel: "潜在的な影響:",
          },
          guidance: {
            title: "課題への対処方法",
            recommendedNextSteps: "推奨される次のステップ:",
            steps: {
              reviewTitle: "主治医と確認する:",
              reviewDescription:
                "このセカンドオピニオンレポートを医療チームと共有してください。特定された各レッドフラグやギャップへの対処を求めてください。",
              prioritizeTitle: "深刻度・緊急度順に優先順位をつける:",
              prioritizeDescription:
                "まず緊急・即時の課題に集中し、その後優先度の高い項目に取り組んでください。",
              documentTitle: "回答を記録する:",
              documentDescription:
                "主治医が各懸念にどのように対処したかメモを取ってください。説明が不明確な場合は、明確化を求めてください。",
              considerTitle: "対面でのセカンドオピニオンを検討する:",
              considerDescription:
                "課題への対処方法に不安がある場合は、別の腫瘍専門医に対面で相談することを検討してください。",
            },
          },
        },
        candidAssessment: {
          title: "率直な評価",
          calloutTitle: "このセクションで提供されるもの:",
          calloutDescription:
            "これは、あなたがこのセカンドオピニオンを提供している腫瘍専門医の家族であるかのような、直接的で正直な評価です。すべての所見を統合し、現在の計画の強みと懸念事項について、具体的かつ率直なガイダンスを提供します。",
          quickReference: {
            title: "クイックリファレンス: どこに注目すべきか",
            items: {
              onlyOne: {
                title: "1つのセクションしか見る時間がない場合:",
                prefix: "まずは",
                suffix:
                  "タブを確認し、即時の注意が必要なレッドフラグやギャップがないか特定してください。",
              },
              doctorVisit: {
                title: "診察の準備をしている場合:",
                prefix: "優先順位のついた質問と準備に便利なコピー機能がある",
                suffix: "タブに集中してください。",
              },
              treatmentOptions: {
                title: "治療の選択肢を検討したい場合:",
                prefix: "エビデンスに基づいた代替案や臨床試験が掲載されている",
                suffix: "タブを確認してください。",
              },
              diagnosisConcerns: {
                title: "診断に不安がある場合:",
                prefix: "診断の確実性や推奨される追加検査が記載されている",
                suffix: "タブを確認してください。",
              },
            },
          },
          reminders: {
            title: "重要なリマインダー",
            disclaimerTitle:
              "これは医療チームに代わるものではなく、セカンドオピニオンです",
            disclaimerDescription:
              "この分析は、利用可能な文書と標準的な臨床ガイドラインに基づいています。主治医は、治療の決定に影響を与える、あなたのケースに関する追加のコンテキスト（全身状態、併存疾患、個人的な好みなど）を持っています。本レポートは決定的な医学的アドバイスとしてではなく、議論のためのツールとして使用してください。",
            nextSteps: "次のステップ:",
            items: {
              share: "このレポートを主治医や医療チームと共有する",
              discuss: "この評価と現在の計画の間の相違点について話し合う",
              ask: "特定された具体的な懸念やギャップに対処するよう医師に求める",
              consider:
                "それでも不安が残る場合は、別の専門医への対面でのセカンドオピニオンを検討する",
              remember:
                "忘れないでください：自分の治療を理解し、質問をすることはあなたの権利です",
            },
          },
        },
      },
      credits: {
        reserveError:
          "続行するにはクレジットを追加してください。このリクエストのクレジットを予約できませんでした。",
        creditsRequiredTitle: "クレジットが必要です",
        notEnoughCredits:
          "クレジットが不足しています。各分析には{credits}クレジットかかります。",
        couldNotReserve:
          "このリクエストのクレジットを予約できませんでした。クレジットを追加して、もう一度お試しください。",
        availableBalance: "{balance}クレジット{s}利用可能",
        freeTrialRemaining:
          "{remaining}件の無料クレジット{s_runs}が残っています（合計{total}件の無料トライアルクレジット{s_credits}）",
        purchaseButton: "クレジットを購入",
      },
      form: {
        summaryToggleLabel: "重点的に聞きたい質問を追加（任意）",
        questionLabel: "具体的に聞きたいこと",
        counterTemplate: "{count}/500文字",
        placeholder:
          "例：最近の画像検査の結果を踏まえ、併用療法への変更を検討すべきでしょうか？",
        helper: "この質問は、上の基本質問に追加して取り上げられます。",
        refreshingHelper: "セカンドオピニオンを更新しています（通常2〜5分）。",
        submitLabel: "セカンドオピニオンを依頼する",
        submitQueuedLabel: "キューに追加済み",
        queuedHelper:
          "レポートの準備ができ次第お知らせします（通常2〜5分ほど）。",
      },
      list: {
        noOpinionYet: "セカンドオピニオンはまだ作成されていません。",
      },
      toasts: {
        queuedTitle: "セカンドオピニオンを依頼しました",
        queuedDescriptionTemplate: "{guideline}は数分以内に更新されます。",
        errorTitle: "セカンドオピニオンをキューに追加できませんでした",
        alreadyLatest: "最新のレポートは現在の入力内容と一致しています。",
        paymentRequired:
          "セカンドオピニオンをリクエストするには、クレジットを追加してください。",
        copied: "レポートをクリップボードにコピーしました。",
        copyFailed: "レポートをコピーできませんでした。",
      },
      statuses: {
        queued: "キュー待機",
        processing: "処理中",
        completed: "完了",
        failed: "失敗",
        unknown: "不明",
      },
      errors: {
        unknownIntent: "無効なリクエストです。",
        missingGuideline:
          "セカンドオピニオンを依頼するには、診療記録で原発腫瘍の種類を確認してください。",
        serverConfiguration: "サーバー設定エラーです。もう一度お試しください。",
        unexpected: "問題が発生しました。もう一度お試しください。",
      },
      jobs: {
        title: "最近のセカンドオピニオンジョブ",
        description: "直近10件のリクエストの処理履歴",
        columns: {
          guideline: "ガイドライン",
          status: "ステータス",
          attempts: "試行回数",
          queued: "キュー待機",
          completed: "完了",
          error: "エラー",
        },
      },
      progress: {
        title: "セカンドオピニオン分析",
        stageLabel: "ステージの進行状況",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "セカンドオピニオン分析の進捗",
        estimatedTime: "通常は1〜2分ほどかかります。",
        takingLonger: "いつもより時間がかかっています。お待ちください…",
        canLeave: "処理は続いています。このページを閉じても大丈夫です。",
        retryAttemptTemplate: "再試行 {current}/{max}",
        unknownGuideline: "ガイドライン分析",
        stages: {
          queued: {
            title: "キュー待機",
            description: "セカンドオピニオン分析はもうすぐ開始されます…",
          },
          loadingAnalysis: {
            title: "分析を読み込み中",
            description: "ガイドライン分析と患者情報を読み込んでいます…",
          },
          generatingOpinion: {
            title: "オピニオンを生成中",
            description: "治療計画を分析し、独立した臨床評価を生成しています…",
          },
          completed: {
            title: "完了",
            description: "セカンドオピニオンレポートの準備ができました。",
          },
          failed: {
            title: "失敗",
            description: "分析を完了できませんでした。もう一度お試しください。",
          },
        },
        errors: {
          generic:
            "分析に失敗しました。もう一度お試しいただくか、問題が続く場合はサポートにお問い合わせください。",
        },
      },
    },
    marketplace: {
      breadcrumb: "研究協力",
      pageTitle: "研究協力",
      pageDescriptionTemplate:
        "{name}さん、ご自身の条件で承認された研究に協力できます。キャンペーンごとに同意し、いつでも取り消し可能で、謝礼も1か所で追跡できます。",
      nameFallback: "患者",
      summaryCards: {
        earnings: {
          title: "累計収益",
          helper:
            "すべてのキャンペーンにおける、照合済みのパートナー出資による支払いの合計報酬額です。",
        },
        consents: {
          title: "有効な同意",
          valueTemplate: "{active} / {total}",
          helper: "匿名化されたデータを受け取れるキャンペーン数を追跡します。",
          activeLabel: "有効",
        },
        privacy: {
          title: "プライバシー保証",
          helper:
            "キャンペーンごとの同意、撤回手段、エクスポート履歴により管理できます。プライバシー検証が承認されるまで提供は無効です。",
          bullets: {
            encrypt:
              "エクスポートデータは暗号化され、有効期限付きダウンロードリンクで提供されます。",
            audit:
              "同意、支払い、エクスポート履歴はキャンペーンごとに記録されます。",
            revoke: "同意を取り消すと、今後のデータ共有が直ちに停止されます。",
          },
        },
      },
      empty: {
        title: "利用可能なキャンペーンはまだありません",
        description:
          "Polarisが十分な構造化データを蓄積し、条件に合う研究キャンペーンが見つかると、ここに表示されます。",
        cta: "ドキュメントを確認する",
      },
      header: {
        matches: "{count}件の一致候補",
      },
      safety: {
        title: "3つの安心ポイント",
        bullets: {
          consent: "オプトインによる同意で共有ごとに管理します。",
          payout: "エクスポートごとの透明なパートナー出資による報酬。",
          exports: "エクスポート履歴と監査証跡も完備。",
        },
      },
      protection: {
        title: "データを守る仕組み",
        description:
          "すべてのキャンペーンで主催団体と報酬条件が事前に明記されます。同意はいつでも即座に取り消すことができ、キャンペーンごとのエクスポート履歴や支払い状況をいつでも確認できます。",
        rules: {
          title: "プログラム規約",
          items: {
            rndOnly:
              "承認された研究開発のみ—マーケティング目的には使用されません。",
            internalTraining:
              "サードパーティのAIトレーニングには使用されません。Polaris内部のモデルトレーニングは許可されています。",
            compensation:
              "報酬はスポンサーがエクスポートごとに出資し、参照番号で追跡されます。",
            revocation:
              "いつでも取り消し可能です。取り消すとキュー内のエクスポートが直ちにキャンセルされます。",
          },
        },
        badges: {
          consentLogged: "同意を記録済み",
          payoutTracked: "報酬を追跡",
          exportAudited: "エクスポートを監査",
        },
        assistant: {
          button: "Polarisアシスタントに同意文の確認を依頼",
          toastTitle: "お困りですか？",
          toastDescription:
            "研究コーディネーターに聞きたい質問案を、アシスタントがまとめます。",
        },
      },
      cohortMatches: {
        title: "コホート一致候補",
        description:
          "夜間の自動処理により、コホートフィルターと最新の記録が照合されます。同意を付与する前に、以下の一致結果をご確認ください。",
        empty:
          "まだ条件に合うコホートは見つかっていません。新しい記録を追加するか、次回の更新後にもう一度ご確認ください。",
        table: {
          campaign: "キャンペーン",
          reason: "理由",
          matchedAt: "一致日時",
        },
        unknownCampaign: "不明なキャンペーン",
        reasonFallback: "コホート条件を満たしています",
      },
      campaigns: {
        title: "キャンペーン",
        description:
          "参加できそうなプログラムを確認し、必要に応じて同意を切り替えられます。",
        organizationFallback: "独立した研究",
        badge: {
          consented: "同意済み",
          review: "確認",
        },
        rewardLabel: "報酬 {amount}",
        descriptionFallback: "説明はありません。",
      },
      consent: {
        title: "同意管理",
        description:
          "選択したキャンペーンのデータ提供を許可・確認・取り消しできます。変更はすぐに反映されます。",
        toggleLabel:
          "このキャンペーンのために Polaris が匿名化データを共有することを許可します。",
        toggleHelper:
          "同意はいつでも取り消せます。取り消すと今後のエクスポートが停止され、キュー内のエクスポートジョブがキャンセルされます。",
        receipt: {
          title: "同意の受領書",
          description:
            "監査のため、Polarisは同意更新ごとに暗号学的受領書ハッシュを保存します（無期限に保持）。",
          hashLabel: "受領書ハッシュ",
          jsonTitle: "受領書JSON",
          integrity: {
            verified: "検証済み",
            unverified: "未検証",
          },
          readOnlyDescriptionTemplate: "{name} の読み取り専用受領書",
          copy: "ハッシュをコピー",
          copied: "コピーしました",
          copyError:
            "ハッシュをコピーできませんでした。もう一度お試しください。",
          unavailable: "まだ利用できません",
        },
        emptyState:
          "キャンペーンを選択して、同意の管理と支払いの確認を行ってください。",
        status: {
          pending: "確認待ち",
          active: "同意中",
          revoked: "取り消し済み",
        },
        revocationDialog: {
          title: "同意を取り消す",
          description:
            "同意を取り消す理由をお聞かせください。コンプライアンスのため、支払いおよびエクスポート履歴とともに記録されます。",
          reasonLabel: "理由（任意）",
          reasonPlaceholder: "同意を取り消す理由を入力してください…",
          recentReferences: "最近の支払い参照番号",
          noReferences:
            "支払い参照番号はまだありません。すぐに取り消すことができます—変更は直ちに適用されます。",
          cancel: "キャンセル",
          submit: "同意を取り消す",
          submitting: "取り消し中…",
        },
        rewardLedger: {
          title: "報酬履歴",
          empty:
            "まだ報酬の支払い履歴はありません。バッチ処理が完了すると、ここに記録が表示されます。",
          table: {
            amount: "金額",
            type: "種別",
            status: "ステータス",
            notes: "メモ",
          },
        },
        exports: {
          title: "エクスポート履歴",
          empty:
            "これまでにデータのエクスポートは行われていません。データが共有されると、関連する支払い参照付きの記録がここに表示されます。",
          caption: "選択したキャンペーンのエクスポート履歴",
          table: {
            exported: "エクスポート日時",
            dataTypes: "データ種別",
            records: "レコード数",
            paymentStatus: "支払いステータス",
            reference: "参照番号",
            download: "ダウンロード",
          },
          actions: {
            generate: "エクスポートを生成",
            generating: "生成中…",
            download: "ダウンロード",
            downloadAria: "{format} エクスポートをダウンロード",
            expired: "リンクの有効期限切れ",
            unavailable: "まだ利用できません",
            expiresLabel: "リンクの有効期限: {date}",
          },
        },
        batches: {
          title: "支払いバッチ",
          description:
            "支払いは Polaris の支払いキューを通じて処理されます。最新のバッチを以下で確認できます。",
          empty: "支払いバッチはまだ記録されていません。",
          caption: "研究協力の謝礼として最近送信された支払いバッチ",
          table: {
            batch: "バッチ",
            processor: "決済サービス",
            items: "件数",
            submitted: "送信日",
            status: "ステータス",
          },
        },
        payoutReferences: {
          title: "最近の支払い参照番号",
          description:
            "バッチの照合後、参照番号付きのエクスポート領収書がここに表示されます。",
          copied: "参照番号をクリップボードにコピーしました。",
          copiedBadge: "コピー済み",
          copyLabel: "支払い参照番号 {reference} をコピー",
          copyError:
            "参照番号をコピーできませんでした。もう一度お試しください。",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "同意を付与しました",
          grantedDescription:
            "Polarisは次回のデータエクスポートにお客様の匿名化データを含めます。",
          revokedTitle: "同意を取り消しました",
          revokedDescription: "今後のエクスポートは直ちに停止します。",
          updateFailedTitle: "同意の更新に失敗しました",
        },
        exports: {
          queuedTitle: "エクスポートをキューに追加しました",
          queuedDescriptionTemplate:
            "エクスポート用に{count}件をキューに追加しました。",
          queuedDescriptionFallback:
            "エクスポートをキューに追加しました。完了まで下で確認してください。",
          failedTitle: "データのエクスポートに失敗しました",
          queueNotConfigured: "エクスポートキューが設定されていません。",
          releaseNotApproved:
            "独立した匿名化検証と提供審査が完了するまで、研究用エクスポートは一時停止されています。",
          sectionRequired:
            "少なくとも1つのエクスポート項目を選択してください。",
          startFailed:
            "そのエクスポートを開始できませんでした。しばらくしてからもう一度お試しください。",
        },
      },
      apiErrors: {
        campaignNotFound: "キャンペーンが見つかりません。",
        campaignNotAcceptingResponses:
          "このキャンペーンは現在回答を受け付けていません。",
        consentChangeNotConfirmed: "同意の変更を確認できませんでした。",
      },
      tips: {
        title: "研究協力のヒント",
        description: "次のポイントを押さえて、安心して管理しましょう。",
        entries: {
          reviewConsent: {
            title: "同意PDFを確認する",
            description:
              "各キャンペーンには法的に有効な同意文書へのリンクがあります。Polarisはすべての版を保存し、いつでも確認できるようにしています。",
          },
          trackPayouts: {
            title: "報酬を追跡する",
            description:
              "支払いバッチがキューに入ると、保留中の報酬は「送信済み」に変わります。更新があればアシスタントのホームでお知らせします。",
          },
          controlExports: {
            title: "共有・エクスポートを管理する",
            description:
              "ご自身のエクスポート履歴をダウンロードしたり、いつでも共有を取り消したりできます。Polarisはすべてのパートナーに対して自動的に更新を行います。",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "検査結果",
      breadcrumb: "検査結果",
      pageTitle: "検査結果",
      mobileSummary: {
        text: "トレンド分析と基準値範囲の比較で、検査結果を経時的に追跡します。",
        nextStep: "新しい測定値を追加",
      },
      pageDescription:
        "記録から抽出された検査結果が自動的にここに表示され、推移の追跡や基準範囲との比較ができます。測定値はいつでも手動で追加できます。",
      header: {
        showingTemplate:
          "{results}件の結果 · 合計{readings}件の測定 · {flagged}件が基準範囲外です",
        toggleAll: "すべて表示",
        toggleFlaggedOnly: "範囲外のみ",
      },
      empty:
        "このフィルターに一致する結果はありません。最近のドキュメントからこの表に自動で入力されます。すぐに必要な場合は、手動で測定値を記録してください。",
      table: {
        test: "検査",
        biomarker: "バイオマーカー",
        trend: "推移",
        latestValue: "最新値",
        referenceRange: "基準範囲",
        date: "日付",
        status: "ステータス",
      },
      dateUnknown: "日付不明",
      uploadedDateDetailTemplate: "アップロード日 {date}",
      card: {
        readingsCount: "{count}件の測定",
        trendAria: "{biomarker}の推移グラフ",
        viewDescriptionAria: "{biomarker}の説明を表示",
        latestValue: "最新値",
        referenceRange: "基準範囲",
        date: "日付",
        status: "ステータス",
      },
      assistantSummary: {
        emptyNoNumeric:
          "表示できる数値の検査結果トレンドはありません。数値を含む検査値を追加するとトレンドを確認できます。",
        emptyNoReadings:
          "検査結果はまだ記録されていません。最初の検査値を追加すると、アシスタントがトレンドやアラートを表示できます。",
        dateLabelTemplate: "（{date}）",
        flaggedOneTemplate:
          "Polaris は1件の検査結果にフラグを設定しました。{biomarker} は {value}{unit}{dateLabel} と測定されました。",
        flaggedManyTemplate:
          "Polaris は{count}件の検査結果にフラグを設定しました。{biomarker} は {value}{unit}{dateLabel} と測定されました。",
        inRangeOneTemplate:
          "この検査結果は基準範囲内で推移しています。最新の {biomarker} は {value}{unit}{dateLabel} と記録されました。",
        inRangeManyTemplate:
          "{count}件すべての数値検査結果が基準範囲内で推移しています。最新の {biomarker} は {value}{unit}{dateLabel} と記録されました。",
        notAssessedOneTemplate:
          "出典に基準範囲がなかったため、Polarisは{biomarker}が範囲内かを評価していません。最新値：{value}{unit}{dateLabel}。",
        notAssessedManyTemplate:
          "{count}件の結果で出典に基準範囲がなかったため、Polarisは範囲内かを評価していません。最新の{biomarker}：{value}{unit}{dateLabel}。",
      },
      statusLegend:
        "ステータスは最新値のみを出典元の基準範囲と比較したものです。赤色は基準範囲外または出典元でフラグが付けられていることを示します。",
      status: {
        noRange: "基準範囲が未設定",
        noRangeHelper: "基準範囲が登録されていません",
        notAssessed: "未評価",
        notAssessedHelper: "出典に基準範囲がありません",
        flagged: "出典で要注意",
        flaggedHelper: "出典がこの結果を異常として示しています",
        above: "基準より高い",
        aboveHelper: "目標値 ≤ {max}",
        below: "基準より低い",
        belowHelper: "目標値 ≥ {min}",
        within: "基準範囲内",
        withinHelper: "目標値の範囲内です",
        qualitative: "定性的",
        qualitativeHelper: "数値以外の結果",
      },
      dialog: {
        trigger: "測定値を追加",
        title: "検査結果を追加",
        description:
          "検査結果を記録してトレンドを最新に保ち、基準範囲と比較します。",
        form: {
          biomarkerLabel: "検査",
          biomarkerPlaceholder: "例: ヘモグロビンまたは CA 125",
          valueLabel: "値",
          unitLabel: "単位",
          unitPlaceholder: "mg/dL",
          refMinLabel: "基準範囲 (最小)",
          refMaxLabel: "基準範囲 (最大)",
          optionalPlaceholder: "任意",
          observedLabel: "測定日",
          saveButton: "測定値を保存",
          saving: "保存中…",
          cancel: "キャンセル",
        },
      },
      toasts: {
        saved: "検査結果を保存しました。",
        saveError:
          "この検査結果を保存できませんでした。もう一度お試しください。",
        invalid: "ハイライトされた項目を確認し、もう一度お試しください。",
      },
      categories: {
        trendable: {
          title: "腫瘍マーカー・検査値",
          description:
            "基準範囲と比較しながら経時的に推移を追える数値データです。",
        },
        molecular: {
          title: "分子・ゲノム所見",
          description: "変異や融合、IHCマーカーなどの質的な所見です。",
        },
        other: {
          title: "その他のバイオマーカー",
          description: "上記のカテゴリに当てはまらない測定値です。",
        },
        needsAttention: {
          title: "注意が必要",
          description: "基準範囲外、または異常として記録された検査結果です。",
        },
        cancerBiomarkers: {
          title: "がんバイオマーカー",
          description:
            "腫瘍マーカー、分子・ゲノム所見、IHC、MSI/MMR/TMB、PD-L1、生殖細胞系列または体細胞のがん検査結果。",
        },
        treatmentMonitoring: {
          title: "治療モニタリング",
          description:
            "血算、腎機能、肝機能、電解質、甲状腺、凝固、その他がん治療中に一般的にモニタリングされる検査。",
        },
        otherRelevant: {
          title: "その他の関連結果",
          description:
            "主要なセクションに該当しない、異常値またはケアに関連する検査結果。",
        },
      },
      historyDialog: {
        titleTemplate: "{biomarker}の履歴",
        descriptionTemplate: "{count}件の測定値の推移を表示しています",
        empty: "利用可能なデータがありません",
        close: "閉じる",
      },
    },
    settings: {
      menu: {
        title: "設定",
        account: "アカウント",
        credits: "クレジット",
        appearance: "外観",
        language: "言語",
        connections: "連携",
        notifications: "通知",
        email: "メール",
        sessions: "セッション",
        password: "パスワード",
      },
      pages: {
        account: {
          title: "アカウント",
          avatar: "アバター",
          clickToChange: "アバターをクリックしてプロフィール画像を変更します。",
          nameEmail: "名前とメールアドレス",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "現在のサインイン",
          signedInAs: "現在は{email}でログインしています",
          deleteAccount: "アカウントを削除",
          deleteDescription: "アカウントと関連データを完全に削除します。",
          deleteDialog: {
            title: "最終確認",
            descriptionTemplate:
              "この操作は元に戻せません。確認のため、メールアドレス {email} を入力してください。",
            placeholderTemplate: "確認のため {email} を入力",
          },
          errors: jaAccountErrors,
        },
        credits: {
          title: "クレジット",
          description: "残高の確認、クレジット追加、最近の利用を表示します。",
          addCredits: {
            title: "クレジットを追加",
            description: "{provider}で安全に決済されます。",
            helper: "クレジットに有効期限はなく、AI分析の実行に利用できます。",
            cta: "Stripeでクレジットを追加",
          },
          history: {
            title: "最近の取引",
            description: "直近10件のクレジット更新。",
            empty: "まだ取引がありません。",
            headers: {
              date: "日付",
              type: "種類",
              description: "説明",
              amount: "数量",
            },
          },
        },
        appearance: {
          title: "外観",
          description:
            "アプリの見た目をカスタマイズします。昼用・夜間テーマの自動切り替えも設定できます。",
          largeText: {
            title: "大きな文字",
            description: "アプリ全体の文字サイズと余白を大きくします。",
          },
        },
        language: {
          title: "言語",
          description: "AI生成コンテンツと要約の言語を設定します。",
          hint: "この設定はAI生成コンテンツと要約の言語を決定します。",
          save: "設定を保存",
          saving: "保存中…",
          toasts: {
            invalidSelection: "言語の選択が無効です。",
            updated: "言語設定を更新しました。",
          },
        },
        connections: {
          title: "連携",
          description: "以下からアカウントを外部サービスと安全に連携できます。",
          status: {
            connectedOnTemplate: "接続日: {date}",
            notConnected: "未接続",
          },
          actions: {
            connect: "接続",
            disconnect: "切断",
            connecting: "接続中…",
            disconnecting: "切断中…",
          },
          toasts: {
            connectFailed: "接続に失敗しました。",
            disconnectFailed: "切断に失敗しました。",
          },
        },
        notifications: {
          title: "通知",
          description:
            "ケアの更新情報に関するPolarisからの通知方法を選択してください。",
          toasts: {
            unsupportedAction: "サポートされていない操作",
            channelsRequired: "配信チャネルを1つ以上選択してください。",
            updateFailed: "リマインダー設定を更新できませんでした。",
            updated: "リマインダー設定を更新しました。",
          },
          form: {
            cardTitle: "リマインダー設定",
            cardDescription:
              "頻度・配信チャネル・送信時間をまとめて管理します。",
            enableLabel: "リマインダーを有効にする",
            enableDescription:
              "リマインダーには、ドキュメント・AIサマリー・試験候補のデイリーダイジェストなどが含まれます。",
            cadenceLabel: "頻度",
            sendTimeLabel: "リマインダー送信時刻（UTC）",
            timezoneLabel: "タイムゾーン",
            timezoneFootnote:
              "選択したタイムゾーンは今後の配信にも利用されます。",
            channelsLabel: "配信チャネル",
            cadenceOptions: {
              daily: "毎日",
              weekly: "毎週",
              monthly: "毎月",
            },
            channelNames: {
              email: "メール",
              sms: "SMS",
              push: "プッシュ通知",
            },
            save: "設定を保存",
            saving: "保存中…",
          },
          upcoming: {
            title: "今後のスケジュール",
            description: "次回の送信予定と最近の配信状況を確認します。",
            nextReminder: "次回リマインダー",
            disabled: "現在、リマインダーは無効になっています。",
            recentTitle: "最近の配信",
            recentEmpty: "まだリマインダーの配信履歴はありません。",
            table: {
              headers: {
                scheduled: "予定",
                channel: "チャネル",
                status: "ステータス",
                sent: "送信",
              },
              statuses: {
                sent: "送信済み",
                failed: "失敗",
                pending: "保留中",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "エラー",
              errorDescription: "通知統計の読み込みに失敗しました。",
              cards: {
                totalTitle: "送信総数",
                totalSubtitle: "累計メール通知",
                deliveredTitle: "配信成功",
                deliveredSubtitle: "成功率 {rate}%",
                failedTitle: "失敗",
                failedSubtitle: "失敗率 {rate}%",
                pendingTitle: "保留中",
                pendingSubtitle: "配信待ち",
              },
              activity: {
                title: "最近のアクティビティ",
                description: "直近7日間のメール通知アクティビティ",
                legendDaily: "日別アクティビティ",
                legendSent: "送信",
                legendFailed: "失敗",
                emptyTitle: "最近のアクティビティはありません",
                emptySubtitle: "通知のアクティビティがここに表示されます",
              },
              quick: {
                title: "パフォーマンス指標",
                description: "メール配信のパフォーマンス指標",
                successRate: "配信成功率",
                avgDaily: "1日あたりの平均送信数",
                perDaySuffix: "/日",
                systemHealth: "システムの健全性",
                healthGood: "良好",
                healthNeedsAttention: "注意が必要",
              },
            },
            history: {
              errorTitle: "エラー",
              errorDescription: "通知履歴の読み込みに失敗しました。",
              headerTitle: "メール履歴",
              headerDescription: "メール通知の履歴と配信ステータスを表示",
              totalTemplate: "合計{count}件の通知",
              searchPlaceholder: "通知を検索…",
              statusPlaceholder: "ステータスで絞り込む",
              filterAll: "すべてのステータス",
              filterSent: "送信済み",
              filterFailed: "失敗",
              filterPending: "保留中",
              filterCancelled: "キャンセル済み",
              emptyTitle: "通知が見つかりません",
              emptyAdjustFilters: "フィルターを調整してください",
              emptyWillAppear: "通知が送信されると、ここに表示されます",
              loadMore: "さらに読み込む（近日対応）",
              item: {
                toPrefix: "宛先: ",
                sentTemplate: "{date}に送信",
                createdTemplate: "{date}に作成",
                showMore: "さらに表示",
                showLess: "表示を減らす",
                idLabel: "通知ID:",
                errorLabel: "エラー:",
                templateLabel: "テンプレート:",
              },
            },
          },
        },
        email: {
          title: "メール通知",
          description: "メール通知の受け取り方や購読内容を管理します。",
          cardTitle: "メール設定",
          cardDescription:
            "どのような内容を、いつメールで受け取るかを細かく調整できます。",
          save: "設定を保存",
          saving: "保存中…",
          unsavedChanges: "未保存の変更があります",
          toasts: {
            saveSuccess: "通知設定を更新しました。",
            saveError: "設定の更新に失敗しました。",
          },
          enableLabel: "メール通知を有効にする",
          enableDescription:
            "Polarisからの重要なお知らせをメールで受け取ります。",
          enableDescriptionTemplate: "{email} 宛てにメール通知を受け取る",
          frequencyLabel: "通知頻度",
          frequencyHelp:
            "どのくらいの頻度で通知を受け取りたいかを選択してください。",
          digestTimeLabel: "ダイジェスト配信時間",
          digestTimeHelp:
            "毎日のダイジェストメールを受け取りたい時刻を指定します。",
          categoriesLabel: "通知カテゴリ",
          categoriesDescription: "受け取りたい通知の種類を選択してください。",
          testEmail: {
            button: "テストメール",
            sendingLabel: "送信中…",
            firstNameFallback: "テストユーザー",
            successToast: "テストメールを送信しました。",
            errorToast: "テストメールの送信に失敗しました。",
          },
          frequencyOptions: {
            instant: "リアルタイム",
            daily: "毎日",
            weekly: "毎週",
            never: "受け取らない",
          },
          categories: {
            appointments: {
              name: "予約",
              description: "今後の診察や予約に関するお知らせを受け取ります。",
            },
            documents: {
              name: "ドキュメント",
              description:
                "新しい医療ドキュメントがアップロードされたときに通知します。",
            },
            messages: {
              name: "メッセージ",
              description: "ケアチームからの新着メッセージのアラート",
            },
            biomarkers: {
              name: "バイオマーカー",
              description:
                "検査結果など、バイオマーカーに関する通知を受け取ります。",
            },
            tasks: {
              name: "タスクとリマインダー",
              description: "タスクや期限に関するリマインダーを受け取ります。",
            },
            system: {
              name: "システム通知",
              description: "重要なシステム更新やアカウント通知をお送りします。",
            },
            marketing: {
              name: "お知らせ・アップデート",
              description: "新機能、ヒント、ニュースレターなどの最新情報です。",
            },
          },
        },
        password: {
          title: "パスワード",
          changeTitle: "パスワードを変更",
          changeDescription:
            "すでにパスワードを設定済みの場合は、ここから新しいパスワードに更新できます。パスワードを忘れてしまった場合は、下のリンクからリセットしてください。",
          resetTitle: "パスワードをリセット",
          resetDescription:
            "パスワードを忘れてしまった場合はここからリセットできます。GitHub や Google など外部サービスで登録した場合も、この画面からパスワードを新規設定できます。",
          resetCta: "パスワードをリセット ↗",
          dialog: {
            trigger: "パスワードを変更",
            title: "パスワードを変更",
            description:
              "パスワードを変更できます。新しいパスワードを設定してください。",
            fields: {
              currentPassword: "現在のパスワード",
              newPassword: "新しいパスワード",
              confirmNewPassword: "新しいパスワードの確認",
            },
            actions: {
              save: "変更を保存",
              saving: "保存中…",
            },
            toasts: {
              success:
                "パスワードを変更しました。他のセッションは無効化されました。",
              error: "予期しないエラーが発生しました。",
            },
          },
        },
        sessions: {
          title: "セッション",
          description:
            "必要に応じて、他のブラウザやデバイス上のログインセッションをすべてサインアウトできます。下には最近のセッションの一部が表示されます（すべてではない場合があります）。アカウントが侵害された可能性がある場合は、パスワードも更新してください。",
          errorLoading: "セッションの読み込み中にエラーが発生しました。",
          refresh: "更新",
          empty: "セッションが見つかりません。",
          toastSuccess: "他のセッションからサインアウトしました。",
          toastError: "予期しないエラーが発生しました。",
          revoke: {
            trigger: "他のセッションからサインアウト",
            title: "よろしいですか？",
            description:
              "他のセッションからサインアウトしますか？現在のセッション以外のすべてからサインアウトされます。",
            cancel: "キャンセル",
            confirm: "サインアウト",
            confirming: "サインアウト中…",
          },
          labels: {
            currentDevice: "現在のデバイス",
            ipAddress: "IPアドレス: {address}",
            unknownIp: "不明なIP",
            unknownSystem: "不明なシステム",
            unknownBrowser: "不明なブラウザ",
            lastActive: "最終アクティブ: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "タスクを追加",
        addTaskDisabled: "新しいタスクを追加できるのは管理者のみです。",
        adding: "追加中…",
        add: "追加",
        addPlaceholder: "{column}に追加",
        viewDetails: "詳細を見る",
        moveUp: "上へ移動",
        moveDown: "下へ移動",
        toPreviousColumn: "前の列へ",
        toNextColumn: "次の列へ",
        dragHandleDescription: "ドラッグハンドル",
        caregiver: "介護チームメンバー",
        unassigned: "未割り当て",
        noDueDate: "期限なし",
        due: "{date}まで",
        empty: {
          manage: "タスクはまだありません。追加して作業を見える化しましょう。",
          view: "このレーンにタスクはありません。",
        },
        reorderAriaLabel: "タスク「{title}」を並べ替え",
        normal: "通常",
        priority: {
          low: "低",
          normal: "通常",
          high: "高",
          urgent: "緊急",
        },
        keyboardInstructions: {
          grab: "ドラッグハンドルにフォーカスし、Enter または Space でタスクを掴みます。矢印キーで移動し、Escape でキャンセルします。",
          grabbed:
            "タスクを掴みました。矢印キーで列内/列間を移動し、Enter で確定、Escape でキャンセルします。",
        },
        form: {
          title: "タスク詳細",
          currentlyIn: "現在の列: {column}",
          titleLabel: "タイトル",
          priorityLabel: "優先度",
          dueDateLabel: "期限",
          descriptionLabel: "説明",
          selectPriorityPlaceholder: "優先度を選択",
          saveChanges: "変更を保存",
          saving: "保存中…",
          saveDueDate: "期限を保存",
          savingDueDate: "保存中…",
          clearDueDate: "期限をクリア",
          descriptionPlaceholder:
            "このタスクの背景や次のステップを追加してください。",
        },
        lanes: {
          tasks: "タスク",
          todo: "やること",
          inProgress: "進行中",
          review: "レビュー",
          done: "完了",
          notSet: "未設定",
        },
        laneDescriptions: {
          todo: "新規または未割り当てのサポート作業。",
          inProgress: "ケアチームメンバーがこれらのタスクに取り組んでいます。",
          done: "最近完了した作業とフォローアップ。",
        },
        summary: {
          lane: "レーン",
          assignee: "担当者",
          dueDate: "期限",
          priority: "優先度",
          notSet: "未設定",
        },
        activity: {
          title: "アクティビティ履歴",
          loading: "アクティビティを読み込み中…",
          empty: "まだアクティビティはありません。",
        },
        assignSelf: "自分に割り当て",
        clearAssignee: "担当者を解除",
        readOnly: {
          titleLabel: "タイトル",
          descriptionLabel: "説明",
          noDetails: "追加の詳細はまだありません。",
          notice:
            "このタスクを表示することはできますが、管理アクセス権を持つ介護者のみが編集できます。",
        },
        errors: {
          "patient-id-required": "患者IDが必要です。",
          "permission-denied": "タスクを管理する権限がありません。",
          "title-required": "タスクのタイトルが必要です。",
          "invalid-column": "無効な列です。",
          "invalid-due-date": "無効な期限です。",
          "invalid-assignment": "無効な担当者の変更です。",
          "task-id-required": "タスクIDが必要です。",
          "invalid-description": "無効な説明です。",
          "invalid-priority": "無効な優先度です。",
          "no-changes": "変更がありません。",
          "unsupported-action": "未対応の操作です。",
        },
        relativeFallback: "まもなく",
      },
    },
  },
};
