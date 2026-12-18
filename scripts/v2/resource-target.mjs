import { validateV2Configs } from "../release/v2-config.mjs";
import { localState } from "./local-state.mjs";
import { verifyDeployment } from "./verify-build.mjs";

const localArgs = [
  "--config",
  "wrangler.v2.jsonc",
  "--env",
  "development",
  "--local",
  "--persist-to",
  localState(),
];

export function resourceTarget(argv) {
  validateV2Configs();
  const remote = argv.length > 0;
  if (
    remote &&
    (argv.length !== 2 ||
      argv[0] !== "--env" ||
      !["staging", "production"].includes(argv[1]))
  )
    throw new Error("Expected --env staging or --env production");
  const environment = remote ? argv[1] : "development";
  if (remote) verifyDeployment(environment);
  const connection = remote
    ? ["--config", "build-v2/server/wrangler.json", "--remote"]
    : localArgs;
  return { environment, connection };
}
