import { formatDistanceToNowStrict } from "date-fns";
import { EmptyState } from "@/components/page-header";
import { FilterTabs, query } from "@/components/filter-tabs";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PIPELINE_STAGES, STAGE_LABEL } from "@/domain/pipeline";
import { requireAdminUser } from "@/server/auth/session";
import { adminPipeline } from "@/server/services/pipeline";
import { Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Pipeline" };

const ago = (d: Date | null) => (d ? `${formatDistanceToNowStrict(d)} ago` : "—");

export default async function AdminPipelinePage({ searchParams }: PageProps<"/admin/pipeline">) {
  const sp = await searchParams;
  const stage = PIPELINE_STAGES.find((s) => s === sp.stage);
  const user = await requireAdminUser();
  const { rows, counts } = await adminPipeline(user);
  const shown = stage ? rows.filter((r) => r.stage === stage) : rows;
  const options = [["all", `Everyone (${rows.length})`] as const, ...PIPELINE_STAGES.map((s) => [s, `${STAGE_LABEL[s]} (${counts[s]})`] as const)];

  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Every TA and instructor, and how far they&apos;ve got, from what they&apos;ve done in Uniflow. Longest in their stage first. <strong>Email</strong>{" "}
        opens a follow-up for their stage as a Gmail draft in your own mailbox.
      </p>
      <FilterTabs label="Filter by stage" current={stage ?? "all"} options={options} hrefFor={(v) => query("/admin/pipeline", { stage: v === "all" ? undefined : v })} />

      {shown.length === 0 ? (
        <EmptyState title="Nobody at this stage" />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Person</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="hidden md:table-cell">Courses · students · bookings</TableHead>
                <TableHead className="hidden lg:table-cell">Last sign-in</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <p className="font-medium">
                      {r.name} {r.role && <span className="text-xs font-normal text-muted-foreground">· {r.role}</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{r.email}</p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={r.stage} label={STAGE_LABEL[r.stage]} tone={r.stage === "MARKS_SUBMITTED" ? "success" : r.days >= 7 ? "warning" : "info"} />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {r.days === 0 ? "since today" : `for ${r.days} day${r.days === 1 ? "" : "s"}`}
                    </p>
                  </TableCell>
                  <TableCell className="hidden text-sm tabular-nums md:table-cell">
                    {r.courses} · {r.students} · {r.bookings}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">{ago(r.lastSignIn)}</TableCell>
                  <TableCell>
                    <a
                      href={r.compose}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                      aria-label={`Email ${r.name} (opens Gmail)`}
                    >
                      <Mail className="size-4" /> Email
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
