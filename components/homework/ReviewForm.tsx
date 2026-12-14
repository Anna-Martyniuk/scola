"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { fieldCls } from "@/components/ui/dialog";
import { gradeSubmission } from "@/app/tutor/homework/actions";
import type { ActionState } from "@/lib/tutor/types";
import { VoiceRecorder } from "./VoiceRecorder";

export function ReviewForm({ submissionId, studentId, grade, feedback, voiceUrl, regrade }: {
  submissionId: string; studentId: string; grade: number | null; feedback: string | null; voiceUrl: string | null; regrade: boolean;
}) {
  const [s, run, pending] = useActionState<ActionState, FormData>(gradeSubmission, {});
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="submission_id" value={submissionId} />
      <label className="block text-xs font-medium text-slate-600">Grade (1–10)
        <input type="number" name="grade" min={1} max={10} step={0.5} defaultValue={grade ?? ""} required className={fieldCls + " mt-1 w-28"} />
      </label>
      <label className="block text-xs font-medium text-slate-600">Written feedback
        <textarea name="feedback" rows={4} maxLength={2000} defaultValue={feedback ?? ""} className={fieldCls + " mt-1"} />
      </label>
      <VoiceRecorder studentId={studentId} submissionId={submissionId} existingUrl={voiceUrl} />
      {s.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{s.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Sending…" : regrade ? "Update & Send Feedback" : "Approve & Send Feedback"}</Button>
    </form>
  );
}
