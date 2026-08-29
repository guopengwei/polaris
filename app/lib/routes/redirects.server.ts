import { redirect } from "react-router";

export function redirectPreservingQuery(request: Request, pathname: string) {
  const url = new URL(request.url);
  throw redirect(`${pathname}${url.search}`);
}
