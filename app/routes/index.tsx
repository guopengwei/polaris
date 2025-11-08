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
import { href, Link } from "react-router";

import { AppLogo } from "~/components/app-logo";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { AppInfo } from "~/lib/config";
import {
  FadeIn,
  MotionListItem,
  ScaleIn,
  ScrollReveal,
  StaggerGrid,
} from "~/lib/motion";
import {
  buttonPulse,
  fadeInUp,
  hoverLift,
  staggerItem,
} from "~/lib/motion/patterns";
import type { Route } from "./+types";

const forPatients = [
  {
    icon: BrainCircuitIcon,
    title: "Personalized AI Health Companion",
    description:
      "Your AI assistant understands your complete health story. It analyzes research, explains test results, prepares you for doctor visits, and identifies personalized treatment options and clinical trials.",
  },
  {
    icon: HeartHandshakeIcon,
    title: "Your Support Team, Always There",
    description:
      "You're never alone. Invite family and friends to help navigate appointments, track treatments, and make informed decisions together.",
  },
  {
    icon: FileTextIcon,
    title: "Centralized Document Hub",
    description:
      "Securely upload, organize, and share all your medical documents. From lab results to imaging reports, have everything in one place for easy access.",
  },
];

const forCaregivers = [
  {
    icon: UsersIcon,
    title: "Monitor Multiple Patients",
    description:
      "Dashboard view of all patients who've invited you. See status at a glance, no calls or texts needed.",
  },
  {
    icon: MessageSquareIcon,
    title: "Coordinate Care Seamlessly",
    description:
      "Direct messaging with patients. Get real-time updates on symptoms, medications, and appointments.",
  },
  {
    icon: BrainCircuitIcon,
    title: "AI Assistant for Support Teams",
    description:
      "Get data-driven insights, trend analysis, and prep for doctor visits. Know what questions to ask.",
  },
];

const testimonials = [
  {
    quote:
      "Polaris matched me with a clinical trial I never would have found on my own. The AI explained how it could help my specific case, and my family was there to help me make the decision. It gave us hope.",
    author: "Sarah M.",
    role: "Cancer Patient",
  },
  {
    quote:
      "The AI research analysis found a new treatment approach that my mom's doctor hadn't mentioned yet. We brought it to her appointment and it completely changed her treatment plan for the better.",
    author: "David L.",
    role: "Supporting His Mother",
  },
  {
    quote:
      "Every week, Polaris shows us the latest research relevant to my dad's condition. We feel empowered knowing we're not missing out on potentially life-changing treatments. The support team dashboard keeps our whole family informed.",
    author: "Jennifer K.",
    role: "Daughter & Care Coordinator",
  },
];

const howItWorks = [
  {
    step: "1",
    title: "Create Your Account",
    description:
      "Sign up as a patient or support team member. It takes less than 2 minutes.",
  },
  {
    step: "2",
    title: "Connect Your Care Team",
    description:
      "Patients: Invite family, friends, or support team members. Support team: Accept invitations from patients.",
  },
  {
    step: "3",
    title: "Start Managing Health Together",
    description:
      "Upload documents, track symptoms, message securely, and get AI-powered insights.",
  },
];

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

