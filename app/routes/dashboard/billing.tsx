import { format } from "date-fns";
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
import { useState } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, useLoaderData, useRouteLoaderData } from "react-router";

import { CreditBalance, PurchaseCreditsDialog } from "~/components/billing";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  getCreditBalance,
  getTransactionHistory,
  type TransactionHistoryEntry,
} from "~/lib/services/credits.server";
import { requireUser } from "~/middlewares/auth-guard";

export const meta: MetaFunction = () => [{ title: "Billing & Credits" }];

export const handle = {
  breadcrumb: () => ({
    label: "Billing",
    to: "/dashboard/billing",
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);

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

function getTransactionIcon(type: string) {
  switch (type) {
    case "purchase":
      return <ArrowDownIcon className="h-4 w-4 text-emerald-500" />;
    case "usage":
      return <ArrowUpIcon className="h-4 w-4 text-red-500" />;
    case "free_trial":
      return <SparklesIcon className="h-4 w-4 text-purple-500" />;
    case "refund":
      return <RefreshCwIcon className="h-4 w-4 text-blue-500" />;
    case "reservation":
      return <ClockIcon className="h-4 w-4 text-amber-500" />;
    case "release":
      return <CheckCircle2Icon className="h-4 w-4 text-gray-500" />;
    default:
      return <CoinsIcon className="h-4 w-4 text-gray-500" />;
  }
}

function getTransactionBadge(type: string) {
  switch (type) {
    case "purchase":
      return (
        <Badge variant="default" className="bg-emerald-500">
          Purchase
        </Badge>
      );
    case "usage":
      return <Badge variant="destructive">Used</Badge>;
    case "free_trial":
      return (
        <Badge
          variant="secondary"
          className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
        >
          Free Trial
        </Badge>
      );
    case "refund":
      return (
        <Badge variant="outline" className="border-blue-500 text-blue-500">
          Refund
        </Badge>
      );
    case "reservation":
      return (
        <Badge variant="outline" className="border-amber-500 text-amber-500">
          Reserved
        </Badge>
      );
    case "release":
      return <Badge variant="outline">Released</Badge>;
    default:
      return <Badge variant="outline">{type}</Badge>;
  }
}

function getServiceLabel(serviceType: string | null) {
  if (!serviceType) return null;
  switch (serviceType) {
    case "guideline_analysis":
      return "Guideline Analysis";
    case "guideline_recommendation":
      return "Guideline Recommendation";
    case "second_opinion":
      return "Second Opinion";
    case "deep_search":
      return "Deep Search";
    case "trial_matcher":
      return "Trial Matcher";
    default:
      return serviceType;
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

function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export default function BillingPage() {
  const { balance, transactions } = useLoaderData<LoaderData>();
  const rootData = useRouteLoaderData("root") as RootEnvData | undefined;
  const [purchaseDialogOpen, setPurchaseDialogOpen] = useState(false);
  const basePriceCents = rootData?.ENV?.CREDIT_PRICE_CENTS ?? 100;
  const pricePerCreditDisplay = formatPrice(basePriceCents);
  const pricePerAnalysisDisplay = formatPrice(
    basePriceCents * CREDITS_PER_ANALYSIS,
  );

  return (
    <div className="container max-w-4xl space-y-6 py-6">
      <div>
        <h1 className="font-bold text-2xl tracking-tight">Billing & Credits</h1>
        <p className="text-muted-foreground">
          Manage your credits and view transaction history
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <CreditBalance
          data={balance}
          onPurchase={() => setPurchaseDialogOpen(true)}
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCardIcon className="h-5 w-5 text-blue-500" />
              Pricing
            </CardTitle>
            <CardDescription>
              Simple, transparent pricing for AI services
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-medium">Per Credit</span>
                <span className="font-bold text-2xl">
                  ${pricePerCreditDisplay}
                </span>
              </div>
              <p className="mt-1 text-muted-foreground text-sm">
                {CREDITS_PER_ANALYSIS} credits = 1 analysis ($
                {pricePerAnalysisDisplay} per analysis)
              </p>
            </div>

            <div className="space-y-2 text-muted-foreground text-sm">
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-500" />
                Viewing cached results is always free
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-500" />
                Full refund if analysis fails
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-500" />
                Credits never expire
              </p>
            </div>

            <Button
              onClick={() => setPurchaseDialogOpen(true)}
              className="w-full"
            >
              <SparklesIcon className="mr-2 h-4 w-4" />
              Purchase Credits
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HistoryIcon className="h-5 w-5" />
            Transaction History
          </CardTitle>
          <CardDescription>Your recent credit transactions</CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="py-8 text-center">
              <CoinsIcon className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-2 text-muted-foreground text-sm">
                No transactions yet
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx: TransactionHistoryEntry) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(tx.createdAt), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getTransactionIcon(tx.type)}
                        {getTransactionBadge(tx.type)}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {getServiceLabel(tx.serviceType)}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground text-sm">
                      {tx.description}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <span
                        className={
                          tx.amount > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : tx.amount < 0
                              ? "text-red-600 dark:text-red-400"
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
          )}
        </CardContent>
      </Card>

      <PurchaseCreditsDialog
        open={purchaseDialogOpen}
        onOpenChange={setPurchaseDialogOpen}
      />
    </div>
  );
}
