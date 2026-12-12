import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/server";
import { ActivateForm } from "./ActivateForm";

export const metadata: Metadata = { title: "Activate account" };

export default async function ActivatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invite_by_token", { p_token: token });
  const invite = Array.isArray(data) ? data[0] : null;

  if (!invite || invite.expired) {
    return (
      <AuthShell title="Invitation not valid" subtitle="This link is invalid, already used or expired.">
        <p className="mb-3 text-center text-sm text-slate-600">Ask your school admin to send you a new invitation.</p>
        <Link href="/login" className="block text-center text-sm text-scola-primary">Go to sign in</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Activate your account" subtitle={`You were invited as a ${invite.role}.`}>
      <ActivateForm token={token} email={invite.email} fullName={invite.full_name ?? ""} />
    </AuthShell>
  );
}
