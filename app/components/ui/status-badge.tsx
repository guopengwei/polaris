import { cva, type VariantProps } from "class-variance-authority";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

const statusBadgeVariants = cva(
 "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
 {
 variants: {
   status: {
     pending: "bg-warning/20 text-warning-foreground dark:text-warning",
     active: "bg-success/20 text-success-foreground dark:text-success",
     accepted: "bg-success/20 text-success-foreground dark:text-success",
     revoked: "bg-destructive/20 text-destructive-foreground dark:text-destructive",
     invited: "bg-info/20 text-info-foreground dark:text-info",
     ready: "bg-success/20 text-success-foreground dark:text-success",
     processing: "bg-info/20 text-info-foreground dark:text-info",
     manual_review: "bg-warning/20 text-warning-foreground dark:text-warning",
     failed: "bg-destructive/20 text-destructive-foreground dark:text-destructive",
     archived: "bg-muted text-muted-foreground",
     queued: "bg-info/20 text-info-foreground dark:text-info",
     completed: "bg-success/20 text-success-foreground dark:text-success",
     canceled: "bg-muted text-muted-foreground",
   },
 }, defaultVariants: {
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
