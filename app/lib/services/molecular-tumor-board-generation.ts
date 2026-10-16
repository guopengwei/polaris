import { buildVersionedAnalysisKey } from "~/lib/analysis-report/prompt-contract";

export {
  MTB_PROMPT_VERSIONS,
  resolveMolecularTumorBoardReportVersions,
} from "~/lib/analysis-report/mtb-result";

export function isTerminalMolecularTumorBoardJobStatus(status: string) {
  return ["completed", "failed", "canceled"].includes(status);
}

export function buildMolecularTumorBoardGenerationIdentity(input: {
  promptVersion: number;
  schemaVersion: number;
  inputHash: string;
  language: string;
  audience: string;
  taskId: string;
  replacesFailedTask: boolean;
}) {
  const generationKey = buildVersionedAnalysisKey({
    engine: "molecular_tumor_board",
    promptVersion: input.promptVersion,
    schemaVersion: input.schemaVersion,
    inputHash: input.inputHash,
    language: input.language,
    audience: input.audience,
  });
  const retrySuffix = input.replacesFailedTask ? `:retry-${input.taskId}` : "";
  return {
    idempotencyKey: `${input.inputHash}${retrySuffix}`,
    generationKey: `${generationKey}${retrySuffix}`,
  };
}
