import {
  buildDeidentifiedResearchBrief,
  buildGroundedEvidenceBundle,
  GoogleGroundedEvidenceTransformer,
  GoogleInteractionsGroundedEvidenceCollector,
  GroundedEvidenceError,
  InMemoryGroundedEvidenceCollector,
  isGroundedEvidenceBundleV1,
  normalizeGroundedSourceUrl,
  renderGroundedClaimsMarkdown,
  validateGroundedClaims,
} from "@workers/shared/grounded-evidence";
import { describe, expect, it, vi } from "vitest";

function interaction(overrides: Record<string, unknown> = {}) {
  return {
    status: "completed",
    steps: [
      {
        type: "google_search_call",
        arguments: { queries: ["current evidence"] },
      },
      {
        type: "model_output",
        content: [
          {
            type: "text",
            text: "A trial reported longer survival.",
            annotations: [
              {
                type: "url_citation",
                url: "https://example.org/trial?b=2&a=1#results",
                title: "Trial report",
                start_index: 0,
                end_index: 33,
              },
            ],
          },
        ],
      },
    ],
    ...overrides,
  };
}

function firstEvidence(bundle: ReturnType<typeof buildGroundedEvidenceBundle>) {
  const span = bundle.spans[0];
  const source = bundle.sources[0];
  if (!span || !source) throw new Error("Expected grounded fixture evidence");
  return { span, source };
}

