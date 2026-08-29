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
  "cloud-upload",
  "coins",
  "compass",
  "ellipsis",
  "file-text",
  "flask-conical",
  "gift",
  "house",
  "info",
  "layout-dashboard",
  "list-todo",
  "menu",
  "message-square",
  "microscope",
  "notebook-pen",
  "notebook-tabs",
  "plus",
  "refresh-cw",
  "sparkles",
  "square",
  "trash-2",
  "triangle-alert",
  "user-plus",
  "users",
  "x",
]);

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
        manualChunks(id) {
          const match = id.match(
            /lucide-react\/dist\/esm\/icons\/([^/?]+)\.mjs/u,
          );
          if (match?.[1] && INITIAL_SHELL_LUCIDE_ICONS.has(match[1])) {
            return "initial-shell-icons";
          }
        },
      },
    },
  },
}));
