"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Card } from "@/lib/live/types";

export function Flashcards({ cards, idx, flip, onFlip, onNext }: { cards: Card[]; idx: number; flip: boolean; onFlip?: () => void; onNext?: () => void }) {
  if (!cards.length) return <p className="text-sm text-slate-500">No cards.</p>;
  const c = cards[idx % cards.length];
  return (
    <div>
      <button type="button" onClick={onFlip} disabled={!onFlip}
        className={cn("grid h-48 w-full place-items-center rounded-2xl p-4 text-center text-2xl font-semibold transition",
          flip ? "bg-scola-primary text-white" : "border border-scola-line bg-sky-50")}>
        {flip ? c.back : c.front}
      </button>
      <p className="mt-2 text-center text-xs text-slate-500">Card {(idx % cards.length) + 1}/{cards.length}{onFlip ? " · tap the card to flip" : ""}</p>
      {onNext && <div className="mt-2 flex justify-center"><Button type="button" variant="ghost" onClick={onNext}>Next card</Button></div>}
    </div>
  );
}

export function Matching({ cards, order, matched, onMatch }: { cards: Card[]; order: number[]; matched: number[]; onMatch?: (i: number) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  const [bad, setBad] = useState<number | null>(null);
  const list = cards.slice(0, 8);
  const defs = (order.length ? order : list.map((_, i) => i)).filter((i) => i < list.length);
  const pickDef = (d: number) => {
    if (!onMatch || sel === null || matched.includes(d)) return;
    if (d === sel) { onMatch(d); setSel(null); } else { setBad(d); setTimeout(() => setBad(null), 500); }
  };
  return (
    <div>
      {onMatch && <p className="mb-2 text-sm text-slate-500">Pick a word, then its meaning.</p>}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-2">
          {list.map((c, i) => (
            <button key={i} type="button" disabled={!onMatch || matched.includes(i)} onClick={() => setSel(i)}
              className={cn("w-full rounded-xl border px-3 py-2 text-sm", matched.includes(i) ? "border-emerald-200 bg-emerald-50 text-emerald-700" : sel === i ? "border-scola-primary bg-sky-50" : "border-scola-line bg-white")}>{c.front}</button>
          ))}
        </div>
        <div className="space-y-2">
          {defs.map((i) => (
            <button key={i} type="button" disabled={!onMatch} onClick={() => pickDef(i)}
              className={cn("w-full rounded-xl border px-3 py-2 text-left text-xs", matched.includes(i) ? "border-emerald-200 bg-emerald-50 text-emerald-700" : bad === i ? "border-red-300 bg-red-50" : "border-scola-line bg-white")}>{list[i].back}</button>
          ))}
        </div>
      </div>
      {matched.length >= list.length && list.length > 0 && <p className="mt-3 text-center text-sm font-medium text-emerald-600">All matched. Well done!</p>}
    </div>
  );
}

export function EmbedFrame({ url }: { url: string }) {
  if (!url) return <p className="text-sm text-slate-500">No activity selected.</p>;
  return <iframe src={url} title="Interactive activity" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
    className="h-[26rem] w-full rounded-xl border border-scola-line" />;
}

/** Native browser PDF viewer; the page is driven by the #page fragment, so the tutor controls it for everyone. */
export function PdfFrame({ url, page, onPage }: { url: string; page: number; onPage?: (p: number) => void }) {
  return (
    <div>
      {onPage && (
        <div className="mb-2 flex items-center gap-2">
          <Button type="button" variant="ghost" className="!py-1 text-xs" onClick={() => onPage(Math.max(1, page - 1))}>Previous</Button>
          <span className="text-sm">Page {page}</span>
          <Button type="button" variant="ghost" className="!py-1 text-xs" onClick={() => onPage(page + 1)}>Next</Button>
        </div>
      )}
      <iframe src={`${url}#page=${page}&toolbar=0&navpanes=0`} title="PDF" className="h-[28rem] w-full rounded-xl border border-scola-line" />
      {!onPage && <p className="mt-1 text-xs text-slate-400">Page {page} · follows your tutor</p>}
    </div>
  );
}

export function AudioPlayer({ url, title }: { url: string; title: string }) {
  return <div><p className="mb-2 text-sm font-medium">{title}</p><audio controls preload="metadata" src={url} className="w-full" /></div>;
}
