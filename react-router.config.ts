import type { Config } from "@react-router/dev/config";

export default {
  ...(process.env.POLARIS_TARGET === "v2" && {
    appDirectory: "app/v2",
    buildDirectory: "build-v2",
  }),
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: true,
  future: {
    v8_middleware: true,
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
