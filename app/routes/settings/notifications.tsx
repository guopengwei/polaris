import { BellIcon } from "lucide-react";
import { useId, useMemo } from "react";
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
import { StickyFormFooter } from "~/components/ui/sticky-form-footer";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  normaliseSendMinutes,
  REMINDER_CADENCES,
  REMINDER_CHANNELS,
} from "~/lib/services/patient-reminders";
import {
  createReminderSettingsSchema,
  getReminderState,
  type ReminderState,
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

export const meta: Route.MetaFunction = ({ matches }) => {
  const title =
    getMetaDictionary(matches).dashboard.settings.pages.notifications.title;
  return [{ title }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const reminders = await getReminderState(user.id);
  return data({ reminders });
}

function parseIsoDateTime(value: string) {
  const dateOnlyMatch = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const date = new Date(year, month, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : new Date(timestamp);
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
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const notificationsT =
    getMergedDictionary(language).dashboard.settings.pages.notifications;

  const formData = await request.clone().formData();
  const intent = formData.get("intent");
  if (intent !== "update-preferences") {
    return dataWithError(null, notificationsT.toasts.unsupportedAction);
  }

  const enabled = formData.get("enabled") === "on";
  const cadence = String(formData.get("cadence") ?? "daily");
  const timezone = String(formData.get("timezone") ?? "UTC");
  const sendMinutes = parseTimeToMinutes(String(formData.get("sendTime")));
  const channels = formData.getAll("channels").map((value) => String(value));

  const result = createReminderSettingsSchema({
    channelsRequiredMessage: notificationsT.toasts.channelsRequired,
  }).safeParse({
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
        ? notificationsT.toasts.channelsRequired
        : notificationsT.toasts.updateFailed;
    return dataWithError(result.error.format(), message);
  }

  await updateReminderSettings(user.id, result.data);
  return dataWithSuccess(null, notificationsT.toasts.updated);
}

export default function NotificationSettingsRoute() {
  const { reminders } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state !== "idle";
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const t = useTranslations().dashboard.settings.pages.notifications;
  const cadenceId = useId();
  const sendTimeId = useId();
  const timezoneId = useId();

  const { settings, deliveries } = reminders as ReminderState;
  const defaultTime = minutesToTimeString(settings.sendMinutes);
  const nativeSelectClassName =
    "w-full rounded-md border border-border bg-background px-3 py-2 text-sm " +
    "shadow-xs outline-none transition-colors focus-visible:ring-2 " +
    "focus-visible:ring-ring/50 focus-visible:ring-offset-2 " +
    "focus-visible:ring-offset-background min-h-11";

  const dateTimeFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
  }, [localeTag]);

  const formatDateTime = useMemo(() => {
    return (value: string) => {
      const date = parseIsoDateTime(value);
      return date ? dateTimeFormatter.format(date) : value;
    };
  }, [dateTimeFormatter]);

  return (
    <SettingsLayout title={t.title} description={t.description}>
      <div className="space-y-6 px-4 py-6 sm:px-6">
        <Card className="border-border/60 bg-background shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BellIcon className="size-4" /> {t.form.cardTitle}
            </CardTitle>
            <CardDescription>{t.form.cardDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form method="POST" className="space-y-6">
              <input type="hidden" name="intent" value="update-preferences" />
              <div className="rounded-xl border border-border/60 bg-background p-3 sm:p-4">
                <Label className="flex min-h-11 items-start gap-3">
                  <Checkbox
                    name="enabled"
                    className="mt-0.5 size-5"
                    defaultChecked={settings.enabled}
                  />
                  <span className="space-y-1">
                    <span className="font-medium text-sm">
                      {t.form.enableLabel}
                    </span>
                    <span className="block text-muted-foreground text-xs leading-relaxed">
                      {t.form.enableDescription}
                    </span>
                  </span>
                </Label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={cadenceId}>{t.form.cadenceLabel}</Label>
                  <select
                    id={cadenceId}
                    name="cadence"
                    defaultValue={settings.cadence}
                    className={nativeSelectClassName}
                  >
                    {REMINDER_CADENCES.map((value) => (
                      <option key={value} value={value}>
                        {value === "daily"
                          ? t.form.cadenceOptions.daily
                          : value === "weekly"
                            ? t.form.cadenceOptions.weekly
                            : t.form.cadenceOptions.monthly}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={sendTimeId}>{t.form.sendTimeLabel}</Label>
                  <Input
                    type="time"
                    id={sendTimeId}
                    name="sendTime"
                    className="min-h-11"
                    defaultValue={defaultTime}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={timezoneId}>{t.form.timezoneLabel}</Label>
                  <select
                    id={timezoneId}
                    name="timezone"
                    defaultValue={settings.timezone}
                    className={nativeSelectClassName}
                  >
                    {timezoneOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <p className="text-muted-foreground text-xs">
                    {t.form.timezoneFootnote}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>{t.form.channelsLabel}</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {REMINDER_CHANNELS.map((channel) => (
                      <Label
                        key={channel}
                        className="flex min-h-11 items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 transition-colors duration-200 hover:border-border"
                      >
                        <Checkbox
                          name="channels"
                          value={channel}
                          className="size-5"
                          defaultChecked={settings.channels.includes(channel)}
                        />
                        <span className="font-medium text-sm">
                          {channel === "email" && t.form.channelNames.email}
                          {channel === "sms" && t.form.channelNames.sms}
                          {channel === "push" && t.form.channelNames.push}
                        </span>
                      </Label>
                    ))}
                  </div>
                </div>
              </div>
              <StickyFormFooter>
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    className="min-h-11 w-full px-5 md:w-auto"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? t.form.saving : t.form.save}
                  </Button>
                </div>
              </StickyFormFooter>
            </Form>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-background shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">{t.upcoming.title}</CardTitle>
            <CardDescription>{t.upcoming.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border border-border/60 bg-muted/40 p-3 text-sm">
              <p className="font-medium">{t.upcoming.nextReminder}</p>
              {settings.nextRunAt ? (
                <p className="text-muted-foreground text-sm">
                  {formatDateTime(settings.nextRunAt)} ·{" "}
                  {formatRelativeTime(settings.nextRunAt)}
                </p>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {t.upcoming.disabled}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="font-medium text-sm">{t.upcoming.recentTitle}</p>
              {deliveries.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {t.upcoming.recentEmpty}
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        {t.upcoming.table.headers.scheduled}
                      </TableHead>
                      <TableHead>{t.upcoming.table.headers.channel}</TableHead>
                      <TableHead>{t.upcoming.table.headers.status}</TableHead>
                      <TableHead>{t.upcoming.table.headers.sent}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliveries.map((delivery) => (
                      <TableRow key={delivery.id}>
                        <TableCell className="text-muted-foreground text-xs">
                          {formatDateTime(delivery.scheduledFor)}
                        </TableCell>
                        <TableCell className="text-xs capitalize">
                          {delivery.channel === "email"
                            ? t.form.channelNames.email
                            : delivery.channel === "sms"
                              ? t.form.channelNames.sms
                              : delivery.channel === "push"
                                ? t.form.channelNames.push
                                : delivery.channel}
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
                            {delivery.status === "sent"
                              ? t.upcoming.table.statuses.sent
                              : delivery.status === "failed"
                                ? t.upcoming.table.statuses.failed
                                : t.upcoming.table.statuses.pending}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {delivery.sentAt
                            ? formatDateTime(delivery.sentAt)
                            : t.upcoming.table.notAvailable}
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
