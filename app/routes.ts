import {
  index,
  layout,
  prefix,
  type RouteConfig,
  route,
} from "@react-router/dev/routes";

const dashboardRoutes = prefix("dashboard", [
  layout("routes/dashboard/layout.tsx", [
    index("routes/dashboard/index.tsx"),
    route("assistant", "routes/dashboard/assistant.tsx"),
    route("explore", "routes/dashboard/explore.tsx"),
    route("needs-attention", "routes/dashboard/needs-attention.tsx"),
    route("trials", "routes/dashboard/trials.tsx"),
    route("trials/:nctId", "routes/dashboard/trials.$nctId.tsx"),
    route(
      "trial-candidate-assessments/:assessmentId",
      "routes/dashboard/trial-candidate-assessments.$assessmentId.tsx",
    ),
    route("guidelines", "routes/dashboard/guidelines.tsx"),
    route("second-opinion", "routes/dashboard/second-opinion.tsx"),
    route(
      "research-contribution",
      "routes/dashboard/research-contribution.tsx",
    ),
    route(
      "research-contribution/receipt/:consentId",
      "routes/dashboard/research-contribution.receipt.$consentId.tsx",
    ),
    route("deep-search", "routes/dashboard/deep-search.tsx"),
    route(
      "molecular-tumor-board",
      "routes/dashboard/molecular-tumor-board.tsx",
    ),
    route("billing", "routes/dashboard/billing.tsx"),
    route("support", "routes/dashboard/support.tsx"),
    route("support/queue", "routes/dashboard/support.queue.tsx"),
    route("support/patients", "routes/dashboard/support.patients.tsx"),
    route("support/tasks", "routes/dashboard/tasks.tsx", {
      id: "routes/dashboard/support.tasks",
    }),
    route("support/messages", "routes/dashboard/messages.tsx", {
      id: "routes/dashboard/support.messages",
    }),
    route("support/reports", "routes/dashboard/support.reports.tsx"),
    route("documents", "routes/dashboard/documents/index.tsx"),
    route(
      "documents/:documentId",
      "routes/dashboard/documents.$documentId.tsx",
    ),
    route("messages", "routes/dashboard/messages.tsx"),
    route("caregivers", "routes/dashboard/caregivers.tsx"),
    route("timeline", "routes/dashboard/timeline.tsx"),
    route("biomarkers", "routes/dashboard/biomarkers.tsx"),
    route("self-reports", "routes/dashboard/self-reports.tsx"),
    route("tasks", "routes/dashboard/tasks.tsx"),
    route("reports", "routes/dashboard/reports.tsx"),
    route(
      "reports/:reportType/:reportId",
      "routes/dashboard/reports.$reportType.$reportId.tsx",
    ),
  ]),
]);

const dashboardSupportPatientRoutes = prefix("dashboard", [
  route(
    "support/patients/:patientId",
    "routes/dashboard/support.patients.$patientId/_layout.tsx",
    [
      index("routes/dashboard/support.patients.$patientId/summary.tsx"),
      route(
        "needs-attention",
        "routes/dashboard/support.patients.$patientId/needs-attention.tsx",
      ),
      route(
        "timeline",
        "routes/dashboard/support.patients.$patientId/timeline.tsx",
      ),
      route(
        "biomarkers",
        "routes/dashboard/support.patients.$patientId/biomarkers.tsx",
      ),
      route(
        "documents",
        "routes/dashboard/support.patients.$patientId/documents.tsx",
        [
          route(
            ":documentId/preview",
            "routes/dashboard/support.patients.$patientId/documents.$documentId.preview.tsx",
          ),
        ],
      ),
      route(
        "messages",
        "routes/dashboard/support.patients.$patientId/messages.tsx",
      ),
      route("tasks", "routes/dashboard/support.patients.$patientId/tasks.tsx"),
      route(
        "reports/:reportType/:reportId",
        "routes/dashboard/support.patients.$patientId/reports.$reportType.$reportId.tsx",
      ),
      route(
        "reports",
        "routes/dashboard/support.patients.$patientId/reports.tsx",
      ),
      route(
        "professional-tools",
        "routes/dashboard/support.patients.$patientId/professional-tools.tsx",
      ),
      route(
        "tasks/:taskId/activity",
        "routes/dashboard/support.patients.$patientId/tasks.$taskId.activity.ts",
      ),
      route(
        "guidelines",
        "routes/dashboard/support.patients.$patientId/guidelines.tsx",
      ),
      route(
        "trials",
        "routes/dashboard/support.patients.$patientId/trials.tsx",
      ),
      route(
        "trial-candidate-assessments/:assessmentId",
        "routes/dashboard/support.patients.$patientId/trial-candidate-assessments.$assessmentId.tsx",
      ),
      route(
        "second-opinion",
        "routes/dashboard/support.patients.$patientId/second-opinion.tsx",
      ),
      route(
        "deep-search",
        "routes/dashboard/support.patients.$patientId/deep-search.tsx",
      ),
      route(
        "molecular-tumor-board",
        "routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
      ),
      route(
        "assistant",
        "routes/dashboard/support.patients.$patientId/assistant.tsx",
      ),
      route(
        "self-reports",
        "routes/dashboard/support.patients.$patientId/self-reports.tsx",
      ),
      route(
        "access",
        "routes/dashboard/support.patients.$patientId/access.tsx",
      ),
      route(
        "research-contribution/receipt/:consentId",
        "routes/dashboard/support.patients.$patientId/research-contribution.receipt.$consentId.tsx",
      ),
      route(
        "research-contribution",
        "routes/dashboard/support.patients.$patientId/research-contribution.tsx",
      ),
    ],
  ),
]);

