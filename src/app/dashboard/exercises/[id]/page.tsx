import React from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, Dumbbell, Video, ListOrdered, Info } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getExerciseById } from '@/lib/services/exerciseService';
import { getExerciseOneRms } from '@/lib/services/oneRmService';
import { getMuscleGroupConfig } from '@/lib/services/muscleGroupService';
import { getExerciseMuscleGroups } from '@/lib/services/volumeAdapter';
import {
  LOAD_TYPE_DISPLAY,
  MUSCLE_GROUPS_ORDER,
  normalizeLoadType,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';
import { OneRmManager } from '@/components/OneRmManager';

const GROUP_LABELS = Object.fromEntries(
  MUSCLE_GROUPS_ORDER.map((g) => [g.group_key, g.label_th])
) as Record<MuscleGroupKey, string>;

function renderMedia(url: string, name: string) {
  if (!url) return null;

  if (url.includes('drive.google.com')) {
    const previewUrl = url.replace(/\/view.*$/, '/preview');
    return (
      <iframe
        src={previewUrl}
        className="w-full h-full border-0"
        allow="autoplay"
        allowFullScreen
      />
    );
  }

  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    let videoId = '';
    if (url.includes('youtube.com/watch?v=')) {
      videoId = url.split('v=')[1]?.split('&')[0] ?? '';
    } else if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1]?.split('?')[0] ?? '';
    }
    return (
      <iframe
        src={`https://www.youtube.com/embed/${videoId}`}
        className="w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (url.endsWith('.mp4')) {
    return <video src={url} controls className="w-full h-full object-cover" />;
  }

  return <img src={url} alt={name} className="w-full h-full object-cover" />;
}

