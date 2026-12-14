import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ParentSummaryView } from "@/components/parent/ParentSummaryView";
import { getParentSummary } from "@/lib/parent";

// Private link: keep it out of search engines and do not leak it through the Referer header.
export const metadata: Metadata = { title: "Student report", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ParentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const summary = await getParentSummary(token);
  if (!summary) {
    return <AuthShell title="Link not available" subtitle="This link is invalid, expired or has been turned off. Ask the tutor for a new one." >{null}</AuthShell>;
  }
  return (
    <main className="min-h-screen bg-scola-bg">
      <header className="border-b border-scola-line bg-white px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <span className="flex items-center gap-2 font-semibold"><span className="grid h-8 w-8 place-items-center rounded-xl bg-scola-primary text-white"><BookOpen size={16} /></span>Scola</span>
          <span className="text-xs text-slate-500">Read-only report for parents</span>
        </div>
      </header>
      <div className="mx-auto max-w-3xl p-4 sm:p-6"><ParentSummaryView s={summary} /></div>
    </main>
  );
}
