import { serverAuth } from "~/lib/auth/auth.server";

export function signInWithEmail(input: {
  request: Request;
  email: string;
  password: string;
}) {
  return serverAuth.api.signInEmail({
    body: {
      email: input.email,
      password: input.password,
    },
    headers: input.request.headers,
    asResponse: true,
  });
}
