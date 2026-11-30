import { parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { CaregiversTable } from "~/components/admin/caregivers/caregivers-table";
import { CreateCaregiverDialog } from "~/components/admin/caregivers/create-caregiver-dialog";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatCountTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  createAdminCaregiver,
  deleteAdminCaregiver,
  getAdminCaregiverErrorStatus,
  isAdminCaregiverErrorCode,
  listAdminCaregivers,
  updateAdminCaregiver,
} from "~/lib/services/admin-caregivers.server";
import { createAdminCaregiverSchemas } from "~/lib/validations/admin-caregivers";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";
import type { AdminCaregiverActionResponse } from "~/types/admin-caregivers";

const logger = /* @__PURE__ */ createLogger("admin.caregivers");

type LoaderData = {
  caregivers: Awaited<ReturnType<typeof listAdminCaregivers>>;
};

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.admin?.nav?.caregivers);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.nav.caregivers"),
    to: "/admin/caregivers",
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const caregivers = await listAdminCaregivers();
  return data<LoaderData>({ caregivers });
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await ensureFreshSession(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const schema =
    createAdminCaregiverSchemas(uiCopy).adminCaregiverMutationSchema;

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema });

  if (submission.status !== "success") {
    return data<AdminCaregiverActionResponse>(
      { status: "error", submission: submission.reply() },
      { status: 400 },
    );
  }

  const payload = submission.value;

  try {
    switch (payload.intent) {
      case "admin:caregiver:create": {
        await createAdminCaregiver(payload);
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply({ resetForm: true }),
        });
      }
      case "admin:caregiver:delete": {
        await deleteAdminCaregiver(payload.caregiverId, context.cloudflare.env);
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:caregiver:update": {
        const { intent: _intent, ...updateData } = payload;
        await updateAdminCaregiver({
          ...updateData,
          adminId: user.id,
        });
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      default:
        return data<AdminCaregiverActionResponse>(
          { status: "error", submission: submission.reply() },
          { status: 400 },
        );
    }
  } catch (error) {
    if (error instanceof Error && isAdminCaregiverErrorCode(error.message)) {
      const code = error.message;
      return data<AdminCaregiverActionResponse>(
        {
          status: "error",
          message: uiCopy.admin.caregivers.apiErrors[code],
          submission: submission.reply(),
        },
        { status: getAdminCaregiverErrorStatus(code) },
      );
    }

    logger.error("Admin caregiver action error", undefined, error);
    return data<AdminCaregiverActionResponse>(
      { status: "error", submission: submission.reply() },
      { status: 500 },
    );
  }
}

export default function AdminCaregiversRoute() {
  const { caregivers } = useLoaderData<LoaderData>();
  const { language } = useI18n();
  const t = useTranslations().admin.caregivers;
  const revalidator = useRevalidator();
  const [pendingMembershipUpdate, setPendingMembershipUpdate] = useState<{
    caregiverId: string;
    nextValue: boolean;
  } | null>(null);
  const createFetcher = useFetcher<AdminCaregiverActionResponse>({
    key: "admin-caregiver-create",
  });
  const deleteFetcher = useFetcher<AdminCaregiverActionResponse>({
    key: "admin-caregiver-delete",
  });
  const membershipFetcher = useFetcher<AdminCaregiverActionResponse>({
    key: "admin-caregiver-membership",
  });
  const lastDeleteDataRef = useRef(deleteFetcher.data);
  const lastMembershipDataRef = useRef(membershipFetcher.data);

  const displayedCaregivers = useMemo(() => {
    if (!pendingMembershipUpdate) {
      return caregivers;
    }

    return caregivers.map((caregiver) =>
      caregiver.id === pendingMembershipUpdate.caregiverId
        ? {
            ...caregiver,
            isProfessional: pendingMembershipUpdate.nextValue,
          }
        : caregiver,
    );
  }, [caregivers, pendingMembershipUpdate]);

  useEffect(() => {
    if (deleteFetcher.state !== "idle" || !deleteFetcher.data) {
      return;
    }

    if (deleteFetcher.data === lastDeleteDataRef.current) {
      return;
    }
    lastDeleteDataRef.current = deleteFetcher.data;

    if (deleteFetcher.data.status === "success") {
      toast.success(deleteFetcher.data.message ?? t.toasts.deleted);
      revalidator.revalidate();
    } else if (deleteFetcher.data.status === "error") {
      toast.error(deleteFetcher.data.message ?? t.toasts.deleteFailed);
    }
  }, [
    deleteFetcher.state,
    deleteFetcher.data,
    revalidator,
    t.toasts.deleted,
    t.toasts.deleteFailed,
  ]);

  useEffect(() => {
    const response = consumeFetcherDataOnce(
      membershipFetcher.state,
      membershipFetcher.data,
      lastMembershipDataRef,
    );

    if (!response) {
      return;
    }

    if (response.status === "success") {
      toast.success(response.message ?? t.edit.toasts.updated);
      revalidator.revalidate();
      return;
    }

    setPendingMembershipUpdate(null);
    toast.error(response.message ?? t.edit.toasts.updateFailed);
  }, [
    membershipFetcher.state,
    membershipFetcher.data,
    revalidator,
    t.edit.toasts.updated,
    t.edit.toasts.updateFailed,
  ]);

  useEffect(() => {
    if (!pendingMembershipUpdate) {
      return;
    }

    const caregiver = caregivers.find(
      (entry) => entry.id === pendingMembershipUpdate.caregiverId,
    );

    if (caregiver?.isProfessional === pendingMembershipUpdate.nextValue) {
      setPendingMembershipUpdate(null);
    }
  }, [caregivers, pendingMembershipUpdate]);

  return (
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={t.pageTitle}
        description={formatCountTranslation(
          t.activeRecordsTemplate,
          caregivers.length,
          language,
        )}
        actionsClassName="w-full sm:w-auto"
        actions={
          <CreateCaregiverDialog
            fetcher={createFetcher}
            onSuccess={() => revalidator.revalidate()}
            triggerClassName="w-full sm:w-auto"
          />
        }
      />
      <Card className="border-border/60 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <CaregiversTable
            data={displayedCaregivers}
            isMembershipUpdating={membershipFetcher.state !== "idle"}
            onDelete={(caregiver) => {
              const formData = new FormData();
              formData.append("intent", "admin:caregiver:delete");
              formData.append("caregiverId", caregiver.id);
              deleteFetcher.submit(formData, { method: "post" });
            }}
            onMembershipChange={(caregiver, nextValue) => {
              setPendingMembershipUpdate({
                caregiverId: caregiver.id,
                nextValue,
              });

              const formData = new FormData();
              formData.append("intent", "admin:caregiver:update");
              formData.append("caregiverId", caregiver.id);
              formData.append("isProfessional", String(nextValue));
              membershipFetcher.submit(formData, { method: "post" });
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
