'use client';

import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Calendar,
  CheckCircle2,
  Info,
  Plus,
  Search,
  Trash2,
  Weight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { ExerciseOneRm, ExerciseWithMuscles } from '@/lib/types/database';
import { estimateOneRm, formatLocalIsoDate } from '@/lib/services/volumeEngine';
import {
  UI_DISCLAIMERS,
  normalizeLoadType,
} from '@/lib/constants/distributionConfig';
import { saveOneRmAction, deleteOneRmAction } from '@/app/actions/oneRm';

interface OneRmManagerProps {
  exercises: ExerciseWithMuscles[];
  initialOneRms: ExerciseOneRm[];
  /** When set, locks the manager to a single exercise (e.g. inside Exercise Detail or Logger modal) */
  fixedExerciseId?: string;
  compact?: boolean;
  onRecordsChange?: (records: ExerciseOneRm[]) => void;
}

export const OneRmManager: React.FC<OneRmManagerProps> = ({
  exercises,
  initialOneRms,
  fixedExerciseId,
  compact = false,
  onRecordsChange,
}) => {
  // Only external-load exercises use 1RM (CHANGE_SPEC Section 2.8)
  const eligibleExercises = useMemo(
    () =>
      fixedExerciseId
        ? exercises
        : exercises.filter((e) => normalizeLoadType(e.load_type) === 'external'),
    [exercises, fixedExerciseId]
  );

  const [records, setRecords] = useState<ExerciseOneRm[]>(initialOneRms);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    fixedExerciseId || eligibleExercises[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [mode, setMode] = useState<'entered' | 'estimated'>('estimated');
  const [showGuidance, setShowGuidance] = useState(!compact);

  // Manual entry state
  const [manualKg, setManualKg] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(() => formatLocalIsoDate());

  // Brzycki estimator state
  const [estWeight, setEstWeight] = useState('');
  const [estReps, setEstReps] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const selectedExercise = useMemo(
    () => eligibleExercises.find((e) => e.id === selectedExerciseId) ?? null,
    [eligibleExercises, selectedExerciseId]
  );

  const selectedLoadType = selectedExercise
    ? normalizeLoadType(selectedExercise.load_type)
    : 'external';

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return eligibleExercises;
    return eligibleExercises.filter(
      (ex) =>
        ex.name.toLowerCase().includes(q) ||
        (ex.description ?? '').toLowerCase().includes(q) ||
        (ex.equipment ?? '').toLowerCase().includes(q)
    );
  }, [eligibleExercises, searchQuery]);

  // Latest 1RM per exercise for sidebar overview
  const latestByExercise = useMemo(() => {
    const map = new Map<string, ExerciseOneRm>();
    for (const r of records) {
      const prev = map.get(r.exercise_id);
      if (!prev || r.effective_date > prev.effective_date) {
        map.set(r.exercise_id, r);
      }
    }
    return map;
  }, [records]);

  const selectedHistory = useMemo(
    () =>
      records
        .filter((r) => r.exercise_id === selectedExerciseId)
        .sort((a, b) => (a.effective_date < b.effective_date ? 1 : -1)),
    [records, selectedExerciseId]
  );

  const brzyckiPreview = useMemo(() => {
    const w = parseFloat(estWeight);
    const r = Number(estReps);
    if (!estWeight.trim() || !estReps.trim()) return null;
    if (!Number.isFinite(w) || !Number.isFinite(r)) {
      return { ok: false as const, reason: 'กรุณากรอกน้ำหนักและจำนวนครั้งเป็นตัวเลข' };
    }
    return estimateOneRm(estWeight.trim(), r);
  }, [estWeight, estReps]);

  const updateRecords = (next: ExerciseOneRm[]) => {
    setRecords(next);
    onRecordsChange?.(next);
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExerciseId) return;
    setFeedback(null);

    const parsedKg = parseFloat(manualKg);
    if (!Number.isFinite(parsedKg) || parsedKg <= 0) {
      setFeedback({ type: 'error', text: 'กรุณากรอกค่า 1RM ที่มากกว่า 0 กก.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await saveOneRmAction({
        exerciseId: selectedExerciseId,
        oneRmKg: parsedKg,
        effectiveDate,
        source: 'entered',
      });
      if (!res.success || !res.record) {
        setFeedback({ type: 'error', text: res.error || 'บันทึกไม่สำเร็จ' });
      } else {
        const filtered = records.filter(
          (r) =>
            !(
              r.exercise_id === res.record!.exercise_id &&
              r.effective_date === res.record!.effective_date
            )
        );
        updateRecords([res.record, ...filtered]);
        setManualKg('');
        setFeedback({
          type: 'success',
          text: `บันทึกค่า 1RM (${res.record.one_rm_kg} กก., มีผลตั้งแต่ ${res.record.effective_date}) เรียบร้อยแล้ว`,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmEstimate = async () => {
    if (!selectedExerciseId || !brzyckiPreview || !brzyckiPreview.ok) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await saveOneRmAction({
        exerciseId: selectedExerciseId,
        oneRmKg: brzyckiPreview.oneRmKgPrecise,
        effectiveDate,
        source: 'estimated',
      });
      if (!res.success || !res.record) {
        setFeedback({ type: 'error', text: res.error || 'บันทึกไม่สำเร็จ' });
      } else {
        const filtered = records.filter(
          (r) =>
            !(
              r.exercise_id === res.record!.exercise_id &&
              r.effective_date === res.record!.effective_date
            )
        );
        updateRecords([res.record, ...filtered]);
        setEstWeight('');
        setEstReps('');
        setFeedback({
          type: 'success',
          text: `ยืนยันบันทึกค่า 1RM โดยประมาณ (${brzyckiPreview.oneRmKg.toFixed(1)} กก., มีผลตั้งแต่ ${res.record.effective_date}) เรียบร้อยแล้ว`,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setFeedback(null);
    try {
      const res = await deleteOneRmAction(id);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'ลบรายการไม่สำเร็จ' });
      } else {
        updateRecords(records.filter((r) => r.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header (hidden in compact embedded mode) */}
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <Weight className="w-6 h-6 text-indigo-400" />
              จัดการค่า 1RM รายท่า (ไม่บังคับ)
            </h1>
            <p className="text-sm text-[#A1A1A1] mt-1">
              ใช้สำหรับจัดโซนความหนักของเซตด้วย %1RM (หนัก ≥ 80%, ปานกลาง 70–79%, เบา &lt; 70%) · แสดงเฉพาะท่าที่ใช้น้ำหนักภายนอก ({eligibleExercises.length} ท่า)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowGuidance((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] text-xs text-[#D4D4D8] hover:text-white transition-colors self-start"
          >
            <Info className="w-4 h-4 text-sky-400" />
            {showGuidance ? 'ซ่อนคำแนะนำก่อนกรอก' : 'อ่านคำแนะนำก่อนกรอก 1RM'}
          </button>
        </div>
      )}

      {/* FR-21 Pre-entry Guidance */}
      {showGuidance && (
        <div className="p-4 rounded-2xl bg-[#141414] border border-sky-500/25 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300 uppercase tracking-wider">
            <Info className="w-4 h-4 shrink-0" />
            คำแนะนำก่อนกรอกหรือประมาณค่า 1RM
          </div>
          <ul className="space-y-1.5 text-xs text-[#C4C4CC] list-disc pl-5 leading-relaxed">
            {UI_DISCLAIMERS.oneRmGuidance.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      <div className={fixedExerciseId ? 'space-y-6' : 'grid grid-cols-1 lg:grid-cols-12 gap-6'}>
        {/* Exercise Selector Sidebar (full-page mode only) */}
        {!fixedExerciseId && (
          <div className="lg:col-span-4 rounded-2xl bg-[#141414] border border-[#2A2A2A] p-4 flex flex-col max-h-[640px]">
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาท่าออกกำลังกาย..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div className="overflow-y-auto space-y-1.5 pr-1 flex-1">
              {filteredExercises.map((ex) => {
                const latest = latestByExercise.get(ex.id);
                const isSelected = ex.id === selectedExerciseId;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setSelectedExerciseId(ex.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-indigo-500/15 border-indigo-400/40 text-white'
                        : 'bg-[#111111] border-transparent hover:border-[#2A2A2A] text-[#D4D4D8]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{ex.name}</p>
                      <p className="text-[11px] text-[#71717A] truncate">
                        {ex.description || ex.equipment || 'ไม่ระบุอุปกรณ์'}
                      </p>
                    </div>
                    {latest ? (
                      <span className="shrink-0 text-xs font-mono px-2 py-0.5 rounded-lg bg-[#1F1F23] text-indigo-300 border border-indigo-400/20">
                        {Number(latest.one_rm_kg).toFixed(1)} กก.
                      </span>
                    ) : (
                      <span className="shrink-0 text-[11px] text-[#52525B] font-mono">
                        ยังไม่มี
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Right Panel: Form + Brzycki Estimator + History */}
        <div className={fixedExerciseId ? 'space-y-5' : 'lg:col-span-8 space-y-5'}>
          {selectedExercise ? (
            selectedLoadType !== 'external' ? (
              <div className="p-5 rounded-2xl bg-[#141414] border border-[#2A2A2A] text-xs text-[#A1A1AA] space-y-1.5">
                <p className="text-sm font-semibold text-white">{selectedExercise.name}</p>
                <p>
                  {selectedLoadType === 'bodyweight'
                    ? 'ท่านี้เป็นท่าน้ำหนักตัว (bodyweight) ระบบจัดโซนจากจำนวนครั้งโดยอัตโนมัติ (1–8 หนัก, 9–11 ปานกลาง, ≥ 12 เบา) จึงไม่ได้ใช้ค่า 1RM'
                    : 'ท่านี้เป็นประเภทไม่จัดโซน (unclassified) ระบบนับเซตเข้ากลุ่มกล้ามเนื้อตามปกติแต่ไม่ได้ใช้ค่า 1RM'}
                </p>
              </div>
            ) : (
            <>
              <div className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#242428] pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">{selectedExercise.name}</h2>
                    <p className="text-xs text-[#8E8E93] mt-0.5">
                      {selectedHistory[0]
                        ? `ค่า 1RM ล่าสุด: ${Number(selectedHistory[0].one_rm_kg).toFixed(1)} กก. (${
                            selectedHistory[0].source === 'estimated'
                              ? 'โดยประมาณ'
                              : 'กรอกเอง'
                          } · มีผลตั้งแต่ ${selectedHistory[0].effective_date})`
                        : 'ยังไม่ได้บันทึกค่า 1RM — ระบบจะใช้กฎจำนวนครั้ง (1–8 / 9–11 / ≥ 12 ครั้ง) แทน'}
                    </p>
                  </div>

                  {/* Mode Switcher */}
                  <div className="inline-flex p-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A2A] self-start">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('estimated');
                        setFeedback(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                        mode === 'estimated'
                          ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
                          : 'text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      ตัวช่วยประมาณ (Brzycki)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('entered');
                        setFeedback(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                        mode === 'entered'
                          ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
                          : 'text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      กรอกค่าเอง
                    </button>
                  </div>
                </div>

                {feedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                      feedback.type === 'success'
                        ? 'bg-sky-500/10 border-sky-400/30 text-sky-200'
                        : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                {/* Common effective_date field */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      วันที่มีผล (Effective Date)
                    </label>
                    <input
                      type="date"
                      value={effectiveDate}
                      onChange={(e) => setEffectiveDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
                    />
                    <p className="text-[11px] text-[#71717A] mt-1">
                      ใช้กับเซสชันตั้งแต่วันนี้เป็นต้นไป ไม่คำนวณเซตเก่าย้อนหลัง
                    </p>
                  </div>
                </div>

                {mode === 'entered' ? (
                  <form onSubmit={handleSaveManual} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                        ค่า 1RM ที่ต้องการบันทึก (กก.)
                      </label>
                      <div className="flex gap-3">
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={manualKg}
                          onChange={(e) => setManualKg(e.target.value)}
                          placeholder="เช่น 100"
                          className="flex-1 px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
                        />
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2"
                        >
                          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                          บันทึกค่า 1RM
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                          น้ำหนักที่ยกได้ในเซตหนัก (กก.)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={estWeight}
                          onChange={(e) => setEstWeight(e.target.value)}
                          placeholder="เช่น 70"
                          className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                          จำนวนครั้งที่ทำได้ (1–10 ครั้งเท่านั้น)
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="1"
                          max="20"
                          value={estReps}
                          onChange={(e) => setEstReps(e.target.value)}
                          placeholder="เช่น 7"
                          className="w-full px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-indigo-400"
                        />
                      </div>
                    </div>

                    {brzyckiPreview && !brzyckiPreview.ok && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{brzyckiPreview.reason}</span>
                      </div>
                    )}

                    {brzyckiPreview && brzyckiPreview.ok && (
                      <div className="p-4 rounded-xl bg-[#1A1A22] border border-indigo-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-indigo-300 font-medium">
                            ผลจากสมการ Brzycki (1993)
                          </p>
                          <p className="text-xl font-bold text-white mt-0.5">
                            1RM โดยประมาณ {brzyckiPreview.oneRmKg.toFixed(1)} กก.{' '}
                            <span className="text-xs font-normal text-[#A1A1AA]">
                              (ไม่ใช่ค่าที่ทดสอบจริง)
                            </span>
                          </p>
                          <p className="text-[11px] text-[#8E8E93] mt-1">
                            ระบบจะบันทึกเมื่อคุณกดยืนยันเท่านั้น และไม่ทับประวัติวันก่อนหน้า
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={handleConfirmEstimate}
                          className="shrink-0 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2"
                        >
                          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                          ยืนยันบันทึกค่าประมาณ
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 1RM History Table */}
              <div className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  ประวัติค่า 1RM ของ {selectedExercise.name}
                </h3>
                {selectedHistory.length === 0 ? (
                  <p className="text-xs text-[#71717A] py-4 text-center">
                    ยังไม่มีประวัติ 1RM สำหรับท่านี้
                  </p>
                ) : (
                  <div className="divide-y divide-[#222226]">
                    {selectedHistory.map((item) => (
                      <div
                        key={item.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-mono text-white font-semibold">
                            {Number(item.one_rm_kg).toFixed(1)} กก.
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full border ${
                              item.source === 'estimated'
                                ? 'bg-sky-500/10 text-sky-300 border-sky-400/30'
                                : 'bg-indigo-500/10 text-indigo-300 border-indigo-400/30'
                            }`}
                          >
                            {item.source === 'estimated'
                              ? 'โดยประมาณ (Brzycki)'
                              : 'กรอกเอง'}
                          </span>
                          <span className="text-xs text-[#8E8E93] font-mono">
                            มีผลตั้งแต่ {item.effective_date}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          className="p-1.5 rounded-lg text-[#71717A] hover:text-white hover:bg-[#222226] transition-colors"
                          title="ลบรายการนี้"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
            )
          ) : (
            <div className="p-8 rounded-2xl bg-[#141414] border border-[#2A2A2A] text-center text-sm text-[#8E8E93]">
              เลือกท่าออกกำลังกายเพื่อดูหรือบันทึกค่า 1RM
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
