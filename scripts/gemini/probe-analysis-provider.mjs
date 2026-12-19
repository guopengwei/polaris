// Synthetic, non-clinical requests only. Never print keys or provider bodies.

import { readFile } from "node:fs/promises";
import { DEFAULT_GEMINI_MODEL } from "../../app/lib/gemini/model.ts";

const vars = await readFile(".dev.vars", "utf8").catch(() => "");
const storedKey = vars
  .match(/^GEMINI_API_KEY\s*=\s*(.+)$/mu)?.[1]
  ?.trim()
  .replace(/^['"]|['"]$/gu, "");
const key = process.env.GEMINI_API_KEY || storedKey;
if (!key) {
  console.log(
    JSON.stringify({ probe: "unavailable", reason: "credential_missing" }),
  );
  process.exitCode = 2;
} else {
  for (const variant of ["trial", "genomics"]) {
    const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
    const started = Date.now();
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "x-goog-api-key": key,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text:
                      variant === "trial"
                        ? 'Return JSON with one field: {"probe":"ok"}.'
                        : "Return the word OK. No clinical information is provided.",
                  },
                ],
              },
            ],
            generationConfig: {
              maxOutputTokens: variant === "trial" ? 8192 : 65536,
              thinkingConfig: { thinkingLevel: "MEDIUM" },
              ...(variant === "trial"
                ? { responseMimeType: "application/json" }
                : {}),
            },
            ...(variant === "genomics"
              ? { tools: [{ googleSearch: {} }] }
              : {}),
          }),
          signal: AbortSignal.timeout(45000),
        },
      );
      const body = await response.json();
      const diagnostic = {
        variant,
        model,
        httpStatus: response.status,
        providerErrorCode: body.error?.status ?? null,
        requestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-goog-request-id"),
        retryAfter: response.headers.get("retry-after"),
        timeoutStage: null,
        elapsedMs: Date.now() - started,
        candidates: body.candidates?.length ?? 0,
      };
      console.log(JSON.stringify(diagnostic));
      if (!response.ok || !body.candidates?.length) process.exitCode = 1;
    } catch (error) {
      console.log(
        JSON.stringify({
          variant,
          model,
          httpStatus: null,
          providerErrorCode: null,
          timeoutStage:
            error?.name === "TimeoutError" ? "response" : "connection",
          elapsedMs: Date.now() - started,
        }),
      );
      process.exitCode = 1;
    }
  }
}
