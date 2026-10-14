import { defineConfig, mergeConfig } from "vitest/config";
import base from "../../vitest.config";

// Isolated bug-observation probes: intentionally excluded from the normal suite.
export default mergeConfig(
  base,
  defineConfig({
    test: {
      include: [".scratch/codebase-review-2026-10-14/*.repro.{ts,tsx}"],
    },
  }),
);
