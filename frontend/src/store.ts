import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "./nano-store";

export type ActivityType = "run" | "strength";
export type Effort = "easy" | "moderate" | "hard";

// Preset categories per activity type. `Custom` unlocks the freeform text field.
export const RUN_CATEGORIES = ["Easy", "Long", "Recovery", "Tempo", "Threshold", "Intervals", "Race", "Custom"] as const;
export const STRENGTH_CATEGORIES = ["Push", "Pull", "Legs", "Upper", "Lower", "Full body", "Core", "Custom"] as const;

// Each preset maps to a default effort multiplier so kcal still work.
export const RUN_EFFORT: Record<string, Effort> = {
  Easy: "easy", Long: "easy", Recovery: "easy",
  Tempo: "moderate",
  Threshold: "hard", Intervals: "hard", Race: "hard",
};
export const STRENGTH_EFFORT: Record<string, Effort> = {
  Push: "moderate", Pull: "moderate", Upper: "moderate",
  Legs: "hard", Lower: "hard", "Full body": "hard",
  Core: "easy",
};

export function defaultEffortFor(type: ActivityType, category: string): Effort {
  if (type === "run") return RUN_EFFORT[category] ?? "moderate";
  return STRENGTH_EFFORT[category] ?? "moderate";
}

export interface Session {
  id: string;
  date: string;         // ISO yyyy-mm-dd
  type: ActivityType;
  category: string;     // preset label OR user's freeform text
  // Run
  distanceKm?: number;
  paceLabel?: string;
  // Strength
  durationMin?: number;
  effort: Effort;
  note?: string;
}

export interface Profile {
  name: string;
  weightKg: number;
  age: number;
  sex: "M" | "F";
  bmr?: number; // kcal/day, optional — user can enter from their watch
  includeBmrInTotals?: boolean; // display preference for daily totals in Overview/Calendar
}

export interface PersonalNumbers {
  personalized: boolean;
  kcalPerKm: number;         // running
  kcalPer10minGym: number;   // strength
  runsFitted: number;
  rSquared: number;
}

// Category visual styling — customisable per category (color + MaterialCommunityIcons icon name)
export interface CategoryStyle {
  color: string;
  icon: string;
}

// Colour palette exposed for the picker
export const CATEGORY_COLORS = [
  "#B4241C", // deep red (accent)
  "#E76F1B", // orange (e.g. long run)
  "#C89321", // amber
  "#4E7A3B", // green
  "#2E7D74", // teal
  "#2E5C9E", // blue
  "#6C3F9E", // purple
  "#1F1F1F", // charcoal
] as const;

// Icon options from MaterialCommunityIcons
export const CATEGORY_ICONS = [
  "run", "run-fast", "shoe-print", "walk",
  "weight-lifter", "dumbbell", "arm-flex", "yoga",
  "heart-pulse", "lightning-bolt", "fire", "trophy",
  "mountain", "timer-sand", "star-four-points", "target",
] as const;

const defaultCategoryStyles: Record<string, CategoryStyle> = {
  // Runs
  Easy:      { color: "#4E7A3B", icon: "shoe-print" },
  Long:      { color: "#E76F1B", icon: "run-fast" },
  Recovery:  { color: "#2E7D74", icon: "walk" },
  Tempo:     { color: "#C89321", icon: "lightning-bolt" },
  Threshold: { color: "#B4241C", icon: "fire" },
  Intervals: { color: "#6C3F9E", icon: "timer-sand" },
  Race:      { color: "#B4241C", icon: "trophy" },
  // Strength
  Push:       { color: "#2E5C9E", icon: "arm-flex" },
  Pull:       { color: "#2E7D74", icon: "arm-flex" },
  Legs:       { color: "#E76F1B", icon: "weight-lifter" },
  Upper:      { color: "#2E5C9E", icon: "weight-lifter" },
  Lower:      { color: "#E76F1B", icon: "weight-lifter" },
  "Full body":{ color: "#1F1F1F", icon: "dumbbell" },
  Core:       { color: "#6C3F9E", icon: "yoga" },
};

// Fallback for user-defined "Custom" categories
export const FALLBACK_STYLE: CategoryStyle = { color: "#1F1F1F", icon: "star-four-points" };

