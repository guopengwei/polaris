import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { Form, Link, redirect } from "react-router";
import { toast } from "sonner";

import { AuthLayout } from "~/components/auth-layout";
import {
  ErrorList,
  InputField,
  LoadingButton,
  PasswordField,
} from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { authClient } from "~/lib/auth/auth.client";
import { AppInfo } from "~/lib/config";
import { SIGN_UP_ROLE_OPTIONS } from "~/lib/constants/roles";
import { signUpSchema } from "~/lib/validations/auth";
import type { Route } from "./+types/sign-up";

export const meta: Route.MetaFunction = () => {
  return [{ title: `Sign Up - ${AppInfo.name}` }];
};

export async function clientAction({ request }: Route.ClientActionArgs) {
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: signUpSchema });

  if (submission.status !== "success") {
    return submission.reply();
  }

  const { error } = await authClient.signUp.email({
    callbackURL: "/dashboard",
    ...submission.value,
  });

  if (error) {
    return toast.error(error.message || "An unexpected error occurred.");
  }

  toast.success(
    "Sign up successful! Please check your email for a verification link.",
  );
  return redirect("/auth/sign-in");
}

export default function SignUpRoute() {
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: signUpSchema });
    },
    constraint: getZodConstraint(signUpSchema),
    shouldRevalidate: "onInput",
  });

  const isPending = useIsPending({
    formMethod: "POST",
  });

  return (
    <AuthLayout
      title="Create your account"
      description="Welcome! Please fill in the details to get started."
    >
      {/* Sign up form */}
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <fieldset className="grid gap-3 rounded-lg border border-border/60 bg-card/80 px-4 py-4">
          <legend className="font-semibold text-sm">
            How are you involved in care?
          </legend>
          <p className="-mt-2 text-muted-foreground text-xs">
            Choose the option that best describes your role. This controls the
            dashboard and tools we show you.
          </p>
          <div className="grid gap-2">
            {SIGN_UP_ROLE_OPTIONS.map((option) => {
              const inputProps = getInputProps(fields.role, {
                type: "radio",
                value: option.value,
              });
              const id = `${inputProps.id}-${option.value}`;

              return (
                <label
                  key={option.value}
                  htmlFor={id}
                  className="group relative flex cursor-pointer flex-col gap-1 rounded-md border border-border/60 bg-card px-4 py-3 transition-colors focus-within:border-primary/80 focus-within:ring-2 focus-within:ring-primary/20 hover:border-primary/70 hover:bg-primary/5"
                >
                  <input {...inputProps} id={id} className="peer sr-only" />
                  <span className="flex items-center justify-between gap-2 font-medium text-sm">
                    {option.label}
                    <span className="text-muted-foreground text-xs uppercase tracking-wide">
                      {option.persona}
                    </span>
                  </span>
                  <span className="text-muted-foreground text-xs leading-relaxed">
                    {option.description}
                  </span>
                  <span className="pointer-events-none absolute inset-y-2 right-3 grid size-6 place-items-center rounded-full border border-border/80 bg-background font-semibold text-transparent text-xs transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-background peer-focus-visible:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30">
                    ✓
                  </span>
                </label>
              );
            })}
          </div>
          <ErrorList errors={fields.role.errors} />
        </fieldset>
        <InputField
          labelProps={{ children: "Name" }}
          inputProps={{
            ...getInputProps(fields.name, { type: "text" }),
            placeholder: "John Doe",
            autoComplete: "name",
            enterKeyHint: "next",
            required: true,
          }}
          errors={fields.name.errors}
        />
        <InputField
          labelProps={{ children: "Email" }}
          inputProps={{
            ...getInputProps(fields.email, { type: "email" }),
            placeholder: "johndoe@example.com",
            autoComplete: "email",
            enterKeyHint: "next",
          }}
          errors={fields.email.errors}
        />
        <PasswordField
          labelProps={{ children: "Password" }}
          inputProps={{
            ...getInputProps(fields.password, { type: "password" }),
            placeholder: "Enter a unique password",
            autoComplete: "password",
            enterKeyHint: "done",
          }}
          errors={fields.password.errors}
        />
        <LoadingButton
          buttonText="Sign Up"
          loadingText="Signing up..."
          isPending={isPending}
        />
      </Form>

      {/* Terms of service */}
      <div className="text-balance text-center text-muted-foreground text-xs">
        By clicking continue, you agree to our{" "}
        <a href="/" className="text-primary hover:underline">
          Terms of Service
        </a>
        {" and "}
        <a href="/" className="text-primary hover:underline">
          Privacy Policy
        </a>
        .
      </div>

      {/* Sign in */}
      <div className="text-center text-sm">
        Already have an account?{" "}
        <Link to="/auth/sign-in" className="text-primary hover:underline">
          Sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
