import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { cn } from "@/lib/utils";
import { setTemplateShared } from "./actions";

export const metadata: Metadata = { title: "Shared Template Bank" };
const LABEL: Record<string, string> = { pdf: "PDF / audio", flashcards: "Flashcards", live_notes: "Live notes", homework: "Homework" };

type T = { id: string; title: string; level: string | null; items: string[]; shared_in_school_bank: boolean; owner: { full_name: string } | null; template_items: { material_id: string }[] };

export default async function TemplateBankPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data, error } = await supabase.from("templates")
    .select("id,title,level,items,shared_in_school_bank,owner:profiles!owner_id(full_name),template_items(material_id)")
    .is("parent_template_id", null).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as T[];
  const published = rows.filter((t) => t.shared_in_school_bank).length;

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold">Shared template bank</h1>
      <p className="mb-4 text-sm text-slate-500">{published} of {rows.length} templates are published. Tutors can copy published templates but cannot change the originals.</p>
      {rows.length === 0 ? <p className="text-sm text-slate-500">Tutors have not created any templates yet.</p> : (
        <div className="space-y-3">
          {rows.map((t) => (
            <Card key={t.id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{t.title}</p>{t.level && <Pill>{t.level}</Pill>}{t.shared_in_school_bank && <Pill tone="green">Published</Pill>}</div>
                <p className="mt-1 text-xs text-slate-500">by {t.owner?.full_name || "a tutor"} · {t.template_items.length} material{t.template_items.length === 1 ? "" : "s"}</p>
                <div className="mt-1 flex flex-wrap gap-1">{t.items.map((i) => <Pill key={i} tone="slate">{LABEL[i] ?? i}</Pill>)}</div>
              </div>
              <form action={setTemplateShared}>
                <input type="hidden" name="id" value={t.id} /><input type="hidden" name="shared" value={String(!t.shared_in_school_bank)} />
                <button role="switch" aria-checked={t.shared_in_school_bank} aria-label={t.shared_in_school_bank ? "Unpublish" : "Publish"}
                  className={cn("h-6 w-11 shrink-0 rounded-full p-0.5 transition", t.shared_in_school_bank ? "bg-scola-primary" : "bg-slate-200")}>
                  <span className={cn("block h-5 w-5 rounded-full bg-white transition", t.shared_in_school_bank && "translate-x-5")} />
                </button>
              </form>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
