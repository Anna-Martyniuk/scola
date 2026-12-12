import { Card } from "@/components/ui/card";

export function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mb-4 text-sm text-slate-500">{description}</p>
      <Card className="text-sm text-slate-500">This screen is wired into the shell and guarded by role. It gets built in a later step.</Card>
    </div>
  );
}
