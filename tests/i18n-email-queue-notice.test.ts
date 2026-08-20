import { describe, expect, it } from "vitest";
import { appendLocaleAvailabilityNotice } from "~/lib/jobs/process-email-notifications.server";

describe("queued email locale fallback", () => {
  it("labels English email sent for a pending saved locale", () => {
    const rendered = appendLocaleAvailabilityNotice({
      html: "<p>Body</p>",
      text: "Body",
      requestedLanguage: "es",
      effectiveLanguage: "en",
      fallbackReason: "locale_not_released",
    });

    expect(rendered.html).toContain("saved language preference is Español");
    expect(rendered.text).toContain("This message is in English");
  });
});
