"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_POINTS, countPoints, type Stroke } from "@/lib/live/types";
import { cn } from "@/lib/utils";

const COLORS = ["#0EA5E9", "#0F172A", "#F59E0B", "#EF4444"];

function draw(cv: HTMLCanvasElement, strokes: Stroke[]) {
  const x = cv.getContext("2d");
  if (!x) return;
  x.clearRect(0, 0, cv.width, cv.height);
  x.lineWidth = 4; x.lineCap = "round"; x.lineJoin = "round";
  for (const s of strokes) {
    if (!s.p.length) continue;
    x.strokeStyle = s.c; x.beginPath();
    s.p.forEach(([a, b], i) => (i ? x.lineTo(a * cv.width, b * cv.height) : x.moveTo(a * cv.width, b * cv.height)));
    if (s.p.length === 1) x.lineTo(s.p[0][0] * cv.width + 0.1, s.p[0][1] * cv.height);
    x.stroke();
  }
}

/** Points are stored normalised (0..1) so every screen size shows the same drawing. */
export function Whiteboard({ strokes, editable, onStrokes }: { strokes: Stroke[]; editable: boolean; onStrokes?: (s: Stroke[]) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cur = useRef<{ stroke: Stroke; base: Stroke[] } | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [full, setFull] = useState(false);

  useEffect(() => { if (ref.current) draw(ref.current, strokes); }, [strokes]);
  const pt = (e: React.PointerEvent): [number, number] => {
    const r = ref.current!.getBoundingClientRect();
    return [+((e.clientX - r.left) / r.width).toFixed(4), +((e.clientY - r.top) / r.height).toFixed(4)];
  };
  const down = (e: React.PointerEvent) => {
    if (!editable || !onStrokes) return;
    if (countPoints(strokes) > MAX_POINTS) { setFull(true); return; }
    cur.current = { stroke: { c: color, p: [pt(e)] }, base: strokes };
    ref.current!.setPointerCapture(e.pointerId);
    onStrokes([...strokes, cur.current.stroke]);
  };
  const move = (e: React.PointerEvent) => {
    const c = cur.current;
    if (!c || !onStrokes) return;
    const p = pt(e), last = c.stroke.p[c.stroke.p.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.002) return; // thin out points
    c.stroke = { ...c.stroke, p: [...c.stroke.p, p] };
    onStrokes([...c.base, c.stroke]);
  };

  return (
    <div>
      {editable && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)} aria-label={`Colour ${c}`}
              className={cn("h-6 w-6 rounded-full border-2", color === c ? "border-slate-400" : "border-white")} style={{ background: c }} />
          ))}
          <Button type="button" variant="ghost" className="ml-auto !py-1 text-xs" onClick={() => onStrokes?.(strokes.slice(0, -1))}>Undo</Button>
          <Button type="button" variant="ghost" className="!py-1 text-xs" onClick={() => { setFull(false); onStrokes?.([]); }}>Clear</Button>
        </div>
      )}
      {full && <p className="mb-2 rounded-xl bg-amber-50 p-2 text-xs text-amber-800">The board is full. Clear it to keep drawing.</p>}
      <canvas ref={ref} width={1200} height={750} onPointerDown={down} onPointerMove={move}
        onPointerUp={() => { cur.current = null; }} onPointerCancel={() => { cur.current = null; }}
        className="w-full rounded-xl border border-scola-line bg-scola-soft" style={{ touchAction: editable ? "none" : "auto", aspectRatio: "8/5" }} />
    </div>
  );
}
