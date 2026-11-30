import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { ParseResult } from "@/src/api";
import { BarChart } from "@/src/components/Charts";
import { ConfirmSheet } from "@/src/components/ConfirmSheet";
import { Icon } from "@/src/components/Icon";
import { useToast } from "@/src/components/Toast";
import { BudgetAlert, Button, Card, EmptyState, ProgressBar, SectionTitle, TransactionRow } from "@/src/components/ui";
import { VoiceCard, type Phase } from "@/src/components/VoiceCard";
import { formatINR } from "@/src/format";
import { usesNativeTabs } from "@/src/navigation";
import type { Draft } from "@/src/parser";
import { byCategory, last7Days, monthExpenses, summary } from "@/src/stats";
import { useStore } from "@/src/store";
import { makeStyles, useTheme } from "@/src/theme";

export default function Home() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { expenses, settings, addMany, hasSample, loadSample, removeSample } = useStore();
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<(ParseResult & { transcript: string }) | null>(null);

  const sm = summary(expenses, settings.budget);
  const cats = byCategory(monthExpenses(expenses)).slice(0, 4);
  const recent = [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 5);
  const now = new Date();
  const monthName = now.toLocaleString("en-IN", { month: "long", year: "numeric" });

  const onResult = useCallback((r: ParseResult & { transcript: string }) => setResult(r), []);
  const onSave = (rows: Draft[]) => {
    addMany(rows.map((r) => ({ amount: r.amount as number, description: r.description, category: r.category, date: r.date, source: "voice" as const })));
    setResult(null);
    setPhase("idle");
    toast("Expense added successfully!");
  };

  const stats = [
    { k: "stat-month-total", label: "This month", value: formatINR(sm.monthTotal), icon: "calendar" },
    { k: "stat-today-total", label: "Today", value: formatINR(sm.todayTotal), icon: "sun" },
    { k: "stat-remaining", label: "Remaining", value: formatINR(sm.remaining), icon: "wallet", danger: sm.remaining < 0 },
    { k: "stat-count", label: "Transactions", value: String(sm.count), icon: "receipt" },
  ];

  return (
    <View style={s.root}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <View style={s.logo}>
          <Icon name="wallet" size={20} color={colors.onBrandPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.brand}>SpendWise</Text>
          <Text style={s.month}>{monthName}</Text>
        </View>
        <Pressable testID="add-expense-button" onPress={() => router.push("/expense")} style={s.hBtn}>
          <Icon name="plus" size={20} color={colors.onSurface} />
        </Pressable>
        <Pressable testID="settings-button" onPress={() => router.push("/settings")} style={s.hBtn}>
          <Icon name="settings" size={20} color={colors.onSurface} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: (usesNativeTabs ? insets.bottom : 0) + 24 }]} keyboardShouldPersistTaps="handled">
        <Animated.View entering={FadeInDown.duration(350)}>
          <VoiceCard onResult={onResult} phase={phase} setPhase={setPhase} />
        </Animated.View>

        <BudgetAlert pct={sm.pct} testID="home-budget-alert" />

        <Animated.View entering={FadeInDown.delay(80).duration(350)} style={s.grid}>
          {stats.map((st) => (
            <View key={st.k} style={s.stat}>
              <View style={s.statTop}>
                <Icon name={st.icon} size={16} color={colors.brandPrimary} />
                <Text style={s.statLabel}>{st.label}</Text>
              </View>
              <Text testID={st.k} style={[s.statValue, st.danger && { color: colors.error }]} numberOfLines={1} adjustsFontSizeToFit>
                {st.value}
              </Text>
            </View>
          ))}
        </Animated.View>

        <Card>
          <View style={s.budgetTop}>
            <Text style={s.cardLabel}>Monthly budget</Text>
            <Text testID="home-budget-pct" style={s.cardLabel}>
              {Math.round(sm.pct)}% of {formatINR(settings.budget)}
            </Text>
          </View>
          <ProgressBar pct={sm.pct} testID="home-budget-progress" />
        </Card>

        {hasSample ? (
          <View testID="sample-data-banner" style={s.sampleBanner}>
            <Icon name="sparkles" size={16} color={colors.warning} />
            <Text style={s.sampleText}>Showing sample data for demo</Text>
            <Pressable testID="remove-sample-button" onPress={removeSample} hitSlop={8}>
              <Text style={s.sampleAction}>Remove</Text>
            </Pressable>
          </View>
        ) : null}

        <Card>
          <SectionTitle title="Last 7 days" />
          <BarChart data={last7Days(expenses)} height={110} testID="home-weekly-chart" />
        </Card>

        <Card>
          <SectionTitle title="Spending by category" action="Analytics" onAction={() => router.push("/analytics")} testID="home-see-analytics" />
          {cats.length ? (
            cats.map((c) => (
              <View key={c.key} style={s.catRow}>
                <View style={[s.dot, { backgroundColor: colors[c.color] as string }]} />
                <Text style={s.catName}>{c.key}</Text>
                <Text style={s.catVal}>{formatINR(c.value)}</Text>
                <View style={s.catBarBg}>
                  <View style={[s.catBar, { width: `${c.pct}%`, backgroundColor: colors[c.color] as string }]} />
                </View>
              </View>
            ))
          ) : (
            <Text style={s.muted}>No spending this month yet.</Text>
          )}
        </Card>

        <Card>
          <SectionTitle title="Recent transactions" action="See all" onAction={() => router.push("/transactions")} testID="home-see-all-transactions" />
          {recent.length ? (
            recent.map((e) => <TransactionRow key={e.id} e={e} onPress={() => router.push({ pathname: "/expense", params: { id: e.id } })} />)
          ) : (
            <EmptyState testID="home-empty-state" icon="mic" title="No expenses yet" body="Tap the mic and say something like “Aaj 150 ka lunch kiya”, or try the demo data.">
              <Button testID="load-sample-button" label="Load sample data" icon="sparkles" variant="secondary" onPress={loadSample} />
            </EmptyState>
          )}
        </Card>
      </ScrollView>

      <ConfirmSheet
        visible={!!result}
        transcript={result?.transcript ?? ""}
        reply={result?.reply ?? ""}
        drafts={result?.drafts ?? []}
        source={result?.source ?? "ai"}
        onClose={() => {
          setResult(null);
          setPhase("idle");
        }}
        onSave={onSave}
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingBottom: 10, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.divider },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  brand: { fontSize: 20, fontWeight: "800", color: c.onSurface, letterSpacing: -0.4 },
  month: { fontSize: 12, color: c.muted },
  hBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, gap: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stat: { flexBasis: "47%", flexGrow: 1, backgroundColor: c.surfaceSecondary, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: c.border },
  statTop: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  statLabel: { fontSize: 12, color: c.muted, fontWeight: "600" },
  statValue: { fontSize: 20, fontWeight: "800", color: c.onSurface, letterSpacing: -0.3 },
  budgetTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  cardLabel: { fontSize: 13, color: c.onSurfaceTertiary, fontWeight: "600" },
  sampleBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.warningSoft, padding: 12, borderRadius: 14 },
  sampleText: { flex: 1, color: c.warning, fontWeight: "600", fontSize: 13 },
  sampleAction: { color: c.warning, fontWeight: "800", fontSize: 13, textDecorationLine: "underline" },
  catRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginBottom: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  catName: { flex: 1, fontSize: 14, color: c.onSurface, fontWeight: "600" },
  catVal: { fontSize: 14, fontWeight: "700", color: c.onSurface },
  catBarBg: { width: "100%", height: 6, borderRadius: 3, backgroundColor: c.surfaceTertiary, marginTop: 6, overflow: "hidden" },
  catBar: { height: "100%", borderRadius: 3 },
  muted: { color: c.muted, fontSize: 14 },
}));
