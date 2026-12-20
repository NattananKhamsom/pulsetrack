-- ============================================================================
-- Prototype of Training Volume Distribution Logger (v4 -> Change Spec v5)
-- Run this in Supabase Dashboard -> SQL Editor (idempotent / safe to re-run)
--
-- Includes:
--   1. exercises.load_type & exercises.instructions columns
--   2. 11 new catalog exercises (58 CSV exercises total) + primary muscles
--   3. Normalized matching (handles singular/plural, hyphens, spaces, e.g. Donkey kick)
--   4. Thai exercise names in description + step-by-step instructions
--   5. 8 extra legacy catalog exercises (Pull-up, Lat Pulldown, Banded Lateral Walk, etc.)
-- ============================================================================

BEGIN;

ALTER TABLE exercises ALTER COLUMN category DROP NOT NULL;

ALTER TABLE exercises
  ADD COLUMN IF NOT EXISTS load_type text NOT NULL DEFAULT 'external';

ALTER TABLE exercises DROP CONSTRAINT IF EXISTS exercises_load_type_check;
ALTER TABLE exercises
  ADD CONSTRAINT exercises_load_type_check
  CHECK (load_type IN ('external', 'bodyweight', 'unclassified'));

ALTER TABLE exercises
  ADD COLUMN IF NOT EXISTS instructions text[] NOT NULL DEFAULT '{}'::text[];

