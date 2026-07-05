"use client";

import { useEffect, useState } from "react";
import { formatDateKey } from "@/lib/storage";

export function WeightForm({
  dateKey,
  currentValue,
  onSave,
}: {
  dateKey: string;
  currentValue: number | undefined;
  onSave: (kg: number) => void;
}) {
  const [value, setValue] = useState(currentValue != null ? String(currentValue) : "");

  useEffect(() => {
    setValue(currentValue != null ? String(currentValue) : "");
  }, [currentValue, dateKey]);

  const kg = Number(value.replace(",", "."));
  const valid = kg >= 20 && kg <= 400;

  return (
    <div className="frame bg-white/60 p-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.25em]">
        Vikt · {formatDateKey(dateKey)}
      </p>
      <div className="mt-2 flex items-end gap-3">
        <label className="flex-1">
          <input
            className="w-full rounded-none border-0 border-b border-line bg-transparent px-0 py-2 font-display text-2xl leading-none text-ink outline-none transition-colors placeholder:font-sans placeholder:text-base placeholder:text-muted/70 focus:border-ink"
            type="number"
            inputMode="decimal"
            step="0.1"
            min="20"
            max="400"
            placeholder="Ange vikt i kg"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="Vikt i kilogram"
          />
        </label>
        <span className="pb-2 text-sm font-semibold">kg</span>
        <button
          onClick={() => valid && onSave(Math.round(kg * 10) / 10)}
          disabled={!valid}
          className="rounded-[2px] bg-rust px-5 py-2.5 font-semibold text-paper transition-colors enabled:hover:bg-rust/90 disabled:opacity-40"
        >
          Logga
        </button>
      </div>
      {currentValue != null && (
        <p className="mt-2 text-xs text-muted">
          En post per dag – ny loggning ersätter dagens värde.
        </p>
      )}
    </div>
  );
}
