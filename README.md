# Prototype of Training Volume Distribution Logger (TVDL)

เว็บแอปต้นแบบ (Prototype) สำหรับบันทึกการฝึกด้วยน้ำหนัก และแสดงว่า **ปริมาณการฝึกที่บันทึกไว้ (จำนวนเซต) กระจายไปยังกลุ่มกล้ามเนื้อหลัก 10 กลุ่มและโซนความหนัก 3 ระดับอย่างไร พร้อมค่าอ้างอิงตามเป้าหมายการฝึกที่ผู้ใช้เลือก เพื่อใช้ปรับโปรแกรมการฝึกของตนเอง**

- **Live Web App:** https://pulsetrack-blue.vercel.app
- **Repository:** https://github.com/NattananKhamsom/pulsetrack

> **ข้อควรทราบ:** ระบบวัดเฉพาะ "ปริมาณการฝึกที่ผู้ใช้บันทึก" ไม่ได้วัดหรือประเมินสภาพกล้ามเนื้อ ไม่วินิจฉัย ไม่อ้างว่าป้องกันการบาดเจ็บ และไม่ตัดสินว่าการกระจายแบบใด "ดี" หรือ "ไม่ดี" ค่าอ้างอิงของแต่ละเป้าหมายมาจากแนวทางสำหรับประชากรทั่วไป ไม่ได้ออกแบบเพื่อเปรียบเทียบกับ log รายบุคคล

---

## 1. ปัญหาและกลุ่มผู้ใช้

- **ปัญหา:** ผู้ที่บันทึกการฝึกในแอปส่วนใหญ่เห็นข้อมูลเป็นรายการเซตรายวัน จึงมองไม่เห็นภาพรวมว่าในช่วงหลายสัปดาห์ ตนฝึกกลุ่มกล้ามเนื้อใดไปมากน้อยเพียงใด ด้วยความหนักระดับใด และเมื่อเทียบกับค่าอ้างอิงของเป้าหมายที่ตั้งไว้ ตัวเลขของตนอยู่ตรงไหน
- **ผู้ใช้เป้าหมาย:** ผู้ที่ใช้แอปออกกำลังกายอยู่แล้ว ฝึกด้วยน้ำหนักเป็นประจำ ออกแบบโปรแกรมเอง และต้องการบันทึกเพื่อติดตามผล
- **ไม่ใช่ผู้ใช้เป้าหมาย:** ผู้ที่ไม่บันทึกการฝึก, ผู้ที่ต้องการวินิจฉัยภาวะกล้ามเนื้อไม่สมมาตร, ผู้ที่ต้องการเครื่องมือป้องกันหรือฟื้นฟูการบาดเจ็บ

---

## 2. ระบบทำอะไร / ไม่ทำอะไร

| ทำ | ไม่ทำ |
|---|---|
| บันทึกเซสชัน เซต น้ำหนัก จำนวนครั้ง (คง draft ข้ามหน้าได้) | วินิจฉัยหรือประเมินสภาพร่างกาย |
| รับ 1RM รายท่า (เฉพาะท่า `external`, ไม่บังคับ) และช่วยประมาณด้วย Brzycki | อ้างว่าป้องกันการบาดเจ็บ |
| จัดแต่ละเซตเข้าโซนความหนัก เบา / ปานกลาง / หนัก / ไม่จัดโซน ตาม `load_type` | บอกว่ากล้ามเนื้อ "สมดุล" หรือ "เหมาะสม" |
| นับเซตเข้า 10 กลุ่มกล้ามเนื้อ (primary `1.0`, secondary `0.5`) ด้วย BigInt exact math | ตัดสินว่าการกระจายดีหรือไม่ดี ไม่มีสีแดง/เขียว ไม่มีการแจ้งเตือน |
| แสดง `setsPerWeek`, `daysPerWeek`, `zoneShare`, `delta` ของแต่ละกลุ่ม | แนะนำท่าให้ผู้ใช้ |
| แสดงค่าอ้างอิงของเป้าหมาย (Strength / Hypertrophy / สุขภาพทั่วไป) ข้างตัวเลขผู้ใช้ | ปรับค่าอ้างอิงตามอายุ เพศ น้ำหนักตัว หรือระดับประสบการณ์ |
| แสดงแผนที่กล้ามเนื้อ SVG, กราฟแนวโน้ม 12 สัปดาห์, ขั้นตอนวิธีทำ และส่งออก CSV | โหมดบาดเจ็บ/ฟื้นฟู, ACWR, Session RPE/ITL, วิเคราะห์ท่าทางด้วยกล้อง |

---

## 3. ฟีเจอร์ที่พัฒนาเสร็จแล้ว (v4 + Change Spec ล่าสุด)

