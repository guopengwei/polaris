import { createCookie } from "react-router";
import type { TextSize } from "./components";

const cookie = createCookie("__text-size", {
  maxAge: 34560000,
  sameSite: "lax",
});

export async function parseTextSize(request: Request): Promise<TextSize> {
  const header = request.headers.get("Cookie");
  const vals = await cookie.parse(header);
  const resolved = vals?.textSize;
  return resolved === "large" ? "large" : "default";
}

export function serializeTextSize(textSize: TextSize) {
  const eatCookie = textSize === "default";
  return eatCookie
    ? cookie.serialize({}, { expires: new Date(0), maxAge: 0 })
    : cookie.serialize({ textSize });
}