-- ============================================================================
-- 1. INSERT / UPDATE 11 NEW CATALOG EXERCISES (#48-#58)
-- ============================================================================

-- 1. Barbell curl (bicep, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000101', NULL, 'Barbell curl', 'บาร์เบลเคิร์ล (ยกบาร์เบลหน้าแขน)', 'Barbell', NULL, 'external', ARRAY['ยืนตรง จับบาร์กว้างเท่าไหล่ ฝ่ามือหงาย ศอกแนบลำตัว', 'งอศอกยกบาร์ถึงระดับไหล่ โดยต้นแขนนิ่ง', 'หยุดสั้นๆ ที่ด้านบน', 'ลดบาร์ลงช้าๆ ไม่เหวี่ยงลำตัว']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('barbell curl', 'barbell curls', 'barbell bicep curl', 'barbell biceps curl')
);

UPDATE exercises
SET load_type = 'external',
    description = 'บาร์เบลเคิร์ล (ยกบาร์เบลหน้าแขน)',
    instructions = ARRAY['ยืนตรง จับบาร์กว้างเท่าไหล่ ฝ่ามือหงาย ศอกแนบลำตัว', 'งอศอกยกบาร์ถึงระดับไหล่ โดยต้นแขนนิ่ง', 'หยุดสั้นๆ ที่ด้านบน', 'ลดบาร์ลงช้าๆ ไม่เหวี่ยงลำตัว']::text[],
    equipment = COALESCE(equipment, 'Barbell')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('barbell curl', 'barbell curls', 'barbell bicep curl', 'barbell biceps curl');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'bicep'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('barbell curl', 'barbell curls', 'barbell bicep curl', 'barbell biceps curl')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 2. Hammer curl (bicep, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000102', NULL, 'Hammer curl', 'แฮมเมอร์เคิร์ล (ยกดัมเบลล์หน้าแขนจับค้อน)', 'Dumbbells', NULL, 'external', ARRAY['ยืนตรง ถือดัมเบลล์ข้างลำตัว ฝ่ามือหันเข้าหาลำตัวตลอดการเคลื่อนไหว ไม่หมุนข้อมือ', 'งอศอกยกขึ้นถึงระดับไหล่ ต้นแขนนิ่ง', 'ลดลงช้าๆ ทำสองข้างพร้อมกันหรือสลับข้างก็ได้']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('hammer curl', 'hammer curls', 'dumbbell hammer curl')
);

UPDATE exercises
SET load_type = 'external',
    description = 'แฮมเมอร์เคิร์ล (ยกดัมเบลล์หน้าแขนจับค้อน)',
    instructions = ARRAY['ยืนตรง ถือดัมเบลล์ข้างลำตัว ฝ่ามือหันเข้าหาลำตัวตลอดการเคลื่อนไหว ไม่หมุนข้อมือ', 'งอศอกยกขึ้นถึงระดับไหล่ ต้นแขนนิ่ง', 'ลดลงช้าๆ ทำสองข้างพร้อมกันหรือสลับข้างก็ได้']::text[],
    equipment = COALESCE(equipment, 'Dumbbells')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('hammer curl', 'hammer curls', 'dumbbell hammer curl');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'bicep'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('hammer curl', 'hammer curls', 'dumbbell hammer curl')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 3. Preacher curl (bicep, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000103', NULL, 'Preacher curl', 'พรีชเชอร์เคิร์ล (ยกหน้าแขนบนเบาะรองแขน)', 'EZ Bar & Preacher Bench', NULL, 'external', ARRAY['ปรับเบาะให้อกชิดเบาะ วางต้นแขนบนแผ่นรอง จับบาร์ EZ', 'ลดบาร์จนแขนเหยียดเกือบสุด', 'งอศอกยกบาร์ขึ้นถึงระดับไหล่', 'ควบคุมจังหวะลง ไม่ปล่อยบาร์ตก']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('preacher curl', 'preacher curls', 'ez bar preacher curl')
);

UPDATE exercises
SET load_type = 'external',
    description = 'พรีชเชอร์เคิร์ล (ยกหน้าแขนบนเบาะรองแขน)',
    instructions = ARRAY['ปรับเบาะให้อกชิดเบาะ วางต้นแขนบนแผ่นรอง จับบาร์ EZ', 'ลดบาร์จนแขนเหยียดเกือบสุด', 'งอศอกยกบาร์ขึ้นถึงระดับไหล่', 'ควบคุมจังหวะลง ไม่ปล่อยบาร์ตก']::text[],
    equipment = COALESCE(equipment, 'EZ Bar & Preacher Bench')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('preacher curl', 'preacher curls', 'ez bar preacher curl');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'bicep'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('preacher curl', 'preacher curls', 'ez bar preacher curl')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 4. Triceps pushdown (tricep, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000104', NULL, 'Triceps pushdown', 'ไตรเซปส์พุชดาวน์ (กดเคเบิลหลังแขน)', 'Cable Machine', NULL, 'external', ARRAY['ยืนหน้ารอกสูง ลำตัวเอนเล็กน้อย ศอกแนบลำตัว ต้นแขนตั้งฉากพื้น', 'เหยียดศอกกดบาร์หรือเชือกลงจนแขนตรงหน้าต้นขา', 'หยุดสั้นๆ', 'ปล่อยกลับช้าๆ โดยต้นแขนไม่ขยับ']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('triceps pushdown', 'tricep pushdown', 'cable triceps pushdown', 'cable tricep pushdown')
);

UPDATE exercises
SET load_type = 'external',
    description = 'ไตรเซปส์พุชดาวน์ (กดเคเบิลหลังแขน)',
    instructions = ARRAY['ยืนหน้ารอกสูง ลำตัวเอนเล็กน้อย ศอกแนบลำตัว ต้นแขนตั้งฉากพื้น', 'เหยียดศอกกดบาร์หรือเชือกลงจนแขนตรงหน้าต้นขา', 'หยุดสั้นๆ', 'ปล่อยกลับช้าๆ โดยต้นแขนไม่ขยับ']::text[],
    equipment = COALESCE(equipment, 'Cable Machine')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('triceps pushdown', 'tricep pushdown', 'cable triceps pushdown', 'cable tricep pushdown');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'tricep'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('triceps pushdown', 'tricep pushdown', 'cable triceps pushdown', 'cable tricep pushdown')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 5. Lying triceps extension (tricep, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000105', NULL, 'Lying triceps extension', 'นอนเหยียดหลังแขน (สกัลล์ครัชเชอร์)', 'EZ Bar & Bench', NULL, 'external', ARRAY['นอนบนเบาะ ถือบาร์ EZ จับแคบ แขนตั้งฉากพื้น', 'งอศอกลดบาร์ลงจนอยู่เหนือหน้าผาก ต้นแขนนิ่ง', 'เหยียดศอกยกบาร์กลับ', 'เริ่มด้วยน้ำหนักเบา']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('lying triceps extension', 'lying tricep extension', 'skull crusher', 'skull crushers')
);

UPDATE exercises
SET load_type = 'external',
    description = 'นอนเหยียดหลังแขน (สกัลล์ครัชเชอร์)',
    instructions = ARRAY['นอนบนเบาะ ถือบาร์ EZ จับแคบ แขนตั้งฉากพื้น', 'งอศอกลดบาร์ลงจนอยู่เหนือหน้าผาก ต้นแขนนิ่ง', 'เหยียดศอกยกบาร์กลับ', 'เริ่มด้วยน้ำหนักเบา']::text[],
    equipment = COALESCE(equipment, 'EZ Bar & Bench')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('lying triceps extension', 'lying tricep extension', 'skull crusher', 'skull crushers');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'tricep'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('lying triceps extension', 'lying tricep extension', 'skull crusher', 'skull crushers')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 6. Overhead dumbbell extension (tricep, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000106', NULL, 'Overhead dumbbell extension', 'เหยียดดัมเบลล์หลังแขนเหนือศีรษะ', 'Dumbbells', NULL, 'external', ARRAY['ยืนหรือนั่ง ถือดัมเบลล์ด้วยสองมือเหนือศีรษะ แขนเหยียด ต้นแขนชิดหู', 'งอศอกลดดัมเบลล์ไปด้านหลังศีรษะ ต้นแขนนิ่ง', 'เหยียดศอกยกกลับขึ้น']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('overhead dumbbell extension', 'overhead dumbbell triceps extension', 'overhead tricep extension')
);

UPDATE exercises
SET load_type = 'external',
    description = 'เหยียดดัมเบลล์หลังแขนเหนือศีรษะ',
    instructions = ARRAY['ยืนหรือนั่ง ถือดัมเบลล์ด้วยสองมือเหนือศีรษะ แขนเหยียด ต้นแขนชิดหู', 'งอศอกลดดัมเบลล์ไปด้านหลังศีรษะ ต้นแขนนิ่ง', 'เหยียดศอกยกกลับขึ้น']::text[],
    equipment = COALESCE(equipment, 'Dumbbells')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('overhead dumbbell extension', 'overhead dumbbell triceps extension', 'overhead tricep extension');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'tricep'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('overhead dumbbell extension', 'overhead dumbbell triceps extension', 'overhead tricep extension')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 7. Standing calf raise (calf, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000107', NULL, 'Standing calf raise', 'ยืนเขย่งน่อง (สแตนดิ้งคาล์ฟเรส)', 'Calf Raise Machine / Step', NULL, 'external', ARRAY['วางปลายเท้าและฝ่าเท้าส่วนหน้าบนขั้น ส้นห้อยออก เข่าเหยียดแต่ไม่ล็อก (ถ้าใช้เครื่อง วางไหล่ใต้แผ่นรอง)', 'ยกส้นขึ้นสูงสุด หยุดสั้นๆ', 'ลดส้นลงช้าๆ จนน่องยืดเต็ม']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('standing calf raise', 'standing calf raises')
);

UPDATE exercises
SET load_type = 'external',
    description = 'ยืนเขย่งน่อง (สแตนดิ้งคาล์ฟเรส)',
    instructions = ARRAY['วางปลายเท้าและฝ่าเท้าส่วนหน้าบนขั้น ส้นห้อยออก เข่าเหยียดแต่ไม่ล็อก (ถ้าใช้เครื่อง วางไหล่ใต้แผ่นรอง)', 'ยกส้นขึ้นสูงสุด หยุดสั้นๆ', 'ลดส้นลงช้าๆ จนน่องยืดเต็ม']::text[],
    equipment = COALESCE(equipment, 'Calf Raise Machine / Step')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('standing calf raise', 'standing calf raises');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'calf'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('standing calf raise', 'standing calf raises')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 8. Seated calf raise (calf, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000108', NULL, 'Seated calf raise', 'นั่งเขย่งน่อง (ซีทเต็ดคาล์ฟเรส)', 'Seated Calf Raise Machine', NULL, 'external', ARRAY['นั่งวางปลายเท้าบนแท่น ส้นห้อย เบาะกดบนต้นขาส่วนล่าง ปลดตัวล็อก', 'ลดส้นลงจนน่องยืด', 'ยกส้นขึ้นสูงสุด หยุดสั้นๆ']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('seated calf raise', 'seated calf raises')
);

UPDATE exercises
SET load_type = 'external',
    description = 'นั่งเขย่งน่อง (ซีทเต็ดคาล์ฟเรส)',
    instructions = ARRAY['นั่งวางปลายเท้าบนแท่น ส้นห้อย เบาะกดบนต้นขาส่วนล่าง ปลดตัวล็อก', 'ลดส้นลงจนน่องยืด', 'ยกส้นขึ้นสูงสุด หยุดสั้นๆ']::text[],
    equipment = COALESCE(equipment, 'Seated Calf Raise Machine')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('seated calf raise', 'seated calf raises');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'calf'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('seated calf raise', 'seated calf raises')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 9. Calf press (calf, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000109', NULL, 'Calf press', 'คาล์ฟเพรส (เขย่งน่องบนเครื่องเลกเพรส)', 'Leg Press Machine', NULL, 'external', ARRAY['นั่งเครื่อง leg press เหยียดขาโดยไม่ล็อกเข่า วางปลายเท้าที่ขอบล่างของแท่น ส้นห้อย', 'ดันยกส้นโดยใช้ข้อเท้าอย่างเดียว เข่านิ่ง', 'ลดช้าๆ ให้น่องยืด']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('calf press', 'calf presses', 'leg press calf raise')
);

UPDATE exercises
SET load_type = 'external',
    description = 'คาล์ฟเพรส (เขย่งน่องบนเครื่องเลกเพรส)',
    instructions = ARRAY['นั่งเครื่อง leg press เหยียดขาโดยไม่ล็อกเข่า วางปลายเท้าที่ขอบล่างของแท่น ส้นห้อย', 'ดันยกส้นโดยใช้ข้อเท้าอย่างเดียว เข่านิ่ง', 'ลดช้าๆ ให้น่องยืด']::text[],
    equipment = COALESCE(equipment, 'Leg Press Machine')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('calf press', 'calf presses', 'leg press calf raise');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'calf'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('calf press', 'calf presses', 'leg press calf raise')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 10. Crunch machine (abs, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000110', NULL, 'Crunch machine', 'ครันช์แมชชีน (เครื่องพับหน้าท้อง)', 'Crunch Machine', NULL, 'external', ARRAY['นั่งบนเครื่อง ปรับที่นั่งให้ด้ามจับหรือแผ่นรองอยู่ระดับอก/ไหล่ แล้วจับด้ามจับ', 'หดหน้าท้องม้วนลำตัวไปข้างหน้า-ลง หายใจออก หยุดสั้นๆ', 'ปล่อยกลับช้าๆ ให้หน้าท้องรับแรงตึง สะโพกไม่ยกจากเบาะ']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('crunch machine', 'machine crunch', 'ab crunch machine')
);

UPDATE exercises
SET load_type = 'external',
    description = 'ครันช์แมชชีน (เครื่องพับหน้าท้อง)',
    instructions = ARRAY['นั่งบนเครื่อง ปรับที่นั่งให้ด้ามจับหรือแผ่นรองอยู่ระดับอก/ไหล่ แล้วจับด้ามจับ', 'หดหน้าท้องม้วนลำตัวไปข้างหน้า-ลง หายใจออก หยุดสั้นๆ', 'ปล่อยกลับช้าๆ ให้หน้าท้องรับแรงตึง สะโพกไม่ยกจากเบาะ']::text[],
    equipment = COALESCE(equipment, 'Crunch Machine')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('crunch machine', 'machine crunch', 'ab crunch machine');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'abs'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('crunch machine', 'machine crunch', 'ab crunch machine')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- 11. Dumbbell side bend (obliques, external)
INSERT INTO exercises (id, user_id, name, description, equipment, media_url, load_type, instructions)
SELECT 'c1000000-0000-0000-0000-000000000111', NULL, 'Dumbbell side bend', 'เอียงลำตัวด้านข้างถือดัมเบลล์ (ข้างเอว)', 'Dumbbells', NULL, 'external', ARRAY['ยืนตรง เท้ากว้างเท่าไหล่ ถือดัมเบลล์มือเดียว ฝ่ามือหันเข้าลำตัว มืออีกข้างเท้าเอว', 'เอียงลำตัวลงด้านข้างช้าๆ', 'ใช้กล้ามเนื้อลำตัวด้านข้างดึงกลับขึ้นมาตรง ลำตัวส่วนอื่นนิ่ง ไม่ก้มหรือหมุน', 'ทำครบจำนวนครั้งแล้วเปลี่ยนมือ']::text[]
WHERE NOT EXISTS (
  SELECT 1 FROM exercises WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('dumbbell side bend', 'dumbbell side bends', 'side bend')
);

UPDATE exercises
SET load_type = 'external',
    description = 'เอียงลำตัวด้านข้างถือดัมเบลล์ (ข้างเอว)',
    instructions = ARRAY['ยืนตรง เท้ากว้างเท่าไหล่ ถือดัมเบลล์มือเดียว ฝ่ามือหันเข้าลำตัว มืออีกข้างเท้าเอว', 'เอียงลำตัวลงด้านข้างช้าๆ', 'ใช้กล้ามเนื้อลำตัวด้านข้างดึงกลับขึ้นมาตรง ลำตัวส่วนอื่นนิ่ง ไม่ก้มหรือหมุน', 'ทำครบจำนวนครั้งแล้วเปลี่ยนมือ']::text[],
    equipment = COALESCE(equipment, 'Dumbbells')
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('dumbbell side bend', 'dumbbell side bends', 'side bend');

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.name = 'obliques'
WHERE e.user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('dumbbell side bend', 'dumbbell side bends', 'side bend')
ON CONFLICT (exercise_id, muscle_id) DO NOTHING;

-- ============================================================================
-- 2. UPDATE ALL 47 EXISTING CSV EXERCISES (load_type + description + instructions)
-- ============================================================================

-- #1 Curtsy lunge (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'เคิร์ตซี่ลันจ์ (ก้าวขาไขว้หลังย่อเข่า)',
    instructions = ARRAY['ยืนตรง เท้ากว้างเท่าสะโพก ลำตัวตั้งตรง', 'ก้าวขาข้างหนึ่งเฉียงไปด้านหลังไขว้หลังขาหน้า พร้อมย่อเข่าลงจนต้นขาหน้าขนานพื้น', 'ดันส้นเท้าหน้าเพื่อกลับสู่ท่ายืนตรง', 'ทำครบจำนวนครั้งแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('curtsy lunge', 'crusty lunge', 'curtsy lunges', 'crusty lunges');

-- #2 Frog pump (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ฟร็อกปั๊ม (ดันสะโพกท่านอนแบเข่า)',
    instructions = ARRAY['นอนหงาย ชันเข่าแบออกด้านข้างให้ฝ่าเท้าประกบกัน วางแขนข้างลำตัว', 'เกร็งแกนกลางลำตัว ดันสะโพกขึ้นจนไหล่ สะโพก และเข่าเป็นแนวตรง', 'บีบก้นค้างไว้สั้นๆ ที่ด้านบน', 'ลดสะโพกลงช้าๆ กลับสู่ท่าเริ่มต้น']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('frog pump', 'frog pumps');

-- #3 Glute bridge (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'กลูตบริดจ์ (นอนหงายดันสะโพก)',
    instructions = ARRAY['นอนหงาย ชันเข่าขึ้น วางเท้ากว้างเท่าสะโพก ฝ่าเท้าราบกับพื้น แขนวางข้างลำตัว', 'กดส้นเท้าและเกร็งก้นยกสะโพกขึ้นจนลำตัวเป็นเส้นตรง', 'หยุดบีบก้นค้างไว้สั้นๆ ที่ด้านบน', 'ลดสะโพกลงช้าๆ อย่างควบคุม']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('glute bridge', 'glute bridges', 'barbell glute bridge');

-- #4 Hip thrust (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ฮิปทรัสต์ (พิงเบาะดันสะโพก)',
    instructions = ARRAY['นั่งพิงขอบเบาะให้ช่วงสะบักวางพาดบนเบาะ ชันเข่า วางเท้ากว้างเท่าสะโพก (วางบาร์หรือดัมเบลล์บนหน้าตักถ้าใช้น้ำหนัก)', 'ดันส้นเท้าและเกร็งก้นยกสะโพกขึ้นจนลำตัวขนานพื้น', 'เกร็งก้นค้างไว้สั้นๆ ด้านบน คางก้มเล็กน้อย', 'ลดสะโพกลงช้าๆ']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('hip thrust', 'hip thrusts', 'barbell hip thrust');

-- #5 Single-leg Hip thrust (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ฮิปทรัสต์ขาเดียว (พิงเบาะดันสะโพกขาเดียว)',
    instructions = ARRAY['นั่งพิงขอบเบาะช่วงสะบัก วางเท้าข้างหนึ่งราบกับพื้น ยกขาอีกข้างลอยขึ้น', 'ออกแรงดันส้นเท้าข้างที่วางพื้นเพื่อยกสะโพกขึ้นจนลำตัวขนานพื้น', 'เกร็งก้นค้างไว้สั้นๆ ที่ด้านบน', 'ลดสะโพกลงช้าๆ ทำครบแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('single leg hip thrust', 'single leg hip thrusts');

-- #6 Sumo deadlift (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ซูโม่เดดลิฟท์ (เดดลิฟท์ยืนขากว้าง)',
    instructions = ARRAY['ยืนแยกขากว้างกว่าไหล่ ปลายเท้าเฉียงออก จับบาร์ช่วงแคบด้านในแนวขา หลังตรง', 'เกร็งแกนกลาง ดันสะโพกไปข้างหน้าและเหยียดขาเพื่อยกบาร์ขึ้นชิดหน้าแข้ง', 'ยืนตรงยืดสะโพกสุดที่ด้านบน', 'พับสะโพกย่อเข่าลดบาร์ลงช้าๆ']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('sumo deadlift', 'barbell sumo deadlift', 'sumo deadlifts');

-- #7 Donkey kicks (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ดองกี้คิกส์ (เตะขาหลังท่าคลาน)',
    instructions = ARRAY['คุกเข่าและวางมือบนพื้นในท่าคลาน หลังตรง มืออยู่ใต้ไหล่ เข่าอยู่ใต้สะโพก', 'งอเข่า เตะส้นเท้าข้างหนึ่งขึ้นด้านบนจนต้นขาขนานพื้นหรือสูงขึ้นเล็กน้อย', 'เกร็งก้นค้างไว้สั้นๆ โดยไม่แอ่นหลังล่าง', 'ลดเข่าลงช้าๆ ทำครบแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('donkey kicks', 'donkey kick');

-- #8 Hanging leg raise (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'โหนบาร์ยกขา (แฮงกิ้งเลกเรส)',
    instructions = ARRAY['โหนบาร์ด้วยมือทั้งสองข้างกว้างเท่าไหล่ ลำตัวนิ่ง แขนเหยียดตรง', 'เกร็งหน้าท้องและงอสะโพกยกขาทั้งสองข้างขึ้นด้านหน้าจนขนานพื้นหรือสูงกว่า', 'หยุดสั้นๆ ที่ด้านบน', 'ลดขาลงช้าๆ โดยไม่เหวี่ยงตัว']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('hanging leg raise', 'hanging leg raises');

-- #9 High knees (unclassified)
UPDATE exercises
SET load_type = 'unclassified',
    description = 'วิ่งยกเข่าสูง (ไฮนีส์)',
    instructions = ARRAY['ยืนตรง เท้ากว้างเท่าสะโพก แขนงอข้างลำตัว', 'ยกเข่าสลับซ้าย-ขวาให้สูงระดับสะโพกหรือหน้าอกอย่างต่อเนื่อง', 'แกว่งแขนสลับตามจังหวะ ลงน้ำหนักด้วยปลายเท้า', 'เกร็งแกนกลางลำตัวตลอดเวลา']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('high knees', 'high knee');

-- #10 Knee raise (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ยกเข่าสูง (นีเรส)',
    instructions = ARRAY['โหนบาร์หรือวางแขนบนเบาะรองของเครื่อง Captain''s Chair ลำตัวตรง', 'เกร็งหน้าท้องและดึงเข่าทั้งสองข้างขึ้นหาหน้าอก', 'หยุดสั้นๆ ที่ด้านบน', 'ค่อยๆ ลดขาลงช้าๆ โดยควบคุมไม่ให้ตัวแกว่ง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('knee raise', 'knee raises', 'hanging knee raise', 'hanging knee raises');

-- #11 Leg raise laying (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'นอนหงายยกขาคู่ (เลกเรส)',
    instructions = ARRAY['นอนหงายราบกับพื้น ขาเหยียดตรง วางมือข้างลำตัวหรือใต้สะโพกเพื่อช่วยพยุงหลังล่าง', 'เกร็งหน้าท้องแล้วยกขาคู่ขึ้นตรงๆ จนตั้งฉากกับพื้น', 'หยุดสั้นๆ', 'ลดขาลงช้าๆ เกือบแตะพื้นโดยไม่ให้หลังล่างแอ่นลอย']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('leg raise laying', 'leg raises laying', 'lying leg raise', 'lying leg raises', 'leg raise lying');

-- #12 Mountain climber (unclassified)
UPDATE exercises
SET load_type = 'unclassified',
    description = 'เมาเทนไคลม์เบอร์ (ปีนเขาท่าแพลงก์)',
    instructions = ARRAY['ตั้งท่าแพลงก์แขนเหยียดตรง มืออยู่ใต้ไหล่ ลำตัวเป็นเส้นตรง', 'ดึงเข่าข้างหนึ่งเข้ามาหาหน้าอกอย่างรวดเร็ว', 'สลับขาถีบกลับแล้วดึงเข่าอีกข้างเข้ามาสลับกันต่อเนื่อง', 'รักษาสะโพกให้นิ่งและเกร็งแกนกลางตลอดเวลา']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('mountain climber', 'mountain climbers');

-- #13 Reverse crunch (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'รีเวิร์สครันช์ (ม้วนสะโพกหน้าท้องล่าง)',
    instructions = ARRAY['นอนหงาย ชันเข่าขึ้นหรือยกขางอ แขนวางข้างลำตัว', 'เกร็งหน้าท้องล่างม้วนสะโพกและก้นลอยจากพื้น ดึงเข่าเข้าหาหน้าอก', 'หยุดสั้นๆ ที่จุดสูงสุด', 'ค่อยๆ ลดสะโพกและขากลับลงช้าๆ อย่างควบคุม']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('reverse crunch', 'reverse crunches');

-- #14 Weighted Sit-up (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ซิตอัพถ่วงน้ำหนัก',
    instructions = ARRAY['นอนหงาย ชันเข่า ฝ่าเท้าราบพื้น ถือแผ่นน้ำหนักหรือดัมเบลล์แนบอก', 'เกร็งหน้าท้องยกลำตัวขึ้นจนตั้งตรงหรือใกล้เข่า', 'หยุดสั้นๆ', 'ค่อยๆ เอนลำตัวกลับลงนอนช้าๆ โดยควบคุมจังหวะ']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('weighted sit up', 'weighted sit ups', 'weighted situp', 'weighted situps');

-- #15 Inverted Row (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'อินเวิร์ตโรว์ (นอนหงายดึงตัวขึ้นหาบาร์)',
    instructions = ARRAY['นอนหงายใต้บาร์ จับบาร์กว้างกว่าไหล่เล็กน้อย แขนเหยียดตรง ลำตัวและขาเป็นเส้นตรง', 'เกร็งแกนกลาง ดึงหน้าอกขึ้นหาบาร์พร้อมบีบสะบักเข้าหากัน', 'หยุดสั้นๆ ที่ด้านบน', 'ลดลำตัวลงช้าๆ จนแขนเหยียดสุด']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('inverted row', 'inverted rows');

-- #16 Bent over Barbell row (external)
UPDATE exercises
SET load_type = 'external',
    description = 'บาร์เบลโรว์ (ก้มตัวดึงบาร์เข้าหาลำตัว)',
    instructions = ARRAY['ยืนเท้ากว้างเท่าไหล่ จับบาร์คว่ำมือ กว้างกว่าไหล่เล็กน้อย พับสะโพกโน้มลำตัวไปข้างหน้า หลังตรง', 'ดึงบาร์เข้าหาช่วงท้องล่างโดยดึงศอกไปด้านหลังและบีบสะบัก', 'หยุดสั้นๆ ที่ด้านบน', 'ลดบาร์ลงช้าๆ จนแขนเหยียดสุด']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('bent over barbell row', 'barbell row', 'bent over row', 'bent over barbell rows');

-- #17 Dumbbell row (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ดัมเบลล์โรว์ (ดึงดัมเบลล์ข้างลำตัว)',
    instructions = ARRAY['วางเข่าและมือข้างหนึ่งบนม้านั่งให้ลำตัวขนานพื้น มืออีกข้างถือดัมเบลล์แขนเหยียดตรง', 'ดึงดัมเบลล์ขึ้นข้างลำตัวเข้าหาสะโพก พร้อมบีบสะบัก', 'หยุดสั้นๆ ที่ด้านบน', 'ลดดัมเบลล์ลงช้าๆ ทำครบแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('dumbbell row', 'dumbbell rows', 'one arm dumbbell row', 'single arm dumbbell row');

-- #18 Face Pull (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เฟซพูล (ดึงเชือกเข้าหาใบหน้า)',
    instructions = ARRAY['ตั้งเชือกรอกระดับสายตาหรือเหนือศีรษะเล็กน้อย จับเชือกแบบคว่ำมือหรือหันหัวแม่มือเข้าหาตัว ถอยออกมาให้สายตึง', 'ดึงเชือกเข้าหาหน้าผากหรือจมูก พร้อมกางศอกออกด้านข้างระดับไหล่', 'บีบสะบักและหัวไหล่ด้านหลังค้างไว้สั้นๆ', 'ปล่อยกลับช้าๆ ควบคุมแรง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('face pull', 'face pulls', 'cable face pull');

-- #19 Seated cable row (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เคเบิลโรว์ท่านั่ง (นั่งดึงเคเบิลหลัง)',
    instructions = ARRAY['นั่งบนเครื่องวางเท้าบนแท่น เข่างอเล็กน้อย จับด้ามจับ หลังตรง', 'ดึงด้ามจับเข้าหาช่วงท้องพร้อมบีบสะบักเข้าหากัน ศอกแนบลำตัว', 'หยุดสั้นๆ ที่ด้านในสุด', 'ปล่อยกลับช้าๆ จนแขนเหยียด โดยไม่ห่อไหล่หรือเอนตัวมากเกินไป']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('seated cable row', 'seated cable rows', 'cable row');

-- #20 T-bar Row (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ทีบาร์โรว์ (ก้มตัวดึงบาร์ T-Bar)',
    instructions = ARRAY['ยืนคร่อมบาร์ T-bar เท้ากว้างเท่าไหล่ พับสะโพกโน้มลำตัวไปข้างหน้า หลังตรง จับด้ามจับ', 'ดึงบาร์ขึ้นเข้าหาหน้าอกหรือช่วงท้องบน พร้อมบีบสะบักเข้าหากัน', 'หยุดสั้นๆ ที่ด้านบน', 'ลดบาร์ลงช้าๆ จนแขนเหยียดสุด']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('t bar row', 't bar rows');

-- #21 Arnold press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'อาร์โนลด์เพรส (ดันดัมเบลล์ไหล่แบบหมุนข้อมือ)',
    instructions = ARRAY['นั่งหลังตรงถือดัมเบลล์ระดับไหล่ ฝ่ามือหันเข้าหาลำตัว', 'ดันดัมเบลล์ขึ้นเหนือศีรษะพร้อมหมุนข้อมือให้ฝ่ามือหันไปด้านหน้าจนแขนเหยียดเกือบสุด', 'หยุดสั้นๆ ที่ด้านบน', 'ลดดัมเบลล์ลงพร้อมหมุนข้อมือกลับท่าเริ่มต้น']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('arnold press', 'dumbbell arnold press');

-- #22 Barbell shoulder press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'บาร์เบลโชลเดอร์เพรส (ดันบาร์เบลเหนือศีรษะ)',
    instructions = ARRAY['ยืนหรือนั่งหลังตรง จับบาร์กว้างกว่าไหล่เล็กน้อย วางบาร์ระดับไหปลาร้า', 'เกร็งแกนกลาง ดันบาร์ขึ้นเหนือศีรษะจนแขนเหยียดตรง', 'หยุดสั้นๆ ที่ด้านบน', 'ลดบาร์ลงช้าๆ กลับสู่ระดับไหปลาร้า']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('barbell shoulder press', 'overhead barbell press', 'barbell overhead press', 'overhead press');

-- #23 Bench press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เบนช์เพรส (นอนดันบาร์เบลหน้าอก)',
    instructions = ARRAY['นอนหงายบนม้านั่ง ฝ่าเท้าราบพื้น บีบสะบัก จับบาร์กว้างกว่าไหล่เล็กน้อย', 'ยกบาร์ออก ลดบาร์ลงช้าๆ จนแตะช่วงกลางอก กางศอกออก', 'ดันบาร์ขึ้นตรงๆ จนแขนเหยียดสุด', 'ทำซ้ำอย่างควบคุม']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('bench press', 'barbell bench press', 'flat bench press');

-- #24 Cable Chest Fly (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เคเบิลเชสต์ฟลาย (ดึงเคเบิลบีบหน้าอก)',
    instructions = ARRAY['ยืนตรงกลางเครื่องเคเบิล จับด้ามจับทั้งสองข้าง ก้าวเท้าหนึ่งข้างไปข้างหน้าเพื่อทรงตัว', 'แขนกางออกข้างลำตัว ศอกงอเล็กน้อย', 'ดึงแขนทั้งสองข้างมาประกบกันด้านหน้าอก พร้อมบีบกล้ามเนื้ออก', 'กางแขนกลับช้าๆ ให้หน้าอกยืดเต็มที่']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('cable chest fly', 'cable chest flys', 'cable chest flies', 'cable fly', 'cable flys');

-- #25 Close-Grip Bench Press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'โคลสกริปเบนช์เพรส (นอนดันบาร์จับแคบหลังแขน)',
    instructions = ARRAY['นอนหงายบนม้านั่ง จับบาร์ช่วงแคบประมาณเท่าความกว้างไหล่', 'ลดบาร์ลงช้าๆ มาที่ช่วงอกล่าง โดยให้ศอกแนบลำตัว', 'ดันบาร์ขึ้นตรงๆ จนแขนเหยียดสุดเพื่อเน้นหลังแขน', 'ควบคุมจังหวะลงและขึ้นให้สม่ำเสมอ']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('close grip bench press', 'close grip barbell bench press');

-- #26 Dips Machine (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ดิปส์แมชชีน (เครื่องกดหลังแขนและอกล่าง)',
    instructions = ARRAY['นั่งบนเครื่องปรับเบาะให้เหมาะสม จับด้ามจับข้างลำตัว ศอกตั้งฉาก', 'เกร็งลำตัวตรง ดันด้ามจับลงด้านล่างจนแขนเหยียดเกือบสุด', 'หยุดสั้นๆ ที่ด้านล่าง', 'ปล่อยกลับขึ้นช้าๆ จนต้นแขนขนานพื้นหรือรู้สึกตึง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('dips machine', 'dip machine', 'machine dips', 'machine dip');

-- #27 Dumbbell Shoulder Press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ดัมเบลล์โชลเดอร์เพรส (ดันดัมเบลล์เหนือศีรษะ)',
    instructions = ARRAY['นั่งหลังพิงเบาะตั้งตรง ถือดัมเบลล์ระดับไหล่ ฝ่ามือหันไปด้านหน้า', 'ดันดัมเบลล์ขึ้นเหนือศีรษะจนแขนเหยียดเกือบสุด ไม่ให้ดัมเบลล์ชนกัน', 'หยุดสั้นๆ ที่ด้านบน', 'ลดดัมเบลล์ลงช้าๆ กลับระดับไหล่']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('dumbbell shoulder press', 'seated dumbbell shoulder press');

-- #28 Incline Machine Chest Press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'อินไคลน์เชสต์เพรส (เครื่องดันอกบน)',
    instructions = ARRAY['นั่งบนเครื่องปรับเบาะให้ด้ามจับอยู่ระดับอกบน เหยียบเท้ามั่นคง', 'ดันด้ามจับไปข้างหน้าเฉียงขึ้นจนแขนเหยียดเกือบสุด', 'หยุดสั้นๆ พร้อมบีบกล้ามเนื้ออกบน', 'ปล่อยด้ามจับกลับช้าๆ โดยไม่กระแทก']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('incline machine chest press', 'incline chest press machine', 'incline chest press');

-- #29 Landmine Press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'แลนด์ไมน์เพรส (ดันบาร์เฉียงขึ้นหน้า)',
    instructions = ARRAY['ยืนตรงหรือคุกเข่าข้างเดียว ถือปลายบาร์ Landmine ไว้ระดับไหล่ข้างลำตัว', 'เกร็งแกนกลาง ดันบาร์เฉียงขึ้นไปด้านหน้าจนแขนเหยียดตรง', 'หยุดสั้นๆ ที่ด้านบน', 'ลดบาร์ลงช้าๆ กลับระดับไหล่ ทำครบแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('landmine press', 'single arm landmine press');

-- #30 Push up (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'วิดพื้น (พุชอัพ)',
    instructions = ARRAY['ตั้งท่าแพลงก์ วางมือกว้างกว่าไหล่เล็กน้อย ลำตัวเป็นเส้นตรงตั้งแต่ศีรษะถึงส้นเท้า', 'งอศอกลดลำตัวลงจนหน้าอกเกือบแตะพื้น ศอกเฉียง', 'ดันพื้นกลับขึ้นมาจนแขนเหยียดสุด', 'เกร็งแกนกลางตลอดเวลา ไม่แอ่นหลัง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('push up', 'push ups', 'pushup', 'pushups');

-- #31 Cable pull through (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เคเบิลพูลทรู (ดึงเชือกลอดหว่างขาดันสะโพก)',
    instructions = ARRAY['ยืนหันหลังให้เครื่องเคเบิล ก้าวออกมาให้สายตึง แยกเท้ากว้างกว่าไหล่ จับเชือกที่ลอดระหว่างขา', 'พับสะโพกไปด้านหลังพร้อมงอเข่าเล็กน้อย หลังตรง ให้แขนตามแรงดึงไประหว่างขา', 'ดันสะโพกมาข้างหน้าและเกร็งก้นเพื่อกลับมายืนตรง', 'หยุดบีบก้นสั้นๆ แล้วทำซ้ำ']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('cable pull through', 'pull through', 'cable pull throughs');

-- #32 Conventional deadlift (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เดดลิฟท์มาตรฐาน (คอนเวนชันนัลเดดลิฟท์)',
    instructions = ARRAY['ยืนเท้ากว้างเท่าสะโพก หน้าแข้งชิดบาร์ พับสะโพกย่อเข่าจับบาร์นอกแนวขา หลังตรง', 'เกร็งแกนกลาง ดันพื้นและยกบาร์ขึ้นชิดหน้าแข้งจนยืนตรง', 'ยืดสะโพกสุดที่ด้านบนโดยไม่แอ่นหลัง', 'พับสะโพกแล้วงอเข่าลดบาร์ลงช้าๆ อย่างควบคุม']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('conventional deadlift', 'deadlift', 'barbell deadlift');

-- #33 Good morning (external)
UPDATE exercises
SET load_type = 'external',
    description = 'กู๊ดมอร์นิ่ง (แบกบาร์พับสะโพกหลังขา)',
    instructions = ARRAY['ยืนเท้ากว้างเท่าสะโพก วางบาร์บนบ่าด้านหลัง คล้ายการท่า Squat เข่างอเล็กน้อย', 'เกร็งแกนกลาง พับสะโพกไปด้านหลังและโน้มลำตัวลงจนเกือบขนานพื้น หลังตรง', 'รู้สึกตึงที่ต้นขาด้านหลัง แล้วดันสะโพกกลับมาท่ายืนตรง', 'ควบคุมจังหวะตลอดการเคลื่อนไหว']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('good morning', 'good mornings', 'barbell good morning');

-- #34 Kettle bell swinging (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เคตเทิลเบลสวิง (เหวี่ยงเคตเทิลเบล)',
    instructions = ARRAY['ยืนแยกขากว้างกว่าไหล่เล็กน้อย ถือเคตเทิลเบลด้วยสองมือ', 'พับสะโพกไปด้านหลังและเหวี่ยงเคตเทิลเบลลอดหว่างขา', 'ดีดสะโพกไปข้างหน้าอย่างแรงพร้อมเกร็งก้นและแกนกลางเพื่อส่งเคตเทิลเบลขึ้นระดับอก', 'ปล่อยเคตเทิลเบลตกลงตามแรงโน้มถ่วงแล้วพับสะโพกรับต่อเนื่อง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('kettle bell swinging', 'kettlebell swinging', 'kettlebell swing', 'kettlebell swings', 'kettle bell swing');

-- #35 Leg curl (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เลกเคิร์ล (เครื่องพับขาหลัง)',
    instructions = ARRAY['นอนคว่ำหรือนั่งบนเครื่อง ปรับเบาะรองให้อยู่เหนือส้นเท้าเล็กน้อย จับด้ามจับให้นิ่ง', 'เกร็งต้นขาด้านหลังงอเข่าพับขาเข้าหาสะโพกให้สุด', 'หยุดค้างสั้นๆ ที่จุดสูงสุด', 'ค่อยๆ เหยียดขากลับช้าๆ โดยไม่ปล่อยกระแทก']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('leg curl', 'leg curls', 'lying leg curl', 'seated leg curl');

-- #36 Romania Deadlift (external)
UPDATE exercises
SET load_type = 'external',
    description = 'โรมาเนียนเดดลิฟท์ (RDL)',
    instructions = ARRAY['ยืนตรง เท้ากว้างเท่าสะโพก ถือบาร์หรือดัมเบลล์ด้านหน้าต้นขา เข่างอเล็กน้อยคงที่', 'พับสะโพกไปด้านหลังพร้อมลดน้ำหนักลงชิดหน้าขาจนถึงช่วงกลางหน้าแข้ง หลังตรง', 'รู้สึกตึงที่แฮมสตริง แล้วดันสะโพกกลับมาท่ายืนตรง', 'เกร็งก้นสั้นๆ ที่ด้านบน']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('romania deadlift', 'romanian deadlift', 'romanian deadlifts', 'rdl');

-- #37 Single-leg Deadlift (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'เดดลิฟท์ขาเดียว',
    instructions = ARRAY['ยืนด้วยขาข้างเดียว ถือดัมเบลล์หรือเคตเทิลเบลในมือฝั่งตรงข้ามหรือสองมือ เข่าข้างที่ยืนงอเล็กน้อย', 'พับสะโพกโน้มตัวไปข้างหน้าพร้อมเหยียดขาอีกข้างตรงไปด้านหลังให้ลำตัวและขาเป็นเส้นตรง', 'ลดน้ำหนักลงจนลำตัวเกือบขนานพื้น', 'ดันสะโพกกลับมายืนตรง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('single leg deadlift', 'single leg romanian deadlift', 'single leg rdl');

-- #38 Stability Ball Hamstring Curl (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'พับขาหลังบนลูกบอลออกกำลังกาย',
    instructions = ARRAY['นอนหงาย วางส้นเท้าทั้งสองข้างบนลูกบอลออกกำลังกาย แขนวางข้างลำตัว', 'ยกสะโพกขึ้นให้ลำตัวเป็นเส้นตรงตั้งแต่ไหล่ถึงข้อเท้า', 'เกร็งแฮมสตริงและดึงส้นเท้ากลิ้งลูกบอลเข้ามาหาสะโพก', 'เหยียดขากลิ้งลูกบอลกลับช้าๆ โดยให้สะโพกลอยตลอด']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('stability ball hamstring curl', 'stability ball leg curl', 'swiss ball hamstring curl', 'stability ball hamstring curls');

-- #39 Barbell back squat (external)
UPDATE exercises
SET load_type = 'external',
    description = 'สควอทบาร์เบลหลัง (แบ็กสควอท)',
    instructions = ARRAY['วางบาร์บนบ่าด้านหลัง ยืนเท้ากว้างเท่าไหล่ ปลายเท้าเฉียงออกเล็กน้อย', 'เกร็งแกนกลาง พับสะโพกและย่อเข่าลงจนต้นขาขนานพื้นหรือต่ำกว่า หลังตรง', 'ดันส้นเท้าลุกขึ้นยืนตรง', 'รักษาแนวเข่าให้ชี้ไปทางเดียวกับปลายเท้า']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('barbell back squat', 'back squat', 'barbell squat');

-- #40 Front squat (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ฟรอนท์สควอท (สควอทบาร์เบลหน้า)',
    instructions = ARRAY['วางบาร์พาดบนไหล่ด้านหน้า จับบาร์หรือไขว้แขน ยกศอกขึ้นขนานพื้น', 'ยืนเท้ากว้างเท่าไหล่ หลังตั้งตรง เกร็งแกนกลาง', 'ย่อสะโพกและเข่าลงลึกจนต้นขาขนานพื้นหรือต่ำกว่า', 'ดันส้นเท้ากลับขึ้นมายืนตรงโดยรักษาศอกให้สูงตลอด']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('front squat', 'barbell front squat');

-- #41 Goblets squat (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ก็อบเล็ตสควอท (สควอทถือดัมเบลล์หน้าอก)',
    instructions = ARRAY['ยืนเท้ากว้างกว่าไหล่เล็กน้อย ถือดัมเบลล์หรือเคตเทิลเบลชิดหน้าอกด้วยสองมือ', 'ย่อตัวลงโดยดันสะโพกไปด้านหลังและกางเข่าออก หลังตรง', 'ย่อลงจนศอกแตะด้านในต้นขาหรือเข่า', 'ดันส้นเท้ากลับขึ้นมายืนตรง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('goblets squat', 'goblet squat', 'dumbbell goblet squat');

-- #42 Hack squat (external)
UPDATE exercises
SET load_type = 'external',
    description = 'แฮ็กสควอท (เครื่องสควอทเอียง)',
    instructions = ARRAY['ยืนบนเครื่องโดยพิงแผ่นหลังและวางไหล่ใต้เบาะรอง วางเท้ากว้างเท่าไหล่ ปลดตัวล็อก', 'งอเข่าย่อตัวลงช้าๆ จนต้นขาขนานกับแท่นวางเท้า', 'ดันส้นเท้าเหยียดขากลับขึ้นมาโดยไม่ล็อกเข่า', 'ควบคุมจังหวะลงและขึ้นให้สม่ำเสมอ']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('hack squat', 'machine hack squat');

-- #43 Leg extension (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เลกเอ็กซ์เทนชัน (เครื่องเตะขาหน้า)',
    instructions = ARRAY['นั่งบนเครื่องปรับพนักพิงให้เข่าตรงกับจุดหมุนของเครื่อง วางหน้าแข้งส่วนล่างหลังเบาะรอง', 'เกร็งต้นขาด้านหน้าเตะเหยียดขาขึ้นจนเข่าตรง', 'หยุดค้างสั้นๆ ที่ด้านบน', 'ลดขากลับลงช้าๆ โดยควบคุมไม่ให้แผ่นน้ำหนักกระแทก']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('leg extension', 'leg extensions', 'machine leg extension');

-- #44 Leg press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เลกเพรส (เครื่องถีบขา)',
    instructions = ARRAY['นั่งบนเครื่องหลังแนบเบาะ วางเท้าบนแท่นกว้างเท่าไหล่ ปลดตัวล็อก', 'งอเข่าลดแท่นลงช้าๆ  โดยให้ก้นติดเบาะตลอด', 'ดันแท่นกลับขึ้นด้วยส้นเท้าและฝ่าเท้าจนขาเกือบเหยียดตรง', 'ห้ามล็อกเข่าที่ด้านบน']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('leg press', 'machine leg press');

-- #45 Sissy squat (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ซิสซี่สควอท (สควอทเขย่งส้นเน้นหน้าขา)',
    instructions = ARRAY['ยืนเท้ากว้างเท่าไหล่ มือข้างหนึ่งจับหลักหรือพนักพิงเพื่อทรงตัว', 'เขย่งส้นเท้าขึ้น พร้อมดันเข่าไปข้างหน้าและเอนลำตัวไปด้านหลังเป็นเส้นตรงตั้งแต่เข่าถึงไหล่', 'ย่อลงจนต้นขาหน้ายืดตึงเต็มที่', 'เกร็งต้นขาหน้าดันตัวกลับขึ้นมา']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('sissy squat', 'sissy squats');

-- #46 Step up (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'สเต็ปอัพ (ก้าวขึ้นกล่อง)',
    instructions = ARRAY['ยืนหน้ากล่องหรือม้านั่งที่มั่นคง (ถือดัมเบลล์ข้างลำตัวถ้าใช้น้ำหนัก)', 'ก้าวเท้าข้างหนึ่งขึ้นวางเต็มเท้าบนกล่อง', 'ออกแรงดันส้นเท้าข้างที่อยู่บนกล่องเพื่อยกลำตัวขึ้นยืนตรง', 'ค่อยๆ ก้าวขาลงช้าๆ ทำครบแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('step up', 'step ups', 'stepup', 'stepups');

-- #47 Walking lunge (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'วอล์กกิ้งลันจ์ (เดินก้าวย่อเข่า)',
    instructions = ARRAY['ยืนตรง เท้ากว้างเท่าสะโพก (ถือดัมเบลล์ข้างลำตัวถ้าใช้น้ำหนัก)', 'ก้าวขาข้างหนึ่งไปข้างหน้าแล้วย่อเข่าลงจนเข่าทั้งสองข้างขนาน ลำตัวตั้งตรง', 'ดันส้นเท้าหน้าเพื่อก้าวขาหลังขึ้นมาข้างหน้าต่อเป็นก้าวถัดไป', 'ทำสลับข้างต่อเนื่อง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('walking lunge', 'walking lunges', 'dumbbell walking lunge');

-- ============================================================================
-- 3. UPDATE EXTRA LEGACY CATALOG EXERCISES (if present in DB)
-- ============================================================================

-- Extra: Pull-up (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ดึงข้อ (พูลอัพ)',
    instructions = ARRAY['จับบาร์คว่ำมือกว้างกว่าไหล่เล็กน้อย แขนเหยียดตรง ลำตัวนิ่ง', 'เกร็งแกนกลาง ดึงลำตัวขึ้นจนคางอยู่ระดับหรือเหนือบาร์ พร้อมบีบสะบักลง', 'หยุดสั้นๆ ที่ด้านบน', 'ลดตัวลงช้าๆ จนแขนเหยียดเกือบสุดโดยไม่เหวี่ยงตัว']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('pull up', 'pull ups', 'pullup', 'pullups');

-- Extra: Chin-up (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ดึงข้อหงายมือ (ชินอัพ)',
    instructions = ARRAY['จับบาร์หงายมือกว้างประมาณเท่าไหล่ แขนเหยียดตรง', 'เกร็งหลังและหน้าแขน ดึงลำตัวขึ้นจนคางพ้นบาร์', 'หยุดสั้นๆ ที่ด้านบน', 'ค่อยๆ ลดตัวลงช้าๆ อย่างควบคุม']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('chin up', 'chin ups', 'chinup', 'chinups');

-- Extra: Lat Pulldown (external)
UPDATE exercises
SET load_type = 'external',
    description = 'แลทพูลดาวน์ (เครื่องดึงหลังบน)',
    instructions = ARRAY['นั่งบนเครื่องปรับเบาะล็อกต้นขาให้กระชับ จับบาร์กว้างกว่าไหล่เล็กน้อย อกผาย', 'ดึงบาร์ลงมาด้านหน้าช่วงอกบนพร้อมบีบสะบักเข้าหากัน ศอกชี้ลงพื้น', 'หยุดสั้นๆ ที่ด้านล่าง', 'ค่อยๆ ปล่อยบาร์ขึ้นช้าๆ จนแขนเหยียดตึงโดยไม่เอนตัวมากเกินไป']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('lat pulldown', 'lat pulldowns', 'cable lat pulldown');

-- Extra: Straight-Arm Pulldown (external)
UPDATE exercises
SET load_type = 'external',
    description = 'สเตรตอาร์มพูลดาวน์ (ดึงเคเบิลแขนตรงเน้นปีก)',
    instructions = ARRAY['ยืนหน้ารอกสูง โน้มตัวไปข้างหน้าเล็กน้อย จับบาร์หรือเชือกด้วยแขนเกือบเหยียดตรง', 'เกร็งกล้ามเนื้อปีก กดแขนตรงลงมาชิดต้นขา', 'หยุดสั้นๆ ที่ด้านล่าง', 'ค่อยๆ ปล่อยแขนกลับขึ้นช้าๆ จนรู้สึกตึงช่วงปีก']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('straight arm pulldown', 'straight arm pulldowns', 'cable straight arm pulldown');

-- Extra: Incline Dumbbell Press (external)
UPDATE exercises
SET load_type = 'external',
    description = 'อินไคลน์ดัมเบลล์เพรส (ดันดัมเบลล์อกบน)',
    instructions = ARRAY['นอนบนม้านั่งปรับเอียงประมาณ 30–45 องศา ถือดัมเบลล์ระดับอกบน ฝ่าเท้าวางราบพื้น', 'ดันดัมเบลล์ขึ้นตรงๆ เหนืออกบนจนแขนเกือบเหยียดสุด', 'หยุดสั้นๆ ที่ด้านบน', 'ค่อยๆ ลดดัมเบลล์ลงช้าๆ กลับระดับอกบนอย่างควบคุม']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('incline dumbbell press', 'incline db press', 'incline dumbbell chest press');

-- Extra: Dips (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ดิปส์ (ดันตัวบนบาร์คู่)',
    instructions = ARRAY['จับบาร์คู่เหยียดแขนพยุงลำตัวขึ้น ลำตัวตั้งตรงหรือเอนหน้าเล็กน้อย', 'งอศอกค่อยๆ ลดลำตัวลงจนต้นแขนเกือบขนานพื้น', 'ออกแรงดันตัวกลับขึ้นมาจนแขนเกือบเหยียดสุด', 'ควบคุมจังหวะลงและขึ้นให้สม่ำเสมอ ไม่ห่อไหล่']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('dips', 'dip', 'parallel bar dips', 'chest dips', 'tricep dips');

-- Extra: Band Resisted March (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'มาร์ชด้วยยางยืด (ยกเข่าต้านยางยืด)',
    instructions = ARRAY['คล้องยางยืดรอบปลายเท้าหรือกลางฝ่าเท้าทั้งสองข้าง ยืนตรงเท้ากว้างเท่าสะโพก เกร็งแกนกลาง', 'ยกเข่าข้างหนึ่งขึ้นให้ต้นขาขนานพื้นต้านแรงยางยืด โดยขาอีกข้างเหยียดมั่นคง', 'หยุดค้างสั้นๆ ที่ด้านบน ลำตัวตั้งตรงไม่เอนหลัง', 'วางเท้าลงช้าๆ แล้วสลับข้างต่อเนื่อง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('band resisted march', 'banded march', 'band march');

-- Extra: Banded Lateral Walk (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'เดินข้างด้วยยางยืด',
    instructions = ARRAY['คล้องยางยืดรอบเหนือเข่าหรือข้อเท้า ย่อเข่าเล็กน้อยพับสะโพกไปด้านหลัง', 'ก้าวเท้าออกด้านข้างหนึ่งก้าวโดยรักษายางยืดให้ตึงตลอดเวลา', 'ก้าวเท้าอีกข้างตามมาให้ระยะห่างไม่แคบจนยางหย่อน', 'เดินครบจำนวนก้าวแล้วสลับทิศทางกลับ']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('banded lateral walk', 'band lateral walk', 'lateral band walk');

-- Extra: Bulgarian Split Squat (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'บัลแกเรียนสปลิทสควอท (ย่อขาข้างเดียวพาดหลังเท้าบนม้านั่ง)',
    instructions = ARRAY['ยืนหันหลังให้ม้านั่ง พาดหลังเท้าข้างหนึ่งไว้บนเบาะ ก้าวเท้าหน้าออกมาในระยะที่มั่นคง (ถือดัมเบลล์ข้างลำตัวถ้าใช้น้ำหนักเพิ่ม)', 'ลำตัวตั้งตรงหรือเอนไปข้างหน้าเล็กน้อย งอเข่าหน้าย่อตัวลงช้าๆ จนต้นขาหน้าเกือบขนานพื้น', 'ดันส้นเท้าหน้าเพื่อเหยียดขากลับขึ้นสู่ท่าเริ่มต้น', 'ทำครบจำนวนครั้งแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('bulgarian split squat', 'bulgarian split squats');

-- Extra: Cable Kickback (external)
UPDATE exercises
SET load_type = 'external',
    description = 'เคเบิลเตะขาหลัง (เคเบิลคิกแบ็ก)',
    instructions = ARRAY['ใส่สายรัดข้อเท้ากับรอกต่ำ ยืนหันหน้าเข้าหาเครื่อง มือจับโครงเครื่องเพื่อทรงตัว โน้มตัวไปข้างหน้าเล็กน้อย', 'เกร็งแกนกลาง เตะขาข้างที่คล้องสายไปด้านหลังจนสะโพกเหยียดสุด โดยไม่แอ่นหลังล่าง', 'บีบก้นค้างไว้สั้นๆ ที่จุดสูงสุด', 'ค่อยๆ ดึงขากลับช้าๆ ทำครบจำนวนครั้งแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('cable kickback', 'cable kickbacks', 'cable glute kickback');

-- Extra: Glute-Ham Raise (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'กลูท-แฮมเรส (เหยียดลำตัวและพับขาบนเครื่อง GHD)',
    instructions = ARRAY['ปรับเครื่อง GHD ให้ต้นขาวางบนเบาะรองและข้อเท้าล็อกแน่นระหว่างลูกกลิ้ง เริ่มจากลำตัวตั้งตรง', 'เกร็งก้นและแกนกลาง ค่อยๆ เหยียดเข่าเอนลำตัวลงไปข้างหน้าจนขนานพื้น', 'ออกแรงเกร็งแฮมสตริงและก้นพับเข่าดึงลำตัวกลับขึ้นมาตั้งตรง', 'ควบคุมจังหวะลงและขึ้นอย่างสม่ำเสมอ ไม่แอ่นหลังล่าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('glute ham raise', 'glute ham raises', 'ghr');

-- Extra: Knee Raise on Parallel Bars (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ยกเข่าบนบาร์คู่ (นีเรสบาร์คู่)',
    instructions = ARRAY['วางแขนท่อนล่างบนเบาะรองของบาร์คู่ จับด้ามจับให้มั่นคง หลังแนบพนักพิง ปล่อยขาเหยียดลง', 'เกร็งหน้าท้องและดึงเข่าทั้งสองข้างขึ้นหาหน้าอกพร้อมม้วนสะโพกขึ้นเล็กน้อย', 'หยุดค้างสั้นๆ ที่ด้านบน', 'ค่อยๆ ลดขาลงช้าๆ โดยควบคุมไม่ให้ลำตัวแกว่ง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('knee raise on parallel bars', 'parallel bar knee raise', 'captain chair knee raise');

-- Extra: Nordic Hamstring Curl (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'นอร์ดิกแฮมสตริงเคิร์ล (โน้มตัวลงต้านแรงหลังขา)',
    instructions = ARRAY['คุกเข่าบนเบาะนุ่มโดยล็อกข้อเท้าด้านหลังไว้กับเบาะรองหรือให้ผู้ช่วยจับข้อเท้า ลำตัวและต้นขาตรงเป็นแนวเดียวกัน', 'เกร็งแฮมสตริง ก้น และแกนกลาง ค่อยๆ โน้มลำตัวไปข้างหน้าช้าที่สุดเท่าที่ควบคุมได้', 'เมื่อใกล้ถึงพื้นให้ใช้มือยันพื้นรองรับน้ำหนักอย่างนุ่มนวล', 'ดันมือช่วยเบาๆ ร่วมกับเกร็งหลังขาดึงลำตัวกลับสู่ท่าเริ่มต้น']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('nordic hamstring curl', 'nordic hamstring curls', 'nordic curl');

-- Extra: Reverse Hyperextension (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'รีเวิร์สไฮเปอร์เอ็กซ์เทนชัน (นอนคว่ำยกขาคู่ด้านหลัง)',
    instructions = ARRAY['นอนคว่ำบนเบาะหรือเครื่อง Reverse Hyper ให้ช่วงสะโพกอยู่ขอบเบาะ มือจับขอบเบาะให้มั่นคง ขาห้อยลงด้านล่าง', 'เกร็งก้นและแฮมสตริงยกขาทั้งสองข้างขึ้นด้านหลังจนลำตัวและขาเป็นเส้นตรง', 'หยุดบีบก้นค้างไว้สั้นๆ ที่ด้านบนโดยไม่แอ่นหลังล่างเกินแนวตรง', 'ค่อยๆ ลดขาลงช้าๆ อย่างควบคุมไม่ให้เหวี่ยง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('reverse hyperextension', 'reverse hyperextensions', 'reverse hyper');

-- Extra: Standing Cable Hip Flexion (external)
UPDATE exercises
SET load_type = 'external',
    description = 'ยกเข่าเคเบิลยืน (เคเบิลฮิปเฟล็กชัน)',
    instructions = ARRAY['ใส่สายรัดข้อเท้ากับรอกต่ำ ยืนหันหลังให้เครื่อง มือจับเสาหรือพยุงตัวให้มั่นคง', 'เกร็งแกนกลาง ยกเข่าข้างที่คล้องสายขึ้นด้านหน้าจนต้นขาขนานพื้น', 'หยุดค้างสั้นๆ ที่ด้านบนโดยลำตัวตั้งตรงไม่เอนหลัง', 'ค่อยๆ ลดขาลงช้าๆ ทำครบจำนวนครั้งแล้วสลับข้าง']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('standing cable hip flexion', 'cable hip flexion');

-- Extra: Suitcase Crunch (bodyweight)
UPDATE exercises
SET load_type = 'bodyweight',
    description = 'ซูตเคสครันช์ (นอนหงายพับลำตัวและเข่าเข้าหากัน)',
    instructions = ARRAY['นอนหงายบนพื้น แขนเหยียดเหนือศีรษะและขาเหยียดตรงลอยจากพื้นเล็กน้อย', 'เกร็งหน้าท้องยกลำตัวช่วงบนพร้อมงอเข่าดึงเข้าหาอกและวาดแขนมาข้างหน้าแข้งพร้อมกัน', 'หยุดสั้นๆ ที่จุดบีบหน้าท้องสูงสุด', 'ค่อยๆ เหยียดแขนและขากลับสู่ท่าเริ่มต้นอย่างควบคุมโดยไม่ให้หลังล่างแอ่น']::text[]
WHERE user_id IS NULL AND REGEXP_REPLACE(LOWER(TRIM(name)), '[-\s]+', ' ', 'g') IN ('suitcase crunch', 'suitcase crunches');

COMMIT;
