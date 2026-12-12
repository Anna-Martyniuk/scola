import { BookOpen } from "lucide-react";
import { Card } from "@/components/ui/card";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-scola-bg p-4">
      <Card className="w-full max-w-sm">
        <div className="mb-5 text-center">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-scola-primary text-white">
            <BookOpen size={22} />
          </span>
          <h1 className="text-xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {children}
      </Card>
    </main>
  );
}

export function InviteOnlyNote() {
  return (
    <p className="mt-4 rounded-xl bg-sky-50 p-2.5 text-center text-xs text-sky-700">
      Invite-only access. Ask your school admin for an account.
    </p>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{message}</p>;
}
