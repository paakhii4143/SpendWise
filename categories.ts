import type { ThemeColors } from "@/src/theme";

export type CategoryKey =
  | "Food & Dining"
  | "Groceries"
  | "Travel & Transport"
  | "Shopping"
  | "Education"
  | "Bills & Utilities"
  | "Entertainment"
  | "Health"
  | "Other";

export const CATEGORIES: { key: CategoryKey; icon: string; color: keyof ThemeColors; slug: string }[] = [
  { key: "Food & Dining", icon: "utensils", color: "cat1", slug: "food" },
  { key: "Groceries", icon: "shopping-cart", color: "cat2", slug: "groceries" },
  { key: "Travel & Transport", icon: "car", color: "cat4", slug: "travel" },
  { key: "Shopping", icon: "shopping-bag", color: "cat3", slug: "shopping" },
  { key: "Education", icon: "graduation-cap", color: "cat5", slug: "education" },
  { key: "Bills & Utilities", icon: "zap", color: "cat7", slug: "bills" },
  { key: "Entertainment", icon: "clapperboard", color: "cat8", slug: "entertainment" },
  { key: "Health", icon: "heart-pulse", color: "cat6", slug: "health" },
  { key: "Other", icon: "circle-ellipsis", color: "cat9", slug: "other" },
];

export const categoryMeta = (key: string) => CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[8];
