"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/auth/AuthShell";
import type { FormState } from "@/lib/auth/constants";
import { createSuperAdmin } from "./actions";

export function SetupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createSuperAdmin, {});
  return (
    <form action={action} className="space-y-3">
      <Field label="Your name" name="full_name" autoComplete="name" required />
      <Field label="Admin email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
      <p className="text-xs text-slate-500">At least 10 characters, with a letter and a number.</p>
      <FormError message={state.error} />
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Creating…" : "Create Super-Admin"}</Button>
    </form>
  );
}
