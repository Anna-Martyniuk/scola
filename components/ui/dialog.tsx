"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "./button";

const DialogCtx = createContext<{ close: () => void }>({ close: () => {} });
/** Lets a form inside <Dialog> close it after a successful save. */
export const useDialog = () => useContext(DialogCtx);

export function Dialog({ label, title, variant = "primary", className, children }: {
  label: string; title: string; variant?: "primary" | "ghost"; className?: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ close }), [close]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <Button type="button" variant={variant} className={className} onClick={() => setOpen(true)}>{label}</Button>
      {open && (
        <div className="fixed inset-0 z-40 grid place-items-end bg-slate-900/30 sm:place-items-center" onClick={close} role="presentation">
          <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-scola-line bg-white p-5 sm:max-w-lg sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">{title}</h2>
              <button onClick={close} aria-label="Close" className="text-slate-500 hover:text-scola-ink"><X size={18} /></button>
            </div>
            <DialogCtx.Provider value={value}>{children}</DialogCtx.Provider>
          </div>
        </div>
      )}
    </>
  );
}

export const fieldCls = "w-full rounded-xl border border-scola-line bg-white px-3 py-2 text-sm outline-none focus:border-scola-primary";
