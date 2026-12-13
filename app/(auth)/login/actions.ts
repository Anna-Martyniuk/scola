"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROLE_HOME, type FormState, type UserRole } from "@/lib/auth/constants";

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
  return { error: `${error?.message ?? "No user"} | URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL?.slice(0, 25)}` };
}
  const { data: profile } = await supabase
    .from("profiles").select("role,status").eq("id", data.user.id).maybeSingle();
  if (!profile || profile.status === "archived") {
    await supabase.auth.signOut();
    return { error: "Your account is not active. Contact your school admin." };
  }
  redirect(ROLE_HOME[profile.role as UserRole]);
}
