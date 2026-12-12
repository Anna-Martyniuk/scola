import "server-only";
import { createClient } from "@supabase/supabase-js";

// SERVICE-ROLE client: bypasses RLS. Only use in trusted server code
// (create users, invites, Telegram webhook, cron). Never import into client code.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
