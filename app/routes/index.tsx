import {
  ArrowRightIcon,
  BrainCircuitIcon,
  CheckCircleIcon,
  FileTextIcon,
  HeartHandshakeIcon,
  MessageSquareIcon,
  UsersIcon,
} from "lucide-react";
import type React from "react";
import { useId } from "react";
import { href, Link } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Container } from "~/components/layout/container";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  FadeIn,
  ScaleIn,
  ScrollReveal,
  StaggerGrid,
} from "~/components/ui/reveal";
import { AppInfo } from "~/lib/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import type { Route } from "./+types";

type PatientFeatureKey = "aiCompanion" | "supportTeam" | "documentHub";
type CaregiverFeatureKey = "monitor" | "coordinate" | "assistant";
type TestimonialKey = "sarah" | "david" | "jennifer";
type HowItWorksKey = "create" | "connect" | "manage";

const PATIENT_FEATURES: Array<{
  key: PatientFeatureKey;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "aiCompanion", icon: BrainCircuitIcon },
  { key: "supportTeam", icon: HeartHandshakeIcon },
  { key: "documentHub", icon: FileTextIcon },
];

const CAREGIVER_FEATURES: Array<{
  key: CaregiverFeatureKey;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "monitor", icon: UsersIcon },
  { key: "coordinate", icon: MessageSquareIcon },
  { key: "assistant", icon: BrainCircuitIcon },
];

const TESTIMONIALS: TestimonialKey[] = ["sarah", "david", "jennifer"];
const HOW_IT_WORKS_STEPS: HowItWorksKey[] = ["create", "connect", "manage"];

export const meta: Route.MetaFunction = ({ matches }) => {
  const metaT = getMetaDictionary(matches).landing.meta;
  const title = metaT.titleTemplate.replace("{app}", AppInfo.name);
  const description = metaT.description.replace("{app}", AppInfo.name);
  const keywords = metaT.keywords?.replace("{app}", AppInfo.name) ?? "";
  const url = "https://polaris.dpath.ai"; // Should ideally come from config or request
  const ogImage = `${url}/polaris-logo.svg`; // Example OG image

  return [
    { title },
    { name: "description", content: description },
    { name: "keywords", content: keywords },
    { name: "robots", content: "index, follow" },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: ogImage },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:url", content: url },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: ogImage },
    { tagName: "link", rel: "canonical", href: url },
  ];
};

export async function loader() {
  // Force React Router data fetching lifecycle to ensure proper hydration
  // This prevents blank page issues when navigating from other routes
  return null;
}

