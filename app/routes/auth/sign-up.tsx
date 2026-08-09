import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { useMemo, useState } from "react";
import { data, Form, Link, redirect, useActionData } from "react-router";
import { toast } from "sonner";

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
import { authClient } from "~/lib/auth/auth.client";
import { serverAuth } from "~/lib/auth/auth.server";
import { AppInfo } from "~/lib/config";
import { SIGN_UP_ROLE_VALUES } from "~/lib/constants/roles";
import { SUPPORTED_LANGUAGES } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { getRuntimeDictionary } from "~/lib/i18n/runtime.client";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { LegalDocumentKey } from "~/lib/legal/documents";
import { createSignUpSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/sign-up";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).auth.pageTitles.signUp;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

export async function action({ request }: Route.ActionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createSignUpSchema(dictionary),
  });

  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  const { email, name, password, preferredLanguage } = submission.value;
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  if (!headers.has("origin")) {
    headers.set("origin", new URL(request.url).origin);
  }

  try {
    const authResponse = await serverAuth.handler(
      new Request(new URL("/api/auth/sign-up/email", request.url), {
        method: "POST",
        headers,
        body: JSON.stringify({
          callbackURL: "/dashboard",
          email,
          name,
          password,
          preferredLanguage,
        }),
      }),
    );

    if (!authResponse.ok) {
      return data(
        submission.reply({
          formErrors: [dictionary.auth.errors.unexpectedError],
        }),
        { status: authResponse.status },
      );
    }

    const responseHeaders = new Headers();
    authResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") {
        responseHeaders.append(key, value);
      }
    });

    return redirect("/auth/sign-in", { headers: responseHeaders });
  } catch {
    return data(
      submission.reply({
        formErrors: [dictionary.auth.errors.unexpectedError],
      }),
      { status: 500 },
    );
  }
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const dictionary = getRuntimeDictionary();
  const authErrors = dictionary.auth.errors;
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createSignUpSchema(dictionary),
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  const { email, name, password, preferredLanguage } = submission.value;
  const profileFields = { preferredLanguage };
  const { error } = await authClient.signUp.email({
    callbackURL: "/dashboard",
    email,
    name,
    password,
    ...profileFields,
  });

  if (error) {
    return submission.reply({
      formErrors: [error.message || authErrors.unexpectedError],
    });
  }

  toast.success(authErrors.signUpSuccessful, {
    action: {
      label: authErrors.didntReceiveIt,
      onClick: () => {
        window.location.href = "/auth/resend-verification";
      },
    },
    duration: 10000,
  });
  return redirect("/auth/sign-in");
}

