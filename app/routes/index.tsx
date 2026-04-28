import {
  ArrowRightIcon,
  BookOpenCheckIcon,
  CheckCircleIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  FlaskConicalIcon,
  MicroscopeIcon,
  SearchIcon,
  StarIcon,
  StethoscopeIcon,
} from "lucide-react";
import type React from "react";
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
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";
import { serializeJsonForScript } from "~/lib/security/script";
import type { Route } from "./+types";

type PatientFeatureKey = "aiCompanion" | "supportTeam" | "documentHub";
type CaregiverFeatureKey =
  | "guidelineAnalysis"
  | "monitor"
  | "coordinate"
  | "assistant";
type TestimonialKey = "sarah" | "david" | "jennifer";
type HowItWorksKey = "create" | "connect" | "manage";

const PATIENT_FEATURES: Array<{
  key: PatientFeatureKey;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "aiCompanion", icon: ClipboardCheckIcon },
  { key: "supportTeam", icon: StethoscopeIcon },
  { key: "documentHub", icon: MicroscopeIcon },
];

const CAREGIVER_FEATURES: Array<{
  key: CaregiverFeatureKey;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "guidelineAnalysis", icon: BookOpenCheckIcon },
  { key: "monitor", icon: FileTextIcon },
  { key: "coordinate", icon: SearchIcon },
  { key: "assistant", icon: FlaskConicalIcon },
];

const TESTIMONIALS: TestimonialKey[] = ["sarah", "david", "jennifer"];
const HOW_IT_WORKS_STEPS: HowItWorksKey[] = ["create", "connect", "manage"];
const HOW_IT_WORKS_ID = "how-it-works" as const;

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
  const { landing, common } = useTranslations();
  const { language } = useI18n();
  const { hero, patients, caregivers, howItWorks, testimonials, cta, footer } =
    landing;
  const currentYear = new Date().getFullYear().toString();
  const legalText = footer.legal
    .replace("{year}", currentYear)
    .replace("{app}", AppInfo.name);
  const topNavLinkClassName =
    "rounded-full px-3 py-2 text-muted-foreground text-sm transition-colors " +
    "duration-200 hover:text-foreground focus-visible:outline-none " +
    "focus-visible:ring-2 focus-visible:ring-ring " +
    "focus-visible:ring-offset-2";
  const footerLinkClassName =
    "rounded-sm text-muted-foreground transition-colors duration-200 " +
    "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 " +
    "focus-visible:ring-ring focus-visible:ring-offset-2";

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
  const jsonLdScript = serializeJsonForScript(jsonLd);

  return (
    <div className="relative flex min-h-svh flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <script type="application/ld+json">{jsonLdScript}</script>
      <LandingHeader
        common={common}
        footer={footer}
        hero={hero}
        topNavLinkClassName={topNavLinkClassName}
      />
      <LandingMain
        caregivers={caregivers}
        cta={cta}
        hero={hero}
        howItWorks={howItWorks}
        language={language}
        patients={patients}
        testimonials={testimonials}
      />
      <LandingFooter
        footer={footer}
        footerLinkClassName={footerLinkClassName}
        legalText={legalText}
      />
    </div>
  );
}

type LandingCopy = TranslationDictionary["landing"];
type CommonCopy = TranslationDictionary["common"];

type LandingHeaderProps = {
  common: CommonCopy;
  footer: LandingCopy["footer"];
  hero: LandingCopy["hero"];
  topNavLinkClassName: string;
};

