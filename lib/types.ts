export type MealSource = "photo" | "manual";

export interface MealEntry {
  id: string;
  name: string;
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  portion_grams?: number;
  source: MealSource;
  confidence?: "low" | "medium" | "high";
  reasoning?: string;
  createdAt: string; // ISO timestamp
}

export interface AnalyzeResult {
  food_name: string;
  estimated_portion_grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: "low" | "medium" | "high";
  short_reasoning: string;
}

export interface AnalyzeError {
  error: string;
  message: string;
}

export interface DayTotals {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}