const dashboardManagedPatientRoutes = prefix("dashboard", [
  route(
    "managed-patients/:proxyPatientId",
    "routes/dashboard/managed-patients.$proxyPatientId/_layout.tsx",
    [
      index("routes/dashboard/managed-patients.$proxyPatientId/index.tsx"),
      route(
        "needs-attention",
        "routes/dashboard/managed-patients.$proxyPatientId/needs-attention.tsx",
      ),
      route(
        "documents",
        "routes/dashboard/managed-patients.$proxyPatientId/documents.tsx",
      ),
      route(
        "documents/:documentId",
        "routes/dashboard/managed-patients.$proxyPatientId/documents.$documentId.tsx",
      ),
      route(
        "biomarkers",
        "routes/dashboard/managed-patients.$proxyPatientId/biomarkers.tsx",
      ),
      route(
        "timeline",
        "routes/dashboard/managed-patients.$proxyPatientId/timeline.tsx",
      ),
      route(
        "tasks",
        "routes/dashboard/managed-patients.$proxyPatientId/tasks.tsx",
      ),
      route(
        "explore",
        "routes/dashboard/managed-patients.$proxyPatientId/explore.tsx",
      ),
      route(
        "guidelines",
        "routes/dashboard/managed-patients.$proxyPatientId/guidelines.tsx",
      ),
      route(
        "trials",
        "routes/dashboard/managed-patients.$proxyPatientId/trials.tsx",
      ),
      route(
        "trials/:nctId",
        "routes/dashboard/managed-patients.$proxyPatientId/trials.$nctId.tsx",
      ),
      route(
        "trial-candidate-assessments/:assessmentId",
        "routes/dashboard/managed-patients.$proxyPatientId/trial-candidate-assessments.$assessmentId.tsx",
      ),
      route(
        "deep-search",
        "routes/dashboard/managed-patients.$proxyPatientId/deep-search.tsx",
      ),
      route(
        "second-opinion",
        "routes/dashboard/managed-patients.$proxyPatientId/second-opinion.tsx",
      ),
      route(
        "molecular-tumor-board",
        "routes/dashboard/managed-patients.$proxyPatientId/molecular-tumor-board.tsx",
      ),
      route(
        "self-reports",
        "routes/dashboard/managed-patients.$proxyPatientId/self-reports.tsx",
      ),
      route(
        "assistant",
        "routes/dashboard/managed-patients.$proxyPatientId/assistant.tsx",
      ),
      route(
        "settings",
        "routes/dashboard/managed-patients.$proxyPatientId/settings.tsx",
      ),
    ],
  ),
]);

const settingsRoutes = prefix("settings", [
  layout("routes/settings/layout.tsx", [
    index("routes/settings/index.ts"),
    route("account", "routes/settings/account.tsx"),
    route("credits", "routes/settings/credits.tsx"),
    route("appearance", "routes/settings/appearance.tsx"),
    route("language", "routes/settings/language.tsx"),
    route("connections", "routes/settings/connections.tsx"),
    route("notifications", "routes/settings/notifications.tsx"),
    route("email-notifications", "routes/settings/email-notifications.tsx"),
    route("sessions", "routes/settings/sessions.tsx"),
    route("password", "routes/settings/password.tsx"),
  ]),
]);

