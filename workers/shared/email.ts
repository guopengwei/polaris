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

export async function sendEmailMessage(
  env: EmailRuntimeEnv,
  message: OutboundEmailMessage,
): Promise<string> {
  if (!hasEmailBinding(env)) {
    throw new Error("EMAIL binding is not configured");
  }

  const response = await env.EMAIL.send({
    ...message,
    from: resolveSenderIdentity(env),
  });

  if (!response.messageId)
    throw new Error("Email provider returned no receipt");
  return response.messageId;
}
