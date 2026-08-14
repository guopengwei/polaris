import {
  ArrowRightIcon,
  BookOpenCheckIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  FileTextIcon,
  FlaskConicalIcon,
  ListChecksIcon,
  MenuIcon,
  MicroscopeIcon,
  SearchIcon,
  StethoscopeIcon,
  TestTubeDiagonalIcon,
  UserRoundPlusIcon,
  UsersRoundIcon,
} from "lucide-react";
import type React from "react";
import { href, Link } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Container } from "~/components/layout/container";
import { Button } from "~/components/ui/button";
import { AppInfo } from "~/lib/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";
import { serializeJsonForScript } from "~/lib/security/script";
import { cn } from "~/lib/utils";
import type { Route } from "./+types";

type PatientFeatureKey = "aiCompanion" | "supportTeam" | "documentHub";
type CaregiverFeatureKey =
  | "guidelineAnalysis"
  | "monitor"
  | "coordinate"
  | "assistant"
  | "clinicalTrialMatching";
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
  layout?: "wide";
  tone?: "accent" | "plain" | "tinted";
}> = [
  { key: "guidelineAnalysis", icon: BookOpenCheckIcon },
  { key: "monitor", icon: FileTextIcon, tone: "tinted" },
  { key: "coordinate", icon: SearchIcon, tone: "plain" },
  {
    key: "assistant",
    icon: FlaskConicalIcon,
    layout: "wide",
    tone: "accent",
  },
  {
    key: "clinicalTrialMatching",
    icon: TestTubeDiagonalIcon,
    layout: "wide",
    tone: "plain",
  },
];

const TESTIMONIALS: TestimonialKey[] = ["sarah", "david", "jennifer"];
const HOW_IT_WORKS_STEPS: Array<{
  key: HowItWorksKey;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "create", icon: UserRoundPlusIcon },
  { key: "connect", icon: UsersRoundIcon },
  { key: "manage", icon: ListChecksIcon },
];
const HOW_IT_WORKS_ID = "how-it-works" as const;
const HERO_IMAGE_PATH = "/images/landing/care-conversation-hero.webp";
const HERO_IMAGE_SRC_SET = [
  "/images/landing/care-conversation-hero-480.webp 480w",
  "/images/landing/care-conversation-hero-720.webp 720w",
  `${HERO_IMAGE_PATH} 900w`,
].join(", ");
const HERO_IMAGE_SIZES =
  "(min-width: 1024px) 34vw, (min-width: 640px) 36rem, " + "calc(100vw - 2rem)";
const PATIENT_IMAGE_PATH = "/images/landing/records-organized.webp";
const PATIENT_IMAGE_SRC_SET = [
  "/images/landing/records-organized-480.webp 480w",
  "/images/landing/records-organized-800.webp 800w",
  `${PATIENT_IMAGE_PATH} 1280w`,
].join(", ");
const PATIENT_IMAGE_SIZES =
  "(min-width: 1280px) 41rem, (min-width: 768px) 55vw, " + "calc(100vw - 2rem)";
const CAREGIVER_IMAGE_PATH = "/images/landing/caregiver-consultation.webp";
const CAREGIVER_IMAGE_SRC_SET = [
  "/images/landing/caregiver-consultation-480.webp 480w",
  "/images/landing/caregiver-consultation-800.webp 800w",
  `${CAREGIVER_IMAGE_PATH} 1280w`,
].join(", ");
const CAREGIVER_IMAGE_SIZES =
  "(min-width: 1280px) 44rem, (min-width: 1024px) 58vw, " +
  "(min-width: 768px) calc(100vw - 4rem), calc(100vw - 2rem)";
const SOCIAL_IMAGE_PATH = "/images/landing/caregiver-consultation-social.webp";
const SOCIAL_IMAGE_ALT =
  "Two adults reviewing notes during a care planning conversation.";

