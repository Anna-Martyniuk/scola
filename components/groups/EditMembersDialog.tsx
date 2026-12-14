"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog } from "@/components/ui/dialog";
import { Pill } from "@/components/ui/pill";
import { saveMembers } from "@/app/tutor/groups/actions";
import type { ActionState } from "@/lib/tutor/types";

type S = { id: string; name: string; level: string; member: boolean };

function Form({ groupId, students }: { groupId: string; students: S[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveMembers, {});
  const { close } = useDialog();
  useEffect(() => { if (state.ok) close(); }, [state.ok, close]);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="group_id" value={groupId} />
      <p className="text-xs text-slate-500">Tick the students who belong in this group. Only your own students are listed.</p>
      {students.length === 0 && <p className="text-sm text-slate-500">No students are assigned to you yet.</p>}
      {students.map((s) => (
        <label key={s.id} className="flex items-center gap-2 rounded-xl border border-scola-line p-2.5 text-sm">
          <input type="checkbox" name="student_id" value={s.id} defaultChecked={s.member} />
          <span className="flex-1">{s.name}</span><Pill>{s.level}</Pill>
        </label>
      ))}
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Save members"}</Button>
    </form>
  );
}

export function EditMembersDialog({ groupId, students }: { groupId: string; students: S[] }) {
  return <Dialog label="Edit Members" title="Edit members" variant="ghost"><Form groupId={groupId} students={students} /></Dialog>;
}