const authenticatedRoutes = layout("routes/layout.tsx", [
  ...dashboardRoutes,
  ...dashboardSupportPatientRoutes,
  ...dashboardManagedPatientRoutes,
  ...settingsRoutes,
]);

const authRoutes = prefix("auth", [
  layout("routes/auth/layout.tsx", [
    route("sign-in", "routes/auth/sign-in.tsx"),
    route("sign-up", "routes/auth/sign-up.tsx"),
    route("sign-out", "routes/auth/sign-out.tsx"),
    route("resend-verification", "routes/auth/resend-verification.tsx"),
    route("check-email", "routes/auth/check-email.tsx"),
    route("complete-profile", "routes/auth/complete-profile.tsx"),
    route("post-sign-in", "routes/auth/post-sign-in.tsx"),
  ]),
  route("forget-password", "routes/auth/forget-password.tsx"),
  route("reset-password", "routes/auth/reset-password.tsx"),
]);

const adminRoutes = prefix("admin", [
  layout("routes/admin/layout.tsx", [
    index("routes/admin/dashboard.tsx"),
    route("research", "routes/admin/research.tsx"),
    route("operations", "routes/admin/operations.tsx"),
    route("search", "routes/admin/search.tsx"),
    route("audit-log", "routes/admin.audit-log.tsx"),
    route(
      "consents/:consentId/receipt",
      "routes/admin/consents.receipt.$consentId.tsx",
    ),
    route("users", "routes/admin/users/index.tsx"),
    route("cache", "routes/admin/cache.tsx"),
    route("patients", "routes/admin/patients.tsx"),
    route("patients/:patientId", "routes/admin/patients.$patientId.tsx"),
    route("caregivers", "routes/admin/caregivers.tsx"),
    route(
      "caregivers/:caregiverId",
      "routes/admin/caregivers.$caregiverId.tsx",
    ),
  ]),
]);

