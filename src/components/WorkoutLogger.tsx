'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Check,
  CheckCircle2,
  Dumbbell,
  Loader2,
  Plus,
  Search,
  Trash2,
  Weight,
  X,
  AlertCircle,
} from 'lucide-react';
import type {
  ExerciseOneRm,
  ExerciseWithMuscles,
  WorkoutSessionWithSets,
} from '@/lib/types/database';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  LOAD_TYPE_DISPLAY,
  MUSCLE_GROUPS_ORDER,
  UI_DISCLAIMERS,
  ZONE_DISPLAY,
  normalizeLoadType,
  type IntensityZone,
  type MuscleGroupDefinition,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';
import {
  classifyZone,
  computeSessionSummary,
  formatLocalIsoDate,
  getEffectiveOneRm,
  getZoneClassificationMethod,
  type SessionSummaryResult,
} from '@/lib/services/volumeEngine';
import { toEngineExercises, toEngineOneRms } from '@/lib/services/volumeAdapter';
import { saveWorkoutSession } from '@/app/actions/workout';
import { CustomExerciseModal } from './CustomExerciseModal';
import { OneRmManager } from './OneRmManager';

interface WorkoutLoggerProps {
  pastSessions: WorkoutSessionWithSets[];
  exercises: ExerciseWithMuscles[];
  initialOneRms: ExerciseOneRm[];
  initialExerciseId?: string;
  userId: string;
  muscleToGroup?: Record<string, MuscleGroupKey | null>;
  groupDefinitions?: MuscleGroupDefinition[];
}

interface DraftSet {
  id: string;
  exerciseId: string;
  reps: string;
  weight: string;
  completed: boolean;
}

interface WorkoutDraft {
  sessionDate: string;
  selectedExerciseIds: string[];
  sets: DraftSet[];
}

const getWorkoutDraftKey = (userId: string) => `tvdl_active_workout_draft_${userId}`;

function sanitizeWeightInput(raw: string): string {
  // Keep digits and at most one decimal point
  let cleaned = raw.replace(/[^\d.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx !== -1) {
    cleaned = cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
  }
  if (cleaned === '') return '';
  if (cleaned.startsWith('.')) {
    cleaned = `0${cleaned}`;
  }
  // Remove leading zeros before another digit (e.g. "030" -> "30", keep "0" and "0.5")
  return cleaned.replace(/^0+(\d)/, '$1');
}

function sanitizeRepsInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits === '') return '';
  // Remove all leading zeros so reps can never be "012" or stuck at "0"
  return digits.replace(/^0+/, '');
}

const ZONES: IntensityZone[] = ['heavy', 'moderate', 'light', 'unclassified'];

