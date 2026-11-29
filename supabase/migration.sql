-- =====================================================
-- WBM (Workout balance Monitoring) — Database Migration
-- Run this in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- 1. CREATE TABLES
-- =====================================================

-- profiles — extends auth.users
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  age integer NOT NULL CHECK (age > 0),
  sex text NOT NULL CHECK (sex IN ('male', 'female')),
  weight numeric(5,2) NOT NULL CHECK (weight > 0 AND weight < 300),
  training_status text NOT NULL CHECK (training_status IN ('beginner', 'intermediate', 'advanced')),
  training_goal text NOT NULL CHECK (training_goal IN ('hypertrophy', 'strength', 'general_fitness')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- muscles — reference table
CREATE TABLE IF NOT EXISTS muscles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  body_region text NOT NULL CHECK (body_region IN ('upper', 'lower', 'core')),
  svg_front_id text,
  svg_back_id text
);

-- muscle_pairs — antagonist pairs
CREATE TABLE IF NOT EXISTS muscle_pairs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pair_name text NOT NULL UNIQUE,
  muscle_a_id uuid NOT NULL REFERENCES muscles(id),
  muscle_b_id uuid NOT NULL REFERENCES muscles(id)
);

-- muscle_pair_thresholds — ratio thresholds per pair
CREATE TABLE IF NOT EXISTS muscle_pair_thresholds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pair_id uuid NOT NULL REFERENCES muscle_pairs(id),
  sex text CHECK (sex IN ('male', 'female')),
  training_goal text CHECK (training_goal IN ('hypertrophy', 'strength', 'general_fitness')),
  training_status text CHECK (training_status IN ('beginner', 'intermediate', 'advanced')),
  min_age integer,
  max_age integer,
  min_weight numeric(5,2),
  max_weight numeric(5,2),
  min_ratio numeric(4,2) NOT NULL,
  max_ratio numeric(4,2) NOT NULL
);

-- exercises — exercise catalog
CREATE TABLE IF NOT EXISTS exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  category text NOT NULL CHECK (category IN ('push', 'pull', 'quad', 'hamstring', 'hip_flexor', 'glute')),
  equipment text,
  media_url text,
  created_at timestamptz DEFAULT now()
);

-- exercise_muscles — many-to-many
CREATE TABLE IF NOT EXISTS exercise_muscles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id uuid NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  muscle_id uuid NOT NULL REFERENCES muscles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('primary', 'secondary')),
  UNIQUE(exercise_id, muscle_id)
);

-- workout_sessions — 1 row per workout
CREATE TABLE IF NOT EXISTS workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  session_rpe integer CHECK (session_rpe BETWEEN 1 AND 10),
  internal_training_load numeric(8,2),
  created_at timestamptz DEFAULT now()
);

-- workout_sets — sets within a session
CREATE TABLE IF NOT EXISTS workout_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES exercises(id),
  set_number integer NOT NULL,
  reps integer NOT NULL CHECK (reps > 0),
  weight numeric(6,2) NOT NULL CHECK (weight >= 0),
  created_at timestamptz DEFAULT now()
);

-- alerts — imbalance/load_spike alert history
CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pair_id uuid REFERENCES muscle_pairs(id),
  alert_type text NOT NULL CHECK (alert_type IN ('imbalance', 'load_spike')),
  ratio_value numeric(5,2),
  message text NOT NULL,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- training_load_log — daily acute/chronic volume
CREATE TABLE IF NOT EXISTS training_load_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  acute_volume numeric(8,2) NOT NULL,
  chronic_volume numeric(8,2) NOT NULL,
  acwr_ratio numeric(4,2) NOT NULL,
  UNIQUE(user_id, log_date)
);

-- recommendations — system-generated exercise recommendations
CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES exercises(id),
  reason text NOT NULL,
  dismissed boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);


-- =====================================================
-- 2. ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on user-data tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_load_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;


-- Enable RLS on reference tables (read-only for authenticated)
ALTER TABLE muscles ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_muscles ENABLE ROW LEVEL SECURITY;
ALTER TABLE muscle_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE muscle_pair_thresholds ENABLE ROW LEVEL SECURITY;

-- --- profiles ---
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- --- workout_sessions ---
CREATE POLICY "Users can view own sessions"
  ON workout_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions"
  ON workout_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sessions"
  ON workout_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own sessions"
  ON workout_sessions FOR DELETE USING (auth.uid() = user_id);

-- --- workout_sets (via session ownership) ---
CREATE POLICY "Users can view own sets"
  ON workout_sets FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM workout_sessions WHERE workout_sessions.id = workout_sets.session_id AND workout_sessions.user_id = auth.uid()
  ));
