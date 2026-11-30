import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConfirmDialog } from "@/src/components/ConfirmDialog";
import { Icon } from "@/src/components/Icon";
import { useToast } from "@/src/components/Toast";
import { Button, CategoryPicker, Chip, Field } from "@/src/components/ui";
import type { CategoryKey } from "@/src/categories";
import { formatINR, isValidISODate, shiftDays, todayISO } from "@/src/format";
import { useStore } from "@/src/store";
import { makeStyles, useTheme } from "@/src/theme";

export default function ExpenseForm() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { expenses, addMany, update, remove } = useStore();
  const existing = id ? expenses.find((e) => e.id === id) : undefined;

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CategoryKey | "">("");
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (existing) {
      setAmount(String(existing.amount));
      setDescription(existing.description);
      setCategory(existing.category);
      setDate(existing.date);
      setNotes(existing.notes ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const save = () => {
    const e: Record<string, string> = {};
    if (!(Number(amount) > 0)) e.amount = "Amount must be a positive number";
    if (!description.trim()) e.description = "Description is required";
    if (!category) e.category = "Pick a category";
    if (!isValidISODate(date)) e.date = "Use format YYYY-MM-DD";
    setErrors(e);
    if (Object.keys(e).length) return;
    const data = { amount: Number(amount), description: description.trim(), category: category as CategoryKey, date, notes: notes.trim() || undefined };
    if (existing) {
      update(existing.id, data);
      toast("Expense updated");
    } else {
      addMany([{ ...data, source: "manual" }]);
      toast("Expense added successfully!");
    }
    close();
  };

  return (
    <View style={s.root}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <Pressable testID="expense-form-close" onPress={close} style={s.hBtn}>
          <Icon name="x" size={20} color={colors.onSurface} />
        </Pressable>
        <Text style={s.title}>{existing ? "Edit expense" : "Add expense"}</Text>
        {existing ? (
          <Pressable testID="expense-form-delete" onPress={() => setConfirmDel(true)} style={s.hBtn}>
            <Icon name="trash-2" size={20} color={colors.error} />
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}>
        <Field testID="expense-amount-input" label="Amount (₹ INR) *" value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" placeholder="0" error={errors.amount} style={s.amount} />
        <Field testID="expense-description-input" label="Description *" value={description} onChangeText={setDescription} placeholder="e.g. Lunch at canteen" error={errors.description} />
        <Text style={s.label}>Category *</Text>
        <CategoryPicker value={category} onChange={setCategory} testPrefix="expense-category" />
        {errors.category ? <Text style={s.err}>{errors.category}</Text> : null}
        <View style={{ height: 8 }} />
        <Field testID="expense-date-input" label="Date *" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" error={errors.date} />
        <View style={s.quick}>
          <Chip testID="expense-date-today" label="Today" selected={date === todayISO()} onPress={() => setDate(todayISO())} />
          <Chip testID="expense-date-yesterday" label="Yesterday" selected={date === shiftDays(-1)} onPress={() => setDate(shiftDays(-1))} />
        </View>
        <Field testID="expense-notes-input" label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Anything to remember" multiline style={{ minHeight: 80, paddingTop: 12, textAlignVertical: "top" }} />
        <Button testID="expense-save-button" label={existing ? "Save changes" : "Add expense"} icon="check" onPress={save} />
      </KeyboardAwareScrollView>
      <ConfirmDialog
        visible={confirmDel}
        testID="expense-delete-dialog"
        title="Delete this expense?"
        message={existing ? `${existing.description} · ${formatINR(existing.amount)} will be removed.` : ""}
        confirmLabel="Delete"
        onCancel={() => setConfirmDel(false)}
        onConfirm={() => {
          if (existing) remove(existing.id);
          setConfirmDel(false);
          toast("Transaction deleted", "info");
          close();
        }}
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 18, fontWeight: "800", color: c.onSurface },
  hBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  content: { padding: 16 },
  amount: { fontSize: 26, fontWeight: "800", minHeight: 60 },
  label: { fontSize: 13, fontWeight: "600", color: c.onSurfaceTertiary },
  err: { color: c.error, fontSize: 12 },
  quick: { flexDirection: "row", gap: 8, marginTop: -6, marginBottom: 14 },
}));
