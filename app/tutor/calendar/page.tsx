import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Globe } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import { todayIn } from "@/lib/format";
import { MONTHS, addDays, dayLabel, isValidDate, monthGridStart, monthIndex, shiftMonth, weekStart, zonedToUtc } from "@/lib/calendar";
import { getTutorCalendar } from "@/lib/tutor/calendar";
import { getTemplates } from "@/lib/tutor/library";
import { scheduleLabel } from "@/lib/tutor/validate";
import { CalendarView, type CalDay } from "@/components/calendar/CalendarView";
import { AddLessonDialog } from "@/components/calendar/AddLessonDialog";
import { RescheduleCards } from "@/components/calendar/RescheduleCards";
import { acceptReschedule, counterReschedule, declineReschedule } from "./actions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ view?: string; date?: string; lesson?: string; mode?: string }> }) {
  const sp = await searchParams;
  const { profile } = await requireRole("tutor");
  const tz = profile.timezone;
  const today = todayIn(tz);
  const date = sp.date && isValidDate(sp.date) ? sp.date : today;
  const view = sp.view === "month" ? "month" : "week";

  const start = view === "week" ? weekStart(date) : monthGridStart(date);
  const count = view === "week" ? 7 : 42;
  const [{ lessons, pending, targets, groups }, templates] = await Promise.all([
    getTutorCalendar(profile.id, tz, zonedToUtc(start, "00:00", tz), zonedToUtc(addDays(start, count), "00:00", tz)),
    getTemplates(),
  ]);

  const days: CalDay[] = Array.from({ length: count }, (_, i) => {
    const d = addDays(start, i);
    return { date: d, inMonth: monthIndex(d) === monthIndex(date), today: d === today, lessons: lessons.filter((l) => l.date === d) };
  });
  const prev = view === "week" ? addDays(date, -7) : shiftMonth(date, -1);
  const next = view === "week" ? addDays(date, 7) : shiftMonth(date, 1);
  const title = view === "month" ? `${MONTHS[monthIndex(date)]} ${date.slice(0, 4)}` : `${dayLabel(start)} – ${dayLabel(addDays(start, 6))}`;
  const href = (v: string, d: string) => `/tutor/calendar?view=${v}&date=${d}`;
  const tplOptions = templates.map((t) => ({ id: t.id, title: t.title }));

  const incoming = pending.filter((l) => !l.pendingMine).map((l) => ({
    lessonId: l.id, title: l.title, whenLabel: l.whenLabel, proposedLabel: l.proposedLabel ?? "", note: l.note, scope: l.scope,
    who: l.kind === "individual" ? l.title : "A student", defaultDate: l.date, defaultTime: l.time,
  }));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Calendar</h1>
        <span className="inline-flex items-center gap-1 rounded-full border border-scola-line bg-white px-2.5 py-1 text-xs text-slate-600"><Globe size={13} />{tz}</span>
      </div>

      <RescheduleCards items={incoming} accept={acceptReschedule} decline={declineReschedule} counter={counterReschedule} />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Link href={href(view, prev)} aria-label="Previous" className="rounded-lg border border-scola-line bg-white p-1.5"><ChevronLeft size={16} /></Link>
          <p className="min-w-[150px] text-center font-semibold">{title}</p>
          <Link href={href(view, next)} aria-label="Next" className="rounded-lg border border-scola-line bg-white p-1.5"><ChevronRight size={16} /></Link>
        </div>
        <Link href={href(view, today)} className="rounded-xl border border-scola-line bg-white px-3 py-1 text-xs">Today</Link>
        <div className="inline-flex rounded-xl border border-scola-line bg-white p-1">
          {(["week", "month"] as const).map((v) => (
            <Link key={v} href={href(v, date)} className={cn("rounded-lg px-3 py-1 text-sm capitalize", view === v ? "bg-scola-primary text-white" : "text-slate-600")}>{v}</Link>
          ))}
        </div>
        <div className="ml-auto">
          <AddLessonDialog defaultDate={date} students={targets.students}
            groups={groups.map((g) => ({ id: g.id, name: g.name, schedule: scheduleLabel(g.schedule) }))} />
        </div>
      </div>

      <CalendarView view={view} days={days} templates={tplOptions} openId={sp.lesson} openMode={sp.mode} />
    </div>
  );
}
