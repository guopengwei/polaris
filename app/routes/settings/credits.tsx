import { ArrowDownIcon, ArrowUpIcon, ClockIcon, CoinsIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  data,
  type LoaderFunctionArgs,
  type MetaFunction,
  redirect,
  useLoaderData,
  useRevalidator,
} from "react-router";

import { CreditBalance, PurchaseCreditsDialog } from "~/components/billing";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getCreditCheckoutCopy } from "~/lib/i18n/credit-checkout-copy";
import { formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import {
  getCreditBalance,
  getTransactionHistory,
  type TransactionHistoryEntry,
} from "~/lib/services/credits.server";
import { getOwnedCheckoutPaymentStatus } from "~/lib/services/stripe.server";
import { requireUser } from "~/middlewares/auth-guard";

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(
    getMetaDictionary(matches)?.dashboard?.settings?.pages?.credits?.title,
  );

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role) && !isCaregiverRole(user.role)) {
    throw redirect("/settings/account");
  }

  const query = new URL(request.url).searchParams;
  const [balance, transactions, checkout] = await Promise.all([
    getCreditBalance(user.id),
    getTransactionHistory(user.id, 10),
    getOwnedCheckoutPaymentStatus(user.id, query.get("session_id")),
  ]);

  return data(
    {
      balance,
      transactions,
      checkout,
      exitedCheckout: query.get("canceled") === "true",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

function getTransactionIcon(type: string) {
  switch (type) {
    case "purchase":
      return <ArrowDownIcon className="h-4 w-4 text-emerald-500" />;
    case "usage":
      return <ArrowUpIcon className="h-4 w-4 text-destructive" />;
    case "reservation":
      return <ClockIcon className="h-4 w-4 text-amber-500" />;
    default:
      return <CoinsIcon className="h-4 w-4 text-muted-foreground" />;
  }
}

export default function CreditSettingsRoute() {
  const { balance, transactions, checkout, exitedCheckout } =
    useLoaderData<typeof loader>();
  const { state: refreshState, revalidate } = useRevalidator();
  const poll = useRef({ id: "", attempts: 0 });
  const checkoutId = checkout?.id;
  const checkoutStatus = checkout?.status;
  useEffect(() => {
    if (!checkoutId || checkoutStatus !== "pending") return;
    if (poll.current.id !== checkoutId)
      poll.current = { id: checkoutId, attempts: 0 };
    if (poll.current.attempts >= 5 || refreshState !== "idle") return;
    const timer = window.setTimeout(() => {
      poll.current.attempts += 1;
      void revalidate();
    }, 4_000);
    return () => window.clearTimeout(timer);
  }, [checkoutId, checkoutStatus, refreshState, revalidate]);
  const [purchaseDialogOpen, setPurchaseDialogOpen] = useState(false);
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const checkoutCopy = getCreditCheckoutCopy(language);
  const t = useTranslations();
  const settingsT = t.dashboard.settings.pages.credits;
  const transactionT = t.dashboard.billing.transactions;
  const badgeLabels = transactionT.badgeLabels;
  const historyHeaders = settingsT.history.headers;

  const dateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
  }, [localeTag]);

  const formatTransactionDate = useMemo(() => {
    return (value: unknown) => {
      if (!value) return "—";
      const date = value instanceof Date ? value : new Date(String(value));
      return Number.isNaN(date.getTime())
        ? String(value)
        : dateFormatter.format(date);
    };
  }, [dateFormatter]);

  const badgeCopy = useMemo(
    () => ({
      purchase: badgeLabels.purchase,
      usage: badgeLabels.usage,
      reservation: badgeLabels.reservation,
      refund: badgeLabels.refund,
      release: badgeLabels.release,
      free_trial: badgeLabels.freeTrial,
    }),
    [badgeLabels],
  );

  return (
    <SettingsLayout title={settingsT.title} description={settingsT.description}>
      <div className="space-y-6 px-4 py-6 sm:px-6">
        {(checkout || exitedCheckout) && (
          <div className="rounded-lg border bg-card p-4 text-sm">
            <p role="status">
              {checkout
                ? formatTranslation(checkoutCopy[checkout.status], {
                    credits: new Intl.NumberFormat(localeTag).format(
                      checkout.credits,
                    ),
                  })
                : checkoutCopy.exited}
            </p>
            {checkoutStatus === "pending" && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void revalidate()}
                disabled={refreshState !== "idle"}
                className="mt-3 min-h-11"
              >
                {checkoutCopy.refresh}
              </Button>
            )}
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          <CreditBalance
            data={balance}
            onPurchase={() => setPurchaseDialogOpen(true)}
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CoinsIcon className="h-5 w-5 text-amber-500" />
                {settingsT.addCredits.title}
              </CardTitle>
              <CardDescription>
                {formatTranslation(settingsT.addCredits.description, {
                  provider: "Stripe",
                })}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-muted-foreground text-sm">
              <p>{settingsT.addCredits.helper}</p>
              <Button
                type="button"
                onClick={() => setPurchaseDialogOpen(true)}
                className="min-h-11"
              >
                {settingsT.addCredits.cta}
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClockIcon className="h-5 w-5" />
              {settingsT.history.title}
            </CardTitle>
            <CardDescription>{settingsT.history.description}</CardDescription>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="py-6 text-muted-foreground text-sm">
                {settingsT.history.empty}
              </p>
            ) : (
              <>
                <div className="divide-y divide-border border-y md:hidden">
                  {transactions.map((tx: TransactionHistoryEntry) => (
                    <MobileRecord key={tx.id}>
                      <MobileRecordField
                        label={historyHeaders.date}
                        value={formatTransactionDate(tx.createdAt)}
                      />
                      <MobileRecordField
                        label={historyHeaders.type}
                        value={
                          <span className="flex items-center justify-end gap-2">
                            {getTransactionIcon(tx.type)}
                            {badgeCopy[tx.type as keyof typeof badgeCopy] ??
                              tx.type}
                          </span>
                        }
                      />
                      <MobileRecordField
                        label={historyHeaders.description}
                        value={tx.description ?? "—"}
                      />
                      <MobileRecordField
                        label={historyHeaders.amount}
                        value={`${tx.amount > 0 ? "+" : ""}${tx.amount}`}
                      />
                    </MobileRecord>
                  ))}
                </div>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{historyHeaders.date}</TableHead>
                        <TableHead>{historyHeaders.type}</TableHead>
                        <TableHead>{historyHeaders.description}</TableHead>
                        <TableHead className="text-right">
                          {historyHeaders.amount}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactions.map((tx: TransactionHistoryEntry) => (
                        <TableRow key={tx.id}>
                          <TableCell className="text-muted-foreground text-sm">
                            {formatTransactionDate(tx.createdAt)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getTransactionIcon(tx.type)}
                              <span className="rounded-full bg-muted px-2 py-0.5 text-foreground text-xs">
                                {badgeCopy[tx.type as keyof typeof badgeCopy] ??
                                  tx.type}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate text-muted-foreground text-sm">
                            {tx.description ?? "—"}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            <span
                              className={
                                tx.amount > 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : tx.amount < 0
                                    ? "text-destructive dark:text-destructive"
                                    : ""
                              }
                            >
                              {tx.amount > 0 ? "+" : ""}
                              {tx.amount}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <PurchaseCreditsDialog
          open={purchaseDialogOpen}
          onOpenChange={setPurchaseDialogOpen}
        />
      </div>
    </SettingsLayout>
  );
}
