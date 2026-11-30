import { CATEGORIES } from "@/src/categories";
import { monthShort, shiftDays, todayISO } from "@/src/format";
import type { Expense } from "@/src/store";

const sum = (list: Expense[]) => list.reduce((a, e) => a + e.amount, 0);
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function monthExpenses(list: Expense[], key = monthKey()) {
  return list.filter((e) => e.date.startsWith(key));
}

export function summary(list: Expense[], budget: number) {
  const month = monthExpenses(list);
  const monthTotal = sum(month);
  const todayTotal = sum(list.filter((e) => e.date === todayISO()));
  const pct = budget > 0 ? (monthTotal / budget) * 100 : 0;
  return { monthTotal, todayTotal, remaining: budget - monthTotal, pct, monthCount: month.length, count: list.length };
}

export function byCategory(list: Expense[]) {
  const total = sum(list);
  return CATEGORIES.map((c) => {
    const value = sum(list.filter((e) => e.category === c.key));
    return { ...c, value, pct: total ? (value / total) * 100 : 0 };
  })
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value);
}

export function last7Days(list: Expense[]) {
  const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return Array.from({ length: 7 }, (_, i) => {
    const iso = shiftDays(i - 6);
    const d = new Date(iso + "T00:00:00");
    return { label: i === 6 ? "Today" : labels[d.getDay()], value: sum(list.filter((e) => e.date === iso)) };
  });
}

export function monthlyTrend(list: Expense[], months = 6) {
  const now = new Date();
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return { label: monthShort(d.getMonth()), value: sum(monthExpenses(list, monthKey(d))) };
  });
}

export { sum };