export const WorkoutLogger: React.FC<WorkoutLoggerProps> = ({
  pastSessions,
  exercises: initialExercises,
  initialOneRms,
  initialExerciseId,
  userId,
  muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
  groupDefinitions = [...MUSCLE_GROUPS_ORDER],
}) => {
  const [exercises, setExercises] = useState<ExerciseWithMuscles[]>(initialExercises);
  const [oneRms, setOneRms] = useState<ExerciseOneRm[]>(initialOneRms);
  const [sessionDate, setSessionDate] = useState(() => formatLocalIsoDate());

  const [selectedExerciseIds, setSelectedExerciseIds] = useState<string[]>([]);

  // Lookup most recent logged set (weight & reps) per exercise (FR-16)
  const lastLoggedByExercise = useMemo(() => {
    const map = new Map<string, { weight: number; reps: number; date: string }>();
    const sorted = [...pastSessions].sort((a, b) =>
      a.session_date < b.session_date ? 1 : -1
    );
    for (const s of sorted) {
      for (const ws of s.workout_sets ?? []) {
        if (!map.has(ws.exercise_id)) {
          map.set(ws.exercise_id, {
            weight: Number(ws.weight),
            reps: ws.reps,
            date: s.session_date,
          });
        }
      }
    }
    return map;
  }, [pastSessions]);

  const [sets, setSets] = useState<DraftSet[]>([]);
  const [pickerOpen, setPickerOpen] = useState(true);
  const [draftReady, setDraftReady] = useState(false);
  const consumedInitialRef = useRef(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [oneRmModalExerciseId, setOneRmModalExerciseId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedSummary, setSavedSummary] = useState<SessionSummaryResult | null>(null);

  const exerciseMap = useMemo(() => {
    const map = new Map<string, ExerciseWithMuscles>();
    for (const ex of exercises) map.set(ex.id, ex);
    return map;
  }, [exercises]);

  const engineOneRms = useMemo(() => toEngineOneRms(oneRms), [oneRms]);

  // Restore active workout draft from localStorage & append initialExerciseId if navigated from Exercise Library
  useEffect(() => {
    if (consumedInitialRef.current) return;
    consumedInitialRef.current = true;

    let restoredDate = formatLocalIsoDate();
    let restoredIds: string[] = [];
    let restoredSets: DraftSet[] = [];

    try {
      const raw = localStorage.getItem(getWorkoutDraftKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WorkoutDraft>;
        if (typeof parsed.sessionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.sessionDate)) {
          restoredDate = parsed.sessionDate;
        }
        if (Array.isArray(parsed.selectedExerciseIds)) {
          restoredIds = parsed.selectedExerciseIds.filter(
            (id): id is string => typeof id === 'string' && exerciseMap.has(id)
          );
        }
        if (Array.isArray(parsed.sets)) {
          restoredSets = parsed.sets
            .filter((s) => s && typeof s.exerciseId === 'string' && exerciseMap.has(s.exerciseId))
            .map((s, idx) => ({
              id: typeof s.id === 'string' ? s.id : `set-restored-${idx}`,
              exerciseId: s.exerciseId,
              reps: sanitizeRepsInput(String(s.reps ?? '')),
              weight: sanitizeWeightInput(String(s.weight ?? '0')),
              completed: Boolean(s.completed),
            }));
        }
      }
    } catch {
      // Ignore malformed draft
    }

    if (initialExerciseId && exerciseMap.has(initialExerciseId)) {
      if (!restoredIds.includes(initialExerciseId)) {
        restoredIds = [...restoredIds, initialExerciseId];
        const last = lastLoggedByExercise.get(initialExerciseId);
        restoredSets = [
          ...restoredSets,
          {
            id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            exerciseId: initialExerciseId,
            reps: String(last?.reps ?? 10),
            weight: String(last?.weight ?? 0),
            completed: true,
          },
        ];
      }
      // Remove ?exerciseId=... from URL so refreshing won't re-add it
      if (typeof window !== 'undefined' && window.location.search.includes('exerciseId=')) {
        window.history.replaceState(null, '', '/dashboard/log');
      }
    }

    setSessionDate(restoredDate);
    setSelectedExerciseIds(restoredIds);
    setSets(restoredSets);
    setPickerOpen(restoredIds.length === 0);
    setDraftReady(true);
  }, [userId, initialExerciseId, exerciseMap, lastLoggedByExercise]);

  // Persist active workout draft so navigating to Exercises and returning preserves progress
  useEffect(() => {
    if (!draftReady || savedSummary) return;
    try {
      const key = getWorkoutDraftKey(userId);
      if (selectedExerciseIds.length === 0 && sets.length === 0) {
        localStorage.removeItem(key);
      } else {
        const draft: WorkoutDraft = {
          sessionDate,
          selectedExerciseIds,
          sets,
        };
        localStorage.setItem(key, JSON.stringify(draft));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [draftReady, savedSummary, userId, sessionDate, selectedExerciseIds, sets]);

  const filteredPickerExercises = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return exercises;
    return exercises.filter(
      (ex) =>
        ex.name.toLowerCase().includes(q) ||
        (ex.description || '').toLowerCase().includes(q) ||
        (ex.equipment || '').toLowerCase().includes(q)
    );
  }, [exercises, pickerQuery]);

  const handleAddExercise = (exerciseId: string) => {
    if (!selectedExerciseIds.includes(exerciseId)) {
      setSelectedExerciseIds((prev) => [...prev, exerciseId]);
    }
    const last = lastLoggedByExercise.get(exerciseId);
    setSets((prev) => [
      ...prev,
      {
        id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        exerciseId,
        reps: String(last?.reps ?? 10),
        weight: String(last?.weight ?? 0),
        completed: true,
      },
    ]);
    setPickerOpen(false);
    setPickerQuery('');
  };

  const handleAddSetRow = (exerciseId: string) => {
    const existingForEx = sets.filter((s) => s.exerciseId === exerciseId);
    const prevSet = existingForEx[existingForEx.length - 1];
    const last = lastLoggedByExercise.get(exerciseId);
    setSets((prev) => [
      ...prev,
      {
        id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        exerciseId,
        reps: prevSet?.reps || String(last?.reps ?? 10),
        weight: prevSet?.weight || String(last?.weight ?? 0),
        completed: true,
      },
    ]);
  };

  const handleUpdateSet = (
    id: string,
    field: 'reps' | 'weight' | 'completed',
    value: string | boolean
  ) => {
    setSets((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleClearDraft = () => {
    if (!window.confirm('ต้องการล้างรายการท่าและเซตที่ค้างอยู่ในเซสชันนี้ทั้งหมดใช่หรือไม่?')) {
      return;
    }
    setSelectedExerciseIds([]);
    setSets([]);
    setSessionDate(formatLocalIsoDate());
    setPickerOpen(true);
    setError(null);
    try {
      localStorage.removeItem(getWorkoutDraftKey(userId));
    } catch {
      // ignore
    }
  };

  const handleRemoveSet = (id: string) => {
    setSets((prev) => prev.filter((s) => s.id !== id));
  };

  const handleRemoveExercise = (exerciseId: string) => {
    setSelectedExerciseIds((prev) => prev.filter((id) => id !== exerciseId));
    setSets((prev) => prev.filter((s) => s.exerciseId !== exerciseId));
  };

  const completedSets = useMemo(() => sets.filter((s) => s.completed), [sets]);

  const handleFinishSession = async () => {
    setError(null);

    if (completedSets.length === 0) {
      setError('กรุณาทำเครื่องหมายเซตที่ทำเสร็จอย่างน้อย 1 เซตก่อนบันทึก');
      return;
    }

    const payloadSets: { exerciseId: string; setNumber: number; reps: number; weight: number }[] = [];
    const perExerciseCounter = new Map<string, number>();

    for (const s of completedSets) {
      const parsedReps = s.reps === '' ? NaN : parseInt(s.reps, 10);
      const parsedWeight = s.weight === '' || s.weight === '.' ? 0 : parseFloat(s.weight);

      if (!Number.isInteger(parsedReps) || parsedReps <= 0) {
        setError('จำนวนครั้ง (Reps) ของทุกเซตที่ทำเสร็จต้องเป็นจำนวนเต็มมากกว่า 0');
        return;
      }
      if (!Number.isFinite(parsedWeight) || parsedWeight < 0) {
        setError('น้ำหนัก (กก.) ต้องมากกว่าหรือเท่ากับ 0 (0 = น้ำหนักตัว)');
        return;
      }
      const nextNum = (perExerciseCounter.get(s.exerciseId) ?? 0) + 1;
      perExerciseCounter.set(s.exerciseId, nextNum);
      payloadSets.push({
        exerciseId: s.exerciseId,
        setNumber: nextNum,
        reps: parsedReps,
        weight: parsedWeight,
      });
    }

    setSaving(true);
    try {
      await saveWorkoutSession(payloadSets, sessionDate);

      try {
        localStorage.removeItem(getWorkoutDraftKey(userId));
      } catch {
        // ignore
      }

      const summary = computeSessionSummary({
        session: {
          sessionDate,
          sets: payloadSets.map((ps) => ({
            exerciseId: ps.exerciseId,
            reps: ps.reps,
            weight: ps.weight,
          })),
        },
        exercises: toEngineExercises(exercises),
        oneRmRecords: engineOneRms,
        muscleToGroup,
        groupDefinitions,
      });

      setSavedSummary(summary);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกเซสชันได้');
    } finally {
      setSaving(false);
    }
  };

  // Post-Session Summary View (FR-30 — neutral summary only)
  if (savedSummary) {
    const activeGroups = savedSummary.groupContributions.filter((g) => g.sets > 0);
    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-8">
        <div className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-[#242428] pb-4">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">สรุปหลังจบเซสชัน</h1>
              <p className="text-xs text-[#A1A1AA] font-mono mt-0.5">
                วันที่ {savedSummary.sessionDate} · บันทึกแล้ว {savedSummary.totalSets} เซต
                {savedSummary.unclassifiedSets > 0 &&
                  ` · ไม่จัดโซน ${savedSummary.unclassifiedSets} เซต`}
                {savedSummary.unmappedSets > 0 &&
                  ` · ไม่เข้ากลุ่มใด ${savedSummary.unmappedSets} เซต`}
              </p>
            </div>
          </div>

          {/* Session Zone Share */}
          {savedSummary.zoneShare && (
            <div className="space-y-2">
              <h2 className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
                สัดส่วนโซนความหนักในเซสชันนี้
              </h2>
              <div className="w-full h-3.5 rounded-full bg-[#1C1C21] overflow-hidden flex">
                {ZONES.map((z) => {
                  const pct = savedSummary.zoneShare![z];
                  if (pct === 0) return null;
                  return (
                    <div
                      key={z}
                      style={{ width: `${pct}%`, backgroundColor: ZONE_DISPLAY[z].color }}
                      title={`${ZONE_DISPLAY[z].labelTh}: ${pct}%`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {ZONES.map((z) => {
                  const count = savedSummary.zoneCounts[z];
                  const pct = savedSummary.zoneShare![z];
                  if (count === 0) return null;
                  return (
                    <span
                      key={z}
                      className={`text-xs font-mono px-2.5 py-1 rounded-lg border ${ZONE_DISPLAY[z].bgClass} ${ZONE_DISPLAY[z].textClass}`}
                    >
                      {ZONE_DISPLAY[z].labelTh}: {count} เซต ({pct}%)
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Per-Group Contribution */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
              ปริมาณที่เซสชันนี้ให้กับแต่ละกลุ่มกล้ามเนื้อ
            </h2>
            {activeGroups.length === 0 ? (
              <p className="text-xs text-[#71717A]">ไม่มีเซตที่เข้า 10 กลุ่มกล้ามเนื้อหลัก</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeGroups.map((g) => (
                  <div
                    key={g.groupKey}
                    className="p-3 rounded-xl bg-[#101012] border border-[#242428] flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{g.labelTh}</p>
                      <p className="text-[11px] text-[#71717A]">{g.labelEn}</p>
                    </div>
                    <span className="text-base font-mono font-bold text-indigo-300">
                      +{g.sets.toFixed(1)} เซต
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#8E8E93] pt-2 border-t border-[#222226]">
            {UI_DISCLAIMERS.measurementScope} · {UI_DISCLAIMERS.bodyweightZoneNote}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
            >
              ดู Dashboard 10 กลุ่ม
            </Link>
            <Link
              href="/dashboard/history"
              className="px-4 py-2.5 rounded-xl bg-[#1A1A1E] border border-[#2A2A2E] text-xs font-medium text-[#D4D4D8] hover:text-white transition-colors"
            >
              ดูประวัติการฝึก
            </Link>
            <button
              type="button"
              onClick={() => {
                setSavedSummary(null);
                setSelectedExerciseIds([]);
                setSets([]);
                setPickerOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#1A1A1E] border border-[#2A2A2E] text-xs font-medium text-[#D4D4D8] hover:text-white transition-colors ml-auto"
            >
              บันทึกเซสชันใหม่
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Dumbbell className="w-6 h-6 text-indigo-400" />
            บันทึกการฝึก (Workout Logger)
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-1">
            ระบบบันทึกเฉพาะเซตที่ทำเครื่องหมายว่าทำเสร็จแล้ว · น้ำหนัก 0 กก. = ท่าน้ำหนักตัว
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#141414] border border-[#2A2A2A]">
            <Calendar className="w-4 h-4 text-indigo-400" />
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="bg-transparent text-xs font-mono text-white focus:outline-none"
            />
          </div>
          <span className="px-3 py-2 rounded-xl bg-[#141414] border border-[#2A2A2A] text-xs font-mono text-[#D4D4D8]">
            {completedSets.length} เซตเสร็จ
          </span>
          {selectedExerciseIds.length > 0 && (
            <button
              type="button"
              onClick={handleClearDraft}
              className="px-3 py-2 rounded-xl bg-[#141414] hover:bg-[#1E1E24] border border-[#2A2A2A] text-xs text-[#A1A1AA] hover:text-white transition-colors"
              title="ล้างเซสชันที่ค้างไว้"
            >
              ล้างเซสชัน
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Selected Exercises & Sets */}
      <div className="space-y-4">
        {selectedExerciseIds.map((exId) => {
          const ex = exerciseMap.get(exId);
          if (!ex) return null;

          const exSets = sets.filter((s) => s.exerciseId === exId);
          const lastLogged = lastLoggedByExercise.get(exId);
          const loadType = normalizeLoadType(ex.load_type);
          const effective1Rm =
            loadType === 'external'
              ? getEffectiveOneRm(engineOneRms, exId, sessionDate)
              : null;

          return (
            <div
              key={exId}
              className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#242428] pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-white">{ex.name}</h2>
                    {loadType !== 'external' && (
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${LOAD_TYPE_DISPLAY[loadType].badgeClass}`}
                      >
                        {LOAD_TYPE_DISPLAY[loadType].shortLabelTh}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8E8E93] mt-0.5">
                    {lastLogged ? (
                      <span className="font-mono text-[#A1A1AA]">
                        ครั้งล่าสุด ({lastLogged.date}): {lastLogged.weight} กก. × {lastLogged.reps} ครั้ง
                      </span>
                    ) : (
                      <span>ยังไม่เคยบันทึกท่านี้</span>
                    )}
                    {loadType === 'external' ? (
                      <span className="font-mono text-indigo-300">
                        {effective1Rm
                          ? `1RM ที่มีผล: ${Number(effective1Rm.oneRmKg).toFixed(1)} กก.`
                          : 'ไม่มี 1RM (ประมาณจากจำนวนครั้ง)'}
                      </span>
                    ) : loadType === 'bodyweight' ? (
                      <span className="font-mono text-sky-300">
                        จัดโซนจากจำนวนครั้ง (ประมาณ)
                      </span>
                    ) : (
                      <span className="font-mono text-zinc-400">
                        ไม่จัดโซน (นับเซตเข้ากลุ่มตามปกติ)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  {loadType === 'external' && (
                    <button
                      type="button"
                      onClick={() => setOneRmModalExerciseId(exId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1B1B22] border border-[#2C2C35] text-xs text-sky-300 hover:text-sky-200 transition-colors"
                    >
                      <Weight className="w-3.5 h-3.5" />
                      ตั้งค่า 1RM
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveExercise(exId)}
                    className="p-1.5 rounded-lg text-[#71717A] hover:text-white hover:bg-[#222226]"
                    title="เอาท่านี้ออกจากเซสชัน"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Sets Table */}
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-[11px] font-mono text-[#71717A] px-1">
                  <span className="col-span-1">เซต</span>
                  <span className="col-span-3">
                    {loadType === 'bodyweight'
                      ? 'น้ำหนักเพิ่ม (กก.) · 0 = น้ำหนักตัว'
                      : 'น้ำหนัก (กก.)'}
                  </span>
                  <span className="col-span-3">จำนวนครั้ง</span>
                  <span className="col-span-3">โซน</span>
                  <span className="col-span-2 text-right">เสร็จ</span>
                </div>

                {exSets.map((s, idx) => {
                  const weightForZone = s.weight === '' || s.weight === '.' ? 0 : parseFloat(s.weight);
                  const repsForZone = s.reps === '' ? 0 : parseInt(s.reps, 10);
                  const safeW = Number.isFinite(weightForZone) ? weightForZone : 0;
                  const safeR = Number.isFinite(repsForZone) ? repsForZone : 0;
                  const oneRmVal = effective1Rm ? effective1Rm.oneRmKg : null;
                  const zone = classifyZone(safeW, safeR, oneRmVal, loadType);
                  const zoneMethod = getZoneClassificationMethod(safeW, safeR, oneRmVal, loadType);
                  return (
                    <div
                      key={s.id}
                      className={`grid grid-cols-12 gap-2 items-center p-2 rounded-xl border transition-colors ${
                        s.completed
                          ? 'bg-[#101014] border-[#27272E]'
                          : 'bg-[#0C0C0E] border-[#1D1D22] opacity-60'
                      }`}
                    >
                      <span className="col-span-1 text-xs font-mono text-[#A1A1AA] pl-1">
                        {idx + 1}
                      </span>

                      <div className="col-span-3">
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={s.weight}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            handleUpdateSet(s.id, 'weight', sanitizeWeightInput(e.target.value))
                          }
                          onBlur={() => {
                            if (s.weight === '' || s.weight === '.') {
                              handleUpdateSet(s.id, 'weight', '0');
                            } else if (s.weight.endsWith('.')) {
                              handleUpdateSet(s.id, 'weight', s.weight.slice(0, -1));
                            }
                          }}
                          aria-label={`น้ำหนักเซตที่ ${idx + 1} (กก.)`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#18181C] border border-[#2A2A32] text-xs font-mono text-white placeholder-[#52525B] focus:outline-none focus:border-indigo-400"
                        />
                      </div>

                      <div className="col-span-3">
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="ครั้ง"
                          value={s.reps}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            handleUpdateSet(s.id, 'reps', sanitizeRepsInput(e.target.value))
                          }
                          aria-label={`จำนวนครั้งเซตที่ ${idx + 1}`}
                          className={`w-full px-2.5 py-1.5 rounded-lg bg-[#18181C] border text-xs font-mono text-white placeholder-[#52525B] focus:outline-none focus:border-indigo-400 ${
                            s.completed && s.reps === ''
                              ? 'border-amber-400/50'
                              : 'border-[#2A2A32]'
                          }`}
                        />
                      </div>

                      <div className="col-span-3 flex flex-col items-start gap-0.5">
                        <span
                          className={`inline-block text-[11px] font-mono px-2 py-0.5 rounded-md border ${ZONE_DISPLAY[zone].bgClass} ${ZONE_DISPLAY[zone].textClass}`}
                        >
                          {ZONE_DISPLAY[zone].labelTh}
                        </span>
                        {zoneMethod === 'reps' && (
                          <span className="text-[10px] text-[#71717A] leading-tight">
                            ประมาณจากจำนวนครั้ง
                          </span>
                        )}
                      </div>

                      <div className="col-span-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateSet(s.id, 'completed', !s.completed)}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                            s.completed
                              ? 'bg-indigo-500 border-indigo-400 text-white'
                              : 'bg-[#18181C] border-[#32323A] text-transparent hover:border-[#52525B]'
                          }`}
                          title="ทำเครื่องหมายว่าทำเสร็จแล้ว"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSet(s.id)}
                          className="p-1 text-[#71717A] hover:text-white"
                          title="ลบเซตนี้"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => handleAddSetRow(exId)}
                className="w-full py-2 rounded-xl bg-[#101014] hover:bg-[#18181E] border border-dashed border-[#2C2C35] text-xs text-[#A1A1AA] hover:text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มเซต
              </button>
            </div>
          );
        })}
      </div>

      {/* Exercise Picker */}
      {pickerOpen ? (
        <div className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">เลือกท่าเพิ่มลงในเซสชัน</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCustomModalOpen(true)}
                className="text-xs text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                สร้างท่าใหม่
              </button>
              {selectedExerciseIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="p-1 text-[#71717A] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="ค้นหาชื่อท่าหรืออุปกรณ์..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div className="max-h-64 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
            {filteredPickerExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleAddExercise(ex.id)}
                className="p-3 rounded-xl bg-[#101012] hover:bg-[#191920] border border-[#242428] hover:border-indigo-400/40 text-left transition-all flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{ex.name}</p>
                  <p className="text-[11px] text-[#71717A] truncate">
                    {ex.description
                      ? `${ex.description} · ${ex.equipment || 'ไม่ระบุอุปกรณ์'}`
                      : ex.equipment || 'ไม่ระบุอุปกรณ์'}
                  </p>
                </div>
                <Plus className="w-4 h-4 text-indigo-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="w-full py-3 rounded-2xl bg-[#141414] hover:bg-[#1A1A1E] border border-dashed border-[#2F2F37] text-sm font-medium text-[#D4D4D8] hover:text-white transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4 text-indigo-400" />
          เพิ่มท่าออกกำลังกาย
        </button>
      )}

      {/* Save Session Button */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={saving || completedSets.length === 0}
          onClick={handleFinishSession}
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-sm font-semibold text-white transition-colors inline-flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          จบและบันทึกเซสชัน ({completedSets.length} เซต)
        </button>
      </div>

      {/* Create Custom Exercise Modal */}
      <CustomExerciseModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        userId={userId}
        onSaved={(newEx) => {
          setExercises((prev) => [newEx, ...prev]);
          handleAddExercise(newEx.id);
        }}
      />

      {/* Quick 1RM Modal for an Exercise (FR-21 + P1-3) */}
      {oneRmModalExerciseId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0F0F11] border border-[#2A2A2E] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#242428] pb-3">
              <h3 className="text-base font-bold text-white">ตั้งค่า / ประมาณค่า 1RM</h3>
              <button
                type="button"
                onClick={() => setOneRmModalExerciseId(null)}
                className="p-1.5 rounded-lg text-[#8E8E93] hover:text-white hover:bg-[#222226]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <OneRmManager
              exercises={exercises}
              initialOneRms={oneRms}
              fixedExerciseId={oneRmModalExerciseId}
              compact={false}
              onRecordsChange={setOneRms}
            />
          </div>
        </div>
      )}
    </div>
  );
};
