import { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StickyHeader from "@/src/components/StickyHeader";
import { colors, spacing } from "@/src/theme";
import { useStore } from "@/src/store";

interface CsvRow {
  date: string;
  type: "Run" | "Strength" | "Ride";
  distance: string;
  duration: string;
  kcal: number;
}

// Sample mock CSV preview
const MOCK_ROWS: CsvRow[] = [
  { date: "2026-04-04", type: "Run",      distance: "10.2 km", duration: "52:14", kcal: 712 },
  { date: "2026-04-06", type: "Strength", distance: "—",       duration: "45:00", kcal: 268 },
  { date: "2026-04-08", type: "Run",      distance: "6.1 km",  duration: "29:47", kcal: 421 },
  { date: "2026-04-10", type: "Run",      distance: "12.4 km", duration: "63:02", kcal: 858 },
  { date: "2026-04-12", type: "Strength", distance: "—",       duration: "35:00", kcal: 214 },
  { date: "2026-04-14", type: "Run",      distance: "5.0 km",  duration: "23:11", kcal: 348 },
];

export default function ImportTab() {
  const insets = useSafeAreaInsets();
  const updateNumbers = useStore((s) => s.updateNumbers);
  const [stage, setStage] = useState<"idle" | "preview" | "imported">("idle");

  const rowCount = MOCK_ROWS.length;
  const totalKcal = MOCK_ROWS.reduce((n, r) => n + r.kcal, 0);

  const finalize = async () => {
    // In this UI-only build we just flip the model to personalized
    await updateNumbers({
      personalized: true,
      kcalPerKm: 68,
      kcalPer10minGym: 62,
      runsFitted: 175,
      rSquared: 0.99,
    });
    setStage("imported");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StickyHeader
        eyebrow="Strava CSV"
        title="Import history"
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }} testID="import-scroll">
        {stage === "idle" && (
          <>
            <View style={styles.dropzone} testID="dropzone">
              <View style={styles.dropzoneInner}>
                <Text style={styles.dropzoneTitle}>Drop your activities.csv here</Text>
                <Text style={styles.dropzoneMeta}>Export from Strava · Settings → My Account → Download Archive</Text>
                <Pressable
                  testID="pick-file-btn"
                  onPress={() => setStage("preview")}
                  style={styles.pickBtn}
                >
                  <Text style={styles.pickBtnLabel}>Choose CSV file</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.sectionDivider} />

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>WHAT WE READ</Text>
              <BulletRow text="Activity date, type, distance, moving time" />
              <BulletRow text="Average heart rate & pace where available" />
              <BulletRow text="Nothing is uploaded — all parsing happens on-device" />
            </View>
          </>
        )}

        {stage === "preview" && (
          <>
            <View style={styles.previewHead}>
              <Text style={styles.previewEyebrow}>PREVIEW · {rowCount} rows</Text>
              <Text style={styles.previewTitle}>activities.csv</Text>
              <View style={styles.previewMetaRow}>
                <MetaBlock label="Runs" value={String(MOCK_ROWS.filter(r => r.type === "Run").length)} />
                <View style={styles.metaDivider} />
                <MetaBlock label="Strength" value={String(MOCK_ROWS.filter(r => r.type === "Strength").length)} />
                <View style={styles.metaDivider} />
                <MetaBlock label="Total kcal" value={String(totalKcal)} />
              </View>
            </View>

            <View style={styles.table} testID="preview-table">
              <View style={styles.tableHeader}>
                <Text style={[styles.th, { flex: 1.2 }]}>DATE</Text>
                <Text style={[styles.th, { flex: 1 }]}>TYPE</Text>
                <Text style={[styles.th, { flex: 1 }]}>DIST</Text>
                <Text style={[styles.th, { flex: 0.9 }]}>TIME</Text>
                <Text style={[styles.th, { flex: 0.8, textAlign: "right" }]}>KCAL</Text>
              </View>
              {MOCK_ROWS.map((r, i) => (
                <View key={i} style={[styles.tr, i % 2 === 0 && styles.trAlt]} testID={`preview-row-${i}`}>
                  <Text style={[styles.td, { flex: 1.2 }]}>{r.date.slice(5)}</Text>
                  <Text style={[styles.td, { flex: 1, color: r.type === "Run" ? colors.accent : colors.ink, fontWeight: "700" }]}>{r.type}</Text>
                  <Text style={[styles.td, { flex: 1 }]}>{r.distance}</Text>
                  <Text style={[styles.td, { flex: 0.9 }]}>{r.duration}</Text>
                  <Text style={[styles.td, { flex: 0.8, textAlign: "right" }]}>{r.kcal}</Text>
                </View>
              ))}
            </View>

            <View style={styles.calloutRow}>
              <View style={styles.calloutBar} />
              <Text style={styles.calloutText}>
                Confirm to fit your personal coefficients. Backend calculations arrive in a future release; for now, we'll swap in tuned example numbers.
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <Pressable testID="cancel-import-btn" onPress={() => setStage("idle")} style={styles.ghostBtn}>
                <Text style={styles.ghostBtnLabel}>Cancel</Text>
              </Pressable>
              <Pressable testID="confirm-import-btn" onPress={finalize} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnLabel}>Fit my numbers</Text>
              </Pressable>
            </View>
          </>
        )}

        {stage === "imported" && (
          <View style={styles.doneWrap} testID="import-done">
            <Text style={styles.doneEyebrow}>PERSONALIZED</Text>
            <Text style={styles.doneTitle}>Your model is fitted.</Text>
            <View style={styles.calloutRow}>
              <View style={styles.calloutBar} />
              <Text style={styles.calloutText}>
                175 runs · R² = 0.99. Head to Fuel to review your kcal/km and kcal/10 min coefficients.
              </Text>
            </View>
            <Pressable testID="import-again-btn" onPress={() => setStage("idle")} style={styles.ghostBtn}>
              <Text style={styles.ghostBtnLabel}>Import another file</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function BulletRow({ text }: { text: string }) {
  return (
    <View style={styles.bulletRow}>
      <View style={styles.bulletDot} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

function MetaBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.metaValue}>{value}</Text>
      <Text style={styles.metaLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dropzone: {
    margin: spacing.lg,
    borderWidth: 2, borderStyle: "dashed", borderColor: colors.ink,
    backgroundColor: colors.surface,
    padding: spacing.xl,
  },
  dropzoneInner: { alignItems: "center", gap: spacing.sm },
  dropzoneTitle: {
    fontSize: 20, fontWeight: "800", color: colors.ink, textAlign: "center",
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  dropzoneMeta: { fontSize: 12, color: colors.inkMute, textAlign: "center" },
  pickBtn: { marginTop: spacing.md, backgroundColor: colors.ink, paddingVertical: 12, paddingHorizontal: 22 },
  pickBtnLabel: { color: colors.surface, fontWeight: "700", letterSpacing: 1, fontSize: 13 },

  sectionDivider: { height: 1, backgroundColor: colors.hairlineStrong, marginTop: spacing.lg },
  section: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  sectionLabel: { fontSize: 11, letterSpacing: 1.6, fontWeight: "800", color: colors.inkMute, marginBottom: spacing.md },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, marginBottom: spacing.sm },
  bulletDot: { width: 4, height: 4, backgroundColor: colors.accent, marginTop: 8 },
  bulletText: { flex: 1, fontSize: 14, color: colors.inkSoft, lineHeight: 20 },

  previewHead: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  previewEyebrow: { fontSize: 11, letterSpacing: 1.6, fontWeight: "700", color: colors.inkMute },
  previewTitle: {
    fontSize: 26, fontWeight: "800", color: colors.ink, marginTop: 4,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  previewMetaRow: { flexDirection: "row", marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.hairline, borderBottomWidth: 1, borderBottomColor: colors.hairline, paddingVertical: spacing.md },
  metaDivider: { width: 1, backgroundColor: colors.hairline, marginHorizontal: spacing.sm },
  metaValue: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  metaLabel: { fontSize: 10, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute, marginTop: 2 },

  table: { marginHorizontal: spacing.lg, marginTop: spacing.md, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.surface },
  tableHeader: { flexDirection: "row", backgroundColor: colors.bg, paddingVertical: 8, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  th: { fontSize: 10, letterSpacing: 1.2, fontWeight: "800", color: colors.inkMute },
  tr: { flexDirection: "row", paddingVertical: 10, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  trAlt: { backgroundColor: colors.bg },
  td: { fontSize: 12, color: colors.ink },

  calloutRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg, paddingHorizontal: spacing.lg },
  calloutBar: { width: 3, backgroundColor: colors.accent },
  calloutText: { flex: 1, fontSize: 13, color: colors.inkSoft, lineHeight: 18 },

  actionsRow: { flexDirection: "row", gap: spacing.sm, padding: spacing.lg },
  ghostBtn: { flex: 1, borderWidth: 1, borderColor: colors.hairline, paddingVertical: 14, alignItems: "center", backgroundColor: colors.surface },
  ghostBtnLabel: { fontSize: 13, fontWeight: "700", color: colors.ink, letterSpacing: 0.8 },
  primaryBtn: { flex: 2, backgroundColor: colors.accent, paddingVertical: 14, alignItems: "center" },
  primaryBtnLabel: { fontSize: 13, fontWeight: "800", color: colors.surface, letterSpacing: 1 },

  doneWrap: { padding: spacing.lg, paddingTop: spacing.xxl },
  doneEyebrow: { fontSize: 11, letterSpacing: 1.6, fontWeight: "700", color: colors.accent },
  doneTitle: {
    fontSize: 32, fontWeight: "800", color: colors.ink, marginTop: 4,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
});