function LandingHeader({
  common,
  footer,
  hero,
  topNavLinkClassName,
}: LandingHeaderProps) {
  return (
    <header className="sticky top-0 z-app-header pt-safe">
      <Container maxWidth="7xl" className="py-3 sm:py-4">
        <div className="grid grid-cols-2 items-center gap-x-3 gap-y-3 rounded-2xl border border-border/60 bg-background px-3 py-3 shadow-sm sm:px-4 sm:py-3.5 xl:grid-cols-[auto_1fr_auto]">
          <Link
            to="/"
            className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <AppLogo compact />
          </Link>
          <div className="justify-self-end sm:hidden">
            <Button asChild size="sm" className="min-h-11 px-4">
              <Link to={href("/auth/sign-up")}>
                {common.actions.getStarted}
              </Link>
            </Button>
          </div>
          <nav
            className="col-span-2 hidden items-center justify-center gap-1 xl:flex"
            aria-label={footer.product.title}
          >
            <Link to="#patients" className={topNavLinkClassName}>
              {footer.product.links.patients}
            </Link>
            <Link to="#caregivers" className={topNavLinkClassName}>
              {footer.product.links.support}
            </Link>
            <Link to={`#${HOW_IT_WORKS_ID}`} className={topNavLinkClassName}>
              {hero.secondaryCta}
            </Link>
            <Link to="/pricing" className={topNavLinkClassName}>
              {footer.product.links.pricing}
            </Link>
          </nav>
          <div className="col-span-2 flex items-center justify-between gap-2 xl:col-span-1 xl:justify-end xl:gap-3">
            <div className="flex items-center gap-2">
              <ColorSchemeToggle />
              <LanguageSwitcher size="sm" />
            </div>
            <div className="flex items-center gap-2">
              <Button
                asChild
                size="sm"
                variant="ghost"
                className="min-h-11 px-4"
              >
                <Link to={href("/auth/sign-in")}>{common.actions.signIn}</Link>
              </Button>
              <div className="hidden sm:block">
                <Button asChild size="sm" className="min-h-11 px-4">
                  <Link to={href("/auth/sign-up")}>
                    {common.actions.getStarted}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </header>
  );
}

type LandingMainProps = {
  caregivers: LandingCopy["caregivers"];
  cta: LandingCopy["cta"];
  hero: LandingCopy["hero"];
  howItWorks: LandingCopy["howItWorks"];
  language: LanguageCode;
  patients: LandingCopy["patients"];
  testimonials: LandingCopy["testimonials"];
};

function LandingMain({
  caregivers,
  cta,
  hero,
  howItWorks,
  language,
  patients,
  testimonials,
}: LandingMainProps) {
  return (
    <main id="main-content" className="flex-1">
      <HeroSection hero={hero} />
      <PatientsSection language={language} patients={patients} />
      <CaregiversSection caregivers={caregivers} language={language} />
      <HowItWorksSection howItWorks={howItWorks} language={language} />
      <TestimonialsSection language={language} testimonials={testimonials} />
      <CtaSection cta={cta} />
    </main>
  );
}

type HeroSectionProps = {
  hero: LandingCopy["hero"];
};

