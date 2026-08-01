import { Tabs } from "expo-router";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";

const TABS = [
  { name: "index", label: "Overview" },
  { name: "calendar", label: "Calendar" },
  { name: "fuel", label: "Fuel" },
  { name: "import", label: "Import" },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: { display: "none" }, // hidden native bar — we render our own below
      }}
      tabBar={(props) => {
        const { state, navigation } = props;
        return (
          <View
            testID="tab-bar"
            style={[
              styles.bar,
              { paddingBottom: Math.max(insets.bottom, spacing.md) },
            ]}
          >
            <View style={styles.rule} />
            <View style={styles.row}>
              {state.routes.map((route, i) => {
                const focused = state.index === i;
                const cfg = TABS.find((t) => t.name === route.name);
                if (!cfg) return null;
                return (
                  <Pressable
                    key={route.key}
                    testID={`tab-${cfg.name}`}
                    onPress={() => {
                      const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                      if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
                    }}
                    style={styles.item}
                  >
                    <Text style={[styles.label, focused && styles.labelActive]}>
                      {cfg.label}
                    </Text>
                    {focused && <View style={styles.underline} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="fuel" />
      <Tabs.Screen name="import" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    paddingTop: spacing.sm,
  },
  rule: { height: 1, backgroundColor: colors.hairlineStrong, opacity: 0.9 },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  item: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  label: {
    fontSize: 11,
    letterSpacing: 1.6,
    fontWeight: "700",
    textTransform: "uppercase",
    color: colors.inkMute,
    fontFamily: Platform.select({ ios: "System", android: "sans-serif", default: "System" }),
  },
  labelActive: { color: colors.ink },
  underline: {
    marginTop: 6,
    height: 2,
    width: 22,
    backgroundColor: colors.accent,
  },
});
