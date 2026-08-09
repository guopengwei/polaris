import path from "node:path";
import { fileURLToPath } from "node:url";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";
import { markdownAsText } from "./config/markdown-as-text.vite";

const rootDir = fileURLToPath(new URL("./", import.meta.url));

export default defineConfig({
  plugins: [markdownAsText(), tsconfigPaths()],
  resolve: {
    alias: {
      "cloudflare:workers": path.join(
        rootDir,
        "tests",
        "mocks",
        "cloudflare-workers.ts",
      ),
      "cloudflare:email": path.join(
        rootDir,
        "tests",
        "mocks",
        "cloudflare-email.ts",
      ),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    reporters: ["default"],
    pool: "threads",
    coverage: {
      enabled: false,
      provider: "v8",
      reporter: ["text", "json-summary"],
      reportsDirectory: "coverage",
    },
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.react-router/**",
      "**/cypress/**",
      "**/.{idea,git,cache,output,temp}/**",
      "**/app/routes/**/*.test.ts",
      "**/old_system/**",
    ],
  },
});
