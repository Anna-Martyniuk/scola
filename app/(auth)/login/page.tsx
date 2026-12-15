import type { Metadata } from "next";
import { AuthShell, InviteOnlyNote } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/actions/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <AuthShell title="Sign in to Scola" subtitle="Welcome back">
      {error === "session" && <p className="mb-3 rounded-xl bg-sky-50 p-3 text-xs text-sky-700">Your session has ended. Please sign in again.</p>}
      {error === "no-access" && (
        <div className="mb-3 space-y-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          <p>Your account is not active or has no access. Contact your school admin.</p>
          <form action={signOut}><Button variant="ghost" type="submit" className="w-full !py-1.5">Use a different account</Button></form>
        </div>
      )}
      <LoginForm />
      <InviteOnlyNote />
    </AuthShell>
  );
}
