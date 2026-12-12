"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { updateBilling } from "@/app/tutor/students/actions";
import type { ActionState, StudentBilling } from "@/lib/tutor/types";

const input = "w-full rounded-xl border border-scola-line bg-white px-3 py-2 text-sm";

export function BillingForm({ studentId, b }: { studentId: string; b: StudentBilling }) {
  const [type, setType] = useState(b.billing_type);
  const [state, action, pending] = useActionState<ActionState, FormData>(updateBilling, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="student_id" value={studentId} />
      <label className="block text-xs text-slate-500">Billing model
        <select name="billing_type" value={type} onChange={(e) => setType(e.target.value as typeof type)} className={input + " mt-1"}>
          <option value="package">Lesson package</option>
          <option value="per_lesson">Pay-as-you-go</option>
          <option value="subscription">Monthly / weekly subscription</option>
        </select>
      </label>
      {type === "package" && (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-slate-500">Package size<input name="package_total" type="number" min={0} max={500} defaultValue={b.package_total} className={input + " mt-1"} /></label>
          <label className="text-xs text-slate-500">Lessons left<input name="package_balance" type="number" min={0} max={500} defaultValue={b.package_balance} className={input + " mt-1"} /></label>
        </div>
      )}
      {type === "per_lesson" && (
        <label className="block text-xs text-slate-500">Payment status
          <select name="pay_status" defaultValue={b.pay_status} className={input + " mt-1"}>
            <option value="paid">Paid</option><option value="awaiting">Awaiting payment</option><option value="overdue">Overdue</option>
          </select>
        </label>
      )}
      {type === "subscription" && (
        <label className="block text-xs text-slate-500">Paid until
          <input name="subscription_until" type="date" defaultValue={b.subscription_until ?? ""} className={input + " mt-1"} />
        </label>
      )}
      {state.error && <p role="alert" className="text-xs text-red-600">{state.error}</p>}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="ghost" disabled={pending}>{pending ? "Saving…" : "Save billing"}</Button>
        {state.ok && <span className="text-xs text-emerald-600">Saved ✓</span>}
      </div>
      <p className="text-xs text-slate-400">Manual balance changes are recorded in the ledger.</p>
    </form>
  );
}
