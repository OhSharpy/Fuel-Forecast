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
}

export interface PersonalNumbers {
  personalized: boolean;
  kcalPerKm: number;         // running
  kcalPer10minGym: number;   // strength
  runsFitted: number;
  rSquared: number;
}

const KEY_SESSIONS = "ff.sessions.v2";
const KEY_PROFILE = "ff.profile.v1";
const KEY_NUMBERS = "ff.numbers.v1";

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
  addSession: (s: Omit<Session, "id">) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  updateProfile: (p: Partial<Profile>) => Promise<void>;
  updateNumbers: (n: Partial<PersonalNumbers>) => Promise<void>;
  hydrate: () => Promise<void>;
  resetSeed: () => Promise<void>;
}

export const useStore = create<StoreState>((set, get) => ({
  hydrated: false,
  sessions: [],
  profile: defaultProfile,
  numbers: defaultNumbers,
  hydrate: async () => {
    try {
      const [sRaw, pRaw, nRaw] = await Promise.all([
        AsyncStorage.getItem(KEY_SESSIONS),
        AsyncStorage.getItem(KEY_PROFILE),
        AsyncStorage.getItem(KEY_NUMBERS),
      ]);
      const sessions: Session[] = sRaw ? JSON.parse(sRaw) : seedSessions;
      const profile: Profile = pRaw ? JSON.parse(pRaw) : defaultProfile;
      const numbers: PersonalNumbers = nRaw ? JSON.parse(nRaw) : defaultNumbers;
      if (!sRaw) await AsyncStorage.setItem(KEY_SESSIONS, JSON.stringify(sessions));
      set({ sessions, profile, numbers, hydrated: true });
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
  resetSeed: async () => {
    await AsyncStorage.multiRemove([KEY_SESSIONS, KEY_PROFILE, KEY_NUMBERS]);
    set({ sessions: seedSessions, profile: defaultProfile, numbers: defaultNumbers });
    await AsyncStorage.setItem(KEY_SESSIONS, JSON.stringify(seedSessions));
  },
}));
