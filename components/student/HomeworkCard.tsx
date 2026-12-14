"use client";

import { useMemo, useState, useTransition } from "react";
import { Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { createClient } from "@/lib/supabase/client";
import { submitHomework } from "@/app/student/homework/actions";
import { fmtDate } from "@/lib/format";

export type HwView = {
  id: string; title: string; instructions: string; dueIso: string | null; status: "assigned" | "submitted" | "graded";
  answer: string; grade: number | null; feedback: string | null; voiceUrl: string | null; files: { name: string; url: string | null }[];
};
const MAX_MB = 10;
const OK = ["pdf", "png", "jpg", "jpeg", "webp", "doc", "docx", "txt", "mp3", "m4a", "wav", "ogg", "webm"];

export function HomeworkCard({ hw, studentId, tz }: { hw: HwView; studentId: string; tz: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [text, setText] = useState(hw.answer);
  const [picked, setPicked] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(hw.status === "assigned");
  const [pending, start] = useTransition();
  const overdue = hw.dueIso && Date.parse(hw.dueIso) < Date.now() && hw.status === "assigned";

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = [...(e.target.files ?? [])].slice(0, 4);
    const bad = list.find((f) => f.size > MAX_MB * 1024 * 1024 || !OK.includes(f.name.split(".").pop()?.toLowerCase() ?? ""));
    if (bad) { setError(`“${bad.name}” is too large (max ${MAX_MB} MB) or not a supported type.`); setPicked([]); return; }
    setError(null); setPicked(list);
  };

  const submit = () => start(async () => {
    setError(null);
    const paths: string[] = [];
    for (const f of picked) {
      const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const path = `${studentId}/${hw.id}/${crypto.randomUUID()}-${safe}`; // folder = student id (Storage RLS)
      const { error: upErr } = await supabase.storage.from("homework").upload(path, f, { contentType: f.type || undefined, upsert: false });
      if (upErr) { setError(`Could not upload “${f.name}”.`); return; }
      paths.push(path);
    }
    const res = await submitHomework({ submissionId: hw.id, answer: text, files: paths });
    if (res.error) setError(res.error); else { setEditing(false); setPicked([]); }
  });

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 font-medium">{hw.title}</p>
        <div className="flex gap-1">
          {overdue && <Pill tone="red">Overdue</Pill>}
          {hw.dueIso && hw.status === "assigned" && <Pill tone="slate">Due {fmtDate(hw.dueIso, tz)}</Pill>}
          <Pill tone={hw.status === "graded" ? "green" : hw.status === "submitted" ? "blue" : "amber"}>
            {hw.status === "graded" ? "Completed" : hw.status === "submitted" ? "In review" : "Assigned"}
          </Pill>
        </div>
      </div>
      {hw.instructions && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{hw.instructions}</p>}

      {hw.status === "graded" && (
        <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm">
          <p className="font-semibold text-emerald-700">Grade: {hw.grade}/10</p>
          {hw.feedback && <p className="mt-1 whitespace-pre-wrap text-slate-700">{hw.feedback}</p>}
          {hw.voiceUrl && <div className="mt-2"><p className="text-xs text-slate-500">Voice feedback from your tutor</p><audio controls preload="none" src={hw.voiceUrl} className="w-full" /></div>}
        </div>
      )}

      {hw.status !== "assigned" && hw.answer && !editing && <div className="mt-3 whitespace-pre-wrap rounded-xl bg-scola-soft p-3 text-sm">{hw.answer}</div>}
      {hw.status !== "assigned" && hw.files.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {hw.files.map((f) => f.url ? <a key={f.name} href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs text-sky-700"><Paperclip size={12} />{f.name}</a>
            : <span key={f.name} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">{f.name}</span>)}
        </div>
      )}

      {hw.status === "submitted" && !editing && <Button type="button" variant="ghost" className="mt-3 !py-1.5 text-xs" onClick={() => setEditing(true)}>Edit my answer</Button>}

      {hw.status !== "graded" && editing && (
        <div className="mt-3 space-y-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={10000} placeholder="Type your answer…"
            className="w-full rounded-xl border border-scola-line p-3 text-sm outline-none focus:border-scola-primary" aria-label="Your answer" />
          <label className="block text-xs text-slate-500">Attach files (up to 4, {MAX_MB} MB each: PDF, image, Word, audio)
            <input type="file" multiple onChange={onFiles} className="mt-1 block w-full text-sm" />
          </label>
          {hw.status === "submitted" && hw.files.length > 0 && picked.length === 0 && <p className="text-xs text-amber-700">Saving without new files will remove the files you attached before.</p>}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}
          <Button type="button" className="w-full" onClick={submit} disabled={pending}>{pending ? "Submitting…" : hw.status === "submitted" ? "Update submission" : "Submit homework"}</Button>
        </div>
      )}
    </Card>
  );
}
