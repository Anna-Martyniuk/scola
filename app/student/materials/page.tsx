import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import { getAssignedMaterials, getLessonNotes } from "@/lib/student/queries";
import { fmtDate, fmtDateTime, meetingDomain } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";

export const metadata: Metadata = { title: "Materials & Notes" };

export default async function MaterialsPage() {
  const { profile } = await requireRole("student");
  const tz = profile.timezone;
  const [items, notes] = await Promise.all([getAssignedMaterials(), getLessonNotes()]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold">Materials & notes</h1>
      <p className="mb-4 text-sm text-slate-500">Everything your tutor has shared, in one place.</p>

      <h2 className="mb-2 font-medium">My materials</h2>
      {items.length === 0 ? <p className="mb-6 text-sm text-slate-500">Nothing has been shared with you yet.</p> : (
        <div className="mb-8 grid gap-3 md:grid-cols-2">
          {items.map((i) => (
            <Card key={i.id}>
              <div className="flex items-start justify-between gap-2"><p className="font-medium">{i.title}</p><span className="shrink-0 text-xs text-slate-400">{fmtDate(i.created_at, tz)}</span></div>
              {i.instructions && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{i.instructions}</p>}
              {i.notes && <p className="mt-2 whitespace-pre-wrap rounded-xl bg-scola-soft p-2.5 text-xs text-slate-600">{i.notes}</p>}
              <div className="mt-3 space-y-2">
                {i.materials.map((m) => (
                  <div key={m.id} className="text-sm">
                    <div className="mb-1 flex items-center gap-2"><span className="min-w-0 flex-1 truncate">{m.title}</span><Pill tone="slate">{m.kind}</Pill></div>
                    {m.kind === "pdf" && (m.signed ? <a href={m.signed} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-scola-primary"><ExternalLink size={14} />Open PDF</a> : <span className="text-slate-400">Unavailable</span>)}
                    {m.kind === "audio" && (m.signed ? <audio controls preload="none" src={m.signed} className="w-full" /> : <span className="text-slate-400">Unavailable</span>)}
                    {m.kind === "link" && m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-scola-primary"><ExternalLink size={14} />{meetingDomain(m.url)}</a>}
                    {m.kind === "embed" && m.url && (
                      <details><summary className="cursor-pointer text-scola-primary">Open activity</summary>
                        <iframe src={m.url} title={m.title} loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" className="mt-2 h-64 w-full rounded-xl border border-scola-line" />
                      </details>
                    )}
                    {m.kind === "game" && (
                      <details><summary className="cursor-pointer text-scola-primary">{m.config?.cards?.length ?? 0} flashcards</summary>
                        <ul className="mt-1 space-y-1 text-xs text-slate-600">{(m.config?.cards ?? []).slice(0, 50).map((c, k) => <li key={k}><b>{c.front}</b> — {c.back}</li>)}</ul>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <h2 className="mb-2 font-medium">Lesson notes</h2>
      {notes.length === 0 ? <p className="text-sm text-slate-500">Notes from finished lessons will appear here.</p> : (
        <div className="space-y-3">
          {notes.map((n) => (
            <Card key={n.id}>
              <p className="text-xs text-slate-400">{fmtDateTime(n.start_time, tz)} · {n.kind === "group" ? "Group" : "Individual"}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{n.summary}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
