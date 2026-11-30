import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { RouteErrorBoundary } from "~/components/ui/error-boundary";
import { rootFallbackCopy } from "~/lib/i18n/root-fallback-copy";

afterEach(() => vi.unstubAllEnvs());
function show(error: unknown) {
  const Routes = createRoutesStub([
    {
      id: "route",
      path: "/",
      Component: () => null,
      ErrorBoundary: RouteErrorBoundary,
    },
  ]);
  return render(
    <Routes
      initialEntries={["/"]}
      hydrationData={{ errors: { route: error } }}
    />,
  );
}
it("hides production diagnostics in a nested card without a provider", () => {
  vi.stubEnv("DEV", false);
  show(new Error("sensitive client diagnostic"));
  expect(screen.queryByText(/sensitive client diagnostic/)).toBeNull();
  expect(
    screen.getByText(rootFallbackCopy.errors.boundary.unexpectedDetail),
  ).toBeTruthy();
  expect(screen.queryByRole("main")).toBeNull();
});
it("provides sign in recovery inside the current shell", () => {
  show({
    status: 401,
    statusText: "",
    data: { errorCode: "unauthorized" },
    internal: false,
  });
  expect(
    screen
      .getByRole("link", { name: rootFallbackCopy.common.actions.signIn })
      .getAttribute("href"),
  ).toBe("/auth/sign-in");
  expect(
    screen.getByRole("button", {
      name: rootFallbackCopy.common.actions.reloadPage,
    }),
  ).toBeTruthy();
});
