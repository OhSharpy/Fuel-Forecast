import { useEffect, useMemo, useState } from "react";
import {
  View, Text, StyleSheet, Modal, Pressable, TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, spacing } from "@/src/theme";
import { ActivityType, Session, useStore } from "@/src/store";

interface Props {
  visible: boolean;
  dateISO: string | null;              // for creating a new session
  editing?: Session | null;            // when set, sheet operates in edit mode
  onClose: () => void;
}

export default function AddSessionSheet({ visible, dateISO, editing, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const addSession = useStore((s) => s.addSession);
  const updateSession = useStore((s) => s.updateSession);
  const removeSession = useStore((s) => s.removeSession);
  const categoryLists = useStore((s) => s.categoryLists);
  const addCustomCategory = useStore((s) => s.addCustomCategory);

  const isEditing = !!editing;
  const effectiveDate = editing?.date ?? dateISO ?? "";

  const [type, setType] = useState<ActivityType>("run");
  const [category, setCategory] = useState<string>("");
  const [distance, setDistance] = useState("");
  const [duration, setDuration] = useState("");
  const [note, setNote] = useState("");
  const [showNewInput, setShowNewInput] = useState(false);
  const [newName, setNewName] = useState("");

  const presetsForType = categoryLists[type] ?? [];

  // Populate fields when the sheet opens
  useEffect(() => {
    if (!visible) return;
    if (editing) {
      setType(editing.type);
      setCategory(editing.category);
      setDistance(editing.distanceKm != null ? String(editing.distanceKm) : "");
      setDuration(editing.durationMin != null ? String(editing.durationMin) : "");
      setNote(editing.note ?? "");
    } else {
      setType("run");
      setCategory(categoryLists.run[0] ?? "");
      setDistance(""); setDuration("");
      setNote("");
    }
    setShowNewInput(false);
    setNewName("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, editing]);

  // Reset category ONLY when the user manually switches type inside the sheet
  const changeType = (t: ActivityType) => {
    if (t === type) return;
    setType(t);
    setCategory(categoryLists[t][0] ?? "");
    setShowNewInput(false);
    setNewName("");
  };

  const canSave = useMemo(() => {
    if (!effectiveDate) return false;
    if (!category) return false;
    return type === "run" ? Number(distance) > 0 : Number(duration) > 0;
  }, [type, distance, duration, effectiveDate, category]);

  const save = async () => {
    if (!canSave) return;
    const patch = {
      date: effectiveDate,
      type,
      category,
      effort: (editing?.effort ?? "moderate") as Session["effort"],
      note: note || undefined,
      distanceKm: type === "run" ? Number(distance) : undefined,
      durationMin: type === "strength" ? Number(duration) : undefined,
    };
    if (isEditing && editing) {
      await updateSession(editing.id, patch);
    } else {
      await addSession(patch as Omit<Session, "id">);
    }
    onClose();
  };

  const confirmNewCategory = async () => {
    const name = newName.trim();
    if (!name) return;
    await addCustomCategory(type, name);
    setCategory(name);
    setNewName("");
    setShowNewInput(false);
  };

  const handleDelete = async () => {
    if (!editing) return;
    await removeSession(editing.id);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} testID="sheet-backdrop" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md }]} testID="add-session-sheet">
          <View style={styles.grab} />
          <ScrollView contentContainerStyle={{ paddingBottom: spacing.md }} keyboardShouldPersistTaps="handled">
            <Text style={styles.eyebrow}>{isEditing ? "EDIT SESSION" : "NEW SESSION"}</Text>
            <Text style={styles.title}>{effectiveDate}</Text>

            <Text style={styles.label}>Type</Text>
            <View style={styles.segRow} testID="type-toggle">
              {(["run","strength"] as ActivityType[]).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => changeType(t)}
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
              {presetsForType.map((c) => {
                const active = category === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => { setCategory(c); setShowNewInput(false); }}
                    style={[styles.chip, active && styles.chipActive]}
                    testID={`category-${c}`}
                  >
                    <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{c}</Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => setShowNewInput(true)}
                style={[styles.chip, styles.chipNew]}
                testID="category-new"
              >
                <MaterialCommunityIcons name="plus" size={14} color={colors.accent} />
                <Text style={[styles.chipLabel, { color: colors.accent, marginLeft: 4 }]}>New</Text>
              </Pressable>
            </ScrollView>

            {showNewInput && (
              <View style={styles.newRow} testID="new-category-row">
                <TextInput
                  testID="new-category-input"
                  value={newName}
                  onChangeText={setNewName}
                  style={[styles.input, { flex: 1 }]}
                  placeholder={type === "run" ? "e.g. Fartlek, Hills, Race…" : "e.g. Arms, Mobility, HIIT…"}
                  placeholderTextColor={colors.inkMute}
                  onSubmitEditing={confirmNewCategory}
                  returnKeyType="done"
                  autoFocus
                />
                <Pressable
                  onPress={confirmNewCategory}
                  disabled={!newName.trim()}
                  style={[styles.newBtn, !newName.trim() && { opacity: 0.4 }]}
                  testID="confirm-new-category"
                >
                  <Text style={styles.newBtnLabel}>Add</Text>
                </Pressable>
              </View>
            )}

            <Text style={styles.label}>Note (optional)</Text>
            <TextInput
              testID="note-input"
              value={note}
              onChangeText={setNote}
              style={[styles.input, { minHeight: 56 }]}
              placeholder="8×400m, recovery, arms…"
              placeholderTextColor={colors.inkMute}
              multiline
            />

            {isEditing && (
              <Pressable onPress={handleDelete} style={styles.deleteRow} testID="delete-session-btn">
                <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.accent} />
                <Text style={styles.deleteLabel}>Delete session</Text>
              </Pressable>
            )}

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
                <Text style={styles.saveLabel}>{isEditing ? "Save changes" : "Save session"}</Text>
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
    flexDirection: "row",
  },
  chipActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  chipNew: { borderStyle: "dashed", borderColor: colors.accent },
  chipLabel: { fontSize: 12, fontWeight: "700", color: colors.inkSoft, letterSpacing: 0.4 },
  chipLabelActive: { color: colors.accent },
  newRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  newBtn: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  newBtnLabel: { color: colors.surface, fontWeight: "800", fontSize: 12, letterSpacing: 1 },
  deleteRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
  },
  deleteLabel: { fontSize: 13, fontWeight: "700", color: colors.accent },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  cancelBtn: { flex: 1, paddingVertical: 14, borderWidth: 1, borderColor: colors.hairline, alignItems: "center" },
  cancelLabel: { fontSize: 13, letterSpacing: 1.2, fontWeight: "700", color: colors.ink },
  saveBtn: { flex: 2, paddingVertical: 14, backgroundColor: colors.ink, alignItems: "center" },
  saveBtnDisabled: { opacity: 0.35 },
  saveLabel: { fontSize: 13, letterSpacing: 1.2, fontWeight: "700", color: colors.surface },
});
