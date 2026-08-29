import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router";
import { PatientQueueCard } from "~/components/support/patient-queue-card";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { supportRoutes } from "~/lib/routes";
import type { PatientQueueItem } from "~/lib/types/support";

export function PriorityInbox({ items }: { items: PatientQueueItem[] }) {
  const translations = useTranslations();
  const t = translations.dashboard.caregiver.priorityInbox;

  if (items.length === 0) {
    return null;
  }

  return (
    <Card className="overflow-hidden border-border/70 bg-background shadow-sm">
      <CardHeader className="border-destructive/10 border-b bg-destructive/5">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 font-semibold text-destructive text-lg">
              {t.title}
            </CardTitle>
            <p className="text-muted-foreground text-sm">{t.description}</p>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to={supportRoutes.queue()}>
              {t.viewAll}
              <ArrowRightIcon className="ms-2 size-4 rtl:rotate-180" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="bg-muted/5 p-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <PatientQueueCard key={item.patientId} item={item} compact />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
