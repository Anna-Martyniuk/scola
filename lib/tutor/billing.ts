import { daysUntil, fmtPlainDate } from "@/lib/format";
import type { StudentBilling } from "./types";

export type PayTone = "green" | "amber" | "red" | "blue";
export type PaymentInfo = { label: string; tone: PayTone; due: boolean };

/** One human-readable payment state for any of the three billing models. */
export function paymentInfo(b: StudentBilling, tz: string): PaymentInfo {
  if (b.billing_type === "package") {
    const low = b.package_balance <= 1;
    return { label: `${b.package_balance} of ${b.package_total} lessons left`, tone: low ? "amber" : "blue", due: low };
  }
  if (b.billing_type === "per_lesson") {
    if (b.pay_status === "paid") return { label: "Paid", tone: "green", due: false };
    if (b.pay_status === "overdue") return { label: "Overdue", tone: "red", due: true };
    return { label: "Awaiting payment", tone: "amber", due: true };
  }
  if (!b.subscription_until) return { label: "No active subscription", tone: "amber", due: true };
  const days = daysUntil(b.subscription_until, tz);
  if (days < 0) return { label: "Subscription expired", tone: "red", due: true };
  if (days <= 3) return { label: days === 0 ? "Renews today" : `Renews in ${days} day${days === 1 ? "" : "s"}`, tone: "amber", due: true };
  return { label: `Paid until ${fmtPlainDate(b.subscription_until)}`, tone: "green", due: false };
}

/** Same pricing assumptions as the mark_paid() SQL function (a subscription month = 4 x rate). */
export function owedAmount(b: StudentBilling) {
  if (b.billing_type === "package") return b.lesson_rate * b.package_total;
  if (b.billing_type === "per_lesson") return b.lesson_rate;
  return b.lesson_rate * 4;
}

export function sumByCurrency(items: { amount: number; currency: string }[]) {
  const totals = new Map<string, number>();
  for (const i of items) totals.set(i.currency, (totals.get(i.currency) ?? 0) + Number(i.amount));
  return [...totals.entries()].map(([currency, amount]) => ({ currency, amount }));
}

export const BILLING_LABEL = { package: "Package", per_lesson: "Pay-as-you-go", subscription: "Subscription" } as const;
