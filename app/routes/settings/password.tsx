import { parseWithZod } from "@conform-to/zod/v3";
import { data, href, Link } from "react-router";
import { ChangePassword } from "~/components/settings/password-action";
import { SettingRow } from "~/components/settings/setting-row";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { buttonVariants } from "~/components/ui/button";
import { serverAuth } from "~/lib/auth/auth.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { cn } from "~/lib/utils";
import { createChangePasswordSchema } from "~/lib/validations/auth";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/password";

const logger = /* @__PURE__ */ createLogger("settings.password");

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(
    getMetaDictionary(matches)?.dashboard?.settings?.pages?.password?.title,
    " - ",
  );

type ChangePasswordActionData = {
  status: "success" | "error";
  message?: string;
};

export async function action({ request, context: _context }: Route.ActionArgs) {
  await requireUser(request);

  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createChangePasswordSchema(dictionary),
  });

  if (submission.status !== "success") {
    return data<ChangePasswordActionData>({ status: "error" }, { status: 400 });
  }

  try {
    const result = await serverAuth.api.changePassword({
      headers: request.headers,
      body: {
        currentPassword: submission.value.currentPassword,
        newPassword: submission.value.newPassword,
        revokeOtherSessions: true,
      },
      returnHeaders: true,
    });
    return data<ChangePasswordActionData>(
      { status: "success" },
      { status: 200, headers: result.headers },
    );
  } catch (error) {
    if (error instanceof Response) {
      try {
        const payload = (await error.clone().json()) as {
          error?: { message?: string };
          message?: string;
        };
        const message = payload?.error?.message ?? payload?.message;
        if (message) {
          return data<ChangePasswordActionData>(
            { status: "error", message },
            { status: error.status },
          );
        }
      } catch {
        // ignore JSON parsing errors
      }
      return data<ChangePasswordActionData>(
        { status: "error" },
        { status: error.status },
      );
    }

    logger.error("Change password error", undefined, error);
    return data<ChangePasswordActionData>({ status: "error" }, { status: 500 });
  }
}

export default function ChangePasswordRoute() {
  const t = useTranslations().dashboard.settings.pages.password;
  return (
    <SettingsLayout title={t.title}>
      <SettingRow
        title={t.changeTitle}
        description={t.changeDescription}
        action={<ChangePassword />}
      />
      <SettingRow
        title={t.resetTitle}
        description={t.resetDescription}
        action={
          <Link
            target="_blank"
            rel="noopener noreferrer"
            to={href("/auth/forget-password")}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "min-h-10 px-4",
            )}
          >
            {t.resetCta}
          </Link>
        }
      />
    </SettingsLayout>
  );
}