- **Auth & Onboarding:** สมัคร/เข้าสู่ระบบผ่าน Supabase Auth, เลือกเป้าหมายการฝึก 3 แบบ (`strength` / `hypertrophy` / `general_health`) ตามหลัก Data Minimization (ไม่เก็บอายุ เพศ น้ำหนักตัว หรือส่วนสูง)
- **คลังท่าออกกำลังกาย (72 ท่าในระบบหลัก + ท่าสร้างเอง):**
  - ครอบคลุมครบ 10 กลุ่มหลัก (`chest`, `shoulders`, `biceps`, `triceps`, `back`, `abs`, `quads`, `hamstrings`, `glutes`, `calves`)
  - เก็บชื่อภาษาไทยในคอลัมน์ `description` รองรับการค้นหาทั้งภาษาอังกฤษและภาษาไทยในหน้า Exercises, Logger และ 1RM
  - แสดงขั้นตอนวิธีทำทีละขั้น (`instructions text[]`) ในหน้ารายละเอียดท่า (`/dashboard/exercises/[id]`)
  - รองรับประเภทน้ำหนัก `load_type` 3 แบบ (`external`, `bodyweight`, `unclassified`) ทั้งในคลังหลักและท่าที่ผู้ใช้สร้างเอง
- **Workout Logger (`/dashboard/log`):**
  - บันทึกเซสชันและเซต, แสดงน้ำหนักและจำนวนครั้งล่าสุดของท่านั้น
  - เพิ่มท่าจากหน้า Exercises เข้ามาทำต่อใน Logger เดิมได้โดยไม่รีเซ็ต (บันทึก draft อัตโนมัติใน `localStorage`)
  - พิมพ์น้ำหนักและจำนวนครั้งได้ลื่น ไม่ติดเลข 0 นำหน้า
  - แสดงป้ายโซนรายเซตและสรุปเซสชันหลังบันทึก
- **1RM Management (`/dashboard/one-rm`, หน้ารายละเอียดท่า และ Modal ใน Logger):**
  - รองรับเฉพาะท่า `load_type = 'external'` (ซ่อนอัตโนมัติสำหรับ `bodyweight`/`unclassified`)
  - เก็บประวัติ 1RM แยกตาม `effective_date` พร้อมตัวช่วยประมาณ Brzycki (1–10 ครั้ง) ที่ต้องยืนยันก่อนบันทึก และคำแนะนำก่อนกรอก
- **Dashboard (`/dashboard`):**
  - แสดงผล 10 กลุ่มกล้ามเนื้อตามลำดับคงที่ พร้อมแถบโซนสีกลาง, `setsPerWeek`, `daysPerWeek`, `zoneShare`, `delta` (หน้าต่าง 7 / 28 / 56 วัน)
  - แผงค่าอ้างอิงตามเป้าหมายพร้อมหมายเหตุการตีความแบบเป็นกลาง
  - แผนที่กล้ามเนื้อ SVG ระบายสีเทียบกลุ่มสูงสุดของผู้ใช้เอง
- **History & CSV Export (`/dashboard/history`):**
  - กราฟแนวโน้มเซตรายสัปดาห์ย้อนหลัง 12 สัปดาห์ปฏิทิน
  - รายการเซสชันจัดกลุ่มตามท่าออกกำลังกายก่อนแล้วเรียงตามเลขเซต พร้อมปุ่มลบเซสชัน
  - ส่งออก CSV (UTF-8 with BOM) 5 คอลัมน์ข้อมูลดิบ (`date, exercise, set_number, weight_kg, reps`)

---

## 4. Technology Stack & Architecture

| ส่วน | เทคโนโลยี |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript (Strict), Tailwind CSS 4 |
| Backend & DB | Supabase (PostgreSQL, Auth, Row Level Security) |
| Validation | React Hook Form + Zod |
| Charts & Visuals | Recharts, Custom SVG Muscle Map, Lucide React |
| Testing | Vitest (`26/26` unit tests) |
| Deployment | Vercel + Supabase Cloud |

```text
Browser (Client Components)
  → Next.js Middleware (Auth Session Guard)
  → Server Components & Server Actions (Zod Validation)
  → Volume Distribution Engine (Pure Functions, BigInt Exact Math)
  → Supabase (PostgreSQL + Auth + RLS)
```

---

## 5. การติดตั้งและรันบนเครื่อง (Local Development)

### 5.1 ตั้งค่า Environment Variables

