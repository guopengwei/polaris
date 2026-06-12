import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/guidelines/nccn.server", () => ({
  getNccnGuidelineReference: vi.fn(() => null),
  getNccnGuidelineSummaries: vi.fn(() => []),
  resolveNccnGuidelineId: vi.fn((id: string) => id),
}));

vi.mock("~/lib/queries/guidelines.server", () => ({
  fetchGuidelineAnalyses: vi.fn(),
  fetchGuidelineJobs: vi.fn(),
}));

vi.mock("~/lib/services/patient-context.server", () => ({
  ensureLatestSnapshot: vi.fn(),
  getSnapshotDataHash: vi.fn((metadata: string | null) => {
    if (!metadata) return null;
    return (JSON.parse(metadata) as { dataHash?: string }).dataHash ?? null;
  }),
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {
    query: {
      patientContextSnapshots: {
        findFirst: vi.fn(),
      },
    },
    select: vi.fn(),
  },
}));

import { db } from "~/lib/database/db.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
} from "~/lib/queries/guidelines.server";
import { loadGuidelinesPage } from "~/lib/services/guidelines-page.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { requireUser } from "~/middlewares/auth-guard";

function mockSelectResult(rows: unknown[]) {
  return {
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue(rows),
      }),
    }),
  };
}

describe("loadGuidelinesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient", name: "Patient" },
    } as never);
    vi.mocked(resolveEffectiveAiLanguageResolution).mockResolvedValue({
      language: "en",
    } as never);
    vi.mocked(fetchGuidelineAnalyses).mockResolvedValue([
      {
        id: "analysis-1",
        guidelineId: "nccn-lung",
        contextHash: "analysis-hash",
        generatedAt: "2026-03-04T00:00:00.000Z",
      },
    ] as never);
    vi.mocked(fetchGuidelineJobs).mockResolvedValue([] as never);
    vi.mocked(db.select)
      .mockReturnValueOnce(
        mockSelectResult([{ selectedGuidelineId: "nccn-lung" }]) as never,
      )
      .mockReturnValueOnce(mockSelectResult([]) as never)
      .mockReturnValueOnce(mockSelectResult([]) as never);
    vi.mocked(db.query.patientContextSnapshots.findFirst).mockResolvedValue({
      inputHash: "analysis-hash",
      documentCount: 2,
      metadata: JSON.stringify({ dataHash: "analysis-data-hash" }),
    } as never);
  });

  it("starts analysis snapshot lookup before latest snapshot resolution", async () => {
    let resolveSnapshot: (value: unknown) => void = () => {};
    const latestSnapshotPromise = new Promise((resolve) => {
      resolveSnapshot = resolve;
    });
    vi.mocked(ensureLatestSnapshot).mockReturnValue(
      latestSnapshotPromise as never,
    );

    const loadPromise = loadGuidelinesPage({
      request: new Request("https://polaris.test/dashboard/guidelines"),
    } as never);

    let lookupStartedBeforeLatestSnapshot = 0;
    try {
      await vi.waitFor(
        () => {
          expect(
            db.query.patientContextSnapshots.findFirst,
          ).toHaveBeenCalledTimes(1);
        },
        { timeout: 100 },
      );
      lookupStartedBeforeLatestSnapshot = vi.mocked(
        db.query.patientContextSnapshots.findFirst,
      ).mock.calls.length;
    } finally {
      resolveSnapshot({
        inputHash: "latest-hash",
        documentCount: 3,
        metadata: JSON.stringify({ dataHash: "latest-data-hash" }),
      });
    }
    const response = (await loadPromise) as {
      data: {
        analysisSnapshotDocumentCount: number | null;
        analysisSnapshotDataHash: string | null;
      };
    };

    expect(lookupStartedBeforeLatestSnapshot).toBe(1);
    expect(response.data.analysisSnapshotDocumentCount).toBe(2);
    expect(response.data.analysisSnapshotDataHash).toBe("analysis-data-hash");
  });
});
