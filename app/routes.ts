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
    route("trials", "routes/dashboard/trials.tsx"),
    route("trials/:nctId", "routes/dashboard/trials.$nctId.tsx"),
    route("guidelines", "routes/dashboard/guidelines.tsx"),
    route("second-opinion", "routes/dashboard/second-opinion.tsx"),
    route("rnd-contribution", "routes/dashboard/rnd-contribution.tsx"),
    route(
      "rnd-contribution/receipt/:consentId",
      "routes/dashboard/rnd-contribution.receipt.$consentId.tsx",
    ),
    route("data-marketplace", "routes/dashboard/data-marketplace.tsx"),
    route("deep-search", "routes/dashboard/deep-search.tsx"),
    route(
      "molecular-tumor-board",
      "routes/dashboard/molecular-tumor-board.tsx",
    ),
    route("billing", "routes/dashboard/billing.tsx"),
    route("caregiver", "routes/dashboard/caregiver.tsx"),
    route(
      "caregiver/:patientId",
      "routes/dashboard/caregiver.$patientId/_layout.tsx",
      [
        index("routes/dashboard/caregiver.$patientId/summary.tsx"),
        route("timeline", "routes/dashboard/caregiver.$patientId/timeline.tsx"),
        route(
          "biomarkers",
          "routes/dashboard/caregiver.$patientId/biomarkers.tsx",
        ),
        route(
          "documents",
          "routes/dashboard/caregiver.$patientId/documents.tsx",
          [
            route(
              ":documentId/preview",
              "routes/dashboard/caregiver.$patientId/documents.$documentId.preview.tsx",
            ),
          ],
        ),
        route("messages", "routes/dashboard/caregiver.$patientId/messages.tsx"),
        route("tasks", "routes/dashboard/caregiver.$patientId/tasks.tsx"),
        route(
          "guidelines",
          "routes/dashboard/caregiver.$patientId/guidelines.tsx",
        ),
        route("trials", "routes/dashboard/caregiver.$patientId/trials.tsx"),
        route(
          "second-opinion",
          "routes/dashboard/caregiver.$patientId/second-opinion.tsx",
        ),
        route(
          "deep-search",
          "routes/dashboard/caregiver.$patientId/deep-search.tsx",
        ),
        route(
          "molecular-tumor-board",
          "routes/dashboard/caregiver.$patientId/molecular-tumor-board.tsx",
        ),
        route(
          "assistant",
          "routes/dashboard/caregiver.$patientId/assistant.tsx",
        ),
        route(
          "self-reports",
          "routes/dashboard/caregiver.$patientId/self-reports.tsx",
        ),
        route("access", "routes/dashboard/caregiver.$patientId/access.tsx"),
        route(
          "rnd-contribution/receipt/:consentId",
          "routes/dashboard/caregiver.$patientId/rnd-contribution.receipt.$consentId.tsx",
        ),
        route(
          "rnd-contribution",
          "routes/dashboard/caregiver.$patientId/rnd-contribution.tsx",
        ),
        route(
          "marketplace/receipt/:consentId",
          "routes/dashboard/caregiver.$patientId/marketplace.receipt.$consentId.tsx",
        ),
        route(
          "marketplace",
          "routes/dashboard/caregiver.$patientId/marketplace.tsx",
        ),
      ],
    ),
    route("documents", "routes/dashboard/documents/index.tsx"),
    route(
      "documents/:documentId",
      "routes/dashboard/documents.$documentId.tsx",
    ),
    route("messages", "routes/dashboard/messages.tsx"),
    route("caregivers", "routes/dashboard/caregivers.tsx"),
    route("caregiver/overview", "routes/dashboard/caregiver-overview.tsx"),
    route("patients", "routes/dashboard/patients.tsx"),
    route("timeline", "routes/dashboard/timeline.tsx"),
    route("biomarkers", "routes/dashboard/biomarkers.tsx"),
    route("self-reports", "routes/dashboard/self-reports.tsx"),
    route("todos", "routes/dashboard/todos.tsx"),
  ]),
]);

