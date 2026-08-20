import { CheckIcon, GlobeIcon } from "lucide-react";
import { data, Form, useLoaderData, useNavigation } from "react-router";
import { dataWithError, dataWithSuccess } from "remix-toast";

import { SettingsLayout } from "~/components/settings/settings-layout";
import { Button } from "~/components/ui/button";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { StickyFormFooter } from "~/components/ui/sticky-form-footer";
import { AppInfo } from "~/lib/config";
import { RELEASED_LANGUAGES } from "~/lib/i18n/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { releasedLanguageCodeSchema } from "~/lib/i18n/schema";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import {
  getUserLanguagePreference,
  setUserLanguage,
} from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/language";

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageTitle =
    getMetaDictionary(matches).dashboard.settings.pages.language.title;
  return [{ title: `${pageTitle} - ${AppInfo.name}` }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);

  const storedPreference = await getUserLanguagePreference(user.id);
  const preferredLanguage =
    storedPreference ?? (await resolveRequestLanguage(request)).language;
  return data({ preferredLanguage });
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const { language: currentLanguage } = await resolveRequestLanguage(request);
  const toasts =
    getMergedDictionary(currentLanguage).dashboard.settings.pages.language
      .toasts;

  const formData = await request.formData();
  const language = formData.get("language");

  const result = releasedLanguageCodeSchema.safeParse(language);

  if (!result.success) {
    return dataWithError(null, toasts.invalidSelection);
  }

  await setUserLanguage(user.id, result.data);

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
      <Form method="POST" className="space-y-6 px-4 py-6 sm:px-6">
        <RadioGroup
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          name="language"
          defaultValue={preferredLanguage}
        >
          {RELEASED_LANGUAGES.map((lang) => (
            <label key={lang.code} htmlFor={lang.code} className="relative">
              <RadioGroupItem
                id={lang.code}
                value={lang.code}
                className="peer sr-only"
              />
              <div
                aria-hidden
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-input bg-background px-4 py-3 shadow-xs outline-none transition-[color,box-shadow,border-color] duration-200 peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-data-disabled:cursor-not-allowed peer-data-[state=checked]:border-primary/70 peer-data-[state=checked]:bg-primary/5 peer-data-disabled:opacity-50"
              >
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className="font-medium text-sm">{lang.nativeName}</span>
                </div>
                <CheckIcon
                  size={16}
                  className="shrink-0 text-primary opacity-0 peer-data-[state=checked]:opacity-100"
                />
              </div>
            </label>
          ))}
        </RadioGroup>

        <StickyFormFooter>
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-muted-foreground text-xs md:text-sm">
              <GlobeIcon className="size-4 shrink-0" />
              <span>{t.hint}</span>
            </p>
            <Button
              type="submit"
              className="min-h-11 px-5"
              disabled={isSubmitting}
            >
              {isSubmitting ? t.saving : t.save}
            </Button>
          </div>
        </StickyFormFooter>
      </Form>
    </SettingsLayout>
  );
}
