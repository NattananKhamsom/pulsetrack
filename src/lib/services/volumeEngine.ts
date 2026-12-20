/**
 * Pure Volume Distribution Engine (v4)
 *
 * Source of truth: CALCULATION_LOGIC.md
 * Design constraints (NFR-06):
 *   - 100% pure functions, completely decoupled from UI and Supabase
 *   - Exact BigInt / rational integer arithmetic for zone classification,
 *     Brzycki estimation, half-up rounding, and largest-remainder zone shares
 *   - Never uses floating-point comparisons for zone thresholds or rounding
 */

import {
  CONTRIBUTION_CONFIG,
  DEFAULT_MUSCLE_TO_GROUP,
  GOAL_REFERENCES,
  MUSCLE_GROUPS_ORDER,
  WINDOW_CONFIG,
  ZONE_CONFIG,
  type ExerciseLoadType,
  type GoalReferenceDefinition,
  type IntensityZone,
  type MuscleGroupDefinition,
  type MuscleGroupKey,
  type TrainingGoalV4,
} from '../constants/distributionConfig';

// ============================================================================
// Engine Input & Output Types
// ============================================================================

export interface EngineExerciseMuscle {
  muscleName: string;
  role: 'primary' | 'secondary';
}

export interface EngineExercise {
  id: string;
  name?: string;
  loadType?: ExerciseLoadType;
  muscles: EngineExerciseMuscle[];
}

export interface EngineWorkoutSet {
  exerciseId: string;
  reps: number;
  weight: number | string; // kg >= 0 (0 = bodyweight)
}

export interface EngineWorkoutSession {
  id?: string;
  sessionDate: string; // YYYY-MM-DD
  sets: EngineWorkoutSet[];
}

export interface EngineOneRmRecord {
  exerciseId: string;
  oneRmKg: number | string;
  effectiveDate: string; // YYYY-MM-DD
  source: 'entered' | 'estimated';
}

export interface ExactFraction {
  num: bigint;
  den: bigint;
}

export type BrzyckiResult =
  | {
      ok: true;
      /** Rounded half-up to 1 decimal place (matches CALCULATION_LOGIC.md Section 7.1) */
      oneRmKg: number;
      /** Rounded half-up to 2 decimal places (matches numeric(6,2) & Section 2.5) */
      oneRmKgPrecise: number;
    }
  | {
      ok: false;
      reason: string;
    };

export interface WindowRange {
  windowDays: number;
  daysSinceFirst: number | null;
  currentStart: string;
  currentEnd: string;
  prevStart: string;
  prevEnd: string;
  hasPreviousWindow: boolean;
}

export interface ZoneShare {
  heavy: number;
  moderate: number;
  light: number;
  unclassified: number;
}

export interface GroupMetric {
  groupKey: MuscleGroupKey;
  labelTh: string;
  labelEn: string;
  sortOrder: number;
  /** Raw sum of contributions in the current window (e.g. 2.5) */
  totalSets: number;
  /** Raw half-sets integer in the current window (2 * totalSets) */
  totalHalfSets: number;
  /** Contribution per zone in the current window (in sets, e.g. 1.5) */
  zoneSets: Record<IntensityZone, number>;
  /** Sets per week rounded half-up to 1 decimal */
  setsPerWeek: number;
  /** Internal tenths integer (setsPerWeek * 10) for exact delta */
  setsPerWeekTenths: number;
  /** Days per week (days with >= 1.0 contribution) rounded half-up to 1 decimal */
  daysPerWeek: number;
  /** Qualifying training days count in current window */
  qualifyingDays: number;
  /** Integer percentages summing to 100 (null if totalHalfSets === 0) */
  zoneShare: ZoneShare | null;
  /** setsPerWeek(current) - setsPerWeek(previous), null when previous window precedes firstSessionDate */
  delta: number | null;
}

export interface DistributionResult {
  window: WindowRange;
  sessionCount: number;
  totalSets: number;
  classifiedSets: number;
  unclassifiedSets: number;
  unmappedSets: number;
  heavySets: number;
  heavyDays: number;
  heavyDaysPerWeek: number;
  activeDays: number;
  activeDaysPerWeek: number;
  groups: GroupMetric[];
  /** Per-muscle effective sets per week (for optional detail inspection) */
  groupMaxSetsPerWeek: number;
}

export type GoalPanelMetrics =
  | {
      goal: 'strength';
      reference: GoalReferenceDefinition;
      heavySets: number;
      classifiedSets: number;
      heavySharePct: number | null;
      heavyDaysPerWeek: number;
    }
  | {
      goal: 'hypertrophy';
      reference: GoalReferenceDefinition;
      groupSetsPerWeek: {
        groupKey: MuscleGroupKey;
        labelTh: string;
        labelEn: string;
        setsPerWeek: number;
      }[];
    }
  | {
      goal: 'general_health';
      reference: GoalReferenceDefinition;
      activeDaysPerWeek: number;
      activeGroupCount: number;
      totalGroupCount: number;
    };

