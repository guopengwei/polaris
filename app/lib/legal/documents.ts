import type { LegalDocumentsContent } from "~/lib/i18n/legal-documents";

export type LegalDocumentKey = keyof LegalDocumentsContent;

export type LegalDocument = LegalDocumentsContent[LegalDocumentKey];

export type LegalDocumentSection = LegalDocument["sections"][number];

export function getLegalDocuments(
  documents: LegalDocumentsContent,
): LegalDocumentsContent {
  return documents;
}

export function getLegalDocument(
  documents: LegalDocumentsContent,
  key: LegalDocumentKey,
): LegalDocument {
  return documents[key];
}
