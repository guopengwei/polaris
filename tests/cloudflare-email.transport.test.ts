import type { Env } from "@workers/shared/bindings";
import { resolveSenderIdentity, sendEmailMessage } from "@workers/shared/email";
import { describe, expect, it, vi } from "vitest";

describe("shared Cloudflare email transport", () => {
  it("falls back to the verified Cloudflare sender identity", async () => {
    const env = {} as Env;

    expect(resolveSenderIdentity(env)).toEqual({
      email: "support@polaris.dpath.ai",
      name: "Polaris Health",
    });
  });

  it("uses sender env values and forwards attachments", async () => {
    const send = vi.fn().mockResolvedValue({ messageId: "email-1" });
    const env = {
      EMAIL: { send },
      EMAIL_SENDER_NAME: "Polaris Health",
      EMAIL_SENDER_ADDRESS: "support@example.com",
    } as unknown as Env;

    const messageId = await sendEmailMessage(env, {
      to: "doctor@example.com",
      subject: "Guideline Analysis",
      html: "<p>Attached</p>",
      text: "Attached",
      attachments: [
        {
          filename: "guideline-analysis.pdf",
          content: "JVBERi0xLjc=",
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    });

    expect(messageId).toBe("email-1");
    expect(resolveSenderIdentity(env)).toEqual({
      email: "support@example.com",
      name: "Polaris Health",
    });
    expect(send).toHaveBeenCalledWith({
      to: "doctor@example.com",
      from: {
        email: "support@example.com",
        name: "Polaris Health",
      },
      subject: "Guideline Analysis",
      html: "<p>Attached</p>",
      text: "Attached",
      attachments: [
        {
          filename: "guideline-analysis.pdf",
          content: "JVBERi0xLjc=",
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    });
  });

  it("throws when the EMAIL binding is missing", async () => {
    const env = {} as Env;

    await expect(
      sendEmailMessage(env, {
        to: "doctor@example.com",
        subject: "Missing binding",
        text: "Missing binding",
      }),
    ).rejects.toThrow("EMAIL binding is not configured");
  });
});
