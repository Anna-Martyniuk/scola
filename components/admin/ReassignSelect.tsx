"use client";

import { useState, useTransition } from "react";
import { reassignStudent } from "@/app/admin/tutors/actions";
import { fieldCls } from "@/components/ui/dialog";

/** Changes take effect the moment you pick another tutor. */
export function ReassignSelect({ studentId, current, tutors }: { studentId: string; current: string | null; tutors: { id: string; name: string }[] }) {
  const [value, setValue] = useState(current ?? "");
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [pending, start] = useTransition();
  const change = (to: string) => {
    const prev = value;
    setValue(to); setMsg(null);
    start(async () => {
      const r = await reassignStudent(studentId, to);
      if (r.error) { setValue(prev); setMsg({ text: r.error, bad: true }); } else setMsg({ text: "Reassigned ✓" });
    });
  };
  return (
    <div className="text-right">
      <select value={value} disabled={pending || tutors.length === 0} onChange={(e) => change(e.target.value)} aria-label="Tutor" className={fieldCls + " !py-1.5 text-xs"}>
        {!current && <option value="" disabled>No tutor</option>}
        {tutors.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      {msg && <p className={`mt-0.5 text-[11px] ${msg.bad ? "text-red-600" : "text-emerald-600"}`}>{msg.text}</p>}
    </div>
  );
}
