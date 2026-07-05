"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MealEntry } from "@/lib/types";

function EntryRow({
  entry,
  onDelete,
}: {
  entry: MealEntry;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const time = new Date(entry.createdAt).toLocaleTimeString("sv-SE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      className="border-b border-line"
    >
      <button
        className="flex w-full items-center gap-3 py-3 text-left"
        onClick={() => setOpen((v) => !v)}
      >
        {/* Tidsstämpel, som på ett kvitto */}
        <span className="flex h-11 w-11 shrink-0 -rotate-3 items-center justify-center rounded-full border border-ink/40 text-[10px] font-semibold tabular-nums text-ink/70">
          {time}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{entry.name}</span>
          <span className="text-[10px] uppercase tracking-widest text-muted">
            {entry.source === "photo" ? "Skannad" : "Manuell"}
          </span>
        </span>
        <span className="font-semibold tabular-nums">
          {entry.calories}
          <span className="ml-1 text-xs font-normal text-muted">kcal</span>
        </span>
        <span
          role="button"
          aria-label={`Ta bort ${entry.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onDelete(entry.id);
          }}
          className="ml-1 flex h-8 w-8 items-center justify-center text-muted transition-colors hover:text-rust"
        >
          ✕
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pb-3 pl-14 pr-2 text-sm text-ink/80">
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                {entry.portion_grams ? <span>Portion: {entry.portion_grams} g</span> : null}
                <span>Protein: {entry.protein_g ?? 0} g</span>
                <span>Kolh: {entry.carbs_g ?? 0} g</span>
                <span>Fett: {entry.fat_g ?? 0} g</span>
              </div>
              {entry.reasoning ? (
                <p className="mt-1.5 text-xs text-muted">
                  {entry.confidence ? `AI (${entry.confidence}): ` : ""}
                  {entry.reasoning}
                </p>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export function LogList({
  entries,
  onDelete,
}: {
  entries: MealEntry[];
  onDelete: (id: string) => void;
}) {
  if (entries.length === 0) {
    return (
      <p className="border-t border-line py-8 text-center text-sm text-muted">
        Inget loggat ännu. Skanna din mat eller lägg till manuellt.
      </p>
    );
  }

  return (
    <ul className="border-t border-line">
      <AnimatePresence initial={false}>
        {entries.map((entry) => (
          <EntryRow key={entry.id} entry={entry} onDelete={onDelete} />
        ))}
      </AnimatePresence>
    </ul>
  );
}
