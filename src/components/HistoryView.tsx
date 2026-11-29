'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Download, History } from 'lucide-react';
import type {
  ExerciseOneRm,
  ExerciseWithMuscles,
  WorkoutSessionWithSets,
} from '@/lib/types/database';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  MUSCLE_GROUPS_ORDER,
  UI_DISCLAIMERS,
  type MuscleGroupDefinition,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';
import {
  computeGroupMetrics,
  computeWeeklyTrend,
  formatLocalIsoDate,
} from '@/lib/services/volumeEngine';
import {
  toEngineExercises,
  toEngineOneRms,
  toEngineSessions,
} from '@/lib/services/volumeAdapter';
import { WeeklyTrendChart } from './history/WeeklyTrendChart';
import { SessionHistoryList } from './history/SessionHistoryList';
import { downloadWorkoutHistoryCsv } from './history/csvExport';

interface HistoryViewProps {
  sessions: WorkoutSessionWithSets[];
  exercises: ExerciseWithMuscles[];
  oneRms: ExerciseOneRm[];
  muscleToGroup?: Record<string, MuscleGroupKey | null>;
  groupDefinitions?: MuscleGroupDefinition[];
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions: initialSessions,
  exercises,
  oneRms,
  muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
  groupDefinitions = [...MUSCLE_GROUPS_ORDER],
}) => {
  const [sessions, setSessions] = useState<WorkoutSessionWithSets[]>(initialSessions);
  const viewDate = useMemo(() => formatLocalIsoDate(), []);

  const engineSessions = useMemo(() => toEngineSessions(sessions), [sessions]);
  const engineExercises = useMemo(() => toEngineExercises(exercises), [exercises]);
  const engineOneRms = useMemo(() => toEngineOneRms(oneRms), [oneRms]);

  const distribution = useMemo(
    () =>
      computeGroupMetrics({
        sessions: engineSessions,
        exercises: engineExercises,
        oneRmRecords: engineOneRms,
        viewDate,
        muscleToGroup,
        groupDefinitions,
      }),
    [engineSessions, engineExercises, engineOneRms, viewDate, muscleToGroup, groupDefinitions]
  );

  const weeklyTrend = useMemo(
    () =>
      computeWeeklyTrend({
        sessions: engineSessions,
        exercises: engineExercises,
        viewDate,
        weeks: 12,
        muscleToGroup,
      }),
    [engineSessions, engineExercises, viewDate, muscleToGroup]
  );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <History className="w-6 h-6 text-indigo-400" />
            ประวัติการฝึกและแนวโน้มรายสัปดาห์
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-1">{UI_DISCLAIMERS.measurementScope}</p>
        </div>

        <button
          type="button"
          disabled={sessions.length === 0}
          onClick={() => downloadWorkoutHistoryCsv(sessions)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18181B] hover:bg-[#222228] disabled:opacity-40 border border-[#2A2A2E] text-xs font-medium text-white transition-colors self-start sm:self-center"
        >
          <Download className="w-4 h-4 text-sky-400" />
          ส่งออก CSV (เฉพาะข้อมูลที่บันทึกจริง)
        </button>
      </div>

      {/* Data Size Badge (Section 6 / NFR-09) */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141416] border border-[#2A2A2E] text-[#E4E4E7]">
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          ข้อมูล {distribution.window.windowDays} วันล่าสุด · {distribution.sessionCount} เซสชัน ·{' '}
          {distribution.totalSets} เซต
        </span>
        {distribution.unclassifiedSets > 0 && (
          <span className="px-3 py-1.5 rounded-xl bg-[#141416] border border-[#2A2A2E] text-[#A1A1AA]">
            ไม่จัดโซน: {distribution.unclassifiedSets} เซต
          </span>
        )}
        {distribution.unmappedSets > 0 && (
          <span className="px-3 py-1.5 rounded-xl bg-[#141416] border border-[#2A2A2E] text-[#A1A1AA]">
            ไม่เข้ากลุ่มใด: {distribution.unmappedSets} เซต
          </span>
        )}
      </div>

      <WeeklyTrendChart trend={weeklyTrend} groupDefinitions={groupDefinitions} />

      <SessionHistoryList
        sessions={sessions}
        oneRms={oneRms}
        onDeleted={(id) => setSessions((prev) => prev.filter((s) => s.id !== id))}
      />
    </div>
  );
};
