import { act, renderHook } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useDocumentUploadSession } from "~/components/documents/use-document-upload-session";
import { en } from "~/lib/i18n/locales/en";

vi.mock("~/lib/i18n/context", () => ({ useTranslations: () => en }));
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}));

class UploadRequest extends EventTarget {
  static sent: UploadRequest[] = [];
  static at(index: number) {
    const request = UploadRequest.sent.at(index);
    if (!request) throw new Error(`Expected upload request ${index}`);
    return request;
  }
  upload = new EventTarget();
  status = 0;
  statusText = "";
  responseText = "";
  form = new FormData();
  endpoint = "";
  open(_: string, endpoint: string) {
    this.endpoint = endpoint;
  }
  send(form: FormData) {
    this.form = form;
    UploadRequest.sent.push(this);
  }
  abort() {
    this.dispatchEvent(new Event("abort"));
  }
  finish(status: number, response: string) {
    this.status = status;
    this.responseText = response;
    this.dispatchEvent(new Event("load"));
  }
}
const pdf = (name: string) =>
  new File(["pdf"], name, { type: "application/pdf" });
const jpg = (name: string) => new File(["jpg"], name, { type: "image/jpeg" });
beforeEach(() => {
  UploadRequest.sent = [];
  vi.stubGlobal("XMLHttpRequest", UploadRequest);
});
afterEach(() => vi.unstubAllGlobals());

it("reserves a report before a slot opens and clears only the submitted draft", async () => {
  const { result } = renderHook(() => useDocumentUploadSession({}));
  act(() => result.current.queueFiles(["one", "two", "three"].map(pdf)));
  await act(() =>
    result.current.appendRecoveryPages([jpg("1.jpg"), jpg("2.jpg")]),
  );
  act(() => {
    result.current.startRecoveredReportUpload();
    result.current.startRecoveredReportUpload();
  });
  expect(result.current.uploadList).toHaveLength(4);
  const reportId = result.current.uploadList[3]?.id;
  if (!reportId) throw new Error("Expected queued report");
  act(() => UploadRequest.at(0).finish(200, '{"status":"success"}'));
  act(() => result.current.startRecoveredReportUpload());
  expect(result.current.uploadList).toHaveLength(4);
  act(() => UploadRequest.at(3).finish(503, '{"status":"error"}'));
  act(() => result.current.moveRecoveryPage(1, -1));
  act(() => result.current.retryUpload(reportId));
  expect(
    UploadRequest.at(4)
      .form.getAll("pages")
      .map((f) => (f as File).name),
  ).toEqual(["1.jpg", "2.jpg"]);
  act(() => UploadRequest.at(4).finish(200, '{"status":"success"}'));
  expect(result.current.recoveryPages.map((f) => f.name)).toEqual([
    "2.jpg",
    "1.jpg",
  ]);
  act(() => result.current.startRecoveredReportUpload());
  act(() => UploadRequest.at(5).finish(200, '{"status":"success"}'));
  expect(result.current.recoveryPages).toEqual([]);
});

it("protects one-submission sessions across file, report and retry actions", async () => {
  const { result } = renderHook(() =>
    useDocumentUploadSession({ singleSubmission: true }),
  );
  await act(() => result.current.appendRecoveryPages(["1", "2"].map(jpg)));
  act(() => {
    result.current.queueFiles([pdf("first")]);
    result.current.queueFiles([pdf("second")]);
    result.current.startRecoveredReportUpload();
  });
  expect(UploadRequest.sent).toHaveLength(1);
  const firstId = String(UploadRequest.at(0).form.get("idempotencyKey"));
  act(() => UploadRequest.at(0).dispatchEvent(new Event("error")));
  act(() => {
    result.current.startRecoveredReportUpload();
    result.current.retryUpload(firstId);
    result.current.queueFiles([pdf("third")]);
  });
  expect(UploadRequest.sent).toHaveLength(2);
  expect(UploadRequest.at(1).form.getAll("pages")).toHaveLength(2);
  const reportId = result.current.uploadList[1]?.id;
  if (!reportId) throw new Error("Expected active report");
  act(() => result.current.cancelUpload(reportId));
  act(() => result.current.retryUpload(firstId));
  expect(UploadRequest.sent).toHaveLength(3);
  expect(UploadRequest.at(2).form.get("idempotencyKey")).toBe(firstId);
});

