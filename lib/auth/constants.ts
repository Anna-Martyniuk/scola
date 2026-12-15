// Safe to import from middleware, server and client code.
export type UserRole = "admin" | "tutor" | "student";

export const ROLE_HOME: Record<UserRole, string> = {
  admin: "/admin/overview",
  tutor: "/tutor/calendar",
  student: "/student/schedule",
};

// URL prefix -> role allowed to see it
export const ROLE_PREFIX: Record<string, UserRole> = {
  "/admin": "admin",
  "/tutor": "tutor",
  "/student": "student",
};

// /api/telegram and /api/cron authenticate themselves with secrets (no user session)
export const PUBLIC_PREFIXES = ["/login", "/setup", "/activate", "/parent", "/api/telegram", "/api/cron"];

export type FormState = { error?: string };
