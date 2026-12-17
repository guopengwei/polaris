import { act, fireEvent, render, waitFor } from "@testing-library/react";
import type { Mock } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: {
      actions: {
        cancel: "Cancel",
      },
      status: {
        processing: "Processing",
        pending: "Pending",
        success: "Success",
        failed: "Failed",
        warning: "Warning",
      },
    },
    dashboard: {
      documents: {
        list: {
          error: {
            retryLabel: "Try Again",
          },
        },
        upload: {
          dragDrop: "Drop files here or",
          browse: "browse",
          acceptsTemplate: "PDF, JPEG, or PNG up to {size}MB",
          modes: {
            single: "Single document",
            multipage: "Multi-page report",
          },
          recoveredReport: {
            title: "Multi-page report",
            description: "Add page photos in order.",
            addPages: "Add pages",
            upload: "Upload recovered report",
            pageLabelTemplate: "Page {page}",
            removePage: "Remove page",
            moveEarlier: "Move earlier",
            moveLater: "Move later",
            minPagesMessage: "Add at least 2 pages.",
            maxPagesMessage: "Up to 15 pages per recovered report.",
            successTemplate: "{file} uploaded as one recovered report.",
          },
          features: {
            triage: {
              title: "Smart triage",
              description: "Documents are queued for review.",
            },
            storage: {
              title: "Secure storage",
              description: "Files are encrypted at rest.",
            },
          },
          messages: {
            invalidTypeTemplate: "{file} is not an accepted file type.",
            tooLargeTemplate: "{file} exceeds the {size}MB limit.",
            successTemplate: "{file} uploaded successfully.",
            unexpectedResponse: "Unexpected server response.",
            signatureNotRecognised:
              "File signature not recognised. Upload a PDF, JPEG, or PNG file.",
            uploadFailed: "Upload failed. Please try again.",
            paymentRequiredToast: "Add credits to upload documents.",
            unreachable: "Could not reach the server.",
            duplicate: {
              alreadyUploadedToast: "This file was already uploaded.",
              alreadyUploadedInline: "Already uploaded.",
              viewDocument: "View document",
            },
          },
        },
      },
    },
  }),
}));

import { toast } from "sonner";
import { DocumentUploadPanel } from "~/components/documents/document-upload-panel";

type XhrListener = (event?: ProgressEvent) => void;

class MockEventTarget {
  private readonly listeners = new Map<string, XhrListener[]>();

