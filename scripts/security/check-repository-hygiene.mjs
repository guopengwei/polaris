#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import process from "node:process";

const trackedFiles = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean);

const forbiddenPaths = [
  {
    pattern: /^\.wrangler\//,
    reason: "Cloudflare local runtime state",
  },
  {
    pattern: /(^|\/)\.dev\.vars$/,
    reason: "local secret file",
  },
  {
    pattern: /(^|\/)\.env(?:\..+)?$/,
    reason: "environment secret file",
  },
  {
    pattern: /\.(?:sqlite3?|db)(?:-(?:shm|wal))?$/i,
    reason: "local database",
  },
  {
    pattern:
      /^(?:patient_.+\.json|scripts\/(?:patient_.+\.json|documents_raw\.json|doc_\d+\.md))$/i,
    reason: "patient-specific work product",
  },
  {
    pattern: /^scripts\/extract_(?:patient|case|[a-z]+\d*)\.(?:mjs|py)$/i,
    reason:
      "patient-specific extraction script; use a generic, synthetic-data CLI",
  },
];

const secretPatterns = [
  { pattern: /\bgh[pousr]_[A-Za-z0-9_]{30,}\b/g, reason: "GitHub token" },
  { pattern: /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g, reason: "GitHub token" },
  {
    pattern: /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/g,
    reason: "OpenAI-style API key",
  },
  { pattern: /\bAIza[0-9A-Za-z_-]{30,}\b/g, reason: "Google API key" },
  { pattern: /\bsk_live_[0-9A-Za-z]{20,}\b/g, reason: "Stripe live secret" },
  {
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
    reason: "private key",
  },
];

const textExtensions = new Set([
  "",
  ".cjs",
  ".css",
  ".csv",
  ".html",
  ".js",
  ".json",
  ".jsonc",
  ".jsx",
  ".md",
  ".mjs",
  ".py",
  ".sql",
  ".ts",
  ".tsx",
  ".txt",
  ".yaml",
  ".yml",
]);

const legacyOperationalArtifacts = new Set(
  (
    await readFile(
      new URL(
        "../../config/security/legacy-operational-artifacts.sha256",
        import.meta.url,
      ),
      "utf8",
    )
  )
    .split("\n")
    .filter((line) => /^[0-9a-f]{64}$/u.test(line)),
);
const operationalOutput =
  /^(?:\.scratch\/.*?\.(?:log|pdf|png|jpe?g|webp|zip|tar|gz|jsonl)|.*?\/__pycache__\/[^/]+\.pyc)$/iu;

const findings = [];

for (const file of trackedFiles) {
  for (const rule of forbiddenPaths) {
    if (rule.pattern.test(file)) {
      findings.push({ file, reason: rule.reason });
    }
  }

  let bytes;
  try {
    bytes = await readFile(file);
  } catch {
    continue;
  }

  if (operationalOutput.test(file)) {
    const fingerprint = createHash("sha256")
      .update(file)
      .update("\x00")
      .update(bytes)
      .digest("hex");
    if (!legacyOperationalArtifacts.has(fingerprint)) {
      findings.push({
        file,
        reason: "generated operational artifact; keep it out of Git",
      });
    }
  }

  if (bytes.subarray(0, 16).toString("ascii") === "SQLite format 3\u0000") {
    findings.push({ file, reason: "SQLite database content" });
  }

  if (!textExtensions.has(extname(file).toLowerCase()) || bytes.includes(0)) {
    continue;
  }

  const text = bytes.toString("utf8");
  for (const rule of secretPatterns) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(text)) {
      findings.push({ file, reason: rule.reason });
    }
  }
}

const uniqueFindings = [
  ...new Map(
    findings.map((finding) => [
      `${finding.file}\u0000${finding.reason}`,
      finding,
    ]),
  ).values(),
].sort((left, right) => left.file.localeCompare(right.file));

if (uniqueFindings.length > 0) {
  console.error(
    "Repository hygiene check failed. Potential sensitive artifacts:",
  );
  for (const finding of uniqueFindings) {
    console.error(`- ${finding.file}: ${finding.reason}`);
  }
  console.error(
    "Remove the artifact, rotate any exposed credential, and purge it from Git history before release.",
  );
  process.exit(1);
}

console.log(
  `Repository hygiene check passed (${trackedFiles.length} tracked files scanned).`,
);