const apiRoutes = prefix("api", [
  route(
    "internal/case-reprocessing",
    "routes/api/internal.case-reprocessing.ts",
  ),
  route("auth/error", "routes/api/better-error.tsx"),
  route("auth/*", "routes/api/better.tsx"),
  route("color-scheme", "routes/api/color-scheme.ts"),
  route("text-size", "routes/api/text-size.ts"),
  route("language", "routes/api/language.ts"),
  route("messages", "routes/api/messages.ts"),
  route("chat", "routes/api/chat.ts"),
  route("voice/live-token", "routes/api/voice.live-token.ts"),
  route(
    "self-reports/draft-from-transcript",
    "routes/api/self-reports.draft-from-transcript.ts",
  ),
  route("ux/events", "routes/api/ux.events.ts"),
  route("ux/feedback", "routes/api/ux.feedback.ts"),
  route("caregiver/queue/analytics", "routes/api/caregiver.queue.analytics.ts"),
  route("caregiver/queue/stream", "routes/api.caregiver.queue.stream.ts"),
  route("caregivers", "routes/api/caregivers.ts"),
  route("proxy-patients", "routes/api/proxy-patients.ts"),
  route(
    "managed-patient-upload-links",
    "routes/api/managed-patient-upload-links.ts",
  ),
  route(
    "managed-patient-upload-links/:token/documents",
    "routes/api/managed-patient-upload-links.$token.documents.ts",
  ),
  route(
    "managed-patient-upload-links/:token/recovered-reports",
    "routes/api/managed-patient-upload-links.$token.recovered-reports.ts",
  ),
  route("documents", "routes/api/documents.ts"),
  route(
    "documents/recovered-reports",
    "routes/api/documents.recovered-reports.ts",
  ),
  route("patients/:patientId/actions", "routes/api/patient-actions.ts"),
  route("documents/:documentId", "routes/api/documents.$documentId.ts"),
  route(
    "documents/:documentId/reprocess",
    "routes/api/documents.$documentId.reprocess.ts",
  ),
  route(
    "documents/:documentId/markdown",
    "routes/api/documents.$documentId.markdown.ts",
  ),
  route(
    "documents/:documentId/download",
    "routes/api/documents.$documentId.download.ts",
  ),
  route(
    "documents/:documentId/export",
    "routes/api/documents.$documentId.export.ts",
  ),
  route("notifications", "routes/api/notifications.ts"),
  route("notifications/preferences", "routes/api/notifications.preferences.ts"),
  route("notifications/templates", "routes/api/notifications.templates.ts"),
  route("notifications/stats", "routes/api/notifications.stats.ts"),
  route("notifications/test", "routes/api/notifications.test.ts"),
  route(
    "patients/:patientId/documents",
    "routes/api/patients.$patientId.documents.ts",
  ),
  route(
    "patients/:patientId/documents/status-summary",
    "routes/api/patients.$patientId.documents.status-summary.ts",
  ),
  route("patients/:patientId/todos", "routes/api/patients.$patientId.todos.ts"),
  route(
    "patients/:patientId/trial-candidate-assessments",
    "routes/api/patients.$patientId.trial-candidate-assessments.ts",
  ),
  route(
    "patients/:patientId/trial-candidate-assessments/:assessmentId",
    "routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.ts",
  ),
  route(
    "patients/:patientId/trial-candidate-assessments/:assessmentId/status",
    "routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.status.ts",
  ),
  route(
    "patients/:patientId/trial-candidate-assessments/:assessmentId/candidates",
    "routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.candidates.ts",
  ),
  route(
    "patients/:patientId/trial-candidate-assessments/:assessmentId/export",
    "routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.export.ts",
  ),
  route(
    "patients/:patientId/trial-candidate-assessments/:assessmentId/dispositions",
    "routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.dispositions.ts",
  ),
  route(
    "patients/:patientId/trial-candidate-assessments/:assessmentId/evidence-reviews",
    "routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.evidence-reviews.ts",
  ),
  route(
    "patients/:patientId/trial-candidate-assessments/:assessmentId/criterion-reviews",
    "routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.criterion-reviews.ts",
  ),
  route(
    "deep-search/reports/:reportId",
    "routes/api/deep-search.reports.$reportId.ts",
  ),
  route("stripe/checkout", "routes/api/stripe.checkout.ts"),
  route("stripe/webhook", "routes/api/stripe.webhook.ts"),
  route("admin/rnd-contribution", "routes/api/admin.rnd-contribution.ts"),
  route(
    "admin/trial-candidate-assessment-shadow-runs",
    "routes/api/admin.trial-candidate-assessment-shadow-runs.ts",
  ),
  route("admin/marketplace", "routes/api/admin.marketplace.ts"),
  route("poll/messages", "routes/api/poll.messages.ts"),
  route("poll/support-summary", "routes/api/poll.support-summary.ts"),
  route(
    "poll/support-second-opinion",
    "routes/api/poll.support-second-opinion.ts",
  ),
  route("poll/document-jobs", "routes/api/poll.document-jobs.ts"),
  route("poll/explore-jobs", "routes/api/poll.explore-jobs.ts"),
  route("poll/guideline-jobs", "routes/api/poll.guideline-jobs.ts"),
  route("poll/report-pdfs", "routes/api/poll.report-pdfs.ts"),
  route("poll/second-opinion-jobs", "routes/api/poll.second-opinion-jobs.ts"),
  route("poll/trial-jobs", "routes/api/poll.trial-jobs.ts"),
  route(
    "reports/:reportType/:reportId/pdf",
    "routes/api/reports.$reportType.$reportId.pdf.ts",
  ),
  route(
    "reports/:reportType/:reportId/pdf/retry",
    "routes/api/reports.$reportType.$reportId.pdf.retry.ts",
  ),
  route(
    "reports/:reportType/:reportId/email",
    "routes/api/reports.$reportType.$reportId.email.ts",
  ),
  route("analysis-reports/upgrade", "routes/api/analysis-reports.upgrade.ts"),
  route(
    "support/translate-ai-report",
    "routes/api/support.translate-ai-report.ts",
  ),
]);

export default [
  index("routes/index.tsx"),

  // Static pages
  route("about", "routes/about.tsx"),
  route("features", "routes/features.tsx"),
  route("privacy", "routes/privacy.tsx"),
  route("terms", "routes/terms.tsx"),
  route("security", "routes/security.tsx"),
  route("contact", "routes/contact.tsx"),
  route("pricing", "routes/pricing.tsx"),
  route("help", "routes/help.tsx"),

  route(
    "upload/managed-patient/:token",
    "routes/upload.managed-patient.$token.tsx",
  ),

  authenticatedRoutes,

  // Better Auth routes
  ...authRoutes,

  // Admin routes
  ...adminRoutes,

  // Image routes
  route("images/*", "routes/images.ts"),

  // Better Auth and other API routes
  ...apiRoutes,

  // Not found
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
