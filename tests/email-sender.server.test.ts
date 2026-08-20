import type { Env, SendEmailBinding } from "@workers/shared/bindings";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import "./mocks/cloudflare-workers";
import { es } from "~/lib/i18n/locales/es";
import {
  sendEmail,
  sendVerificationEmail,
} from "~/lib/services/email-sender.server";
import { createTestContext } from "./utils/test-env";

describe("email-sender.server", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let sendMock: ReturnType<typeof vi.fn>;

  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(() => {
    sendMock = vi.fn().mockResolvedValue({ messageId: "email-2" });
    runtime.__CLOUDFLARE_ENV__ = {
      ...context.env,
      EMAIL: { send: sendMock } as SendEmailBinding,
      EMAIL_SENDER_NAME: "Polaris Health",
      EMAIL_SENDER_ADDRESS: "support@example.com",
    };
  });

  it("returns success when the Cloudflare email binding sends a message", async () => {
    const result = await sendEmail({
      to: "patient@example.com",
      subject: "Verify your email",
      html: "<p>Hello</p>",
      text: "Hello",
    });

    expect(result).toEqual({
      success: true,
      messageId: "email-2",
    });
    expect(sendMock).toHaveBeenCalledOnce();
  });

  it("returns a configuration error when EMAIL is missing", async () => {
    runtime.__CLOUDFLARE_ENV__ = {
      ...context.env,
      EMAIL: undefined as unknown as SendEmailBinding,
    };

    const result = await sendEmail({
      to: "patient@example.com",
      subject: "Missing binding",
      html: "<p>Hello</p>",
      text: "Hello",
    });

    expect(result).toEqual({
      success: false,
      error: "Email service not configured.",
    });
  });

  it("uses the shared transport for verification email rendering", async () => {
    const verificationUrl = "https://polaris.test/verify?token=abc";

    await sendVerificationEmail({
      to: "patient@example.com",
      firstName: "Pat",
      verificationUrl,
      language: "es",
    });

    expect(sendMock).toHaveBeenCalledOnce();

    const [message] = sendMock.mock.calls[0] ?? [];

    expect(message).toMatchObject({
      to: "patient@example.com",
      subject: es.emails.verification.subject,
    });

    expect(message?.text).toContain(es.emails.verification.heroTitle);
    expect(message?.text).toContain(
      es.emails.verification.greeting.replace("{name}", "Pat"),
    );
    expect(message?.html).toContain(es.emails.verification.heroTitle);
    expect(message?.html).toContain(es.emails.verification.heading);
    expect(message?.html).toContain(
      es.emails.verification.greeting.replace("{name}", "Pat"),
    );
    expect(message?.text).not.toContain("This message is in English");
    expect(message?.html).toContain(verificationUrl);
  });
});
