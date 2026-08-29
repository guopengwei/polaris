import type { LoaderFunctionArgs } from "react-router";
import { describe, expect, it } from "vitest";
import { loader as billingLoader } from "~/routes/dashboard/billing";
import { loader as emailNotificationsLoader } from "~/routes/settings/email-notifications";
import { loader as settingsLoader } from "~/routes/settings/index";

async function expectRedirect(
  loader: (args: LoaderFunctionArgs) => unknown,
  from: string,
  to: string,
) {
  try {
    await loader({ request: new Request(from) } as LoaderFunctionArgs);
    throw new Error("expected redirect");
  } catch (error) {
    expect(error).toBeInstanceOf(Response);
    expect((error as Response).status).toBe(302);
    expect((error as Response).headers.get("location")).toBe(to);
  }
}

describe("canonical settings redirects", () => {
  it("preserves checkout query parameters from the billing alias", async () => {
    await expectRedirect(
      billingLoader,
      "https://polaris.test/dashboard/billing?success=true&session_id=cs_1",
      "/settings/credits?success=true&session_id=cs_1",
    );
  });

  it("preserves query parameters from the email settings alias", async () => {
    await expectRedirect(
      emailNotificationsLoader,
      "https://polaris.test/settings/email-notifications?source=email",
      "/settings/notifications?source=email",
    );
  });

  it("redirects settings root to account", async () => {
    await expectRedirect(
      settingsLoader,
      "https://polaris.test/settings?from=menu",
      "/settings/account?from=menu",
    );
  });
});
