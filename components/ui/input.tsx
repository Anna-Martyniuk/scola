import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-xl border border-scola-line bg-white px-3 py-2.5 text-sm text-scola-ink outline-none placeholder:text-slate-400 focus:border-scola-primary focus:ring-2 focus:ring-scola-primary/20 disabled:bg-scola-soft",
        className
      )}
      {...props}
    />
  );
}
