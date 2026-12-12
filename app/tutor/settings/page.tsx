import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/roles";
import { getTutorSettings } from "@/lib/tutor/queries";
import { Card } from "@/components/ui/card";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Profile & settings" };

export default async function TutorSettingsPage() {
  const { profile } = await requireRole("tutor");
  const s = await getTutorSettings(profile.id);
  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold">Profile & settings</h1>
      <p className="mb-4 text-sm text-slate-500">{profile.email}</p>
      <Card><SettingsForm fullName={profile.full_name} defaultMeetingUrl={s.defaultMeetingUrl ?? ""} timezone={s.timezone} /></Card>
    </div>
  );
}
