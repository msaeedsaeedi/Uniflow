import { Badge } from "@/components/ui/badge";

/** Badge tones (ui/badge.tsx): colour from the semantic tokens, the label in words. */
type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const LABELS: Record<string, [string, Tone]> = {
  // assignment
  DRAFT: ["Draft", "neutral"],
  PUBLISHED: ["Open", "success"],
  CLOSED: ["Closed", "neutral"],
  // slot
  CANCELLED: ["Cancelled", "danger"],
  // booking
  BOOKED: ["Booked", "info"],
  COMPLETED: ["Completed", "success"],
  NO_SHOW: ["No-show", "danger"],
  RESCHEDULED: ["Rescheduled", "neutral"],
  MOVED_BY_STAFF: ["Moved by staff", "neutral"],
  // evaluation
  SUBMITTED: ["Awaiting review", "warning"],
  RETURNED: ["Returned", "warning"],
  FINALIZED: ["Finalized", "success"],
  // user
  INVITED: ["Invited", "warning"],
  ACTIVE: ["Active", "success"],
  DISABLED: ["Disabled", "danger"],
  // roles
  INSTRUCTOR: ["Instructor", "info"],
  TA: ["TA", "info"],
  STUDENT: ["Student", "neutral"],
};

export function StatusBadge({ status, label, tone, className }: { status: string; label?: string; tone?: Tone; className?: string }) {
  const [defaultLabel, defaultTone] = LABELS[status] ?? [status, "neutral"];
  return (
    <Badge variant={tone ?? defaultTone} className={className}>
      {label ?? defaultLabel}
    </Badge>
  );
}

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: Tone }) {
  return <Badge variant={tone}>{children}</Badge>;
}
