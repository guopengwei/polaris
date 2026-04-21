export type LegalDocumentSection = {
  heading: string;
  content: string[];
};

export type LegalDocument = {
  title: string;
  description: string;
  sections: LegalDocumentSection[];
};

export type LegalDocumentsContent = {
  terms: LegalDocument;
  privacy: LegalDocument;
  medical: LegalDocument;
  security: LegalDocument;
};
