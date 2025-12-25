import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { useMemo } from "react";
import { data, Form, Link, redirect } from "react-router";
import { toast } from "sonner";

import { AuthLayout } from "~/components/auth-layout";
import { LoadingButton, PasswordField } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { authClient } from "~/lib/auth/auth.client";
import { AppInfo } from "~/lib/config";
import { resolveClientLanguage } from "~/lib/i18n/client";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { createResetPasswordSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/reset-password";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).auth.resetPassword.title;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) return redirect("/auth/sign-in");
  return data({ token });
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const dictionary = getMergedDictionary(resolveClientLanguage(request));
  const authCopy = dictionary.auth;
  const resetPasswordSchema = createResetPasswordSchema(dictionary);
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: resetPasswordSchema });

  if (submission.status !== "success") {
    return submission.reply();
  }

  const { error } = await authClient.resetPassword({
    newPassword: submission.value.newPassword,
    token: submission.value.token,
  });

  if (error) {
    return toast.error(error.message || authCopy.errors.unexpectedError);
  }

  toast.success(authCopy.resetPassword.successToast);
  return redirect("/auth/sign-in");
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
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: resetPasswordSchema });
    },
    constraint: getZodConstraint(resetPasswordSchema),
    shouldRevalidate: "onInput",
  });

  const isPending = useIsPending({
    formMethod: "POST",
  });

  return (
    <AuthLayout
      title={resetPassword.title}
      description={resetPassword.description}
    >
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <input type="hidden" name="token" value={token} />
        <PasswordField
          labelProps={{ children: authCommon.newPasswordLabel }}
          inputProps={{
            ...getInputProps(fields.newPassword, { type: "password" }),
          }}
          errors={fields.newPassword.errors}
        />
        <PasswordField
          labelProps={{ children: authCommon.confirmPasswordLabel }}
          inputProps={{
            ...getInputProps(fields.confirmPassword, { type: "password" }),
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
        <Link to="/auth/sign-in" className="text-primary hover:underline">
          {authCommon.backToSignIn}
        </Link>
      </div>
    </AuthLayout>
  );
}
