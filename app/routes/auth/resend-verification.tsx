import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { useMemo } from "react";
import { Form, Link } from "react-router";
import { toast } from "sonner";
import { z } from "zod";

import { AuthLayout } from "~/components/auth-layout";
import { InputField, LoadingButton } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { authClient } from "~/lib/auth/auth.client";
import { AppInfo } from "~/lib/config";
import { resolveClientLanguage } from "~/lib/i18n/client";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { getMetaDictionary } from "~/lib/i18n/meta";
import type { Route } from "./+types/resend-verification";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).auth.resendVerification.title;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

function createResendVerificationSchema(invalidEmailMessage: string) {
  return z.object({
    email: z.string().email(invalidEmailMessage),
  });
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const formData = await request.formData();
  const pageCopy = getMergedDictionary(resolveClientLanguage(request)).auth
    .resendVerification;
  const resendVerificationSchema = createResendVerificationSchema(
    pageCopy.invalidEmail,
  );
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
    return toast.error(error.message || pageCopy.failedToSend);
  }

  toast.success(pageCopy.success);

  return null;
}

export default function ResendVerificationRoute() {
  const { auth: t } = useTranslations();
  const pageCopy = t.resendVerification;
  const resendVerificationSchema = useMemo(() => {
    return createResendVerificationSchema(pageCopy.invalidEmail);
  }, [pageCopy.invalidEmail]);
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
    <AuthLayout title={pageCopy.title} description={pageCopy.description}>
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <InputField
          labelProps={{ children: pageCopy.emailLabel }}
          inputProps={{
            ...getInputProps(fields.email, { type: "email" }),
            placeholder: pageCopy.emailPlaceholder,
            autoComplete: "email",
            enterKeyHint: "done",
            autoFocus: true,
          }}
          errors={fields.email.errors}
        />

        <LoadingButton
          buttonText={pageCopy.submit}
          loadingText={pageCopy.submitting}
          isPending={isPending}
        />
      </Form>

      <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-blue-900 text-sm">
        <p className="font-semibold">{pageCopy.tipsTitle}</p>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
          {pageCopy.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>

      <div className="text-center text-sm">
        {pageCopy.alreadyVerified}{" "}
        <Link to="/auth/sign-in" className="text-primary hover:underline">
          {pageCopy.signInCta}
        </Link>
      </div>
    </AuthLayout>
  );
}
