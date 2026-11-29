/**
 * 1RM Service — Supabase queries for exercise_one_rms
 */

import { createClient } from '../supabase/server';
import type { ExerciseOneRm } from '../types/database';

/**
 * Fetch all 1RM history rows for a user ordered by effective_date descending.
 * Returns [] gracefully if exercise_one_rms has not been migrated yet.
 */
export async function getUserOneRms(userId: string): Promise<ExerciseOneRm[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('exercise_one_rms')
      .select('*')
      .eq('user_id', userId)
      .order('effective_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('getUserOneRms notice:', error.message);
      return [];
    }

    return ((data ?? []) as unknown as ExerciseOneRm[]).map((row) => ({
      ...row,
      one_rm_kg: Number(row.one_rm_kg),
    }));
  } catch (err) {
    console.warn('getUserOneRms fallback:', err);
    return [];
  }
}

/**
 * Fetch 1RM history for a single exercise.
 */
export async function getExerciseOneRms(
  userId: string,
  exerciseId: string
): Promise<ExerciseOneRm[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('exercise_one_rms')
      .select('*')
      .eq('user_id', userId)
      .eq('exercise_id', exerciseId)
      .order('effective_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('getExerciseOneRms notice:', error.message);
      return [];
    }

    return ((data ?? []) as unknown as ExerciseOneRm[]).map((row) => ({
      ...row,
      one_rm_kg: Number(row.one_rm_kg),
    }));
  } catch (err) {
    console.warn('getExerciseOneRms fallback:', err);
    return [];
  }
}
