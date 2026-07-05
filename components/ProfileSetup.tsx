"use client";

import { useMemo, useState } from "react";
import {
  ACTIVITY_LABELS,
  calcTDEE,
  saveProfile,
  type ActivityLevel,
  type Gender,
  type Profile,
} from "@/lib/profile";

const inputCls =
  "w-full rounded-none border-0 border-b border-line bg-transparent px-0 py-2.5 text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink";

export function ProfileSetup({ onComplete }: { onComplete: (profile: Profile) => void }) {
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("female");
  const [activity, setActivity] = useState<ActivityLevel>("light");
  const [goalOffset, setGoalOffset] = useState(0); // kcal relativt TDEE

  const tdee = useMemo(() => {
    const h = Number(height);
    const w = Number(weight);
    const a = Number(age);
    if (h < 100 || h > 250 || w < 30 || w > 300 || a < 10 || a > 120) return null;
    return calcTDEE({
      height_cm: h,
      weight_kg: w,
      age: a,
      gender,
      activity_level: activity,
    });
  }, [height, weight, age, gender, activity]);

  const goalCalories = tdee !== null ? tdee + goalOffset : null;

  function save() {
    if (tdee === null || goalCalories === null) return;
    const profile: Profile = {
      height_cm: Number(height),
      weight_kg: Number(weight),
      age: Number(age),
      gender,
      activity_level: activity,
      tdee,
      goal_calories: goalCalories,
      onboarding_complete: true,
    };
    saveProfile(profile);
    onComplete(profile);
  }

  const segBtn = (active: boolean) =>
    `flex-1 rounded-[2px] border py-2.5 text-sm font-semibold uppercase tracking-wide transition-colors ${
      active ? "border-ink bg-ink text-paper" : "border-line text-muted hover:border-ink"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-4">
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
            Längd cm
          </span>
          <input
            className={inputCls}
            type="number"
            inputMode="numeric"
            placeholder="175"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
            Vikt kg
          </span>
          <input
            className={inputCls}
            type="number"
            inputMode="decimal"
            placeholder="70"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
            Ålder
          </span>
          <input
            className={inputCls}
            type="number"
            inputMode="numeric"
            placeholder="30"
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
        </label>
      </div>

      <div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
          Kön (för BMR-beräkning)
        </span>
        <div className="mt-1.5 flex gap-2">
          <button className={segBtn(gender === "female")} onClick={() => setGender("female")}>
            Kvinna
          </button>
          <button className={segBtn(gender === "male")} onClick={() => setGender("male")}>
            Man
          </button>
        </div>
      </div>

      <label className="block">
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
          Aktivitetsnivå
        </span>
        <select
          className={`${inputCls} appearance-none`}
          value={activity}
          onChange={(e) => setActivity(e.target.value as ActivityLevel)}
        >
          {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => (
            <option key={level} value={level}>
              {ACTIVITY_LABELS[level]}
            </option>
          ))}
        </select>
      </label>

      {/* Beräknat behov + måljustering, som en deklarationsruta */}
      <div className="frame-heavy mt-1 bg-white/60">
        <p className="px-4 pb-1.5 pt-2.5 text-[10px] font-bold uppercase tracking-[0.25em]">
          Dagligt energibehov
        </p>
        <div className="mx-4 border-t-4 border-ink" />
        <div className="flex items-baseline justify-between px-4 py-3">
          <span className="text-sm font-medium">Bibehålla vikt (TDEE)</span>
          <span className="font-display text-2xl leading-none">
            {tdee !== null ? tdee.toLocaleString("sv-SE") : "—"}
            <span className="ml-1 font-sans text-xs font-semibold">kcal</span>
          </span>
        </div>
        <div className="mx-4 border-t border-line" />
        <div className="px-4 py-3">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">Justering av mål</span>
            <span className="font-semibold tabular-nums">
              {goalOffset > 0 ? `+${goalOffset}` : goalOffset} kcal
            </span>
          </div>
          <input
            type="range"
            min={-750}
            max={750}
            step={50}
            value={goalOffset}
            onChange={(e) => setGoalOffset(Number(e.target.value))}
            className="mt-2 w-full accent-rust"
          />
          <div className="flex justify-between text-[10px] uppercase tracking-widest text-muted">
            <span>Underskott</span>
            <span>Bibehåll</span>
            <span>Överskott</span>
          </div>
        </div>
        <div className="mx-4 border-t border-line" />
        <div className="flex items-baseline justify-between px-4 py-3">
          <span className="text-sm font-bold uppercase tracking-wider">Ditt mål</span>
          <span className="font-display text-3xl leading-none text-rust">
            {goalCalories !== null ? goalCalories.toLocaleString("sv-SE") : "—"}
            <span className="ml-1 font-sans text-xs font-semibold text-ink">kcal/dag</span>
          </span>
        </div>
      </div>

      <button
        onClick={save}
        disabled={tdee === null}
        className="rounded-[2px] bg-rust py-3.5 font-semibold text-paper transition-colors enabled:hover:bg-rust/90 disabled:opacity-40"
      >
        Spara & börja logga
      </button>
    </div>
  );
}