function HeroSection({ hero }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-28">
      <div className="-z-10 absolute inset-0 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.primary.100),transparent)] opacity-30 dark:opacity-20" />
      <Container maxWidth="7xl">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border/60 bg-background p-6 text-center shadow-sm sm:p-10 lg:p-12">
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
              <Button size="lg" asChild className="min-h-11 w-full sm:w-auto">
                <Link to={href("/auth/sign-up")}>
                  {hero.primaryCta}
                  <ArrowRightIcon className="ml-2 size-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="min-h-11 w-full sm:w-auto"
              >
                <Link to={`#${HOW_IT_WORKS_ID}`}>{hero.secondaryCta}</Link>
              </Button>
            </div>
          </ScrollReveal>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {hero.trustBadges.map((badge: string, index: number) => (
              <ScrollReveal
                key={badge}
                delay={0.5 + index * 0.1}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/15 bg-background px-3 py-2.5 text-foreground text-sm shadow-sm"
              >
                <CheckCircleIcon className="size-4 text-primary" aria-hidden />
                <span>{badge}</span>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

type PatientsSectionProps = {
  language: LanguageCode;
  patients: LandingCopy["patients"];
};

function PatientsSection({ language, patients }: PatientsSectionProps) {
  return (
    <section id="patients" className="scroll-mt-28 bg-muted/30 py-20">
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
                className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-colors duration-200 hover:border-primary/40 hover:bg-primary/[0.02]"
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
          <Button size="lg" asChild className="min-h-11 shadow-sm">
            <Link to={href("/auth/sign-up")}>
              {patients.cta}
              <ArrowRightIcon className="ml-2 size-4" />
            </Link>
          </Button>
        </ScrollReveal>
      </Container>
    </section>
  );
}

type CaregiversSectionProps = {
  caregivers: LandingCopy["caregivers"];
  language: LanguageCode;
};

function CaregiversSection({ caregivers, language }: CaregiversSectionProps) {
  return (
    <section id="caregivers" className="scroll-mt-28 py-20">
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
          className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4"
        >
          {CAREGIVER_FEATURES.map((feature) => {
            const copy = caregivers.features[feature.key];
            const Icon = feature.icon;
            return (
              <div
                key={feature.key}
                className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-colors duration-200 hover:border-primary/40 hover:bg-primary/[0.02]"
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
          <Button
            size="lg"
            variant="outline"
            asChild
            className="min-h-11 shadow-sm"
          >
            <Link to={href("/auth/sign-up")}>
              {caregivers.cta}
              <ArrowRightIcon className="ml-2 size-4" />
            </Link>
          </Button>
        </ScrollReveal>
      </Container>
    </section>
  );
}

type HowItWorksSectionProps = {
  howItWorks: LandingCopy["howItWorks"];
  language: LanguageCode;
};

function HowItWorksSection({ howItWorks, language }: HowItWorksSectionProps) {
  return (
    <section id={HOW_IT_WORKS_ID} className="scroll-mt-28 bg-muted/30 py-20">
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
                <div className="flex h-full flex-col items-center rounded-2xl border border-border/60 bg-background p-6 text-center shadow-sm">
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
  );
}

type TestimonialsSectionProps = {
  language: LanguageCode;
  testimonials: LandingCopy["testimonials"];
};

function TestimonialsSection({
  language,
  testimonials,
}: TestimonialsSectionProps) {
  return (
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
                className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-colors duration-200 hover:border-primary/40 hover:bg-primary/[0.02]"
              >
                <div className="flex gap-1">
                  {[0, 1, 2, 3, 4].map((star) => (
                    <StarIcon
                      key={`star-${key}-${star}`}
                      className="size-4 fill-primary text-primary"
                      aria-hidden
                    />
                  ))}
                </div>
                <p className="text-foreground leading-relaxed">
                  “{copy.quote}”
                </p>
                <div className="mt-auto border-border/60 border-t pt-4">
                  <p className="font-semibold text-foreground text-sm">
                    {copy.author}
                  </p>
                  <p className="text-muted-foreground text-xs">{copy.role}</p>
                </div>
              </div>
            );
          })}
        </StaggerGrid>
      </Container>
    </section>
  );
}

type CtaSectionProps = {
  cta: LandingCopy["cta"];
};

function CtaSection({ cta }: CtaSectionProps) {
  return (
    <section
      id="cta"
      className="scroll-mt-28 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 py-20"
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
              <Button size="lg" asChild className="min-h-11 w-full sm:w-auto">
                <Link to={href("/auth/sign-up")}>
                  {cta.primaryCta}
                  <ArrowRightIcon className="ml-2 size-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="min-h-11 w-full sm:w-auto"
              >
                <Link to={href("/auth/sign-in")}>{cta.secondaryCta}</Link>
              </Button>
            </div>
          </ScrollReveal>
          <ScrollReveal delay={0.4}>
            <p className="mt-6 text-muted-foreground text-sm">{cta.footnote}</p>
          </ScrollReveal>
        </div>
      </Container>
    </section>
  );
}

type LandingFooterProps = {
  footer: LandingCopy["footer"];
  footerLinkClassName: string;
  legalText: string;
};

function LandingFooter({
  footer,
  footerLinkClassName,
  legalText,
}: LandingFooterProps) {
  return (
    <footer className="border-border/40 border-t bg-background py-12">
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
                <Link to="#patients" className={footerLinkClassName}>
                  {footer.product.links.patients}
                </Link>
              </li>
              <li>
                <Link to="#caregivers" className={footerLinkClassName}>
                  {footer.product.links.support}
                </Link>
              </li>
              <li>
                <Link to="/features" className={footerLinkClassName}>
                  {footer.product.links.features}
                </Link>
              </li>
              <li>
                <Link to="/pricing" className={footerLinkClassName}>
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
                <Link to="/about" className={footerLinkClassName}>
                  {footer.company.links.about}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className={footerLinkClassName}>
                  {footer.company.links.privacy}
                </Link>
              </li>
              <li>
                <Link to="/terms" className={footerLinkClassName}>
                  {footer.company.links.terms}
                </Link>
              </li>
              <li>
                <Link to="/security" className={footerLinkClassName}>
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
                <Link to="/help" className={footerLinkClassName}>
                  {footer.support.links.help}
                </Link>
              </li>
              <li>
                <Link to="/contact" className={footerLinkClassName}>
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
  );
}