สร้างไฟล์ `.env.local` ที่ root ของโฟลเดอร์นี้ (`pulsetrack/.env.local`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

### 5.2 ติดตั้ง Dependencies และรันเซิร์ฟเวอร์

```bash
npm install
npm run dev
```

เปิดเบราว์เซอร์ที่ [http://localhost:3000](http://localhost:3000)

> หากพบปัญหา Turbopack/PostCSS ในบางสภาพแวดล้อมของ Next.js 16 สามารถรันด้วย Webpack ได้:
> ```bash
> npx next dev --webpack -p 3000
> npx next build --webpack
> ```

### 5.3 คำสั่งตรวจสอบคุณภาพโค้ดและทดสอบ

```bash
npx tsc --noEmit   # ตรวจสอบ TypeScript
npm test           # รัน Vitest unit tests (volumeEngine.test.ts — 26 tests)
npm run lint       # ตรวจสอบ ESLint
npm run build      # ทดสอบ production build
```

---

## 6. Database & Supabase Migrations

รันไฟล์ SQL ใน `supabase/` ผ่าน Supabase SQL Editor ตามลำดับ:

1. [`supabase/migration.sql`](supabase/migration.sql) — สคีมาพื้นฐานและคลังท่าเริ่มต้น
2. [`supabase/v4_migration.sql`](supabase/v4_migration.sql) — ตาราง `muscle_groups`, `muscle_group_members`, `exercise_one_rms`, เปลี่ยนเป้าหมาย `general_fitness → general_health` และแก้ไข RLS Policies
3. [`supabase/v5_load_type_and_catalog.sql`](supabase/v5_load_type_and_catalog.sql) — เพิ่มคอลัมน์ `exercises.load_type`, `exercises.instructions text[]`, เพิ่มท่าคลังหลัก 11 ท่า และเติมวิธีทำครบทุกท่า
4. [`supabase/v6_thai_descriptions.sql`](supabase/v6_thai_descriptions.sql) — ตั้งชื่อท่าภาษาไทยใน `exercises.description` สำหรับทุกท่าในคลังหลักเพื่อรองรับการค้นหาภาษาไทย

---

## 7. โครงสร้างโปรเจกต์

```text
pulsetrack/
├── src/
│   ├── app/
│   │   ├── login/                     # เข้าสู่ระบบ / สมัครสมาชิก
│   │   ├── onboarding/                # เลือกเป้าหมายการฝึกเริ่มต้น
│   │   └── dashboard/
│   │       ├── page.tsx               # Dashboard 10 กลุ่ม + SVG Map + Goal Reference
│   │       ├── exercises/             # คลังท่าออกกำลังกาย + [id] หน้ารายละเอียด & วิธีทำ
│   │       ├── log/                   # Workout Logger
│   │       ├── one-rm/                # จัดการ 1RM รายท่า + Brzycki Estimator
│   │       ├── history/               # กราฟ 12 สัปดาห์ + ประวัติเซสชัน + Export CSV
│   │       └── profile/               # ตั้งค่าเป้าหมายการฝึก
│   ├── components/                    # UI Components (DashboardView, WorkoutLogger, MuscleMapSvg, ฯลฯ)
│   └── lib/
│       ├── constants/distributionConfig.ts   # ค่าอ้างอิง 3 เป้าหมาย, ข้อความ Disclaimers, โทนสีเป็นกลาง
│       ├── services/
│       │   ├── volumeEngine.ts               # Pure BigInt Volume Distribution Engine
│       │   ├── volumeAdapter.ts              # Adapter ระหว่าง DB rows กับ Engine
│       │   └── __tests__/volumeEngine.test.ts # 26 Unit Tests
│       └── supabase/                         # Supabase Client, Server & Middleware
├── supabase/                          # SQL Migrations (v4–v6)
└── .agents/skills/                    # Workspace Agent Skills (tvdl-pulsetrack, tvdl-frontend-design)
```

---

## 8. Deploy บน Vercel

1. เชื่อมต่อ repository `NattananKhamsom/pulsetrack` เข้ากับ Vercel
2. เพิ่ม Environment Variables ใน Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. ตั้งค่า **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL:** `https://pulsetrack-blue.vercel.app`
   - **Redirect URLs:** `https://pulsetrack-blue.vercel.app/**` และ `http://localhost:3000/**`

---

## 9. Future Work (ไม่อยู่ใน MVP)

- Template workout (บันทึกโปรแกรมไว้เริ่มเซสชันซ้ำ)
- เป้าหมาย Endurance และ Power
- ตารางแปลงจำนวนครั้งเป็น %1RM แยกตามท่า (Nuzzo et al. 2024)
- ช่องความพยายามต่อเซต (RIR/RPE)
- มุมมอง 4 หรือ 6 บริเวณ (upper/lower × push/pull)
- Acute:Chronic Workload Ratio (ACWR)
- แก้ไขเซสชันย้อนหลังและฟีเจอร์ QOL เพิ่มเติม
