import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v3";
import { and, eq } from "drizzle-orm";
import { useMemo, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, Form, redirect } from "react-router";
import { z } from "zod/v3";
import { AuthLayout } from "~/components/auth-layout";
import { ErrorList, LoadingButton } from "~/components/forms";
import { LegalModal } from "~/components/legal/legal-modal";
import { StickyFormFooter } from "~/components/ui/sticky-form-footer";
import { useIsPending } from "~/hooks/use-is-pending";
import { serverAuth } from "~/lib/auth/auth.server";
import {
  clearOnboardingIntent,
  onboardingIntentRole,
  readOnboardingIntent,
} from "~/lib/auth/onboarding-intent.server";
import { resolvePostProfileRedirectTarget } from "~/lib/auth/redirects";
import {
  isSignUpRole,
  isValidUserRole,
  PENDING_USER_ROLE,
  SIGN_UP_ROLE_VALUES,
  type SignUpRole,
} from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { user } from "~/lib/database/schema";
import { isLanguageCode, KNOWN_LANGUAGES } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import type { LegalDocumentKey } from "~/lib/legal/documents";
import { createLogger } from "~/lib/observability/logger";
import { signUpRoleSchema } from "~/lib/validations/roles";

const logger = /* @__PURE__ */ createLogger("auth.complete-profile");

function createCompleteProfileSchema(
  agreementRequiredMessage: string,
  invalidLanguageMessage: string,
) {
  return z.object({
    role: signUpRoleSchema,
    preferredLanguage: z.custom<LanguageCode>((value) => {
      return typeof value === "string" && isLanguageCode(value);
    }, invalidLanguageMessage),
    agreement: z.preprocess(
      (value) =>
        value === true || value === "true" || value === "on" ? true : value,
      z.literal(true, {
        errorMap: () => ({
          message: agreementRequiredMessage,
        }),
      }),
    ),
  });
}

type LoaderData = {
  user: {
    name: string | null;
    email: string;
  };
  defaultRole: SignUpRole;
  preferredLanguage: LanguageCode | null;
};

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.auth?.completeProfile?.button);

export async function loader({ request }: LoaderFunctionArgs) {
  const session = await serverAuth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    throw redirect("/auth/sign-in");
  }
  if (isValidUserRole(session.user.role)) {
    throw redirect("/dashboard");
  }

  const defaultRole =
    onboardingIntentRole(await readOnboardingIntent(request)) ??
    (isSignUpRole(session.user.role) ? session.user.role : "patient");
  const preferredLanguage = isLanguageCode(session.user.preferredLanguage)
    ? session.user.preferredLanguage
    : null;

  return data<LoaderData>({
    user: {
      name: session.user.name ?? null,
      email: session.user.email,
    },
    defaultRole,
    preferredLanguage,
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const session = await serverAuth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    throw redirect("/auth/sign-in");
  }
  if (isValidUserRole(session.user.role)) {
    throw redirect("/dashboard");
  }

  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const completeProfileErrors = dictionary.auth.completeProfile.errors;
  const completeProfileSchema = createCompleteProfileSchema(
    completeProfileErrors.agreementRequired,
    dictionary.dashboard.settings.pages.language.toasts.invalidSelection,
  );

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: completeProfileSchema });

  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  let updatedSessionHeaders: Headers | null = null;
  let roleTransitioned = false;
  try {
    const [updatedRole] = await db
      .update(user)
      .set({
        role: submission.value.role,
        updatedAt: new Date(),
      })
      .where(
        and(eq(user.id, session.user.id), eq(user.role, PENDING_USER_ROLE)),
      )
      .returning({ id: user.id });

    if (!updatedRole) {
      throw new Error("pending_role_transition_rejected");
    }
    roleTransitioned = true;

    const updateResult = await serverAuth.api.updateUser({
      body: {
        preferredLanguage: submission.value.preferredLanguage,
      },
      headers: request.headers,
      asResponse: false,
      returnHeaders: true,
    });
    updatedSessionHeaders = updateResult.headers;
  } catch (error) {
    if (roleTransitioned) {
      await db
        .update(user)
        .set({ role: PENDING_USER_ROLE, updatedAt: new Date() })
        .where(
          and(
            eq(user.id, session.user.id),
            eq(user.role, submission.value.role),
          ),
        );
    }
    logger.error("Failed to update role", undefined, error);
    return data(
      submission.reply({
        formErrors: [completeProfileErrors.saveFailed],
      }),
      { status: 500 },
    );
  }

  const url = new URL(request.url);
  const next = url.searchParams.get("next");
  const safeRedirect = resolvePostProfileRedirectTarget(next);

  const response = redirect(safeRedirect);
  if (updatedSessionHeaders) {
    updatedSessionHeaders.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") {
        response.headers.append(key, value);
      }
    });
  }
  response.headers.append(
    "Set-Cookie",
    await serializeLanguage(submission.value.preferredLanguage),
  );
  response.headers.append("Set-Cookie", await clearOnboardingIntent());

  return response;
}

export default function CompleteProfileRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const dictionary = useTranslations();
  const {
    auth: { completeProfile, signUp },
    dashboard,
  } = dictionary;
  const { language } = useI18n();
  const { user, defaultRole, preferredLanguage } = loaderData;
  const defaultLanguage = preferredLanguage ?? language;
  const invalidLanguageMessage =
    dashboard.settings.pages.language.toasts.invalidSelection;
  const completeProfileSchema = useMemo(() => {
    return createCompleteProfileSchema(
      completeProfile.errors.agreementRequired,
      invalidLanguageMessage,
    );
  }, [completeProfile.errors.agreementRequired, invalidLanguageMessage]);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocumentKey | null>(
    null,
  );
  const [form, fields] = useForm({
    defaultValue: { role: defaultRole, preferredLanguage: defaultLanguage },
    shouldRevalidate: "onInput",
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: completeProfileSchema });
    },
  });
  const isPending = useIsPending({ formMethod: "POST" });

  return (
    <AuthLayout
      title={
        user.name
          ? completeProfile.titleTemplate.replace("{name}", user.name)
          : completeProfile.title
      }
      description={completeProfile.description}
    >
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <ErrorList errors={form.errors} />
        <fieldset className="grid gap-3 rounded-lg border border-border/60 bg-card/80 px-4 py-4">
          <legend className="font-semibold text-sm">
            {completeProfile.roleLegend}
          </legend>
          <p className="-mt-2 text-muted-foreground text-xs">
            {completeProfile.roleHelper}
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
        {preferredLanguage ? (
          <input
            type="hidden"
            name={fields.preferredLanguage.name}
            value={preferredLanguage}
          />
        ) : (
          <fieldset className="grid gap-3 rounded-lg border border-border/60 bg-card/80 px-4 py-4">
            <legend className="font-semibold text-sm">
              {dashboard.settings.pages.language.title}
            </legend>
            <p className="-mt-2 text-muted-foreground text-xs">
              {dashboard.settings.pages.language.description}
            </p>
            <div className="grid gap-2 md:grid-cols-2">
              {KNOWN_LANGUAGES.map((lang) => {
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
        )}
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

                return parts.map((part: string) => {
                  switch (part) {
                    case "terms":
                      return (
                        <button
                          key="terms"
                          type="button"
                          onClick={() => setActiveLegalDoc("terms")}
                          className="text-link hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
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
                          className="text-link hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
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
                          className="text-link hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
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
            buttonText={completeProfile.button}
            loadingText={completeProfile.buttonLoading}
            isPending={isPending}
            className="w-full"
          />
        </StickyFormFooter>
      </Form>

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
