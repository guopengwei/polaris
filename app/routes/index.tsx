import { motion } from "framer-motion";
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
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { AppInfo } from "~/lib/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import {
  FadeIn,
  MotionListItem,
  ScaleIn,
  ScrollReveal,
  StaggerGrid,
} from "~/lib/motion";
import { fadeInUp, hoverLift } from "~/lib/motion/patterns";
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

export const meta: Route.MetaFunction = () => {
  return [
    {
      title: `${AppInfo.name} · Navigate Your Treatment Journey with AI & Support`,
    },
    {
      name: "description",
      content:
        "Advanced AI continuously analyzes the latest research and matches you with clinical trials. Combined with your support team, Polaris helps you find better treatment options and navigate your health journey with confidence.",
    },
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

  return (
    <div className="relative flex min-h-dvh flex-col bg-gradient-to-b from-background via-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-50 border-border/40 border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/">
            <AppLogo />
          </Link>
          <div className="flex items-center gap-3">
            <ColorSchemeToggle />
            <LanguageSwitcher size="sm" />
            <Button asChild variant="ghost">
              <Link to={href("/auth/sign-in")}>{common.actions.signIn}</Link>
            </Button>
            <Button asChild size="sm">
              <Link to={href("/auth/sign-up")}>
                {common.actions.getStarted}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pt-20 pb-28 sm:px-6 lg:px-8">
          <div className="-z-10 absolute inset-0 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.primary.100),transparent)] opacity-20 dark:opacity-10" />
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-3xl text-center">
              <FadeIn delay={0.1}>
                <Badge
                  variant="outline"
                  className="mb-6 border-primary/50 bg-primary/5 text-primary"
                >
                  {hero.badge}
                </Badge>
              </FadeIn>
              <motion.h1
                {...fadeInUp({ delay: 0.2 })}
                className="mb-6 font-bold text-5xl leading-tight tracking-tight sm:text-6xl lg:text-7xl"
              >
                {hero.title}
                <br />
                <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  {hero.highlight}
                </span>
              </motion.h1>
              <motion.p
                {...fadeInUp({ delay: 0.3 })}
                className="mb-8 text-lg text-muted-foreground leading-relaxed sm:text-xl"
              >
                {hero.description}
              </motion.p>
              <motion.div
                {...fadeInUp({ delay: 0.4 })}
                className="flex flex-col items-center justify-center gap-4 sm:flex-row"
              >
                <motion.div {...hoverLift} className="w-full sm:w-auto">
                  <Button size="lg" asChild className="w-full">
                    <Link to={href("/auth/sign-up")}>
                      {hero.primaryCta}
                      <ArrowRightIcon className="ml-2 size-5" />
                    </Link>
                  </Button>
                </motion.div>
                <motion.div {...hoverLift} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    asChild
                    className="w-full"
                  >
                    <Link to={`#${howItWorksId}`}>{hero.secondaryCta}</Link>
                  </Button>
                </motion.div>
              </motion.div>
              <motion.div
                {...fadeInUp({ delay: 0.5 })}
                className="mt-8 flex flex-wrap items-center justify-center gap-6 text-muted-foreground text-sm"
              >
                {hero.trustBadges.map((badge: string, index: number) => (
                  <motion.div
                    key={badge}
                    {...fadeInUp({ delay: 0.6 + index * 0.1 })}
                    className="flex items-center gap-2"
                  >
                    <CheckCircleIcon className="size-5 text-primary" />
                    <span>{badge}</span>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        {/* For Patients Section */}
        <section className="bg-muted/30 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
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
              key={language}
              staggerDelay={0.15}
              className="grid grid-cols-1 gap-8 md:grid-cols-3"
            >
              {PATIENT_FEATURES.map((feature) => {
                const copy = patients.features[feature.key];
                const Icon = feature.icon;
                return (
                  <MotionListItem key={feature.key}>
                    <motion.div
                      {...hoverLift}
                      className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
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
                    </motion.div>
                  </MotionListItem>
                );
              })}
            </StaggerGrid>
            <ScrollReveal delay={0.3} className="mt-12 text-center">
              <motion.div {...hoverLift} className="inline-block">
                <Button size="lg" asChild>
                  <Link to={href("/auth/sign-up")}>
                    {patients.cta}
                    <ArrowRightIcon className="ml-2 size-4" />
                  </Link>
                </Button>
              </motion.div>
            </ScrollReveal>
          </div>
        </section>

        {/* For Support Teams Section */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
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
                  <MotionListItem key={feature.key}>
                    <motion.div
                      {...hoverLift}
                      className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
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
                    </motion.div>
                  </MotionListItem>
                );
              })}
            </StaggerGrid>
            <ScrollReveal delay={0.3} className="mt-12 text-center">
              <motion.div {...hoverLift} className="inline-block">
                <Button size="lg" variant="outline" asChild>
                  <Link to={href("/auth/sign-up")}>
                    {caregivers.cta}
                    <ArrowRightIcon className="ml-2 size-4" />
                  </Link>
                </Button>
              </motion.div>
            </ScrollReveal>
          </div>
        </section>

        {/* How It Works */}
        <section
          id={howItWorksId}
          className="bg-muted/30 px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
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
                  <MotionListItem key={stepKey} className="relative">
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
                  </MotionListItem>
                );
              })}
            </StaggerGrid>
          </div>
        </section>

        {/* Testimonials */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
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
                  <MotionListItem key={key}>
                    <motion.div
                      {...hoverLift}
                      className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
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
                    </motion.div>
                  </MotionListItem>
                );
              })}
            </StaggerGrid>
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 px-4 py-20 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-4xl text-center">
            <motion.h2
              {...fadeInUp({ delay: 0.1 })}
              className="mb-6 font-bold text-3xl sm:text-4xl lg:text-5xl"
            >
              {cta.heading}
            </motion.h2>
            <motion.p
              {...fadeInUp({ delay: 0.2 })}
              className="mb-8 text-lg text-muted-foreground sm:text-xl"
            >
              {cta.description}
            </motion.p>
            <motion.div
              {...fadeInUp({ delay: 0.3 })}
              className="flex flex-col items-center justify-center gap-4 sm:flex-row"
            >
              <motion.div {...hoverLift} className="w-full sm:w-auto">
                <Button size="lg" asChild className="w-full">
                  <Link to={href("/auth/sign-up")}>
                    {cta.primaryCta}
                    <ArrowRightIcon className="ml-2 size-5" />
                  </Link>
                </Button>
              </motion.div>
              <motion.div {...hoverLift} className="w-full sm:w-auto">
                <Button size="lg" variant="outline" asChild className="w-full">
                  <Link to={href("/auth/sign-in")}>{cta.secondaryCta}</Link>
                </Button>
              </motion.div>
            </motion.div>
            <motion.p
              {...fadeInUp({ delay: 0.4 })}
              className="mt-6 text-muted-foreground text-sm"
            >
              {cta.footnote}
            </motion.p>
          </ScrollReveal>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-border/40 border-t bg-background/80 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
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
                  <Link to="#" className="hover:text-foreground">
                    {footer.product.links.patients}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    {footer.product.links.support}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    {footer.product.links.features}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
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
                  <Link to="#" className="hover:text-foreground">
                    {footer.company.links.about}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    {footer.company.links.privacy}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    {footer.company.links.terms}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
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
                  <Link
                    to="docs/operations/local-development.md"
                    reloadDocument
                    className="hover:text-foreground"
                  >
                    {footer.support.links.docs}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    {footer.support.links.help}
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    {footer.support.links.contact}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-border/60 border-t pt-8 text-center text-muted-foreground text-sm">
            <p>{legalText}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
