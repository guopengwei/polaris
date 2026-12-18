import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, assert, expect, it, vi } from "vitest";
import { viewHeader } from "~/lib/v2/session-view";
import { checkFile } from "~/v2/record-transfer";
import { RecordUpload } from "~/v2/record-upload";

vi.mock("~/v2/session-view", () => ({ useViewTag: () => "view" }));

const sent: RequestDouble[] = [];
class RequestDouble {
  open = vi.fn();
  setRequestHeader = vi.fn();
  abort = vi.fn();
  upload = { onprogress: (_event: ProgressEvent) => {} };
  onload = () => {};
  onerror = () => {};
  status = 200;
  response: unknown;
  key: FormDataEntryValue | null = null;
  send(body: FormData) {
    this.key = body.get("key");
    sent.push(this);
  }
}
function file(name: string, type = "text/plain", size = 12) {
  return new File([new Uint8Array(size)], name, { type });
}
function setup() {
  vi.stubGlobal("XMLHttpRequest", RequestDouble);
  const refresh = vi.fn(async () => {});
  function page(
    documents: { id: string; status: string }[] = [],
    delegated = false,
  ) {
    return (
      <RecordUpload
        endpoint="/api/cases/mei/documents"
        refresh={refresh}
        documents={documents}
        patient="Mei"
        delegated={delegated}
      />
    );
  }
  return { ...render(page()), page, refresh };
}
afterEach(() => {
  cleanup();
  sent.length = 0;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("isolates rejected files, measures each upload and retries just the lost response with its own original key", () => {
  const { unmount } = setup();
  const files = ["a", "b", "c", "d"].map((n) => file(`${n}.txt`));
  fireEvent.drop(screen.getByRole("group", { name: "Choose files" }), {
    dataTransfer: {
      types: ["Files"],
      files: [...files, file("bad", "video/mp4")],
    },
  });
  expect(screen.getByText(/Unsupported format/)).toBeTruthy();
  expect(sent).toHaveLength(3);
  expect(screen.getByText("Queued")).toBeTruthy();
  const first = sent[0];
  assert(first);
  expect(first.setRequestHeader).toHaveBeenCalledWith(viewHeader, "view");
  act(() =>
    first.upload.onprogress(
      new ProgressEvent("progress", {
        lengthComputable: true,
        loaded: 27,
        total: 100,
      }),
    ),
  );
  expect(screen.getByText("Uploading 27%")).toBeTruthy();
  act(() => first.onerror());
  expect(sent).toHaveLength(4);
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  act(() => {
    const second = sent[1];
    assert(second);
    second.response = { id: "two" };
    second.onload();
  });
  expect(sent).toHaveLength(5);
  expect(new Set(sent.map((r) => r.key)).size).toBe(4);
  expect(sent[4]?.key).toBe(first.key);
  unmount();
  expect(sent[4]?.abort).toHaveBeenCalledOnce();
});
it("distinguishes transferred, saved, pending and ready without guessing processing progress", async () => {
  vi.useFakeTimers();
  const { page, rerender, refresh } = setup();
  expect(screen.getByLabelText("Sample file").hasAttribute("hidden")).toBe(
    true,
  );
  fireEvent.change(screen.getByLabelText("Sample file"), {
    target: { files: [file("one.txt"), file("two.jpg", "image/jpeg")] },
  });
  expect(sent).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Upload 2 files" }));
  const [first, second] = sent;
  act(() =>
    first?.upload.onprogress(
      new ProgressEvent("progress", {
        lengthComputable: true,
        loaded: 12,
        total: 12,
      }),
    ),
  );
  expect(screen.getByText(/Saving/)).toBeTruthy();
  act(() => {
    sent.forEach((request, i) => {
      request.response = { id: String(i) };
      request.onload();
    });
  });
  expect(second?.key).not.toBe(first?.key);
  expect(screen.getAllByText(/checking status/)).toHaveLength(2);
  rerender(
    page([
      { id: "0", status: "pending" },
      { id: "1", status: "original" },
    ]),
  );
  expect(screen.getByText("Processing")).toBeTruthy();
  expect(screen.getByText("Original saved")).toBeTruthy();
  await act(() => vi.advanceTimersByTimeAsync(36000));
  const calls = refresh.mock.calls.length;
  expect(calls).toBeGreaterThan(10);
  rerender(
    page([
      { id: "0", status: "review" },
      { id: "1", status: "original" },
    ]),
  );
  expect(screen.getByText("Ready for review")).toBeTruthy();
  await act(() => vi.advanceTimersByTimeAsync(30000));
  expect(refresh).toHaveBeenCalledTimes(calls);
});
it("stops at delivery for a helper without permission to see the uploaded record", () => {
  const { page, rerender } = setup();
  rerender(page([], true));
  fireEvent.drop(screen.getByRole("group", { name: "Choose files" }), {
    dataTransfer: {
      types: ["Files"],
      files: [file("doc.pdf", "application/pdf")],
    },
  });
  act(() => {
    const request = sent[0];
    assert(request);
    request.response = { id: "doc" };
    request.onload();
  });
  expect(screen.getByText("Sent to patient")).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
});
it("uses separate byte limits and checks empty files before sending", () => {
  expect(checkFile(file("empty", "text/plain", 0))).toBe("empty");
  expect(checkFile(file("note", "text/plain", 16001))).toBe("text");
  expect(checkFile(file("scan", "image/jpeg", 5242881))).toBe("size");
  expect(checkFile(file("scan", "image/jpeg", 5242880))).toBeUndefined();
});

it("only reports a damaged image when the server rejected its format", () => {
  setup();
  fireEvent.drop(screen.getByRole("group", { name: "Choose files" }), {
    dataTransfer: { types: ["Files"], files: [file("test.jpg", "image/jpeg")] },
  });
  const first = sent[0];
  assert(first);
  act(() => {
    first.status = 400;
    first.response = null;
    first.onload();
  });
  expect(screen.getByText(/server rejected/i)).toBeTruthy();
  expect(screen.queryByText(/cannot read this image/i)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  const second = sent[1];
  assert(second);
  expect(second.key).toBe(first.key);
  act(() => {
    second.status = 400;
    second.response = { error: "image" };
    second.onload();
  });
  expect(screen.getByText(/cannot read this image/i)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
});
