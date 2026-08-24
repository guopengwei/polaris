import { parseWithZod } from "@conform-to/zod/v3";
import { dataWithError, dataWithSuccess } from "remix-toast";

import AvatarCropper from "~/components/avatar-cropper";
import { DeleteAccount, SignOut } from "~/components/settings/account-action";
import { SettingRow } from "~/components/settings/setting-row";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { useAuthUser } from "~/hooks/use-auth-user";
import { deleteUserImageFromR2, serverAuth } from "~/lib/auth/auth.server";
import { AppInfo } from "~/lib/config";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { softDeleteOwnedProxyPatients } from "~/lib/services/proxy-patient.server";
import { getAvatarUrl } from "~/lib/utils";
import { createAccountSchema } from "~/lib/validations/settings";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/account";

export const meta: Route.MetaFunction = ({ matches }) => {
  const pageTitle =
    getMetaDictionary(matches).dashboard.settings.pages.account.title;
  return [{ title: `${pageTitle} - ${AppInfo.name}` }];
};

export async function action({ request, context }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const errors = dictionary.dashboard.settings.pages.account.errors;
  const accountSchema = createAccountSchema(dictionary);

  try {
    const formData = await request.clone().formData();
    const submission = parseWithZod(formData, { schema: accountSchema });

    if (submission.status !== "success") {
      return dataWithError(null, errors.invalidFormData);
    }

    const headers = request.headers;
    const { cloudflare } = context;
    const { intent } = submission.value;
    let message = "";

    switch (intent) {
      case "delete-account":
        await ensureFreshSession(request);
        if (user.role === "admin") {
          return dataWithError(null, errors.adminAccountCannotDelete);
        }

        if (isCaregiverRole(user.role)) {
          await softDeleteOwnedProxyPatients(user.id, "owner_deleted");
        }

        await Promise.all([
          serverAuth.api.revokeSessions({ headers }),
          serverAuth.api.deleteUser({ body: {}, asResponse: false, headers }),
        ]);
        message = errors.accountDeleted;
        break;

      case "delete-avatar": {
        if (!user.image) {
          return dataWithError(null, errors.noAvatarToDelete);
        }

        await Promise.all([
          deleteUserImageFromR2(user.image),
          serverAuth.api.updateUser({
            body: { image: null },
            asResponse: false,
            headers,
          }),
        ]);
        message = errors.avatarDeleted;
        break;
      }

      case "set-avatar": {
        const image = submission.value.image;
        const fileExtension = image.type.split("/")[1];
        const objectName = `user-avatar/${user.id}.${fileExtension}`;
        const timestamp = Date.now();
        const imagePath = `${objectName}?v=${timestamp}`; // add timestamp to avoid cache

        await Promise.all([
          cloudflare.env.R2.put(objectName, image, {
            httpMetadata: { contentType: image.type },
          }),
          serverAuth.api.updateUser({
            body: { image: imagePath },
            asResponse: true,
            headers,
          }),
        ]);
        message = errors.avatarUpdated;
        break;
      }

      default:
        return dataWithError(null, errors.invalidIntent);
    }

    return dataWithSuccess(null, message);
  } catch (error) {
    console.error("Account action error:", error);
    return dataWithError(null, errors.unexpectedError);
  }
}

export default function AccountRoute() {
  const { user } = useAuthUser();
  const { avatarUrl, placeholderUrl } = getAvatarUrl(user.image, user.name);
  const t = useTranslations().dashboard.settings.pages.account;

  return (
    <SettingsLayout title={t.title}>
      <SettingRow
        title={t.avatar}
        description={t.clickToChange}
        action={
          <AvatarCropper
            avatarUrl={avatarUrl}
            placeholderUrl={placeholderUrl}
          />
        }
      />
      <SettingRow
        title={t.nameEmail}
        description={t.nameEmailTemplate
          .replace("{name}", user.name)
          .replace("{email}", user.email)}
      />
      <SettingRow
        title={t.currentSignIn}
        description={t.signedInAs.replace("{email}", user.email)}
        action={<SignOut />}
      />
      <SettingRow
        title={t.deleteAccount}
        description={t.deleteDescription}
        action={<DeleteAccount email={user.email} />}
      />
    </SettingsLayout>
  );
}
