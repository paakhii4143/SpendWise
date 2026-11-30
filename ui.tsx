import React from "react";
import { Pressable, ScrollView, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";

import { CATEGORIES, categoryMeta } from "@/src/categories";
import { Icon } from "@/src/components/Icon";
import { formatINR, prettyDate } from "@/src/format";
import type { Expense } from "@/src/store";
import { makeStyles, useTheme } from "@/src/theme";

export function Card({ children, style, testID }: { children: React.ReactNode; style?: ViewStyle; testID?: string }) {
  const s = useStyles();
  return (
    <View testID={testID} style={[s.card, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({ title, action, onAction, testID }: { title: string; action?: string; onAction?: () => void; testID?: string }) {
  const s = useStyles();
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionTitle}>{title}</Text>
      {action && onAction ? (
        <Pressable testID={testID} onPress={onAction} hitSlop={10}>
          <Text style={s.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({ label, selected, onPress, testID, icon }: { label: string; selected?: boolean; onPress: () => void; testID?: string; icon?: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [s.chip, selected && s.chipOn, pressed && { opacity: 0.8 }]}>
      {icon ? <Icon name={icon} size={14} color={selected ? colors.onBrandPrimary : colors.onSurfaceTertiary} /> : null}
      <Text style={[s.chipText, selected && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  const s = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipRow} contentContainerStyle={s.chipRowContent} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function CategoryPicker({ value, onChange, testPrefix }: { value: string; onChange: (k: any) => void; testPrefix: string }) {
  return (
    <ChipRow>
      {CATEGORIES.map((c) => (
        <Chip key={c.key} testID={`${testPrefix}-${c.slug}`} label={c.key} icon={c.icon} selected={value === c.key} onPress={() => onChange(c.key)} />
      ))}
    </ChipRow>
  );
}

type BtnProps = { label: string; onPress: () => void; variant?: "primary" | "secondary" | "danger" | "ghost"; icon?: string; testID?: string; disabled?: boolean; style?: ViewStyle };
export function Button({ label, onPress, variant = "primary", icon, testID, disabled, style }: BtnProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const fg = { primary: colors.onBrandPrimary, secondary: colors.onBrandSecondary, danger: colors.onError, ghost: colors.onSurface }[variant];
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, s[`btn_${variant}`], disabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 }, style]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} {...props} style={[s.input, error ? s.inputErr : null, props.style]} />
      {error ? <Text style={s.err}>{error}</Text> : null}
    </View>
  );
}

export function CategoryBadge({ category, size = 40 }: { category: string; size?: number }) {
  const { colors } = useTheme();
  const meta = categoryMeta(category);
  const c = colors[meta.color] as string;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: c + "1F", alignItems: "center", justifyContent: "center" }}>
      <Icon name={meta.icon} size={size * 0.45} color={c} />
    </View>
  );
}

export function TransactionRow({ e, onPress, onDelete }: { e: Expense; onPress?: () => void; onDelete?: () => void }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable testID={`transaction-row-${e.id}`} onPress={onPress} style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}>
      <CategoryBadge category={e.category} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={s.rowTitle} numberOfLines={1}>
            {e.description}
          </Text>
          {e.source === "sample" ? <Text style={s.sampleTag}>SAMPLE</Text> : null}
          {e.source === "voice" ? <Icon name="mic" size={12} color={colors.muted} /> : null}
        </View>
        <Text style={s.rowSub} numberOfLines={1}>
          {e.category} · {prettyDate(e.date)}
        </Text>
      </View>
      <Text style={s.rowAmt}>{formatINR(e.amount)}</Text>
      {onDelete ? (
        <Pressable testID={`delete-transaction-${e.id}`} onPress={onDelete} hitSlop={8} style={s.rowDel}>
          <Icon name="trash-2" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

export function EmptyState({ icon, title, body, children, testID }: { icon: string; title: string; body: string; children?: React.ReactNode; testID?: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <View testID={testID} style={s.empty}>
      <View style={s.emptyIcon}>
        <Icon name={icon} size={28} color={colors.brandPrimary} />
      </View>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyBody}>{body}</Text>
      {children}
    </View>
  );
}

export function ProgressBar({ pct, testID }: { pct: number; testID?: string }) {
  const { colors } = useTheme();
  const color = pct >= 100 ? colors.error : pct >= 80 ? colors.warning : colors.brandPrimary;
  return (
    <View testID={testID} style={{ height: 10, borderRadius: 5, backgroundColor: colors.surfaceTertiary, overflow: "hidden" }}>
      <View style={{ width: `${Math.min(100, Math.max(0, pct))}%`, height: "100%", backgroundColor: color, borderRadius: 5 }} />
    </View>
  );
}

export function BudgetAlert({ pct, testID }: { pct: number; testID?: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  if (pct < 80) return null;
  const over = pct >= 100;
  return (
    <View testID={testID} style={[s.alert, { backgroundColor: over ? colors.errorSoft : colors.warningSoft }]}>
      <Icon name="triangle-alert" size={18} color={over ? colors.error : colors.warning} />
      <Text style={[s.alertText, { color: over ? colors.error : colors.warning }]}>
        {over ? `Budget exceeded! You've used ${Math.round(pct)}% of your monthly budget.` : `Heads up: you've used ${Math.round(pct)}% of your monthly budget.`}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.surfaceSecondary, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: c.border, shadowColor: c.shadow, shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: c.onSurface, letterSpacing: -0.2 },
  sectionAction: { fontSize: 14, fontWeight: "600", color: c.brandPrimary },
  chipRow: { flexGrow: 0, height: 56 },
  chipRowContent: { gap: 8, alignItems: "center", paddingRight: 8 },
  chip: { height: 36, flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.surfaceTertiary, borderWidth: 1, borderColor: c.surfaceTertiary },
  chipOn: { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary },
  chipText: { fontSize: 13, fontWeight: "600", color: c.onSurfaceTertiary },
  chipTextOn: { color: c.onBrandPrimary },
  btn: { minHeight: 50, borderRadius: 14, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  btn_primary: { backgroundColor: c.brandPrimary },
  btn_secondary: { backgroundColor: c.brandSecondary },
  btn_danger: { backgroundColor: c.error },
  btn_ghost: { backgroundColor: c.surfaceTertiary },
  btnText: { fontSize: 15, fontWeight: "700" },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "600", color: c.onSurfaceTertiary, marginBottom: 6 },
  input: { minHeight: 50, borderRadius: 14, backgroundColor: c.surfaceTertiary, paddingHorizontal: 14, fontSize: 16, color: c.onSurface, borderWidth: 1, borderColor: c.surfaceTertiary },
  inputErr: { borderColor: c.error },
  err: { color: c.error, fontSize: 12, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  rowTitle: { fontSize: 15, fontWeight: "600", color: c.onSurface, flexShrink: 1 },
  rowSub: { fontSize: 12, color: c.muted, marginTop: 2 },
  rowAmt: { fontSize: 15, fontWeight: "700", color: c.onSurface },
  rowDel: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  sampleTag: { fontSize: 9, fontWeight: "800", color: c.warning, backgroundColor: c.warningSoft, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, overflow: "hidden" },
  empty: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: c.onSurface, marginBottom: 6 },
  emptyBody: { fontSize: 14, color: c.muted, textAlign: "center", lineHeight: 20, marginBottom: 16 },
  alert: { flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: 14 },
  alertText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
}));
