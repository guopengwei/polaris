import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { markdownAsText } from "./config/markdown-as-text.vite";
import {
  pdfKitPackageBrowserEntry,
  reactPdfKitCloudflareCompat,
} from "./config/react-pdf-kit-cloudflare.vite";
import { clientArchitectureGuard } from "./scripts/quality/check-architecture.mjs";

const INITIAL_SHELL_LUCIDE_ICONS = new Set([
  "activity",
  "alert-triangle",
  "archive",
  "arrow-down",
  "arrow-left",
  "book-open-check",
  "calendar-clock",
  "circle-alert",
  "circle-check-big",
  "circle-user",
  "circle-x",
  "check",
  "chevron-down",
  "chevron-right",
  "cloud-upload",
  "coins",
  "compass",
  "ellipsis",
  "file-text",
  "flask-conical",
  "gift",
  "house",
  "info",
  "laptop",
  "layout-dashboard",
  "list-todo",
  "menu",
  "message-square",
  "microscope",
  "moon",
  "notebook-pen",
  "notebook-tabs",
  "plus",
  "refresh-cw",
  "sparkles",
  "square",
  "sun",
  "trash-2",
  "triangle-alert",
  "user-plus",
  "users",
  "x",
]);

function initialShellIconChunk(id: string) {
  const match = id.match(/lucide-react\/dist\/esm\/icons\/([^/?]+)\.mjs/u);
  if (match?.[1] && INITIAL_SHELL_LUCIDE_ICONS.has(match[1])) {
    return "initial-shell-icons";
  }
}

export default defineConfig(({ command }) => ({
  plugins: [
    markdownAsText(),
    cloudflare({
      viteEnvironment: { name: "ssr" },
    }),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
  ],
  // `react-router build` uses Vite's Environment API. Keep dependency
  // discovery disabled during build to avoid Cloudflare hot-channel asserts.
  optimizeDeps: command === "build" ? { noDiscovery: true } : undefined,
  resolve: {
    alias: {
      pdfkit: pdfKitPackageBrowserEntry,
    },
  },
  environments:
    command === "build"
      ? {
          client: {
            build: {
              rollupOptions: {
                plugins: [clientArchitectureGuard()],
                output: {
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
                    if (/\/node_modules\/@radix-ui\/react-slot\//u.test(id))
                      return "slot";
                    if (
                      /\/node_modules\/@radix-ui\/react-(dropdown-menu|tooltip)\//u.test(
                        id,
                      )
                    )
                      return "shell-overlays";
                    if (
                      /\/node_modules\/@radix-ui\/react-(alert-dialog|dialog)\//u.test(
                        id,
                      )
                    )
                      return "dialogs";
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
