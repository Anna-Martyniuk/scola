import { Card } from "@/components/ui/card";
import { money } from "@/lib/format";

type Totals = { currency: string; amount: number }[];

const fmt = (t: Totals) => (t.length ? t.map((x) => money(x.amount, x.currency)).join(" · ") : "—");

export function FinanceSummary({ income, pending, pendingCount }: { income: Totals; pending: Totals; pendingCount: number }) {
  return (
    <Card className="mb-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-slate-500">Received this month</p>
          <p className="text-xl font-semibold sm:text-2xl">{fmt(income)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Pending payments</p>
          <p className="text-xl font-semibold text-amber-600 sm:text-2xl">{fmt(pending)}</p>
          <p className="text-xs text-slate-400">{pendingCount} student{pendingCount === 1 ? "" : "s"}</p>
        </div>
      </div>
    </Card>
  );
}