  addEventListener(type: string, listener: XhrListener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatch(type: string, event?: ProgressEvent) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

class MockXMLHttpRequest {
  static instances: MockXMLHttpRequest[] = [];
  static inFlight = 0;
  static maxInFlight = 0;

  readonly upload = new MockEventTarget();
  method = "";
  response: unknown = null;
  responseText = "";
  responseType = "";
  status = 0;
  statusText = "";
  url = "";
  body: FormData | null = null;
  private isInFlight = false;

  private readonly listeners = new MockEventTarget();

  addEventListener(type: string, listener: XhrListener) {
    this.listeners.addEventListener(type, listener);
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }

  send(body?: Document | XMLHttpRequestBodyInit | null) {
    this.body = body instanceof FormData ? body : null;
    MockXMLHttpRequest.instances.push(this);
    MockXMLHttpRequest.inFlight += 1;
    this.isInFlight = true;
    MockXMLHttpRequest.maxInFlight = Math.max(
      MockXMLHttpRequest.maxInFlight,
      MockXMLHttpRequest.inFlight,
    );
  }

  completeSuccess(index: number) {
    this.status = 201;
    this.statusText = "Created";
    this.responseText = JSON.stringify({
      status: "success",
      documentId: `doc-${index}`,
      warnings: [],
    });
    this.finishRequest();
    this.listeners.dispatch("load");
  }

  completeFailure(message = "Temporary upload failure") {
    this.status = 503;
    this.statusText = "Service Unavailable";
    this.responseText = JSON.stringify({ status: "error", message });
    this.finishRequest();
    this.listeners.dispatch("load");
  }

  abort() {
    this.finishRequest();
    this.listeners.dispatch("abort");
  }

  private finishRequest() {
    if (!this.isInFlight) return;
    this.isInFlight = false;
    MockXMLHttpRequest.inFlight = Math.max(0, MockXMLHttpRequest.inFlight - 1);
  }

  static reset() {
    MockXMLHttpRequest.instances = [];
    MockXMLHttpRequest.inFlight = 0;
    MockXMLHttpRequest.maxInFlight = 0;
  }
}

describe("DocumentUploadPanel", () => {
  const originalXMLHttpRequest = globalThis.XMLHttpRequest;
  const originalConnectionDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    "connection",
  );

  beforeEach(() => {
    MockXMLHttpRequest.reset();
    vi.clearAllMocks();
    globalThis.XMLHttpRequest =
      MockXMLHttpRequest as unknown as typeof XMLHttpRequest;
  });

  afterEach(() => {
    globalThis.XMLHttpRequest = originalXMLHttpRequest;
    if (originalConnectionDescriptor) {
      Object.defineProperty(
        navigator,
        "connection",
        originalConnectionDescriptor,
      );
    } else {
      Reflect.deleteProperty(navigator, "connection");
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("bounds concurrent uploads when many files are selected together", async () => {
    const onUploadComplete = vi.fn();
    const { container } = render(
      <DocumentUploadPanel onUploadComplete={onUploadComplete} />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const files = Array.from(
      { length: 10 },
      (_, index) =>
        new File(["%PDF-1.4\n"], `scan-${index + 1}.pdf`, {
          type: "application/pdf",
        }),
    );

    fireEvent.change(input, { target: { files } });

    expect(MockXMLHttpRequest.instances).toHaveLength(3);
    expect(MockXMLHttpRequest.maxInFlight).toBe(3);

    for (let index = 0; index < files.length; index += 1) {
      const request = MockXMLHttpRequest.instances[index];
      expect(request).toBeDefined();
      act(() => {
        request?.completeSuccess(index + 1);
      });
      expect(MockXMLHttpRequest.maxInFlight).toBeLessThanOrEqual(3);
    }

    await waitFor(() => expect(onUploadComplete).toHaveBeenCalledTimes(10));
    expect(MockXMLHttpRequest.instances).toHaveLength(10);
    expect((toast.success as Mock).mock.calls).toHaveLength(10);
  });

  it("reduces concurrency to two on constrained connections", () => {
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: { effectiveType: "3g", saveData: true },
    });
    const { container } = render(<DocumentUploadPanel />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const files = Array.from(
      { length: 5 },
      (_, index) =>
        new File(["%PDF-1.4\n"], `scan-${index + 1}.pdf`, {
          type: "application/pdf",
        }),
    );

    fireEvent.change(input, { target: { files } });

    expect(MockXMLHttpRequest.instances).toHaveLength(2);
    expect(MockXMLHttpRequest.maxInFlight).toBe(2);
  });

  it("posts to a custom endpoint with additional form fields", () => {
    const { container, queryByText } = render(
      <DocumentUploadPanel
        uploadEndpoint="/api/managed-patient-upload-links/token-1/documents"
        getAdditionalFormFields={() => ({ agreementAccepted: "true" })}
        showFeatures={false}
        showDetailLinks={false}
      />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [
          new File(["%PDF-1.4\n"], "scan.pdf", { type: "application/pdf" }),
        ],
      },
    });

    const request = MockXMLHttpRequest.instances[0];
    expect(request?.url).toBe(
      "/api/managed-patient-upload-links/token-1/documents",
    );
    expect(request?.body?.get("agreementAccepted")).toBe("true");
    expect(request?.body?.get("idempotencyKey")).toEqual(expect.any(String));
    expect(queryByText("Smart triage")).toBeNull();
  });

  it("uses valid label/dropzone markup and exposes HEIC selection", () => {
    const { getByLabelText } = render(<DocumentUploadPanel />);

    const input = getByLabelText(/Drop files here or/i, {
      selector: 'input[type="file"]',
    }) as HTMLInputElement;

    expect(input.closest("button")).toBeNull();
    expect(input.accept).toContain("image/heic");
    expect(input.accept).toContain(".heif");
  });

  it("announces upload status and exposes determinate progress", () => {
    const { container, getByRole, getByText } = render(<DocumentUploadPanel />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [
          new File(["%PDF-1.4\n"], "scan.pdf", {
            type: "application/pdf",
          }),
        ],
      },
    });

    const progressbar = getByRole("progressbar", { name: "scan.pdf" });
    expect(progressbar.getAttribute("aria-valuemin")).toBe("0");
    expect(progressbar.getAttribute("aria-valuemax")).toBe("100");
    expect(progressbar.closest("[aria-busy='true']")).not.toBeNull();
    expect(getByText("scan.pdf: Processing")).toBeDefined();

    act(() => {
      MockXMLHttpRequest.instances[0]?.upload.dispatch("progress", {
        lengthComputable: true,
        loaded: 25,
        total: 100,
      } as ProgressEvent);
    });

    expect(progressbar.getAttribute("aria-valuenow")).toBe("25");
    expect(progressbar.getAttribute("aria-valuetext")).toBe("Processing: 25%");
  });

  it("retains failed rows and lets users retry or cancel", () => {
    const { container, getByRole, getByText, queryByText } = render(
      <DocumentUploadPanel />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [
          new File(["%PDF-1.4\n"], "scan.pdf", {
            type: "application/pdf",
          }),
        ],
      },
    });
    act(() => {
      MockXMLHttpRequest.instances[0]?.completeFailure();
    });

    expect(getByText("Temporary upload failure")).toBeDefined();
    fireEvent.click(getByRole("button", { name: "Try Again" }));
    expect(MockXMLHttpRequest.instances).toHaveLength(2);

    act(() => {
      MockXMLHttpRequest.instances[1]?.completeFailure("Still unavailable");
    });
    expect(getByText("Still unavailable")).toBeDefined();
    fireEvent.click(getByRole("button", { name: "Cancel" }));
    expect(queryByText("scan.pdf")).toBeNull();
  });

  it("aborts an active request and advances the queue when cancelled", () => {
    const { container, getAllByRole, queryByText } = render(
      <DocumentUploadPanel />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const files = Array.from(
      { length: 4 },
      (_, index) =>
        new File(["%PDF-1.4\n"], `scan-${index + 1}.pdf`, {
          type: "application/pdf",
        }),
    );

    fireEvent.change(input, { target: { files } });
    expect(MockXMLHttpRequest.instances).toHaveLength(3);

    fireEvent.click(getAllByRole("button", { name: "Cancel" })[0] as Element);

    expect(queryByText("scan-1.pdf")).toBeNull();
    expect(MockXMLHttpRequest.instances).toHaveLength(4);
    expect(MockXMLHttpRequest.inFlight).toBe(3);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("retains HEIC files with a clear fallback when local JPEG normalization fails", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockRejectedValue(new Error("Unsupported image codec")),
    );
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
      throw new Error("Unsupported image codec");
    });
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { container, findByText, getByRole } = render(
      <DocumentUploadPanel />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [new File(["heic"], "scan.heic", { type: "image/heic" })],
      },
    });

    expect(
      await findByText(/HEIC\/HEIF → JPEG.*Upload a PDF, JPEG, or PNG file/u),
    ).toBeDefined();
    expect(MockXMLHttpRequest.instances).toHaveLength(0);
    expect(getByRole("button", { name: "Try Again" })).toBeDefined();
    expect(getByRole("button", { name: "Cancel" })).toBeDefined();
  });

  it("normalizes HEIC to JPEG before sending it to the server", async () => {
    const close = vi.fn();
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockResolvedValue({ width: 10, height: 20, close }),
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (callback) => {
        callback(new Blob(["jpeg"], { type: "image/jpeg" }));
      },
    );
    const { container, findByText } = render(<DocumentUploadPanel />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [new File(["heic"], "scan.heic", { type: "image/heic" })],
      },
    });

    expect(await findByText("scan.heic → scan.jpg")).toBeDefined();
    await waitFor(() => expect(MockXMLHttpRequest.instances).toHaveLength(1));
    const uploadedFile = MockXMLHttpRequest.instances[0]?.body?.get(
      "file",
    ) as File;
    expect(uploadedFile.name).toBe("scan.jpg");
    expect(uploadedFile.type).toBe("image/jpeg");
    expect(close).toHaveBeenCalledOnce();
  });

  it("discards delayed HEIC conversion when the upload scope changes", async () => {
    let finishDecode!: (value: unknown) => void;
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockImplementation(
        () =>
          new Promise((resolve) => {
            finishDecode = resolve;
          }),
      ),
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (callback) => callback(new Blob(["jpeg"], { type: "image/jpeg" })),
    );
    const view = render(
      <DocumentUploadPanel
        targetPatientId="patient-A"
        getAdditionalFormFields={() => ({ token: "A" })}
      />,
    );
    fireEvent.change(view.container.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["heic"], "private-A.heic", { type: "image/heic" })],
      },
    });
    await waitFor(() => expect(finishDecode).toBeTypeOf("function"));
    view.rerender(
      <DocumentUploadPanel
        targetPatientId="patient-B"
        getAdditionalFormFields={() => ({ token: "B" })}
      />,
    );
    await act(async () => {
      finishDecode({ width: 10, height: 20, close: vi.fn() });
    });
    expect(MockXMLHttpRequest.instances).toHaveLength(0);
    expect(view.queryByText(/private-A/)).toBeNull();
    fireEvent.change(view.container.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["%PDF"], "B.pdf", { type: "application/pdf" })],
      },
    });
    expect(MockXMLHttpRequest.instances[0]?.body?.get("patientId")).toBe(
      "patient-B",
    );
    expect(MockXMLHttpRequest.instances[0]?.body?.get("token")).toBe("B");
  });

  it("resets failed recovered uploads when endpoint or form scope changes", () => {
    const view = render(
      <DocumentUploadPanel
        targetPatientId="same-patient"
        recoveredReportEndpoint="/token-A/recovered"
        getAdditionalFormFields={() => ({ token: "A" })}
      />,
    );
    fireEvent.click(view.getByRole("button", { name: "Multi-page report" }));
    fireEvent.change(view.container.querySelector('input[type="file"]')!, {
      target: {
        files: [1, 2].map(
          (i) => new File(["page"], `A-${i}.jpg`, { type: "image/jpeg" }),
        ),
      },
    });
    fireEvent.click(
      view.getByRole("button", { name: "Upload recovered report" }),
    );
    act(() => MockXMLHttpRequest.instances[0]?.completeFailure());
    expect(view.getByRole("button", { name: "Try Again" })).toBeTruthy();
    view.rerender(
      <DocumentUploadPanel
        targetPatientId="same-patient"
        recoveredReportEndpoint="/token-B/recovered"
        getAdditionalFormFields={() => ({ token: "B" })}
      />,
    );
    expect(view.queryByRole("button", { name: "Try Again" })).toBeNull();
    expect(view.queryByText("A-1.jpg")).toBeNull();
    expect(MockXMLHttpRequest.instances).toHaveLength(1);
  });

  it("blocks uploads when disabled", () => {
    const { container } = render(
      <DocumentUploadPanel
        disabled
        disabledMessage="Accept the agreement first."
        showFeatures={false}
      />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [
          new File(["%PDF-1.4\n"], "scan.pdf", { type: "application/pdf" }),
        ],
      },
    });

    expect(MockXMLHttpRequest.instances).toHaveLength(0);
    expect(toast.error).toHaveBeenCalledWith("Accept the agreement first.");
  });

  it("uploads selected pages as one recovered report request", () => {
    const { getByRole, container } = render(
      <DocumentUploadPanel recoveredReportEndpoint="/api/documents/recovered-reports" />,
    );

    fireEvent.click(getByRole("button", { name: "Multi-page report" }));
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [
          new File(["a"], "page-1.jpg", { type: "image/jpeg" }),
          new File(["b"], "page-2.jpg", { type: "image/jpeg" }),
        ],
      },
    });

    fireEvent.click(getByRole("button", { name: "Upload recovered report" }));

    const request = MockXMLHttpRequest.instances[0];
    expect(request?.url).toBe("/api/documents/recovered-reports");
    expect(request?.body?.getAll("pages")).toHaveLength(2);
  });

  it("disables repeated submissions while a multi-page upload is pending", () => {
    const { getByRole, getByLabelText } = render(<DocumentUploadPanel />);
    fireEvent.click(getByRole("button", { name: "Multi-page report" }));
    fireEvent.change(getByLabelText(/Add pages/i), {
      target: {
        files: ["1.jpg", "2.jpg"].map(
          (name) => new File(["page"], name, { type: "image/jpeg" }),
        ),
      },
    });
    const submit = getByRole("button", { name: "Upload recovered report" });
    fireEvent.click(submit);
    expect(submit.hasAttribute("disabled")).toBe(true);
    fireEvent.click(submit);
    expect(MockXMLHttpRequest.instances).toHaveLength(1);
    act(() => MockXMLHttpRequest.instances[0]?.completeFailure());
    expect(submit.hasAttribute("disabled")).toBe(false);
    fireEvent.click(getByRole("button", { name: "Try Again" }));
    expect(submit.hasAttribute("disabled")).toBe(true);
    fireEvent.click(getByRole("button", { name: "Cancel" }));
    expect(submit.hasAttribute("disabled")).toBe(false);
  });

  it("retains and retries a failed recovered report with the same pages", () => {
    const { getByRole, container } = render(
      <DocumentUploadPanel recoveredReportEndpoint="/api/documents/recovered-reports" />,
    );
    fireEvent.click(getByRole("button", { name: "Multi-page report" }));
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [
          new File(["a"], "page-1.jpg", { type: "image/jpeg" }),
          new File(["b"], "page-2.jpg", { type: "image/jpeg" }),
        ],
      },
    });
    fireEvent.click(getByRole("button", { name: "Upload recovered report" }));
    act(() => {
      MockXMLHttpRequest.instances[0]?.completeFailure();
    });

    fireEvent.click(getByRole("button", { name: "Try Again" }));

    const retryRequest = MockXMLHttpRequest.instances[1];
    expect(retryRequest?.url).toBe("/api/documents/recovered-reports");
    expect(retryRequest?.body?.getAll("pages")).toHaveLength(2);
  });

  it("lets users reorder pages before recovered report upload", () => {
    const { getAllByRole, getByRole, container } = render(
      <DocumentUploadPanel recoveredReportEndpoint="/api/documents/recovered-reports" />,
    );

    fireEvent.click(getByRole("button", { name: "Multi-page report" }));
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [
          new File(["a"], "page-1.jpg", { type: "image/jpeg" }),
          new File(["b"], "page-2.jpg", { type: "image/jpeg" }),
        ],
      },
    });

    const secondMoveEarlierButton = getAllByRole("button", {
      name: "Move earlier",
    })[1];
    expect(secondMoveEarlierButton).toBeDefined();
    fireEvent.click(secondMoveEarlierButton as HTMLElement);
    fireEvent.click(getByRole("button", { name: "Upload recovered report" }));

    const pages = MockXMLHttpRequest.instances[0]?.body?.getAll(
      "pages",
    ) as File[];
    expect(pages.map((file) => file.name)).toEqual([
      "page-2.jpg",
      "page-1.jpg",
    ]);
  });

  it.each([true, false])(
    "requires resolution of a delayed HEIC page before managed submission (decode: %s)",
    async (success) => {
      let resolve!: (bitmap: ImageBitmap) => void;
      let reject!: (reason: Error) => void;
      const deferred = new Promise<ImageBitmap>((ok, fail) => {
        resolve = ok;
        reject = fail;
      });
      vi.stubGlobal("createImageBitmap", vi.fn().mockReturnValue(deferred));
      vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
        throw new Error("no fallback");
      });
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
        drawImage: vi.fn(),
      } as unknown as CanvasRenderingContext2D);
      vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
        (callback) => callback(new Blob(["jpeg"], { type: "image/jpeg" })),
      );
      const { getByRole, getAllByRole, getByLabelText } = render(
        <DocumentUploadPanel singleSubmission />,
      );
      fireEvent.click(getByRole("button", { name: "Multi-page report" }));
      const input = getByLabelText(/Add pages/i);
      const jpg = (name: string) =>
        new File(["page"], name, { type: "image/jpeg" });
      fireEvent.change(input, {
        target: { files: [jpg("1.jpg"), jpg("2.jpg")] },
      });
      const submit = getByRole("button", { name: "Upload recovered report" });
      expect(submit.hasAttribute("disabled")).toBe(false);
      fireEvent.change(input, {
        target: {
          files: [new File(["page"], "3.heic", { type: "image/heic" })],
        },
      });
      fireEvent.change(input, { target: { files: [jpg("4.jpg")] } });
      expect(submit.hasAttribute("disabled")).toBe(true);
      fireEvent.click(submit);
      expect(MockXMLHttpRequest.instances).toHaveLength(0);
      await act(async () => {
        if (success)
          resolve({
            width: 1,
            height: 2,
            close: vi.fn(),
          } as unknown as ImageBitmap);
        else reject(new Error("unsupported"));
      });
      if (!success) {
        expect(getByRole("alert").textContent).toContain("3.heic");
        expect(submit.hasAttribute("disabled")).toBe(true);
        const remove = getAllByRole("button", { name: "Remove page" })[2];
        if (!remove) throw new Error("Expected a failed page");
        fireEvent.click(remove);
      }
      expect(submit.hasAttribute("disabled")).toBe(false);
      fireEvent.click(submit);
      const pages = MockXMLHttpRequest.instances[0]?.body?.getAll(
        "pages",
      ) as File[];
      expect(pages.map((page) => page.name)).toEqual(
        success
          ? ["1.jpg", "2.jpg", "3.jpg", "4.jpg"]
          : ["1.jpg", "2.jpg", "4.jpg"],
      );
    },
  );

  it("requires explicit resolution for pages above fifteen", () => {
    const { getByRole, container } = render(
      <DocumentUploadPanel recoveredReportEndpoint="/api/documents/recovered-reports" />,
    );

    fireEvent.click(getByRole("button", { name: "Multi-page report" }));
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const files = Array.from(
      { length: 16 },
      (_, index) =>
        new File(["a"], `page-${index + 1}.jpg`, {
          type: "image/jpeg",
        }),
    );

    fireEvent.change(input, { target: { files } });
    fireEvent.click(getByRole("button", { name: "Upload recovered report" }));

    expect(MockXMLHttpRequest.instances).toHaveLength(0);
    const remove = getByRole("alert")
      .closest("li")
      ?.querySelector('button[aria-label="Remove page"]');
    if (!remove) throw new Error("Expected a rejected page");
    fireEvent.click(remove);
    fireEvent.click(getByRole("button", { name: "Upload recovered report" }));
    const request = MockXMLHttpRequest.instances[0];
    expect(request?.body?.getAll("pages")).toHaveLength(15);
    expect(toast.error).toHaveBeenCalledWith(
      "Up to 15 pages per recovered report.",
    );
  });
});

it("cancels unsent patient A files and resets selections when the patient changes", () => {
  const original = globalThis.XMLHttpRequest;
  MockXMLHttpRequest.reset();
  globalThis.XMLHttpRequest =
    MockXMLHttpRequest as unknown as typeof XMLHttpRequest;
  const view = render(<DocumentUploadPanel targetPatientId="patient-A" />);
  const input = view.container.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  const files = Array.from(
    { length: 4 },
    (_, i) =>
      new File(["%PDF-1.4\n"], `patient-A-${i}.pdf`, {
        type: "application/pdf",
      }),
  );
  fireEvent.change(input, { target: { files } });
  expect(MockXMLHttpRequest.instances).toHaveLength(3);
  expect(
    MockXMLHttpRequest.instances.map((x) => x.body?.get("patientId")),
  ).toEqual(["patient-A", "patient-A", "patient-A"]);
  view.rerender(<DocumentUploadPanel targetPatientId="patient-B" />);
  act(() => {
    MockXMLHttpRequest.instances[0]?.completeSuccess(1);
  });
  expect(MockXMLHttpRequest.instances).toHaveLength(3);
  expect(view.queryByText("patient-A-3.pdf")).toBeNull();
  view.unmount();
  globalThis.XMLHttpRequest = original;
});
