# UI Conventions, Terminology & Component Patterns

---

## 1. Terminology & Visual Rules (NFR-08, NFR-09)

- **Forbidden words/concepts:** `Muscle Balance`, `สมดุลของกล้ามเนื้อ`, `Imbalance Alert`, `Optimal`, `Balance Health Score`, `ถึงเป้า/ไม่ถึงเป้า`, `ผ่าน/ไม่ผ่าน`, `Danger`, `เสี่ยงบาดเจ็บ`, `Rehab`, `ACWR`, `RPE`, `ITL`, `AI-driven recommendations`, confetti.
- **Required phrasing:**
  - Estimated 1RM: `"1RM โดยประมาณ X.X กก. (ไม่ใช่ค่าที่ทดสอบจริง)"`
  - Measurement scope: `"ระบบวัดเฉพาะปริมาณการฝึกที่บันทึกไว้ ไม่ได้วัดสภาพ ความแข็งแรง หรือความสมดุลของกล้ามเนื้อ"`
  - Bodyweight note: `"ท่าน้ำหนักตัวจัดโซนจากจำนวนครั้ง (ประมาณ) และไม่ใช้ค่า 1RM"`
  - Data size badge on metric views: `"ข้อมูล {windowDays} วัน · {sessionCount} เซสชัน · {totalSets} เซต"` (+ counts of `unclassifiedSets` / `unmappedSets` when > 0).
- **Neutral Zone Palette (`ZONE_DISPLAY`):**
  - `heavy`: Indigo (`#6366F1`)
  - `moderate`: Sky (`#38BDF8`)
  - `light`: Slate (`#94A3B8`)
  - `unclassified`: Zinc (`#52525B`)
  - Never use red/green for performance evaluation.

---

## 2. Key Component Patterns Already Implemented

- **Exercise Cards (`ExerciseCard.tsx`):**
  - Display: group badges + `load_type` badge (when non-`external`) + English `name` + Thai `description` subtitle + equipment + primary/secondary muscle tags.
  - Do **not** show multi-line `instructions` text on library cards (full numbered steps live on `/dashboard/exercises/[id]`).
- **Thai Search:** `ExerciseLibraryClient.tsx`, `WorkoutLogger.tsx` picker, and `OneRmManager.tsx` all search across `name`, `description` (Thai name), and `equipment`.
- **Workout Logger (`WorkoutLogger.tsx`):**
  - Persists active workout draft per user in `localStorage` (`tvdl_active_workout_draft_${userId}`) so navigating to `/dashboard/exercises` and clicking `"+ เพิ่มลงเซสชัน"` appends to the in-progress session without resetting. Cleans `?exerciseId=...` from URL after consuming.
  - Weight & reps inputs use `string` state with `type="text"`, `inputMode="decimal" | "numeric"`, `onFocus` select-all, and leading-zero sanitization (`"030"` → `"30"`, preserving `"0"` and `"0.5"`).
  - For `bodyweight`: weight label is `"น้ำหนักเพิ่ม (กก.) · 0 = น้ำหนักตัว"`, 1RM controls are hidden, zone shows `"ประมาณจากจำนวนครั้ง"`.
  - For `unclassified`: 1RM controls are hidden, zone shows `"ไม่จัดโซน"`.
  - Saves only `completed === true` sets; shows neutral post-session summary (FR-30).
- **1RM UI (`OneRmManager.tsx` & `[id]/page.tsx`):**
  - Only shows 1RM form & Brzycki estimator for `load_type === 'external'` exercises.
  - Always displays FR-21 pre-entry safety guidance.
- **History (`SessionHistoryList.tsx` & `csvExport.ts`):**
  - Groups sets by exercise first (preserving appearance order), then sorts `set_number` ascending within each exercise.
  - CSV export (`FR-32`): UTF-8 with BOM (`\uFEFF`), strictly 5 raw columns (`session_date,exercise_name,set_number,reps,weight_kg`), zero computed columns.
- **Custom Exercise Deletion (`actions/workout.ts`):**
  - Handles PostgreSQL FK error `23503` (referenced by `workout_sets`) with a clear Thai explanation instead of raw DB errors (FR-12).
