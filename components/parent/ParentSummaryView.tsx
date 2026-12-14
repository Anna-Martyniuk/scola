import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { fmtDate, fmtDateTime, money } from "@/lib/format";
import { BILLING_LABEL, paymentInfo } from "@/lib/tutor/billing";
import { LEVELS } from "@/lib/tutor/types";
import type { ParentSummary } from "@/lib/parent";

const STATUS = { present: ["Attended", "green"], no_show: ["No-show", "amber"], excused: ["Excused", "blue"] } as const;
const lessons = (d: number) => (d > 0 ? `+${d} lesson${d === 1 ? "" : "s"}` : d < 0 ? `${d} lesson${d === -1 ? "" : "s"}` : "0 lessons");

/** Read-only report. Used by the public /parent/[token] page and by the tutor's preview. */
export function ParentSummaryView({ s }: { s: ParentSummary }) {
  const tz = s.student.timezone || "Europe/Kyiv";
  const pay = paymentInfo(s.payment, tz);
  const ix = LEVELS.indexOf(s.student.level as (typeof LEVELS)[number]);
  const withSummary = s.attendance.filter((a) => a.summary);
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-xl font-semibold">{s.student.name}</h1><Pill>{s.student.level}</Pill></div>
        <div className="mt-3 flex gap-1.5">
          {LEVELS.map((L, i) => (
            <div key={L} className="flex-1 text-center">
              <div className="h-2 overflow-hidden rounded-full bg-sky-100"><div className="h-full bg-scola-primary" style={{ width: `${i < ix ? 100 : i === ix ? s.student.progress : 0}%` }} /></div>
              <span className={`text-xs ${i === ix ? "font-semibold text-scola-primary" : "text-slate-400"}`}>{L}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-600">{s.student.progress}% of {s.student.level} completed</p>
      </Card>

      <Card>
        <p className="mb-2 font-medium">Payment</p>
        <div className="flex flex-wrap items-center gap-2"><Pill tone={pay.tone}>{pay.label}</Pill><span className="text-xs text-slate-500">{BILLING_LABEL[s.payment.billing_type]} · {money(s.payment.lesson_rate, s.payment.currency)} per lesson</span></div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="mb-2 font-medium">Attendance</p>
          {s.attendance.length === 0 ? <p className="text-sm text-slate-500">No lessons yet.</p> : s.attendance.map((a, i) => (
            <div key={i} className="flex items-center gap-2 border-t border-scola-line py-1.5 text-sm first:border-t-0">
              <span className="flex-1">{fmtDateTime(a.start_time, tz)}</span><Pill tone={STATUS[a.status][1]}>{STATUS[a.status][0]}</Pill>
            </div>
          ))}
        </Card>
        <Card>
          <p className="mb-2 font-medium">Grades</p>
          {s.grades.length === 0 ? <p className="text-sm text-slate-500">No graded homework yet.</p> : s.grades.map((g, i) => (
            <div key={i} className="border-t border-scola-line py-1.5 text-sm first:border-t-0">
              <div className="flex items-center gap-2"><span className="flex-1 truncate">{g.title}</span><Pill tone="green">{g.grade}/10</Pill></div>
              {g.feedback && <p className="mt-0.5 text-xs text-slate-500">{g.feedback}</p>}
            </div>
          ))}
        </Card>
      </div>

      <Card>
        <p className="mb-2 font-medium">Lesson summaries</p>
        {withSummary.length === 0 ? <p className="text-sm text-slate-500">Summaries appear after each lesson.</p> : withSummary.slice(0, 8).map((a, i) => (
          <div key={i} className="border-t border-scola-line py-2 first:border-t-0">
            <p className="text-xs text-slate-400">{fmtDateTime(a.start_time, tz)}</p><p className="whitespace-pre-wrap text-sm">{a.summary}</p>
          </div>
        ))}
      </Card>

      <Card>
        <p className="mb-2 font-medium">Billing ledger</p>
        {s.ledger.length === 0 ? <p className="text-sm text-slate-500">No transactions yet.</p> : s.ledger.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 border-t border-scola-line py-1.5 text-sm first:border-t-0">
            <span className="w-16 shrink-0 text-xs text-slate-400">{fmtDate(r.created_at, tz)}</span>
            <span className={r.delta_lessons > 0 ? "font-medium text-emerald-700" : "font-medium text-slate-700"}>{lessons(r.delta_lessons)}</span>
            <span className="min-w-0 flex-1 text-slate-600">{r.description}</span>
            {Number(r.amount) !== 0 && <span className="text-xs text-slate-500">{money(r.amount, r.currency)}</span>}
          </div>
        ))}
      </Card>
    </div>
  );
}
