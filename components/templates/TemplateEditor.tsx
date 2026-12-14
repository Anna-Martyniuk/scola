"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { saveTemplate } from "@/app/tutor/templates/actions";
import { LEVELS, type ActionState } from "@/lib/tutor/types";
import { TEMPLATE_ITEMS } from "@/lib/tutor/validate";

export type EditableTemplate = { id: string; title: string; level: string | null; items: string[]; notes: string; homework: string; materialIds: string[] };
type Mat = { id: string; title: string; kind: string };

const ITEM_LABEL: Record<string, string> = { pdf: "PDF / audio", flashcards: "Flashcard game", live_notes: "Live notes", homework: "Homework" };

function Form({ t, materials }: { t?: EditableTemplate; materials: Mat[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveTemplate, {});
  const { close } = useDialog();
  useEffect(() => { if (state.ok) close(); }, [state.ok, close]);
  return (
    <form action={action} className="space-y-3">
      {t && <input type="hidden" name="id" value={t.id} />}
      <Field label="Title" name="title" defaultValue={t?.title ?? ""} placeholder="Past Simple Mastery — A2" maxLength={120} required />
      <label className="block text-xs font-medium text-slate-600">Level
        <select name="level" defaultValue={t?.level ?? ""} className={fieldCls + " mt-1"}>
          <option value="">Any</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <div>
        <span className="mb-1 block text-xs font-medium text-slate-600">Bundle contains</span>
        <div className="flex flex-wrap gap-3">
          {TEMPLATE_ITEMS.map((i) => (
            <label key={i} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="item" value={i} defaultChecked={t ? t.items.includes(i) : i !== "flashcards"} />{ITEM_LABEL[i]}
            </label>
          ))}
        </div>
      </div>
      <div>
        <span className="mb-1 block text-xs font-medium text-slate-600">Materials from your library</span>
        {materials.length === 0 ? <p className="text-xs text-slate-400">Add materials in the Material Library first.</p> : (
          <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-scola-line p-2">
            {materials.map((m) => (
              <label key={m.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="material_id" value={m.id} defaultChecked={t?.materialIds.includes(m.id)} />
                <span className="flex-1 truncate">{m.title}</span><span className="text-xs text-slate-400">{m.kind}</span>
              </label>
            ))}
          </div>
        )}
      </div>
      <label className="block text-xs font-medium text-slate-600">Pre-written lesson notes
        <textarea name="notes" rows={4} maxLength={5000} defaultValue={t?.notes ?? ""} className={fieldCls + " mt-1"} />
      </label>
      <label className="block text-xs font-medium text-slate-600">Default homework
        <textarea name="homework" rows={2} maxLength={2000} defaultValue={t?.homework ?? ""} className={fieldCls + " mt-1"} />
      </label>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Save template"}</Button>
    </form>
  );
}

export function TemplateEditor({ template, materials }: { template?: EditableTemplate; materials: Mat[] }) {
  return (
    <Dialog label={template ? "Edit" : "+ Create template"} title={template ? "Edit template" : "Create template"} variant={template ? "ghost" : "primary"}>
      <Form t={template} materials={materials} />
    </Dialog>
  );
}
