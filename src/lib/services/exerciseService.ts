/**
 * Exercise Service — Supabase queries for exercises, muscles, and mappings
 */

import { createClient } from '../supabase/server';
import type { ExerciseWithMuscles, Muscle } from '../types/database';
import { COMPREHENSIVE_EXERCISES, ALL_MUSCLES } from '../data/exerciseDatabase';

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

    let query = supabase
      .from('exercises')
      .select(`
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
      `)
      .order('name');

    if (activeUserId) {
      query = query.or(`user_id.is.null,user_id.eq.${activeUserId}`);
    } else {
      query = query.is('user_id', null);
    }

    const { data, error } = await query;

    if (!error && data && data.length > 0) {
      const filteredData = (data as unknown as ExerciseWithMuscles[])
        .filter((e) => !e.user_id || e.user_id === activeUserId)
        .map((e) => ({
          ...e,
          is_custom: Boolean(e.user_id),
        }));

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
      );
      return [...filteredData, ...extra];
    }
  } catch (err) {
    console.warn('Exercise service fallback to local catalog:', err);
  }

  return COMPREHENSIVE_EXERCISES;
}

/**
 * Fetch a single exercise by ID with its muscle mappings.
 */
export async function getExerciseById(id: string): Promise<ExerciseWithMuscles | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('exercises')
      .select(`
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
      `)
      .eq('id', id)
      .single();

    if (!error && data) {
      const ex = data as unknown as ExerciseWithMuscles;
      return { ...ex, is_custom: Boolean(ex.user_id) };
    }
  } catch {
    // fallback below
  }

  return COMPREHENSIVE_EXERCISES.find((e) => e.id === id) ?? null;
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
