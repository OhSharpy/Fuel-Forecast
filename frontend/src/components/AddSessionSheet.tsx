import { useEffect, useMemo, useState } from "react";
import {
  View, Text, StyleSheet, Modal, Pressable, TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import {
  ActivityType, Effort, Session, useStore,
  RUN_CATEGORIES, STRENGTH_CATEGORIES, defaultEffortFor,
} from "@/src/store";

interface Props {
  visible: boolean;
  dateISO: string | null;
  onClose: () => void;
}

const effortOptions: Effort[] = ["easy", "moderate", "hard"];

export default function AddSessionSheet({ visible, dateISO, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const addSession = useStore((s) => s.addSession);

  const [type, setType] = useState<ActivityType>("run");
  const [category, setCategory] = useState<string>("Easy");
  const [customCategory, setCustomCategory] = useState("");
  const [distance, setDistance] = useState("");
  const [duration, setDuration] = useState("");
  const [effort, setEffort] = useState<Effort>("easy");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (visible) {
      setType("run");
      setCategory("Easy");
      setCustomCategory("");
      setDistance(""); setDuration("");
      setEffort("easy");
      setNote("");
    }
  }, [visible]);

  // when type flips, reset the category defaults so effort/label stay consistent
  useEffect(() => {
    const nextCat = type === "run" ? "Easy" : "Push";
    setCategory(nextCat);
    setEffort(defaultEffortFor(type, nextCat));
    setCustomCategory("");
  }, [type]);

  // when preset picked, auto-set effort. When Custom picked, leave effort as-is (user can adjust).
  useEffect(() => {
    if (category !== "Custom") setEffort(defaultEffortFor(type, category));
  }, [category, type]);

  const isCustom = category === "Custom";
  const presets = type === "run" ? RUN_CATEGORIES : STRENGTH_CATEGORIES;

  const canSave = useMemo(() => {
    if (!dateISO) return false;
    const numOk = type === "run" ? Number(distance) > 0 : Number(duration) > 0;
    const catOk = isCustom ? customCategory.trim().length > 0 : true;
    return numOk && catOk;
  }, [type, distance, duration, dateISO, isCustom, customCategory]);

  const save = async () => {
    if (!canSave || !dateISO) return;
    const finalCategory = isCustom ? customCategory.trim() : category;
    const payload: Omit<Session, "id"> = {
      date: dateISO,
      type,
      category: finalCategory,
      effort,
      note: note || undefined,
      distanceKm: type === "run" ? Number(distance) : undefined,
      durationMin: type === "strength" ? Number(duration) : undefined,
    };
    await addSession(payload);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} testID="sheet-backdrop" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md }]} testID="add-session-sheet">
          <View style={styles.grab} />
          <ScrollView contentContainerStyle={{ paddingBottom: spacing.md }} keyboardShouldPersistTaps="handled">
            <Text style={styles.eyebrow}>NEW SESSION</Text>
            <Text style={styles.title}>{dateISO ?? ""}</Text>

            <Text style={styles.label}>Type</Text>
            <View style={styles.segRow} testID="type-toggle">
              {(["run","strength"] as ActivityType[]).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[styles.seg, type === t && styles.segActive]}
                  testID={`type-${t}`}
                >
                  <Text style={[styles.segLabel, type === t && styles.segLabelActive]}>{t.toUpperCase()}</Text>
                </Pressable>
              ))}
            </View>

            {type === "run" ? (
              <>
                <Text style={styles.label}>Distance (km)</Text>
                <TextInput
                  testID="distance-input"
                  value={distance}
                  onChangeText={setDistance}
                  keyboardType="decimal-pad"
                  style={styles.input}
                  placeholder="10"
                  placeholderTextColor={colors.inkMute}
                />
              </>
            ) : (
              <>
                <Text style={styles.label}>Duration (min)</Text>
                <TextInput
                  testID="duration-input"
                  value={duration}
                  onChangeText={setDuration}
                  keyboardType="number-pad"
                  style={styles.input}
                  placeholder="45"
                  placeholderTextColor={colors.inkMute}
                />
              </>
            )}

            <Text style={styles.label}>Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
              style={{ marginHorizontal: -spacing.lg }}
              testID="category-scroller"
            >
              {presets.map((c) => {
                const active = category === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[styles.chip, active && styles.chipActive]}
                    testID={`category-${c}`}
                  >
                    <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{c}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {isCustom && (
              <TextInput
                testID="custom-category-input"
                value={customCategory}
                onChangeText={setCustomCategory}
                style={[styles.input, { marginTop: spacing.sm }]}
                placeholder={type === "run" ? "e.g. Fartlek, Hill repeats…" : "e.g. Arms, Shoulders, Mobility…"}
                placeholderTextColor={colors.inkMute}
              />
            )}

            <Text style={styles.label}>{isCustom ? "Effort (kcal estimate)" : "Effort"}</Text>
            <View style={styles.segRow}>
              {effortOptions.map((e) => (
                <Pressable
                  key={e}
                  onPress={() => setEffort(e)}
                  style={[styles.seg, effort === e && styles.segActive]}
                  testID={`effort-${e}`}
                >
                  <Text style={[styles.segLabel, effort === e && styles.segLabelActive]}>{e.toUpperCase()}</Text>
                </Pressable>
              ))}
            </View>
            {!isCustom && (
              <Text style={styles.hint}>Auto-set from category. Tap to override.</Text>
            )}

            <Text style={styles.label}>Note (optional)</Text>
            <TextInput
              testID="note-input"
              value={note}
              onChangeText={setNote}
              style={[styles.input, { minHeight: 56 }]}
              placeholder="tempo, recovery, legs…"
              placeholderTextColor={colors.inkMute}
              multiline
            />

            <View style={styles.actions}>
              <Pressable onPress={onClose} testID="cancel-btn" style={styles.cancelBtn}>
                <Text style={styles.cancelLabel}>Cancel</Text>
              </Pressable>
              <Pressable
                testID="save-session-btn"
                onPress={save}
                disabled={!canSave}
                style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
              >
                <Text style={styles.saveLabel}>Save session</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    maxHeight: "92%",
  },
  grab: { alignSelf: "center", width: 42, height: 4, backgroundColor: colors.hairline, borderRadius: 2, marginBottom: spacing.md },
  eyebrow: { fontSize: 11, letterSpacing: 1.6, fontWeight: "700", color: colors.inkMute, textTransform: "uppercase" },
  title: { fontSize: 22, fontWeight: "800", color: colors.ink, marginTop: 4, marginBottom: spacing.lg, fontFamily: Platform.select({ ios: "Georgia", android: "serif" }) },
  label: { fontSize: 11, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute, textTransform: "uppercase", marginTop: spacing.md, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: 16, color: colors.ink, backgroundColor: colors.surface },
  segRow: { flexDirection: "row", gap: spacing.sm },
  seg: { flex: 1, borderWidth: 1, borderColor: colors.hairline, paddingVertical: 10, alignItems: "center", backgroundColor: colors.surface },
  segActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  segLabel: { fontSize: 11, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute },
  segLabelActive: { color: colors.accent },
  hint: { fontSize: 11, color: colors.inkMute, marginTop: 6 },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center", height: 44 },
  chip: {
    flexShrink: 0,
    height: 34,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  chipLabel: { fontSize: 12, fontWeight: "700", color: colors.inkSoft, letterSpacing: 0.4 },
  chipLabelActive: { color: colors.accent },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xl },
  cancelBtn: { flex: 1, paddingVertical: 14, borderWidth: 1, borderColor: colors.hairline, alignItems: "center" },
  cancelLabel: { fontSize: 13, letterSpacing: 1.2, fontWeight: "700", color: colors.ink },
  saveBtn: { flex: 2, paddingVertical: 14, backgroundColor: colors.ink, alignItems: "center" },
  saveBtnDisabled: { opacity: 0.35 },
  saveLabel: { fontSize: 13, letterSpacing: 1.2, fontWeight: "700", color: colors.surface },
});
