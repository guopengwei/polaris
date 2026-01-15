import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command }) => ({
  plugins: [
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
  server: {
    open: true,
  },
  build: {
    minify: true,
  },
}));
