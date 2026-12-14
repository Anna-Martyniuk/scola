import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth/roles";
import { getMaterials, getTargets, getTemplates } from "@/lib/tutor/library";
import { TemplateCard } from "@/components/templates/TemplateCard";
import { TemplateEditor } from "@/components/templates/TemplateEditor";
import { MaterialCard } from "@/components/templates/MaterialCard";
import { MaterialDialog } from "@/components/templates/MaterialForm";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Templates & Library" };

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ view?: string; tag?: string }> }) {
  const { view = "templates", tag } = await searchParams;
  const { profile } = await requireRole("tutor");
  const [templates, library, targets] = await Promise.all([getTemplates(), getMaterials(tag), getTargets(profile.id)]);
  const picker = library.all.map((m) => ({ id: m.id, title: m.title, kind: m.kind }));

  return (
    <div>
      <h1 className="text-xl font-semibold">Templates & library</h1>
      <p className="mb-4 text-sm text-slate-500">Reusable lesson plans and your teaching materials.</p>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-scola-line bg-white p-1">
          {[["templates", "Lesson Templates"], ["library", "Material Library"]].map(([k, l]) => (
            <Link key={k} href={k === "templates" ? "/tutor/templates" : "/tutor/templates?view=library"}
              className={cn("rounded-lg px-4 py-1.5 text-sm", view === k ? "bg-scola-primary text-white" : "text-slate-600")}>{l}</Link>
          ))}
        </div>
        {view === "library" ? <MaterialDialog tutorId={profile.id} /> : <TemplateEditor materials={picker} />}
      </div>

      {view === "library" ? (
        <>
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {[undefined, ...library.tags].map((t) => (
              <Link key={t ?? "all"} href={t ? `/tutor/templates?view=library&tag=${encodeURIComponent(t)}` : "/tutor/templates?view=library"}
                className={cn("shrink-0 rounded-full border px-3 py-1 text-sm",
                  (tag ?? undefined) === t ? "border-scola-primary bg-scola-primary text-white" : "border-scola-line bg-white text-slate-600")}>
                {t ? `#${t}` : "All"}
              </Link>
            ))}
          </div>
          {library.items.length === 0 ? <p className="text-sm text-slate-500">{tag ? "Nothing with this tag." : "Your library is empty. Add a PDF, audio file, link or embed."}</p> : (
            <div className="grid gap-3 md:grid-cols-2">
              {library.items.map((m) => <MaterialCard key={m.id} m={m} tutorId={profile.id} targets={targets} />)}
            </div>
          )}
        </>
      ) : templates.length === 0 ? (
        <p className="text-sm text-slate-500">No templates yet. Create one to bundle a PDF, flashcards, notes and homework.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {templates.map((t) => <TemplateCard key={t.id} t={t} tutorId={profile.id} targets={targets} materials={picker} />)}
        </div>
      )}
    </div>
  );
}
