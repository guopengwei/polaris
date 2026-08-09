import { describe, expect, it } from "vitest";

import {
  buildContentDisposition,
  buildDownloadFilename,
} from "~/lib/security/content-disposition";

describe("document download headers", () => {
  it("removes controls and path separators from record titles", () => {
    const filename = buildDownloadFilename(
      'report.pdf\r\nX-Evil: injected/..\\"',
      "patients/one/document.pdf",
    );

    expect(filename).toBe("report.pdf--X-Evil- injected");
    expect(filename).not.toMatch(/[\r\n/\\"]/);
  });

  it("uses a conservative fallback plus RFC 5987 for Unicode", () => {
    expect(buildContentDisposition("attachment", "病理 报告.pdf")).toBe(
      "attachment; filename=\"__ __.pdf\"; filename*=UTF-8''%E7%97%85%E7%90%86%20%E6%8A%A5%E5%91%8A.pdf",
    );
  });
});