export function getCategoryStyle(styles: Record<string, CategoryStyle>, category: string): CategoryStyle {
  return styles[category] ?? FALLBACK_STYLE;
}

const KEY_SESSIONS = "ff.sessions.v2";
const KEY_PROFILE = "ff.profile.v1";
const KEY_NUMBERS = "ff.numbers.v1";
const KEY_CAT_STYLES = "ff.categoryStyles.v1";

// ---------- generic formulas (used until personalised) ----------
const KCAL_RUN_PER_KM = (weight: number) => weight * 1.036;             // ≈ 1.036 kcal/kg/km
const KCAL_STRENGTH_PER_MIN = (weight: number) => weight * 0.075;        // ≈ MET 5, moderate
const effortMultiplier: Record<Effort, [number, number]> = {
  easy: [0.9, 1.02],
  moderate: [1.0, 1.12],
  hard: [1.1, 1.25],
};

export function estimateKcalRange(session: Session, profile: Profile, numbers: PersonalNumbers): [number, number] {
  const [lo, hi] = effortMultiplier[session.effort];
  if (session.type === "run") {
    const perKm = numbers.personalized ? numbers.kcalPerKm : KCAL_RUN_PER_KM(profile.weightKg);
    const base = perKm * (session.distanceKm ?? 0);
    return [Math.round(base * lo), Math.round(base * hi)];
  }
  // strength
  const per10 = numbers.personalized ? numbers.kcalPer10minGym : KCAL_STRENGTH_PER_MIN(profile.weightKg) * 10;
  const base = (per10 / 10) * (session.durationMin ?? 0);
  return [Math.round(base * lo), Math.round(base * hi)];
}

// Daily total including BMR, when the user has opted in AND set a BMR.
// Returns null when the total shouldn't be shown.
export function dailyTotalKcal(
  daySessions: Session[],
  profile: Profile,
  numbers: PersonalNumbers,
): number | null {
  if (!profile.includeBmrInTotals || !profile.bmr) return null;
  let mid = 0;
  for (const s of daySessions) {
    const [lo, hi] = estimateKcalRange(s, profile, numbers);
    mid += (lo + hi) / 2;
  }
  return Math.round(profile.bmr + mid);
}

// Active-only kcal for a day (midpoint of exercise ranges).
export function dailyActiveKcal(
  daySessions: Session[],
  profile: Profile,
  numbers: PersonalNumbers,
): number {
  let mid = 0;
  for (const s of daySessions) {
    const [lo, hi] = estimateKcalRange(s, profile, numbers);
    mid += (lo + hi) / 2;
  }
  return Math.round(mid);
}

// What to show in the bottom-right of a day box:
// - BMR toggle ON + BMR set  → { value: BMR + active, label: "TOTAL" } (always shown)
// - Otherwise, only if sessions exist → { value: active, label: "ACTIVE" }
export function dayKcalDisplay(
  daySessions: Session[],
  profile: Profile,
  numbers: PersonalNumbers,
): { value: number; label: "TOTAL" | "ACTIVE" } | null {
  const active = dailyActiveKcal(daySessions, profile, numbers);
  if (profile.includeBmrInTotals && profile.bmr) {
    return { value: profile.bmr + active, label: "TOTAL" };
  }
  if (daySessions.length === 0) return null;
  return { value: active, label: "ACTIVE" };
}

// ---------- defaults / seed ----------
const today = new Date();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => { const d = new Date(today); d.setDate(d.getDate() - n); return iso(d); };
const daysFromNow = (n: number) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };

const seedSessions: Session[] = [
  { id: "s1", date: daysAgo(9),  type: "run",      category: "Recovery",  distanceKm: 5,  effort: "easy",     note: "recovery jog" },
  { id: "s2", date: daysAgo(7),  type: "strength", category: "Push",      durationMin: 45, effort: "moderate", note: "upper body" },
  { id: "s3", date: daysAgo(5),  type: "run",      category: "Tempo",     distanceKm: 8,  effort: "moderate" },
  { id: "s4", date: daysAgo(3),  type: "strength", category: "Legs",      durationMin: 30, effort: "hard",     note: "squats + lunges" },
  { id: "s5", date: iso(today),  type: "run",      category: "Easy",      distanceKm: 10, effort: "easy",     note: "10km easy" },
  { id: "s6", date: daysFromNow(2), type: "strength", category: "Pull",   durationMin: 40, effort: "moderate" },
  { id: "s7", date: daysFromNow(4), type: "run",   category: "Intervals", distanceKm: 12, effort: "hard",     note: "8×400m" },
];

