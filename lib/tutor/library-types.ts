import type { ScheduleSlot } from "./validate";

export type MaterialRow = {
  id: string; owner_id: string; title: string; kind: "pdf" | "audio" | "link" | "game" | "embed";
  storage_path: string | null; url: string | null; tags: string[]; level: string | null;
  config: { cards?: { front: string; back: string }[] } | null; shared_in_school_bank: boolean; created_at: string;
  signed_url?: string | null;
};
export type TemplateRow = {
  id: string; owner_id: string; title: string; level: string | null; items: string[]; prewritten_notes: string;
  default_homework: string; shared_in_school_bank: boolean;
  template_items: { position: number; material: { id: string; title: string; kind: string } | null }[];
};
export type Targets = { students: { id: string; name: string }[]; groups: { id: string; name: string }[] };
export type GroupRow = {
  id: string; name: string; level: string | null; schedule: ScheduleSlot[]; timezone: string;
  custom_meeting_url: string | null; status: "active" | "paused" | "archived"; group_members: { student_id: string }[];
};
export type MemberRow = { student_id: string; member_status: "active" | "paused" | "left" };
