"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { QUICK_ADD_ITEMS } from "@/lib/quickAdd";
import type { MealEntry } from "@/lib/types";
import { newId } from "@/lib/storage";

interface FormState {
  name: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

const EMPTY: FormState = { name: "", calories: "", protein: "", carbs: "", fat: "" };

export function ManualEntry({
  onSave,
  onCancel,
}: {
  onSave: (entry: MealEntry) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const valid = form.name.trim().length > 0 && Number(form.calories) > 0;

  function save() {
    if (!valid) return;
    onSave({
      id: newId(),
      name: form.name.trim(),
      calories: Math.round(Number(form.calories)),
      protein_g: form.protein ? Number(form.protein) : undefined,
      carbs_g: form.carbs ? Number(form.carbs) : undefined,
      fat_g: form.fat ? Number(form.fat) : undefined,
      source: "manual",
      createdAt: new Date().toISOString(),
    });
  }

  // Underline-stil: bara en linje under, som ett formulär man fyller i för hand
  const inputCls =
    "w-full rounded-none border-0 border-b border-line bg-transparent px-0 py-2.5 text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="frame bg-white/60 p-5"
    >
      <h2 className="text-[11px] font-bold uppercase tracking-[0.25em]">
        Lägg till manuellt
      </h2>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {QUICK_ADD_ITEMS.map((item) => (
          <button
            key={item.name}
            onClick={() =>
              setForm({
                name: item.name,
                calories: String(item.calories),
                protein: item.protein_g != null ? String(item.protein_g) : "",
                carbs: item.carbs_g != null ? String(item.carbs_g) : "",
                fat: item.fat_g != null ? String(item.fat_g) : "",
              })
            }
            className="shrink-0 rounded-[2px] border border-dashed border-ink/40 px-3 py-1.5 text-sm transition-colors hover:border-rust hover:text-rust"
          >
            {item.name} · {item.calories}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        <input
          className={inputCls}
          placeholder="Namn på maträtt"
          value={form.name}
          onChange={set("name")}
          autoFocus
        />
        <input
          className={inputCls}
          placeholder="Kalorier (kcal) *"
          inputMode="numeric"
          type="number"
          min="0"
          value={form.calories}
          onChange={set("calories")}
        />
        <div className="grid grid-cols-3 gap-4">
          <input
            className={inputCls}
            placeholder="Protein g"
            inputMode="numeric"
            type="number"
            min="0"
            value={form.protein}
            onChange={set("protein")}
          />
          <input
            className={inputCls}
            placeholder="Kolh. g"
            inputMode="numeric"
            type="number"
            min="0"
            value={form.carbs}
            onChange={set("carbs")}
          />
          <input
            className={inputCls}
            placeholder="Fett g"
            inputMode="numeric"
            type="number"
            min="0"
            value={form.fat}
            onChange={set("fat")}
          />
        </div>
      </div>

      <div className="mt-5 flex gap-2">
        <button
          onClick={onCancel}
          className="flex-1 rounded-[2px] border border-ink py-3 font-semibold transition-colors hover:bg-ink/5 active:bg-ink/10"
        >
          Avbryt
        </button>
        <button
          onClick={save}
          disabled={!valid}
          className="flex-1 rounded-[2px] bg-rust py-3 font-semibold text-paper transition-colors enabled:hover:bg-rust/90 disabled:opacity-40"
        >
          Spara
        </button>
      </div>
    </motion.div>
  );
}
