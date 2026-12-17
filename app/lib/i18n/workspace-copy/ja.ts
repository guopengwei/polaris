export const jaAttention = {
  notStarted: "未開始",
  analysesInProgress: "処理中：{tools}",
  dateReviewTitle: "臨床上の日付を確認",
  dateReviewExplanation:
    "Polaris は、一部の検査結果や出来事を、この記録で裏付けられる日付に関連付けられませんでした。",
  dateReviewHelp:
    "この記録の日付が不明な結果や出来事に適用できる場合のみ、日付を確認してください。Polaris は記録を再処理し、根拠のある日付を保持します。不明な場合は後で確認するために保存してください。",
  dateScope:
    "この日付が、この記録の日付が不明なすべての結果と出来事に適用されることを確認します。",
  recordReviewExplanation:
    "抽出された情報を原本と照合し、保存前に臨床情報を修正・補完してください。",
  emptyReviewExplanation:
    "利用できる臨床情報を抽出できませんでした。原本を確認し、不足情報を入力してください。",
  extractionReviewExplanation:
    "抽出を完了できませんでした。原本を確認し、手動で情報を補完してください。",
  saveReview: "確認済みの記録を保存",

  operations:
    "サービス設定への対応が必要です。この問題のために記録を修正する必要はありません。",
  title: "対応が必要",
  input: "情報の入力が必要",
  service: "サービスの問題",
  resolved: "解決済み",
  condition: "診断を確認",
  document: "記録を確認",
  automaticGuideline:
    "明確に適合する場合、Polarisがガイドラインを自動選択します。適合が不確かな場合にのみ、選択が必要です。",
  guideline: "ガイドラインを選択",
  dependency: "前提条件を確認",
  failure: "分析に失敗",
  historical: "過去のレポート",
  review: "確認",
  retry: "無料で再試行",
  previousDraft: "以前の下書き",
  manualEntry: "手入力",
  saveLater: "後で対応するため保存",
  skip: "この分析をスキップ",
  reason: "理由",
  record: "記録に基づく",
  knowledge: "本人の知識",
  diagnoses: "診断",
  treatments: "治療",
  medications: "薬剤",
  source: "出典",
  evidence: "抽出テキスト",
  free: "クレジットは不要です",
  changed:
    "元の記録が変更されました。入力内容は保持されています。保存する前に現在の証拠を確認してください。",
  confirmCurrent: "現在の証拠を確認しました",
  savedOnly: "保存済み",
  saved: "保存しました。分析を再開中",
  pending: "保存しました。分析を準備中です。",
  interrupted:
    "接続が中断されました。入力内容は保持されています。もう一度確認して、保存されたかどうかを確認してください。",
  error:
    "保存できません。入力欄を確認するか最新の資料を再読み込みしてください。",
  affected: "影響を受ける分析",
  empty: "対応が必要な項目はありません。",
  help: "説明する",
  uncertain:
    "AIの提案には不確実性があります。保存前に資料をご自身で確認してください。",
  retain: "過去の記録としてのみ保持",
  regenerate: "現在の記録から再生成",
  required: "必須項目を入力してください。",
  confirmSkip: "除外を確認",
  upload: "資料をアップロード",
  viewOnly: "閲覧のみのアクセスです。",
  outcome: "保存すると判断を反映し、影響を受ける承認済みの分析を再開します。",
  fill: "入力を手伝う",
  excluded: "除外済み",
  date: "日付",
  excludeDocument: "この記録を除外",
  name: "名称",
  value: "値",
  unit: "単位",
};

export const jaUserNav = {
  homePage: "ホーム",
  accountSettings: "アカウント設定",
  adminPanel: "管理者パネル",
  logout: "ログアウト",
  avatarAlt: "ユーザーアバター",
};

export const jaAccountErrors = {
  invalidFormData: "無効なフォームデータです。",
  deletionRequiresReview:
    "保管記録や管理中の患者があるため、アカウントの削除にはサポートによる確認が必要です。アカウントとファイルは保持されています。",
  adminAccountCannotDelete: "管理者アカウントは削除できません。",
  accountDeleted: "アカウントを削除しました。",
  noAvatarToDelete: "削除するアバターがありません。",
  avatarDeleted: "アバターを削除しました。",
  avatarUpdated: "アバターを更新しました。",
  invalidIntent: "無効な操作です。",
  unexpectedError: "予期しないエラーが発生しました。",
};
