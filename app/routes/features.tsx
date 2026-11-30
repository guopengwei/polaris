import {
  ArrowRightIcon,
  BrainCircuitIcon,
  ClipboardCheckIcon,
  CloudIcon,
  DatabaseIcon,
  FileSearchIcon,
  FingerprintIcon,
  HeartPulseIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  LineChartIcon,
  LockIcon,
  MessageSquareIcon,
  MicroscopeIcon,
  SearchIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  UsersIcon,
} from "lucide-react";
import type React from "react";
import { href, Link } from "react-router";
import { Container } from "~/components/layout/container";
import { StaticPageLayout } from "~/components/static-page-layout";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { ScrollReveal, StaggerGrid } from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import type { Route } from "./+types/features";

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageMeta = getMetaDictionary(matches)?.staticPages?.features?.meta;
  if (
    typeof pageMeta?.title !== "string" ||
    typeof pageMeta.description !== "string"
  )
    return pageTitle();
  const title = pageMeta.title.replace("{app}", AppInfo.name);
  const description = pageMeta.description;
  const url = "https://polaris.dpath.ai/features";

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

type IconComponent = React.ComponentType<{ className?: string }>;

const SECTION_ICON_MAP: Record<string, IconComponent> = {
  "health-records": HeartPulseIcon,
  "ai-insights": BrainCircuitIcon,
  collaboration: UsersIcon,
  research: MicroscopeIcon,
};

const SECTION_ITEM_ICON_MAP: Record<string, IconComponent[]> = {
  "health-records": [FileSearchIcon, LineChartIcon, HistoryIcon],
  "ai-insights": [ClipboardCheckIcon, MicroscopeIcon, StethoscopeIcon],
  collaboration: [MessageSquareIcon, HeartPulseIcon, LayoutDashboardIcon],
  research: [SearchIcon, DatabaseIcon, CloudIcon],
};

const SECURITY_ITEM_ICONS: IconComponent[] = [
  FingerprintIcon,
  LockIcon,
  ShieldCheckIcon,
];

