import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { CheckCircle2Icon, ShieldCheckIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { data, Form, Link, redirect } from "react-router";

import { AuthLayout } from "~/components/auth-layout";
import {
  ErrorList,
  InputField,
  LoadingButton,
  PasswordField,
} from "~/components/forms";
import { LegalModal } from "~/components/legal/legal-modal";
import { StickyFormFooter } from "~/components/ui/sticky-form-footer";
import { useIsPending } from "~/hooks/use-is-pending";
import { serializeCheckEmail } from "~/lib/auth/check-email.server";
import {
  isOnboardingIntent,
  serializeOnboardingIntent,
} from "~/lib/auth/onboarding-intent.server";
import { AppInfo } from "~/lib/config";
import { KNOWN_LANGUAGES } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { LegalDocumentKey } from "~/lib/legal/documents";
import { createSignUpSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/sign-up";

const SIGN_UP_IMAGE_PATH =
  "/images/landing/caregiver-consultation.webp" as const;
const SIGN_UP_IMAGE_SRC_SET = [
  "/images/landing/caregiver-consultation-480.webp 480w",
  "/images/landing/caregiver-consultation-800.webp 800w",
  `${SIGN_UP_IMAGE_PATH} 1280w`,
].join(", ");

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).auth.pageTitles.signUp;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const intent = new URL(request.url).searchParams.get("intent");
  return data(
    {},
    isOnboardingIntent(intent)
      ? { headers: { "Set-Cookie": await serializeOnboardingIntent(intent) } }
      : undefined,
  );
}

export async function action({ request }: Route.ActionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const authErrors = dictionary.auth.errors;
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createSignUpSchema(dictionary),
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  const { email, name, password, preferredLanguage } = submission.value;
  try {
    const { signUpWithEmail } = await import("~/lib/auth/email-sign-up.server");
    await signUpWithEmail({
      request,
      email,
      name,
      password,
      preferredLanguage,
    });
  } catch {
    return data(
      submission.reply({ formErrors: [authErrors.unexpectedError] }),
      { status: 400 },
    );
  }
  return redirect("/auth/check-email", {
    headers: { "Set-Cookie": await serializeCheckEmail(email) },
  });
}

