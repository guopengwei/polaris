import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { CoinsIcon } from "lucide-react";
import type { FetcherWithComponents } from "react-router";
import { ErrorList } from "~/components/forms";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { Textarea } from "~/components/ui/textarea";
import { useTranslations } from "~/lib/i18n/context";
import { createAdminUserSchemas } from "~/lib/validations/admin-users";
import type { AdminUserCreditsActionResponse } from "~/types/admin-users";
import type { UserItem } from "./users-table";

export function AdjustUserCreditsDialog({
  operationId,
  open,
  onOpenChange,
  fetcher,
  user,
  titleTemplate,
}: {
  operationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fetcher: FetcherWithComponents<AdminUserCreditsActionResponse>;
  user: UserItem | null;
  titleTemplate?: string;
}) {
  const isSubmitting = fetcher.state !== "idle";
  const t = useTranslations();
  const dialogT = t.admin.users.credits.dialog;
  // Simple property access - no need for useMemo
  const schema = createAdminUserSchemas(t).adminUserCreditAdjustmentSchema;

  const resolvedTitleTemplate = titleTemplate ?? dialogT.titleTemplate;
  const resolvedTitle = user
    ? resolvedTitleTemplate.replace("{name}", user.name)
    : dialogT.titleTemplate.replace("{name}", "—");

  const [form, fields] = useForm({
    id: `admin-user-credit-adjustment-${operationId}`,
    constraint: getZodConstraint(schema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: {
      intent: "admin:user:credits-adjust",
      userId: user?.id ?? "",
      operationId,
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema });
    },
  });

  const balance = user?.creditBalance ?? 0;
  const reserved = user?.creditReservedBalance ?? 0;
  const reasonInputProps = getInputProps(fields.reason, { type: "text" });
  const { type: _reasonType, ...reasonTextareaProps } = reasonInputProps;

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{resolvedTitle}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {dialogT.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="admin:user:credits-adjust"
          />
          <input
            name={fields.operationId.name}
            type="hidden"
            value={operationId}
          />
          <input
            {...getInputProps(fields.userId, { type: "hidden" })}
            value={user?.id ?? ""}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-4 py-3">
            <div className="space-y-0.5">
              <div className="text-muted-foreground text-xs">
                {dialogT.currentBalance}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="gap-1">
                  <CoinsIcon className="size-3 text-amber-600" />
                  {balance.toLocaleString()}
                </Badge>
                {reserved > 0 ? (
                  <span className="text-muted-foreground text-xs">
                    {dialogT.reservedTemplate.replace(
                      "{count}",
                      reserved.toLocaleString(),
                    )}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="text-right">
              <div className="font-medium text-sm">{user?.email ?? "—"}</div>
              <div className="text-muted-foreground text-xs">
                {user?.role ?? "—"}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.amount.id}>{dialogT.amountLabel}</Label>
            <Input
              {...getInputProps(fields.amount, { type: "number" })}
              placeholder="25"
              step={1}
              inputMode="numeric"
              required
            />
            <p className="text-muted-foreground text-xs">
              {dialogT.amountHelper}
            </p>
            <ErrorList errors={fields.amount.errors} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.reason.id}>{dialogT.reasonLabel}</Label>
            <Textarea
              {...reasonTextareaProps}
              placeholder={dialogT.reasonPlaceholder}
              required
            />
            <ErrorList errors={fields.reason.errors} />
          </div>

          <ResponsiveDialogFooter>
            <Button type="submit" disabled={isSubmitting || !user}>
              {isSubmitting ? dialogT.submitting : dialogT.submit}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
