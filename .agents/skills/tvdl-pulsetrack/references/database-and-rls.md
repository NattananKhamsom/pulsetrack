# Database Schema, RLS & Migration Reference

Backend: **Supabase (PostgreSQL + Auth + RLS)**. Target schema is **9 tables** (legacy v3 tables may still sit unused in DB because `v4_migration.sql` is non-destructive).

---

## 1. The 9 Target Tables

| Table | Key Columns & Constraints | RLS Policy |
|---|---|---|
| `profiles` | `id` (PK, FK `auth.users`), `training_goal` (`CHECK IN ('strength','hypertrophy','general_health')`) | Owner only (`auth.uid() = id`) |
| `muscles` | 17 reference muscles (`name` UNIQUE, `body_region`, `svg_front_id`, `svg_back_id`) | Read-only (`authenticated`) |
| `muscle_groups` | 10 groups in fixed `sort_order` 1–10 (`group_key`, `label_th`, `label_en`) | Read-only (`authenticated`) |
| `muscle_group_members` | Maps 16 muscles → 10 groups (`UNIQUE(muscle_id)`); `hip_flexor` unmapped (OI-1) | Read-only (`authenticated`) |
| `exercises` | `id`, `user_id` (`NULL` = catalog, UUID = user custom), `name`, `description` (Thai name for search), `equipment`, `media_url`, `load_type` (`external \| bodyweight \| unclassified`), `instructions` (`text[]`) | SELECT: `user_id IS NULL OR user_id = auth.uid()`. INSERT/UPDATE/DELETE: **`user_id = auth.uid()` ONLY** |
| `exercise_muscles` | `exercise_id` (CASCADE), `muscle_id`, `role` (`primary \| secondary`), `UNIQUE(exercise_id, muscle_id)` | SELECT: all authenticated. INSERT/UPDATE/DELETE: **only where `exercises.user_id = auth.uid()`** |
| `exercise_one_rms` | `user_id`, `exercise_id`, `one_rm_kg > 0`, `source` (`entered \| estimated`), `effective_date`, `UNIQUE(user_id, exercise_id, effective_date)` | Owner only + exercise must be catalog or owned by user |
| `workout_sessions` | `id`, `user_id`, `session_date` (no RPE/ITL/title) | Owner only (`auth.uid() = user_id`) |
| `workout_sets` | `session_id` (CASCADE), `exercise_id` (**NO ON DELETE** — blocks deleting referenced custom exercises, FR-12), `set_number`, `reps > 0`, `weight >= 0` | Scoped via `workout_sessions.user_id = auth.uid()` (SELECT/INSERT/UPDATE/DELETE) |

---

## 2. 17 Muscles → 10 Groups (Preliminary OI-1 Mapping)

Fixed display order (`sort_order` 1–10):
1. `chest` (อก): `chest`
2. `shoulders` (ไหล่): `shoulder_front`, `rear_delt`
3. `biceps` (ไบเซปส์): `bicep`
4. `triceps` (ไตรเซปส์): `tricep`
5. `back` (หลัง): `lat`, `trap_mid`, `rhomboid`, `trap_upper`, `lower_back`
6. `abs` (หน้าท้อง): `abs`, `obliques`
7. `quads` (หน้าขา): `quad`
8. `hamstrings` (หลังขา): `hamstring`
9. `glutes` (ก้น): `glute`
10. `calves` (น่อง): `calf`
- Unmapped: `hip_flexor` (counts toward `unmappedSets` if an exercise targets only `hip_flexor`).

---

## 3. SQL Migrations Order (`pulsetrack/supabase/`)

1. `migration.sql` — Initial schema + muscles seed.
2. `v4_migration.sql` — P0-1 RLS fixes (`exercises`, `exercise_muscles`, `workout_sets` UPDATE), `general_fitness → general_health`, nullable legacy columns, `muscle_groups`, `muscle_group_members`, `exercise_one_rms`.
3. `v5_load_type_and_catalog.sql` — Adds `exercises.load_type` & `exercises.instructions text[]`, inserts 11 new catalog exercises (biceps/triceps/calves/abs), updates `load_type`, Thai `description`, and `instructions` across all 72 catalog exercises using normalized name matching (`REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g')`).
4. `v6_thai_descriptions.sql` — Standalone Thai `description` update script (already merged into `v5_load_type_and_catalog.sql`).

### Writing Safe Catalog Migrations
- Always qualify `e.name` in any query joining `exercises e` with `muscles m` (both tables have a `name` column).
- Always escape single quotes (`''`, e.g., `Captain''s Chair`) and make every migration idempotent (`IF NOT EXISTS`, `ON CONFLICT`, `WHERE NOT EXISTS`).
- Keep graceful column-missing fallbacks in `exerciseService.ts`, `sessionService.ts`, `actions/workout.ts`, and `actions/oneRm.ts` whenever introducing new columns so Vercel deploys never crash before SQL is executed.
