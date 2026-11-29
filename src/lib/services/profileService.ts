/**
 * Profile Service — Supabase queries for user profiles (v4: training_goal only)
 */

import { createClient } from '../supabase/server';
import type { Profile } from '../types/database';
import { normalizeTrainingGoal } from '../constants/distributionConfig';

/**
 * Get the current user's profile.
 */
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, training_goal, created_at, updated_at')
    .eq('id', userId)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  if (!data) return null;

  return {
    id: data.id,
    training_goal: normalizeTrainingGoal(data.training_goal),
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}
