import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth/roles";
import { getMonthIncome, getTutorStudents } from "@/lib/tutor/queries";
import { getGroups } from "@/lib/tutor/groups";
import { owedAmount, paymentInfo, sumByCurrency } from "@/lib/tutor/billing";
import { FinanceSummary } from "@/components/students/FinanceSummary";
import { StudentCard } from "@/components/students/StudentCard";
import { GroupCard } from "@/components/groups/GroupCard";
import { GroupDialog } from "@/components/groups/GroupForm";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Students & Groups" };

const FILTERS = [
  ["all", "All"], ["package", "Package"], ["per_lesson", "Pay-as-you-go"], ["subscription", "Subscription"], ["due", "Needs payment"],
] as const;

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ f?: string; view?: string }> }) {
  const { f = "all", view = "students" } = await searchParams;
  const { profile } = await requireRole("tutor");
  const tz = profile.timezone;
  const [students, income, groups] = await Promise.all([
    getTutorStudents(profile.id), getMonthIncome(profile.id, tz), view === "groups" ? getGroups(profile.id) : Promise.resolve([]),
  ]);

  const withInfo = students.map((s) => ({ s, info: paymentInfo(s, tz) }));
  const due = withInfo.filter((x) => x.s.student?.status === "active" && x.info.due);
  const pending = sumByCurrency(due.map((x) => ({ amount: owedAmount(x.s), currency: x.s.currency })));
  const shown = withInfo.filter((x) => f === "all" || (f === "due" ? x.info.due : x.s.billing_type === f));
  const dueIds = new Set(withInfo.filter((x) => x.info.due).map((x) => x.s.student_id));

  return (
    <div>
      <h1 className="text-xl font-semibold">Students & groups</h1>
      <p className="mb-4 text-sm text-slate-500">Only students assigned to you by the admin.</p>
      <FinanceSummary income={income} pending={pending} pendingCount={due.length} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-scola-line bg-white p-1">
          {[["students", "Students"], ["groups", "Groups"]].map(([k, l]) => (
            <Link key={k} href={k === "students" ? "/tutor/students" : "/tutor/students?view=groups"}
              className={cn("rounded-lg px-4 py-1.5 text-sm", view === k ? "bg-scola-primary text-white" : "text-slate-600")}>{l}</Link>
          ))}
        </div>
        {view === "groups" && <GroupDialog />}
      </div>

      {view === "groups" ? (
        groups.length === 0 ? (
          <p className="text-sm text-slate-500">No groups yet. Create one to teach several students together.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {groups.map((g) => <GroupCard key={g.id} g={g} dueCount={g.group_members.filter((m) => dueIds.has(m.student_id)).length} />)}
          </div>
        )
      ) : (
        <>
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map(([key, label]) => (
              <Link key={key} href={key === "all" ? "/tutor/students" : `/tutor/students?f=${key}`}
                className={cn("shrink-0 rounded-full border px-3 py-1 text-sm",
                  f === key ? "border-scola-primary bg-sky-50 text-scola-primary" : "border-scola-line bg-white text-slate-600")}>
                {label}
              </Link>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className="text-sm text-slate-500">{students.length === 0 ? "No students are assigned to you yet." : "No students match this filter."}</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {shown.map(({ s }) => <StudentCard key={s.student_id} s={s} tz={tz} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
