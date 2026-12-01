/**
 * A titled part of a page. The title is a quiet mono caps label, so the content carries the
 * weight; `action` is a small link or key on the right ("All courses"). Labelled for screen
 * readers, so sections show up in the landmarks list.
 */
export function Section({ id, title, count, action, children }: { id: string; title: string; count?: number; action?: React.ReactNode; children: React.ReactNode }) {
  const headingId = `${id}-title`;
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <h2 id={headingId} className="mono-caps text-[11px] text-text-3">
          {title}
          {count !== undefined && <span className="ml-1.5 text-muted-foreground">{count}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
