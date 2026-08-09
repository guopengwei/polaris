import { describe, expect, it } from "vitest";
import { findPinningFailures } from "../scripts/security/check-workflow-actions.mjs";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const DIGEST = "a".repeat(64);

describe("workflow action pinning", () => {
  it("accepts full commit SHAs in step and reusable-workflow forms", () => {
    expect(
      findPinningFailures([
        {
          path: ".github/workflows/test.yml",
          content: [
            `- uses: actions/checkout@${SHA}`,
            `uses: "owner/repo/.github/workflows/reuse.yml@${SHA}"`,
            "  - uses: ./.github/actions/local",
          ].join("\n"),
        },
      ]),
    ).toEqual([]);
  });

  it("rejects dashed, quoted, and reusable mutable references", () => {
    const failures = findPinningFailures([
      {
        path: ".github/workflows/test.yml",
        content: [
          "- uses: actions/checkout@v4",
          "uses: 'owner/repo@main'",
          "uses: owner/repo/.github/workflows/reuse.yml@release",
        ].join("\n"),
      },
    ]);
    expect(failures).toHaveLength(3);
    expect(failures.join("\n")).toMatch(/40-character commit SHA/i);
  });

  it("requires immutable Docker digests", () => {
    expect(
      findPinningFailures([
        {
          path: ".github/workflows/test.yml",
          content: `- uses: docker://alpine:3.20@sha256:${DIGEST}`,
        },
      ]),
    ).toEqual([]);
    expect(
      findPinningFailures([
        {
          path: ".github/workflows/test.yml",
          content: "- uses: docker://alpine:latest",
        },
      ]).join("\n"),
    ).toMatch(/sha256 digest/i);
  });

  it("checks composite action files with the same policy", () => {
    const failures = findPinningFailures([
      {
        path: ".github/actions/example/action.yml",
        content:
          "runs:\n  using: composite\n  steps:\n    - uses: owner/repo@v1",
      },
    ]);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain(".github/actions/example/action.yml:4");
  });

  it("rejects empty or missing external references", () => {
    const failures = findPinningFailures([
      {
        path: ".github/workflows/test.yml",
        content: "uses:\n- uses: owner/repo",
      },
    ]);
    expect(failures).toHaveLength(2);
  });
});
