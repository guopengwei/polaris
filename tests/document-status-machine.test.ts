import { describe, expect, it } from "vitest";

import {
  canTransitionDocumentStatus,
  DOCUMENT_STATUS_TRANSITIONS,
} from "~/lib/documents/status-machine";

describe("document status machine", () => {
  it("documents legal transitions", () => {
    expect(DOCUMENT_STATUS_TRANSITIONS).toEqual({
      pending: ["processing", "failed", "archived"],
      processing: ["ready", "manual_review", "failed", "archived"],
      ready: ["processing", "archived"],
      manual_review: ["processing", "ready", "failed", "archived"],
      failed: ["processing", "archived"],
      archived: [],
    });
  });

  it("rejects stale terminal-to-pending rewrites", () => {
    expect(canTransitionDocumentStatus("ready", "pending")).toBe(false);
    expect(canTransitionDocumentStatus("manual_review", "pending")).toBe(false);
    expect(canTransitionDocumentStatus("failed", "pending")).toBe(false);
  });
});