export default function FeaturesRoute() {
  const { staticPages, common, dashboard } = useTranslations();
  const { features } = staticPages;
  const patient = common.roles.patient;
  const caregiver = common.roles.caregiver_support;
  const manageAccess = dashboard.caregiver.manageAccess;
  const caregiverWithManage = `${caregiver} / ${manageAccess}`;
  const audienceBadges: Record<string, string[][]> = {
    "health-records": [
      [patient, caregiverWithManage],
      [patient, caregiver],
      [patient, caregiver],
    ],
    "ai-insights": [
      [patient, caregiverWithManage],
      [caregiverWithManage],
      [caregiverWithManage],
    ],
    collaboration: [
      [patient, caregiver],
      [patient],
      [patient, caregiverWithManage],
    ],
    research: [[caregiverWithManage], [caregiverWithManage], [patient]],
  };

  return (
    <StaticPageLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-border/40 border-b bg-muted/20 py-20 sm:py-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.primary.100),transparent)] opacity-20 dark:opacity-10" />
        <Container maxWidth="7xl">
          <div className="mx-auto max-w-3xl text-center">
            <ScrollReveal>
              <Badge
                variant="outline"
                className="mb-6 border-primary/50 bg-primary/5 text-primary"
              >
                {common.labels.features || "Platform Features"}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl tracking-tight sm:text-5xl lg:text-6xl">
                {features.hero.title}
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed sm:text-xl">
                {features.hero.description}
              </p>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Main Features Sections */}
      {features.sections.map((section, idx) => {
        const SectionIcon = SECTION_ICON_MAP[section.id] || HeartPulseIcon;
        return (
          <section
            key={section.id}
            className={`py-20 sm:py-28 ${idx % 2 === 1 ? "bg-muted/30" : "bg-background"}`}
          >
            <Container maxWidth="7xl">
              <div className="mb-16 flex flex-col items-center text-center">
                <ScrollReveal>
                  <div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
                    <SectionIcon className="size-7 text-primary" />
                  </div>
                  <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                    {section.title}
                  </h2>
                  <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                    {section.description}
                  </p>
                </ScrollReveal>
              </div>

              <StaggerGrid
                staggerDelay={0.1}
                className="grid grid-cols-1 gap-8 md:grid-cols-3"
              >
                {section.items.map((item, itemIdx) => {
                  const ItemIcon =
                    SECTION_ITEM_ICON_MAP[section.id]?.[itemIdx] ||
                    HeartPulseIcon;
                  return (
                    <div
                      key={item.title}
                      className="group relative flex flex-col gap-4 rounded-3xl border border-border/60 bg-background p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-xl"
                    >
                      <div className="flex size-12 items-center justify-center rounded-xl bg-muted transition-colors group-hover:bg-primary/10">
                        <ItemIcon className="size-6 text-muted-foreground transition-colors group-hover:text-primary" />
                      </div>
                      <div>
                        <div className="mb-3 flex flex-wrap gap-2">
                          {(audienceBadges[section.id]?.[itemIdx] ?? []).map(
                            (label) => (
                              <Badge
                                key={label}
                                variant="secondary"
                                className="font-medium text-xs"
                              >
                                {label}
                              </Badge>
                            ),
                          )}
                        </div>
                        <h3 className="mb-2 font-semibold text-foreground text-xl">
                          {item.title}
                        </h3>
                        <p className="text-muted-foreground leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </StaggerGrid>
            </Container>
          </section>
        );
      })}

      {/* Security Section */}
      <section className="border-border/40 border-y bg-muted/20 py-20 sm:py-28">
        <Container maxWidth="7xl">
          <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
            <ScrollReveal>
              <Badge variant="outline" className="mb-6">
                {common.labels.security || "Security"}
              </Badge>
              <h2 className="mb-6 font-bold text-3xl sm:text-4xl">
                {features.security.title}
              </h2>
              <p className="mb-8 text-lg text-muted-foreground leading-relaxed">
                {features.security.description}
              </p>
              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="size-10 rounded-full border-2 border-background bg-muted ring-2 ring-primary/5"
                    />
                  ))}
                </div>
                <p className="text-muted-foreground text-sm">
                  {features.cta.description}
                </p>
              </div>
            </ScrollReveal>

            <StaggerGrid staggerDelay={0.1} className="grid gap-6">
              {features.security.items.map((item, itemIdx) => {
                const ItemIcon =
                  SECURITY_ITEM_ICONS[itemIdx] || ShieldCheckIcon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-5 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
                  >
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/5">
                      <ItemIcon className="size-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-semibold text-lg">
                        {item.title}
                      </h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </StaggerGrid>
          </div>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="bg-background py-20 sm:py-32">
        <Container maxWidth="7xl">
          <ScrollReveal className="relative overflow-hidden rounded-[2.5rem] border border-primary/20 bg-gradient-to-br from-primary via-primary/95 to-primary/80 px-8 py-20 text-center text-primary-foreground shadow-2xl sm:px-16 sm:py-28">
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.28),transparent_60%)]" />
            <div className="mx-auto max-w-2xl">
              <h2 className="mb-6 font-bold text-3xl sm:text-4xl lg:text-5xl">
                {features.cta.title}
              </h2>
              <p className="mb-10 text-lg text-primary-foreground/90 sm:text-xl">
                {features.cta.description}
              </p>
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button
                  size="xl"
                  variant="default"
                  className="w-full bg-white text-primary hover:bg-white sm:w-auto"
                  asChild
                >
                  <Link to={href("/auth/sign-up")}>
                    {features.cta.button}
                    <ArrowRightIcon className="ml-2 size-5" />
                  </Link>
                </Button>
                <Button
                  size="xl"
                  variant="outline"
                  className="w-full border-white/35 bg-white/10 text-primary-foreground hover:bg-white/20 sm:w-auto"
                  asChild
                >
                  <Link to={href("/contact")}>
                    {common.actions.contactSupport || "Talk to Us"}
                  </Link>
                </Button>
              </div>
            </div>
          </ScrollReveal>
        </Container>
      </section>
    </StaticPageLayout>
  );
}