export default function LandingRoute() {
  const howItWorksId = useId();
  const { landing, common } = useTranslations();
  const { language } = useI18n();
  const { hero, patients, caregivers, howItWorks, testimonials, cta, footer } =
    landing;
  const currentYear = new Date().getFullYear().toString();
  const legalText = footer.legal
    .replace("{year}", currentYear)
    .replace("{app}", AppInfo.name);

  // Structured Data (JSON-LD)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: AppInfo.name,
    operatingSystem: "Web",
    applicationCategory: "HealthApplication",
    description: landing.meta.description.replace("{app}", AppInfo.name),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Organization",
      name: "DPATH PTE. LTD.",
      url: "https://dpath.ai",
    },
  };

  return (
    <div className="relative flex min-h-svh flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: SEO requirement
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Header */}
      <header className="sticky top-0 z-app-header border-border/40 border-b bg-background/80 pt-safe backdrop-blur-sm">
        <Container
          maxWidth="7xl"
          className="grid grid-cols-2 items-center gap-x-3 gap-y-2 py-3 sm:flex sm:justify-between sm:gap-3 sm:py-4"
        >
          <Link to="/">
            <AppLogo compact />
          </Link>
          <div className="justify-self-end sm:hidden">
            <Button asChild size="sm">
              <Link to={href("/auth/sign-up")}>
                {common.actions.getStarted}
              </Link>
            </Button>
          </div>
          <div className="col-span-2 flex items-center justify-between gap-2 sm:col-span-1 sm:justify-end sm:gap-3">
            <div className="flex items-center gap-2">
              <ColorSchemeToggle />
              <LanguageSwitcher size="sm" />
            </div>
            <div className="flex items-center gap-2">
              <Button asChild size="sm" variant="ghost">
                <Link to={href("/auth/sign-in")}>{common.actions.signIn}</Link>
              </Button>
              <div className="hidden sm:block">
                <Button asChild size="sm">
                  <Link to={href("/auth/sign-up")}>
                    {common.actions.getStarted}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-10 pb-20 sm:pt-20 sm:pb-28">
          <div className="-z-10 absolute inset-0 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.primary.100),transparent)] opacity-20 dark:opacity-10" />
          <Container maxWidth="7xl">
            <div className="mx-auto max-w-3xl text-center">
              <FadeIn delay={0.1}>
                <Badge
                  variant="outline"
                  className="mb-6 border-primary/50 bg-primary/5 text-primary"
                >
                  {hero.badge}
                </Badge>
              </FadeIn>
              <ScrollReveal delay={0.2}>
                <h1 className="mb-6 font-bold text-3xl leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                  {hero.title}
                  <br />
                  <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                    {hero.highlight}
                  </span>
                </h1>
              </ScrollReveal>
              <ScrollReveal delay={0.3}>
                <p className="mb-8 text-base text-muted-foreground leading-relaxed sm:text-xl">
                  {hero.description}
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.4}>
                <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <div className="hover:-translate-y-0.5 w-full transition-transform duration-200 sm:w-auto">
                    <Button size="lg" asChild className="w-full">
                      <Link to={href("/auth/sign-up")}>
                        {hero.primaryCta}
                        <ArrowRightIcon className="ml-2 size-5" />
                      </Link>
                    </Button>
                  </div>
                  <div className="hover:-translate-y-0.5 w-full transition-transform duration-200 sm:w-auto">
                    <Button
                      size="lg"
                      variant="outline"
                      asChild
                      className="w-full"
                    >
                      <Link to={`#${howItWorksId}`}>{hero.secondaryCta}</Link>
                    </Button>
                  </div>
                </div>
              </ScrollReveal>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-muted-foreground text-sm">
                {hero.trustBadges.map((badge: string, index: number) => (
                  <ScrollReveal
                    key={badge}
                    delay={0.5 + index * 0.1}
                    className="flex items-center gap-2"
                  >
                    <CheckCircleIcon
                      className="size-5 text-primary"
                      aria-hidden
                    />
                    <span>{badge}</span>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </Container>
        </section>

        {/* For Patients Section */}
        <section id="patients" className="bg-muted/30 py-20">
          <Container maxWidth="7xl">
            <ScrollReveal className="mb-12 text-center">
              <Badge variant="outline" className="mb-4">
                {patients.badge}
              </Badge>
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                {patients.heading}
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                {patients.description}
              </p>
            </ScrollReveal>
            <StaggerGrid
              id="features"
              key={language}
              staggerDelay={0.15}
              className="grid grid-cols-1 gap-8 md:grid-cols-3"
            >
              {PATIENT_FEATURES.map((feature) => {
                const copy = patients.features[feature.key];
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.key}
                    className="hover:-translate-y-0.5 flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-transform duration-200 hover:shadow-md"
                  >
                    <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="size-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground text-lg">
                      {copy.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {copy.description}
                    </p>
                  </div>
                );
              })}
            </StaggerGrid>
            <ScrollReveal delay={0.3} className="mt-12 text-center">
              <div className="hover:-translate-y-0.5 inline-block transition-transform duration-200">
                <Button size="lg" asChild>
                  <Link to={href("/auth/sign-up")}>
                    {patients.cta}
                    <ArrowRightIcon className="ml-2 size-4" />
                  </Link>
                </Button>
              </div>
            </ScrollReveal>
          </Container>
        </section>

        {/* For Caregivers Section */}
        <section id="caregivers" className="py-20">
          <Container maxWidth="7xl">
            <ScrollReveal className="mb-12 text-center">
              <Badge variant="outline" className="mb-4">
                {caregivers.badge}
              </Badge>
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                {caregivers.heading}
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                {caregivers.description}
              </p>
            </ScrollReveal>
            <StaggerGrid
              key={language}
              staggerDelay={0.15}
              className="grid grid-cols-1 gap-8 md:grid-cols-3"
            >
              {CAREGIVER_FEATURES.map((feature) => {
                const copy = caregivers.features[feature.key];
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.key}
                    className="hover:-translate-y-0.5 flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-transform duration-200 hover:shadow-md"
                  >
                    <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="size-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground text-lg">
                      {copy.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {copy.description}
                    </p>
                  </div>
                );
              })}
            </StaggerGrid>
            <ScrollReveal delay={0.3} className="mt-12 text-center">
              <div className="hover:-translate-y-0.5 inline-block transition-transform duration-200">
                <Button size="lg" variant="outline" asChild>
                  <Link to={href("/auth/sign-up")}>
                    {caregivers.cta}
                    <ArrowRightIcon className="ml-2 size-4" />
                  </Link>
                </Button>
              </div>
            </ScrollReveal>
          </Container>
        </section>

        {/* How It Works */}
        <section id={howItWorksId} className="bg-muted/30 py-20">
          <Container maxWidth="7xl">
            <ScrollReveal className="mb-16 text-center">
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                {howItWorks.heading}
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                {howItWorks.description}
              </p>
            </ScrollReveal>
            <StaggerGrid
              key={language}
              staggerDelay={0.2}
              className="grid gap-8 lg:grid-cols-3"
            >
              {HOW_IT_WORKS_STEPS.map((stepKey, index) => {
                const copy = howItWorks.steps[stepKey];
                return (
                  <div key={stepKey} className="relative">
                    <div className="flex flex-col items-center text-center">
                      <ScaleIn delay={0.2 * index}>
                        <div className="mb-6 flex size-16 items-center justify-center rounded-full border-4 border-primary/20 bg-primary font-bold text-3xl text-primary-foreground">
                          {copy.step}
                        </div>
                      </ScaleIn>
                      <h3 className="mb-3 font-semibold text-foreground text-xl">
                        {copy.title}
                      </h3>
                      <p className="text-muted-foreground leading-relaxed">
                        {copy.description}
                      </p>
                    </div>
                    {index < HOW_IT_WORKS_STEPS.length - 1 && (
                      <div className="-right-4 absolute top-8 hidden h-0.5 w-8 bg-primary/20 lg:block" />
                    )}
                  </div>
                );
              })}
            </StaggerGrid>
          </Container>
        </section>

        {/* Testimonials */}
        <section className="py-20">
          <Container maxWidth="7xl">
            <ScrollReveal className="mb-16 text-center">
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                {testimonials.heading}
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                {testimonials.description}
              </p>
            </ScrollReveal>
            <StaggerGrid
              key={language}
              staggerDelay={0.15}
              className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3"
            >
              {TESTIMONIALS.map((key) => {
                const copy = testimonials.list[key];
                return (
                  <div
                    key={key}
                    className="hover:-translate-y-0.5 flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-transform duration-200 hover:shadow-md"
                  >
                    <div className="flex gap-1">
                      {[0, 1, 2, 3, 4].map((star) => (
                        <span
                          key={`star-${key}-${star}`}
                          className="text-lg text-primary"
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    <p className="text-foreground leading-relaxed">
                      “{copy.quote}”
                    </p>
                    <div className="mt-auto border-border/60 border-t pt-4">
                      <p className="font-semibold text-foreground text-sm">
                        {copy.author}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {copy.role}
                      </p>
                    </div>
                  </div>
                );
              })}
            </StaggerGrid>
          </Container>
        </section>

        {/* CTA Section */}
        <section
          id="cta"
          className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 py-20"
        >
          <Container maxWidth="7xl">
            <div className="mx-auto max-w-4xl text-center">
              <ScrollReveal delay={0.1}>
                <h2 className="mb-6 font-bold text-3xl sm:text-4xl lg:text-5xl">
                  {cta.heading}
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={0.2}>
                <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
                  {cta.description}
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.3}>
                <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <div className="hover:-translate-y-0.5 w-full transition-transform duration-200 sm:w-auto">
                    <Button size="lg" asChild className="w-full">
                      <Link to={href("/auth/sign-up")}>
                        {cta.primaryCta}
                        <ArrowRightIcon className="ml-2 size-5" />
                      </Link>
                    </Button>
                  </div>
                  <div className="hover:-translate-y-0.5 w-full transition-transform duration-200 sm:w-auto">
                    <Button
                      size="lg"
                      variant="outline"
                      asChild
                      className="w-full"
                    >
                      <Link to={href("/auth/sign-in")}>{cta.secondaryCta}</Link>
                    </Button>
                  </div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={0.4}>
                <p className="mt-6 text-muted-foreground text-sm">
                  {cta.footnote}
                </p>
              </ScrollReveal>
            </div>
          </Container>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-border/40 border-t bg-background/80 py-12">
        <Container maxWidth="7xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4">
                <AppLogo />
              </div>
              <p className="text-muted-foreground text-sm">
                {footer.description}
              </p>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                {footer.product.title}
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="#patients" className="hover:text-foreground">
                    {footer.product.links.patients}
                  </Link>
                </li>
                <li>
                  <Link to="#caregivers" className="hover:text-foreground">
                    {footer.product.links.support}
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-foreground">
                    {footer.product.links.features}
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-foreground">
                    {footer.product.links.pricing}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                {footer.company.title}
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="/about" className="hover:text-foreground">
                    {footer.company.links.about}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-foreground">
                    {footer.company.links.privacy}
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-foreground">
                    {footer.company.links.terms}
                  </Link>
                </li>
                <li>
                  <Link to="/security" className="hover:text-foreground">
                    {footer.company.links.security}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                {footer.support.title}
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="/help" className="hover:text-foreground">
                    {footer.support.links.help}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-foreground">
                    {footer.support.links.contact}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-border/60 border-t pt-8 text-center text-muted-foreground text-sm">
            <p>{legalText}</p>
          </div>
        </Container>
      </footer>
    </div>
  );
}
