import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useMemo } from "react";
import {
  Form,
  href,
  Link,
  redirect,
  redirectDocument,
  useNavigation,
  useRouteLoaderData,
  useSearchParams,
} from "react-router";
import { toast } from "sonner";

import { AuthLayout } from "~/components/auth-layout";
import { InputField, LoadingButton, PasswordField } from "~/components/forms";
import { Button } from "~/components/ui/button";
import { authClient } from "~/lib/auth/auth.client";
import { serverAuth } from "~/lib/auth/auth.server";
import {
  buildPostSignInRedirectUrl,
  DEFAULT_SIGN_IN_REDIRECT,
  sanitizeRedirectPath,
} from "~/lib/auth/redirects";
import { AppInfo, SOCIAL_PROVIDER_CONFIGS } from "~/lib/config";
import { env as appEnv } from "~/lib/env.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { getRuntimeDictionary } from "~/lib/i18n/runtime.client";
import { createSignInSchema } from "~/lib/validations/auth";
import type { loader as rootLoader } from "~/root";
import type { Route } from "./+types/sign-in";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).auth.pageTitles.signIn;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

// Server-side action handles form POST when client JS hasn't hydrated yet.
// This prevents the "Application Error" flash on mobile devices with slower JS loading.
export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const provider = formData.get("provider")?.toString();
  const redirectCandidate = formData.get("redirectTo")?.toString();
  const redirectTo =
    sanitizeRedirectPath(redirectCandidate) ?? DEFAULT_SIGN_IN_REDIRECT;
  const postSignInUrl = buildPostSignInRedirectUrl(redirectTo);

  if (provider === "google") {
    if (!appEnv.GOOGLE_CLIENT_ID || !appEnv.GOOGLE_CLIENT_SECRET) {
      return redirect(
        `/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}`,
      );
    }
    const onboardingUrl = `${href(
      "/auth/complete-profile",
    )}?reason=role_required&next=${encodeURIComponent(redirectTo)}`;
    // Use Better Auth's server-side API to generate OAuth URL
    const result = await serverAuth.api.signInSocial({
      body: {
        provider: "google",
        callbackURL: postSignInUrl,
        newUserCallbackURL: onboardingUrl,
      },
      headers: request.headers,
      returnHeaders: true,
    });

    // Better Auth returns { url, redirect } - redirect to the OAuth URL
    if (result.response.url) {
      // Preserve Better Auth's Set-Cookie headers (OAuth state cookie) on the
      // redirect response.
      const headers = new Headers();
      result.headers?.forEach((value, key) => {
        if (key.toLowerCase() === "set-cookie") {
          headers.append(key, value);
          return;
        }
        headers.set(key, value);
      });

      return redirectDocument(result.response.url, { headers });
    }
  }

  // For email/password, redirect back to let client-side handle it
  // (forms without JS should still work after page loads)
  return redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}`);
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const dictionary = getRuntimeDictionary();
  const authErrors = dictionary.auth.errors;
  const showCredentialRecoveryError = () =>
    toast.error(authErrors.signInFailed, {
      action: {
        label: dictionary.auth.common.forgotPasswordLink,
        onClick: () => {
          window.location.href = "/auth/forget-password";
        },
      },
    });
  const formData = await request.clone().formData();
  const submission = parseWithZod(formData, {
    schema: createSignInSchema(dictionary),
  });

  if (submission.status !== "success") {
    return toast.error(authErrors.invalidFormData);
  }

  const redirectCandidate = submission.value.redirectTo;
  const redirectTo =
    sanitizeRedirectPath(redirectCandidate) ?? DEFAULT_SIGN_IN_REDIRECT;
  const postSignInUrl = buildPostSignInRedirectUrl(redirectTo);

  let shouldRedirectAfterAuth = false;

  switch (submission.value.provider) {
    case "sign-in": {
      const { email, password } = submission.value;
      const { error } = await authClient.signIn.email({
        email,
        password,
      });
      if (error) {
        // Check if error is due to unverified email (403 status)
        if (error.status === 403) {
          toast.error(authErrors.verifyEmailBeforeSignIn, {
            action: {
              label: authErrors.resendEmail,
              onClick: () => {
                window.location.href = "/auth/resend-verification";
              },
            },
            duration: 8000,
          });
          return null;
        }
        return showCredentialRecoveryError();
      }
      shouldRedirectAfterAuth = true;
      break;
    }

    case "google": {
      const { provider } = submission.value;
      const onboardingUrl = `/auth/complete-profile?reason=role_required&next=${encodeURIComponent(
        redirectTo,
      )}`;
      try {
        const { data, error } = await authClient.signIn.social({
          provider,
          callbackURL: postSignInUrl,
          newUserCallbackURL: onboardingUrl,
          // Disable Better Auth's automatic `window.location` redirect. We'll
          // let React Router handle the document redirect to avoid flashing the
          // error boundary during OAuth navigation.
          disableRedirect: true,
        });

        if (error) {
          return toast.error(authErrors.signInFailed);
        }

        if (data?.url) {
          return redirectDocument(data.url);
        }

        return toast.error(authErrors.signInFailed);
      } catch (error) {
        console.error("Google social sign-in failed", error);
        return toast.error(authErrors.signInFailed);
      }
    }

    default:
      return toast.error(authErrors.invalidLoginMethod);
  }

  if (shouldRedirectAfterAuth) {
    return redirect(postSignInUrl);
  }

  // No redirect; keep the user on the sign-in page.
  return null;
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
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: signInSchema });
    },
    constraint: getZodConstraint(signInSchema),
    shouldRevalidate: "onInput",
  });

  const [searchParams] = useSearchParams();
  const redirectTarget =
    sanitizeRedirectPath(searchParams.get("redirectTo")) ??
    DEFAULT_SIGN_IN_REDIRECT;
  const requiresReauth = searchParams.get("reason") === "reauth";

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
      {/* Sign in form */}
      <Form method="post" className="grid gap-5" {...getFormProps(form)}>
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
              className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary text-sm underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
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
          className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {signIn.noAccountCta}
        </Link>
      </div>
    </AuthLayout>
  );
}
