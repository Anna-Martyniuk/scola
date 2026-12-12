import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { markPaid } from "@/app/tutor/students/actions";
import { fmtDate, fmtDateTime, money } from "@/lib/format";
import { meetingDomain } from "@/lib/format";
import { paymentInfo } from "@/lib/tutor/billing";
import type { AssignmentRow, HomeworkRow, LedgerRow, LessonRow } from "@/lib/tutor/queries";
import type { StudentRow } from "@/lib/tutor/types";
import { BillingForm } from "./BillingForm";
import { CopyButton } from "./CopyButton";

const empty = (text: string) => <p className="text-sm text-slate-500">{text}</p>;
const row = "flex flex-wrap items-center gap-2 border-t border-scola-line py-2 text-sm first:border-t-0";

export function NextTab({ next, history, attendance, tz }: { next: LessonRow | null; history: LessonRow[]; attendance: Map<string, string>; tz: string }) {
  return (
    <div>
      <p className="mb-1 font-medium">Next lesson</p>
      {next ? (
        <div className="mb-5 text-sm text-slate-600">
          {fmtDateTime(next.start_time, tz)} · {next.kind === "group" ? "Group" : "Individual"}
          {next.reschedule_status === "pending" && <Pill tone="amber" className="ml-2">Reschedule pending</Pill>}
          {next.meeting_url && <p className="text-xs text-slate-400">Link: {meetingDomain(next.meeting_url)}</p>}
        </div>
      ) : <div className="mb-5">{empty("Nothing scheduled.")}</div>}
      <p className="mb-1 font-medium">History</p>
      {history.length === 0 ? empty("No completed lessons yet.") : history.map((l) => {
        const a = attendance.get(l.id);
        return (
          <div key={l.id} className={row}>
            <span className="flex-1">{fmtDateTime(l.start_time, tz)}</span>
            {l.status === "cancelled" ? <Pill tone="slate">Cancelled</Pill> : (
              <Pill tone={a === "present" ? "green" : a === "no_show" ? "amber" : "blue"}>
                {a === "no_show" ? "No-show" : a === "excused" ? "Excused" : "Attended"}
              </Pill>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function HomeworkTab({ rows, tz }: { rows: HomeworkRow[]; tz: string }) {
  if (rows.length === 0) return empty("No homework assigned yet.");
  return (
    <div>
      {rows.map((h) => (
        <div key={h.id} className={row}>
          <span className="min-w-0 flex-1 truncate">{h.assignment?.title ?? "Homework"}</span>
          {h.status === "graded" ? <Pill tone="green">Graded {h.grade}/10</Pill>
            : h.status === "submitted" ? <Pill tone="amber">Needs review</Pill>
            : <Pill tone="slate">Assigned{h.assignment?.due_at ? ` · due ${fmtDate(h.assignment.due_at, tz)}` : ""}</Pill>}
        </div>
      ))}
    </div>
  );
}

export function MaterialsTab({ rows, tz }: { rows: AssignmentRow[]; tz: string }) {
  if (rows.length === 0) return empty("No materials assigned yet.");
  return (
    <div>
      {rows.map((a) => (
        <div key={a.id} className={row}>
          <span className="min-w-0 flex-1 truncate">{a.material?.title ?? a.template?.title ?? a.title}</span>
          {a.group_id && <Pill tone="slate">Group</Pill>}
          {a.material && <Pill>{a.material.kind}</Pill>}
          <span className="text-xs text-slate-400">{fmtDate(a.created_at, tz)}</span>
        </div>
      ))}
    </div>
  );
}

const lessonsLabel = (d: number) => (d > 0 ? `+${d} lesson${d === 1 ? "" : "s"}` : d < 0 ? `${d} lesson${d === -1 ? "" : "s"}` : "0 lessons");

export function BillingTab({ s, ledger, tz }: { s: StudentRow; ledger: LedgerRow[]; tz: string }) {
  const info = paymentInfo(s, tz);
  const botName = process.env.NEXT_PUBLIC_TELEGRAM_BOT ?? "ScolaStudyBot";
  const code = s.student?.telegram_link_code;
  const connected = s.student?.telegram_chat_id != null;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-scola-soft p-3">
        <Pill tone={info.tone}>{info.label}</Pill>
        {info.due && (
          <form action={markPaid}>
            <input type="hidden" name="student_id" value={s.student_id} />
            <SubmitButton className="!py-1.5 text-xs">Mark Paid</SubmitButton>
          </form>
        )}
      </div>
      <BillingForm studentId={s.student_id} b={s} />
      <div>
        <p className="mb-1 font-medium">Transaction ledger</p>
        {ledger.length === 0 ? empty("No transactions yet.") : ledger.map((r) => (
          <div key={r.id} className={row}>
            <span className="w-16 shrink-0 text-xs text-slate-400">{fmtDate(r.created_at, tz)}</span>
            <span className={r.delta_lessons > 0 ? "font-medium text-emerald-700" : "font-medium text-slate-700"}>{lessonsLabel(r.delta_lessons)}</span>
            <span className="min-w-0 flex-1 text-slate-600">{r.description}</span>
            {Number(r.amount) !== 0 && <span className="text-xs text-slate-500">{money(r.amount, r.currency)}</span>}
          </div>
        ))}
      </div>
      <div>
        <p className="mb-2 font-medium">Telegram</p>
        {connected ? <Pill tone="green">Telegram Connected ✓</Pill> : code ? (
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="amber">Not connected</Pill>
            <CopyButton value={`https://t.me/${botName}?start=${code}`} label="Copy Bot Invite Link" />
          </div>
        ) : empty("No invite code available.")}
      </div>
    </div>
  );
}
