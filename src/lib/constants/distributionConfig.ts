/**
 * Single Source of Truth for Volume Distribution Constants & Reference Guidelines
 *
 * Source: CALCULATION_LOGIC.md (v4)
 * All zone thresholds, rep cutoffs, muscle group definitions, and goal references
 * live exclusively in this file so code stays aligned with documentation.
 */

export type MuscleGroupKey =
  | 'chest'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'back'
  | 'abs'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves';

export type IntensityZone = 'heavy' | 'moderate' | 'light' | 'unclassified';

export type ExerciseLoadType = 'external' | 'bodyweight' | 'unclassified';

export type TrainingGoalV4 = 'strength' | 'hypertrophy' | 'general_health';

export interface MuscleGroupDefinition {
  group_key: MuscleGroupKey;
  label_th: string;
  label_en: string;
  sort_order: number;
}

/**
 * 10 primary muscle groups in fixed display order (DATABASE_SCHEMA.md & CALCULATION_LOGIC.md Section 1)
 * Never re-sort dashboard rows by value (FR-28).
 */
export const MUSCLE_GROUPS_ORDER: readonly MuscleGroupDefinition[] = [
  { group_key: 'chest', label_th: 'อก', label_en: 'Chest', sort_order: 1 },
  { group_key: 'shoulders', label_th: 'ไหล่', label_en: 'Shoulders', sort_order: 2 },
  { group_key: 'biceps', label_th: 'ไบเซปส์', label_en: 'Biceps', sort_order: 3 },
  { group_key: 'triceps', label_th: 'ไตรเซปส์', label_en: 'Triceps', sort_order: 4 },
  { group_key: 'back', label_th: 'หลัง', label_en: 'Back', sort_order: 5 },
  { group_key: 'abs', label_th: 'หน้าท้อง', label_en: 'Abs', sort_order: 6 },
  { group_key: 'quads', label_th: 'หน้าขา', label_en: 'Quads', sort_order: 7 },
  { group_key: 'hamstrings', label_th: 'หลังขา', label_en: 'Hamstrings', sort_order: 8 },
  { group_key: 'glutes', label_th: 'ก้น', label_en: 'Glutes', sort_order: 9 },
  { group_key: 'calves', label_th: 'น่อง', label_en: 'Calves', sort_order: 10 },
] as const;

/**
 * Preliminary default 17 muscles -> 10 muscle groups mapping (DATABASE_SCHEMA.md, OI-1).
 * hip_flexor is intentionally unmapped (null) pending physiotherapist review.
 * At runtime, DB rows from muscle_group_members override this map when present.
 */
export const DEFAULT_MUSCLE_TO_GROUP: Readonly<Record<string, MuscleGroupKey | null>> = {
  chest: 'chest',
  shoulder_front: 'shoulders',
  rear_delt: 'shoulders',
  bicep: 'biceps',
  tricep: 'triceps',
  lat: 'back',
  trap_mid: 'back',
  rhomboid: 'back',
  trap_upper: 'back',
  lower_back: 'back',
  abs: 'abs',
  obliques: 'abs',
  quad: 'quads',
  hamstring: 'hamstrings',
  glute: 'glutes',
  calf: 'calves',
  hip_flexor: null,
};

/**
 * Intensity zone thresholds (CALCULATION_LOGIC.md Section 2)
 */
export const ZONE_CONFIG = {
  pct1RM: {
    heavyMin: 80, // %1RM >= 80
    moderateMin: 70, // 70 <= %1RM < 80
    source:
      'เอกสารนักกายภาพ ตารางที่ 5 (Hoeger & Hoeger, 2011), สมการ Brzycki (1993), ACSM 2026 (Currier et al.)',
  },
  repsFallback: {
    heavyMax: 8, // 1–8 reps
    moderateMin: 9, // 9–11 reps
    moderateMax: 11,
    lightMin: 12, // >= 12 reps
    source:
      'เอกสารนักกายภาพ ตารางที่ 4 (Ratamess, ACSM 2012); การแก้จุดซ้อนที่ 8 และ 12 ครั้งเป็น [design] (OI-2)',
  },
  brzycki: {
    minReps: 1,
    maxReps: 10,
    // Exact scaled integer constants: 1.0278 - 0.0278 * reps = (10278 - 278 * reps) / 10000
    baseScaled: 10278,
    slopeScaled: 278,
    scale: 10000,
    source: 'Brzycki (1993) ผ่านเอกสารนักกายภาพ (r = 0.99 ที่ 7–10RM ในผู้อายุ 18–32 ปี)',
  },
  tieBreakOrder: ['heavy', 'moderate', 'light', 'unclassified'] as readonly IntensityZone[],
} as const;

/**
 * Group contribution weights (CALCULATION_LOGIC.md Section 3)
 * Stored internally as half-sets (integers) to avoid floating-point drift.
 */
