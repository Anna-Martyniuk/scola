"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Shown when a Tutor server action or query fails (for example an RLS/trigger rejection).
export default function TutorError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card className="max-w-md">
      <h2 className="font-semibold">Something went wrong</h2>
      <p className="mt-1 text-sm text-slate-600">{error.message || "Please try again."}</p>
      <Button className="mt-3" onClick={reset}>Try again</Button>
    </Card>
  );
}