export interface SessionSummaryResult {
  sessionDate: string;
  totalSets: number;
  unclassifiedSets: number;
  unmappedSets: number;
  zoneCounts: Record<IntensityZone, number>;
  zoneShare: ZoneShare | null;
  groupContributions: {
    groupKey: MuscleGroupKey;
    labelTh: string;
    labelEn: string;
    sets: number;
    zoneSets: Record<IntensityZone, number>;
  }[];
}

export interface WeeklyTrendPoint {
  weekStart: string; // Monday YYYY-MM-DD
  weekEnd: string; // Sunday YYYY-MM-DD
  label: string;
  /** null for weeks completely before user's firstSessionDate (FR-29) */
  groupSets: Record<MuscleGroupKey, number> | null;
  totalSets: number | null;
}

// ============================================================================
// Exact Arithmetic & Calendar Date Helpers
// ============================================================================

/**
 * Parse a finite number or decimal string into an exact positive/zero BigInt fraction.
 * Example: 79.9 -> { num: 799n, den: 10n }, "84.01" -> { num: 8401n, den: 100n }
 */
export function toExactFraction(value: number | string): ExactFraction {
  const raw = typeof value === 'number' ? value.toString() : value.trim();
  if (raw === '' || raw === 'NaN' || raw === 'Infinity' || raw === '-Infinity') {
    throw new Error(`Invalid numeric value: ${value}`);
  }

  // Handle scientific notation if present (e.g. 1e-5)
  const lower = raw.toLowerCase();
  if (lower.includes('e')) {
    const [mantissa, expStr] = lower.split('e');
    const exp = parseInt(expStr, 10);
    const base = toExactFraction(mantissa);
    if (exp >= 0) {
      return { num: base.num * 10n ** BigInt(exp), den: base.den };
    }
    return { num: base.num, den: base.den * 10n ** BigInt(-exp) };
  }

  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const parts = unsigned.split('.');
  if (parts.length > 2) {
    throw new Error(`Invalid decimal string: ${value}`);
  }

  const intPart = parts[0] || '0';
  const fracPart = parts[1] || '';
  const digits = `${intPart}${fracPart}`;
  if (!/^\d+$/.test(digits)) {
    throw new Error(`Invalid numeric digits: ${value}`);
  }

  const den = 10n ** BigInt(fracPart.length);
  const num = BigInt(digits) * (negative ? -1n : 1n);
  return { num, den };
}

/**
 * Exact half-up integer division for non-negative BigInt numerator & positive denominator.
 * floor((2 * num + den) / (2 * den))
 */
export function divRoundHalfUp(num: bigint, den: bigint): bigint {
  if (den <= 0n) throw new Error('Denominator must be positive');
  if (num < 0n) {
    return -divRoundHalfUp(-num, den);
  }
  return (2n * num + den) / (2n * den);
}

/**
 * Parse YYYY-MM-DD into UTC day number (days since Unix epoch).
 */