export default function SignUpRoute() {
  const dictionary = useTranslations();
  const { language } = useI18n();
  const {
    auth: { common: authCommon, signUp },
    landing,
  } = dictionary;
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocumentKey | null>(
    null,
  );
  const signUpSchema = useMemo(
    () => createSignUpSchema(dictionary),
    [dictionary],
  );
  const [form, fields] = useForm({
    defaultValue: { preferredLanguage: language },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: signUpSchema });
    },
    constraint: getZodConstraint(signUpSchema),
    shouldRevalidate: "onInput",
  });

  const isPending = useIsPending({
    formMethod: "POST",
  });
  const languageDescribedBy = fields.preferredLanguage.errors?.length
    ? `${fields.preferredLanguage.descriptionId} ${fields.preferredLanguage.errorId}`
    : fields.preferredLanguage.descriptionId;

  return (
    <AuthLayout
      title={signUp.title}
      description={signUp.description}
      presentation="signup"
      asideLabel={landing.hero.badge}
      aside={
        <div className="relative h-full overflow-hidden">
          <img
            src={SIGN_UP_IMAGE_PATH}
            srcSet={SIGN_UP_IMAGE_SRC_SET}
            sizes="(min-width: 1280px) 32rem, 38vw"
            alt=""
            aria-hidden
            width={1280}
            height={853}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center dark:brightness-[0.82] dark:saturate-[0.88]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-slate-950/20 via-slate-950/40 to-slate-950/95"
            aria-hidden
          />
          <div className="relative flex h-full flex-col justify-between p-8 text-white/95 xl:p-10">
            <p className="flex w-fit items-center gap-2 rounded-full border border-white/25 bg-slate-950/30 px-4 py-2 font-medium text-sm backdrop-blur-sm">
              <ShieldCheckIcon className="size-4" aria-hidden />
              {landing.hero.badge}
            </p>
            <div className="max-w-lg">
              <p className="text-balance font-semibold text-3xl leading-tight tracking-tight xl:text-4xl">
                {landing.hero.highlight}
              </p>
              <p className="mt-4 text-pretty text-base text-white/85 leading-relaxed">
                {landing.footer.description}
              </p>
              <ul className="mt-7 grid gap-3 border-white/20 border-t pt-6">
                {landing.hero.trustBadges.slice(0, 3).map((badge) => (
                  <li
                    key={badge}
                    className="flex items-start gap-3 text-sm text-white/90 leading-relaxed"
                  >
                    <CheckCircle2Icon
                      className="mt-0.5 size-5 shrink-0 text-blue-200"
                      aria-hidden
                    />
                    <span>{badge}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      }
    >
      <Form
        method="post"
        className="grid gap-6 [&_button[aria-pressed]]:size-11! [&_input:not([type=checkbox]):not([type=radio])]:h-11!"
        {...getFormProps(form)}
      >
        <div className="grid gap-2 border-border/70 border-y py-5">
          <label
            htmlFor={fields.preferredLanguage.id}
            className="font-medium text-sm"
          >
            {dictionary.dashboard.settings.pages.language.title}
          </label>
          <p
            id={fields.preferredLanguage.descriptionId}
            className="text-muted-foreground text-sm leading-relaxed"
          >
            {dictionary.dashboard.settings.pages.language.description}
          </p>
          <select
            id={fields.preferredLanguage.id}
            name={fields.preferredLanguage.name}
            defaultValue={fields.preferredLanguage.defaultValue ?? language}
            required
            aria-invalid={
              fields.preferredLanguage.errors?.length ? true : undefined
            }
            aria-describedby={languageDescribedBy}
            className="mt-1 h-12 w-full rounded-md border border-input bg-background px-4 text-base shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:px-3 md:text-sm dark:bg-input/30"
          >
            {KNOWN_LANGUAGES.map((lang) => {
              return (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName === lang.label
                    ? lang.nativeName
                    : `${lang.nativeName} (${lang.label})`}
                </option>
              );
            })}
          </select>
          <ErrorList
            id={fields.preferredLanguage.errorId}
            errors={fields.preferredLanguage.errors}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <InputField
            labelProps={{ children: authCommon.nameLabel }}
            inputProps={{
              ...getInputProps(fields.name, { type: "text" }),
              placeholder: authCommon.namePlaceholder,
              autoComplete: "name",
              enterKeyHint: "next",
              required: true,
            }}
            errors={fields.name.errors}
          />
          <InputField
            labelProps={{ children: authCommon.emailLabel }}
            inputProps={{
              ...getInputProps(fields.email, { type: "email" }),
              placeholder: authCommon.emailPlaceholder,
              autoComplete: "email",
              dir: "ltr",
              enterKeyHint: "next",
            }}
            errors={fields.email.errors}
          />
          <PasswordField
            className="sm:col-span-2"
            labelProps={{ children: authCommon.passwordLabel }}
            inputProps={{
              ...getInputProps(fields.password, { type: "password" }),
              placeholder: authCommon.passwordPlaceholder,
              autoComplete: "new-password",
              enterKeyHint: "done",
            }}
            errors={fields.password.errors}
          />
        </div>
        <div className="flex items-start gap-2 border-border/70 border-t pt-5">
          <label
            htmlFor={fields.agreement.id}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md focus-within:ring-[3px] focus-within:ring-ring/50"
          >
            <input
              aria-labelledby={`${fields.agreement.id}-label`}
              className="size-5 accent-primary"
              {...getInputProps(fields.agreement, {
                type: "checkbox",
                value: "true",
              })}
            />
          </label>
          <div className="grid gap-1">
            <p id={`${fields.agreement.id}-label`} className="pt-2.5 text-sm">
              {(() => {
                const template =
                  signUp.terms.agreement ?? signUp.terms.template;

                const parts = template
                  .replace("{terms}", ":::terms:::")
                  .replace("{privacy}", ":::privacy:::")
                  .replace("{medicalDisclaimer}", ":::medicalDisclaimer:::")
                  .split(/:::(terms|privacy|medicalDisclaimer):::/);

                const legalLinkClass =
                  "relative inline rounded-sm text-link underline-offset-4 after:absolute after:inset-x-0 after:-inset-y-3 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50";

                return parts.map((part: string) => {
                  switch (part) {
                    case "terms":
                      return (
                        <button
                          key="terms"
                          type="button"
                          onClick={() => setActiveLegalDoc("terms")}
                          className={legalLinkClass}
                        >
                          {signUp.terms.termsLabel}
                        </button>
                      );
                    case "privacy":
                      return (
                        <button
                          key="privacy"
                          type="button"
                          onClick={() => setActiveLegalDoc("privacy")}
                          className={legalLinkClass}
                        >
                          {signUp.terms.privacyLabel}
                        </button>
                      );
                    case "medicalDisclaimer":
                      return (
                        <button
                          key="medicalDisclaimer"
                          type="button"
                          onClick={() => setActiveLegalDoc("medical")}
                          className={legalLinkClass}
                        >
                          {signUp.terms.medicalDisclaimerLabel}
                        </button>
                      );
                    default:
                      return (
                        <span key={`text-${part.slice(0, 20)}`}>{part}</span>
                      );
                  }
                });
              })()}
            </p>
            <ErrorList
              id={fields.agreement.errorId}
              errors={fields.agreement.errors}
            />
          </div>
        </div>
        <StickyFormFooter className="static mx-0 mt-0 border-0 bg-transparent p-0 pb-0 backdrop-blur-none">
          <LoadingButton
            buttonText={signUp.button}
            loadingText={signUp.buttonLoading}
            isPending={isPending}
            size="xl"
            className="w-full shadow-sm"
          />
        </StickyFormFooter>
      </Form>

      <div className="flex flex-wrap items-center justify-center gap-x-1 text-center text-sm">
        {signUp.hasAccount}{" "}
        <Link
          to="/auth/sign-in"
          className="inline-flex min-h-11 items-center rounded-sm font-medium text-link underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {signUp.hasAccountCta}
        </Link>
      </div>

      <LegalModal
        documentKey={activeLegalDoc}
        open={activeLegalDoc !== null}
        onOpenChange={(open) => {
          if (!open) {
            setActiveLegalDoc(null);
          }
        }}
      />
    </AuthLayout>
  );
}
