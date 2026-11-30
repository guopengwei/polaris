import {
  ArrowRightIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  FileTextIcon,
  MicroscopeIcon,
  SearchIcon,
  SparklesIcon,
  StethoscopeIcon,
  TestTubeDiagonalIcon,
} from "lucide-react";
import type React from "react";
import { href, Link, useRouteLoaderData } from "react-router";
import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { ScrollReveal, StaggerGrid } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import {
  CREDITS_PER_ANALYSIS,
  CREDITS_PER_DOCUMENT_UPLOAD,
  MOLECULAR_TUMOR_BOARD_CREDITS,
} from "~/lib/constants/credits";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation, formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import type { Route } from "./+types/pricing";

type RootEnvData = { ENV?: { CREDIT_PRICE_CENTS?: number } };
type IconComponent = React.ComponentType<{ className?: string }>;

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageMeta = getMetaDictionary(matches)?.staticPages?.pricing?.meta;
  if (
    typeof pageMeta?.title !== "string" ||
    typeof pageMeta.description !== "string"
  )
    return pageTitle();
  const title = pageMeta.title.replace("{app}", AppInfo.name);
  const description = pageMeta.description;
  const url = "https://polaris.dpath.ai/pricing";

  return [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { tagName: "link", rel: "canonical", href: url },
  ];
};

function formatUsd(cents: number, localeTag: string): string {
  const amount = cents / 100;
  const minimumFractionDigits = cents % 100 === 0 ? 0 : 2;

  try {
    return new Intl.NumberFormat(localeTag, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits,
      maximumFractionDigits: 2,
    }).format(amount);
  }
}

export default function PricingRoute() {
  const { staticPages, common, dashboard } = useTranslations();
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const pricing = staticPages.pricing;
  const caregiverWithManage = `${common.roles.caregiver_support} / ${dashboard.caregiver.manageAccess}`;
  const rootData = useRouteLoaderData("root") as RootEnvData | undefined;
  const pricePerCreditCents = rootData?.ENV?.CREDIT_PRICE_CENTS ?? 100;
  const advancedRunCredits = CREDITS_PER_ANALYSIS;
  const basicItems = [
    {
      credits: CREDITS_PER_DOCUMENT_UPLOAD,
      copy: pricing.tiers.basic.items.documentUpload,
      icon: FileTextIcon,
      badges: [common.roles.patient, caregiverWithManage],
    },
  ];
  const advancedItems = [
    {
      credits: CREDITS_PER_ANALYSIS,
      copy: pricing.tiers.advanced.items.guidelineAnalysis,
      icon: ClipboardCheckIcon,
      badges: [common.roles.patient, caregiverWithManage],
    },
    {
      credits: CREDITS_PER_ANALYSIS,
      copy: pricing.tiers.advanced.items.guidelineSuggestions,
      icon: SparklesIcon,
      badges: [common.roles.patient, caregiverWithManage],
    },
    {
      credits: CREDITS_PER_ANALYSIS,
      copy: pricing.tiers.advanced.items.secondOpinion,
      icon: StethoscopeIcon,
      badges: [caregiverWithManage],
    },
    {
      credits: CREDITS_PER_ANALYSIS,
      copy: pricing.tiers.advanced.items.trialMatching,
      icon: TestTubeDiagonalIcon,
      badges: [caregiverWithManage],
    },
    {
      credits: CREDITS_PER_ANALYSIS,
      copy: pricing.tiers.advanced.items.deepSearch,
      icon: SearchIcon,
      badges: [caregiverWithManage],
    },
    {
      credits: MOLECULAR_TUMOR_BOARD_CREDITS,
      copy: pricing.tiers.advanced.items.molecularTumorBoard,
      icon: MicroscopeIcon,
      badges: [caregiverWithManage],
    },
  ];
  const pricePerCreditCopy = formatTranslation(
    pricing.summary.pricePerCreditTemplate,
    {
      price: formatUsd(pricePerCreditCents, localeTag),
    },
  );
  const advancedRunCopy = formatTranslation(
    pricing.summary.advancedRunTemplate,
    {
      credits: String(advancedRunCredits),
      price: formatUsd(pricePerCreditCents * advancedRunCredits, localeTag),
    },
  );
  const labels = pricing.labels;

  return (
    <StaticPageLayout>
      <section className="relative overflow-hidden border-border/40 border-b bg-muted/20 py-20 sm:py-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.primary.100),transparent)] opacity-20 dark:opacity-10" />
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl text-center">
            <ScrollReveal>
              <Badge
                variant="outline"
                className="mb-6 border-primary/50 bg-primary/5 text-primary"
              >
                {pricing.hero.badge}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl tracking-tight sm:text-5xl lg:text-6xl">
                {pricing.hero.title}
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed sm:text-xl">
                {pricing.hero.description}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-16">
        <Container maxWidth="7xl">
          <ScrollReveal className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm sm:p-8">
            <h2 className="mb-4 font-semibold text-2xl">
              {pricing.summary.title}
            </h2>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p className="rounded-xl border border-border/50 bg-muted/40 px-4 py-3 font-medium">
                {pricePerCreditCopy}
              </p>
              <p className="rounded-xl border border-border/50 bg-muted/40 px-4 py-3 font-medium">
                {advancedRunCopy}
              </p>
            </div>
            <div className="mt-5 space-y-2 text-muted-foreground text-sm">
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="size-4 text-emerald-500" />
                {pricing.summary.bullets.cached}
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="size-4 text-emerald-500" />
                {pricing.summary.bullets.refund}
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="size-4 text-emerald-500" />
                {pricing.summary.bullets.neverExpire}
              </p>
            </div>
          </ScrollReveal>
        </Container>
      </section>

      <section className="pb-20 sm:pb-24">
        <Container maxWidth="7xl">
          <div className="grid gap-6 lg:grid-cols-2">
            <PricingTierCard
              title={pricing.tiers.basic.title}
              description={pricing.tiers.basic.description}
              items={basicItems}
              pricePerCreditCents={pricePerCreditCents}
              labels={labels}
              language={language}
              localeTag={localeTag}
            />
            <PricingTierCard
              title={pricing.tiers.advanced.title}
              description={pricing.tiers.advanced.description}
              items={advancedItems}
              pricePerCreditCents={pricePerCreditCents}
              labels={labels}
              language={language}
              localeTag={localeTag}
            />
          </div>
        </Container>
      </section>

      <section className="border-border/40 border-y bg-muted/20 py-16">
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl text-center">
            <ScrollReveal>
              <h2 className="mb-4 font-semibold text-2xl sm:text-3xl">
                {pricing.cta.title}
              </h2>
              <p className="mb-8 text-muted-foreground">
                {pricing.cta.description}
              </p>
              <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button size="lg" asChild>
                  <Link to={href("/auth/sign-up")}>
                    {pricing.cta.primary}
                    <ArrowRightIcon className="ml-2 size-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to={href("/contact")}>{pricing.cta.secondary}</Link>
                </Button>
              </div>
            </ScrollReveal>
          </div>
        </Container>
      </section>
    </StaticPageLayout>
  );
}

