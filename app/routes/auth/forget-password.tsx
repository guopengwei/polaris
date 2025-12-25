import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { useMemo } from "react";
import { Form, Link } from "react-router";
import { toast } from "sonner";

import { AuthLayout } from "~/components/auth-layout";
import { InputField, LoadingButton } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { authClient } from "~/lib/auth/auth.client";
import { AppInfo } from "~/lib/config";
import { resolveClientLanguage } from "~/lib/i18n/client";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { createForgetPasswordSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/forget-password";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).auth.forgotPassword.title;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

export async function clientAction({ request }: Route.ClientActionArgs) {
  const dictionary = getMergedDictionary(resolveClientLanguage(request));
  const authCopy = dictionary.auth;
  const forgetPasswordSchema = createForgetPasswordSchema(dictionary);
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: forgetPasswordSchema });

  if (submission.status !== "success") {
    return submission.reply();
  }

  const { error } = await authClient.forgetPassword({
    email: submission.value.email,
    redirectTo: "/auth/reset-password",
  });

  return error
    ? toast.error(error.message || authCopy.errors.unexpectedError)
    : toast.success(authCopy.forgotPassword.successToast);
}

export default function ForgetPasswordRoute() {
  const dictionary = useTranslations();
  const {
    auth: { common: authCommon, forgotPassword },
  } = dictionary;
  const forgetPasswordSchema = useMemo(() => {
    return createForgetPasswordSchema(dictionary);
  }, [dictionary]);
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: forgetPasswordSchema });
    },
    constraint: getZodConstraint(forgetPasswordSchema),
    shouldRevalidate: "onInput",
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
        <InputField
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
        <Link to="/auth/sign-in" className="text-primary hover:underline">
          {authCommon.backToSignIn}
        </Link>
      </div>
    </AuthLayout>
  );
}
