"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { bulkAssign } from "@/app/tutor/groups/actions";
import type { ActionState } from "@/lib/tutor/types";

type Opt = { id: string; title: string };

function Form({ groupId, templates, materials }: { groupId: string; templates: Opt[]; materials: Opt[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(bulkAssign, {});
  const { close } = useDialog();
  if (state.ok) {
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{state.message ?? "Assigned"} ✓ Submissions are tracked per student.</p>
        <Button className="w-full" onClick={close}>Done</Button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="group_id" value={groupId} />
      <label className="block text-xs font-medium text-slate-600">What to assign
        <select name="source" defaultValue="" required className={fieldCls + " mt-1"}>
          <option value="" disabled>Choose…</option>
          {templates.length > 0 && <optgroup label="Lesson templates (a copy is created)">{templates.map((t) => <option key={t.id} value={`t:${t.id}`}>{t.title}</option>)}</optgroup>}
          {materials.length > 0 && <optgroup label="Materials">{materials.map((m) => <option key={m.id} value={`m:${m.id}`}>{m.title}</option>)}</optgroup>}
        </select>
      </label>
      <label className="block text-xs font-medium text-slate-600">Due date (optional)<input type="date" name="due" className={fieldCls + " mt-1"} /></label>
      <label className="block text-xs font-medium text-slate-600">Instructions (optional)
        <textarea name="instructions" rows={3} maxLength={2000} className={fieldCls + " mt-1"} placeholder="Leave empty to use the template's default homework" />
      </label>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Assigning…" : "Assign to whole group"}</Button>
    </form>
  );
}

export function BulkAssignDialog(props: { groupId: string; templates: Opt[]; materials: Opt[] }) {
  return <Dialog label="Bulk Assign Homework / Material" title="Bulk assign" variant="primary"><Form {...props} /></Dialog>;
}