export function parseIsoDateToDayNumber(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO date string: ${isoDate}`);
  }
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  const utcMs = Date.UTC(year, month - 1, day);
  return Math.floor(utcMs / 86_400_000);
}

/**
 * Convert UTC day number back to YYYY-MM-DD.
 */
export function dayNumberToIsoDate(dayNum: number): string {
  const date = new Date(dayNum * 86_400_000);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addIsoDays(isoDate: string, deltaDays: number): string {
  return dayNumberToIsoDate(parseIsoDateToDayNumber(isoDate) + deltaDays);
}

export function diffIsoDays(earlierIso: string, laterIso: string): number {
  return parseIsoDateToDayNumber(laterIso) - parseIsoDateToDayNumber(earlierIso);
}

/**
 * Get today's local date as YYYY-MM-DD (or from a Date object).
 */
export function formatLocalIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ============================================================================
// 1. Intensity Zone Classification & 1RM Helpers (CALCULATION_LOGIC.md Section 2)
// ============================================================================

/**
 * Classify a single set into an intensity zone using exact integer arithmetic.
 *
 * Rules (CALCULATION_LOGIC.md Section 2.1 + Change Spec Section 2.5):
 *   1. loadType === 'unclassified' -> 'unclassified'
 *   2. loadType === 'bodyweight'   -> classify by reps ONLY (ignore weight & 1RM):
 *        1..8   -> 'heavy'
 *        9..11  -> 'moderate'
 *        >= 12  -> 'light'
 *   3. loadType === 'external' (default):
 *        a. weight <= 0 -> 'unclassified'
 *        b. If effective 1RM exists (> 0):
 *             weight * 100 >= 80 * oneRm  -> 'heavy'
 *             weight * 100 >= 70 * oneRm  -> 'moderate'
 *             otherwise                   -> 'light'
 *        c. Otherwise (no 1RM), classify by reps (1..8 / 9..11 / >= 12)
 */
export function classifyZone(
  weight: number | string,
  reps: number,
  oneRmKg: number | string | null,
  loadType: ExerciseLoadType = 'external'
): IntensityZone {
  if (loadType === 'unclassified') {
    return 'unclassified';
  }

  if (loadType === 'bodyweight') {
    if (!Number.isFinite(reps) || reps < 1) {
      return 'unclassified';
    }
    if (reps <= ZONE_CONFIG.repsFallback.heavyMax) return 'heavy';
    if (reps <= ZONE_CONFIG.repsFallback.moderateMax) return 'moderate';
    return 'light';
  }

  // loadType === 'external'
  const w = toExactFraction(weight);
  if (w.num <= 0n) {
    return 'unclassified';
  }

  if (oneRmKg !== null && oneRmKg !== undefined) {
    const rm = toExactFraction(oneRmKg);
    if (rm.num > 0n) {
      // Compare (w.num / w.den) * 100 >= threshold * (rm.num / rm.den)
      // <=> w.num * 100n * rm.den >= BigInt(threshold) * rm.num * w.den
      const lhs = w.num * 100n * rm.den;
      const heavyRhs = BigInt(ZONE_CONFIG.pct1RM.heavyMin) * rm.num * w.den;
      if (lhs >= heavyRhs) return 'heavy';

      const moderateRhs = BigInt(ZONE_CONFIG.pct1RM.moderateMin) * rm.num * w.den;
      if (lhs >= moderateRhs) return 'moderate';

      return 'light';
    }
  }

  // Fallback to rep ranges when no effective 1RM is present
  if (!Number.isFinite(reps) || reps < 1) {
    return 'unclassified';
  }
  if (reps <= ZONE_CONFIG.repsFallback.heavyMax) return 'heavy';
  if (reps <= ZONE_CONFIG.repsFallback.moderateMax) return 'moderate';
  return 'light';
}

/**
 * Determine which method was used to classify a set (for transparent UI notes).
 */
export function getZoneClassificationMethod(
  weight: number | string,
  reps: number,
  oneRmKg: number | string | null,
  loadType: ExerciseLoadType = 'external'
): 'pct_1rm' | 'reps' | 'unclassified' {
  if (loadType === 'unclassified') return 'unclassified';
  if (loadType === 'bodyweight') {
    return Number.isFinite(reps) && reps >= 1 ? 'reps' : 'unclassified';
  }
  const w = toExactFraction(weight);
  if (w.num <= 0n) return 'unclassified';
  if (oneRmKg !== null && oneRmKg !== undefined) {
    const rm = toExactFraction(oneRmKg);
    if (rm.num > 0n) return 'pct_1rm';
  }
  return Number.isFinite(reps) && reps >= 1 ? 'reps' : 'unclassified';
}

/**
 * Estimate 1RM using Brzycki (1993) with exact BigInt rational arithmetic.
 * Valid strictly for integer reps in [1, 10] and weight > 0.
 *
 * Formula: weight / (1.0278 - 0.0278 * reps)
 *        = (weight * 10000) / (10278 - 278 * reps)
 */
export function estimateOneRm(weight: number | string, reps: number): BrzyckiResult {
  if (!Number.isInteger(reps) || reps < ZONE_CONFIG.brzycki.minReps) {
    return {
      ok: false,
      reason: 'จำนวนครั้งต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 10 ครั้ง',
    };
  }
  if (reps > ZONE_CONFIG.brzycki.maxReps) {
    return {
      ok: false,
      reason: 'ไม่สามารถประมาณ 1RM เมื่อจำนวนครั้งเกิน 10 ครั้ง กรุณาใช้เซตที่จำนวนครั้งน้อยกว่า (1–10 ครั้ง)',
    };
  }

  let w: ExactFraction;
  try {
    w = toExactFraction(weight);
  } catch {
    return { ok: false, reason: 'น้ำหนักไม่ถูกต้อง' };
  }

  if (w.num <= 0n) {
    return { ok: false, reason: 'น้ำหนักต้องมากกว่า 0 กก.' };
  }

  const denomFactor = BigInt(
    ZONE_CONFIG.brzycki.baseScaled - ZONE_CONFIG.brzycki.slopeScaled * reps
  );
  const scaleBig = BigInt(ZONE_CONFIG.brzycki.scale);

  // Exact value = (w.num * scaleBig) / (w.den * denomFactor)
  const exactNum = w.num * scaleBig;
  const exactDen = w.den * denomFactor;

  const tenths = Number(divRoundHalfUp(exactNum * 10n, exactDen));
  const hundredths = Number(divRoundHalfUp(exactNum * 100n, exactDen));

  return {
    ok: true,
    oneRmKg: tenths / 10,
    oneRmKgPrecise: hundredths / 100,
  };
}

/**
 * Resolve the effective 1RM for an exercise on a given session_date.
 * Picks the latest record with effectiveDate <= sessionDate.
 */
export function getEffectiveOneRm(
  oneRmRecords: readonly EngineOneRmRecord[],
  exerciseId: string,
  sessionDate: string
): EngineOneRmRecord | null {
  let best: EngineOneRmRecord | null = null;
  for (const rec of oneRmRecords) {
    if (rec.exerciseId !== exerciseId) continue;
    if (rec.effectiveDate <= sessionDate) {
      if (!best || rec.effectiveDate > best.effectiveDate) {
        best = rec;
      }
    }
  }
  return best;
}

// ============================================================================
// 2. Group Contribution (CALCULATION_LOGIC.md Section 3)
// ============================================================================

/**
 * Compute half-set contributions (2 = 1.0 primary, 1 = 0.5 secondary) per muscle group
 * for a single exercise. Counted at most once per group per set.
 */
export function groupContributionHalfSets(
  exerciseMuscles: readonly EngineExerciseMuscle[],
  muscleToGroup: Readonly<Record<string, MuscleGroupKey | null>> = DEFAULT_MUSCLE_TO_GROUP
): Partial<Record<MuscleGroupKey, number>> {
  const result: Partial<Record<MuscleGroupKey, number>> = {};

  for (const em of exerciseMuscles) {
    const groupKey = muscleToGroup[em.muscleName];
    if (!groupKey) continue;

    const weight =
      em.role === 'primary'
        ? CONTRIBUTION_CONFIG.primaryHalfSets
        : CONTRIBUTION_CONFIG.secondaryHalfSets;

    const prev = result[groupKey] ?? 0;
    if (weight > prev) {
      result[groupKey] = weight;
    }
  }

  return result;
}

/**
 * Public decimal helper returning { groupKey: 1.0 | 0.5 } for a single set.
 */
export function groupContribution(
  exerciseMuscles: readonly EngineExerciseMuscle[],
  muscleToGroup: Readonly<Record<string, MuscleGroupKey | null>> = DEFAULT_MUSCLE_TO_GROUP
): Partial<Record<MuscleGroupKey, number>> {
  const halfSets = groupContributionHalfSets(exerciseMuscles, muscleToGroup);
  const out: Partial<Record<MuscleGroupKey, number>> = {};
  for (const [k, v] of Object.entries(halfSets) as [MuscleGroupKey, number][]) {
    out[k] = v / 2;
  }
  return out;
}

// ============================================================================
// 3. Window & Rounding (CALCULATION_LOGIC.md Section 4)
// ============================================================================

/**
 * Compute rolling window length and previous comparison window.
 *
 * daysSinceFirst = diff(firstSessionDate, viewDate) (same day = 0)
 * windowDays     = max(7, min(28, daysSinceFirst + 1))
 */
export function computeWindow(
  firstSessionDate: string | null,
  viewDate: string
): WindowRange {
  if (!firstSessionDate) {
    const windowDays = WINDOW_CONFIG.minDays;
    const currentStart = addIsoDays(viewDate, -(windowDays - 1));
    const prevEnd = addIsoDays(currentStart, -1);
    const prevStart = addIsoDays(prevEnd, -(windowDays - 1));
    return {
      windowDays,
      daysSinceFirst: null,
      currentStart,
      currentEnd: viewDate,
      prevStart,
      prevEnd,
      hasPreviousWindow: false,
    };
  }

  const rawDiff = diffIsoDays(firstSessionDate, viewDate);
  const daysSinceFirst = Math.max(0, rawDiff);
  const windowDays = Math.max(
    WINDOW_CONFIG.minDays,
    Math.min(WINDOW_CONFIG.maxDays, daysSinceFirst + 1)
  );

  const currentStart = addIsoDays(viewDate, -(windowDays - 1));
  const prevEnd = addIsoDays(currentStart, -1);
  const prevStart = addIsoDays(prevEnd, -(windowDays - 1));
  const hasPreviousWindow = prevStart >= firstSessionDate;

  return {
    windowDays,
    daysSinceFirst,
    currentStart,
    currentEnd: viewDate,
    prevStart,
    prevEnd,
    hasPreviousWindow,
  };
}

/**
 * Compute setsPerWeek * 10 (integer tenths) using exact half-up rounding:
 * setsPerWeek = (t2 / 2) * 7 / windowDays  =>  tenths = roundHalfUp(35 * t2 / windowDays)
 */
export function computeSetsPerWeekTenths(totalHalfSets: number, windowDays: number): number {
  if (totalHalfSets <= 0 || windowDays <= 0) return 0;
  return Number(divRoundHalfUp(35n * BigInt(totalHalfSets), BigInt(windowDays)));
}

/**
 * Compute daysPerWeek * 10 (integer tenths) using exact half-up rounding:
 * daysPerWeek = qualifyingDays * 7 / windowDays  =>  tenths = roundHalfUp(70 * qualifyingDays / windowDays)
 */
export function computeDaysPerWeekTenths(qualifyingDays: number, windowDays: number): number {
  if (qualifyingDays <= 0 || windowDays <= 0) return 0;
  return Number(divRoundHalfUp(70n * BigInt(qualifyingDays), BigInt(windowDays)));
}

/**
 * Largest-remainder integer percentages summing to 100 across the 4 zones.
 * Tie-break priority: heavy -> moderate -> light -> unclassified.
 * Returns null when total === 0.
 */
export function computeZoneShare(zoneHalfSets: Record<IntensityZone, number>): ZoneShare | null {
  const order = ZONE_CONFIG.tieBreakOrder;
  let total = 0n;
  for (const z of order) {
    total += BigInt(zoneHalfSets[z] || 0);
  }
  if (total === 0n) return null;

  const floors: Record<IntensityZone, number> = {
    heavy: 0,
    moderate: 0,
    light: 0,
    unclassified: 0,
  };
  const remainders: { zone: IntensityZone; rem: bigint; priority: number }[] = [];
  let sumFloor = 0;

  order.forEach((zone, idx) => {
    const val = BigInt(zoneHalfSets[zone] || 0);
    const scaled = 100n * val;
    const fl = Number(scaled / total);
    const rem = scaled % total;
    floors[zone] = fl;
    sumFloor += fl;
    remainders.push({ zone, rem, priority: idx });
  });

  const missing = 100 - sumFloor;
  remainders.sort((a, b) => {
    if (a.rem !== b.rem) return a.rem > b.rem ? -1 : 1;
    return a.priority - b.priority;
  });

  for (let i = 0; i < missing; i++) {
    floors[remainders[i].zone] += 1;
  }

  return floors;
}

// ============================================================================
// 4. Core Distribution Metrics Calculation
// ============================================================================

interface WindowAggregate {
  sessionCount: number;
  totalSets: number;
  classifiedSets: number;
  unclassifiedSets: number;
  unmappedSets: number;
  heavySets: number;
  heavyDays: number;
  activeDays: number;
  groupTotalHalfSets: Record<MuscleGroupKey, number>;
  groupZoneHalfSets: Record<MuscleGroupKey, Record<IntensityZone, number>>;
  groupQualifyingDays: Record<MuscleGroupKey, number>;
}

function emptyGroupRecord<T>(factory: () => T): Record<MuscleGroupKey, T> {
  return {
    chest: factory(),
    shoulders: factory(),
    biceps: factory(),
    triceps: factory(),
    back: factory(),
    abs: factory(),
    quads: factory(),
    hamstrings: factory(),
    glutes: factory(),
    calves: factory(),
  };
}

function aggregateWindow(
  sessions: readonly EngineWorkoutSession[],
  startDate: string,
  endDate: string,
  exerciseMap: ReadonlyMap<string, EngineExercise>,
  oneRmRecords: readonly EngineOneRmRecord[],
  muscleToGroup: Readonly<Record<string, MuscleGroupKey | null>>
): WindowAggregate {
  const groupTotalHalfSets = emptyGroupRecord(() => 0);
  const groupZoneHalfSets = emptyGroupRecord<Record<IntensityZone, number>>(() => ({
    heavy: 0,
    moderate: 0,
    light: 0,
    unclassified: 0,
  }));
  const dayGroupHalfSets: Record<string, Partial<Record<MuscleGroupKey, number>>> = {};
  const activeDates = new Set<string>();
  const heavyDates = new Set<string>();

  let sessionCount = 0;
  let totalSets = 0;
  let classifiedSets = 0;
  let unclassifiedSets = 0;
  let unmappedSets = 0;
  let heavySets = 0;

  for (const session of sessions) {
    if (session.sessionDate < startDate || session.sessionDate > endDate) {
      continue;
    }
    sessionCount += 1;

    if (!dayGroupHalfSets[session.sessionDate]) {
      dayGroupHalfSets[session.sessionDate] = {};
    }
    const dayBucket = dayGroupHalfSets[session.sessionDate];

    for (const set of session.sets) {
      totalSets += 1;
      activeDates.add(session.sessionDate);

      const exercise = exerciseMap.get(set.exerciseId);
      const loadType: ExerciseLoadType = exercise?.loadType ?? 'external';
      const effectiveOneRm =
        loadType === 'external'
          ? getEffectiveOneRm(oneRmRecords, set.exerciseId, session.sessionDate)
          : null;
      const zone = classifyZone(
        set.weight,
        set.reps,
        effectiveOneRm ? effectiveOneRm.oneRmKg : null,
        loadType
      );

      if (zone === 'unclassified') {
        unclassifiedSets += 1;
      } else {
        classifiedSets += 1;
        if (zone === 'heavy') {
          heavySets += 1;
          heavyDates.add(session.sessionDate);
        }
      }

      const contribs = exercise
        ? groupContributionHalfSets(exercise.muscles, muscleToGroup)
        : {};
      const entries = Object.entries(contribs) as [MuscleGroupKey, number][];

      if (entries.length === 0) {
        unmappedSets += 1;
        continue;
      }

      for (const [groupKey, halfSets] of entries) {
        groupTotalHalfSets[groupKey] += halfSets;
        groupZoneHalfSets[groupKey][zone] += halfSets;
        dayBucket[groupKey] = (dayBucket[groupKey] ?? 0) + halfSets;
      }
    }
  }

  const groupQualifyingDays = emptyGroupRecord(() => 0);
  for (const dayBucket of Object.values(dayGroupHalfSets)) {
    for (const [groupKey, halfSets] of Object.entries(dayBucket) as [MuscleGroupKey, number][]) {
      if (halfSets >= CONTRIBUTION_CONFIG.dayThresholdHalfSets) {
        groupQualifyingDays[groupKey] += 1;
      }
    }
  }

  return {
    sessionCount,
    totalSets,
    classifiedSets,
    unclassifiedSets,
    unmappedSets,
    heavySets,
    heavyDays: heavyDates.size,
    activeDays: activeDates.size,
    groupTotalHalfSets,
    groupZoneHalfSets,
    groupQualifyingDays,
  };
}

/**
 * Compute full 10-group volume distribution metrics across the user's sessions.
 */
export function computeGroupMetrics(params: {
  sessions: readonly EngineWorkoutSession[];
  exercises: readonly EngineExercise[];
  oneRmRecords: readonly EngineOneRmRecord[];
  viewDate: string;
  muscleToGroup?: Readonly<Record<string, MuscleGroupKey | null>>;
  groupDefinitions?: readonly MuscleGroupDefinition[];
}): DistributionResult {
  const {
    sessions,
    exercises,
    oneRmRecords,
    viewDate,
    muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
    groupDefinitions = MUSCLE_GROUPS_ORDER,
  } = params;

  const exerciseMap = new Map<string, EngineExercise>();
  for (const ex of exercises) {
    exerciseMap.set(ex.id, ex);
  }

  // Find earliest session date on or before viewDate
  let firstSessionDate: string | null = null;
  for (const s of sessions) {
    if (s.sessionDate <= viewDate) {
      if (!firstSessionDate || s.sessionDate < firstSessionDate) {
        firstSessionDate = s.sessionDate;
      }
    }
  }

  const window = computeWindow(firstSessionDate, viewDate);

  const currentAgg = aggregateWindow(
    sessions,
    window.currentStart,
    window.currentEnd,
    exerciseMap,
    oneRmRecords,
    muscleToGroup
  );

  const prevAgg = window.hasPreviousWindow
    ? aggregateWindow(
        sessions,
        window.prevStart,
        window.prevEnd,
        exerciseMap,
        oneRmRecords,
        muscleToGroup
      )
    : null;

  const sortedDefs = [...groupDefinitions].sort((a, b) => a.sort_order - b.sort_order);

  let groupMaxSetsPerWeek = 0;

  const groups: GroupMetric[] = sortedDefs.map((def) => {
    const key = def.group_key;
    const totalHalfSets = currentAgg.groupTotalHalfSets[key];
    const setsPerWeekTenths = computeSetsPerWeekTenths(totalHalfSets, window.windowDays);
    const setsPerWeek = setsPerWeekTenths / 10;

    if (setsPerWeek > groupMaxSetsPerWeek) {
      groupMaxSetsPerWeek = setsPerWeek;
    }

    const qualifyingDays = currentAgg.groupQualifyingDays[key];
    const daysPerWeekTenths = computeDaysPerWeekTenths(qualifyingDays, window.windowDays);
    const daysPerWeek = daysPerWeekTenths / 10;

    const zoneHalf = currentAgg.groupZoneHalfSets[key];
    const zoneShare = computeZoneShare(zoneHalf);

    let delta: number | null = null;
    if (prevAgg) {
      const prevTenths = computeSetsPerWeekTenths(
        prevAgg.groupTotalHalfSets[key],
        window.windowDays
      );
      delta = (setsPerWeekTenths - prevTenths) / 10;
    }

    return {
      groupKey: key,
      labelTh: def.label_th,
      labelEn: def.label_en,
      sortOrder: def.sort_order,
      totalSets: totalHalfSets / 2,
      totalHalfSets,
      zoneSets: {
        heavy: zoneHalf.heavy / 2,
        moderate: zoneHalf.moderate / 2,
        light: zoneHalf.light / 2,
        unclassified: zoneHalf.unclassified / 2,
      },
      setsPerWeek,
      setsPerWeekTenths,
      daysPerWeek,
      qualifyingDays,
      zoneShare,
      delta,
    };
  });

  const heavyDaysPerWeek = computeDaysPerWeekTenths(currentAgg.heavyDays, window.windowDays) / 10;
  const activeDaysPerWeek =
    computeDaysPerWeekTenths(currentAgg.activeDays, window.windowDays) / 10;

  return {
    window,
    sessionCount: currentAgg.sessionCount,
    totalSets: currentAgg.totalSets,
    classifiedSets: currentAgg.classifiedSets,
    unclassifiedSets: currentAgg.unclassifiedSets,
    unmappedSets: currentAgg.unmappedSets,
    heavySets: currentAgg.heavySets,
    heavyDays: currentAgg.heavyDays,
    heavyDaysPerWeek,
    activeDays: currentAgg.activeDays,
    activeDaysPerWeek,
    groups,
    groupMaxSetsPerWeek,
  };
}

// ============================================================================
// 5. Goal Reference Panel (CALCULATION_LOGIC.md Section 5)
// ============================================================================

/**
 * Compute non-judgmental Goal Reference Panel numbers from DistributionResult.
 * Never returns pass/fail, above/below, or alert flags.
 */
export function computeGoalPanel(
  goal: TrainingGoalV4,
  metrics: DistributionResult
): GoalPanelMetrics {
  const reference = GOAL_REFERENCES[goal];

  if (goal === 'strength') {
    const heavySharePct =
      metrics.classifiedSets > 0
        ? Number(divRoundHalfUp(100n * BigInt(metrics.heavySets), BigInt(metrics.classifiedSets)))
        : null;

    return {
      goal: 'strength',
      reference,
      heavySets: metrics.heavySets,
      classifiedSets: metrics.classifiedSets,
      heavySharePct,
      heavyDaysPerWeek: metrics.heavyDaysPerWeek,
    };
  }

  if (goal === 'hypertrophy') {
    return {
      goal: 'hypertrophy',
      reference,
      groupSetsPerWeek: metrics.groups.map((g) => ({
        groupKey: g.groupKey,
        labelTh: g.labelTh,
        labelEn: g.labelEn,
        setsPerWeek: g.setsPerWeek,
      })),
    };
  }

  // general_health
  const activeGroupCount = metrics.groups.filter((g) => g.daysPerWeek > 0).length;
  return {
    goal: 'general_health',
    reference,
    activeDaysPerWeek: metrics.activeDaysPerWeek,
    activeGroupCount,
    totalGroupCount: metrics.groups.length,
  };
}

// ============================================================================
// 6. Post-Session Summary (FR-30) & 12-Week Calendar Trend (FR-29)
// ============================================================================

/**
 * Compute post-session summary: contribution per group and zone share for a single session.
 */
export function computeSessionSummary(params: {
  session: EngineWorkoutSession;
  exercises: readonly EngineExercise[];
  oneRmRecords: readonly EngineOneRmRecord[];
  muscleToGroup?: Readonly<Record<string, MuscleGroupKey | null>>;
  groupDefinitions?: readonly MuscleGroupDefinition[];
}): SessionSummaryResult {
  const {
    session,
    exercises,
    oneRmRecords,
    muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
    groupDefinitions = MUSCLE_GROUPS_ORDER,
  } = params;

  const exerciseMap = new Map<string, EngineExercise>();
  for (const ex of exercises) exerciseMap.set(ex.id, ex);

  const zoneCounts: Record<IntensityZone, number> = {
    heavy: 0,
    moderate: 0,
    light: 0,
    unclassified: 0,
  };
  const groupHalfSets = emptyGroupRecord(() => 0);
  const groupZoneHalfSets = emptyGroupRecord<Record<IntensityZone, number>>(() => ({
    heavy: 0,
    moderate: 0,
    light: 0,
    unclassified: 0,
  }));

  let unclassifiedSets = 0;
  let unmappedSets = 0;

  for (const set of session.sets) {
    const exercise = exerciseMap.get(set.exerciseId);
    const loadType: ExerciseLoadType = exercise?.loadType ?? 'external';
    const effective =
      loadType === 'external'
        ? getEffectiveOneRm(oneRmRecords, set.exerciseId, session.sessionDate)
        : null;
    const zone = classifyZone(
      set.weight,
      set.reps,
      effective ? effective.oneRmKg : null,
      loadType
    );
    zoneCounts[zone] += 1;
    if (zone === 'unclassified') unclassifiedSets += 1;

    const contribs = exercise
      ? groupContributionHalfSets(exercise.muscles, muscleToGroup)
      : {};
    const entries = Object.entries(contribs) as [MuscleGroupKey, number][];

    if (entries.length === 0) {
      unmappedSets += 1;
      continue;
    }

    for (const [groupKey, half] of entries) {
      groupHalfSets[groupKey] += half;
      groupZoneHalfSets[groupKey][zone] += half;
    }
  }

  const sortedDefs = [...groupDefinitions].sort((a, b) => a.sort_order - b.sort_order);

  return {
    sessionDate: session.sessionDate,
    totalSets: session.sets.length,
    unclassifiedSets,
    unmappedSets,
    zoneCounts,
    zoneShare: computeZoneShare(zoneCounts),
    groupContributions: sortedDefs.map((def) => ({
      groupKey: def.group_key,
      labelTh: def.label_th,
      labelEn: def.label_en,
      sets: groupHalfSets[def.group_key] / 2,
      zoneSets: {
        heavy: groupZoneHalfSets[def.group_key].heavy / 2,
        moderate: groupZoneHalfSets[def.group_key].moderate / 2,
        light: groupZoneHalfSets[def.group_key].light / 2,
        unclassified: groupZoneHalfSets[def.group_key].unclassified / 2,
      },
    })),
  };
}

/**
 * Get the ISO date of the Monday starting the calendar week containing `isoDate`.
 */
export function getIsoWeekMonday(isoDate: string): string {
  const dayNum = parseIsoDateToDayNumber(isoDate);
  // 1970-01-01 was a Thursday (dayOfWeek = 3 when Monday = 0)
  const dayOfWeekMon0 = (((dayNum + 3) % 7) + 7) % 7;
  return dayNumberToIsoDate(dayNum - dayOfWeekMon0);
}

/**
 * Compute 12 calendar weeks (Monday–Sunday) of weekly group contributions (FR-29).
 * Weeks ending strictly before user's firstSessionDate return null (left blank on chart).
 */
export function computeWeeklyTrend(params: {
  sessions: readonly EngineWorkoutSession[];
  exercises: readonly EngineExercise[];
  viewDate: string;
  weeks?: number;
  muscleToGroup?: Readonly<Record<string, MuscleGroupKey | null>>;
}): WeeklyTrendPoint[] {
  const {
    sessions,
    exercises,
    viewDate,
    weeks = WINDOW_CONFIG.trendWeeks,
    muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
  } = params;

  const exerciseMap = new Map<string, EngineExercise>();
  for (const ex of exercises) exerciseMap.set(ex.id, ex);

  let firstSessionDate: string | null = null;
  for (const s of sessions) {
    if (s.sessionDate <= viewDate) {
      if (!firstSessionDate || s.sessionDate < firstSessionDate) {
        firstSessionDate = s.sessionDate;
      }
    }
  }

  const currentMonday = getIsoWeekMonday(viewDate);
  const points: WeeklyTrendPoint[] = [];

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = addIsoDays(currentMonday, -7 * i);
    const weekEnd = addIsoDays(weekStart, 6);
    const [, mm, dd] = weekStart.split('-');
    const label = `${dd}/${mm}`;

    // If user has no sessions or this entire week is before firstSessionDate, leave blank (null)
    if (!firstSessionDate || weekEnd < firstSessionDate) {
      points.push({
        weekStart,
        weekEnd,
        label,
        groupSets: null,
        totalSets: null,
      });
      continue;
    }

    const halfSets = emptyGroupRecord(() => 0);
    let totalSets = 0;

    for (const s of sessions) {
      if (s.sessionDate < weekStart || s.sessionDate > weekEnd || s.sessionDate > viewDate) {
        continue;
      }
      for (const set of s.sets) {
        totalSets += 1;
        const ex = exerciseMap.get(set.exerciseId);
        if (!ex) continue;
        const contribs = groupContributionHalfSets(ex.muscles, muscleToGroup);
        for (const [gk, h] of Object.entries(contribs) as [MuscleGroupKey, number][]) {
          halfSets[gk] += h;
        }
      }
    }

    const groupSets = emptyGroupRecord(() => 0);
    for (const def of MUSCLE_GROUPS_ORDER) {
      groupSets[def.group_key] = halfSets[def.group_key] / 2;
    }

    points.push({
      weekStart,
      weekEnd,
      label,
      groupSets,
      totalSets,
    });
  }

  return points;
}
