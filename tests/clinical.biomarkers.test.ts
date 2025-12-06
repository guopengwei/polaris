import { describe, expect, it } from "vitest";

import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";

describe("normalizeBiomarkerName", () => {
  it("strips specimen qualifiers and canonicalizes CA markers", () => {
    expect(normalizeBiomarkerName("CA 19-9, serum")).toBe("CA 19-9");
    expect(normalizeBiomarkerName("CA19-9 plasma")).toBe("CA 19-9");
  });

  it("removes common specimen suffixes for non-CA markers", () => {
    expect(normalizeBiomarkerName("CEA (plasma)")).toBe("CEA");
    expect(normalizeBiomarkerName("psa, whole blood")).toBe("PSA");
  });

  it("preserves canonical names once normalized", () => {
    expect(normalizeBiomarkerName("CYFRA21-1")).toBe("CYFRA 21-1");
    expect(normalizeBiomarkerName("BETA HCG")).toBe("BETA-HCG");
  });
});
