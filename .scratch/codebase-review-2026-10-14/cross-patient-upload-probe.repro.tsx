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


it("sends queued patient A files to patient B after target changes", () => {
  const original = globalThis.XMLHttpRequest;
  MockXMLHttpRequest.reset();
  globalThis.XMLHttpRequest = MockXMLHttpRequest as unknown as typeof XMLHttpRequest;
  const view = render(<DocumentUploadPanel targetPatientId="patient-A" />);
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
  const files = Array.from({length:4}, (_,i) => new File(["%PDF-1.4\n"], `patient-A-${i}.pdf`, {type:"application/pdf"}));
  fireEvent.change(input, {target:{files}});
  expect(MockXMLHttpRequest.instances).toHaveLength(3);
  expect(MockXMLHttpRequest.instances.map(x => x.body?.get("patientId"))).toEqual(["patient-A", "patient-A", "patient-A"]);
  view.rerender(<DocumentUploadPanel targetPatientId="patient-B" />);
  act(() => { MockXMLHttpRequest.instances[0].completeSuccess(1); });
  expect(MockXMLHttpRequest.instances).toHaveLength(4);
  expect(MockXMLHttpRequest.instances[3].body?.get("patientId")).toBe("patient-B");
  expect((MockXMLHttpRequest.instances[3].body?.get("file") as File).name).toBe("patient-A-3.pdf");
  view.unmount();
  globalThis.XMLHttpRequest = original;
});
