"use client";

import { useActionState, useState } from "react";
import { Pencil, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateLessonMeeting } from "@/app/tutor/lesson/actions";
import { meetingDomain } from "@/lib/format";
import type { ActionState } from "@/lib/tutor/types";

/** Start button + inline pencil edit + active domain underneath. */
export function MeetControl({ lessonId, url }: { lessonId: string; url: string | null }) {
  const [editing, setEditing] = useState(false);
  const [state, run, pending] = useActionState<ActionState, FormData>(async (prev, fd) => {
    const r = await updateLessonMeeting(prev, fd);
    if (r.ok) setEditing(false);
    return r;
  }, {});
  return (
    <div>
      <div className="flex gap-2">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-scola-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-scola-dark">
            <Video size={16} />Start Meet / Zoom Call
          </a>
        ) : <span className="flex-1 rounded-xl bg-scola-soft px-4 py-2.5 text-center text-sm text-slate-500">No meeting link yet</span>}
        <Button type="button" variant="ghost" onClick={() => setEditing(!editing)} aria-label="Edit meeting link"><Pencil size={15} /></Button>
      </div>
      {editing ? (
        <form action={run} className="mt-2 space-y-2">
          <input type="hidden" name="lesson_id" value={lessonId} />
          <input name="url" defaultValue={url ?? ""} placeholder="https://zoom.us/j/…" className="w-full rounded-xl border border-scola-line px-3 py-2 text-sm outline-none focus:border-scola-primary" />
          <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" name="remember" />Also use for this student / group in future lessons</label>
          <div className="flex gap-2"><Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save link"}</Button><Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button></div>
        </form>
      ) : <p className="mt-1 text-xs text-slate-400">{url ? meetingDomain(url) : "Set a default link in Profile settings"}</p>}
      {state.error && <p role="alert" className="mt-1 text-xs text-red-600">{state.error}</p>}
    </div>
  );
}
