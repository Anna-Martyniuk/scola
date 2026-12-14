import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/roles";
import { getProgress, getStudentContext } from "@/lib/student/queries";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { LEVELS } from "@/lib/tutor/types";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";

export const metadata: Metadata = { title: "Progress" };

const STATUS = { present: ["Attended", "green"], no_show: ["Missed", "amber"], excused: ["Excused", "blue"] } as const;

export default async function ProgressPage() {
  const { profile } = await requireRole("student");
  const tz = profile.timezone;
  const [ctx, p] = await Promise.all([getStudentContext(profile.id), getProgress(profile.id)]);
  const ix = LEVELS.indexOf(ctx.level as (typeof LEVELS)[number]);
  const attended = p.attendance.filter((a) => a.status === "present").length;
  const avg = p.grades.length ? p.grades.reduce((s, g) => s + Number(g.grade), 0) / p.grades.length : null;
  const stats: [string, string][] = [
    ["Lessons attended", String(attended)], ["Homework graded", String(p.grades.length)],
    ["Average grade", avg === null ? "—" : avg.toFixed(1)], ["Mistakes mastered", `${p.mistakesMastered}/${p.mistakesTotal}`],
  ];
  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold">Progress</h1>
      <p className="mb-4 text-sm text-slate-500">Your level, grades and lesson history.</p>

      <Card className="mb-4">
        <div className="mb-3 flex items-center justify-between"><p className="font-medium">English level</p><Pill>{ctx.level}</Pill></div>
        <div className="flex gap-1.5">
          {LEVELS.map((L, i) => (
            <div key={L} className="flex-1 text-center">
              <div className="h-2.5 overflow-hidden rounded-full bg-sky-100"><div className="h-full bg-scola-primary" style={{ width: `${i < ix ? 100 : i === ix ? ctx.progress : 0}%` }} /></div>
              <span className={`text-xs ${i === ix ? "font-semibold text-scola-primary" : "text-slate-400"}`}>{L}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-600">{ctx.progress}% of the way through {ctx.level}</p>
      </Card>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([l, v]) => <Card key={l} className="text-center"><p className="text-2xl font-semibold">{v}</p><p className="text-xs text-slate-500">{l}</p></Card>)}
      </div>

      <Card className="mb-4">
        <p className="mb-3 font-medium">Recent grades</p>
        {p.grades.length === 0 ? <p className="text-sm text-slate-500">Graded homework will show up here.</p> : (
          <div className="flex h-40 items-end gap-2 sm:gap-3">
            {p.grades.map((g, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1" title={g.assignment?.title}>
                <span className="text-xs text-slate-500">{g.grade}</span>
                <div className="w-full rounded-t-lg bg-scola-accent" style={{ height: `${Number(g.grade) * 10}%` }} />
                <span className="text-[10px] text-slate-400">{fmtDate(g.graded_at, tz)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <p className="mb-2 font-medium">Lesson history</p>
        {p.attendance.length === 0 ? <p className="text-sm text-slate-500">Finished lessons will be listed here.</p> : p.attendance.slice(0, 15).map((a, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 border-t border-scola-line py-2 text-sm first:border-t-0">
            <span className="flex-1">{fmtDateTime(a.lesson!.start_time, tz)} <span className="text-xs text-slate-400">· {a.lesson!.kind === "group" ? "Group" : "Individual"}</span></span>
            <Pill tone={STATUS[a.status][1]}>{STATUS[a.status][0]}</Pill>
          </div>
        ))}
      </Card>
    </div>
  );
}
