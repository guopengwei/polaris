const MAX_QUERIES = 8;
const MAX_QUERY_CHARS = 240;
const MAX_OUTPUT_BYTES = 128_000;
const MAX_SPANS = 100;
const MAX_SOURCES = 100;
const GOOGLE_INTERACTIONS_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/interactions";

export const GROUNDED_EVIDENCE_FAILURE_CODES = [
  "provider_request_failed",
  "search_not_executed",
  "grounding_metadata_missing",
  "citation_mapping_failed",
  "grounded_output_invalid",
  "structured_transform_failed",
] as const;

export type GroundedEvidenceFailureCode =
  (typeof GROUNDED_EVIDENCE_FAILURE_CODES)[number];

export class GroundedEvidenceError extends Error {
  readonly code: GroundedEvidenceFailureCode;

  constructor(code: GroundedEvidenceFailureCode, cause?: unknown) {
    super("Grounded evidence processing failed.", { cause });
    this.name = "GroundedEvidenceError";
    this.code = code;
  }

  toJSON() {
    return { name: this.name, code: this.code, message: this.message };
  }
}

export type GroundedEvidenceSourceV1 = {
  id: `external:${string}`;
  title: string;
  url: string;
};

export type GroundedEvidenceSpanV1 = {
  id: `span:${number}`;
  text: string;
  startIndex: number;
  endIndex: number;
  sourceRefs: Array<GroundedEvidenceSourceV1["id"]>;
};

export type GroundedEvidenceBundleV1 = {
  schemaVersion: 1;
  queries: string[];
  spans: GroundedEvidenceSpanV1[];
  sources: GroundedEvidenceSourceV1[];
  counts: {
    searchCalls: number;
    queryCount: number;
    spanCount: number;
    sourceCount: number;
  };
};

export function isGroundedEvidenceBundleV1(
  value: unknown,
): value is GroundedEvidenceBundleV1 {
  if (
    !isRecord(value) ||
    value.schemaVersion !== 1 ||
    !Array.isArray(value.queries) ||
    !Array.isArray(value.spans) ||
    !Array.isArray(value.sources) ||
    !isRecord(value.counts)
  ) {
    return false;
  }
  const queries = value.queries;
  const spans = value.spans;
  const sources = value.sources;
  if (
    queries.length === 0 ||
    queries.length > MAX_QUERIES ||
    queries.some(
      (query) =>
        typeof query !== "string" ||
        !query.trim() ||
        query.length > MAX_QUERY_CHARS,
    ) ||
    spans.length === 0 ||
    spans.length > MAX_SPANS ||
    sources.length === 0 ||
    sources.length > MAX_SOURCES
  ) {
    return false;
  }

  const sourceIds = new Set<string>();
  for (const source of sources) {
    if (
      !isRecord(source) ||
      typeof source.id !== "string" ||
      !source.id.startsWith("external:") ||
      typeof source.title !== "string" ||
      !source.title.trim() ||
      source.title.length > 240 ||
      typeof source.url !== "string"
    ) {
      return false;
    }
    try {
      const normalizedUrl = normalizeGroundedSourceUrl(source.url);
      if (
        normalizedUrl !== source.url ||
        stableSourceId(normalizedUrl) !== source.id ||
        sanitizeSourceTitle(source.title, normalizedUrl) !== source.title ||
        sourceIds.has(source.id)
      ) {
        return false;
      }
    } catch {
      return false;
    }
    sourceIds.add(source.id);
  }

  const spanIds = new Set<string>();
  let totalSpanBytes = 0;
  for (const span of spans) {
    const spanBytes =
      isRecord(span) && typeof span.text === "string"
        ? new TextEncoder().encode(span.text).length
        : 0;
    if (
      !isRecord(span) ||
      typeof span.id !== "string" ||
      !/^span:\d+$/u.test(span.id) ||
      spanIds.has(span.id) ||
      typeof span.text !== "string" ||
      !span.text.trim() ||
      typeof span.startIndex !== "number" ||
      typeof span.endIndex !== "number" ||
      !Number.isSafeInteger(span.startIndex) ||
      !Number.isSafeInteger(span.endIndex) ||
      span.startIndex < 0 ||
      span.endIndex <= span.startIndex ||
      span.endIndex - span.startIndex !== spanBytes ||
      !Array.isArray(span.sourceRefs) ||
      span.sourceRefs.length === 0 ||
      span.sourceRefs.some(
        (sourceRef) =>
          typeof sourceRef !== "string" || !sourceIds.has(sourceRef),
      )
    ) {
      return false;
    }
    totalSpanBytes += spanBytes;
    if (totalSpanBytes > MAX_OUTPUT_BYTES) return false;
    spanIds.add(span.id);
  }

  return (
    Number.isSafeInteger(value.counts.searchCalls) &&
    Number(value.counts.searchCalls) > 0 &&
    value.counts.queryCount === queries.length &&
    value.counts.spanCount === spans.length &&
    value.counts.sourceCount === sources.length
  );
}

