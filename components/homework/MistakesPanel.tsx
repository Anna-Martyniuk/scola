"use client";

import { useActionState, useEffect, useRef } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addMistake, removeMistake } from "@/app/tutor/homework/actions";
import type { ActionState } from "@/lib/tutor/types";
import type { MistakeRow } from "@/lib/tutor/homework";

const input = "w-full rounded-xl border border-scola-line bg-white px-3 py-2 text-sm outline-none focus:border-scola-primary";

/** Each saved mistake becomes a flashcard in the student's Mistake Basket immediately. */
export function MistakesPanel({ submissionId, studentName, mistakes }: { submissionId: string; studentName: string; mistakes: MistakeRow[] }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(addMistake, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (s.ok) form.current?.reset(); }, [s]);
  return (
    <div>
      <p className="mb-2 font-medium">Mistakes for {studentName}’s Mistake Basket</p>
      {mistakes.map((m) => (
        <div key={m.id} className="mb-1.5 flex items-center gap-2 rounded-xl border border-scola-line p-2.5 text-sm">
          <span className="min-w-0 flex-1"><b className="text-red-700">{m.wrong_text}</b> → <b className="text-emerald-700">{m.right_text}</b>{m.note && <span className="block text-xs text-slate-500">{m.note}</span>}</span>
          <form action={removeMistake}>
            <input type="hidden" name="id" value={m.id} /><input type="hidden" name="submission_id" value={submissionId} />
            <button aria-label="Remove" className="text-slate-400 hover:text-red-600"><Trash2 size={15} /></button>
          </form>
        </div>
      ))}
      <form ref={form} action={run} className="mt-2 space-y-2">
        <input type="hidden" name="submission_id" value={submissionId} />
        <div className="grid grid-cols-2 gap-2">
          <input name="wrong" placeholder="Mistake (e.g. I go)" maxLength={200} className={input} aria-label="Mistake" />
          <input name="right" placeholder="Correct (e.g. I went)" maxLength={200} className={input} aria-label="Correction" />
        </div>
        <input name="note" placeholder="Rule or note (optional)" maxLength={300} className={input} aria-label="Note" />
        {s.error && <p role="alert" className="text-xs text-red-600">{s.error}</p>}
        <Button type="submit" variant="ghost" disabled={pending}><Plus size={14} />{pending ? "Adding…" : "Add to Student’s Mistake Basket"}</Button>
      </form>
    </div>
  );
}
