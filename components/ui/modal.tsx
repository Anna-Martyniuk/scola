"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

/** Controlled modal (bottom sheet on mobile). */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-slate-900/30 sm:place-items-center" onClick={onClose} role="presentation">
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-scola-line bg-white p-5 sm:max-w-lg sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-slate-500 hover:text-scola-ink"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
