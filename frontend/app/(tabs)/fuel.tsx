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
  const [age, setAge] = useState(String(profile.age));
  const [sex, setSex] = useState<"M" | "F">(profile.sex);
  const [bmr, setBmr] = useState(profile.bmr ? String(profile.bmr) : "");

  const enterEdit = () => {
    setKcalKm(String(numbers.kcalPerKm));
    setKcalGym(String(numbers.kcalPer10minGym));
    setWeight(String(profile.weightKg));
    setAge(String(profile.age));
    setSex(profile.sex);
    setBmr(profile.bmr ? String(profile.bmr) : "");
    setEdit(true);
  };

  const save = async () => {
    await updateNumbers({
      kcalPerKm: Number(kcalKm) || numbers.kcalPerKm,
      kcalPer10minGym: Number(kcalGym) || numbers.kcalPer10minGym,
    });
    const bmrNum = Number(bmr);
    await updateProfile({
      weightKg: Number(weight) || profile.weightKg,
      age: Number(age) || profile.age,
      sex,
      bmr: bmr.trim() === "" ? undefined : (bmrNum > 0 ? bmrNum : profile.bmr),
    });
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

        {/* Profile */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PROFILE</Text>
          <View style={styles.profileRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{profile.name}</Text>
            </View>
            <Pressable
              testID="toggle-edit-btn"
              onPress={() => (edit ? save() : enterEdit())}
              style={styles.editBtn}
            >
              <Text style={styles.editBtnLabel}>{edit ? "Save" : "Edit"}</Text>
            </Pressable>
          </View>

          {/* Metric grid — always visible */}
          <View style={styles.metricGrid} testID="profile-metrics">
            <MetricCell label="Weight" value={`${profile.weightKg}`} unit="kg" />
            <MetricCell label="Age" value={`${profile.age}`} unit="yrs" />
            <MetricCell label="Sex" value={profile.sex} />
            <MetricCell
              label="BMR"
              value={profile.bmr ? String(profile.bmr) : "—"}
              unit={profile.bmr ? "kcal/day" : ""}
            />
          </View>

          {/* Daily-total toggle — only meaningful once BMR is set */}
          <View style={styles.toggleRow} testID="bmr-toggle-row">
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Include BMR in daily totals</Text>
              <Text style={styles.toggleHint}>
                {profile.bmr
                  ? "Show BMR + predicted exercise kcal on every day box."
                  : "Set your BMR above to enable."}
              </Text>
            </View>
            <Pressable
              testID="bmr-toggle"
              disabled={!profile.bmr}
              onPress={() => updateProfile({ includeBmrInTotals: !profile.includeBmrInTotals })}
              style={[
                styles.toggle,
                profile.includeBmrInTotals && styles.toggleOn,
                !profile.bmr && styles.toggleDisabled,
              ]}
            >
              <View
                style={[
                  styles.toggleKnob,
                  profile.includeBmrInTotals && styles.toggleKnobOn,
                ]}
              />
            </Pressable>
          </View>

          {edit && (
            <View style={styles.editBlock}>
              <View style={styles.editRow}>
                <View style={styles.editHalf}>
                  <Text style={styles.miniLabel}>Weight (kg)</Text>
                  <TextInput
                    testID="weight-input"
                    value={weight}
                    onChangeText={setWeight}
                    keyboardType="decimal-pad"
                    style={styles.input}
                    placeholderTextColor={colors.inkMute}
                  />
                </View>
                <View style={styles.editHalf}>
                  <Text style={styles.miniLabel}>Age</Text>
                  <TextInput
                    testID="age-input"
                    value={age}
                    onChangeText={setAge}
                    keyboardType="number-pad"
                    style={styles.input}
                    placeholderTextColor={colors.inkMute}
                  />
                </View>
              </View>

              <Text style={styles.miniLabel}>Sex</Text>
              <View style={styles.segRow}>
                {(["M","F"] as const).map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setSex(v)}
                    style={[styles.seg, sex === v && styles.segActive]}
                    testID={`sex-${v}`}
                  >
                    <Text style={[styles.segLabel, sex === v && styles.segLabelActive]}>{v}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.miniLabel}>BMR (kcal/day) · optional</Text>
              <TextInput
                testID="bmr-input"
                value={bmr}
                onChangeText={setBmr}
                keyboardType="number-pad"
                style={styles.input}
                placeholder="e.g. 1720 (from your watch)"
                placeholderTextColor={colors.inkMute}
              />
              <Text style={styles.miniHint}>
                Leave blank to skip. When set, we'll use this as your resting baseline in future calorie totals.
              </Text>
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

function MetricCell({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={metricStyles.cell} testID={`metric-${label.toLowerCase()}`}>
      <Text style={metricStyles.label}>{label.toUpperCase()}</Text>
      <View style={metricStyles.valueRow}>
        <Text style={metricStyles.value}>{value}</Text>
        {unit ? <Text style={metricStyles.unit}>{unit}</Text> : null}
      </View>
    </View>
  );
}

const metricStyles = StyleSheet.create({
  cell: {
    width: "50%",
    borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.hairline,
    paddingVertical: spacing.md, paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  label: { fontSize: 10, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute },
  valueRow: { flexDirection: "row", alignItems: "baseline", marginTop: 4, gap: 6 },
  value: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  unit: { fontSize: 11, fontWeight: "700", color: colors.inkMute },
});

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

  profileRow: { flexDirection: "row", alignItems: "center" },
  profileName: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  profileMeta: { fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  editBtn: { borderWidth: 1, borderColor: colors.ink, paddingVertical: 8, paddingHorizontal: 14 },
  editBtnLabel: { fontSize: 12, fontWeight: "700", color: colors.ink, letterSpacing: 0.8 },
  miniLabel: { fontSize: 11, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute, marginBottom: 6, marginTop: spacing.md },
  miniHint: { fontSize: 11, color: colors.inkMute, marginTop: 6, lineHeight: 15 },
  input: { borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: 16, color: colors.ink, backgroundColor: colors.surface },

  metricGrid: {
    flexDirection: "row", flexWrap: "wrap",
    marginTop: spacing.md,
    borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.hairline,
  },
  editBlock: { marginTop: spacing.md },
  editRow: { flexDirection: "row", gap: spacing.sm },
  editHalf: { flex: 1 },

  toggleRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1, borderTopColor: colors.hairline,
  },
  toggleTitle: { fontSize: 14, fontWeight: "700", color: colors.ink },
  toggleHint: { fontSize: 12, color: colors.inkMute, marginTop: 2, lineHeight: 16 },
  toggle: {
    width: 46, height: 26, borderRadius: 13,
    backgroundColor: colors.hairline,
    padding: 3, justifyContent: "center",
  },
  toggleOn: { backgroundColor: colors.accent },
  toggleDisabled: { opacity: 0.4 },
  toggleKnob: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: colors.surface,
  },
  toggleKnobOn: { transform: [{ translateX: 20 }] },

  segRow: { flexDirection: "row", gap: spacing.sm },
  seg: { flex: 1, borderWidth: 1, borderColor: colors.hairline, paddingVertical: 12, alignItems: "center", backgroundColor: colors.surface },
  segActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  segLabel: { fontSize: 11, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute },
  segLabelActive: { color: colors.accent },
  smallHint: { fontSize: 12, color: colors.inkMute, marginTop: spacing.md, lineHeight: 17 },

  destructBtn: { paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: colors.hairline },
  destructLabel: { fontSize: 12, fontWeight: "700", color: colors.inkSoft, letterSpacing: 0.8 },
});
