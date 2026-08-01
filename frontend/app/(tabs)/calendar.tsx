import { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StickyHeader from "@/src/components/StickyHeader";
import AddSessionSheet from "@/src/components/AddSessionSheet";
import { colors, spacing } from "@/src/theme";
import { estimateKcalRange, Session, useStore } from "@/src/store";
import { iso, isSameDay, isSameMonth, monthMatrix, monthName } from "@/src/date-utils";

const WEEK_LABELS = ["M","T","W","T","F","S","S"];

export default function CalendarTab() {
  const insets = useSafeAreaInsets();
  const sessions = useStore((s) => s.sessions);
  const profile = useStore((s) => s.profile);
  const numbers = useStore((s) => s.numbers);

  const [anchor, setAnchor] = useState(new Date());
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [selected, setSelected] = useState<Date>(new Date());

  const matrix = useMemo(() => monthMatrix(anchor), [anchor]);
  const byDate = useMemo(() => {
    const m: Record<string, Session[]> = {};
    for (const s of sessions) (m[s.date] = m[s.date] ?? []).push(s);
    return m;
  }, [sessions]);

  const monthKcal = useMemo(() => {
    let lo = 0, hi = 0, count = 0;
    for (const d of matrix) {
      if (!isSameMonth(d, anchor)) continue;
      for (const s of byDate[iso(d)] ?? []) {
        const [a, b] = estimateKcalRange(s, profile, numbers);
        lo += a; hi += b; count += 1;
      }
    }
    return { lo, hi, count };
  }, [matrix, byDate, anchor, profile, numbers]);

  const shiftMonth = (n: number) => {
    const next = new Date(anchor);
    next.setMonth(next.getMonth() + n);
    setAnchor(next);
  };

  const selectedSessions = byDate[iso(selected)] ?? [];

  const screenWidth = Dimensions.get("window").width;
  const gridPadding = spacing.lg * 2;
  const cellSize = Math.floor((screenWidth - gridPadding) / 7);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StickyHeader
        eyebrow="Monthly view"
        title={`${monthName(anchor.getMonth())} ${anchor.getFullYear()}`}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }} testID="calendar-scroll">
        {/* Month nav */}
        <View style={styles.navRow}>
          <Pressable testID="prev-month" onPress={() => shiftMonth(-1)} style={styles.navBtn}>
            <Text style={styles.navBtnLabel}>‹ Prev</Text>
          </Pressable>
          <Text style={styles.monthMeta}>
            {monthKcal.count} sessions · {monthKcal.lo}–{monthKcal.hi} kcal
          </Text>
          <Pressable testID="next-month" onPress={() => shiftMonth(1)} style={styles.navBtn}>
            <Text style={styles.navBtnLabel}>Next ›</Text>
          </Pressable>
        </View>

        {/* Weekday header */}
        <View style={[styles.weekRow, { paddingHorizontal: spacing.lg }]}>
          {WEEK_LABELS.map((w, i) => (
            <View key={i} style={{ width: cellSize, alignItems: "center" }}>
              <Text style={styles.weekLabel}>{w}</Text>
            </View>
          ))}
        </View>

        {/* Grid */}
        <View style={[styles.grid, { paddingHorizontal: spacing.lg }]} testID="calendar-grid">
          {matrix.map((d, idx) => {
            const dISO = iso(d);
            const sess = byDate[dISO] ?? [];
            const outside = !isSameMonth(d, anchor);
            const isToday = isSameDay(d, new Date());
            const isSelected = isSameDay(d, selected);
            return (
              <Pressable
                key={idx}
                onPress={() => setSelected(d)}
                style={[
                  styles.cell,
                  { width: cellSize, minHeight: cellSize + 18 },
                  isSelected && styles.cellSelected,
                ]}
                testID={`cal-day-${dISO}`}
              >
                <Text style={[
                  styles.cellDate,
                  outside && styles.cellDateOutside,
                  isToday && styles.cellDateToday,
                ]}>{d.getDate()}</Text>
                <View style={styles.cellSessions}>
                  {sess.slice(0, 2).map((s) => {
                    const isRun = s.type === "run";
                    const label = isRun ? `${s.distanceKm}k` : `${s.durationMin}m`;
                    return (
                      <View
                        key={s.id}
                        style={[styles.pill, isRun ? styles.pillRun : styles.pillStrength]}
                      >
                        <Text style={[styles.pillText, isRun ? styles.pillTextRun : styles.pillTextStrength]} numberOfLines={1}>
                          {label}
                        </Text>
                      </View>
                    );
                  })}
                  {sess.length > 2 && (
                    <Text style={styles.moreText}>+{sess.length - 2}</Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendPill, styles.pillRun]}>
              <Text style={[styles.legendPillText, styles.pillTextRun]}>10k</Text>
            </View>
            <Text style={styles.legendText}>Run (km)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendPill, styles.pillStrength]}>
              <Text style={[styles.legendPillText, styles.pillTextStrength]}>45m</Text>
            </View>
            <Text style={styles.legendText}>Strength (min)</Text>
          </View>
        </View>

        <View style={styles.sectionDivider} />

        {/* Selected day */}
        <View style={styles.detail}>
          <Text style={styles.detailEyebrow}>{iso(selected).toUpperCase()}</Text>
          <Text style={styles.detailTitle}>
            {selectedSessions.length === 0 ? "Rest day" : `${selectedSessions.length} session${selectedSessions.length > 1 ? "s" : ""}`}
          </Text>

          {selectedSessions.map((s) => {
            const [lo, hi] = estimateKcalRange(s, profile, numbers);
            return (
              <View key={s.id} style={styles.detailCard} testID={`detail-${s.id}`}>
                <Text style={styles.detailType}>
                  {s.type === "run" ? "Run" : "Strength"} · {s.type === "run" ? `${s.distanceKm} km` : `${s.durationMin} min`}
                </Text>
                <Text style={styles.detailCategory}>{s.category}</Text>
                {s.note ? <Text style={styles.detailSub}>{s.note}</Text> : null}
                <Text style={styles.detailKcal}>{lo}–{hi} kcal</Text>
              </View>
            );
          })}

          <Pressable
            testID="add-selected-btn"
            onPress={() => setSheetDate(iso(selected))}
            style={styles.addBtn}
          >
            <Text style={styles.addBtnLabel}>+ Add session on {iso(selected)}</Text>
          </Pressable>
        </View>
      </ScrollView>

      <AddSessionSheet visible={!!sheetDate} dateISO={sheetDate} onClose={() => setSheetDate(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  navBtn: { paddingVertical: 6, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.hairline },
  navBtnLabel: { fontSize: 12, fontWeight: "700", color: colors.ink },
  monthMeta: { flex: 1, textAlign: "center", fontSize: 12, color: colors.inkMute, letterSpacing: 0.6, fontWeight: "700" },

  weekRow: { flexDirection: "row", marginTop: spacing.sm, marginBottom: spacing.xs },
  weekLabel: { fontSize: 10, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute },

  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.hairline,
    padding: 4,
  },
  cellSelected: { backgroundColor: colors.accentSoft, borderColor: colors.accent, borderWidth: 2 },
  cellDate: { fontSize: 12, color: colors.ink, fontWeight: "700" },
  cellDateOutside: { color: colors.hairline },
  cellDateToday: { color: colors.accent },
  cellSessions: { marginTop: "auto", gap: 2, alignItems: "flex-start" },
  pill: {
    paddingHorizontal: 4, paddingVertical: 1,
    borderWidth: 1,
    minWidth: 24,
    alignItems: "center",
  },
  pillRun: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  pillStrength: { borderColor: colors.ink, backgroundColor: colors.surface },
  pillText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.2 },
  pillTextRun: { color: colors.accent },
  pillTextStrength: { color: colors.ink },
  moreText: { fontSize: 9, fontWeight: "700", color: colors.inkMute },

  legend: { flexDirection: "row", gap: spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendPill: { paddingHorizontal: 5, paddingVertical: 1, borderWidth: 1 },
  legendPillText: { fontSize: 9, fontWeight: "800" },
  legendText: { fontSize: 12, color: colors.inkSoft },

  sectionDivider: { height: 1, backgroundColor: colors.hairlineStrong, marginTop: spacing.sm },

  detail: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  detailEyebrow: { fontSize: 11, letterSpacing: 1.6, fontWeight: "700", color: colors.inkMute },
  detailTitle: {
    fontSize: 22, fontWeight: "800", color: colors.ink, marginTop: 4,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  detailCard: {
    marginTop: spacing.md, borderWidth: 1, borderColor: colors.hairline, padding: spacing.md, backgroundColor: colors.surface,
  },
  detailType: { fontSize: 15, fontWeight: "800", color: colors.ink },
  detailCategory: { fontSize: 13, color: colors.accent, marginTop: 2, fontWeight: "700" },
  detailSub: { fontSize: 13, color: colors.inkSoft, marginTop: 2, textTransform: "capitalize" },
  detailKcal: { fontSize: 13, color: colors.accent, marginTop: 4, fontWeight: "700" },

  addBtn: { marginTop: spacing.lg, borderWidth: 1, borderColor: colors.ink, paddingVertical: 12, alignItems: "center" },
  addBtnLabel: { fontSize: 13, fontWeight: "700", color: colors.ink, letterSpacing: 0.8 },
});
