export const enAttention = {
  notStarted: "Not started",
  analysesInProgress: "In progress: {tools}",
  dateReviewTitle: "Confirm clinical dates",
  dateReviewExplanation:
    "Polaris could not link some lab results or timeline events to a date supported by this record.",
  dateReviewHelp:
    "Confirm a date only if it applies to the undated results and events in this record. Polaris will reprocess the record and retain supported dates. If you are unsure, save for later.",
  dateScope:
    "I confirm this date applies to all undated results and events in this record.",
  recordReviewExplanation:
    "Compare the extracted information with the original and correct or complete the clinical facts before saving.",
  emptyReviewExplanation:
    "Extraction did not produce usable clinical facts. Review the original and enter the missing information.",
  extractionReviewExplanation:
    "Extraction could not finish. Review the original and complete the information manually.",
  saveReview: "Save reviewed record",

  operations:
    "A service setting needs operational attention. Your records do not need a correction for this issue.",
  title: "Needs attention",
  input: "Your input needed",
  service: "Service problems",
  resolved: "Resolved",
  condition: "Confirm diagnosis",
  document: "Review record",
  automaticGuideline:
    "Polaris selects the guideline automatically when there is a clear match. You only need to choose when the match is uncertain.",
  guideline: "Select guideline",
  dependency: "Review prerequisite",
  failure: "Analysis failed",
  historical: "Historical report",
  review: "Review",
  retry: "Retry free",
  previousDraft: "Previous draft",
  manualEntry: "Enter manually",
  saveLater: "Save for later",
  skip: "Skip this analysis",
  reason: "Reason",
  record: "From a record",
  knowledge: "Personal knowledge",
  diagnoses: "Diagnoses",
  treatments: "Treatments",
  medications: "Medications",
  source: "Source",
  evidence: "Extracted text",
  free: "No credits required",
  changed:
    "The source records changed. Your entries have been kept. Review the current evidence before saving.",
  confirmCurrent: "I reviewed the current evidence",
  savedOnly: "Saved",
  saved: "Saved—analyses resuming",
  pending: "Saved. Preparing your analyses.",
  interrupted:
    "The connection was interrupted. Your entries are kept. Try confirming again to check whether it was saved.",
  error: "Unable to save. Review the fields or reload for current evidence.",
  affected: "Affected analyses",
  empty: "Nothing needs your attention.",
  help: "Explain this",
  uncertain:
    "AI suggestions may be uncertain. Confirm the evidence yourself before saving.",
  retain: "Keep as historical only",
  regenerate: "Regenerate from current records",
  required: "Complete the required fields.",
  confirmSkip: "Confirm exclusion",
  upload: "Upload evidence",
  viewOnly: "You have read-only access.",
  outcome:
    "Saving applies your decision and resumes affected, already authorized analyses.",
  fill: "Help me fill this in",
  excluded: "Excluded",
  date: "Date",
  excludeDocument: "Exclude this record",
  name: "Name",
  value: "Value",
  unit: "Unit",
};

export const enUserNav = {
  homePage: "Home Page",
  accountSettings: "Account Settings",
  adminPanel: "Admin Panel",
  logout: "Log out",
  avatarAlt: "User avatar",
};

export const enAccountErrors = {
  invalidFormData: "Invalid form data.",
  deletionRequiresReview:
    "Account deletion requires a support review because of retained records or managed patients. Your account and files have been kept.",
  adminAccountCannotDelete: "Admin account cannot be deleted.",
  accountDeleted: "Account deleted.",
  noAvatarToDelete: "No avatar to delete.",
  avatarDeleted: "Avatar deleted.",
  avatarUpdated: "Avatar updated.",
  invalidIntent: "Invalid intent.",
  unexpectedError: "An unexpected error occurred.",
};
