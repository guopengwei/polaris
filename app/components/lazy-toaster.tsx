import type { ComponentType } from "react";
import { useEffect, useState } from "react";

interface LazyToasterProps {
  position: "top-center";
  theme: "dark" | "light" | "system";
}

export function LazyToaster(props: LazyToasterProps) {
  const [Toaster, setToaster] =
    useState<ComponentType<LazyToasterProps> | null>(null);

  useEffect(() => {
    let mounted = true;
    void import("~/components/sonner.client").then((module) => {
      if (mounted) {
        setToaster(() => module.Toaster);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  return Toaster ? <Toaster {...props} /> : null;
}
