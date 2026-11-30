import { parseWithZod } from "@conform-to/zod/v3";
import { desc, eq, inArray } from "drizzle-orm";
import { useEffect, useMemo, useRef, useState } from "react";
import { data, href, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { AdjustUserCreditsDialog } from "~/components/admin/users/adjust-user-credits-dialog";
import { UsersTable } from "~/components/admin/users/users-table";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { db } from "~/lib/database/db.server";
import { creditBalances, user as users } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import { adjustCredits, getCreditBalance } from "~/lib/services/credits.server";
import { createAdminUserSchemas } from "~/lib/validations/admin-users";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";
import type { AdminUserCreditsActionResponse } from "~/types/admin-users";
import type { Route } from "./+types/index";

const logger = /* @__PURE__ */ createLogger("admin.users.index");

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.admin?.nav?.users);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.nav.users"),
    to: href("/admin/users"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      image: users.image,
      role: users.role,
      banned: users.banned,
      isProxy: users.isProxy,
      proxyOwnerId: users.proxyOwnerId,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      creditBalance: creditBalances.balance,
      creditReservedBalance: creditBalances.reservedBalance,
    })
    .from(users)
    .leftJoin(creditBalances, eq(creditBalances.userId, users.id))
    .orderBy(desc(users.createdAt));

  const proxyOwnerIds = Array.from(
    new Set(
      rows
        .map((row) => row.proxyOwnerId)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  );

  const proxyOwners =
    proxyOwnerIds.length > 0
      ? await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
          })
          .from(users)
          .where(inArray(users.id, proxyOwnerIds))
      : [];

  const proxyOwnerMap = new Map(proxyOwners.map((owner) => [owner.id, owner]));

  const usersResult = rows.map((row) => ({
    ...row,
    creditBalance: row.creditBalance ?? 0,
    creditReservedBalance: row.creditReservedBalance ?? 0,
    proxyOwnerName: row.proxyOwnerId
      ? (proxyOwnerMap.get(row.proxyOwnerId)?.name ?? null)
      : null,
    proxyOwnerEmail: row.proxyOwnerId
      ? (proxyOwnerMap.get(row.proxyOwnerId)?.email ?? null)
      : null,
  }));

  return data({
    users: usersResult,
  });
}

export async function action({ request }: Route.ActionArgs) {
  const session = await ensureFreshSession(request);
  const { user } = session;
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorT = uiCopy.admin.users.credits.apiErrors;

  if (user.role !== "admin") {
    return data<AdminUserCreditsActionResponse>(
      { status: "error", message: errorT.forbidden },
      { status: 403 },
    );
  }

  const schema = createAdminUserSchemas(uiCopy).adminUserCreditAdjustmentSchema;

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema });

  if (submission.status !== "success") {
    return data<AdminUserCreditsActionResponse>(
      {
        status: "error",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  const payload = submission.value;

  const targetUser = await db.query.user.findFirst({
    where: eq(users.id, payload.userId),
  });

  if (!targetUser) {
    return data<AdminUserCreditsActionResponse>(
      {
        status: "error",
        message: errorT.userNotFound,
        submission: submission.reply(),
      },
      { status: 404 },
    );
  }

  try {
    await adjustCredits(
      payload.userId,
      payload.amount,
      payload.reason,
      user.id,
    );
    const updatedBalance = await getCreditBalance(payload.userId);

    try {
      await createAuditEntry({
        actorId: user.id,
        patientId: payload.userId,
        action: AUDIT_ACTIONS.ADJUSTED_CREDITS,
        resourceType: AUDIT_RESOURCE_TYPES.CREDITS,
        resourceId: null,
        metadata: {
          amount: payload.amount,
          balanceAfter: updatedBalance.balance,
        },
      });
    } catch (error) {
      logger.error(
        "Failed to record credit adjustment audit entry",
        undefined,
        error,
      );
    }

    return data<AdminUserCreditsActionResponse>(
      {
        status: "success",
        message: uiCopy.admin.users.credits.toasts.updated,
        userId: payload.userId,
        balance: updatedBalance.balance,
        submission: submission.reply({ resetForm: true }),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "insufficient_balance") {
      return data<AdminUserCreditsActionResponse>(
        {
          status: "error",
          message: errorT.insufficientBalance,
          submission: submission.reply(),
        },
        { status: 400 },
      );
    }

    logger.error("Admin user credit adjustment failed", undefined, error);
    return data<AdminUserCreditsActionResponse>(
      {
        status: "error",
        message: errorT.unknown,
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function UsersPage({
  loaderData: { users },
}: Route.ComponentProps) {
  const t = useTranslations();
  const adminT = t.admin;
  const usersT = adminT.users;
  const dialogT = usersT.credits.dialog;
  const revalidator = useRevalidator();
  const creditFetcher = useFetcher<AdminUserCreditsActionResponse>({
    key: "admin-user-credit-adjustment",
  });
  const isSubmitting = creditFetcher.state !== "idle";
  const creditFetcherStateRef = useRef(creditFetcher.state);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const selectedUser = useMemo(
    () => users.find((entry) => entry.id === selectedUserId) ?? null,
    [users, selectedUserId],
  );
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const previousState = creditFetcherStateRef.current;
    const hasJustFinished =
      previousState !== "idle" && creditFetcher.state === "idle";
    creditFetcherStateRef.current = creditFetcher.state;

    if (!hasJustFinished || !creditFetcher.data) {
      return;
    }

    if (creditFetcher.data.status === "success") {
      toast.success(
        creditFetcher.data.message ?? usersT.credits.toasts.updated,
      );
      setDialogOpen(false);
      revalidator.revalidate();
      return;
    }

    toast.error(
      creditFetcher.data.message ?? usersT.credits.toasts.updateFailed,
    );
  }, [
    creditFetcher.state,
    creditFetcher.data,
    usersT.credits.toasts.updated,
    usersT.credits.toasts.updateFailed,
    revalidator.revalidate,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={
          <>
            {adminT.nav.users}
            <span className="ml-2 text-muted-foreground">({users.length})</span>
          </>
        }
      />
      <Card className="border-border/60 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <UsersTable
            key={users.length} // Reset component state when data changes
            data={users}
            onAdjustCredits={(target) => {
              setSelectedUserId(target.id);
              setDialogOpen(true);
            }}
          />
        </CardContent>
      </Card>
      <AdjustUserCreditsDialog
        open={dialogOpen}
        onOpenChange={(next) => {
          if (isSubmitting) return;
          setDialogOpen(next);
        }}
        fetcher={creditFetcher}
        user={selectedUser}
        titleTemplate={dialogT.titleTemplate}
      />
    </div>
  );
}
