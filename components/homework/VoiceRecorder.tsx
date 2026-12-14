"use client";

import { useMemo, useRef, useState } from "react";
import { Mic, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { AUDIO_EXT } from "@/lib/tutor/validate";

/** Record in the browser or upload a file. The path (not the file) is posted with the form as `voice_path`. */
export function VoiceRecorder({ studentId, submissionId, existingUrl }: { studentId: string; submissionId: string; existingUrl: string | null }) {
  const supabase = useMemo(() => createClient(), []);
  const [path, setPath] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "recording" | "uploading" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  async function upload(blob: Blob, ext: string) {
    if (blob.size > 10 * 1024 * 1024) { setErr("The voice note is larger than 10 MB."); setState("idle"); return; }
    setState("uploading");
    const p = `${studentId}/${submissionId}-${crypto.randomUUID()}.${ext}`; // folder = student id (Storage RLS)
    const { error } = await supabase.storage.from("voice-notes").upload(p, blob, { contentType: blob.type || undefined, upsert: false });
    if (error) { setErr("Upload failed. Please try again."); setState("idle"); return; }
    setPath(p); setPreview(URL.createObjectURL(blob)); setState("done");
  }

  async function start() {
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m));
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = r.mimeType || mime || "audio/webm";
        void upload(new Blob(chunks.current, { type }), type.includes("mp4") ? "m4a" : "webm");
      };
      r.start(); rec.current = r; setState("recording");
    } catch { setErr("Microphone access was denied."); }
  }

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!AUDIO_EXT.includes(ext)) { setErr("Use an MP3, M4A, WAV, OGG, WEBM or AAC file."); return; }
    setErr(null); void upload(f, ext);
  }

  return (
    <div className="rounded-xl border border-scola-line p-3">
      <p className="mb-2 text-xs font-medium text-slate-600">Voice feedback (optional)</p>
      <input type="hidden" name="voice_path" value={path} />
      <div className="flex flex-wrap items-center gap-2">
        {state === "recording"
          ? <Button type="button" onClick={() => rec.current?.stop()}><Square size={14} />Stop</Button>
          : <Button type="button" variant="ghost" onClick={start} disabled={state === "uploading"}><Mic size={14} />{path ? "Record again" : "Record"}</Button>}
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-scola-line px-3 py-2 text-sm text-slate-600 hover:bg-scola-bg">
          <Upload size={14} />Upload<input type="file" accept="audio/*" onChange={pick} className="sr-only" />
        </label>
        <span className="text-xs text-slate-500">{state === "recording" ? "Recording…" : state === "uploading" ? "Uploading…" : state === "done" ? "Attached ✓" : ""}</span>
      </div>
      {preview ? <audio controls src={preview} className="mt-2 w-full" /> : existingUrl && <div className="mt-2"><p className="text-xs text-slate-400">Current voice note</p><audio controls src={existingUrl} className="w-full" /></div>}
      {err && <p role="alert" className="mt-2 text-xs text-red-600">{err}</p>}
    </div>
  );
}
