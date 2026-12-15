import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/roles";
import { getOverview } from "@/lib/admin/queries";
import { fmtDate, money } from "@/lib/format";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "School Overview" };

const fmt = (t: { currency: string; amount: number }[]) => (t.length ? t.map((x) => money(x.amount, x.currency)).join(" · ") : "—");

export default async function OverviewPage() {
  await requireRole("admin");
  const o = await getOverview();
  const max = Math.max(1, ...o.perWeek.map((w) => w.count));
  const stats: [string, string, string?][] = [
    ["Active students", String(o.activeStudents), `${o.activeTutors} active tutors`],
    ["Revenue this month", fmt(o.revenue), "payments received"],
    ["Lessons completed", String(o.completedThisMonth), "this month"],
    ["Coming up", String(o.upcomingWeek), `lessons in 7 days · ${o.awaitingReview} homework to review`],
  ];
  return (
    <div className="max-w-5xl">
      <h1 className="text-xl font-semibold">School overview</h1>
      <p className="mb-4 text-sm text-slate-500">Live numbers from your database (months and weeks use UTC).</p>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([l, v, s]) => (
          <Card key={l}><p className="text-xs text-slate-500">{l}</p><p className="mt-1 text-xl font-semibold sm:text-2xl">{v}</p>{s && <p className="mt-0.5 text-xs text-slate-400">{s}</p>}</Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="mb-3 font-medium">Lessons completed per week</p>
          <div className="flex h-36 items-end gap-2">
            {o.perWeek.map((w) => (
              <div key={w.week} className="flex flex-1 flex-col items-center gap-1" title={`Week of ${w.week}`}>
                <span className="text-xs text-slate-500">{w.count}</span>
                <div className="w-full rounded-t-lg bg-scola-accent" style={{ height: `${Math.max(4, (w.count / max) * 100)}%` }} />
                <span className="text-[10px] text-slate-400">{fmtDate(w.week + "T00:00:00Z", "UTC")}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <p className="mb-2 font-medium">By tutor (this month)</p>
          {o.perTutor.length === 0 ? <p className="text-sm text-slate-500">No tutors yet.</p> : o.perTutor.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-x-3 border-t border-scola-line py-2 text-sm first:border-t-0">
              <span className="min-w-[8rem] flex-1 font-medium">{t.name}</span>
              <span className="text-slate-500">{t.students} students</span><span className="text-slate-500">{t.completed} lessons</span>
              <span className="text-emerald-700">{fmt(t.revenue)}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
