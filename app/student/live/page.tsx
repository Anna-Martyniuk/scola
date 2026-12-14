import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Live Lesson" };

export default async function StudentLiveIndex() {
  await requireRole("student");
  const supabase = await createClient();
  const now = Date.now();
  const { data } = await supabase.from("lessons").select("id").eq("status", "scheduled")
    .gte("start_time", new Date(now - 2 * 3.6e6).toISOString()).lte("start_time", new Date(now + 12 * 3.6e6).toISOString()).order("start_time").limit(1);
  const next = (data as { id: string }[] | null)?.[0];
  if (next) redirect(`/student/live/${next.id}`);
  return (
    <div className="max-w-md">
      <h1 className="text-xl font-semibold">Live lesson</h1>
      <Card className="mt-4 text-sm text-slate-600">No lesson is running or starting soon. See your <Link href="/student/schedule" className="text-scola-primary">schedule</Link>.</Card>
    </div>
  );
}
