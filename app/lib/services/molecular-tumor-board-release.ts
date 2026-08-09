export const MOLECULAR_TUMOR_BOARD_RELEASE_FLAG =
  "MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED" as const;

export const MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_CODE =
  "molecular_tumor_board_release_not_approved" as const;

export const MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE =
  "Molecular Tumor Board is not approved for release. Use clinician-led manual review." as const;

export function isMolecularTumorBoardReleaseApproved(env: unknown): boolean {
  if (!env || typeof env !== "object") {
    return false;
  }
  return (
    (env as Record<string, unknown>)[MOLECULAR_TUMOR_BOARD_RELEASE_FLAG] ===
    "true"
  );
}

export class MolecularTumorBoardReleaseNotApprovedError extends Error {
  readonly code = MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_CODE;

  constructor() {
    super(MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE);
    this.name = "MolecularTumorBoardReleaseNotApprovedError";
  }
}

export function isMolecularTumorBoardReleaseNotApprovedError(
  error: Error,
): error is MolecularTumorBoardReleaseNotApprovedError {
  return (
    (error as Error & { code?: unknown }).code ===
    MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_CODE
  );
}

export function assertMolecularTumorBoardReleaseApproved(env: unknown): void {
  if (!isMolecularTumorBoardReleaseApproved(env)) {
    throw new MolecularTumorBoardReleaseNotApprovedError();
  }
}
