-- ============================================================================
-- Prototype of Training Volume Distribution Logger (v4) — Non-Destructive Migration
-- Run this in Supabase Dashboard -> SQL Editor (idempotent / safe to re-run)
--
-- What this migration does:
--   1. [P0-1] Fixes RLS security vulnerabilities on exercises & exercise_muscles,
--             and adds missing UPDATE policy on workout_sets
--   2. [P1-1] Migrates profiles.training_goal ('general_fitness' -> 'general_health')
--             and relaxes NOT NULL on legacy profile/exercise columns
--   3. [P1-1] Creates muscle_groups (10), muscle_group_members (preliminary OI-1 seed),
--             and exercise_one_rms with strict RLS policies
--   4. Keeps legacy tables/columns untouched in DB (application no longer reads/writes them)
--      Optional DROP statements are included as comments at the bottom.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. [P0-1] FIX RLS VULNERABILITIES
-- ============================================================================

-- 1a. exercises: prevent clients from inserting system exercises (user_id IS NULL)
DROP POLICY IF EXISTS "Users can insert exercises" ON exercises;
DROP POLICY IF EXISTS "Users can insert own exercises" ON exercises;
CREATE POLICY "Users can insert own exercises"
  ON exercises FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Ensure UPDATE/DELETE remain restricted to owner
DROP POLICY IF EXISTS "Users can update own exercises" ON exercises;
CREATE POLICY "Users can update own exercises"
  ON exercises FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own exercises" ON exercises;
CREATE POLICY "Users can delete own exercises"
  ON exercises FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- 1b. exercise_muscles: allow INSERT/UPDATE/DELETE only for exercises owned by auth.uid()
DROP POLICY IF EXISTS "Authenticated can insert exercise_muscles" ON exercise_muscles;
DROP POLICY IF EXISTS "Authenticated can delete exercise_muscles" ON exercise_muscles;
DROP POLICY IF EXISTS "Users can insert own exercise_muscles" ON exercise_muscles;
DROP POLICY IF EXISTS "Users can update own exercise_muscles" ON exercise_muscles;
DROP POLICY IF EXISTS "Users can delete own exercise_muscles" ON exercise_muscles;

CREATE POLICY "Users can insert own exercise_muscles"
  ON exercise_muscles FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM exercises e
      WHERE e.id = exercise_id AND e.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own exercise_muscles"
  ON exercise_muscles FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM exercises e
      WHERE e.id = exercise_id AND e.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM exercises e
      WHERE e.id = exercise_id AND e.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own exercise_muscles"
  ON exercise_muscles FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM exercises e
      WHERE e.id = exercise_id AND e.user_id = auth.uid()
    )
  );

-- 1c. workout_sets: add UPDATE policy scoped to session ownership
DROP POLICY IF EXISTS "Users can update own sets" ON workout_sets;
CREATE POLICY "Users can update own sets"
  ON workout_sets FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workout_sessions ws
      WHERE ws.id = workout_sets.session_id AND ws.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_sessions ws
      WHERE ws.id = workout_sets.session_id AND ws.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 2. [P1-1] UPDATE profiles & exercises CONSTRAINTS (NON-DESTRUCTIVE)
-- ============================================================================

-- 2a. Migrate profiles.training_goal: general_fitness -> general_health
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_training_goal_check;

UPDATE profiles
SET training_goal = 'general_health', updated_at = now()
WHERE training_goal = 'general_fitness';

ALTER TABLE profiles
  ADD CONSTRAINT profiles_training_goal_check
  CHECK (training_goal IN ('strength', 'hypertrophy', 'general_health'));

-- 2b. Make legacy profile columns nullable (data minimization NFR-07 without dropping data)
ALTER TABLE profiles ALTER COLUMN age DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN sex DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN weight DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN training_status DROP NOT NULL;

-- 2c. Make exercises.category nullable (FR-10: custom exercises no longer require category)
ALTER TABLE exercises ALTER COLUMN category DROP NOT NULL;

-- ============================================================================
-- 3. [P1-1] CREATE muscle_groups & muscle_group_members (REFERENCE TABLES)
-- ============================================================================

CREATE TABLE IF NOT EXISTS muscle_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_key text NOT NULL UNIQUE,
  label_th text NOT NULL,
  label_en text NOT NULL,
  sort_order integer NOT NULL
);

CREATE TABLE IF NOT EXISTS muscle_group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES muscle_groups(id) ON DELETE CASCADE,
  muscle_id uuid NOT NULL REFERENCES muscles(id) ON DELETE CASCADE,
  UNIQUE (muscle_id)
);

ALTER TABLE muscle_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE muscle_group_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can read muscle_groups" ON muscle_groups;
CREATE POLICY "Authenticated can read muscle_groups"
  ON muscle_groups FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated can read muscle_group_members" ON muscle_group_members;
CREATE POLICY "Authenticated can read muscle_group_members"
  ON muscle_group_members FOR SELECT TO authenticated
  USING (true);

