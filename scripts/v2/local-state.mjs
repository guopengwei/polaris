// A rehearsal has separate D1, R2, Durable Objects and Workflow state. Never
// let the selector point to an arbitrary path or an existing v1 fixture.
export function localState(rehearsal = process.env.POLARIS_V2_REHEARSAL) {
  if (rehearsal === undefined) return ".wrangler/v2-state";
  if (!/^[a-f0-9]{16}$/.test(rehearsal))
    throw new Error("Invalid local rehearsal ID");
  return ".wrangler/v2-rehearsal-" + rehearsal;
}

export const fixturePort = localState() === ".wrangler/v2-state" ? 8896 : 8897;
export const fixtureOrigin = "http://127.0.0.1:" + fixturePort;
