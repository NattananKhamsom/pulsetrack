import { describe, it, expect } from 'vitest';
import {
  classifyZone,
  estimateOneRm,
  getEffectiveOneRm,
  groupContribution,
  computeWindow,
  computeSetsPerWeekTenths,
  computeZoneShare,
  computeGroupMetrics,
  computeGoalPanel,
  computeWeeklyTrend,
  computeSessionSummary,
  type EngineExercise,
  type EngineOneRmRecord,
  type EngineWorkoutSession,
} from '../volumeEngine';

describe('Volume Distribution Engine (CALCULATION_LOGIC.md Section 7 & P1-6)', () => {
  describe('1. Intensity Zone Classification — %1RM', () => {
    it('classifies exact boundaries at 80.0% and 70.0% (1RM = 100)', () => {
      expect(classifyZone(85, 5, 100)).toBe('heavy');
      expect(classifyZone(80.0, 5, 100)).toBe('heavy');
      expect(classifyZone(79.9, 5, 100)).toBe('moderate');
      expect(classifyZone(70.0, 10, 100)).toBe('moderate');
      expect(classifyZone(69.9, 10, 100)).toBe('light');
      expect(classifyZone(50, 12, 100)).toBe('light');
    });

    it('uses exact rational comparison without floating-point drift', () => {
      // 2.4 / 3.0 = 0.8 exact (often prone to IEEE-754 float issues)
      expect(classifyZone(2.4, 8, 3.0)).toBe('heavy');
      expect(classifyZone('2.1', 10, '3.0')).toBe('moderate');
      expect(classifyZone('2.09', 10, '3.0')).toBe('light');
    });
  });

  describe('2. Intensity Zone Classification — Reps fallback (no 1RM)', () => {
    it('classifies 1-8 heavy, 9-11 moderate, >=12 light', () => {
      expect(classifyZone(60, 1, null)).toBe('heavy');
      expect(classifyZone(60, 8, null)).toBe('heavy');
      expect(classifyZone(60, 9, null)).toBe('moderate');
      expect(classifyZone(60, 11, null)).toBe('moderate');
      expect(classifyZone(60, 12, null)).toBe('light');
      expect(classifyZone(60, 20, null)).toBe('light');
      expect(classifyZone(60, 25, null)).toBe('light');
    });
  });

  describe('3. Bodyweight (weight = 0) and 1RM effective_date lookup', () => {
    it('returns unclassified when weight = 0 even if 1RM exists', () => {
      expect(classifyZone(0, 8, 100)).toBe('unclassified');
      expect(classifyZone(0, 12, null)).toBe('unclassified');
    });

    it('selects the latest 1RM with effective_date <= session_date and falls back when older', () => {
      const records: EngineOneRmRecord[] = [
        { exerciseId: 'ex-bench', oneRmKg: 100, effectiveDate: '2026-01-01', source: 'entered' },
        { exerciseId: 'ex-bench', oneRmKg: 120, effectiveDate: '2026-01-20', source: 'entered' },
      ];

      // Before first effective_date -> null (use reps fallback)
      expect(getEffectiveOneRm(records, 'ex-bench', '2025-12-31')).toBeNull();
      // On Jan 10 -> uses Jan 1 (100 kg)
      expect(getEffectiveOneRm(records, 'ex-bench', '2026-01-10')?.oneRmKg).toBe(100);
      // On Jan 20 -> uses Jan 20 (120 kg)
      expect(getEffectiveOneRm(records, 'ex-bench', '2026-01-20')?.oneRmKg).toBe(120);
      // On Jan 25 -> uses Jan 20 (120 kg)
      expect(getEffectiveOneRm(records, 'ex-bench', '2026-01-25')?.oneRmKg).toBe(120);
    });
  });

  describe('4. Brzycki 1RM Estimator (Section 2.5 & 7.1)', () => {
    it('computes exact Brzycki estimates for 1-10 reps', () => {
      const r1 = estimateOneRm(70, 7);
      expect(r1.ok).toBe(true);
      if (r1.ok) {
        expect(r1.oneRmKg).toBe(84.0);
        expect(r1.oneRmKgPrecise).toBe(84.01);
      }

      const r2 = estimateOneRm(80, 10);
      expect(r2.ok).toBe(true);
      if (r2.ok) {
        expect(r2.oneRmKg).toBe(106.7);
      }

      const r3 = estimateOneRm(100, 5);
      expect(r3.ok).toBe(true);
      if (r3.ok) {
        expect(r3.oneRmKg).toBe(112.5);
      }
    });

    it('rejects reps > 10, reps <= 0, non-integer reps, or weight <= 0', () => {
      expect(estimateOneRm(70, 11).ok).toBe(false);
      expect(estimateOneRm(70, 0).ok).toBe(false);
      expect(estimateOneRm(70, -2).ok).toBe(false);
      expect(estimateOneRm(70, 5.5).ok).toBe(false);
      expect(estimateOneRm(0, 5).ok).toBe(false);
    });
  });

  describe('5. Group Contribution (Section 3)', () => {
    it('counts multiple primary muscles in the same group once (1.0), secondary as 0.5, unmapped as empty', () => {
      // Barbell Row: lat, rhomboid, trap_mid all map to 'back' -> back gets 1.0 (not 3.0)
      const rowContrib = groupContribution([
        { muscleName: 'lat', role: 'primary' },
        { muscleName: 'rhomboid', role: 'primary' },
        { muscleName: 'trap_mid', role: 'primary' },
        { muscleName: 'bicep', role: 'secondary' },
        { muscleName: 'rear_delt', role: 'secondary' },
      ]);
      expect(rowContrib).toEqual({
        back: 1.0,
        biceps: 0.5,
        shoulders: 0.5,
      });

      // Pure hip_flexor exercise -> unmapped (no group receives contribution)
      const hipFlexorContrib = groupContribution([
        { muscleName: 'hip_flexor', role: 'primary' },
      ]);
      expect(hipFlexorContrib).toEqual({});
    });
  });

  describe('6. Full Section 7.2 Worked Example (1 week, windowDays = 7)', () => {
    const exercises: EngineExercise[] = [
      {
        id: 'bench',
        name: 'Bench Press',
        muscles: [
          { muscleName: 'chest', role: 'primary' },
          { muscleName: 'tricep', role: 'secondary' },
          { muscleName: 'shoulder_front', role: 'secondary' },
        ],
      },
      {
        id: 'row',
        name: 'Barbell Row',
        muscles: [
          { muscleName: 'lat', role: 'primary' },
          { muscleName: 'rhomboid', role: 'primary' },
          { muscleName: 'trap_mid', role: 'primary' },
          { muscleName: 'bicep', role: 'secondary' },
          { muscleName: 'rear_delt', role: 'secondary' },
        ],
      },
      {
        id: 'curl',
        name: 'Biceps Curl',
        muscles: [{ muscleName: 'bicep', role: 'primary' }],
      },
    ];

    const oneRms: EngineOneRmRecord[] = [
      { exerciseId: 'bench', oneRmKg: 100, effectiveDate: '2026-01-01', source: 'entered' },
      { exerciseId: 'row', oneRmKg: 80, effectiveDate: '2026-01-01', source: 'entered' },
      { exerciseId: 'curl', oneRmKg: 30, effectiveDate: '2026-01-01', source: 'entered' },
    ];

    // User started 3 days ago -> windowDays = 7
    const sessions: EngineWorkoutSession[] = [
      {
        id: 's1',
        sessionDate: '2026-01-07',
        sets: [
          { exerciseId: 'bench', weight: 85, reps: 5 }, // 85% -> heavy
          { exerciseId: 'bench', weight: 70, reps: 10 }, // 70% -> moderate
          { exerciseId: 'row', weight: 60, reps: 8 }, // 75% -> moderate
          { exerciseId: 'row', weight: 60, reps: 8 }, // 75% -> moderate
          { exerciseId: 'curl', weight: 15, reps: 12 }, // 50% -> light
        ],
      },
    ];

    const result = computeGroupMetrics({
      sessions,
      exercises,
      oneRmRecords: oneRms,
      viewDate: '2026-01-10',
    });

    it('computes windowDays = 7 and exact group metrics for all 10 groups', () => {
      expect(result.window.windowDays).toBe(7);
      expect(result.sessionCount).toBe(1);
      expect(result.totalSets).toBe(5);
      expect(result.unmappedSets).toBe(0);
      expect(result.unclassifiedSets).toBe(0);

      const byKey = Object.fromEntries(result.groups.map((g) => [g.groupKey, g]));

      expect(byKey.chest.setsPerWeek).toBe(2.0);
      expect(byKey.chest.zoneShare).toEqual({ heavy: 50, moderate: 50, light: 0, unclassified: 0 });

      expect(byKey.back.setsPerWeek).toBe(2.0);
      expect(byKey.back.zoneShare).toEqual({ heavy: 0, moderate: 100, light: 0, unclassified: 0 });

      expect(byKey.shoulders.setsPerWeek).toBe(2.0);
      expect(byKey.shoulders.zoneShare).toEqual({ heavy: 25, moderate: 75, light: 0, unclassified: 0 });

      expect(byKey.triceps.setsPerWeek).toBe(1.0);
      expect(byKey.triceps.zoneShare).toEqual({ heavy: 50, moderate: 50, light: 0, unclassified: 0 });

      expect(byKey.biceps.setsPerWeek).toBe(2.0);
      expect(byKey.biceps.zoneShare).toEqual({ heavy: 0, moderate: 50, light: 50, unclassified: 0 });

      // Other 5 groups are 0.0 with null zoneShare
      for (const k of ['abs', 'quads', 'hamstrings', 'glutes', 'calves'] as const) {
        expect(byKey[k].setsPerWeek).toBe(0);
        expect(byKey[k].zoneShare).toBeNull();
      }
    });

    it('computes exact Goal Reference Panel values for all 3 goals', () => {
      const strength = computeGoalPanel('strength', result);
      expect(strength.goal).toBe('strength');
      if (strength.goal === 'strength') {
        expect(strength.heavySets).toBe(1);
        expect(strength.classifiedSets).toBe(5);
        expect(strength.heavySharePct).toBe(20);
        expect(strength.heavyDaysPerWeek).toBe(1.0);
      }

      const hypertrophy = computeGoalPanel('hypertrophy', result);
      expect(hypertrophy.goal).toBe('hypertrophy');
      if (hypertrophy.goal === 'hypertrophy') {
        const chest = hypertrophy.groupSetsPerWeek.find((g) => g.groupKey === 'chest');
        expect(chest?.setsPerWeek).toBe(2.0);
      }

      const general = computeGoalPanel('general_health', result);
      expect(general.goal).toBe('general_health');
      if (general.goal === 'general_health') {
        expect(general.activeDaysPerWeek).toBe(1.0);
        expect(general.activeGroupCount).toBe(5);
        expect(general.totalGroupCount).toBe(10);
      }
    });
  });

  describe('7. Window, Rounding, daysPerWeek, delta, and empty state (Section 7.3 & P1-6)', () => {
    it('computes windowDays = 7 / 11 / 28 for started 3 / 10 / 40 days ago', () => {
      expect(computeWindow('2026-01-28', '2026-01-31').windowDays).toBe(7);
      expect(computeWindow('2026-01-21', '2026-01-31').windowDays).toBe(11);
      expect(computeWindow('2025-12-22', '2026-01-31').windowDays).toBe(28);
    });

    it('rounds setsPerWeek half-up using exact integers', () => {
      // 2.5 in 28 days (t2 = 5) -> 0.625 -> 0.6
      expect(computeSetsPerWeekTenths(5, 28) / 10).toBe(0.6);
      // 9.0 in 28 days (t2 = 18) -> 2.25 -> 2.3 (half-up)
      expect(computeSetsPerWeekTenths(18, 28) / 10).toBe(2.3);
      // 4.5 in 28 days (t2 = 9) -> 1.125 -> 1.1
      expect(computeSetsPerWeekTenths(9, 28) / 10).toBe(1.1);
      // 2.0 in 7 days (t2 = 4) -> 2.0
      expect(computeSetsPerWeekTenths(4, 7) / 10).toBe(2.0);
    });

    it('computes zoneShare via largest remainder with heavy -> moderate -> light -> unclassified tie-break', () => {
      const share = computeZoneShare({ heavy: 2, moderate: 2, light: 2, unclassified: 0 });
      expect(share).toEqual({ heavy: 34, moderate: 33, light: 33, unclassified: 0 });
      expect(
        (share?.heavy ?? 0) + (share?.moderate ?? 0) + (share?.light ?? 0) + (share?.unclassified ?? 0)
      ).toBe(100);
    });

    it('counts daysPerWeek only when daily group contribution >= 1.0', () => {
      const exercises: EngineExercise[] = [
        {
          id: 'bench',
          muscles: [
            { muscleName: 'chest', role: 'primary' },
            { muscleName: 'tricep', role: 'secondary' },
          ],
        },
      ];
      // Day 1: 1 set -> triceps gets 0.5 (does NOT qualify)
      // Day 2: 2 sets -> triceps gets 1.0 (DOES qualify)
      const sessions: EngineWorkoutSession[] = [
        { sessionDate: '2026-01-01', sets: [{ exerciseId: 'bench', weight: 60, reps: 10 }] },
        {
          sessionDate: '2026-01-03',
          sets: [
            { exerciseId: 'bench', weight: 60, reps: 10 },
            { exerciseId: 'bench', weight: 60, reps: 10 },
          ],
        },
      ];

      const res = computeGroupMetrics({
        sessions,
        exercises,
        oneRmRecords: [],
        viewDate: '2026-01-07',
      });
      const triceps = res.groups.find((g) => g.groupKey === 'triceps')!;
      expect(triceps.qualifyingDays).toBe(1);
      expect(triceps.daysPerWeek).toBe(1.0);
    });

    it('sets delta to null when previous window precedes firstSessionDate, and computes delta when full previous window exists', () => {
      const exercises: EngineExercise[] = [
        { id: 'curl', muscles: [{ muscleName: 'bicep', role: 'primary' }] },
      ];
      const early = computeGroupMetrics({
        sessions: [{ sessionDate: '2026-01-25', sets: [{ exerciseId: 'curl', weight: 15, reps: 10 }] }],
        exercises,
        oneRmRecords: [],
        viewDate: '2026-01-31',
      });
      expect(early.window.hasPreviousWindow).toBe(false);
      expect(early.groups[0].delta).toBeNull();

      // First session >= 56 days ago -> full 28-day previous window exists
      const mature = computeGroupMetrics({
        sessions: [
          { sessionDate: '2026-01-01', sets: [{ exerciseId: 'curl', weight: 15, reps: 10 }] }, // prev window (4 sets? 1 set)
          {
            sessionDate: '2026-02-20',
            sets: [
              { exerciseId: 'curl', weight: 15, reps: 10 },
              { exerciseId: 'curl', weight: 15, reps: 10 },
              { exerciseId: 'curl', weight: 15, reps: 10 },
              { exerciseId: 'curl', weight: 15, reps: 10 },
            ],
          },
        ],
        exercises,
        oneRmRecords: [],
        viewDate: '2026-02-28',
      });
      expect(mature.window.hasPreviousWindow).toBe(true);
      const biceps = mature.groups.find((g) => g.groupKey === 'biceps')!;
      // Current window (Feb 1 - Feb 28): 4 sets -> 1.0/wk
      // Prev window (Jan 4 - Jan 31): 0 sets -> 0.0/wk (Jan 1 is before Jan 4)
      expect(biceps.setsPerWeek).toBe(1.0);
      expect(biceps.delta).toBe(1.0);
    });

    it('handles empty sessions cleanly with no NaN or Infinity', () => {
      const res = computeGroupMetrics({
        sessions: [],
        exercises: [],
        oneRmRecords: [],
        viewDate: '2026-01-31',
      });
      expect(res.totalSets).toBe(0);
      expect(res.sessionCount).toBe(0);
      expect(Number.isFinite(res.activeDaysPerWeek)).toBe(true);
      for (const g of res.groups) {
        expect(g.setsPerWeek).toBe(0);
        expect(g.daysPerWeek).toBe(0);
        expect(g.zoneShare).toBeNull();
        expect(g.delta).toBeNull();
      }
    });

    it('counts unmapped sets (hip_flexor only) separately', () => {
      const exercises: EngineExercise[] = [
        { id: 'hf', muscles: [{ muscleName: 'hip_flexor', role: 'primary' }] },
      ];
      const res = computeGroupMetrics({
        sessions: [
          {
            sessionDate: '2026-01-30',
            sets: [
              { exerciseId: 'hf', weight: 10, reps: 12 },
              { exerciseId: 'hf', weight: 0, reps: 15 },
            ],
          },
        ],
        exercises,
        oneRmRecords: [],
        viewDate: '2026-01-31',
      });
      expect(res.totalSets).toBe(2);
      expect(res.unmappedSets).toBe(2);
      expect(res.unclassifiedSets).toBe(1);
    });
  });

  describe('8. Property Tests (P1-6)', () => {
    const exercises: EngineExercise[] = [
      {
        id: 'bench',
        muscles: [
          { muscleName: 'chest', role: 'primary' },
          { muscleName: 'tricep', role: 'secondary' },
        ],
      },
      {
        id: 'squat',
        muscles: [
          { muscleName: 'quad', role: 'primary' },
          { muscleName: 'glute', role: 'secondary' },
        ],
      },
    ];

    const sessions: EngineWorkoutSession[] = [
      {
        sessionDate: '2026-01-20',
        sets: [
          { exerciseId: 'bench', weight: 80, reps: 5 },
          { exerciseId: 'bench', weight: 65, reps: 10 },
        ],
      },
      {
        sessionDate: '2026-01-23',
        sets: [
          { exerciseId: 'squat', weight: 100, reps: 6 },
          { exerciseId: 'squat', weight: 70, reps: 12 },
        ],
      },
      {
        sessionDate: '2026-01-26',
        sets: [{ exerciseId: 'bench', weight: 50, reps: 15 }],
      },
    ];

    it('is invariant to session ordering', () => {
      const a = computeGroupMetrics({
        sessions,
        exercises,
        oneRmRecords: [],
        viewDate: '2026-01-28',
      });
      const b = computeGroupMetrics({
        sessions: [...sessions].reverse(),
        exercises,
        oneRmRecords: [],
        viewDate: '2026-01-28',
      });
      expect(b).toEqual(a);
    });

    it('preserves zoneShare when multiplying every set count by k', () => {
      const k = 3;
      const scaledSessions = sessions.map((s) => ({
        ...s,
        sets: Array.from({ length: k }, () => s.sets).flat(),
      }));

      const orig = computeGroupMetrics({
        sessions,
        exercises,
        oneRmRecords: [],
        viewDate: '2026-01-28',
      });
      const scaled = computeGroupMetrics({
        sessions: scaledSessions,
        exercises,
        oneRmRecords: [],
        viewDate: '2026-01-28',
      });

      orig.groups.forEach((g, idx) => {
        expect(scaled.groups[idx].zoneShare).toEqual(g.zoneShare);
      });
    });
  });

  describe('9. Weekly Trend (FR-29) and Post-Session Summary (FR-30)', () => {
    it('leaves weeks prior to firstSessionDate as null', () => {
      const exercises: EngineExercise[] = [
        { id: 'curl', muscles: [{ muscleName: 'bicep', role: 'primary' }] },
      ];
      const trend = computeWeeklyTrend({
        sessions: [{ sessionDate: '2026-01-28', sets: [{ exerciseId: 'curl', weight: 15, reps: 10 }] }],
        exercises,
        viewDate: '2026-01-31',
        weeks: 4,
      });
      expect(trend).toHaveLength(4);
      // First 3 weeks are before 2026-01-28
      expect(trend[0].groupSets).toBeNull();
      expect(trend[1].groupSets).toBeNull();
      expect(trend[2].groupSets).toBeNull();
      // Last week contains 2026-01-28
      expect(trend[3].groupSets?.biceps).toBe(1);
    });

    it('computes post-session summary accurately without alerts', () => {
      const exercises: EngineExercise[] = [
        {
          id: 'bench',
          muscles: [
            { muscleName: 'chest', role: 'primary' },
            { muscleName: 'tricep', role: 'secondary' },
          ],
        },
      ];
      const summary = computeSessionSummary({
        session: {
          sessionDate: '2026-01-30',
          sets: [
            { exerciseId: 'bench', weight: 80, reps: 5 },
            { exerciseId: 'bench', weight: 0, reps: 15 },
          ],
        },
        exercises,
        oneRmRecords: [],
      });
      expect(summary.totalSets).toBe(2);
      expect(summary.unclassifiedSets).toBe(1);
      expect(summary.zoneShare).toEqual({ heavy: 50, moderate: 0, light: 0, unclassified: 50 });
      const chest = summary.groupContributions.find((g) => g.groupKey === 'chest');
      const triceps = summary.groupContributions.find((g) => g.groupKey === 'triceps');
      expect(chest?.sets).toBe(2);
      expect(triceps?.sets).toBe(1);
    });
  });

  describe('10. load_type rules (CHANGE_SPEC.md Section 2.7 & 2.9)', () => {
    it('classifies bodyweight sets strictly by reps regardless of weight or 1RM', () => {
      // bodyweight, 0 kg x 12 -> light
      expect(classifyZone(0, 12, null, 'bodyweight')).toBe('light');
      // bodyweight, +10 kg x 8 -> heavy (added weight ignored)
      expect(classifyZone(10, 8, null, 'bodyweight')).toBe('heavy');
      // bodyweight with 1RM still uses reps (ignoring 1RM)
      expect(classifyZone(10, 8, 100, 'bodyweight')).toBe('heavy'); // would be 10% light if 1RM used
      expect(classifyZone(95, 15, 100, 'bodyweight')).toBe('light'); // would be 95% heavy if 1RM used
    });

    it('matches exact rep boundaries for bodyweight (8/9/11/12)', () => {
      expect(classifyZone(0, 8, null, 'bodyweight')).toBe('heavy');
      expect(classifyZone(0, 9, null, 'bodyweight')).toBe('moderate');
      expect(classifyZone(0, 11, null, 'bodyweight')).toBe('moderate');
      expect(classifyZone(0, 12, null, 'bodyweight')).toBe('light');
    });

    it('returns unclassified for load_type = unclassified regardless of weight, reps, or 1RM', () => {
      expect(classifyZone(0, 10, null, 'unclassified')).toBe('unclassified');
      expect(classifyZone(50, 5, 60, 'unclassified')).toBe('unclassified');
      expect(classifyZone(100, 1, 100, 'unclassified')).toBe('unclassified');
    });

    it('keeps external weight = 0 as unclassified and defaults omitted loadType to external', () => {
      expect(classifyZone(0, 8, 100, 'external')).toBe('unclassified');
      expect(classifyZone(0, 8, 100)).toBe('unclassified');
      expect(classifyZone(80, 5, 100)).toBe('heavy');
    });

    it('matches Section 2.7 worked example (quads 6.0 sets, zoneShare 33/17/33/17, Strength 2/5 = 40%)', () => {
      const exercises: EngineExercise[] = [
        {
          id: 'lunge',
          name: 'Walking lunge',
          loadType: 'bodyweight',
          muscles: [
            { muscleName: 'quad', role: 'primary' },
            { muscleName: 'glute', role: 'primary' },
            { muscleName: 'hamstring', role: 'secondary' },
          ],
        },
        {
          id: 'squat',
          name: 'Barbell back squat',
          loadType: 'external',
          muscles: [
            { muscleName: 'quad', role: 'primary' },
            { muscleName: 'glute', role: 'primary' },
          ],
        },
        {
          id: 'mc',
          name: 'Mountain climber',
          loadType: 'unclassified',
          muscles: [
            { muscleName: 'hip_flexor', role: 'primary' },
            { muscleName: 'abs', role: 'primary' },
            { muscleName: 'quad', role: 'secondary' },
          ],
        },
      ];

      const oneRms: EngineOneRmRecord[] = [
        { exerciseId: 'squat', oneRmKg: 100, effectiveDate: '2026-01-01', source: 'entered' },
        // Even if an old 1RM exists for a bodyweight exercise, engine must ignore it
        { exerciseId: 'lunge', oneRmKg: 100, effectiveDate: '2026-01-01', source: 'entered' },
      ];

      const sessions: EngineWorkoutSession[] = [
        {
          sessionDate: '2026-01-07',
          sets: [
            { exerciseId: 'lunge', weight: 0, reps: 12 }, // light, quads +1.0
            { exerciseId: 'lunge', weight: 0, reps: 12 }, // light, quads +1.0
            { exerciseId: 'lunge', weight: 10, reps: 8 }, // heavy (reps), quads +1.0
            { exerciseId: 'squat', weight: 80, reps: 5 }, // heavy (80%), quads +1.0
            { exerciseId: 'squat', weight: 70, reps: 10 }, // moderate (70%), quads +1.0
            { exerciseId: 'mc', weight: 0, reps: 20 }, // unclassified, quads +0.5
            { exerciseId: 'mc', weight: 0, reps: 20 }, // unclassified, quads +0.5
          ],
        },
      ];

      const res = computeGroupMetrics({
        sessions,
        exercises,
        oneRmRecords: oneRms,
        viewDate: '2026-01-10',
      });

      const quads = res.groups.find((g) => g.groupKey === 'quads')!;
      expect(quads.setsPerWeek).toBe(6.0);
      expect(quads.zoneShare).toEqual({
        heavy: 33,
        moderate: 17,
        light: 33,
        unclassified: 17,
      });

      const strength = computeGoalPanel('strength', res);
      expect(strength.goal).toBe('strength');
      if (strength.goal === 'strength') {
        expect(strength.heavySets).toBe(2);
        expect(strength.classifiedSets).toBe(5);
        expect(strength.heavySharePct).toBe(40);
      }
    });
  });
});
