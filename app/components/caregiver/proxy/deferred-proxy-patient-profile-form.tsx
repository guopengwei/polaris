import { lazy, Suspense } from "react";
import { Skeleton } from "~/components/ui/skeleton";

type ProfileFormModule = typeof import("./proxy-patient-profile-form");
type ProfileFormProps = Parameters<
  ProfileFormModule["ProxyPatientProfileForm"]
>[0];

const LazyProfileForm = lazy(() =>
  import("./proxy-patient-profile-form").then((module) => ({
    default: module.ProxyPatientProfileForm,
  })),
);

export function DeferredProxyPatientProfileForm(props: ProfileFormProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      }
    >
      <LazyProfileForm {...props} />
    </Suspense>
  );
}
