type DocumentDateInputStateOptions = {
  documentDate: string | null | undefined;
  documentDateSource: string | null | undefined;
  documentDateConfidence: string | null | undefined;
  currentValue?: string;
  hasUserEditedDocumentDate: boolean;
};

export function isLowConfidenceUploadFallbackDocumentDate({
  documentDate,
  documentDateSource,
  documentDateConfidence,
}: Pick<
  DocumentDateInputStateOptions,
  "documentDate" | "documentDateConfidence" | "documentDateSource"
>): boolean {
  return (
    documentDateSource === "upload_date" &&
    documentDateConfidence === "low" &&
    Boolean(documentDate)
  );
}

export function getInitialDocumentDateInputValue(
  options: Pick<
    DocumentDateInputStateOptions,
    "documentDate" | "documentDateConfidence" | "documentDateSource"
  >,
): string {
  if (isLowConfidenceUploadFallbackDocumentDate(options)) {
    return "";
  }

  return options.documentDate ?? "";
}

export function getDocumentDateInputState({
  currentValue,
  hasUserEditedDocumentDate,
  ...document
}: DocumentDateInputStateOptions): {
  value: string;
  name: "documentDate" | undefined;
} {
  const value = currentValue ?? getInitialDocumentDateInputValue(document);
  const shouldOmitUneditedFallback =
    isLowConfidenceUploadFallbackDocumentDate(document) &&
    !hasUserEditedDocumentDate;

  return {
    value: shouldOmitUneditedFallback ? "" : value,
    name: shouldOmitUneditedFallback ? undefined : "documentDate",
  };
}
