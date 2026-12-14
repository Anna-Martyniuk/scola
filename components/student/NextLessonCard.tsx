"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { meetingDomain } from "@/lib/format";

const p2 = (n: number) => String(n).padStart(2, "0");
function format(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d > 0 ? `${d}d ${h}h ${m}m` : `${p2(h)}:${p2(m)}:${p2(s % 60)}`;
}

/** Ticking countdown + Join button. The call link is the resolved one: lesson → student/group → tutor default. */
export function NextLessonCard({ lessonId, title, whenLabel, startIso, endIso, meetingUrl, tutorName }: {
  lessonId: string; title: string; whenLabel: string; startIso: string; endIso: string; meetingUrl: string | null; tutorName: string;
}) {
  const [now, setNow] = useState<number | null>(null); // null until mounted: avoids a server/client time mismatch
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const start = Date.parse(startIso), end = Date.parse(endIso);
  const until = now === null ? null : start - now;
  const running = now !== null && now >= start && now < end;
  const soon = until !== null && until <= 15 * 60000;

  return (
    <Card className="mb-5 border-scola-primary/40">
      <p className="text-xs font-medium uppercase tracking-wide text-scola-primary">Next lesson</p>
      <p className="mt-1 text-lg font-semibold">{whenLabel}</p>
      <p className="text-sm text-slate-500">{title} with {tutorName}</p>
      <p className="my-3 font-mono text-3xl font-semibold tabular-nums" aria-live="off">
        {until === null ? "--:--:--" : running ? "In progress" : until > 0 ? format(until) : "Finished"}
      </p>
      <div className="flex flex-wrap gap-2">
        {meetingUrl ? (
          <a href={meetingUrl} target="_blank" rel="noopener noreferrer"
            className={cn("inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium",
              soon ? "bg-scola-primary text-white hover:bg-scola-dark" : "border border-scola-line bg-white hover:bg-scola-bg")}>
            <Video size={16} />Join call <span className="text-xs opacity-70">{meetingDomain(meetingUrl)}</span>
          </a>
        ) : <span className="rounded-xl bg-scola-soft px-4 py-2.5 text-sm text-slate-500">Your tutor has not added a call link yet</span>}
        <Link href={`/student/live/${lessonId}`} className="inline-flex items-center rounded-xl border border-scola-line bg-white px-4 py-2.5 text-sm hover:bg-scola-bg">Open live lesson room</Link>
      </div>
    </Card>
  );
}
