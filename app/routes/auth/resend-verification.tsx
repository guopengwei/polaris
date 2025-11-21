import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { Form, Link } from "react-router";
import { toast } from "sonner";
import { z } from "zod";

import { AuthLayout } from "~/components/auth-layout";
import { InputField, LoadingButton } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { authClient } from "~/lib/auth/auth.client";
import { AppInfo } from "~/lib/config";
import type { Route } from "./+types/resend-verification";

export const meta: Route.MetaFunction = () => {
  return [{ title: `Resend Verification Email - ${AppInfo.name}` }];
};

const resendVerificationSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export async function clientAction({ request }: Route.ClientActionArgs) {
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: resendVerificationSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  const { email } = submission.value;

  const { error } = await authClient.sendVerificationEmail({
    email,
    callbackURL: "/dashboard",
  });

  if (error) {
    return toast.error(
      error.message || "Failed to send verification email. Please try again.",
    );
  }

  toast.success(
    "Verification email sent! Please check your inbox and spam folder.",
  );

  return null;
}

export default function ResendVerificationRoute() {
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: resendVerificationSchema });
    },
    constraint: getZodConstraint(resendVerificationSchema),
    shouldRevalidate: "onInput",
  });

  const isPending = useIsPending({
    formMethod: "POST",
  });

  return (
    <AuthLayout
      title="Resend Verification Email"
      description="Enter your email address to receive a new verification link"
    >
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <InputField
          labelProps={{ children: "Email address" }}
          inputProps={{
            ...getInputProps(fields.email, { type: "email" }),
            placeholder: "email@example.com",
            autoComplete: "email",
            enterKeyHint: "done",
            autoFocus: true,
          }}
          errors={fields.email.errors}
        />

        <LoadingButton
          buttonText="Send Verification Email"
          loadingText="Sending..."
          isPending={isPending}
        />
      </Form>

      <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-blue-900 text-sm">
        <p className="font-semibold">Didn't receive the email?</p>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
          <li>Check your spam or junk folder</li>
          <li>Make sure you entered the correct email address</li>
          <li>Wait a few minutes for the email to arrive</li>
        </ul>
      </div>

      <div className="text-center text-sm">
        Already verified?{" "}
        <Link to="/auth/sign-in" className="text-primary hover:underline">
          Sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
