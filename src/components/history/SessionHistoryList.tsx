'use client';

import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Loader2, Trash2 } from 'lucide-react';
import type { ExerciseOneRm, WorkoutSessionWithSets } from '@/lib/types/database';
import { ZONE_DISPLAY } from '@/lib/constants/distributionConfig';
import { classifyZone, getEffectiveOneRm } from '@/lib/services/volumeEngine';
import { toEngineOneRms } from '@/lib/services/volumeAdapter';
import { deleteWorkoutSession } from '@/app/actions/history';

interface SessionHistoryListProps {
  sessions: WorkoutSessionWithSets[];
  oneRms: ExerciseOneRm[];
  onDeleted: (sessionId: string) => void;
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
          const sets = [...(session.workout_sets ?? [])].sort(
            (a, b) => a.set_number - b.set_number
          );
          const uniqueExerciseNames = Array.from(
            new Set(sets.map((s) => s.exercise?.name).filter(Boolean))
          );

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
                      {sets.length} เซต · {uniqueExerciseNames.join(', ') || 'ไม่มีรายการท่า'}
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
                <div className="px-4 pb-4 pt-2 border-t border-[#222226] space-y-1.5">
                  <div className="grid grid-cols-12 gap-2 text-[11px] font-mono text-[#71717A] px-2 pb-1">
                    <span className="col-span-5">ท่า</span>
                    <span className="col-span-2">เซต</span>
                    <span className="col-span-3">น้ำหนัก × ครั้ง</span>
                    <span className="col-span-2 text-right">โซน</span>
                  </div>

                  {sets.map((s) => {
                    const effective1Rm = getEffectiveOneRm(
                      engineOneRms,
                      s.exercise_id,
                      session.session_date
                    );
                    const zone = classifyZone(
                      Number(s.weight),
                      s.reps,
                      effective1Rm ? effective1Rm.oneRmKg : null
                    );

                    return (
                      <div
                        key={s.id}
                        className="grid grid-cols-12 gap-2 items-center px-2 py-1.5 rounded-lg bg-[#101012] text-xs"
                      >
                        <span className="col-span-5 text-white truncate">
                          {s.exercise?.name ?? s.exercise_id}
                        </span>
                        <span className="col-span-2 font-mono text-[#A1A1AA]">
                          #{s.set_number}
                        </span>
                        <span className="col-span-3 font-mono text-[#E4E4E7]">
                          {Number(s.weight)} กก. × {s.reps}
                        </span>
                        <span className="col-span-2 text-right">
                          <span
                            className={`inline-block text-[10px] font-mono px-1.5 py-0.5 rounded border ${ZONE_DISPLAY[zone].bgClass} ${ZONE_DISPLAY[zone].textClass}`}
                          >
                            {ZONE_DISPLAY[zone].labelTh}
                          </span>
                        </span>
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
