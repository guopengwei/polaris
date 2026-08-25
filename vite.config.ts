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
  },
}));
