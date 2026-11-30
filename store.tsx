import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { CategoryKey } from "@/src/categories";
import { shiftDays } from "@/src/format";
import { storage } from "@/src/utils/storage";

export type Lang = "auto" | "hi" | "en" | "hinglish";
export const LANGS: { key: Lang; label: string }[] = [
  { key: "auto", label: "Auto Detect" },
  { key: "hi", label: "Hindi" },
  { key: "en", label: "English" },
  { key: "hinglish", label: "Hinglish" },
];

export type Expense = {
  id: string;
  amount: number;
  description: string;
  category: CategoryKey;
  date: string; // YYYY-MM-DD
  notes?: string;
  source: "voice" | "manual" | "sample";
  createdAt: number;
};

type Settings = { budget: number; language: Lang; voiceReplies: boolean };
const DEFAULT_SETTINGS: Settings = { budget: 15000, language: "auto", voiceReplies: true };
const KEY_EXPENSES = "sw_expenses";
const KEY_SETTINGS = "sw_settings";

type Store = {
  loaded: boolean;
  expenses: Expense[];
  settings: Settings;
  addMany: (items: Omit<Expense, "id" | "createdAt">[]) => void;
  update: (id: string, patch: Partial<Expense>) => void;
  remove: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  loadSample: () => void;
  removeSample: () => void;
  clearAll: () => void;
  hasSample: boolean;
};

const Ctx = createContext<Store | null>(null);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function sampleData(): Expense[] {
  const rows: [number, string, CategoryKey, number][] = [
    [150, "Lunch", "Food & Dining", 0], [50, "Coffee", "Food & Dining", 0], [500, "Petrol", "Travel & Transport", -1],
    [640, "Groceries", "Groceries", -2], [199, "Mobile Recharge", "Bills & Utilities", -3], [1200, "Shoes", "Shopping", -5],
    [350, "Movie", "Entertainment", -6], [80, "Auto", "Travel & Transport", -8], [420, "Medicines", "Health", -11],
    [900, "Books", "Education", -15], [1500, "Electricity Bill", "Bills & Utilities", -34], [2200, "Groceries", "Groceries", -40],
    [800, "Dinner", "Food & Dining", -62], [1800, "Clothes", "Shopping", -70],
  ];
  return rows.map(([amount, description, category, d], i) => ({
    id: "sample_" + i, amount, description, category, date: shiftDays(d), source: "sample", createdAt: Date.now() - i * 1000,
  }));
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    (async () => {
      const e = await storage.getItem(KEY_EXPENSES, "[]");
      const s = await storage.getItem(KEY_SETTINGS, "{}");
      try {
        setExpenses(JSON.parse(String(e ?? "[]")));
      } catch {}
      try {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(String(s ?? "{}")) });
      } catch {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded) storage.setItem(KEY_EXPENSES, JSON.stringify(expenses));
  }, [expenses, loaded]);
  useEffect(() => {
    if (loaded) storage.setItem(KEY_SETTINGS, JSON.stringify(settings));
  }, [settings, loaded]);

  const addMany = useCallback((items: Omit<Expense, "id" | "createdAt">[]) => {
    const now = Date.now();
    setExpenses((prev) => [...items.map((it, i) => ({ ...it, id: uid(), createdAt: now + i })), ...prev]);
  }, []);
  const update = useCallback((id: string, patch: Partial<Expense>) => setExpenses((p) => p.map((e) => (e.id === id ? { ...e, ...patch } : e))), []);
  const remove = useCallback((id: string) => setExpenses((p) => p.filter((e) => e.id !== id)), []);
  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const loadSample = useCallback(() => setExpenses((p) => [...p.filter((e) => e.source !== "sample"), ...sampleData()]), []);
  const removeSample = useCallback(() => setExpenses((p) => p.filter((e) => e.source !== "sample")), []);
  const clearAll = useCallback(() => {
    setExpenses([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo(
    () => ({ loaded, expenses, settings, addMany, update, remove, updateSettings, loadSample, removeSample, clearAll, hasSample: expenses.some((e) => e.source === "sample") }),
    [loaded, expenses, settings, addMany, update, remove, updateSettings, loadSample, removeSample, clearAll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside provider");
  return v;
}
