"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WEEKDAYS, type ScheduleSlot } from "@/lib/tutor/validate";

const cls = "rounded-xl border border-scola-line bg-white px-2 py-2 text-sm";

export function ScheduleEditor({ initial }: { initial: ScheduleSlot[] }) {
  const [slots, setSlots] = useState<ScheduleSlot[]>(initial);
  const patch = (i: number, p: Partial<ScheduleSlot>) => setSlots((s) => s.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-slate-600">Weekly schedule</span>
      <input type="hidden" name="schedule" value={JSON.stringify(slots)} />
      <div className="space-y-2">
        {slots.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <select value={s.weekday} onChange={(e) => patch(i, { weekday: Number(e.target.value) })} className={cls} aria-label="Weekday">
              {WEEKDAYS.map((d, k) => <option key={d} value={k + 1}>{d}</option>)}
            </select>
            <input type="time" value={s.time} onChange={(e) => patch(i, { time: e.target.value })} className={cls} aria-label="Start time" />
            <select value={s.duration_min} onChange={(e) => patch(i, { duration_min: Number(e.target.value) })} className={cls} aria-label="Duration">
              {[30, 45, 60, 90, 120].map((d) => <option key={d} value={d}>{d} min</option>)}
            </select>
            <button type="button" onClick={() => setSlots((x) => x.filter((_, j) => j !== i))} aria-label="Remove slot" className="text-slate-400 hover:text-red-600"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
      {slots.length < 7 && (
        <Button type="button" variant="ghost" className="mt-2 !py-1.5 text-xs"
          onClick={() => setSlots((s) => [...s, { weekday: 2, time: "19:00", duration_min: 60 }])}><Plus size={14} />Add slot</Button>
      )}
    </div>
  );
}