export type GroundedClaimTopic =
  | "treatment_alternative"
  | "trial"
  | "emerging_therapy"
  | "care_team_question"
  | "guideline"
  | "resistance";

export type GroundedClaimV1 = {
  id: `claim:${string}`;
  statement: string;
  citedText: string;
  spanRefs: Array<GroundedEvidenceSpanV1["id"]>;
  sourceRefs: Array<GroundedEvidenceSourceV1["id"]>;
  topic: GroundedClaimTopic;
};

export type GroundedEvidenceCollectionInput = {
  prompt: string;
  model: string;
};

export interface GroundedEvidenceCollector {
  collect(
    input: GroundedEvidenceCollectionInput,
  ): Promise<GroundedEvidenceBundleV1>;
}

export interface GroundedEvidenceTransformer {
  transform(
    bundle: GroundedEvidenceBundleV1,
    options: {
      model: string;
      allowedTopics: GroundedClaimTopic[];
    },
  ): Promise<GroundedClaimV1[]>;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asRecordArray(value: unknown): UnknownRecord[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function readString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function collectInteractionItems(response: UnknownRecord): UnknownRecord[] {
  const steps = asRecordArray(response.steps);
  const outputs = asRecordArray(response.outputs);
  return steps.length > 0 ? steps : outputs;
}

function collectTextBlocks(items: UnknownRecord[]): UnknownRecord[] {
  const blocks: UnknownRecord[] = [];
  for (const item of items) {
    if (item.type === "text") blocks.push(item);
    if (item.type === "model_output") {
      blocks.push(...asRecordArray(item.content));
    }
  }
  return blocks.filter((block) => block.type === "text");
}

function normalizeQueries(items: UnknownRecord[]): {
  searchCalls: number;
  queries: string[];
} {
  const calls = items.filter((item) => item.type === "google_search_call");
  if (calls.length === 0) {
    throw new GroundedEvidenceError("search_not_executed");
  }
  if (calls.length > MAX_QUERIES) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }

  const queries: string[] = [];
  for (const call of calls) {
    const args = isRecord(call.arguments) ? call.arguments : {};
    for (const query of Array.isArray(args.queries) ? args.queries : []) {
      if (typeof query !== "string") continue;
      const normalized = query.trim();
      if (!normalized) continue;
      if (normalized.length > MAX_QUERY_CHARS) {
        throw new GroundedEvidenceError("grounded_output_invalid");
      }
      if (!queries.includes(normalized)) queries.push(normalized);
    }
  }
  if (queries.length === 0 || queries.length > MAX_QUERIES) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }
  return { searchCalls: calls.length, queries };
}

function isUnsafeHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/\.$/u, "");
  const ipv6 =
    lower.startsWith("[") && lower.endsWith("]") ? lower.slice(1, -1) : lower;
  if (
    ipv6 === "localhost" ||
    ipv6 === "0.0.0.0" ||
    ipv6 === "::" ||
    ipv6 === "::1" ||
    /^f[cd][0-9a-f]{2}:/u.test(ipv6) ||
    /^fe[89ab][0-9a-f]:/u.test(ipv6) ||
    ipv6.startsWith("::ffff:127.") ||
    ipv6.startsWith("::ffff:10.") ||
    ipv6.startsWith("::ffff:192.168.") ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  const parts = lower.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) {
    return false;
  }
  const [a = -1, b = -1] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

