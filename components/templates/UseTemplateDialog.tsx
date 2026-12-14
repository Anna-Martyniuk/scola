"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { applyTemplate } from "@/app/tutor/templates/actions";
import type { ActionState } from "@/lib/tutor/types";
import type { Targets } from "@/lib/tutor/library-types";

type T = { id: string; title: string; notes: string; homework: string };

function Flow({ t, targets }: { t: T; targets: Targets }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [state, action, pending] = useActionState<ActionState, FormData>(applyTemplate, {});
  const { close } = useDialog();
  const empty = targets.students.length + targets.groups.length === 0;

  if (state.ok) {
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{state.message} ✓</p>
        <Button className="w-full" onClick={close}>Done</Button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="template_id" value={t.id} />
      {/* Step 1 and step 2 live in one form (hidden, not unmounted) so every field is submitted. */}
      <div className={step === 1 ? "space-y-3" : "hidden"}>
        <label className="block text-xs font-medium text-slate-600">Use “{t.title}” for…
          <select name="target" defaultValue="" className={fieldCls + " mt-1"}>
            <option value="" disabled>Choose a student or group…</option>
            {targets.students.length > 0 && <optgroup label="Students">{targets.students.map((s) => <option key={s.id} value={`s:${s.id}`}>{s.name}</option>)}</optgroup>}
            {targets.groups.length > 0 && <optgroup label="Groups">{targets.groups.map((g) => <option key={g.id} value={`g:${g.id}`}>{g.name}</option>)}</optgroup>}
          </select>
        </label>
        {empty && <p className="text-xs text-slate-500">You have no students or groups yet.</p>}
        <Button type="button" className="w-full" disabled={empty} onClick={() => {
          const sel = document.querySelector<HTMLSelectElement>('select[name="target"]');
          if (sel?.value) setStep(2);
        }}>Next: customize copy</Button>
      </div>
      <div className={step === 2 ? "space-y-3" : "hidden"}>
        <p className="rounded-xl bg-sky-50 p-2.5 text-xs text-sky-700">You are editing a copy. The master template stays unchanged.</p>
        <label className="block text-xs font-medium text-slate-600">Title<input name="title" defaultValue={`Copy of ${t.title}`} maxLength={120} className={fieldCls + " mt-1"} /></label>
        <label className="block text-xs font-medium text-slate-600">Lesson notes<textarea name="notes" rows={4} maxLength={5000} defaultValue={t.notes} className={fieldCls + " mt-1"} /></label>
        <label className="block text-xs font-medium text-slate-600">Homework<textarea name="homework" rows={2} maxLength={2000} defaultValue={t.homework} className={fieldCls + " mt-1"} /></label>
        <label className="block text-xs font-medium text-slate-600">Homework due (optional)<input type="date" name="due" className={fieldCls + " mt-1"} /></label>
        {state.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{state.error}</p>}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit" name="mode" value="launch" className="flex-1" disabled={pending}>{pending ? "Working…" : "Launch in Live Lesson"}</Button>
          <Button type="submit" name="mode" value="assign" variant="ghost" className="flex-1" disabled={pending}>Assign as Homework</Button>
        </div>
        <Button type="button" variant="ghost" className="w-full" onClick={() => setStep(1)}>Back</Button>
      </div>
    </form>
  );
}

export function UseTemplateDialog({ template, targets }: { template: T; targets: Targets }) {
  return <Dialog label="Use for Student / Group" title="Use template" className="flex-1"><Flow t={template} targets={targets} /></Dialog>;
}
