import { describe, expect, it } from "vitest";

import { action as textSizeAction } from "~/routes/api/text-size";

describe("/api/text-size", () => {
  it("rejects invalid selections", async () => {
    const formData = new FormData();
    formData.append("textSize", "giant");

    const request = new Request("https://polaris.test/api/text-size", {
      method: "POST",
      headers: { "accept-language": "en" },
      body: formData,
    });

    let thrown: unknown;
    try {
      await textSizeAction({ request } as never);
    } catch (error) {
      thrown = error;
    }

    const status = (thrown as { init?: ResponseInit }).init?.status;
    expect(status).toBe(400);
  });

  it("sanitizes off-site returnTo redirects", async () => {
    const formData = new FormData();
    formData.append("textSize", "large");
    formData.append("returnTo", "https://malicious.test/evil");

    const request = new Request("https://polaris.test/api/text-size", {
      method: "POST",
      body: formData,
    });

    const response = (await textSizeAction({ request } as never)) as Response;

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/");
    expect(response.headers.get("Set-Cookie")).toContain("__text-size=");
  });
});
