import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  ClockIcon,
  CoinsIcon,
  CreditCardIcon,
  HistoryIcon,
  RefreshCwIcon,
  SparklesIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, useLoaderData, useRouteLoaderData } from "react-router";

import { CreditBalance, PurchaseCreditsDialog } from "~/components/billing";
import { Container } from "~/components/layout/container";
import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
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
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import type { TranslationDictionary } from "~/lib/i18n/dictionaries";
import { formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary } from "~/lib/i18n/meta";
import {
  getCreditBalance,
  getTransactionHistory,
  type TransactionHistoryEntry,
} from "~/lib/services/credits.server";
import { requireUser } from "~/middlewares/auth-guard";

export const meta: MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).dashboard.billing.pageTitle;
  return [{ title }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.billing.breadcrumb"),
    to: "/dashboard/billing",
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);

  const [balance, transactions] = await Promise.all([
    getCreditBalance(user.id),
    getTransactionHistory(user.id, 20),
  ]);

  return data({
    balance: {
      balance: balance.balance,
      reservedBalance: balance.reservedBalance,
      freeTrialRemaining: balance.freeTrialRemaining,
      lifetimePurchased: balance.lifetimePurchased,
      lifetimeUsed: balance.lifetimeUsed,
    },
    transactions,
  });
}

type BillingTranslations = TranslationDictionary["dashboard"]["billing"];

function getTransactionIcon(type: string) {
  switch (type) {
    case "purchase":
      return <ArrowDownIcon className="h-4 w-4 text-emerald-500" />;
    case "usage":
      return <ArrowUpIcon className="h-4 w-4 text-destructive" />;
    case "free_trial":
      return <SparklesIcon className="h-4 w-4 text-purple-500" />;
    case "refund":
      return <RefreshCwIcon className="h-4 w-4 text-info" />;
    case "reservation":
      return <ClockIcon className="h-4 w-4 text-amber-500" />;
    case "release":
      return <CheckCircle2Icon className="h-4 w-4 text-muted-foreground" />;
    default:
      return <CoinsIcon className="h-4 w-4 text-muted-foreground" />;
  }
}

function getTransactionBadge(
  type: string,
  labels: BillingTranslations["transactions"]["badgeLabels"],
) {
  switch (type) {
    case "purchase":
      return (
        <Badge variant="default" className="bg-emerald-500">
          {labels.purchase}
        </Badge>
      );
    case "usage":
      return <Badge variant="destructive">{labels.usage}</Badge>;
    case "free_trial":
      return (
        <Badge
          variant="secondary"
          className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
        >
          {labels.freeTrial}
        </Badge>
      );
    case "refund":
      return (
        <Badge variant="outline" className="border-blue-500 text-info">
          {labels.refund}
        </Badge>
      );
    case "reservation":
      return (
        <Badge variant="outline" className="border-amber-500 text-amber-500">
          {labels.reservation}
        </Badge>
      );
    case "release":
      return <Badge variant="outline">{labels.release}</Badge>;
    default:
      return <Badge variant="outline">{type}</Badge>;
  }
}

function getServiceLabel(
  serviceType: string | null,
  labels: BillingTranslations["transactions"]["serviceLabels"],
) {
  if (!serviceType) return null;
  switch (serviceType) {
    case "guideline_analysis":
      return labels.guideline_analysis;
    case "guideline_recommendation":
      return labels.guideline_recommendation;
    case "second_opinion":
      return labels.second_opinion;
    case "deep_search":
      return labels.deep_search;
    case "trial_matcher":
      return labels.trial_matcher;
    case "molecular_tumor_board":
      return labels.molecular_tumor_board;
    default:
      return formatTranslation(labels.fallback, { service: serviceType });
  }
}

type LoaderData = {
  balance: {
    balance: number;
    reservedBalance: number;
    freeTrialRemaining: number;
    lifetimePurchased: number;
    lifetimeUsed: number;
  };
  transactions: TransactionHistoryEntry[];
};

type RootEnvData = { ENV?: { CREDIT_PRICE_CENTS?: number } };