CREATE POLICY "Users can insert own sets"
  ON workout_sets FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM workout_sessions WHERE workout_sessions.id = workout_sets.session_id AND workout_sessions.user_id = auth.uid()
  ));
CREATE POLICY "Users can delete own sets"
  ON workout_sets FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM workout_sessions WHERE workout_sessions.id = workout_sets.session_id AND workout_sessions.user_id = auth.uid()
  ));

-- --- alerts ---
CREATE POLICY "Users can view own alerts"
  ON alerts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own alerts"
  ON alerts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own alerts"
  ON alerts FOR UPDATE USING (auth.uid() = user_id);

-- --- training_load_log ---
CREATE POLICY "Users can view own load log"
  ON training_load_log FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own load log"
  ON training_load_log FOR INSERT WITH CHECK (auth.uid() = user_id);

-- --- recommendations ---
CREATE POLICY "Users can view own recommendations"
  ON recommendations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own recommendations"
  ON recommendations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own recommendations"
  ON recommendations FOR UPDATE USING (auth.uid() = user_id);



-- --- Reference tables (read-only for authenticated users) ---
CREATE POLICY "Authenticated can read muscles"
  ON muscles FOR SELECT TO authenticated USING (true);
-- exercises: read system (user_id IS NULL) + user's own custom exercises
CREATE POLICY "Users can read exercises"
  ON exercises FOR SELECT TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Users can insert exercises"
  ON exercises FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Users can update own exercises"
  ON exercises FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own exercises"
  ON exercises FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- exercise_muscles
CREATE POLICY "Authenticated can read exercise_muscles"
  ON exercise_muscles FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated can insert exercise_muscles"
  ON exercise_muscles FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can delete exercise_muscles"
  ON exercise_muscles FOR DELETE TO authenticated
  USING (true);
CREATE POLICY "Authenticated can read muscle_pairs"
  ON muscle_pairs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can read muscle_pair_thresholds"
  ON muscle_pair_thresholds FOR SELECT TO authenticated USING (true);

-- =====================================================
-- 3. SEED DATA — Muscles
-- =====================================================

INSERT INTO muscles (id, name, body_region, svg_front_id, svg_back_id) VALUES
  -- Upper Body Push
  ('a1000000-0000-0000-0000-000000000001', 'chest', 'upper', 'muscle-chest', NULL),
  ('a1000000-0000-0000-0000-000000000002', 'shoulder_front', 'upper', 'muscle-shoulder-front', NULL),
  ('a1000000-0000-0000-0000-000000000003', 'tricep', 'upper', NULL, 'muscle-tricep'),
  -- Upper Body Pull
  ('a1000000-0000-0000-0000-000000000004', 'lat', 'upper', NULL, 'muscle-lat'),
  ('a1000000-0000-0000-0000-000000000005', 'trap_upper', 'upper', 'muscle-trap-upper', 'muscle-trap-upper-back'),
  ('a1000000-0000-0000-0000-000000000006', 'trap_mid', 'upper', NULL, 'muscle-trap-mid'),
  ('a1000000-0000-0000-0000-000000000007', 'rear_delt', 'upper', NULL, 'muscle-rear-delt'),
  ('a1000000-0000-0000-0000-000000000008', 'bicep', 'upper', 'muscle-bicep', NULL),
  ('a1000000-0000-0000-0000-000000000009', 'rhomboid', 'upper', NULL, 'muscle-rhomboid'),
  -- Lower Body
  ('a1000000-0000-0000-0000-000000000010', 'quad', 'lower', 'muscle-quad', NULL),
  ('a1000000-0000-0000-0000-000000000011', 'hamstring', 'lower', NULL, 'muscle-hamstring'),
  ('a1000000-0000-0000-0000-000000000012', 'glute', 'lower', NULL, 'muscle-glute'),
  ('a1000000-0000-0000-0000-000000000013', 'hip_flexor', 'lower', 'muscle-hip-flexor', NULL),
  ('a1000000-0000-0000-0000-000000000014', 'calf', 'lower', 'muscle-calf', 'muscle-calf-back'),
  -- Core & Lower Back
  ('a1000000-0000-0000-0000-000000000015', 'abs', 'core', 'muscle-abs', NULL),
  ('a1000000-0000-0000-0000-000000000016', 'obliques', 'core', 'muscle-obliques', NULL),
  ('a1000000-0000-0000-0000-000000000017', 'lower_back', 'upper', NULL, 'muscle-lower-back')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- 4. SEED DATA — Muscle Pairs (from muscle_balance_ruleset.md)
-- =====================================================

