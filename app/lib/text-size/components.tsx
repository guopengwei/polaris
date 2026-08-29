import {
  useLocation,
  useNavigation,
  useRouteLoaderData,
  useSubmit,
} from "react-router";

import type { loader as rootLoader } from "~/root";

export const TEXT_SIZES = ["default", "large"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
export function isTextSize(value: unknown): value is TextSize {
  return TEXT_SIZES.includes(value as TextSize);
}

export function useTextSize(): TextSize {
  const rootLoaderData = useRouteLoaderData<typeof rootLoader>("root");
  const rootTextSize = rootLoaderData?.textSize ?? "default";

  const { formData } = useNavigation();
  const optimisticTextSize = formData?.has("textSize")
    ? (formData.get("textSize") as TextSize)
    : null;

  return optimisticTextSize || rootTextSize;
}

export function useSetTextSize() {
  const location = useLocation();
  const submit = useSubmit();

  return (textSize: TextSize) => {
    submit(
      {
        textSize,
        returnTo: location.pathname + location.search,
      },
      {
        method: "post",
        action: "/api/text-size",
        preventScrollReset: true,
        replace: true,
      },
    );
  };
}
