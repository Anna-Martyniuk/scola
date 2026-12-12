"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validatePasswords } from "@/lib/auth/validate";
import { ROLE_HOME, type FormState } from "@/lib/auth/constants";

// One-time Super-Admin bootstrap. Locked by: (1) bootstrap_open() in the DB,
// (2) ADMIN_EMAIL env, (3) the handle_new_user trigger.
export async function createSuperAdmin(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const supabase = await createClient();
  const { data: open } = await supabase.rpc("bootstrap_open");
  if (!open) return { error: "Setup is already complete." };

  const allowed = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (!allowed || email !== allowed) return { error: "This e-mail is not authorised for setup." };
  if (!fullName) return { error: "Enter your name." };
  const pwError = validatePasswords(password, confirm);
  if (pwError) return { error: pwError };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: fullName },
  });
  if (error) return { error: "Could not create the admin account. Check ADMIN_EMAIL and app_settings.bootstrap_admin_email." };

  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) redirect("/login");
  redirect(ROLE_HOME.admin);
}