export function normalizeGroundedSourceUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch (error) {
    throw new GroundedEvidenceError("grounded_output_invalid", error);
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    isUnsafeHostname(url.hostname) ||
    (url.hostname.endsWith("google.com") && url.pathname === "/url") ||
    (url.hostname === "vertexaisearch.cloud.google.com" &&
      url.pathname.startsWith("/grounding-api-redirect/"))
  ) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  if (url.port === "443") url.port = "";
  const sortedParams = [...url.searchParams.entries()].sort(
    ([aKey, aValue], [bKey, bValue]) =>
      aKey === bKey ? aValue.localeCompare(bValue) : aKey.localeCompare(bKey),
  );
  url.search = "";
  for (const [key, paramValue] of sortedParams) {
    if (!/^utm_/iu.test(key) && key !== "gclid") {
      url.searchParams.append(key, paramValue);
    }
  }
  return url.toString();
}

function stableSourceId(value: string): GroundedEvidenceSourceV1["id"] {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(value)) {
    hash ^= BigInt(byte);
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return `external:${hash.toString(16).padStart(16, "0")}`;
}

function sanitizeSourceTitle(value: string | null, url: string): string {
  const title = (value ?? "")
    .replace(/https?:\/\/\S+/giu, "")
    .replace(/[[\]()<>{}]/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 240);
  return title || new URL(url).hostname;
}

function sliceUtf8Bytes(text: string, start: number, end: number): string {
  const encoded = new TextEncoder().encode(text);
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    end <= start ||
    end > encoded.length
  ) {
    throw new GroundedEvidenceError("citation_mapping_failed");
  }
  try {
    const prefix = new TextDecoder("utf-8", { fatal: true }).decode(
      encoded.slice(0, start),
    );
    const cited = new TextDecoder("utf-8", { fatal: true }).decode(
      encoded.slice(start, end),
    );
    if (
      new TextEncoder().encode(prefix).length !== start ||
      new TextEncoder().encode(cited).length !== end - start ||
      !cited.trim()
    ) {
      throw new GroundedEvidenceError("citation_mapping_failed");
    }
    return cited;
  } catch (error) {
    if (error instanceof GroundedEvidenceError) throw error;
    throw new GroundedEvidenceError("citation_mapping_failed", error);
  }
}

export function buildGroundedEvidenceBundle(
  value: unknown,
): GroundedEvidenceBundleV1 {
  if (!isRecord(value)) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }
  if (value.status && value.status !== "completed") {
    throw new GroundedEvidenceError("provider_request_failed");
  }
  const items = collectInteractionItems(value);
  const { searchCalls, queries } = normalizeQueries(items);
  const blocks = collectTextBlocks(items);
  if (blocks.length === 0) {
    throw new GroundedEvidenceError("grounding_metadata_missing");
  }

  const sourcesByUrl = new Map<string, GroundedEvidenceSourceV1>();
  const spans: GroundedEvidenceSpanV1[] = [];
  for (const block of blocks) {
    const text = readString(block.text);
    if (!text) continue;
    if (new TextEncoder().encode(text).length > MAX_OUTPUT_BYTES) {
      throw new GroundedEvidenceError("grounded_output_invalid");
    }
    for (const annotation of asRecordArray(block.annotations)) {
      if (annotation.type !== "url_citation") continue;
      const rawUrl = readString(annotation.url);
      const start = annotation.start_index;
      const end = annotation.end_index;
      if (!rawUrl || typeof start !== "number" || typeof end !== "number") {
        throw new GroundedEvidenceError("citation_mapping_failed");
      }
      const url = normalizeGroundedSourceUrl(rawUrl);
      let source = sourcesByUrl.get(url);
      if (!source) {
        const title = readString(annotation.title)?.trim();
        source = {
          id: stableSourceId(url),
          title: sanitizeSourceTitle(title ?? null, url),
          url,
        };
        sourcesByUrl.set(url, source);
      }
      const citedText = sliceUtf8Bytes(text, start, end);
      const existing = spans.find(
        (span) =>
          span.startIndex === start &&
          span.endIndex === end &&
          span.text === citedText,
      );
      if (existing) {
        if (!existing.sourceRefs.includes(source.id)) {
          existing.sourceRefs.push(source.id);
        }
      } else {
        spans.push({
          id: `span:${spans.length + 1}`,
          text: citedText,
          startIndex: start,
          endIndex: end,
          sourceRefs: [source.id],
        });
      }
    }
  }
  if (spans.length === 0 || sourcesByUrl.size === 0) {
    throw new GroundedEvidenceError("grounding_metadata_missing");
  }
  if (spans.length > MAX_SPANS || sourcesByUrl.size > MAX_SOURCES) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }
  if (
    spans.reduce(
      (total, span) => total + new TextEncoder().encode(span.text).length,
      0,
    ) > MAX_OUTPUT_BYTES
  ) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }

  const sources = [...sourcesByUrl.values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  for (const span of spans) span.sourceRefs.sort();
  return {
    schemaVersion: 1,
    queries,
    spans,
    sources,
    counts: {
      searchCalls,
      queryCount: queries.length,
      spanCount: spans.length,
      sourceCount: sources.length,
    },
  };
}

