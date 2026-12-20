# Calculation Specification Reference (`volumeEngine.ts`)

All formulas live in `src/lib/services/volumeEngine.ts` with constants in `src/lib/constants/distributionConfig.ts`.

---

## 1. Exact Integer / Rational Arithmetic (`BigInt`)

- **`toExactFraction(value)`:** Parses finite numbers or decimal strings (`79.9` → `799n/10n`, `"84.01"` → `8401n/100n`) without IEEE-754 drift.
- **`divRoundHalfUp(num, den)`:** Exact half-up division for non-negative `num` and positive `den`: `(2n * num + den) / (2n * den)`.
- **Calendar Dates:** Normalized as UTC day integers (`parseIsoDateToDayNumber`) from `YYYY-MM-DD` strings to avoid timezone/DST off-by-one bugs.

---

## 2. Intensity Zone Classification (`classifyZone`) — D11 Revised

4 zones: `heavy`, `moderate`, `light`, `unclassified`. Evaluated in strict order using `exercises.load_type` (defaults to `'external'`):

1. `load_type === 'unclassified'` → `'unclassified'` (always; e.g., `High knees`, `Mountain climber`).
2. `load_type === 'bodyweight'` → Reps rule **only** (ignores entered weight and ignores any 1RM):
   - `1–8` → `'heavy'`, `9–11` → `'moderate'`, `>= 12` → `'light'`, `< 1` → `'unclassified'`.
3. `load_type === 'external'`:
   - `weight <= 0` → `'unclassified'`
   - Else if effective 1RM exists (`effective_date <= session_date`, picking latest `effective_date`):
     - `weight * 100 >= 80 * oneRm` (exact `BigInt`) → `'heavy'`
     - `weight * 100 >= 70 * oneRm` → `'moderate'`
     - Else → `'light'`
   - Else (no 1RM) → Reps fallback (`1–8` heavy, `9–11` moderate, `>= 12` light).

Helper `getZoneClassificationMethod(...)` returns `'pct_1rm' | 'reps' | 'unclassified'` so UI displays `"ประมาณจากจำนวนครั้ง"` whenever classified by reps.

---

## 3. Brzycki 1RM Estimator (`estimateOneRm`)

- Valid **only** for integer `1 <= reps <= 10` and `weight > 0`; otherwise returns `{ ok: false, reason }`.
- Exact formula: `(weight * 10000) / (10278 - 278 * reps)`.
- Returns both `oneRmKg` (half-up 1 decimal, e.g., `70 × 7 → 84.0`) and `oneRmKgPrecise` (half-up 2 decimals, e.g., `84.01` for DB `numeric(6,2)`).
- Never auto-saved from workout logs; user must click confirm (`source = 'estimated'`).

---

## 4. Group Contribution (`groupContributionHalfSets`)

- Stored internally as integer half-sets (`t2`): Primary = `2` (`1.0`), Secondary = `1` (`0.5`), None = `0`.
- Counted **at most once per muscle group per set** even if multiple muscles in the same group are primary.
- Sets yielding 0 contribution across all 10 groups (e.g., pure `hip_flexor`) increment `unmappedSets`.

---

## 5. Rolling Window & Metrics (`computeWindow`, `computeGroupMetrics`)

- `daysSinceFirst = max(0, diffIsoDays(firstSessionDate, viewDate))` (first day = 0).
- `windowDays = max(7, min(28, daysSinceFirst + 1))` (7 if no sessions).
- Current window: `[viewDate - (windowDays - 1), viewDate]`.
- Previous window: immediately preceding `windowDays` days.
- `hasPreviousWindow`: `firstSessionDate !== null && prevStart >= firstSessionDate`.

Per group `g`:
- **`setsPerWeek`:** `setsPerWeekTenths = divRoundHalfUp(35n * BigInt(t2), BigInt(windowDays))`, display `tenths / 10`.
- **`daysPerWeek`:** Count distinct `session_date` where daily sum for `g` is `>= 1.0` (`dayHalfSets >= 2`), then `divRoundHalfUp(70n * BigInt(qualifyingDays), BigInt(windowDays)) / 10`.
- **`zoneShare`:** Largest Remainder method summing to `100` when `t2 > 0` (`null` when `t2 === 0`). Tie-break order: `heavy → moderate → light → unclassified`.
- **`delta`:** `(currTenths - prevTenths) / 10` when `hasPreviousWindow`, else `null` (render `"—"`).

---

## 6. Goal Reference Panels (`computeGoalPanel`)

Strictly non-judgmental — returns user's numbers alongside reference guideline & citation:

| Goal | User Metrics | Reference | Source |
|---|---|---|---|
| `strength` | `heavySets / classifiedSets` (integer % half-up) + `heavyDaysPerWeek` | Load `>= 80% 1RM` & `>= 2 sessions/wk` | ACSM 2026; Physio Table 4 |
| `hypertrophy` | `setsPerWeek` for each of 10 groups | `>= 10 sets/group/week` | ACSM 2026; Schoenfeld 2017 |
| `general_health` | `activeDaysPerWeek` + count of groups (of 10) with `daysPerWeek > 0` | `>= 2 days/wk` & all major groups | WHO 2020; Physio Sec 1 & 6.4 |

---

## 7. Weekly Trend & SVG Scale

- **`computeWeeklyTrend`:** 12 calendar weeks (Monday–Sunday) ending with `viewDate`'s week; weeks with `weekEnd < firstSessionDate` return `null` (blank on chart).
- **SVG Heatmap (`DetailedMuscleMap.tsx`):** Monochromatic indigo scale relative to user's own `groupMaxSetsPerWeek` (`0` → `#18181B`, `<=25%` → `#312E81`, `<=50%` → `#4338CA`, `<=75%` → `#6366F1`, `<=100%` → `#818CF8`).
