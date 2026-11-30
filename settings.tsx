import { useEffect, useState } from "react";
import { Platform, Pressable, Switch, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { ConfirmDialog } from "@/src/components/ConfirmDialog";
import { Icon } from "@/src/components/Icon";
import { useToast } from "@/src/components/Toast";
import { Button, Card, Chip, ChipRow, Field, SectionTitle } from "@/src/components/ui";
import { formatINR } from "@/src/format";
import { sum } from "@/src/stats";
import { LANGS, useStore, type Expense } from "@/src/store";
import { makeStyles, useTheme } from "@/src/theme";

function buildNote(list: Expense[]): string {
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
  const lines = sorted.map((e) => `${e.date}  ${formatINR(e.amount).padEnd(10)}  ${e.description} (${e.category})${e.notes ? " – " + e.notes : ""}`);
  return `SpendWise – Expense Notes\nExported: ${new Date().toLocaleString("en-IN")}\nTotal: ${formatINR(sum(list))} · ${list.length} transactions\n\n${lines.join("\n")}\n`;
}

export default function Settings() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { expenses, settings, updateSettings, hasSample, loadSample, removeSample, clearAll } = useStore();
  const [budget, setBudget] = useState(String(settings.budget));
  const [err, setErr] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  useEffect(() => setBudget(String(settings.budget)), [settings.budget]);

  const saveBudget = () => {
    if (!(Number(budget) > 0)) return setErr("Enter a budget greater than ₹0");
    setErr("");
    updateSettings({ budget: Math.round(Number(budget)) });
    toast("Budget updated");
  };

  const exportNotes = async () => {
    if (!expenses.length) return toast("No expenses to export yet", "info");
    const text = buildNote(expenses);
    try {
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
        const a = (globalThis as any).document.createElement("a");
        a.href = url;
        a.download = "spendwise-expenses.txt";
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const file = new File(Paths.cache, "spendwise-expenses.txt");
        if (file.exists) file.delete();
        file.create();
        file.write(text);
        await Sharing.shareAsync(file.uri, { mimeType: "text/plain", dialogTitle: "Save to Notes", UTI: "public.plain-text" });
      }
      toast("Expense notes exported");
    } catch {
      toast("Couldn't export notes", "error");
    }
  };

  return (
    <View style={s.root}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <Pressable testID="settings-back-button" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={s.hBtn}>
          <Icon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={s.title}>Settings</Text>
      </View>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}>
        <Card>
          <SectionTitle title="Preferred language" />
          <ChipRow>
            {LANGS.map((l) => (
              <Chip key={l.key} testID={`settings-language-${l.key}`} label={l.label} selected={settings.language === l.key} onPress={() => updateSettings({ language: l.key })} />
            ))}
          </ChipRow>
          <View style={s.switchRow}>
            <Icon name="volume-2" size={18} color={colors.brandPrimary} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>Voice replies</Text>
              <Text style={s.rowSub}>SpendWise answers back in your language</Text>
            </View>
            <Switch testID="settings-voice-replies-switch" value={settings.voiceReplies} onValueChange={(v) => updateSettings({ voiceReplies: v })} trackColor={{ true: colors.brandPrimary, false: colors.borderStrong }} thumbColor={colors.surfaceSecondary} />
          </View>
        </Card>
        <Card>
          <SectionTitle title="Currency" />
          <View testID="settings-currency" style={s.infoRow}>
            <Text style={s.rupee}>₹</Text>
            <Text style={s.rowTitle}>Indian Rupee (INR)</Text>
            <Text style={s.rowSub}>Default</Text>
          </View>
        </Card>
        <Card>
          <SectionTitle title="Monthly budget" />
          <Field testID="settings-budget-input" label="Budget (₹)" value={budget} onChangeText={(t) => setBudget(t.replace(/[^0-9]/g, ""))} keyboardType="number-pad" error={err} />
          <Button testID="settings-budget-save" label="Save budget" icon="check" onPress={saveBudget} />
        </Card>
        <Card>
          <SectionTitle title="Your data" />
          <View style={{ gap: 10 }}>
            <Button testID="export-notes-button" label="Export to Notes (.txt)" icon="file-text" variant="secondary" onPress={exportNotes} />
            {hasSample ? (
              <Button testID="settings-remove-sample" label="Remove sample data" icon="sparkles" variant="ghost" onPress={removeSample} />
            ) : (
              <Button testID="settings-load-sample" label="Load sample data (demo)" icon="sparkles" variant="ghost" onPress={() => { loadSample(); toast("Sample data loaded", "info"); }} />
            )}
            <Button testID="clear-all-data-button" label="Clear all data" icon="trash-2" variant="danger" onPress={() => setConfirmClear(true)} />
          </View>
          <View style={s.privacy}>
            <Icon name="shield-check" size={16} color={colors.brandPrimary} />
            <Text style={s.privacyText}>Your expenses are stored only on this device. Voice clips are processed securely to understand them and never saved.</Text>
          </View>
        </Card>
      </KeyboardAwareScrollView>
      <ConfirmDialog
        visible={confirmClear}
        testID="clear-data-dialog"
        title="Delete all data?"
        message="This permanently removes all expenses and resets your budget and preferences on this device."
        confirmLabel="Delete all"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearAll();
          setConfirmClear(false);
          toast("All data cleared", "info");
        }}
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: c.divider },
  hBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "800", color: c.onSurface },
  content: { padding: 16, gap: 16 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  rupee: { fontSize: 20, fontWeight: "800", color: c.brandPrimary, width: 24, textAlign: "center" },
  rowTitle: { flex: 1, fontSize: 15, fontWeight: "600", color: c.onSurface },
  rowSub: { fontSize: 12, color: c.muted },
  privacy: { flexDirection: "row", gap: 8, marginTop: 14, backgroundColor: c.brandTertiary, padding: 12, borderRadius: 12 },
  privacyText: { flex: 1, fontSize: 12, color: c.onBrandTertiary, lineHeight: 18 },
}));
