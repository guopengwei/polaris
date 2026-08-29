import { serverAuth } from "~/lib/auth/auth.server";

export function requestPasswordReset(input: {
  request: Request;
  email: string;
}) {
  return serverAuth.api.requestPasswordReset({
    body: {
      email: input.email,
      redirectTo: "/auth/reset-password",
    },
    headers: input.request.headers,
    asResponse: true,
  });
}

export function resetPassword(input: {
  request: Request;
  newPassword: string;
  token: string;
}) {
  return serverAuth.api.resetPassword({
    body: {
      newPassword: input.newPassword,
      token: input.token,
    },
    headers: input.request.headers,
    asResponse: true,
  });
}
