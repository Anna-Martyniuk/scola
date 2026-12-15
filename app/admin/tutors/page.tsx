import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/roles";
import { getUsers, type UserRow } from "@/lib/admin/queries";
import { fmtDate } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { CopyButton } from "@/components/students/CopyButton";
import { CreateAccountDialog } from "@/components/admin/CreateAccountDialog";
import { EditUserDialog } from "@/components/admin/EditUserDialog";
import { ReassignSelect } from "@/components/admin/ReassignSelect";
import { deleteUser, regenerateInvite, revokeInvite } from "./actions";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Tutors & Assignment" };

function DeleteForm({ u, warning }: { u: UserRow; warning: string }) {
  return (
    <form action={deleteUser}>
      <input type="hidden" name="id" value={u.id} />
      <details className="text-xs">
        <summary className="cursor-pointer list-none rounded-xl border border-scola-line px-3 py-1 text-slate-500 hover:text-red-700">Delete</summary>
        <div className="mt-2 max-w-[16rem] rounded-xl bg-red-50 p-2 text-red-800"><p className="mb-2">{warning}</p><SubmitButton variant="ghost" className="!py-1 text-xs text-red-700">Delete permanently</SubmitButton></div>
      </details>
    </form>
  );
}
const statusPill = (s: string) => <Pill tone={s === "archived" ? "red" : s === "paused" ? "slate" : "green"}>{s === "archived" ? "Suspended" : s === "paused" ? "Paused" : "Active"}</Pill>;

export default async function TutorsPage() {
  const { profile } = await requireRole("admin");
  const d = await getUsers();
  const base = await siteUrl();
  const activeTutors = d.tutors.filter((t) => t.status !== "archived").map((t) => ({ id: t.id, name: t.full_name || t.email }));
  const nameOf = new Map([...d.tutors].map((t) => [t.id, t.full_name || t.email]));

  return (
    <div className="max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-xl font-semibold">Tutors & assignment</h1><p className="text-sm text-slate-500">Invite-only: every account starts as a one-time activation link.</p></div>
        <CreateAccountDialog tutors={activeTutors} />
      </div>

      {d.invites.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 font-medium">Pending invitations</h2>
          <Card>
            {d.invites.map((i) => {
              const expired = Date.parse(i.expires_at) < Date.now();
              return (
                <div key={i.id} className="flex flex-wrap items-center gap-2 border-t border-scola-line py-2 text-sm first:border-t-0">
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{i.full_name} <span className="font-normal text-slate-500">· {i.email}</span></p>
                    <p className="text-xs text-slate-400">{i.role}{i.assigned_tutor_id ? ` · for ${nameOf.get(i.assigned_tutor_id) ?? "a tutor"}` : ""}</p></div>
                  <Pill tone={expired ? "red" : "amber"}>{expired ? "Expired" : `Expires ${fmtDate(i.expires_at, "UTC")}`}</Pill>
                  {!expired && <CopyButton value={`${base}/activate/${i.token}`} label="Copy link" />}
                  <form action={regenerateInvite}><input type="hidden" name="id" value={i.id} /><SubmitButton variant="ghost" className="!px-3 !py-1.5 text-xs">Regenerate</SubmitButton></form>
                  <form action={revokeInvite}><input type="hidden" name="id" value={i.id} /><SubmitButton variant="ghost" className="!px-3 !py-1.5 text-xs text-red-700">Revoke</SubmitButton></form>
                </div>
              );
            })}
          </Card>
        </section>
      )}

      <section className="mb-6">
        <h2 className="mb-2 font-medium">Tutors <span className="text-sm font-normal text-slate-400">({d.tutors.length})</span></h2>
        {d.tutors.length === 0 ? <p className="text-sm text-slate-500">No tutors yet. Create an account to invite one.</p> : (
          <div className="grid gap-3 md:grid-cols-2">
            {d.tutors.map((t) => (
              <Card key={t.id}>
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate font-medium">{t.full_name || "—"}</p><p className="truncate text-xs text-slate-500">{t.email}</p></div>{statusPill(t.status)}</div>
                <p className="mt-2 text-2xl font-semibold">{d.studentCount(t.id)}<span className="ml-1 text-sm font-normal text-slate-500">students</span></p>
                <div className="mt-3 flex flex-wrap items-start gap-2">
                  <EditUserDialog id={t.id} name={t.full_name} status={t.status} self={t.id === profile.id} />
                  <DeleteForm u={t} warning="Removes the account and login. Only possible when the tutor has no students, groups, lessons or billing history." />
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mb-6">
        <h2 className="mb-2 font-medium">Students <span className="text-sm font-normal text-slate-400">({d.students.length})</span></h2>
        {d.students.length === 0 ? <p className="text-sm text-slate-500">No students yet.</p> : (
          <Card>
            {d.students.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-2 border-t border-scola-line py-2.5 first:border-t-0">
                <div className="min-w-0 flex-1 basis-40"><p className="truncate text-sm font-medium">{s.full_name || "—"}</p><p className="truncate text-xs text-slate-500">{s.email}</p></div>
                {statusPill(s.status)}
                <div className="w-44"><ReassignSelect studentId={s.id} current={d.tutorOf.get(s.id) ?? null} tutors={activeTutors} /></div>
                <EditUserDialog id={s.id} name={s.full_name} status={s.status} self={false} />
                <DeleteForm u={s} warning="Deletes the account, login, homework, ledger and chat of this student. This cannot be undone." />
              </div>
            ))}
          </Card>
        )}
      </section>

      {d.admins.length > 0 && (
        <section>
          <h2 className="mb-2 font-medium">Administrators</h2>
          <Card>
            {d.admins.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-2 border-t border-scola-line py-2 first:border-t-0">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{a.full_name || "—"}{a.id === profile.id && <span className="ml-1 text-xs font-normal text-slate-400">(you)</span>}</p><p className="truncate text-xs text-slate-500">{a.email}</p></div>
                {statusPill(a.status)}
                <EditUserDialog id={a.id} name={a.full_name} status={a.status} self={a.id === profile.id} />
                {a.id !== profile.id && <DeleteForm u={a} warning="Removes this administrator. The last administrator can never be deleted." />}
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}
