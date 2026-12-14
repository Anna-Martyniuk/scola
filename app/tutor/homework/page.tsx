import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import { getInbox } from "@/lib/tutor/homework";
import { fmtDateTime } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Homework Review" };

const FILTERS = [["review", "Needs Review"], ["graded", "Graded"], ["all", "All"]] as const;

export default async function HomeworkInbox({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const filter = f === "graded" || f === "all" ? f : "review";
  const { profile } = await requireRole("tutor");
  const { rows, groupNames, needsReview } = await getInbox(profile.id, filter);

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold">Homework review</h1>
      <p className="mb-4 text-sm text-slate-500">Submissions from individual students and group members.</p>
      <div className="mb-4 flex gap-2">
        {FILTERS.map(([k, label]) => (
          <Link key={k} href={k === "review" ? "/tutor/homework" : `/tutor/homework?f=${k}`}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm", filter === k ? "border-scola-primary bg-scola-primary text-white" : "border-scola-line bg-white text-slate-600")}>
            {label}{k === "review" && needsReview > 0 && <span className={cn("rounded-full px-1.5 text-[10px]", filter === k ? "bg-white/25" : "bg-scola-primary text-white")}>{needsReview}</span>}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? <p className="text-sm text-slate-500">{filter === "review" ? "Nothing waiting for review. All caught up." : "No submissions here yet."}</p> : (
        <div className="space-y-2">
          {rows.map((r) => (
            <Link key={r.id} href={`/tutor/homework/${r.id}`} className="block">
              <Card className="flex items-center gap-3 transition hover:border-scola-primary">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 font-semibold text-sky-700">{(r.student?.full_name || r.student?.email || "?")[0]?.toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.student?.full_name || r.student?.email}</p>
                  <p className="truncate text-xs text-slate-500">{r.assignment?.title}{r.submitted_at ? ` · ${fmtDateTime(r.submitted_at, profile.timezone)}` : ""}</p>
                </div>
                {r.assignment?.group_id && <Pill tone="slate">{groupNames.get(r.assignment.group_id) ?? "Group"}</Pill>}
                <Pill tone={r.status === "graded" ? "green" : "amber"}>{r.status === "graded" ? `Graded ${r.grade}/10` : "Needs review"}</Pill>
                <ChevronRight size={16} className="text-slate-400" />
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
