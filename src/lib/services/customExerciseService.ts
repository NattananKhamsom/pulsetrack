import type { ExerciseWithMuscles, MuscleRole } from '../types/database';
import { ALL_MUSCLES } from '../data/exerciseDatabase';

/**
 * Deterministic UUIDs for standard 17 muscles in Supabase seed
 */
export const MUSCLE_SEED_UUIDS: Record<string, string> = {
  chest: 'a1000000-0000-0000-0000-000000000001',
  shoulder_front: 'a1000000-0000-0000-0000-000000000002',
  tricep: 'a1000000-0000-0000-0000-000000000003',
  lat: 'a1000000-0000-0000-0000-000000000004',
  trap_upper: 'a1000000-0000-0000-0000-000000000005',
  trap_mid: 'a1000000-0000-0000-0000-000000000006',
  rear_delt: 'a1000000-0000-0000-0000-000000000007',
  bicep: 'a1000000-0000-0000-0000-000000000008',
  rhomboid: 'a1000000-0000-0000-0000-000000000009',
  quad: 'a1000000-0000-0000-0000-000000000010',
  hamstring: 'a1000000-0000-0000-0000-000000000011',
  glute: 'a1000000-0000-0000-0000-000000000012',
  hip_flexor: 'a1000000-0000-0000-0000-000000000013',
  calf: 'a1000000-0000-0000-0000-000000000014',
  abs: 'a1000000-0000-0000-0000-000000000015',
  obliques: 'a1000000-0000-0000-0000-000000000016',
  lower_back: 'a1000000-0000-0000-0000-000000000017',
};

/**
 * Optional draft cache helpers in localStorage (Supabase is source of truth per P2)
 */
const DRAFT_KEY_PREFIX = 'tvdl_custom_exercise_draft_';

export function saveExerciseDraft(userId: string, draft: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${DRAFT_KEY_PREFIX}${userId}`, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function loadExerciseDraft(userId: string): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${DRAFT_KEY_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function clearExerciseDraft(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${DRAFT_KEY_PREFIX}${userId}`);
  } catch {
    // ignore
  }
}

/**
 * Construct an optimistic ExerciseWithMuscles object matching Supabase rows.
 */
export function buildCustomExercise(params: {
  id: string;
  name: string;
  primaryMuscleKeys: string[];
  secondaryMuscleKeys?: string[];
  equipment?: string;
  description?: string;
  userId: string;
}): ExerciseWithMuscles {
  const uniquePrimary = Array.from(new Set(params.primaryMuscleKeys));
  const primarySet = new Set(uniquePrimary);
  const uniqueSecondary = Array.from(
    new Set((params.secondaryMuscleKeys ?? []).filter((k) => k && !primarySet.has(k)))
  );

  const exerciseMuscles: ExerciseWithMuscles['exercise_muscles'] = [];

  for (const key of uniquePrimary) {
    const muscle = ALL_MUSCLES[key] || {
      id: MUSCLE_SEED_UUIDS[key] || `m-${key}`,
      name: key,
      body_region: 'upper' as const,
      svg_front_id: null,
      svg_back_id: null,
    };
    exerciseMuscles.push({
      id: `${params.id}-p-${key}`,
      exercise_id: params.id,
      muscle_id: MUSCLE_SEED_UUIDS[key] || muscle.id,
      role: 'primary' as MuscleRole,
      muscle,
    });
  }

  for (const key of uniqueSecondary) {
    const muscle = ALL_MUSCLES[key] || {
      id: MUSCLE_SEED_UUIDS[key] || `m-${key}`,
      name: key,
      body_region: 'upper' as const,
      svg_front_id: null,
      svg_back_id: null,
    };
    exerciseMuscles.push({
      id: `${params.id}-s-${key}`,
      exercise_id: params.id,
      muscle_id: MUSCLE_SEED_UUIDS[key] || muscle.id,
      role: 'secondary' as MuscleRole,
      muscle,
    });
  }

  return {
    id: params.id,
    user_id: params.userId,
    name: params.name.trim(),
    equipment: params.equipment?.trim() || null,
    description: params.description?.trim() || null,
    media_url: null,
    created_at: new Date().toISOString(),
    is_custom: true,
    exercise_muscles: exerciseMuscles,
  };
}
