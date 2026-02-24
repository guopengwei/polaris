import type { LegalDocument, LegalDocumentsContent } from "./legal-documents";
import type { LanguageCode } from "./types";

export type { LegalDocument, LegalDocumentsContent };

export async function loadLegalDocuments(
  language: LanguageCode,
): Promise<LegalDocumentsContent> {
  const { legalDocuments } = await import("./legal-documents");
  return legalDocuments[language] ?? legalDocuments.en;
}

export async function loadLegalDocument(
  language: LanguageCode,
  key: keyof LegalDocumentsContent,
): Promise<LegalDocument> {
  const documents = await loadLegalDocuments(language);
  return documents[key];
}
