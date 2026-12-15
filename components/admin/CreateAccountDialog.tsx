"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { CopyButton } from "@/components/students/CopyButton";
import { createAccount } from "@/app/admin/tutors/actions";
import type { ActionState } from "@/lib/tutor/types";

function Form({ tutors }: { tutors: { id: string; name: string }[] }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(createAccount, {});
  const [role, setRole] = useState("student");
  const { close } = useDialog();
  if (s.ok && s.message) {
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">Invitation created. Send this one-time link; they choose their own password. It expires in 7 days.</p>
        <p className="break-all rounded-xl bg-scola-soft p-3 text-xs">{s.message}</p>
        <div className="flex gap-2"><CopyButton value={s.message} label="Copy invite link" /><Button className="flex-1" onClick={close}>Done</Button></div>
      </div>
    );
  }
  return (
    <form action={run} className="space-y-3">
      <label className="block text-xs font-medium text-slate-600">Full name<input name="full_name" required maxLength={80} className={fieldCls + " mt-1"} /></label>
      <label className="block text-xs font-medium text-slate-600">Email<input name="email" type="email" required className={fieldCls + " mt-1"} /></label>
      <label className="block text-xs font-medium text-slate-600">Role
        <select name="role" value={role} onChange={(e) => setRole(e.target.value)} className={fieldCls + " mt-1"}><option value="student">Student</option><option value="tutor">Tutor</option></select>
      </label>
      {role === "student" && (
        <label className="block text-xs font-medium text-slate-600">Assign to tutor
          <select name="tutor_id" defaultValue="" className={fieldCls + " mt-1"}><option value="">Assign later</option>{tutors.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        </label>
      )}
      {s.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{s.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Creating…" : "Generate invite link"}</Button>
    </form>
  );
}

export function CreateAccountDialog({ tutors }: { tutors: { id: string; name: string }[] }) {
  return <Dialog label="+ Create Account" title="Create account"><Form tutors={tutors} /></Dialog>;
}
