'use client';

import React from 'react';
import Link from 'next/link';
import { Dumbbell, Edit2, Trash2, Video, ChevronRight } from 'lucide-react';
import type { ExerciseWithMuscles } from '@/lib/types/database';
import { getExerciseMuscleGroups } from '@/lib/services/volumeAdapter';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  LOAD_TYPE_DISPLAY,
  MUSCLE_GROUPS_ORDER,
  normalizeLoadType,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';

const GROUP_LABELS = Object.fromEntries(
  MUSCLE_GROUPS_ORDER.map((g) => [g.group_key, g.label_th])
) as Record<MuscleGroupKey, string>;

interface ExerciseCardProps {
  exercise: ExerciseWithMuscles;
  muscleToGroup?: Record<string, MuscleGroupKey | null>;
  isOwner?: boolean;
  onEdit?: (exercise: ExerciseWithMuscles) => void;
  onDelete?: (exercise: ExerciseWithMuscles) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
  isOwner = false,
  onEdit,
  onDelete,
}) => {
  const groups = getExerciseMuscleGroups(exercise, muscleToGroup);
  const primaries = (exercise.exercise_muscles ?? []).filter((em) => em.role === 'primary');
  const secondaries = (exercise.exercise_muscles ?? []).filter((em) => em.role === 'secondary');
  const loadType = normalizeLoadType(exercise.load_type);
  const hasInstructions =
    Array.isArray(exercise.instructions) && exercise.instructions.length > 0;
  const instructionsPreview = hasInstructions
    ? exercise.instructions!.map((step, idx) => `${idx + 1}) ${step}`).join(' ')
    : null;
  const thaiSubtitle =
    exercise.description && !exercise.description.trim().startsWith('วิธีเล่น')
      ? exercise.description.trim()
      : null;

  return (
    <div className="group rounded-2xl bg-[#141414] border border-[#2A2A2A] hover:border-indigo-400/40 p-4 flex flex-col justify-between gap-4 transition-all">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {groups.primary.map((gk) => (
              <span
                key={gk}
                className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/30"
              >
                {GROUP_LABELS[gk]}
              </span>
            ))}
            {groups.secondary.map((gk) => (
              <span
                key={gk}
                className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#1C1C21] text-[#A1A1AA] border border-[#2C2C34]"
              >
                {GROUP_LABELS[gk]} (รอง)
              </span>
            ))}
            {groups.all.length === 0 && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#1C1C21] text-[#71717A] border border-[#2C2C34]">
                ไม่เข้ากลุ่มหลัก
              </span>
            )}
            {loadType !== 'external' && (
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${LOAD_TYPE_DISPLAY[loadType].badgeClass}`}
              >
                {LOAD_TYPE_DISPLAY[loadType].shortLabelTh}
              </span>
            )}
            {isOwner && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
                ท่าที่สร้างเอง
              </span>
            )}
          </div>

          {isOwner && (
            <div className="flex items-center gap-1 shrink-0">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(exercise)}
                  className="p-1.5 rounded-lg text-[#8E8E93] hover:text-white hover:bg-[#222226] transition-colors"
                  title="แก้ไขท่า"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(exercise)}
                  className="p-1.5 rounded-lg text-[#8E8E93] hover:text-white hover:bg-[#222226] transition-colors"
                  title="ลบท่า"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <div>
          <Link
            href={`/dashboard/exercises/${exercise.id}`}
            className="text-base font-bold text-white group-hover:text-indigo-200 transition-colors line-clamp-1"
          >
            {exercise.name}
          </Link>
          {thaiSubtitle && (
            <p className="text-xs text-indigo-200/80 mt-0.5 line-clamp-1">
              {thaiSubtitle}
            </p>
          )}
          <p className="text-xs text-[#8E8E93] mt-1 flex items-center gap-1.5">
            <Dumbbell className="w-3.5 h-3.5 shrink-0" />
            <span>{exercise.equipment || 'ไม่ระบุอุปกรณ์'}</span>
            {exercise.media_url && (
              <span className="inline-flex items-center gap-1 text-sky-400 ml-2">
                <Video className="w-3 h-3" />
                มีวิดีโอ
              </span>
            )}
          </p>
        </div>

        {instructionsPreview && (
          <p className="text-xs text-[#A1A1AA] line-clamp-2 leading-relaxed">
            {instructionsPreview}
          </p>
        )}

        <div className="flex flex-wrap gap-1 pt-1">
          {primaries.map((em) => (
            <span
              key={em.id}
              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1B1B22] text-[#E4E4E7] border border-[#2C2C35]"
            >
              P: {em.muscle?.name?.replace(/_/g, ' ')}
            </span>
          ))}
          {secondaries.map((em) => (
            <span
              key={em.id}
              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#151518] text-[#8E8E93] border border-[#25252B]"
            >
              S: {em.muscle?.name?.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[#222226]">
        <Link
          href={`/dashboard/log?exerciseId=${exercise.id}`}
          className="text-xs font-medium text-indigo-300 hover:text-indigo-200 transition-colors"
        >
          + เพิ่มลงเซสชัน
        </Link>
        <Link
          href={`/dashboard/exercises/${exercise.id}`}
          className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-white transition-colors"
        >
          <span>รายละเอียด & 1RM</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};
