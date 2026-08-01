import { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StickyHeader from "@/src/components/StickyHeader";
import AddSessionSheet from "@/src/components/AddSessionSheet";
import CategoryStyleSheet from "@/src/components/CategoryStyleSheet";
import SwipeableSession from "@/src/components/SwipeableSession";
import { colors, spacing } from "@/src/theme";
import { estimateKcalRange, getCategoryStyle, dayKcalDisplay, Session, useStore } from "@/src/store";
import { iso, isSameDay, isSameMonth, monthMatrix, monthName } from "@/src/date-utils";

const WEEK_LABELS = ["M","T","W","T","F","S","S"];

export default function CalendarTab() {
  const insets = useSafeAreaInsets();
  const sessions = useStore((s) => s.sessions);
  const profile = useStore((s) => s.profile);
  const numbers = useStore((s) => s.numbers);
  const categoryStyles = useStore((s) => s.categoryStyles);
  const removeSession = useStore((s) => s.removeSession);

  const [anchor, setAnchor] = useState(new Date());
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [selected, setSelected] = useState<Date>(new Date());
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(true);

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

  // Categories actually in use (across all sessions), preserving first-seen order
  const usedCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const s of sessions) {
      if (!seen.has(s.category)) { seen.add(s.category); list.push(s.category); }
    }
    return list;
  }, [sessions]);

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
            <Text style={styles.navBtnLabel}>‹</Text>
          </Pressable>
          <Text style={styles.monthMeta}>
            {monthKcal.count} sessions · {monthKcal.lo}–{monthKcal.hi} kcal
          </Text>
          <Pressable testID="next-month" onPress={() => shiftMonth(1)} style={styles.navBtn}>
            <Text style={styles.navBtnLabel}>›</Text>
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

        {/* Clean grid — no borders, colored dots per session */}
        <View style={[styles.grid, { paddingHorizontal: spacing.lg }]} testID="calendar-grid">
          {matrix.map((d, idx) => {
            const dISO = iso(d);
            const sess = byDate[dISO] ?? [];
            const outside = !isSameMonth(d, anchor);
            const isToday = isSameDay(d, new Date());
            const isSelected = isSameDay(d, selected);
            const dayKcal = dayKcalDisplay(sess, profile, numbers);
            return (
              <Pressable
                key={idx}
                onPress={() => setSelected(d)}
                style={[
                  styles.cell,
                  { width: cellSize, height: cellSize + 10 },
                ]}
                testID={`cal-day-${dISO}`}
              >
                <View style={[
                  styles.dateWrap,
                  isSelected && styles.dateWrapSelected,
                  isToday && !isSelected && styles.dateWrapToday,
                ]}>
                  <Text style={[
                    styles.cellDate,
                    outside && styles.cellDateOutside,
                    isToday && styles.cellDateToday,
                    isSelected && styles.cellDateSelected,
                  ]}>{d.getDate()}</Text>
                </View>
                <View style={styles.cellDotsRow}>
                  {sess.slice(0, 3).map((s) => {
                    const st = getCategoryStyle(categoryStyles, s.category);
                    return (
                      <View
                        key={s.id}
                        style={[styles.cellDot, { backgroundColor: st.color, opacity: outside ? 0.25 : 1 }]}
                      />
                    );
                  })}
                </View>
                {dayKcal && !outside && (
                  <Text style={styles.cellTotal} testID={`cell-total-${dISO}`}>
                    {dayKcal.value}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Categories — customise colour + icon (collapsible) */}
        <View style={styles.section}>
          <Pressable
            onPress={() => setCategoriesOpen((v) => !v)}
            style={styles.sectionHead}
            testID="categories-toggle"
            hitSlop={8}
          >
            <View style={styles.sectionHeadLeft}>
              <MaterialCommunityIcons
                name={categoriesOpen ? "chevron-down" : "chevron-right"}
                size={18}
                color={colors.inkMute}
              />
              <Text style={styles.sectionLabel}>CATEGORIES</Text>
              <Text style={styles.sectionCount}>{usedCategories.length}</Text>
            </View>
            <Text style={styles.sectionHint}>{categoriesOpen ? "Tap to customise" : "Show"}</Text>
          </Pressable>

          {categoriesOpen && (
            <View style={styles.catList} testID="categories-list">
              {usedCategories.map((cat) => {
                const st = getCategoryStyle(categoryStyles, cat);
                const count = sessions.filter((s) => s.category === cat).length;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setEditingCategory(cat)}
                    style={styles.catRow}
                    testID={`cat-row-${cat}`}
                  >
                    <View style={[styles.catIcon, { backgroundColor: st.color }]}>
                      <MaterialCommunityIcons name={st.icon as any} size={16} color="#fff" />
                    </View>
                    <Text style={styles.catName}>{cat}</Text>
                    <Text style={styles.catCount}>{count}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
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
            const st = getCategoryStyle(categoryStyles, s.category);
            return (
              <SwipeableSession
                key={s.id}
                onDelete={() => removeSession(s.id)}
                testID={`swipe-${s.id}`}
              >
                <View style={styles.detailCard} testID={`detail-${s.id}`}>
                  <View style={[styles.detailIcon, { backgroundColor: st.color }]}>
                    <MaterialCommunityIcons name={st.icon as any} size={18} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailType}>
                      {s.type === "run" ? "Run" : "Strength"} · {s.type === "run" ? `${s.distanceKm} km` : `${s.durationMin} min`}
                    </Text>
                    <Text style={[styles.detailCategory, { color: st.color }]}>{s.category}</Text>
                    {s.note ? <Text style={styles.detailSub}>{s.note}</Text> : null}
                    <Text style={styles.detailKcal}>{lo}–{hi} kcal</Text>
                  </View>
                </View>
              </SwipeableSession>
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
      <CategoryStyleSheet
        visible={!!editingCategory}
        category={editingCategory}
        onClose={() => setEditingCategory(null)}
      />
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
  navBtn: { paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.hairline },
  navBtnLabel: { fontSize: 16, fontWeight: "700", color: colors.ink },
  monthMeta: { flex: 1, textAlign: "center", fontSize: 11, color: colors.inkMute, letterSpacing: 0.6, fontWeight: "700" },

  weekRow: { flexDirection: "row", marginTop: spacing.sm, marginBottom: spacing.xs, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  weekLabel: { fontSize: 10, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute },

  grid: { flexDirection: "row", flexWrap: "wrap", paddingTop: spacing.sm },
  cell: { alignItems: "center", justifyContent: "flex-start", paddingTop: 4, position: "relative" },
  dateWrap: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  dateWrapToday: {
    borderWidth: 1.5, borderColor: colors.accent,
  },
  dateWrapSelected: {
    backgroundColor: colors.ink,
  },
  cellDate: { fontSize: 13, color: colors.ink, fontWeight: "600" },
  cellDateOutside: { color: colors.hairline },
  cellDateToday: { color: colors.accent, fontWeight: "800" },
  cellDateSelected: { color: colors.surface, fontWeight: "800" },
  cellDotsRow: { flexDirection: "row", gap: 3, marginTop: 4, height: 6, alignItems: "center" },
  cellDot: { width: 5, height: 5, borderRadius: 3 },
  cellTotal: {
    position: "absolute",
    right: 2,
    bottom: 2,
    fontSize: 9,
    fontWeight: "800",
    color: colors.inkSoft,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },

  section: { paddingTop: spacing.xl, paddingBottom: spacing.md },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  sectionLabel: { fontSize: 11, letterSpacing: 1.6, fontWeight: "800", color: colors.inkMute },
  sectionCount: {
    marginLeft: 6,
    fontSize: 11, fontWeight: "800", color: colors.inkMute,
    backgroundColor: colors.hairline, paddingHorizontal: 6, paddingVertical: 1,
    minWidth: 20, textAlign: "center",
  },
  sectionHint: { fontSize: 11, color: colors.inkMute, fontStyle: "italic" },
  catList: {
    marginHorizontal: spacing.lg,
    borderTopWidth: 1, borderTopColor: colors.hairline,
  },
  catRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.hairline,
  },
  catIcon: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  catName: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.ink },
  catCount: { fontSize: 12, color: colors.inkMute, fontWeight: "700" },

  sectionDivider: { height: 1, backgroundColor: colors.hairlineStrong, marginTop: spacing.md },

  detail: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  detailEyebrow: { fontSize: 11, letterSpacing: 1.6, fontWeight: "700", color: colors.inkMute },
  detailTitle: {
    fontSize: 22, fontWeight: "800", color: colors.ink, marginTop: 4,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  detailCard: {
    marginTop: spacing.md,
    borderWidth: 1, borderColor: colors.hairline,
    padding: spacing.md, backgroundColor: colors.surface,
    flexDirection: "row", gap: spacing.md,
  },
  detailIcon: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
  },
  detailType: { fontSize: 15, fontWeight: "800", color: colors.ink },
  detailCategory: { fontSize: 13, marginTop: 2, fontWeight: "700" },
  detailSub: { fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  detailKcal: { fontSize: 13, color: colors.accent, marginTop: 4, fontWeight: "700" },

  addBtn: { marginTop: spacing.lg, borderWidth: 1, borderColor: colors.ink, paddingVertical: 12, alignItems: "center" },
  addBtnLabel: { fontSize: 13, fontWeight: "700", color: colors.ink, letterSpacing: 0.8 },
});
