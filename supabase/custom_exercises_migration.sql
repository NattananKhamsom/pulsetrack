-- ====================================================================
-- PulseTrack — Custom Exercises Migration
-- รันไฟล์นี้ใน Supabase Dashboard -> SQL Editor
-- ====================================================================

-- 1. เพิ่มคอลัมน์ user_id ในตาราง exercises
--    (NULL = ท่ามาตรฐานของระบบที่ทุกคนเห็นได้, UUID = ท่า Custom เฉพาะของบุคคลนั้น)
ALTER TABLE exercises 
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. อัปเดต Row Level Security (RLS) สำหรับตาราง exercises
--    ลบนโยบายเดิม (ถ้ามี) เพื่อแทนที่ด้วยนโยบายใหม่ที่รองรับท่าส่วนบุคคล
DROP POLICY IF EXISTS "Authenticated can read exercises" ON exercises;
DROP POLICY IF EXISTS "Users can read exercises" ON exercises;
DROP POLICY IF EXISTS "Users can insert exercises" ON exercises;
DROP POLICY IF EXISTS "Users can update own exercises" ON exercises;
DROP POLICY IF EXISTS "Users can delete own exercises" ON exercises;

-- นโยบายการอ่าน: ผู้ใช้มองเห็นท่ามาตรฐานส่วนกลาง (user_id IS NULL) และท่า Custom ของตัวเอง (user_id = auth.uid())
CREATE POLICY "Users can read exercises"
  ON exercises FOR SELECT TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid());

-- นโยบายการเพิ่ม: ผู้ใช้สามารถสร้างท่า Custom ของตนเองได้
CREATE POLICY "Users can insert exercises"
  ON exercises FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

-- นโยบายการแก้ไข: ผู้ใช้สามารถแก้ไขเฉพาะท่า Custom ของตัวเองเท่านั้น
CREATE POLICY "Users can update own exercises"
  ON exercises FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

-- นโยบายการลบ: ผู้ใช้สามารถลบเฉพาะท่า Custom ของตัวเองเท่านั้น
CREATE POLICY "Users can delete own exercises"
  ON exercises FOR DELETE TO authenticated
  USING (user_id = auth.uid());


-- 3. อัปเดต Row Level Security (RLS) สำหรับตารางเชื่อม exercise_muscles
DROP POLICY IF EXISTS "Authenticated can read exercise_muscles" ON exercise_muscles;
DROP POLICY IF EXISTS "Authenticated can insert exercise_muscles" ON exercise_muscles;
DROP POLICY IF EXISTS "Authenticated can delete exercise_muscles" ON exercise_muscles;

-- นโยบายการอ่าน: สามารถอ่านความสัมพันธ์กล้ามเนื้อได้
CREATE POLICY "Authenticated can read exercise_muscles"
  ON exercise_muscles FOR SELECT TO authenticated
  USING (true);

-- นโยบายการเพิ่ม: สามารถเพิ่มข้อมูลกล้ามเนื้อหลัก/รองของท่าออกกำลังกายได้
CREATE POLICY "Authenticated can insert exercise_muscles"
  ON exercise_muscles FOR INSERT TO authenticated
  WITH CHECK (true);

-- นโยบายการลบ: สามารถลบข้อมูลกล้ามเนื้อที่เชื่อมโยงได้
CREATE POLICY "Authenticated can delete exercise_muscles"
  ON exercise_muscles FOR DELETE TO authenticated
  USING (true);

-- ====================================================================
-- สิ้นสุดการ Migration
-- ====================================================================
