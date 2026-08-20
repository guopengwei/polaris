import type { LegalDocument, LegalDocumentsContent } from "./legal-documents";
import { resolveLanguagePreference } from "./server";
import type { LanguageCode } from "./types";

export type { LegalDocument, LegalDocumentsContent };

type LegalDocumentsModule = {
  legalDocuments: LegalDocumentsContent;
};

const legalDocumentLoaders: Record<
  LanguageCode,
  () => Promise<LegalDocumentsModule>
> = {
  en: () => import("./legal-documents/en"),
  es: () => import("./legal-documents/es"),
  zh: () => import("./legal-documents/zh"),
  "zh-Hant": () => import("./legal-documents/zh-Hant"),
  fr: () => import("./legal-documents/fr"),
  de: () => import("./legal-documents/de"),
  ja: () => import("./legal-documents/ja"),
  ko: () => import("./legal-documents/ko"),
  id: () => import("./legal-documents/id"),
  ms: () => import("./legal-documents/ms"),
  th: () => import("./legal-documents/th"),
  vi: () => import("./legal-documents/vi"),
  ar: () => import("./legal-documents/ar"),
  sw: () => import("./legal-documents/sw"),
  lo: () => import("./legal-documents/lo"),
  my: () => import("./legal-documents/my"),
};

export async function loadLegalDocuments(
  language: LanguageCode,
): Promise<LegalDocumentsContent> {
  const effectiveLanguage = resolveLanguagePreference(
    language,
    "stored",
  ).effectiveLanguage;
  try {
    return (await legalDocumentLoaders[effectiveLanguage]()).legalDocuments;
  } catch (error) {
    if (effectiveLanguage === "en") {
      throw error;
    }

    return (await legalDocumentLoaders.en()).legalDocuments;
  }
}

export async function loadLegalDocument(
  language: LanguageCode,
  key: keyof LegalDocumentsContent,
): Promise<LegalDocument> {
  const documents = await loadLegalDocuments(language);
  return documents[key];
}
