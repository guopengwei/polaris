export type MolecularTumorBoardSourceRole = "pathology" | "genomics";

export type MolecularTumorBoardSourceRoleMatch = "metadata" | "content" | null;

export type MolecularTumorBoardSourceClassification = Record<
  MolecularTumorBoardSourceRole,
  MolecularTumorBoardSourceRoleMatch
>;

const PATHOLOGY_PATTERN =
  /\b(?:patholog(?:y|ical)|histopatholog\w*|histolog\w*|surgical pathology|cytolog\w*|biopsy|resection|carcinoma|adenocarcinoma|tumou?r grade|immunohistochem\w*|ihc)\b/iu;

const GENOMICS_PATTERN =
  /\b(?:genetics?|genomics?|mutations?|molecular|sequenc\w*|ngs|next generation|panel|variant|fusion|copy number|circulating tumor dna|ctdna|foundation|guardant|tempus|caris|signatera)\b/iu;

function normalize(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function classifyRole(
  metadata: string,
  content: string,
  pattern: RegExp,
): MolecularTumorBoardSourceRoleMatch {
  if (pattern.test(metadata)) return "metadata";
  if (pattern.test(content)) return "content";
  return null;
}

export function classifyMolecularTumorBoardSource(input: {
  title: string | null | undefined;
  documentType: string | null | undefined;
  extractedText: string | null | undefined;
}): MolecularTumorBoardSourceClassification {
  const metadata = normalize(
    `${input.title ?? ""}\n${input.documentType ?? ""}`,
  );
  // Insight summaries contain this template heading even when no molecular
  // assay exists. Actual assay/result text below it must establish the role.
  const content = normalize(input.extractedText).replace(
    /^\s*#{1,6}\s+biomarkers\s+and\s+mutation\s+profiling\s*$/gimu,
    "",
  );

  return {
    pathology: classifyRole(metadata, content, PATHOLOGY_PATTERN),
    genomics: classifyRole(metadata, content, GENOMICS_PATTERN),
  };
}
