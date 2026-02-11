import { AlertTriangleIcon, HelpCircleIcon, ListTodoIcon } from "lucide-react";
import { useMemo } from "react";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { useTranslations } from "~/lib/i18n/context";

type MolecularTumorBoardPatientOverviewProps = {
  summaryMarkdown: string | null;
  caseFactsMarkdown: string | null;
  keyTakeawaysMarkdown: string | null;
  variantsMarkdown: string | null;
  nextStepsMarkdown: string | null;
  uncertaintyMarkdown: string | null;
  onShowClinicalDetails?: () => void;
  onViewVariants?: () => void;
  onViewReferences?: () => void;
};

export function MolecularTumorBoardPatientOverview({
  summaryMarkdown,
  caseFactsMarkdown,
  keyTakeawaysMarkdown,
  variantsMarkdown,
  nextStepsMarkdown,
  uncertaintyMarkdown,
  onShowClinicalDetails,
  onViewVariants,
  onViewReferences,
}: MolecularTumorBoardPatientOverviewProps) {
  const t = useTranslations().dashboard.molecularTumorBoard.patientOverview;
  const variantHighlights = useMemo(
    () => (variantsMarkdown ? extractVariantHighlights(variantsMarkdown) : []),
    [variantsMarkdown],
  );

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200/70 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-900/20">
        <p className="font-medium text-sm">{t.disclaimerTitle}</p>
        <p className="mt-1 text-muted-foreground text-sm">
          {t.disclaimerDescription}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.summaryTitle}</CardTitle>
          <CardDescription>{t.summaryDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {summaryMarkdown ? (
            <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
              {summaryMarkdown}
            </Markdown>
          ) : (
            <p className="text-muted-foreground text-sm">{t.summaryEmpty}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.factsTitle}</CardTitle>
          <CardDescription>{t.factsDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {caseFactsMarkdown ? (
            <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
              {caseFactsMarkdown}
            </Markdown>
          ) : (
            <p className="text-muted-foreground text-sm">{t.factsEmpty}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.keyTakeawaysTitle}</CardTitle>
          <CardDescription>{t.keyTakeawaysDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {keyTakeawaysMarkdown ? (
            <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
              {keyTakeawaysMarkdown}
            </Markdown>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t.keyTakeawaysEmpty}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.variantsTitle}</CardTitle>
          <CardDescription>{t.variantsDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {variantHighlights.length > 0 ? (
            <ul className="space-y-2 text-sm">
              {variantHighlights.map((variant) => (
                <li key={variant} className="flex items-start gap-2">
                  <span className="mt-1 font-bold text-primary">•</span>
                  <span className="leading-relaxed">{variant}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">{t.variantsEmpty}</p>
          )}

          {onViewVariants ? (
            <Button size="sm" variant="outline" onClick={onViewVariants}>
              {t.openVariantDetails}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ListTodoIcon className="size-4" aria-hidden />
            {t.nextStepsTitle}
          </CardTitle>
          <CardDescription>{t.nextStepsDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {nextStepsMarkdown ? (
            <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
              {nextStepsMarkdown}
            </Markdown>
          ) : (
            <ul className="space-y-2 text-sm">
              {t.nextSteps.map((step) => (
                <li key={step} className="flex items-start gap-2">
                  <span className="mt-1 font-bold text-primary">•</span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ul>
          )}

          {onShowClinicalDetails ? (
            <Button variant="outline" size="sm" onClick={onShowClinicalDetails}>
              {t.openClinicalDetails}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangleIcon className="size-4" aria-hidden />
            {t.uncertaintyTitle}
          </CardTitle>
          <CardDescription>{t.uncertaintyDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {uncertaintyMarkdown ? (
            <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
              {uncertaintyMarkdown}
            </Markdown>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t.uncertaintyEmpty}
            </p>
          )}
          {onViewReferences ? (
            <Button variant="outline" size="sm" onClick={onViewReferences}>
              {t.openReferences}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <HelpCircleIcon className="size-4" aria-hidden />
            {t.questionsTitle}
          </CardTitle>
          <CardDescription>{t.questionsDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm">
            {t.questions.map((question, index) => (
              <li key={question} className="leading-relaxed">
                <span className="font-semibold">{index + 1}.</span> {question}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function normalizeCandidate(value: string) {
  const cleaned = value
    .replace(/^[*-]\s+/, "")
    .replace(/^\d+[.)]\s+/, "")
    .replace(/^[#]+\s+/, "")
    .replaceAll(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return null;
  return cleaned.length > 120 ? `${cleaned.slice(0, 117)}...` : cleaned;
}

function extractVariantHighlights(markdown: string): string[] {
  const lines = markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const headings = lines
    .map((line) => {
      const match = /^#{3,6}\s+(.+)$/.exec(line);
      if (!match) return null;
      return normalizeCandidate(match[1] ?? "");
    })
    .filter((value): value is string => Boolean(value));

  if (headings.length > 0) {
    return [...new Set(headings)].slice(0, 5);
  }

  const bullets = lines
    .map((line) => {
      if (!/^([-*]|\d+[.)])\s+/.test(line)) return null;
      return normalizeCandidate(line);
    })
    .filter((value): value is string => Boolean(value));

  if (bullets.length > 0) {
    return [...new Set(bullets)].slice(0, 5);
  }

  const variants = new Set<string>();
  const variantRegex = /\b[A-Z0-9]{2,10}\s+(?:p\.|c\.)[A-Za-z0-9_.>*+-]+/g;

  for (const line of lines) {
    const matches = line.match(variantRegex);
    if (!matches) continue;
    for (const match of matches) {
      variants.add(match);
    }
    if (variants.size >= 5) break;
  }

  return [...variants].slice(0, 5);
}