export const meta: Route.MetaFunction = ({ matches }) => {
  const metaT = getMetaDictionary(matches).landing.meta;
  const title = metaT.titleTemplate.replace("{app}", AppInfo.name);
  const description = metaT.description.replace("{app}", AppInfo.name);
  const keywords = metaT.keywords?.replace("{app}", AppInfo.name) ?? "";
  const url = "https://polaris.dpath.ai"; // Should ideally come from config or request
  const ogImage = url + SOCIAL_IMAGE_PATH;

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
    { property: "og:image:type", content: "image/webp" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: SOCIAL_IMAGE_ALT },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:url", content: url },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: ogImage },
    { name: "twitter:image:alt", content: SOCIAL_IMAGE_ALT },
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
    "inline-flex min-h-11 items-center border-transparent border-b-2 px-2 " +
    "text-muted-foreground text-sm transition-[border-color,color] " +
    "duration-200 hover:border-primary/40 hover:text-foreground " +
    "focus-visible:rounded-lg focus-visible:outline-none " +
    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
  const footerLinkClassName =
    "rounded-lg text-muted-foreground transition-colors duration-200 " +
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
    <div className="relative flex min-h-svh flex-col bg-background [--primary:oklch(0.488_0.243_264.376)] dark:[--primary:oklch(0.546_0.245_262.881)]">
      <script type="application/ld+json">{jsonLdScript}</script>
      <LandingHeader
        common={common}
        footer={footer}
        hero={hero}
        topNavLinkClassName={topNavLinkClassName}
      />
      <LandingMain
        caregivers={caregivers}
        common={common}
        cta={cta}
        footer={footer}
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
  const closeNavigationMenu = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const destinationHash = event.currentTarget.hash;
    event.currentTarget.closest("details")?.removeAttribute("open");

    if (!destinationHash) {
      return;
    }

    requestAnimationFrame(() => {
      const destination = document.getElementById(destinationHash.slice(1));
      const focusTarget =
        destination?.querySelector<HTMLElement>("h2, h3") ?? destination;
      if (!focusTarget) {
        return;
      }

      focusTarget.tabIndex = -1;
      focusTarget.focus({ preventScroll: true });
      focusTarget.addEventListener(
        "blur",
        () => focusTarget.removeAttribute("tabindex"),
        { once: true },
      );
    });
  };

  return (
    <header className="sticky top-0 z-app-header border-border/70 border-b bg-background/95 pt-safe backdrop-blur-md">
      <Container
        maxWidth="7xl"
        className="flex min-h-16 items-center justify-between gap-3 py-2"
      >
        <Link
          to="/"
          className="inline-flex shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <AppLogo compact />
        </Link>
        <nav
          className="hidden min-w-0 items-center justify-center gap-2 xl:flex"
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
        <div className="flex min-w-0 items-center justify-end gap-1 sm:gap-2">
          <details className="group relative xl:hidden">
            <summary
              aria-label={footer.product.title}
              className="flex size-11 list-none items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden"
            >
              <MenuIcon className="size-5" aria-hidden />
              <span className="sr-only">{footer.product.title}</span>
            </summary>
            <nav
              aria-label={footer.product.title}
              className="fixed inset-x-4 top-[calc(4.75rem+env(safe-area-inset-top))] max-h-[calc(100dvh-5.75rem-env(safe-area-inset-top))] w-auto overflow-y-auto overscroll-contain rounded-2xl border border-border/70 bg-background p-3 shadow-lg sm:start-auto sm:end-4 sm:w-80"
            >
              <div className="grid gap-1">
                <Link
                  to="#patients"
                  className={topNavLinkClassName}
                  onClick={closeNavigationMenu}
                >
                  {footer.product.links.patients}
                </Link>
                <Link
                  to="#caregivers"
                  className={topNavLinkClassName}
                  onClick={closeNavigationMenu}
                >
                  {footer.product.links.support}
                </Link>
                <Link
                  to={`#${HOW_IT_WORKS_ID}`}
                  className={topNavLinkClassName}
                  onClick={closeNavigationMenu}
                >
                  {hero.secondaryCta}
                </Link>
                <Link
                  to="/pricing"
                  className={topNavLinkClassName}
                  onClick={closeNavigationMenu}
                >
                  {footer.product.links.pricing}
                </Link>
                <Link
                  to={href("/auth/sign-in")}
                  className={topNavLinkClassName}
                  onClick={closeNavigationMenu}
                >
                  {common.actions.signIn}
                </Link>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-border/70 border-t pt-3 sm:hidden">
                <ColorSchemeToggle />
                <LanguageSwitcher size="sm" />
              </div>
            </nav>
          </details>
          <div className="hidden items-center gap-1 sm:flex sm:gap-2">
            <ColorSchemeToggle />
            <LanguageSwitcher size="sm" />
          </div>
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="hidden min-h-11 rounded-lg px-3 lg:inline-flex"
          >
            <Link to={href("/auth/sign-in")}>{common.actions.signIn}</Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="min-h-11 rounded-lg px-3 max-[359px]:hidden sm:px-4"
          >
            <Link to={href("/auth/sign-up")}>{hero.primaryCta}</Link>
          </Button>
        </div>
      </Container>
    </header>
  );
}

