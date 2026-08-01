import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, Dimensions, NativeSyntheticEvent, NativeScrollEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StickyHeader from "@/src/components/StickyHeader";
import AddSessionSheet from "@/src/components/AddSessionSheet";
import SwipeableSession from "@/src/components/SwipeableSession";
import { colors, spacing } from "@/src/theme";
import { estimateKcalRange, getCategoryStyle, dayKcalDisplay, Session, useStore } from "@/src/store";
import { addDays, iso, isSameDay, shortDayName, weekDays } from "@/src/date-utils";

const today = new Date();

export default function Overview() {
  const insets = useSafeAreaInsets();
  const sessions = useStore((s) => s.sessions);
  const profile = useStore((s) => s.profile);
  const numbers = useStore((s) => s.numbers);
  const categoryStyles = useStore((s) => s.categoryStyles);
  const removeSession = useStore((s) => s.removeSession);

  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [weekIndex, setWeekIndex] = useState(0); // 0 = this week, 1 = next week
  const weekPagerRef = useRef<ScrollView | null>(null);
  const currentWeekStripRef = useRef<ScrollView | null>(null);
  const screenWidth = Dimensions.get("window").width;

  // Today's position within the current week (Monday = 0, Sunday = 6)
  const todayIndex = useMemo(() => {
    const d = today.getDay();
    return d === 0 ? 6 : d - 1;
  }, []);

  const weeks = useMemo(() => [weekDays(today), weekDays(addDays(today, 7))], []);
  const byDate: Record<string, Session[]> = useMemo(() => {
    const m: Record<string, Session[]> = {};
    for (const s of sessions) (m[s.date] = m[s.date] ?? []).push(s);
    return m;
  }, [sessions]);

  // Scroll the current-week strip so today's card is visible on first load.
  // Card 148 wide + 8 gap = 156 stride. Peek 20 px of prior day for context.
  useEffect(() => {
    const t = setTimeout(() => {
      const offset = Math.max(0, todayIndex * 156 - 20);
      currentWeekStripRef.current?.scrollTo({ x: offset, animated: false });
    }, 0);
    return () => clearTimeout(t);
  }, [todayIndex]);

  const goToWeek = (i: 0 | 1) => {
    setWeekIndex(i);
    weekPagerRef.current?.scrollTo({ x: i * screenWidth, animated: true });
  };
  const onWeekPage = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
    if (idx !== weekIndex) setWeekIndex(idx);
  };

  const todaysSessions = byDate[iso(today)] ?? [];
  const todayKcal = dayKcalDisplay(todaysSessions, profile, numbers);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StickyHeader
        eyebrow={`${shortDayName(today)} · ${today.getDate()} ${today.toLocaleString("default", { month: "short" }).toUpperCase()}`}
        title="Today"
        right={
          numbers.personalized ? (
            <View style={styles.badge} testID="personalized-badge">
              <Text style={styles.badgeText}>Personalized</Text>
            </View>
          ) : null
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 80 }} testID="overview-scroll">
        {/* Today session list — cleaner, supports multiple sessions */}
        <View style={styles.todayBlock}>
          <View style={styles.todayHead}>
            <Text style={styles.todayCount}>
              {todaysSessions.length === 0
                ? "REST DAY"
                : `${todaysSessions.length} SESSION${todaysSessions.length > 1 ? "S" : ""}`}
            </Text>
            {todayKcal && (
              <View style={styles.todayKcalWrap} testID="today-kcal">
                <Text style={styles.todayKcalValue}>{todayKcal.value}</Text>
                <Text style={styles.todayKcalLabel}>{todayKcal.label} KCAL</Text>
              </View>
            )}
          </View>

          {todaysSessions.length === 0 ? (
            <Pressable
              testID="add-today-btn"
              onPress={() => setSheetDate(iso(today))}
              style={styles.emptyCta}
            >
              <MaterialCommunityIcons name="plus" size={18} color={colors.accent} />
              <Text style={styles.emptyCtaLabel}>Add today's session</Text>
            </Pressable>
          ) : (
            <View testID="today-sessions">
              {todaysSessions.map((s) => {
                const st = getCategoryStyle(categoryStyles, s.category);
                return (
                  <SwipeableSession
                    key={s.id}
                    onDelete={() => removeSession(s.id)}
                    testID={`today-swipe-${s.id}`}
                  >
                    <Pressable
                      onPress={() => setEditingSession(s)}
                      style={styles.todayRow}
                      testID={`today-row-${s.id}`}
                    >
                      <View style={[styles.todayIcon, { backgroundColor: st.color }]}>
                        <MaterialCommunityIcons name={st.icon as any} size={20} color="#fff" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.todayRowTitle}>
                          {s.type === "run" ? "Run" : "Strength"}
                          <Text style={styles.todayRowDivider}>  ·  </Text>
                          <Text style={[styles.todayRowCategory, { color: st.color }]}>{s.category}</Text>
                        </Text>
                        {s.note ? <Text style={styles.todayRowNote}>{s.note}</Text> : null}
                      </View>
                      <View style={styles.todayRowRight}>
                        <Text style={styles.todayRowValue}>
                          {s.type === "run" ? `${s.distanceKm}` : `${s.durationMin}`}
                        </Text>
                        <Text style={styles.todayRowUnit}>{s.type === "run" ? "km" : "min"}</Text>
                      </View>
                    </Pressable>
                  </SwipeableSession>
                );
              })}

              <Pressable
                testID="add-another-today-btn"
                onPress={() => setSheetDate(iso(today))}
                style={styles.addAnother}
              >
                <MaterialCommunityIcons name="plus" size={16} color={colors.accent} />
                <Text style={styles.addAnotherLabel}>Add another session</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.sectionDivider} />

        {/* Weekly strip — swipe left/right between current and next week */}
        <View style={styles.section}>
          <View style={styles.weekTabs}>
            <Pressable onPress={() => goToWeek(0)} style={styles.weekTab} testID="week-tab-current">
              <Text style={[styles.weekTabLabel, weekIndex === 0 && styles.weekTabLabelActive]}>
                This week
              </Text>
              {weekIndex === 0 && <View style={styles.weekTabUnderline} />}
            </Pressable>
            <Pressable onPress={() => goToWeek(1)} style={styles.weekTab} testID="week-tab-next">
              <Text style={[styles.weekTabLabel, weekIndex === 1 && styles.weekTabLabelActive]}>
                Next week
              </Text>
              {weekIndex === 1 && <View style={styles.weekTabUnderline} />}
            </Pressable>
          </View>

          <ScrollView
            ref={weekPagerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onWeekPage}
            testID="week-pager"
          >
            {weeks.map((week, wi) => (
              <View key={wi} style={{ width: screenWidth }}>
                <ScrollView
                  ref={wi === 0 ? currentWeekStripRef : undefined}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
                  testID={`week-strip-${wi}`}
                >
                  {week.map((d) => {
                    const dISO = iso(d);
                    const sess = byDate[dISO] ?? [];
                    const isToday = isSameDay(d, today);
                    const dayKcal = dayKcalDisplay(sess, profile, numbers);
                    return (
                      <Pressable
                        key={dISO}
                        onPress={() => setSheetDate(dISO)}
                        style={[styles.dayCard, isToday && styles.dayCardActive]}
                        testID={`day-card-${dISO}`}
                      >
                        <Text style={[styles.dayLabel, isToday && styles.dayLabelActive]}>
                          {shortDayName(d)} {d.getDate()}{isToday ? " · TODAY" : ""}
                        </Text>
                        {sess.length === 0 ? (
                          <>
                            <Text style={styles.restLine}>Rest day</Text>
                            <View style={styles.addLine}>
                              <Text style={styles.addLineText}>+ Add session</Text>
                            </View>
                          </>
                        ) : (
                          <View style={{ flex: 1, justifyContent: "space-between" }}>
                            <View>
                              {sess.map((s) => {
                                const st = getCategoryStyle(categoryStyles, s.category);
                                return (
                                  <SwipeableSession
                                    key={s.id}
                                    onDelete={() => removeSession(s.id)}
                                    compact
                                    testID={`week-swipe-${s.id}`}
                                  >
                                    <View style={styles.sessionBlock}>
                                      <View style={styles.dayHead}>
                                        <View style={[styles.dayIcon, { backgroundColor: st.color }]}>
                                          <MaterialCommunityIcons name={st.icon as any} size={12} color="#fff" />
                                        </View>
                                        <Text style={styles.dayType}>
                                          {s.type === "run" ? "Run" : "Strength"}
                                        </Text>
                                      </View>
                                      <Text style={[styles.dayCategory, { color: st.color }]}>{s.category}</Text>
                                      <Text style={styles.daySub}>
                                        {s.type === "run"
                                          ? `${s.distanceKm} km`
                                          : `${s.durationMin} min`}
                                      </Text>
                                    </View>
                                  </SwipeableSession>
                                );
                              })}
                            </View>
                            <Text style={styles.addLineTextSmall}>+ Add another</Text>
                          </View>
                        )}
                        {dayKcal && (
                          <View style={styles.dayTotal} testID={`day-total-${dISO}`}>
                            <Text style={styles.dayTotalLabel}>{dayKcal.label}</Text>
                            <Text style={styles.dayTotalValue}>{dayKcal.value}</Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ))}
          </ScrollView>
        </View>

        <View style={styles.sectionDivider} />

        {/* Model status */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>MODEL STATUS</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>
                {numbers.personalized ? `Personalized — ${numbers.runsFitted} runs` : "Generic formulas"}
              </Text>
            </View>
          </View>
          {numbers.personalized ? (
            <View style={styles.calloutRow}>
              <View style={styles.calloutBar} />
              <Text style={styles.calloutText}>
                Fitted on your last 6 months (R² = {numbers.rSquared}).
              </Text>
            </View>
          ) : (
            <View style={styles.calloutRow}>
              <View style={styles.calloutBar} />
              <Text style={styles.calloutText}>
                Import a Strava CSV in the Import tab to personalise your numbers.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <AddSessionSheet
        visible={!!sheetDate}
        dateISO={sheetDate}
        onClose={() => setSheetDate(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  heroKcal: {
    fontSize: 30, fontWeight: "800", color: colors.ink, letterSpacing: -0.5,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  heroKcalUnit: { fontSize: 16, fontWeight: "700", color: colors.inkSoft },

  // Today block — replaces the single-session hero
  todayBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  todayHead: {
    flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  todayCount: { fontSize: 11, letterSpacing: 1.6, fontWeight: "800", color: colors.inkMute, paddingTop: 4 },
  todayKcalWrap: { alignItems: "flex-end" },
  todayKcalValue: {
    fontSize: 30, fontWeight: "800", color: colors.ink, letterSpacing: -0.5, lineHeight: 32,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  todayKcalLabel: { fontSize: 10, letterSpacing: 1.4, fontWeight: "800", color: colors.inkMute, marginTop: 2 },
  todayRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1, borderTopColor: colors.hairline,
    backgroundColor: colors.bg,
  },
  todayIcon: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
  },
  todayRowTitle: { fontSize: 16, fontWeight: "800", color: colors.ink },
  todayRowDivider: { color: colors.hairline, fontWeight: "400" },
  todayRowCategory: { fontSize: 16, fontWeight: "800" },
  todayRowNote: { fontSize: 12, color: colors.inkMute, marginTop: 2 },
  todayRowRight: { alignItems: "flex-end" },
  todayRowValue: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  todayRowUnit: { fontSize: 11, letterSpacing: 1.2, fontWeight: "700", color: colors.inkMute },
  emptyCta: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderTopWidth: 1, borderTopColor: colors.hairline,
    paddingVertical: spacing.lg,
  },
  emptyCtaLabel: { fontSize: 15, fontWeight: "700", color: colors.accent },
  addAnother: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderTopWidth: 1, borderTopColor: colors.hairline,
    paddingVertical: spacing.md,
  },
  addAnotherLabel: { fontSize: 13, fontWeight: "700", color: colors.accent },
  calloutRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md, alignItems: "stretch" },
  calloutBar: { width: 3, backgroundColor: colors.accent },
  calloutText: { flex: 1, fontSize: 13, color: colors.inkSoft, lineHeight: 18 },
  noteText: { marginTop: spacing.md, fontSize: 13, color: colors.inkSoft, fontStyle: "italic" },
  linkBtn: { marginTop: spacing.lg, alignSelf: "flex-start" },
  linkBtnText: { fontSize: 13, color: colors.accent, textDecorationLine: "underline", fontWeight: "700" },
  restText: {
    fontSize: 28, fontWeight: "800", color: colors.rest, letterSpacing: -0.5,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  addTodayBtn: { marginTop: spacing.lg, alignSelf: "flex-start", borderBottomWidth: 1, borderBottomColor: colors.accent, paddingBottom: 2 },
  addTodayLabel: { fontSize: 15, fontWeight: "700", color: colors.accent },

  sectionDivider: { height: 1, backgroundColor: colors.hairlineStrong },
  section: { paddingTop: spacing.md, paddingBottom: spacing.md },
  weekTabs: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
    marginBottom: spacing.md,
  },
  weekTab: { paddingVertical: 6 },
  weekTabLabel: {
    fontSize: 13, fontWeight: "700", color: colors.inkMute,
    letterSpacing: 0.4,
  },
  weekTabLabelActive: { color: colors.ink },
  weekTabUnderline: {
    marginTop: 4, height: 2, width: 24, backgroundColor: colors.accent,
  },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionTitle: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  sectionMeta: { fontSize: 12, color: colors.inkMute, letterSpacing: 0.8, fontWeight: "700" },
  sectionLabel: { fontSize: 11, letterSpacing: 1.6, fontWeight: "800", color: colors.inkMute, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },

  dayCard: {
    width: 148,
    minHeight: 180,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: spacing.md,
    paddingBottom: 28,
    backgroundColor: colors.surface,
    position: "relative",
  },
  dayCardActive: { borderColor: colors.accent, borderWidth: 2 },
  dayLabel: { fontSize: 10, letterSpacing: 1.4, fontWeight: "700", color: colors.inkMute, marginBottom: spacing.sm },
  dayLabelActive: { color: colors.ink },
  restLine: { flex: 1, fontSize: 14, color: colors.rest, marginTop: spacing.sm },
  addLine: { marginTop: "auto" },
  addLineText: { fontSize: 12, fontWeight: "700", color: colors.accent },
  addLineTextSmall: { fontSize: 11, fontWeight: "700", color: colors.accent, marginTop: spacing.sm },
  dayHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  dayIcon: { width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  dayType: { fontSize: 14, fontWeight: "800", color: colors.ink },
  dayCategory: { fontSize: 12, marginTop: 2, fontWeight: "700" },
  daySub: { fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  sessionBlock: { marginBottom: 8, backgroundColor: colors.surface },

  dayTotal: {
    position: "absolute",
    right: 8,
    bottom: 6,
    alignItems: "flex-end",
  },
  dayTotalLabel: {
    fontSize: 8,
    letterSpacing: 1,
    fontWeight: "800",
    color: colors.inkMute,
  },
  dayTotalValue: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  dayKcal: { fontSize: 12, color: colors.accent, marginTop: 4, fontWeight: "700" },

  badge: { borderWidth: 1, borderColor: colors.accent, paddingHorizontal: spacing.sm, paddingVertical: 4, backgroundColor: colors.accentSoft },
  badgeText: { fontSize: 10, fontWeight: "700", color: colors.accent, letterSpacing: 0.6 },

  statusRow: { paddingHorizontal: spacing.lg },
  statusBadge: { alignSelf: "flex-start", borderWidth: 1, borderColor: colors.accent, paddingHorizontal: spacing.sm, paddingVertical: 6, backgroundColor: colors.accentSoft },
  statusBadgeText: { color: colors.accent, fontWeight: "700", fontSize: 12 },
});
