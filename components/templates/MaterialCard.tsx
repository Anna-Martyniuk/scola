import { ExternalLink, FileText, Gamepad2, Globe, Music, Puzzle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { assignMaterial, deleteMaterial, updateMaterial } from "@/app/tutor/templates/actions";
import { meetingDomain } from "@/lib/format";
import { LEVELS } from "@/lib/tutor/types";
import type { MaterialRow, Targets } from "@/lib/tutor/library-types";

const ICON = { pdf: FileText, audio: Music, link: Globe, embed: Puzzle, game: Gamepad2 } as const;
const sel = "w-full rounded-xl border border-scola-line bg-white px-3 py-2 text-sm";

export function MaterialCard({ m, tutorId, targets }: { m: MaterialRow; tutorId: string; targets: Targets }) {
  const Icon = ICON[m.kind];
  const mine = m.owner_id === tutorId;
  return (
    <Card>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-scola-primary"><Icon size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{m.title}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            <Pill tone="slate">{m.kind}</Pill>
            {m.level && <Pill>{m.level}</Pill>}
            {!mine && <Pill tone="green">School bank</Pill>}
            {m.tags.map((t) => <Pill key={t} tone="slate">#{t}</Pill>)}
          </div>
        </div>
      </div>

      <div className="mt-3 text-sm">
        {m.kind === "pdf" && (m.signed_url
          ? <a href={m.signed_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-scola-primary"><ExternalLink size={14} />Open PDF</a>
          : <span className="text-slate-400">File unavailable</span>)}
        {m.kind === "audio" && (m.signed_url ? <audio controls preload="none" src={m.signed_url} className="w-full" /> : <span className="text-slate-400">File unavailable</span>)}
        {m.kind === "link" && m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-scola-primary"><ExternalLink size={14} />{meetingDomain(m.url)}</a>}
        {m.kind === "embed" && m.url && (
          <details>
            <summary className="cursor-pointer text-scola-primary">Preview {meetingDomain(m.url)}</summary>
            <iframe src={m.url} title={m.title} loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              className="mt-2 h-64 w-full rounded-xl border border-scola-line" />
          </details>
        )}
        {m.kind === "game" && <span className="text-slate-500">{m.config?.cards?.length ?? 0} flashcards</span>}
      </div>

      <form action={assignMaterial} className="mt-3 flex gap-2">
        <input type="hidden" name="material_id" value={m.id} />
        <select name="target" defaultValue="" required className={sel} aria-label="Assign to">
          <option value="" disabled>Assign to…</option>
          {targets.students.length > 0 && <optgroup label="Students">{targets.students.map((s) => <option key={s.id} value={`s:${s.id}`}>{s.name}</option>)}</optgroup>}
          {targets.groups.length > 0 && <optgroup label="Groups">{targets.groups.map((g) => <option key={g.id} value={`g:${g.id}`}>{g.name}</option>)}</optgroup>}
        </select>
        <SubmitButton className="shrink-0">Assign</SubmitButton>
      </form>

      {mine && (
        <div className="mt-2 flex flex-wrap gap-x-4 text-xs">
          <details>
            <summary className="cursor-pointer text-slate-500">Edit</summary>
            <form action={updateMaterial} className="mt-2 w-full space-y-2">
              <input type="hidden" name="id" value={m.id} />
              <input name="title" defaultValue={m.title} required maxLength={120} className={sel} aria-label="Title" />
              <input name="tags" defaultValue={m.tags.join(", ")} placeholder="tags, comma separated" className={sel} aria-label="Tags" />
              <select name="level" defaultValue={m.level ?? ""} className={sel} aria-label="Level"><option value="">Any level</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
              <SubmitButton variant="ghost" className="!py-1.5 text-xs">Save</SubmitButton>
            </form>
          </details>
          <form action={deleteMaterial}>
            <input type="hidden" name="id" value={m.id} />
            <details>
              <summary className="cursor-pointer text-slate-500">Delete…</summary>
              <SubmitButton variant="ghost" className="mt-1 !py-1 text-xs text-red-700">Confirm delete</SubmitButton>
            </details>
          </form>
        </div>
      )}
    </Card>
  );
}
