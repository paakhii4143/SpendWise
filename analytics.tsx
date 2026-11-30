import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BarChart, Donut } from "@/src/components/Charts";
import { Icon } from "@/src/components/Icon";
import { Button, Card, EmptyState, SectionTitle } from "@/src/components/ui";
import { formatINR } from "@/src/format";
import { usesNativeTabs } from "@/src/navigation";
import { byCategory, last7Days, monthExpenses, monthlyTrend, sum } from "@/src/stats";
import { useStore } from "@/src/store";
import { makeStyles, useTheme } from "@/src/theme";

export default function Analytics() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { expenses, loadSample } = useStore();
  const cats = byCategory(expenses);
  const total = sum(expenses);
  const month = monthExpenses(expenses);
  const top = cats[0];
  const avg = expenses.length ? total / expenses.length : 0;

  return (
    <View style={s.root}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <Text style={s.title}>Analytics</Text>
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: (usesNativeTabs ? insets.bottom : 0) + 24 }]}>
        {!expenses.length ? (
          <Card>
            <EmptyState testID="analytics-empty-state" icon="chart-pie" title="No data to analyse yet" body="Your charts will appear here once you record expenses. Speak one on Home, or load sample data to explore.">
              <View style={{ gap: 10, alignSelf: "stretch" }}>
                <Button testID="analytics-record-button" label="Record an expense" icon="mic" onPress={() => router.push("/")} />
                <Button testID="analytics-load-sample-button" label="Load sample data" icon="sparkles" variant="secondary" onPress={loadSample} />
              </View>
            </EmptyState>
          </Card>
        ) : (
          <>
            <View style={s.grid}>
              <View style={s.kpi}>
                <Icon name="trophy" size={16} color={colors.brandPrimary} />
                <Text style={s.kpiLabel}>Top category</Text>
                <Text testID="analytics-top-category" style={s.kpiValue} numberOfLines={1}>{top?.key ?? "—"}</Text>
                <Text style={s.kpiSub}>{top ? formatINR(top.value) : ""}</Text>
              </View>
              <View style={s.kpi}>
                <Icon name="receipt" size={16} color={colors.brandPrimary} />
                <Text style={s.kpiLabel}>Transactions</Text>
                <Text testID="analytics-total-count" style={s.kpiValue}>{expenses.length}</Text>
                <Text style={s.kpiSub}>Avg {formatINR(avg)}</Text>
              </View>
              <View style={s.kpi}>
                <Icon name="calendar" size={16} color={colors.brandPrimary} />
                <Text style={s.kpiLabel}>This month</Text>
                <Text testID="analytics-month-total" style={s.kpiValue}>{formatINR(sum(month))}</Text>
                <Text style={s.kpiSub}>{month.length} entries</Text>
              </View>
              <View style={s.kpi}>
                <Icon name="trending-up" size={16} color={colors.brandPrimary} />
                <Text style={s.kpiLabel}>All time</Text>
                <Text testID="analytics-all-total" style={s.kpiValue}>{formatINR(total)}</Text>
                <Text style={s.kpiSub}>{cats.length} categories</Text>
              </View>
            </View>
            <Card testID="analytics-category-card">
              <SectionTitle title="Spending by category" />
              <View style={{ alignItems: "center", marginBottom: 16 }}>
                <Donut testID="analytics-donut" total={total} data={cats.map((c) => ({ key: c.key, value: c.value, pct: c.pct, color: colors[c.color] as string }))} />
              </View>
              {cats.map((c) => (
                <View key={c.key} style={s.legend}>
                  <View style={[s.dot, { backgroundColor: colors[c.color] as string }]} />
                  <Text style={s.legendName}>{c.key}</Text>
                  <Text style={s.legendPct}>{Math.round(c.pct)}%</Text>
                  <Text style={s.legendVal}>{formatINR(c.value)}</Text>
                </View>
              ))}
            </Card>
            <Card>
              <SectionTitle title="Daily spending · last 7 days" />
              <BarChart testID="analytics-daily-chart" data={last7Days(expenses)} />
            </Card>
            <Card>
              <SectionTitle title="Monthly trend" />
              <BarChart testID="analytics-monthly-chart" data={monthlyTrend(expenses)} />
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 26, fontWeight: "800", color: c.onSurface, letterSpacing: -0.5 },
  content: { padding: 16, gap: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  kpi: { flexBasis: "47%", flexGrow: 1, backgroundColor: c.surfaceSecondary, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: c.border, gap: 4 },
  kpiLabel: { fontSize: 12, color: c.muted, fontWeight: "600" },
  kpiValue: { fontSize: 18, fontWeight: "800", color: c.onSurface },
  kpiSub: { fontSize: 12, color: c.muted },
  legend: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.divider },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  legendName: { flex: 1, fontSize: 14, color: c.onSurface, fontWeight: "600" },
  legendPct: { fontSize: 13, color: c.muted, width: 44, textAlign: "right" },
  legendVal: { fontSize: 14, fontWeight: "700", color: c.onSurface, width: 90, textAlign: "right" },
}));
