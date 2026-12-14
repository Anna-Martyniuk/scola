"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import type { ActionState } from "@/lib/tutor/types";

type Act = (prev: ActionState, fd: FormData) => Promise<ActionState>;
export type RescheduleItem = {
  lessonId: string; title: string; whenLabel: string; proposedLabel: string; note: string | null; scope: string | null;
  who: string; defaultDate: string; defaultTime: string;
};

function ActionForm({ action, lessonId, label, ghost }: { action: Act; lessonId: string; label: string; ghost?: boolean }) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={run}>
      <input type="hidden" name="lesson_id" value={lessonId} />
      <Button type="submit" variant={ghost ? "ghost" : "primary"} className="!py-1.5 text-xs" disabled={pending}>{pending ? "…" : label}</Button>
      {state.error && <p role="alert" className="mt-1 text-xs text-red-600">{state.error}</p>}
    </form>
  );
}

function CounterForm({ action, item }: { action: Act; item: RescheduleItem }) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  const { close } = useDialog();
  if (state.ok) return <div className="space-y-3"><p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">New time proposed ✓</p><Button className="w-full" onClick={close}>Done</Button></div>;
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="lesson_id" value={item.lessonId} />
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-medium text-slate-600">Date<input type="date" name="date" defaultValue={item.defaultDate} required className={fieldCls + " mt-1"} /></label>
        <label className="text-xs font-medium text-slate-600">Time<input type="time" name="time" defaultValue={item.defaultTime} required className={fieldCls + " mt-1"} /></label>
      </div>
      <label className="block text-xs font-medium text-slate-600">Note (optional)<textarea name="note" rows={2} maxLength={500} className={fieldCls + " mt-1"} /></label>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Sending…" : "Send proposal"}</Button>
    </form>
  );
}

/** Confirmation cards for the OTHER party: Accept, Decline or Propose New Time. */
export function RescheduleCards({ items, accept, decline, counter }: { items: RescheduleItem[]; accept: Act; decline: Act; counter: Act }) {
  if (!items.length) return null;
  return (
    <div className="mb-4 space-y-3">
      {items.map((i) => (
        <div key={i.lessonId} className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm">
          <p><b>{i.who}</b> wants to move <b>{i.title}</b> ({i.whenLabel}) → <b>{i.proposedLabel}</b>{i.scope === "future" ? " · this and all future lessons" : ""}</p>
          {i.note && <p className="mt-1 text-slate-600">“{i.note}”</p>}
          <div className="mt-2 flex flex-wrap items-start gap-2">
            <ActionForm action={accept} lessonId={i.lessonId} label="Accept" />
            <ActionForm action={decline} lessonId={i.lessonId} label="Decline" ghost />
            <Dialog label="Propose New Time" title="Propose a new time" variant="ghost" className="!py-1.5 text-xs"><CounterForm action={counter} item={i} /></Dialog>
          </div>
        </div>
      ))}
    </div>
  );
}
