import { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StickyHeader from "@/src/components/StickyHeader";
import { colors, spacing } from "@/src/theme";
import { useStore } from "@/src/store";

export default function FuelTab() {
  const insets = useSafeAreaInsets();
  const numbers = useStore((s) => s.numbers);
  const profile = useStore((s) => s.profile);
  const updateNumbers = useStore((s) => s.updateNumbers);
  const updateProfile = useStore((s) => s.updateProfile);
  const resetSeed = useStore((s) => s.resetSeed);

  const [edit, setEdit] = useState(false);
  const [kcalKm, setKcalKm] = useState(String(numbers.kcalPerKm));
  const [kcalGym, setKcalGym] = useState(String(numbers.kcalPer10minGym));
  const [weight, setWeight] = useState(String(profile.weightKg));

  const save = async () => {
    await updateNumbers({
      kcalPerKm: Number(kcalKm) || numbers.kcalPerKm,
      kcalPer10minGym: Number(kcalGym) || numbers.kcalPer10minGym,
    });
    await updateProfile({ weightKg: Number(weight) || profile.weightKg });
    setEdit(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StickyHeader
        eyebrow="Your numbers"
        title="Fuel model"
        right={
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {numbers.personalized ? "Personalized" : "Generic"}
            </Text>
          </View>
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }} testID="fuel-scroll">
        {/* Big numbers */}
        <View style={styles.numbersBlock}>
          <NumberRow
            label="Running"
            value={numbers.kcalPerKm}
            unit="kcal / km"
            editing={edit}
            input={kcalKm}
            onChange={setKcalKm}
            testID="num-run"
          />
          <View style={styles.rule} />
          <NumberRow
            label="Strength"
            value={numbers.kcalPer10minGym}
            unit="kcal / 10 min"
            editing={edit}
            input={kcalGym}
            onChange={setKcalGym}
            testID="num-strength"
          />
        </View>

        <View style={styles.calloutRow}>
          <View style={styles.calloutBar} />
          <Text style={styles.calloutText}>
            {numbers.personalized
              ? `Fitted on your last 6 months of Strava data (${numbers.runsFitted} runs, R² = ${numbers.rSquared}).`
              : "Using generic formulas based on your body weight. Import a Strava CSV to personalise these numbers."}
          </Text>
        </View>

        <View style={styles.sectionDivider} />

        {/* Athlete profile */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ATHLETE</Text>
          <View style={styles.profileRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{profile.name}</Text>
              <Text style={styles.profileMeta}>
                {profile.weightKg}kg · {profile.age} · {profile.sex}
              </Text>
            </View>
            <Pressable
              testID="toggle-edit-btn"
              onPress={() => (edit ? save() : setEdit(true))}
              style={styles.editBtn}
            >
              <Text style={styles.editBtnLabel}>{edit ? "Save" : "Edit"}</Text>
            </Pressable>
          </View>

          {edit && (
            <View style={{ marginTop: spacing.md }}>
              <Text style={styles.miniLabel}>Weight (kg)</Text>
              <TextInput
                testID="weight-input"
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
                style={styles.input}
              />
            </View>
          )}
        </View>

        <View style={styles.sectionDivider} />

        {/* Model toggle */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>MODEL SOURCE</Text>
          <View style={styles.segRow}>
            <Pressable
              onPress={() => updateNumbers({ personalized: false })}
              style={[styles.seg, !numbers.personalized && styles.segActive]}
              testID="toggle-generic"
            >
              <Text style={[styles.segLabel, !numbers.personalized && styles.segLabelActive]}>GENERIC</Text>
            </Pressable>
            <Pressable
              onPress={() => updateNumbers({ personalized: true })}
              style={[styles.seg, numbers.personalized && styles.segActive]}
              testID="toggle-personalized"
            >
              <Text style={[styles.segLabel, numbers.personalized && styles.segLabelActive]}>PERSONALIZED</Text>
            </Pressable>
          </View>
          <Text style={styles.smallHint}>
            Generic uses body-weight formulas. Personalized uses coefficients fitted from your imported Strava history (calculations will run in a future backend release).
          </Text>
        </View>

        <View style={styles.sectionDivider} />

        <View style={styles.section}>
          <Pressable
            testID="reset-seed-btn"
            onPress={() => resetSeed()}
            style={styles.destructBtn}
          >
            <Text style={styles.destructLabel}>Reset sample data</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

interface NumRowProps {
  label: string;
  value: number;
  unit: string;
  editing: boolean;
  input: string;
  onChange: (v: string) => void;
  testID: string;
}

function NumberRow({ label, value, unit, editing, input, onChange, testID }: NumRowProps) {
  return (
    <View style={numStyles.row} testID={testID}>
      <Text style={numStyles.label}>{label}</Text>
      <View style={numStyles.valueRow}>
        {editing ? (
          <TextInput
            value={input}
            onChangeText={onChange}
            keyboardType="decimal-pad"
            style={numStyles.input}
            testID={`${testID}-input`}
          />
        ) : (
          <Text style={numStyles.value}>{value}</Text>
        )}
        <Text style={numStyles.unit}>{unit}</Text>
      </View>
    </View>
  );
}

const numStyles = StyleSheet.create({
  row: { paddingVertical: spacing.lg, paddingHorizontal: spacing.lg },
  label: { fontSize: 11, letterSpacing: 1.6, fontWeight: "800", color: colors.inkMute },
  valueRow: { flexDirection: "row", alignItems: "flex-end", marginTop: 6, gap: 8 },
  value: {
    fontSize: 56, fontWeight: "800", color: colors.accent, letterSpacing: -1.5, lineHeight: 60,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  unit: { fontSize: 13, fontWeight: "700", color: colors.inkMute, marginBottom: 10 },
  input: { fontSize: 40, fontWeight: "800", color: colors.accent, borderBottomWidth: 2, borderBottomColor: colors.accent, paddingVertical: 0, minWidth: 100 },
});

const styles = StyleSheet.create({
  badge: { borderWidth: 1, borderColor: colors.accent, paddingHorizontal: spacing.sm, paddingVertical: 4, backgroundColor: colors.accentSoft },
  badgeText: { fontSize: 10, fontWeight: "700", color: colors.accent, letterSpacing: 0.6 },
  numbersBlock: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.hairlineStrong },
  rule: { height: 1, backgroundColor: colors.hairline, marginHorizontal: spacing.lg },
  calloutRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg, paddingHorizontal: spacing.lg },
  calloutBar: { width: 3, backgroundColor: colors.accent },
  calloutText: { flex: 1, fontSize: 13, color: colors.inkSoft, lineHeight: 18 },

  sectionDivider: { height: 1, backgroundColor: colors.hairlineStrong, marginTop: spacing.xl },
  section: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  sectionLabel: { fontSize: 11, letterSpacing: 1.6, fontWeight: "800", color: colors.inkMute, marginBottom: spacing.md },

  profileRow: { flexDirection: "row", alignItems: "flex-end" },
  profileName: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  profileMeta: { fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  editBtn: { borderWidth: 1, borderColor: colors.ink, paddingVertical: 8, paddingHorizontal: 14 },
  editBtnLabel: { fontSize: 12, fontWeight: "700", color: colors.ink, letterSpacing: 0.8 },
  miniLabel: { fontSize: 11, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: 16, color: colors.ink, backgroundColor: colors.surface },

  segRow: { flexDirection: "row", gap: spacing.sm },
  seg: { flex: 1, borderWidth: 1, borderColor: colors.hairline, paddingVertical: 12, alignItems: "center", backgroundColor: colors.surface },
  segActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  segLabel: { fontSize: 11, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute },
  segLabelActive: { color: colors.accent },
  smallHint: { fontSize: 12, color: colors.inkMute, marginTop: spacing.md, lineHeight: 17 },

  destructBtn: { paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: colors.hairline },
  destructLabel: { fontSize: 12, fontWeight: "700", color: colors.inkSoft, letterSpacing: 0.8 },
});
