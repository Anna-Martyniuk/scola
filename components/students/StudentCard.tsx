import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { markPaid } from "@/app/tutor/students/actions";
import { money } from "@/lib/format";
import { BILLING_LABEL, paymentInfo } from "@/lib/tutor/billing";
import type { StudentRow } from "@/lib/tutor/types";

export function StudentCard({ s, tz }: { s: StudentRow; tz: string }) {
  const info = paymentInfo(s, tz);
  const name = s.student?.full_name || s.student?.email || "Student";
  return (
    <Card>
      <Link href={`/tutor/students/${s.student_id}`} className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 font-semibold text-sky-700">{name[0]?.toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{name}</span>
          <span className="mt-1 flex gap-1">
            <Pill>{s.english_level}</Pill>
            <Pill tone={s.student?.status === "active" ? "green" : "slate"}>{s.student?.status === "paused" ? "On pause" : "Active"}</Pill>
          </span>
        </span>
        <ChevronRight size={16} className="text-slate-400" />
      </Link>
      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-scola-soft p-2.5">
        <Pill tone={info.tone}>{info.label}</Pill>
        {info.due && (
          <form action={markPaid}>
            <input type="hidden" name="student_id" value={s.student_id} />
            <SubmitButton className="!px-3 !py-1 text-xs">Mark Paid</SubmitButton>
          </form>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">{BILLING_LABEL[s.billing_type]} · {money(s.lesson_rate, s.currency)} per lesson</p>
    </Card>
  );
}
