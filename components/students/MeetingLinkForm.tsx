"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ExternalLink, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateMeetingUrl } from "@/app/tutor/students/actions";
import { meetingDomain } from "@/lib/format";
import type { ActionState } from "@/lib/tutor/types";

export function MeetingLinkForm({ studentId, customUrl, defaultUrl }: { studentId: string; customUrl: string | null; defaultUrl: string | null }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, fd) => {
    const res = await updateMeetingUrl(prev, fd);
    if (res.ok) setEditing(false);
    return res;
  }, {});
  const active = customUrl || defaultUrl;
  return (
    <div>
      <p className="text-xs text-slate-500">Meeting link</p>
      {editing ? (
        <form action={action} className="mt-1 space-y-2">
          <input type="hidden" name="student_id" value={studentId} />
          <input name="url" defaultValue={customUrl ?? ""} placeholder={defaultUrl ? `Default: ${meetingDomain(defaultUrl)}` : "https://meet.google.com/…"}
            className="w-full rounded-xl border border-scola-line px-3 py-2 text-sm outline-none focus:border-scola-primary" />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save link"}</Button>
            {customUrl && <Button type="submit" name="reset" value="1" variant="ghost" disabled={pending}>Use default</Button>}
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{active ? meetingDomain(active) : "No link set"}</p>
            <p className="text-xs text-slate-400">{customUrl ? "Custom link for this student" : defaultUrl ? "Using your default link" : "Set a default in Profile settings"}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            {active && (
              <a href={active} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-scola-line px-3 py-2 text-sm text-slate-600 hover:bg-scola-bg" aria-label="Open meeting link">
                <ExternalLink size={14} />
              </a>
            )}
            <Button type="button" variant="ghost" onClick={() => setEditing(true)} aria-label="Edit meeting link"><Pencil size={14} /></Button>
          </div>
        </div>
      )}
      {state.error && <p role="alert" className="mt-2 text-xs text-red-600">{state.error}</p>}
      {!defaultUrl && <p className="mt-1 text-xs text-slate-400"><Link href="/tutor/settings" className="text-scola-primary">Set your default link</Link></p>}
    </div>
  );
}
