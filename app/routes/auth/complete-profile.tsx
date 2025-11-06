import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, Form, redirect } from "react-router";
import { z } from "zod";

import { AuthLayout } from "~/components/auth-layout";
import { ErrorList, LoadingButton } from "~/components/forms";
import { useIsPending } from "~/hooks/use-is-pending";
import { serverAuth } from "~/lib/auth/auth.server";
import {
  isSignUpRole,
  isValidUserRole,
  SIGN_UP_ROLE_OPTIONS,
  type SignUpRole,
  signUpRoleSchema,
} from "~/lib/constants/roles";

const completeProfileSchema = z.object({
  role: signUpRoleSchema,
});

type LoaderData = {
  user: {
    name: string;
    email: string;
  };
  defaultRole: SignUpRole;
};

export const meta: MetaFunction = () => {
  return [{ title: "Complete Profile · Polaris" }];
};

export async function loader({ request }: LoaderFunctionArgs) {
  const session = await serverAuth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    throw redirect("/auth/sign-in");
  }

  if (isValidUserRole(session.user.role)) {
    throw redirect("/dashboard");
  }

  const defaultRole = isSignUpRole(session.user.role)
    ? session.user.role
    : "patient";

  return data<LoaderData>({
    user: {
      name: session.user.name ?? "there",
      email: session.user.email,
    },
    defaultRole,
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const session = await serverAuth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    throw redirect("/auth/sign-in");
  }

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: completeProfileSchema });

  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  try {
    await serverAuth.api.updateUser({
      body: { role: submission.value.role },
      headers: request.headers,
      asResponse: false,
    });
  } catch (error) {
    console.error("Failed to update role", error);
    return data(
      submission.reply({
        formErrors: ["We couldn't save your role just yet. Please try again."],
      }),
      { status: 500 },
    );
  }

  return redirect("/dashboard");
}

export default function CompleteProfileRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { user, defaultRole } = loaderData;
  const [form, fields] = useForm({
    defaultValue: { role: defaultRole },
    shouldRevalidate: "onInput",
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: completeProfileSchema });
    },
  });
  const isPending = useIsPending({ formMethod: "POST" });

  return (
    <AuthLayout
      title={`Hi ${user.name}, let’s personalize Polaris`}
      description="Choose the option that describes how you’re involved in care so we can show the right dashboard."
    >
      <Form method="post" className="grid gap-4" {...getFormProps(form)}>
        <ErrorList errors={form.errors} />
        <fieldset className="grid gap-3 rounded-lg border border-border/60 bg-card/80 px-4 py-4">
          <legend className="font-semibold text-sm">Select your role</legend>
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
        <LoadingButton
          buttonText="Save and continue"
          loadingText="Updating role..."
          isPending={isPending}
        />
      </Form>
    </AuthLayout>
  );
}
