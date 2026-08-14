import { env as runtimeEnv } from "cloudflare:workers";
import { type Env, getR2Binding } from "@workers/shared/bindings";
import { type BetterAuthOptions, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { cache } from "react";
import { PENDING_USER_ROLE, userRoleSchema } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { env as appEnv, isSecureDeployment } from "~/lib/env.server";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { languageCodeSchema } from "~/lib/i18n/schema";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { deleteAccountR2Artifacts } from "~/lib/services/account-data-deletion.server";
import { reportError } from "~/lib/utils/error-reporting.server";

// biome-ignore lint/suspicious/noExplicitAny: Better Auth expects its internal ZodType interface.
const roleValidator = userRoleSchema as unknown as any;
const preferredLanguageValidator = languageCodeSchema.optional() as unknown as
  // biome-ignore lint/suspicious/noExplicitAny: Better Auth expects its internal ZodType interface.
  any;

const options = {
  baseURL: appEnv.BETTER_AUTH_URL,
  trustedOrigins: [appEnv.BETTER_AUTH_URL],
  plugins: [],
  database: drizzleAdapter(db, {
    provider: "sqlite",
  }),
  databaseHooks: {
    user: {
      create: {
        async before(user) {
          return {
            data: {
              ...user,
              role: PENDING_USER_ROLE,
              isProfessional: false,
              isProxy: false,
              proxyOwnerId: null,
            },
          };
        },
      },
    },
  },
  secondaryStorage: {
    get: async (key) => await runtimeEnv.APP_KV.get(`_auth:${key}`, "json"),
    set: async (key, value) =>
      await runtimeEnv.APP_KV.put(`_auth:${key}`, JSON.stringify(value)),
    delete: async (key) => await runtimeEnv.APP_KV.delete(`_auth:${key}`),
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }, request) => {
      const firstName = user.name?.split(" ")[0] || "there";
      const language = request
        ? (await resolveRequestLanguage(request)).language
        : DEFAULT_LANGUAGE;

      try {
        const { sendPasswordResetEmail } = await import(
          "~/lib/services/email-sender.server"
        );

        const result = await sendPasswordResetEmail({
          to: user.email,
          firstName,
          resetUrl: url,
          language,
        });

        if (!result.success) {
          reportError(
            "Failed to send password reset email",
            result.error ?? "unknown_error",
            {
              operation: "sendPasswordResetEmail",
              email: user.email,
              userId: user.id,
              language,
            },
          );
        }
      } catch (error) {
        reportError("Failed to send password reset email", error, {
          operation: "sendPasswordResetEmail",
          email: user.email,
          userId: user.id,
          language,
        });
      }
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }, request) => {
      const firstName = user.name?.split(" ")[0] || "there";
      const language = request
        ? (await resolveRequestLanguage(request)).language
        : DEFAULT_LANGUAGE;

      try {
        const { sendVerificationEmail } = await import(
          "~/lib/services/email-sender.server"
        );

        const result = await sendVerificationEmail({
          to: user.email,
          firstName,
          verificationUrl: url,
          language,
        });

        if (!result.success) {
          reportError(
            "Failed to send verification email",
            result.error ?? "unknown_error",
            {
              operation: "sendVerificationEmail",
              email: user.email,
              userId: user.id,
              language,
            },
          );
        }
      } catch (error) {
        reportError("Failed to send verification email", error, {
          operation: "sendVerificationEmail",
          email: user.email,
          userId: user.id,
          language,
        });
      }
    },
  },
  socialProviders:
    appEnv.GOOGLE_CLIENT_ID && appEnv.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: appEnv.GOOGLE_CLIENT_ID,
            clientSecret: appEnv.GOOGLE_CLIENT_SECRET,
          },
        }
      : {},
  account: {
    accountLinking: {
      enabled: true,
      allowDifferentEmails: false,
      trustedProviders: ["google"],
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        input: false,
        defaultValue: PENDING_USER_ROLE,
        validator: {
          input: roleValidator,
          output: roleValidator,
        },
      },
      preferredLanguage: {
        type: "string",
        required: false,
        validator: {
          input: preferredLanguageValidator,
          output: preferredLanguageValidator,
        },
      },
      isProfessional: {
        type: "boolean",
        required: false,
        input: false,
      },
      isProxy: {
        type: "boolean",
        required: false,
        input: false,
      },
      proxyOwnerId: {
        type: "string",
        required: false,
        input: false,
      },
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        await deleteAccountR2Artifacts({
          accountId: user.id,
          env: runtimeEnv as Env,
        });
      },
      afterDelete: async (user) => {
        if (user.image) {
          await deleteUserImageFromR2(user.image);
        }
      },
    },
  },
  rateLimit: {
    enabled: true,
    // Better Auth's database storage uses a conditional atomic increment.
    // Cloudflare KV has no atomic consume primitive, so the previous
    // secondary-storage path could be bypassed by concurrent requests.
    storage: "database",
    window: 60, // time window in seconds
    max: 10, // max requests in the window
  },
  advanced: {
    cookiePrefix: "polaris",
    defaultCookieAttributes: {
      secure: isSecureDeployment,
      sameSite: "lax", // Must be "lax" for OAuth to work (Google redirects)
      path: "/",
      httpOnly: true,
    },
    useSecureCookies: isSecureDeployment,
    ipAddress: {
      ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for", "x-real-ip"],
    },
  },
  session: {
    expiresIn: appEnv.SESSION_MAX_AGE_SECONDS,
    updateAge: appEnv.SESSION_UPDATE_AGE_SECONDS,
    freshAge: appEnv.SESSION_FRESH_AGE_SECONDS,
    cookieCache: {
      // PHI and privileged-role changes must observe revocation immediately.
      // A signed cookie cache can otherwise outlive a server-side role/session
      // change for its full max-age window.
      enabled: false,
      maxAge: appEnv.SESSION_COOKIE_CACHE_MAX_AGE_SECONDS,
    },
    storeSessionInDatabase: true,
  },
  onAPIError: {
    // React Router route configured at `/api/auth/error` (see `app/routes.ts`).
    errorURL: "/api/auth/error",
  },
} satisfies BetterAuthOptions;

export const serverAuth = betterAuth({
  ...options,
  plugins: [...(options.plugins ?? [])],
});

export const getServerSession = cache(async (request: Request) => {
  const session = await serverAuth.api.getSession({
    headers: request.headers,
  });
  return session;
});

export const deleteUserImageFromR2 = async (imageUrl: string | null) => {
  if (!imageUrl) return;

  const isExternalUrl =
    imageUrl.startsWith("http://") || imageUrl.startsWith("https://");

  if (!isExternalUrl) {
    let r2ObjectKey = imageUrl;
    const queryParamIndex = r2ObjectKey.indexOf("?"); // remove query params
    if (queryParamIndex !== -1) {
      r2ObjectKey = r2ObjectKey.substring(0, queryParamIndex);
    }
    if (r2ObjectKey) {
      await getR2Binding(runtimeEnv as Env).delete(r2ObjectKey);
    }
  }
};

export type AuthServerSession = Awaited<
  ReturnType<typeof serverAuth.api.getSession>
>;
