"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { updateTutorSettings } from "./actions";
import type { ActionState } from "@/lib/tutor/types";

const ZONES = ["Europe/Kyiv", "Europe/Warsaw", "Europe/Berlin", "Europe/London", "Europe/Lisbon", "Asia/Dubai", "Asia/Almaty", "America/New_York", "America/Chicago", "America/Los_Angeles"];

export function SettingsForm({ fullName, defaultMeetingUrl, timezone }: { fullName: string; defaultMeetingUrl: string; timezone: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateTutorSettings, {});
  const zones = ZONES.includes(timezone) ? ZONES : [timezone, ...ZONES];
  return (
    <form action={action} className="space-y-3">
      <Field label="Your name" name="full_name" defaultValue={fullName} required />
      <Field label="Default meeting URL (Zoom / Google Meet / Teams)" name="default_meeting_url" defaultValue={defaultMeetingUrl} placeholder="https://meet.google.com/…" />
      <p className="-mt-1 text-xs text-slate-400">New lessons use this link unless a student or group has its own.</p>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">Timezone</span>
        <select name="timezone" defaultValue={timezone} className="w-full rounded-xl border border-scola-line bg-white px-3 py-2.5 text-sm">
          {zones.map((z) => <option key={z}>{z}</option>)}
        </select>
      </label>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{state.error}</p>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
        {state.ok && <span className="text-xs text-emerald-600">Saved ✓</span>}
      </div>
    </form>
  );
}
