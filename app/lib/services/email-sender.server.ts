import { env } from "cloudflare:workers";
import type { Env } from "@workers/shared/bindings";

type EmailWorkerEnv = Env & {
  EMAIL_SENDER_NAME?: string;
  EMAIL_SENDER_ADDRESS?: string;
};

type MailChannelsResponse = {
  id?: string;
};

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Send an email using Cloudflare Email Workers
 * https://developers.cloudflare.com/email-routing/email-workers/send-email-workers/
 */
export async function sendEmail(
  message: EmailMessage,
): Promise<EmailSendResult> {
  try {
    const runtimeEnv = env as EmailWorkerEnv;
    const senderName = runtimeEnv.EMAIL_SENDER_NAME ?? "Polaris Health";
    const senderAddress =
      runtimeEnv.EMAIL_SENDER_ADDRESS ?? "support@polaris.dpath.ai";

    // Create the email message using MailChannels API (Cloudflare's email sending service)
    const emailPayload = {
      personalizations: [
        {
          to: [{ email: message.to }],
        },
      ],
      from: {
        email: senderAddress,
        name: senderName,
      },
      subject: message.subject,
      content: [
        {
          type: "text/html",
          value: message.html,
        },
        ...(message.text
          ? [
              {
                type: "text/plain",
                value: message.text,
              },
            ]
          : []),
      ],
    };

    // Send via MailChannels API (integrated with Cloudflare)
    const response = await fetch("https://api.mailchannels.net/tx/v1/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(emailPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Email sending failed:", {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return {
        success: false,
        error: `Email sending failed: ${response.statusText}`,
      };
    }

    // MailChannels returns the message ID on success
    const result = (await response.json()) as MailChannelsResponse;

    return {
      success: true,
      messageId: result.id ?? crypto.randomUUID(),
    };
  } catch (error) {
    console.error("Email sending error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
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
}): Promise<EmailSendResult> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">Welcome to Polaris Health</h1>
        <p style="margin: 10px 0 0 0; opacity: 0.9;">Your healthcare journey starts here</p>
      </div>

      <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <h2 style="color: #1f2937; margin: 0 0 20px 0;">Verify Your Email Address</h2>

        <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
          Hi ${params.firstName},<br><br>
          Thank you for signing up for Polaris Health! To complete your registration and start managing your health information, please verify your email address by clicking the button below.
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
            Verify Email Address
          </a>
        </div>

        <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 30px 0;">
          Or copy and paste this link into your browser:<br>
          <span style="background: #f9fafb; padding: 8px 12px; border-radius: 4px; font-family: monospace; word-break: break-all; display: inline-block; margin-top: 8px;">${params.verificationUrl}</span>
        </p>

        <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; padding: 16px; margin: 30px 0;">
          <p style="margin: 0; color: #92400e; font-size: 14px;">
            <strong>Important:</strong> This verification link will expire in 24 hours for your security.
          </p>
        </div>

        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 40px 0;">

        <p style="color: #6b7280; font-size: 14px; margin: 0;">
          If you didn't create an account with Polaris Health, please disregard this email.
        </p>
      </div>

      <div style="text-align: center; padding: 20px 0; color: #6b7280; font-size: 12px;">
        <p style="margin: 0;">© 2024 Polaris Health. All rights reserved.</p>
      </div>
    </div>
  `;

  const text = `
Welcome to Polaris Health!

Hi ${params.firstName},

Thank you for signing up for Polaris Health! To complete your registration, please verify your email address by clicking the link below:

${params.verificationUrl}

This verification link will expire in 24 hours for your security.

If you didn't create an account with Polaris Health, please disregard this email.

© 2024 Polaris Health. All rights reserved.
  `.trim();

  return sendEmail({
    to: params.to,
    subject: "Verify your Polaris Health account",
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
}): Promise<EmailSendResult> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">Password Reset</h1>
        <p style="margin: 10px 0 0 0; opacity: 0.9;">Secure your account</p>
      </div>

      <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <h2 style="color: #1f2937; margin: 0 0 20px 0;">Reset Your Password</h2>

        <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
          Hi ${params.firstName},<br><br>
          We received a request to reset your Polaris Health account password. If you made this request, please click the button below to create a new password.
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
            Reset Password
          </a>
        </div>

        <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 30px 0;">
          Or copy and paste this link into your browser:<br>
          <span style="background: #f9fafb; padding: 8px 12px; border-radius: 4px; font-family: monospace; word-break: break-all; display: inline-block; margin-top: 8px;">${params.resetUrl}</span>
        </p>

        <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 6px; padding: 16px; margin: 30px 0;">
          <p style="margin: 0; color: #991b1b; font-size: 14px;">
            <strong>Security Notice:</strong> This password reset link will expire in 1 hour for your protection.
          </p>
        </div>

        <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; padding: 16px; margin: 30px 0;">
          <p style="margin: 0; color: #92400e; font-size: 14px;">
            <strong>Didn't request this?</strong> If you didn't request a password reset, please ignore this email. Your account remains secure.
          </p>
        </div>

        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 40px 0;">

        <p style="color: #6b7280; font-size: 14px; margin: 0;">
          If you need further assistance, please contact our support team.
        </p>
      </div>

      <div style="text-align: center; padding: 20px 0; color: #6b7280; font-size: 12px;">
        <p style="margin: 0;">© 2024 Polaris Health. All rights reserved.</p>
      </div>
    </div>
  `;

  const text = `
Password Reset

Hi ${params.firstName},

We received a request to reset your Polaris Health account password. If you made this request, please click the link below to create a new password:

${params.resetUrl}

This password reset link will expire in 1 hour for your protection.

If you didn't request a password reset, please ignore this email. Your account remains secure.

© 2024 Polaris Health. All rights reserved.
  `.trim();

  return sendEmail({
    to: params.to,
    subject: "Reset your Polaris Health password",
    html,
    text,
  });
}
