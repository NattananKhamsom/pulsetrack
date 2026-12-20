-- ============================================================================
-- Thai Exercise Names in exercises.description (for Thai search & display)
-- Run this in Supabase Dashboard -> SQL Editor (idempotent / safe to re-run)
--
-- Updates description to clean Thai exercise names for all 58 catalog exercises
-- (plus common existing catalog names) while keeping instructions text[] intact.
-- ============================================================================

BEGIN;

-- 1–10
UPDATE exercises SET description = 'เคิร์ตซี่ลันจ์ (ก้าวขาไขว้หลังย่อเข่า)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('curtsy lunge', 'crusty lunge');
UPDATE exercises SET description = 'ฟร็อกปั๊ม (ดันสะโพกท่านอนแบเข่า)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('frog pump');
UPDATE exercises SET description = 'กลูตบริดจ์ (นอนหงายดันสะโพก)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('glute bridge');
UPDATE exercises SET description = 'ฮิปทรัสต์ (พิงเบาะดันสะโพก)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('hip thrust');
UPDATE exercises SET description = 'ฮิปทรัสต์ขาเดียว (พิงเบาะดันสะโพกขาเดียว)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('single-leg hip thrust');
UPDATE exercises SET description = 'ซูโม่เดดลิฟท์ (เดดลิฟท์ยืนขากว้าง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('sumo deadlift');
UPDATE exercises SET description = 'ดองกี้คิกส์ (เตะขาหลังท่าคลาน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('donkey kicks');
UPDATE exercises SET description = 'โหนบาร์ยกขา (แฮงกิ้งเลกเรส)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('hanging leg raise');
UPDATE exercises SET description = 'วิ่งยกเข่าสูง (ไฮนีส์)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('high knees');
UPDATE exercises SET description = 'ยกเข่าสูง (นีเรส)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('knee raise');

-- 11–20
UPDATE exercises SET description = 'นอนหงายยกขาคู่ (เลกเรส)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('leg raise laying');
UPDATE exercises SET description = 'เมาเทนไคลม์เบอร์ (ปีนเขาท่าแพลงก์)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('mountain climber');
UPDATE exercises SET description = 'รีเวิร์สครันช์ (ม้วนสะโพกหน้าท้องล่าง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('reverse crunch');
UPDATE exercises SET description = 'ซิตอัพถ่วงน้ำหนัก'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('weighted sit-up');
UPDATE exercises SET description = 'อินเวิร์ตโรว์ (นอนหงายดึงตัวขึ้นหาบาร์)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('inverted row');
UPDATE exercises SET description = 'บาร์เบลโรว์ (ก้มตัวดึงบาร์เข้าหาลำตัว)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('bent over barbell row', 'bent-over barbell row');
UPDATE exercises SET description = 'ดัมเบลล์โรว์ (ดึงดัมเบลล์ข้างลำตัว)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('dumbbell row');
UPDATE exercises SET description = 'เฟซพูล (ดึงเชือกเข้าหาใบหน้า)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('face pull');
UPDATE exercises SET description = 'เคเบิลโรว์ท่านั่ง (นั่งดึงเคเบิลหลัง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('seated cable row');
UPDATE exercises SET description = 'ทีบาร์โรว์ (ก้มตัวดึงบาร์ T-Bar)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('t-bar row');

-- 21–30
UPDATE exercises SET description = 'อาร์โนลด์เพรส (ดันดัมเบลล์ไหล่แบบหมุนข้อมือ)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('arnold press');
UPDATE exercises SET description = 'บาร์เบลโชลเดอร์เพรส (ดันบาร์เบลเหนือศีรษะ)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('barbell shoulder press', 'overhead barbell press');
UPDATE exercises SET description = 'เบนช์เพรส (นอนดันบาร์เบลหน้าอก)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('bench press', 'barbell bench press');
UPDATE exercises SET description = 'เคเบิลเชสต์ฟลาย (ดึงเคเบิลบีบหน้าอก)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('cable chest fly');
UPDATE exercises SET description = 'โคลสกริปเบนช์เพรส (นอนดันบาร์จับแคบหลังแขน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('close-grip bench press');
UPDATE exercises SET description = 'ดิปส์แมชชีน (เครื่องกดหลังแขนและอกล่าง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('dips machine');
UPDATE exercises SET description = 'ดัมเบลล์โชลเดอร์เพรส (ดันดัมเบลล์เหนือศีรษะ)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('dumbbell shoulder press');
UPDATE exercises SET description = 'อินไคลน์เชสต์เพรส (เครื่องดันอกบน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('incline machine chest press');
UPDATE exercises SET description = 'แลนด์ไมน์เพรส (ดันบาร์เฉียงขึ้นหน้า)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('landmine press');
UPDATE exercises SET description = 'วิดพื้น (พุชอัพ)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('push up', 'push-up');

