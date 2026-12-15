"use client";

import { useEffect, useState, useTransition } from "react";
import { Bell, ExternalLink } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/students/CopyButton";
import { disconnectTelegram, updateTelegramPrefs } from "@/app/actions/telegram";
import { cn } from "@/lib/utils";

export type TgPrefs = { lesson_1h: boolean; reschedule: boolean; homework: boolean; low_balance: boolean };
const ROWS: [keyof TgPrefs, string][] = [["lesson_1h", "1 hour before a lesson"], ["reschedule", "Reschedule requests"], ["homework", "New / graded homework"], ["low_balance", "Low lesson balance"]];

export function TelegramBell({ bot, code, connected: serverConnected, prefs }: { bot: string | null; code: string | null; connected: boolean; prefs: Partial<TgPrefs> | null }) {
  const [connected, setConnected] = useState(serverConnected); // local, so linking never needs a page refresh
  useEffect(() => { setConnected(serverConnected); }, [serverConnected]);
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<TgPrefs>({ lesson_1h: true, reschedule: true, homework: true, low_balance: true, ...prefs });
  const [err, setErr] = useState<string | null>(null);
  const [, start] = useTransition();
  const link = bot && code ? `https://t.me/${bot}?start=${code}` : null;

  // While waiting for "Start" in Telegram, ask a tiny status endpoint (one indexed lookup) instead of re-rendering the page.
  useEffect(() => {
    if (!open || connected) return;
    let tries = 0;
    const t = setInterval(async () => {
      if (++tries > 100) { clearInterval(t); return; } // give up after ~5 minutes
      try {
        const r = await fetch("/api/telegram/status", { cache: "no-store" });
        if (r.ok && (await r.json()).connected) setConnected(true);
      } catch { /* offline: retry on the next tick */ }
    }, 3000);
    return () => clearInterval(t);
  }, [open, connected]);

  const toggle = (k: keyof TgPrefs) => {
    const prev = p, next = { ...p, [k]: !p[k] };
    setP(next); setErr(null);
    start(async () => { const r = await updateTelegramPrefs(next); if (r.error) { setErr(r.error); setP(prev); } });
  };

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Telegram Alerts" title="Telegram Alerts"
        className="relative flex items-center gap-1 rounded-xl border border-scola-line px-2.5 py-2 text-xs text-slate-600 hover:bg-scola-bg">
        <Bell size={14} /><span className="hidden sm:inline">Telegram Alerts</span>
        {!connected && <i className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400" />}
      </button>
      {open && (
        <Modal title="Telegram alerts" onClose={() => setOpen(false)}>
          <div className="mb-3"><Pill tone={connected ? "green" : "amber"}>{connected ? "Connected ✓" : "Not connected"}</Pill></div>
          {connected ? (
            <form action={disconnectTelegram} className="mb-4 flex items-center justify-between gap-2 text-sm text-slate-600">
              <span>Alerts are sent to your Telegram chat.</span>
              <Button type="submit" variant="ghost" className="!py-1.5 text-xs">Disconnect</Button>
            </form>
          ) : link ? (
            <div className="mb-4 space-y-2">
              <p className="text-sm text-slate-600">Press the button, then <b>Start</b> in Telegram. This window updates by itself.</p>
              <div className="flex flex-wrap gap-2">
                <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-scola-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-scola-dark"><ExternalLink size={14} />Connect Telegram Bot</a>
                <CopyButton value={link} label="Copy link" />
              </div>
              <p className="break-all text-[11px] text-slate-400">{link}</p>
            </div>
          ) : <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">The Telegram bot is not configured yet. Ask your admin.</p>}
          <div className={cn("space-y-3", !connected && "opacity-60")}>
            {ROWS.map(([k, label]) => (
              <div key={k} className="flex items-center justify-between text-sm">
                <span>{label}</span>
                <button type="button" role="switch" aria-checked={p[k]} aria-label={label} onClick={() => toggle(k)}
                  className={cn("h-6 w-11 shrink-0 rounded-full p-0.5 transition", p[k] ? "bg-scola-primary" : "bg-slate-200")}>
                  <span className={cn("block h-5 w-5 rounded-full bg-white transition", p[k] && "translate-x-5")} />
                </button>
              </div>
            ))}
          </div>
          {err && <p role="alert" className="mt-3 text-xs text-red-600">{err}</p>}
        </Modal>
      )}
    </>
  );
}
