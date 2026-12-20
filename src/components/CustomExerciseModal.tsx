'use client';

import React, { useEffect, useState } from 'react';
import { X, Loader2, AlertCircle, Info, Check } from 'lucide-react';
import type { ExerciseLoadType, ExerciseWithMuscles } from '@/lib/types/database';
import {
  LOAD_TYPE_DISPLAY,
  normalizeLoadType,
} from '@/lib/constants/distributionConfig';
import { MUSCLE_REGISTRY } from './DetailedMuscleMap';
import { saveCustomExerciseAction } from '@/app/actions/workout';
import {
  clearExerciseDraft,
  loadExerciseDraft,
  saveExerciseDraft,
} from '@/lib/services/customExerciseService';

interface CustomExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  editingExercise?: ExerciseWithMuscles | null;
  onSaved: (exercise: ExerciseWithMuscles) => void;
}

const ALL_MUSCLE_KEYS = Object.keys(MUSCLE_REGISTRY);

export const CustomExerciseModal: React.FC<CustomExerciseModalProps> = ({
  isOpen,
  onClose,
  userId,
  editingExercise = null,
  onSaved,
}) => {
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState('');
  const [description, setDescription] = useState('');
  const [loadType, setLoadType] = useState<ExerciseLoadType>('external');
  const [instructionsText, setInstructionsText] = useState('');
  const [primaryMuscles, setPrimaryMuscles] = useState<string[]>([]);
  const [secondaryMuscles, setSecondaryMuscles] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (editingExercise) {
      setName(editingExercise.name);
      setEquipment(editingExercise.equipment || '');
      setDescription(editingExercise.description || '');
      setLoadType(normalizeLoadType(editingExercise.load_type));
      setInstructionsText(
        Array.isArray(editingExercise.instructions)
          ? editingExercise.instructions.join('\n')
          : ''
      );
      setPrimaryMuscles(
        (editingExercise.exercise_muscles ?? [])
          .filter((em) => em.role === 'primary' && em.muscle?.name)
          .map((em) => em.muscle.name)
      );
      setSecondaryMuscles(
        (editingExercise.exercise_muscles ?? [])
          .filter((em) => em.role === 'secondary' && em.muscle?.name)
          .map((em) => em.muscle.name)
      );
    } else {
      const draft = loadExerciseDraft(userId);
      setName(typeof draft?.name === 'string' ? draft.name : '');
      setEquipment(typeof draft?.equipment === 'string' ? draft.equipment : '');
      setDescription(typeof draft?.description === 'string' ? draft.description : '');
      setLoadType(normalizeLoadType(typeof draft?.loadType === 'string' ? draft.loadType : null));
      setInstructionsText(
        typeof draft?.instructionsText === 'string' ? draft.instructionsText : ''
      );
      setPrimaryMuscles(Array.isArray(draft?.primaryMuscles) ? (draft.primaryMuscles as string[]) : []);
      setSecondaryMuscles(
        Array.isArray(draft?.secondaryMuscles) ? (draft.secondaryMuscles as string[]) : []
      );
    }
  }, [isOpen, editingExercise, userId]);

  // Save draft locally while creating new exercise (P2: localStorage as draft cache only)
  useEffect(() => {
    if (!isOpen || editingExercise) return;
    saveExerciseDraft(userId, {
      name,
      equipment,
      description,
      loadType,
      instructionsText,
      primaryMuscles,
      secondaryMuscles,
    });
  }, [
    isOpen,
    editingExercise,
    userId,
    name,
    equipment,
    description,
    loadType,
    instructionsText,
    primaryMuscles,
    secondaryMuscles,
  ]);

  if (!isOpen) return null;

  const togglePrimary = (key: string) => {
    setPrimaryMuscles((prev) => {
      if (prev.includes(key)) {
        return prev.filter((k) => k !== key);
      }
      // Remove from secondary if promoted to primary
      setSecondaryMuscles((sec) => sec.filter((k) => k !== key));
      return [...prev, key];
    });
  };

  const toggleSecondary = (key: string) => {
    if (primaryMuscles.includes(key)) return;
    setSecondaryMuscles((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('กรุณาระบุชื่อท่าออกกำลังกาย');
      return;
    }
    if (primaryMuscles.length === 0) {
      setError('ต้องเลือกกล้ามเนื้อหลัก (Primary) อย่างน้อย 1 มัด');
      return;
    }

    setSubmitting(true);
    try {
      const parsedInstructions = instructionsText
        .split('\n')
        .map((line) => line.replace(/^\d+[\).]\s*/, '').trim())
        .filter(Boolean);

      const res = await saveCustomExerciseAction({
        id: editingExercise?.id,
        name: name.trim(),
        equipment: equipment.trim() || undefined,
        description: description.trim() || undefined,
        loadType,
        instructions: parsedInstructions,
        primaryMuscleKeys: primaryMuscles,
        secondaryMuscleKeys: secondaryMuscles,
      });

      if (!res.success || !res.exercise) {
        setError(res.error || 'ไม่สามารถบันทึกท่าได้');
        return;
      }

      if (!editingExercise) {
        clearExerciseDraft(userId);
      }
      onSaved(res.exercise);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#141414] border border-[#2A2A2A] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#242428] pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              {editingExercise ? 'แก้ไขท่าที่สร้างเอง' : 'สร้างท่าออกกำลังกายใหม่'}
            </h2>
            <p className="text-xs text-[#8E8E93] mt-0.5">
              ไม่ต้องเลือกหมวดหมู่ — ระบบจัดเข้ากลุ่มกล้ามเนื้อจากมัดกล้ามเนื้อที่คุณระบุโดยอัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#8E8E93] hover:text-white hover:bg-[#222226]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[#101012] border border-[#242428] flex items-start gap-2 text-xs text-[#A1A1AA]">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <p>
            ท่าที่ผู้ใช้สร้างเองไม่มีวิดีโอและไม่ผ่านการรับรอง การระบุกล้ามเนื้อหลัก/รองมีผลโดยตรงต่อการนับเซตเข้ากลุ่มกล้ามเนื้อของคุณ
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                ชื่อท่า <span className="text-indigo-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น Bulgarian Split Squat"
                className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                อุปกรณ์ (ไม่บังคับ)
              </label>
              <input
                type="text"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="เช่น Dumbbells, Cable, Bodyweight"
                className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
              ประเภทน้ำหนักของท่า (Load Type)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['external', 'bodyweight', 'unclassified'] as const).map((lt) => {
                const meta = LOAD_TYPE_DISPLAY[lt];
                const active = loadType === lt;
                return (
                  <button
                    key={lt}
                    type="button"
                    onClick={() => setLoadType(lt)}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-indigo-500/15 border-indigo-400/50 text-white'
                        : 'bg-[#101012] border-[#26262C] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <p className="text-xs font-semibold">{meta.shortLabelTh}</p>
                    <p className="text-[10px] text-[#8E8E93] mt-0.5 leading-snug">{meta.descTh}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
              คำอธิบายสั้น (ไม่บังคับ)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="โน้ตสั้นๆ เกี่ยวกับท่านี้"
              className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
              วิธีทำทีละขั้นตอน (ไม่บังคับ · 1 บรรทัดต่อ 1 ขั้นตอน)
            </label>
            <textarea
              rows={3}
              value={instructionsText}
              onChange={(e) => setInstructionsText(e.target.value)}
              placeholder={'ยืนตรง วางเท้ากว้างเท่าสะโพก\nค่อยๆ ย่อตัวลงจนต้นขาขนานพื้น\nดันส้นเท้ากลับขึ้นท่ายืนตรง'}
              className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
            />
          </div>

          {/* Primary Muscles (required >= 1) */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#D4D4D8]">
              กล้ามเนื้อหลัก (Primary — นับ 1.0 ต่อกลุ่ม) <span className="text-indigo-400">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_MUSCLE_KEYS.map((key) => {
                const meta = MUSCLE_REGISTRY[key];
                const active = primaryMuscles.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => togglePrimary(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1 ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200 font-medium'
                        : 'bg-[#101012] border-[#26262C] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {meta.nameEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Secondary Muscles (optional) */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#D4D4D8]">
              กล้ามเนื้อรอง (Secondary — นับ 0.5 ต่อกลุ่ม, ไม่บังคับ)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_MUSCLE_KEYS.map((key) => {
                const meta = MUSCLE_REGISTRY[key];
                const isPrimary = primaryMuscles.includes(key);
                const active = secondaryMuscles.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isPrimary}
                    onClick={() => toggleSecondary(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1 ${
                      isPrimary
                        ? 'bg-[#121215] border-[#1F1F24] text-[#3F3F46] cursor-not-allowed'
                        : active
                        ? 'bg-sky-500/20 border-sky-400/50 text-sky-200 font-medium'
                        : 'bg-[#101012] border-[#26262C] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {meta.nameEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#242428]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#1A1A1E] border border-[#2A2A2E] text-xs font-medium text-[#D4D4D8] hover:text-white"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingExercise ? 'บันทึกการแก้ไข' : 'สร้างท่า'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
