import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { fmtDateTime } from "@/lib/format";
import { esc, sendTelegram, type Button } from "@/lib/telegram";

type Kind = "lesson_1h" | "reschedule" | "hw_new" | "hw_submitted" | "hw_graded" | "low_balance";
const PREF: Record<Kind, string> = { lesson_1h: "lesson_1h", reschedule: "reschedule", hw_new: "homework", hw_submitted: "homework", hw_graded: "homework", low_balance: "low_balance" };
type Prof = { id: string; full_name: string; role: string; status: string; timezone: string; telegram_chat_id: number | null; telegram_prefs: Record<string, boolean> | null };
type Note = { to: string; kind: Kind; ref: string; text: (p: Prof) => string; buttons: Button[] };

const iso = (ms: number) => new Date(ms).toISOString();
const nm = (m: Map<string, Prof>, id: string | null) => (id && (m.get(id)?.full_name || "Someone")) || "Someone";

/**
 * Builds every notification that is currently due, then sends each at most once
 * (notification_log has a unique key, so overlapping cron runs cannot double-send).
 */
export async function runReminders() {
  const sb = createAdminClient();
  const now = Date.now(), site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const url = (path: string) => (site ? `${site}${path}` : "");
  const since = iso(now - 24 * 3.6e6);

  const [soon, resched, hwNew, hwSub, hwGraded, low] = await Promise.all([
    sb.from("lessons_with_url").select("id,kind,tutor_id,student_id,group_id,start_time,meeting_url").eq("status", "scheduled").gt("start_time", iso(now)).lte("start_time", iso(now + 65 * 60e3)).limit(200),
    sb.from("lessons_with_url").select("id,tutor_id,student_id,start_time,proposed_start_time,reschedule_requested_by,reschedule_note").eq("status", "scheduled").eq("reschedule_status", "pending").eq("kind", "individual").limit(200),
    sb.from("homework_submissions").select("id,student_id,assignment:assignments(title,due_at)").eq("status", "assigned").gt("created_at", since).limit(300),
    sb.from("homework_submissions").select("id,student_id,assignment:assignments(title,tutor_id)").eq("status", "submitted").gt("submitted_at", since).limit(300),
    sb.from("homework_submissions").select("id,student_id,grade,teacher_feedback,assignment:assignments(title)").eq("status", "graded").gt("graded_at", since).limit(300),
    sb.from("tutor_students").select("student_id,tutor_id,package_balance,package_total").eq("billing_type", "package").lte("package_balance", 1).limit(500),
  ]);
  type L = { id: string; kind: string; tutor_id: string; student_id: string | null; group_id: string | null; start_time: string; meeting_url: string | null };
  const lessons = (soon.data ?? []) as L[];
  const groupIds = [...new Set(lessons.map((l) => l.group_id).filter((g): g is string => !!g))];
  const [gm, gr] = await Promise.all([
    groupIds.length ? sb.from("group_members").select("group_id,student_id").in("group_id", groupIds).eq("member_status", "active") : Promise.resolve({ data: [] }),
    groupIds.length ? sb.from("groups").select("id,name").in("id", groupIds) : Promise.resolve({ data: [] }),
  ]);
  const members = (gm.data ?? []) as { group_id: string; student_id: string }[];
  const groupName = new Map(((gr.data ?? []) as { id: string; name: string }[]).map((g) => [g.id, g.name]));

  type R = { id: string; tutor_id: string; student_id: string; start_time: string; proposed_start_time: string; reschedule_requested_by: string; reschedule_note: string | null };
  const rs = (resched.data ?? []) as R[];
  type H = { id: string; student_id: string; grade?: number; teacher_feedback?: string | null; assignment: { title: string; due_at?: string | null; tutor_id?: string } | null };
  const hn = (hwNew.data ?? []) as unknown as H[], hs = (hwSub.data ?? []) as unknown as H[], hg = (hwGraded.data ?? []) as unknown as H[];
  const lb = (low.data ?? []) as { student_id: string; tutor_id: string; package_balance: number; package_total: number }[];

  // one batched profile lookup for every person involved
  const ids = new Set<string>();
  lessons.forEach((l) => { ids.add(l.tutor_id); if (l.student_id) ids.add(l.student_id); });
  members.forEach((m) => ids.add(m.student_id));
  rs.forEach((r) => { ids.add(r.tutor_id); ids.add(r.student_id); });
  [...hn, ...hs, ...hg].forEach((h) => { ids.add(h.student_id); if (h.assignment?.tutor_id) ids.add(h.assignment.tutor_id); });
  lb.forEach((l) => { ids.add(l.student_id); ids.add(l.tutor_id); });
  const { data: pr } = ids.size ? await sb.from("profiles").select("id,full_name,role,status,timezone,telegram_chat_id,telegram_prefs").in("id", [...ids]) : { data: [] };
  const profiles = new Map(((pr ?? []) as Prof[]).map((p) => [p.id, p]));

  const notes: Note[] = [];
  const btn = (text: string, u: string): Button[] => (u ? [{ text, url: u }] : []);

  for (const l of lessons) {
    const recipients = l.group_id ? members.filter((m) => m.group_id === l.group_id).map((m) => m.student_id) : l.student_id ? [l.student_id] : [];
    const title = l.group_id ? groupName.get(l.group_id) ?? "Group lesson" : "";
    const mins = () => Math.max(1, Math.round((Date.parse(l.start_time) - Date.now()) / 60000));
    const join = l.meeting_url ? [{ text: "Join call", url: l.meeting_url }] : [];
    notes.push({ to: l.tutor_id, kind: "lesson_1h", ref: l.id,
      text: (p) => `⏰ <b>Lesson in ${mins()} min</b>\n${esc(l.group_id ? title : nm(profiles, l.student_id))} · ${fmtDateTime(l.start_time, p.timezone)}`,
      buttons: [...join, ...btn("Open lesson room", url(`/tutor/lesson/${l.id}`))] });
    for (const s of recipients) {
      notes.push({ to: s, kind: "lesson_1h", ref: l.id,
        text: (p) => `⏰ <b>Lesson in ${mins()} min</b>\n${esc(l.group_id ? title : `English with ${nm(profiles, l.tutor_id)}`)} · ${fmtDateTime(l.start_time, p.timezone)}`,
        buttons: [...join, ...btn("Open lesson room", url(`/student/live/${l.id}`))] });
    }
  }

  for (const r of rs) {
    const fromTutor = r.reschedule_requested_by === r.tutor_id;
    const to = fromTutor ? r.student_id : r.tutor_id;
    notes.push({ to, kind: "reschedule", ref: `${r.id}:${r.proposed_start_time}`,
      text: (p) => `🔁 <b>Reschedule request</b>\n${esc(nm(profiles, r.reschedule_requested_by))} would like to move the lesson from ${fmtDateTime(r.start_time, p.timezone)} to <b>${fmtDateTime(r.proposed_start_time, p.timezone)}</b>.${r.reschedule_note ? `\n“${esc(r.reschedule_note.slice(0, 200))}”` : ""}`,
      buttons: btn("Review request", url(fromTutor ? "/student/schedule" : "/tutor/calendar")) });
  }

  for (const h of hn) notes.push({ to: h.student_id, kind: "hw_new", ref: h.id,
    text: () => `📚 <b>New homework</b>\n${esc(h.assignment?.title ?? "Homework")}`, buttons: btn("Open homework", url("/student/homework")) });
  for (const h of hs) if (h.assignment?.tutor_id) notes.push({ to: h.assignment.tutor_id, kind: "hw_submitted", ref: h.id,
    text: () => `📝 <b>New submission</b>\n${esc(nm(profiles, h.student_id))} submitted “${esc(h.assignment?.title ?? "Homework")}”.`, buttons: btn("Review", url(`/tutor/homework/${h.id}`)) });
  for (const h of hg) notes.push({ to: h.student_id, kind: "hw_graded", ref: h.id,
    text: () => `✅ <b>Homework graded: ${h.grade}/10</b>\n${esc(h.assignment?.title ?? "Homework")}${h.teacher_feedback ? `\n${esc(h.teacher_feedback.slice(0, 200))}` : ""}`, buttons: btn("See feedback", url("/student/homework")) });

  const month = new Date().toISOString().slice(0, 7);
  for (const l of lb) {
    const ref = `${l.student_id}:${l.package_balance}:${month}`, left = `${l.package_balance} lesson${l.package_balance === 1 ? "" : "s"} left`;
    notes.push({ to: l.student_id, kind: "low_balance", ref, text: () => `⚠️ <b>Low lesson balance</b>\nYou have ${left}. Please arrange a new package with your tutor.`, buttons: [] });
    notes.push({ to: l.tutor_id, kind: "low_balance", ref, text: () => `⚠️ <b>Low lesson balance</b>\n${esc(nm(profiles, l.student_id))} has ${left}.`, buttons: btn("Open student", url(`/tutor/students/${l.student_id}`)) });
  }

  let sent = 0, skipped = 0, failed = 0;
  for (const n of notes.slice(0, 300)) {
    const p = profiles.get(n.to);
    if (!p || p.status === "archived" || !p.telegram_chat_id || p.telegram_prefs?.[PREF[n.kind]] === false) { skipped++; continue; }
    const { error } = await sb.from("notification_log").insert({ profile_id: n.to, kind: n.kind, ref_id: n.ref });
    if (error) { if (error.code === "23505") skipped++; else failed++; continue; }   // 23505 = already sent
    const r = await sendTelegram(p.telegram_chat_id, n.text(p), n.buttons);
    if (r.ok) { sent++; continue; }
    failed++;
    await sb.from("notification_log").delete().eq("profile_id", n.to).eq("kind", n.kind).eq("ref_id", n.ref); // retry next run
    if (r.blocked) await sb.from("profiles").update({ telegram_chat_id: null }).eq("id", n.to);              // user blocked the bot
  }
  await sb.from("notification_log").delete().lt("sent_at", iso(now - 90 * 864e5));
  return { due: notes.length, sent, skipped, failed };
}
