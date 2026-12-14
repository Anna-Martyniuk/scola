import { fmtDateTime } from "@/lib/format";

// ---- timezone-safe date helpers (pure: usable on server and client) ----
export const pad = (n: number) => String(n).padStart(2, "0");
export const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parts(ts: number, tz: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(new Date(ts))) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, min: +o.minute, s: +o.second };
}
export const dateKey = (iso: string, tz: string) => { const p = parts(Date.parse(iso), tz); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
export const timeKey = (iso: string, tz: string) => { const p = parts(Date.parse(iso), tz); return `${pad(p.h)}:${pad(p.min)}`; };
const offsetMs = (ts: number, tz: string) => { const p = parts(ts, tz); return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ts / 1000) * 1000; };

/** Wall-clock time in `tz` ("2026-12-14", "17:00") -> the exact UTC instant (DST-safe). */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let t = guess - offsetMs(guess, tz);
  t = guess - offsetMs(t, tz);
  return new Date(t);
}
export const isValidDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
export const isValidTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const addDays = (date: string, n: number) => { const [y, m, d] = date.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const weekdayOf = (date: string) => ((new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7) + 1; // ISO 1..7
export const weekStart = (date: string) => addDays(date, -(weekdayOf(date) - 1));
export const monthGridStart = (date: string) => weekStart(date.slice(0, 8) + "01");
export const shiftMonth = (date: string, n: number) => { const [y, m] = date.split("-").map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10); };
export const dayLabel = (date: string) => `${DOW[weekdayOf(date) - 1]} ${Number(date.slice(8))}`;
export const monthIndex = (date: string) => Number(date.slice(5, 7)) - 1;

// ---- lesson view-model shared by tutor calendar, student schedule and modals ----
export type CalLesson = {
  id: string; kind: "individual" | "group"; title: string; status: "scheduled" | "completed" | "cancelled";
  date: string; time: string; endTime: string; durationMin: number; whenLabel: string;
  pending: boolean; pendingMine: boolean; proposedLabel: string | null; note: string | null; scope: "this" | "future" | null;
  seriesId: string | null; templateId: string | null; meetingUrl: string | null; hoursUntil: number;
  members: { id: string; name: string }[];
};
export type LessonDbRow = {
  id: string; kind: "individual" | "group"; student_id: string | null; group_id: string | null; start_time: string; end_time: string;
  series_id: string | null; status: "scheduled" | "completed" | "cancelled"; reschedule_status: "none" | "pending";
  reschedule_requested_by: string | null; proposed_start_time: string | null; proposed_end_time: string | null;
  reschedule_note: string | null; reschedule_scope: "this" | "future" | null; late_change: boolean; template_id: string | null; meeting_url: string | null;
};
export const LESSON_COLS =
  "id,kind,student_id,group_id,start_time,end_time,series_id,status,reschedule_status,reschedule_requested_by,proposed_start_time,proposed_end_time,reschedule_note,reschedule_scope,late_change,template_id,meeting_url";

export function toCalLesson(r: LessonDbRow, o: { tz: string; selfId: string; title: string; members: { id: string; name: string }[] }): CalLesson {
  const pending = r.reschedule_status === "pending" && r.status === "scheduled";
  return {
    id: r.id, kind: r.kind, title: o.title, status: r.status,
    date: dateKey(r.start_time, o.tz), time: timeKey(r.start_time, o.tz), endTime: timeKey(r.end_time, o.tz),
    durationMin: Math.round((Date.parse(r.end_time) - Date.parse(r.start_time)) / 60000),
    whenLabel: fmtDateTime(r.start_time, o.tz),
    pending, pendingMine: pending && r.reschedule_requested_by === o.selfId,
    proposedLabel: pending && r.proposed_start_time ? fmtDateTime(r.proposed_start_time, o.tz) : null,
    note: r.reschedule_note, scope: r.reschedule_scope, seriesId: r.series_id, templateId: r.template_id, meetingUrl: r.meeting_url,
    hoursUntil: (Date.parse(r.start_time) - Date.now()) / 3.6e6, members: o.members,
  };
}
