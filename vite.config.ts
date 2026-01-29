import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const markdownAsText = (): Plugin => ({
  name: "markdown-as-text",
  enforce: "pre",
  transform(code, id) {
    if (!id.endsWith(".md")) return null;
    return {
      code: `export default ${JSON.stringify(code)};`,
      map: null,
    };
  },
});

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
  // `react-router build` uses Vite's Environment API. Disable dep optimization
  // during build to avoid Cloudflare hot-channel assertions (no WS in build).
  optimizeDeps:
    command === "build"
      ? { disabled: true, noDiscovery: true, include: [] }
      : undefined,
  environments:
    command === "build"
      ? {
          ssr: {
            optimizeDeps: { disabled: true, noDiscovery: true, include: [] },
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
