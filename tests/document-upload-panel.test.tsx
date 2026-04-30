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
    dashboard: {
      documents: {
        upload: {
          dragDrop: "Drop files here or",
          browse: "browse",
          acceptsTemplate: "PDF, JPEG, or PNG up to {size}MB",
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
    MockXMLHttpRequest.inFlight -= 1;
    this.listeners.dispatch("load");
  }

  static reset() {
    MockXMLHttpRequest.instances = [];
    MockXMLHttpRequest.inFlight = 0;
    MockXMLHttpRequest.maxInFlight = 0;
  }
}

describe("DocumentUploadPanel", () => {
  const originalXMLHttpRequest = globalThis.XMLHttpRequest;

  beforeEach(() => {
    MockXMLHttpRequest.reset();
    vi.clearAllMocks();
    globalThis.XMLHttpRequest =
      MockXMLHttpRequest as unknown as typeof XMLHttpRequest;
  });

  afterEach(() => {
    globalThis.XMLHttpRequest = originalXMLHttpRequest;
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

    expect(MockXMLHttpRequest.instances).toHaveLength(8);
    expect(MockXMLHttpRequest.maxInFlight).toBe(8);

    for (let index = 0; index < files.length; index += 1) {
      const request = MockXMLHttpRequest.instances[index];
      expect(request).toBeDefined();
      act(() => {
        request?.completeSuccess(index + 1);
      });
      expect(MockXMLHttpRequest.maxInFlight).toBeLessThanOrEqual(8);
    }

    await waitFor(() => expect(onUploadComplete).toHaveBeenCalledTimes(10));
    expect(MockXMLHttpRequest.instances).toHaveLength(10);
    expect((toast.success as Mock).mock.calls).toHaveLength(10);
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
    expect(queryByText("Smart triage")).toBeNull();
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
});
