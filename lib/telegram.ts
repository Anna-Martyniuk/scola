import "server-only";
import { randomBytes } from "node:crypto";

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Deep-link code: "usr_" + 12 hex chars (Telegram allows [A-Za-z0-9_-]). Rotated after every use. */
export const newLinkCode = () => `usr_${randomBytes(6).toString("hex")}`;
export type Button = { text: string; url: string };

/** Sends an HTML message with optional inline URL buttons (Telegram only accepts https:// button URLs). */
export async function sendTelegram(chatId: number, html: string, buttons: Button[] = []): Promise<{ ok: boolean; blocked?: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, error: "TELEGRAM_BOT_TOKEN is not set" };
  const rows = buttons.filter((b) => b.url.startsWith("https://")).map((b) => [{ text: b.text, url: b.url }]);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: "HTML", disable_web_page_preview: true, ...(rows.length ? { reply_markup: { inline_keyboard: rows } } : {}) }),
    });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => ({}))) as { description?: string };
    return { ok: false, blocked: res.status === 403, error: body.description ?? `HTTP ${res.status}` }; // 403 = user blocked the bot
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network error" };
  }
}