const dashboardProxyRoutes = prefix("dashboard", [
  route(
    "proxy/:proxyPatientId",
    "routes/dashboard/proxy.$proxyPatientId/_layout.tsx",
    [
      index("routes/dashboard/proxy.$proxyPatientId/index.tsx"),
      route(
        "documents",
        "routes/dashboard/proxy.$proxyPatientId/documents.tsx",
      ),
      route(
        "documents/:documentId",
        "routes/dashboard/proxy.$proxyPatientId/documents.$documentId.tsx",
      ),
      route(
        "biomarkers",
        "routes/dashboard/proxy.$proxyPatientId/biomarkers.tsx",
      ),
      route("timeline", "routes/dashboard/proxy.$proxyPatientId/timeline.tsx"),
      route("tasks", "routes/dashboard/proxy.$proxyPatientId/tasks.tsx"),
      route("explore", "routes/dashboard/proxy.$proxyPatientId/explore.tsx"),
      route(
        "guidelines",
        "routes/dashboard/proxy.$proxyPatientId/guidelines.tsx",
      ),
      route("trials", "routes/dashboard/proxy.$proxyPatientId/trials.tsx"),
      route(
        "trials/:nctId",
        "routes/dashboard/proxy.$proxyPatientId/trials.$nctId.tsx",
      ),
      route(
        "deep-search",
        "routes/dashboard/proxy.$proxyPatientId/deep-search.tsx",
      ),
      route(
        "second-opinion",
        "routes/dashboard/proxy.$proxyPatientId/second-opinion.tsx",
      ),
      route(
        "molecular-tumor-board",
        "routes/dashboard/proxy.$proxyPatientId/molecular-tumor-board.tsx",
      ),
      route(
        "self-reports",
        "routes/dashboard/proxy.$proxyPatientId/self-reports.tsx",
      ),
      route(
        "assistant",
        "routes/dashboard/proxy.$proxyPatientId/assistant.tsx",
      ),
      route("settings", "routes/dashboard/proxy.$proxyPatientId/settings.tsx"),
    ],
  ),
]);

const settingsRoutes = prefix("settings", [
  layout("routes/settings/layout.tsx", [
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
  ...dashboardProxyRoutes,
  ...settingsRoutes,
]);

const authRoutes = prefix("auth", [
  layout("routes/auth/layout.tsx", [
    route("sign-in", "routes/auth/sign-in.tsx"),
    route("sign-up", "routes/auth/sign-up.tsx"),
    route("sign-out", "routes/auth/sign-out.tsx"),
    route("resend-verification", "routes/auth/resend-verification.tsx"),
    route("complete-profile", "routes/auth/complete-profile.tsx"),
    route("post-sign-in", "routes/auth/post-sign-in.tsx"),
  ]),
  route("forget-password", "routes/auth/forget-password.tsx"),
  route("reset-password", "routes/auth/reset-password.tsx"),
]);

const adminRoutes = prefix("admin", [
  layout("routes/admin/layout.tsx", [
    index("routes/admin/dashboard.tsx"),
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
  route("auth/error", "routes/api/better-error.tsx"),
  route("auth/*", "routes/api/better.tsx"),
  route("color-scheme", "routes/api/color-scheme.ts"),
  route("text-size", "routes/api/text-size.ts"),
  route("language", "routes/api/language.ts"),
  route("messages", "routes/api/messages.ts"),
  route("chat", "routes/api/chat.ts"),
  route("ux/events", "routes/api/ux.events.ts"),
  route("ux/feedback", "routes/api/ux.feedback.ts"),
  route("caregiver/queue/analytics", "routes/api/caregiver.queue.analytics.ts"),
  route("caregiver/queue/stream", "routes/api.caregiver.queue.stream.ts"),
  route("caregivers", "routes/api/caregivers.ts"),
  route("proxy-patients", "routes/api/proxy-patients.ts"),
  route("documents", "routes/api/documents.ts"),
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
    "deep-search/reports/:reportId",
    "routes/api/deep-search.reports.$reportId.ts",
  ),
  route("stripe/checkout", "routes/api/stripe.checkout.ts"),
  route("stripe/webhook", "routes/api/stripe.webhook.ts"),
  route("admin/rnd-contribution", "routes/api/admin.rnd-contribution.ts"),
  route("admin/marketplace", "routes/api/admin.marketplace.ts"),
  route("poll/messages", "routes/api/poll.messages.ts"),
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
    "reports/:reportType/:reportId/email",
    "routes/api/reports.$reportType.$reportId.email.ts",
  ),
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
