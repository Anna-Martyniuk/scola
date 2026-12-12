import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/server";
import { SetupForm } from "./SetupForm";

export const metadata: Metadata = { title: "Setup" };

export default async function SetupPage() {
  const supabase = await createClient();
  const { data: open } = await supabase.rpc("bootstrap_open"); // true only while no admin exists
  if (!open) {
    return (
      <AuthShell title="Setup complete" subtitle="Scola already has an administrator.">
        <Link href="/login" className="block text-center text-sm text-scola-primary">Go to sign in</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Welcome to Scola" subtitle="Create the Super-Admin account (one time only)">
      <SetupForm />
    </AuthShell>
  );
}
