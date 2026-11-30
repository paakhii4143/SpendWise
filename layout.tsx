import { Tabs } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { Platform } from "react-native";

import { Icon } from "@/src/components/Icon";
import { usesNativeTabs } from "@/src/navigation";
import { useTheme } from "@/src/theme";

export default function TabsLayout() {
  const { colors } = useTheme();
  if (usesNativeTabs) {
    return (
      <NativeTabs tintColor={colors.brandPrimary}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Icon sf="house.fill" />
          <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="transactions">
          <NativeTabs.Trigger.Icon sf="list.bullet.rectangle.fill" />
          <NativeTabs.Trigger.Label>Transactions</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="analytics">
          <NativeTabs.Trigger.Icon sf="chart.pie.fill" />
          <NativeTabs.Trigger.Label>Analytics</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="budget">
          <NativeTabs.Trigger.Icon sf="creditcard.fill" />
          <NativeTabs.Trigger.Label>Budget</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }
  const tab = (title: string, icon: string, testID: string) => ({
    title,
    tabBarButtonTestID: testID,
    tabBarIcon: ({ color }: { color: string }) => <Icon name={icon} size={22} color={color} />,
  });
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brandPrimary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surfaceSecondary, borderTopColor: colors.border, ...(Platform.OS === "web" ? { height: 64 } : {}) },
        tabBarItemStyle: { alignSelf: "center" },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="index" options={tab("Home", "house", "tab-home")} />
      <Tabs.Screen name="transactions" options={tab("Transactions", "receipt-text", "tab-transactions")} />
      <Tabs.Screen name="analytics" options={tab("Analytics", "chart-pie", "tab-analytics")} />
      <Tabs.Screen name="budget" options={tab("Budget", "wallet", "tab-budget")} />
    </Tabs>
  );
}
