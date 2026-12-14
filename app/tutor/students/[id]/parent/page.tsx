import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ChevronLeft, Eye } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { getStudent360 } from "@/lib/tutor/queries";
import { getParentSummary } from "@/lib/parent";
import { fmtDate } from "@/lib/format";
import { UUID } from "@/lib/tutor/validate";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { CopyButton } from "@/components/students/CopyButton";
import { ParentSummaryView } from "@/components/parent/ParentSummaryView";
import { createParentLink, revokeParentLink } from "./actions";

export const metadata: Metadata = { title: "Parent view" };

type Link_ = { id: string; token: string; created_at: string; expires_at: string; revoked: boolean };

export default async function ParentPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requireRole("tutor");
  if (!UUID.test(id)) notFound();
  const s = await getStudent360(profile.id, id);
  if (!s || !s.student) notFound();

  const supabase = await createClient();
  const { data } = await supabase.from("parent_links").select("id,token,created_at,expires_at,revoked").eq("student_id", id).order("created_at", { ascending: false });
  const links = ((data ?? []) as Link_[]).filter((l) => !l.revoked && Date.parse(l.expires_at) > Date.now());
  const summary = links[0] ? await getParentSummary(links[0].token) : null; // the exact data parents get

  const h = await headers();
  const base = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const name = s.student.full_name || s.student.email;

  return (
    <div className="max-w-3xl">
      <Link href={`/tutor/students/${id}`} className="mb-3 inline-flex items-center gap-1 text-sm text-scola-primary"><ChevronLeft size={16} />Back to {name}</Link>
      <div className="mb-4 flex items-center gap-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-700"><Eye size={16} />Parent view preview: this is exactly what parents see. They cannot change anything.</div>

      <Card className="mb-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="font-medium">Share links</p>
          <form action={createParentLink}><input type="hidden" name="student_id" value={id} /><SubmitButton variant="ghost" className="!py-1.5 text-xs">+ New link</SubmitButton></form>
        </div>
        {links.length === 0 ? <p className="text-sm text-slate-500">No active link yet. Create one to share this report with parents.</p> : links.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center gap-2 border-t border-scola-line py-2 text-sm first:border-t-0">
            <Pill tone="green">Active</Pill>
            <span className="text-xs text-slate-500">created {fmtDate(l.created_at, profile.timezone)} · expires {fmtDate(l.expires_at, profile.timezone)}</span>
            <div className="ml-auto flex gap-2">
              <CopyButton value={`${base}/parent/${l.token}`} label="Copy link" />
              <form action={revokeParentLink}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="student_id" value={id} /><SubmitButton variant="ghost" className="text-red-700">Turn off</SubmitButton></form>
            </div>
          </div>
        ))}
      </Card>

      {summary ? <ParentSummaryView s={summary} /> : <p className="text-sm text-slate-500">Create a link to see the preview.</p>}
    </div>
  );
}
