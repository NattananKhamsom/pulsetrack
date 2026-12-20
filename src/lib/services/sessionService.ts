/**
 * Session Service — Supabase queries for workout sessions and sets (v4: no RPE/ITL)
 */

import { createClient } from '../supabase/server';
import type { WorkoutSession, WorkoutSessionWithSets, WorkoutSet } from '../types/database';

/**
 * Fetch user sessions with sets and exercise data, optionally filtered by date range.
 */
export async function getSessions(
  userId: string,
  options?: { days?: number; from?: string; to?: string }
): Promise<WorkoutSessionWithSets[]> {
  const supabase = await createClient();

  const buildQuery = (includeLoadType: boolean) => {
    const exerciseFields = includeLoadType
      ? `id, user_id, name, description, equipment, media_url, load_type, created_at`
      : `id, user_id, name, description, equipment, media_url, created_at`;

    let q = supabase
      .from('workout_sessions')
      .select(`
        id,
        user_id,
        session_date,
        created_at,
        workout_sets (
          id,
          session_id,
          exercise_id,
          set_number,
          reps,
          weight,
          created_at,
          exercise:exercises (${exerciseFields})
        )
      `)
      .eq('user_id', userId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (options?.days) {
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - options.days);
      q = q.gte('session_date', fromDate.toISOString().split('T')[0]);
    } else if (options?.from && options?.to) {
      q = q.gte('session_date', options.from).lte('session_date', options.to);
    }
    return q;
  };

  let { data, error } = await buildQuery(true);
  if (error && error.message.includes('load_type')) {
    const fallback = await buildQuery(false);
    data = fallback.data;
    error = fallback.error;
  }

  if (error) throw error;
  return (data as unknown as WorkoutSessionWithSets[]) ?? [];
}

/**
 * Create a new workout session (user_id + session_date only).
 */
export async function createSession(
  userId: string,
  sessionDate: string
): Promise<WorkoutSession> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: userId,
      session_date: sessionDate,
    })
    .select('id, user_id, session_date, created_at')
    .single();

  if (error) throw error;
  return data as WorkoutSession;
}

/**
 * Add multiple completed sets to a session in a single atomic batch insert.
 */
export async function addSets(
  sessionId: string,
  sets: { exerciseId: string; setNumber: number; reps: number; weight: number }[]
): Promise<WorkoutSet[]> {
  if (sets.length === 0) return [];
  const supabase = await createClient();
  const rows = sets.map((s) => ({
    session_id: sessionId,
    exercise_id: s.exerciseId,
    set_number: s.setNumber,
    reps: Math.max(1, parseInt(String(s.reps), 10) || 1),
    weight: Math.max(0, Number(s.weight) || 0),
  }));

  const { data, error } = await supabase
    .from('workout_sets')
    .insert(rows)
    .select('id, session_id, exercise_id, set_number, reps, weight, created_at');

  if (error) throw error;
  return (data as WorkoutSet[]) ?? [];
}

/**
 * Delete an entire session (cascade deletes sets).
 */
export async function deleteSession(sessionId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('workout_sessions')
    .delete()
    .eq('id', sessionId);

  if (error) throw error;
}
