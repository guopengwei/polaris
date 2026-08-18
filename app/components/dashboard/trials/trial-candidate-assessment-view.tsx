import type { AssessmentPresentation } from "~/lib/trial-candidate-assessment/contracts";

import { ClinicalTrialResultsExperience } from "./clinical-trial-results-experience";

export function TrialCandidateAssessmentView({
  presentation,
}: {
  presentation: AssessmentPresentation;
}) {
  return <ClinicalTrialResultsExperience presentation={presentation} />;
}
