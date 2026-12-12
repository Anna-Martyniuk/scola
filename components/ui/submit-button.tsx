"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./button";

export function SubmitButton({ children, className, variant }: { children: React.ReactNode; className?: string; variant?: "primary" | "ghost" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} className={className} disabled={pending}>
      {pending ? "Saving…" : children}
    </Button>
  );
}
