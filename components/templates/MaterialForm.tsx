"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { createMaterial } from "@/app/tutor/templates/actions";
import { LEVELS } from "@/lib/tutor/types";
import { EMBED_HOSTS } from "@/lib/tutor/validate";

const MAX = { pdf: 25, audio: 50 } as const; // MB

function Form({ tutorId }: { tutorId: string }) {
  const [kind, setKind] = useState("pdf");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { close } = useDialog();

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    start(async () => {
      let storagePath: string | undefined;
      if (kind === "pdf" || kind === "audio") {
        const file = fd.get("file") as File | null;
        if (!file || !file.size) return setError("Choose a file to upload.");
        if (file.size > MAX[kind] * 1024 * 1024) return setError(`The file is larger than ${MAX[kind]} MB.`);
        const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
        storagePath = `${tutorId}/${crypto.randomUUID()}-${safe}`; // folder = tutor id (Storage RLS)
        const { error: upErr } = await createClient().storage.from("materials").upload(storagePath, file, { contentType: file.type || undefined, upsert: false });
        if (upErr) return setError("Upload failed. Check the file type and size.");
      }
      const res = await createMaterial({
        title: String(fd.get("title") ?? ""), kind, storagePath, url: String(fd.get("url") ?? ""),
        tags: String(fd.get("tags") ?? ""), level: String(fd.get("level") ?? ""), cards: String(fd.get("cards") ?? ""),
      });
      if (res.error) return setError(res.error);
      close();
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-xs font-medium text-slate-600">Title<input name="title" required maxLength={120} className={fieldCls + " mt-1"} /></label>
      <label className="block text-xs font-medium text-slate-600">Type
        <select value={kind} onChange={(e) => setKind(e.target.value)} className={fieldCls + " mt-1"}>
          <option value="pdf">PDF (upload)</option><option value="audio">Audio (upload)</option><option value="link">Web link</option>
          <option value="embed">Interactive embed (Wordwall / LearningApps)</option><option value="game">Flashcards (type them in)</option>
        </select>
      </label>
      {kind === "pdf" && <input name="file" type="file" accept="application/pdf,.pdf" className="block w-full text-sm" />}
      {kind === "audio" && <input name="file" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac" className="block w-full text-sm" />}
      {(kind === "link" || kind === "embed") && (
        <label className="block text-xs font-medium text-slate-600">URL
          <input name="url" placeholder={kind === "embed" ? "https://wordwall.net/…" : "https://…"} className={fieldCls + " mt-1"} />
          {kind === "embed" && <span className="mt-1 block text-slate-400">Allowed: {EMBED_HOSTS.join(", ")}</span>}
        </label>
      )}
      {kind === "game" && (
        <label className="block text-xs font-medium text-slate-600">Cards (one per line: term - definition)
          <textarea name="cards" rows={5} placeholder={"reluctant - unwilling, hesitant\nswift - happening quickly"} className={fieldCls + " mt-1"} />
        </label>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-medium text-slate-600">Tags (comma separated)<input name="tags" placeholder="grammar, past simple" className={fieldCls + " mt-1"} /></label>
        <label className="text-xs font-medium text-slate-600">Level
          <select name="level" className={fieldCls + " mt-1"}><option value="">Any</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
        </label>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Add to library"}</Button>
    </form>
  );
}

export function MaterialDialog({ tutorId }: { tutorId: string }) {
  return <Dialog label="+ Add material" title="Add material"><Form tutorId={tutorId} /></Dialog>;
}
