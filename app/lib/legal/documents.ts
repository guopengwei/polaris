import type { TranslationDictionary } from "~/lib/i18n/types";

type LegalDocumentsContent = TranslationDictionary["legal"]["documents"];

export type LegalDocumentKey = keyof LegalDocumentsContent;

export type LegalDocument = LegalDocumentsContent[LegalDocumentKey];

export type LegalDocumentSection = LegalDocument["sections"][number];

export function getLegalDocuments(
  dictionary: TranslationDictionary,
): LegalDocumentsContent {
  return dictionary.legal.documents;
}

export function getLegalDocument(
  dictionary: TranslationDictionary,
  key: LegalDocumentKey,
): LegalDocument {
  return dictionary.legal.documents[key];
}
