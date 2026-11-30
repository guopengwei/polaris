import { renderToStaticMarkup } from "react-dom/server";
import { createRoutesStub } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { ar } from "~/lib/i18n/locales/ar";
import { en } from "~/lib/i18n/locales/en";
import { rootFallbackCopy } from "~/lib/i18n/root-fallback-copy";
import { ErrorBoundary, Layout } from "~/root";
import { meta as contactMeta } from "~/routes/contact";

vi.mock("~/styles/app.css?url", () => ({ default: "/assets/app.css" }));
vi.mock("~/lib/auth/auth.server", () => ({ serverAuth: {} }));
vi.mock("~/lib/env.server", () => ({ getPublicEnv: vi.fn() }));
vi.mock("~/lib/http.server", () => ({ requestMiddleware: vi.fn() }));
vi.mock("~/lib/services/user-language.server", () => ({
  getUserLanguagePreference: vi.fn(),
  setUserLanguage: vi.fn(),
}));
vi.mock("~/lib/utils/error-reporting.server", () => ({ reportError: vi.fn() }));
vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordLanguageResolution: vi.fn(),
}));
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  Links: () => null,
  Scripts: () => null,
  ScrollRestoration: () => null,
}));

const Router = createRoutesStub([
  {
    id: "root",
    path: "/contact",
    Component: () => null,
    meta: (args) => Reflect.apply(contactMeta, undefined, [args]),
    ErrorBoundary: () => (
      <Layout data={undefined as never}>
        <ErrorBoundary />
      </Layout>
    ),
  },
]);

function renderError(rootData?: { language: string; dictionary: typeof ar }) {
  return renderToStaticMarkup(
    <Router
      initialEntries={["/contact"]}
      hydrationData={{
        loaderData: { root: rootData },
        errors: {
          root: {
            status: 503,
            statusText: "Service Unavailable",
            internal: false,
            data: null,
          },
        },
      }}
    />,
  );
}

describe("root error fallback", () => {
  it("keeps emergency copy aligned with the English dictionary", () => {
    expect(en).toMatchObject(rootFallbackCopy);
  });

  it("renders the original route error and recovery link without root loader data", () => {
    const html = renderError();
    expect(html).toContain("<title>Polaris</title>");
    expect(html).toContain("Service Unavailable");
    expect(html).toContain(en.common.actions.backToHome);
    expect(html).toContain('id="app-main-content"');
    expect(html).toContain('lang="en"');
  });
  it("preserves loaded translations in the error shell", () => {
    const html = renderError({ language: "ar", dictionary: ar });
    expect(html).toContain(ar.common.actions.backToHome);
    expect(html).toContain(ar.errors.boundary.title);
  });
});
