import {
  useLocation,
  useNavigation,
  useRouteLoaderData,
  useSubmit,
} from "react-router";
import { z } from "zod/v3";

import type { loader as rootLoader } from "~/root";

export const TextSizeSchema = z.object({
  textSize: z.enum(["default", "large"]),
  returnTo: z.string().optional(),
});

export type TextSize = z.infer<typeof TextSizeSchema>["textSize"];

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
