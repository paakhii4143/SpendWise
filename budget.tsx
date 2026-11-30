import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useToast } from "@/src/components/Toast";
import { BudgetAlert, Button, Card, Field, ProgressBar, SectionTitle } from "@/src/components/ui";
import { formatINR } from "@/src/format";
import { usesNativeTabs } from "@/src/navigation";
import { byCategory, monthExpenses, summary } from "@/src/stats";
import { useStore } from "@/src/store";
import { makeStyles, useTheme } from "@/src/theme";

export default function Budget() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { expenses, settings, updateSettings } = useStore();
  const [value, setValue] = useState(String(settings.budget));
  const [error, setError] = useState("");
  useEffect(() => setValue(String(settings.budget)), [settings.budget]);

  const sm = summary(expenses, settings.budget);
  const cats = byCategory(monthExpenses(expenses));
  const save = () => {
    const n = Number(value);
    if (!(n > 0)) return setError("Enter a budget greater than ₹0");
    setError("");
    updateSettings({ budget: Math.round(n) });
    toast("Budget updated");
  };
  const statusColor = sm.pct >= 100 ? colors.error : sm.pct >= 80 ? colors.warning : colors.brandPrimary;

  return (
    <View style={s.root}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <Text style={s.title}>Budget</Text>
      </View>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: (usesNativeTabs ? insets.bottom : 0) + 24 }]}>
        <Card testID="budget-overview-card">
          <Text style={s.label}>Used this month</Text>
          <Text testID="budget-pct-used" style={[s.big, { color: statusColor }]}>{Math.round(sm.pct)}%</Text>
          <ProgressBar pct={sm.pct} testID="budget-progress-bar" />
          <View style={s.trio}>
            <View style={s.cell}>
              <Text style={s.cellLabel}>Budget</Text>
              <Text testID="budget-amount" style={s.cellValue}>{formatINR(settings.budget)}</Text>
            </View>
            <View style={s.cell}>
              <Text style={s.cellLabel}>Spent</Text>
              <Text testID="budget-spent" style={s.cellValue}>{formatINR(sm.monthTotal)}</Text>
            </View>
            <View style={s.cell}>
              <Text style={s.cellLabel}>Remaining</Text>
              <Text testID="budget-remaining" style={[s.cellValue, sm.remaining < 0 && { color: colors.error }]}>{formatINR(sm.remaining)}</Text>
            </View>
          </View>
        </Card>
        <BudgetAlert pct={sm.pct} testID="budget-alert" />
        <Card>
          <SectionTitle title="Set monthly limit" />
          <Field testID="budget-input" label="Monthly budget (₹)" value={value} onChangeText={(t) => setValue(t.replace(/[^0-9]/g, ""))} keyboardType="number-pad" error={error} placeholder="15000" />
          <Button testID="budget-save-button" label="Save budget" icon="check" onPress={save} />
        </Card>
        <Card>
          <SectionTitle title="Where it went this month" />
          {cats.length ? (
            cats.map((c) => (
              <View key={c.key} style={s.catRow}>
                <View style={s.catTop}>
                  <Text style={s.catName}>{c.key}</Text>
                  <Text style={s.catVal}>{formatINR(c.value)}</Text>
                </View>
                <ProgressBar pct={settings.budget ? (c.value / settings.budget) * 100 : 0} />
              </View>
            ))
          ) : (
            <Text style={s.muted}>No spending recorded this month.</Text>
          )}
        </Card>
      </KeyboardAwareScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 26, fontWeight: "800", color: c.onSurface, letterSpacing: -0.5 },
  content: { padding: 16, gap: 16 },
  label: { fontSize: 13, color: c.muted, fontWeight: "600" },
  big: { fontSize: 44, fontWeight: "800", letterSpacing: -1, marginBottom: 10 },
  trio: { flexDirection: "row", marginTop: 16, gap: 8 },
  cell: { flex: 1, backgroundColor: c.surfaceTertiary, borderRadius: 14, padding: 10 },
  cellLabel: { fontSize: 11, color: c.muted, fontWeight: "600" },
  cellValue: { fontSize: 15, fontWeight: "800", color: c.onSurface, marginTop: 2 },
  catRow: { marginBottom: 14 },
  catTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  catName: { fontSize: 14, color: c.onSurface, fontWeight: "600" },
  catVal: { fontSize: 14, color: c.onSurface, fontWeight: "700" },
  muted: { color: c.muted, fontSize: 14 },
}));
