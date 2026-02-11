import {
  AlertTriangle,
  Clock,
  FileStack,
  FlagTriangleRight,
  type LucideIcon,
  MessageSquare,
  ShieldAlert,
  Stethoscope,
  UserPlus,
} from "lucide-react";
import type { AttentionReason } from "~/lib/constants/attention";

const iconMap: Record<AttentionReason, LucideIcon> = {
  unread_message: MessageSquare,
  overdue_todo: AlertTriangle,
  due_soon_todo: Clock,
  new_document: FileStack,
  manual_review: FlagTriangleRight,
  pending_invite: UserPlus,
  guideline_alert: Stethoscope,
  compliance_audit: ShieldAlert,
};

export function AttentionReasonIcon({
  reason,
  className,
}: {
  reason: AttentionReason;
  className?: string;
}) {
  const Icon = iconMap[reason];
  if (!Icon) return null;
  return <Icon className={className} />;
}
