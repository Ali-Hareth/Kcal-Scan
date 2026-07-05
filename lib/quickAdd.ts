export interface QuickAddItem {
  name: string;
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
}

export const QUICK_ADD_ITEMS: QuickAddItem[] = [
  { name: "Äpple", calories: 80, protein_g: 0, carbs_g: 20, fat_g: 0 },
  { name: "Banan", calories: 105, protein_g: 1, carbs_g: 27, fat_g: 0 },
  { name: "Kaffe med mjölk", calories: 30, protein_g: 2, carbs_g: 2, fat_g: 1 },
  { name: "Skiva bröd", calories: 90, protein_g: 3, carbs_g: 16, fat_g: 1 },
  { name: "Ägg", calories: 75, protein_g: 6, carbs_g: 0, fat_g: 5 },
  { name: "Proteinshake", calories: 150, protein_g: 25, carbs_g: 5, fat_g: 2 },
  { name: "Yoghurt", calories: 120, protein_g: 8, carbs_g: 12, fat_g: 4 },
];
