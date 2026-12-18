import { execFileSync } from "node:child_process";
import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { markdownAsText } from "./config/markdown-as-text.vite";
import { reactPdfKitCloudflareCompat } from "./config/react-pdf-kit-cloudflare.vite";
import { offlineReviewBoundary } from "./config/v2/offline-review.vite";
import {
  findWranglerConfigs,
  releaseTarget,
} from "./scripts/deploy-all-workers.mjs";
import { clientArchitectureGuard } from "./scripts/quality/check-architecture.mjs";

const INITIAL_SHELL_LUCIDE_ICONS = new Set([
  "activity",
  "alert-triangle",
  "archive",
  "arrow-down",
  "arrow-left",
  "book-open-check",
  "calendar-check-2",
  "calendar-clock",
  "check",
  "chevron-down",
  "chevron-left",
  "chevron-right",
  "circle-alert",
  "circle-check-big",
  "circle-exclamation-point",
  "circle-fading-plus",
  "circle-gauge",
  "circle-user",
  "circle-x",
  "cloud-upload",
  "coins",
  "compass",
  "ellipsis",
  "face-neutral",
  "file-text",
  "flask-conical",
  "gift",
  "house",
  "info",
  "laptop",
  "layout-dashboard",
  "list-todo",
  "loader-circle",
  "log-out",
  "menu",
  "message-square",
  "microscope",
  "moon",
  "notebook-pen",
  "notebook-tabs",
  "panel-left",
  "plus",
  "refresh-cw",
  "sparkles",
  "square",
  "sun",
  "trash",
  "trash-2",
  "triangle-alert",
  "triangle-exclamation-point",
  "user-cog",
  "user-plus",
  "users",
  "x",
]);

const ADMIN_DASHBOARD_LUCIDE_ICONS = new Set([
  "badge-dollar-sign",
  "database",
  "download",
  "gauge",
  "heart-handshake",
  "shield-alert",
  "shield-exclamation-point",
  "stethoscope",
]);

function initialShellIconChunk(id: string) {
  const match = id.match(/lucide-react\/dist\/esm\/icons\/([^/?]+)\.mjs/u);
  if (match?.[1] && ADMIN_DASHBOARD_LUCIDE_ICONS.has(match[1]))
    return "admin-dashboard-icons";
  if (match?.[1] && INITIAL_SHELL_LUCIDE_ICONS.has(match[1])) {
    return "initial-shell-icons";
  }
}

const target = releaseTarget();
const v2 = target.id === "v2";
if (v2) findWranglerConfigs("v2");
export default defineConfig(({ command }) => ({
  publicDir: v2 ? false : "public",
  define: {
    "import.meta.env.POLARIS_BUILD_SHA": JSON.stringify(
      command === "build"
        ? execFileSync("git", ["rev-parse", "HEAD"], {
            encoding: "utf8",
          }).trim()
        : "",
    ),
  },
  plugins: [
    markdownAsText(),
    cloudflare({
      viteEnvironment: { name: "ssr" },
      configPath: target.source,
      ...(v2 && {
        remoteBindings: false,
        persistState: { path: ".wrangler/v2-state" },
        auxiliaryWorkers: [
          {
            configPath: "wrangler.workflows.jsonc",
            viteEnvironment: { name: "workflows" },
          },
          {
            configPath: "wrangler.ops.jsonc",
            viteEnvironment: { name: "ops" },
          },
        ],
      }),
    }),
    ...(v2
      ? [offlineReviewBoundary(), reactPdfKitCloudflareCompat()]
      : [tailwindcss()]),
    reactRouter(),
    tsconfigPaths(),
  ],
  // `react-router build` uses Vite's Environment API. Keep dependency
  // discovery disabled during build to avoid Cloudflare hot-channel asserts.
  optimizeDeps: command === "build" ? { noDiscovery: true } : undefined,
  environments:
    command === "build"
      ? {
          ...(v2 && {
            workflows: { build: { outDir: "build-v2/workflows" } },
            ops: { build: { outDir: "build-v2/ops" } },
          }),
          client: {
            build: {
              rollupOptions: {
                plugins: [clientArchitectureGuard()],
                output: {
                  // Group shared controls without pulling their transitive icon
                  // imports into every route that renders a button.
                  onlyExplicitManualChunks: true,
                  // Co-locate framework modules used together on initial navigation.
                  manualChunks(id) {
                    if (
                      id.endsWith("/app/lib/errors/route-error-presentation.ts")
                    )
                      return "i18n-runtime";
                    if (
                      /\/app\/lib\/(color-scheme|text-size)\/components\.tsx$/u.test(
                        id,
                      )
                    )
                      return "display-preferences";
                    if (
                      /\/app\/lib\/i18n\/(config|context|format|intl|meta|root-fallback-copy)\.tsx?$/u.test(
                        id,
                      )
                    )
                      return "i18n-runtime";
                    if (
                      /\/node_modules\/(react|react-dom|scheduler|react-router)\//u.test(
                        id,
                      )
                    )
                      return "react-runtime";
                    if (
                      /\/node_modules\/@radix-ui\/(react-slot|react-compose-refs|utils)\//u.test(
                        id,
                      )
                    )
                      return "slot";
                    if (
                      /\/node_modules\/@radix-ui\/react-(alert-dialog|dialog|avatar|separator)\//u.test(
                        id,
                      ) ||
                      /\/app\/components\/ui\/(alert-dialog|avatar|badge|card|separator|sheet|sidebar|tooltip)\.tsx$/u.test(
                        id,
                      )
                    )
                      return "workspace-controls";
                    // Keep route-specific Radix widgets out of the shared menu and tooltip bundle.
                    if (
                      /\/node_modules\/(@radix-ui|@floating-ui|react-remove-scroll(-bar)?|react-style-singleton|use-callback-ref|use-sidecar|aria-hidden)\//u.test(
                        id,
                      ) &&
                      !/\/react-(select|slider|switch|hover-card|collapsible|popover|progress|radio-group|tabs|checkbox|scroll-area|label)\//u.test(
                        id,
                      )
                    )
                      return "shell-overlays";
                    if (/\/lucide-react\/dist\/esm\/(?!icons\/)/u.test(id))
                      return "initial-shell-icons";
                    return initialShellIconChunk(id);
                  },
                },
              },
            },
          },
          ssr: {
            optimizeDeps: { noDiscovery: true },
            build: {
              rollupOptions: {
                plugins: [reactPdfKitCloudflareCompat()],
              },
            },
          },
        }
      : undefined,
  server: {
    open: true,
  },
  build: {
    minify: true,
    rollupOptions: {
      output: {
        manualChunks: initialShellIconChunk,
      },
    },
  },
}));
