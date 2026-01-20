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
    route("support", "routes/dashboard/support.tsx"),
    route(
      "support/:patientId",
      "routes/dashboard/support.$patientId/_layout.tsx",
      [
        index("routes/dashboard/support.$patientId/summary.tsx"),
        route("timeline", "routes/dashboard/support.$patientId/timeline.tsx"),
        route(
          "biomarkers",
          "routes/dashboard/support.$patientId/biomarkers.tsx",
        ),
        route(
          "documents",
          "routes/dashboard/support.$patientId/documents.tsx",
          [
            route(
              ":documentId/preview",
              "routes/dashboard/support.$patientId/documents.$documentId.preview.tsx",
            ),
          ],
        ),
        route("messages", "routes/dashboard/support.$patientId/messages.tsx"),
        route("tasks", "routes/dashboard/support.$patientId/tasks.tsx"),
        route(
          "guidelines",
          "routes/dashboard/support.$patientId/guidelines.tsx",
        ),
        route("trials", "routes/dashboard/support.$patientId/trials.tsx"),
        route(
          "second-opinion",
          "routes/dashboard/support.$patientId/second-opinion.tsx",
        ),
        route(
          "deep-search",
          "routes/dashboard/support.$patientId/deep-search.tsx",
        ),
        route(
          "molecular-tumor-board",
          "routes/dashboard/support.$patientId/molecular-tumor-board.tsx",
        ),
        route("assistant", "routes/dashboard/support.$patientId/assistant.tsx"),
        route(
          "self-reports",
          "routes/dashboard/support.$patientId/self-reports.tsx",
        ),
        route("access", "routes/dashboard/support.$patientId/access.tsx"),
        route(
          "rnd-contribution/receipt/:consentId",
          "routes/dashboard/support.$patientId/rnd-contribution.receipt.$consentId.tsx",
        ),
        route(
          "rnd-contribution",
          "routes/dashboard/support.$patientId/rnd-contribution.tsx",
        ),
        route(
          "marketplace/receipt/:consentId",
          "routes/dashboard/support.$patientId/marketplace.receipt.$consentId.tsx",
        ),
        route(
          "marketplace",
          "routes/dashboard/support.$patientId/marketplace.tsx",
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
    route("caregiver", "routes/dashboard/caregiver.tsx"),
    route("patients", "routes/dashboard/patients.tsx"),
    route("timeline", "routes/dashboard/timeline.tsx"),
    route("biomarkers", "routes/dashboard/biomarkers.tsx"),
    route("self-reports", "routes/dashboard/self-reports.tsx"),
    route("todos", "routes/dashboard/todos.tsx"),
  ]),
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
  route("support/queue/analytics", "routes/api/support.queue.analytics.ts"),
  route("caregivers", "routes/api/caregivers.ts"),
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
]);

export default [
  index("routes/index.tsx"),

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
