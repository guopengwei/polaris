import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { Form, Link } from "react-router";
import { toast } from "sonner";

import { AuthLayout } from "~/components/auth-layout";
import { InputField, LoadingButton } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { authClient } from "~/lib/auth/auth.client";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { forgetPasswordSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/forget-password";

export const meta: Route.MetaFunction = () => {
  return [{ title: `Forgot your password? - ${AppInfo.name}` }];
};

export async function clientAction({ request }: Route.ClientActionArgs) {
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
    ? toast.error(error.message || "An unexpected error occurred.")
    : toast.success("Password reset link sent to your email!");
}

export default function ForgetPasswordRoute() {
  const {
    auth: { common: authCommon, forgotPassword },
  } = useTranslations();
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
