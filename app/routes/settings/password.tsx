import { parseWithZod } from "@conform-to/zod";
import { data, href, Link } from "react-router";

import { ChangePassword } from "~/components/settings/password-action";
import { SettingRow } from "~/components/settings/setting-row";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { buttonVariants } from "~/components/ui/button";
import { serverAuth } from "~/lib/auth/auth.server";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { changePasswordSchema } from "~/lib/validations/auth";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/password";

export const meta: Route.MetaFunction = () => {
  return [{ title: `Password - ${AppInfo.name}` }];
};

export async function action({ request, context: _context }: Route.ActionArgs) {
  await requireUser(request.headers);

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: changePasswordSchema });

  if (submission.status !== "success") {
    return data(
      { status: "error", message: "Invalid form data." },
      { status: 400 },
    );
  }

  try {
    await serverAuth.api.changePassword({
      headers: request.headers,
      body: {
        currentPassword: submission.value.currentPassword,
        newPassword: submission.value.newPassword,
        revokeOtherSessions: true,
      },
      asResponse: false,
    });
    return data(
      {
        status: "success",
        message: "Password changed successfully! Other sessions revoked.",
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof Response) {
      let message = "An unexpected error occurred.";
      try {
        const payload = (await error.clone().json()) as {
          error?: { message?: string };
          message?: string;
        };
        message = payload?.error?.message ?? payload?.message ?? message;
      } catch {
        // ignore JSON parsing errors
      }
      return data({ status: "error", message }, { status: error.status });
    }

    console.error("Change password error:", error);
    return data(
      { status: "error", message: "An unexpected error occurred." },
      { status: 500 },
    );
  }
}

export default function ChangePasswordRoute() {
  const t = useTranslations().dashboard.settings?.pages.password;
  return (
    <SettingsLayout title={t?.title ?? "Password"}>
      <SettingRow
        title={t?.changeTitle ?? "Change your password"}
        description={
          t?.changeDescription ??
          "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below."
        }
        action={<ChangePassword />}
      />
      <SettingRow
        title={t?.resetTitle ?? "Reset your password"}
        description={
          t?.resetDescription ??
          "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too."
        }
        action={
          <Link
            target="_blank"
            to={href("/auth/forget-password")}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            {t?.resetCta ?? "Reset password ↗"}
          </Link>
        }
      />
    </SettingsLayout>
  );
}
