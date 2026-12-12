import type { UserRole } from "@/lib/auth/constants";

export type NavIcon = "calendar" | "users" | "library" | "video" | "review" | "home" | "chat" | "cards" | "chart" | "shield" | "layers";
export type NavItem = { href: string; label: string; icon: NavIcon };

export const NAV: Record<UserRole, NavItem[]> = {
  tutor: [
    { href: "/tutor/calendar", label: "Calendar", icon: "calendar" },
    { href: "/tutor/students", label: "Students & Groups", icon: "users" },
    { href: "/tutor/templates", label: "Templates & Library", icon: "library" },
    { href: "/tutor/lesson", label: "Live Lesson", icon: "video" },
    { href: "/tutor/homework", label: "Homework Review", icon: "review" },
  ],
  student: [
    { href: "/student/schedule", label: "My Schedule", icon: "calendar" },
    { href: "/student/materials", label: "Materials & Notes", icon: "home" },
    { href: "/student/homework", label: "Homework & Chat", icon: "chat" },
    { href: "/student/mistakes", label: "Mistake Basket", icon: "cards" },
    { href: "/student/progress", label: "Progress", icon: "chart" },
    { href: "/student/live", label: "Live Lesson", icon: "video" },
  ],
  admin: [
    { href: "/admin/overview", label: "School Overview", icon: "chart" },
    { href: "/admin/tutors", label: "Tutors & Assignment", icon: "users" },
    { href: "/admin/template-bank", label: "Shared Template Bank", icon: "layers" },
  ],
};