type LandingMainProps = {
  caregivers: LandingCopy["caregivers"];
  common: CommonCopy;
  cta: LandingCopy["cta"];
  footer: LandingCopy["footer"];
  hero: LandingCopy["hero"];
  howItWorks: LandingCopy["howItWorks"];
  language: LanguageCode;
  patients: LandingCopy["patients"];
  testimonials: LandingCopy["testimonials"];
};

function LandingMain({
  caregivers,
  common,
  cta,
  footer,
  hero,
  howItWorks,
  language,
  patients,
  testimonials,
}: LandingMainProps) {
  return (
    <main id="main-content" className="flex-1">
      <HeroSection hero={hero} summary={footer.description} />
      <TrustSection hero={hero} />
      <PatientsSection language={language} patients={patients} />
      <CaregiversSection caregivers={caregivers} language={language} />
      <HowItWorksSection howItWorks={howItWorks} language={language} />
      <TestimonialsSection language={language} testimonials={testimonials} />
      <CtaSection common={common} cta={cta} primaryCta={hero.primaryCta} />
    </main>
  );
}

type HeroSectionProps = {
  hero: LandingCopy["hero"];
  summary: string;
};

function HeroSection({ hero, summary }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden">
      <Container
        maxWidth="7xl"
        className="grid items-center gap-10 py-10 sm:py-12 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-12 lg:gap-12 lg:py-12"
      >
        <div className="lg:col-span-7">
          <h1>
            <span className="mb-5 block font-mono font-semibold text-primary text-xs uppercase tracking-[0.16em] dark:text-blue-400">
              {hero.title}
            </span>
            <span className="block max-w-2xl text-balance font-semibold text-[2.75rem] leading-[1.02] tracking-[-0.045em] sm:text-[3.5rem] lg:text-5xl xl:text-[3.5rem]">
              {hero.highlight}
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-base text-muted-foreground leading-relaxed sm:text-lg">
            {summary}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              size="xl"
              asChild
              className="min-h-12 w-full rounded-lg px-6 sm:w-auto"
            >
              <Link to={href("/auth/sign-up")}>
                {hero.primaryCta}
                <ArrowRightIcon className="size-5 rtl:rotate-180" aria-hidden />
              </Link>
            </Button>
            <Button
              size="xl"
              variant="outline"
              asChild
              className="min-h-12 w-full rounded-lg px-6 sm:w-auto"
            >
              <Link to={`#${HOW_IT_WORKS_ID}`}>{hero.secondaryCta}</Link>
            </Button>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-xl lg:col-span-5 lg:max-w-none">
          <div
            className="absolute -end-4 -bottom-4 h-2/3 w-2/3 rounded-2xl bg-primary/12 dark:bg-primary/20"
            aria-hidden
          />
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border/70 bg-muted lg:aspect-auto lg:h-[clamp(24rem,60dvh,38rem)]">
            <img
              src={HERO_IMAGE_PATH}
              srcSet={HERO_IMAGE_SRC_SET}
              sizes={HERO_IMAGE_SIZES}
              alt=""
              aria-hidden
              width={900}
              height={1142}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center dark:brightness-[0.82] dark:saturate-[0.88]"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}

type TrustSectionProps = {
  hero: LandingCopy["hero"];
};

function TrustSection({ hero }: TrustSectionProps) {
  return (
    <section
      aria-labelledby="landing-trust-heading"
      className="border-border/70 border-y"
    >
      <Container
        maxWidth="7xl"
        className="grid gap-8 py-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-center lg:py-10"
      >
        <div>
          <h2 id="landing-trust-heading" className="sr-only">
            {hero.badge}
          </h2>
          <p className="max-w-2xl text-pretty text-foreground leading-relaxed sm:text-lg">
            {hero.description}
          </p>
        </div>
        <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {hero.trustBadges.map((badge: string) => (
            <li key={badge} className="flex items-start gap-3 text-sm">
              <CheckCircle2Icon
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden
              />
              <span className="text-muted-foreground leading-relaxed">
                {badge}
              </span>
            </li>
          ))}
        </ul>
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
    <section id="patients" className="scroll-mt-20 py-20 sm:py-24 lg:py-28">
      <Container maxWidth="7xl">
        <div className="max-w-3xl">
          <h2 className="text-balance font-semibold text-3xl tracking-[-0.03em] sm:text-4xl lg:text-5xl">
            {patients.heading}
          </h2>
          <p className="mt-5 max-w-2xl text-pretty text-base text-muted-foreground leading-relaxed sm:text-lg">
            {patients.description}
          </p>
        </div>
        <div className="mt-12 grid items-start gap-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-muted">
            <img
              src={PATIENT_IMAGE_PATH}
              srcSet={PATIENT_IMAGE_SRC_SET}
              sizes={PATIENT_IMAGE_SIZES}
              alt=""
              aria-hidden
              width={1280}
              height={853}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] h-full w-full object-cover dark:brightness-[0.8] dark:saturate-[0.85]"
            />
          </div>
          <div id="features" key={language} className="md:pt-2">
            {PATIENT_FEATURES.map((feature, index) => {
              const copy = patients.features[feature.key];
              const Icon = feature.icon;
              return (
                <article
                  key={feature.key}
                  className={cn(
                    "grid grid-cols-[auto_1fr] gap-4 border-border/70 border-t py-6",
                    index === 0 && "border-t-0 pt-0",
                    index === PATIENT_FEATURES.length - 1 && "pb-0",
                  )}
                >
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-lg">
                      {copy.title}
                    </h3>
                    <p className="mt-2 text-muted-foreground text-sm leading-relaxed">
                      {copy.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}

type CaregiversSectionProps = {
  caregivers: LandingCopy["caregivers"];
  language: LanguageCode;
};

function CaregiversSection({ caregivers, language }: CaregiversSectionProps) {
  const leadCopy = caregivers.features.guidelineAnalysis;
  const secondaryFeatures = CAREGIVER_FEATURES.filter(
    (feature) => feature.key !== "guidelineAnalysis",
  );

  return (
    <section
      id="caregivers"
      className="scroll-mt-20 bg-muted/35 py-20 sm:py-24 lg:py-28"
    >
      <Container maxWidth="7xl">
        <div className="max-w-3xl">
          <p className="mb-4 font-mono font-semibold text-primary text-xs uppercase tracking-[0.16em] dark:text-blue-400">
            {caregivers.badge}
          </p>
          <h2 className="text-balance font-semibold text-3xl tracking-[-0.03em] sm:text-4xl lg:text-5xl">
            {caregivers.heading}
          </h2>
          <p className="mt-5 max-w-2xl text-pretty text-base text-muted-foreground leading-relaxed sm:text-lg">
            {caregivers.description}
          </p>
        </div>
        <div
          key={language}
          className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-12"
        >
          <article className="overflow-hidden rounded-2xl border border-border/70 bg-card md:col-span-2 lg:col-span-7 lg:row-span-2">
            <img
              src={CAREGIVER_IMAGE_PATH}
              srcSet={CAREGIVER_IMAGE_SRC_SET}
              sizes={CAREGIVER_IMAGE_SIZES}
              alt=""
              aria-hidden
              width={1280}
              height={853}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-full object-cover dark:brightness-[0.8] dark:saturate-[0.85]"
            />
            <div className="p-6 sm:p-8">
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BookOpenCheckIcon className="size-5" aria-hidden />
              </div>
              <h3 className="mt-5 font-semibold text-foreground text-xl">
                {leadCopy.title}
              </h3>
              <p className="mt-3 max-w-2xl text-muted-foreground leading-relaxed">
                {leadCopy.description}
              </p>
            </div>
          </article>
          {secondaryFeatures.map((feature) => {
            const copy = caregivers.features[feature.key];
            const Icon = feature.icon;
            const isAccent = feature.tone === "accent";
            const isWide = feature.layout === "wide";
            return (
              <article
                key={feature.key}
                className={cn(
                  "rounded-2xl border border-border/70 p-6 sm:p-7",
                  feature.tone === "tinted" && "bg-primary/[0.07]",
                  feature.tone === "plain" && "bg-card",
                  isWide &&
                    "md:col-span-2 lg:col-span-12 lg:grid lg:grid-cols-[auto_minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-7",
                  isAccent && "bg-primary text-primary-foreground",
                  !isWide && "lg:col-span-5",
                )}
              >
                <div
                  className={cn(
                    "flex size-11 items-center justify-center rounded-xl",
                    isAccent
                      ? "bg-primary-foreground/12 text-primary-foreground"
                      : "bg-primary/10 text-primary",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </div>
                <h3
                  className={cn(
                    "mt-5 font-semibold text-lg lg:mt-0",
                    isAccent ? "text-primary-foreground" : "text-foreground",
                  )}
                >
                  {copy.title}
                </h3>
                <p
                  className={cn(
                    "mt-3 text-sm leading-relaxed lg:mt-0",
                    isAccent
                      ? "text-primary-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {copy.description}
                </p>
              </article>
            );
          })}
        </div>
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
    <section
      id={HOW_IT_WORKS_ID}
      className="scroll-mt-20 py-20 sm:py-24 lg:py-28"
    >
      <Container maxWidth="7xl">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-12">
          <div className="rounded-2xl bg-primary p-7 text-primary-foreground sm:p-10 lg:p-12">
            <h2 className="text-balance font-semibold text-3xl tracking-[-0.03em] sm:text-4xl">
              {howItWorks.heading}
            </h2>
            <p className="mt-5 max-w-xl text-pretty text-primary-foreground leading-relaxed sm:text-lg">
              {howItWorks.description}
            </p>
          </div>
          <ol key={language} className="lg:py-2">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const copy = howItWorks.steps[step.key];
              const Icon = step.icon;
              return (
                <li
                  key={step.key}
                  className={cn(
                    "grid grid-cols-[auto_1fr] gap-4 border-border/70 border-t py-7 sm:grid-cols-[auto_minmax(0,0.75fr)_minmax(0,1.25fr)] sm:gap-6",
                    index === 0 && "border-t-0 pt-0",
                    index === HOW_IT_WORKS_STEPS.length - 1 && "pb-0",
                  )}
                >
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <h3 className="font-semibold text-foreground text-lg">
                    {copy.title}
                  </h3>
                  <p className="col-start-2 text-muted-foreground text-sm leading-relaxed sm:col-start-auto">
                    {copy.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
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
    <section className="bg-muted/35 py-20 sm:py-24 lg:py-28">
      <Container maxWidth="7xl">
        <div className="max-w-3xl">
          <h2 className="text-balance font-semibold text-3xl tracking-[-0.03em] sm:text-4xl lg:text-5xl">
            {testimonials.heading}
          </h2>
          <p className="mt-5 max-w-2xl text-pretty text-base text-muted-foreground leading-relaxed sm:text-lg">
            {testimonials.description}
          </p>
        </div>
        <div
          key={language}
          className="mt-12 grid gap-4 md:grid-cols-2 md:items-stretch"
        >
          {TESTIMONIALS.map((key, index) => {
            const copy = testimonials.list[key];
            return (
              <article
                key={key}
                className={cn(
                  "flex min-h-0 flex-col justify-between rounded-2xl border border-border/70 bg-card p-6 sm:p-8",
                  index === 0 &&
                    "bg-primary/[0.07] md:row-span-2 md:p-10 lg:min-h-[26rem] lg:justify-center",
                )}
              >
                <blockquote
                  className={cn(
                    "text-pretty text-foreground leading-relaxed",
                    index === 0 ? "text-lg sm:text-xl" : "text-base",
                  )}
                >
                  {copy.quote}
                </blockquote>
                <div className="mt-8">
                  <p className="font-semibold text-primary text-sm dark:text-blue-400">
                    {copy.author}
                  </p>
                  <p className="mt-1 text-muted-foreground text-sm">
                    {copy.role}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

type CtaSectionProps = {
  common: CommonCopy;
  cta: LandingCopy["cta"];
  primaryCta: string;
};

function CtaSection({ common, cta, primaryCta }: CtaSectionProps) {
  return (
    <section id="cta" className="scroll-mt-20 py-20 sm:py-24">
      <Container maxWidth="7xl">
        <div className="grid gap-8 rounded-2xl border border-primary/20 bg-primary/[0.07] px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:px-12">
          <div>
            <h2 className="max-w-3xl text-balance font-semibold text-3xl tracking-[-0.03em] sm:text-4xl lg:text-5xl">
              {cta.heading}
            </h2>
            <p className="mt-5 max-w-2xl text-pretty text-muted-foreground leading-relaxed sm:text-lg">
              {cta.description}
            </p>
            <p className="mt-5 text-muted-foreground text-sm">{cta.footnote}</p>
          </div>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
            <Button
              size="xl"
              asChild
              className="min-h-12 w-full rounded-lg px-6 sm:w-auto"
            >
              <Link to={href("/auth/sign-up")}>
                {primaryCta}
                <ArrowRightIcon className="size-5 rtl:rotate-180" aria-hidden />
              </Link>
            </Button>
            <Link
              to={href("/auth/sign-in")}
              className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 font-medium text-foreground text-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {common.actions.signIn}
            </Link>
          </div>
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
    <footer className="border-border/70 border-t bg-background py-12 sm:py-16">
      <Container maxWidth="7xl">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <div className="mb-4">
              <AppLogo />
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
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
        <div className="mt-12 border-border/70 border-t pt-8 text-muted-foreground text-sm leading-relaxed">
          <p className="max-w-5xl">{legalText}</p>
        </div>
      </Container>
    </footer>
  );
}