it("pauses unsent files and retries while the list is unavailable and resumes once", () => {
  const { result, rerender } = renderHook(
    (disabled: boolean) => useDocumentUploadSession({ disabled }),
    { initialProps: false },
  );
  act(() => result.current.queueFiles(["1", "2", "3", "4"].map(pdf)));
  const id = String(UploadRequest.at(0).form.get("idempotencyKey"));
  rerender(true);
  act(() => UploadRequest.at(0).dispatchEvent(new Event("error")));
  act(() => result.current.retryUpload(id));
  expect(UploadRequest.sent).toHaveLength(3);
  expect(result.current.uploadList.map((entry) => entry.status)).toEqual([
    "error",
    "uploading",
    "uploading",
    "pending",
  ]);
  rerender(false);
  rerender(false);
  expect(UploadRequest.sent).toHaveLength(4);
  expect(UploadRequest.at(3).form.get("title")).toBe("4");
});

it("shares three slots between single files and ordered reports, releasing each exactly once", async () => {
  const receipt = vi.fn();
  const { result } = renderHook(() =>
    useDocumentUploadSession({
      targetPatientId: "patient-A",
      onUploadComplete: receipt,
      recoveredReportEndpoint: "/report",
      getAdditionalFormFields: () => ({ token: "token-A" }),
    }),
  );
  act(() => result.current.queueFiles(["1", "2", "3", "4", "5"].map(pdf)));
  await act(() =>
    result.current.appendRecoveryPages([jpg("first.jpg"), jpg("second.jpg")]),
  );
  act(() => result.current.startRecoveredReportUpload());
  expect(UploadRequest.sent).toHaveLength(3);
  const one = UploadRequest.at(0);
  const two = UploadRequest.at(1);
  const three = UploadRequest.at(2);
  act(() =>
    one.upload.dispatchEvent(
      new ProgressEvent("progress", {
        lengthComputable: true,
        loaded: 1,
        total: 2,
      }),
    ),
  );
  expect(result.current.uploadList[0]?.progress).toBe(50);
  act(() => {
    one.finish(200, '{"status":"success","submissionReference":"receipt-A"}');
    one.finish(200, '{"status":"success"}');
    one.dispatchEvent(new Event("error"));
  });
  expect(receipt).toHaveBeenCalledTimes(1);
  expect(UploadRequest.sent).toHaveLength(4);
  act(() =>
    result.current.cancelUpload(String(two.form.get("idempotencyKey"))),
  );
  act(() => two.finish(200, '{"status":"success"}'));
  expect(UploadRequest.sent).toHaveLength(5);
  expect(receipt).toHaveBeenCalledTimes(1);
  act(() => three.finish(409, '{"existingDocumentId":"existing"}'));
  expect(
    result.current.uploadList.find((row) => row.fileName === "3")?.status,
  ).toBe("duplicate");
  const recovered = UploadRequest.at(5);
  expect(recovered.endpoint).toBe("/report");
  expect(
    recovered.form.getAll("pages").map((page) => (page as File).name),
  ).toEqual(["first.jpg", "second.jpg"]);
  expect(recovered.form.has("file")).toBe(false);
  expect(recovered.form.get("patientId")).toBe("patient-A");
  expect(recovered.form.get("token")).toBe("token-A");
});

