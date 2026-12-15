"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type ChatMsg = { id: string; sender_id: string; body: string; created_at: string };

/** Realtime 1:1 chat. Reads/writes go straight to Supabase; RLS limits the thread to the two participants. */
export function ChatPanel({ studentId, tutorId, selfId, otherName, initial }: {
  studentId: string; tutorId: string; selfId: string; otherName: string; initial: ChatMsg[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [msgs, setMsgs] = useState(initial);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const add = useCallback((m: ChatMsg) => setMsgs((p) => (p.some((x) => x.id === m.id) ? p : [...p, m].sort((a, b) => a.created_at.localeCompare(b.created_at)))), []);

  useEffect(() => {
    const ch = supabase.channel(`chat:${studentId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `student_id=eq.${studentId}` }, (p) => add(p.new as ChatMsg))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [supabase, studentId, add]);
  // The page may come from the prefetch cache: merge the latest messages so none are missing.
  useEffect(() => {
    let alive = true;
    supabase.from("chat_messages").select("id,sender_id,body,created_at").eq("student_id", studentId)
      .order("created_at", { ascending: false }).limit(100)
      .then(({ data }) => { if (alive && data) (data as ChatMsg[]).forEach(add); });
    return () => { alive = false; };
  }, [supabase, studentId, add]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [msgs]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true); setErr(null);
    const { data, error } = await supabase.from("chat_messages")
      .insert({ student_id: studentId, tutor_id: tutorId, sender_id: selfId, body }).select("id,sender_id,body,created_at").single();
    setSending(false);
    if (error || !data) { setErr("Message not sent. Please try again."); return; }
    add(data as ChatMsg); setText("");
  }

  return (
    <div className="flex h-[26rem] flex-col">
      <p className="mb-2 font-medium">Chat with {otherName}</p>
      <div ref={box} className="flex-1 space-y-2 overflow-y-auto rounded-xl bg-scola-soft p-3">
        {msgs.length === 0 && <p className="text-sm text-slate-400">No messages yet. Say hello!</p>}
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex", m.sender_id === selfId && "justify-end")}>
            <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm", m.sender_id === selfId ? "bg-scola-primary text-white" : "bg-white")}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={cn("mt-0.5 text-[10px]", m.sender_id === selfId ? "text-white/70" : "text-slate-400")}>
                {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
      </div>
      {err && <p role="alert" className="mt-1 text-xs text-red-600">{err}</p>}
      <div className="mt-2 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Write a message…" aria-label="Message"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
          className="min-w-0 flex-1 rounded-xl border border-scola-line px-3 py-2 text-sm outline-none focus:border-scola-primary" />
        <Button type="button" onClick={send} disabled={sending || !text.trim()} aria-label="Send"><Send size={16} /></Button>
      </div>
    </div>
  );
}