-- For muscle_pairs, muscle_a and muscle_b represent "group" concepts.
-- We use the first muscle in each group as representative FK (the engine uses pair_name to look up the group).
INSERT INTO muscle_pairs (id, pair_name, muscle_a_id, muscle_b_id) VALUES
  ('b1000000-0000-0000-0000-000000000001', 'push_pull',
    'a1000000-0000-0000-0000-000000000001', -- chest (representative of push group)
    'a1000000-0000-0000-0000-000000000004'  -- lat (representative of pull group)
  ),
  ('b1000000-0000-0000-0000-000000000002', 'quad_hamstring',
    'a1000000-0000-0000-0000-000000000010', -- quad
    'a1000000-0000-0000-0000-000000000011'  -- hamstring
  ),
  ('b1000000-0000-0000-0000-000000000003', 'hip_flexor_glute',
    'a1000000-0000-0000-0000-000000000013', -- hip_flexor
    'a1000000-0000-0000-0000-000000000012'  -- glute
  )
ON CONFLICT (pair_name) DO NOTHING;

-- =====================================================
-- 5. SEED DATA — Muscle Pair Thresholds
-- Research-backed thresholds from muscle_balance_ruleset.md
-- =====================================================

INSERT INTO muscle_pair_thresholds (pair_id, sex, training_goal, min_ratio, max_ratio) VALUES
  -- Push:Pull — universal threshold
  -- Ideal: 1:1, Alert: > 2:1
  ('b1000000-0000-0000-0000-000000000001', NULL, NULL, 0.50, 2.00),
  -- Quad:Hamstring — H:Q = 0.6 (Steindler 1955)
  -- Alert: Quad > 2x Hamstring
  ('b1000000-0000-0000-0000-000000000002', NULL, NULL, 0.50, 2.00),
  -- Hip Flexor:Glute — Glute >= Hip Flexor
  -- Alert: Glute < HF/2
  ('b1000000-0000-0000-0000-000000000003', NULL, NULL, 0.50, 2.00);

-- =====================================================
-- 6. SEED DATA — Exercises (Push + Pull focus)
-- =====================================================

-- PUSH exercises (1-10)
INSERT INTO exercises (id, name, description, category, equipment, media_url) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Bench Press', 'Classic horizontal push targeting overall chest, triceps, and anterior deltoids.', 'push', 'Barbell & Bench', NULL),
  ('c1000000-0000-0000-0000-000000000002', 'Dumbbell Shoulder Press', 'Vertical push with dumbbells for shoulder hypertrophy.', 'push', 'Dumbbells', NULL),
  ('c1000000-0000-0000-0000-000000000003', 'Push-up', 'Fundamental bodyweight push movement.', 'push', 'Bodyweight', NULL),
  ('c1000000-0000-0000-0000-000000000004', 'Incline Dumbbell Press', 'Incline push emphasizing upper chest fibers.', 'push', 'Dumbbells & Incline Bench', NULL),
  ('c1000000-0000-0000-0000-000000000005', 'Overhead Barbell Press', 'Vertical push for shoulders and upper chest stability.', 'push', 'Barbell', NULL),
  ('c1000000-0000-0000-0000-000000000006', 'Dips', 'Bodyweight vertical dip emphasizing lower chest and triceps.', 'push', 'Dip Station', NULL),
  ('c1000000-0000-0000-0000-000000000007', 'Cable Chest Fly', 'Isolation chest movement with continuous cable tension.', 'push', 'Cable Machine', NULL),
  ('c1000000-0000-0000-0000-000000000008', 'Close-Grip Bench Press', 'Horizontal push variation focusing heavily on the triceps.', 'push', 'Barbell & Bench', NULL),
  ('c1000000-0000-0000-0000-000000000009', 'Landmine Press', 'Unilateral or bilateral angled push for shoulders and upper chest.', 'push', 'Barbell', NULL),
  ('c1000000-0000-0000-0000-000000000010', 'Arnold Press', 'Rotational shoulder press targeting all heads of the deltoid.', 'push', 'Dumbbells', NULL),
  
  -- PULL exercises (11-20)
  ('c1000000-0000-0000-0000-000000000011', 'Pull-up', 'Classic vertical bodyweight pull.', 'pull', 'Pull-up Bar', NULL),
  ('c1000000-0000-0000-0000-000000000012', 'Lat Pulldown', 'Vertical cable pull targeting the latissimus dorsi.', 'pull', 'Cable Lat Pulldown', NULL),
  ('c1000000-0000-0000-0000-000000000013', 'Bent-over Barbell Row', 'Heavy compound horizontal pull for lat width and mid-back thickness.', 'pull', 'Barbell', NULL),
  ('c1000000-0000-0000-0000-000000000014', 'Seated Cable Row', 'Horizontal row focused on upper back thickness and scapular retraction.', 'pull', 'Seated Cable Row Machine', NULL),
  ('c1000000-0000-0000-0000-000000000015', 'Dumbbell Row', 'Unilateral horizontal row with deep lat stretch.', 'pull', 'Dumbbell & Bench', NULL),
  ('c1000000-0000-0000-0000-000000000016', 'Face Pull', 'Essential corrective exercise for shoulder health, rotator cuff, and rear delts.', 'pull', 'Cable Machine & Rope', NULL),
  ('c1000000-0000-0000-0000-000000000017', 'Inverted Row', 'Bodyweight horizontal pull for mid-back development.', 'pull', 'Barbell or TRX', NULL),
  ('c1000000-0000-0000-0000-000000000018', 'T-Bar Row', 'Heavy rowing movement emphasizing mid and upper back.', 'pull', 'T-Bar Machine', NULL),
  ('c1000000-0000-0000-0000-000000000019', 'Chin-up', 'Underhand vertical pull emphasizing lats and biceps.', 'pull', 'Pull-up Bar', NULL),
  ('c1000000-0000-0000-0000-000000000020', 'Straight-Arm Pulldown', 'Lat isolation exercise focusing on shoulder extension.', 'pull', 'Cable Machine', NULL);

