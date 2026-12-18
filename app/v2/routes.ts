import { index, type RouteConfig, route } from "@react-router/dev/routes";
export default [
  index("home.tsx"),
  route("upload/:token", "submit.tsx"),
  route("settings", "settings.tsx"),
  route("admin/health", "health.tsx"),
  route("admin/recovery", "recovery.tsx"),
  route("inbox", "inbox.tsx"),
  route("cases/:caseId/:tab?/:artifactId?", "case.tsx"),
] satisfies RouteConfig;
