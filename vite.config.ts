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
  // `react-router build` uses Vite's (experimental) Environment API. We disable
  // dep-optimizer reload behavior during build to avoid Cloudflare env hot-channel
  // assertions (no WS is available in build).
  optimizeDeps:
    command === "build" ? { noDiscovery: true, include: [] } : undefined,
  environments:
    command === "build"
      ? {
          // Vite env-specific settings: ensure the SSR environment also has dep
          // discovery disabled, otherwise Vite may attempt a deps-optimizer reload
          // and trip the Cloudflare hot-channel assertions (no WS in build).
          ssr: { optimizeDeps: { noDiscovery: true, include: [] } },
        }
      : undefined,
  server: {
    open: true,
  },
  build: {
    minify: true,
  },
}));
