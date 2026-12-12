import { SubmitButton } from "@/components/ui/submit-button";
import { setLevel, setProgress } from "@/app/tutor/students/actions";
import { LEVELS } from "@/lib/tutor/types";
import { cn } from "@/lib/utils";

// Click a level to set it (progress resets), or "Promote" to move up one level.
export function LevelBar({ studentId, level, progress }: { studentId: string; level: string; progress: number }) {
  const ix = LEVELS.indexOf(level as (typeof LEVELS)[number]);
  const next = ix >= 0 && ix < LEVELS.length - 1 ? LEVELS[ix + 1] : null;
  return (
    <div className="mt-4">
      <div className="flex gap-1.5">
        {LEVELS.map((L, i) => (
          <form key={L} action={setLevel} className="flex-1">
            <input type="hidden" name="student_id" value={studentId} />
            <input type="hidden" name="level" value={L} />
            {L !== level && <input type="hidden" name="reset" value="1" />}
            <button className="w-full text-center" aria-label={`Set level ${L}`}>
              <span className="block h-2 overflow-hidden rounded-full bg-sky-100">
                <span className="block h-full bg-scola-primary" style={{ width: `${i < ix ? 100 : i === ix ? progress : 0}%` }} />
              </span>
              <span className={cn("text-xs", i === ix ? "font-semibold text-scola-primary" : "text-slate-400")}>{L}</span>
            </button>
          </form>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form action={setProgress} className="flex items-center gap-2">
          <input type="hidden" name="student_id" value={studentId} />
          <label className="text-sm text-slate-600" htmlFor="pct">{level} progress</label>
          <input id="pct" name="pct" type="number" min={0} max={100} defaultValue={progress}
            className="w-20 rounded-xl border border-scola-line px-2 py-1.5 text-sm" />
          <span className="text-sm text-slate-500">%</span>
          <SubmitButton variant="ghost" className="!py-1.5 text-xs">Save</SubmitButton>
        </form>
        {next && (
          <form action={setLevel} className="ml-auto">
            <input type="hidden" name="student_id" value={studentId} />
            <input type="hidden" name="level" value={next} />
            <input type="hidden" name="reset" value="1" />
            <SubmitButton variant="ghost" className="!py-1.5 text-xs">Promote to {next}</SubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
