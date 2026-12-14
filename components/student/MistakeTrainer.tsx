"use client";

import { useState, useTransition } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { setMastered } from "@/app/student/mistakes/actions";
import type { MistakeCard } from "@/lib/student/queries";
import { cn } from "@/lib/utils";

/** Self-check: read the mistake, think of the fix, flip, then say whether you knew it. */
export function MistakeTrainer({ cards }: { cards: MistakeCard[] }) {
  const [deck, setDeck] = useState(cards);
  const [flip, setFlip] = useState(false);
  const [known, setKnown] = useState(0);
  const [, start] = useTransition();
  const cur = deck[0];

  if (!cur) {
    return (
      <Card className="text-center">
        <p className="text-lg font-semibold">{known > 0 ? "Great work! 🎉" : "Nothing to practise"}</p>
        <p className="mt-1 text-sm text-slate-500">{known > 0 ? `You mastered ${known} card${known === 1 ? "" : "s"} this round.` : "New mistakes from your tutor will appear here."}</p>
      </Card>
    );
  }
  const knew = () => { const id = cur.id; start(async () => { await setMastered(id, true); }); setKnown((k) => k + 1); setDeck((d) => d.slice(1)); setFlip(false); };
  const again = () => { setDeck((d) => [...d.slice(1), d[0]]); setFlip(false); };

  return (
    <Card>
      <button type="button" onClick={() => setFlip(!flip)} aria-label="Flip card"
        className={cn("grid min-h-[11rem] w-full place-items-center rounded-2xl p-5 text-center transition", flip ? "bg-scola-primary text-white" : "border border-scola-line bg-sky-50")}>
        {flip ? (
          <span><span className="block text-2xl font-semibold">{cur.right_text}</span>{cur.note && <span className="mt-2 block text-sm opacity-90">{cur.note}</span>}</span>
        ) : (
          <span><span className="block text-xs uppercase tracking-wide text-slate-500">How would you correct this?</span><span className="mt-2 block text-2xl font-semibold">{cur.wrong_text}</span></span>
        )}
      </button>
      <p className="mt-2 text-center text-xs text-slate-500">{deck.length} left · {known} mastered · tap the card to flip</p>
      <div className="mt-3 flex justify-center gap-2">
        <Button type="button" variant="ghost" onClick={again}><RotateCcw size={14} />Still tricky</Button>
        <Button type="button" onClick={knew} disabled={!flip} title={flip ? "" : "Flip the card first"}><Check size={14} />I knew it</Button>
      </div>
    </Card>
  );
}
