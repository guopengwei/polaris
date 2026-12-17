import { parseWithZod } from "@conform-to/zod/v3";
import { and, asc, count, desc, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { useEffect, useMemo, useRef, useState } from "react";
import { data, href, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { AdjustUserCreditsDialog } from "~/components/admin/users/adjust-user-credits-dialog";
import { UsersTable } from "~/components/admin/users/users-table";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { ALL_USER_ROLE_VALUES } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { creditBalances, user as users } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { adjustCredits } from "~/lib/services/credits.server";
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

  const params = new URL(request.url).searchParams;
  const name = [...(params.get("name") ?? "").trim()].slice(0, 80).join("");
  const roles = ALL_USER_ROLE_VALUES.filter((role) =>
    params.getAll("role").includes(role),
  );
  const banned = ["active", "banned"].filter((status) =>
    params.getAll("banned").includes(status),
  );
  const isProxy = ["proxy", "regular"].filter((status) =>
    params.getAll("isProxy").includes(status),
  );
  const proxyOwners = alias(users, "proxy_owner");
  const sortColumns = {
    name: sql`lower(${users.name})`,
    id: users.id,
    role: users.role,
    proxyOwnerEmail: proxyOwners.email,
    isProxy: users.isProxy,
    banned: users.banned,
    emailVerified: users.emailVerified,
    creditBalance: sql`coalesce(${creditBalances.balance}, 0)`,
    createdAt: users.createdAt,
  };
  const requestedSort = params.get("sort") ?? "name";
  const sort = Object.hasOwn(sortColumns, requestedSort)
    ? (requestedSort as keyof typeof sortColumns)
    : "name";
  const descending = params.get("direction") === "desc";
  const pageSize = 10;
  const pageInput = params.get("page") ?? "";
  const requestedPageIndex = /^\d{1,7}$/.test(pageInput)
    ? Math.max(0, Number(pageInput) - 1)
    : 0;
  const where = and(
    name
      ? or(
          sql`instr(lower(${users.name}), lower(${name})) > 0`,
          sql`instr(lower(${users.email}), lower(${name})) > 0`,
        )
      : undefined,
    roles.length ? inArray(users.role, roles) : undefined,
    banned.length === 1
      ? eq(sql`coalesce(${users.banned}, 0)`, banned[0] === "banned" ? 1 : 0)
      : undefined,
    isProxy.length === 1
      ? eq(sql`coalesce(${users.isProxy}, 0)`, isProxy[0] === "proxy" ? 1 : 0)
      : undefined,
  );
  const counts = await db.select({ total: count() }).from(users).where(where);
  const total = counts[0]?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);
  const pageIndex = Math.min(requestedPageIndex, Math.max(0, pageCount - 1));
  const order = descending ? desc : asc;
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
      proxyOwnerName: proxyOwners.name,
      proxyOwnerEmail: proxyOwners.email,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      creditBalance: creditBalances.balance,
      creditReservedBalance: creditBalances.reservedBalance,
    })
    .from(users)
    .leftJoin(proxyOwners, eq(users.proxyOwnerId, proxyOwners.id))
    .leftJoin(creditBalances, eq(creditBalances.userId, users.id))
    .where(where)
    .orderBy(order(sortColumns[sort]), asc(users.id))
    .limit(pageSize)
    .offset(pageIndex * pageSize);
  return data({
    users: rows.map((row) => ({
      ...row,
      creditBalance: row.creditBalance ?? 0,
      creditReservedBalance: row.creditReservedBalance ?? 0,
    })),
    tableQuery: {
      name,
      roles,
      banned,
      isProxy,
      sort,
      descending,
      pageCount,
      pageSize,
      pageIndex,
      total,
    },
    adminId: user.id,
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
    const balance = await adjustCredits(
      payload.userId,
      payload.amount,
      payload.reason,
      user.id,
      {
        transactionId: `admin-adjustment:${payload.operationId}`,
      },
    );
    return data<AdminUserCreditsActionResponse>(
      {
        status: "success",
        message: uiCopy.admin.users.credits.toasts.updated,
        userId: payload.userId,
        operationId: payload.operationId,
        balance,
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
  loaderData: { users, adminId, tableQuery },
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
  const [operationId, setOperationId] = useState("");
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
      const { operationId: confirmed, userId } = creditFetcher.data;
      if (
        !confirmed ||
        !userId ||
        confirmed !== operationId ||
        userId !== selectedUserId
      )
        return;
      const key = adjustmentKey(adminId, userId);
      if (sessionStorage.getItem(key) === confirmed)
        sessionStorage.removeItem(key);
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
    adminId,
    operationId,
    selectedUserId,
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
            <span className="ml-2 text-muted-foreground">
              ({tableQuery.total})
            </span>
          </>
        }
      />
      <Card className="border-border/60 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <UsersTable
            data={users}
            query={tableQuery}
            onAdjustCredits={(target) => {
              // Keep the key across dialog closes, reloads and lost responses.
              // Do not store the amount or free-text reason on the device.
              try {
                const key = adjustmentKey(adminId, target.id);
                const pending =
                  sessionStorage.getItem(key) ?? crypto.randomUUID();
                sessionStorage.setItem(key, pending);
                setOperationId(pending);
              } catch {
                toast.error(usersT.credits.toasts.updateFailed);
                return;
              }
              setSelectedUserId(target.id);
              setDialogOpen(true);
            }}
          />
        </CardContent>
      </Card>
      <AdjustUserCreditsDialog
        operationId={operationId}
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

function adjustmentKey(adminId: string, userId: string) {
  return JSON.stringify(["credit-adjustment", adminId, userId]);
}
