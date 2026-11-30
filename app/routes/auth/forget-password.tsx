import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useMemo } from "react";
import { data, Form, Link, useActionData } from "react-router";
import { AuthLayout } from "~/components/auth-layout";
import { InputField, LoadingButton } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { createForgetPasswordSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/forget-password";

const logger = /* @__PURE__ */ createLogger("auth.forget-password");

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.auth?.forgotPassword?.title, " - ");

export async function action({ request }: Route.ActionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const authCopy = dictionary.auth;
  const forgetPasswordSchema = createForgetPasswordSchema(dictionary);
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: forgetPasswordSchema });

  if (submission.status !== "success") {
    return data(
      { submission: submission.reply(), success: false },
      { status: 400 },
    );
  }

  try {
    const { requestPasswordReset } = await import(
      "~/lib/auth/password-recovery.server"
    );
    const response = await requestPasswordReset({
      request,
      email: submission.value.email,
    });
    if (!response.ok) throw new Error("password-reset-request-failed");
    return data({ submission: submission.reply(), success: true });
  } catch (error) {
    logger.error("Password reset request failed", undefined, error);
    return data(
      {
        submission: submission.reply({
          formErrors: [authCopy.errors.unexpectedError],
        }),
        success: false,
      },
      { status: 400 },
    );
  }
}

export default function ForgetPasswordRoute() {
  const dictionary = useTranslations();
  const {
    auth: { common: authCommon, forgotPassword },
  } = dictionary;
  const forgetPasswordSchema = useMemo(() => {
    return createForgetPasswordSchema(dictionary);
  }, [dictionary]);
  const actionData = useActionData<typeof action>();
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: forgetPasswordSchema });
    },
    constraint: getZodConstraint(forgetPasswordSchema),
    shouldRevalidate: "onInput",
    lastResult: actionData?.submission,
  });

  const isPending = useIsPending({
    formMethod: "POST",
  });

  return (
    <AuthLayout
      title={forgotPassword.title}
      description={forgotPassword.description}
    >
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        {actionData?.success ? (
          <p
            role="status"
            className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950 text-sm dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100"
          >
            {forgotPassword.successToast}
          </p>
        ) : null}
        <InputField
          labelProps={{ children: authCommon.emailLabel }}
          inputProps={{
            ...getInputProps(fields.email, { type: "email" }),
            placeholder: forgotPassword.placeholder,
            autoComplete: "email",
          }}
          errors={fields.email.errors}
        />
        <LoadingButton
          buttonText={forgotPassword.button}
          loadingText={forgotPassword.buttonLoading}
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
