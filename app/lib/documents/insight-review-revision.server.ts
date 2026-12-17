import { sql } from "drizzle-orm";
import { documentInsights } from "~/lib/database/schema";

// Publications can replace the contents of one job within the same timestamp
// second. Include the displayed evidence and publication metadata for legacy rows.
export const documentInsightReviewSource = sql<string>`json_array(
  ${documentInsights.jobId}, ${documentInsights.updatedAt}, ${documentInsights.artifactMetadata},
  ${documentInsights.summary}, ${documentInsights.clinicalImplications}, ${documentInsights.highlights},
  ${documentInsights.extractionMethod}, ${documentInsights.extractionMetadata}, ${documentInsights.insightMetadata}
)`;
