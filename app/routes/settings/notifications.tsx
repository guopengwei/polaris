import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { BellIcon } from "lucide-react";
import { useId } from "react";
import { data, Form, useLoaderData, useNavigation } from "react-router";
import { dataWithError, dataWithSuccess } from "remix-toast";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { Badge } from "~/components/ui/badge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useTranslations } from "~/lib/i18n/context";
import {
  normaliseSendMinutes,
  REMINDER_CADENCES,
  REMINDER_CHANNELS,
} from "~/lib/services/patient-reminders";
import {
  getReminderState,
  type ReminderState,
  reminderSettingsSchema,
  updateReminderSettings,
} from "~/lib/services/patient-reminders.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications";

const timezoneOptions = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
];

export const meta: Route.MetaFunction = () => [{ title: "Notifications" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  const reminders = await getReminderState(user.id);
  return data({ reminders });
}

function parseTimeToMinutes(value: string | null): number {
  if (!value) return 480;
  const [hoursStr, minutesStr] = value.split(":");
  const hours = Number.parseInt(hoursStr ?? "0", 10);
  const minutes = Number.parseInt(minutesStr ?? "0", 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 480;
  }
  return normaliseSendMinutes(hours * 60 + minutes);
}

function minutesToTimeString(minutes: number): string {
  const normalised = normaliseSendMinutes(minutes);
  const hours = Math.floor(normalised / 60)
    .toString()
    .padStart(2, "0");
  const mins = (normalised % 60).toString().padStart(2, "0");
  return `${hours}:${mins}`;
}

export async function action({ request, context: _context }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);

  const formData = await request.clone().formData();
  const intent = formData.get("intent");
  if (intent !== "update-preferences") {
    return dataWithError(null, "Unsupported action");
  }

  const enabled = formData.get("enabled") === "on";
  const cadence = String(formData.get("cadence") ?? "daily");
  const timezone = String(formData.get("timezone") ?? "UTC");
  const sendMinutes = parseTimeToMinutes(String(formData.get("sendTime")));
  const channels = formData.getAll("channels").map((value) => String(value));

  const result = reminderSettingsSchema.safeParse({
    enabled,
    cadence,
    sendMinutes,
    timezone,
    channels,
  });

  if (!result.success) {
    const firstIssue = result.error.issues.at(0);
    const message =
      firstIssue?.path?.[0] === "channels"
        ? (firstIssue.message ?? "Select at least one delivery channel.")
        : "Unable to update reminder preferences.";
    return dataWithError(result.error.format(), message);
  }

  await updateReminderSettings(user.id, result.data);
  return dataWithSuccess(null, "Reminder preferences updated.");
}

export default function NotificationSettingsRoute() {
  const { reminders } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state !== "idle";
  const t = useTranslations().dashboard.settings?.pages.notifications;
  const cadenceId = useId();
  const sendTimeId = useId();
  const timezoneId = useId();

  const { settings, deliveries } = reminders as ReminderState;
  const defaultTime = minutesToTimeString(settings.sendMinutes);

  return (
    <SettingsLayout
      title={t?.title ?? "Notifications"}
      description={t?.description}
    >
      <div className="space-y-6 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BellIcon className="size-4" />{" "}
              {t?.form?.cardTitle ?? "Reminder preferences"}
            </CardTitle>
            <CardDescription>
              {t?.form?.cardDescription ??
                "Configure cadence, delivery channels, and reminder times."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form method="POST" className="space-y-6">
              <input type="hidden" name="intent" value="update-preferences" />
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Checkbox name="enabled" defaultChecked={settings.enabled} />
                  {t?.form?.enableLabel ?? "Enable reminders"}
                </Label>
                <p className="text-muted-foreground text-xs">
                  {t?.form?.enableDescription ??
                    "Reminders include daily digests of documents, AI summaries, and trial matches."}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={cadenceId}>
                    {t?.form?.cadenceLabel ?? "Cadence"}
                  </Label>
                  <select
                    id={cadenceId}
                    name="cadence"
                    defaultValue={settings.cadence}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  >
                    {REMINDER_CADENCES.map((value) => (
                      <option key={value} value={value}>
                        {value === "daily"
                          ? (t?.form?.cadenceOptions.daily ?? "Daily")
                          : value === "weekly"
                            ? (t?.form?.cadenceOptions.weekly ?? "Weekly")
                            : (t?.form?.cadenceOptions.monthly ?? "Monthly")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={sendTimeId}>
                    {t?.form?.sendTimeLabel ?? "Reminder time (UTC)"}
                  </Label>
                  <Input
                    type="time"
                    id={sendTimeId}
                    name="sendTime"
                    defaultValue={defaultTime}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={timezoneId}>
                    {t?.form?.timezoneLabel ?? "Timezone"}
                  </Label>
                  <select
                    id={timezoneId}
                    name="timezone"
                    defaultValue={settings.timezone}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  >
                    {timezoneOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <p className="text-muted-foreground text-xs">
                    {t?.form?.timezoneFootnote ??
                      "Timezone selection is stored for future localisation."}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>{t?.form?.channelsLabel ?? "Delivery channels"}</Label>
                  <div className="flex flex-col gap-2">
                    {REMINDER_CHANNELS.map((channel) => (
                      <Label key={channel} className="flex items-center gap-2">
                        <Checkbox
                          name="channels"
                          value={channel}
                          defaultChecked={settings.channels.includes(channel)}
                        />
                        {channel === "email" &&
                          (t?.form?.channelNames.email ?? "Email")}
                        {channel === "sms" &&
                          (t?.form?.channelNames.sms ?? "SMS")}
                        {channel === "push" &&
                          (t?.form?.channelNames.push ?? "Push")}
                      </Label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? (t?.form?.saving ?? "Saving...")
                    : (t?.form?.save ?? "Save preferences")}
                </Button>
              </div>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t?.upcoming?.title ?? "Upcoming schedule"}
            </CardTitle>
            <CardDescription>
              {t?.upcoming?.description ??
                "Track the next planned send and recent deliveries."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border border-border/60 bg-muted/40 p-3 text-sm">
              <p className="font-medium">
                {t?.upcoming?.nextReminder ?? "Next reminder"}
              </p>
              {settings.nextRunAt ? (
                <p className="text-muted-foreground text-sm">
                  {format(parseISO(settings.nextRunAt), "PPP p")} ·{" "}
                  {formatDistanceToNowStrict(parseISO(settings.nextRunAt), {
                    addSuffix: true,
                  })}
                </p>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {t?.upcoming?.disabled ?? "Reminders are currently disabled."}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="font-medium text-sm">
                {t?.upcoming?.recentTitle ?? "Recent deliveries"}
              </p>
              {deliveries.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {t?.upcoming?.recentEmpty ??
                    "No reminder deliveries recorded yet."}
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Scheduled</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Sent</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliveries.map((delivery) => (
                      <TableRow key={delivery.id}>
                        <TableCell className="text-muted-foreground text-xs">
                          {format(parseISO(delivery.scheduledFor), "PPP p")}
                        </TableCell>
                        <TableCell className="text-xs capitalize">
                          {delivery.channel}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              delivery.status === "sent"
                                ? "default"
                                : delivery.status === "failed"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {delivery.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {delivery.sentAt
                            ? format(parseISO(delivery.sentAt), "PPP p")
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </SettingsLayout>
  );
}
