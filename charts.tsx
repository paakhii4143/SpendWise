import { Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { formatINR } from "@/src/format";
import { makeStyles, useTheme } from "@/src/theme";

type Slice = { key: string; value: number; pct: number; color: string };

export function Donut({ data, total, size = 170, testID }: { data: Slice[]; total: number; size?: number; testID?: string }) {
  const { colors } = useTheme();
  const s = useStyles();
  const stroke = 22;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <View testID={testID} style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceTertiary} strokeWidth={stroke} fill="none" />
          {data.map((d) => {
            const len = (d.pct / 100) * circ;
            const el = (
              <Circle key={d.key} cx={size / 2} cy={size / 2} r={r} stroke={d.color} strokeWidth={stroke} fill="none" strokeDasharray={`${Math.max(len - 2, 0.1)} ${circ}`} strokeDashoffset={-offset} />
            );
            offset += len;
            return el;
          })}
        </G>
      </Svg>
      <View style={s.donutCenter}>
        <Text style={s.donutLabel}>Total</Text>
        <Text style={s.donutValue}>{formatINR(total)}</Text>
      </View>
    </View>
  );
}

export function BarChart({ data, height = 140, testID }: { data: { label: string; value: number }[]; height?: number; testID?: string }) {
  const s = useStyles();
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <View testID={testID} style={[s.bars, { height: height + 40 }]}>
      {data.map((d, i) => {
        const h = d.value > 0 ? Math.max(6, (d.value / max) * height) : 4;
        const last = i === data.length - 1;
        return (
          <View key={d.label + i} style={s.barCol}>
            <Text style={s.barVal} numberOfLines={1}>
              {d.value > 0 ? (d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : Math.round(d.value)) : ""}
            </Text>
            <View style={[s.bar, { height: h }, last ? s.barActive : d.value > 0 ? s.barOn : null]} />
            <Text style={[s.barLabel, last && s.barLabelActive]} numberOfLines={1}>
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  donutCenter: { position: "absolute", alignItems: "center" },
  donutLabel: { fontSize: 12, color: c.muted },
  donutValue: { fontSize: 18, fontWeight: "800", color: c.onSurface },
  bars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 6 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  bar: { width: "70%", maxWidth: 30, borderRadius: 8, backgroundColor: c.surfaceTertiary },
  barOn: { backgroundColor: c.brandSecondary },
  barActive: { backgroundColor: c.brandPrimary },
  barVal: { fontSize: 10, color: c.muted, marginBottom: 4, fontWeight: "600" },
  barLabel: { fontSize: 11, color: c.muted, marginTop: 6 },
  barLabelActive: { color: c.onSurface, fontWeight: "700" },
}));
