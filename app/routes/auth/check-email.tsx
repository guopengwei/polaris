import { data, Form, Link, redirect } from "react-router";
import { AuthLayout } from "~/components/auth-layout";
import { Button } from "~/components/ui/button";
import { serverAuth } from "~/lib/auth/auth.server";
import {
  clearCheckEmail,
  maskEmail,
  readCheckEmail,
} from "~/lib/auth/check-email.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { Route } from "./+types/check-email";

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.auth?.errors?.signUpSuccessful);

export async function loader({ request }: Route.LoaderArgs) {
  const email = await readCheckEmail(request);
  if (!email) throw redirect("/auth/sign-up");
  return { maskedEmail: maskEmail(email) };
}

export async function action({ request }: Route.ActionArgs) {
  const email = await readCheckEmail(request);
  if (!email) throw redirect("/auth/sign-up");
  const formData = await request.formData();
  const intent = formData.get("intent");
  if (intent === "change-email") {
    return redirect("/auth/sign-up", {
      headers: { "Set-Cookie": await clearCheckEmail() },
    });
  }
  if (intent === "sign-in") {
    return redirect("/auth/sign-in", {
      headers: { "Set-Cookie": await clearCheckEmail() },
    });
  }
  const { language } = await resolveRequestLanguage(request);
  const copy = getMergedDictionary(language).auth.resendVerification;
  try {
    await serverAuth.api.sendVerificationEmail({
      body: { email, callbackURL: "/dashboard" },
      headers: request.headers,
    });
    return data({ status: "success" as const, message: copy.success });
  } catch {
    return data(
      { status: "error" as const, message: copy.failedToSend },
      { status: 400 },
    );
  }
}

export default function CheckEmailRoute({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { auth, common } = useTranslations();
  const copy = auth.resendVerification;
  return (
    <AuthLayout
      title={auth.errors.signUpSuccessful}
      description={loaderData.maskedEmail}
    >
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">{copy.tipsTitle}</p>
        <ul className="list-disc space-y-1 ps-5 text-muted-foreground text-sm">
          {copy.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        {actionData ? (
          <p
            aria-live="polite"
            className={
              actionData.status === "error"
                ? "text-destructive text-sm"
                : "text-sm text-success"
            }
          >
            {actionData.message}
          </p>
        ) : null}
        <Form method="post">
          <Button name="intent" value="resend" className="min-h-11 w-full">
            {copy.submit}
          </Button>
        </Form>
        <div className="grid gap-2 sm:grid-cols-2">
          <Form method="post">
            <Button
              name="intent"
              value="change-email"
              variant="outline"
              className="min-h-11 w-full"
            >
              {common.actions.edit}
            </Button>
          </Form>
          <Form method="post">
            <Button
              name="intent"
              value="sign-in"
              variant="ghost"
              className="min-h-11 w-full"
            >
              {copy.signInCta}
            </Button>
          </Form>
        </div>
        <Link to="/contact" className="block text-center text-link text-sm">
          {common.actions.contactSupport}
        </Link>
      </div>
    </AuthLayout>
  );
}
