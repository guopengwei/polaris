import { randomBytes } from "node:crypto";

export function createQaPassword(random = randomBytes) {
  return `Polaris-QA-${random(14).toString("base64url")}!`;
}
