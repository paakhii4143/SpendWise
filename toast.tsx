import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/src/components/Icon";
import { makeStyles, useTheme } from "@/src/theme";

type ToastT = { msg: string; kind: "success" | "error" | "info" };
const Ctx = createContext<(msg: string, kind?: ToastT["kind"]) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastT | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { colors } = useTheme();
  const show = useCallback((msg: string, kind: ToastT["kind"] = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ msg, kind });
    timer.current = setTimeout(() => setToast(null), 2800);
  }, []);
  const bg = toast?.kind === "error" ? colors.error : toast?.kind === "info" ? colors.surfaceInverse : colors.success;
  return (
    <Ctx.Provider value={show}>
      {children}
      {toast ? (
        <View pointerEvents="none" style={[s.wrap, { top: insets.top + 8 }]}>
          <Animated.View entering={FadeInUp} exiting={FadeOutUp} testID="toast-message" style={[s.toast, { backgroundColor: bg }]}>
            <Icon name={toast.kind === "error" ? "circle-alert" : "circle-check"} size={18} color={colors.onSuccess} />
            <Text style={s.text}>{toast.msg}</Text>
          </Animated.View>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  toast: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, shadowColor: c.shadow, shadowOpacity: 0.15, shadowRadius: 12, elevation: 4 },
  text: { color: c.onSuccess, fontWeight: "700", fontSize: 14, flexShrink: 1 },
}));
