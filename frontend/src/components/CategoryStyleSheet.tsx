import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, Modal, Pressable, ScrollView, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, spacing } from "@/src/theme";
import { CATEGORY_COLORS, CATEGORY_ICONS, useStore, getCategoryStyle } from "@/src/store";

interface Props {
  visible: boolean;
  category: string | null;
  onClose: () => void;
}

export default function CategoryStyleSheet({ visible, category, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const categoryStyles = useStore((s) => s.categoryStyles);
  const setCategoryStyle = useStore((s) => s.setCategoryStyle);

  const current = category ? getCategoryStyle(categoryStyles, category) : null;
  const [color, setColor] = useState(current?.color ?? CATEGORY_COLORS[0]);
  const [icon, setIcon] = useState<string>(current?.icon ?? CATEGORY_ICONS[0]);

  useEffect(() => {
    if (visible && category) {
      const s = getCategoryStyle(categoryStyles, category);
      setColor(s.color);
      setIcon(s.icon);
    }
  }, [visible, category, categoryStyles]);

  const save = async () => {
    if (!category) return;
    await setCategoryStyle(category, { color, icon });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} testID="cs-backdrop" />
      <View
        style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md }]}
        testID="category-style-sheet"
      >
        <View style={styles.grab} />
        <ScrollView contentContainerStyle={{ paddingBottom: spacing.md }}>
          <Text style={styles.eyebrow}>CUSTOMISE CATEGORY</Text>
          <View style={styles.previewRow}>
            <View style={[styles.previewCircle, { backgroundColor: color }]}>
              <MaterialCommunityIcons name={icon as any} size={22} color="#fff" />
            </View>
            <Text style={styles.previewLabel}>{category ?? ""}</Text>
          </View>

          <Text style={styles.label}>Colour</Text>
          <View style={styles.swatchRow}>
            {CATEGORY_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchSelected]}
                testID={`swatch-${c}`}
              />
            ))}
          </View>

          <Text style={styles.label}>Icon</Text>
          <View style={styles.iconGrid}>
            {CATEGORY_ICONS.map((ic) => {
              const active = icon === ic;
              return (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  style={[styles.iconCell, active && { borderColor: color, backgroundColor: color + "18" }]}
                  testID={`icon-${ic}`}
                >
                  <MaterialCommunityIcons
                    name={ic as any}
                    size={22}
                    color={active ? color : colors.inkSoft}
                  />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.actions}>
            <Pressable onPress={onClose} testID="cs-cancel" style={styles.cancelBtn}>
              <Text style={styles.cancelLabel}>Cancel</Text>
            </Pressable>
            <Pressable onPress={save} testID="cs-save" style={[styles.saveBtn, { backgroundColor: color }]}>
              <Text style={styles.saveLabel}>Save style</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    marginTop: "auto",
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    maxHeight: "88%",
  },
  grab: { alignSelf: "center", width: 42, height: 4, backgroundColor: colors.hairline, borderRadius: 2, marginBottom: spacing.md },
  eyebrow: { fontSize: 11, letterSpacing: 1.6, fontWeight: "700", color: colors.inkMute, textTransform: "uppercase" },
  previewRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: 6 },
  previewCircle: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  previewLabel: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  label: {
    fontSize: 11, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute, textTransform: "uppercase",
    marginTop: spacing.xl, marginBottom: spacing.sm,
  },
  swatchRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  swatch: {
    width: 36, height: 36, borderRadius: 18,
    borderWidth: 2, borderColor: "transparent",
  },
  swatchSelected: { borderColor: colors.ink },
  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  iconCell: {
    width: 46, height: 46,
    borderWidth: 1, borderColor: colors.hairline,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surface,
  },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xl },
  cancelBtn: { flex: 1, paddingVertical: 14, borderWidth: 1, borderColor: colors.hairline, alignItems: "center" },
  cancelLabel: { fontSize: 13, letterSpacing: 1.2, fontWeight: "700", color: colors.ink },
  saveBtn: { flex: 2, paddingVertical: 14, alignItems: "center" },
  saveLabel: { fontSize: 13, letterSpacing: 1.2, fontWeight: "800", color: "#fff" },
});
