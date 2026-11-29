-- ====================================================================
-- PulseTrack — Injury-Aware & Rehab Mode Migration
-- รันไฟล์นี้ใน Supabase Dashboard -> SQL Editor (รันซ้ำได้ ไม่กระทบข้อมูลเดิม)
-- ====================================================================

-- 1. injury_flags — จุดที่ผู้ใช้มีอาการบาดเจ็บ/ข้อจำกัด (แนวทางที่ 3)
--    ค่าที่อนุญาต: 'knee' (เข่า), 'lower_back' (หลังล่าง), 'shoulder' (หัวไหล่)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS injury_flags text[] NOT NULL DEFAULT '{}';

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_injury_flags_check;
ALTER TABLE profiles
  ADD CONSTRAINT profiles_injury_flags_check
  CHECK (injury_flags <@ ARRAY['knee', 'lower_back', 'shoulder']::text[]);

-- 2. alert_snoozes — การพักเตือนรายคู่กล้ามเนื้อ (Rehab Mode, แนวทางที่ 1)
--    รูปแบบ: { "<pair_name>": { "until": "<ISO timestamp>", "snoozed_at": "<ISO timestamp>" } }
--    pair_name: push_pull | quad_hamstring | hip_flexor_glute
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS alert_snoozes jsonb NOT NULL DEFAULT '{}'::jsonb;

-- RLS: ใช้ policy เดิมของตาราง profiles (SELECT/UPDATE เฉพาะแถว id = auth.uid()) ไม่ต้องเพิ่ม
