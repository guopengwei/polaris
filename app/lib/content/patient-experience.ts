export const LandingContent = {
  hero: {
    title: "A calmer companion for every cancer journey.",
    subtitle:
      "Polaris gathers your records, highlights what needs attention, and keeps your support team aligned so decisions feel grounded—not rushed.",
    primaryCta: { label: "Sign in", to: "/auth/sign-in" },
    secondaryCta: { label: "Explore the journey", to: "#journey" },
    reassurance:
      "Patient-owned data • HIPAA-aligned • Built with oncologist guidance",
  },
  promises: [
    {
      title: "Understand every document",
      body: "Plain-language insights and clinical context turn discharge notes, pathology reports, and lab slips into next steps you can act on.",
    },
    {
      title: "Stay ahead together",
      body: "See upcoming appointments, tasks, and biomarker changes at a glance—then share a briefing with the people supporting you.",
    },
    {
      title: "Ask with confidence",
      body: "Polaris assistant explains results, drafts talking points, and remembers what your team discussed so you never start from scratch.",
    },
  ],
  journey: {
    heading: "How Polaris walks beside you",
    lead: "From the first upload to every follow-up, we reduce the noise so you can breathe.",
    steps: [
      {
        stage: "01",
        title: "Gather & organise",
        description:
          "Upload PDFs, scans, or snapshots from email. Polaris keeps the originals safe and builds a structured record automatically.",
        helper:
          "Bring everything you already have—no manual data entry required.",
      },
      {
        stage: "02",
        title: "See what matters",
        description:
          "Key lab values, treatment milestones, and AI summaries sit side-by-side so you always know the latest.",
        helper:
          "Timeline, biomarker trends, and documents stay synchronised for you and your care team.",
      },
      {
        stage: "03",
        title: "Prepare for visits",
        description:
          "Generate visit briefings with questions to ask, changes to mention, and NCCN-aligned guidance to review.",
        helper:
          "Download or share the briefing securely with anyone attending the appointment.",
      },
      {
        stage: "04",
        title: "Share & decide together",
        description:
          "Invite support team members into a controlled workspace, or contribute anonymised data to research on your terms.",
        helper:
          "You choose who sees what—consent is granular, revocable, and logged.",
      },
    ],
  },
  careNetwork: {
    heading: "Support for your team, too",
    lead: "Cancer doesn’t happen to one person. Polaris keeps everyone aligned without creating more work for you.",
    points: [
      {
        title: "Shared briefings",
        body: "Send a tailored summary to family or friends so they arrive informed and ready to help.",
      },
      {
        title: "Private notes",
        body: "Capture how you’re feeling, add questions, or record doctor advice—support team members see only what you share.",
      },
      {
        title: "Emergency clarity",
        body: "Print or export a one-page treatment overview for urgent visits or new specialists.",
      },
    ],
    note: "Switch between patient and support team modes anytime. Polaris adapts language, suggestions, and alerts to match the role you’re in.",
  },
  metrics: [
    { label: "Minutes saved before appointments", value: "36" },
    { label: "Documents translated into plain language", value: "1,200+" },
    {
      label: "Support team members invited to Polaris workspaces",
      value: "900+",
    },
  ],
  trust: {
    heading: "Built to earn your trust",
    lead: "We combine modern AI with clinical safeguards so you always know where insights come from.",
    badges: [
      {
        label: "Data stays yours",
        body: "Patient-owned storage with explicit consent controls, encrypted at rest and in transit.",
      },
      {
        label: "Explainable AI",
        body: "Every recommendation cites the source document, NCCN guidance, or trial criteria that informed it.",
      },
      {
        label: "Expert-aligned",
        body: "Developed with oncology experts and aligned to NCCN standards so conversations stay evidence-based.",
      },
    ],
  },
  dataTransparency: {
    heading: "Your data, under your control",
    description:
      "We designed Polaris so you can see exactly how your information is used and change your mind at any time.",
    points: [
      {
        title: "One consent cockpit",
        body: "Review every research request, revoke access instantly, and see payment status in real time.",
      },
      {
        title: "Audit-ready history",
        body: "Every document download, AI run, and support team share is logged so you can reference it or export it later.",
      },
      {
        title: "Transparent AI costs",
        body: "We surface token usage and processing details so you understand where automation helps and what it costs.",
      },
    ],
  },
  testimonial: {
    quote:
      "Polaris turned a folder full of files into a clear story of my care. My sister and I finally feel prepared walking into every visit.",
    attribution: "Maya & Lina, navigating Stage II breast cancer together",
  },
  outro: {
    heading: "Ready to feel calmer about what’s next?",
    body: "Create your secure workspace, invite the people who support you, and let Polaris handle the organisation.",
    primaryCta: { label: "Create an account", to: "/auth/sign-up" },
    secondaryCta: { label: "Sign in", to: "/auth/sign-in" },
    note: "No payment required. Bring the records you already have—we’ll meet you there.",
  },
} as const;

export const DashboardContent = {
  todaysBriefTitle: "Today’s Polaris overview",
  todaysBriefLead:
    "Here’s the latest on your paperwork, appointments, and health signals. Take what you need and come back anytime.",
  assistantTagline:
    "Polaris assistant can summarise documents, explain lab changes, and draft talking points for your next visit.",
  metricLabels: {
    pendingDocuments: "Items awaiting review",
    upcomingEvents: "Appointments scheduled",
    assistantStatus: "Guideline analysis status",
    totalDocuments: "Documents organised",
    careTeam: "People in your care circle",
    biomarkers: "Health signals tracked",
    assistantResponses: "AI answers this week",
  },
  aiSummaryCallToActions: [
    "Review recent documents",
    "Check your health signals",
    "Log how you’re feeling",
  ],
  encouragement:
    "Progress isn’t a straight line. Polaris keeps things organised so you can focus on resting when you need to.",
} as const;

export const ReminderContent = {
  title: "Stay gently on track",
  description:
    "Set the cadence and channels that feel supportive—email summaries, SMS nudges, or in-app check-ins.",
  cadenceLabels: {
    daily: "Daily check-in",
    weekly: "Weekly recap",
    monthly: "Monthly overview",
  },
  channelDescriptions: {
    email:
      "Email reminders gather new documents, upcoming appointments, and lab highlights.",
    sms: "SMS nudges arrive softly when you’re away from your computer.",
    push: "Push notifications appear when you’re signed in on the web app.",
  },
  previewHeading: "Sample reminder",
  previewBody:
    "Good morning! One new lab result is ready to review. Tomorrow at 2:30 PM: Oncology follow-up at North Clinic. Tap to open your documents in Polaris.",
} as const;
