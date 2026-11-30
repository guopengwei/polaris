import { z } from "zod";
import { secondOpinionSchema } from "~/lib/second-opinion/contract";

// Gemini accepts the report structure. Narrative validation runs in the reader.
const { $schema: _dialect, ...providerSchema } = z.toJSONSchema(
  secondOpinionSchema,
  {
    target: "draft-7",
    override({ jsonSchema }) {
      delete jsonSchema.minLength;
    },
  },
);
export const SECOND_OPINION_RESPONSE_JSON_SCHEMA = providerSchema;
