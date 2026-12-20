# TVDL Page-by-Page Design & Hierarchy Patterns

---

## 1. Dashboard (`/dashboard`) — Scannable Analytics Hierarchy

Organize strictly from **Context → Reference → 10-Group Breakdown → Spatial Map** so users interpret numbers accurately (supporting RQ2):

1. **Top Bar + Data-Size Strip (Always Visible):**
   - Title + 1-line scope disclaimer (`UI_DISCLAIMERS.measurementScope` + `bodyweightZoneNote`).
   - Compact pill strip: `ข้อมูล {windowDays} วัน · {sessionCount} เซสชัน · {totalSets} เซต` + optional `ไม่จัดโซน` / `ไม่เข้ากลุ่มใด` pills + date range.
2. **Goal Reference Panel (Calm Side-by-Side Comparison):**
   - Two equal neutral columns: **"ตัวเลขของคุณ"** on the left, **"ค่าอ้างอิงจากแนวทางทั่วไป"** + citation on the right.
   - Visually separate disclaimer bullets in a quiet inset footer (never hidden, never styled as an error).
3. **10 Muscle Groups Table/Bars (Fixed Order `1–10`):**
   - High data-ink ratio: avoid repeating long Thai labels (`เซต/สัปดาห์`, `วัน/สัปดาห์`) 10 times on desktop — prefer a crisp column header row on desktop (`กลุ่มกล้ามเนื้อ | แถบโซน | เซต/สัปดาห์ | วัน/สัปดาห์ | Δ`) and clean stacked compact cards on mobile!
   - Fixed right-aligned `tabular-nums` columns so the eye scans all 10 groups down a single vertical line in < 2 seconds.
   - Stacked bar height `10–12px`, rounded ends, segmented cleanly by `heavy → moderate → light → unclassified` with hover/title tooltips.
   - When `totalSets === 0` for a group: display `0.0` in muted text and omit `zoneShare` completely.
4. **SVG Muscle Map:**
   - Place relative scale legend (`0` → 4 indigo chips → `สูงสุด (X.X)`) directly beside the map title so users never mistake dark vs. bright purple for "bad vs. good".

---

## 2. Workout Logger (`/dashboard/log`) — One-Handed Gym Ergonomics

- **Thumb-First Mobile Layout:**
  - Keep weight input, reps input, and complete-set toggle comfortably spaced (`min-h-11` on mobile) with `type="text" inputMode="decimal" | "numeric"`, `onFocus` select-all, and leading-zero sanitization.
  - Keep the destructive **Remove Set (`×`)** icon clearly separated from the **Complete Set (`✓`)** button to prevent mis-taps mid-workout.
- **Load-Type Clarity:**
  - `external`: `"น้ำหนัก (กก.)"` + `"ตั้งค่า 1RM"` button + active 1RM readout.
  - `bodyweight`: `"น้ำหนักเพิ่ม (กก.) · 0 = น้ำหนักตัว"` + hide 1RM controls + `"ประมาณจากจำนวนครั้ง"` note.
  - `unclassified`: hide 1RM controls + neutral `"ไม่จัดโซน"` badge.
- **Active Draft Safety:**
  - Preserve active session state across navigation (`tvdl_active_workout_draft_${userId}`) and show a clear `"ล้างเซสชัน"` action in the header only when exercises are present.
- **Sticky / Accessible Finish Action:**
  - On mobile, ensure the `"จบและบันทึกเซสชัน (N เซต)"` button sits cleanly above the mobile bottom navigation bar (`pb-24` container clearance).

---

## 3. 1RM Manager (`/dashboard/one-rm`) & Exercise Detail (`/dashboard/exercises/[id]`)

- **Safety First:** Keep FR-21 pre-entry guidance prominent above the form on full-page `/dashboard/one-rm` (collapsible after reading).
- **Clear Estimate Distinction:** When Brzycki computes a preview, highlight the exact phrase **`1RM โดยประมาณ X.X กก. (ไม่ใช่ค่าที่ทดสอบจริง)`** with a distinct **"ยืนยันบันทึกค่าประมาณ"** button so users never confuse an estimate with a tested 1RM.
- **Exercise Cards (`/dashboard/exercises`):**
  - Uniform compact card structure: Group chips + `load_type` chip (when non-`external`) → English `name` → Thai `description` subtitle → equipment + video indicator → P/S muscle chips → footer actions (`+ เพิ่มลงเซสชัน` / `รายละเอียด & 1RM`).
  - Keep step-by-step `instructions` strictly inside `/dashboard/exercises/[id]` as numbered steps (`1`, `2`, `3`...) — never clutter library grid cards with long multi-line paragraphs.

---

## 4. History (`/dashboard/history`) & Navigation

- **Weekly Trend Chart (12 Calendar Weeks):**
  - Single-series indigo bar chart (`#6366F1`), Y-axis `tabular-nums`, crisp gridlines, blank (`null`) bars before `firstSessionDate`.
- **Session List:**
  - Collapsed row shows date (`tabular-nums`), `{N} ท่า · {M} เซต`, and concise exercise summary `Bench Press (3), Barbell Row (3)`.
  - Expanded view groups sets **by exercise first** (exercise header + set count badge), then lists `เซต 1, 2, 3...` neatly underneath with right-aligned zone pill.
- **Mobile Bottom Nav Clearance:**
  - All `/dashboard/**` pages must keep sufficient bottom padding (`pb-20 md:pb-8`) so content and primary buttons are never obscured by the fixed mobile bottom nav.
