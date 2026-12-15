import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-sky-100/70", className)} />;
}

const card = "rounded-2xl border border-scola-line bg-white p-4 sm:p-5";

/** Shown instantly (inside the already-rendered shell) while the next page loads on the server. */
export function PageSkeleton({ variant }: { variant: "cards" | "list" | "stats" }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <Skeleton className="mb-2 h-7 w-48" />
      <Skeleton className="mb-5 h-4 w-72 max-w-full" />

      {variant === "cards" && (
        <>
          <div className="mb-4 flex gap-2"><Skeleton className="h-8 w-20 !rounded-full" /><Skeleton className="h-8 w-28 !rounded-full" /><Skeleton className="h-8 w-24 !rounded-full" /></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={card}>
                <div className="flex items-center gap-3"><Skeleton className="h-10 w-10 !rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></div></div>
                <Skeleton className="mt-4 h-10 w-full" />
              </div>
            ))}
          </div>
        </>
      )}

      {variant === "list" && (
        <div className="max-w-2xl space-y-3">
          <div className={card}><Skeleton className="mb-3 h-4 w-24" /><Skeleton className="mb-2 h-6 w-56" /><Skeleton className="mb-4 h-10 w-44" /><Skeleton className="h-10 w-40" /></div>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={card}><Skeleton className="mb-2 h-5 w-1/2" /><Skeleton className="h-3 w-3/4" /><Skeleton className="mt-4 h-8 w-32" /></div>
          ))}
        </div>
      )}

      {variant === "stats" && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <div key={i} className={card}><Skeleton className="mb-3 h-3 w-24" /><Skeleton className="h-8 w-20" /></div>)}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className={card}><Skeleton className="h-40 w-full" /></div>
            <div className={card}><div className="space-y-3"><Skeleton className="h-6 w-full" /><Skeleton className="h-6 w-full" /><Skeleton className="h-6 w-3/4" /></div></div>
          </div>
        </>
      )}
    </div>
  );
}
