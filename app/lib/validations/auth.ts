import { z } from "zod";

import { signUpRoleSchema } from "~/lib/constants/roles";
import { fallbackDictionary } from "~/lib/i18n/dictionaries";
import type { TranslationDictionary } from "~/lib/i18n/types";

interface PasswordConfirmationInput {
  newPassword: string;
  confirmPassword: string;
}

function createPasswordConfirmationRefinement(
  messages: TranslationDictionary["validation"]["auth"],
) {
  return (
    { confirmPassword, newPassword }: PasswordConfirmationInput,
    ctx: z.RefinementCtx,
  ) => {
    if (confirmPassword !== newPassword) {
      ctx.addIssue({
        path: ["confirmPassword"],
        code: z.ZodIssueCode.custom,
        message: messages.passwordConfirmationMismatch,
      });
    }
  };
}

function createCustomSignInErrorMap(
  messages: TranslationDictionary["validation"]["auth"],
): z.ZodErrorMap {
  return (issue, ctx) => {
    if (issue.code === z.ZodIssueCode.invalid_union_discriminator) {
      return { message: messages.invalidProvider };
    }
    return { message: ctx.defaultError };
  };
}

export function createEmailSchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.email;
  return z
    .string({ message: messages.required })
    .email({ message: messages.invalid })
    .toLowerCase()
    .trim();
}

export function createPasswordSchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.password;
  return z
    .string({ message: messages.required })
    .min(8, messages.minLength)
    .max(32, messages.maxLength);
}

export function createTokenSchema(dictionary: TranslationDictionary) {
  return z.string().min(1, dictionary.validation.token.required);
}

export function createSignInSchema(dictionary: TranslationDictionary) {
  const emailSchema = createEmailSchema(dictionary);
  const passwordSchema = createPasswordSchema(dictionary);

  return z.discriminatedUnion(
    "provider",
    [
      z.object({
        email: emailSchema,
        password: passwordSchema,
        provider: z.literal("sign-in"),
        redirectTo: z.string().optional(),
      }),
      z.object({
        provider: z.literal("google"),
        redirectTo: z.string().optional(),
      }),
    ],
    { errorMap: createCustomSignInErrorMap(dictionary.validation.auth) },
  );
}

export function createSignUpSchema(dictionary: TranslationDictionary) {
  const emailSchema = createEmailSchema(dictionary);
  const passwordSchema = createPasswordSchema(dictionary);
  const agreementMessage = dictionary.validation.agreement.required;
  const nameMessages = dictionary.validation.name;

  return z.object({
    email: emailSchema,
    password: passwordSchema,
    name: z
      .string({ message: nameMessages.required })
      .min(3, nameMessages.minLength)
      .trim(),
    role: signUpRoleSchema,
    agreement: z.preprocess(
      (value) =>
        value === true || value === "true" || value === "on" ? true : value,
      z.literal(true, {
        errorMap: () => ({
          message: agreementMessage,
        }),
      }),
    ),
  });
}

export function createForgetPasswordSchema(dictionary: TranslationDictionary) {
  return z.object({
    email: createEmailSchema(dictionary),
  });
}

export function createResetPasswordSchema(dictionary: TranslationDictionary) {
  const tokenSchema = createTokenSchema(dictionary);
  const passwordSchema = createPasswordSchema(dictionary);
  const passwordConfirmationRefinement = createPasswordConfirmationRefinement(
    dictionary.validation.auth,
  );

  return z
    .object({
      token: tokenSchema,
      newPassword: passwordSchema,
      confirmPassword: passwordSchema,
    })
    .superRefine(passwordConfirmationRefinement);
}

export function createChangePasswordSchema(dictionary: TranslationDictionary) {
  const passwordSchema = createPasswordSchema(dictionary);
  const passwordConfirmationRefinement = createPasswordConfirmationRefinement(
    dictionary.validation.auth,
  );

  return z
    .object({
      currentPassword: passwordSchema,
      newPassword: passwordSchema,
      confirmPassword: passwordSchema,
    })
    .superRefine(passwordConfirmationRefinement);
}

export const emailSchema = createEmailSchema(fallbackDictionary);
export const passwordSchema = createPasswordSchema(fallbackDictionary);
export const tokenSchema = createTokenSchema(fallbackDictionary);
export const signInSchema = createSignInSchema(fallbackDictionary);
export const signUpSchema = createSignUpSchema(fallbackDictionary);
export const forgetPasswordSchema =
  createForgetPasswordSchema(fallbackDictionary);
export const resetPasswordSchema =
  createResetPasswordSchema(fallbackDictionary);
export const changePasswordSchema =
  createChangePasswordSchema(fallbackDictionary);
