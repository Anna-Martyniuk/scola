import type { Currency } from "@/lib/format";

export type ActionState = { error?: string; ok?: boolean; message?: string };

export type BillingType = "package" | "per_lesson" | "subscription";
export type PayStatus = "paid" | "awaiting" | "overdue";

export type StudentBilling = {
  billing_type: BillingType;
  package_total: number;
  package_balance: number;
  subscription_until: string | null;
  pay_status: PayStatus;
  lesson_rate: number;
  currency: Currency;
};

export type StudentRow = StudentBilling & {
  student_id: string;
  english_level: string;
  level_progress: number;
  custom_meeting_url: string | null;
  student: {
    full_name: string;
    email: string;
    status: "active" | "paused" | "archived";
    telegram_chat_id: number | null;
    telegram_link_code: string | null;
  } | null;
};

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const CURRENCIES = ["UAH", "USD", "EUR"] as const;
