import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CATEGORIES } from "@/src/categories";
import { ConfirmDialog } from "@/src/components/ConfirmDialog";
import { Icon } from "@/src/components/Icon";
import { useToast } from "@/src/components/Toast";
import { Chip, ChipRow, EmptyState, TransactionRow } from "@/src/components/ui";
import { formatINR, shiftDays, todayISO } from "@/src/format";
import { usesNativeTabs } from "@/src/navigation";
import { monthKey, sum } from "@/src/stats";
import { useStore, type Expense } from "@/src/store";
import { makeStyles, useTheme } from "@/src/theme";

const DATE_FILTERS = [
  { key: "all", label: "All time" },
  { key: "today", label: "Today" },
  { key: "week", label: "Last 7 days" },
  { key: "month", label: "This month" },
] as const;
type DateKey = (typeof DATE_FILTERS)[number]["key"];

export default function Transactions() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { expenses, remove } = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [dateF, setDateF] = useState<DateKey>("all");
  const [newest, setNewest] = useState(true);
  const [toDelete, setToDelete] = useState<Expense | null>(null);

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const weekStart = shiftDays(-6);
    return expenses
      .filter((e) => !ql || e.description.toLowerCase().includes(ql) || (e.notes ?? "").toLowerCase().includes(ql))
      .filter((e) => cat === "all" || e.category === cat)
      .filter((e) => dateF === "all" || (dateF === "today" ? e.date === todayISO() : dateF === "week" ? e.date >= weekStart : e.date.startsWith(monthKey())))
      .sort((a, b) => (newest ? 1 : -1) * (b.date.localeCompare(a.date) || b.createdAt - a.createdAt));
  }, [expenses, q, cat, dateF, newest]);

  const bottomChrome = usesNativeTabs ? insets.bottom : 0;

  return (
    <View style={s.root}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <Text style={s.title}>Transactions</Text>
        <View style={s.search}>
          <Icon name="search" size={18} color={colors.muted} />
          <TextInput testID="transactions-search-input" value={q} onChangeText={setQ} placeholder="Search by description" placeholderTextColor={colors.muted} style={s.searchInput} />
          {q ? (
            <Pressable testID="transactions-search-clear" onPress={() => setQ("")} hitSlop={8}>
              <Icon name="x" size={16} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <ChipRow>
          <Chip testID="filter-category-all" label="All categories" selected={cat === "all"} onPress={() => setCat("all")} />
          {CATEGORIES.map((c) => (
            <Chip key={c.key} testID={`filter-category-${c.slug}`} label={c.key} icon={c.icon} selected={cat === c.key} onPress={() => setCat(c.key)} />
          ))}
        </ChipRow>
        <ChipRow>
          {DATE_FILTERS.map((d) => (
            <Chip key={d.key} testID={`filter-date-${d.key}`} label={d.label} selected={dateF === d.key} onPress={() => setDateF(d.key)} />
          ))}
        </ChipRow>
        <View style={s.totalRow}>
          <View>
            <Text style={s.totalLabel}>{list.length} transactions</Text>
            <Text testID="filtered-total" style={s.total}>{formatINR(sum(list))}</Text>
          </View>
          <Pressable testID="sort-toggle-button" onPress={() => setNewest((v) => !v)} style={s.sortBtn}>
            <Icon name="arrow-up-down" size={16} color={colors.onBrandTertiary} />
            <Text style={s.sortText}>{newest ? "Newest" : "Oldest"}</Text>
          </Pressable>
        </View>
      </View>
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottomChrome + 96 }}
        ItemSeparatorComponent={() => <View style={s.sep} />}
        renderItem={({ item }) => <TransactionRow e={item} onPress={() => router.push({ pathname: "/expense", params: { id: item.id } })} onDelete={() => setToDelete(item)} />}
        ListEmptyComponent={
          <EmptyState testID="transactions-empty-state" icon="receipt" title={expenses.length ? "No matches" : "No transactions yet"} body={expenses.length ? "Try a different search or filter." : "Record an expense by voice on Home or add one manually."} />
        }
      />
      <Pressable testID="transactions-add-fab" onPress={() => router.push("/expense")} style={[s.fab, { bottom: bottomChrome + 16 }]}>
        <Icon name="plus" size={26} color={colors.onBrandPrimary} />
      </Pressable>
      <ConfirmDialog
        visible={!!toDelete}
        testID="delete-transaction-dialog"
        title="Delete transaction?"
        message={toDelete ? `“${toDelete.description}” of ${formatINR(toDelete.amount)} will be permanently removed.` : ""}
        confirmLabel="Delete"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) remove(toDelete.id);
          setToDelete(null);
          toast("Transaction deleted", "info");
        }}
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: 16, paddingBottom: 8, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 26, fontWeight: "800", color: c.onSurface, letterSpacing: -0.5, marginBottom: 12 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 48, borderRadius: 14, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontSize: 15, color: c.onSurface, height: "100%" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 4 },
  totalLabel: { fontSize: 12, color: c.muted, fontWeight: "600" },
  total: { fontSize: 22, fontWeight: "800", color: c.onSurface },
  sortBtn: { flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.brandTertiary },
  sortText: { fontSize: 13, fontWeight: "700", color: c.onBrandTertiary },
  sep: { height: 1, backgroundColor: c.divider },
  fab: { position: "absolute", right: 16, width: 58, height: 58, borderRadius: 20, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center", shadowColor: c.shadow, shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
}));
