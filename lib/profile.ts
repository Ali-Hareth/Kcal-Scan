import { calcTotals, localMealStorage, shiftDateKey, toDateKey } from "./storage";

/**
 * Profil, viktlogg och aktivitetslogg i localStorage.
 * Samma princip som MealStorage: enkla läs/skriv-funktioner per nyckel
 * som är lätta att byta mot en riktig databas senare.
 */

export type Gender = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "active" | "very_active";

export interface Profile {
  height_cm: number;
  weight_kg: number;
  age: number;
  gender: Gender;
  activity_level: ActivityLevel;
  tdee: number;
  goal_calories: number;
  onboarding_complete: boolean;
}

export interface ActivityEntry {
  steps: number;
  distance_km: number;
  active_calories_burned: number;
}

export type WeightLog = Record<string, number>; // dateKey -> kg
export type ActivityLog = Record<string, ActivityEntry>; // dateKey -> entry

const PROFILE_KEY = "kcalscan:profile";
const WEIGHT_KEY = "kcalscan:weight_log";
const ACTIVITY_KEY = "kcalscan:activity_log";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(value));
  }
}

/* ---------- TDEE (Mifflin-St Jeor) ---------- */

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  active: 1.55,
  very_active: 1.725,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Stillasittande",
  light: "Lätt aktiv",
  active: "Aktiv",
  very_active: "Mycket aktiv",
};

export function calcBMR(input: {
  weight_kg: number;
  height_cm: number;
  age: number;
  gender: Gender;
}): number {
  const base = 10 * input.weight_kg + 6.25 * input.height_cm - 5 * input.age;
  return Math.round(input.gender === "male" ? base + 5 : base - 161);
}

export function calcTDEE(input: {
  weight_kg: number;
  height_cm: number;
  age: number;
  gender: Gender;
  activity_level: ActivityLevel;
}): number {
  return Math.round(calcBMR(input) * ACTIVITY_FACTORS[input.activity_level]);
}

export function calcBMI(weight_kg: number, height_cm: number): number {
  const m = height_cm / 100;
  return weight_kg / (m * m);
}

/* ---------- Profil ---------- */

export function getProfile(): Profile | null {
  return readJson<Profile | null>(PROFILE_KEY, null);
}

export function saveProfile(profile: Profile) {
  writeJson(PROFILE_KEY, profile);
}

/* ---------- Viktlogg (en post per dag) ---------- */

export function getWeightLog(): WeightLog {
  return readJson<WeightLog>(WEIGHT_KEY, {});
}

export function logWeight(dateKey: string, weightKg: number): WeightLog {
  const log = { ...getWeightLog(), [dateKey]: weightKg };
  writeJson(WEIGHT_KEY, log);

  // Håll profilens vikt (och därmed BMI/TDEE) aktuell. Kalorimålet rörs inte
  // – det är användarens medvetna val från setup.
  const profile = getProfile();
  if (profile) {
    saveProfile({
      ...profile,
      weight_kg: weightKg,
      tdee: calcTDEE({ ...profile, weight_kg: weightKg }),
    });
  }
  return log;
}

/* ---------- Aktivitetslogg ---------- */

export function getActivityLog(): ActivityLog {
  return readJson<ActivityLog>(ACTIVITY_KEY, {});
}

export function logActivity(dateKey: string, entry: ActivityEntry): ActivityLog {
  const log = { ...getActivityLog(), [dateKey]: entry };
  writeJson(ACTIVITY_KEY, log);
  return log;
}

/* ---------- Energibalans & trend ---------- */

export interface EnergyBalance {
  /** Genomsnittlig daglig balans (intag − energiut) för dagar med loggade måltider */
  avgBalance: number;
  daysWithData: number;
}

/**
 * Rullande snitt av kaloribalansen de senaste `days` dagarna.
 * Energiut = TDEE + skannad aktivitet. Dagar utan loggade måltider hoppas
 * över så att en tom logg inte tolkas som svält.
 */
export function getEnergyBalance(profile: Profile, days = 7): EnergyBalance {
  const today = toDateKey(new Date());
  const activity = getActivityLog();
  let sum = 0;
  let n = 0;
  for (let i = 0; i < days; i++) {
    const dk = shiftDateKey(today, -i);
    const entries = localMealStorage.getEntries(dk);
    if (entries.length === 0) continue;
    const intake = calcTotals(entries).calories;
    const out = profile.tdee + (activity[dk]?.active_calories_burned ?? 0);
    sum += intake - out;
    n++;
  }
  return { avgBalance: n > 0 ? sum / n : 0, daysWithData: n };
}

export type Trend = "up" | "down" | "stable";

/** Vikttrend över de senaste `days` dagarna utifrån viktloggen. */
export function weightTrend(log: WeightLog, days = 7): Trend {
  const today = toDateKey(new Date());
  const cutoff = shiftDateKey(today, -days);
  const points = Object.entries(log)
    .filter(([dk]) => dk >= cutoff)
    .sort(([a], [b]) => a.localeCompare(b));
  if (points.length < 2) return "stable";
  const diff = points[points.length - 1][1] - points[0][1];
  if (diff > 0.3) return "up";
  if (diff < -0.3) return "down";
  return "stable";
}
