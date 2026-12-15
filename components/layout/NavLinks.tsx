"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  BarChart3, BookOpen, CalendarDays, ClipboardCheck, Home, Layers, Library, MessageSquare, RotateCcw, ShieldCheck, Users, Video,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavIcon, NavItem } from "@/lib/nav";

const ICONS: Record<NavIcon, LucideIcon> = {
  calendar: CalendarDays, users: Users, library: Library, video: Video, review: ClipboardCheck,
  home: Home, chat: MessageSquare, cards: RotateCcw, chart: BarChart3, shield: ShieldCheck, layers: Layers,
};

export function NavLinks({ items, variant, badges = {} }: { items: NavItem[]; variant: "sidebar" | "bottom"; badges?: Record<string, number> }) {
  const pathname = usePathname();
  // The clicked tab is highlighted at once; the page content follows as soon as the server responds.
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => { setPending(null); }, [pathname]);
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setPending(null), 8000); // safety net if the navigation never completes
    return () => clearTimeout(t);
  }, [pending]);

  return (
    <>
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? BookOpen;
        const active = pending ? item.href === pending : pathname === item.href || pathname.startsWith(item.href + "/");
        const n = badges[item.href] ?? 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            onClick={(e) => { if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) setPending(item.href); }}
            aria-current={active ? "page" : undefined}
            className={
              variant === "sidebar"
                ? cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    active ? "bg-sky-50 font-medium text-scola-primary" : "text-slate-600 hover:bg-scola-bg")
                : cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-center text-[10px] leading-tight",
                    active ? "text-scola-primary" : "text-slate-500")
            }
          >
            <span className="relative">
              <Icon size={variant === "sidebar" ? 18 : 20} />
              {n > 0 && variant === "bottom" && <b className="absolute -right-2 -top-1.5 rounded-full bg-scola-primary px-1 text-[9px] text-white">{n}</b>}
            </span>
            {item.label}
            {n > 0 && variant === "sidebar" && <b className="ml-auto rounded-full bg-scola-primary px-1.5 text-[10px] font-semibold text-white">{n}</b>}
          </Link>
        );
      })}
    </>
  );
}
