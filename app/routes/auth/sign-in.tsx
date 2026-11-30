import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useMemo } from "react";
import {
  data,
  Form,
  href,
  Link,
  redirect,
  redirectDocument,
  useActionData,
  useNavigation,
  useRouteLoaderData,
  useSearchParams,
} from "react-router";
import { AuthLayout } from "~/components/auth-layout";
import {
  ErrorList,
  InputField,
  LoadingButton,
  PasswordField,
} from "~/components/forms";
import { Button } from "~/components/ui/button";
import { serverAuth } from "~/lib/auth/auth.server";
import {
  buildPostSignInRedirectUrl,
  DEFAULT_SIGN_IN_REDIRECT,
  sanitizeRedirectPath,
} from "~/lib/auth/redirects";
import { SOCIAL_PROVIDER_CONFIGS } from "~/lib/config";
import { env as appEnv } from "~/lib/env.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { createSignInSchema } from "~/lib/validations/auth";
import type { loader as rootLoader } from "~/root";
import type { Route } from "./+types/sign-in";

const logger = /* @__PURE__ */ createLogger("auth.sign-in");

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.auth?.pageTitles?.signIn, " - ");

export async function action({ request }: Route.ActionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const authErrors = dictionary.auth.errors;
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createSignInSchema(dictionary),
  });
  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  const redirectCandidate = submission.value.redirectTo;
  const redirectTo =
    sanitizeRedirectPath(redirectCandidate) ?? DEFAULT_SIGN_IN_REDIRECT;
  const postSignInUrl = buildPostSignInRedirectUrl(redirectTo);

  if (submission.value.provider === "google") {
    if (!appEnv.GOOGLE_CLIENT_ID || !appEnv.GOOGLE_CLIENT_SECRET) {
      return data(submission.reply({ formErrors: [authErrors.signInFailed] }), {
        status: 400,
      });
    }
    const onboardingUrl = `${href(
      "/auth/complete-profile",
    )}?reason=role_required&next=${encodeURIComponent(redirectTo)}`;
    try {
      const result = await serverAuth.api.signInSocial({
        body: {
          provider: "google",
          callbackURL: postSignInUrl,
          newUserCallbackURL: onboardingUrl,
        },
        headers: request.headers,
        returnHeaders: true,
      });
      if (result.response.url) {
        return redirectDocument(result.response.url, {
          headers: copyResponseHeaders(result.headers),
        });
      }
    } catch (error) {
      logger.error("Google social sign-in failed", undefined, error);
    }
    return data(submission.reply({ formErrors: [authErrors.signInFailed] }), {
      status: 400,
    });
  }

  try {
    const { signInWithEmail } = await import("~/lib/auth/email-sign-in.server");
    const response = await signInWithEmail({
      request,
      email: submission.value.email,
      password: submission.value.password,
    });
    if (!response.ok) {
      const errorMessage =
        response.status === 403
          ? authErrors.verifyEmailBeforeSignIn
          : authErrors.signInFailed;
      return data(submission.reply({ formErrors: [errorMessage] }), {
        status: response.status === 429 ? 429 : 400,
      });
    }
    return redirect(postSignInUrl, {
      headers: copyResponseHeaders(response.headers),
    });
  } catch (error) {
    logger.error("Email sign-in failed", undefined, error);
    return data(submission.reply({ formErrors: [authErrors.signInFailed] }), {
      status: 400,
    });
  }
}

function copyResponseHeaders(source?: Headers | null) {
  const headers = new Headers();
  source?.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") {
      headers.append(key, value);
    } else {
      headers.set(key, value);
    }
  });
  return headers;
}

