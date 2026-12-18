import { describe, expect, it } from "vitest";

import { buildDeployArgs } from "../scripts/deploy.mjs";

describe("deploy script", () => {
  it("deploys the main app from the generated server Wrangler config", () => {
    expect(buildDeployArgs()).toEqual([
      "deploy",
      "--config",
      "build/server/wrangler.json",
    ]);
  });
});

import { afterEach, vi } from "vitest";
import { main as app } from "../scripts/deploy.mjs";
import {
  checkBuildTarget,
  DEPLOYMENT_ORDER,
  main as graph,
} from "../scripts/deploy-all-workers.mjs";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});
describe.each([
  ["app", app, ["wrangler.jsonc"]],
  ["graph", graph, DEPLOYMENT_ORDER],
] as const)("%s target safety", (_, main, configs) => {
  it("rejects invalid or ambiguous argv without ever executing a command", async () => {
    const run = vi.fn();
    const prepare = vi.fn();
    for (const argv of [
      [],
      ["--"],
      ["--env"],
      ["--env="],
      ["--skip-build"],
      ["--env", "--dry-run"],
      ["--en", "staging"],
      ["--env=prod"],
      ["--env=production", "--dryrun"],
      ["--env", "staging", "-e", "production"],
      ["--env=production", "--", "--dry-run"],
    ])
      await expect(main(argv, { run, prepare })).rejects.toThrow();
    vi.stubEnv("CLOUDFLARE_ENV", "staging");
    await expect(main(["--env=production"], { run, prepare })).rejects.toThrow(
      /conflicts/,
    );
    expect(run).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });

  it("prints a staging plan without preparing, building, or deploying", async () => {
    const run = vi.fn();
    const prepare = vi.fn();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await main(["--", "--env=staging", "--dry-run"], { run, prepare });
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining("build/server/wrangler.json --env staging"),
    );
    expect(run).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });

  it.each(["production", "staging"])(
    "sends exact %s argv to an injected runner",
    async (env) => {
      vi.stubEnv("CLOUDFLARE_ENV", undefined);
      const run = vi.fn();
      const prepare = vi.fn();
      const finishGraph = vi.fn();
      const openGraph = vi.fn(async (_target: string) => finishGraph);
      await main(["--env", env], { run, prepare, openGraph });
      expect(openGraph).toHaveBeenCalledWith(env);
      expect(finishGraph).toHaveBeenCalledOnce();
      const startOrder = openGraph.mock.invocationCallOrder[0];
      const deployOrder = run.mock.invocationCallOrder[1];
      if (startOrder === undefined || deployOrder === undefined)
        throw new Error("Missing graph fence or deployment call");
      expect(startOrder).toBeLessThan(deployOrder);
      expect(prepare).toHaveBeenCalledWith(env);
      expect(
        run.mock.calls.map(([cmd, args, vars]) => [
          cmd,
          args,
          vars.CLOUDFLARE_ENV,
        ]),
      ).toEqual([
        ["pnpm", ["build"], env === "staging" ? env : undefined],
        ...configs.map((config) => [
          "pnpm",
          [
            "exec",
            "wrangler",
            "deploy",
            "--config",
            config === "wrangler.jsonc" ? "build/server/wrangler.json" : config,
            ...(env === "staging" ? ["--env", "staging"] : []),
          ],
          env === "staging" ? env : undefined,
        ]),
      ]);
    },
  );

  it("rejects wrong cached builds before deploying any worker", async () => {
    vi.stubEnv("CLOUDFLARE_ENV", undefined);
    const run = vi.fn();
    await expect(
      main(["--skip-build", "-e", "production"], {
        run,
        prepare: () =>
          checkBuildTarget(
            { name: "polaris-app-staging", vars: { ENVIRONMENT: "staging" } },
            "production",
          ),
      }),
    ).rejects.toThrow(/build/);
    expect(run).not.toHaveBeenCalled();
  });
});

it.each(["production", "staging"])(
  "deploys only the three v2 Workers to %s",
  async (env) => {
    vi.stubEnv("POLARIS_TARGET", "v2");
    vi.stubEnv("CLOUDFLARE_ENV", undefined);
    const run = vi.fn();
    const prepareV2 = vi.fn();
    const openGraph = vi.fn();
    const prepare = vi.fn();
    await graph(["--env", env], { run, prepare, prepareV2, openGraph });
    expect(prepareV2).toHaveBeenCalledWith(env);
    expect(prepare).not.toHaveBeenCalled();
    expect(openGraph).not.toHaveBeenCalled();
    expect(run.mock.calls[0]?.[2].CLOUDFLARE_ENV).toBe(env);
    expect(run.mock.calls.map(([, args]) => args)).toEqual([
      ["v2:build"],
      ...["workflows", "server", "ops"].map((role) => [
        "exec",
        "wrangler",
        "deploy",
        "--config",
        `build-v2/${role}/wrangler.json`,
      ]),
    ]);
  },
);
