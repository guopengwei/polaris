import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PrivateSite } from "~/v2/language";
import { LibraryTools } from "~/v2/library-tools";

const post = vi.fn();
vi.mock("~/v2/session-view", () => ({ useViewPost: () => post }));
afterEach(() => {
  cleanup();
  post.mockReset();
});

function setup(live = true) {
  const refresh = vi.fn(async () => {});
  const { container } = render(
    <PrivateSite.Provider value={live}>
      <LibraryTools
        endpoint="/api/cases/demo/documents"
        photos={[
          { id: "a", label: "Labs.jpg" },
          { id: "b", label: "Scan.jpg" },
        ]}
        missing={true}
        refresh={refresh}
        onActive={vi.fn()}
      />
    </PrivateSite.Provider>,
  );
  const dialog = container.querySelector("dialog");
  if (!dialog) throw new Error("Missing consent dialog");
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  return refresh;
}

it("only sends the selected stored photo after explicit Gemini consent", async () => {
  post.mockResolvedValue({ ok: true, status: 200 });
  const refresh = setup();
  const open = screen.getByRole("button", { name: /Read photos/ });
  fireEvent.click(open);
  fireEvent.click(screen.getByText("Cancel"));
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(open);
  fireEvent.click(screen.getByLabelText("Select all"));
  fireEvent.click(screen.getByRole("button", { name: /Send to Gemini/ }));
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByLabelText("Scan.jpg"));
  fireEvent.click(screen.getByRole("button", { name: /Send to Gemini/ }));
  await screen.findByText(/Photos read · 1\/1/);
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith(
    "/api/cases/demo/documents/b/ocr",
    expect.objectContaining({ body: JSON.stringify({ consent: true }) }),
  );
  expect(refresh).toHaveBeenCalled();
});

it("matches names without sending the file or enabling OCR in preview", async () => {
  post.mockResolvedValue({ ok: true, status: 200 });
  setup(false);
  expect(screen.queryByRole("button", { name: /Read photos/ })).toBeNull();
  const file = new File(["abc"], "Labs.jpg");
  Object.defineProperty(file, "arrayBuffer", {
    value: async () => new Uint8Array([97, 98, 99]).buffer,
  });
  fireEvent.change(screen.getByLabelText("Match originals"), {
    target: { files: [file] },
  });
  await screen.findByText(/Filenames matched · 1\/1/);
  expect(post).toHaveBeenCalledTimes(1);
  expect(post.mock.calls[0]?.[0]).toBe(
    "/api/cases/demo/documents/restore-name",
  );
  expect(JSON.parse(post.mock.calls[0]?.[1].body)).toEqual({
    name: "Labs.jpg",
    size: 3,
    digest: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  });
});
