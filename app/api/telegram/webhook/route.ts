import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { esc, newLinkCode, sendTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

type Update = { message?: { text?: string; chat: { id: number; type: string } } };
const CODE = /^usr_[0-9a-f]{12}$/;

function secretOk(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return false;
  const a = Buffer.from(req.headers.get("x-telegram-bot-api-secret-token") ?? ""), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Telegram -> Scola. "/start <code>" links this chat to the profile that owns <code>; "/stop" unlinks it.
 * Register once:  curl "https://api.telegram.org/bot<TOKEN>/setWebhook" -d url=https://YOUR-DOMAIN/api/telegram/webhook -d secret_token=<TELEGRAM_WEBHOOK_SECRET>
 */
export async function POST(req: NextRequest) {
  if (!secretOk(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let update: Update;
  try { update = (await req.json()) as Update; } catch { return NextResponse.json({ ok: true }); }
  const msg = update.message;
  if (!msg?.text || msg.chat.type !== "private") return NextResponse.json({ ok: true }); // ignore groups/channels
  const chatId = msg.chat.id;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const open = site ? [{ text: "Open Scola", url: site }] : [];
  const sb = createAdminClient();

  const m = msg.text.trim().match(/^\/(start|stop)(?:@\w+)?(?:\s+(\S+))?$/i);
  if (!m) { await sendTelegram(chatId, "Hi! Open Scola → bell icon → <b>Connect Telegram Bot</b> to link this chat.", open); return NextResponse.json({ ok: true }); }

  if (m[1].toLowerCase() === "stop") {
    await sb.from("profiles").update({ telegram_chat_id: null, telegram_link_code: newLinkCode() }).eq("telegram_chat_id", chatId);
    await sendTelegram(chatId, "Notifications are switched off. You can reconnect any time from Scola.");
    return NextResponse.json({ ok: true });
  }

  const code = m[2] ?? "";
  if (!CODE.test(code)) { await sendTelegram(chatId, "Please use the <b>Connect Telegram Bot</b> button inside Scola so I know who you are.", open); return NextResponse.json({ ok: true }); }
  const { data: p } = await sb.from("profiles").select("id,full_name,status").eq("telegram_link_code", code).maybeSingle();
  if (!p || p.status === "archived") { await sendTelegram(chatId, "This link is invalid or has already been used. Please create a fresh one in Scola.", open); return NextResponse.json({ ok: true }); }

  await sb.from("profiles").update({ telegram_chat_id: null }).eq("telegram_chat_id", chatId); // one chat ↔ one account
  const { error } = await sb.from("profiles").update({ telegram_chat_id: chatId, telegram_link_code: newLinkCode() }).eq("id", p.id); // code is single-use
  await sendTelegram(chatId, error ? "Something went wrong. Please try again." : `✅ Connected as <b>${esc(p.full_name || "your account")}</b>. You will get lesson reminders, reschedule requests, homework updates and balance alerts here.`, open);
  return NextResponse.json({ ok: true });
}
