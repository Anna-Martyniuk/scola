import type { InputHTMLAttributes } from "react";
import { Input } from "./input";

export function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <Input {...props} />
    </label>
  );
}