function isProviderGroundingRedirect(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      url.hostname === "vertexaisearch.cloud.google.com" &&
      url.pathname.startsWith("/grounding-api-redirect/")
    );
  } catch {
    return false;
  }
}

function collectProviderRedirectAnnotations(
  value: unknown,
  annotations: UnknownRecord[] = [],
): UnknownRecord[] {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectProviderRedirectAnnotations(item, annotations);
    }
    return annotations;
  }
  if (!isRecord(value)) return annotations;
  if (
    value.type === "url_citation" &&
    typeof value.url === "string" &&
    isProviderGroundingRedirect(value.url)
  ) {
    annotations.push(value);
  }
  for (const nested of Object.values(value)) {
    collectProviderRedirectAnnotations(nested, annotations);
  }
  return annotations;
}

async function resolveProviderCitationRedirects(
  response: unknown,
  fetcher: typeof globalThis.fetch,
): Promise<void> {
  const annotations = collectProviderRedirectAnnotations(response);
  const uniqueUrls = [...new Set(annotations.map(({ url }) => String(url)))];
  if (uniqueUrls.length > MAX_SOURCES) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }

  const directUrls = new Map<string, string>();
  for (const providerUrl of uniqueUrls) {
    let currentUrl = providerUrl;
    for (let redirectCount = 0; redirectCount < 3; redirectCount += 1) {
      if (!isProviderGroundingRedirect(currentUrl)) break;
      const redirectResponse = await fetcher(currentUrl, {
        method: "GET",
        redirect: "manual",
      });
      if (redirectResponse.status < 300 || redirectResponse.status >= 400) {
        throw new GroundedEvidenceError("grounded_output_invalid");
      }
      const location = redirectResponse.headers.get("location");
      if (!location) {
        throw new GroundedEvidenceError("grounded_output_invalid");
      }
      try {
        currentUrl = new URL(location, currentUrl).toString();
      } catch (error) {
        throw new GroundedEvidenceError("grounded_output_invalid", error);
      }
    }
    directUrls.set(providerUrl, normalizeGroundedSourceUrl(currentUrl));
  }

  for (const annotation of annotations) {
    const directUrl = directUrls.get(String(annotation.url));
    if (!directUrl) {
      throw new GroundedEvidenceError("grounded_output_invalid");
    }
    annotation.url = directUrl;
  }
}

export class GoogleInteractionsGroundedEvidenceCollector
  implements GroundedEvidenceCollector
{
  constructor(
    private readonly options: {
      apiKey: string;
      fetch?: typeof globalThis.fetch;
    },
  ) {}

  async collect(
    input: GroundedEvidenceCollectionInput,
  ): Promise<GroundedEvidenceBundleV1> {
    let response: unknown;
    try {
      if (!this.options.apiKey.trim()) {
        throw new GroundedEvidenceError("provider_request_failed");
      }
      const fetcher = this.options.fetch ?? globalThis.fetch;
      const providerResponse = await fetcher(GOOGLE_INTERACTIONS_ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": this.options.apiKey,
        },
        body: JSON.stringify({
          model: input.model,
          input: input.prompt,
          tools: [{ type: "google_search" }],
          store: false,
        }),
      });
      if (!providerResponse.ok) {
        throw new GroundedEvidenceError("provider_request_failed");
      }
      response = await providerResponse.json();
      await resolveProviderCitationRedirects(response, fetcher);
    } catch (error) {
      if (error instanceof GroundedEvidenceError) throw error;
      throw new GroundedEvidenceError("provider_request_failed", error);
    }
    return buildGroundedEvidenceBundle(response);
  }
}

