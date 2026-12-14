import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { scheduleLabel } from "@/lib/tutor/validate";
import type { GroupRow } from "@/lib/tutor/library-types";

export function GroupCard({ g, dueCount }: { g: GroupRow; dueCount: number }) {
  const n = g.group_members.length;
  return (
    <Link href={`/tutor/groups/${g.id}`} className="block">
      <Card className="transition hover:border-scola-primary">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-teal-600" />
          <p className="min-w-0 flex-1 truncate font-medium">{g.name}</p>
          <ChevronRight size={16} className="text-slate-400" />
        </div>
        <p className="mt-1 text-sm text-slate-500">{scheduleLabel(g.schedule)} · {n} student{n === 1 ? "" : "s"}</p>
        <div className="mt-2 flex gap-1">
          {g.level && <Pill>{g.level}</Pill>}
          <Pill tone={dueCount ? "amber" : "green"}>{dueCount ? `${dueCount} need payment` : "All paid"}</Pill>
        </div>
      </Card>
    </Link>
  );
}
