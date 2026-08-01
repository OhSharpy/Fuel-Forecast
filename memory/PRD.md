# Fuel Forecast — Product Requirements Document

## Vision
Editorial, glanceable weekly training planner that shows planned activities and the calories they will burn, using generic body-weight formulas by default and personalised coefficients after a Strava CSV import.

## MVP scope (this build — frontend only)
Backend calculations are explicitly out of scope for this iteration (user will design them later). All state persists locally via AsyncStorage; sample data is seeded on first run.

### Design system
- Palette: paper white `#F5F5F4`, charcoal `#111111`, deep red accent `#B4241C`
- Typography: heavy serif (Georgia) for hero titles/numbers; sans caps labels with wide letter-spacing
- Layout: white cards with hairline borders, bold black section dividers, red accent used sparingly on titles, "+ Add session" prompts, personalised badge, and left "callout" bars

### Navigation
Bottom tab bar (custom, mimicking the reference sidebar), 4 tabs with red-underline active state:
1. **Overview** — TODAY hero (activity title + kcal range + additive-baseline callout), horizontal weekly strip with per-day cards (rest / session / kcal), model status footer
2. **Calendar** — Monthly grid with run/strength dots, prev/next month, selected-day detail with sessions and "+ Add session" CTA
3. **Fuel** — "Your numbers" (kcal/km, kcal/10 min gym) as large red numerals; athlete profile (name, weight, age, sex) with inline edit; MODEL SOURCE toggle (Generic / Personalized); reset sample data
4. **Import** — Strava CSV dropzone → mock preview table (6 rows, run/strength badges, totals) → confirm to swap into personalised coefficients

### Data model (in-app only)
- `Session { id, date, type: "run"|"strength", distanceKm?, durationMin?, effort: "easy"|"moderate"|"hard", note? }`
- `Profile { name, weightKg, age, sex }`
- `PersonalNumbers { personalized, kcalPerKm, kcalPer10minGym, runsFitted, rSquared }`
- Store: minimal zustand-style store (`src/nano-store.ts`) + AsyncStorage persistence in `src/store.ts`

### Calorie formulas (placeholder until backend arrives)
- Run: `weight × 1.036 × km` (generic) or `kcalPerKm × km` (personalised) × effort multiplier
- Strength: `weight × 0.075 × min` (generic) or `kcalPer10minGym / 10 × min` (personalised) × effort multiplier
- Effort multipliers give a low–high kcal RANGE (easy 0.90–1.02, moderate 1.00–1.12, hard 1.10–1.25)

### Add Session sheet
- Modal bottom sheet with type toggle (Run / Strength), distance OR duration input, effort segment (Easy / Moderate / Hard), optional note
- Save persists via AsyncStorage; sheet is opened from any weekly card, any calendar day, or the empty-state "+ Add today's session" button

## Next iteration (deferred)
- Onboarding flow (user mentioned it comes after this build)
- Real Strava CSV parser + fitting
- Backend calorie calculation endpoints