export class InMemoryGroundedEvidenceCollector
  implements GroundedEvidenceCollector
{
  private index = 0;

  constructor(private readonly responses: unknown[]) {}

  async collect(
    _input: GroundedEvidenceCollectionInput,
  ): Promise<GroundedEvidenceBundleV1> {
    const response = this.responses[this.index++];
    if (response instanceof Error) {
      throw new GroundedEvidenceError("provider_request_failed", response);
    }
    return buildGroundedEvidenceBundle(response);
  }
}

function extractGeneratedJson(value: unknown): unknown {
  if (!isRecord(value)) return null;
  const candidates = asRecordArray(value.candidates);
  const candidate = candidates[0];
  const content =
    candidate && isRecord(candidate.content) ? candidate.content : null;
  const parts = content ? asRecordArray(content.parts) : [];
  const text = parts
    .map((part) => readString(part.text) ?? "")
    .join("")
    .trim();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

const GROUNDED_CLAIMS_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    claims: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          statement: { type: "STRING" },
          citedText: { type: "STRING" },
          spanRefs: { type: "ARRAY", items: { type: "STRING" } },
          sourceRefs: { type: "ARRAY", items: { type: "STRING" } },
          topic: { type: "STRING" },
        },
        required: [
          "id",
          "statement",
          "citedText",
          "spanRefs",
          "sourceRefs",
          "topic",
        ],
      },
    },
  },
  required: ["claims"],
} as const;

export class GoogleGroundedEvidenceTransformer
  implements GroundedEvidenceTransformer
{
  constructor(
    private readonly client: {
      models: {
        generateContent(input: UnknownRecord): Promise<unknown>;
      };
    },
  ) {}

  async transform(
    bundle: GroundedEvidenceBundleV1,
    options: { model: string; allowedTopics: GroundedClaimTopic[] },
  ): Promise<GroundedClaimV1[]> {
    let response: unknown;
    try {
      response = await this.client.models.generateContent({
        model: options.model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: [
                  "Transform only the cited spans into structured claims.",
                  "Every statement and citedText must equal the referenced span text verbatim.",
                  "Use only supplied spanRefs, sourceRefs, and allowed topics.",
                  "Do not add treatment, trial, guideline, efficacy, safety, or patient claims.",
                  `Allowed topics: ${options.allowedTopics.join(", ")}`,
                  JSON.stringify({
                    spans: bundle.spans,
                    sources: bundle.sources.map(({ id, title }) => ({
                      id,
                      title,
                    })),
                  }),
                ].join("\n"),
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: GROUNDED_CLAIMS_RESPONSE_SCHEMA,
        },
      });
    } catch (error) {
      throw new GroundedEvidenceError("structured_transform_failed", error);
    }
    const parsed = extractGeneratedJson(response);
    if (!isRecord(parsed) || !Array.isArray(parsed.claims)) {
      throw new GroundedEvidenceError("structured_transform_failed");
    }
    const claims = parsed.claims.filter(isRecord).map((claim, index) => ({
      // Claim IDs are internal references, not clinical content. Assign them
      // deterministically so provider formatting cannot invalidate an
      // otherwise exact, fully traceable claim.
      id: `claim:${index + 1}`,
      statement: claim.statement,
      citedText: claim.citedText,
      spanRefs: claim.spanRefs,
      sourceRefs: claim.sourceRefs,
      topic: claim.topic,
    }));
    if (
      claims.length !== parsed.claims.length ||
      claims.some(
        (claim) =>
          typeof claim.id !== "string" ||
          typeof claim.statement !== "string" ||
          typeof claim.citedText !== "string" ||
          !Array.isArray(claim.spanRefs) ||
          claim.spanRefs.some((item) => typeof item !== "string") ||
          !Array.isArray(claim.sourceRefs) ||
          claim.sourceRefs.some((item) => typeof item !== "string") ||
          typeof claim.topic !== "string" ||
          !options.allowedTopics.includes(claim.topic as GroundedClaimTopic),
      )
    ) {
      throw new GroundedEvidenceError("structured_transform_failed");
    }
    try {
      return validateGroundedClaims(bundle, claims as GroundedClaimV1[]);
    } catch (error) {
      if (error instanceof GroundedEvidenceError) throw error;
      throw new GroundedEvidenceError("structured_transform_failed", error);
    }
  }
}

