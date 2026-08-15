import type { ReactNode } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

type SecondOpinionDisplayShellProps = {
  embeddedInWorkspace: boolean;
  showReportHeader: boolean;
  showViewModeToggle: boolean;
  title: string;
  generatedLabel: string;
  actions: ReactNode;
  viewModeToggle: ReactNode;
  children: ReactNode;
};

export function SecondOpinionDisplayShell({
  embeddedInWorkspace,
  showReportHeader,
  showViewModeToggle,
  title,
  generatedLabel,
  actions,
  viewModeToggle,
  children,
}: SecondOpinionDisplayShellProps) {
  return (
    <Card
      className={
        embeddedInWorkspace
          ? "gap-0 border-0 bg-transparent py-0 shadow-none print:border-none print:shadow-none"
          : "report-surface print:border-none print:shadow-none"
      }
    >
      <CardHeader
        className={embeddedInWorkspace ? "px-0 print:hidden" : "print:hidden"}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            {showReportHeader ? (
              <CardTitle className="font-semibold text-xl">{title}</CardTitle>
            ) : null}
            <CardDescription>{generatedLabel}</CardDescription>
          </div>
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        </div>
      </CardHeader>
      <CardContent className={embeddedInWorkspace ? "px-0" : undefined}>
        <div className="print:hidden">
          <div className="space-y-6 pt-4">
            {showViewModeToggle ? viewModeToggle : null}
            {children}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
