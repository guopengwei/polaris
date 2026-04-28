import { FileTextIcon, GraduationCapIcon } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { managedPatientRoutes } from "~/lib/routes";

type ProxyPatient = {
  id: string;
  name: string | null;
  preferredName: string | null;
};

type ProfessionalToolsPanelProps = {
  proxyPatients: ProxyPatient[];
};

function getPatientName(patient: ProxyPatient, fallback: string) {
  return patient.preferredName ?? patient.name ?? fallback;
}

export function ProfessionalToolsPanel({
  proxyPatients,
}: ProfessionalToolsPanelProps) {
  const t = useTranslations().dashboard.caregiver.professionalTools;

  return (
    <Card className="border-border/60 bg-muted/20">
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-lg">{t.title}</CardTitle>
          <Badge variant="default">{t.badge}</Badge>
        </div>
        <p className="text-muted-foreground text-sm">{t.description}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-border/60 bg-background p-4">
            <div className="flex items-center gap-2">
              <FileTextIcon className="size-4 text-primary" aria-hidden />
              <p className="font-medium text-sm">{t.hisExportTitle}</p>
            </div>
            <p className="mt-2 text-muted-foreground text-sm">
              {t.hisExportDescription}
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-background p-4">
            <div className="flex items-center gap-2">
              <GraduationCapIcon className="size-4 text-primary" aria-hidden />
              <p className="font-medium text-sm">{t.patientEducationTitle}</p>
            </div>
            <p className="mt-2 text-muted-foreground text-sm">
              {t.patientEducationDescription}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="font-medium text-sm">{t.launchTitle}</p>
          {proxyPatients.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              {proxyPatients.map((patient) => (
                <Button key={patient.id} asChild variant="outline">
                  <Link to={managedPatientRoutes.explore(patient.id)}>
                    {t.launchLabel.replace(
                      "{name}",
                      getPatientName(patient, t.patientNameFallback),
                    )}
                  </Link>
                </Button>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">{t.noProxyPatients}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
