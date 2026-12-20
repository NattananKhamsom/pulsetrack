'use client';

import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Dumbbell, Loader2, Trash2 } from 'lucide-react';
import type { ExerciseOneRm, WorkoutSessionWithSets } from '@/lib/types/database';
import {
  LOAD_TYPE_DISPLAY,
  ZONE_DISPLAY,
  normalizeLoadType,
  type ExerciseLoadType,
} from '@/lib/constants/distributionConfig';
import {
  classifyZone,
  getEffectiveOneRm,
  getZoneClassificationMethod,
} from '@/lib/services/volumeEngine';
import { toEngineOneRms } from '@/lib/services/volumeAdapter';
import { deleteWorkoutSession } from '@/app/actions/history';

interface SessionHistoryListProps {
  sessions: WorkoutSessionWithSets[];
  oneRms: ExerciseOneRm[];
  onDeleted: (sessionId: string) => void;
}

type SessionSetItem = WorkoutSessionWithSets['workout_sets'][number];

interface ExerciseSetGroup {
  exerciseId: string;
  exerciseName: string;
  loadType: ExerciseLoadType;
  sets: SessionSetItem[];
}

function groupSetsByExercise(rawSets: readonly SessionSetItem[]): ExerciseSetGroup[] {
  const groupsMap = new Map<string, ExerciseSetGroup>();

  for (const s of rawSets) {
    let group = groupsMap.get(s.exercise_id);
    if (!group) {
      group = {
        exerciseId: s.exercise_id,
        exerciseName: s.exercise?.name ?? s.exercise_id,
        loadType: normalizeLoadType(s.exercise?.load_type),
        sets: [],
      };
      groupsMap.set(s.exercise_id, group);
    }
    group.sets.push(s);
  }

  return Array.from(groupsMap.values()).map((g) => ({
    ...g,
    sets: [...g.sets].sort((a, b) => a.set_number - b.set_number),
  }));
}

export const SessionHistoryList: React.FC<SessionHistoryListProps> = ({
  sessions,
  oneRms,
  onDeleted,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(sessions[0]?.id ?? null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const engineOneRms = toEngineOneRms(oneRms);

  const handleDelete = async (sessionId: string, dateStr: string) => {
    const ok = window.confirm(`ต้องการลบเซสชันวันที่ ${dateStr} ใช่หรือไม่?`);
    if (!ok) return;

    setDeletingId(sessionId);
    setError(null);
    try {
      await deleteWorkoutSession(sessionId);
      onDeleted(sessionId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถลบเซสชันได้');
    } finally {
      setDeletingId(null);
    }
  };

  if (sessions.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-[#141414] border border-[#2A2A2A] text-center text-sm text-[#8E8E93]">
        ยังไม่มีประวัติเซสชันการฝึกที่บันทึกไว้
      </div>
    );
  }

  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold text-white">รายการเซสชันทั้งหมด ({sessions.length})</h2>

      {error && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200">
          {error}
        </div>
      )}

      <div className="space-y-2.5">
        {sessions.map((session) => {
          const isOpen = expandedId === session.id;
          const allSets = session.workout_sets ?? [];
          const exerciseGroups = groupSetsByExercise(allSets);

          const summaryLabel =
            exerciseGroups.length > 0
              ? exerciseGroups.map((g) => `${g.exerciseName} (${g.sets.length})`).join(', ')
              : 'ไม่มีรายการท่า';

          return (
            <div
              key={session.id}
              className="rounded-2xl bg-[#141414] border border-[#2A2A2A] overflow-hidden"
            >
              <div className="p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : session.id)}
                  className="flex-1 text-left flex items-center gap-3 min-w-0"
                >
                  <div className="p-2 rounded-xl bg-[#1C1C22] border border-[#2A2A32] text-indigo-300 shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white font-mono">
                      {session.session_date}
                    </p>
                    <p className="text-xs text-[#8E8E93] truncate">
                      {exerciseGroups.length} ท่า · {allSets.length} เซต · {summaryLabel}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDelete(session.id, session.session_date)}
                    disabled={deletingId === session.id}
                    className="p-2 rounded-lg text-[#71717A] hover:text-white hover:bg-[#222226] transition-colors"
                    title="ลบเซสชันนี้"
                  >
                    {deletingId === session.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : session.id)}
                    className="p-2 rounded-lg text-[#8E8E93] hover:text-white"
                  >
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-[#222226] space-y-3">
                  {exerciseGroups.map((group) => {
                    const effective1Rm =
                      group.loadType === 'external'
                        ? getEffectiveOneRm(engineOneRms, group.exerciseId, session.session_date)
                        : null;

                    return (
                      <div
                        key={group.exerciseId}
                        className="rounded-xl bg-[#101012] border border-[#222228] overflow-hidden"
                      >
                        {/* Exercise Header */}
                        <div className="px-3 py-2.5 bg-[#151519] border-b border-[#222228] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Dumbbell className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span className="text-xs sm:text-sm font-semibold text-white truncate">
                              {group.exerciseName}
                            </span>
                            {group.loadType !== 'external' && (
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${LOAD_TYPE_DISPLAY[group.loadType].badgeClass}`}
                              >
                                {LOAD_TYPE_DISPLAY[group.loadType].shortLabelTh}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {effective1Rm && (
                              <span className="text-[10px] font-mono text-[#8E8E93] hidden sm:inline">
                                1RM: {Number(effective1Rm.oneRmKg).toFixed(1)} กก.
                              </span>
                            )}
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                              {group.sets.length} เซต
                            </span>
                          </div>
                        </div>

                        {/* Sets for this Exercise */}
                        <div className="p-2 space-y-1">
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-mono text-[#71717A] px-2 pb-0.5">
                            <span className="col-span-3">เซตที่</span>
                            <span className="col-span-6">น้ำหนัก × จำนวนครั้ง</span>
                            <span className="col-span-3 text-right">โซน</span>
                          </div>

                          {group.sets.map((s) => {
                            const oneRmVal = effective1Rm ? effective1Rm.oneRmKg : null;
                            const zone = classifyZone(
                              Number(s.weight),
                              s.reps,
                              oneRmVal,
                              group.loadType
                            );
                            const method = getZoneClassificationMethod(
                              Number(s.weight),
                              s.reps,
                              oneRmVal,
                              group.loadType
                            );

                            return (
                              <div
                                key={s.id}
                                className="grid grid-cols-12 gap-2 items-center px-2 py-1.5 rounded-lg bg-[#141418] text-xs"
                              >
                                <span className="col-span-3 font-mono text-[#A1A1AA]">
                                  เซต {s.set_number}
                                </span>
                                <span className="col-span-6 font-mono text-[#E4E4E7]">
                                  {group.loadType === 'bodyweight' && Number(s.weight) === 0
                                    ? `น้ำหนักตัว × ${s.reps} ครั้ง`
                                    : group.loadType === 'bodyweight'
                                    ? `+${Number(s.weight)} กก. × ${s.reps} ครั้ง`
                                    : `${Number(s.weight)} กก. × ${s.reps} ครั้ง`}
                                </span>
                                <span className="col-span-3 text-right">
                                  <span
                                    title={method === 'reps' ? 'ประมาณจากจำนวนครั้ง' : undefined}
                                    className={`inline-block text-[10px] font-mono px-1.5 py-0.5 rounded border ${ZONE_DISPLAY[zone].bgClass} ${ZONE_DISPLAY[zone].textClass}`}
                                  >
                                    {ZONE_DISPLAY[zone].labelTh}
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