export const CONTRIBUTION_CONFIG = {
  primaryHalfSets: 2, // 1.0 set
  secondaryHalfSets: 1, // 0.5 set
  dayThresholdHalfSets: 2, // >= 1.0 contribution in a calendar day counts as a training day [design]
  source: 'Pelland et al. (direct 1.0 / indirect 0.5); การนับระดับกลุ่มและเกณฑ์วันเป็น [design]',
} as const;

/**
 * Rolling window configuration (CALCULATION_LOGIC.md Section 4.1)
 */
export const WINDOW_CONFIG = {
  minDays: 7,
  maxDays: 28,
  trendWeeks: 12,
  source: '[design] หน้าต่าง 7–28 วันตามระยะเวลาที่เริ่มบันทึก แสดงผลเสมอพร้อมป้ายขนาดข้อมูล',
} as const;

/**
 * Goal reference guidelines (CALCULATION_LOGIC.md Section 5)
 * Strictly non-judgmental: reference values and citations only.
 */
export interface GoalReferenceDefinition {
  goal: TrainingGoalV4;
  labelTh: string;
  labelEn: string;
  shortDescTh: string;
  referenceSummaryTh: string;
  source: string;
  referenceValues: {
    heavyPct1RMMin?: number;
    sessionsPerWeekMin?: number;
    setsPerGroupPerWeekMin?: number;
    daysPerWeekMin?: number;
    allMajorGroups?: boolean;
  };
}

export const GOAL_REFERENCES: Readonly<Record<TrainingGoalV4, GoalReferenceDefinition>> = {
  strength: {
    goal: 'strength',
    labelTh: 'ความแข็งแรง (Strength)',
    labelEn: 'Strength',
    shortDescTh: 'เน้นการยกน้ำหนักสูงในช่วงความหนักระดับหนัก (≥ 80% 1RM หรือ 1–8 ครั้ง)',
    referenceSummaryTh: 'โหลด ≥ 80% 1RM และ ≥ 2 เซสชันต่อสัปดาห์',
    source:
      'ACSM 2026 (Currier et al.); เอกสารนักกายภาพ ตารางที่ 4 (หนัก 1–8 ครั้งเพื่อความแข็งแรง)',
    referenceValues: {
      heavyPct1RMMin: 80,
      sessionsPerWeekMin: 2,
    },
  },
  hypertrophy: {
    goal: 'hypertrophy',
    labelTh: 'เพิ่มขนาดกล้ามเนื้อ (Hypertrophy)',
    labelEn: 'Hypertrophy',
    shortDescTh: 'ติดตามจำนวนเซตต่อกลุ่มกล้ามเนื้อต่อสัปดาห์เทียบกับแนวทางทั่วไป',
    referenceSummaryTh: '≥ 10 เซตต่อกลุ่มกล้ามเนื้อต่อสัปดาห์',
    source: 'ACSM 2026 (Currier et al.); Schoenfeld et al. 2017 (dose-response)',
    referenceValues: {
      setsPerGroupPerWeekMin: 10,
    },
  },
  general_health: {
    goal: 'general_health',
    labelTh: 'สุขภาพทั่วไป (General Health)',
    labelEn: 'General Health',
    shortDescTh: 'ติดตามจำนวนวันต่อสัปดาห์ที่ฝึกและความครอบคลุมของกล้ามเนื้อมัดใหญ่ 10 กลุ่ม',
    referenceSummaryTh: '≥ 2 วันต่อสัปดาห์ และฝึกกล้ามเนื้อมัดใหญ่ทุกกลุ่ม',
    source: 'WHO 2020 (Bull et al.); เอกสารนักกายภาพ ข้อ 1 และข้อ 6.4 ข้อ 14–15',
    referenceValues: {
      daysPerWeekMin: 2,
      allMajorGroups: true,
    },
  },
};

/**
 * Standard disclaimer notes required on UI surfaces (CALCULATION_LOGIC.md Section 5 & NFR-08)
 * Note: wording pending physiotherapist review (OI-10).
 */
