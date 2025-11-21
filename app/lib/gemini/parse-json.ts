/**
 * Attempts to extract well-formed JSON payloads from Gemini responses.
 * Gemini frequently wraps JSON in code fences or helper envelopes; this helper
 * normalises those responses so downstream parsers receive predictable output.
 */
export function parseGeminiJson<T>(
  rawText: string | null | undefined,
): T | null {
  if (!rawText) {
    return null;
  }

  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const sanitised = replaceSmartQuotes(trimmed).trim();
  const variants = [trimmed];
  if (sanitised.length > 0 && sanitised !== trimmed) {
    variants.push(sanitised);
  }

  for (const variant of variants) {
    const parsed = extractStructuredPayload<T>(variant);
    if (parsed !== null) {
      return parsed;
    }
  }

  return null;
}

function extractStructuredPayload<T>(input: string): T | null {
  const codeFenceMatch = input.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (codeFenceMatch) {
    const candidate = attemptParse<unknown>(codeFenceMatch[1]?.trim());
    const normalised = normaliseParsedValue<T>(candidate);
    if (normalised !== null) {
      return normalised;
    }
  }

  const balanced = findBalancedJsonBlock(input);
  if (balanced) {
    const candidate = attemptParse<unknown>(balanced.trim());
    const normalised = normaliseParsedValue<T>(candidate);
    if (normalised !== null) {
      return normalised;
    }
  }

  const direct = attemptParse<unknown>(input);
  return normaliseParsedValue<T>(direct);
}

function attemptParse<T>(candidate: string | null | undefined): T | null {
  if (!candidate) {
    return null;
  }

  try {
    // First, try to parse the original string. This is the fastest path.
    return JSON.parse(candidate) as T;
  } catch (_e) {
    // If parsing fails, attempt to clean up common LLM-induced errors.
    try {
      const cleaned = candidate
        // Remove trailing commas from objects and arrays.
        .replace(/,(\s*[}\]])/g, "$1")
        // Remove single-line comments. Be careful not to strip protocol parts of URLs.
        .replace(/(?<!:)\/\/.*$/gm, "")
        // Remove multi-line comments.
        .replace(/\/\*[\s\S]*?\*\//g, "");

      return JSON.parse(cleaned) as T;
    } catch (_e2) {
      // If even the cleaned version fails, we give up.
      return null;
    }
  }
}

function normaliseParsedValue<T>(value: unknown): T | null {
  if (value == null) {
    return null;
  }

  if (typeof value === "string") {
    const reparsed = attemptParse<unknown>(value.trim());
    return normaliseParsedValue<T>(reparsed ?? value);
  }

  if (Array.isArray(value)) {
    return value as T;
  }

  if (typeof value === "object") {
    const candidate = value as Record<string, unknown>;
    const singleKey =
      Object.keys(candidate).length === 1
        ? Object.keys(candidate)[0]
        : undefined;

    if (
      singleKey &&
      ["json", "data", "output", "result", "response"].includes(singleKey)
    ) {
      return normaliseParsedValue<T>(candidate[singleKey]);
    }

    if (typeof candidate.json === "string") {
      const nested = attemptParse<unknown>(candidate.json);
      const normalised = normaliseParsedValue<T>(nested);
      if (normalised !== null) {
        return normalised;
      }
    }

    if (typeof candidate.output === "string") {
      const nested = attemptParse<unknown>(candidate.output);
      const normalised = normaliseParsedValue<T>(nested);
      if (normalised !== null) {
        return normalised;
      }
    }

    if (typeof candidate.result === "string") {
      const nested = attemptParse<unknown>(candidate.result);
      const normalised = normaliseParsedValue<T>(nested);
      if (normalised !== null) {
        return normalised;
      }
    }

    if (typeof candidate.response === "string") {
      const nested = attemptParse<unknown>(candidate.response);
      const normalised = normaliseParsedValue<T>(nested);
      if (normalised !== null) {
        return normalised;
      }
    }

    return candidate as T;
  }

  return value as T;
}

function replaceSmartQuotes(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, " ");
}

function findBalancedJsonBlock(input: string): string | null {
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (char === "{" || char === "[") {
      const block = extractBalancedFromIndex(input, i, char as "{" | "[");
      if (block) {
        return block;
      }
    }
  }
  return null;
}

function extractBalancedFromIndex(
  input: string,
  startIndex: number,
  openingChar: "{" | "[",
): string | null {
  const closingChar = openingChar === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let isEscaped = false;

  for (let i = startIndex; i < input.length; i += 1) {
    const char = input[i];

    if (isEscaped) {
      isEscaped = false;
      continue;
    }

    if (char === "\\") {
      isEscaped = true;
      continue;
    }

    if (char === '"' && !isEscaped) {
      inString = !inString;
    }

    if (inString) {
      continue;
    }

    if (char === openingChar) {
      depth += 1;
    } else if (char === closingChar) {
      depth -= 1;
      if (depth === 0) {
        return input.slice(startIndex, i + 1);
      }
    }
  }

  return null;
}
