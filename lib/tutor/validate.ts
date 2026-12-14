export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** ISO weekdays: 1 = Monday … 7 = Sunday. */
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type ScheduleSlot = { weekday: number; time: string; duration_min: number };

export function parseSchedule(raw: string): { value: ScheduleSlot[]; error?: string } {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any;
  try { data = JSON.parse(raw || "[]"); } catch { return { value: [], error: "Invalid schedule." }; }
  if (!Array.isArray(data) || data.length > 7) return { value: [], error: "A group can have up to 7 weekly slots." };
  const out: ScheduleSlot[] = [];
  for (const s of data) {
    const weekday = Number(s?.weekday), duration = Number(s?.duration_min), time = String(s?.time ?? "");
    if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) return { value: [], error: "Pick a weekday for every slot." };
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { value: [], error: "Enter a valid time for every slot." };
    if (!Number.isInteger(duration) || duration < 15 || duration > 240) return { value: [], error: "Duration must be 15–240 minutes." };
    out.push({ weekday, time, duration_min: duration });
  }
  return { value: out.sort((a, b) => a.weekday - b.weekday || a.time.localeCompare(b.time)) };
}

/** [{Tue 19:00},{Fri 19:00}] -> "Tue & Fri · 19:00" */
export function scheduleLabel(slots: ScheduleSlot[]) {
  if (!slots?.length) return "No fixed schedule";
  const byTime = new Map<string, string[]>();
  for (const s of slots) byTime.set(s.time, [...(byTime.get(s.time) ?? []), WEEKDAYS[s.weekday - 1]]);
  return [...byTime.entries()].map(([t, d]) => `${d.join(" & ")} · ${t}`).join(", ");
}

export function parseTags(raw: string): string[] {
  const tags = raw.split(",").map((t) => t.trim().toLowerCase()).filter((t) => t && t.length <= 24);
  return [...new Set(tags)].slice(0, 8);
}

export const MATERIAL_KINDS = ["pdf", "audio", "link", "game", "embed"] as const;
export type MaterialKind = (typeof MATERIAL_KINDS)[number];
export const TEMPLATE_ITEMS = ["pdf", "flashcards", "live_notes", "homework"] as const;

// External interactive activities that may be embedded in an iframe.
export const EMBED_HOSTS = ["wordwall.net", "learningapps.org", "miro.com", "quizlet.com"];
export const isAllowedEmbed = (url: string) => {
  try { const h = new URL(url).hostname; return EMBED_HOSTS.some((d) => h === d || h.endsWith("." + d)); } catch { return false; }
};

export function normalizeHttpUrl(raw: string): { value: string | null; error?: string } {
  const text = raw.trim();
  if (!text) return { value: null, error: "Enter a link." };
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("protocol");
    if (!url.hostname.includes(".")) throw new Error("host");
    return { value: url.toString() };
  } catch { return { value: null, error: "Enter a valid link." }; }
}

export const AUDIO_EXT = ["mp3", "m4a", "wav", "ogg", "webm", "aac"];

/** "s:<uuid>" | "g:<uuid>" -> target ids */
export function parseTarget(raw: string): { studentId?: string; groupId?: string } | null {
  const [t, id] = raw.split(":");
  if (!UUID.test(id ?? "")) return null;
  return t === "s" ? { studentId: id } : t === "g" ? { groupId: id } : null;
}
