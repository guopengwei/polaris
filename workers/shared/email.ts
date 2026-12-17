import type {
  SendEmailAddress,
  SendEmailBinding,
  SendEmailMessageBuilder,
} from "./bindings";

type EmailRuntimeEnv = {
  EMAIL?: SendEmailBinding;
  EMAIL_SENDER_NAME?: string;
  EMAIL_SENDER_ADDRESS?: string;
};

export type OutboundEmailMessage = Omit<SendEmailMessageBuilder, "from">;

const DEFAULT_SENDER_NAME = "Polaris Health";
const DEFAULT_SENDER_ADDRESS = "support@polaris.dpath.ai";

export function resolveSenderIdentity(
  env: EmailRuntimeEnv,
): Extract<SendEmailAddress, { email: string; name: string }> {
  return {
    email: env.EMAIL_SENDER_ADDRESS ?? DEFAULT_SENDER_ADDRESS,
    name: env.EMAIL_SENDER_NAME ?? DEFAULT_SENDER_NAME,
  };
}

export function hasEmailBinding(
  env: EmailRuntimeEnv,
): env is EmailRuntimeEnv & { EMAIL: SendEmailBinding } {
  return Boolean(env.EMAIL && typeof env.EMAIL.send === "function");
}

export class EmailSubmissionUnconfirmedError extends Error {
  constructor() {
    super("Email provider receipt unavailable");
  }
}

export async function sendEmailMessage(
  env: EmailRuntimeEnv,
  message: OutboundEmailMessage,
): Promise<string> {
  if (!hasEmailBinding(env)) {
    throw new Error("EMAIL binding is not configured");
  }

  let response: Awaited<ReturnType<SendEmailBinding["send"]>>;
  try {
    response = await env.EMAIL.send({
      ...message,
      from: resolveSenderIdentity(env),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "E_RATE_LIMIT_EXCEEDED")
      throw error;
    // Cloudflare returns a coded rejection for validation, quota and delivery failures.
    // A lost transport response leaves the acceptance outcome unknown.
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string" &&
      error.code.startsWith("E_") &&
      error.code !== "E_INTERNAL_SERVER_ERROR"
    )
      throw error;
    throw new EmailSubmissionUnconfirmedError();
  }
  if (!response?.messageId) throw new EmailSubmissionUnconfirmedError();
  return response.messageId;
}