it("keeps the selected entry and key through malformed responses, payment and retries", () => {
  const payment = vi.fn();
  const { result } = renderHook(() =>
    useDocumentUploadSession({ onPaymentRequired: payment }),
  );
  act(() => result.current.queueFiles([pdf("document.pdf")]));
  const id = String(UploadRequest.at(0).form.get("idempotencyKey"));
  for (const response of ["<html>", '{"status":"success","warnings":{}}']) {
    act(() => UploadRequest.at(-1).finish(200, response));
    expect(result.current.uploadList[0]).toMatchObject({ id, status: "error" });
    act(() => {
      result.current.retryUpload(id);
      result.current.retryUpload(id);
    });
  }
  expect(UploadRequest.sent).toHaveLength(3);
  act(() => UploadRequest.at(2).finish(402, '{"message":"Credit required"}'));
  expect(payment).toHaveBeenCalledOnce();
  expect(result.current.uploadList[0]).toMatchObject({
    id,
    status: "error",
    error: "Credit required",
  });
  expect(UploadRequest.sent.map((r) => r.form.get("idempotencyKey"))).toEqual([
    id,
    id,
    id,
  ]);
});

it("cancels unsent work on unmount and delivers the accepted request's original receipt", () => {
  const receipt = vi.fn();
  const { result, unmount } = renderHook(() =>
    useDocumentUploadSession({
      targetPatientId: "old",
      onUploadComplete: receipt,
    }),
  );
  act(() =>
    result.current.queueFiles(["one", "two", "three", "unsent"].map(pdf)),
  );
  unmount();
  act(() =>
    UploadRequest.at(0).finish(
      200,
      '{"status":"success","submissionReference":"accepted"}',
    ),
  );
  expect(UploadRequest.sent).toHaveLength(3);
  expect(receipt).toHaveBeenCalledWith(
    expect.objectContaining({
      fileName: "one",
      submissionReference: "accepted",
    }),
  );
});

it("limits a constrained network to two active requests", () => {
  vi.stubGlobal(
    "navigator",
    Object.assign(Object.create(navigator), { connection: { saveData: true } }),
  );
  const { result } = renderHook(() => useDocumentUploadSession({}));
  act(() =>
    result.current.queueFiles(["one", "two", "three", "four"].map(pdf)),
  );
  expect(UploadRequest.sent).toHaveLength(2);
  act(() => UploadRequest.at(0).dispatchEvent(new Event("error")));
  expect(UploadRequest.sent).toHaveLength(3);
});

it.each(["success", "warning", "duplicate", "payment", "failure", "network"])(
  "keeps %s notifications in the originating patient session",
  (outcome) => {
    vi.clearAllMocks();
    const receipt = vi.fn();
    const payment = vi.fn();
    const old = renderHook(() =>
      useDocumentUploadSession({
        targetPatientId: "patient-A",
        onUploadComplete: receipt,
        onPaymentRequired: payment,
      }),
    );
    act(() => old.result.current.queueFiles([pdf("patient-A-private.pdf")]));
    old.unmount();
    const current = renderHook(() =>
      useDocumentUploadSession({
        targetPatientId: "patient-B",
        onPaymentRequired: payment,
      }),
    );
    const request = UploadRequest.at(0);
    act(() => {
      switch (outcome) {
        case "success":
          request.finish(200, '{"status":"success"}');
          break;
        case "warning":
          request.finish(
            200,
            '{"status":"success","warnings":["private warning"]}',
          );
          break;
        case "duplicate":
          request.finish(409, "{}");
          break;
        case "payment":
          request.finish(402, '{"message":"payment required"}');
          break;
        case "failure":
          request.finish(500, '{"message":"failed"}');
          break;
        default:
          request.dispatchEvent(new Event("error"));
      }
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(payment).not.toHaveBeenCalled();
    expect(current.result.current.uploadList).toEqual([]);
    if (outcome === "success" || outcome === "warning") {
      expect(receipt).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ fileName: "patient-A-private.pdf" }),
      );
    } else expect(receipt).not.toHaveBeenCalled();
  },
);

