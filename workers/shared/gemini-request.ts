import type { GenerateContentParameters, GoogleGenAI } from "@google/genai";

/** A non-streaming provider request must settle before the caller's execution budget expires. */
export async function generateGeminiContent(
  models: Pick<GoogleGenAI["models"], "generateContent">,
  request: GenerateContentParameters,
  budget: number | { timeoutMs: number },
) {
  const now = Date.now();
  const deadlineAt =
    typeof budget === "number" ? budget : now + budget.timeoutMs;
  const remaining = Math.ceil(deadlineAt - now);
  const timeout = new DOMException("Gemini request timed out", "TimeoutError");
  if (!Number.isFinite(remaining) || remaining <= 0) throw timeout;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(timeout);
      controller.abort(timeout);
    }, remaining);
  });
  try {
    const response = await Promise.race([
      models.generateContent({
        ...request,
        config: {
          ...request.config,
          abortSignal: controller.signal,
          httpOptions: { ...request.config?.httpOptions, timeout: remaining },
        },
      }),
      deadline,
    ]);
    if (Date.now() >= deadlineAt) throw timeout;
    return response;
  } finally {
    clearTimeout(timer);
  }
}
