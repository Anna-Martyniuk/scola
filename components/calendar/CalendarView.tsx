"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { dayLabel, DOW, type CalLesson } from "@/lib/calendar";
import { LessonModal } from "./LessonModal";
import Link from "next/link";

export type CalDay = { date: string; inMonth: boolean; today: boolean; lessons: CalLesson[] };

export function CalendarView({ view, days, templates, openId, openMode }: {
  view: "week" | "month"; days: CalDay[]; templates: { id: string; title: string }[]; openId?: string; openMode?: string;
}) {
  const [open, setOpen] = useState<string | null>(openId ?? null);
  const lesson = days.flatMap((d) => d.lessons).find((l) => l.id === open) ?? null;
  const month = view === "month";

  const chip = (l: CalLesson) => (
    <button key={l.id} onClick={() => setOpen(l.id)}
      className={cn("w-full rounded-lg border px-1.5 py-1 text-left", month ? "text-[10px]" : "text-xs",
        l.kind === "group" ? "border-teal-200 bg-teal-50 text-teal-800" : "border-sky-200 bg-sky-50 text-sky-800",
        l.status === "completed" && "opacity-60", l.status === "cancelled" && "bg-slate-50 text-slate-400 line-through opacity-70",
        l.pending && "ring-1 ring-amber-400")}>
      <b>{l.time}</b>{l.status === "completed" && <Check size={10} className="ml-1 inline" />}
      {month ? <span className="hidden sm:inline"> {l.title}</span> : <><br /><span className="line-clamp-2">{l.title}</span></>}
      {l.pending && <span className="block text-amber-700">{month ? "●" : "Reschedule pending"}</span>}
    </button>
  );

  return (
    <div>
      {month && <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500">{DOW.map((d) => <span key={d}>{d}</span>)}</div>}
      <div className={month ? "mt-1 grid grid-cols-7 gap-1" : "grid gap-2 md:grid-cols-7"}>
        {days.map((d) => (
          <div key={d.date} className={cn("rounded-xl border bg-white p-1.5", d.today ? "border-scola-primary" : "border-scola-line",
            month && "min-h-[64px] sm:min-h-[96px]", month && !d.inMonth && "opacity-40")}>
            <Link href={`/tutor/calendar?view=week&date=${d.date}`} className={cn("mb-1 block text-xs font-semibold", d.today ? "text-scola-primary" : "text-slate-500")}>
              {month ? Number(d.date.slice(8)) : dayLabel(d.date)}
            </Link>
            <div className="space-y-1">
              {(month ? d.lessons.slice(0, 3) : d.lessons).map(chip)}
              {month && d.lessons.length > 3 && <p className="text-[10px] text-slate-400">+{d.lessons.length - 3} more</p>}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-sky-300" />Individual</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-teal-300" />Group</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-amber-400" />Reschedule pending</span>
      </div>
      {lesson && <LessonModal lesson={lesson} templates={templates} initialMode={openMode === "complete" ? "complete" : "menu"} onClose={() => setOpen(null)} />}
    </div>
  );
}