function PricingTierCard({
  title,
  description,
  items,
  pricePerCreditCents,
  labels,
  language,
  localeTag,
}: {
  title: string;
  description: string;
  items: Array<{
    credits: number;
    copy: { title: string; description: string; unit: string };
    icon: IconComponent;
    badges: string[];
  }>;
  pricePerCreditCents: number;
  labels: {
    credits: { singular: string; pluralTemplate?: string };
    estimatedCostTemplate: string;
  };
  language: string;
  localeTag: string;
}) {
  return (
    <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm sm:p-8">
      <h3 className="font-semibold text-2xl">{title}</h3>
      <p className="mt-2 text-muted-foreground">{description}</p>
      <StaggerGrid className="mt-6 space-y-4" staggerDelay={0.08}>
        {items.map((item) => {
          const Icon = item.icon;
          const creditsCopy = formatCountTranslation(
            labels.credits,
            item.credits,
            language,
          );
          const estimatedCostCopy = formatTranslation(
            labels.estimatedCostTemplate,
            {
              price: formatUsd(pricePerCreditCents * item.credits, localeTag),
              unit: item.copy.unit,
            },
          );

          return (
            <div
              key={item.copy.title}
              className="rounded-2xl border border-border/60 bg-background p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {item.badges.map((badge) => (
                      <Badge
                        key={badge}
                        variant="outline"
                        className="font-medium text-[11px]"
                      >
                        {badge}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon className="size-4 text-primary" />
                    <p className="font-medium">{item.copy.title}</p>
                  </div>
                  <p className="mt-1 text-muted-foreground text-sm">
                    {item.copy.description}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {creditsCopy}
                </Badge>
              </div>
              <p className="mt-3 text-muted-foreground text-xs">
                {estimatedCostCopy}
              </p>
            </div>
          );
        })}
      </StaggerGrid>
    </div>
  );
}
