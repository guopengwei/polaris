import {
  type PrimaryConditionTieResolver,
  primaryConditionTieRequestSchema,
  primaryConditionTieResponseSchema,
} from "~/lib/clinical/primary-condition";

const CONDITION_TIE_ROUTE =
  "https://polaris-ai.internal/v1/clinical/primary-condition/resolve-tie";

export function createAiPrimaryConditionTieResolver(
  env: Env,
): PrimaryConditionTieResolver {
  return async (input) => {
    const apiToken = env.API_AUTH_TOKEN;
    if (!apiToken) {
      console.error("Primary condition tie resolution auth is unavailable");
      return null;
    }
    const payload = primaryConditionTieRequestSchema.parse({
      candidates: input.candidates.map((candidate) => ({
        label: candidate.label,
      })),
      patientSummary: input.patientSummary,
      language: input.language,
    });

    try {
      const response = await env.AI_SERVICE.fetch(CONDITION_TIE_ROUTE, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiToken,
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        console.error("Primary condition tie resolution failed", {
          status: response.status,
          candidateCount: payload.candidates.length,
        });
        return null;
      }

      const parsed = primaryConditionTieResponseSchema.safeParse(
        await response.json(),
      );
      if (!parsed.success) {
        console.error("Primary condition tie resolution was invalid", {
          candidateCount: payload.candidates.length,
        });
        return null;
      }
      return parsed.data;
    } catch (error) {
      console.error("Primary condition tie resolution was unavailable", {
        candidateCount: payload.candidates.length,
        error: error instanceof Error ? error.message : "unknown_error",
      });
      return null;
    }
  };
}
