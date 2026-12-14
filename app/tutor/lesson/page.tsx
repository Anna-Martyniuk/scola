import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Live Lesson" };

// Jump straight into the lesson that is running or about to start.
export default async function LessonIndex() {
  const { profile } = await requireRole("tutor");
  const supabase = await createClient();
  const now = Date.now();
  const { data } = await supabase.from("lessons").select("id").eq("tutor_id", profile.id).eq("status", "scheduled")
    .gte("start_time", new Date(now - 2 * 3.6e6).toISOString()).lte("start_time", new Date(now + 12 * 3.6e6).toISOString()).order("start_time").limit(1);
  const next = (data as { id: string }[] | null)?.[0];
  if (next) redirect(`/tutor/lesson/${next.id}`);
  return (
    <div className="max-w-md">
      <h1 className="text-xl font-semibold">Live lesson</h1>
      <Card className="mt-4 text-sm text-slate-600">
        No lesson is running or starting soon. Open one from the <Link href="/tutor/calendar" className="text-scola-primary">calendar</Link>, or launch a template from <Link href="/tutor/templates" className="text-scola-primary">Templates & Library</Link>.
      </Card>
    </div>
  );
}
