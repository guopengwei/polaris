import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useInfiniteDocumentsWithStatusSummary } from "~/lib/hooks/use-documents";

afterEach(() => vi.unstubAllGlobals());

it("resets the requested page on both patient and status changes", async () => {
  const paths: string[] = [];
  vi.stubGlobal("fetch", async (path: string) => {
    paths.push(path);
    const url = new URL(path, "https://example.test");
    const limit = Number(url.searchParams.get("limit"));
    const documents = Array.from({ length: limit }, (_, i) => ({
      id: url.pathname + i,
      status: "ready",
    }));
    return Response.json({
      documents,
      statusSummary: { perStatus: { ready: limit }, total: limit },
    });
  });
  const client = new QueryClient();
  type Scope = { patient: string; status: "ready" | "failed" };
  const { result, rerender } = renderHook(
    ({ patient, status }: Scope) =>
      useInfiniteDocumentsWithStatusSummary(patient, status),
    {
      initialProps: { patient: "first", status: "ready" } as Scope,
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  await waitFor(() => expect(result.current.data).toHaveLength(20));
  await act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.data).toHaveLength(40));
  rerender({ patient: "second", status: "ready" });
  expect(result.current.data).toEqual([]);
  await waitFor(() => expect(result.current.data[0]?.id).toContain("/second/"));
  await act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.data).toHaveLength(40));
  rerender({ patient: "second", status: "failed" });
  await waitFor(() => expect(result.current.data).toHaveLength(20));
  expect(
    paths.map((path) =>
      new URL(path, "https://example.test").searchParams.get("limit"),
    ),
  ).toEqual(["20", "40", "20", "40", "20"]);
});

it("isolates a late response after switching patients", async () => {
  let finish!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const response = (id: string) =>
    Response.json({
      documents: [{ id, status: "ready" }],
      statusSummary: { perStatus: { ready: 1 }, total: 1 },
    });
  vi.stubGlobal(
    "fetch",
    vi.fn().mockReturnValueOnce(pending).mockResolvedValueOnce(response("B")),
  );
  const client = new QueryClient();
  const { result, rerender } = renderHook(
    (patient: string) => useInfiniteDocumentsWithStatusSummary(patient),
    {
      initialProps: "A",
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  rerender("B");
  await waitFor(() => expect(result.current.data[0]?.id).toBe("B"));
  await act(async () => {
    finish(response("A"));
    await pending;
  });
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(result.current.data[0]?.id).toBe("B");
});
