"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { compressImage } from "@/lib/image";
import type { ActivityEntry } from "@/lib/profile";

interface ActivityResult extends ActivityEntry {
  confidence: "low" | "medium" | "high";
  date_detected: string | null;
  note: string;
}

const CONFIDENCE_LABEL: Record<string, string> = {
  low: "Låg säkerhet",
  medium: "Medel säkerhet",
  high: "Hög säkerhet",
};

type State = "idle" | "analyzing" | "confirm";

export function ActivityScan({
  todaysActivity,
  onSave,
}: {
  todaysActivity: ActivityEntry | undefined;
  onSave: (entry: ActivityEntry) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>("idle");
  const [result, setResult] = useState<ActivityResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ steps: "", distance: "", calories: "" });

  async function analyze(file: File) {
    setError(null);
    setState("analyzing");
    try {
      const { base64, mediaType } = await compressImage(file);
      const res = await fetch("/api/analyze-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mediaType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Skanningen misslyckades. Försök igen.");
      const r = data as ActivityResult;
      setResult(r);
      setForm({
        steps: String(r.steps || ""),
        distance: String(r.distance_km || ""),
        calories: String(r.active_calories_burned || ""),
      });
      setState("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Något gick fel. Försök igen.");
      setState("idle");
    }
  }

  function save() {
    onSave({
      steps: Math.max(0, Math.round(Number(form.steps) || 0)),
      distance_km: Math.max(0, Number(form.distance) || 0),
      active_calories_burned: Math.max(0, Math.round(Number(form.calories) || 0)),
    });
    setState("idle");
    setResult(null);
  }

  const rowInput =
    "w-24 rounded-none border-0 border-b border-line bg-transparent text-right font-semibold tabular-nums outline-none focus:border-ink";

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) analyze(file);
          e.target.value = "";
        }}
      />

      <AnimatePresence mode="wait">
        {state === "idle" && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button
              onClick={() => inputRef.current?.click()}
              className="frame relative flex w-full flex-col items-center gap-1 bg-white/60 py-5 transition-colors hover:border-ink active:bg-white"
            >
              {/* Mindre hörnmarkörer, samma motiv som måltidsskannern */}
              <span className="pointer-events-none absolute left-1.5 top-1.5 h-3.5 w-3.5 border-l-2 border-t-2 border-rust" />
              <span className="pointer-events-none absolute right-1.5 top-1.5 h-3.5 w-3.5 border-r-2 border-t-2 border-rust" />
              <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3.5 w-3.5 border-b-2 border-l-2 border-rust" />
              <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3.5 w-3.5 border-b-2 border-r-2 border-rust" />
              <span className="font-display text-sm tracking-wide">SKANNA AKTIVITET</span>
              <span className="text-xs text-muted">
                Skärmdump från Hälsa-appen – steg räknas in i energibalansen
              </span>
            </button>

            {todaysActivity && (
              <p className="mt-2 border-b border-line pb-2 text-sm">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
                  Aktivitet idag:{" "}
                </span>
                {todaysActivity.steps.toLocaleString("sv-SE")} steg
                {todaysActivity.distance_km > 0 && ` · ${todaysActivity.distance_km} km`}
                {todaysActivity.active_calories_burned > 0 &&
                  ` · ${todaysActivity.active_calories_burned} kcal`}
              </p>
            )}

            {error && (
              <div className="frame mt-2 border-l-4 border-l-rust bg-white/60 p-3 text-sm">
                {error}
              </div>
            )}
          </motion.div>
        )}

        {state === "analyzing" && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="frame bg-white/60 px-4 py-6 text-center"
          >
            <motion.p
              className="text-sm font-bold uppercase tracking-[0.25em]"
              animate={{ opacity: [1, 0.35, 1] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
            >
              Läser av skärmdump …
            </motion.p>
          </motion.div>
        )}

        {state === "confirm" && result && (
          <motion.div
            key="confirm"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="frame-heavy bg-white/60 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-sm font-bold uppercase tracking-wider">Avläst aktivitet</h3>
              <span className="shrink-0 -rotate-2 rounded-[2px] border border-dashed border-ink/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/70">
                {CONFIDENCE_LABEL[result.confidence]}
              </span>
            </div>
            {result.note && <p className="mt-1 text-sm text-muted">{result.note}</p>}
            {result.date_detected && (
              <p className="mt-0.5 text-xs text-muted">
                Avläst datum: {result.date_detected} – sparas på idag.
              </p>
            )}

            <div className="mt-3 border-t-4 border-ink">
              {(
                [
                  ["Steg", "steps", ""],
                  ["Distans", "distance", "km"],
                  ["Aktiva kalorier", "calories", "kcal"],
                ] as const
              ).map(([label, key, unit]) => (
                <div
                  key={key}
                  className="flex items-baseline justify-between border-b border-line py-2 text-sm"
                >
                  <span className="font-medium">{label}</span>
                  <span className="flex items-baseline gap-1.5">
                    <input
                      className={rowInput}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                      aria-label={`${label} (justerbar)`}
                    />
                    {unit && <span className="text-xs text-muted">{unit}</span>}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  setState("idle");
                  setResult(null);
                }}
                className="flex-1 rounded-[2px] border border-ink py-2.5 font-semibold transition-colors hover:bg-ink/5"
              >
                Släng
              </button>
              <button
                onClick={save}
                className="flex-1 rounded-[2px] bg-rust py-2.5 font-semibold text-paper transition-colors hover:bg-rust/90"
              >
                Spara
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
