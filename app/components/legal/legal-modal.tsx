import { useEffect, useState } from "react";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { useI18n } from "~/lib/i18n/context";
import {
  type LegalDocumentsContent,
  loadLegalDocuments,
} from "~/lib/i18n/legal-documents-loader";
import type {
  LegalDocumentKey,
  LegalDocumentSection,
} from "~/lib/legal/documents";
import { getLegalDocument } from "~/lib/legal/documents";

type LegalModalProps = {
  documentKey: LegalDocumentKey | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function LegalModal({
  documentKey,
  open,
  onOpenChange,
}: LegalModalProps) {
  const { language } = useI18n();
  const [documents, setDocuments] = useState<LegalDocumentsContent | null>(
    null,
  );
  const document =
    documentKey && documents ? getLegalDocument(documents, documentKey) : null;

  useEffect(() => {
    if (!open || !documentKey) {
      return;
    }
    let cancelled = false;
    loadLegalDocuments(language)
      .then((loadedDocuments) => {
        if (!cancelled) {
          setDocuments(loadedDocuments);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDocuments(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [documentKey, language, open]);

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-3xl">
        {document ? (
          <div className="flex max-h-[70svh] flex-col gap-4">
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>{document.title}</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                {document.description}
              </ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <div className="flex-1 space-y-6 overflow-y-auto pr-2 text-sm leading-relaxed">
              {document.sections.map((section: LegalDocumentSection) => (
                <section key={section.heading} className="space-y-2">
                  <h3 className="font-semibold text-base text-foreground">
                    {section.heading}
                  </h3>
                  {section.content.map((paragraph: string, index: number) => (
                    <p
                      key={`${section.heading}-p${index}`}
                      className="text-muted-foreground"
                    >
                      {paragraph}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          </div>
        ) : null}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
