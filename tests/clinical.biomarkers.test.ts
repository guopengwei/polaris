import { describe, expect, it } from "vitest";

import {
  isRecognizedBiomarkerName,
  normalizeBiomarkerName,
} from "~/lib/clinical/biomarkers";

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

describe("isRecognizedBiomarkerName", () => {
  it("accepts known molecular and lab biomarkers", () => {
    expect(isRecognizedBiomarkerName("KRAS G12C")).toBe(true);
    expect(isRecognizedBiomarkerName("PD-L1")).toBe(true);
    expect(isRecognizedBiomarkerName("CA 19-9")).toBe(true);
  });

  it("rejects microbiology culture findings", () => {
    expect(isRecognizedBiomarkerName("Aerobic Culture")).toBe(false);
    expect(isRecognizedBiomarkerName("Gram stain")).toBe(false);
  });
});
