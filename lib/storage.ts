import type { DayTotals, MealEntry } from "./types";

/**
 * Lagringslager för dagboksposter, strukturerat per datum (YYYY-MM-DD).
 * Implementationen nedan använder localStorage, men allt går via
 * MealStorage-interfacet så det är lätt att byta till en riktig
 * databas/API senare utan att röra UI-koden.
 */
export interface MealStorage {
  getEntries(dateKey: string): MealEntry[];
  addEntry(dateKey: string, entry: MealEntry): MealEntry[];
  removeEntry(dateKey: string, id: string): MealEntry[];
  updateEntry(dateKey: string, entry: MealEntry): MealEntry[];
}

const KEY_PREFIX = "kcalscan:log:";

function storageKey(dateKey: string) {
  return `${KEY_PREFIX}${dateKey}`;
}

function read(dateKey: string): MealEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(dateKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(dateKey: string, entries: MealEntry[]): MealEntry[] {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(storageKey(dateKey), JSON.stringify(entries));
  }
  return entries;
}

export const localMealStorage: MealStorage = {
  getEntries: read,
  addEntry(dateKey, entry) {
    return write(dateKey, [entry, ...read(dateKey)]);
  },
  removeEntry(dateKey, id) {
    return write(
      dateKey,
      read(dateKey).filter((e) => e.id !== id)
    );
  },
  updateEntry(dateKey, entry) {
    return write(
      dateKey,
      read(dateKey).map((e) => (e.id === entry.id ? entry : e))
    );
  },
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function formatDateKey(dateKey: string): string {
  const today = toDateKey(new Date());
  if (dateKey === today) return "Idag";
  if (dateKey === shiftDateKey(today, -1)) return "Igår";
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("sv-SE", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function calcTotals(entries: MealEntry[]): DayTotals {
  return entries.reduce<DayTotals>(
    (acc, e) => ({
      calories: acc.calories + (e.calories || 0),
      protein_g: acc.protein_g + (e.protein_g || 0),
      carbs_g: acc.carbs_g + (e.carbs_g || 0),
      fat_g: acc.fat_g + (e.fat_g || 0),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  );
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
