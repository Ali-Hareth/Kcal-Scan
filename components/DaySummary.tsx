"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import type { DayTotals } from "@/lib/types";

const MACRO_ROWS = [
  { key: "protein_g", label: "Protein" },
  { key: "carbs_g", label: "Kolhydrater" },
  { key: "fat_g", label: "Fett" },
] as const;

export function DaySummary({
  totals,
  goalCalories,
  activeCalories = 0,
}: {
  totals: DayTotals;
  goalCalories?: number;
  activeCalories?: number;
}) {
  const kcal = useMotionValue(totals.calories);
  const kcalText = useTransform(kcal, (v) => Math.round(v).toLocaleString("sv-SE"));

  useEffect(() => {
    const controls = animate(kcal, totals.calories, { duration: 0.5, ease: "easeOut" });
    return controls.stop;
  }, [totals.calories, kcal]);

  return (
    <section className="frame-heavy" aria-label="Dagens intag">
      <p className="px-4 pb-2 pt-3 text-[11px] font-bold uppercase tracking-[0.25em]">
        Dagens intag
      </p>

      <div className="mx-4 border-t-[6px] border-ink" />

      <div className="flex items-baseline justify-between px-4 py-4">
        <span className="text-sm font-bold uppercase tracking-wider">Kalorier</span>
        <span className="flex items-baseline gap-2">
          <motion.span className="font-display text-6xl leading-none text-rust">
            {kcalText}
          </motion.span>
          <span className="text-base font-semibold text-ink">kcal</span>
        </span>
      </div>

      <div className="mx-4 border-t-4 border-ink" />

      <dl className="px-4 pb-1 pt-1">
        {MACRO_ROWS.map((row, i) => (
          <div
            key={row.key}
            className={`flex items-baseline justify-between py-2 text-sm ${
              i > 0 ? "border-t border-line" : ""
            }`}
          >
            <dt className="font-medium">{row.label}</dt>
            <dd className="font-semibold tabular-nums">{Math.round(totals[row.key])} g</dd>
          </div>
        ))}
      </dl>

      {/* Energibalans mot mål – visas när profilen finns */}
      {goalCalories != null && (
        <>
          <div className="mx-4 border-t-4 border-ink" />
          <dl className="px-4 pb-1 pt-1">
            <div className="flex items-baseline justify-between py-2 text-sm">
              <dt className="font-medium">Mål</dt>
              <dd className="font-semibold tabular-nums">
                {goalCalories.toLocaleString("sv-SE")} kcal
              </dd>
            </div>
            {activeCalories > 0 && (
              <div className="flex items-baseline justify-between border-t border-line py-2 text-sm">
                <dt className="font-medium">Aktivitet (skannad)</dt>
                <dd className="font-semibold tabular-nums">{activeCalories} kcal</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-line py-2 text-sm">
              <dt className="font-medium">Balans</dt>
              <dd className="font-semibold tabular-nums">
                {(() => {
                  const balance = Math.round(
                    totals.calories - goalCalories - activeCalories
                  );
                  return `${balance > 0 ? "+" : ""}${balance.toLocaleString("sv-SE")} kcal`;
                })()}
              </dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}
