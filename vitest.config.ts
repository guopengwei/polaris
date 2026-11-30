import path from "node:path";
import { fileURLToPath } from "node:url";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";
import { markdownAsText } from "./config/markdown-as-text.vite";
import assignments from "./config/test-projects.json";

const rootDir = fileURLToPath(new URL("./", import.meta.url));

const excluded = [
  "**/node_modules/**",
  "**/dist/**",
  "**/.react-router/**",
  "**/cypress/**",
  "**/e2e/**",
  "**/.{idea,git,cache,output,temp}/**",
  "**/app/routes/**/*.test.ts",
  "**/old_system/**",
];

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
    isolate: true,
    globals: true,
    reporters: ["default"],
    pool: "forks",
    // D1-backed suites create isolated sql.js databases. Bound worker
    // concurrency so initialization does not starve route and auth tests.
    maxWorkers: 1,
    exclude: excluded,
    projects: [
      ...Object.entries(assignments).map(([name, include]) => ({
        extends: true as const,
        test: {
          name,
          include,
          environment: name === "d1-jsdom" ? "jsdom" : "node",
        },
      })),
      {
        extends: true,
        test: {
          name: "ui",
          environment: "jsdom",
          exclude: [...excluded, ...Object.values(assignments).flat()],
        },
      },
    ],
    coverage: {
      enabled: false,
    },
  },
});
