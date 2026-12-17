import { env } from "cloudflare:workers";
import type { Env, SendEmailBinding } from "@workers/shared/bindings";
import {
  EmailSubmissionUnconfirmedError,
  sendEmailMessage,
} from "@workers/shared/email";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";

const logger = /* @__PURE__ */ createLogger("email-sender");

type EmailWorkerEnv = Pick<
  Env,
  "EMAIL" | "EMAIL_SENDER_NAME" | "EMAIL_SENDER_ADDRESS"
> & {
  EMAIL?: SendEmailBinding;
};

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailSendResult {
  success: boolean;
  submissionUnconfirmed?: boolean;
  messageId?: string;
  error?: string;
}

function resolveEmailLanguage(language?: LanguageCode): LanguageCode {
  return resolveLanguagePreference(language ?? DEFAULT_LANGUAGE, "stored")
    .effectiveLanguage;
}

function formatName(template: string, name: string) {
  return template.replace("{name}", name);
}

function getEmailCopy(language?: LanguageCode) {
  const requestedLanguage = language ?? DEFAULT_LANGUAGE;
  const resolution = resolveLanguagePreference(requestedLanguage, "stored");
  const dictionary = getMergedDictionary(resolveEmailLanguage(language));
  return {
    emails: dictionary.emails,
    availabilityNotice: resolution.fallbackReason
      ? formatTranslation(
          dictionary.common.localeAvailability.emailNoticeTemplate,
          {
            language: getLanguageMetadata(requestedLanguage).nativeName,
          },
        )
      : null,
  };
}

export async function sendEmail(
  message: EmailMessage,
  runtimeEnv: EmailWorkerEnv = env as EmailWorkerEnv,
): Promise<EmailSendResult> {
  try {
    const messageId = await sendEmailMessage(runtimeEnv, message);

    return {
      success: true,
      messageId,
    };
  } catch (error) {
    logger.error("Email sending error", undefined, error);
    return {
      success: false,
      ...(error instanceof EmailSubmissionUnconfirmedError && {
        submissionUnconfirmed: true,
      }),
      error:
        error instanceof Error &&
        error.message === "EMAIL binding is not configured"
          ? "Email service not configured."
          : error instanceof Error
            ? error.message
            : "Unknown error",
    };
  }
}

/**
 * Send email verification
 */
export async function sendVerificationEmail(params: {
  to: string;
  firstName: string;
  verificationUrl: string;
  language?: LanguageCode;
}): Promise<EmailSendResult> {
  const { availabilityNotice, emails } = getEmailCopy(params.language);
  const copy = emails.verification;
  const greeting = formatName(copy.greeting, params.firstName);

  const html = `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
 <h1 style="margin: 0; font-size: 28px;">${copy.heroTitle}</h1>
 <p style="margin: 10px 0 0 0; opacity: 0.9;">${copy.heroSubtitle}</p>
 </div>

 <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
 <h2 style="color: #1f2937; margin: 0 0 20px 0;">${copy.heading}</h2>

 <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
 ${greeting}<br><br>
 ${copy.intro}
 </p>

 <div style="text-align: center; margin: 40px 0;">
 <a href="${params.verificationUrl}"
 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
 color: white;
 padding: 16px 32px;
 text-decoration: none;
 border-radius: 8px;
 font-weight: 600;
 font-size: 16px;
 display: inline-block;">
 ${copy.action}
 </a>
 </div>

 <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 30px 0;">
 ${copy.copyInstruction}<br>
 <span style="background: #f9fafb; padding: 8px 12px; border-radius: 4px; font-family: monospace; word-break: break-all; display: inline-block; margin-top: 8px;">${params.verificationUrl}</span>
 </p>

 <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; padding: 16px; margin: 30px 0;">
 <p style="margin: 0; color: #92400e; font-size: 14px;">
 <strong>${copy.expiryLabel}</strong> ${copy.expiryDetail}
 </p>
 </div>

 <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 40px 0;">

 <p style="color: #6b7280; font-size: 14px; margin: 0;">
 ${copy.ignore}
 </p>
 </div>

 <div style="text-align: center; padding: 20px 0; color: #6b7280; font-size: 12px;">
 ${availabilityNotice ? `<p>${availabilityNotice}</p>` : ""}
 <p style="margin: 0;">${emails.footerCopyright}</p>
 </div>
 </div>
 `;

  const text = `
${copy.heroTitle}

${greeting}

${copy.intro}

${params.verificationUrl}

${copy.expiryLabel} ${copy.expiryDetail}

${copy.ignore}

${availabilityNotice ? `${availabilityNotice}\n\n` : ""}
${emails.footerCopyright}
 `.trim();

  return sendEmail({
    to: params.to,
    subject: copy.subject,
    html,
    text,
  });
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(params: {
  to: string;
  firstName: string;
  resetUrl: string;
  language?: LanguageCode;
}): Promise<EmailSendResult> {
  const { availabilityNotice, emails } = getEmailCopy(params.language);
  const copy = emails.passwordReset;
  const greeting = formatName(copy.greeting, params.firstName);

  const html = `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
 <h1 style="margin: 0; font-size: 28px;">${copy.heroTitle}</h1>
 <p style="margin: 10px 0 0 0; opacity: 0.9;">${copy.heroSubtitle}</p>
 </div>

 <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
 <h2 style="color: #1f2937; margin: 0 0 20px 0;">${copy.heading}</h2>

 <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
 ${greeting}<br><br>
 ${copy.intro}
 </p>

 <div style="text-align: center; margin: 40px 0;">
 <a href="${params.resetUrl}"
 style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
 color: white;
 padding: 16px 32px;
 text-decoration: none;
 border-radius: 8px;
 font-weight: 600;
 font-size: 16px;
 display: inline-block;">
 ${copy.action}
 </a>
 </div>

 <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 30px 0;">
 ${copy.copyInstruction}<br>
 <span style="background: #f9fafb; padding: 8px 12px; border-radius: 4px; font-family: monospace; word-break: break-all; display: inline-block; margin-top: 8px;">${params.resetUrl}</span>
 </p>

 <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 6px; padding: 16px; margin: 30px 0;">
 <p style="margin: 0; color: #991b1b; font-size: 14px;">
 <strong>${copy.expiryLabel}</strong> ${copy.expiryDetail}
 </p>
 </div>

 <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; padding: 16px; margin: 30px 0;">
 <p style="margin: 0; color: #92400e; font-size: 14px;">
 ${copy.ignore}
 </p>
 </div>

 <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 40px 0;">

 <p style="color: #6b7280; font-size: 14px; margin: 0;">
 ${copy.supportNote}
 </p>
 </div>

 <div style="text-align: center; padding: 20px 0; color: #6b7280; font-size: 12px;">
 ${availabilityNotice ? `<p>${availabilityNotice}</p>` : ""}
 <p style="margin: 0;">${emails.footerCopyright}</p>
 </div>
 </div>
 `;

  const text = `
${copy.heroTitle}

${greeting}

${copy.intro}

${params.resetUrl}

${copy.expiryLabel} ${copy.expiryDetail}

${copy.ignore}

${copy.supportNote}

${availabilityNotice ? `${availabilityNotice}\n\n` : ""}
${emails.footerCopyright}
 `.trim();

  return sendEmail({
    to: params.to,
    subject: copy.subject,
    html,
    text,
  });
}
