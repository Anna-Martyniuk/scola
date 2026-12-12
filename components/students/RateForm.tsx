"use client";

import { useActionState, useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateRate } from "@/app/tutor/students/actions";
import { money } from "@/lib/format";
import { CURRENCIES, type ActionState } from "@/lib/tutor/types";

export function RateForm({ studentId, rate, currency }: { studentId: string; rate: number; currency: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, fd) => {
    const res = await updateRate(prev, fd);
    if (res.ok) setEditing(false);
    return res;
  }, {});
  return (
    <div>
      <p className="text-xs text-slate-500">Lesson price</p>
      {editing ? (
        <form action={action} className="mt-1 flex flex-wrap gap-2">
          <input type="hidden" name="student_id" value={studentId} />
          <input name="rate" type="number" step="0.01" min="0" defaultValue={rate} aria-label="Price"
            className="w-28 rounded-xl border border-scola-line px-3 py-2 text-sm" />
          <select name="currency" defaultValue={currency} aria-label="Currency" className="rounded-xl border border-scola-line bg-white px-3 py-2 text-sm">
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <p className="text-lg font-semibold">{money(rate, currency)} <span className="text-sm font-normal text-slate-500">per lesson</span></p>
          <Button type="button" variant="ghost" onClick={() => setEditing(true)}><Pencil size={14} />Edit Rate</Button>
        </div>
      )}
      {state.error && <p role="alert" className="mt-2 text-xs text-red-600">{state.error}</p>}
      <p className="mt-1 text-xs text-slate-400">Applies to future lessons only; past ledger entries are not rewritten.</p>
    </div>
  );
}
