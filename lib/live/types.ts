import { isAllowedEmbed } from "@/lib/tutor/validate";

export type Stroke = { c: string; p: [number, number][] };
export type Card = { front: string; back: string };
export type StageState = {
  stage: "board" | "game" | "material";
  strokes: Stroke[];
  game: { mode: "flash" | "match" | "embed" | null; title: string; cards: Card[]; url: string; idx: number; flip: boolean; order: number[]; matched: number[] };
  material: { kind: "pdf" | "audio" | null; title: string; url: string; page: number };
};
export type LiveMaterial = {
  id: string; title: string; kind: string; storage_path: string | null; url: string | null; cards: Card[]; inTemplate: boolean;
};

export const DEFAULT_STAGE: StageState = {
  stage: "board", strokes: [],
  game: { mode: null, title: "", cards: [], url: "", idx: 0, flip: false, order: [], matched: [] },
  material: { kind: null, title: "", url: "", page: 1 },
};
export const MAX_POINTS = 20000;
export const countPoints = (s: Stroke[]) => s.reduce((n, x) => n + x.p.length, 0);
export const shuffle = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

const storageHost = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/`;
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

/** The stage JSON comes from the database: never trust its shape or URLs. */
export function normalizeStage(raw: unknown): StageState {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r: any = raw && typeof raw === "object" ? raw : {};
  const stage = ["board", "game", "material"].includes(r.stage) ? r.stage : "board";
  const strokes: Stroke[] = Array.isArray(r.strokes)
    ? r.strokes.slice(0, 2000).map((s: { c?: unknown; p?: unknown }) => ({
        c: typeof s?.c === "string" && /^#[0-9a-f]{6}$/i.test(s.c) ? s.c : "#0F172A",
        p: Array.isArray(s?.p) ? (s.p as unknown[]).slice(0, 5000).filter((q): q is [number, number] => Array.isArray(q) && typeof q[0] === "number" && typeof q[1] === "number") : [],
      }))
    : [];
  const g = r.game ?? {};
  const cards: Card[] = Array.isArray(g.cards)
    ? g.cards.slice(0, 100).map((c: { front?: unknown; back?: unknown }) => ({ front: String(c?.front ?? "").slice(0, 120), back: String(c?.back ?? "").slice(0, 240) }))
    : [];
  const embed = typeof g.url === "string" && isAllowedEmbed(g.url) ? g.url : "";
  const mode = g.mode === "flash" || g.mode === "match" || g.mode === "embed" ? g.mode : null;
  const m = r.material ?? {};
  const murl = typeof m.url === "string" && m.url.startsWith(storageHost()) ? m.url : "";
  return {
    stage, strokes,
    game: {
      mode, title: String(g.title ?? "").slice(0, 120), cards, url: embed, idx: Math.max(0, num(g.idx)), flip: !!g.flip,
      order: Array.isArray(g.order) ? g.order.filter((n: unknown) => Number.isInteger(n)).slice(0, 8) : [],
      matched: Array.isArray(g.matched) ? g.matched.filter((n: unknown) => Number.isInteger(n)).slice(0, 8) : [],
    },
    material: { kind: m.kind === "pdf" || m.kind === "audio" ? m.kind : null, title: String(m.title ?? "").slice(0, 120), url: murl, page: Math.max(1, num(m.page, 1)) },
  };
}