const RESEARCH_BRIEF_CLINICAL_FIELDS = new Set([
  "ageRange",
  "alteration",
  "assayType",
  "biomarker",
  "biomarkers",
  "cancerType",
  "classification",
  "clinicalStage",
  "diagnosis",
  "disease",
  "expression",
  "fusion",
  "gene",
  "histology",
  "hormoneReceptorStatus",
  "lineOfTherapy",
  "mechanism",
  "microsatelliteStatus",
  "msi",
  "mutation",
  "oneLineSummary",
  "pathogenicity",
  "pathName",
  "pdl1",
  "platform",
  "primarySite",
  "priorTherapy",
  "proteinChange",
  "protocol",
  "result",
  "stage",
  "stageOrGrade",
  "tmb",
  "tumorMutationalBurden",
  "tumorType",
  "variant",
]);

const ALLOWLISTED_CLINICAL_TEXT_PATTERN =
  /\b(?:breast|lung|colorectal|colon|rectal|pancreatic|prostate|ovarian|endometrial|cervical|gastric|liver|hepatocellular|renal|kidney|bladder|melanoma|glioblastoma|sarcoma|leukemia|lymphoma|myeloma|adenocarcinoma|squamous cell carcinoma|stage\s+(?:[0-4]|[ivx]+)[abc]?|EGFR|ALK|ROS1|BRAF|KRAS|NRAS|HRAS|TP53|ERBB2|HER2|BRCA1|BRCA2|PALB2|PIK3CA|PTEN|MET|RET|NTRK[123]?|FGFR[1234]?|IDH[12]?|MSI-H|MSS|dMMR|pMMR|PD-L1|TMB(?:-high|-low)?|NGS|WES|IHC|FISH|PCR|pathogenic|likely pathogenic|VUS|positive|negative|stable|high|low|amplification|deletion|fusion|mutation|rearrangement|exon\s+\d+|p\.[A-Za-z0-9*]+|c\.[A-Za-z0-9_+>*-]+|[A-Z0-9]{2,10}\s+(?:amplification|deletion|fusion|mutation|rearrangement))\b/giu;

function extractAllowlistedClinicalTerms(value: string): string[] {
  return [...value.matchAll(ALLOWLISTED_CLINICAL_TEXT_PATTERN)]
    .map(([match]) => match.trim())
    .filter((term, index, terms) => terms.indexOf(term) === index)
    .slice(0, 40);
}

function parseStructuredClinicalInput(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function isSafeClinicalFact(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 200 &&
    !/[\r\n]/u.test(value) &&
    !/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(value) &&
    !/https?:\/\//iu.test(value) &&
    !/(?:\+?\d[\d ().-]{7,}\d)/u.test(value) &&
    !/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/iu.test(value) &&
    !/\b(?:MRN|patient|name|DOB|address|email|phone)\b/iu.test(value) &&
    !/\b\d{1,5}\s+[A-Za-z][A-Za-z .'-]{1,40}\s+(?:street|st|road|rd|avenue|ave|lane|ln|drive|dr)\b/iu.test(
      value,
    )
  );
}

