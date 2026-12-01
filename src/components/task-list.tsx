import { AlertCircle, CircleDot, Info } from "lucide-react";
import { List, Row } from "@/components/layout/list";
import type { Task } from "@/server/services/home";

const TONE = {
  danger: { icon: AlertCircle, className: "text-destructive", label: "Urgent" },
  warning: { icon: CircleDot, className: "text-warning", label: "To do" },
  info: { icon: Info, className: "text-info", label: "Heads-up" },
} as const;

/** A short, tappable to-do list: each row says what to do and goes straight there. */
export function TaskList({ tasks, empty }: { tasks: Task[]; empty: string }) {
  if (tasks.length === 0) return <p className="rounded-card px-4 py-3.5 text-sm text-muted-foreground material-inset">{empty}</p>;
  return (
    <List>
      {tasks.map((t) => {
        const tone = TONE[t.tone];
        const Icon = tone.icon;
        return (
          <Row
            key={t.key}
            href={t.href}
            leading={<Icon className={`size-4 ${tone.className}`} role="img" aria-label={tone.label} />}
            title={t.title}
            detail={t.detail}
            meta={<span className="hidden font-medium text-foreground sm:inline">{t.action}</span>}
          />
        );
      })}
    </List>
  );
}
