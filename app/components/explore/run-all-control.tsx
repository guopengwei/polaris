import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
export function RunAllControl({
  reviewBlocked,
  disabled,
  label,
  proxyPatientId,
}: {
  reviewBlocked: boolean;
  disabled: boolean;
  label: string;
  proxyPatientId?: string;
}) {
  const copy = useAttentionCopy();
  return reviewBlocked ? (
    <Button asChild size="sm">
      <Link
        to={
          proxyPatientId
            ? `/dashboard/managed-patients/${proxyPatientId}/needs-attention`
            : "/dashboard/needs-attention"
        }
      >
        {copy.title}
      </Link>
    </Button>
  ) : (
    <Button type="submit" size="sm" disabled={disabled}>
      {label}
    </Button>
  );
}
