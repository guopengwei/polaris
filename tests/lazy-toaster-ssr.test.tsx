import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LazyToaster } from "~/components/lazy-toaster";

describe("LazyToaster server rendering", () => {
  it("completes without a streaming render error", async () => {
    const errors: unknown[] = [];
    const body = await renderToReadableStream(
      <LazyToaster position="top-center" theme="light" />,
      {
        onError(error) {
          errors.push(error);
        },
      },
    );

    await body.allReady;
    const html = await new Response(body).text();

    expect(errors).toEqual([]);
    expect(html).toBe("");
  });
});
