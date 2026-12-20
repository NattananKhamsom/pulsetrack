/**
 * Exercise Service — Supabase queries for exercises, muscles, and mappings
 */

import { createClient } from '../supabase/server';
import type { ExerciseWithMuscles, Muscle } from '../types/database';
import { COMPREHENSIVE_EXERCISES, ALL_MUSCLES } from '../data/exerciseDatabase';
import { normalizeLoadType } from '../constants/distributionConfig';

const EXERCISE_SELECT_V5 = `
  id,
  user_id,
  name,
  description,
  equipment,
  media_url,
  load_type,
  instructions,
  created_at,
  exercise_muscles (
    id,
    exercise_id,
    muscle_id,
    role,
    muscle:muscles (*)
  )
`;

const EXERCISE_SELECT_LEGACY = `
  id,
  user_id,
  name,
  description,
  equipment,
  media_url,
  created_at,
  exercise_muscles (
    id,
    exercise_id,
    muscle_id,
    role,
    muscle:muscles (*)
  )
`;

function normalizeExerciseRow(e: ExerciseWithMuscles): ExerciseWithMuscles {
  return {
    ...e,
    load_type: normalizeLoadType(e.load_type),
    instructions: Array.isArray(e.instructions) ? e.instructions : [],
    is_custom: Boolean(e.user_id),
  };
}

/**
 * Fetch all exercises with their muscle mappings, strictly isolated to system exercises (user_id IS NULL)
 * and the current user's custom exercises.
 */
export async function getExercisesWithMuscles(userId?: string): Promise<ExerciseWithMuscles[]> {
  try {
    const supabase = await createClient();

    let activeUserId = userId;
    if (!activeUserId) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      activeUserId = session?.user?.id;
    }

    const buildQuery = (selectStr: string) => {
      let q = supabase.from('exercises').select(selectStr).order('name');
      if (activeUserId) {
        q = q.or(`user_id.is.null,user_id.eq.${activeUserId}`);
      } else {
        q = q.is('user_id', null);
      }
      return q;
    };

    let { data, error } = await buildQuery(EXERCISE_SELECT_V5);

    // Graceful fallback before v5_load_type_and_catalog.sql is applied
    if (error && (error.message.includes('load_type') || error.message.includes('instructions'))) {
      const fallback = await buildQuery(EXERCISE_SELECT_LEGACY);
      data = fallback.data as typeof data;
      error = fallback.error;
    }

    if (!error && data && data.length > 0) {
      const filteredData = (data as unknown as ExerciseWithMuscles[])
        .filter((e) => !e.user_id || e.user_id === activeUserId)
        .map(normalizeExerciseRow);

      const hasLegs = filteredData.some((e) =>
        e.exercise_muscles?.some(
          (em) => em.muscle?.name === 'quad' || em.muscle?.name === 'hamstring'
        )
      );
      if (hasLegs) {
        return filteredData;
      }

      const existingNames = new Set(filteredData.map((e) => e.name.toLowerCase()));
      const extra = COMPREHENSIVE_EXERCISES.filter(
        (ce) => !existingNames.has(ce.name.toLowerCase())
      ).map(normalizeExerciseRow);
      return [...filteredData, ...extra];
    }
  } catch (err) {
    console.warn('Exercise service fallback to local catalog:', err);
  }

  return COMPREHENSIVE_EXERCISES.map(normalizeExerciseRow);
}

/**
 * Fetch a single exercise by ID with its muscle mappings.
 */
export async function getExerciseById(id: string): Promise<ExerciseWithMuscles | null> {
  try {
    const supabase = await createClient();
    let { data, error } = await supabase
      .from('exercises')
      .select(EXERCISE_SELECT_V5)
      .eq('id', id)
      .single();

    if (error && (error.message.includes('load_type') || error.message.includes('instructions'))) {
      const fallback = await supabase
        .from('exercises')
        .select(EXERCISE_SELECT_LEGACY)
        .eq('id', id)
        .single();
      data = fallback.data as typeof data;
      error = fallback.error;
    }

    if (!error && data) {
      return normalizeExerciseRow(data as unknown as ExerciseWithMuscles);
    }
  } catch {
    // fallback below
  }

  const found = COMPREHENSIVE_EXERCISES.find((e) => e.id === id);
  return found ? normalizeExerciseRow(found) : null;
}

/**
 * Fetch all muscles.
 */
export async function getMuscles(): Promise<Muscle[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('muscles')
      .select('*')
      .order('body_region')
      .order('name');

    if (!error && data && data.length > 0) return data as unknown as Muscle[];
  } catch (err) {
    console.warn('Fallback to ALL_MUSCLES record:', err);
  }

  return Object.values(ALL_MUSCLES);
}
