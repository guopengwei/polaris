import {
  Activity,
  AlertCircleIcon,
  ChevronDownIcon,
  ClipboardIcon,
  Dna,
  DownloadIcon,
  FileTextIcon,
  Loader2Icon,
  MapPin,
  Search,
  Settings2,
  SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import type { useFetcher } from "react-router";
import { formatTemplate } from "~/components/dashboard/trials/trials-route-utils";
import type { TrialsTranslations } from "~/components/dashboard/trials/use-trials-translations";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Markdown } from "~/components/ui/markdown";
import { Progress } from "~/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { Textarea } from "~/components/ui/textarea";
import type { TrialMatch } from "~/lib/services/clinical-trials.server";
import {
  extractCountryFromLocation,
  formatTrialPhaseLabel,
  normalizeTrialPhase,
} from "~/lib/services/trial-matching/view-utils";
import type { TrialMatchingJobSummary } from "~/lib/services/trial-matching.worker.server";
import type { TrialFilters } from "~/lib/services/trials-page.server";

type ButtonCopy = TrialsTranslations["matching"]["buttons"];

export function TrialEligibilityNotice({
  t,
  className,
}: {
  t: TrialsTranslations;
  className?: string;
}) {
  return (
    <Alert
      variant="warning"
      role="note"
      className={cn("border-amber-300/70 bg-amber-50/60", className)}
    >
      <AlertCircleIcon className="size-4" aria-hidden />
      <AlertTitle>{t.eligibility.infoTitle}</AlertTitle>
      <AlertDescription className="text-muted-foreground">
        {t.eligibility.infoDescription}
      </AlertDescription>
    </Alert>
  );
}