const defaultProfile: Profile = { name: "Jordan Reyes", weightKg: 74, age: 29, sex: "M" };
const defaultNumbers: PersonalNumbers = {
  personalized: true,
  kcalPerKm: 68,
  kcalPer10minGym: 62,
  runsFitted: 175,
  rSquared: 0.99,
};

// ---------- store ----------
interface StoreState {
  hydrated: boolean;
  sessions: Session[];
  profile: Profile;
  numbers: PersonalNumbers;
  categoryStyles: Record<string, CategoryStyle>;
  addSession: (s: Omit<Session, "id">) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  updateProfile: (p: Partial<Profile>) => Promise<void>;
  updateNumbers: (n: Partial<PersonalNumbers>) => Promise<void>;
  setCategoryStyle: (category: string, style: CategoryStyle) => Promise<void>;
  hydrate: () => Promise<void>;
  resetSeed: () => Promise<void>;
}

export const useStore = create<StoreState>((set, get) => ({
  hydrated: false,
  sessions: [],
  profile: defaultProfile,
  numbers: defaultNumbers,
  categoryStyles: defaultCategoryStyles,
  hydrate: async () => {
    try {
      const [sRaw, pRaw, nRaw, cRaw] = await Promise.all([
        AsyncStorage.getItem(KEY_SESSIONS),
        AsyncStorage.getItem(KEY_PROFILE),
        AsyncStorage.getItem(KEY_NUMBERS),
        AsyncStorage.getItem(KEY_CAT_STYLES),
      ]);
      const sessions: Session[] = sRaw ? JSON.parse(sRaw) : seedSessions;
      const profile: Profile = pRaw ? JSON.parse(pRaw) : defaultProfile;
      const numbers: PersonalNumbers = nRaw ? JSON.parse(nRaw) : defaultNumbers;
      const stored = cRaw ? JSON.parse(cRaw) : {};
      // merge defaults with any stored overrides so new categories still appear styled
      const categoryStyles = { ...defaultCategoryStyles, ...stored };
      if (!sRaw) await AsyncStorage.setItem(KEY_SESSIONS, JSON.stringify(sessions));
      set({ sessions, profile, numbers, categoryStyles, hydrated: true });
    } catch {
      set({ hydrated: true, sessions: seedSessions });
    }
  },
  addSession: async (s) => {
    const id = "s_" + Math.random().toString(36).slice(2, 9);
    const next = [...get().sessions, { ...s, id }];
    set({ sessions: next });
    await AsyncStorage.setItem(KEY_SESSIONS, JSON.stringify(next));
  },
  removeSession: async (id) => {
    const next = get().sessions.filter((s) => s.id !== id);
    set({ sessions: next });
    await AsyncStorage.setItem(KEY_SESSIONS, JSON.stringify(next));
  },
  updateProfile: async (p) => {
    const next = { ...get().profile, ...p };
    set({ profile: next });
    await AsyncStorage.setItem(KEY_PROFILE, JSON.stringify(next));
  },
  updateNumbers: async (n) => {
    const next = { ...get().numbers, ...n };
    set({ numbers: next });
    await AsyncStorage.setItem(KEY_NUMBERS, JSON.stringify(next));
  },
  setCategoryStyle: async (category, style) => {
    const next = { ...get().categoryStyles, [category]: style };
    set({ categoryStyles: next });
    await AsyncStorage.setItem(KEY_CAT_STYLES, JSON.stringify(next));
  },
  resetSeed: async () => {
    await AsyncStorage.multiRemove([KEY_SESSIONS, KEY_PROFILE, KEY_NUMBERS, KEY_CAT_STYLES]);
    set({ sessions: seedSessions, profile: defaultProfile, numbers: defaultNumbers, categoryStyles: defaultCategoryStyles });
    await AsyncStorage.setItem(KEY_SESSIONS, JSON.stringify(seedSessions));
  },
}));