export function buildDeidentifiedResearchBrief(value: unknown): string {
  const facts: string[] = [];
  const visit = (input: unknown, key?: string, depth = 0) => {
    if (depth > 8) return;
    if (key === "clinicalText" && typeof input === "string") {
      for (const term of extractAllowlistedClinicalTerms(input)) {
        const labelled = `clinicalTerm: ${term}`;
        if (!facts.includes(labelled)) facts.push(labelled);
      }
      return;
    }
    if (
      key &&
      RESEARCH_BRIEF_CLINICAL_FIELDS.has(key) &&
      (typeof input === "string" || typeof input === "number")
    ) {
      const fact = String(input).replace(/\s+/gu, " ").trim();
      const terms =
        typeof input === "number"
          ? [fact]
          : extractAllowlistedClinicalTerms(fact);
      for (const term of terms) {
        if (!isSafeClinicalFact(term)) continue;
        const labelled = `${key}: ${term}`;
        if (!facts.includes(labelled)) facts.push(labelled);
      }
      return;
    }
    const parsed = parseStructuredClinicalInput(input);
    if (Array.isArray(parsed)) {
      for (const item of parsed.slice(0, 100)) visit(item, key, depth + 1);
      return;
    }
    if (isRecord(parsed)) {
      for (const [childKey, childValue] of Object.entries(parsed)) {
        visit(childValue, childKey, depth + 1);
      }
      return;
    }
  };
  visit(value);
  if (facts.length === 0) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }
  return facts.slice(0, 80).join("; ").slice(0, 24_000);
}

export function validateGroundedClaims(
  bundle: GroundedEvidenceBundleV1,
  claims: GroundedClaimV1[],
): GroundedClaimV1[] {
  const spansById = new Map(bundle.spans.map((span) => [span.id, span]));
  const sourceIds = new Set(bundle.sources.map((source) => source.id));
  const claimIds = new Set<string>();

  if (claims.length === 0 || claims.length > 100) {
    throw new GroundedEvidenceError("grounded_output_invalid");
  }
  for (const claim of claims) {
    if (
      !/^claim:[a-z0-9._-]+$/u.test(claim.id) ||
      claimIds.has(claim.id) ||
      !claim.statement.trim() ||
      !claim.citedText.trim() ||
      /https?:\/\/|\[[^\]]+\]\(/iu.test(claim.statement) ||
      claim.spanRefs.length === 0 ||
      claim.sourceRefs.length === 0
    ) {
      throw new GroundedEvidenceError("grounded_output_invalid");
    }
    claimIds.add(claim.id);
    const spans = claim.spanRefs.map((id) => spansById.get(id));
    if (spans.some((span) => !span)) {
      throw new GroundedEvidenceError("grounded_output_invalid");
    }
    const exactCitedText = spans
      .map((span) => span?.text.trim())
      .filter(Boolean)
      .join(" ");
    if (
      claim.citedText.trim() !== exactCitedText ||
      claim.statement.trim() !== exactCitedText
    ) {
      throw new GroundedEvidenceError("grounded_output_invalid");
    }
    const permittedSources = new Set(
      spans.flatMap((span) => span?.sourceRefs ?? []),
    );
    if (
      claim.sourceRefs.some(
        (reference) =>
          !sourceIds.has(reference) || !permittedSources.has(reference),
      )
    ) {
      throw new GroundedEvidenceError("grounded_output_invalid");
    }
    if (
      spans.some(
        (span) =>
          !span?.sourceRefs.some((reference) =>
            claim.sourceRefs.includes(reference),
          ),
      )
    ) {
      throw new GroundedEvidenceError("grounded_output_invalid");
    }
  }
  return claims.map((claim) => ({
    ...claim,
    spanRefs: [...new Set(claim.spanRefs)],
    sourceRefs: [...new Set(claim.sourceRefs)].sort(),
  }));
}

export function renderGroundedClaimsMarkdown(
  claims: GroundedClaimV1[],
  bundle: GroundedEvidenceBundleV1,
): string {
  const orderedSourceIds = [
    ...new Set(claims.flatMap((claim) => claim.sourceRefs)),
  ];
  const numberBySourceId = new Map(
    orderedSourceIds.map((sourceId, index) => [sourceId, index + 1]),
  );
  const sourcesById = new Map(
    bundle.sources.map((source) => [source.id, source]),
  );
  const lines = claims.map((claim) => {
    const citations = claim.sourceRefs
      .map((sourceId) => numberBySourceId.get(sourceId))
      .filter((value): value is number => value !== undefined)
      .map((value) => `[${value}]`)
      .join("");
    return `- ${claim.statement.trim()} ${citations}`;
  });
  const directory = orderedSourceIds.map((sourceId, index) => {
    const source = sourcesById.get(sourceId);
    if (!source) throw new GroundedEvidenceError("grounded_output_invalid");
    return `${index + 1}. [${source.title}](${source.url})`;
  });
  return [...lines, "", "## Sources", "", ...directory].join("\n");
}
