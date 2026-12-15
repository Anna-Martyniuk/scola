import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

/** Is the signed-in user's Telegram chat linked yet? Used by the bell while it waits for the user to press Start. */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser(); // validated, because this route has its own auth
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  const { data } = await supabase.from("profiles").select("telegram_chat_id").eq("id", user.id).maybeSingle();
  return NextResponse.json({ connected: data?.telegram_chat_id != null }, { headers: NO_STORE });
}
