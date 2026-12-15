"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card className="max-w-md">
      <h2 className="font-semibold">That did not work</h2>
      <p className="mt-1 text-sm text-slate-600">{error.message || "Please try again."}</p>
      <Button className="mt-3" onClick={reset}>Back</Button>
    </Card>
  );
}
