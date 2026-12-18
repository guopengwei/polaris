import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { hashPassword } from "better-auth/crypto";
import { parseJsonc } from "../deploy-all-workers.mjs";
import { resourceTarget } from "./resource-target.mjs";

const [kind, handle, ...rest] = process.argv.slice(2);
if (
  rest.length ||
  !["patient", "helper"].includes(kind) ||
  !/^([a-z][a-z0-9-]{2,32})$/.test(handle ?? "")
)
  throw Error("Expected patient or helper and a lowercase private handle");
const { connection } = resourceTarget(["--env", "production"]);
const path = join(
  homedir(),
  ".config",
  "polaris-operator",
  "neopolaris",
  "private",
);
mkdirSync(path, { recursive: true, mode: 0o700 });
const id = randomUUID();
const email = handle + "@neopolaris.invalid";
const name = handle[0].toUpperCase() + handle.slice(1);
const password = randomBytes(32).toString("base64url");
const hash = await hashPassword(password);
if (!/^[0-9a-f]+:[0-9a-f]+$/.test(hash))
  throw Error("Unexpected password format");
const { FREE_TRIAL_CREDITS: amount } = parseJsonc(
  readFileSync("wrangler.jsonc", "utf8"),
).vars;
if (!/^\d{1,6}$/.test(amount)) throw Error("Invalid starting balance");
const scratch = mkdtempSync(join(tmpdir(), "neopolaris-"));
const file = join(scratch, "account.sql");
// A locally issued identifier, never an assertion of ownership of a real mailbox.
// One D1 import transaction provisions the identity and its initial entitlements.
const output = join(path, handle + ".txt");
try {
  writeFileSync(
    output,
    ["https://neopolaris.dpath.ai/", email, password, ""].join("\n"),
    { flag: "wx", mode: 0o600 },
  );
  writeFileSync(
    file,
    `INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES('${id}','${name}','${email}',1,unixepoch(),unixepoch());
INSERT INTO account(id,userId,providerId,accountId,password,createdAt,updatedAt) VALUES('${randomUUID()}','${id}','credential','${id}','${hash}',unixepoch(),unixepoch());
${
  kind === "patient"
    ? `INSERT INTO care_cases(id,patient) VALUES('${randomUUID()}','${id}');
INSERT INTO credit_ledger(id,payer,amount,effect,recorded) VALUES('trial:${id}','${id}',${amount},'trial:${id}',unixepoch());`
    : ""
}
`,
    { flag: "wx", mode: 0o600 },
  );
  try {
    execFileSync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "d1",
        "execute",
        "DB",
        "--file",
        file,
        "--yes",
        ...connection,
      ],
      { stdio: "pipe" },
    );
  } catch {
    throw Error(
      "Issuance not confirmed. Check the live database before retrying. The local login file has been retained.",
    );
  }
  console.log("Issued", kind, "login at", output);
} finally {
  rmSync(file, { force: true });
  rmSync(scratch, { recursive: true, force: true });
}
