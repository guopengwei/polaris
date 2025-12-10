import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

export const ja: TranslationDictionary = {
  languageName: "日本語",
  common: {
    home: "ホーム",
    actions: {
      signIn: "ログイン",
      signUp: "登録",
      getStarted: "無料で始める",
      startFreeToday: "今すぐ無料で始める",
      seeHowItWorks: "仕組みを見る",
    },
    languageSwitcher: {
      label: "言語",
      placeholder: "言語を選択",
    },
    passwordField: {
      show: "パスワードを表示",
      hide: "パスワードを非表示",
    },
    assistant: {
      breadcrumb: "アシスタント",
      heroTitle: "AIアシスタント ワークスペース",
      heroDescription:
        "会話を続けたり、ワンタップの質問を使ったりしながら、あなたの状況に合わせたAIからの回答をリアルタイムで受け取れます。",
      sidebar: {
        title: "会話",
        description:
          "以前のスレッドに戻ることも、新しく会話を始めることもできます。",
        newChatAria: "新しいチャットを開始",
        empty:
          "まだ会話はありません。新しいチャットを始めて、AIとの対話をスタートしましょう。",
      },
      header: {
        newConversation: "新しい会話",
        updatedAgo: "{distance}前に更新",
        readyFirstMessage: "最初のメッセージをお待ちしています",
        messagesCount: "{count}件のメッセージ",
      },
      input: {
        placeholder:
          "要約や次の一歩、フォローアップなど、気になることをアシスタントに相談してみてください…",
      },
      toasts: {
        sendFailed:
          "メッセージを送信できませんでした。もう一度お試しください。",
        selectConversation: "メッセージを送る前に会話を選択してください。",
        waitStreaming: "現在の応答が終わるまで少しお待ちください。",
      },
      stats: {
        online: "オンライン・対応中",
        idle: "待機中",
        prompts: "プロンプト",
        responses: "応答",
        thisWeek: "今週",
        flagged: "フラグ付き",
        biomarkers: "バイオマーカー",
        latestDoc: "最新のドキュメント:",
        untitled: "タイトルなし",
        nextEvent: "次の予定:",
        onDate: "に",
      },
      empty: {
        title: "会話を始めましょう",
        description:
          "ドキュメントについて質問したり、次の診察に向けて準備したり、ご家族やサポートチームと共有しやすい要約をお願いしたりできます。AIアシスタントが、どのステップでもそばで支えます。",
        features: {
          documentAnalysis: "文書の分析",
          visitPreparation: "受診前の準備",
          healthSummaries: "健康状態のサマリー",
          biomarkerInsights: "バイオマーカーのインサイト",
        },
      },
    },
  },
  landing: {
    hero: {
      badge: "研究と臨床試験に関するガイダンス",
      title: "自信を持って健康の旅を進めましょう",
      highlight: "あなたの旅、あなたの決断、私たちのサポート",
      description:
        "Polarisは、あなたとあなたの大切な人をサポートするためにここにいます。私たちの思いやりのあるAIは、明確でパーソナライズされた洞察を提供し、健康に関する情報に基づいた自信のある決断を、あらゆる段階で下せるようにします。",
      primaryCta: "旅を始める",
      secondaryCta: "私たちの支援について学ぶ",
      trustBadges: [
        "いつでも無料で始められます",
        "クレジットカードは必要ありません",
        "あなたのプライバシーは私たちの最優先事項です",
      ],
    },
    patients: {
      badge: "患者様とご家族様へ",
      heading: "より良い治療選択肢を一緒に見つけましょう。",
      description:
        "高度なAI分析とサポートネットワークの温かさを組み合わせることで、Polarisは診断の理解から新しい希望をもたらす臨床試験の探索まで、あなたのパートナーとなります。",
      cta: "患者の旅を始める",
      features: {
        aiCompanion: {
          title: "あなたのパーソナルAIヘルスコンパニオン",
          description:
            "あなたのAIコンパニオンは、あなたの完全な健康履歴を聞き、理解するためにここにいます。研究を明確にし、検査結果を説明し、予約の準備をし、パーソナライズされた治療選択肢や臨床試験へと優しく導きます。",
        },
        supportTeam: {
          title: "あなたのサポートサークル、いつも近くに",
          description:
            "この旅であなたは決して一人ではありません。家族や友人を簡単に招待して、予約の管理、進捗の追跡、そして重要な決断を一緒に行うのを手伝ってもらいましょう。",
        },
        documentHub: {
          title: "あなたの安全なドキュメントハブ",
          description:
            "医療文書をアップロード、整理、共有するための安全でシンプルな場所です。検査結果から画像レポートまで、必要なときにいつでもすべてが整理され、アクセスできます。",
        },
      },
    },
    caregivers: {
      badge: "サポートチームの皆様へ",
      heading: "明確さと自信を持って、大切な人をサポートしましょう。",
      description:
        "あなたが家族、友人、またはプロの介護者であっても、Polarisは最高のサポートを提供するために必要なツールと洞察を提供します。",
      cta: "サポートチームに参加する",
      features: {
        monitor: {
          title: "彼らの旅の明確なビュー",
          description:
            "単一の共有ダッシュボードには、あなたを招待したすべての患者のステータスが表示されるため、電話やテキストメッセージを送信することなく、一目で最新情報を確認できます。",
        },
        coordinate: {
          title: "シームレスなケア連携",
          description:
            "患者と直接かつ安全に通信します。症状、投薬、予約に関するリアルタイムの更新をすべて1か所で受け取ります。",
        },
        assistant: {
          title: "あなたのチームのためのAIアシスタント",
          description:
            "データに基づいた洞察と傾向分析を受け取り、医師の診察に備えます。何を質問し、どのように彼らを最もよくサポートするかを知っていることで、自信を持ってください。",
        },
      },
    },
    howItWorks: {
      heading: "始めるのは簡単です",
      description:
        "複雑な設定やトレーニングは必要ありません。ケアの調整を開始するための簡単な手順がいくつかあります。",
      steps: {
        create: {
          step: "1",
          title: "アカウントを作成する",
          description:
            "患者またはサポートチームのメンバーとしてサインアップするのは迅速かつ簡単です。2分もかかりません。",
        },
        connect: {
          step: "2",
          title: "ケアサークルを接続する",
          description:
            "患者は家族、友人、または介護者をサークルに招待できます。サポートチームのメンバーは、招待を承諾するだけで接続できます。",
        },
        manage: {
          step: "3",
          title: "一緒に健康の旅を管理する",
          description:
            "ドキュメントのアップロード、症状の追跡、安全なメッセージング、そして役立つAI搭載の洞察の受信を開始します。",
        },
      },
    },
    testimonials: {
      heading: "希望とエンパワーメントの実際の物語",
      description:
        "Polarisで新しい道を見つけた患者様とご家族様の声をお聞きください。",
      list: {
        sarah: {
          quote:
            "Polarisは、自分では決して見つけられなかった臨床試験を見つけてくれました。AIは、それが私の特定の状況にどのように役立つかを理解するのを助けてくれ、私の家族は私の決断をサポートするためにそこにいました。それは私たちに多くの希望をもたらしました。",
          author: "サラ・M",
          role: "患者",
        },
        david: {
          quote:
            "AI分析により、母の医師が考慮していなかった新しい治療アプローチが明らかになりました。私たちはその情報を次の予約に持っていき、それが彼女の治療計画に前向きな変化をもたらしました。",
          author: "デビッド・L",
          role: "息子＆サポーター",
        },
        jennifer: {
          quote:
            "毎週、Polarisは父の状態に関連する最新の研究を提供してくれます。私たちは、人生を変える可能性のある選択肢を見逃していないことを知って、とても力づけられています。ダッシュボードは、私たちの家族全員を同じページに保ちます。",
          author: "ジェニファー・K",
          role: "娘＆ケアコーディネーター",
        },
      },
    },
    cta: {
      heading: "今日からより良い治療選択肢への旅を始めましょう。",
      description:
        "AI搭載の研究と臨床試験のマッチングを通じて新しい希望を見つけている患者のコミュニティに参加し、家族や友人の愛とサポートに囲まれましょう。",
      primaryCta: "無料で旅を始める",
      secondaryCta: "アカウントにサインイン",
      footnote:
        "無料で始められます • クレジットカードは必要ありません • あなたが管理します",
    },
    footer: {
      description:
        "思いやりのあるAIとコミュニティのサポートで、あなたとあなたの大切な人がより健康になるための道をナビゲートするのを助けます。",
      product: {
        title: "製品",
        links: {
          patients: "患者様とご家族様へ",
          support: "サポートチームの皆様へ",
          features: "特徴",
          pricing: "価格",
        },
      },
      company: {
        title: "会社",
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
          docs: "ドキュメンテーション",
          help: "ヘルプセンター",
          contact: "お問い合わせ",
        },
      },
      legal:
        "© {year} {app}。全著作権所有。このサービスは情報提供のみを目的としており、専門的な医療アドバイス、診断、または治療の代替となるものではありません。医療状態に関するご質問は、必ず医師または他の資格のある医療提供者にご相談ください。",
    },
  },
  legal: {
    documents: legalDocuments.ja,
  },
  auth: {
    common: {
      emailLabel: "メールアドレス",
      passwordLabel: "パスワード",
      nameLabel: "氏名",
      newPasswordLabel: "新しいパスワード",
      confirmPasswordLabel: "新しいパスワードの確認",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "パスワードを入力してください",
      namePlaceholder: "氏名を入力してください",
      forgotPasswordLink: "パスワードをお忘れですか？",
      backToSignIn: "サインインに戻る",
      orContinue: "または続ける",
      socialLoginWith: "{provider} で続ける",
      sessionExpired:
        "セキュリティのため、セッションの有効期限が切れました。続行するには再度サインインしてください。",
    },
    signIn: {
      title: "おかえりなさい",
      description: "アカウントにサインインして、旅を続けてください。",
      button: "サインイン",
      buttonLoading: "サインイン中...",
      noAccount: "アカウントをお持ちではありませんか？",
      noAccountCta: "今すぐ作成",
    },
    signUp: {
      title: "アカウントを作成",
      description:
        "私たちのコミュニティに参加して、パーソナライズされた健康に関する洞察とサポートを手に入れましょう。無料で始められます。",
      roleLegend: "本日はどのような立場でご参加ですか？",
      roleHelper:
        "これにより、お客様の体験をパーソナライズすることができます。「サポートチーム」には、家族、友人、およびケアを支援するすべての人が含まれます。",
      roles: {
        patient: {
          label: "私は患者または家族です",
          description:
            "私自身または愛する人のために健康の旅をナビゲートしています。",
        },
        caregiver_support: {
          label: "私はサポートチームのメンバーです",
          description: "私はケアとサポートを提供することで誰かを助けています。",
        },
      },
      button: "アカウントを作成",
      buttonLoading: "アカウントを作成中...",
      terms: {
        template:
          "続行することにより、お客様は当社の{terms}および{privacy}に同意したものとみなされます。",
        agreement:
          "私は{terms}と{privacy}を読み、同意し、{medicalDisclaimer}を承認します。",
        termsLabel: "利用規約",
        privacyLabel: "プライバシーポリシー",
        medicalDisclaimerLabel: "医療免責事項",
      },
      hasAccount: "すでにアカウントをお持ちですか？",
      hasAccountCta: "こちらからサインイン",
    },
    forgotPassword: {
      title: "パスワードをお忘れですか？",
      description:
        "問題ありません。以下にメールアドレスを入力してください。リセット用のリンクをお送りします。",
      placeholder: "メールアドレスを入力してください",
      button: "リセットリンクを送信",
      buttonLoading: "送信中...",
    },
    resetPassword: {
      title: "新しいパスワードを設定",
      description:
        "アカウント用に新しい強力なパスワードを作成してください。8文字以上である必要があります。",
      button: "パスワードをリセット",
      buttonLoading: "リセット中...",
    },
    completeProfile: {
      titleTemplate: "ようこそ、{name}さん！プロフィールを設定しましょう。",
      description:
        "さらにいくつかの詳細情報をご提供いただくことで、お客様の体験を調整し、適切なリソースに接続することができます。",
      roleLegend: "あなたの主な役割は何ですか？",
      roleHelper:
        "これにより、お客様がPolarisをどのように使用されるかを理解することができます。これは後でいつでも変更できます。",
      button: "プロフィールを完成させる",
      buttonLoading: "保存中...",
    },
  },
  notFound: {
    message: "おっと！そのページは見つかりません。",
    detail:
      "お探しのページは存在しないか、移動された可能性があります。元の場所に戻りましょう。",
  },
  todos: {
    title: "タスク",
    addTask: "タスクを追加",
    createTaskTitle: "新しいタスクを作成",
    createTaskDescription: "詳細、優先度、期日を含む新しいタスクを追加します。",
    noTasksFound: "タスクが見つかりません",
    noTasksFoundDetail:
      "フィルタを調整するか、新しいタスクを作成してください。",
    filters: {
      allTasks: "すべてのタスク",
      overdue: "期限切れ",
      dueToday: "今日が期限",
      thisWeek: "今週",
      completed: "完了済み",
      allPriorities: "すべての優先度",
      urgent: "緊急",
      high: "高",
      normal: "普通",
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
      taskTitle: "タスクのタイトル",
      taskTitlePlaceholder: "タスクの説明を入力",
      priority: "優先度",
      selectPriority: "優先度を選択",
      category: "カテゴリ",
      selectCategory: "カテゴリを選択",
      dueDate: "期日（任意）",
      notes: "メモ（任意）",
      notesPlaceholder: "追加の詳細や指示を記入",
      addTask: "タスクを追加",
      addingTask: "追加中...",
    },
    item: {
      overdueBy: "期限切れ",
      due: "期限",
    },
  },
  userNav: {
    homePage: "ホームページ",
    accountSettings: "アカウント設定",
    adminPanel: "管理者パネル",
    logout: "ログアウト",
    avatarAlt: "ユーザーのアバター",
  },
  admin: {
    nav: {
      dashboard: "ダッシュボード",
      users: "ユーザー",
      patients: "患者",
      systemSettings: "システム設定",
      roles: "ロール",
      permissions: "権限",
      settings: "設定",
      cache: "キャッシュ管理",
    },
    userMenu: {
      accountSettings: "アカウント設定",
      logout: "ログアウト",
      avatarAlt: "ユーザーのアバター",
    },
    dashboard: {
      metaTitle: "ダッシュボード",
      breadcrumb: "ダッシュボード",
      greetingTemplate: "👋 こんにちは、{name}",
      description:
        "マーケットプレイスの運用、キャンペーン、エクスポート、支払いをモニタリングします。",
      metrics: {
        totalCampaigns: {
          title: "総キャンペーン数",
          helper: "追跡中のマーケットプレイスプログラム",
        },
        activeConsents: {
          title: "有効な同意",
          helper: "キャンペーン全体の患者同意",
        },
        pendingExports: {
          title: "保留中のエクスポート",
          helper: "キューまたは処理中のジョブ",
        },
        pendingPayouts: {
          title: "保留中の支払い",
          helper: "処理待ちのエントリ",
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
        lastExportEmpty: "エクスポートなし",
        statusSelectLabel: "キャンペーンステータスを選択",
        queuePayouts: {
          idle: "支払いをキューに追加",
          pending: "追加中…",
        },
      },
      recentConsents: {
        title: "最近の同意",
        description: "患者の同意を確認し、手動エクスポートを実行します。",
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
        title: "監査アクティビティ",
        description: "最新のマーケットプレイスイベント",
        realtime: "リアルタイム",
        empty: "監査ログはまだありません。",
        actorSystem: "システム",
        viewFullLog: "監査ログをすべて表示",
      },
      exportJobs: {
        title: "エクスポートジョブ",
        description: "キューまたは処理中のキャンペーンエクスポート",
        empty: "エクスポートジョブがありません。",
        requestedByTemplate: "{name} が依頼",
        created: "作成",
        completed: "完了",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "支払いバッチ",
        description: "最近の支払い送信",
        empty: "支払いバッチはまだありません。",
        batchLabelTemplate: "バッチ {id}",
        itemCountTemplate: "{count} 件",
        submitted: "送信",
        notes: "メモ",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "キャンペーンステータスを更新しました",
        statusUpdateFailed: "ステータスを更新できませんでした",
        payoutQueued: "支払いバッチをキューに追加しました",
        payoutQueueFailed: "支払いをキューに追加できませんでした",
        exportRequested: "エクスポートをリクエストしました",
        exportRequestFailed: "エクスポートをリクエストできませんでした",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "AI アシスタント会話（閲覧のみ）",
      bannerDescription:
        "患者のアシスタント会話履歴を表示しています。サポートメンバーは代わりに送信できません。",
      cardTitle: "AI アシスタント",
      cardDescription: "患者と AI アシスタントの会話を確認します。",
      empty: "患者はまだアシスタントとの会話を開始していません。",
      sidebarTitle: "会話",
      threadFallbackTitle: "無題の会話",
      startedTemplate: "{distance} に開始",
      selectThread: "会話を選択してメッセージを見る",
      noMessages: "この会話にはメッセージがありません。",
      readOnlyNote:
        "閲覧専用です。サポートメンバーはこのスレッドで送信できません。",
    },
    messages: {
      noThreadTitle: "メッセージスレッド",
      noThreadDescription:
        "この患者のスレッドはまだありません。最初のメッセージ送信時に作成されます。",
      conversationTitleTemplate: "{name} との会話",
      unreadBadgeTemplate: "{count} 件の未読",
      emptyState: "メッセージがありません。下で会話を始めてください。",
      senderLabels: {
        patient: "患者",
        you: "あなた",
      },
      statusLabels: {
        read: "既読",
        sent: "送信済み",
      },
      selectThreadPrompt: "会話を選択してメッセージを見る",
      quickRepliesLabel: "クイック返信:",
      quickRepliesPlaceholder: "テンプレートを選択",
      textareaPlaceholder: "メッセージを入力...",
      send: "送信",
      sending: "送信中...",
      cannedResponses: {
        followUp: {
          label: "フォローが必要",
          content:
            "こんにちは、フォローアップが必要そうです。詳細を教えてください。",
        },
        documentsReviewed: {
          label: "書類を確認しました",
          content:
            "書類を確認しました。問題ありません。質問があればお知らせください。",
        },
        appointmentReminder: {
          label: "予約リマインダー",
          content: "次の予約のリマインダーです。参加できるかご確認ください。",
        },
        thankYou: {
          label: "ありがとうございます",
          content:
            "情報を共有してくれてありがとう。確認して、すぐに返信します。",
        },
      },
      formatRelativeFallbacks: {
        unknown: "不明",
        recently: "最近",
      },
      threadStartedTemplate: "{distance} に開始",
      noConversationSelected: "会話を選択してメッセージを見る",
    },
  },
  dashboard: {
    title: "ダッシュボード",
    uploadDocument: "ドキュメントをアップロード",
    reviewTimeline: "タイムラインを確認",
    inviteSupportTeam: "サポートチームのメンバーを招待",
    getSecondOpinion: "セカンドオピニオン",
    greeting: "こんにちは、{preferredName}さん！",
    sidebar: {
      patientHub: "患者ハブ",
      carePlanVersionTemplate: "ケアプラン v{version}",
      items: {
        overview: "概要",
        supportTeam: "サポートチーム",
        documents: "ドキュメント",
        selfReports: "セルフレポート",
        todos: "タスクリスト",
        timeline: "タイムライン",
        biomarkers: "バイオマーカー",
        guidelines: "ガイドライン",
        deepSearch: "ディープサーチ",
        trials: "臨床試験",
        assistant: "アシスタント",
        marketplace: "R&D 連携",
      },
    },
    sidebarCaregiver: {
      supportHub: "サポートチーム",
      patientsCountTemplate: "患者（{count}）",
      items: {
        overview: "概要",
        myPatients: "担当患者",
        todos: "タスクリスト",
        messages: "メッセージ",
      },
      roleCard: {
        title: "サポートチームの役割",
        description:
          "患者の健康データにアクセスでき、安全なメッセージ機能でやり取りできます。",
      },
    },
    overview: {
      title: "あなたのダッシュボード",
      breadcrumb: "概要",
      welcomeBack: "おかえりなさい",
      healthSummary: "現在の健康状態の概要です。",
      pendingReviews: "今後のタスク",
      document: "ドキュメント",
      documents: "ドキュメント",
      upcomingEvents: "今後のイベント",
      none: "なし",
      assistantStatus: "ガイドライン解析のステータス",
      ready: "準備完了",
      wakingUp: "起動中",
      totalDocuments: "総ドキュメント数",
      timelineEventsTracked: "追跡中のタイムラインイベント",
      biomarkersTracked: "追跡中のバイオマーカー",
      selfReportsThisWeek: "今週の自己報告",
      latestDocuments: "最新のドキュメント",
      latestDocumentsDescription:
        "最近追加されたドキュメントとそのステータス。",
      buildYourHealthRecord: "健康記録を作成する",
      buildYourHealthRecordDescription:
        "最初の医療記録をアップロードすることから始めましょう。Polarisが自動的に整理し、要約とタイムラインのエントリを生成します。",
      uploadDocumentAction: "ドキュメントをアップロード",
      autoExtractTip:
        "Polarisは診断、薬剤、バイオマーカーを自動抽出し、数秒でハブ全体に表示します。",
      untitledDocument: "無題のドキュメント",
      uploaded: "アップロード済み",
      recentTimelineEvents: "最近のタイムラインイベント",
      recentTimelineEventsDescription:
        "あなたの健康の旅からの主要なマイルストーンと活動。",
      timelineStartsHere: "あなたの健康タイムラインはここから始まります",
      timelineStartsHereDescription:
        "ドキュメントを追加すると、主要なマイルストーンが自動的に表示されます。予定や治療などの独自のイベントを追加することもできます。",
      openTimeline: "タイムラインを開く",
      visitBrief: "訪問概要が必要ですか？",
      visitBriefDescription:
        "次回の予約のために印刷可能な要約を生成するために、タイムラインエントリを開始します。",
      createTimelineEntry: "タイムラインエントリを作成",
      biomarkerHighlights: "バイオマーカーのハイライト",
      biomarkerHighlightsDescription: "最新の検査結果とAIによる洞察。",
      trackedBiomarker: "追跡中のバイオマーカー",
      trackedBiomarkers: "追跡中のバイオマーカー",
      flaggedValue: "フラグ付きの値",
      flaggedValues: "フラグ付きの値",
      trackFirstBiomarker: "最初のバイオマーカーを追跡する",
      trackFirstBiomarkerDescription:
        "最近の検査結果を記録して傾向を追跡し、重要な変化に関するAIによるアラートを受け取ります。",
      logBiomarker: "バイオマーカーを記録",
      baselineLabsTip:
        "過去90日間のベースライン検査結果を持参してください—Polarisは範囲外の値を即座に強調表示します。",
      observed: "観察日",
      range: "範囲",
      selfReportedNotes: "自己報告ノート",
      selfReportedNotesDescription: "最近の症状のエントリとメモ。",
      entryLogged: "記録されたエントリ",
      entriesLogged: "記録されたエントリ",
      categoryTracked: "追跡中のカテゴリ",
      categoriesTracked: "追跡中のカテゴリ",
      highSeverityNote: "重要度の高いメモ",
      highSeverityNotes: "重要度の高いメモ",
      captureHowYouFeel: "あなたの気分を記録しましょう",
      captureHowYouFeelDescription:
        "短い毎日のメモは、あなたのケアチームが何が効果的かを確認するのに役立ちます。症状、気分、または薬の効果から始めましょう。",
      addSelfReport: "自己報告を追加",
      sharingPatternTip:
        "サポートチームとパターンを共有しますか？メモにタグを付けて、彼らがブリーフィングで更新情報を受け取るようにします。",
      symptom: "症状：",
      unableToLoadDashboard: "ダッシュボードを読み込めません",
      unableToLoadDashboardDescription:
        "ページを更新するか、しばらくしてからもう一度お試しください。",
      workflowIllustrations: {
        title: "Polaris ジャーニー",
        description:
          "生の医療記録を 3 つのステップで、構造化されたタイムライン、バイオマーカーダッシュボード、明確な臨床ガイダンスへと変換します。",
        cta: "はじめる",
        steps: {
          uploadRecords: {
            title: "記録をアップロード",
            description:
              "画像、メモ、検査レポートをドラッグ＆ドロップ。Polaris が各ページを構造化し、バイオマーカーや投薬、受診コンテキストを自動抽出します。",
            badge: "ドキュメント",
          },
          seeTimeline: {
            title: "タイムラインを確認",
            description:
              "各ドキュメントが Polaris タイムラインに反映され、重要なマイルストーンやバイオマーカーを強調。スプレッドシートなしでトレンドを把握できます。",
            badge: "タイムライン",
          },
          reviewGuidelines: {
            title: "ガイドラインを参照",
            description:
              "NCCN/ESMO スタイルの包括的なガイダンスが自分に当てはまる内容を整理し、未完了の検査を示し、質の高い面談準備を支援します。",
            badge: "ガイドライン",
          },
        },
        advanced: {
          title: "高度なツール",
          badge: "プロ機能",
          description: "より深いリサーチとケア計画を支えるコパイロット。",
          tools: {
            secondOpinion: {
              title: "セカンドオピニオンブリーフ",
              description:
                "Polaris 記録を臨床家向けサマリーにまとめ、重要なバイオマーカーや質問、推奨フォローアップを提示します。",
              tag: "ケアレビュー",
              highlights: ["受診サマリー", "専門医への質問"],
            },
            deepSearch: {
              title: "Deep Search ワークスペース",
              description:
                "ドキュメント、最新リサーチ、リファレンスデータセット全体にわたる複雑な質問に応え、Polaris がすべての回答ソースを明示します。",
              tag: "リサーチ",
              highlights: ["横断的な回答", "保存されたインサイト"],
            },
            trialMatching: {
              title: "治験マッチング",
              description:
                "バイオマーカー、診断、地域、治療ラインに合致する精密医療の治験を即座にスキャンします。",
              tag: "新しい選択肢",
              highlights: ["適格性フィルター", "ワンクリック追跡"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "サポートチームのダッシュボード",
      breadcrumb: "概要",
      welcomeBack: "おかえりなさい、{name}さん！",
      supportingPatient: "{count}人の患者をサポートしています。",
      supportingPatients: "{count}人の患者をサポートしています。",
      description:
        "ここは招待の管理、更新の確認、安全なコミュニケーションを行うためのスペースです。",
      activePatients: "アクティブな患者",
      secureAccess: "安全なアクセス権があります",
      pendingInvitations: "保留中の招待",
      waitingResponse: "あなたの返信を待っています",
      unreadThreads: "未読のスレッド",
      newMessages: "確認する新しいメッセージ",
      activePatientsCount: "アクティブな患者（{count}人）",
      secureAccessDescription: "以下の患者に安全にアクセスできます。",
      readyToSupport: "サポート準備完了",
      readyToSupportDescription:
        "患者があなたのケアチームへの参加招待を承諾すると、ここに表示されます。",
      pendingInvitationsCount: "保留中の招待（{count}件）",
      acceptInvitations:
        "これらの招待を承諾して、彼らの健康の旅に協力し始めましょう。",
      allCaughtUp: "すべて対応済み",
      noPendingInvitations: "現在、保留中の招待はありません。",
      relationship: "関係：",
      unreadMessages: "未読メッセージ",
      upToDate: "最新",
      joined: "参加済み",
      invited: "招待済み",
      viewMessages: "メッセージを表示",
      manageAccess: "アクセスを管理",
      invitationPending: "招待保留中",
      reviewInvitation: "招待を確認",
      justNow: "たった今",
    },
    documents: {
      title: "ドキュメントハブ",
      breadcrumb: "ドキュメント",
      pageTitle: "あなたのドキュメントハブ",
      pageDescription:
        "ここはすべての健康記録のための中央スペースです。ステータスを追跡し、生成されるAIによる洞察を確認します。",
      upload: {
        dragDrop: "ここにドキュメントをドラッグ＆ドロップ、または ",
        browse: "ファイルを選択",
        acceptsTemplate: "PDF／JPEG／PNG に対応・各 {size}MB まで",
        features: {
          triage: {
            title: "スマート振り分け",
            description:
              "アップロード後、ドキュメントは直ちにAI抽出のキューに投入されます。",
          },
          storage: {
            title: "安全なストレージ",
            description:
              "ファイルは保存時に暗号化され、Cloudflare のリージョンから外に出ることはありません。",
          },
        },
        messages: {
          invalidTypeTemplate:
            "{file} はサポートされていないファイル形式です。",
          tooLargeTemplate: "{file} は {size}MB の上限を超えています。",
          successTemplate: "{file} のアップロードが完了しました。",
          unexpectedResponse: "予期しないサーバー応答が返されました。",
          uploadFailed: "アップロードに失敗しました。もう一度お試しください。",
          unreachable: "サーバーに接続できませんでした。",
        },
      },
      detail: {
        metaTitle: "ドキュメント",
        metaTitleDocument: "ドキュメント",
        breadcrumb: "ドキュメント",
        breadcrumbDocument: "ドキュメント詳細",
        backToDocuments: "ドキュメントに戻る",
        document: "ドキュメント",
        documentDetail: "ドキュメント詳細",
        uploaded: "アップロード済み",
        source: "ソース",
        assistantQuickTake: "アシスタントのクイックテイク",
        notSummarized:
          "このドキュメントはまだ要約されていません。取り込みを再試行して、物語形式のビューを生成してください。",
        tokensProcessed: "{count}個のトークンが処理されました",
        highlightedFindings: "ハイライトされた所見",
        fullText: "全文",
        clinicalNotes: "臨床ノート",
        original: "オリジナル",
        inlineViewer: "インラインビューア",
        structuredTextNotAvailable:
          "このドキュメントの構造化テキストはまだ利用できません。OCRが完了したら、取り込みを再試行してください。",
        reviewTab: "レビュー",
        reviewInstructions:
          "下のMarkdown要約を編集してください。変更内容は「全文」タブに表示されるGeminiの出力を置き換えます。",
        reviewPlaceholder:
          "患者とアシスタントに読んでほしい整形済みMarkdownを入力してください。",
        markAsReviewed: "レビュー済みにする",
        reviewOptionalLabel: "任意の手順",
        notReviewedYet: "まだレビューされていません。",
        reviewStatusNotReviewed: "未レビュー",
        reviewedByCareTeam: "ケアチームがレビュー済み",
        reprocessWithGemini: "Geminiで再処理",
        reprocessing: "再処理中…",
        extractionDetails: "抽出の詳細",
        extractionModelLabel: "モデル",
        extractionLatencyLabel: "レイテンシ",
        extractionFileSizeLabel: "ファイルサイズ",
        extractionStrategyLabel: "戦略",
        extractionReviewedLabel: "レビュー状況",
        manualReviewLabel: "手動レビュー",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Gemini 画像",
        downloadOriginal: "オリジナルをダウンロード",
        addNotePlaceholder: "メモや観察を追加...",
        contextOptional: "コンテキスト（オプション）",
        useSelectedText: "選択したテキストを使用",
        pasteExcerptPlaceholder:
          "関連する抜粋を貼り付けるか、Polarisにハイライトをキャプチャさせます。",
        maxCharacters: "最大500文字。選択内容はメモと一緒に保存されます。",
        saving: "保存中...",
        saveNote: "メモを保存",
        notesAndHighlights: "メモとハイライト",
        noAnnotations:
          "まだ注釈はありません。要点や質問をキャプチャして、ケアチームと話し合ってください。",
        added: "追加済み",
        documentMetadata: "ドキュメントのメタデータ",
        operationalDetails: "運用詳細と追跡。",
        priority: "優先度",
        version: "v{version}",
        uploadedLabel: "アップロード済み",
        checksum: "チェックサム",
        lastUpdate: "最終更新",
        archived: "アーカイブ済み",
        downloadOriginalButton: "オリジナルをダウンロード",
        openInNewTab: "新しいタブで開く",
        documentDetails: "ドキュメントの詳細",
        titleLabel: "タイトル",
        titlePlaceholder: "例：MRIレポート",
        documentTypeLabel: "ドキュメントタイプ",
        documentTypePlaceholder: "検査結果、画像、紹介状...",
        saveChanges: "変更を保存",
        retryIngestion: "取り込みを再試行",
        jobStatus: {
          completed: "完了",
          failed: "失敗",
          canceled: "キャンセル",
          needsManualReview: "手動レビュー必要",
          queued: "キュー待機中",
          processing: "処理中...",
          contentIngestion: "コンテンツ取り込み中...",
          geminiExtraction: "Gemini抽出中...",
          structuredExtraction: "構造化抽出中...",
          entityPersistence: "エンティティ保存中...",
        },
        requeuing: "再キューイング中...",
        retryIngestionDescription:
          "このドキュメントを取り込みキューに再送信します。処理が滞っている場合や最近失敗した場合に使用します。",
        returnToStandardPriority: "標準優先度に戻す",
        escalateToHighPriority: "高優先度に引き上げる",
        standardPriorityDescription:
          "標準優先度は、通常のバッチキューを介してドキュメントをルーティングします。",
        highPriorityDescription:
          "高優先度は、ドキュメントを優先キューに移動します。",
        updating: "更新中...",
        dangerZone: "危険地帯",
        dangerZoneDescription:
          "削除すると、このドキュメントと関連する洞察が削除されます。",
        deleteDocument: "ドキュメントを削除",
        deleteDocumentTitle: "このドキュメントを削除しますか？",
        deleteDocumentDescription:
          "この操作は元に戻せません。元のファイル、注釈、AIの洞察は削除されます。",
        cancel: "キャンセル",
        delete: "削除",
        deleting: "削除中...",
        aiInsight: "AIの洞察",
        summariesGenerated:
          "充実したドキュメントコンテンツから生成された要約。",
        notProcessed:
          "このドキュメントはまだアシスタントによって処理されていません。",
        tokensProcessedLabel: "処理されたトークン：{count}",
        processingHistory: "処理履歴",
        queueAttempts: "キューの試行、再試行、エラー情報。",
        noJobs: "このドキュメントにはまだジョブが記録されていません。",
        queued: "キューに追加済み",
        status: "ステータス",
        attempts: "試行回数",
        completed: "完了",
        error: "エラー",
        extractedEntities: "抽出されたエンティティ",
        structuredValues: "分析中にキャプチャされた構造化された値。",
        noEntities: "構造化されたエンティティは抽出されませんでした。",
        type: "タイプ",
        value: "値",
        confidence: "信頼度",
        revisionHistory: "改訂履歴",
        loggedActions:
          "このドキュメントのログに記録されたアクションとバージョンイベント。",
        exportAudit: "監査のエクスポート（CSV）",
        noRevisions: "まだ改訂イベントは記録されていません。",
      },
      list: {
        error: {
          title: "ドキュメントの読み込み中に問題が発生しました。",
          retryLabel: "再試行",
        },
        filters: {
          all: "すべて",
          pending: "保留中",
          processing: "処理中",
          manual_review: "手動レビュー",
          ready: "完了",
          failed: "失敗",
          archived: "アーカイブ済み",
        },
        table: {
          document: "ドキュメント",
          status: "ステータス",
          priority: "優先度",
          uploaded: "アップロード日時",
          queueStatus: "キューの状態",
          summary: "要約",
          aiStatus: "AI ステータス",
          queueStatusNoJobs: "保留中のジョブはありません",
          queueStatusWaitingTemplate: "{time} から解析待ちです",
          queueStatusNotAvailable: "該当なし",
          summaryAwaiting: "AI 要約を生成しています",
          aiInsight: "AI インサイト",
          documentUntitled: "無題のドキュメント",
          documentUnknownType: "不明な種類",
          mobileViewDetails: "詳細を表示",
          mobileDownload: "ダウンロード",
          mobileShowingTemplate: "{count} 件のドキュメントを表示中",
        },
        empty: {
          message:
            "現在のフィルターに一致するドキュメントがありません。別のステータスを選択してみてください。",
        },
        rowActions: {
          ariaLabel: "ドキュメントの操作を開く",
          viewDetails: "詳細を表示",
          downloadOriginal: "オリジナルをダウンロード",
          delete: "削除",
          confirmTitle: "ドキュメントを削除しますか？",
          confirmDescription:
            "この操作により、このドキュメントと関連するすべてのデータ（タイムラインのイベント、バイオマーカー、AI インサイト、注釈、キャッシュされた要約）が完全に削除されます。この操作は元に戻せません。",
          confirmCancel: "キャンセル",
          confirmDelete: "削除",
          confirmDeleting: "削除中…",
          toastDeleted: "ドキュメントを削除しました。",
        },
      },
    },
    assistant: {
      breadcrumb: "アシスタント",
      heroTitle: "AIアシスタント ワークスペース",
      heroDescription:
        "会話を続けたり、ワンタップの質問を使ったりしながら、あなたの状況に合わせたAIからの回答をリアルタイムで受け取れます。",
      sidebar: {
        title: "会話",
        description:
          "以前のスレッドに戻ることも、新しく会話を始めることもできます。",
        newChatAria: "新しいチャットを開始",
        empty:
          "まだ会話はありません。新しいチャットを始めて、AIとの対話をスタートしましょう。",
      },
      header: {
        newConversation: "新しい会話",
        updatedAgo: "{distance}前に更新",
        readyFirstMessage: "最初のメッセージをお待ちしています",
        messagesCount: "{count}件のメッセージ",
      },
      input: {
        placeholder:
          "要約や次の一歩、フォローアップなど、気になることをアシスタントに相談してみてください…",
      },
      toasts: {
        sendFailed:
          "メッセージを送信できませんでした。もう一度お試しください。",
        selectConversation: "メッセージを送る前に会話を選択してください。",
        waitStreaming: "現在の応答が終わるまで少しお待ちください。",
      },
      stats: {
        online: "オンライン・対応中",
        idle: "待機中",
        prompts: "プロンプト",
        responses: "応答",
        thisWeek: "今週",
        flagged: "フラグ付き",
        biomarkers: "バイオマーカー",
        latestDoc: "最新のドキュメント:",
        untitled: "タイトルなし",
        nextEvent: "次の予定:",
        onDate: "に",
      },
      empty: {
        title: "会話を始めましょう",
        description:
          "ドキュメントについて質問したり、次の診察に向けて準備したり、ご家族やサポートチームと共有しやすい要約をお願いしたりできます。AIアシスタントが、どのステップでもそばで支えます。",
        features: {
          documentAnalysis: "文書の分析",
          visitPreparation: "受診前の準備",
          healthSummaries: "健康状態のサマリー",
          biomarkerInsights: "バイオマーカーのインサイト",
        },
      },
    },
    messages: {
      breadcrumb: "メッセージ",
      pageTitle: "安全なメッセージ",
      pageDescriptionPatient:
        "サポートチームのメンバーと安心してやり取りできるスペースです。",
      pageDescriptionCaregiver:
        "担当している患者さんと安全に連絡を取り合うことができます。",
      threadsTitle: "会話",
      emptyThreads: {
        title: "まだ会話がありません",
        descriptionPatient:
          "まずはサポートメンバーをケアサークルに招待してみてください。",
        descriptionCaregiver:
          "患者さんからサポートチームへの招待が届くのをお待ちください。",
      },
      selectThread: {
        title: "会話を選択",
        description: "一覧から会話を選び、メッセージを表示します。",
      },
      threadItem: {
        noMessages: "まだメッセージはありません",
      },
      input: {
        label: "メッセージを入力",
        placeholder: "メッセージを入力…（Cmd/Ctrl + Enter で送信）",
        shortcutHint: "Cmd/Ctrl + Enter で送信",
        sendAria: "メッセージを送信",
      },
      toasts: {
        sent: "メッセージを送信しました",
        sentLive: "メッセージが送信されました",
        sendFailed: "メッセージを送信できませんでした",
      },
    },
    caregivers: {
      breadcrumb: "サポートチーム",
      pageTitle: "マイサポートチーム",
      pageDescriptionTemplate:
        "{name} さん、ご家族やご友人を招待して、あなたの健康情報に安全にアクセスできるようにしましょう。誰が何を見られるかをいつでも自分でコントロールでき、不要になったアクセスはいつでも取り消せます。",
      invite: {
        title: "サポートメンバーを招待",
        description:
          "メールで招待状を送信します。受け取った方はアカウントを作成するか、ログインして参加します。",
        form: {
          emailLabel: "メールアドレス",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "関係（任意）",
          relationshipPlaceholder: "母、パートナー、友人 など",
          sendButton: "招待を送信",
        },
      },
      empty: {
        title: "サポートメンバーがまだいません",
        description:
          "信頼できる方を招待して、一緒に健康情報を安全に管理していきましょう。",
      },
      active: {
        title: "アクティブなサポートメンバー ({count})",
        description:
          "これらのメンバーは招待を承諾しており、あなたのデータにアクセスできます。",
      },
      pending: {
        title: "保留中の招待 ({count})",
        description:
          "これらのメンバーは招待を受け取っていますが、まだ承諾していません。",
      },
      revoked: {
        title: "アクセスを取り消したメンバー ({count})",
        description: "これらのメンバーは、現在データにアクセスできません。",
      },
      card: {
        access: {
          canEditTitle: "データの編集が可能",
          canEditDescription:
            "このメンバーは、あなたのデータを追加・編集できます。",
          viewOnlyTitle: "閲覧のみ",
          viewOnlyDescription:
            "このメンバーは更新内容を確認できますが、編集はできません。",
          editToggleLabel: "編集権限",
          editToggleAriaEnable: "{name} に編集権限を付与する",
          editToggleAriaDisable: "{name} の編集権限を解除する",
        },
        meta: {
          invited: "{time} に招待",
          accepted: "{time} に参加",
          revoked: "{time} にアクセスを取り消し",
        },
        revokeButton: "アクセスを取り消す",
        sendingInvitation: "招待を送信しています…",
        pending: "保留中",
        status: {
          pending: "保留中",
          accepted: "参加済み",
          revoked: "取り消し済み",
        },
      },
      toasts: {
        inviteSent: "招待を送信しました",
        accessRevoked: "アクセスを取り消しました",
        permissionsUpdated: "サポートチームの権限を更新しました",
      },
    },
    patients: {
      breadcrumb: "担当している患者さん",
      pageTitle: "担当している患者さん",
      pageDescriptionTemplate:
        "{name} さん、あなたをサポートチームに招待した患者さんの健康情報に、安全にアクセスできます。診療記録を確認したり、安全なメッセージでやり取りしたりすることができます。",
      empty: {
        title: "まだ患者さんがいません",
        description:
          "患者さんからサポートチームへの招待が届くのをお待ちください。あなたが承諾すると、ここに表示されます。",
      },
      active: {
        title: "アクティブな患者さん ({count})",
        description:
          "これらの患者さんの健康情報とメッセージにアクセスできます。",
      },
      pending: {
        title: "保留中の招待 ({count})",
        description:
          "これらの患者さんはあなたを招待しましたが、まだ承諾していません。",
      },
      card: {
        relationshipPrefix: "関係: {relationship}",
        status: {
          pending: "保留中",
          accepted: "承諾済み",
          revoked: "取り消し済み",
        },
        meta: {
          invited: "{time} に招待",
          accepted: "{time} に承諾",
        },
        actions: {
          message: "メッセージを送る",
          acceptInvitation: "招待を承諾する",
        },
        pending: "保留中",
      },
    },
    timeline: {
      breadcrumb: "タイムライン",
      pageTitle: "あなたのヘルスタイムライン",
      pageDescription:
        "処理されたすべてのドキュメントが、自動的に日付付きの出来事としてタイムラインに追加されます。イベントを絞り込んだり、エクスポートしたり、自分で出来事を追加して、いつでも振り返れるようにしておきましょう。",
      dateRange: {
        all: "全期間",
        last3m: "直近3か月",
        last6m: "直近6か月",
        last1y: "過去1年",
      },
      dateAgo: {
        today: "今日",
        daysAgoTemplate: "{count}日前",
      },
      moreEventsTemplate: "+{count} 件のイベント",
      eventTypes: {
        milestone: "マイルストーン",
        document: "ドキュメント",
        biomarker: "バイオマーカー",
        appointment: "予約",
        treatment: "治療",
        alert: "アラート",
        medication: "投薬",
        diagnosis: "診断",
        test: "検査",
        scan: "画像検査",
        consultation: "診察",
        surgery: "手術",
      },
      status: {
        completed: "完了",
        pending: "保留",
        cancelled: "キャンセル済み",
        upcoming: "予定",
      },
      severity: {
        low: "低",
        medium: "中",
        high: "高",
      },
      filters: {
        label: "タイムラインのイベントを絞り込む",
        placeholder: "イベントの種類で絞り込む",
        allEvents: "すべてのイベント",
      },
      views: { enhanced: "拡張ビュー", classic: "クラシックビュー" },
      showingCount: "{total} 件中 {filtered} 件を表示しています。",
      actions: {
        print: "タイムラインを印刷",
        exportCsv: "CSV をエクスポート",
      },
      empty:
        "このフィルターに一致するイベントはまだありません。新しいドキュメントが処理されるたびに、タイムラインに自動で追加されていきます。",
      group: { unscheduled: "日付未設定" },
      event: { sourceLinked: "出典: 紐づけられたドキュメント" },
      csv: {
        headers: {
          date: "日付",
          type: "種類",
          title: "タイトル",
          description: "説明",
          documentId: "ドキュメント ID",
          status: "ステータス",
        },
      },
    },
    selfReports: {
      breadcrumb: "セルフレポート",
      pageTitle: "自己記録メモ",
      pageDescription:
        "毎日の症状や体調の変化、あなた自身が入力したメモをまとめています。",
      filter: {
        label: "セルフレポートを絞り込む",
        placeholder: "カテゴリで絞り込む",
        all: "すべてのカテゴリ",
      },
      empty:
        "このフィルターに該当するセルフレポートはまだありません。簡単なメモを追加して、アシスタントに今の状況を伝えておきましょう。",
      list: {
        symptom: "症状: {value}",
        severity: "程度: {value}",
      },
      dialog: {
        trigger: "メモを追加",
        title: "セルフレポートを追加",
        description:
          "診察の合間にもひと言メモを残しておくことで、アシスタントやケアチームが変化の流れを追いやすくなります。",
        form: {
          categoryLabel: "カテゴリ",
          categoryPlaceholder: "例: 症状、気分",
          categorySuggestionsLabel: "おすすめのカテゴリ",
          categorySuggestions: {
            symptom: "症状",
            mood: "気分",
            medication: "薬",
            treatment: "治療",
            sleep: "睡眠",
            energy: "エネルギー",
          },
          recordedLabel: "記録日",
          symptomLabel: "症状（任意）",
          symptomPlaceholder: "どのような変化がありましたか？",
          severityLabel: "程度",
          severityPlaceholder: "程度を選択",
          notesLabel: "メモ",
          notesPlaceholder:
            "気づいたことや今の気持ち、気になっていることなどを自由に書いてください。",
          saveButton: "メモを保存",
          saving: "保存中...",
          cancel: "キャンセル",
        },
      },
      toasts: {
        saved: "セルフレポートを保存しました。",
        saveError: "メモを保存できませんでした。もう一度お試しください。",
        invalid: "ハイライトされた項目を確認し、もう一度お試しください。",
      },
    },
    trials: {
      breadcrumb: "臨床試験",
      pageTitle: "臨床試験の探索",
      pageDescriptionTemplate:
        "{name} さんのために、Polaris の推奨と深いリサーチを組み合わせた候補をまとめました。適格性を確認し、条件で絞り込み、医師やご家族と自信を持って共有できるサマリーを作成しましょう。",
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
          completed: "直近の実行は {time} に完了しました。",
          failed: "直近の試行（{time}）は失敗しました。",
          failedWithError: "直近の試行（{time}）は失敗しました: {error}",
          processing:
            "マッチングを実行しています。完了まで数分かかる場合があります。",
          queued:
            "最新のマッチング要求がキューで処理されるのを待機しています。",
          idle: "治験マッチングを実行して推奨候補を生成してください。",
        },
        matches: {
          singular: "最新の実行で {count} 件の試験が保存されました。",
          plural: "最新の実行で {count} 件の試験が保存されました。",
          none: "まだ保存された試験はありません。",
        },
        updatedLabel: "更新 {time}",
        assessment: {
          label: "評価の深さ",
          descriptionTemplate:
            "上位 {limit} 件の試験（最大 {max} 件）を重点的に確認します。{hint}",
          selectAria: "評価の深さセレクター",
          placeholder: "深さを選択",
          optionTemplate: "上位 {count} 件の試験",
          hints: {
            fastest: "最速の実行 (~15 秒)。",
            balanced: "バランスの取れた深さ (~30〜45 秒)。",
            deeper: "より詳細なレビュー (~1 分)。",
            thorough: "徹底的なレビュー (~2+ 分)。",
          },
        },
        buttons: {
          running: "マッチングを実行中...",
          rerun: "マッチングを再実行",
          start: "マッチングを開始",
        },
        paymentRequiredToast:
          "治験マッチングや評価を実行するには、クレジットを追加してください。",
      },
      empty: {
        title: "あなたに合う試験を探しています",
        description:
          "Polaris があなたの診療記録を分析すると、あなたのプロフィールに合いそうな臨床試験がここに表示されます。",
        ctaLabel: "ドキュメントに戻る",
      },
      wizard: {
        eligibility: {
          title: "適格性を確認",
          description:
            "主な候補を見比べて、あなたの状況とのフィット感を確認します。",
        },
        filters: {
          title: "条件で絞り込む",
          description: "場所や試験フェーズなどの条件でリストを絞り込みます。",
        },
        share: {
          title: "サマリーを共有",
          description: "主治医やサポートチームと共有できる要約を作成します。",
        },
      },
      hero: {
        title: "臨床試験探索ウィザード",
        descriptionTemplate:
          "{name} さんのために、Polaris の推奨と深いリサーチを組み合わせた候補をまとめました。適格性を確認し、条件で絞り込み、安心して共有できるサマリーを一緒に作成していきましょう。",
      },
      eligibility: {
        headerTitle: "あなたへの主な候補",
        headerDescriptionTemplate:
          "Polaris は {total} 件の試験を解析し、あなたの健康プロフィールに基づいて特に有望な候補をハイライトしました。",
        continueToFilters: "絞り込みに進む",
        labels: {
          location: "場所",
          score: "スコア",
          matchedCriteria: "一致した条件",
          noCriteria: "条件が記載されていません",
          nextSteps: "次のステップ / 不足情報",
          nothingOutstanding: "特になし",
          matchedOn: "{time} にマッチ",
        },
        infoTitle: "Polaris のスコアリングについて",
        infoDescription:
          "このスコアは、バイオマーカー、病期、既往治療、居住地などを総合的に考慮しています。スコアの高い試験は適合度が高い可能性があり、最終的な適格性の確認にはあと少しの情報だけが必要になる場合があります。",
        badge: {
          recommendation: "Polaris の推奨",
          research: "リサーチ候補",
        },
        statusUnknown: "ステータス不明",
      },
      filterBar: {
        country: "国",
        decision: "判断",
        phase: "フェーズ",
        copySelected: "選択をコピー ({count})",
        showingTemplate: "{count} 件の治験",
      },
      grouping: {
        targeted: "標的療法",
        immunotherapy: "免疫療法",
        cell: "細胞療法",
        other: "その他の治験",
      },
      filters: {
        headerTitle: "条件で絞り込み & 候補リスト作成",
        subtextTemplate:
          "{total} 件中 {shown} 件を表示中。共有サマリーに含めたい試験を選択してください。",
        recruitingFocus: "{count} 件の募集中の治験にフォーカスしています。",
        recruitingDisabled:
          "募集終了の治験も含め、すべてのステータスを表示しています。",
        actions: {
          selectAllFiltered: "表示中の試験をすべて選択",
          clearSelection: "選択をクリア",
          continueToShare: "サマリー作成へ進む",
        },
        groups: {
          location: "場所",
          decision: "判断",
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
          scoreLabel: "スコア {score}",
          lastAssessed: "最終評価 {time}",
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
          "強調したい試験を選び、サポートチームや医師と共有しやすい要約を生成します。",
        actions: {
          back: "戻る",
          preparing: "準備中…",
          copySummary: "サマリーをコピー ({count})",
        },
        info: {
          title: "なぜこのサマリーを共有するの？",
          description:
            "このサマリーには、試験のハイライト、適格性スコア、重要なポイントがまとまっています。ケアチームが素早く状況を把握でき、Polaris アシスタントに貼り付けて次のステップの相談をすることもできます。",
          openAssistant: "アシスタント ワークスペースを開く",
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
        viewOnCtGov: "ClinicalTrials.gov で見る",
        close: "閉じる",
        sections: {
          overview: "概要",
          eligibility: "適格性の評価",
          criteria: "一致した条件",
          missingInfo: "不足している情報",
          whyFit: "適している理由",
          doubleCheck: "確認したい点",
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
          decision: "判断",
          rationale: "理由",
          matchLevel: "適合レベル",
          score: "スコア",
          matchedOn: "マッチ日時",
          source: "情報源",
          origin: "照合方法",
          none: "なし",
          notSpecified: "記載なし",
          matchedCriteria: "一致した基準",
          therapyFocus: "治療タイプ",
          therapyFocusUnknown: "治療タイプ不明",
          needsClarification: "要確認",
          matchStrength: "マッチ強度",
          matchedUnknown: "一致時刻不明",
        },
        summary: {
          title: "サマリー",
          description: "ケアチームや医師と共有する重要ポイント。",
        },
        buttons: {
          rerun: "再評価を実行",
          assessing: "評価中...",
        },
        notes: {
          safety:
            "ここでの内容は参考情報です。最終的な適格性や段取りは主治医や治験コーディネーターに確認してください。",
          focus:
            "標的療法・免疫療法・細胞療法の治験を優先表示しています。新しい記録やバイオマーカーがあれば再実行してください。",
        },
        fallbacks: {
          rationale: "評価が完了すると適格性の要約がここに表示されます。",
          noMissing:
            "不足は特にありません。最終確認は医療チームにご相談ください。",
        },
        therapyFocus: {
          targeted: "標的療法フォーカス",
          immunotherapy: "免疫療法フォーカス",
          cell: "細胞療法フォーカス",
        },
      },
    },
    guidelines: {
      breadcrumb: "ガイドライン",
      pageTitle: "ガイドライン分析",
      pageDescription:
        "Polaris は既存の臨床ガイドライン（NCCN など）を実行可能なスコアカードに変換します。治療計画の整合状況や医師と確認すべき点が一目で分かります。",
      empty: {
        title: "ガイドライン分析の準備中",
        description:
          "新しい記録の処理が終わると、治療内容を NCCN の経路と自動で照合します。資料を追加するとスコアの精度が高まります。",
        cta: "ドキュメントを開く",
      },
      secondOpinion: {
        title: "AI セカンドオピニオン",
        form: {
          placeholder: "任意：具体的な質問や懸念事項を入力してください",
          generate: "セカンドオピニオンを生成",
          generating: "セカンドオピニオンを生成中…",
        },
        toasts: {
          draftedTitle: "セカンドオピニオンを作成しました",
          draftedDescription:
            "このガイドライン向けの臨床的観点の要約を追加しました。",
          errorTitle: "セカンドオピニオンを作成できませんでした",
          errorDescription: "しばらくしてからもう一度お試しください。",
        },
        display: {
          draftedAtTemplate: "{time} に作成",
          recently: "最近",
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
        updated: "{time} に更新",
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
          nccn: "NCCN 参照",
          sourced: "ドキュメント由来",
          readyToShare: "共有準備完了",
        },
        actions: {
          askAssistant: "アシスタントに相談",
          askAssistantToastTitle: "アシスタントの準備完了",
          askAssistantToastDesc:
            "どのガイドラインを深掘りするか伝えると、話し合いの要点を作成します。",
          reviewDocuments: "ソースドキュメントを確認",
          restart: "ガイドライン分析を再実行",
          restartPending: "再実行中…",
          restartToastTitle: "再実行をリクエストしました",
          restartToastDescription:
            "NCCN スコアカードを再構築しています。しばらくしてから更新してください。",
          restartToastErrorTitle: "再実行に失敗しました",
          restartToastErrorDescription:
            "ガイドライン分析を再開できませんでした。時間を置いて再試行してください。",
          analyzeToastTitle: "ガイドライン分析を開始しました",
          analyzeToastDescription:
            "NCCN の整合性を再構築中です。少ししてから更新してください。",
          analyzeToastErrorTitle: "分析を開始できませんでした",
          analyzeToastErrorDescription:
            "再試行するか、サポートにご連絡ください。",
        },
      },
      card: {
        alignmentLabel: "ガイドライン整合度",
        updated: "{time} に更新",
        noSummary: "サマリーはまだありません。",
        sections: {
          summary: "サマリー",
          recommendations: "推奨事項",
          gaps: "改善点",
          education: "解説",
        },
        statusPending: "ステータス保留",
        status: {
          analysisFailed: "分析失敗",
          initializing: "初期化中...",
          loadingContext: "患者コンテキストを読み込み中...",
          analyzingCompliance: "コンプライアンスを分析中...",
          pending: "保留中...",
        },
        alignmentScore: "整合度: {score} / 100",
      },
      selection: {
        step1Title: "ステップ1：ガイドラインを選択",
        step1Description:
          "治療計画を分析するために、NCCN の臨床ガイドラインを選択してください。",
        getSuggestions: "AI から候補を取得",
        getSuggestionsLoading: "AI の候補を取得中...",
        dividerLabel: "または",
        browseAllLabelTemplate: "すべてのガイドラインを表示（{count} 件）",
        previousAnalysesTitle: "過去の分析",
        previousAnalysesAnalyzedTemplate: "分析日時 {time}",
        selectedGuidelineTitle: "選択中のガイドライン",
        changeButtonLabel: "変更",
        step2Title: "ステップ2：分析を実行",
        step2DescriptionTemplate:
          "治療計画を NCCN {guideline} ガイドラインと比較して分析します。",
        runAnalysis: "▶ 分析を実行",
        runAnalysisLoading: "分析を開始しています...",
        dialog: {
          title: "AI が提案するガイドライン",
          description: "医療文書と健康プロファイルに基づいています",
          analyzing: "健康データを分析しています...",
          errorHint:
            "医療文書をアップロードするか、処理完了までお待ちいただき、再度お試しください。",
          confidenceLabel: "確信度:",
          select: "選択",
          cancel: "キャンセル",
          browseAll: "すべてのガイドラインを表示",
          emptyLoading: "AI の提案を生成しています...",
          emptyNoSuggestions:
            "提案がありません。先に医療文書をアップロードしてください。",
          paymentRequiredToast:
            "AI提案を使い続けるには、クレジットを追加してください。",
          paymentRequiredMessage: "AI提案を取得するにはクレジットが必要です。",
        },
        toasts: {
          guidelineSelectedTemplate: "選択しました: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "分析を実行しています",
        inProgressDescriptionFallback: "ガイドライン分析を処理しています...",
        reportTitle: "360 度戦略レポート",
        reportDescriptionTemplate: "{guideline} • {time}",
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
          "この分析は旧バージョンのフォーマットで作成されています。「分析を再実行」をクリックして、診断・治療・安全性などを網羅した 360 度の包括的な戦略レポートを生成してください。",
        legacyBannerUpgradeButton: "包括的レポートに更新",
      },
      progress: {
        title: "ガイドライン分析",
        stageLabel: "段階の進捗",
        estimatedTime: "通常30～60秒かかります。",
        takingLonger: "通常より時間がかかっています。お待ちください...",
        canLeave: "まだ処理中です。このページを安全に離れることができます。",
        retryAttemptTemplate: "再試行 {current}/{max}",
        stages: {
          queued: {
            title: "待機中",
            description: "分析はまもなく開始されます...",
          },
          preparing: {
            title: "準備中",
            description: "患者の背景と医療記録を読み込んでいます...",
          },
          analyzing: {
            title: "分析中",
            description: "治療計画をNCCNガイドラインと比較しています...",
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
      title: "独立したセカンドオピニオン",
      description:
        "診断の確からしさを検証し、治療の抜け漏れを洗い出し、ケースにあわせた次の一手を示す、NCCN ガイドラインに基づく率直なセカンドオピニオンをリクエストできます。",
      emptyTitle: "ガイドライン分析がまだありません",
      emptyDescription:
        "まずガイドライン分析を実行すると、セカンドオピニオン機能が利用できます。",
      section: {
        latestAnalysisTemplate: "最新の分析 {time}",
        inProgressTitle: "セカンドオピニオンを生成中",
        inProgressDescriptionFallback: "セカンドオピニオンを処理しています...",
        summaryHeading: "ガイドライン要約",
        defaultQuestionsHeading: "既定の臨床質問",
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
              "現在の治療計画は、最新の NCCN ガイドラインと臨床エビデンスに沿っていますか？",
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
      form: {
        summaryToggleLabel: "特定のフォーカス質問を追加（任意）",
        questionLabel: "ご自身の具体的な質問",
        counterTemplate: "{count} / 500 文字",
        placeholder:
          "例：最近の画像検査の結果を踏まえ、併用療法への変更を検討すべきでしょうか？",
        helper: "この質問は、上記の既定の臨床質問に加えて取り上げられます。",
        submitLabel: "セカンドオピニオンを依頼",
        submitQueuedLabel: "キューに追加済み",
        queuedHelper:
          "レポートの準備ができ次第お知らせします（通常 2〜5 分程度）。",
      },
      list: {
        noOpinionYet:
          "このガイドラインについてのセカンドオピニオンは、まだ生成されていません。",
      },
      toasts: {
        queuedTitle: "セカンドオピニオンを依頼しました",
        queuedDescriptionTemplate: "{guideline} は数分以内に更新されます。",
        errorTitle: "セカンドオピニオンをキューに追加できませんでした",
        paymentRequired:
          "セカンドオピニオンをリクエストするには、クレジットを追加してください。",
      },
      jobs: {
        title: "最近のセカンドオピニオンジョブ",
        description: "直近 10 件のリクエストの処理履歴",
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
        estimatedTime: "通常は 1～2 分かかります。",
        takingLonger: "いつもより時間がかかっています。お待ちください...",
        canLeave: "処理中です。このページは安全に閉じることができます。",
        retryAttemptTemplate: "再試行 {current} / {max}",
        unknownGuideline: "ガイドライン分析",
        stages: {
          queued: {
            title: "キュー待機",
            description: "セカンドオピニオン分析はもうすぐ開始されます...",
          },
          loadingAnalysis: {
            title: "分析を読み込み中",
            description:
              "ガイドライン分析と患者コンテキストを読み込んでいます...",
          },
          generatingOpinion: {
            title: "オピニオンを生成中",
            description:
              "治療計画を分析し、独立した臨床評価を生成しています...",
          },
          completed: {
            title: "完了",
            description: "セカンドオピニオンレポートの準備ができました。",
          },
          failed: {
            title: "失敗",
            description: "分析を完了できませんでした。もう一度試してください。",
          },
        },
        errors: {
          generic:
            "分析に失敗しました。もう一度試すか、問題が続く場合はサポートにお問い合わせください。",
        },
      },
    },
    deepSearch: {
      breadcrumb: "ディープサーチ",
      pageTitle: "ディープサーチ リサーチ",
      pageDescription:
        "Gemini と Google 検索の反復フローで、あなたのプロファイルに合わせて最新の治療選択肢・臨床エビデンス・引用を見つけます。",
      newSearch: {
        label: "何を調査しますか？",
        title: "新しい検索を開始",
        description: "検討中の臨床的な疑問や判断を記述してください。",
        placeholder:
          "例：CDK4/6 進行後の転移性 ER+/HER2- 乳がんに対する分子標的治療と併用戦略を検討。",
        button: "ディープサーチを開始",
        buttonLoading: "ディープサーチを開始中…",
        helper:
          "Google Search Grounding を用いた 3 ラウンドの Gemini ディープサーチを実行します。広く調べ、有望な手がかりを深掘りし、症例・臨床試験で検証します。",
        badges: {
          geminiWithSearch: "Gemini 3.0 + Google 検索",
          rounds: "ラウンド: 3",
          references: "参考: インライン引用 + 精選ソース",
        },
        toastSuccess:
          "ディープサーチをキューに追加しました。完了次第お知らせします。",
        toastError:
          "ディープサーチを開始できませんでした。再試行してください。",
        paymentRequiredToast:
          "ディープサーチを開始するには、クレジットを追加してください。",
      },
      previousSearches: {
        title: "過去の検索",
        description:
          "レポートを選択して、結果の全文・ラウンド別の内訳・参考文献を表示します。",
        empty: "まだ検索がありません。まずはディープサーチを開始してください。",
      },
      reportViewer: {
        disclaimer:
          "ディープサーチは自動で 3 つのリサーチラウンドを実行します。結果は医療上の助言に代わるものではありません。",
        emptyTitle: "ディープサーチ レポート",
        emptyDescription: "過去の検索を選択すると結果を表示します。",
        emptyHelper:
          "インライン引用付きのカスタムレポートを生成するには、新しいディープサーチを開始してください。",
        headerTitle: "Gemini ディープサーチ",
        status: {
          completed: "完了",
          failed: "失敗",
          researching: "調査中",
          queued: "キュー待機中",
          round1: "ラウンド1: 全体スキャン（広範囲）",
          round2: "ラウンド2: 深堀り",
          round3: "ラウンド3: 検証",
          generating: "最終レポートを生成中...",
        },
        progressLabel: "ラウンド進捗",
        patientContext: {
          title: "患者コンテキスト",
          description:
            "リサーチワーカーに共有したスナップショットとバイオマーカー。",
          contextTitle: "コンテキスト スナップショット",
          contextEmpty: "スナップショットはありません。",
          biomarkerTitle: "バイオマーカー概要",
          biomarkerEmpty: "バイオマーカーのデータはありません。",
        },
        rounds: {
          title: "リサーチラウンド",
          description:
            "各ラウンドは前のラウンドに基づいて、より高品質なエビデンスを導きます。",
          awaitingFirst: "最初のラウンド結果を待機中…",
          queuedTemplate: "残り {count} ラウンドがキューにあります。",
          badgeTemplate: "ラウンド {n}",
          inProgress: "進行中",
          toggleDetails: "ラウンド詳細を切り替え",
          queryPrefix: "クエリ：",
          keyFindings: "主な所見",
          recommendationsTitle: "推奨される次のステップ",
        },
        mainReport: {
          title: "メインレポート",
          description:
            "すべてのラウンド完了後に生成される Markdown 出力。インライン引用を含みます。",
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
        roundProgressTemplate: "ラウンド進捗 {done} / {total}",
      },
      citations: {
        empty: "少なくとも 1 ラウンド完了後に引用が表示されます。",
        viewSource: "ソースを見る",
        publishedPrefix: "発行: ",
        accessedPrefix: "アクセス日: ",
      },
    },
    marketplace: {
      breadcrumb: "データマーケットプレイス",
      pageTitle: "データ提供マーケット",
      pageDescriptionTemplate:
        "{name} さん、ご自身のペースで研究へのデータ提供を選択できます。キャンペーン内容を確認し、同意を管理し、報酬状況を一か所で追跡できます。",
      empty: {
        title: "利用可能なキャンペーンはまだありません",
        description:
          "Polaris が十分な構造化データを蓄積し、条件に合う研究キャンペーンが見つかると、ここに表示されます。",
        cta: "ドキュメントを確認する",
      },
      header: { matches: "{count} active matches" },
      safety: {
        title: "Three-step safety",
        bullets: {
          consent: "Consent cockpit controls every share.",
          payout: "Transparent payout statuses.",
          exports: "Full export history & audit trail.",
        },
      },
      protection: {
        title: "How we protect your data",
        description:
          "Every campaign publish the organization, reward, data types requested, and processing timeline. You can revoke consent instantly and we push payout updates to the payments queue once batches reconcile.",
        badges: {
          consentLogged: "Consent logged",
          payoutTracked: "Payout tracked",
          exportAudited: "Export audited",
        },
        assistant: {
          button: "Ask Polaris assistant to review consent text",
          toastTitle: "Need help?",
          toastDescription:
            "The assistant can draft questions for the research coordinator.",
        },
      },
      cohortMatches: {
        title: "コホート一致候補",
        description:
          "毎晩、自動的にコホート条件と最新の記録を照合します。同意する前に、下の候補を確認してください。",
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
        title: "Campaigns",
        description:
          "Browse eligible programs, then toggle consent whenever you need.",
        organizationFallback: "Independent study",
        badge: { consented: "Consented", review: "Review" },
        rewardLabel: "Reward {amount}",
      },
      consent: {
        title: "Consent cockpit",
        description:
          "Grant, review, or revoke access for the selected campaign. Changes take effect immediately.",
        status: {
          pending: "Pending review",
          active: "Active consent",
          revoked: "Revoked",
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
          table: {
            exported: "エクスポート日時",
            dataTypes: "データ種別",
            records: "レコード数",
            paymentStatus: "支払いステータス",
          },
        },
        batches: {
          title: "Payment batches",
          caption: "Recent payment batches submitted for marketplace payouts",
          table: {
            batch: "Batch",
            processor: "Processor",
            items: "Items",
            submitted: "Submitted",
            status: "Status",
          },
        },
      },
      tips: {
        title: "Marketplace tips",
        description: "Stay in control with these quick reminders.",
        entries: {
          reviewConsent: {
            title: "Review consent PDFs",
            description:
              "Each campaign links to its legally binding consent text. Polaris stores every version for audit readiness.",
          },
          trackPayouts: {
            title: "Track payouts",
            description:
              "Pending payouts move to submitted once the payments worker enqueues the batch. We notify you in the assistant panel.",
          },
          controlExports: {
            title: "Control exports",
            description:
              "You can download your own export history or revoke sharing at any time. Polaris updates all partners automatically.",
          },
        },
      },
    },
    biomarkers: {
      breadcrumb: "バイオマーカー",
      pageTitle: "バイオマーカーの推移",
      pageDescription:
        "処理済みの検査結果が自動的にここへ集約され、基準値との違いや変化の傾向を確認できます。必要に応じて手入力の結果も追加し、重要な変化があれば AI からのアラートを受け取れます。",
      header: {
        showingTemplate:
          "{biomarkers} 件のバイオマーカー · 合計 {readings} 件の測定 · {flagged} 件が基準範囲外です",
        toggleAll: "すべて表示",
        toggleFlaggedOnly: "範囲外のみ",
      },
      empty:
        "このフィルターに一致する結果はまだありません。まずは1件目の検査結果を追加して、変化の流れを追跡していきましょう。",
      table: {
        biomarker: "バイオマーカー",
        trend: "推移",
        latestValue: "最新値",
        referenceRange: "基準範囲",
        date: "日付",
        status: "ステータス",
      },
      card: {
        readingsCount: "{count} 件の測定",
        trendAria: "{biomarker} の推移",
        latestValue: "最新値",
        referenceRange: "基準範囲",
        date: "日付",
        status: "ステータス",
      },
      status: {
        noRange: "基準範囲が未設定",
        noRangeHelper: "基準となる範囲が登録されていません",
        above: "基準より高い",
        aboveHelper: "目標値 ≤ {max}",
        below: "基準より低い",
        belowHelper: "目標値 ≥ {min}",
        within: "基準範囲内",
        withinHelper: "目標値の範囲内です",
        qualitative: "定性的",
        qualitativeHelper: "非数値結果",
      },
      dialog: {
        trigger: "測定値を追加",
        title: "バイオマーカーの測定値を追加",
        description:
          "新しい検査結果を記録しておくことで、推移が最新の状態に保たれ、基準範囲との違いもすぐに確認できます。",
        form: {
          biomarkerLabel: "バイオマーカー",
          biomarkerPlaceholder: "例: CA‑125",
          valueLabel: "値",
          unitLabel: "単位",
          unitPlaceholder: "mg/dL",
          refMinLabel: "基準範囲 (最小)",
          refMaxLabel: "基準範囲 (最大)",
          optionalPlaceholder: "任意",
          observedLabel: "測定日",
          saveButton: "測定値を保存",
          saving: "保存中...",
          cancel: "キャンセル",
        },
      },
      toasts: {
        saved: "バイオマーカーの記録を保存しました。",
        saveError:
          "バイオマーカーの記録を保存できませんでした。もう一度お試しください。",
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
          description: "変異や融合、IHC マーカーなどの質的な所見です。",
        },
        other: {
          title: "その他のバイオマーカー",
          description: "上記のカテゴリに当てはまらない測定値です。",
        },
      },
      historyDialog: {
        titleTemplate: "{biomarker} の履歴",
        descriptionTemplate: "{count} 件の測定値の推移を表示しています",
        empty: "利用可能なデータがありません",
        close: "閉じる",
      },
    },
    settings: {
      menu: {
        account: "アカウント",
        appearance: "外観",
        language: "言語",
        connections: "連携",
        notifications: "通知",
        sessions: "セッション",
        password: "パスワード",
      },
      pages: {
        account: {
          title: "アカウント",
          avatar: "アバター",
          clickToChange:
            "プロフィール画像を変更するにはアバターをクリックしてください。",
          nameEmail: "氏名とメールアドレス",
          currentSignIn: "現在のサインイン",
          signedInAs: "現在 {email} としてサインインしています",
          deleteAccount: "アカウントを削除",
          deleteDescription: "アカウントと関連データを完全に削除します。",
        },
        appearance: {
          title: "外観",
          description:
            "アプリの見た目をカスタマイズします。昼用・夜間テーマの自動切り替えも設定できます。",
        },
        language: {
          title: "言語",
          description: "AI生成コンテンツと要約の言語を設定します。",
          hint: "この設定はAI生成コンテンツと要約の言語を決定します。",
          save: "設定を保存",
          saving: "保存中...",
        },
        connections: {
          title: "連携",
          description: "以下からアカウントを外部サービスと安全に連携できます。",
        },
        notifications: {
          title: "リマインダー",
          description:
            "ケアの更新情報を、どのような頻度と方法で受け取るかを設定します。",
          form: {
            cardTitle: "リマインダー設定",
            cardDescription:
              "頻度・配信チャネル・送信時間をまとめて管理します。",
            enableLabel: "リマインダーを有効にする",
            enableDescription:
              "リマインダーには、ドキュメント・AI サマリー・試験候補のデイリーダイジェストなどが含まれます。",
            cadenceLabel: "頻度",
            sendTimeLabel: "リマインダー送信時刻 (UTC)",
            timezoneLabel: "タイムゾーン",
            timezoneFootnote:
              "選択したタイムゾーンは今後の配信にも利用されます。",
            channelsLabel: "配信チャネル",
            cadenceOptions: {
              daily: "毎日",
              weekly: "毎週",
              monthly: "毎月",
            },
            channelNames: { email: "メール", sms: "SMS", push: "プッシュ通知" },
            save: "設定を保存",
            saving: "保存中...",
          },
          upcoming: {
            title: "今後のスケジュール",
            description: "次回の送信予定と最近の配信状況を確認します。",
            nextReminder: "次回リマインダー",
            disabled: "現在、リマインダーは無効になっています。",
            recentTitle: "最近の配信",
            recentEmpty: "まだリマインダーの配信履歴はありません。",
          },
          components: {
            stats: {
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
                healthNeedsAttention: "要注意",
              },
            },
            history: {
              headerTitle: "メール履歴",
              headerDescription: "メール通知の履歴と配信ステータスを表示",
              totalTemplate: "合計 {count} 件の通知",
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
                sentTemplate: "{date} に送信",
                createdTemplate: "{date} に作成",
                showMore: "さらに表示",
                showLess: "表示を少なく",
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
          saving: "保存中...",
          enableLabel: "メール通知を有効にする",
          enableDescription:
            "Polaris からの重要なお知らせをメールで受け取ります。",
          frequencyLabel: "通知頻度",
          frequencyHelp:
            "どのくらいの頻度で通知を受け取りたいかを選択してください。",
          digestTimeLabel: "ダイジェスト配信時間",
          digestTimeHelp:
            "毎日のダイジェストメールを受け取りたい時刻を指定します。",
          categoriesLabel: "通知カテゴリ",
          categoriesDescription: "受け取りたい通知の種類を選択してください。",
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
              description:
                "ケアチームから新しいメッセージが届いたときにお知らせします。",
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
        },
        sessions: {
          title: "セッション",
          description:
            "必要に応じて、他のブラウザやデバイス上のログインセッションをすべてサインアウトできます。下には最近のセッションの一部が表示されます（すべてではない場合があります）。アカウントが侵害された可能性がある場合は、パスワードも更新してください。",
        },
      },
    },
  },
};
