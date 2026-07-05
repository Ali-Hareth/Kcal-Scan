"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { AnalyzeResult, MealEntry } from "@/lib/types";
import { newId } from "@/lib/storage";

const CONFIDENCE_LABEL: Record<string, string> = {
  low: "Låg säkerhet",
  medium: "Medel säkerhet",
  high: "Hög säkerhet",
};

export function AnalyzeResultCard({
  result,
  imagePreview,
  onSave,
  onDiscard,
}: {
  result: AnalyzeResult;
  imagePreview: string | null;
  onSave: (entry: MealEntry) => void;
  onDiscard: () => void;
}) {
  const [portionGrams, setPortionGrams] = useState(result.estimated_portion_grams);
  const [caloriesOverride, setCaloriesOverride] = useState<string | null>(null);

  // Justeras portionen skalas kalorier & makros proportionellt.
  const scale = result.estimated_portion_grams > 0 ? portionGrams / result.estimated_portion_grams : 1;
  const scaled = useMemo(
    () => ({
      calories: Math.round(result.calories * scale),
      protein_g: Math.round(result.protein_g * scale),
      carbs_g: Math.round(result.carbs_g * scale),
      fat_g: Math.round(result.fat_g * scale),
    }),
    [result, scale]
  );

  const calories = caloriesOverride !== null ? Number(caloriesOverride) || 0 : scaled.calories;

  function save() {
    onSave({
      id: newId(),
      name: result.food_name,
      calories,
      protein_g: scaled.protein_g,
      carbs_g: scaled.carbs_g,
      fat_g: scaled.fat_g,
      portion_grams: portionGrams,
      source: "photo",
      confidence: result.confidence,
      reasoning: result.short_reasoning,
      createdAt: new Date().toISOString(),
    });
  }

  const macroRows = [
    ["Protein", scaled.protein_g],
    ["Kolhydrater", scaled.carbs_g],
    ["Fett", scaled.fat_g],
  ] as const;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="frame-heavy overflow-hidden bg-white/60"
    >
      {imagePreview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imagePreview}
          alt={result.food_name}
          className="h-44 w-full border-b-2 border-ink object-cover"
        />
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold">{result.food_name}</h2>
          <span className="shrink-0 -rotate-2 rounded-[2px] border border-dashed border-ink/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/70">
            {CONFIDENCE_LABEL[result.confidence] ?? result.confidence}
          </span>
        </div>
        {result.short_reasoning && (
          <p className="mt-1 text-sm text-muted">{result.short_reasoning}</p>
        )}

        <div className="mt-5">
          <div className="flex items-baseline justify-between text-sm">
            <label className="font-medium" htmlFor="portion">
              Portion
            </label>
            <span className="font-semibold tabular-nums">{portionGrams} g</span>
          </div>
          <input
            id="portion"
            type="range"
            min={Math.max(10, Math.round(result.estimated_portion_grams * 0.25))}
            max={Math.round(result.estimated_portion_grams * 2.5) || 500}
            value={portionGrams}
            onChange={(e) => {
              setPortionGrams(Number(e.target.value));
              setCaloriesOverride(null);
            }}
            className="mt-2 w-full accent-rust"
          />
        </div>

        {/* Näringsvärden som deklarationsrader */}
        <div className="mt-4 border-t-4 border-ink">
          <div className="flex items-baseline justify-between border-b border-line py-2.5">
            <span className="text-sm font-bold uppercase tracking-wider">Kalorier</span>
            <span className="flex items-baseline gap-1.5">
              <input
                className="w-24 rounded-none border-0 border-b border-line bg-transparent text-right font-display text-3xl leading-none text-rust outline-none focus:border-rust"
                inputMode="numeric"
                value={calories}
                onChange={(e) => setCaloriesOverride(e.target.value.replace(/\D/g, ""))}
                aria-label="Kalorier (justerbar)"
              />
              <span className="text-sm font-semibold">kcal</span>
            </span>
          </div>
          {macroRows.map(([label, value]) => (
            <div
              key={label}
              className="flex items-baseline justify-between border-b border-line py-2 text-sm"
            >
              <span className="font-medium">{label}</span>
              <span className="font-semibold tabular-nums">{value} g</span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={onDiscard}
            className="flex-1 rounded-[2px] border border-ink py-3 font-semibold transition-colors hover:bg-ink/5 active:bg-ink/10"
          >
            Släng
          </button>
          <button
            onClick={save}
            className="flex-1 rounded-[2px] bg-rust py-3 font-semibold text-paper transition-colors hover:bg-rust/90"
          >
            Spara
          </button>
        </div>
      </div>
    </motion.div>
  );
}
