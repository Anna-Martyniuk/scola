"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Dialog, useDialog } from "@/components/ui/dialog";
import { createGroup, updateGroup } from "@/app/tutor/groups/actions";
import type { ActionState } from "@/lib/tutor/types";
import type { ScheduleSlot } from "@/lib/tutor/validate";
import { ScheduleEditor } from "./ScheduleEditor";

type G = { id: string; name: string; level: string | null; schedule: ScheduleSlot[] };

function Form({ group }: { group?: G }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(group ? updateGroup : createGroup, {});
  const { close } = useDialog();
  useEffect(() => { if (state.ok) close(); }, [state.ok, close]);
  return (
    <form action={action} className="space-y-3">
      {group && <input type="hidden" name="group_id" value={group.id} />}
      <Field label="Group name" name="name" defaultValue={group?.name ?? ""} placeholder="English B1 — Evening Group" maxLength={80} required />
      <Field label="Level (optional)" name="level" defaultValue={group?.level ?? ""} placeholder="B1" maxLength={20} />
      <ScheduleEditor initial={group?.schedule ?? []} />
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : group ? "Save group" : "Create group"}</Button>
    </form>
  );
}

export function GroupDialog({ group }: { group?: G }) {
  return (
    <Dialog label={group ? "Edit group" : "+ New group"} title={group ? "Edit group" : "New group"} variant={group ? "ghost" : "primary"}>
      <Form group={group} />
    </Dialog>
  );
}
