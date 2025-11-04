import {
  ArrowRightIcon,
  CheckCircleIcon,
  HeartHandshakeIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { href, Link } from "react-router";

import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { AppInfo } from "~/lib/config";
import type { Route } from "./+types";

const forPatients = [
  {
    icon: HeartHandshakeIcon,
    title: "Invite Your Care Team",
    description:
      "Bring family and friends into your health journey. One-click invitations with full control over who sees what.",
  },
  {
    icon: MessageSquareIcon,
    title: "Stay Connected",
    description:
      "Secure messaging with your caregivers. Share updates, ask questions, and coordinate care—all in one place.",
  },
  {
    icon: SparklesIcon,
    title: "AI That Understands You",
    description:
      "Your personal health assistant explains test results, preps you for appointments, and answers questions 24/7.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Your Data, Your Control",
    description:
      "Track everything in one secure place. Upload documents, log symptoms, monitor biomarkers. You decide who has access.",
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
    icon: SparklesIcon,
    title: "AI Assistant for Caregivers",
    description:
      "Get data-driven insights, trend analysis, and prep for doctor visits. Know what questions to ask.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Secure & Private",
    description:
      "Access only what patients share with you. Everything is encrypted and HIPAA-ready.",
  },
];

const testimonials = [
  {
    quote:
      "Finally, a way to keep my sister updated without endless phone calls. She can see my lab results and we can message right in the app.",
    author: "Sarah M.",
    role: "Cancer Patient",
  },
  {
    quote:
      "As a caregiver for my mom, Polaris helps me track her medications and symptoms. The AI assistant helps me understand what's normal and what needs attention.",
    author: "David L.",
    role: "Family Caregiver",
  },
  {
    quote:
      "I can finally sleep knowing my dad's caregivers have access to his health info. The messaging feature means I'm always in the loop.",
    author: "Jennifer K.",
    role: "Daughter & Remote Caregiver",
  },
];

const howItWorks = [
  {
    step: "1",
    title: "Create Your Account",
    description:
      "Sign up as a patient or caregiver. It takes less than 2 minutes.",
  },
  {
    step: "2",
    title: "Connect Your Care Team",
    description:
      "Patients: Invite family, friends, or caregivers. Caregivers: Accept invitations from patients.",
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
    { title: `${AppInfo.name} · Your Health, Your Care Team, Together` },
    {
      name: "description",
      content:
        "Empower patients and caregivers to coordinate care together. Secure messaging, AI assistance, and complete health tracking in one platform.",
    },
  ];
};

export default function LandingRoute() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-gradient-to-b from-background via-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-50 border-border/40 border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <AppLogo />
            <span className="font-semibold text-lg tracking-tight">
              {AppInfo.name}
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <ColorSchemeToggle />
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
              <Badge
                variant="outline"
                className="mb-6 border-primary/50 bg-primary/5 text-primary"
              >
                🎉 Now with Caregiver Support
              </Badge>
              <h1 className="mb-6 font-bold text-5xl leading-tight tracking-tight sm:text-6xl lg:text-7xl">
                Your health journey,
                <br />
                <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  powered by your care team
                </span>
              </h1>
              <p className="mb-8 text-lg text-muted-foreground leading-relaxed sm:text-xl">
                Polaris brings patients and caregivers together. Track health
                data, message securely, and coordinate care—all in one
                beautiful, easy-to-use platform.
              </p>
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button size="lg" asChild className="w-full sm:w-auto">
                  <Link to={href("/auth/sign-up")}>
                    Start Free Today
                    <ArrowRightIcon className="ml-2 size-5" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="w-full sm:w-auto"
                >
                  <Link to="#how-it-works">See How It Works</Link>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-muted-foreground text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircleIcon className="size-5 text-primary" />
                  <span>Free to start</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircleIcon className="size-5 text-primary" />
                  <span>No credit card needed</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircleIcon className="size-5 text-primary" />
                  <span>HIPAA-ready security</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* For Patients Section */}
        <section className="bg-muted/30 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 text-center">
              <Badge variant="outline" className="mb-4">
                For Patients
              </Badge>
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                Take control of your health journey
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Everything you need to manage your health and keep your loved
                ones informed—in one secure place.
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {forPatients.map((feature) => (
                <div
                  key={feature.title}
                  className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-shadow hover:shadow-md"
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
                </div>
              ))}
            </div>
            <div className="mt-12 text-center">
              <Button size="lg" asChild>
                <Link to={href("/auth/sign-up")}>
                  Get Started as a Patient
                  <ArrowRightIcon className="ml-2 size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* For Caregivers Section */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 text-center">
              <Badge variant="outline" className="mb-4">
                For Caregivers
              </Badge>
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                Support the ones you love with confidence
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Whether you're caring for family or friends, Polaris gives you
                the tools and insights to provide the best support possible.
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {forCaregivers.map((feature) => (
                <div
                  key={feature.title}
                  className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm transition-shadow hover:shadow-md"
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
                </div>
              ))}
            </div>
            <div className="mt-12 text-center">
              <Button size="lg" variant="outline" asChild>
                <Link to={href("/auth/sign-up")}>
                  Join as a Caregiver
                  <ArrowRightIcon className="ml-2 size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* How It Works */}
        {/* biome-ignore lint/correctness/useUniqueElementIds: static ID for anchor link navigation */}
        <section
          id="how-it-works"
          className="bg-muted/30 px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-16 text-center">
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                Get started in minutes
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                No complicated setup. No training required. Just sign up and
                start coordinating care.
              </p>
            </div>
            <div className="grid gap-8 lg:grid-cols-3">
              {howItWorks.map((item, index) => (
                <div key={item.step} className="relative">
                  <div className="flex flex-col items-center text-center">
                    <div className="mb-6 flex size-16 items-center justify-center rounded-full border-4 border-primary/20 bg-primary font-bold text-3xl text-primary-foreground">
                      {item.step}
                    </div>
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
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-16 text-center">
              <h2 className="mb-4 font-bold text-3xl sm:text-4xl">
                Loved by patients and caregivers
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Real stories from real people using Polaris to coordinate care.
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((testimonial) => (
                <div
                  key={testimonial.author}
                  className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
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
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="mb-6 font-bold text-3xl sm:text-4xl lg:text-5xl">
              Ready to transform how you coordinate care?
            </h2>
            <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
              Join thousands of patients and caregivers already using Polaris to
              manage health together.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button size="lg" asChild className="w-full sm:w-auto">
                <Link to={href("/auth/sign-up")}>
                  Start Free Today
                  <ArrowRightIcon className="ml-2 size-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="w-full sm:w-auto"
              >
                <Link to={href("/auth/sign-in")}>Sign In</Link>
              </Button>
            </div>
            <p className="mt-6 text-muted-foreground text-sm">
              Free to start • No credit card required • Cancel anytime
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-border/40 border-t bg-background/80 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-3">
                <AppLogo />
                <span className="font-semibold text-lg">{AppInfo.name}</span>
              </div>
              <p className="text-muted-foreground text-sm">
                Empowering patients and caregivers to coordinate care together.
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
                    For Caregivers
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
