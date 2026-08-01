import { View, Text, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";

interface Props {
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
}

export default function StickyHeader({ eyebrow, title, right }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + spacing.sm }]} testID="app-header">
      <View style={styles.row}>
        <View style={styles.brandCol}>
          <Text style={styles.brand}>FUEL FORECAST</Text>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        </View>
        {right ? <View>{right}</View> : null}
      </View>
      <Text style={styles.title} numberOfLines={2}>{title}</Text>
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brandCol: { gap: 4 },
  brand: {
    fontSize: 11,
    letterSpacing: 2.2,
    fontWeight: "800",
    color: colors.ink,
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.6,
    fontWeight: "700",
    color: colors.inkMute,
    textTransform: "uppercase",
    marginTop: 2,
  },
  title: {
    marginTop: spacing.md,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }),
  },
  rule: { marginTop: spacing.lg, height: 1, backgroundColor: colors.hairlineStrong },
});