it.each([true, false])(
  "serializes recovery selections with single HEIC conversion (first decodes: %s)",
  async (succeeds) => {
    let finish!: () => void;
    const slow = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const bitmap = { width: 8, height: 8, close: vi.fn() };
    const decode = vi
      .fn()
      .mockImplementationOnce(async () => {
        await slow;
        if (!succeeds) throw new Error("Unsupported image");
        return bitmap;
      })
      .mockResolvedValue(bitmap);
    vi.stubGlobal("createImageBitmap", decode);
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
      throw new Error("No image fallback");
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (callback) => callback(new Blob(["jpeg"], { type: "image/jpeg" })),
    );
    const heic = (name: string) =>
      new File(["heic"], name, { type: "image/heic" });
    try {
      const { result } = renderHook(() => useDocumentUploadSession({}));
      let recoveryDone!: Promise<void>;
      act(() => {
        void result.current.appendRecoveryPages([heic("one.heic")]);
        result.current.queueFiles([heic("separate.heic")]);
        recoveryDone = result.current.appendRecoveryPages([jpg("two.jpg")]);
      });
      expect(decode).toHaveBeenCalledTimes(1);
      expect(result.current.recoveryPages).toEqual([]);
      await act(async () => {
        finish();
        await recoveryDone;
      });
      expect(decode).toHaveBeenCalledTimes(2);
      expect(result.current.recoveryPages.map((file) => file.name)).toEqual(
        succeeds ? ["one.jpg", "two.jpg"] : ["two.jpg"],
      );
      expect(UploadRequest.at(0).form.get("title")).toBe("separate.jpg");
    } finally {
      vi.restoreAllMocks();
    }
  },
);

it("cancels queued preparations when their patient workspace closes", async () => {
  let finish!: () => void;
  const slow = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const decode = vi.fn(async () => {
    await slow;
    throw new Error("Old scope decode");
  });
  vi.stubGlobal("createImageBitmap", decode);
  const fallback = vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
    throw new Error("Unsupported image");
  });
  vi.clearAllMocks();
  const old = renderHook(() =>
    useDocumentUploadSession({ targetPatientId: "old" }),
  );
  const heic = (name: string) =>
    new File(["heic"], name, { type: "image/heic" });
  let done!: Promise<void>;
  act(() => {
    void old.result.current.appendRecoveryPages([heic("first.heic")]);
    old.result.current.queueFiles([heic("discard.heic")]);
    done = old.result.current.appendRecoveryPages([heic("discard-page.heic")]);
  });
  old.unmount();
  const current = renderHook(() =>
    useDocumentUploadSession({ targetPatientId: "new" }),
  );
  await act(() => current.result.current.appendRecoveryPages([jpg("new.jpg")]));
  await act(async () => {
    finish();
    await done;
  });
  fallback.mockRestore();
  expect(decode).toHaveBeenCalledOnce();
  expect(toast.error).not.toHaveBeenCalled();
  expect(UploadRequest.sent).toHaveLength(0);
  expect(current.result.current.recoveryPages.map((file) => file.name)).toEqual(
    ["new.jpg"],
  );
});

it("rejects a submit callback captured before a same-turn page selection or reordering", async () => {
  const { result } = renderHook(() =>
    useDocumentUploadSession({ singleSubmission: true }),
  );
  await act(() =>
    result.current.appendRecoveryPages([jpg("1.jpg"), jpg("2.jpg")]),
  );
  const early = result.current.startRecoveredReportUpload;
  await act(async () => {
    const append = result.current.appendRecoveryPages([jpg("3.jpg")]);
    early();
    await append;
  });
  expect(UploadRequest.sent).toHaveLength(0);
  const stale = result.current.startRecoveredReportUpload;
  act(() => {
    result.current.moveRecoveryPage(2, -1);
    stale();
  });
  expect(UploadRequest.sent).toHaveLength(0);
  act(() => result.current.startRecoveredReportUpload());
  expect(
    UploadRequest.at(0)
      .form.getAll("pages")
      .map((file) => (file as File).name),
  ).toEqual(["1.jpg", "3.jpg", "2.jpg"]);
});
