"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { updateUser } from "@/app/admin/tutors/actions";
import type { ActionState } from "@/lib/tutor/types";

function Form({ id, name, status, self }: { id: string; name: string; status: string; self: boolean }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(updateUser, {});
  const { close } = useDialog();
  useEffect(() => { if (s.ok) close(); }, [s.ok, close]);
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <label className="block text-xs font-medium text-slate-600">Full name<input name="full_name" defaultValue={name} required maxLength={80} className={fieldCls + " mt-1"} /></label>
      <label className="block text-xs font-medium text-slate-600">Status
        <select name="status" defaultValue={status === "archived" ? "archived" : "active"} className={fieldCls + " mt-1"}>
          <option value="active">Active</option><option value="archived" disabled={self}>Suspended (cannot sign in)</option>
        </select>
      </label>
      {s.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{s.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
    </form>
  );
}

export function EditUserDialog(props: { id: string; name: string; status: string; self: boolean }) {
  return <Dialog label="Edit" title="Edit user" variant="ghost" className="!px-3 !py-1 text-xs"><Form {...props} /></Dialog>;
}
