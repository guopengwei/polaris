import { Loader2Icon, SparklesIcon } from "lucide-react";
import { useId } from "react";
import type { FetcherWithComponents } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { useTranslations } from "~/lib/i18n/context";
import type { LanguageCode } from "~/lib/i18n/types";

type DeepSearchActionResponse = {
  success: boolean;
  reportId?: string;
  error?: string;
};

type SearchFormProps = {
  fetcher: FetcherWithComponents<DeepSearchActionResponse>;
  defaultQuery?: string;
  language: LanguageCode;
};

export function DeepSearchSearchForm({
  fetcher,
  defaultQuery,
  language,
}: SearchFormProps) {
  const isSubmitting = fetcher.state !== "idle";
  const queryFieldId = useId();
  const t = useTranslations().dashboard.deepSearch;

  return (
    <fetcher.Form method="post" className="space-y-6">
      <input type="hidden" name="intent" value="start-deep-search" />
      <input type="hidden" name="language" value={language} />
      <div className="space-y-2">
        <Label htmlFor={queryFieldId} className="font-medium text-sm">
          {t.newSearch.label}
        </Label>
        <Textarea
          id={queryFieldId}
          name="userQuery"
          placeholder={t.newSearch.placeholder}
          minLength={8}
          className="min-h-[140px] resize-y"
          defaultValue={defaultQuery}
          required
          disabled={isSubmitting}
        />
        <p className="text-muted-foreground text-xs leading-relaxed">
          {t.newSearch.helper}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
        <Badge
          variant="secondary"
          className="bg-slate-100 text-slate-900 dark:bg-slate-900/40 dark:text-slate-200"
        >
          <SparklesIcon className="mr-1 size-3.5" aria-hidden />
          {t.newSearch.badges.geminiWithSearch}
        </Badge>
        <span>{t.newSearch.badges.rounds}</span>
        <span>{t.newSearch.badges.references}</span>
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={isSubmitting}
        size="lg"
      >
        {isSubmitting ? (
          <>
            <Loader2Icon
              className="mr-2 size-4 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
            {t.newSearch.buttonLoading}
          </>
        ) : (
          <>
            <SparklesIcon className="mr-2 size-4" aria-hidden />
            {t.newSearch.button}
          </>
        )}
      </Button>
    </fetcher.Form>
  );
}
