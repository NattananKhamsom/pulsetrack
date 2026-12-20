'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search, Filter, AlertCircle, List } from 'lucide-react';
import type { ExerciseWithMuscles } from '@/lib/types/database';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  MUSCLE_GROUPS_ORDER,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';
import { getExerciseMuscleGroups } from '@/lib/services/volumeAdapter';
import { ExerciseCard } from './ExerciseCard';
import { CustomExerciseModal } from './CustomExerciseModal';
import { deleteCustomExerciseAction } from '@/app/actions/workout';

interface ExerciseLibraryClientProps {
  initialExercises: ExerciseWithMuscles[];
  initialGroup?: string;
  initialMuscle?: string | null;
  initialQuery?: string;
  userId: string;
  muscleToGroup?: Record<string, MuscleGroupKey | null>;
}

export const ExerciseLibraryClient: React.FC<ExerciseLibraryClientProps> = ({
  initialExercises,
  initialGroup = 'all',
  initialMuscle = null,
  initialQuery = '',
  userId,
  muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
}) => {
  const [exercises, setExercises] = useState<ExerciseWithMuscles[]>(initialExercises);
  const [query, setQuery] = useState(initialQuery);
  const [selectedGroup, setSelectedGroup] = useState<string>(initialGroup || 'all');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('all');
  const [onlyCustom, setOnlyCustom] = useState<boolean>(false);
  const [muscleFilter, setMuscleFilter] = useState<string | null>(initialMuscle);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseWithMuscles | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const equipmentOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of exercises) {
      if (ex.equipment?.trim()) set.add(ex.equipment.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [exercises]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (onlyCustom && ex.user_id !== userId) return false;

      if (selectedEquipment !== 'all' && (ex.equipment?.trim() || '') !== selectedEquipment) {
        return false;
      }

      if (selectedGroup !== 'all') {
        const groups = getExerciseMuscleGroups(ex, muscleToGroup);
        if (!groups.all.includes(selectedGroup as MuscleGroupKey)) return false;
      }

      if (muscleFilter) {
        const hasMuscle = (ex.exercise_muscles ?? []).some(
          (em) => em.muscle?.name === muscleFilter
        );
        if (!hasMuscle) return false;
      }

      if (q) {
        const nameMatch = ex.name.toLowerCase().includes(q);
        const descMatch = (ex.description || '').toLowerCase().includes(q);
        const eqMatch = (ex.equipment || '').toLowerCase().includes(q);
        const muscleMatch = (ex.exercise_muscles ?? []).some((em) =>
          (em.muscle?.name || '').toLowerCase().includes(q)
        );
        if (!nameMatch && !descMatch && !eqMatch && !muscleMatch) return false;
      }

      return true;
    });
  }, [exercises, onlyCustom, userId, selectedEquipment, selectedGroup, muscleFilter, query, muscleToGroup]);

  const handleSaved = (saved: ExerciseWithMuscles) => {
    setExercises((prev) => {
      const exists = prev.some((e) => e.id === saved.id);
      if (exists) {
        return prev.map((e) => (e.id === saved.id ? saved : e));
      }
      return [saved, ...prev];
    });
  };

  const handleDelete = async (exercise: ExerciseWithMuscles) => {
    setActionError(null);
    const confirmed = window.confirm(`ต้องการลบท่า "${exercise.name}" ใช่หรือไม่?`);
    if (!confirmed) return;

    const res = await deleteCustomExerciseAction(exercise.id);
    if (!res.success) {
      setActionError(res.error || 'ไม่สามารถลบท่าได้');
      return;
    }

    setExercises((prev) => prev.filter((e) => e.id !== exercise.id));
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <List className="w-6 h-6 text-indigo-400" />
            คลังท่าออกกำลังกาย
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-1">
            แสดง {filtered.length} จาก {exercises.length} ท่า (คลังหลักและท่าที่สร้างเอง)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingExercise(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          สร้างท่าของตนเอง
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-amber-200 underline shrink-0"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Search & Filters (FR-07, FR-08) */}
      <div className="p-4 rounded-2xl bg-[#141414] border border-[#2A2A2A] space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อท่า, อุปกรณ์, หรือกล้ามเนื้อ..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedEquipment}
              onChange={(e) => setSelectedEquipment(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
            >
              <option value="all">อุปกรณ์ทั้งหมด</option>
              {equipmentOptions.map((eq) => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center">
            <button
              type="button"
              onClick={() => setOnlyCustom((v) => !v)}
              className={`w-full px-3 py-2 rounded-xl border text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                onlyCustom
                  ? 'bg-sky-500/15 border-sky-400/40 text-sky-200'
                  : 'bg-[#0F0F0F] border-[#2A2A2A] text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              เฉพาะท่าที่สร้างเอง
            </button>
          </div>
        </div>

        {/* 10 Muscle Group Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedGroup('all')}
            className={`px-3 py-1 rounded-full text-xs border transition-colors ${
              selectedGroup === 'all'
                ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200 font-medium'
                : 'bg-[#101012] border-[#26262C] text-[#A1A1AA] hover:text-white'
            }`}
          >
            ทุกกลุ่ม (10)
          </button>
          {MUSCLE_GROUPS_ORDER.map((g) => (
            <button
              key={g.group_key}
              type="button"
              onClick={() => setSelectedGroup(g.group_key)}
              className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                selectedGroup === g.group_key
                  ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200 font-medium'
                  : 'bg-[#101012] border-[#26262C] text-[#A1A1AA] hover:text-white'
              }`}
            >
              {g.label_th}
            </button>
          ))}
          {muscleFilter && (
            <button
              type="button"
              onClick={() => setMuscleFilter(null)}
              className="px-3 py-1 rounded-full text-xs bg-sky-500/15 border border-sky-400/40 text-sky-200"
            >
              มัด: {muscleFilter.replace(/_/g, ' ')} ×
            </button>
          )}
        </div>
      </div>

      {/* Exercise Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#141414] border border-[#2A2A2A] text-center text-sm text-[#8E8E93]">
          ไม่พบท่าออกกำลังกายที่ตรงกับเงื่อนไขการค้นหา
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ex) => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              muscleToGroup={muscleToGroup}
              isOwner={Boolean(ex.user_id && ex.user_id === userId)}
              onEdit={(item) => {
                setEditingExercise(item);
                setModalOpen(true);
              }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <CustomExerciseModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingExercise(null);
        }}
        userId={userId}
        editingExercise={editingExercise}
        onSaved={handleSaved}
      />
    </div>
  );
};
