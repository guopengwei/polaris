import { describe, expect, it, vi } from "vitest";

import {
  buildDocumentInsightArtifactKey,
  deleteInsightTextArtifacts,
  readInsightTextArtifacts,
  writeInsightTextArtifacts,
} from "~/lib/documents/insight-artifacts";

describe("document insight artifacts", () => {
  it("builds stable R2 keys", () => {
    expect(
      buildDocumentInsightArtifactKey({
        patientId: "patient-1",
        documentId: "document-1",
        jobId: "job-1",
        extension: "md",
      }),
    ).toBe("insights/patient-1/document-1/job-1.md");
  });

  it("builds revision-scoped R2 keys", () => {
    expect(
      buildDocumentInsightArtifactKey({
        patientId: "patient-1",
        documentId: "document-1",
        jobId: "job-1",
        revisionId: "revision-1",
        extension: "txt",
      }),
    ).toBe("insights/patient-1/document-1/job-1/revision-1.txt");
  });

  it("falls back to legacy D1 text when storage keys are absent", async () => {
    const r2 = { get: vi.fn() };

    const text = await readInsightTextArtifacts({
      r2: r2 as never,
      insight: {
        markdown: "# Legacy",
        extractedText: "Legacy text",
        markdownStorageKey: null,
        extractedTextStorageKey: null,
      },
    });

    expect(text).toEqual({
      markdown: "# Legacy",
      extractedText: "Legacy text",
    });
    expect(r2.get).not.toHaveBeenCalled();
  });

  it("reads stored artifacts before legacy D1 text", async () => {
    const r2 = {
      get: vi.fn(async (key: string) => ({
        text: async () =>
          key.endsWith(".md") ? "# Stored markdown" : "Stored text",
      })),
    };

    const text = await readInsightTextArtifacts({
      r2: r2 as never,
      insight: {
        markdown: "# Legacy",
        extractedText: "Legacy text",
        markdownStorageKey: "insights/patient-1/document-1/job-1.md",
        extractedTextStorageKey: "insights/patient-1/document-1/job-1.txt",
      },
    });

    expect(text).toEqual({
      markdown: "# Stored markdown",
      extractedText: "Stored text",
    });
    expect(r2.get).toHaveBeenCalledTimes(2);
  });

  it("writes only present text artifacts", async () => {
    const r2 = { put: vi.fn(async () => undefined) };

    const keys = await writeInsightTextArtifacts({
      r2: r2 as never,
      patientId: "patient-1",
      documentId: "document-1",
      jobId: "job-1",
      revisionId: "revision-1",
      markdown: "# Markdown",
      extractedText: null,
    });

    expect(keys).toEqual({
      markdownStorageKey: "insights/patient-1/document-1/job-1/revision-1.md",
      extractedTextStorageKey: null,
    });
    expect(r2.put).toHaveBeenCalledWith(
      "insights/patient-1/document-1/job-1/revision-1.md",
      "# Markdown",
      {
        httpMetadata: { contentType: "text/markdown; charset=utf-8" },
      },
    );
  });

  it("deletes previously written artifacts when a later write fails", async () => {
    const r2 = {
      put: vi
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error("R2 write failed")),
      delete: vi.fn(async () => undefined),
    };

    await expect(
      writeInsightTextArtifacts({
        r2: r2 as never,
        patientId: "patient-1",
        documentId: "document-1",
        jobId: "job-1",
        revisionId: "revision-2",
        markdown: "# Markdown",
        extractedText: "Extracted text",
      }),
    ).rejects.toThrow("R2 write failed");

    expect(r2.delete).toHaveBeenCalledOnce();
    expect(r2.delete).toHaveBeenCalledWith(
      "insights/patient-1/document-1/job-1/revision-2.md",
    );
  });

  it("does not clean up the committed deterministic key when a revision write fails", async () => {
    const r2 = {
      put: vi
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error("R2 write failed")),
      delete: vi.fn(async () => undefined),
    };

    await expect(
      writeInsightTextArtifacts({
        r2: r2 as never,
        patientId: "patient-1",
        documentId: "document-1",
        jobId: "job-1",
        revisionId: "retry-1",
        markdown: "# Markdown",
        extractedText: "Extracted text",
      }),
    ).rejects.toThrow("R2 write failed");

    expect(r2.delete).toHaveBeenCalledWith(
      "insights/patient-1/document-1/job-1/retry-1.md",
    );
    expect(r2.delete).not.toHaveBeenCalledWith(
      "insights/patient-1/document-1/job-1.md",
    );
  });

  it("preserves the write error when cleanup deletion fails", async () => {
    const r2 = {
      put: vi
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error("R2 write failed")),
      delete: vi.fn(async () => {
        throw new Error("R2 delete failed");
      }),
    };

    await expect(
      writeInsightTextArtifacts({
        r2: r2 as never,
        patientId: "patient-1",
        documentId: "document-1",
        jobId: "job-1",
        revisionId: "revision-3",
        markdown: "# Markdown",
        extractedText: "Extracted text",
      }),
    ).rejects.toThrow("R2 write failed");

    expect(r2.delete).toHaveBeenCalledWith(
      "insights/patient-1/document-1/job-1/revision-3.md",
    );
  });

  it("deletes only stored artifact keys", async () => {
    const r2 = { delete: vi.fn(async () => undefined) };

    await deleteInsightTextArtifacts({
      r2: r2 as never,
      references: {
        markdownStorageKey: "insights/patient-1/document-1/job-1.md",
        extractedTextStorageKey: null,
      },
    });

    expect(r2.delete).toHaveBeenCalledOnce();
    expect(r2.delete).toHaveBeenCalledWith(
      "insights/patient-1/document-1/job-1.md",
    );
  });
});
