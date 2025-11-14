import { BarChartIcon, BellIcon, CalendarIcon, MailIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { useToast } from "~/components/ui/toast";
import {
  useNotificationPreferences,
  useTestEmail,
} from "~/lib/hooks/use-email-notifications";
import type { NotificationPreference } from "~/lib/services/email-notifications.server";
import { cn } from "~/lib/utils";
import { useTranslations } from "~/lib/i18n/context";

interface NotificationPreferencesProps {
  className?: string;
}

export function NotificationPreferences({
  className,
}: NotificationPreferencesProps) {
  const { preferences, isLoading, updatePreferences } =
    useNotificationPreferences();
  const t = useTranslations().dashboard.settings?.pages.email;
  const { mutateAsync: sendTestEmail, isPending: isTestEmailPending } =
    useTestEmail();
  const { success, error } = useToast();

  const [localPreferences, setLocalPreferences] = useState(preferences);
  const [hasChanges, setHasChanges] = useState(false);
  const digestTimeId = useId();

  useEffect(() => {
    if (!preferences) return;
    if (hasChanges) return;
    setLocalPreferences(preferences);
  }, [preferences, hasChanges]);

  const handleCategoryToggle = (
    category: keyof NonNullable<typeof localPreferences>["categories"],
  ) => {
    setLocalPreferences((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        categories: {
          ...prev.categories,
          [category]: !prev.categories[category],
        },
      };
      setHasChanges(true);
      return updated;
    });
  };

  const handleFrequencyChange = (
    frequency: NotificationPreference["frequency"],
  ) => {
    setLocalPreferences((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, frequency };
      setHasChanges(true);
      return updated;
    });
  };

  const handleDigestTimeChange = (digestTime: string) => {
    setLocalPreferences((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, digestTime };
      setHasChanges(true);
      return updated;
    });
  };

  const handleSave = async () => {
    if (!localPreferences) return;

    try {
      await updatePreferences.mutateAsync({
        ...localPreferences,
      });
      setHasChanges(false);
      success("Notification preferences updated successfully");
    } catch (err) {
      error("Failed to update preferences");
      if (err instanceof Error) {
        console.error(`Failed to update preferences: ${err.message}`);
      } else {
        console.error("Failed to update preferences", err);
      }
    }
  };

  const handleTestEmail = async () => {
    try {
      await sendTestEmail({
        template: "test_notification",
        data: {
          firstName: "Test User",
          email: localPreferences?.email || "",
        },
      });
      success("Test email sent successfully");
    } catch (err) {
      if (err instanceof Error) {
        console.error("Failed to send test email", err);
      }
      error("Failed to send test email");
    }
  };

  if (isLoading || !localPreferences) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellIcon className="h-5 w-5" />
            Notification Preferences
          </CardTitle>
          <CardDescription>
            Manage your email notification settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-8 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellIcon className="h-5 w-5" />
            {t?.title ?? "Notification Preferences"}
          </CardTitle>
          <CardDescription>
            {t?.description ??
              "Choose which notifications you'd like to receive and how often"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Email Settings */}
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="font-medium text-base">
                {t?.enableLabel ?? "Email Notifications"}
              </Label>
              <p className="text-muted-foreground text-sm">
                {t?.enableDescription ??
                  "Receive notifications via email at"}{" "}
                {localPreferences.email}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleTestEmail}
                disabled={isTestEmailPending || !localPreferences.enabled}
              >
                {isTestEmailPending ? "Sending..." : "Test Email"}
              </Button>
              <Switch
                checked={localPreferences.enabled}
                onCheckedChange={(enabled) => {
                  setLocalPreferences((prev) =>
                    prev ? { ...prev, enabled } : prev,
                  );
                  setHasChanges(true);
                }}
              />
            </div>
          </div>

          {/* Frequency Settings */}
          <div className="space-y-3">
            <Label className="font-medium text-base">
              {t?.frequencyLabel ?? "Email Frequency"}
            </Label>
            <Select
              value={localPreferences.frequency}
              onValueChange={(value) =>
                handleFrequencyChange(
                  value as NotificationPreference["frequency"],
                )
              }
              disabled={!localPreferences.enabled}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="immediate">
                  <div className="flex items-center gap-2">
                    <MailIcon className="h-4 w-4" />
                    {t?.frequencyOptions.instant ?? "Send immediately"}
                  </div>
                </SelectItem>
                <SelectItem value="daily">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="h-4 w-4" />
                    {t?.frequencyOptions.daily ?? "Daily digest"}
                  </div>
                </SelectItem>
                <SelectItem value="weekly">
                  <div className="flex items-center gap-2">
                    <BarChartIcon className="h-4 w-4" />
                    {t?.frequencyOptions.weekly ?? "Weekly summary"}
                  </div>
                </SelectItem>
                <SelectItem value="never">
                  {t?.frequencyOptions.never ?? "Never"}
                </SelectItem>
              </SelectContent>
            </Select>

            {(localPreferences.frequency === "daily" ||
              localPreferences.frequency === "weekly") && (
              <div className="space-y-2">
                <Label htmlFor={digestTimeId}>
                  {t?.digestTimeLabel ?? "Digest Time"}
                </Label>
                <Input
                  id={digestTimeId}
                  type="time"
                  value={localPreferences.digestTime || "09:00"}
                  onChange={(e) => handleDigestTimeChange(e.target.value)}
                  disabled={!localPreferences.enabled}
                />
              </div>
            )}
          </div>

          {/* Category Settings */}
          <div className="space-y-4">
            <Label className="font-medium text-base">
              {t?.categoriesLabel ?? "Notification Categories"}
            </Label>
            <div className="space-y-3">
              <CategoryItem
                title={t?.categories.appointments.name ?? "Appointments"}
                description={
                  t?.categories.appointments.description ??
                  "Appointment reminders and confirmations"
                }
                icon={<CalendarIcon className="h-4 w-4" />}
                enabled={localPreferences.categories.appointments}
                onToggle={() => handleCategoryToggle("appointments")}
                disabled={!localPreferences.enabled}
              />
              <CategoryItem
                title={t?.categories.documents.name ?? "Documents"}
                description={
                  t?.categories.documents.description ??
                  "New documents and medical records"
                }
                icon={<MailIcon className="h-4 w-4" />}
                enabled={localPreferences.categories.documents}
                onToggle={() => handleCategoryToggle("documents")}
                disabled={!localPreferences.enabled}
              />
              <CategoryItem
                title={t?.categories.messages.name ?? "Messages"}
                description={
                  t?.categories.messages.description ??
                  "New messages from healthcare providers"
                }
                icon={<BellIcon className="h-4 w-4" />}
                enabled={localPreferences.categories.messages}
                onToggle={() => handleCategoryToggle("messages")}
                disabled={!localPreferences.enabled}
              />
              <CategoryItem
                title={t?.categories.biomarkers.name ?? "Biomarkers"}
                description={
                  t?.categories.biomarkers.description ??
                  "Lab results and health metrics"
                }
                icon={<BarChartIcon className="h-4 w-4" />}
                enabled={localPreferences.categories.biomarkers}
                onToggle={() => handleCategoryToggle("biomarkers")}
                disabled={!localPreferences.enabled}
              />
              <CategoryItem
                title={t?.categories.system.name ?? "System Updates"}
                description={
                  t?.categories.system.description ??
                  "Platform updates and maintenance notices"
                }
                icon={<BellIcon className="h-4 w-4" />}
                enabled={localPreferences.categories.system}
                onToggle={() => handleCategoryToggle("system")}
                disabled={!localPreferences.enabled}
              />
              <CategoryItem
                title={t?.categories.marketing.name ?? "Marketing"}
                description={
                  t?.categories.marketing.description ??
                  "Health tips and platform features"
                }
                icon={<MailIcon className="h-4 w-4" />}
                enabled={localPreferences.categories.marketing}
                onToggle={() => handleCategoryToggle("marketing")}
                disabled={!localPreferences.enabled}
              />
            </div>
          </div>

          {/* Save Button */}
          {hasChanges && (
            <div className="flex items-center justify-between border-t pt-4">
              <p className="text-muted-foreground text-sm">
                You have unsaved changes
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setLocalPreferences(preferences);
                    setHasChanges(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={updatePreferences.isPending}
                >
                  {updatePreferences.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface CategoryItemProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  enabled: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

function CategoryItem({
  title,
  description,
  icon,
  enabled,
  onToggle,
  disabled = false,
}: CategoryItemProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-4">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "rounded-md p-2",
            enabled
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground",
          )}
        >
          {icon}
        </div>
        <div>
          <h4 className="font-medium">{title}</h4>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
      </div>
      <Switch
        checked={enabled}
        onCheckedChange={onToggle}
        disabled={disabled}
      />
    </div>
  );
}
