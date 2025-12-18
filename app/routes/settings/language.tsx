import { CheckIcon, GlobeIcon } from "lucide-react";
import { data, Form, useLoaderData, useNavigation } from "react-router";
import { dataWithError, dataWithSuccess } from "remix-toast";

import { SettingsLayout } from "~/components/settings/settings-layout";
import { Button } from "~/components/ui/button";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { AppInfo } from "~/lib/config";
import { isPatientRole } from "~/lib/constants/roles";
import { SUPPORTED_LANGUAGES } from "~/lib/i18n/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { languageCodeSchema } from "~/lib/i18n/schema";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import {
  getPatientLanguage,
  setPatientLanguage,
} from "~/lib/services/patient-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/language";

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageTitle =
    getMetaDictionary(matches).dashboard.settings.pages.language.title;
  return [{ title: `${pageTitle} - ${AppInfo.name}` }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);

  if (!isPatientRole(user.role)) {
    const { language } = await resolveRequestLanguage(request);
    return data({ preferredLanguage: language });
  }

  const preferredLanguage = await getPatientLanguage(user.id);
  return data({ preferredLanguage });
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);
  const { language: currentLanguage } = await resolveRequestLanguage(request);
  const toasts =
    getMergedDictionary(currentLanguage).dashboard.settings.pages.language
      .toasts;

  const formData = await request.formData();
  const language = formData.get("language");

  const result = languageCodeSchema.safeParse(language);

  if (!result.success) {
    return dataWithError(null, toasts.invalidSelection);
  }

  if (isPatientRole(user.role)) {
    await setPatientLanguage(user.id, result.data);
  }

  const updatedToasts = getMergedDictionary(result.data).dashboard.settings
    .pages.language.toasts;

  return dataWithSuccess(null, updatedToasts.updated, {
    headers: {
      "Set-Cookie": await serializeLanguage(result.data),
    },
  });
}

export default function LanguageSettingsRoute() {
  const { preferredLanguage } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state !== "idle";
  const t = useTranslations().dashboard.settings.pages.language;

  return (
    <SettingsLayout title={t.title} description={t.description}>
      <Form method="POST" className="py-6">
        <RadioGroup
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          name="language"
          defaultValue={preferredLanguage}
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <label key={lang.code} htmlFor={lang.code} className="relative">
              <RadioGroupItem
                id={lang.code}
                value={lang.code}
                className="peer sr-only"
              />
              <div
                aria-hidden
                className="flex h-full cursor-pointer items-center gap-3 rounded-lg border border-input p-3 shadow-xs outline-none transition-[color,box-shadow] peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-data-disabled:cursor-not-allowed peer-data-[state=checked]:border-ring peer-data-[state=checked]:bg-accent peer-data-disabled:opacity-50"
              >
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className="font-medium text-sm">{lang.nativeName}</span>
                  <span className="text-muted-foreground text-xs">
                    {lang.label}
                  </span>
                </div>
                <CheckIcon
                  size={16}
                  className="shrink-0 text-primary opacity-0 peer-data-[state=checked]:opacity-100"
                />
              </div>
              <span className="absolute top-3 right-3 peer-data-[state=unchecked]:hidden">
                <CheckIcon size={16} className="text-primary" />
              </span>
            </label>
          ))}
        </RadioGroup>

        <div className="mt-6 flex items-center justify-between border-t pt-6">
          <p className="flex items-center gap-2 text-muted-foreground text-sm">
            <GlobeIcon className="size-4" />
            {t.hint}
          </p>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t.saving : t.save}
          </Button>
        </div>
      </Form>
    </SettingsLayout>
  );
}
