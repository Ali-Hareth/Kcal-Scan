"use client";

import type { WeightLog } from "@/lib/profile";

const W = 320;
const H = 150;
const PAD = { top: 14, right: 16, bottom: 22, left: 34 };

/**
 * Egen SVG-linjegraf i appens linjestil: tunn bläcklinje, datapunkter som
 * små vertikala streck, rost-accent på senaste punkten. Inga bibliotek.
 */
export function WeightChart({ log }: { log: WeightLog }) {
  const points = Object.entries(log)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-30);

  if (points.length === 0) {
    return (
      <p className="border-t border-line py-8 text-center text-sm text-muted">
        Ingen vikt loggad ännu.
      </p>
    );
  }

  const values = points.map(([, v]) => v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const lo = min - span * 0.15;
  const hi = max + span * 0.15;

  const x = (i: number) =>
    points.length === 1
      ? W / 2
      : PAD.left + (i / (points.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) =>
    PAD.top + (1 - (v - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom);

  const path = points.map(([, v], i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`).join(" ");

  const fmtDate = (dk: string) => {
    const [, m, d] = dk.split("-");
    return `${Number(d)}/${Number(m)}`;
  };

  const last = points[points.length - 1];

  return (
    <figure className="frame bg-white/60 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Viktgraf">
        {/* Horisontella hårlinjer + skalvärden */}
        {[lo + (hi - lo) * 0.25, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.75].map((v) => (
          <g key={v}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(v)}
              y2={y(v)}
              stroke="#D9D3C7"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 5}
              y={y(v) + 3}
              textAnchor="end"
              fontSize="8"
              fill="#7A7264"
            >
              {v.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Viktlinjen */}
        {points.length > 1 && (
          <path d={path} fill="none" stroke="#1C1B18" strokeWidth="1.5" />
        )}

        {/* Datapunkter som små streck, senaste i rost */}
        {points.map(([dk, v], i) => {
          const isLast = i === points.length - 1;
          return (
            <line
              key={dk}
              x1={x(i)}
              x2={x(i)}
              y1={y(v) - (isLast ? 5 : 3.5)}
              y2={y(v) + (isLast ? 5 : 3.5)}
              stroke={isLast ? "#B5502E" : "#1C1B18"}
              strokeWidth={isLast ? 3 : 1.5}
            />
          );
        })}

        {/* Senaste värdet i rost */}
        <text
          x={Math.min(x(points.length - 1), W - PAD.right - 2)}
          y={y(last[1]) - 9}
          textAnchor="end"
          fontSize="10"
          fontWeight="700"
          fill="#B5502E"
        >
          {last[1].toFixed(1)} kg
        </text>

        {/* Datum först/sist */}
        <text x={PAD.left} y={H - 6} fontSize="8" fill="#7A7264">
          {fmtDate(points[0][0])}
        </text>
        <text x={W - PAD.right} y={H - 6} textAnchor="end" fontSize="8" fill="#7A7264">
          {fmtDate(last[0])}
        </text>
      </svg>
    </figure>
  );
}
