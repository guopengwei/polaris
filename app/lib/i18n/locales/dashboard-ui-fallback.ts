import { en } from "./en";

// New dashboard safety and navigation copy falls back to English until each
// locale receives a reviewed translation. Keeping the keys explicit preserves
// dictionary-shape checks while existing localized keys override these values.
export const adminDashboardUiFallback = {
  sectionNavigationLabel: "Dashboard sections",
  platformOverview: {
    title: "Platform overview",
    description: "Account and access health across Polaris.",
    totalAccounts: {
      title: "Total accounts",
      helper: "All registered Polaris identities",
    },
    patientAccounts: {
      title: "Patient accounts",
      helper: "Patient and managed-patient identities",
    },
    caregiverAccounts: {
      title: "Caregiver accounts",
      helper: "Support and clinical caregiver identities",
    },
    restrictedAccounts: {
      title: "Restricted accounts",
      helper: "Accounts requiring access review",
    },
  },
  researchOperations: {
    title: "Research operations",
    description: "Campaign, consent, export, and payout workload.",
  },
  confirmations: {
    cancel: "Cancel",
    status: {
      title: "Change campaign status?",
      description: 'Change "{campaign}" to {status}.',
      confirm: "Change status",
    },
    payout: {
      title: "Queue campaign payouts?",
      description:
        'Queue {count} pending reward entries for "{campaign}". This can create a payment batch.',
      confirm: "Queue payouts",
    },
    export: {
      title: "Request patient export?",
      description:
        'Request a governed export for {patient} in "{campaign}". Consent will be checked again.',
      confirm: "Request export",
    },
  },
} as const;

export const patientOverviewMobileSummaryFallback = {
  withFlaggedBiomarkers: "Your lab results need attention: {count} flagged.",
} as const;

// Clinical safety wording needs reviewed translation as one indivisible unit.
// Keep the complete English contract explicit in every locale until that
// review is complete, rather than mixing partial translations in one result.
export const clinicalTrialResultsExperienceFallback =
  en.dashboard.trials.resultsExperience;
