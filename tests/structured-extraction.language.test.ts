import { beforeEach, expect, it, vi } from "vitest";

const generate = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: generate };
  },
  ThinkingLevel: { HIGH: "HIGH" },
}));

import { extractStructuredInsights } from "~/lib/documents/structured-extraction";
import { getLanguageName } from "~/lib/i18n/language-names";

beforeEach(() => generate.mockReset());
it.each([
  undefined,
  "en",
  "zh",
  "zh-Hant",
  "es",
  "fr",
  "de",
  "ja",
  "ko",
  "ar",
  "id",
  "ms",
  "vi",
  "sw",
  "th",
  "lo",
  "my",
])(
  "explicitly requests %s narrative language even for foreign source text",
  async (language) => {
    generate.mockResolvedValue({
      text: JSON.stringify({
        entities: { diagnoses: [], treatments: [], medications: [] },
        labResults: [],
        timelineEvents: [],
      }),
      candidates: [{ finishReason: "STOP" }],
    });
    await extractStructuredInsights({
      apiKey: "test",
      documentTitle: "Report",
      documentText: "报告时间：20250916",
      language,
    });
    const prompt = generate.mock.calls[0]?.[0].contents[0].parts[0].text;
    expect(prompt).toContain(`in ${getLanguageName(language ?? "en")}`);
    expect(prompt).toContain("title, description");
  },
);
