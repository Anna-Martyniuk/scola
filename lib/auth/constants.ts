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

export const PUBLIC_PREFIXES = ["/login", "/setup", "/activate", "/parent"];

export type FormState = { error?: string };
