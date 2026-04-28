import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

const rootDir = fileURLToPath(new URL("./", import.meta.url));

const markdownAsText = (): Plugin => ({
  name: "markdown-as-text",
  enforce: "pre",
  transform(code, id) {
    if (!id.split("?")[0]?.endsWith(".md")) return null;
    return {
      code: `export default ${JSON.stringify(code)};`,
      map: null,
    };
  },
});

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
