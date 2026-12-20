// Database types matching DATABASE_SCHEMA.md (v4 — 9 target tables)

import type {
  ExerciseLoadType,
  MuscleGroupKey,
  TrainingGoalV4,
} from '../constants/distributionConfig';

export type { ExerciseLoadType };
export type TrainingGoal = TrainingGoalV4;
export type MuscleRole = 'primary' | 'secondary';
export type BodyRegion = 'upper' | 'lower' | 'core';
export type OneRmSource = 'entered' | 'estimated';

export interface CustomExercisePayload {
  id?: string;
  name: string;
  equipment?: string;
  description?: string;
  loadType?: ExerciseLoadType;
  instructions?: string[];
  primaryMuscleKeys: string[];
  secondaryMuscleKeys?: string[];
}

// --- 1. profiles ---
export interface Profile {
  id: string; // uuid, FK -> auth.users(id)
  training_goal: TrainingGoal;
  created_at: string;
  updated_at: string;
}

// --- 2. muscles ---
export interface Muscle {
  id: string;
  name: string;
  body_region: BodyRegion;
  svg_front_id: string | null;
  svg_back_id: string | null;
}

// --- 3. muscle_groups ---
export interface MuscleGroup {
  id: string;
  group_key: MuscleGroupKey;
  label_th: string;
  label_en: string;
  sort_order: number;
}

// --- 4. muscle_group_members ---
export interface MuscleGroupMember {
  id: string;
  group_id: string;
  muscle_id: string;
}

// --- 5. exercises ---
export interface Exercise {
  id: string;
  user_id?: string | null; // NULL = system catalog exercise
  name: string;
  description: string | null;
  equipment: string | null;
  media_url: string | null;
  load_type?: ExerciseLoadType;
  instructions?: string[] | null;
  created_at: string;
  is_custom?: boolean;
}

// --- 6. exercise_muscles ---
export interface ExerciseMuscle {
  id: string;
  exercise_id: string;
  muscle_id: string;
  role: MuscleRole;
}

// --- 7. exercise_one_rms ---
export interface ExerciseOneRm {
  id: string;
  user_id: string;
  exercise_id: string;
  one_rm_kg: number;
  source: OneRmSource;
  effective_date: string; // YYYY-MM-DD
  created_at: string;
}

// --- 8. workout_sessions ---
export interface WorkoutSession {
  id: string;
  user_id: string;
  session_date: string; // YYYY-MM-DD
  created_at: string;
}

// --- 9. workout_sets ---
export interface WorkoutSet {
  id: string;
  session_id: string;
  exercise_id: string;
  set_number: number;
  reps: number;
  weight: number; // numeric(6,2), 0 = bodyweight
  created_at: string;
}

// ----- Enriched / Joined Types -----

export interface ExerciseWithMuscles extends Exercise {
  exercise_muscles: (ExerciseMuscle & { muscle: Muscle })[];
}

export interface WorkoutSessionWithSets extends WorkoutSession {
  workout_sets: (WorkoutSet & { exercise: Exercise })[];
}

export interface ExerciseOneRmWithExercise extends ExerciseOneRm {
  exercise?: Exercise | null;
}
