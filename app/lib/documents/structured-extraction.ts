import { GoogleGenAI } from "@google/genai";

import {
  DYNAMIC_BIOMARKER_WHITELIST,
  isTrendableBiomarker,
  normalizeBiomarkerName,
} from "~/lib/clinical/biomarkers";
import {
  formatIsoDate,
  safeParseDateOrDefault,
} from "~/lib/clinical/date-utils";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";

const MODEL_NAME = "gemini-3-pro-preview";
const MAX_CONTEXT_LENGTH = 12_000;
const ALLOWED_EVENT_TYPES = new Set([
  "diagnosis",
  "treatment",
  "test",
  "scan",
  "consultation",
  "surgery",
  "medication",
]);

export type StructuredEntitySet = {
  diagnoses: string[];
  treatments: string[];
  medications: string[];
};

export type StructuredBiomarker = {
  name: string;
  value: number;
  unit: string;
  observedAt: string;
};

export type StructuredTimelineEvent = {
  eventType: string;
  eventDate: string;
  title: string;
  description: string;
};

export type StructuredExtractionResult = {
  clinicalImplications: string | null;
  entities: StructuredEntitySet;
  biomarkers: StructuredBiomarker[];
  timelineEvents: StructuredTimelineEvent[];
};

type GeminiStructuredPayload = {
  clinicalImplications?: string | null;
  entities?: {
    diagnoses?: string[];
    treatments?: string[];
    medications?: string[];
  };
  biomarkers?: Array<{
    name?: string;
    value?: number | string;
    unit?: string;
    date?: string;
  }>;
  timelineEvents?: Array<{
    eventType?: string;
    eventDate?: string;
    title?: string;
    description?: string;
  }>;
};

type ExtractionOptions = {
  apiKey: string;
  documentTitle: string | null;
  documentText: string;
};

export async function extractStructuredInsights(
  options: ExtractionOptions,
): Promise<StructuredExtractionResult> {
  const text = options.documentText.trim();
  if (text.length === 0) {
    return emptyStructuredResult();
  }

  const prompt = buildStructuredPrompt(
    options.documentTitle,
    text.slice(0, MAX_CONTEXT_LENGTH),
  );

  const client = new GoogleGenAI({ apiKey: options.apiKey });
  const response = await client.models.generateContent({
    model: MODEL_NAME,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      temperature: 0.1,
      maxOutputTokens: 2048,
      responseMimeType: "application/json",
      thinkingConfig: {
        // @ts-expect-error - thinkingLevel is a newer Gemini API feature
        thinkingLevel: "low",
      },
    },
  });

  const rawText = getResponseText(response);

  const parsed = parseGeminiJson<GeminiStructuredPayload>(rawText);
  if (!parsed) {
    return emptyStructuredResult();
  }

  return normaliseStructuredPayload(parsed);
}

function buildStructuredPrompt(title: string | null, text: string): string {
  return `You are a clinical documentation AI assistant. Read the medical document below and return structured JSON describing ONLY what this specific document confirms.

Document Title: ${title ?? "Untitled Medical Document"}

Document Body:
${text}

Rules:
- timelineEvents MUST contain exactly one primary event summarising what this document represents (e.g., pathology report, infusion visit, scan).
- Event types must be one of: diagnosis, treatment, test, scan, consultation, surgery, medication.
- Use the document/report issue date for eventDate when available; otherwise fall back to the best explicit date mentioned.
- Biomarkers require BOTH (a) inclusion in this whitelist: ${DYNAMIC_BIOMARKER_WHITELIST.join(
    ", ",
  )} AND (b) an explicit numeric value in the document. Ignore biomarkers referenced without values or purely in historical context.
- Exclude IHC-only markers, genetic variants, and qualitative findings.
- Clinical implications should be a concise Markdown block that starts with "**Report Date:**" when a date is known, followed by 3-4 bullet points covering findings, treatments, and next steps.

Return ONLY JSON with this exact shape (no prose):
{
  "clinicalImplications": "Markdown (<=200 words) summarising key takeaways for the patient/care team.",
  "entities": {
    "diagnoses": ["confirmed diagnoses"],
    "treatments": ["specific therapies administered or planned"],
    "medications": ["active medications named in this document"]
  },
  "biomarkers": [
    {"name": "CA 19-9", "value": 45.2, "unit": "U/mL", "date": "2025-01-15"}
  ],
  "timelineEvents": [
    {
      "eventType": "scan",
      "eventDate": "2025-02-04",
      "title": "PET/CT staging scan",
      "description": "Summarise what happened in this document in one sentence."
    }
  ]
}`;
}

function normaliseStructuredPayload(
  payload: GeminiStructuredPayload,
): StructuredExtractionResult {
  const clinicalImplications =
    typeof payload.clinicalImplications === "string" &&
    payload.clinicalImplications.trim().length > 0
      ? payload.clinicalImplications.trim()
      : null;

  const entities: StructuredEntitySet = {
    diagnoses: normaliseStringArray(payload.entities?.diagnoses),
    treatments: normaliseStringArray(payload.entities?.treatments),
    medications: normaliseStringArray(payload.entities?.medications),
  };

  const biomarkers: StructuredBiomarker[] = Array.isArray(payload.biomarkers)
    ? payload.biomarkers
        .map((entry) => {
          if (!entry?.name) return null;
          const name = normalizeBiomarkerName(entry.name);
          if (!isTrendableBiomarker(name)) return null;
          const value =
            typeof entry.value === "number"
              ? entry.value
              : Number.parseFloat(entry.value ?? "");
          if (!Number.isFinite(value)) return null;
          const observedAt = formatIsoDate(
            safeParseDateOrDefault(entry.date, new Date()),
          );
          return {
            name,
            value,
            unit: (entry.unit ?? "").trim(),
            observedAt,
          };
        })
        .filter((entry): entry is StructuredBiomarker => Boolean(entry))
    : [];

  const timelineEvents: StructuredTimelineEvent[] = Array.isArray(
    payload.timelineEvents,
  )
    ? payload.timelineEvents
        .map((event) => {
          if (!event?.title) return null;
          const eventType = (event.eventType ?? "").toLowerCase();
          if (!ALLOWED_EVENT_TYPES.has(eventType)) {
            return null;
          }
          const eventDate = formatIsoDate(
            safeParseDateOrDefault(event.eventDate, new Date()),
          );
          return {
            eventType,
            eventDate,
            title: event.title.trim() || "Medical Event",
            description: (event.description ?? "").trim(),
          };
        })
        .filter((event): event is StructuredTimelineEvent => Boolean(event))
    : [];

  return {
    clinicalImplications,
    entities,
    biomarkers,
    timelineEvents,
  };
}

function normaliseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((entry) =>
      typeof entry === "string" ? entry.trim() : String(entry ?? "").trim(),
    )
    .filter((entry) => entry.length > 0);
}

function emptyStructuredResult(): StructuredExtractionResult {
  return {
    clinicalImplications: null,
    entities: { diagnoses: [], treatments: [], medications: [] },
    biomarkers: [],
    timelineEvents: [],
  };
}
