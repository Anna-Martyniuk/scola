"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/auth/AuthShell";
import { activateAccount, type ActivateState } from "./actions";

export function ActivateForm({ token, email, fullName }: { token: string; email: string; fullName: string }) {
  const [state, action, pending] = useActionState<ActivateState, FormData>(activateAccount, {});

  useEffect(() => {
    if (state.redirectTo) {
      window.location.assign(state.redirectTo);
    }
  }, [state.redirectTo]);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <Field label="Email" value={email} readOnly disabled />
      <Field label="Your name" name="full_name" defaultValue={fullName} autoComplete="name" required />
      <Field label="Choose a password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
      <p className="text-xs text-slate-500">At least 10 characters, with a letter and a number.</p>
      <FormError message={state.error} />
      <Button type="submit" className="w-full" disabled={pending || Boolean(state.redirectTo)}>
        {pending || state.redirectTo ? "Activating…" : "Activate account"}
      </Button>
    </form>
  );
}