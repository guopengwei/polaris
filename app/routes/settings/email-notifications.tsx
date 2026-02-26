import { BellIcon, Mail } from "lucide-react";
import { useId, useState } from "react";
import { data, useFetcher } from "react-router";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { getNotificationPreferencesForUser } from "~/lib/services/email-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/email-notifications";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).dashboard.settings.pages.email.title;
  return [{ title }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const preferences = await getNotificationPreferencesForUser(user.id);
  return data({ preferences });
}

export default function EmailNotificationSettingsRoute({
  loaderData: { preferences },
}: Route.ComponentProps) {
  const t = useTranslations().dashboard.settings.pages.email;
  const fetcher = useFetcher();
  const frequencyId = useId();
  const digestTimeId = useId();
  const [enabled, setEnabled] = useState(preferences.enabled);
  const [frequency, setFrequency] = useState(preferences.frequency);
  const [digestTime, setDigestTime] = useState(
    preferences.digestTime || "09:00",
  );
  const [categories, setCategories] = useState(preferences.categories);

  const isSaving = fetcher.state !== "idle";

  const handleSave = async () => {
    const response = await fetch("/api/notifications/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: preferences.email,
        enabled,
        frequency,
        digestTime,
        categories,
      }),
    });

    if (response.ok) {
      // Show success message
      window.location.reload();
    }
  };

  return (
    <SettingsLayout title={t.title} description={t.description}>
      <div className="space-y-6 px-4 py-6 sm:px-6">
        <Card className="border-border/60 bg-background/70 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="size-4" /> {t.cardTitle}
            </CardTitle>
            <CardDescription>{t.cardDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex min-h-16 items-center justify-between rounded-xl border border-border/60 bg-background/70 px-4 py-3">
                <div className="space-y-0.5">
                  <Label className="font-medium text-base">
                    {t.enableLabel}
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    {t.enableDescription}
                  </p>
                </div>
                <Checkbox
                  checked={enabled}
                  className="size-5"
                  onCheckedChange={(checked) => setEnabled(Boolean(checked))}
                />
              </div>

              {enabled && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor={frequencyId}>{t.frequencyLabel}</Label>
                    <Select
                      value={frequency}
                      onValueChange={(value) =>
                        setFrequency(
                          value as "immediate" | "daily" | "weekly" | "never",
                        )
                      }
                    >
                      <SelectTrigger id={frequencyId} className="min-h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="immediate">
                          {t.frequencyOptions.instant}
                        </SelectItem>
                        <SelectItem value="daily">
                          {t.frequencyOptions.daily}
                        </SelectItem>
                        <SelectItem value="weekly">
                          {t.frequencyOptions.weekly}
                        </SelectItem>
                        <SelectItem value="never">
                          {t.frequencyOptions.never}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-muted-foreground text-xs">
                      {t.frequencyHelp}
                    </p>
                  </div>

                  {(frequency === "daily" || frequency === "weekly") && (
                    <div className="space-y-2">
                      <Label htmlFor={digestTimeId}>{t.digestTimeLabel}</Label>
                      <Input
                        id={digestTimeId}
                        type="time"
                        className="min-h-11 max-w-[220px]"
                        value={digestTime}
                        onChange={(e) => setDigestTime(e.target.value)}
                      />
                      <p className="text-muted-foreground text-xs">
                        {t.digestTimeHelp}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {enabled && (
          <Card className="border-border/60 bg-background/70 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BellIcon className="size-4" /> {t.categoriesLabel}
              </CardTitle>
              <CardDescription>{t.categoriesDescription}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(categories).map(([key, value]) => {
                  const categoryKey = key as keyof typeof categories;
                  const categoryCopy = t.categories[categoryKey];
                  return (
                    <div
                      key={key}
                      className="flex min-h-16 items-start justify-between space-x-4 rounded-xl border border-border/60 bg-background/70 px-4 py-3"
                    >
                      <div className="space-y-0.5">
                        <Label className="font-medium">
                          {categoryCopy.name}
                        </Label>
                        <p className="text-muted-foreground text-sm">
                          {categoryCopy.description}
                        </p>
                      </div>
                      <Checkbox
                        checked={Boolean(value)}
                        className="size-5"
                        onCheckedChange={(checked) =>
                          setCategories({
                            ...categories,
                            [key]: Boolean(checked),
                          })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            className="min-h-11 px-5"
            disabled={isSaving}
          >
            {isSaving ? t.saving : t.save}
          </Button>
        </div>
      </div>
    </SettingsLayout>
  );
}
