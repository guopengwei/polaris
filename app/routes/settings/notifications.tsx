import { BellIcon, MailIcon } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import {
  data,
  Form,
  useActionData,
  useLoaderData,
  useLocation,
  useNavigation,
} from "react-router";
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
  getNotificationPreferencesForUser,
  updateNotificationPreferencesForUser,
} from "~/lib/services/email-notifications.server";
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
import { formatDateTime as formatDateTimeValue } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title =
    getMetaDictionary(matches).dashboard.settings.pages.notifications.title;
  return [{ title }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const [reminders, emailPreferences] = await Promise.all([
    getReminderState(user.id),
    getNotificationPreferencesForUser(user.id),
  ]);
  return data({ reminders, emailPreferences });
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
  if (intent === "update-email-preferences") {
    const emailT = getMergedDictionary(language).dashboard.settings.pages.email;
    try {
      await updateNotificationPreferencesForUser(user.id, {
        email: String(formData.get("email") ?? user.email),
        enabled: formData.get("emailEnabled") === "on",
        frequency: String(formData.get("frequency") ?? "daily") as
          | "immediate"
          | "daily"
          | "weekly"
          | "never",
        digestTime: String(formData.get("digestTime") ?? "09:00"),
        categories: {
          appointments: formData.get("category:appointments") === "on",
          documents: formData.get("category:documents") === "on",
          messages: formData.get("category:messages") === "on",
          biomarkers: formData.get("category:biomarkers") === "on",
          tasks: formData.get("category:tasks") === "on",
          system: formData.get("category:system") === "on",
          marketing: formData.get("category:marketing") === "on",
        },
      });
      return data({
        intent,
        status: "success" as const,
        message: emailT.toasts.saveSuccess,
      });
    } catch {
      return data(
        {
          intent,
          status: "error" as const,
          message: emailT.toasts.saveError,
        },
        { status: 400 },
      );
    }
  }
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
  const { reminders, emailPreferences } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const location = useLocation();
  const isSubmitting = navigation.state !== "idle";
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const translations = useTranslations();
  const t = translations.dashboard.settings.pages.notifications;
  const emailT = translations.dashboard.settings.pages.email;
  const cadenceId = useId();
  const sendTimeId = useId();
  const timezoneId = useId();
  const timezoneListId = useId();
  const fromSupportQueue =
    new URLSearchParams(location.search).get("source") === "support-queue";

  const { settings, deliveries } = reminders as ReminderState;
  const [timezone, setTimezone] = useState(settings.timezone);
  const timezoneOptions = useMemo(() => {
    const supported =
      typeof Intl.supportedValuesOf === "function"
        ? Intl.supportedValuesOf("timeZone")
        : [];
    return Array.from(new Set(["UTC", settings.timezone, ...supported]));
  }, [settings.timezone]);
  useEffect(() => {
    if (settings.scheduleId) return;
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected) setTimezone(detected);
  }, [settings.scheduleId]);
  useEffect(() => {
    if (!fromSupportQueue || location.hash !== "#email-categories") return;
    const section = document.getElementById("email-categories");
    section?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    section?.scrollIntoView({
      block: "start",
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [fromSupportQueue, location.hash]);
  const defaultTime = minutesToTimeString(settings.sendMinutes);
  const nativeSelectClassName =
    "w-full rounded-md border border-border bg-background px-3 py-2 text-sm " +
    "shadow-xs outline-none transition-colors focus-visible:ring-2 " +
    "focus-visible:ring-ring/50 focus-visible:ring-offset-2 " +
    "focus-visible:ring-offset-background min-h-11";

  const formatDateTime = useMemo(() => {
    return (value: string) => formatDateTimeValue(value, localeTag);
  }, [localeTag]);

  return (
    <SettingsLayout title={t.title} description={t.description}>
      <div className="space-y-6 px-4 py-6 sm:px-6">
        {fromSupportQueue ? (
          <div
            className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm"
            role="status"
          >
            {emailT.cardDescription}
          </div>
        ) : null}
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
                      {[
                        translations.supportWorkspace.summary.documents.title,
                        translations.supportWorkspace.biomarkers.cardTitle,
                        translations.supportWorkspace.summary.tasks.title,
                      ].join(" · ")}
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
                  <Input
                    id={timezoneId}
                    name="timezone"
                    list={timezoneListId}
                    value={timezone}
                    onChange={(event) => setTimezone(event.target.value)}
                    autoComplete="off"
                    className={nativeSelectClassName}
                  />
                  <datalist id={timezoneListId}>
                    {timezoneOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </datalist>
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

        <Card
          id="email-categories"
          tabIndex={-1}
          className="scroll-mt-24 border-border/60 bg-background shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MailIcon className="size-4" aria-hidden /> {emailT.cardTitle}
            </CardTitle>
            <CardDescription>{emailT.cardDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form method="post" className="space-y-5">
              <input
                type="hidden"
                name="intent"
                value="update-email-preferences"
              />
              <input
                type="hidden"
                name="email"
                value={emailPreferences.email}
              />
              <Label className="flex min-h-11 items-center gap-3 rounded-lg border p-3">
                <Checkbox
                  name="emailEnabled"
                  defaultChecked={emailPreferences.enabled}
                />
                <span>
                  {emailT.enableDescriptionTemplate.replace(
                    "{email}",
                    emailPreferences.email,
                  )}
                </span>
              </Label>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email-frequency">
                    {emailT.frequencyLabel}
                  </Label>
                  <select
                    id="email-frequency"
                    name="frequency"
                    defaultValue={emailPreferences.frequency}
                    className={nativeSelectClassName}
                  >
                    <option value="immediate">
                      {emailT.frequencyOptions.instant}
                    </option>
                    <option value="daily">
                      {emailT.frequencyOptions.daily}
                    </option>
                    <option value="weekly">
                      {emailT.frequencyOptions.weekly}
                    </option>
                    <option value="never">
                      {emailT.frequencyOptions.never}
                    </option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-digest-time">
                    {emailT.digestTimeLabel}
                  </Label>
                  <Input
                    id="email-digest-time"
                    name="digestTime"
                    type="time"
                    defaultValue={emailPreferences.digestTime}
                  />
                </div>
              </div>
              <fieldset className="space-y-3">
                <legend className="font-medium text-sm">
                  {emailT.categoriesLabel}
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(emailT.categories).map(([key, category]) => (
                    <Label
                      key={key}
                      className="flex min-h-11 items-start gap-3 rounded-lg border p-3"
                    >
                      <Checkbox
                        name={`category:${key}`}
                        defaultChecked={
                          emailPreferences.categories[
                            key as keyof typeof emailPreferences.categories
                          ]
                        }
                      />
                      <span>
                        <span className="block font-medium">
                          {category.name}
                        </span>
                        <span className="block text-muted-foreground text-xs">
                          {category.description}
                        </span>
                      </span>
                    </Label>
                  ))}
                </div>
              </fieldset>
              {actionData &&
              "intent" in actionData &&
              actionData.intent === "update-email-preferences" ? (
                <p
                  aria-live="polite"
                  className={
                    actionData.status === "error"
                      ? "text-destructive text-sm"
                      : "text-sm text-success"
                  }
                >
                  {actionData.message}
                </p>
              ) : null}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="min-h-11"
              >
                {isSubmitting ? emailT.saving : emailT.save}
              </Button>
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
