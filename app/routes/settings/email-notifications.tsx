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
import { getNotificationPreferencesForUser } from "~/lib/services/email-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/email-notifications";

export const meta: Route.MetaFunction = () => [
  { title: "Email Notifications" },
];

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  const preferences = await getNotificationPreferencesForUser(user.id);
  return data({ preferences });
}

export default function EmailNotificationSettingsRoute({
  loaderData: { preferences },
}: Route.ComponentProps) {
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

  const categoryLabels: Record<keyof typeof categories, string> = {
    appointments: "Appointments",
    documents: "Documents",
    messages: "Messages",
    biomarkers: "Biomarkers",
    tasks: "Tasks & Reminders",
    system: "System Notifications",
    marketing: "Marketing & Updates",
  };

  const categoryDescriptions: Record<keyof typeof categories, string> = {
    appointments: "Receive notifications about upcoming appointments",
    documents: "Get notified when new documents are uploaded",
    messages: "Alerts for new messages from your care team",
    biomarkers: "Notifications for biomarker results and alerts",
    tasks: "Reminders for tasks and due dates",
    system: "Important system updates and account notifications",
    marketing: "Product updates, tips, and newsletters",
  };

  return (
    <SettingsLayout
      title="Email Notifications"
      description="Manage your email notification preferences and subscription."
    >
      <div className="space-y-6 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="size-4" /> Email Settings
            </CardTitle>
            <CardDescription>
              Configure how and when you receive email notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="font-medium text-base">
                    Enable Email Notifications
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    Receive email notifications from Polaris
                  </p>
                </div>
                <Checkbox
                  checked={enabled}
                  onCheckedChange={(checked) => setEnabled(Boolean(checked))}
                />
              </div>

              {enabled && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor={frequencyId}>Notification Frequency</Label>
                    <Select
                      value={frequency}
                      onValueChange={(value) =>
                        setFrequency(
                          value as "immediate" | "daily" | "weekly" | "never",
                        )
                      }
                    >
                      <SelectTrigger id={frequencyId}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="immediate">
                          Immediate - Send emails as events happen
                        </SelectItem>
                        <SelectItem value="daily">
                          Daily Digest - Once per day
                        </SelectItem>
                        <SelectItem value="weekly">
                          Weekly Digest - Once per week
                        </SelectItem>
                        <SelectItem value="never">
                          Never - Disable all emails
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-muted-foreground text-xs">
                      Choose how often you want to receive notifications
                    </p>
                  </div>

                  {(frequency === "daily" || frequency === "weekly") && (
                    <div className="space-y-2">
                      <Label htmlFor={digestTimeId}>Digest Time</Label>
                      <Input
                        id={digestTimeId}
                        type="time"
                        value={digestTime}
                        onChange={(e) => setDigestTime(e.target.value)}
                        className="max-w-[200px]"
                      />
                      <p className="text-muted-foreground text-xs">
                        What time would you like to receive your digest?
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {enabled && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BellIcon className="size-4" /> Notification Categories
              </CardTitle>
              <CardDescription>
                Choose which types of notifications you want to receive.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(categories).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-start justify-between space-x-4"
                  >
                    <div className="space-y-0.5">
                      <Label className="font-medium">
                        {categoryLabels[key as keyof typeof categories]}
                      </Label>
                      <p className="text-muted-foreground text-sm">
                        {categoryDescriptions[key as keyof typeof categories]}
                      </p>
                    </div>
                    <Checkbox
                      checked={Boolean(value)}
                      onCheckedChange={(checked) =>
                        setCategories({
                          ...categories,
                          [key]: Boolean(checked),
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </div>
    </SettingsLayout>
  );
}
