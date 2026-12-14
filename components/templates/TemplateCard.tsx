import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { deleteTemplate } from "@/app/tutor/templates/actions";
import type { Targets, TemplateRow } from "@/lib/tutor/library-types";
import { TemplateEditor } from "./TemplateEditor";
import { UseTemplateDialog } from "./UseTemplateDialog";

const LABEL: Record<string, string> = { pdf: "PDF / audio", flashcards: "Flashcard game", live_notes: "Live notes", homework: "Homework" };

export function TemplateCard({ t, tutorId, targets, materials }: {
  t: TemplateRow; tutorId: string; targets: Targets; materials: { id: string; title: string; kind: string }[];
}) {
  const mine = t.owner_id === tutorId;
  const mats = t.template_items.map((i) => i.material).filter(Boolean);
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium">{t.title}</p>
        <div className="flex shrink-0 gap-1">
          {t.level && <Pill>{t.level}</Pill>}
          {t.shared_in_school_bank && <Pill tone="green">{mine ? "Shared" : "School bank"}</Pill>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">{t.items.map((i) => <Pill key={i} tone="slate">{LABEL[i] ?? i}</Pill>)}</div>
      {mats.length > 0 && <p className="mt-2 truncate text-xs text-slate-500">{mats.map((m) => m!.title).join(" · ")}</p>}
      {t.default_homework && <p className="mt-1 text-xs text-slate-500">Homework: {t.default_homework}</p>}
      <div className="mt-auto flex flex-wrap gap-2 pt-3">
        {mine && <TemplateEditor materials={materials} template={{
          id: t.id, title: t.title, level: t.level, items: t.items, notes: t.prewritten_notes, homework: t.default_homework,
          materialIds: mats.map((m) => m!.id),
        }} />}
        <UseTemplateDialog targets={targets} template={{ id: t.id, title: t.title, notes: t.prewritten_notes, homework: t.default_homework }} />
      </div>
      {mine && (
        <form action={deleteTemplate} className="mt-2">
          <input type="hidden" name="id" value={t.id} />
          <details className="text-xs">
            <summary className="cursor-pointer text-slate-400">Delete…</summary>
            <p className="my-1 text-slate-500">Copies already assigned to students are kept.</p>
            <SubmitButton variant="ghost" className="!py-1 text-xs text-red-700">Confirm delete</SubmitButton>
          </details>
        </form>
      )}
    </Card>
  );
}