export default function SignInRoute() {
  const dictionary = useTranslations();
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  const socialProviderConfigs = rootData?.ENV.GOOGLE_OAUTH_ENABLED
    ? SOCIAL_PROVIDER_CONFIGS
    : [];
  const {
    auth: { common: authCommon, signIn },
  } = dictionary;
  const signInSchema = useMemo(
    () => createSignInSchema(dictionary),
    [dictionary],
  );
  const actionData = useActionData<typeof action>();
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: signInSchema });
    },
    constraint: getZodConstraint(signInSchema),
    shouldRevalidate: "onInput",
    lastResult: actionData,
  });

  const [searchParams] = useSearchParams();
  const redirectTarget =
    sanitizeRedirectPath(searchParams.get("redirectTo")) ??
    DEFAULT_SIGN_IN_REDIRECT;
  const requiresReauth = searchParams.get("reason") === "reauth";
  const passwordWasReset = searchParams.get("passwordReset") === "true";

  const navigation = useNavigation();
  const isPending = (provider: string) =>
    navigation.formData?.get("provider") === provider &&
    navigation.state !== "idle";
  const isSignInPending = isPending("sign-in");

  return (
    <AuthLayout
      title={signIn.title}
      description={signIn.description}
      presentation="signin"
      aside={
        <img
          src="/images/auth/sign-in-workspace.webp"
          alt=""
          width={900}
          height={1125}
          className="size-full object-cover dark:brightness-75 dark:saturate-75"
          loading="lazy"
          decoding="async"
          aria-hidden="true"
        />
      }
    >
      {requiresReauth && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 text-sm dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
        >
          {authCommon.sessionExpired}
        </div>
      )}
      {passwordWasReset && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 text-sm dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100"
        >
          {dictionary.auth.resetPassword.successToast}
        </div>
      )}
      {/* Sign in form */}
      <Form method="post" className="grid gap-5" {...getFormProps(form)}>
        <ErrorList errors={form.errors} id={form.errorId} />
        <InputField
          labelProps={{ children: authCommon.emailLabel }}
          inputProps={{
            ...getInputProps(fields.email, { type: "email" }),
            placeholder: authCommon.emailPlaceholder,
            autoComplete: "email",
            dir: "ltr",
            enterKeyHint: "next",
            className: "h-12 rounded-xl px-4 md:h-12 md:px-4",
          }}
          errors={fields.email.errors}
        />
        <PasswordField
          labelProps={{ children: authCommon.passwordLabel }}
          labelAction={
            <Link
              to="/auth/forget-password"
              className="inline-flex min-h-11 items-center rounded-sm font-medium text-link text-sm underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {authCommon.forgotPasswordLink}
            </Link>
          }
          inputProps={{
            ...getInputProps(fields.password, { type: "password" }),
            placeholder: authCommon.passwordPlaceholder,
            autoComplete: "current-password",
            enterKeyHint: "done",
            className: "h-12 rounded-xl px-4 pr-11 md:h-12 md:px-4 md:pr-11",
          }}
          errors={fields.password.errors}
        />
        <input type="hidden" name="provider" value="sign-in" />
        <input type="hidden" name="redirectTo" value={redirectTarget} />
        <LoadingButton
          buttonText={signIn.button}
          loadingText={signIn.buttonLoading}
          isPending={isSignInPending}
          size="xl"
          className="w-full rounded-xl shadow-sm"
        />
      </Form>

      {/* Social login */}
      {socialProviderConfigs.length > 0 && (
        <div className="grid gap-4">
          <div className="relative text-center text-xs after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-border after:border-t">
            <span className="relative z-10 bg-background px-3 text-muted-foreground">
              {authCommon.orContinue}
            </span>
          </div>
          <div className="grid gap-2">
            {socialProviderConfigs.map((config) => (
              <Form key={config.id} method="post">
                <input type="hidden" name="provider" value={config.id} />
                <input type="hidden" name="redirectTo" value={redirectTarget} />
                <Button
                  variant="outline"
                  size="xl"
                  className="w-full rounded-xl"
                  disabled={isPending(config.id)}
                >
                  <config.icon className="size-4" />
                  <span>
                    {authCommon.socialLoginWith.replace(
                      "{provider}",
                      config.name,
                    )}
                  </span>
                </Button>
              </Form>
            ))}
          </div>
        </div>
      )}

      {/* Sign up */}
      <div className="flex flex-wrap items-center justify-center gap-x-1 text-center text-sm">
        {signIn.noAccount}{" "}
        <Link
          to="/auth/sign-up"
          className="inline-flex min-h-11 items-center rounded-sm font-medium text-link underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {signIn.noAccountCta}
        </Link>
      </div>
    </AuthLayout>
  );
}
