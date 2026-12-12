"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validatePasswords } from "@/lib/auth/validate";
import { ROLE_HOME, type FormState, type UserRole } from "@/lib/auth/constants";

// Consumes a one-time invite: the user sets their own password.
// The handle_new_user trigger re-checks token + email + expiry and creates the profile.
export async function activateAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invite_by_token", { p_token: token });
  const invite = Array.isArray(data) ? data[0] : null;
  if (!invite || invite.expired) return { error: "This invitation is invalid or has expired." };
  const pwError = validatePasswords(password, confirm);
  if (pwError) return { error: pwError };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email: invite.email,
    password,
    email_confirm: true,
    user_metadata: { invite_token: token, full_name: fullName || invite.full_name },
  });
  if (error) {
    const exists = /already|registered/i.test(error.message);
    return { error: exists ? "An account with this e-mail already exists. Try signing in." : "Could not activate the account. Ask your admin for a new invite." };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({ email: invite.email, password });
  if (signInError) redirect("/login");
  redirect(ROLE_HOME[invite.role as UserRole]);
}