-- 31–40
UPDATE exercises SET description = 'เคเบิลพูลทรู (ดึงเชือกลอดหว่างขาดันสะโพก)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('cable pull through');
UPDATE exercises SET description = 'เดดลิฟท์มาตรฐาน (คอนเวนชันนัลเดดลิฟท์)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('conventional deadlift');
UPDATE exercises SET description = 'กู๊ดมอร์นิ่ง (แบกบาร์พับสะโพกหลังขา)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('good morning');
UPDATE exercises SET description = 'เคตเทิลเบลสวิง (เหวี่ยงเคตเทิลเบล)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('kettle bell swinging', 'kettlebell swing');
UPDATE exercises SET description = 'เลกเคิร์ล (เครื่องพับขาหลัง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('leg curl');
UPDATE exercises SET description = 'โรมาเนียนเดดลิฟท์ (RDL)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('romania deadlift', 'romanian deadlift');
UPDATE exercises SET description = 'เดดลิฟท์ขาเดียว'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('single-leg deadlift');
UPDATE exercises SET description = 'พับขาหลังบนลูกบอลออกกำลังกาย'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('stability ball hamstring curl');
UPDATE exercises SET description = 'สควอทบาร์เบลหลัง (แบ็กสควอท)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('barbell back squat');
UPDATE exercises SET description = 'ฟรอนท์สควอท (สควอทบาร์เบลหน้า)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('front squat');

-- 41–47
UPDATE exercises SET description = 'ก็อบเล็ตสควอท (สควอทถือดัมเบลล์หน้าอก)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('goblets squat', 'goblet squat');
UPDATE exercises SET description = 'แฮ็กสควอท (เครื่องสควอทเอียง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('hack squat');
UPDATE exercises SET description = 'เลกเอ็กซ์เทนชัน (เครื่องเตะขาหน้า)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('leg extension');
UPDATE exercises SET description = 'เลกเพรส (เครื่องถีบขา)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('leg press');
UPDATE exercises SET description = 'ซิสซี่สควอท (สควอทเขย่งส้นเน้นหน้าขา)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('sissy squat');
UPDATE exercises SET description = 'สเต็ปอัพ (ก้าวขึ้นกล่อง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('step up');
UPDATE exercises SET description = 'วอล์กกิ้งลันจ์ (เดินก้าวย่อเข่า)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('walking lunge');

-- 48–58 (11 new exercises)
UPDATE exercises SET description = 'บาร์เบลเคิร์ล (ยกบาร์เบลหน้าแขน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('barbell curl');
UPDATE exercises SET description = 'แฮมเมอร์เคิร์ล (ยกดัมเบลล์หน้าแขนจับค้อน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('hammer curl');
UPDATE exercises SET description = 'พรีชเชอร์เคิร์ล (ยกหน้าแขนบนเบาะรองแขน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('preacher curl');
UPDATE exercises SET description = 'ไตรเซปส์พุชดาวน์ (กดเคเบิลหลังแขน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('triceps pushdown');
UPDATE exercises SET description = 'นอนเหยียดหลังแขน (สกัลล์ครัชเชอร์)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('lying triceps extension');
UPDATE exercises SET description = 'เหยียดดัมเบลล์หลังแขนเหนือศีรษะ'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('overhead dumbbell extension');
UPDATE exercises SET description = 'ยืนเขย่งน่อง (สแตนดิ้งคาล์ฟเรส)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('standing calf raise');
UPDATE exercises SET description = 'นั่งเขย่งน่อง (ซีทเต็ดคาล์ฟเรส)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('seated calf raise');
UPDATE exercises SET description = 'คาล์ฟเพรส (เขย่งน่องบนเครื่องเลกเพรส)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('calf press');
UPDATE exercises SET description = 'ครันช์แมชชีน (เครื่องพับหน้าท้อง)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('crunch machine');
UPDATE exercises SET description = 'เอียงลำตัวด้านข้างถือดัมเบลล์ (ข้างเอว)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('dumbbell side bend');

-- Extra legacy catalog exercises (if present in DB)
UPDATE exercises SET description = 'ดึงข้อ (พูลอัพ)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('pull-up', 'pull up');
UPDATE exercises SET description = 'ดึงข้อหงายมือ (ชินอัพ)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('chin-up', 'chin up');
UPDATE exercises SET description = 'แลทพูลดาวน์ (เครื่องดึงหลังบน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('lat pulldown');
UPDATE exercises SET description = 'สเตรตอาร์มพูลดาวน์ (ดึงเคเบิลแขนตรงเน้นปีก)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('straight-arm pulldown');
UPDATE exercises SET description = 'อินไคลน์ดัมเบลล์เพรส (ดันดัมเบลล์อกบน)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('incline dumbbell press');
UPDATE exercises SET description = 'ดิปส์ (ดันตัวบนบาร์คู่)'
  WHERE user_id IS NULL AND LOWER(TRIM(name)) IN ('dips');

COMMIT;
