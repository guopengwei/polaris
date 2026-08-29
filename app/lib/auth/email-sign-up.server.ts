import { serverAuth } from "~/lib/auth/auth.server";

export function signUpWithEmail(input: {
  request: Request;
  email: string;
  name: string;
  password: string;
  preferredLanguage: string;
}) {
  return serverAuth.api.signUpEmail({
    body: {
      callbackURL: "/dashboard",
      email: input.email,
      name: input.name,
      password: input.password,
      preferredLanguage: input.preferredLanguage,
    },
    headers: input.request.headers,
  });
}
