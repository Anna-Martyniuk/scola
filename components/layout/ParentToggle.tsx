"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tutor header toggle: on a student's page it switches to that student's parent preview and back. */
export function ParentToggle() {
  const m = usePathname().match(/^\/tutor\/students\/([0-9a-f-]{36})(?:\/(parent))?/i);
  const base = "flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs";
  if (!m) {
    return <span className={cn(base, "cursor-not-allowed border-scola-line text-slate-300")} title="Open a student to preview their parent view"><Eye size={14} /><span className="hidden sm:inline">Parent view</span></span>;
  }
  const on = m[2] === "parent";
  return (
    <Link href={on ? `/tutor/students/${m[1]}` : `/tutor/students/${m[1]}/parent`}
      className={cn(base, on ? "border-scola-primary bg-sky-50 text-scola-primary" : "border-scola-line text-slate-600 hover:bg-scola-bg")}>
      <Eye size={14} /><span className="hidden sm:inline">{on ? "Exit parent view" : "Parent view"}</span>
    </Link>
  );
}
