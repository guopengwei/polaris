import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { DoctorQuestion } from "~/lib/guideline/contract";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
  },
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      guidelines: {
        components: {
          doctorQuestions: {
            title: "Doctor questions",
            howToUse: {
              title: "How to use",
              description: "Bring these to your next visit.",
            },
            copyAll: "Copy all",
            critical: {
              title: "Critical",
              description: "Highest priority",
            },
            important: {
              title: "Important",
              description: "Discuss soon",
            },
            helpful: {
              title: "Helpful",
              description: "Nice to cover",
            },
            noQuestions: "No questions",
            whyMatters: "Why this matters",
            copy: "Copy",
            copied: "Copied",
            toasts: {
              questionCopied: "Question copied to clipboard",
              allCopied: "All questions copied to clipboard",
            },
          },
        },
      },
    },
  }),
}));

vi.mock("~/components/ui/markdown", () => ({
  Markdown: ({ children }: { children: string }) => <div>{children}</div>,
}));

vi.mock("~/components/guideline/utils", () => ({
  InfoCallout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PriorityBadge: ({ priority }: { priority: string }) => (
    <span>{priority}</span>
  ),
  SectionCard: ({
    children,
    title,
  }: {
    children: ReactNode;
    title: string;
  }) => (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  ),
}));

import { DoctorQuestionsTab } from "~/components/guideline/DoctorQuestionsTab";

describe("DoctorQuestionsTab", () => {
  it("keeps grouped numbering stable when questions are bucketed by priority", () => {
    const questions: DoctorQuestion[] = [
      {
        priority: "helpful",
        question: "Helpful question",
        context: "Helpful context",
      },
      {
        priority: "critical",
        question: "Critical question",
        context: "Critical context",
      },
      {
        priority: "important",
        question: "Important question",
        context: "Important context",
      },
    ];

    render(<DoctorQuestionsTab questions={questions} />);

    expect(screen.getByText("1. Critical question")).toBeDefined();
    expect(screen.getByText("2. Important question")).toBeDefined();
    expect(screen.getByText("3. Helpful question")).toBeDefined();
  });
});
