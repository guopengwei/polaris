import { MailPlusIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { useFetcher } from "react-router";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useTranslations } from "~/lib/i18n/context";
import type { CaregiverRelationshipWithUsers } from "~/lib/services/caregiver-access.server";

export function CaregiverInviteForm({
  fetcher,
  existingCaregivers,
}: {
  fetcher: ReturnType<typeof useFetcher>;
  existingCaregivers: CaregiverRelationshipWithUsers[];
}) {
  const translations = useTranslations();
  const t = translations.dashboard.caregivers;
  const emailInputId = useId();
  const relationshipInputId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const handleInviteSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email");

    if (typeof email === "string") {
      const trimmedEmail = email.trim().toLowerCase();
      const existingCaregiver = existingCaregivers.find(
        (c) =>
          c.caregiver.email.toLowerCase() === trimmedEmail &&
          (c.status === "pending" || c.status === "accepted"),
      );

      if (existingCaregiver) {
        e.preventDefault();
        const message =
          existingCaregiver.status === "pending"
            ? t.invite.validation.alreadyInvited
            : t.invite.validation.alreadyMember;
        setEmailError(message);
        toast.error(message);
        return;
      }
    }

    setEmailError(null);
  };

  return (
    <Card className="border-border/70 bg-background">
      <CardHeader className="space-y-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <MailPlusIcon className="size-5 text-primary" aria-hidden />
          {t.invite.title}
        </CardTitle>
        <p className="text-muted-foreground text-sm">{t.invite.description}</p>
      </CardHeader>
      <CardContent>
        <fetcher.Form
          method="post"
          ref={formRef}
          className="space-y-4"
          onSubmit={handleInviteSubmit}
        >
          <input type="hidden" name="_intent" value="invite-caregiver" />
          <div className="space-y-2">
            <Label htmlFor={emailInputId}>{t.invite.form.emailLabel}</Label>
            <Input
              id={emailInputId}
              name="email"
              type="email"
              placeholder={t.invite.form.emailPlaceholder}
              required
              aria-invalid={emailError ? "true" : "false"}
              aria-describedby={
                emailError ? `${emailInputId}-error` : undefined
              }
              onChange={() => setEmailError(null)}
            />
            {emailError && (
              <p
                id={`${emailInputId}-error`}
                className="text-destructive text-sm"
              >
                {emailError}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor={relationshipInputId}>
              {t.invite.form.relationshipLabel}
            </Label>
            <Input
              id={relationshipInputId}
              name="relationship"
              placeholder={t.invite.form.relationshipPlaceholder}
            />
          </div>
          <Button type="submit" loading={fetcher.state !== "idle"}>
            {t.invite.form.sendButton}
          </Button>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}