function formatPrice(cents: number, localeTag: string): string {
  return (cents / 100).toLocaleString(localeTag, {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export default function BillingPage() {
  const { balance, transactions } = useLoaderData<LoaderData>();
  const rootData = useRouteLoaderData("root") as RootEnvData | undefined;
  const [purchaseDialogOpen, setPurchaseDialogOpen] = useState(false);
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const basePriceCents = rootData?.ENV?.CREDIT_PRICE_CENTS ?? 100;
  const pricePerCreditDisplay = formatPrice(basePriceCents, localeTag);
  const pricePerAnalysisDisplay = formatPrice(
    basePriceCents * CREDITS_PER_ANALYSIS,
    localeTag,
  );
  const { dashboard } = useTranslations();
  const t = dashboard.billing;
  const badgeLabels = t.transactions.badgeLabels;
  const serviceLabels = t.transactions.serviceLabels;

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

  return (
    <Container maxWidth="7xl" padding="none" className="space-y-6">
      <PageHeader
        size="lg"
        title={t.pageTitle}
        description={t.pageDescription}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <CreditBalance
          data={balance}
          onPurchase={() => setPurchaseDialogOpen(true)}
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCardIcon className="h-5 w-5 text-info" />
              {t.pricing.title}
            </CardTitle>
            <CardDescription>{t.pricing.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-medium">{t.pricing.perCredit}</span>
                <span className="font-bold text-2xl">
                  ${pricePerCreditDisplay}
                </span>
              </div>
              <p className="mt-1 text-muted-foreground text-sm">
                {formatTranslation(t.pricing.perCreditHelperTemplate, {
                  creditsPerAnalysis: CREDITS_PER_ANALYSIS,
                  pricePerAnalysis: pricePerAnalysisDisplay,
                })}
              </p>
            </div>

            <div className="space-y-2 text-muted-foreground text-sm">
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-500" />
                {t.pricing.bullets.cached}
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-500" />
                {t.pricing.bullets.refund}
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-500" />
                {t.pricing.bullets.neverExpire}
              </p>
            </div>

            <Button
              onClick={() => setPurchaseDialogOpen(true)}
              className="w-full"
            >
              <SparklesIcon className="mr-2 h-4 w-4" />
              {t.pricing.purchaseCta}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HistoryIcon className="h-5 w-5" />
            {t.transactions.title}
          </CardTitle>
          <CardDescription>{t.transactions.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="py-8 text-center">
              <CoinsIcon className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-2 text-muted-foreground text-sm">
                {t.transactions.empty}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-border border-y md:hidden">
                {transactions.map((transaction: TransactionHistoryEntry) => (
                  <MobileRecord key={transaction.id}>
                    <MobileRecordField
                      label={t.transactions.headers.type}
                      value={
                        <span className="flex items-center justify-end gap-2">
                          {getTransactionIcon(transaction.type)}
                          {getTransactionBadge(transaction.type, badgeLabels)}
                        </span>
                      }
                    />
                    <MobileRecordField
                      label={t.transactions.headers.service}
                      value={getServiceLabel(
                        transaction.serviceType,
                        serviceLabels,
                      )}
                    />
                    <MobileRecordField
                      label={t.transactions.headers.description}
                      value={transaction.description}
                    />
                    <MobileRecordField
                      label={t.transactions.headers.date}
                      value={formatTransactionDate(transaction.createdAt)}
                    />
                    <MobileRecordField
                      label={t.transactions.headers.amount}
                      value={
                        <span
                          className={
                            transaction.amount > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : transaction.amount < 0
                                ? "text-destructive dark:text-destructive"
                                : ""
                          }
                        >
                          {transaction.amount > 0 ? "+" : ""}
                          {transaction.amount}
                        </span>
                      }
                    />
                  </MobileRecord>
                ))}
              </div>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t.transactions.headers.date}</TableHead>
                      <TableHead>{t.transactions.headers.type}</TableHead>
                      <TableHead>{t.transactions.headers.service}</TableHead>
                      <TableHead>
                        {t.transactions.headers.description}
                      </TableHead>
                      <TableHead className="text-right">
                        {t.transactions.headers.amount}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map(
                      (transaction: TransactionHistoryEntry) => (
                        <TableRow key={transaction.id}>
                          <TableCell className="text-muted-foreground">
                            {formatTransactionDate(transaction.createdAt)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getTransactionIcon(transaction.type)}
                              {getTransactionBadge(
                                transaction.type,
                                badgeLabels,
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">
                            {getServiceLabel(
                              transaction.serviceType,
                              serviceLabels,
                            )}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-muted-foreground text-sm">
                            {transaction.description}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            <span
                              className={
                                transaction.amount > 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : transaction.amount < 0
                                    ? "text-destructive dark:text-destructive"
                                    : ""
                              }
                            >
                              {transaction.amount > 0 ? "+" : ""}
                              {transaction.amount}
                            </span>
                          </TableCell>
                        </TableRow>
                      ),
                    )}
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
    </Container>
  );
}
