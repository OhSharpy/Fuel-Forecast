import { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StickyHeader from "@/src/components/StickyHeader";
import AddSessionSheet from "@/src/components/AddSessionSheet";
import { colors, spacing } from "@/src/theme";
import { estimateKcalRange, getCategoryStyle, Session, useStore } from "@/src/store";
import { iso, isSameDay, shortDayName, weekDays } from "@/src/date-utils";

const today = new Date();

export default function Overview() {
  const insets = useSafeAreaInsets();
  const sessions = useStore((s) => s.sessions);
  const profile = useStore((s) => s.profile);
  const numbers = useStore((s) => s.numbers);
  const categoryStyles = useStore((s) => s.categoryStyles);
  const removeSession = useStore((s) => s.removeSession);

  const [sheetDate, setSheetDate] = useState<string | null>(null);

  const days = useMemo(() => weekDays(today), []);
  const byDate: Record<string, Session[]> = useMemo(() => {
    const m: Record<string, Session[]> = {};
    for (const s of sessions) (m[s.date] = m[s.date] ?? []).push(s);
    return m;
  }, [sessions]);

  const todaysSessions = byDate[iso(today)] ?? [];
  const first = todaysSessions[0];

  const heroTitle = first
    ? first.type === "run"
      ? `${first.category} run · ${first.distanceKm}km`
      : `${first.category} · ${first.durationMin}min`
    : "Rest day";

  const heroKcal = first ? estimateKcalRange(first, profile, numbers) : null;

  // Weekly total
  // Weekly kcal totals — retained internally in case we surface it elsewhere later
  const _weekTotal = useMemo(() => {
    let lo = 0, hi = 0;
    for (const d of days) {
      for (const s of byDate[iso(d)] ?? []) {
        const [a, b] = estimateKcalRange(s, profile, numbers);
        lo += a; hi += b;
      }
    }
    return { lo, hi };
  }, [days, byDate, profile, numbers]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StickyHeader
        eyebrow={`TODAY · ${shortDayName(today)} ${today.getDate()}`}
        title={heroTitle}
        right={
          numbers.personalized ? (
            <View style={styles.badge} testID="personalized-badge">
              <Text style={styles.badgeText}>Personalized</Text>
            </View>
          ) : null
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 80 }} testID="overview-scroll">
        <View style={styles.hero}>
          {heroKcal ? (
            <>
              <Text style={styles.heroKcal} testID="hero-kcal">
                {heroKcal[0]}–{heroKcal[1]} <Text style={styles.heroKcalUnit}>kcal</Text>
              </Text>
              <View style={styles.calloutRow}>
                <View style={styles.calloutBar} />
                <Text style={styles.calloutText}>
                  Additive to your tracked baseline — not a full calorie total.
                </Text>
              </View>
              {first?.note ? <Text style={styles.noteText}>{first.note}</Text> : null}
              <Pressable
                testID="remove-today-btn"
                onPress={() => first && removeSession(first.id)}
                style={styles.linkBtn}
              >
                <Text style={styles.linkBtnText}>Remove today's session</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.restText}>No session planned</Text>
              <Pressable
                testID="add-today-btn"
                onPress={() => setSheetDate(iso(today))}
                style={styles.addTodayBtn}
              >
                <Text style={styles.addTodayLabel}>+ Add today's session</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.sectionDivider} />

        {/* This Week */}
        <View style={styles.section}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
            testID="week-strip"
          >
            {days.map((d) => {
              const dISO = iso(d);
              const sess = byDate[dISO] ?? [];
              const isToday = isSameDay(d, today);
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
                          const [lo, hi] = estimateKcalRange(s, profile, numbers);
                          return (
                            <View key={s.id} style={{ marginBottom: 8 }}>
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
                              <Text style={styles.dayKcal}>{lo}–{hi} kcal</Text>
                            </View>
                          );
                        })}
                      </View>
                      <Text style={styles.addLineTextSmall}>+ Add another</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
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
  section: { paddingTop: spacing.xl, paddingBottom: spacing.md },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionTitle: {
    fontSize: 22, fontWeight: "800", color: colors.ink,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  sectionMeta: { fontSize: 12, color: colors.inkMute, letterSpacing: 0.8, fontWeight: "700" },
  sectionLabel: { fontSize: 11, letterSpacing: 1.6, fontWeight: "800", color: colors.inkMute, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },

  dayCard: {
    width: 148,
    minHeight: 168,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: spacing.md,
    backgroundColor: colors.surface,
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
  dayKcal: { fontSize: 12, color: colors.accent, marginTop: 4, fontWeight: "700" },

  badge: { borderWidth: 1, borderColor: colors.accent, paddingHorizontal: spacing.sm, paddingVertical: 4, backgroundColor: colors.accentSoft },
  badgeText: { fontSize: 10, fontWeight: "700", color: colors.accent, letterSpacing: 0.6 },

  statusRow: { paddingHorizontal: spacing.lg },
  statusBadge: { alignSelf: "flex-start", borderWidth: 1, borderColor: colors.accent, paddingHorizontal: spacing.sm, paddingVertical: 6, backgroundColor: colors.accentSoft },
  statusBadgeText: { color: colors.accent, fontWeight: "700", fontSize: 12 },
});
