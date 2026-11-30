import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useMemo } from "react";
import { data, Form, Link, redirect, useActionData } from "react-router";
import { AuthLayout } from "~/components/auth-layout";
import { LoadingButton, PasswordField } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { createResetPasswordSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/reset-password";

const logger = /* @__PURE__ */ createLogger("auth.reset-password");

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.auth?.resetPassword?.title, " - ");

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) return redirect("/auth/sign-in");
  return data({ token });
}

export async function action({ request }: Route.ActionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const authCopy = dictionary.auth;
  const resetPasswordSchema = createResetPasswordSchema(dictionary);
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: resetPasswordSchema });

  if (submission.status !== "success") {
    return submission.reply();
  }

  try {
    const { resetPassword } = await import(
      "~/lib/auth/password-recovery.server"
    );
    const response = await resetPassword({
      request,
      newPassword: submission.value.newPassword,
      token: submission.value.token,
    });
    if (!response.ok) throw new Error("password-reset-failed");
  } catch (error) {
    logger.error("Password reset failed", undefined, error);
    return data(
      submission.reply({ formErrors: [authCopy.errors.unexpectedError] }),
      { status: 400 },
    );
  }
  return redirect("/auth/sign-in?passwordReset=true");
}

export default function ResetPasswordRoute({
  loaderData: { token },
}: Route.ComponentProps) {
  const dictionary = useTranslations();
  const {
    auth: { common: authCommon, resetPassword },
  } = dictionary;
  const resetPasswordSchema = useMemo(() => {
    return createResetPasswordSchema(dictionary);
  }, [dictionary]);
  const actionData = useActionData<typeof action>();
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: resetPasswordSchema });
    },
    constraint: getZodConstraint(resetPasswordSchema),
    shouldRevalidate: "onInput",
    lastResult: actionData,
  });

  const isPending = useIsPending({
    formMethod: "POST",
  });
  const requirementsId = "password-requirements";

  return (
    <AuthLayout
      title={resetPassword.title}
      description={resetPassword.description}
    >
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <input type="hidden" name="token" value={token} />
        <div
          id={requirementsId}
          className="rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-muted-foreground text-sm"
        >
          <p>{dictionary.validation.password.minLength}</p>
          <p>{dictionary.validation.password.maxLength}</p>
        </div>
        <PasswordField
          labelProps={{ children: authCommon.newPasswordLabel }}
          inputProps={{
            ...getInputProps(fields.newPassword, { type: "password" }),
            "aria-describedby": requirementsId,
            autoComplete: "new-password",
          }}
          errors={fields.newPassword.errors}
        />
        <PasswordField
          labelProps={{ children: authCommon.confirmPasswordLabel }}
          inputProps={{
            ...getInputProps(fields.confirmPassword, { type: "password" }),
            "aria-describedby": requirementsId,
            autoComplete: "new-password",
          }}
          errors={fields.confirmPassword.errors}
        />
        <LoadingButton
          buttonText={resetPassword.button}
          loadingText={resetPassword.buttonLoading}
          isPending={isPending}
        />
      </Form>

      <div className="text-center text-sm">
        <Link to="/auth/sign-in" className="text-link hover:underline">
          {authCommon.backToSignIn}
        </Link>
      </div>
    </AuthLayout>
  );
}
