/**
 * Pure adapters converting Supabase rows to pure Volume Distribution Engine inputs.
 */

import type {
  ExerciseOneRm,
  ExerciseWithMuscles,
  WorkoutSessionWithSets,
} from '../types/database';
import type {
  EngineExercise,
  EngineOneRmRecord,
  EngineWorkoutSession,
} from './volumeEngine';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  MUSCLE_GROUPS_ORDER,
  normalizeLoadType,
  type MuscleGroupKey,
} from '../constants/distributionConfig';

export function toEngineExercises(exercises: readonly ExerciseWithMuscles[]): EngineExercise[] {
  return exercises.map((ex) => ({
    id: ex.id,
    name: ex.name,
    loadType: normalizeLoadType(ex.load_type),
    muscles: (ex.exercise_muscles ?? [])
      .filter((em) => Boolean(em.muscle?.name))
      .map((em) => ({
        muscleName: em.muscle.name,
        role: em.role,
      })),
  }));
}

export function toEngineSessions(
  sessions: readonly WorkoutSessionWithSets[]
): EngineWorkoutSession[] {
  return sessions.map((s) => ({
    id: s.id,
    sessionDate: s.session_date,
    sets: (s.workout_sets ?? []).map((ws) => ({
      exerciseId: ws.exercise_id,
      reps: ws.reps,
      weight: ws.weight,
    })),
  }));
}

export function toEngineOneRms(records: readonly ExerciseOneRm[]): EngineOneRmRecord[] {
  return records.map((r) => ({
    exerciseId: r.exercise_id,
    oneRmKg: r.one_rm_kg,
    effectiveDate: r.effective_date,
    source: r.source,
  }));
}

/**
 * Derive which of the 10 muscle groups an exercise belongs to (primary first, then secondary).
 */
export function getExerciseMuscleGroups(
  exercise: ExerciseWithMuscles,
  muscleToGroup: Readonly<Record<string, MuscleGroupKey | null>> = DEFAULT_MUSCLE_TO_GROUP
): { primary: MuscleGroupKey[]; secondary: MuscleGroupKey[]; all: MuscleGroupKey[] } {
  const primarySet = new Set<MuscleGroupKey>();
  const secondarySet = new Set<MuscleGroupKey>();

  for (const em of exercise.exercise_muscles ?? []) {
    const groupKey = em.muscle?.name ? muscleToGroup[em.muscle.name] : null;
    if (!groupKey) continue;
    if (em.role === 'primary') {
      primarySet.add(groupKey);
    } else {
      secondarySet.add(groupKey);
    }
  }

  for (const p of primarySet) {
    secondarySet.delete(p);
  }

  const order = MUSCLE_GROUPS_ORDER.map((g) => g.group_key);
  const primary = order.filter((k) => primarySet.has(k));
  const secondary = order.filter((k) => secondarySet.has(k));
  const all = order.filter((k) => primarySet.has(k) || secondarySet.has(k));

  return { primary, secondary, all };
}
