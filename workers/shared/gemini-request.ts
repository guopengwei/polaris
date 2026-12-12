import type { GenerateContentParameters } from "@google/genai";

type GeminiBudget = number | { timeoutMs: number };

/** A non-streaming provider request must settle before the caller's execution budget expires. */
export async function withGeminiDeadline<T>(
  budget: GeminiBudget,
  invoke: (signal: AbortSignal, remaining: number) => Promise<T>,
): Promise<T> {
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
      invoke(controller.signal, remaining),
      deadline,
    ]);
    if (Date.now() >= deadlineAt) throw timeout;
    return response;
  } finally {
    clearTimeout(timer);
  }
}

export function generateGeminiContent<T>(
  models: { generateContent(input: GenerateContentParameters): Promise<T> },
  request: GenerateContentParameters,
  budget: GeminiBudget,
) {
  return withGeminiDeadline(budget, (abortSignal, timeout) =>
    models.generateContent({
      ...request,
      config: {
        ...request.config,
        abortSignal,
        httpOptions: { ...request.config?.httpOptions, timeout },
      },
    }),
  );
}
