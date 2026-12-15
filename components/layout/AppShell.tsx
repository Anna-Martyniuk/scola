import Link from "next/link";
import { BookOpen, LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { NAV } from "@/lib/nav";
import { createClient } from "@/lib/supabase/server";
import type { SessionProfile } from "@/lib/auth/roles";
import { NavLinks } from "./NavLinks";
import { ParentToggle } from "./ParentToggle";
import { TelegramBell } from "./TelegramBell";

// Shared shell: header + sidebar (desktop) + bottom bar (mobile) with role-specific badges and the Telegram bell.
export async function AppShell({ profile, children }: { profile: SessionProfile; children: React.ReactNode }) {
  const supabase = await createClient();
  const items = NAV[profile.role];
  const initials = (profile.full_name || profile.email).trim().slice(0, 1).toUpperCase();
  const badges: Record<string, number> = {};
  if (profile.role === "tutor") {
    const { count } = await supabase.from("homework_submissions")
      .select("id,assignment:assignments!inner(tutor_id)", { count: "exact", head: true })
      .eq("assignment.tutor_id", profile.id).eq("status", "submitted");
    badges["/tutor/homework"] = count ?? 0;
  } else if (profile.role === "student") {
    const { count } = await supabase.from("homework_submissions").select("id", { count: "exact", head: true }).eq("student_id", profile.id).eq("status", "assigned");
    badges["/student/homework"] = count ?? 0;
  }
  let tg: { telegram_chat_id: number | null; telegram_link_code: string | null; telegram_prefs: Record<string, boolean> | null } | null = null;
  if (profile.role !== "admin") {
    const { data } = await supabase.from("profiles").select("telegram_chat_id,telegram_link_code,telegram_prefs").eq("id", profile.id).maybeSingle();
    tg = data as typeof tg;
  }
  const avatar = <span className="grid h-8 w-8 place-items-center rounded-full bg-sky-100 text-sm font-semibold text-sky-700">{initials}</span>;
  return (
    <div className="min-h-screen bg-scola-bg">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-scola-line bg-white px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-scola-primary text-white"><BookOpen size={16} /></span>
          Scola
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          {profile.role === "tutor" && <ParentToggle />}
          {tg && <TelegramBell bot={process.env.NEXT_PUBLIC_TELEGRAM_BOT ?? null} code={tg.telegram_link_code} connected={tg.telegram_chat_id != null} prefs={tg.telegram_prefs} />}
          <div className="hidden text-right text-xs sm:block">
            <p className="font-medium">{profile.full_name || profile.email}</p>
            <p className="capitalize text-slate-500">{profile.role}</p>
          </div>
          {profile.role === "tutor" ? <Link href="/tutor/settings" prefetch={true} aria-label="Profile & settings" title="Profile & settings">{avatar}</Link> : avatar}
          <form action={signOut}>
            <button className="rounded-xl border border-scola-line p-2 text-slate-500 hover:text-scola-primary" aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
          </form>
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-60 shrink-0 space-y-1 border-r border-scola-line bg-white p-3 md:block">
          <NavLinks items={items} variant="sidebar" badges={badges} />
        </aside>
        <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 md:pb-6">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-scola-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <NavLinks items={items} variant="bottom" badges={badges} />
      </nav>
    </div>
  );
}