export default function LandingRoute() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-gradient-to-b from-background via-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-50 border-border/40 border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/">
            <AppLogo />
          </Link>
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost">
              <Link to={href("/auth/sign-in")}>Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link to={href("/auth/sign-up")}>Get Started Free</Link>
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
                  AI-Driven Research & Trial Matching
                </Badge>
              </FadeIn>
              <motion.h1
                {...fadeInUp({ delay: 0.2 })}
                className="mb-6 font-bold text-5xl leading-tight tracking-tight sm:text-6xl lg:text-7xl"
              >
                Master Your Health Journey
                <br />
                <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  Powered by AI, Driven by You
                </span>
              </motion.h1>
              <motion.p
                {...fadeInUp({ delay: 0.3 })}
                className="mb-8 text-lg text-muted-foreground leading-relaxed sm:text-xl"
              >
                Polaris puts you and your family in control. Our AI provides the
                deep, personalized insights you need to move beyond passive
                acceptance and make confident, informed decisions about your
                health. It's your journey. Lead it.
              </motion.p>
              <motion.div
                {...fadeInUp({ delay: 0.4 })}
                className="flex flex-col items-center justify-center gap-4 sm:flex-row"
              >
                <motion.div {...hoverLift} className="w-full sm:w-auto">
                  <Button size="lg" asChild className="w-full">
                    <Link to={href("/auth/sign-up")}>
                      Start Free Today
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
                    <Link to="#how-it-works">See How It Works</Link>
                  </Button>
                </motion.div>
              </motion.div>
              <motion.div
                {...fadeInUp({ delay: 0.5 })}
                className="mt-8 flex flex-wrap items-center justify-center gap-6 text-muted-foreground text-sm"
              >
                <motion.div
                  {...fadeInUp({ delay: 0.6 })}
                  className="flex items-center gap-2"
                >
                  <CheckCircleIcon className="size-5 text-primary" />
                  <span>Free to start</span>
                </motion.div>
                <motion.div
                  {...fadeInUp({ delay: 0.7 })}
                  className="flex items-center gap-2"
                >
                  <CheckCircleIcon className="size-5 text-primary" />
                  <span>No credit card needed</span>
                </motion.div>
                <motion.div
                  {...fadeInUp({ delay: 0.8 })}
                  className="flex items-center gap-2"
                >
                  <CheckCircleIcon className="size-5 text-primary" />
                  <span>HIPAA-ready security</span>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* For Patients Section */}
        <section className="bg-muted/30 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <ScrollReveal className="mb-12 text-center">
              <Badge variant="outline" className="mb-4">
                For Patients
              </Badge>
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                We're here to help you find better treatment options
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Combining cutting-edge AI research analysis with the support of
                your loved ones, Polaris guides you through every step of your
                treatment journey—from understanding your diagnosis to finding
                clinical trials that could offer hope.
              </p>
            </ScrollReveal>
            <StaggerGrid
              staggerDelay={0.15}
              className="grid grid-cols-1 gap-8 md:grid-cols-3"
            >
              {forPatients.map((feature, index) => (
                <MotionListItem key={feature.title}>
                  <motion.div
                    {...hoverLift}
                    className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
                  >
                    <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                      <feature.icon className="size-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground text-lg">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {feature.description}
                    </p>
                  </motion.div>
                </MotionListItem>
              ))}
            </StaggerGrid>
            <ScrollReveal delay={0.3} className="mt-12 text-center">
              <motion.div {...hoverLift} className="inline-block">
                <Button size="lg" asChild>
                  <Link to={href("/auth/sign-up")}>
                    Get Started as a Patient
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
                For Support Teams
              </Badge>
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                Support the ones you love with confidence
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Whether you're caring for family or friends, Polaris gives you
                the tools and insights to provide the best support possible.
              </p>
            </ScrollReveal>
            <StaggerGrid
              staggerDelay={0.15}
              className="grid grid-cols-1 gap-8 md:grid-cols-3"
            >
              {forCaregivers.map((feature) => (
                <MotionListItem key={feature.title}>
                  <motion.div
                    {...hoverLift}
                    className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
                  >
                    <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                      <feature.icon className="size-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground text-lg">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {feature.description}
                    </p>
                  </motion.div>
                </MotionListItem>
              ))}
            </StaggerGrid>
            <ScrollReveal delay={0.3} className="mt-12 text-center">
              <motion.div {...hoverLift} className="inline-block">
                <Button size="lg" variant="outline" asChild>
                  <Link to={href("/auth/sign-up")}>
                    Join the Support Team
                    <ArrowRightIcon className="ml-2 size-4" />
                  </Link>
                </Button>
              </motion.div>
            </ScrollReveal>
          </div>
        </section>

        {/* How It Works */}
        {/* biome-ignore lint/correctness/useUniqueElementIds: static ID for anchor link navigation */}
        <section
          id="how-it-works"
          className="bg-muted/30 px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <ScrollReveal className="mb-16 text-center">
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                Get started in minutes
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                No complicated setup. No training required. Just sign up and
                start coordinating care.
              </p>
            </ScrollReveal>
            <StaggerGrid
              staggerDelay={0.2}
              className="grid gap-8 lg:grid-cols-3"
            >
              {howItWorks.map((item, index) => (
                <MotionListItem key={item.step} className="relative">
                  <div className="flex flex-col items-center text-center">
                    <ScaleIn delay={0.2 * index}>
                      <div className="mb-6 flex size-16 items-center justify-center rounded-full border-4 border-primary/20 bg-primary font-bold text-3xl text-primary-foreground">
                        {item.step}
                      </div>
                    </ScaleIn>
                    <h3 className="mb-3 font-semibold text-foreground text-xl">
                      {item.title}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  {index < howItWorks.length - 1 && (
                    <div className="-right-4 absolute top-8 hidden h-0.5 w-8 bg-primary/20 lg:block" />
                  )}
                </MotionListItem>
              ))}
            </StaggerGrid>
          </div>
        </section>

        {/* Testimonials */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <ScrollReveal className="mb-16 text-center">
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                Real stories of hope and better outcomes
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Patients and families who discovered new treatment options
                through Polaris's AI-driven research and trial matching.
              </p>
            </ScrollReveal>
            <StaggerGrid
              staggerDelay={0.15}
              className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3"
            >
              {testimonials.map((testimonial) => (
                <MotionListItem key={testimonial.author}>
                  <motion.div
                    {...hoverLift}
                    className="flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
                  >
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }, (_, i) => (
                        <span
                          key={`star-${testimonial.author}-${i}`}
                          className="text-lg text-primary"
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    <p className="text-foreground leading-relaxed">
                      "{testimonial.quote}"
                    </p>
                    <div className="mt-auto border-border/60 border-t pt-4">
                      <p className="font-semibold text-foreground text-sm">
                        {testimonial.author}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {testimonial.role}
                      </p>
                    </div>
                  </motion.div>
                </MotionListItem>
              ))}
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
              Start your journey to better treatment options today
            </motion.h2>
            <motion.p
              {...fadeInUp({ delay: 0.2 })}
              className="mb-8 text-lg text-muted-foreground sm:text-xl"
            >
              Join patients who are discovering new hope through AI-driven
              research analysis and clinical trial matching—backed by the
              support of their loved ones every step of the way.
            </motion.p>
            <motion.div
              {...fadeInUp({ delay: 0.3 })}
              className="flex flex-col items-center justify-center gap-4 sm:flex-row"
            >
              <motion.div {...hoverLift} className="w-full sm:w-auto">
                <Button size="lg" asChild className="w-full">
                  <Link to={href("/auth/sign-up")}>
                    Start Free Today
                    <ArrowRightIcon className="ml-2 size-5" />
                  </Link>
                </Button>
              </motion.div>
              <motion.div {...hoverLift} className="w-full sm:w-auto">
                <Button size="lg" variant="outline" asChild className="w-full">
                  <Link to={href("/auth/sign-in")}>Sign In</Link>
                </Button>
              </motion.div>
            </motion.div>
            <motion.p
              {...fadeInUp({ delay: 0.4 })}
              className="mt-6 text-muted-foreground text-sm"
            >
              Free to start • No credit card required • Cancel anytime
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
                Helping patients navigate their treatment journey with AI-driven
                research and the support of loved ones.
              </p>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                Product
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="#" className="hover:text-foreground">
                    For Patients
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    For Support Teams
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    Features
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    Pricing
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                Company
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="#" className="hover:text-foreground">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    Terms
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    Security
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                Support
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link
                    to="docs/operations/local-development.md"
                    reloadDocument
                    className="hover:text-foreground"
                  >
                    Documentation
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link to="#" className="hover:text-foreground">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-border/60 border-t pt-8 text-center text-muted-foreground text-sm">
            <p>
              © {new Date().getFullYear()} {AppInfo.name}. Built with Cloudflare
              Workers, Drizzle ORM, and React Router.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