-- =====================================================
-- 7. SEED DATA — Exercise-Muscle Mappings
-- =====================================================

INSERT INTO exercise_muscles (id, exercise_id, muscle_id, role) VALUES
  -- 1. Bench Press
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'primary'), -- chest
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000003', 'secondary'), -- tricep
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000002', 'secondary'), -- shoulder_front
  
  -- 2. Dumbbell Shoulder Press
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002', 'primary'), -- shoulder_front
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000003', 'secondary'), -- tricep

  -- 3. Push-up
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001', 'primary'), -- chest
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000003', 'secondary'), -- tricep
  
  -- 4. Incline Dumbbell Press
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000001', 'primary'), -- chest
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000002', 'secondary'), -- shoulder_front
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000003', 'secondary'), -- tricep
  
  -- 5. Overhead Barbell Press
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002', 'primary'), -- shoulder_front
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000003', 'secondary'), -- tricep
  
  -- 6. Dips
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003', 'primary'), -- tricep
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000001', 'secondary'), -- chest
  
  -- 7. Cable Chest Fly
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000001', 'primary'), -- chest
  
  -- 8. Close-Grip Bench Press
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000003', 'primary'), -- tricep
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000001', 'secondary'), -- chest
  
  -- 9. Landmine Press
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000002', 'primary'), -- shoulder_front
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000001', 'secondary'), -- chest
  
  -- 10. Arnold Press
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000002', 'primary'), -- shoulder_front
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000003', 'secondary'), -- tricep

  -- 11. Pull-up
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000008', 'secondary'), -- bicep
  
  -- 12. Lat Pulldown
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000008', 'secondary'), -- bicep
  
  -- 13. Bent-over Barbell Row
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000013', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000013', 'a1000000-0000-0000-0000-000000000009', 'secondary'), -- rhomboid
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000013', 'a1000000-0000-0000-0000-000000000006', 'secondary'), -- trap_mid
  
  -- 14. Seated Cable Row
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000014', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000014', 'a1000000-0000-0000-0000-000000000009', 'secondary'), -- rhomboid
  
  -- 15. Dumbbell Row
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000015', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000015', 'a1000000-0000-0000-0000-000000000008', 'secondary'), -- bicep
  
  -- 16. Face Pull
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000016', 'a1000000-0000-0000-0000-000000000007', 'primary'), -- rear_delt
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000016', 'a1000000-0000-0000-0000-000000000005', 'secondary'), -- trap_upper
  
  -- 17. Inverted Row
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000017', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000017', 'a1000000-0000-0000-0000-000000000009', 'secondary'), -- rhomboid
  
  -- 18. T-Bar Row
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000018', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000018', 'a1000000-0000-0000-0000-000000000009', 'secondary'), -- rhomboid
  
  -- 19. Chin-up
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000019', 'a1000000-0000-0000-0000-000000000004', 'primary'), -- lat
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000019', 'a1000000-0000-0000-0000-000000000008', 'secondary'), -- bicep
  
  -- 20. Straight-Arm Pulldown
  (gen_random_uuid(), 'c1000000-0000-0000-0000-000000000020', 'a1000000-0000-0000-0000-000000000004', 'primary'); -- lat

-- =====================================================
-- 8. AUTO-CREATE PROFILE ON USER SIGNUP (optional trigger)
-- =====================================================
-- Note: We handle profile creation in the onboarding page instead,
-- since we need age/sex/training_goal from the user.
-- This trigger creates a minimal row that gets updated during onboarding.

-- CREATE OR REPLACE FUNCTION public.handle_new_user()
-- RETURNS trigger AS $$
-- BEGIN
--   INSERT INTO public.profiles (id, age, sex, training_goal)
--   VALUES (new.id, 25, 'male', 'general_fitness');
--   RETURN new;
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;

-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
