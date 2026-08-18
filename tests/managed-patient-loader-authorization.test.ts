// @vitest-environment node

import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "~/lib/i18n/locales/en";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  resolveProxyContext: vi.fn(),
  resolveRequestLanguage: vi.fn(),
  resolveEffectiveAiLanguage: vi.fn(),
  ensureAssistantSession: vi.fn(),
  listAssistantThreads: vi.fn(),
  ensureLatestSnapshot: vi.fn(),
  getAssistantThreadMessages: vi.fn(),
  findDocument: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mocks.requireUser,
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: mocks.resolveProxyContext,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mocks.resolveRequestLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => en,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguage: mocks.resolveEffectiveAiLanguage,
}));

vi.mock("~/lib/services/assistant-workspace.server", () => ({
  archiveAssistantSession: vi.fn(),
  createAssistantSessionRecord: vi.fn(),
  ensureAssistantSession: mocks.ensureAssistantSession,
  extractAssistantSnapshotSignals: vi.fn(),
  findNextTimelineEvent: vi.fn(),
  generatePromptSuggestions: vi.fn(),
  getAssistantThreadMessages: mocks.getAssistantThreadMessages,
  listAssistantThreads: mocks.listAssistantThreads,
  slugifyId: (value: string) => value,
}));

vi.mock("~/lib/services/patient-context.server", () => ({
  ensureLatestSnapshot: mocks.ensureLatestSnapshot,
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {
    query: {
      documents: {
        findFirst: mocks.findDocument,
      },
    },
  },
}));

vi.mock("~/routes/dashboard/assistant", () => ({
  default: () => null,
  meta: () => [],
}));

const MANAGED_PATIENT_LOADER_CONTRACTS = [
  ["assistant.tsx", "ensureAssistantSession("],
  ["biomarkers.tsx", "getPatientLabResults("],
  ["deep-search.tsx", "listDeepSearchReports("],
  ["documents.$documentId.tsx", "getPatientDocumentDetail("],
  ["documents.tsx", "getManagedPatientUploadLinkForCaregiver("],
  ["molecular-tumor-board.tsx", "getTumorBoardSources("],
  ["second-opinion.tsx", "fetchSecondOpinionReports("],
  ["self-reports.tsx", "getPatientSelfReports("],
  ["settings.tsx", "db.query.patientProfiles.findFirst("],
  ["tasks.tsx", "db.query.todo.findMany("],
  ["timeline.tsx", "getPatientTimeline("],
  ["trials.$nctId.tsx", "getPatientTrialDetail("],
  ["trials.tsx", "getPublishedPatientTrialMatches("],
] as const;

describe("managed-patient child-loader authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      user: {
        id: "caregiver-attacker",
        name: "Unauthorized Caregiver",
        role: "caregiver_support",
      },
    });
    mocks.resolveRequestLanguage.mockResolvedValue({ language: "en" });
    mocks.resolveProxyContext.mockRejectedValue(
      new Response("proxy_patient_access_denied", { status: 403 }),
    );
  });

  it("blocks direct Assistant loader access before creating a session or reading PHI", async () => {
    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/assistant"
    );

    await expect(
      loader({
        request: new Request(
          "https://polaris.test/dashboard/managed-patients/proxy-victim/assistant",
        ),
        params: { proxyPatientId: "proxy-victim" },
      } as never),
    ).rejects.toMatchObject({ status: 403 });

    expect(mocks.resolveProxyContext).toHaveBeenCalledWith(
      "caregiver-attacker",
      "proxy-victim",
    );
    expect(mocks.resolveEffectiveAiLanguage).not.toHaveBeenCalled();
    expect(mocks.ensureAssistantSession).not.toHaveBeenCalled();
    expect(mocks.listAssistantThreads).not.toHaveBeenCalled();
    expect(mocks.ensureLatestSnapshot).not.toHaveBeenCalled();
    expect(mocks.getAssistantThreadMessages).not.toHaveBeenCalled();
    expect(mocks.findDocument).not.toHaveBeenCalled();
  });

  it.each(MANAGED_PATIENT_LOADER_CONTRACTS)(
    "authorizes %s before its first patient-data operation",
    (fileName, firstPatientDataOperation) => {
      const source = readFileSync(
        `app/routes/dashboard/managed-patients.$proxyPatientId/${fileName}`,
        "utf8",
      );
      const loaderStart = source.indexOf("export async function loader");
      const actionStart = source.indexOf(
        "export async function action",
        loaderStart,
      );
      const loaderSource = source.slice(
        loaderStart,
        actionStart === -1 ? undefined : actionStart,
      );
      const roleCheckIndex = loaderSource.indexOf("isCaregiverRole(");
      const authorizationIndex = loaderSource.indexOf("resolveProxyContext(");
      const dataOperationIndex = loaderSource.indexOf(
        firstPatientDataOperation,
      );

      expect(loaderStart).toBeGreaterThanOrEqual(0);
      expect(roleCheckIndex).toBeGreaterThanOrEqual(0);
      expect(authorizationIndex).toBeGreaterThanOrEqual(0);
      expect(dataOperationIndex).toBeGreaterThanOrEqual(0);
      expect(roleCheckIndex).toBeLessThan(authorizationIndex);
      expect(authorizationIndex).toBeLessThan(dataOperationIndex);
    },
  );
});
