import { cva, type VariantProps } from "class-variance-authority";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

const statusBadgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      status: {
        pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
        active: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
        accepted: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
        revoked: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
        invited: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
        ready: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
        processing: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
        manual_review: "bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-400",
        failed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
        archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
        queued: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
        completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
        canceled: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
      },
    },
    defaultVariants: {
      status: "pending",
    },
  }
);

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusBadgeVariants> {
  pulse?: boolean;
}

export function StatusBadge({
  className,
  status,
  pulse,
  children,
  ...props
}: StatusBadgeProps) {
  const { common } = useTranslations();
  const resolvedStatus = status || "pending";
  const label =
    common.status[resolvedStatus as keyof typeof common.status] ||
    resolvedStatus;

  return (
    <span
      className={cn(statusBadgeVariants({ status: resolvedStatus }), className)}
      {...props}
    >
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75 motion-reduce:hidden" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
        </span>
      )}
      {children || label}
    </span>
  );
}
