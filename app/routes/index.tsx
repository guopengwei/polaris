import {
  ArrowRightIcon,
  BrainCircuitIcon,
  CheckCircleIcon,
  FlaskConicalIcon,
  HeartHandshakeIcon,
  MessageSquareIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { href, Link } from "react-router";

import { AppLogo } from "~/components/app-logo";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { AppInfo } from "~/lib/config";
import type { Route } from "./+types";

const forPatients = [
  {
    icon: BrainCircuitIcon,
    title: "AI-Powered Research Analysis",
    description:
      "Our advanced AI continuously analyzes the latest research, clinical guidelines, and treatment options—working 24/7 to identify opportunities for better outcomes.",
  },
  {
    icon: FlaskConicalIcon,
    title: "Smart Trial Matching",
    description:
      "Get automatically matched with clinical trials that could offer better treatment options. Our AI evaluates your health profile against thousands of trials in real-time.",
  },
  {
    icon: HeartHandshakeIcon,
    title: "Your Support Team, Always There",
    description:
      "You're never alone in your journey. Invite family and friends to help navigate appointments, track treatments, and make informed decisions together.",
  },
  {
    icon: SparklesIcon,
    title: "Your Personal Health Navigator",
    description:
      "An AI assistant that knows your complete health story—explains test results, prepares you for doctor visits, and helps you understand your treatment options.",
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
    title: "AI Assistant for Support Teams",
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
          <Link to="/" className="flex items-center gap-3">
            <AppLogo />
            <span className="font-semibold text-lg tracking-tight">
              {AppInfo.name}
            </span>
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
              <Badge
                variant="outline"
                className="mb-6 border-primary/50 bg-primary/5 text-primary"
              >
                AI-Driven Research & Trial Matching
              </Badge>
              <h1 className="mb-6 font-bold text-5xl leading-tight tracking-tight sm:text-6xl lg:text-7xl">
                Navigate your treatment journey
                <br />
                <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  with confidence and hope
                </span>
              </h1>
              <p className="mb-8 text-lg text-muted-foreground leading-relaxed sm:text-xl">
                Polaris combines advanced AI research analysis with your
                dedicated support team to help you find better treatment
                options. Our system continuously analyzes the latest clinical
                research and matches you with trials that could change your
                outcome.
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
                We're here to help you find better treatment options
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Combining cutting-edge AI research analysis with the support of
                your loved ones, Polaris guides you through every step of your
                treatment journey—from understanding your diagnosis to finding
                clinical trials that could offer hope.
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

        {/* AI System Highlight Section */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <Badge variant="outline" className="mb-4">
                  Advanced AI Technology
                </Badge>
                <h2 className="mb-6 font-bold text-3xl sm:text-4xl">
                  Our AI never stops working for you
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    While you focus on your health, our advanced AI system is
                    constantly analyzing:
                  </p>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                      <CheckCircleIcon className="mt-1 size-5 shrink-0 text-primary" />
                      <span>
                        <strong className="text-foreground">
                          Latest Clinical Research:
                        </strong>{" "}
                        Scanning thousands of new studies daily to identify
                        breakthrough treatments and emerging therapies
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircleIcon className="mt-1 size-5 shrink-0 text-primary" />
                      <span>
                        <strong className="text-foreground">
                          Clinical Trial Matching:
                        </strong>{" "}
                        Evaluating your health profile against active clinical
                        trials to find opportunities that could offer better
                        outcomes
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircleIcon className="mt-1 size-5 shrink-0 text-primary" />
                      <span>
                        <strong className="text-foreground">
                          Treatment Guidelines:
                        </strong>{" "}
                        Comparing your care plan against the latest clinical
                        guidelines to ensure you're getting optimal treatment
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircleIcon className="mt-1 size-5 shrink-0 text-primary" />
                      <span>
                        <strong className="text-foreground">
                          Personalized Insights:
                        </strong>{" "}
                        Translating complex medical data into clear, actionable
                        information tailored to your unique situation
                      </span>
                    </li>
                  </ul>
                </div>
                <div className="mt-8">
                  <Button size="lg" asChild>
                    <Link to={href("/auth/sign-up")}>
                      Experience AI-Powered Care
                      <ArrowRightIcon className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>
              </div>
              <div className="relative">
                <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-primary/5 via-background to-primary/10 p-8 shadow-lg">
                  <div className="space-y-6">
                    <div className="flex items-start gap-4 rounded-xl border border-border/60 bg-background p-4 shadow-sm">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <SearchIcon className="size-5 text-primary" />
                      </div>
                      <div>
                        <div className="mb-1 font-semibold text-foreground text-sm">
                          Research Analysis
                        </div>
                        <div className="text-muted-foreground text-xs">
                          Analyzing 12,847 new studies this week
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-4 rounded-xl border border-border/60 bg-background p-4 shadow-sm">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <FlaskConicalIcon className="size-5 text-primary" />
                      </div>
                      <div>
                        <div className="mb-1 font-semibold text-foreground text-sm">
                          Trial Matching
                        </div>
                        <div className="text-muted-foreground text-xs">
                          Found 3 relevant clinical trials for your profile
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-4 rounded-xl border border-border/60 bg-background p-4 shadow-sm">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <BrainCircuitIcon className="size-5 text-primary" />
                      </div>
                      <div>
                        <div className="mb-1 font-semibold text-foreground text-sm">
                          Personalized Insights
                        </div>
                        <div className="text-muted-foreground text-xs">
                          New treatment guideline update available
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* For Support Teams Section */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 text-center">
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
                  Join the Support Team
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
                Real stories of hope and better outcomes
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Patients and families who discovered new treatment options
                through Polaris's AI-driven research and trial matching.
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
              Start your journey to better treatment options today
            </h2>
            <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
              Join patients who are discovering new hope through AI-driven
              research analysis and clinical trial matching—backed by the
              support of their loved ones every step of the way.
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
