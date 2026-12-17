export const koAttention = {
  notStarted: "시작 전",
  analysesInProgress: "진행 중: {tools}",
  dateReviewTitle: "임상 날짜 확인",
  dateReviewExplanation:
    "Polaris가 일부 검사 결과나 사건을 이 기록에서 뒷받침되는 날짜와 연결하지 못했습니다.",
  dateReviewHelp:
    "이 기록에서 날짜가 없는 결과와 사건에 해당하는 날짜만 확인하세요. Polaris가 기록을 다시 처리하며 근거가 있는 날짜는 유지합니다. 확실하지 않으면 나중을 위해 저장하세요.",
  dateScope:
    "이 날짜가 이 기록에서 날짜가 없는 모든 결과와 사건에 해당함을 확인합니다.",
  recordReviewExplanation:
    "추출한 정보를 원본과 비교하고 저장 전에 임상 정보를 수정하거나 보완하세요.",
  emptyReviewExplanation:
    "사용할 수 있는 임상 정보를 추출하지 못했습니다. 원본을 검토하고 누락된 정보를 입력하세요.",
  extractionReviewExplanation:
    "추출을 완료하지 못했습니다. 원본을 검토하고 정보를 직접 보완하세요.",
  saveReview: "검토한 기록 저장",

  operations:
    "서비스 설정에 운영 지원이 필요합니다. 이 문제 때문에 기록을 수정할 필요는 없습니다.",
  title: "확인 필요",
  input: "입력이 필요합니다",
  service: "서비스 문제",
  resolved: "해결됨",
  condition: "진단 확인",
  document: "기록 검토",
  automaticGuideline:
    "명확하게 일치하면 Polaris가 가이드라인을 자동으로 선택합니다. 일치 여부가 불확실할 때만 직접 선택하면 됩니다.",
  guideline: "지침 선택",
  dependency: "선행 조건 검토",
  failure: "분석 실패",
  historical: "과거 보고서",
  review: "검토",
  retry: "무료 재시도",
  previousDraft: "이전 초안",
  manualEntry: "직접 입력",
  saveLater: "나중을 위해 저장",
  skip: "이 분석 건너뛰기",
  reason: "이유",
  record: "기록에 근거",
  knowledge: "개인 지식",
  diagnoses: "진단",
  treatments: "치료",
  medications: "약물",
  source: "출처",
  evidence: "추출된 텍스트",
  free: "크레딧이 필요하지 않습니다",
  changed:
    "원본 기록이 변경되었습니다. 입력 내용은 유지됩니다. 저장하기 전에 현재 근거를 검토하세요.",
  confirmCurrent: "현재 근거를 검토했습니다",
  savedOnly: "저장됨",
  saved: "저장됨: 분석 재개 중",
  pending: "저장되었습니다. 분석을 준비 중입니다.",
  interrupted:
    "연결이 끊겼습니다. 입력 내용은 유지됩니다. 다시 확인하여 저장 여부를 확인하세요.",
  error: "저장할 수 없습니다. 입력을 확인하거나 최신 자료를 다시 불러오세요.",
  affected: "영향받는 분석",
  empty: "확인이 필요한 항목이 없습니다.",
  help: "설명 보기",
  uncertain:
    "AI 제안은 불확실할 수 있습니다. 저장하기 전에 자료를 직접 확인하세요.",
  retain: "과거 기록으로만 보관",
  regenerate: "현재 기록으로 재생성",
  required: "필수 항목을 입력하세요.",
  confirmSkip: "제외 확인",
  upload: "자료 업로드",
  viewOnly: "읽기 전용 접근입니다.",
  outcome: "저장하면 결정을 적용하고 영향을 받는 승인된 분석을 재개합니다.",
  fill: "입력 도움",
  excluded: "제외됨",
  date: "날짜",
  excludeDocument: "이 기록 제외",
  name: "이름",
  value: "값",
  unit: "단위",
};

export const koUserNav = {
  homePage: "홈",
  accountSettings: "계정 설정",
  adminPanel: "관리자 패널",
  logout: "로그아웃",
  avatarAlt: "사용자 아바타",
};

export const koAccountErrors = {
  invalidFormData: "잘못된 양식 데이터입니다.",
  deletionRequiresReview:
    "보관 기록 또는 관리 중인 환자가 있어 계정 삭제에 지원팀의 검토가 필요합니다. 계정과 파일은 보존되었습니다.",
  adminAccountCannotDelete: "관리자 계정은 삭제할 수 없습니다.",
  accountDeleted: "계정이 삭제되었습니다.",
  noAvatarToDelete: "삭제할 아바타가 없습니다.",
  avatarDeleted: "아바타가 삭제되었습니다.",
  avatarUpdated: "아바타가 업데이트되었습니다.",
  invalidIntent: "잘못된 요청입니다.",
  unexpectedError: "예기치 않은 오류가 발생했습니다.",
};