export function TrialsHero({
  t,
  job,
  pageDescription,
  jobDescription,
  jobStatusLabel,
  jobMatchesDescription,
  jobTiming,
  updatedLabelTemplate,
  showJobProgress,
  jobProgress,
  progressMessage,
  matchingButtonDisabled,
  isJobRunning,
  isMatchSubmitting,
  buttonCopy,
  showAdvanced,
  onToggleAdvanced,
  language,
  matchFetcher,
  hideFormOnMobile,
}: {
  t: TrialsTranslations;
  job: TrialMatchingJobSummary | null;
  pageDescription: string;
  jobDescription: string;
  jobStatusLabel: string;
  jobMatchesDescription: string;
  jobTiming: string | null;
  updatedLabelTemplate: string;
  showJobProgress: boolean;
  jobProgress: number | null;
  progressMessage: string | null;
  matchingButtonDisabled: boolean;
  isJobRunning: boolean;
  isMatchSubmitting: boolean;
  buttonCopy: ButtonCopy;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
  language: string;
  matchFetcher: ReturnType<typeof useFetcher>;
  hideFormOnMobile?: boolean;
}) {
  const [therapyFocusValue, setTherapyFocusValue] = useState<string>("auto");
  const [strictLocation, setStrictLocation] = useState<boolean>(false);
  const advancedT = t.matching.advancedSearch;
  return (
    <Card className="overflow-hidden border border-border/60 bg-muted/20 shadow-sm dark:bg-muted/10">
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="hidden items-center gap-2 rounded-full bg-background px-3 py-1 font-semibold text-foreground text-xs shadow-sm ring-1 ring-border/60 md:inline-flex dark:bg-background/40">
            <SparklesIcon className="h-4 w-4" />
            {t.matching.title}
          </div>
          <PageHeader
            size="lg"
            title={t.pageTitle}
            description={pageDescription}
            actions={
              <Badge variant="outline" className="text-xs capitalize">
                {jobStatusLabel}
              </Badge>
            }
            className="sm:flex-col lg:flex-row"
            titleClassName="text-2xl leading-none sm:text-3xl"
            descriptionClassName="max-w-3xl text-base text-muted-foreground leading-relaxed"
            actionsClassName="self-start lg:self-auto"
          />
          <p className="text-muted-foreground text-sm">{jobDescription}</p>
          <TrialEligibilityNotice t={t} />
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4 rounded-xl border border-border/60 bg-background p-5 shadow-sm dark:bg-background/40">
          <div className="text-muted-foreground text-sm">
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {jobMatchesDescription}
            </p>
            {jobTiming && !showJobProgress ? (
              <p className="text-xs">
                {formatTemplate(updatedLabelTemplate, {
                  time: jobTiming,
                })}
              </p>
            ) : null}
            {showJobProgress && jobProgress !== null && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-muted-foreground text-xs">
                    {progressMessage ?? t.matching.progressLabel}
                  </p>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {jobProgress}%
                  </p>
                </div>
                <Progress
                  value={jobProgress}
                  className="h-2"
                  aria-label={t.matching.progressLabel}
                  aria-valuenow={jobProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            )}
          </div>
        </div>

        <div
          className={cn(
            "space-y-4 rounded-xl border border-border/60 bg-background p-4 shadow-sm sm:p-5 lg:min-w-[400px] dark:bg-background/40",
            hideFormOnMobile && "hidden md:block",
          )}
        >
          <div className="flex flex-col gap-4">
            <matchFetcher.Form method="post" className="w-full space-y-4">
              <input
                type="hidden"
                name="_intent"
                value="start-trial-matching"
              />
              <input type="hidden" name="language" value={language} />

              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={onToggleAdvanced}
                  className="h-8 gap-1.5 px-3 font-medium text-indigo-700 text-xs hover:bg-indigo-50 hover:text-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                >
                  <Settings2 className="size-3.5" />
                  {showAdvanced
                    ? advancedT.toggleSimple
                    : advancedT.toggleAdvanced}
                </Button>
              </div>

              {showAdvanced && (
                <div className="fade-in slide-in-from-top-2 animate-in space-y-4 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                  <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-100">
                    <Settings2 className="size-4" />
                    <p className="font-semibold text-sm">{advancedT.title}</p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="overrideCondition"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Activity className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.conditionLabel}
                      </Label>
                      <Input
                        id="overrideCondition"
                        name="overrideCondition"
                        placeholder={advancedT.fields.conditionPlaceholder}
                        className="h-9 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="overrideLocation"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <MapPin className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.locationLabel}
                      </Label>
                      <Input
                        id="overrideLocation"
                        name="overrideLocation"
                        placeholder={advancedT.fields.locationPlaceholder}
                        className="h-9 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideBiomarkers"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Dna className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.biomarkersLabel}
                      </Label>
                      <Textarea
                        id="overrideBiomarkers"
                        name="overrideBiomarkers"
                        placeholder={advancedT.fields.biomarkersPlaceholder}
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        {advancedT.fields.commaSeparatedHint}
                      </p>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideMutations"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Dna className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.mutationsLabel}
                      </Label>
                      <Textarea
                        id="overrideMutations"
                        name="overrideMutations"
                        placeholder={advancedT.fields.mutationsPlaceholder}
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        {advancedT.fields.commaSeparatedHint}
                      </p>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideKeywords"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Search className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.keywordsLabel}
                      </Label>
                      <Textarea
                        id="overrideKeywords"
                        name="overrideKeywords"
                        placeholder={advancedT.fields.keywordsPlaceholder}
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="therapyFocus" className="text-xs">
                        {advancedT.therapyFocus.label}
                      </Label>
                      <Select
                        value={therapyFocusValue}
                        onValueChange={setTherapyFocusValue}
                      >
                        <SelectTrigger
                          id="therapyFocus"
                          className="h-9 w-[180px] bg-white dark:bg-slate-950"
                        >
                          <SelectValue
                            placeholder={advancedT.therapyFocus.placeholder}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="auto">
                            {advancedT.therapyFocus.autoRecommended}
                          </SelectItem>
                          <SelectItem value="targeted">
                            {advancedT.therapyFocus.targeted}
                          </SelectItem>
                          <SelectItem value="immunotherapy">
                            {advancedT.therapyFocus.immunotherapy}
                          </SelectItem>
                          <SelectItem value="cell">
                            {advancedT.therapyFocus.cell}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <input
                        type="hidden"
                        name="therapyFocus"
                        value={therapyFocusValue}
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-6">
                      <Checkbox
                        id="strictLocation"
                        checked={strictLocation}
                        onCheckedChange={(value) =>
                          setStrictLocation(Boolean(value))
                        }
                        aria-label={advancedT.strictLocation.ariaLabel}
                      />
                      <input
                        type="hidden"
                        name="strictLocation"
                        value={strictLocation ? "on" : ""}
                      />
                      <Label
                        htmlFor="strictLocation"
                        className="cursor-pointer font-medium text-sm"
                      >
                        {advancedT.strictLocation.label}
                      </Label>
                    </div>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={matchingButtonDisabled}
                aria-busy={isMatchSubmitting}
                className="h-10 w-full shadow-sm sm:h-9"
              >
                {isJobRunning
                  ? buttonCopy.running
                  : job
                    ? buttonCopy.rerun
                    : buttonCopy.start}
              </Button>
            </matchFetcher.Form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function TrialsFilterBar({
  filters,
  activeFilters,
  onFilterChange,
  selectedCount,
  filteredCount,
  onCopySelected,
  onExportCsv,
  onExportPdf,
  isCopying,
  t,
}: {
  filters: TrialFilters;
  activeFilters: { country: string; decision: string; phase: string };
  onFilterChange: (
    update: Partial<{
      country: string;
      decision: string;
      phase: string;
    }>,
  ) => void;
  selectedCount: number;
  filteredCount: number;
  onCopySelected: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  isCopying: boolean;
  t: TrialsTranslations;
}) {
  const allLabel = t.filterBar.all;
  const exportLabel = t.filterBar.exportSelected.replace(
    "{count}",
    String(selectedCount),
  );
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border/60 bg-muted/20 p-4 sm:flex-row sm:items-center">
      {/* Trial count indicator */}
      <p className="font-medium text-sm">
        {t.filterBar.showingTemplate.replace("{count}", String(filteredCount))}
      </p>

      <Separator orientation="vertical" className="hidden h-6 sm:block" />

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        {/* Country Select - Full width on mobile, auto on desktop */}
        <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1 sm:flex-row sm:items-center sm:gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t.filterBar.country}
          </Label>
          <Select
            value={activeFilters.country}
            onValueChange={(v) => onFilterChange({ country: v })}
          >
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder={allLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allLabel}</SelectItem>
              {filters.countries.map((country) => (
                <SelectItem key={country} value={country}>
                  {country}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Decision Select - Half width on mobile */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t.filterBar.decision}
          </Label>
          <Select
            value={activeFilters.decision}
            onValueChange={(v) => onFilterChange({ decision: v })}
          >
            <SelectTrigger className="w-full sm:w-[140px]">
              <SelectValue placeholder={allLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allLabel}</SelectItem>
              {filters.decisions.map((decision) => (
                <SelectItem key={decision} value={decision}>
                  {decision}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Phase Select - Half width on mobile */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t.filterBar.phase}
          </Label>
          <Select
            value={activeFilters.phase}
            onValueChange={(v) => onFilterChange({ phase: v })}
          >
            <SelectTrigger className="w-full sm:w-[130px]">
              <SelectValue placeholder={allLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allLabel}</SelectItem>
              {filters.phases.map((phase) => (
                <SelectItem key={phase} value={phase}>
                  {formatTrialPhaseLabel(phase, t.filters.card.phasePrefix)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex-1" />

      <div className="flex w-full items-center gap-2 sm:w-auto">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={selectedCount === 0}
              className="flex-1 gap-2 sm:flex-none"
              aria-label={exportLabel}
            >
              <DownloadIcon className="size-4" aria-hidden />
              <span className="sm:hidden lg:inline">{exportLabel}</span>
              <ChevronDownIcon className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[12rem]">
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                onExportCsv();
              }}
            >
              <DownloadIcon className="size-4" aria-hidden />
              {t.filterBar.exportCsv}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                onExportPdf();
              }}
            >
              <FileTextIcon className="size-4" aria-hidden />
              {t.filterBar.exportPdf}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Copy Selected Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onCopySelected}
          disabled={selectedCount === 0 || isCopying}
          className="flex-1 gap-2 sm:flex-none"
        >
          <ClipboardIcon className="size-4" aria-hidden />
          {isCopying
            ? t.share.actions.preparing
            : t.filterBar.copySelected.replace(
                "{count}",
                String(selectedCount),
              )}
        </Button>
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function TrialCard({
  trial,
  isSelected,
  onToggle,
  onViewDetails,
  onAssess,
  isAssessing,
  isJobRunning,
  t,
}: {
  trial: TrialMatch;
  isSelected: boolean;
  onToggle: () => void;
  onViewDetails: () => void;
  onAssess: () => void;
  isAssessing: boolean;
  isJobRunning: boolean;
  t: TrialsTranslations;
}) {
  const needsAssessment = trial.needsAssessment;
  const normalizedPhase = trial.phase ? normalizeTrialPhase(trial.phase) : null;
  const phaseLabel = normalizedPhase
    ? formatTrialPhaseLabel(normalizedPhase, t.filters.card.phasePrefix)
    : null;

  return (
    <Card
      mobilePresentation="card"
      className={cn(
        "group relative flex flex-col overflow-hidden transition hover:border-primary/50 hover:shadow-md",
        isSelected && "border-primary ring-1 ring-primary/20",
      )}
    >
      <div className="absolute top-3 left-3 z-20">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggle()}
          aria-label={formatTemplate(t.card.selectAria, {
            title: trial.title,
          })}
          className="border-muted-foreground/40 bg-white transition-colors data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:bg-slate-950"
        />
      </div>

      <button
        onClick={onViewDetails}
        type="button"
        className="flex flex-1 cursor-pointer flex-col bg-transparent text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <CardHeader className="space-y-2 pt-4 pb-3 pl-12">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <Badge
                variant="secondary"
                className="h-5 px-1.5 font-medium text-[10px]"
              >
                {t.detailModal.labels.decision}: {trial.decision}
              </Badge>
              <Badge
                variant="outline"
                className="h-5 gap-1 border-slate-300 bg-slate-50 px-1.5 font-medium text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300"
              >
                <SparklesIcon className="size-2.5" aria-hidden />
                {t.eligibility.labels.score} {Math.round(trial.rankingScore)}
                /100
              </Badge>
              {isJobRunning && needsAssessment && (
                <Badge variant="outline" className="h-5 gap-1 text-[10px]">
                  <Loader2Icon
                    className="size-2.5 animate-spin motion-reduce:animate-none"
                    aria-hidden
                  />
                  {t.matching.progressLabel}
                </Badge>
              )}
            </div>
            <CardTitle className="line-clamp-2 font-semibold text-base text-foreground leading-tight tracking-tight transition-colors group-hover:text-primary">
              {trial.title}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs">
              <span className="font-medium font-mono text-slate-500 dark:text-slate-400">
                {trial.nctId}
              </span>
              {phaseLabel && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span>{phaseLabel}</span>
                </>
              )}
              {trial.location && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" />
                    {extractCountryFromLocation(trial.location) ||
                      trial.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </CardHeader>

        <Separator className="opacity-50" />

        <CardContent className="flex flex-1 flex-col gap-4 p-4">
          {trial.rationale && (
            <div className="rounded-md bg-muted/50 p-3 text-muted-foreground text-sm leading-relaxed">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-foreground text-xs">
                <ClipboardIcon className="size-3.5 opacity-70" />
                {t.card.analysis}
              </div>
              <Markdown className="[&>*]:overflow-wrap-anywhere">
                {trial.rationale}
              </Markdown>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-lg border border-amber-200/80 bg-amber-50/50 p-3 sm:col-span-2 dark:border-amber-900/70 dark:bg-amber-950/20">
              <p className="flex items-center gap-1.5 font-semibold text-amber-700 text-xs dark:text-amber-400">
                <AlertCircleIcon className="size-3.5" aria-hidden />
                {t.eligibility.labels.nextSteps}
              </p>
              {trial.missingInformation.length > 0 ? (
                <ul className="space-y-1.5">
                  {trial.missingInformation.slice(0, 3).map((info) => (
                    <li
                      key={info}
                      className="flex items-start gap-2 text-muted-foreground text-xs"
                    >
                      <AlertCircleIcon
                        className="mt-0.5 size-3 shrink-0 text-amber-500"
                        aria-hidden
                      />
                      <span className="line-clamp-2">{info}</span>
                    </li>
                  ))}
                  {trial.missingInformation.length > 3 && (
                    <li className="pl-5 font-medium text-muted-foreground text-xs">
                      {t.card.moreTemplate.replace(
                        "{count}",
                        String(trial.missingInformation.length - 3),
                      )}
                    </li>
                  )}
                </ul>
              ) : (
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {t.eligibility.labels.nothingOutstanding}
                </p>
              )}
            </div>

            {trial.matchedCriteria.length > 0 && (
              <div className="space-y-2 sm:col-span-2">
                <p className="flex items-center gap-1.5 font-semibold text-foreground text-xs">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-sky-500"
                    aria-hidden
                  />
                  {t.eligibility.labels.matchedCriteria}
                </p>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {trial.matchedCriteria.slice(0, 4).map((criterion) => (
                    <li
                      key={criterion}
                      className="flex items-start gap-2 text-muted-foreground text-xs"
                    >
                      <span
                        className="mt-1.5 size-1 shrink-0 rounded-full bg-slate-400"
                        aria-hidden
                      />
                      <span className="line-clamp-2">{criterion}</span>
                    </li>
                  ))}
                  {trial.matchedCriteria.length > 4 && (
                    <li className="pl-3 font-medium text-muted-foreground text-xs">
                      {t.card.moreTemplate.replace(
                        "{count}",
                        String(trial.matchedCriteria.length - 4),
                      )}
                    </li>
                  )}
                </ul>
              </div>
            )}

            {trial.criteriaAssessments.length > 0 && (
              <div className="space-y-2 sm:col-span-2">
                <p className="font-semibold text-foreground text-xs">
                  {t.detailModal.sections.eligibility}
                </p>
                <ul className="space-y-1.5">
                  {trial.criteriaAssessments.map((assessment) => (
                    <li
                      key={`${assessment.criterion}:${assessment.result}`}
                      className="rounded-md border border-border/60 p-2 text-xs"
                    >
                      <span className="font-medium">
                        {assessment.result === "met"
                          ? t.detailModal.labels.criteriaMet
                          : assessment.result === "not_met"
                            ? t.detailModal.labels.criteriaNotMet
                            : t.detailModal.labels.criteriaUnclear}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {assessment.criterion}
                      </span>
                      {assessment.missingInformation.length > 0 && (
                        <p className="mt-1 text-amber-700 dark:text-amber-300">
                          {assessment.missingInformation.join("; ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {trial.scoreBreakdown.length > 0 && (
              <div className="space-y-2 sm:col-span-2">
                <p className="font-semibold text-foreground text-xs">
                  {t.detailModal.labels.scoreBreakdown}
                </p>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {trial.scoreBreakdown.map((factor) => (
                    <li
                      key={factor.factor}
                      className="flex justify-between gap-3 rounded-md bg-muted/40 px-2 py-1.5 text-xs"
                    >
                      <span>{factor.factor}</span>
                      <span className="font-medium tabular-nums">
                        {factor.score}/100
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {trial.registryUpdatedAt && (
              <p className="text-muted-foreground text-xs sm:col-span-2">
                {t.detailModal.labels.registryUpdated.replace(
                  "{date}",
                  new Date(trial.registryUpdatedAt).toLocaleDateString(),
                )}
              </p>
            )}
          </div>
        </CardContent>
      </button>

      {needsAssessment && (
        <div className="mt-auto border-t bg-muted/20 p-3">
          <Button
            variant="default"
            size="sm"
            disabled={isAssessing}
            onClick={(e) => {
              e.stopPropagation();
              onAssess();
            }}
            className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            {isAssessing ? (
              <Loader2Icon
                className="size-3.5 animate-spin motion-reduce:animate-none"
                aria-hidden
              />
            ) : (
              <SparklesIcon className="size-3.5" aria-hidden />
            )}
            {isAssessing ? t.card.assessing : t.card.assessNow}
          </Button>
        </div>
      )}
    </Card>
  );
}

function TrialCardsGrid({
  trials,
  selectedTrialIds,
  onToggleTrial,
  onViewDetails,
  onAssessTrial,
  assessingTrialId,
  isJobRunning,
  t,
}: {
  trials: TrialMatch[];
  selectedTrialIds: Set<string>;
  onToggleTrial: (id: string) => void;
  onViewDetails: (trial: TrialMatch) => void;
  onAssessTrial: (trial: TrialMatch) => void;
  assessingTrialId: string | null;
  isJobRunning: boolean;
  t: TrialsTranslations;
}) {
  if (trials.length === 0) {
    return (
      <div className="rounded-lg border border-border/60 border-dashed p-8 text-center text-muted-foreground">
        {t.filters.empty}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {trials.map((trial) => (
        <TrialCard
          key={trial.id}
          trial={trial}
          isSelected={selectedTrialIds.has(trial.id)}
          onToggle={() => onToggleTrial(trial.id)}
          onViewDetails={() => onViewDetails(trial)}
          onAssess={() => onAssessTrial(trial)}
          isAssessing={assessingTrialId === trial.id}
          isJobRunning={isJobRunning}
          t={t}
        />
      ))}
    </div>
  );
}

export function TrialsGroupedGrid({
  groupedTrials,
  selectedTrialIds,
  onToggleTrial,
  onViewDetails,
  onAssessTrial,
  assessingTrialId,
  isJobRunning,
  t,
}: {
  groupedTrials: Record<
    "targeted" | "immunotherapy" | "cell" | "other",
    TrialMatch[]
  >;
  selectedTrialIds: Set<string>;
  onToggleTrial: (id: string) => void;
  onViewDetails: (trial: TrialMatch) => void;
  onAssessTrial: (trial: TrialMatch) => void;
  assessingTrialId: string | null;
  isJobRunning: boolean;
  t: TrialsTranslations;
}) {
  type TrialGroupKey = keyof typeof groupedTrials;
  const initialVisiblePerGroup = 6;
  const revealStep = 6;

  const [visibleCounts, setVisibleCounts] = useState<
    Record<TrialGroupKey, number>
  >({
    targeted: initialVisiblePerGroup,
    immunotherapy: initialVisiblePerGroup,
    cell: initialVisiblePerGroup,
    other: initialVisiblePerGroup,
  });

  const groups = [
    {
      key: "targeted",
      label: t.grouping.targeted,
    },
    {
      key: "immunotherapy",
      label: t.grouping.immunotherapy,
    },
    { key: "cell", label: t.grouping.cell },
    { key: "other", label: t.grouping.other },
  ] as const;

  const hasTrials = groups.some(
    (group) => groupedTrials[group.key]?.length > 0,
  );
  if (!hasTrials) {
    return (
      <TrialCardsGrid
        trials={[]}
        selectedTrialIds={selectedTrialIds}
        onToggleTrial={onToggleTrial}
        onViewDetails={onViewDetails}
        onAssessTrial={onAssessTrial}
        assessingTrialId={assessingTrialId}
        isJobRunning={isJobRunning}
        t={t}
      />
    );
  }

  return (
    <div className="space-y-8">
      {groups.map((group) => {
        const bucket = groupedTrials[group.key];
        if (!bucket || bucket.length === 0) return null;

        const configuredVisible =
          visibleCounts[group.key] ?? initialVisiblePerGroup;
        const visibleCount = Math.max(
          0,
          Math.min(bucket.length, configuredVisible),
        );
        const remainingCount = bucket.length - visibleCount;
        const visibleTrials =
          remainingCount > 0 ? bucket.slice(0, visibleCount) : bucket;

        return (
          <section key={group.key} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-lg">{group.label}</h3>
              <Badge variant="outline" className="text-xs">
                {formatTemplate(t.grouping.trialCount, {
                  count: String(bucket.length),
                }).replace("{s}", bucket.length === 1 ? "" : "s")}
              </Badge>
            </div>
            <TrialCardsGrid
              trials={visibleTrials}
              selectedTrialIds={selectedTrialIds}
              onToggleTrial={onToggleTrial}
              onViewDetails={onViewDetails}
              onAssessTrial={onAssessTrial}
              assessingTrialId={assessingTrialId}
              isJobRunning={isJobRunning}
              t={t}
            />
            {remainingCount > 0 ? (
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setVisibleCounts((prev) => ({
                      ...prev,
                      [group.key]: Math.min(
                        bucket.length,
                        (prev[group.key] ?? initialVisiblePerGroup) +
                          revealStep,
                      ),
                    }));
                  }}
                >
                  {t.card.moreTemplate.replace(
                    "{count}",
                    String(remainingCount),
                  )}
                </Button>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