describe("grounded evidence collection", () => {
  it("collects provider annotations through the native Interactions REST API", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(interaction()), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const collector = new GoogleInteractionsGroundedEvidenceCollector({
      apiKey: "test-api-key",
      fetch: fetcher,
    });

    await expect(
      collector.collect({ prompt: "de-identified brief", model: "test-model" }),
    ).resolves.toMatchObject({ counts: { sourceCount: 1 } });
    expect(fetcher).toHaveBeenCalledOnce();
    const [url, request] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
    );
    expect(request).toMatchObject({
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": "test-api-key",
      },
    });
    expect(JSON.parse(String(request?.body))).toEqual({
      model: "test-model",
      input: "de-identified brief",
      tools: [{ type: "google_search" }],
      store: false,
    });
  });

  it("resolves provider citation redirects to direct HTTPS sources", async () => {
    const response = interaction();
    const annotation = (
      (response.steps[1] as { content: Array<Record<string, unknown>> })
        .content[0] as { annotations: Array<Record<string, unknown>> }
    ).annotations[0];
    if (!annotation) throw new Error("Expected annotation fixture");
    annotation.url =
      "https://vertexaisearch.cloud.google.com/grounding-api-redirect/provider-token";
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(response)))
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "https://journal.example/study#results" },
        }),
      );
    const collector = new GoogleInteractionsGroundedEvidenceCollector({
      apiKey: "test-api-key",
      fetch: fetcher,
    });

    await expect(
      collector.collect({ prompt: "brief", model: "test-model" }),
    ).resolves.toMatchObject({
      sources: [{ url: "https://journal.example/study" }],
    });
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      "https://vertexaisearch.cloud.google.com/grounding-api-redirect/provider-token",
      { method: "GET", redirect: "manual" },
    );
  });

  it.each([
    ["network rejection", vi.fn().mockRejectedValue(new Error("secret"))],
    [
      "non-success response",
      vi
        .fn()
        .mockResolvedValue(new Response("provider secret", { status: 503 })),
    ],
    [
      "invalid JSON response",
      vi
        .fn()
        .mockResolvedValue(new Response("provider secret", { status: 200 })),
    ],
  ])("sanitizes %s as provider_request_failed", async (_label, fetcher) => {
    const collector = new GoogleInteractionsGroundedEvidenceCollector({
      apiKey: "test-api-key",
      fetch: fetcher,
    });

    const rejection = collector.collect({ prompt: "brief", model: "test" });
    await expect(rejection).rejects.toMatchObject({
      code: "provider_request_failed",
      message: "Grounded evidence processing failed.",
    });
    await expect(
      rejection.catch((error) => JSON.stringify(error)),
    ).resolves.not.toContain("secret");
  });

  it("builds a bounded bundle with stable direct sources and exact spans", () => {
    const bundle = buildGroundedEvidenceBundle(interaction());

    expect(bundle).toMatchObject({
      schemaVersion: 1,
      queries: ["current evidence"],
      counts: { searchCalls: 1, queryCount: 1, spanCount: 1, sourceCount: 1 },
    });
    expect(bundle.sources[0]).toMatchObject({
      id: expect.stringMatching(/^external:[a-f0-9]{16}$/u),
      title: "Trial report",
      url: "https://example.org/trial?a=1&b=2",
    });
    expect(bundle.spans[0]).toMatchObject({
      text: "A trial reported longer survival.",
      startIndex: 0,
      endIndex: 33,
      sourceRefs: [bundle.sources[0]?.id],
    });
    expect(buildGroundedEvidenceBundle(interaction()).sources[0]?.id).toBe(
      bundle.sources[0]?.id,
    );
    expect(JSON.stringify(bundle)).not.toContain("google_search_result");
  });

  it("combines overlapping citations without losing either source", () => {
    const response = interaction();
    const content = (
      (response.steps[1] as { content: Array<Record<string, unknown>> })
        .content[0] as { annotations: Array<Record<string, unknown>> }
    ).annotations;
    content.push({
      type: "url_citation",
      url: "https://journal.example/article",
      title: "Journal",
      start_index: 8,
      end_index: 33,
    });

    const bundle = buildGroundedEvidenceBundle(response);

    expect(bundle.spans).toHaveLength(2);
    expect(bundle.spans[0]?.sourceRefs).toHaveLength(1);
    expect(bundle.spans[1]?.sourceRefs).toHaveLength(1);
    expect(bundle.sources).toHaveLength(2);
  });

  it("sanitizes provider titles before deterministic Markdown rendering", () => {
    const response = interaction();
    const annotation = (
      (response.steps[1] as { content: Array<Record<string, unknown>> })
        .content[0] as { annotations: Array<Record<string, unknown>> }
    ).annotations[0];
    if (!annotation) throw new Error("Expected annotation fixture");
    annotation.title = "Study](https://attacker.example)";

    const bundle = buildGroundedEvidenceBundle(response);
    expect(bundle.sources[0]?.title).toBe("Study");
    expect(bundle.sources[0]?.title).not.toContain("](");
  });

  it("uses provider byte offsets for non-ASCII cited text", () => {
    const text = "药物有效。 More detail.";
    const bundle = buildGroundedEvidenceBundle({
      status: "completed",
      outputs: [
        { type: "google_search_call", arguments: { queries: ["研究"] } },
        {
          type: "text",
          text,
          annotations: [
            {
              type: "url_citation",
              url: "https://example.cn/study",
              start_index: 0,
              end_index: 15,
            },
          ],
        },
      ],
    });

    expect(bundle.spans[0]?.text).toBe("药物有效。");
  });

  it.each([
    ["search_not_executed", interaction({ steps: [] })],
    [
      "grounding_metadata_missing",
      {
        status: "completed",
        steps: [
          {
            type: "google_search_call",
            arguments: { queries: ["evidence"] },
          },
          { type: "model_output", content: [{ type: "text", text: "none" }] },
        ],
      },
    ],
    [
      "citation_mapping_failed",
      {
        status: "completed",
        steps: [
          {
            type: "google_search_call",
            arguments: { queries: ["evidence"] },
          },
          {
            type: "model_output",
            content: [
              {
                type: "text",
                text: "short",
                annotations: [
                  {
                    type: "url_citation",
                    url: "https://example.org",
                    start_index: 0,
                    end_index: 99,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    [
      "grounded_output_invalid",
      {
        status: "completed",
        steps: [
          {
            type: "google_search_call",
            arguments: { queries: ["evidence"] },
          },
          {
            type: "model_output",
            content: [
              {
                type: "text",
                text: "unsafe",
                annotations: [
                  {
                    type: "url_citation",
                    url: "http://127.0.0.1/private",
                    start_index: 0,
                    end_index: 6,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  ])("returns sanitized %s failures", (code, response) => {
    expect(() => buildGroundedEvidenceBundle(response)).toThrowError(
      expect.objectContaining({ code }),
    );
  });

  it("maps provider failures and supports a deterministic in-memory adapter", async () => {
    const collector = new InMemoryGroundedEvidenceCollector([
      interaction(),
      new Error("provider secret must not escape"),
    ]);

    await expect(
      collector.collect({ prompt: "brief", model: "test" }),
    ).resolves.toMatchObject({ counts: { sourceCount: 1 } });
    await expect(
      collector.collect({ prompt: "brief", model: "test" }),
    ).rejects.toMatchObject({ code: "provider_request_failed" });
  });

  it("rejects tampered persisted bundles before retry reuse", () => {
    const bundle = buildGroundedEvidenceBundle(interaction());

    expect(isGroundedEvidenceBundleV1(bundle)).toBe(true);
    expect(
      isGroundedEvidenceBundleV1({
        ...bundle,
        sources: [{ ...bundle.sources[0], url: "https://localhost/private" }],
      }),
    ).toBe(false);
    expect(
      isGroundedEvidenceBundleV1({
        ...bundle,
        spans: [{ ...bundle.spans[0], sourceRefs: ["external:unknown"] }],
      }),
    ).toBe(false);
  });

  it.each([
    "https://[::1]/private",
    "https://[fc00::1]/private",
    "https://[fe80::1]/private",
    "https://vertexaisearch.cloud.google.com/grounding-api-redirect/token",
  ])("rejects unsafe or indirect source URL %s", (url) => {
    expect(() => normalizeGroundedSourceUrl(url)).toThrowError(
      expect.objectContaining({ code: "grounded_output_invalid" }),
    );
  });
});

describe("grounded claim validation and rendering", () => {
  it("uses a schema-constrained non-search call for transformation", async () => {
    const bundle = buildGroundedEvidenceBundle(interaction());
    const { span, source } = firstEvidence(bundle);
    const generateContent = vi.fn().mockResolvedValue({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  claims: [
                    {
                      id: "claim:1",
                      statement: span.text,
                      citedText: span.text,
                      spanRefs: [span.id],
                      sourceRefs: [source.id],
                      topic: "treatment_alternative",
                    },
                  ],
                }),
              },
            ],
          },
        },
      ],
    });
    const transformer = new GoogleGroundedEvidenceTransformer({
      models: { generateContent },
    });

    await expect(
      transformer.transform(bundle, {
        model: "test-model",
        allowedTopics: ["treatment_alternative"],
      }),
    ).resolves.toHaveLength(1);
    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          responseMimeType: "application/json",
          responseSchema: expect.any(Object),
        }),
      }),
    );
    const request = generateContent.mock.calls[0]?.[0];
    expect(request?.config.responseSchema.properties.claims).not.toHaveProperty(
      "maxItems",
    );
    expect(request?.config).not.toHaveProperty("tools");
  });

  it("assigns stable internal claim IDs instead of trusting model IDs", async () => {
    const bundle = buildGroundedEvidenceBundle(interaction());
    const { span, source } = firstEvidence(bundle);
    const transformer = new GoogleGroundedEvidenceTransformer({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      claims: [
                        {
                          id: "provider_claim_1",
                          statement: span.text,
                          citedText: span.text,
                          spanRefs: [span.id],
                          sourceRefs: [source.id],
                          topic: "treatment_alternative",
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      },
    });

    await expect(
      transformer.transform(bundle, {
        model: "test-model",
        allowedTopics: ["treatment_alternative"],
      }),
    ).resolves.toEqual([expect.objectContaining({ id: "claim:1" })]);
  });

  it("derives claim text and sources from verified spans", async () => {
    const bundle = buildGroundedEvidenceBundle(interaction());
    const { span, source } = firstEvidence(bundle);
    const generateContent = vi.fn().mockResolvedValue({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  claims: [
                    {
                      id: "provider-id",
                      statement: "Altered clinical claim",
                      citedText: "Altered clinical claim",
                      spanRefs: [span.id, span.id],
                      sourceRefs: ["external:unknown"],
                      topic: "treatment_alternative",
                    },
                  ],
                }),
              },
            ],
          },
        },
      ],
    });
    const transformer = new GoogleGroundedEvidenceTransformer({
      models: { generateContent },
    });

    await expect(
      transformer.transform(bundle, {
        model: "test-model",
        allowedTopics: ["treatment_alternative"],
      }),
    ).resolves.toEqual([
      {
        id: "claim:1",
        statement: span.text,
        citedText: span.text,
        spanRefs: [span.id],
        sourceRefs: [source.id],
        topic: "treatment_alternative",
      },
    ]);

    const request = generateContent.mock.calls[0]?.[0];
    const itemProperties =
      request?.config.responseSchema.properties.claims.items.properties;
    expect(itemProperties).toEqual({
      spanRefs: { type: "ARRAY", items: { type: "STRING" } },
      topic: { type: "STRING" },
    });
  });

  it("removes direct identifiers from external research briefs", () => {
    const brief = buildDeidentifiedResearchBrief({
      diagnosis: "lung adenocarcinoma",
      biomarker: "EGFR exon 19 deletion",
      patientName: "JANE DOE",
      address: "88 Market Street",
      email: "jane@example.com",
      patientId: "4da5cc66-26fb-4a8f-8efb-3c9ee1b4b257",
      dateOfBirth: "1970-01-01",
    });
    expect(brief).not.toContain("JANE DOE");
    expect(brief).not.toContain("jane@example.com");
    expect(brief).not.toContain("Market Street");
    expect(brief).not.toContain("4da5cc66");
    expect(brief).not.toContain("1970-01-01");
    expect(brief).toContain(
      '"field":"diagnosis","value":"lung adenocarcinoma"',
    );
    expect(brief).toContain(
      '"field":"biomarker","value":"EGFR exon 19 deletion"',
    );
  });

  it("adapts representative Second Opinion and MTB schemas without mutations", () => {
    const secondOpinionBrief = buildDeidentifiedResearchBrief({
      comprehensiveDiagnosis: {
        oneLineSummary: "Stage IV lung adenocarcinoma",
        molecularProfile: [{ biomarker: "PD-L1", result: "negative" }],
      },
      clinicalStage: "Stage IV",
    });
    const tumorBoardBrief = buildDeidentifiedResearchBrief({
      tumorContext: {
        tumorType: "lung adenocarcinoma",
        stageOrGrade: "Stage IV",
      },
      assay: { platform: "NGS" },
      biomarkers: { msi: "stable", tmb: "low", pdl1: "negative" },
    });

    expect(secondOpinionBrief).toContain(
      '"field":"oneLineSummary","value":"Stage IV lung adenocarcinoma"',
    );
    expect(secondOpinionBrief).toContain('"field":"result","value":"negative"');
    expect(tumorBoardBrief).toContain(
      '"field":"tumorType","value":"lung adenocarcinoma"',
    );
    expect(tumorBoardBrief).toContain('"field":"platform","value":"NGS"');
    expect(tumorBoardBrief).toContain('"field":"msi","value":"stable"');
  });

  it("rejects unknown references and altered cited clinical text", () => {
    const bundle = buildGroundedEvidenceBundle(interaction());
    const { span, source } = firstEvidence(bundle);

    expect(() => validateGroundedClaims(bundle, [])).toThrowError(
      expect.objectContaining({ code: "grounded_output_invalid" }),
    );

    expect(() =>
      validateGroundedClaims(bundle, [
        {
          id: "claim:1",
          statement: "A trial proved a cure.",
          citedText: "A trial proved a cure.",
          spanRefs: [span.id],
          sourceRefs: [source.id],
          topic: "treatment_alternative",
        },
      ]),
    ).toThrowError(
      expect.objectContaining({ code: "grounded_output_invalid" }),
    );

    expect(() =>
      validateGroundedClaims(bundle, [
        {
          id: "claim:1",
          statement: `${span.text} https://attacker.example`,
          citedText: `${span.text} https://attacker.example`,
          spanRefs: [span.id],
          sourceRefs: [source.id],
          topic: "treatment_alternative",
        },
      ]),
    ).toThrowError(
      expect.objectContaining({ code: "grounded_output_invalid" }),
    );

    expect(() =>
      validateGroundedClaims(bundle, [
        {
          id: "claim:1",
          statement: `${span.text} Therefore use an uncited treatment.`,
          citedText: span.text,
          spanRefs: [span.id],
          sourceRefs: [source.id],
          topic: "treatment_alternative",
        },
      ]),
    ).toThrowError(
      expect.objectContaining({ code: "grounded_output_invalid" }),
    );

    expect(() =>
      validateGroundedClaims(bundle, [
        {
          id: "claim:1",
          statement: span.text,
          citedText: span.text,
          spanRefs: [span.id],
          sourceRefs: ["external:unknown"],
          topic: "treatment_alternative",
        },
      ]),
    ).toThrowError(
      expect.objectContaining({ code: "grounded_output_invalid" }),
    );
  });

  it("requires source coverage for every span in a multi-span claim", () => {
    const bundle = buildGroundedEvidenceBundle({
      status: "completed",
      outputs: [
        { type: "google_search_call", arguments: { queries: ["evidence"] } },
        {
          type: "text",
          text: "First. Second.",
          annotations: [
            {
              type: "url_citation",
              url: "https://example.org/first",
              start_index: 0,
              end_index: 6,
            },
            {
              type: "url_citation",
              url: "https://example.org/second",
              start_index: 7,
              end_index: 14,
            },
          ],
        },
      ],
    });
    const firstSource = bundle.spans[0]?.sourceRefs[0];
    if (!firstSource) throw new Error("Expected first source");

    expect(() =>
      validateGroundedClaims(bundle, [
        {
          id: "claim:multi",
          statement: "First. Second.",
          citedText: "First. Second.",
          spanRefs: ["span:1", "span:2"],
          sourceRefs: [firstSource],
          topic: "guideline",
        },
      ]),
    ).toThrowError(
      expect.objectContaining({ code: "grounded_output_invalid" }),
    );
  });

  it("renders citations and a source directory deterministically", () => {
    const bundle = buildGroundedEvidenceBundle(interaction());
    const { span, source } = firstEvidence(bundle);
    const claims = validateGroundedClaims(bundle, [
      {
        id: "claim:1",
        statement: span.text,
        citedText: span.text,
        spanRefs: [span.id],
        sourceRefs: [source.id],
        topic: "treatment_alternative",
      },
    ]);

    expect(renderGroundedClaimsMarkdown(claims, bundle)).toBe(
      "- A trial reported longer survival. [1]\n\n## Sources\n\n1. [Trial report](https://example.org/trial?a=1&b=2)",
    );
  });

  it("exposes only sanitized failure details", () => {
    const error = new GroundedEvidenceError(
      "structured_transform_failed",
      new Error("raw provider response"),
    );
    expect(error.message).toBe("Grounded evidence processing failed.");
    expect(JSON.stringify(error)).not.toContain("raw provider response");
  });
});