-- Seed 10 muscle groups (fixed display order from DATABASE_SCHEMA.md)
INSERT INTO muscle_groups (id, group_key, label_th, label_en, sort_order) VALUES
  ('d1000000-0000-0000-0000-000000000001', 'chest',      'อก',       'Chest',      1),
  ('d1000000-0000-0000-0000-000000000002', 'shoulders',  'ไหล่',     'Shoulders',  2),
  ('d1000000-0000-0000-0000-000000000003', 'biceps',     'ไบเซปส์',  'Biceps',     3),
  ('d1000000-0000-0000-0000-000000000004', 'triceps',    'ไตรเซปส์', 'Triceps',    4),
  ('d1000000-0000-0000-0000-000000000005', 'back',       'หลัง',     'Back',       5),
  ('d1000000-0000-0000-0000-000000000006', 'abs',        'หน้าท้อง', 'Abs',        6),
  ('d1000000-0000-0000-0000-000000000007', 'quads',      'หน้าขา',   'Quads',      7),
  ('d1000000-0000-0000-0000-000000000008', 'hamstrings', 'หลังขา',   'Hamstrings', 8),
  ('d1000000-0000-0000-0000-000000000009', 'glutes',     'ก้น',      'Glutes',     9),
  ('d1000000-0000-0000-0000-000000000010', 'calves',     'น่อง',     'Calves',    10)
ON CONFLICT (group_key) DO UPDATE SET
  label_th = EXCLUDED.label_th,
  label_en = EXCLUDED.label_en,
  sort_order = EXCLUDED.sort_order;

-- Seed preliminary 17 muscles -> 10 groups mapping (OI-1: hip_flexor intentionally unmapped)
INSERT INTO muscle_group_members (group_id, muscle_id)
SELECT mg.id, m.id
FROM (VALUES
  ('chest',      'chest'),
  ('shoulders',  'shoulder_front'),
  ('shoulders',  'rear_delt'),
  ('biceps',     'bicep'),
  ('triceps',    'tricep'),
  ('back',       'lat'),
  ('back',       'trap_mid'),
  ('back',       'rhomboid'),
  ('back',       'trap_upper'),
  ('back',       'lower_back'),
  ('abs',        'abs'),
  ('abs',        'obliques'),
  ('quads',      'quad'),
  ('hamstrings', 'hamstring'),
  ('glutes',     'glute'),
  ('calves',     'calf')
) AS mapping(group_key, muscle_name)
JOIN muscle_groups mg ON mg.group_key = mapping.group_key
JOIN muscles m ON m.name = mapping.muscle_name
ON CONFLICT (muscle_id) DO UPDATE SET group_id = EXCLUDED.group_id;

-- ============================================================================
-- 4. [P1-1] CREATE exercise_one_rms TABLE + RLS
-- ============================================================================

CREATE TABLE IF NOT EXISTS exercise_one_rms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  one_rm_kg numeric(6,2) NOT NULL CHECK (one_rm_kg > 0),
  source text NOT NULL CHECK (source IN ('entered', 'estimated')),
  effective_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, exercise_id, effective_date)
);

CREATE INDEX IF NOT EXISTS idx_exercise_one_rms_user_ex_date
  ON exercise_one_rms (user_id, exercise_id, effective_date DESC);

ALTER TABLE exercise_one_rms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own one_rms" ON exercise_one_rms;
CREATE POLICY "Users can view own one_rms"
  ON exercise_one_rms FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own one_rms" ON exercise_one_rms;
CREATE POLICY "Users can insert own one_rms"
  ON exercise_one_rms FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM exercises e
      WHERE e.id = exercise_id AND (e.user_id IS NULL OR e.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can update own one_rms" ON exercise_one_rms;
CREATE POLICY "Users can update own one_rms"
  ON exercise_one_rms FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM exercises e
      WHERE e.id = exercise_id AND (e.user_id IS NULL OR e.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can delete own one_rms" ON exercise_one_rms;
CREATE POLICY "Users can delete own one_rms"
  ON exercise_one_rms FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

COMMIT;

-- ============================================================================
-- OPTIONAL CLEANUP (DESTRUCTIVE — DO NOT RUN UNTIL TEST DATA IS BACKED UP)
-- ============================================================================
-- ALTER TABLE profiles
--   DROP COLUMN IF EXISTS age,
--   DROP COLUMN IF EXISTS sex,
--   DROP COLUMN IF EXISTS weight,
--   DROP COLUMN IF EXISTS training_status,
--   DROP COLUMN IF EXISTS injury_flags,
--   DROP COLUMN IF EXISTS alert_snoozes;
-- ALTER TABLE workout_sessions
--   DROP COLUMN IF EXISTS session_rpe,
--   DROP COLUMN IF EXISTS internal_training_load;
-- ALTER TABLE exercises
--   DROP COLUMN IF EXISTS category;
-- DROP TABLE IF EXISTS alerts CASCADE;
-- DROP TABLE IF EXISTS recommendations CASCADE;
-- DROP TABLE IF EXISTS training_load_log CASCADE;
-- DROP TABLE IF EXISTS muscle_pair_thresholds CASCADE;
-- DROP TABLE IF EXISTS muscle_pairs CASCADE;