export const UI_DISCLAIMERS = {
  measurementScope:
    'ระบบวัดเฉพาะปริมาณการฝึกที่บันทึกไว้ ไม่ได้วัดสภาพ ความแข็งแรง หรือความสมดุลของกล้ามเนื้อ',
  goalReferenceNotes: [
    'ค่าอ้างอิงมาจากแนวทางสำหรับประชากรทั่วไป ไม่ได้ออกแบบเพื่อเปรียบเทียบ log รายบุคคล',
    'ค่า ≥ 10 เซตเป็นผลของงานวัดการเพิ่มขนาดกล้ามเนื้อ และสมมติเซตทำด้วยความพยายามเพียงพอ ซึ่งแอปไม่ได้บันทึก',
    'การอยู่เหนือหรือใต้ค่าอ้างอิงไม่ได้ตีความตัวโปรแกรมดีหรือไม่ และ ACSM 2026 ระบุว่าการปรับโปรแกรมให้เหมาะกับบุคคลสำคัญกว่าการทำตามเกณฑ์ตายตัว',
  ],
  oneRmGuidance: [
    'ไม่จำเป็นต้องทดสอบยก 1RM จริง โดยเฉพาะผู้เริ่มฝึก เพราะมีความเสี่ยงต่อการบาดเจ็บหากไม่มีผู้ดูแล',
    'หากไม่มีค่า 1RM ระบบจะจัดโซนจากจำนวนครั้งโดยอัตโนมัติ (1–8 หนัก, 9–11 ปานกลาง, ≥ 12 เบา)',
    'สามารถใช้ตัวช่วยประมาณ 1RM จากเซตหนักที่ทำได้ 1–10 ครั้งใกล้ล้มด้วยท่าที่ถูกต้อง (สมการ Brzycki) ค่าที่ได้เป็นเพียง "ค่าประมาณ" และอาจเปลี่ยนตามการฝึก',
    'การบันทึกค่า 1RM ใหม่จะไม่คำนวณเซตเก่าย้อนหลังใหม่ เซตในอดีตจะใช้ค่า 1RM ที่มีผล ณ วันที่ฝึกนั้นเสมอ',
  ],
  muscleMapScaleNote:
    'เฉดสีเทียบกับกลุ่มที่มีเซตต่อสัปดาห์สูงสุดของคุณเองในช่วงเวลานี้ (ไม่ใช่เกณฑ์ตัดสินว่าดีหรือไม่ดี) และแผนที่นี้เป็นภาพแผนผังเพื่อประกอบการอ่านข้อมูล',
  bodyweightZoneNote:
    'ท่าน้ำหนักตัวจัดโซนจากจำนวนครั้ง (ประมาณ) และไม่ใช้ค่า 1RM',
} as const;

export const LOAD_TYPE_DISPLAY: Readonly<
  Record<
    ExerciseLoadType,
    { labelTh: string; shortLabelTh: string; descTh: string; badgeClass: string }
  >
> = {
  external: {
    labelTh: 'น้ำหนักภายนอก (External)',
    shortLabelTh: 'น้ำหนักภายนอก',
    descTh: 'จัดโซนจาก %1RM (ถ้ามี) หรือจำนวนครั้ง · น้ำหนัก 0 = ไม่จัดโซน',
    badgeClass: 'bg-[#1C1C21] text-[#C4C4CC] border-[#2C2C34]',
  },
  bodyweight: {
    labelTh: 'น้ำหนักตัว (Bodyweight)',
    shortLabelTh: 'น้ำหนักตัว',
    descTh: 'กรอกน้ำหนักเพิ่มได้ (0 = น้ำหนักตัว) · จัดโซนจากจำนวนครั้งเสมอ ไม่ใช้ 1RM',
    badgeClass: 'bg-sky-500/10 text-sky-300 border-sky-400/30',
  },
  unclassified: {
    labelTh: 'ไม่จัดโซน (Unclassified)',
    shortLabelTh: 'ไม่จัดโซน',
    descTh: 'ท่าคาร์ดิโอ/แกนกลางที่จำนวนครั้งไม่สื่อความหนัก · นับเซตเข้ากลุ่มแต่ไม่จัดโซน',
    badgeClass: 'bg-zinc-600/20 text-zinc-300 border-zinc-500/30',
  },
};

export function normalizeLoadType(loadType?: string | null): ExerciseLoadType {
  if (loadType === 'bodyweight') return 'bodyweight';
  if (loadType === 'unclassified') return 'unclassified';
  return 'external';
}

/**
 * Neutral, non-judgmental palette for intensity zones (FR-28, FR-31, NFR-08)
 * Explicitly avoids red/green pass/fail semantics.
 */
export const ZONE_DISPLAY: Readonly<
  Record<
    IntensityZone,
    { labelTh: string; labelEn: string; color: string; bgClass: string; textClass: string }
  >
> = {
  heavy: {
    labelTh: 'หนัก',
    labelEn: 'Heavy',
    color: '#6366F1', // Indigo
    bgClass: 'bg-indigo-500/15 border-indigo-400/30',
    textClass: 'text-indigo-300',
  },
  moderate: {
    labelTh: 'ปานกลาง',
    labelEn: 'Moderate',
    color: '#38BDF8', // Sky
    bgClass: 'bg-sky-500/15 border-sky-400/30',
    textClass: 'text-sky-300',
  },
  light: {
    labelTh: 'เบา',
    labelEn: 'Light',
    color: '#94A3B8', // Slate
    bgClass: 'bg-slate-400/15 border-slate-400/30',
    textClass: 'text-slate-300',
  },
  unclassified: {
    labelTh: 'ไม่จัดโซน',
    labelEn: 'Unclassified',
    color: '#52525B', // Zinc
    bgClass: 'bg-zinc-600/20 border-zinc-500/30',
    textClass: 'text-zinc-400',
  },
};

export function normalizeTrainingGoal(goal?: string | null): TrainingGoalV4 {
  if (goal === 'strength') return 'strength';
  if (goal === 'hypertrophy') return 'hypertrophy';
  if (goal === 'general_health' || goal === 'general_fitness') return 'general_health';
  return 'hypertrophy';
}
