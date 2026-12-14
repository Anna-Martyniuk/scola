import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth/roles";
import { getMistakes } from "@/lib/student/queries";
import { MistakeTrainer } from "@/components/student/MistakeTrainer";

export const metadata: Metadata = { title: "Mistake Basket" };

export default async function MistakesPage({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const { all } = await searchParams;
  const { profile } = await requireRole("student");
  const cards = await getMistakes(profile.id);
  const open = cards.filter((c) => !c.mastered);
  const deck = all ? cards : open;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-xl font-semibold">Mistake basket</h1>
      <p className="mb-4 text-sm text-slate-500">{open.length} card{open.length === 1 ? "" : "s"} to practise · {cards.length - open.length} mastered</p>
      {/* key forces a fresh deck when the filter changes */}
      <MistakeTrainer key={all ? "all" : "open"} cards={deck} />
      <p className="mt-3 text-center text-xs">
        {all ? <Link href="/student/mistakes" className="text-scola-primary">Practise only unmastered cards</Link>
          : cards.length > open.length && <Link href="/student/mistakes?all=1" className="text-scola-primary">Review mastered cards too</Link>}
      </p>
    </div>
  );
}