export default function SignUpRoute() {
  const actionData = useActionData<typeof clientAction>();
  const dictionary = useTranslations();
  const { language } = useI18n();
  const {
    auth: { common: authCommon, signUp },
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
    lastResult: actionData,
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: signUpSchema });
    },
    constraint: getZodConstraint(signUpSchema),
    shouldRevalidate: "onInput",
  });

  const isPending = useIsPending({
    formMethod: "POST",
  });

  return (
    <AuthLayout title={signUp.title} description={signUp.description}>
      {/* Sign up form */}
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <ErrorList errors={form.errors} />
        <fieldset className="grid gap-3 rounded-lg border border-border/60 bg-card/80 px-4 py-4">
          <legend className="font-semibold text-sm">{signUp.roleLegend}</legend>
          <p className="-mt-2 text-muted-foreground text-xs">
            {signUp.roleHelper}
          </p>
          <div className="grid gap-2 md:grid-cols-2">
            {SIGN_UP_ROLE_VALUES.map((role) => {
              const inputProps = getInputProps(fields.role, {
                type: "radio",
                value: role,
              });
              const id = `${inputProps.id}-${role}`;
              const copy = signUp.roles[role];

              return (
                <label
                  key={role}
                  htmlFor={id}
                  className="group relative flex cursor-pointer items-start gap-3 rounded-md border border-border/70 bg-card px-4 py-3 text-left transition-colors focus-within:border-primary/80 focus-within:ring-2 focus-within:ring-primary/20 hover:border-primary/70 hover:bg-primary/5"
                >
                  <input {...inputProps} id={id} className="peer sr-only" />
                  <div className="flex flex-1 flex-col gap-1">
                    <span className="font-medium text-sm">{copy.label}</span>
                    <span className="text-muted-foreground text-xs leading-relaxed">
                      {copy.description}
                    </span>
                  </div>
                  <span className="pointer-events-none mt-1 grid size-6 place-items-center rounded-full border border-border/80 bg-background font-semibold text-transparent text-xs transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-background peer-focus-visible:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30">
                    ✓
                  </span>
                </label>
              );
            })}
          </div>
          <ErrorList errors={fields.role.errors} />
        </fieldset>
        <fieldset className="grid gap-3 rounded-lg border border-border/60 bg-card/80 px-4 py-4">
          <legend className="font-semibold text-sm">
            {dictionary.dashboard.settings.pages.language.title}
          </legend>
          <p className="-mt-2 text-muted-foreground text-xs">
            {dictionary.dashboard.settings.pages.language.description}
          </p>
          <div className="grid gap-2 md:grid-cols-2">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const inputProps = getInputProps(fields.preferredLanguage, {
                type: "radio",
                value: lang.code,
              });
              const id = `${inputProps.id}-${lang.code}`;

              return (
                <label
                  key={lang.code}
                  htmlFor={id}
                  className="group relative flex cursor-pointer items-start gap-3 rounded-md border border-border/70 bg-card px-4 py-3 text-left transition-colors focus-within:border-primary/80 focus-within:ring-2 focus-within:ring-primary/20 hover:border-primary/70 hover:bg-primary/5"
                >
                  <input {...inputProps} id={id} className="peer sr-only" />
                  <div className="flex flex-1 flex-col gap-1">
                    <span className="font-medium text-sm">
                      {lang.nativeName}
                    </span>
                    <span className="text-muted-foreground text-xs leading-relaxed">
                      {lang.label}
                    </span>
                  </div>
                  <span className="pointer-events-none mt-1 grid size-6 place-items-center rounded-full border border-border/80 bg-background font-semibold text-transparent text-xs transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-background peer-focus-visible:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30">
                    ✓
                  </span>
                </label>
              );
            })}
          </div>
          <ErrorList errors={fields.preferredLanguage.errors} />
        </fieldset>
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
            enterKeyHint: "next",
          }}
          errors={fields.email.errors}
        />
        <PasswordField
          labelProps={{ children: authCommon.passwordLabel }}
          inputProps={{
            ...getInputProps(fields.password, { type: "password" }),
            placeholder: authCommon.passwordPlaceholder,
            autoComplete: "new-password",
            enterKeyHint: "done",
          }}
          errors={fields.password.errors}
        />
        <div className="flex items-start gap-3">
          <input
            className="mt-1"
            {...getInputProps(fields.agreement, {
              type: "checkbox",
              value: "true",
            })}
          />
          <div className="grid gap-1">
            <label htmlFor={fields.agreement.id} className="text-sm">
              {(() => {
                const template =
                  signUp.terms.agreement ?? signUp.terms.template;

                const parts = template
                  .replace("{terms}", ":::terms:::")
                  .replace("{privacy}", ":::privacy:::")
                  .replace("{medicalDisclaimer}", ":::medicalDisclaimer:::")
                  .split(/:::(terms|privacy|medicalDisclaimer):::/);

                const legalLinkClass =
                  "text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30";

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
            </label>
            <ErrorList errors={fields.agreement.errors} />
          </div>
        </div>
        <StickyFormFooter>
          <LoadingButton
            buttonText={signUp.button}
            loadingText={signUp.buttonLoading}
            isPending={isPending}
            className="w-full"
          />
        </StickyFormFooter>
      </Form>

      {/* Sign in */}
      <div className="text-center text-sm">
        {signUp.hasAccount}{" "}
        <Link to="/auth/sign-in" className="text-primary hover:underline">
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
