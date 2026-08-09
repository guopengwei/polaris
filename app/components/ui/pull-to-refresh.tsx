import { Loader2Icon, ArrowDownIcon } from "lucide-react";
import { type ReactNode } from "react";
import { usePullToRefresh } from "~/hooks/use-pull-to-refresh";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface PullToRefreshProps {
 children: ReactNode;
 onRefresh?: () => void | Promise<void>;
 threshold?: number;
 disabled?: boolean;
}

export function PullToRefresh({
 children,
 onRefresh,
 threshold = 80,
 disabled = false,
}: PullToRefreshProps) {
 const status = useTranslations().common.status;
 const { isPulling, pullDistance, isRefreshing } = usePullToRefresh({
 onRefresh,
 threshold,
 disabled,
 });

 const showIndicator = isPulling || isRefreshing;
 const displayDistance = isRefreshing ? threshold : pullDistance;
 const indicatorOpacity = Math.min(displayDistance / threshold, 1);
 const indicatorRotation = Math.min((displayDistance / threshold) * 180, 180);

 return (
 <div className="relative">
 {/* Pull-to-refresh indicator */}
 <div
 className={cn(
 "pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-app-overlay flex items-center justify-center transition-opacity md:hidden",
 showIndicator ? "opacity-100" : "opacity-0",
 )}
 style={{
 height: `${Math.min(displayDistance, threshold + 20)}px`,
 opacity: indicatorOpacity,
 }}
 role={isRefreshing ? "status" : undefined}
 aria-live={isRefreshing ? "polite" : undefined}
 aria-atomic={isRefreshing ? "true" : undefined}
 aria-hidden={showIndicator ? undefined : true}
 >
 <span className="sr-only">{isRefreshing ? status.loading : ""}</span>
 <div
 className={cn(
 "flex size-10 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-lg transition-transform",
 isRefreshing && "animate-spin motion-reduce:animate-none",
 )}
 style={{
 transform: isRefreshing
 ? "none"
 : `rotate(${indicatorRotation}deg)`,
 }}
 >
 {isRefreshing ? (
 <Loader2Icon className="size-5" aria-hidden="true" />
 ) : (
 <ArrowDownIcon className="size-5" aria-hidden="true" />
 )}
 </div>
 </div>

 {/* Main content */}
 {children}
 </div>
 );
}