export default async function ExerciseDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const [exercise, oneRms, groupConfig] = await Promise.all([
    getExerciseById(resolvedParams.id),
    getExerciseOneRms(session.user.id, resolvedParams.id),
    getMuscleGroupConfig(),
  ]);

  if (!exercise) {
    return (
      <div className="py-12 text-center space-y-3">
        <h2 className="text-2xl font-bold text-white">ไม่พบท่าออกกำลังกาย</h2>
        <Link href="/dashboard/exercises" className="text-indigo-300 hover:underline text-sm">
          กลับไปยังคลังท่าออกกำลังกาย
        </Link>
      </div>
    );
  }

  const groups = getExerciseMuscleGroups(exercise, groupConfig.muscleToGroup);
  const primaries = (exercise.exercise_muscles ?? []).filter((em) => em.role === 'primary');
  const secondaries = (exercise.exercise_muscles ?? []).filter((em) => em.role === 'secondary');
  const loadType = normalizeLoadType(exercise.load_type);
  const instructions = Array.isArray(exercise.instructions)
    ? exercise.instructions.filter((s) => Boolean(s && s.trim()))
    : [];
  const showDescription =
    Boolean(exercise.description?.trim()) &&
    !(instructions.length > 0 && exercise.description!.trim().startsWith('วิธีเล่น'));

  return (
    <div className="space-y-8 max-w-5xl mx-auto py-4">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard/exercises"
          className="inline-flex items-center text-sm text-[#A1A1AA] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          กลับไปยังคลังท่า
        </Link>
        <Link
          href={`/dashboard/log?exerciseId=${exercise.id}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          เพิ่มลงเซสชัน
        </Link>
      </div>

      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {groups.primary.map((gk) => (
            <span
              key={gk}
              className="text-xs font-medium px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/30"
            >
              {GROUP_LABELS[gk]}
            </span>
          ))}
          {groups.secondary.map((gk) => (
            <span
              key={gk}
              className="text-xs px-3 py-1 rounded-full bg-[#1A1A1E] text-[#A1A1AA] border border-[#2C2C34]"
            >
              {GROUP_LABELS[gk]} (รอง)
            </span>
          ))}
          <span
            className={`text-xs font-mono px-2.5 py-1 rounded-full border ${LOAD_TYPE_DISPLAY[loadType].badgeClass}`}
          >
            {LOAD_TYPE_DISPLAY[loadType].shortLabelTh}
          </span>
          <span className="text-xs text-[#8E8E93] font-mono flex items-center gap-1.5 ml-1">
            <Dumbbell className="w-3.5 h-3.5" />
            {exercise.equipment || 'ไม่ระบุอุปกรณ์'}
          </span>
        </div>

        <h1 className="text-3xl font-bold text-white tracking-tight">{exercise.name}</h1>
        {showDescription && (
          <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-3xl">
            {exercise.description}
          </p>
        )}
      </div>

      {/* Video & Muscle Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          {exercise.media_url ? (
            <div className="aspect-video rounded-2xl overflow-hidden bg-[#141414] border border-[#2A2A2A]">
              {renderMedia(exercise.media_url, exercise.name)}
            </div>
          ) : (
            <div className="aspect-video rounded-2xl bg-[#141414] border border-[#2A2A2A] flex flex-col items-center justify-center text-[#71717A] gap-2 p-6 text-center">
              <Video className="w-8 h-8" />
              <p className="text-xs">
                {exercise.user_id
                  ? 'ท่าที่ผู้ใช้สร้างเองไม่มีวิดีโอสาธิต'
                  : 'ยังไม่มีวิดีโอสาธิตสำหรับท่านี้'}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#141414] border border-[#2A2A2A] p-5 space-y-4">
          <h2 className="text-sm font-bold text-white">กล้ามเนื้อที่เกี่ยวข้อง</h2>

          <div className="space-y-2">
            <p className="text-xs font-mono text-[#8E8E93]">กล้ามเนื้อหลัก (Primary · 1.0)</p>
            <div className="flex flex-wrap gap-1.5">
              {primaries.length > 0 ? (
                primaries.map((em) => (
                  <span
                    key={em.id}
                    className="text-xs font-mono px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-200 border border-indigo-400/30"
                  >
                    {em.muscle?.name?.replace(/_/g, ' ')}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#71717A]">—</span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-mono text-[#8E8E93]">กล้ามเนื้อรอง (Secondary · 0.5)</p>
            <div className="flex flex-wrap gap-1.5">
              {secondaries.length > 0 ? (
                secondaries.map((em) => (
                  <span
                    key={em.id}
                    className="text-xs font-mono px-2.5 py-1 rounded-lg bg-[#1A1A1E] text-[#C4C4CC] border border-[#2C2C34]"
                  >
                    {em.muscle?.name?.replace(/_/g, ' ')}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#71717A]">ไม่มี</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-step Instructions (CHANGE_SPEC Section 3) */}
      {instructions.length > 0 && (
        <section className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[#242428] pb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ListOrdered className="w-5 h-5 text-indigo-400" />
              วิธีการทำท่าออกกำลังกาย
            </h2>
            <span className="text-[11px] font-mono text-[#8E8E93]">
              {instructions.length} ขั้นตอน
            </span>
          </div>
          <ol className="space-y-2.5">
            {instructions.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-[#E4E4E7] leading-relaxed">
                <span className="w-6 h-6 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Embedded 1RM Section (external load_type only per CHANGE_SPEC Section 2.8) */}
      <section className="space-y-3 pt-2 border-t border-[#242428]">
        <h2 className="text-base font-bold text-white">ค่า 1RM สำหรับท่านี้ (ไม่บังคับ)</h2>
        {loadType === 'external' ? (
          <OneRmManager
            exercises={[exercise]}
            initialOneRms={oneRms}
            fixedExerciseId={exercise.id}
            compact={true}
          />
        ) : (
          <div className="p-4 rounded-2xl bg-[#141414] border border-[#2A2A2A] flex items-start gap-2.5 text-xs text-[#A1A1AA]">
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {loadType === 'bodyweight'
                ? 'ท่านี้เป็นท่าน้ำหนักตัว (bodyweight) ระบบจัดโซนความหนักจากจำนวนครั้งโดยอัตโนมัติ (1–8 หนัก, 9–11 ปานกลาง, ≥ 12 เบา) จึงไม่ได้ใช้ค่า 1RM'
                : 'ท่านี้เป็นประเภทไม่จัดโซน (unclassified) ระบบนับเซตเข้ากลุ่มกล้ามเนื้อตามปกติแต่ไม่ได้ใช้ค่า 1RM'}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
